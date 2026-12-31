// 30.12 LinkedIn gönderisi li2ux9 — Hangi hesapta yayınlanıyor (CK-8).
// GET /publish/jobs li_hesap {ad, durum: bagli|yeniden|yok}: otomatik yolda hesabın adı ve durumu yazılır; hesap bağlı değilse "Hesap bağla"
// düğmeye basmadan önce görünür ve birincildir. Alan yoksa (eski worker) ya da tanınmıyorsa kart önceki gibi. Sunucu testleri publish.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const YY = oku('assets/studyo-linkedin-yayin.js');
const CSS = oku('assets/studyo-linkedin.css');
const TR = oku('index.html');
const EN = oku('en/index.html');
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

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
  focus() { this.ownerDocument.activeElement = this; this.tetik('focus'); }
  select() {}
  closest(sec) { const m = /^\[role="(\w+)"\]$/.exec(sec); for (let a = this; a && a.getAttribute; a = a.parentNode) if (m && a.getAttribute('role') === m[1]) return a; return null; }
  contains(x) { for (let a = x; a; a = a.parentNode) if (a === this) return true; return false; }
  tum() { return this.children.flatMap((c) => [c, ...c.tum()]); }
  uyar(p) { const m = /^([a-z0-9]*)((?:\.[\w-]+)*)$/i.exec(p); const tag = m[1], cls = m[2].split('.').filter(Boolean);
    return (x) => x.tagName !== '#TEXT' && (!tag || x.tagName === tag.toUpperCase()) && cls.every((c) => x.classList.contains(c)); }
  querySelectorAll(s) { const parca = s.trim().split(/\s+/).map((p) => this.uyar(p)); const son = parca.pop();
    return this.tum().filter((x) => { if (!son(x)) return false; let i = parca.length - 1, a = x.parentNode; while (i >= 0 && a && a !== this.parentNode) { if (parca[i](a)) i--; a = a.parentNode; } return i < 0; }); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const gizliMi = (x) => { for (let a = x; a; a = a.parentNode) if (a.hidden) return true; return false; };
const gorunur = (x) => !gizliMi(x) && !(function sr(a) { for (; a; a = a.parentNode) if (a.classList && a.classList.contains('sr')) return true; return false; })(x);
const metinler = (kok2, sec) => kok2.querySelectorAll(sec).filter(gorunur).map((x) => x.textContent);


const LISTE_ACIK = { ok: true, platforms: ['linkedin'], media_upload: true, li_formats: ['image', 'video', 'document', 'multi_image'], jobs: [] };
const METIN = 'Geçen çeyrek 9 müşteri kaybettik.\nİkinci satır.';

/* o: {en, liste, yanit(yol, yontem) → [durum, gövde] | 'RED' (ağ hatası) | null (varsayılan), ek, ekGetir, toastYok} */
function kur(o = {}) {
  const durum = [], istek = [], govdeler = [], toast = [], zamanlar = [];
  const belge = { activeElement: null };
  const yap = (t) => new N(t, belge);
  const body = yap('body'), kap = yap('div'), cn = yap('p'); cn.id = 'cubuk-not'; kap.appendChild(cn); body.appendChild(kap);
  const meta = yap('meta'); meta.setAttribute('content', 'https://api.ornek.test');
  Object.assign(belge, {
    body, createElement: yap, createElementNS: (ns, t) => yap(t), createTextNode: (t) => { const x = yap('#text'); x._t = String(t); return x; },
    querySelector: (s) => (s === 'meta[name="api-base"]' ? meta : null),
    getElementById: (id) => [body, ...body.tum()].find((x) => x.id === id) || null,
    visibilityState: 'visible', belgeDinle: {}, execCommand: () => true, addEventListener(t, f) { (this.belgeDinle[t] = this.belgeDinle[t] || []).push(f); }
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
    durum: (m) => durum.push(m), kopyala: (t, ok) => ok(), toast: (m) => toast.push({ metin: m, kabuk: true }) };
  const win = { Studyo: S, open: () => null, dinle: {}, addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); } };
  if (o.ckHata) win.ckHata = { metin: (d, t) => t + ' (Kod: ' + d + ')', metinKod: (d, t) => t + ' (Kod: ' + d + ')' };
  if (!o.toastYok) win.ck = { baslat() {}, toast: (x) => { const api = { kapandi: false, kapat() { api.kapandi = true; } }; toast.push(Object.assign(x, { api })); return api; } };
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
  const c = { window: win, document: belge, location: loc, fetch, clearTimeout: () => {}, setTimeout: (f, ms) => (ms >= 5000 ? (zamanlar.push([f, ms]), 0) : f()), crypto: { getRandomValues: (a) => a }, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), console, Date, Intl };
  vm.createContext(c);
  vm.runInContext(YY, c);
  const kart = belge.getElementById('li-yayin');
  const id = (x) => kart.tum().find((y) => y.id === x);
  const seg = kart.querySelector('div.li-yy-seg');
  return { listeKoy(l) { o.liste = l; }, don() { for (const f of belge.belgeDinle.visibilitychange || []) f(); }, geri(p) { for (const f of win.dinle.pageshow || []) f({ persisted: p }); }, kart, k, durum, istek, govdeler, toast, belge, id, loc, zamanlar,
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


const H = (ad, durum) => ({ ...LISTE_ACIK, li_hesap: { ad, durum } });
const satir = (t) => t.id('li-yy-hesap');
const bag = (t) => satir(t).querySelector('a.li-yy-bir');
const medP = (t) => t.id('li-yy-medya').textContent;
const kOto = (t) => t.id('li-yy-k-oto');
const OTO = 'Bağlı LinkedIn hesabında kendiliğinden yayınlanır.';
const onayda = (kod) => (y) => (y === '/publish/jobs/77/approve' ? [409, { ok: false, error: kod }] : null);
const birincil = (t) => t.kart.querySelectorAll('a.li-yy-bir').filter(gorunur).map((x) => x.textContent);
async function ac(o) { const t = kur(o); await bekleN(); t.oto(); return t; }

test('bağlı hesap: ad + "Bağlı" yalnız otomatik yolda, düğme yok; yardım cümlesi aynı', async () => {
  const t = kur({ liste: H('Ayşe Yılmaz', 'bagli') }); await bekleN();
  assert.ok(satir(t).hidden, 'kendin paylaşta satır yok');
  assert.equal(kOto(t).getAttribute('aria-describedby'), 'li-yy-medya');
  t.oto();
  assert.ok(!satir(t).hidden);
  assert.equal(satir(t).querySelector('span.li-yy-hesap-ad').textContent, 'Ayşe Yılmaz');
  assert.equal(satir(t).querySelector('span.ck-rozet--ok').textContent, 'Bağlı');
  assert.ok(bag(t).hidden);
  assert.equal(medP(t), OTO);
  assert.equal(kOto(t).getAttribute('aria-describedby'), 'li-yy-hesap-ad li-yy-hesap-durum li-yy-medya');
  for (const x of ['li-yy-hesap-ad', 'li-yy-hesap-durum']) assert.ok(satir(t).contains(t.id(x)));
  assert.ok(!t.id('li-yy-hesap-ad').contains(bag(t)) && !t.id('li-yy-hesap-durum').contains(bag(t)), 'düğme adı açıklamada okunmaz');
  t.hizli(); assert.ok(satir(t).hidden);
});
test('satır görünmüyorken bağlama düğmesi de hidden: birincil sayımına girmez; özette satır yok, metin değişince döner', async () => {
  const t = kur({ liste: H(null, 'yok') }); await bekleN();
  assert.ok(bag(t).hidden, 'kendin paylaşta');
  t.oto(); assert.ok(!bag(t).hidden);
  t.hizli(); assert.ok(bag(t).hidden);
  /* durum bayatken sunucu işi kabul etti: özet açılır */
  await yayinla(t);
  assert.ok(t.kart.classList.contains('li-yy--ozet')); assert.ok(satir(t).hidden); assert.ok(bag(t).hidden);
  t.metinYap(METIN + ' Yeni cümle.'); assert.ok(!satir(t).hidden); assert.ok(!bag(t).hidden);
});
test('ad yoksa genel ad; ad metin olarak yazılır (HTML değil)', async () => {
  assert.match(satir(await ac({ liste: H(null, 'bagli') })).textContent, /^LinkedIn hesabınBağlı/);
  assert.match(satir(await ac({ en: true, liste: H(null, 'bagli') })).textContent, /^Your LinkedIn accountConnected/);
  assert.match(satir(await ac({ liste: H('<b>x</b>', 'bagli') })).textContent, /^<b>x<\/b>Bağlı/);
});
for (const [en, durum, rozet, dugme, cumle] of [
  [false, 'yok', 'Bağlı değil', 'Hesap bağla', 'Otomatik yayınlamak için önce LinkedIn hesabını bağla.'],
  [true, 'yok', 'Not connected', 'Connect account', 'Connect your LinkedIn account first to post automatically.'],
  [false, 'yeniden', 'Yetki yenilenmeli', 'Yeniden bağla', 'Otomatik yayınlamak için LinkedIn hesabını yeniden bağla.'],
  [true, 'yeniden', 'Needs re-authorisation', 'Reconnect', 'Reconnect your LinkedIn account to post automatically.']]) {
  test(`${en ? 'EN' : 'TR'} ${durum}: basmadan önce söylenir, bağlama düğmesi paylaşın önünde birincil`, async () => {
    const t = await ac({ en, liste: H(durum === 'yok' ? null : 'Ayşe', durum) });
    assert.equal(satir(t).querySelector('span.ck-rozet').textContent, rozet);
    assert.equal(satir(t).querySelector('span.ck-rozet--uyari') !== null, durum === 'yeniden');
    const b = bag(t); assert.ok(!gizliMi(b)); assert.equal(b.textContent, dugme);
    assert.equal(b.href, en ? '/en/hesap/connections' : '/hesap/baglantilar');
    assert.ok(b.hasAttribute('data-birincil'));
    const s = t.kart.tum(); assert.ok(s.indexOf(b) < s.indexOf(gb(t)));
    assert.equal(medP(t), cumle);
    assert.ok(gb(t).getAttribute('aria-disabled') !== 'true', 'durum bayat olabilir: paylaş kapanmaz');
    assert.equal(t.say('POST /publish/jobs'), 0);
  });
}
test('eski worker / tanınmayan değer: satır yok, kart önceki gibi', async () => {
  for (const l of [LISTE_ACIK, { ...LISTE_ACIK, li_hesap: null }, H('A', 'baska'), { ...LISTE_ACIK, li_hesap: 'x' }]) {
    const t = await ac({ liste: l });
    assert.ok(satir(t).hidden); assert.ok(bag(t).hidden); assert.equal(medP(t), OTO); assert.equal(kOto(t).getAttribute('aria-describedby'), 'li-yy-medya');
    t.don(); await bekleN(); assert.equal(t.say('GET /publish/jobs'), 1);
  }
});
test('kopmuş hesap: hata sonrası satır "Bağlı değil"; tek "Hesap bağla" (kutuda), cümle yinelenmez', async () => {
  const t = await ac({ liste: H('Ayşe', 'bagli'), yanit: (y) => (y === '/publish/jobs' ? [409, { ok: false, error: 'not_connected' }] : null) });
  await yayinla(t);
  assert.equal(satir(t).querySelector('span.ck-rozet').textContent, 'Bağlı değil');
  assert.deepEqual(t.kart.querySelectorAll('a.li-yy-bir').filter(gorunur).map((x) => x.textContent), ['Hesap bağla']);
  assert.ok(bag(t).hidden); assert.ok(t.id('li-yy-medya').hidden);
  assert.match(cik(t).textContent, /Bağlı LinkedIn hesabı yok\. Önce hesabını bağla\./);
});
test('reconnect_required: satır "Yetki yenilenmeli", ad kalır', async () => {
  const t = await ac({ liste: H('Ayşe', 'bagli'), yanit: onayda('reconnect_required') });
  await yayinla(t);
  assert.match(satir(t).textContent, /^AyşeYetki yenilenmeli/);
  assert.deepEqual(birincil(t), ['Yeniden bağla'], 'kutu ile satır aynı adı kullanır');
  assert.match(cik(t).textContent, /Onay bekliyor olarak kuyrukta kaldı\./);
});
test('onay sırasında not_connected: satır "Bağlı değil", eski ad kalkar', async () => {
  const t = await ac({ liste: H('Ayşe', 'bagli'), yanit: onayda('not_connected') });
  await yayinla(t);
  assert.match(satir(t).textContent, /^LinkedIn hesabıBağlı değil/); assert.deepEqual(birincil(t), ['Hesap bağla']);
});
for (const en of [false, true]) for (const kod of ['reconnect_required', 'not_connected']) {
  test(`${en ? 'EN' : 'TR'} onayda ${kod} → bağlayıp dönünce kuyrukta bekleyen iş söylenir, birincil kuyruk`, async () => {
    const t = await ac({ en, liste: H('Ayşe', 'bagli'), yanit: onayda(kod) });
    await yayinla(t); const a = cik(t).querySelector('a.li-yy-bir'); a.focus();
    t.listeKoy(H('Ayşe', 'bagli')); const n = t.durum.length; t.don(); await bekleN();
    const kal = en ? 'The post stayed in the queue awaiting approval.' : 'Gönderi onay bekliyor olarak kuyrukta kaldı.';
    assert.match(satir(t).textContent, en ? /^AyşeConnected/ : /^AyşeBağlı/);
    assert.equal(cik(t).textContent, kal + (en ? 'See in the queue' : 'Kuyrukta gör'), 'neden ve kod kalkar, işin yeri kalır');
    assert.ok(cik(t).querySelector('div.ck-uyari--uyari')); assert.ok(!cik(t).querySelector('div.ck-uyari--hata'));
    assert.deepEqual(birincil(t), [en ? 'See in the queue' : 'Kuyrukta gör']);
    assert.equal(a.href, en ? '/en/publish-queue' : '/yayin-kuyrugu'); assert.equal(t.belge.activeElement, a, 'odak aynı düğmede');
    assert.deepEqual(t.durum.slice(n), [(en ? 'LinkedIn account connected. ' : 'LinkedIn hesabı bağlandı. ') + kal], 'tek duyuru');
    t.don(); await bekleN(); assert.equal(t.durum.length, n + 1); assert.equal(t.say('POST /publish/jobs'), 1);
    t.hizli(); assert.ok(!cik(t).firstChild);
  });
}
test('sekmeye dönüş: bağlı değilken dönüş başına tek istek; bağlandıysa satır ve hata kutusu güncellenir', async () => {
  const t = await ac({ liste: H(null, 'yok'), yanit: (y) => (y === '/publish/jobs' ? [409, { ok: false, error: 'not_connected' }] : null) });
  await yayinla(t); assert.ok(cik(t).firstChild);
  t.don(); t.don(); await bekleN(); assert.equal(t.say('GET /publish/jobs'), 2);
  assert.ok(cik(t).firstChild, 'hâlâ bağlı değil: kutu kalır');
  t.listeKoy(H('Ayşe', 'bagli')); t.geri(false); await bekleN(); assert.equal(t.say('GET /publish/jobs'), 2);
  t.geri(true); await bekleN(); assert.equal(t.say('GET /publish/jobs'), 3);
  assert.match(satir(t).textContent, /^AyşeBağlı/); assert.ok(bag(t).hidden); assert.ok(!cik(t).firstChild);
  assert.equal(t.belge.activeElement, gb(t), 'odak kaybolmaz');
  assert.equal(t.durum.filter((m) => m === 'LinkedIn hesabı bağlandı.').length, 1, 'geçiş bir kez duyurulur');
  t.don(); await bekleN(); assert.equal(t.say('GET /publish/jobs'), 3, 'bağlıyken istek yok');
});
test('plan kilidi: satır yok, kilit açıklaması aynı', async () => {
  const t = await ac({ liste: { ...H(null, 'yok'), plan_required: 'pro' } });
  assert.ok(satir(t).hidden); assert.equal(kOto(t).getAttribute('aria-describedby'), 'li-yy-kilit');
});
test('stil: uzun ad kırılır, 390’da düğme satıra yapışmaz, forced-colors kenarı', () => {
  assert.match(KURAL_CSS, /\.li-yayin \.li-yy-hesap-ad\{min-width:0;overflow-wrap:anywhere\}/);
  assert.match(KURAL_CSS, /max-width:768px\)\{\.li-yayin \.li-yy-hesap\{row-gap:var\(--s2\)\}/);
  assert.match(KURAL_CSS, /forced-colors:active\)\{[^]*?\.li-yy-hesap \.ck-rozet\{box-shadow:none;border:1px solid CanvasText\}/);
});
test('?v: css f54, yayin.js f28 (TR + EN)', () => {
  for (const s of [TR, EN]) { assert.ok(s.includes('studyo-linkedin.css?v=f75')); assert.ok(s.includes('studyo-linkedin-yayin.js?v=f36')); }
});
