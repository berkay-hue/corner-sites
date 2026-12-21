// SMC Dalga 2 / E2 (21.12): Editör sekme şeridi (Projeler / AI Video / Viral Pro) + Viral Pro kendi #avp-panel sekmesinde.
// - 4 sayfa (editor.html, en/editor.html, ai-video.html, en/ai-video.html): H1 altında <nav class="ck-sekmeler ed-sekme" aria-label>,
//   3 bağlantı (role="tablist" yok), etkin sekme aria-current="page", Viral Pro data-viralpro hidden, tek h1, "aivideo-pro" yok,
//   data-av-gecis yok, satır içi stil/betik yok, editor-sekme.js?v=f1 (defer, tek).
// - ai-video: #aivideo-kok ardından boş <section id="avp-panel" hidden>.
// - editor-sekme.js vm'de: görünürlük (editor/aivideo durumu), tek sekmede şerit gizli, ← → Home End odak, SmcEdSekme.yenile.
// - aivideo-vp-kapi.js vm'de: ?sekme=viral-pro hak varsa sayfa içi geçiş (replaceState, yeniden yükleme yok), hak yoksa parametre
//   silinip AI Video sekmesine düşülür; ipucu ile yanıt beklenmeden geçiş; şerit tıklaması; EN ?tab=viral-pro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const SEKME_JS = oku('assets/editor-sekme.js');
const KAPI_JS = oku('assets/aivideo-vp-kapi.js');

const SAYFALAR = [
  { ad: 'editor.html', en: false, etkin: 'projeler' },
  { ad: 'en/editor.html', en: true, etkin: 'projeler' },
  { ad: 'ai-video.html', en: false, etkin: 'ai-video' },
  { ad: 'en/ai-video.html', en: true, etkin: 'ai-video' },
];

for (const { ad, en, etkin } of SAYFALAR) {
  test(`${ad}: sekme şeridi H1 altında, 3 bağlantı, aria-current doğru, Viral Pro gizli başlar; tek h1, aivideo-pro yok`, () => {
    const H = oku(ad), on = en ? '/en' : '';
    const m = H.match(/<nav class="ck-sekmeler ed-sekme" aria-label="([^"]+)"><div class="ck-sekmeler__liste">([^]*?)<\/div><\/nav>/);
    assert.ok(m, 'şerit');
    assert.equal(m[1], en ? 'Editor sections' : 'Editör bölümleri');
    assert.equal(H.split('ed-sekme"').length - 1, 1, 'tek şerit');
    const a = [...m[2].matchAll(/<a class="ck-sekme" href="([^"]+)" data-ed-sekme="([^"]+)"([^>]*)>([^<]+)<\/a>/g)];
    assert.equal(a.length, 3);
    assert.deepEqual(a.map((x) => x[1]), [on + '/editor', on + '/ai-video', on + (en ? '/ai-video?tab=viral-pro' : '/ai-video?sekme=viral-pro')]);
    assert.deepEqual(a.map((x) => x[2]), ['projeler', 'ai-video', 'viral-pro']);
    assert.deepEqual(a.map((x) => x[4]), [en ? 'Projects' : 'Projeler', 'AI Video', 'Viral Pro']);
    for (const x of a) assert.equal(/aria-current="page"/.test(x[3]), x[2] === etkin, x[2] + ' aria-current');
    assert.equal(a[2][3], ' data-viralpro hidden', 'Viral Pro yalnız hakla görünür (hak-cip vpLink)');
    if (etkin === 'projeler') assert.equal(a[1][3], ' hidden', 'AI Video sekmesi aivideo açıkken görünür (editor-sekme.js)');
    assert.ok(!/role="tab/.test(m[0]) && !/aria-selected/.test(m[0]), 'bağlantı şeridi: tablist/aria-selected yok');
    // H1 altında: h1'i taşıyan başlık bloğundan sonra, sayfanın ana içeriğinden önce
    const h1 = H.indexOf('<h1'), nav = H.indexOf(m[0]);
    assert.ok(h1 > 0 && nav > h1, 'H1 altında');
    assert.ok(nav < H.indexOf(etkin === 'projeler' ? 'id="ed-kok"' : 'id="aivideo-kok"'), 'içerikten önce');
    assert.equal((H.match(/<h1\b/g) || []).length, 1, 'tek h1');
    if (etkin === 'ai-video') assert.ok(H.includes('<h1 id="h-aivideo" tabindex="-1">AI Video</h1>'), 'H1 değişmez');
    assert.equal(H.includes('aivideo-pro'), false, '"aivideo-pro" dizgesi yok');
    assert.equal(H.includes('data-av-gecis'), false, 'E1 geçici bağlantısı kalktı');
    assert.ok(!/\sstyle=|\son[a-z]+=/i.test(H), 'satır içi stil/olay yok');
    for (const b of H.matchAll(/<script\b([^>]*)>([^]*?)<\/script>/g)) {
      if (!/\btype="application\/ld\+json"/.test(b[1])) assert.equal(b[2].trim(), '', 'satır içi betik yok');
    }
    assert.equal(H.split('<script src="/assets/editor-sekme.js?v=f1" defer></script>').length - 1, 1, 'editor-sekme.js?v=f1 defer tek');
  });
}

