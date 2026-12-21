// SMC E1r (21.12, UX-PLAN §10): AI Video sayfasının alt sekme şeridi (AI Video | Viral Pro). Editör ayrı üründür, şeridi yoktur.
// - ai-video.html + en/ai-video.html: H1 bloğunun altında <nav class="ck-sekmeler av-serit" aria-label data-viralpro hidden>,
//   2 bağlantı (role="tablist" yok), her sekmede ad + bir satır açıklama, AI Video aria-current="page"; şeridin tamamı Pro hakkıyla görünür
//   (hak-cip vpLink [data-viralpro]); tek h1, "aivideo-pro" yok, satır içi stil/betik yok; aivideo-sekme.js?v=f1 (defer, tek).
// - editor.html + en/editor.html: şerit, sekme bağlantısı ve aivideo-sekme.js yok.
// - .av-serit sınıfı aivideo-arayuz'un .av-sekme düğmeleriyle çakışmaz (eski .av-sekme kuralları şeride uygulanmaz).
// - aivideo-sekme.js vm'de: ← → Home End odak, değiştirici tuşla dokunmaz, SmcAvSekme.yenile, dar ekranda data-tasma.
// - aivideo-vp-kapi.js (p6) vm'de: Pro yanıtı → şerit görünür; ?sekme=viral-pro hak varsa sayfa içi geçiş (replaceState, yeniden
//   yükleme yok); hak yoksa parametre silinir, AI Video sekmesine düşülür, şerit gizli kalır; ipucu ile yanıt beklenmeden geçiş; EN ?tab=.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const SEKME_JS = oku('assets/aivideo-sekme.js');
const KAPI_JS = oku('assets/aivideo-vp-kapi.js');

for (const [ad, en] of [['ai-video.html', false], ['en/ai-video.html', true]]) {
  test(`${ad}: AI Video | Viral Pro şeridi H1 altında, 2 bağlantı + açıklama, AI Video etkin, şerit Pro hakkıyla görünür`, () => {
    const H = oku(ad), on = en ? '/en' : '';
    const m = H.match(/<nav class="ck-sekmeler av-serit" aria-label="([^"]+)" data-viralpro hidden><div class="ck-sekmeler__liste">([^]*?)<\/div><\/nav>/);
    assert.ok(m, 'şerit');
    assert.equal(m[1], en ? 'AI Video sections' : 'AI Video bölümleri');
    assert.equal(H.split('av-serit"').length - 1, 1, 'tek şerit');
    const a = [...m[2].matchAll(/<a class="ck-sekme" href="([^"]+)" data-av-sekme="([^"]+)"([^>]*)><span class="av-serit-ad">([^<]+)<\/span><span class="av-serit-not">([^<]+)<\/span><\/a>/g)];
    assert.equal(a.length, 2);
    assert.deepEqual(a.map((x) => x[1]), [on + '/ai-video', on + (en ? '/ai-video?tab=viral-pro' : '/ai-video?sekme=viral-pro')]);
    assert.deepEqual(a.map((x) => x[2]), ['ai-video', 'viral-pro']);
    assert.deepEqual(a.map((x) => x[4]), ['AI Video', 'Viral Pro']);
    assert.deepEqual(a.map((x) => x[5]), en ? ['Scene video from your text', 'Short video from viral formats'] : ['Metninden sahneli video', 'Viral kalıplarla kısa video']);
    assert.deepEqual(a.map((x) => x[3]), [' aria-current="page"', ''], 'AI Video etkin; sekmeler ayrıca gizlenmez (şerit bütün olarak gizli)');
    assert.ok(!/role="tab/.test(m[0]) && !/aria-selected/.test(m[0]), 'bağlantı şeridi: tablist/aria-selected yok');
    assert.equal(H.includes('data-ed-sekme') || H.includes('ed-sekme') || H.includes('Projeler<') || H.includes('>Projects<'), false, 'Editör/Projeler sekmesi yok');
    const h1 = H.indexOf('<h1'), nav = H.indexOf(m[0]);
    assert.ok(h1 > 0 && nav > h1 && nav < H.indexOf('id="aivideo-kok"'), 'H1 altında, içerikten önce');
    assert.equal((H.match(/<h1\b/g) || []).length, 1, 'tek h1');
    assert.ok(H.includes('<h1 id="h-aivideo" tabindex="-1">AI Video</h1>'), 'H1 değişmez');
    assert.equal(H.includes('aivideo-pro'), false, '"aivideo-pro" dizgesi yok');
    assert.equal(H.includes('data-av-gecis'), false);
    assert.ok(!/\sstyle=|\son[a-z]+=/i.test(H), 'satır içi stil/olay yok');
    for (const b of H.matchAll(/<script\b([^>]*)>([^]*?)<\/script>/g)) {
      if (!/\btype="application\/ld\+json"/.test(b[1])) assert.equal(b[2].trim(), '', 'satır içi betik yok');
    }
    assert.equal(H.split('<script src="/assets/aivideo-sekme.js?v=f1" defer></script>').length - 1, 1, 'aivideo-sekme.js?v=f1 defer tek');
    assert.equal(H.includes('editor-sekme.js'), false);
  });

  test(`${ad}: #avp-panel #aivideo-kok ardından boş ve gizli; sıra aivideo.js f37 → aivideo-sekme f1 → vp-kapi p6; aivideo.css f19`, () => {
    const H = oku(ad);
    const k = H.indexOf('<div id="aivideo-kok"></div>'), p = H.indexOf('<section class="avp-panel" id="avp-panel" aria-label="Viral Pro" hidden></section>');
    assert.ok(k > 0 && p > k, 'panel kökten sonra');
    assert.ok(H.indexOf('id="av-paylas"') > p, 'paylaş kartı panelden sonra');
    const av = H.indexOf('/assets/aivideo.js?v=f37'), es = H.indexOf('/assets/aivideo-sekme.js?v=f1'), vp = H.indexOf('/assets/aivideo-vp-kapi.js?v=p6');
    assert.ok(av > 0 && es > av && vp > es, 'sıra: aivideo.js → aivideo-sekme.js → vp-kapi');
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f19">'));
  });
}