for (const ad of ['ai-video.html', 'en/ai-video.html']) {
  test(`${ad}: #avp-panel #aivideo-kok ardından boş ve gizli; vp-kapi p5 aivideo.js ve editor-sekme.js ardından; aivideo.css f18`, () => {
    const H = oku(ad);
    const k = H.indexOf('<div id="aivideo-kok"></div>'), p = H.indexOf('<section class="avp-panel" id="avp-panel" aria-label="Viral Pro" hidden></section>');
    assert.ok(k > 0 && p > k, 'panel kökten sonra');
    assert.ok(H.indexOf('id="av-paylas"') > p, 'paylaş kartı panelden sonra');
    const av = H.indexOf('/assets/aivideo.js?v=f36'), es = H.indexOf('/assets/editor-sekme.js?v=f1'), vp = H.indexOf('/assets/aivideo-vp-kapi.js?v=p5');
    assert.ok(av > 0 && es > av && vp > es, 'sıra: aivideo.js → editor-sekme.js → vp-kapi');
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f18">'));
  });
}

test('CSS: şerit kuralları aivideo.css + editor.css, yalnız belirteç; aria-current boyanır; Viral Pro sekmesinde paylaş kartı gizli; pro css panel', () => {
  const AV = oku('assets/aivideo.css'), ED = oku('assets/editor.css'), PRO = oku('assets/aivideo-pro.css');
  for (const [ad, c] of [['aivideo.css', AV], ['editor.css', ED]]) {
    assert.ok(c.includes('.ed-sekme .ck-sekme{text-decoration:none;color:var(--ck-mute)}'), ad + ': etkin olmayan sekme kit soluk rengi (site a rengi değil)');
    assert.ok(c.includes('@media (forced-colors:active){.ed-sekme .ck-sekme[aria-current="page"]{border-color:Highlight;color:Highlight}}'), ad + ': zorunlu renk');
    assert.ok(c.includes('.ed-sekme .ck-sekme[aria-current="page"]{color:var(--ck-fg);border-bottom-color:var(--ck-brand-mark)}'), ad);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b(?![-\w])/.test(c.replace(/#(aivideo|avp|av|icerik|ed)-?[\w-]*/g, '')), ad + ' hex yok');
    assert.ok(!/z-index\s*:\s*-?\d/.test(c), ad + ' sayısal z-index yok');
  }
  assert.ok(AV.includes('#icerik[data-ed-sekme="viral-pro"] .av-paylas{display:none}'));
  assert.ok(ED.startsWith('/* editor.css?v=f6'));
  assert.ok(PRO.includes('.avp-panel{') && !PRO.includes('avp-kart'), 'pro: kart çerçevesi yok');
});

test('arayüz: kur() #avp-panel içine kurar, insertBefore yok; vp-kapi #avp-panel ister ve V p5', () => {
  const A = oku('assets/aivideo-pro-arayuz.js');
  assert.ok(A.includes("d.getElementById('avp-panel')"));
  assert.ok(!A.includes('insertBefore') && !A.includes("'avp-kart'"));
  assert.ok(KAPI_JS.includes("var V = 'p5'"));
  assert.ok(KAPI_JS.includes("!d.getElementById('avp-panel')"));
  assert.equal(KAPI_JS.includes('aivideo-pro'), false);
  for (const s of [SEKME_JS, KAPI_JS]) assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|document\.write/.test(s));
});

// ───────────────────────── sahte DOM ─────────────────────────
function oge(tag, attrs = {}, hidden = false) {
  const n = {
    tag, attrs: { ...attrs }, hidden, children: [], className: '', _t: '', dinle: {},
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
    get firstChild() { return this.children[0] || null; },
    focus() { belge.aktif = this; },
    closest(s) { return s.includes('a[data-ed-sekme]') && this.attrs['data-ed-sekme'] ? this : null; },
    addEventListener(t, fn) { (this.dinle[t] ||= []).push(fn); },
    querySelector() { return null; }, querySelectorAll() { return []; },
    scrollLeft: 0, clientWidth: 400, scrollWidth: 400, offsetLeft: 0, offsetWidth: 80,
  };
  Object.defineProperty(n, 'textContent', { get() { return n._t; }, set(v) { n._t = String(v); n.children = []; } });
  return n;
}
let belge = null;
function sayfa({ lang = 'tr', etkin = 'ai-video', arama = '', depo = {}, hak = null } = {}) {
  const sekmeler = [
    oge('a', { 'data-ed-sekme': 'projeler', href: '/editor' }),
    oge('a', { 'data-ed-sekme': 'ai-video', href: '/ai-video' }, etkin !== 'ai-video'),
    oge('a', { 'data-ed-sekme': 'viral-pro', href: '/ai-video?sekme=viral-pro', 'data-viralpro': '' }, true),
  ];
  for (const a of sekmeler) if (a.attrs['data-ed-sekme'] === etkin) a.attrs['aria-current'] = 'page';
  const liste = oge('div'), nav = oge('nav');
  nav.querySelector = (s) => (s === '.ck-sekmeler__liste' ? liste : s === '[aria-current="page"]' ? sekmeler.find((a) => a.attrs['aria-current'] === 'page') || null
    : sekmeler.find((a) => s === `[data-ed-sekme="${a.attrs['data-ed-sekme']}"]`) || null);
  nav.querySelectorAll = () => sekmeler;
  const ids = { 'aivideo-kok': oge('div'), 'avp-panel': oge('section', { 'aria-label': 'Viral Pro' }, true), icerik: oge('main') };
  const dinle = {}, head = [], body = [], adres = [];
  const document = {
    aktif: null, get activeElement() { return this.aktif; },
    documentElement: { getAttribute: () => lang },
    querySelector: (s) => (s === 'nav.ed-sekme' ? nav : s.startsWith('meta') ? null : null),
    querySelectorAll: (s) => (s === 'nav.ed-sekme a[data-ed-sekme]' ? sekmeler : []),
    getElementById: (id) => ids[id] || null,
    createElement: (t) => oge(t),
    head: { appendChild: (e) => head.push(e) }, body: { appendChild: (e) => body.push(e) },
    addEventListener: (t, fn) => { (dinle[t] ||= []).push(fn); },
    dispatchEvent: (e) => { for (const fn of dinle[e.type] || []) fn(e); },
  };
  belge = document;
  const m = new Map(Object.entries(depo));
  const location = { pathname: lang === 'en' ? '/en/ai-video' : '/ai-video', search: arama, hash: '' };
  const window = {
    location, sessionStorage: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) },
    localStorage: { getItem: () => null },
    history: { state: null, replaceState(s, t, u) { adres.push(u); const q = u.indexOf('?'); location.search = q < 0 ? '' : u.slice(q).replace(/#.*$/, ''); } },
    addEventListener() {},
    smcHak: hak || { av: () => 0 },
  };
  const ctx = vm.createContext({ window, document, setTimeout, JSON, Object, Array, String });
  const olay = (type, detail) => document.dispatchEvent({ type, detail });
  const tikla = (a, ek = {}) => { let engel = false; for (const fn of dinle.click || []) fn({ target: a, button: 0, preventDefault() { engel = true; }, ...ek }); return engel; };
  const tus = (key) => { let engel = false; for (const fn of nav.dinle.keydown || []) fn({ key, preventDefault() { engel = true; } }); return engel; };
  return { ctx, window, document, nav, sekmeler, ids, head, body, adres, olay, tikla, tus,
    calistir(src) { vm.runInContext(src, ctx); } };
}
const PRO = { bicim: ['ikili_sec'], beta: [], sure_sn: [15], tur_max: 4, gunluk: 10, hak: 0 };
const ad = (s) => s.attrs['data-ed-sekme'];
const gorunen = (S) => S.sekmeler.filter((a) => !a.hidden).map(ad);
const etkinAd = (S) => (S.sekmeler.find((a) => a.attrs['aria-current'] === 'page') || {}).attrs?.['data-ed-sekme'];

test('editor-sekme.js: /editor — AI Video sekmesi aivideo açıkken görünür; tek sekmede şerit gizli; olaylar görünürlüğü günceller', () => {
  const S = sayfa({ etkin: 'projeler', depo: { 'smc-editor': '1' } });
  S.calistir(SEKME_JS);
  assert.deepEqual(gorunen(S), ['projeler']);
  assert.equal(S.nav.hidden, true, 'tek sekme: şerit gizli');
  S.olay('smc:aivideo', { acik: true });
  assert.deepEqual(gorunen(S), ['projeler', 'ai-video']);
  assert.equal(S.nav.hidden, false);
  S.sekmeler[2].hidden = false; S.olay('smc:viralpro', { acik: true });   // hak-cip vpLink açtı
  assert.deepEqual(gorunen(S), ['projeler', 'ai-video', 'viral-pro']);
  S.olay('smc:aivideo', { acik: false });
  assert.deepEqual(gorunen(S), ['projeler', 'viral-pro']);
  assert.equal(typeof S.window.SmcEdSekme.yenile, 'function');
});

test('editor-sekme.js: /ai-video — editor kapalı + aivideo açık: Projeler gizli (menü de /ai-video), editor kilitliyse görünür', () => {
  const S = sayfa({ etkin: 'ai-video', depo: { 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS);
  assert.deepEqual(gorunen(S), ['ai-video']);
  assert.equal(S.nav.hidden, true);
  S.olay('smc:editor', { acik: false, kilit: true });
  assert.deepEqual(gorunen(S), ['projeler', 'ai-video']);
  S.olay('smc:editor', { acik: true });
  assert.deepEqual(gorunen(S), ['projeler', 'ai-video']);
  S.olay('smc:editor', { acik: null });   // hata: görünürlük değişmez
  assert.deepEqual(gorunen(S), ['projeler', 'ai-video']);
});

test('editor-sekme.js: klavye ← → Home End yalnız görünen sekmeler arasında odak taşır, değiştirici tuşla dokunmaz', () => {
  const S = sayfa({ etkin: 'ai-video', depo: { 'smc-aivideo': '1', 'smc-editor': '1' } });
  S.calistir(SEKME_JS);
  S.sekmeler[0].focus();
  assert.equal(S.tus('ArrowRight'), true); assert.equal(ad(S.document.activeElement), 'ai-video');
  assert.equal(S.tus('ArrowRight'), true); assert.equal(ad(S.document.activeElement), 'projeler', 'gizli Viral Pro atlanır, başa döner');
  S.tus('ArrowLeft'); assert.equal(ad(S.document.activeElement), 'ai-video');
  S.tus('Home'); assert.equal(ad(S.document.activeElement), 'projeler');
  S.tus('End'); assert.equal(ad(S.document.activeElement), 'ai-video');
  assert.equal(S.tus('Enter'), false, 'Enter bağlantının kendi işi');
});

test('vp-kapi: ?sekme=viral-pro + hak yanıtı → sayfa içi geçiş (kök gizli, panel görünür, aria-current taşınır, URL korunur, Pro yüklenir)', () => {
  const S = sayfa({ arama: '?taslak=abc&sekme=viral-pro', depo: { 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  assert.equal(S.ids['avp-panel'].hidden, true, 'ipucu yok: yanıt beklenir');
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(S.ids['aivideo-kok'].hidden, true);
  assert.equal(S.ids['avp-panel'].hidden, false);
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.sekmeler[2].hidden, false);
  assert.equal(S.ids.icerik.attrs['data-ed-sekme'], 'viral-pro', 'paylaş kartı CSS ile gizlenir');
  assert.equal(S.adres.length, 0, 'zaten doğru URL: replaceState yok');
  assert.equal(S.head.length + S.body.length, 4, 'Pro stili + 3 betik');
  assert.equal(S.ids['avp-panel'].children[0].attrs.role, 'status', 'yüklenirken durum satırı');
  // AI Video sekmesine tıkla → geri, URL'den yalnız sekme parametresi silinir
  assert.equal(S.tikla(S.sekmeler[1]), true, 'sayfa yeniden yüklenmez');
  assert.equal(S.ids['aivideo-kok'].hidden, false); assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(etkinAd(S), 'ai-video');
  assert.equal(S.ids.icerik.attrs['data-ed-sekme'], undefined);
  assert.deepEqual(S.adres, ['/ai-video?taslak=abc']);
  // Viral Pro'ya tıkla → parametre eklenir
  assert.equal(S.tikla(S.sekmeler[2]), true);
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.adres.at(-1), '/ai-video?taslak=abc&sekme=viral-pro');
  // değiştirici tuşla tıklama tarayıcıya kalır (yeni sekme)
  assert.equal(S.tikla(S.sekmeler[1], { metaKey: true }), false);
  // Projeler gerçek sayfa geçişi
  assert.equal(S.tikla(S.sekmeler[0]), false);
});

test('vp-kapi: hak yoksa ?sekme=viral-pro silinir, AI Video sekmesine düşülür, Viral Pro sekmesi gizli kalır; tıklama engellenmez', () => {
  const S = sayfa({ arama: '?sekme=viral-pro&yeni=1' });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo: { acik: true } });
  assert.deepEqual(S.adres, ['/ai-video?yeni=1']);
  assert.equal(S.ids['aivideo-kok'].hidden, false); assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(etkinAd(S), 'ai-video');
  assert.equal(S.sekmeler[2].hidden, true);
  assert.equal(S.head.length + S.body.length, 0);
  assert.equal(S.tikla(S.sekmeler[2]), false, 'hak yok: geçiş yok');
});

test('vp-kapi: ipucu (smc-viralpro + smc-aivideo) ile yanıt beklenmeden geçilir; yanıt hayır derse geri düşülür (EN ?tab=)', () => {
  const S = sayfa({ lang: 'en', arama: '?tab=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  assert.equal(S.ids['avp-panel'].hidden, false);
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.ids['avp-panel'].children[0].textContent, 'Loading Viral Pro…');
  S.window.smcHak.av({ aivideo: { acik: true } });
  assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(etkinAd(S), 'ai-video');
  assert.deepEqual(S.adres, ['/en/ai-video']);
  assert.equal(S.sekmeler[2].hidden, true);
});

test('vp-kapi: EN tıklamada ?tab=viral-pro yazar; #avp-panel yoksa (eski sayfa) hiçbir şey yapmaz', () => {
  const S = sayfa({ lang: 'en' });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(S.tikla(S.sekmeler[2]), true);
  assert.deepEqual(S.adres, ['/en/ai-video?tab=viral-pro']);
  const E = sayfa({ arama: '?sekme=viral-pro' });
  delete E.ids['avp-panel'];
  E.calistir(KAPI_JS);
  E.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(E.head.length + E.body.length, 0);
  assert.equal(E.ids['aivideo-kok'].hidden, false);
});