test('editor.html + en/editor.html: sekme şeridi yok (§10: Editör ayrı ürün, Projeler sekmesi yok), aivideo-sekme.js yüklenmez', () => {
  for (const ad of ['editor.html', 'en/editor.html']) {
    const H = oku(ad);
    for (const y of ['ck-sekmeler', 'av-serit', 'ed-sekme', 'data-av-sekme', 'data-ed-sekme', 'data-av-gecis', 'aivideo-sekme.js', 'editor-sekme.js']) assert.equal(H.includes(y), false, ad + ': ' + y);
  }
  assert.equal(existsSync(new URL('assets/editor-sekme.js', kok)), false, 'editor-sekme.js kaldırıldı (aivideo-sekme.js oldu)');
});

test('CSS: şerit .av-serit (aivideo.css), yalnız belirteç; aria-current boyanır; Viral Pro sekmesinde paylaş kartı gizli; editor.css şeritsiz', () => {
  const AV = oku('assets/aivideo.css'), ED = oku('assets/editor.css'), PRO = oku('assets/aivideo-pro.css');
  assert.ok(AV.startsWith('/*') && /f19 \(E1r\)/.test(AV.slice(0, 600)), 'aivideo.css başlık notu f19');
  assert.ok(AV.includes('.av-serit .ck-sekme{flex-direction:column;align-items:flex-start;justify-content:center;gap:var(--ck-s2);padding:var(--ck-s8) var(--ck-s12);text-decoration:none;color:var(--ck-mute)}'), 'etkin olmayan sekme kit soluk rengi');
  assert.ok(AV.includes('.av-serit .ck-sekme[aria-current="page"]{color:var(--ck-fg);border-bottom-color:var(--ck-brand-mark)}'));
  assert.ok(AV.includes('@media (forced-colors:active){.av-serit .ck-sekme[aria-current="page"]{border-color:Highlight;color:Highlight}}'), 'zorunlu renk');
  assert.ok(AV.includes('.av-serit[hidden]{display:none}'));
  assert.ok(AV.includes('.av-serit-not{') && AV.includes('.av-serit-ad{'));
  assert.ok(AV.includes('#icerik[data-av-sekme="viral-pro"] .av-paylas{display:none}'));
  // .av-sekme aivideo-arayuz'un sekme düğmeleridir; E1r şerit kuralları o sınıfa eklenmez (çakışma: inline-flex/padding/imleç şeride binerdi)
  for (const k of ['.av-sekme{min-width:0', '.av-sekme .ck-sekme', '.av-sekme-ad{', '.av-sekme-not{', '.ed-sekme']) assert.equal(AV.includes(k), false, k);
  assert.equal(/ed-sekme|ck-sekmeler/.test(ED), false, 'editor.css şerit kuralı taşımaz');
  assert.ok(ED.startsWith('/* editor.css?v=f5'));
  assert.ok(!/z-index\s*:\s*-?\d/.test(AV), 'sayısal z-index yok');
  const serit = AV.split('\n').filter((l) => l.includes('av-serit')).join('\n');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|\brgba?\(/.test(serit), 'şerit kurallarında ham renk yok');
  assert.ok(PRO.includes('.avp-panel{') && !PRO.includes('avp-kart'), 'pro: kart çerçevesi yok');
});

test('arayüz: kur() #avp-panel içine kurar, insertBefore yok; vp-kapi #avp-panel ister, Pro varlıkları V p5; HTML dizesi yok', () => {
  const A = oku('assets/aivideo-pro-arayuz.js');
  assert.ok(A.includes("d.getElementById('avp-panel')"));
  assert.ok(!A.includes('insertBefore') && !A.includes("'avp-kart'"));
  assert.ok(KAPI_JS.includes("var V = 'p5'"));
  assert.ok(KAPI_JS.includes("!d.getElementById('avp-panel')"));
  assert.equal(KAPI_JS.includes('aivideo-pro'), false);
  assert.ok(KAPI_JS.includes("'nav.av-serit a[data-av-sekme]'") && KAPI_JS.includes("d.querySelector('nav.av-serit')"));
  assert.equal(/ed-sekme|SmcEdSekme/.test(KAPI_JS + SEKME_JS), false, 'E2 Editör şeridi adları yok');
  assert.ok(SEKME_JS.startsWith('/* aivideo-sekme.js?v=f1'));
  for (const s of [SEKME_JS, KAPI_JS]) assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|document\.write/.test(s));
});

// ───────────────────────── sahte DOM ─────────────────────────
let belge = null;
function oge(tag, attrs = {}, hidden = false) {
  const n = {
    tag, attrs: { ...attrs }, hidden, children: [], className: '', _t: '', dinle: {},
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
    get firstChild() { return this.children[0] || null; },
    focus() { belge.aktif = this; },
    closest(s) { return s === 'nav.av-serit a[data-av-sekme]' && this.attrs['data-av-sekme'] ? this : null; },
    addEventListener(t, fn) { (this.dinle[t] ||= []).push(fn); },
    querySelector() { return null; }, querySelectorAll() { return []; },
    scrollLeft: 0, clientWidth: 400, scrollWidth: 400, offsetLeft: 0, offsetWidth: 80,
  };
  Object.defineProperty(n, 'textContent', { get() { return n._t; }, set(v) { n._t = String(v); n.children = []; } });
  return n;
}
function sayfa({ lang = 'tr', arama = '', depo = {}, hak = null } = {}) {
  const sekmeler = [
    oge('a', { 'data-av-sekme': 'ai-video', href: '/ai-video', 'aria-current': 'page' }),
    oge('a', { 'data-av-sekme': 'viral-pro', href: '/ai-video?sekme=viral-pro' }),
  ];
  const liste = oge('div'), nav = oge('nav', { 'data-viralpro': '' }, true);
  nav.querySelector = (s) => (s === '.ck-sekmeler__liste' ? liste : s === '[aria-current="page"]' ? sekmeler.find((a) => a.attrs['aria-current'] === 'page') || null : null);
  nav.querySelectorAll = (s) => { assert.equal(s, 'a[data-av-sekme]'); return sekmeler; };
  const ids = { 'aivideo-kok': oge('div'), 'avp-panel': oge('section', { 'aria-label': 'Viral Pro' }, true), icerik: oge('main') };
  const dinle = {}, head = [], body = [], adres = [], wdinle = {};
  const document = {
    aktif: null, get activeElement() { return this.aktif; },
    documentElement: { getAttribute: () => lang },
    querySelector: (s) => (s === 'nav.av-serit' ? nav : null),
    querySelectorAll: (s) => (s === 'nav.av-serit a[data-av-sekme]' ? sekmeler : []),
    getElementById: (id) => ids[id] || null,
    createElement: (t) => oge(t),
    head: { appendChild: (e) => head.push(e) }, body: { appendChild: (e) => body.push(e) },
    addEventListener: (t, fn) => { (dinle[t] ||= []).push(fn); },
    dispatchEvent: (e) => { for (const fn of dinle[e.type] || []) fn(e); },
  };
  belge = document;
  const m = new Map(Object.entries(depo));
  const location = { pathname: lang === 'en' ? '/en/ai-video' : '/ai-video', search: arama, hash: '' };
  const zaman = [];
  const window = {
    location, sessionStorage: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) },
    localStorage: { getItem: () => null },
    history: { state: null, replaceState(s, t, u) { adres.push(u); const q = u.indexOf('?'); location.search = q < 0 ? '' : u.slice(q).replace(/#.*$/, ''); } },
    addEventListener(t, fn) { (wdinle[t] ||= []).push(fn); },
    setTimeout(fn) { zaman.push(fn); return zaman.length; },
    smcHak: hak || { av: () => 0 },
  };
  const ctx = vm.createContext({ window, document, setTimeout, JSON, Object, Array, String });
  const olay = (type, detail) => document.dispatchEvent({ type, detail });
  const tikla = (a, ek = {}) => { let engel = false; for (const fn of dinle.click || []) fn({ target: a, button: 0, preventDefault() { engel = true; }, ...ek }); return engel; };
  const tus = (key, ek = {}) => { let engel = false; for (const fn of nav.dinle.keydown || []) fn({ key, preventDefault() { engel = true; }, ...ek }); return engel; };
  return { ctx, window, document, nav, liste, sekmeler, ids, head, body, adres, olay, tikla, tus, zaman, wdinle,
    calistir(src) { vm.runInContext(src, ctx); } };
}
const PRO = { bicim: ['ikili_sec'], beta: [], sure_sn: [15], tur_max: 4, gunluk: 10, hak: 0 };
const ad = (s) => s.attrs['data-av-sekme'];
const etkinAd = (S) => (S.sekmeler.find((a) => a.attrs['aria-current'] === 'page') || {}).attrs?.['data-av-sekme'];

test('aivideo-sekme.js: şerit yoksa (editor sayfası) hiçbir şey kurmaz; varsa SmcAvSekme.yenile dışa açık, görünürlüğe dokunmaz', () => {
  const S = sayfa();
  S.document.querySelector = () => null;
  S.calistir(SEKME_JS);
  assert.equal(S.window.SmcAvSekme, undefined);
  const T = sayfa();
  T.calistir(SEKME_JS);
  assert.equal(typeof T.window.SmcAvSekme.yenile, 'function');
  assert.ok(Object.isFrozen(T.window.SmcAvSekme));
  assert.equal(T.nav.hidden, true, 'görünürlük hak-cip vpLink / vp-kapi işidir');
  assert.ok(T.sekmeler.every((a) => a.hidden === false));
});

test('aivideo-sekme.js: klavye ← → Home End sekmeler arasında odak taşır (döngüsel), değiştirici tuşla ve Enter\'da dokunmaz', () => {
  const S = sayfa();
  S.calistir(SEKME_JS);
  S.sekmeler[0].focus();
  assert.equal(S.tus('ArrowRight'), true); assert.equal(ad(S.document.activeElement), 'viral-pro');
  assert.equal(S.tus('ArrowRight'), true); assert.equal(ad(S.document.activeElement), 'ai-video', 'başa döner');
  S.tus('ArrowLeft'); assert.equal(ad(S.document.activeElement), 'viral-pro');
  S.tus('Home'); assert.equal(ad(S.document.activeElement), 'ai-video');
  S.tus('End'); assert.equal(ad(S.document.activeElement), 'viral-pro');
  assert.equal(S.tus('Enter'), false, 'Enter bağlantının kendi işi');
  assert.equal(S.tus('ArrowLeft', { altKey: true }), false, 'Alt+← tarayıcı geri');
  S.document.aktif = null;
  assert.equal(S.tus('ArrowRight'), false, 'odak şeritte değilse dokunmaz');
});

test('aivideo-sekme.js: dar ekranda taşma yönü data-tasma (sag/iki/sol), etkin sekme görünür alana kayar; smc:viralpro yeniden ölçer', () => {
  const S = sayfa();
  S.liste.clientWidth = 160; S.liste.scrollWidth = 300;
  S.sekmeler[1].offsetLeft = 150; S.sekmeler[1].offsetWidth = 150;
  S.calistir(SEKME_JS);
  assert.equal(S.nav.attrs['data-tasma'], 'sag');
  delete S.sekmeler[0].attrs['aria-current'];
  S.sekmeler[1].attrs['aria-current'] = 'page';
  S.window.SmcAvSekme.yenile();
  assert.equal(S.liste.scrollLeft, 140, 'etkin sekmenin sonu görünür');
  assert.equal(S.nav.attrs['data-tasma'], 'sol');
  S.liste.scrollLeft = 50;
  for (const fn of S.liste.dinle.scroll) fn();
  assert.equal(S.nav.attrs['data-tasma'], 'iki');
  S.liste.scrollWidth = 160; S.liste.scrollLeft = 0;
  S.olay('smc:viralpro', { acik: true });
  assert.equal(S.zaman.length, 1, 'görünür olunca bir sonraki karede ölçülür');
  S.zaman[0]();
  assert.equal('data-tasma' in S.nav.attrs, false, 'taşma yok');
  assert.ok((S.wdinle.resize || []).length === 1);
});

test('vp-kapi: Pro yanıtı → şerit görünür; ?sekme=viral-pro → sayfa içi geçiş (kök gizli, panel görünür, aria-current taşınır, URL korunur, Pro yüklenir)', () => {
  const S = sayfa({ arama: '?taslak=abc&sekme=viral-pro', depo: { 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  assert.equal(S.ids['avp-panel'].hidden, true, 'ipucu yok: yanıt beklenir');
  assert.equal(S.nav.hidden, true);
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(S.nav.hidden, false, 'şerit görünür');
  assert.equal(S.ids['aivideo-kok'].hidden, true);
  assert.equal(S.ids['avp-panel'].hidden, false);
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.ids.icerik.attrs['data-av-sekme'], 'viral-pro', 'paylaş kartı CSS ile gizlenir');
  assert.equal(S.adres.length, 0, 'zaten doğru URL: replaceState yok');
  assert.equal(S.head.length + S.body.length, 4, 'Pro stili + 3 betik');
  assert.equal(S.ids['avp-panel'].children[0].attrs.role, 'status', 'yüklenirken durum satırı');
  // AI Video sekmesine tıkla → geri, URL'den yalnız sekme parametresi silinir
  assert.equal(S.tikla(S.sekmeler[0]), true, 'sayfa yeniden yüklenmez');
  assert.equal(S.ids['aivideo-kok'].hidden, false); assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(etkinAd(S), 'ai-video');
  assert.equal(S.ids.icerik.attrs['data-av-sekme'], undefined);
  assert.deepEqual(S.adres, ['/ai-video?taslak=abc']);
  assert.equal(S.nav.hidden, false, 'AI Video sekmesinde de şerit kalır');
  // Viral Pro'ya tıkla → parametre eklenir
  assert.equal(S.tikla(S.sekmeler[1]), true);
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.adres.at(-1), '/ai-video?taslak=abc&sekme=viral-pro');
  // değiştirici tuşla tıklama tarayıcıya kalır (yeni sekme)
  assert.equal(S.tikla(S.sekmeler[0], { metaKey: true }), false);
});

test('vp-kapi: Pro yanıtı ?sekme olmadan → şerit görünür ama AI Video etkin kalır, Pro varlıkları yine yüklenir', () => {
  const S = sayfa({ depo: { 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(S.nav.hidden, false);
  assert.equal(etkinAd(S), 'ai-video');
  assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(S.adres.length, 0);
});

test('vp-kapi: hak yoksa ?sekme=viral-pro silinir, AI Video sekmesine düşülür, şerit gizli kalır; tıklama engellenmez', () => {
  const S = sayfa({ arama: '?sekme=viral-pro&yeni=1' });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo: { acik: true } });
  assert.deepEqual(S.adres, ['/ai-video?yeni=1']);
  assert.equal(S.ids['aivideo-kok'].hidden, false); assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(etkinAd(S), 'ai-video');
  assert.equal(S.nav.hidden, true, 'tek sekmelik şerit yok');
  assert.equal(S.head.length + S.body.length, 0);
  assert.equal(S.tikla(S.sekmeler[1]), false, 'hak yok: geçiş yok');
});

test('vp-kapi: ipucu (smc-viralpro + smc-aivideo) ile yanıt beklenmeden geçilir; yanıt hayır derse geri düşülür, şerit gizlenir (EN ?tab=)', () => {
  const S = sayfa({ lang: 'en', arama: '?tab=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  assert.equal(S.ids['avp-panel'].hidden, false);
  assert.equal(S.nav.hidden, false);
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.ids['avp-panel'].children[0].textContent, 'Loading Viral Pro…');
  S.window.smcHak.av({ aivideo: { acik: true } });
  assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(etkinAd(S), 'ai-video');
  assert.deepEqual(S.adres, ['/en/ai-video']);
  assert.equal(S.nav.hidden, true);
});

test('vp-kapi: EN tıklamada ?tab=viral-pro yazar; #avp-panel yoksa (eski sayfa) hiçbir şey yapmaz', () => {
  const S = sayfa({ lang: 'en' });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(S.tikla(S.sekmeler[1]), true);
  assert.deepEqual(S.adres, ['/en/ai-video?tab=viral-pro']);
  const E = sayfa({ arama: '?sekme=viral-pro' });
  delete E.ids['avp-panel'];
  E.calistir(KAPI_JS);
  E.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(E.head.length + E.body.length, 0);
  assert.equal(E.ids['aivideo-kok'].hidden, false);
});

test('vp-kapi (E1r inceleme): tıklama geçmişe yazar (pushState), Geri/İleri popstate ile sekme değişir; başlık + #durum duyurusu; odak sekmede', () => {
  const S = sayfa({ depo: { 'smc-aivideo': '1' } });
  const yigin = [];
  S.window.history.pushState = (s, t, u) => { yigin.push([s, u]); const q = u.indexOf('?'); S.window.location.search = q < 0 ? '' : u.slice(q); };
  S.document.title = 'AI Video · Social Media Corner';
  S.ids.durum = oge('p');
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo_pro: PRO });
  S.sekmeler[1].focus();
  assert.equal(S.tikla(S.sekmeler[1]), true);
  assert.equal(JSON.stringify(yigin), JSON.stringify([[{ avSekme: 'viral-pro' }, '/ai-video?sekme=viral-pro']]), 'yeni geçmiş kaydı');
  assert.equal(S.adres.length, 0, 'tıklamada replaceState yok');
  assert.equal(S.document.title, 'Viral Pro · AI Video · Social Media Corner');
  assert.equal(S.ids.durum.textContent, 'Viral Pro sekmesi açık');
  assert.equal(ad(S.document.activeElement), 'viral-pro', 'odak tıklanan sekmede kalır');
  // Geri: adres sekmesiz → AI Video, yeni kayıt yazılmaz
  S.window.location.search = '';
  for (const fn of S.wdinle.popstate || []) fn({ state: null });
  assert.equal(etkinAd(S), 'ai-video');
  assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(S.document.title, 'AI Video · Social Media Corner');
  assert.equal(yigin.length, 1); assert.equal(S.adres.length, 0);
  // İleri: adres yine viral-pro
  S.window.location.search = '?sekme=viral-pro';
  for (const fn of S.wdinle.popstate || []) fn({ state: { avSekme: 'viral-pro' } });
  assert.equal(etkinAd(S), 'viral-pro');
  // hak yoksa popstate Viral Pro'ya geçmez
  const H = sayfa({ arama: '?sekme=viral-pro' });
  H.calistir(SEKME_JS); H.calistir(KAPI_JS);
  H.window.smcHak.av({ aivideo: { acik: true } });
  for (const fn of H.wdinle.popstate || []) fn({ state: null });
  assert.equal(etkinAd(H), 'ai-video');
});

test('vp-kapi (E1r inceleme): Pro betiği yüklenemezse bekleme satırı yerine hata bloğu (role=alert, Tekrar dene + AI Video\'ya dön); Pro arayüzü kurulduysa dokunmaz', () => {
  const S = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  const panel = S.ids['avp-panel'];
  assert.equal(panel.children[0].attrs['data-vp-yukle'], '', 'yükleme satırı işaretli');
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(S.body.length, 3);
  assert.equal(typeof S.body[2].onerror, 'function', 'betik hatası dinlenir');
  S.body[2].onerror();
  const k = panel.children[0];
  assert.equal(k.className, 'avp-hata'); assert.equal(k.attrs.role, 'alert');
  assert.equal(k.children[0].textContent, 'Viral Pro açılamadı. Bağlantını kontrol edip tekrar dene.');
  const [tekrar, don] = k.children[1].children;
  assert.equal(tekrar.textContent, 'Tekrar dene'); assert.equal(don.textContent, "AI Video'ya dön");
  assert.equal(tekrar.type, 'button'); assert.equal(tekrar.className, 'btn btn-ana'); assert.equal(don.className, 'btn btn-cizgi');
  don.dinle.click[0]();
  assert.equal(etkinAd(S), 'ai-video'); assert.equal(panel.hidden, true);
  assert.equal(ad(S.document.activeElement), 'ai-video', 'odak AI Video sekmesine');
  // Pro arayüzü paneli doldurduysa (yükleme satırı yok) hata bloğu gelmez
  const T = sayfa({ lang: 'en', arama: '?tab=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  T.calistir(SEKME_JS); T.calistir(KAPI_JS);
  T.window.smcHak.av({ aivideo_pro: PRO });
  T.ids['avp-panel'].textContent = '';
  T.ids['avp-panel'].appendChild(oge('div'));
  T.body[0].onerror();
  assert.notEqual(T.ids['avp-panel'].children[0].className, 'avp-hata');
  // EN metni
  const E = sayfa({ lang: 'en', arama: '?tab=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  E.calistir(SEKME_JS); E.calistir(KAPI_JS);
  E.window.smcHak.av({ aivideo_pro: PRO });
  E.body[0].onerror();
  assert.equal(E.ids['avp-panel'].children[0].children[0].textContent, "Viral Pro couldn't load. Check your connection and try again.");
});

test('E1r inceleme CSS + Viral tek yer + pencere düğme rengi', () => {
  const AV = oku('assets/aivideo.css'), AVJ = oku('assets/aivideo.js'), EK = oku('assets/aivideo-editore.js');
  assert.ok(AV.includes('@media (max-width:560px){.av-serit .ck-sekme{flex:1 1 0;min-width:0;white-space:normal}}'), 'dar ekranda iki sekme sığar');
  assert.ok(AV.includes('#icerik[data-av-sekme="viral-pro"] .st-bas p{display:none}'), 'AI Video açıklaması Viral Pro sekmesinde gizli');
  assert.ok(AV.includes('.avp-hata{') && AV.includes('.av-ed-dlg .ck-btn{color:var(--_fg)}'));
  assert.ok(EK.includes("dlg=el('dialog','ck-modal av-ed-dlg')"));
  assert.ok(AVJ.includes('vrA.goster(VRM.kipGoster(q)&&!(q&&q.aivideo_pro&&Array.isArray(q.aivideo_pro.bicim)&&q.aivideo_pro.bicim.length>0))'), 'Pro hesapta viral anahtarı gizli');
});
