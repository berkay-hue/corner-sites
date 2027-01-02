// SMC E1r (21.12, UX-PLAN §10): AI Video sayfasının alt sekme şeridi (AI Video | Viral Pro). Editör ayrı üründür, şeridi yoktur.
// - ai-video.html + en/ai-video.html: H1 bloğunun altında <div class="ck-sekmeler av-serit" data-viralpro hidden> içinde kit APG
//   sekmesi (.ck-sekmeler__liste role="tablist" aria-label; <a role="tab" id aria-controls aria-selected>, href yedek yol), her sekmede
//   ad + bir satır açıklama, AI Video aria-selected="true"; #avp-panel role=tabpanel; şeridin tamamı Pro hakkıyla görünür
//   (hak-cip vpLink [data-viralpro]); tek h1, "aivideo-pro" yok, satır içi stil/betik yok; aivideo-sekme.js?v=f1 (defer, tek).
// - editor.html + en/editor.html: şerit, sekme bağlantısı ve aivideo-sekme.js yok.
// - .av-serit sınıfı aivideo-arayuz'un .av-sekme düğmeleriyle çakışmaz (eski .av-sekme kuralları şeride uygulanmaz).
// - aivideo-sekme.js vm'de: ← → Home End ve data-tasma kitindir (bilesenler.js); dosya yalnız etkin sekmeyi görünür alana kaydırır.
// - İnceleme 2: kit ck-sekme olayı geçişi yapar; #aivideo-kok yalnız şerit görünürken tabpanel; Geri/İleri ve hak yokken düşüş
//   #durum'a duyurulur; bekleme süresi Viral Pro gizliyken dolarsa sekme yeniden açılınca hata bloğu hemen gelir.
// - aivideo-vp-kapi.js (p7) vm'de: Pro yanıtı → şerit görünür; ?sekme=viral-pro hak varsa sayfa içi geçiş (replaceState, yeniden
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
  test(`${ad}: AI Video | Viral Pro şeridi H1 altında, kit APG sekmesi (2 sekme + açıklama), AI Video etkin, şerit Pro hakkıyla görünür`, () => {
    const H = oku(ad), on = en ? '/en' : '';
    const m = H.match(/<div class="ck-sekmeler av-serit" data-viralpro hidden><div class="ck-sekmeler__liste" role="tablist" aria-label="([^"]+)">([^]*?)<\/div><\/div>/);
    assert.ok(m, 'şerit');
    assert.equal(m[1], en ? 'AI Video sections' : 'AI Video bölümleri');
    assert.equal(H.split('av-serit"').length - 1, 1, 'tek şerit');
    const a = [...m[2].matchAll(/<a class="ck-sekme" id="([^"]+)" role="tab" href="([^"]+)" data-av-sekme="([^"]+)" aria-controls="([^"]+)"([^>]*)><span class="av-serit-ad">([^<]+)<\/span><span class="av-serit-not">([^<]+)<\/span><\/a>/g)];
    // kayma: [1]=id [2]=href [3]=ad [4]=aria-controls [5]=kalan öznitelik [6]=görünen ad [7]=açıklama
    for (const x of a) x.splice(1, 7, x[2], x[3], x[5], x[6], x[7], x[1], x[4]);
    assert.equal(a.length, 2);
    assert.deepEqual(a.map((x) => x[1]), [on + '/ai-video', on + (en ? '/ai-video?tab=viral-pro' : '/ai-video?sekme=viral-pro')]);
    assert.deepEqual(a.map((x) => x[2]), ['ai-video', 'viral-pro']);
    assert.deepEqual(a.map((x) => x[4]), ['AI Video', 'Viral Pro']);
    assert.deepEqual(a.map((x) => x[5]), en ? ['Scene video from your text', 'Short video from viral formats'] : ['Metninden sahneli video', 'Viral kalıplarla kısa video']);
    assert.deepEqual(a.map((x) => x[3]), [' aria-selected="true"', ' aria-selected="false" tabindex="-1"'], 'AI Video etkin, gezici tabindex; sekmeler ayrıca gizlenmez (şerit bütün olarak gizli)');
    assert.deepEqual(a.map((x) => x[6]), ['avs-ai-video', 'avs-viral-pro']);
    assert.deepEqual(a.map((x) => x[7]), ['aivideo-kok', 'avp-panel'], 'aria-controls paneller');
    for (const x of a) assert.ok(H.includes(`id="${x[7]}"`), x[7] + ' sayfada');
    assert.equal(m[0].includes('aria-current'), false, 'sekmede aria-current yok (seçim aria-selected)');
    assert.equal(H.includes('<nav class="ck-sekmeler av-serit"'), false, 'sekme şeridi gezinme (nav) değil');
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

  test(`${ad}: #avp-panel #aivideo-kok ardından boş ve gizli; sıra aivideo.js f39 → aivideo-sekme f1 → vp-kapi p7; aivideo.css f19`, () => {
    const H = oku(ad);
    const k = H.indexOf('<div id="aivideo-kok"></div>'), p = H.indexOf('<section class="avp-panel ck-sekme-panel" id="avp-panel" role="tabpanel" aria-labelledby="avs-viral-pro" tabindex="0" hidden></section>');
    assert.ok(k > 0 && p > k, 'panel kökten sonra');
    assert.ok(!H.includes('id="av-paylas"'), 'AX6: paylaş kartı HTML\'de yok (aivideo-paylas.js düzenleyicide kurar)');
    const av = H.indexOf('/assets/aivideo.js?v=f105'), es = H.indexOf('/assets/aivideo-sekme.js?v=f1'), vp = H.indexOf('/assets/aivideo-vp-kapi.js?v=p107');
    assert.ok(av > 0 && es > av && vp > es, 'sıra: aivideo.js → aivideo-sekme.js → vp-kapi');
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f75">'));
  });
}

test('editor.html + en/editor.html: sekme şeridi yok (§10: Editör ayrı ürün, Projeler sekmesi yok), aivideo-sekme.js yüklenmez', () => {
  for (const ad of ['editor.html', 'en/editor.html']) {
    const H = oku(ad);
    for (const y of ['ck-sekmeler', 'av-serit', 'ed-sekme', 'data-av-sekme', 'data-ed-sekme', 'data-av-gecis', 'aivideo-sekme.js', 'editor-sekme.js']) assert.equal(H.includes(y), false, ad + ': ' + y);
  }
  assert.equal(existsSync(new URL('assets/editor-sekme.js', kok)), false, 'editor-sekme.js kaldırıldı (aivideo-sekme.js oldu)');
});

test('CSS: şerit .av-serit (aivideo.css), yalnız belirteç; aria-selected boyanır; Viral Pro sekmesinde paylaş kartı gizli; editor.css şeritsiz', () => {
  const AV = oku('assets/aivideo.css'), ED = oku('assets/editor.css'), PRO = oku('assets/aivideo-pro.css');
  assert.ok(AV.startsWith('/*') && /f19 \(E1r\)/.test(AV.slice(0, 600)), 'aivideo.css başlık notu f19');
  assert.ok(AV.includes('.av-serit .ck-sekme{flex-direction:column;align-items:flex-start;justify-content:center;gap:var(--ck-s2);padding:var(--ck-s8) var(--ck-s12);text-decoration:none;color:var(--ck-mute)}'), 'etkin olmayan sekme kit soluk rengi');
  assert.ok(AV.includes('.av-serit .ck-sekme[aria-selected="true"]{color:var(--ck-fg);border-bottom-color:var(--ck-brand-mark)}'));
  assert.ok(AV.includes('@media (forced-colors:active){.av-serit .ck-sekme[aria-selected="true"]{border-color:Highlight;color:Highlight}}'), 'zorunlu renk');
  assert.ok(AV.includes('#aivideo-kok[role="tabpanel"]:focus-visible{outline-offset:var(--ck-s4);border-radius:var(--ck-r)}'), 'kök panel odak halkası');
  assert.equal(AV.includes('.av-serit .ck-sekme[aria-current'), false, 'eski aria-current kuralı yok');
  assert.ok(AV.includes('.av-serit[hidden]{display:none}'));
  assert.ok(AV.includes('.av-serit-not{') && AV.includes('.av-serit-ad{'));
  assert.ok(AV.includes('#icerik[data-av-sekme="viral-pro"] .av-paylas{display:none}'));
  // .av-sekme aivideo-arayuz'un sekme düğmeleridir; E1r şerit kuralları o sınıfa eklenmez (çakışma: inline-flex/padding/imleç şeride binerdi)
  for (const k of ['.av-sekme{min-width:0', '.av-sekme .ck-sekme', '.av-sekme-ad{', '.av-sekme-not{', '.ed-sekme']) assert.equal(AV.includes(k), false, k);
  assert.equal(/ed-sekme|ck-sekmeler/.test(ED), false, 'editor.css şerit kuralı taşımaz');
  assert.ok(ED.startsWith('/* editor.css?v=f31'));
  assert.ok(!/z-index\s*:\s*-?\d/.test(AV), 'sayısal z-index yok');
  const serit = AV.split('\n').filter((l) => l.includes('av-serit')).join('\n');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|\brgba?\(/.test(serit), 'şerit kurallarında ham renk yok');
  assert.ok(PRO.includes('.avp-panel{') && !PRO.includes('avp-kart'), 'pro: kart çerçevesi yok');
});

test('arayüz: kur() #avp-panel içine kurar, insertBefore yok; vp-kapi #avp-panel ister, Pro varlıkları V p7 (arayüz VA p8); HTML dizesi yok', () => {
  const A = oku('assets/aivideo-pro-arayuz.js');
  assert.ok(A.includes("d.getElementById('avp-panel')"));
  assert.ok(!A.includes('insertBefore') && !A.includes("'avp-kart'"));
  assert.ok(KAPI_JS.includes("var V = 'p55', VC = 'p59', VA = 'p81'") && KAPI_JS.includes("'-arayuz.js?v=' + VA"));
  assert.ok(KAPI_JS.includes("!d.getElementById('avp-panel')"));
  assert.equal(KAPI_JS.includes('aivideo-pro'), false);
  assert.ok(KAPI_JS.includes("'.av-serit [role=\"tab\"][data-av-sekme]'") && KAPI_JS.includes("d.querySelector('.av-serit')"));
  assert.ok(KAPI_JS.includes("d.addEventListener('ck-sekme'") && KAPI_JS.includes("d.addEventListener('DOMContentLoaded', kokRol)"), 'kit olayı + kök rolü');
  assert.equal(/aria-current/.test(KAPI_JS.replace(/\/\*[^]*?\*\//g, '')) || /keydown|ArrowRight/.test(SEKME_JS), false, 'aria-current ve klavye kodu yok (kitin işi)');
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
    insertBefore(c, ref) { const i = this.children.indexOf(ref); this.children.splice(i < 0 ? this.children.length : i, 0, c); c.parentNode = this; if (c.id && belge) belge.kayit[c.id] = c; return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; if (c.id && belge) delete belge.kayit[c.id]; return c; },
    get firstChild() { return this.children[0] || null; },
    focus() { belge.aktif = this; },
    closest(s) {
      if (!this.attrs['data-av-sekme']) return null;
      return s === '.av-serit [role="tab"][data-av-sekme]' ? this : s === '.av-serit' ? belge.querySelector('.av-serit') : null;
    },
    addEventListener(t, fn) { (this.dinle[t] ||= []).push(fn); },
    querySelector() { return null; }, querySelectorAll() { return []; },
    scrollLeft: 0, clientWidth: 400, scrollWidth: 400, offsetLeft: 0, offsetWidth: 80,
  };
  Object.defineProperty(n, 'textContent', { get() { return n._t; }, set(v) { n._t = String(v); n.children = []; } });
  return n;
}
function sayfa({ lang = 'tr', arama = '', depo = {}, hak = null } = {}) {
  const sekmeler = [
    oge('a', { 'data-av-sekme': 'ai-video', id: 'avs-ai-video', role: 'tab', href: '/ai-video', 'aria-controls': 'aivideo-kok', 'aria-selected': 'true' }),
    oge('a', { 'data-av-sekme': 'viral-pro', id: 'avs-viral-pro', role: 'tab', href: '/ai-video?sekme=viral-pro', 'aria-controls': 'avp-panel', 'aria-selected': 'false', tabindex: '-1' }),
  ];
  const liste = oge('div', { role: 'tablist' }), nav = oge('div', { 'data-viralpro': '' }, true);
  nav.querySelector = (s) => (s === '[role="tablist"]' ? liste : s === '[role="tab"][aria-selected="true"]' ? sekmeler.find((a) => a.attrs['aria-selected'] === 'true') || null : null);
  nav.querySelectorAll = () => sekmeler;
  const ids = { 'aivideo-kok': oge('div'), 'avp-panel': oge('section', { role: 'tabpanel', 'aria-labelledby': 'avs-viral-pro', tabindex: '0' }, true), icerik: oge('main') };
  ids.icerik.appendChild(ids['aivideo-kok']); ids.icerik.appendChild(ids['avp-panel']);
  const kayit = {};
  const dinle = {}, head = [], body = [], adres = [], wdinle = {};
  const document = {
    aktif: null, get activeElement() { return this.aktif; },
    documentElement: { getAttribute: () => lang },
    querySelector: (s) => (s === '.av-serit' ? nav : null),
    querySelectorAll: (s) => (s === '.av-serit [role="tab"][data-av-sekme]' ? sekmeler : []),
    kayit, getElementById: (id) => ids[id] || kayit[id] || null,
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
  // kit bilesenler.js etkin(): aria-selected + gezici tabindex + aria-controls paneli, odak, sonra ck-sekme olayı (kabarcıklı)
  const kit = (a) => {
    for (const x of sekmeler) {
      const bu = x === a; x.attrs['aria-selected'] = bu ? 'true' : 'false'; x.tabIndex = bu ? 0 : -1;
      const p = ids[x.attrs['aria-controls']]; if (p) p.hidden = !bu;
    }
    a.focus();
    document.dispatchEvent({ type: 'ck-sekme', detail: { sekme: a } });
  };
  const hazir = () => { for (const fn of dinle.DOMContentLoaded || []) fn({ type: 'DOMContentLoaded' }); };
  return { ctx, window, document, nav, liste, sekmeler, ids, head, body, adres, olay, tikla, kit, hazir, zaman, wdinle,
    calistir(src) { vm.runInContext(src, ctx); } };
}
const PRO = { bicim: ['ikili_sec'], beta: [], sure_sn: [15], tur_max: 4, gunluk: 10, hak: 0 };
const ad = (s) => s.attrs['data-av-sekme'];
const etkinAd = (S) => {
  const l = S.sekmeler.filter((a) => a.attrs['aria-selected'] === 'true');
  assert.ok(l.length <= 1, 'tek seçili sekme');
  return l[0]?.attrs['data-av-sekme'];
};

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

test('aivideo-sekme.js: klavye ve taşma maskesi kitindir; etkin sekme dar ekranda görünür alana kayar, smc:viralpro yeniden ölçer', () => {
  const S = sayfa();
  S.liste.clientWidth = 160; S.liste.scrollWidth = 300;
  S.sekmeler[1].offsetLeft = 150; S.sekmeler[1].offsetWidth = 150;
  S.calistir(SEKME_JS);
  assert.equal(S.liste.scrollLeft, 0, 'AI Video etkin: kayma yok');
  assert.equal(Object.keys(S.liste.dinle).length + Object.keys(S.nav.dinle).length, 0, 'tuş/kaydırma dinleyicisi yok (kit bağlar)');
  assert.equal('data-tasma' in S.nav.attrs, false, 'data-tasma kitin');
  S.sekmeler[0].attrs['aria-selected'] = 'false';
  S.sekmeler[1].attrs['aria-selected'] = 'true';
  S.window.SmcAvSekme.yenile();
  assert.equal(S.liste.scrollLeft, 140, 'etkin sekmenin sonu görünür');
  S.sekmeler[0].attrs['aria-selected'] = 'true'; S.sekmeler[1].attrs['aria-selected'] = 'false';
  S.olay('smc:viralpro', { acik: true });
  assert.equal(S.zaman.length, 1, 'görünür olunca bir sonraki karede ölçülür');
  S.zaman[0]();
  assert.equal(S.liste.scrollLeft, 0, 'AI Video başa kayar');
  S.liste.scrollWidth = 160; S.liste.scrollLeft = 5;
  S.window.SmcAvSekme.yenile();
  assert.equal(S.liste.scrollLeft, 5, 'taşma yoksa dokunmaz');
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
  assert.equal(S.head.length + S.body.length, 7, 'Pro stili + 6 betik (vpux214: Projeler, vpux215: devam, vpux217: ses)');
  const yk = S.ids['avp-panel'].children[0];
  assert.equal(yk.attrs['data-vp-yukle'], '', 'yüklenirken tek bekleme bloğu');
  assert.equal(yk.children[0].attrs.role, undefined, 'meşgul panelde rol yok (#durum\'dan duyurulur)'); assert.equal(yk.children[0].textContent, 'Viral Pro yükleniyor…', 'tek metin');
  assert.equal(S.ids['avp-panel'].attrs['aria-busy'], 'true');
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
  assert.equal(S.ids['avp-panel'].children[0].children[0].textContent, 'Loading Viral Pro…');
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

test('vp-kapi (E1r inceleme): tıklama geçmişe yazar (pushState), Geri/İleri popstate ile sekme değişir; başlık; #durum duyurusu Geri/İleri\'de; odak sekmede', () => {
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
  assert.equal(S.ids.durum.textContent, 'Viral Pro yükleniyor…', 'tıklamada sekme adı duyurulmaz (odaktaki seçim okunur), yalnız yükleme durumu bir kez');
  assert.equal(ad(S.document.activeElement), 'viral-pro', 'odak tıklanan sekmede kalır');
  // Geri: adres sekmesiz → AI Video, yeni kayıt yazılmaz
  S.window.location.search = '';
  for (const fn of S.wdinle.popstate || []) fn({ state: null });
  assert.equal(etkinAd(S), 'ai-video');
  assert.equal(S.ids['avp-panel'].hidden, true);
  assert.equal(S.document.title, 'AI Video · Social Media Corner');
  assert.equal(S.ids.durum.textContent, 'AI Video sekmesi açık', 'Geri ekran okuyucuya duyurulur');
  assert.equal(S.sekmeler[0].tabIndex, 0); assert.equal(S.sekmeler[1].tabIndex, -1, 'gezici tabindex');
  assert.equal(yigin.length, 1); assert.equal(S.adres.length, 0);
  // İleri: adres yine viral-pro
  S.window.location.search = '?sekme=viral-pro';
  for (const fn of S.wdinle.popstate || []) fn({ state: { avSekme: 'viral-pro' } });
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.ids.durum.textContent, 'Viral Pro sekmesi açık');
  // hak yoksa popstate Viral Pro'ya geçmez
  const H = sayfa({ arama: '?sekme=viral-pro' });
  H.calistir(SEKME_JS); H.calistir(KAPI_JS);
  H.window.smcHak.av({ aivideo: { acik: true } });
  for (const fn of H.wdinle.popstate || []) fn({ state: null });
  assert.equal(etkinAd(H), 'ai-video');
});

test('vp-kapi (E1r inceleme): Pro betiği yüklenemezse bekleme satırı yerine hata bloğu (role=alert, Yeniden dene + AI Video\'ya dön); Pro arayüzü kurulduysa dokunmaz', () => {
  const S = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  const panel = S.ids['avp-panel'];
  assert.equal(panel.children[0].attrs['data-vp-yukle'], '', 'yükleme satırı işaretli');
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(S.body.length, 6);
  assert.equal(typeof S.body[2].onerror, 'function', 'betik hatası dinlenir');
  S.body[2].onerror();
  const k = panel.children[0];
  assert.equal(k.className, 'ck-durum ck-durum--hata avp-durum-kutu'); assert.equal(k.children[0].attrs.role, 'alert', 'rol yalnız başlık + metin sarmalında');
  assert.equal(k.children[0].children[0].textContent, 'Viral Pro açılamadı');
  assert.equal(k.children[0].children[1].textContent, 'Bağlantını kontrol edip yeniden dene.');
  const [tekrar, don] = k.children[1].children;
  assert.equal(tekrar.textContent, 'Yeniden dene'); assert.equal(don.textContent, "AI Video’ya dön");
  assert.equal(tekrar.type, 'button'); assert.equal(tekrar.className, 'btn btn-ana'); assert.equal(don.className, 'btn btn-cizgi');
  assert.equal(tekrar.attrs['data-birincil'], '', 'tek birincil');
  assert.equal(k.children[2].className, 'ck-durum__kod'); assert.equal(k.children[2].textContent, 'Kod: VP-BTK');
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
  assert.notEqual(T.ids['avp-panel'].children[0].attrs['data-kod'], 'vp_betik');
  // EN metni
  const E = sayfa({ lang: 'en', arama: '?tab=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  E.calistir(SEKME_JS); E.calistir(KAPI_JS);
  E.window.smcHak.av({ aivideo_pro: PRO });
  E.body[0].onerror();
  assert.equal(E.ids['avp-panel'].children[0].children[0].children[0].textContent, "Viral Pro couldn’t load");
  assert.equal(E.ids['avp-panel'].children[0].children[0].children[1].textContent, 'Check your connection and try again.');
  assert.equal(E.ids['avp-panel'].children[0].children[2].textContent, 'Code: VP-BTK');
});

test('E1r inceleme CSS + Viral tek yer + pencere düğme rengi', () => {
  const AV = oku('assets/aivideo.css'), AVJ = oku('assets/aivideo.js'), EK = oku('assets/aivideo-editore.js');
  assert.ok(AV.includes('@media (max-width:560px){.av-serit .ck-sekme{flex:1 1 0;min-width:0;white-space:normal}}'), 'dar ekranda iki sekme sığar');
  assert.ok(!AV.includes('.st-bas p'), 'AX10: açıklama .st-bas\'ta yok (formda); Viral Pro gizleme kuralı gereksizleşti');
  assert.ok(!AV.includes('.avp-hata') && AV.includes('.av-ed-dlg .ck-btn{color:var(--_fg)}'), 'eski .avp-hata kuralı kalktı (§15 kodlu kutu)');
  assert.ok(EK.includes("dlg=el('dialog','ck-modal av-ed-dlg')"));
  assert.ok(AVJ.includes('vrA.goster(VRM.kipGoster(q)&&!(q&&q.aivideo_pro&&Array.isArray(q.aivideo_pro.bicim)&&q.aivideo_pro.bicim.length>0))'), 'Pro hesapta viral anahtarı gizli');
});

test('vp-kapi (inceleme 2): kit ck-sekme olayı geçişi yapar (pushState, başlık, panel); aynı sekmede ikinci kez yazmaz; tıklama yedeği çift yazmaz', () => {
  const S = sayfa({ depo: { 'smc-aivideo': '1' } });
  const yigin = [];
  S.window.history.pushState = (s, t, u) => { yigin.push(u); const q = u.indexOf('?'); S.window.location.search = q < 0 ? '' : u.slice(q); };
  S.document.title = 'AI Video · Social Media Corner';
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo_pro: PRO });
  S.kit(S.sekmeler[1]);   // kit: ← → ya da tıklama
  assert.equal(etkinAd(S), 'viral-pro');
  assert.equal(S.ids['aivideo-kok'].hidden, true); assert.equal(S.ids['avp-panel'].hidden, false);
  assert.equal(S.ids.icerik.attrs['data-av-sekme'], 'viral-pro');
  assert.deepEqual(yigin, ['/ai-video?sekme=viral-pro']);
  assert.equal(S.document.title, 'Viral Pro · AI Video · Social Media Corner');
  assert.equal(S.tikla(S.sekmeler[1]), true, 'kitin ardından gelen tıklama yine sayfa yüklemez');
  assert.equal(yigin.length, 1, 'kit olayından sonra tıklama yedeği ikinci kayıt yazmaz');
  S.kit(S.sekmeler[1]);
  assert.equal(yigin.length, 1, 'aynı sekme: yazma yok');
  S.kit(S.sekmeler[0]);
  assert.equal(etkinAd(S), 'ai-video'); assert.deepEqual(yigin.at(-1), '/ai-video');
  // olay şerit dışından gelirse (başka .ck-sekmeler) dokunmaz
  const yabanci = oge('a', { 'data-av-sekme': 'viral-pro' }); yabanci.closest = () => null;
  S.document.dispatchEvent({ type: 'ck-sekme', detail: { sekme: yabanci } });
  assert.equal(etkinAd(S), 'ai-video');
  // hak yoksa kit Viral Pro'yu seçse de AI Video'ya döner
  const H = sayfa();
  H.calistir(SEKME_JS); H.calistir(KAPI_JS);
  H.window.smcHak.av({ aivideo: { acik: true } });
  H.kit(H.sekmeler[1]);
  assert.equal(etkinAd(H), 'ai-video'); assert.equal(H.ids['avp-panel'].hidden, true); assert.equal(H.ids['aivideo-kok'].hidden, false);
});

test('vp-kapi (inceleme 2): #aivideo-kok yalnız şerit görünürken role=tabpanel + aria-labelledby + tabindex=0 (şeritsiz hesapta fazladan Tab durağı yok)', () => {
  const S = sayfa({ depo: { 'smc-aivideo': '1' } });
  S.ids['aivideo-kok'].attrs.tabindex = '0';   // kit ilk bağlamada tabindex koyar
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.hazir();
  const k = S.ids['aivideo-kok'];
  assert.equal(k.getAttribute('role'), null); assert.equal(k.getAttribute('tabindex'), null, 'şerit gizli: kitin tabindex\'i geri alınır');
  const vp = S.ids['avp-panel'];
  assert.equal(vp.getAttribute('role'), null, '§15 inceleme: şerit gizliyken Viral Pro paneli de sahipsiz sekme paneli değil');
  assert.equal(vp.getAttribute('tabindex'), null); assert.equal(vp.getAttribute('aria-labelledby'), null); assert.equal(vp.getAttribute('aria-label'), 'Viral Pro');
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(k.getAttribute('role'), 'tabpanel'); assert.equal(k.getAttribute('aria-labelledby'), 'avs-ai-video'); assert.equal(k.getAttribute('tabindex'), '0');
  assert.equal(vp.getAttribute('role'), 'tabpanel'); assert.equal(vp.getAttribute('aria-labelledby'), 'avs-viral-pro'); assert.equal(vp.getAttribute('tabindex'), '0');
  assert.equal(vp.getAttribute('aria-label'), null, 'şerit görünür: ad sekmeden');
  const H = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  H.calistir(SEKME_JS); H.calistir(KAPI_JS);
  assert.equal(H.ids['aivideo-kok'].getAttribute('role'), 'tabpanel', 'ipucuyla açılış');
  H.window.smcHak.av({ aivideo: true });
  assert.equal(H.ids['aivideo-kok'].getAttribute('role'), null, 'hak yok: rol kalkar');
  assert.equal(H.ids['aivideo-kok'].getAttribute('tabindex'), null);
});

test('vp-kapi (inceleme 2 + §15): hak yokken Viral Pro\'dan AI Video\'ya düşüş görünür satırın metniyle #durum\'a bir kez duyurulur (TR + EN); istenmediyse duyuru yok', () => {
  for (const [lang, arama, metin] of [['tr', '?sekme=viral-pro', "Viral Pro bu hesapta açık değil, bu yüzden AI Video’yu açtık. Konunu yazıp buradan video oluşturabilirsin."], ['en', '?tab=viral-pro', "Viral Pro isn’t available on this account, so we opened AI Video instead. Write your topic and create your video here."]]) {
    const S = sayfa({ lang, arama });
    S.ids.durum = oge('p');
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    S.window.smcHak.av({ aivideo: true });
    assert.equal(S.ids.durum.textContent, metin, lang);
    assert.equal(etkinAd(S), 'ai-video');
  }
  const N = sayfa();
  N.ids.durum = oge('p');
  N.calistir(SEKME_JS); N.calistir(KAPI_JS);
  N.window.smcHak.av({ aivideo: true });
  assert.equal(N.ids.durum.textContent, '', 'Viral Pro istenmedi: sessiz');
});

test('vp-kapi (inceleme 2): bekleme süresi Viral Pro gizliyken dolarsa geri dönüşte hata bloğu hemen; süre her açılışta yeniden kurulur', () => {
  const kur = (lang = 'tr') => {
    const S = sayfa({ lang, depo: { 'smc-aivideo': '1' } });
    const sure = [];
    S.ctx.setTimeout = (fn, ms) => { sure.push({ fn, ms }); return sure.length; };
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    S.window.smcHak.av({ aivideo_pro: PRO });
    return [S, sure];
  };
  // 1) Viral Pro aç → AI Video'ya dön → süre dolar (panel gizli) → Viral Pro'ya dön: hata bloğu hemen
  let [S, sure] = kur();
  S.kit(S.sekmeler[1]);
  assert.equal(sure.length, 1); assert.equal(sure[0].ms, 15000);
  assert.equal(S.ids['avp-panel'].children[0].attrs['data-vp-yukle'], '');
  S.kit(S.sekmeler[0]);
  sure[0].fn();
  assert.equal(S.ids['avp-panel'].children[0].attrs['data-vp-yukle'], '', 'gizli panele hata yazılmaz');
  S.kit(S.sekmeler[1]);
  assert.equal(S.ids['avp-panel'].children[0].attrs['data-kod'], 'vp_zaman', 'geri dönünce hemen hata bloğu (zaman aşımı kodu)');
  assert.equal(S.ids['avp-panel'].children[0].children[0].attrs.role, 'alert');
  assert.equal(sure.length, 1, 'hata gösterildi: yeni süre yok');
  // 2) betik onerror panel gizliyken: aynı yol
  [S, sure] = kur('en');
  S.kit(S.sekmeler[1]); S.kit(S.sekmeler[0]);
  S.body[2].onerror();
  S.kit(S.sekmeler[1]);
  assert.equal(S.ids['avp-panel'].children[0].attrs['data-kod'], 'vp_betik');
  assert.equal(S.ids['avp-panel'].children[0].children[0].children[0].textContent, "Viral Pro couldn’t load");
  // 3) süre dolmadan dönüp yeniden açınca ikinci süre kurulmaz; süre dolunca (panel açık) hata bloğu
  [S, sure] = kur();
  S.kit(S.sekmeler[1]); S.kit(S.sekmeler[0]); S.kit(S.sekmeler[1]);
  assert.equal(sure.length, 1, 'bekleyen süre varken yenisi yok');
  sure[0].fn();
  assert.equal(S.ids['avp-panel'].children[0].attrs['data-kod'], 'vp_zaman');
  // 4) süre doldu (panel gizli değil ama Pro arayüzü geldi): dokunmaz; sonraki açılışta yeni süre kurulur
  [S, sure] = kur();
  S.kit(S.sekmeler[1]); S.kit(S.sekmeler[0]);
  sure[0].fn();   // gecikti
  S.ids['avp-panel'].textContent = ''; S.ids['avp-panel'].appendChild(oge('div'));   // Pro arayüzü sonradan kuruldu
  S.kit(S.sekmeler[1]);
  assert.equal(S.ids['avp-panel'].children[0].attrs['data-kod'], undefined, 'arayüz kurulduysa hata yok');
});

// ───────────── YOL §15 (C01, C02; O1, O2, O16): derin bağlantı bilgisi, tek bekleme metni + iskelet, çip iskeleti, hata kodu ─────────────
const TOK = 'aVuXsAhTeOtUrUm0123456789abcdefghijklmnopqr'.slice(0, 43);
function cipli(S, lang = 'tr') {   // üst çubuktaki hak çipi (#hak > #hak-yazi); querySelector sınıfla çocuk arar
  const b = oge('button'), y = oge('span');
  y._t = lang === 'en' ? 'Credits: unknown' : 'Hak: belli değil';
  b.appendChild(y);
  b.querySelector = (s) => b.children.find((c) => s.startsWith('.') && String(c.className).split(' ').includes(s.slice(1))) || null;
  S.ids.hak = b; S.ids['hak-yazi'] = y;
  return b;
}
const VP15 = { tr: "Viral Pro bu hesapta açık değil, bu yüzden AI Video’yu açtık. Konunu yazıp buradan video oluşturabilirsin.",
  en: "Viral Pro isn’t available on this account, so we opened AI Video instead. Write your topic and create your video here." };

test('§15 C01: ?sekme=viral-pro + hak yok → AI Video formunun üstünde görünür, kapatılabilir bilgi satırı (bilgi tonu, rol yok, tek duyuru); fiyat/kilit yok', () => {
  for (const [lang, arama, kapat] of [['tr', '?sekme=viral-pro', 'Kapat'], ['en', '?tab=viral-pro', 'Dismiss']]) {
    const S = sayfa({ lang, arama });
    S.ids.durum = oge('p'); S.ids['h-aivideo'] = oge('h1');
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    S.window.smcHak.av({ aivideo: true });
    const main = S.ids.icerik, b = main.children[0];
    assert.equal(b, S.document.getElementById('avp-bilgi'), lang + ': satır #aivideo-kok\'un hemen önünde');
    assert.equal(main.children[1], S.ids['aivideo-kok']);
    assert.equal(b.className, 'ck-uyari av-durum avp-bilgi', 'bilgi tonu (--uyari/--hata değil)');
    assert.equal(b.attrs.role, undefined, 'kutuya rol yok: metin #durum\'dan bir kez okunur');
    const g = b.children[0];
    assert.equal(g.children[0].className, 'ck-uyari__metin'); assert.equal(g.children[0].textContent, VP15[lang]);
    assert.equal(S.ids.durum.textContent, VP15[lang], 'görünür metin = duyuru (çift okuma yok)');
    const k = g.children[1].children[0];
    assert.equal(g.children[1].className, 'ck-uyari__eylem'); assert.equal(k.textContent, kapat); assert.equal(k.className, 'btn btn-cizgi btn-kucuk');
    assert.equal(etkinAd(S), 'ai-video'); assert.equal(S.nav.hidden, true, 'kilit deseni yok: şerit gizli kalır');
    // ikinci yanıt satırı çoğaltmaz
    S.ids.durum.textContent = '';
    S.window.smcHak.av({ aivideo: true });
    assert.equal(main.children.filter((x) => x.id === 'avp-bilgi').length, 1); assert.equal(S.ids.durum.textContent, '', 'yeniden duyurulmaz');
    k.dinle.click[0]();
    assert.equal(S.document.getElementById('avp-bilgi'), null, 'Kapat satırı kaldırır');
    assert.equal(main.children[0], S.ids['aivideo-kok']);
    assert.equal(S.document.activeElement, S.ids['h-aivideo'], 'odak sayfa başlığına');
  }
  // §15 inceleme: AI Video da kapalıysa yalnız ilk cümle ("yakında" kartıyla çelişen yönlendirme yok), TR + EN
  for (const [lang, arama, metin] of [['tr', '?sekme=viral-pro', 'Viral Pro bu hesapta açık değil.'], ['en', '?tab=viral-pro', "Viral Pro isn’t available on this account."]]) {
    const K = sayfa({ lang, arama });
    K.ids.durum = oge('p');
    K.calistir(SEKME_JS); K.calistir(KAPI_JS);
    K.window.smcHak.av({ aivideo: false });
    assert.equal(K.document.getElementById('avp-bilgi').children[0].children[0].textContent, metin, lang);
    assert.equal(K.ids.durum.textContent, metin);
  }
  // istenmediyse satır yok
  const N = sayfa();
  N.calistir(SEKME_JS); N.calistir(KAPI_JS);
  N.window.smcHak.av({ aivideo: true });
  assert.equal(N.document.getElementById('avp-bilgi'), null);
  // metin yalnız mevcut durum: fiyat/plan/yükseltme vaadi ve kilit deseni yok
  const kod = KAPI_JS.replace(/\/\*[^]*?\*\//g, '');
  for (const x of ['ck-kilitli', 'ck-kilit-kart', 'data-ck-yukselt', 'fiyat', 'pricing', 'yükselt', 'Upgrade', 'plan']) assert.equal(kod.includes(x), false, x);
});

test('§15 C01: aivideo-brif.js yüklüyse satır SmcAvBrif.durum sözleşmesiyle kurulur (aynı yapı)', () => {
  const S = sayfa({ arama: '?sekme=viral-pro' });
  S.ids.durum = oge('p');
  S.calistir(oku('assets/aivideo-brif.js'));
  S.window.SmcAvBrif = S.ctx.SmcAvBrif;
  assert.equal(typeof S.window.SmcAvBrif.durum, 'function');
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av({ aivideo: true });
  const b = S.document.getElementById('avp-bilgi');
  assert.equal(b.className, 'ck-uyari av-durum avp-bilgi');
  assert.equal(b.children[0].children[0].textContent, VP15.tr);
  const k = b.children[0].children[1].children[0];
  assert.equal(k.textContent, 'Kapat'); assert.equal(k.className, 'btn btn-cizgi btn-kucuk');
  k.dinle.click[0]();
  assert.equal(S.document.getElementById('avp-bilgi'), null);
});

test('§15 C02-1/2: derin bağlantı + oturum, yanıt yok → AI Video iskeleti yerine Viral Pro beklemesi: tek metin + form iskeleti, aria-busy, şerit kapalı', () => {
  for (const [lang, arama, metin] of [['tr', '?sekme=viral-pro', 'Viral Pro yükleniyor…'], ['en', '?tab=viral-pro', 'Loading Viral Pro…']]) {
    const S = sayfa({ lang, arama, depo: { 'smc-oturum': TOK } });
    S.ids.durum = oge('p');
    S.calistir(SEKME_JS); S.calistir(KAPI_JS); S.hazir();
    const p = S.ids['avp-panel'];
    assert.equal(S.ids['aivideo-kok'].hidden, true, lang + ': AI Video iskeleti görünmez (iki ayrı yükleme metni yok)');
    assert.equal(p.hidden, false); assert.equal(p.attrs['aria-busy'], 'true');
    assert.equal(S.nav.hidden, true, 'hak bilinmeden şerit açılmaz');
    assert.equal(p.children.length, 1);
    const [m, sk] = p.children[0].children;
    assert.equal(p.children[0].className, 'avp-yukle av-iskelet'); assert.equal(p.children[0].attrs['data-vp-yukle'], '');
    assert.equal(m.textContent, metin); assert.equal(m.attrs.role, undefined); assert.equal(m.className, 'ipucu avp-yukle-metin');
    assert.equal(S.ids.durum.textContent, metin, 'bekleme metni #durum\'dan bir kez duyurulur');
    assert.equal(p.getAttribute('role'), null, 'şeritsiz beklemede sahipsiz tabpanel yok'); assert.equal(p.getAttribute('tabindex'), null); assert.equal(p.getAttribute('aria-label'), 'Viral Pro');
    assert.equal(sk.attrs['aria-hidden'], 'true'); assert.equal(sk.className, 'av-bas-sol', '.av-iskelet .av-bas-sol ölçüleri (A03 ile aynı)');
    assert.deepEqual(sk.children.map((x) => x.className), ['ck-iskelet ck-iskelet--metin ck-iskelet--w60', 'ck-iskelet ck-iskelet--metin av-isk-alan',
      'ck-iskelet ck-iskelet--satir ck-iskelet--w80', 'ck-iskelet ck-iskelet--satir ck-iskelet--w40', 'ck-iskelet ck-iskelet--satir av-isk-dugme']);
    assert.equal(S.adres.length, 0, 'adres değişmez');
    // hak geldi: şerit açılır, Viral Pro etkin, bekleme yerinde (kur() temizler)
    S.window.smcHak.av({ aivideo_pro: PRO });
    assert.equal(S.nav.hidden, false); assert.equal(etkinAd(S), 'viral-pro');
    assert.equal(p.getAttribute('role'), 'tabpanel'); assert.equal(p.getAttribute('aria-labelledby'), 'avs-viral-pro'); assert.equal(p.getAttribute('aria-label'), null);
    assert.equal(p.children[0].attrs['data-vp-yukle'], '');
    assert.equal(S.head.length + S.body.length, 7);
  }
  // hak yoksa: AI Video'ya düşülür + bilgi satırı
  const H = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-oturum': TOK } });
  H.calistir(SEKME_JS); H.calistir(KAPI_JS);
  H.window.smcHak.av({ aivideo: true });
  assert.equal(H.ids['aivideo-kok'].hidden, false); assert.equal(H.ids['avp-panel'].hidden, true);
  assert.ok(H.document.getElementById('avp-bilgi'));
  assert.equal(H.ids['avp-panel'].children.length, 0, 'gizli panelde bekleme kalmaz'); assert.equal(H.ids['avp-panel'].attrs['aria-busy'], undefined);
  // oturum yoksa (Pro olamaz) bekleme yok: AI Video kendi giriş duvarını gösterir
  const O = sayfa({ arama: '?sekme=viral-pro' });
  O.calistir(SEKME_JS); O.calistir(KAPI_JS);
  assert.equal(O.ids['avp-panel'].hidden, true); assert.equal(O.ids['aivideo-kok'].hidden, false);
});

test('§15 C02-3 (O16): yüklenirken üst çipte "Hak: belli değil" yerine iskelet; yanıt gelince ya da hata/AI Video\'da geri döner', () => {
  for (const lang of ['tr', 'en']) {
    const S = sayfa({ lang, arama: lang === 'en' ? '?tab=viral-pro' : '?sekme=viral-pro', depo: { 'smc-oturum': TOK } });
    const b = cipli(S, lang);
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    assert.equal(S.ids['hak-yazi'].hidden, true, lang + ': belirsiz hak yazısı gizli');
    assert.equal(b.attrs['aria-busy'], 'true'); assert.equal(b.attrs['aria-label'], lang === 'en' ? 'Loading your credits' : 'Hak bilgin yükleniyor');
    const isk = b.querySelector('.avp-cip-isk');
    assert.equal(isk.className, 'ck-iskelet avp-cip-isk'); assert.equal(isk.attrs['aria-hidden'], 'true');
    S.window.smcHak.av({ aivideo_pro: PRO });
    assert.equal(b.querySelector('.avp-cip-isk'), null); assert.equal(S.ids['hak-yazi'].hidden, false);
    assert.equal(b.attrs['aria-busy'], undefined); assert.equal(b.attrs['aria-label'], undefined);
  }
  // ipucu yolu da aynı; AI Video'ya dönünce çip geri gelir
  const I = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
  const b = cipli(I);
  I.calistir(SEKME_JS); I.calistir(KAPI_JS);
  assert.ok(b.querySelector('.avp-cip-isk'));
  I.kit(I.sekmeler[0]);
  assert.equal(b.querySelector('.avp-cip-isk'), null, 'AI Video sekmesinde çip kendi durumunu gösterir');
  // hak zaten geldiyse (Pro betikleri bekleniyor) çip iskeletlenmez
  const G = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-aivideo': '1' } });
  const c = cipli(G);
  G.calistir(SEKME_JS); G.calistir(KAPI_JS);
  G.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(c.querySelector('.avp-cip-isk'), null);
  assert.equal(G.ids['avp-panel'].children[0].attrs['data-vp-yukle'], '');
});

test('§15 C02-4: hak yanıtı düşerse hemen, 15 sn dolarsa zaman aşımı kodlu hata (ck-durum--hata + ck-durum__kod, Yeniden dene); çip geri döner', () => {
  // quota düştü (smcHak.av(null)) → vp_hak
  const S = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-oturum': TOK } });
  const b = cipli(S);
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  S.window.smcHak.av(null);
  const k = S.ids['avp-panel'].children[0];
  assert.equal(k.className, 'ck-durum ck-durum--hata avp-durum-kutu'); assert.equal(k.attrs['data-kod'], 'vp_hak');
  assert.equal(k.children[0].children[0].tag, 'h2', 'h1 → h2 (seviye atlamaz)');
  assert.equal(k.children[0].children[1].textContent, 'Hesap bilgin alınamadı. Bağlantını kontrol edip yeniden dene.');
  assert.equal(k.children[2].textContent, 'Kod: VP-HAK');
  assert.equal(S.ids['avp-panel'].attrs['aria-busy'], undefined, 'hata gelince meşgul değil');
  assert.equal(b.querySelector('.avp-cip-isk'), null); assert.equal(S.ids['hak-yazi'].hidden, false);
  // 15 sn (yanıt hiç gelmedi) → vp_zaman, EN
  const E = sayfa({ lang: 'en', arama: '?tab=viral-pro', depo: { 'smc-oturum': TOK } });
  E.ids['h-aivideo'] = oge('h1');
  const sure = [];
  E.ctx.setTimeout = (fn, ms) => { sure.push({ fn, ms }); return sure.length; };
  E.calistir(SEKME_JS); E.calistir(KAPI_JS);
  assert.equal(sure.length, 1); assert.equal(sure[0].ms, 15000, 'süre yanıt beklemesini de kapsar');
  sure[0].fn();
  const z = E.ids['avp-panel'].children[0];
  assert.equal(z.attrs['data-kod'], 'vp_zaman');
  assert.equal(z.children[0].children[0].textContent, "Viral Pro couldn’t load");
  assert.equal(z.children[0].children[1].textContent, 'Loading took longer than expected. Check your connection and try again.');
  assert.deepEqual(z.children[1].children.map((x) => x.textContent), ['Try again', 'Back to AI Video']);
  assert.equal(z.children[2].textContent, 'Code: VP-ZMN');
  // "AI Video'ya dön": hak bilinmese de AI Video açılır; şerit gizli olduğundan odak sayfa başlığına (gizli sekmeye değil)
  z.children[1].children[1].dinle.click[0]();
  assert.equal(E.ids['aivideo-kok'].hidden, false); assert.equal(E.ids['avp-panel'].hidden, true);
  assert.equal(E.document.activeElement, E.ids['h-aivideo'], 'odak BODY\'ye düşmez');
  // Viral Pro istenmediyse quota düşüşü panele dokunmaz
  const N = sayfa({ depo: { 'smc-oturum': TOK } });
  N.calistir(SEKME_JS); N.calistir(KAPI_JS);
  N.window.smcHak.av(null);
  assert.equal(N.ids['avp-panel'].children.length, 0); assert.equal(N.ids['avp-panel'].hidden, true);
});

test('§15 CSS + ?v: aivideo.css sonunda bölüm 15 (bilgi ölçüsü, bekleme, çip iskeleti; amber yok); vp-kapi p17 (AX1) + aivideo.css f38 (TR + EN), eskisi yok', () => {
  const AV = oku('assets/aivideo.css');
  const b = AV.slice(AV.indexOf('/* ---------- UX bölüm 15'));
  assert.ok(b.length > 100 && AV.trimEnd().endsWith(b.trimEnd()), 'bölüm dosya sonunda');
  for (const x of ['.avp-bilgi{max-width:var(--olcu)', '.avp-yukle{display:grid', '.avp-yukle-metin{margin:0}', '.st-hak .avp-cip-isk{flex:none;width:5.5rem', '#avp-panel>.avp-durum-kutu{width:100%;max-width:var(--olcu)}', '#avp-panel>.avp-durum-kutu>.avp-durum-ic{display:flex;flex-direction:column;align-items:center;gap:var(--ck-s8)}']) assert.ok(b.includes(x), x);
  assert.equal(/amber|brand|accent|#ffb71b/i.test(b.replace(/\/\*[^]*?\*\//g, '')), false, 'amber yok');
  for (const h of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(h);
    assert.equal(H.split('<script src="/assets/aivideo-vp-kapi.js?v=p107" defer></script>').length - 1, 1, h);
    assert.equal(H.split('<link rel="stylesheet" href="/assets/aivideo.css?v=f75">').length - 1, 1, h);
    for (const e of ['aivideo-vp-kapi.js?v=p95"', 'aivideo-vp-kapi.js?v=p94"', 'aivideo-vp-kapi.js?v=p93"', 'aivideo-vp-kapi.js?v=p92"', 'aivideo-vp-kapi.js?v=p91"', 'aivideo-vp-kapi.js?v=p90"', 'aivideo-vp-kapi.js?v=p89"', 'aivideo-vp-kapi.js?v=p88"', 'aivideo-vp-kapi.js?v=p87"', 'aivideo-vp-kapi.js?v=p86"', 'aivideo-vp-kapi.js?v=p85"', 'aivideo-vp-kapi.js?v=p84"', 'aivideo-vp-kapi.js?v=p83"', 'aivideo-vp-kapi.js?v=p82"', 'aivideo-vp-kapi.js?v=p81"', 'aivideo-vp-kapi.js?v=p80"', 'aivideo-vp-kapi.js?v=p79"', 'aivideo-vp-kapi.js?v=p78"', 'aivideo-vp-kapi.js?v=p77"', 'aivideo-vp-kapi.js?v=p76"', 'aivideo-vp-kapi.js?v=p75"', 'aivideo-vp-kapi.js?v=p74"', 'aivideo-vp-kapi.js?v=p73"', 'aivideo-vp-kapi.js?v=p72"', 'aivideo-vp-kapi.js?v=p71"', 'aivideo-vp-kapi.js?v=p70"', 'aivideo-vp-kapi.js?v=p69"', 'aivideo-vp-kapi.js?v=p68"', 'aivideo-vp-kapi.js?v=p67"', 'aivideo-vp-kapi.js?v=p66"', 'aivideo-vp-kapi.js?v=p65"', 'aivideo-vp-kapi.js?v=p64"', 'aivideo-vp-kapi.js?v=p63"', 'aivideo-vp-kapi.js?v=p62"', 'aivideo-vp-kapi.js?v=p61"', 'aivideo-vp-kapi.js?v=p60"', 'aivideo-vp-kapi.js?v=p59"', 'aivideo-vp-kapi.js?v=p58"', 'aivideo-vp-kapi.js?v=p57"', 'aivideo-vp-kapi.js?v=p56"', 'aivideo-vp-kapi.js?v=p55"', 'aivideo-vp-kapi.js?v=p54"', 'aivideo-vp-kapi.js?v=p53"', 'aivideo-vp-kapi.js?v=p52"', 'aivideo-vp-kapi.js?v=p51"', 'aivideo-vp-kapi.js?v=p50"', 'aivideo-vp-kapi.js?v=p49"', 'aivideo-vp-kapi.js?v=p48"', 'aivideo-vp-kapi.js?v=p47"', 'aivideo-vp-kapi.js?v=p46"', 'aivideo-vp-kapi.js?v=p45"', 'aivideo-vp-kapi.js?v=p44"', 'aivideo-vp-kapi.js?v=p43"', 'aivideo-vp-kapi.js?v=p42"', 'aivideo-vp-kapi.js?v=p41"', 'aivideo-vp-kapi.js?v=p40"', 'aivideo-vp-kapi.js?v=p39"', 'aivideo-vp-kapi.js?v=p38"', 'aivideo-vp-kapi.js?v=p37"', 'aivideo-vp-kapi.js?v=p36"', 'aivideo-vp-kapi.js?v=p35"', 'aivideo-vp-kapi.js?v=p34"', 'aivideo-vp-kapi.js?v=p28"', 'aivideo-vp-kapi.js?v=p27"', 'aivideo-vp-kapi.js?v=p26"', 'aivideo-vp-kapi.js?v=p25"', 'aivideo-vp-kapi.js?v=p24"', 'aivideo-vp-kapi.js?v=p23"', 'aivideo-vp-kapi.js?v=p22"', 'aivideo-vp-kapi.js?v=p21"', 'aivideo-vp-kapi.js?v=p20"', 'aivideo-vp-kapi.js?v=p19"', 'aivideo-vp-kapi.js?v=p18"', 'aivideo-vp-kapi.js?v=p17"', 'aivideo-vp-kapi.js?v=p16"', 'aivideo-vp-kapi.js?v=p15"', 'aivideo.css?v=f37"', 'aivideo-vp-kapi.js?v=p14"', 'aivideo.css?v=f36"']) assert.equal(H.includes(e), false, h + ' ' + e);
  }
});

test('AX7 C05-3: sekme arka plandayken Pro video biterse (avp-hazir) başlığın başına "Hazır · " (EN "Ready · "); sekmeye dönünce eski hâli; görünürken ve ikinci olayda değişmez', () => {
  for (const [lang, on] of [['tr', 'Hazır · '], ['en', 'Ready · ']]) {
    const S = sayfa({ lang, arama: lang === 'en' ? '?tab=viral-pro' : '?sekme=viral-pro', depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
    S.document.title = 'AI Video · Social Media Corner';
    S.document.visibilityState = 'visible';
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    S.window.smcHak.av({ aivideo_pro: PRO });
    const b0 = S.document.title;
    assert.equal(b0, 'Viral Pro · AI Video · Social Media Corner', lang);
    S.olay('avp-hazir');
    assert.equal(S.document.title, b0, 'sekme görünürken başlık değişmez ' + lang);
    S.document.visibilityState = 'hidden'; S.olay('visibilitychange');
    S.olay('avp-hazir');
    assert.equal(S.document.title, on + b0, lang);
    S.olay('avp-hazir');
    assert.equal(S.document.title, on + b0, 'çift ek yok ' + lang);
    S.olay('visibilitychange');
    assert.equal(S.document.title, on + b0, 'hâlâ arka planda: ek kalır ' + lang);
    S.document.visibilityState = 'visible'; S.olay('visibilitychange');
    assert.equal(S.document.title, b0, 'sekmeye dönünce eski hâli ' + lang);
    // işaretliyken sekme geçişi başlığı yeniden yazar: dönüşte bu başlık ezilmez
    S.document.visibilityState = 'hidden'; S.olay('avp-hazir');
    assert.equal(S.document.title, on + b0);
    S.kit(S.sekmeler[0]);
    assert.equal(S.document.title, 'AI Video · Social Media Corner', lang);
    S.document.visibilityState = 'visible'; S.olay('visibilitychange');
    assert.equal(S.document.title, 'AI Video · Social Media Corner', 'sec() sonrası işaret bırakıldı ' + lang);
  }
  assert.ok(KAPI_JS.includes("d.addEventListener('avp-hazir', hazirIsaret)") && KAPI_JS.includes("d.addEventListener('visibilitychange'"));
});

test('AX7 A 13.1 (V payı): vp-kapi görünür metinlerinde düz kesme yok, ’ kullanılır (TR + EN)', () => {
  const kod = KAPI_JS.replace(/\/\*[^]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/\\'/.test(kod), false, 'kaçışlı düz kesme kalmadı');
  for (const x of ['AI Video’ya dön', 'AI Video’yu açtık', 'Viral Pro couldn’t load', 'isn’t available', 'We couldn’t load your account details']) assert.ok(KAPI_JS.includes(x), x);
});

test('AX11 (O16): kapı hata bloğunda görünen kod VP-xxx (iç kod data-kod\'da), kit ikon dairesi rolün dışında (createElementNS varsa) (TR/EN)', () => {
  for (const [lang, arama, bek] of [['tr', '?sekme=viral-pro', 'Kod: VP-BTK'], ['en', '?tab=viral-pro', 'Code: VP-BTK']]) {
    const S = sayfa({ lang, arama, depo: { 'smc-viralpro': '1', 'smc-aivideo': '1' } });
    S.document.createElementNS = (ns, t) => { const n = oge(t); n.ns = ns; return n; };
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    S.window.smcHak.av({ aivideo_pro: PRO });
    S.body[2].onerror();
    const k = S.ids['avp-panel'].children[0];
    assert.equal(k.attrs['data-kod'], 'vp_betik', 'iç kod öznitelikte ' + lang);
    const [ik, ic, ey, kod] = k.children;
    assert.equal(ik.className, 'ck-durum__ikon'); assert.equal(ik.attrs['aria-hidden'], 'true');
    const sv = ik.children[0];
    assert.equal(sv.ns, 'http://www.w3.org/2000/svg'); assert.equal(sv.attrs.class, 'ck-ikon avp-ikon'); assert.equal(sv.attrs['aria-hidden'], 'true');
    assert.deepEqual(sv.children.map((p) => p.attrs.d), ['M12 4l9 16H3z', 'M12 10v4M12 17v.5'], 'kit i-uyari');
    assert.equal(ic.attrs.role, 'alert'); assert.equal(ey.className, 'ck-durum__eylem');
    assert.equal(kod.className, 'ck-durum__kod'); assert.equal(kod.textContent, bek);
  }
  const K = oku('assets/aivideo-vp-kapi.js');
  assert.ok(K.includes("var KOD = { vp_zaman: 'VP-ZMN', vp_betik: 'VP-BTK', vp_hak: 'VP-HAK' };"));
  assert.ok(K.includes("'Kod: ') + KOD[kod])") && !K.includes("'Kod: ') + kod)"), 'ham kod satıra yazılmaz');
});

// ───────────── AX17 (YOL av2ux A 1.1 + C02-1): Viral Pro beklemesinde şerit yeri; çip iskeleti hak-cip.js'te ─────────────
function seritli(S) {   // şerit #icerik'in ilk çocuğu (HTML'deki sıra: şerit → kök → panel); nextSibling ve .av-isk-serit araması
  const main = S.ids.icerik;
  main.children.unshift(S.nav); S.nav.parentNode = main;
  Object.defineProperty(S.nav, 'nextSibling', { get() { return main.children[main.children.indexOf(S.nav) + 1] || null; } });
  const q = S.document.querySelector;
  S.document.querySelector = (s) => (s === '.av-isk-serit' ? main.children.find((c) => String(c.className).includes('av-isk-serit')) || null : q(s));
  return main;
}
test('AX17 C02-1: derin bağlantı beklemesi şeridin hemen ardına tek etiketsiz şerit yeri (iki ck-iskelet sekme) koyar (panelin dışında); bekleme bloğu aynı', () => {
  for (const [lang, arama] of [['tr', '?sekme=viral-pro'], ['en', '?tab=viral-pro']]) {
    const S = sayfa({ lang, arama, depo: { 'smc-oturum': TOK } });
    const main = seritli(S);
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    const y = main.children[1];
    assert.equal(y.className, 'av-isk-serit', lang); assert.equal(y.attrs['aria-hidden'], 'true'); assert.equal(y.textContent, '', 'etiketsiz');
    assert.deepEqual(y.children.map((c) => c.className), ['ck-iskelet av-isk-sekme', 'ck-iskelet av-isk-sekme'], 'inceleme: iki sekme biçimi');
    assert.equal(main.children[0], S.nav); assert.equal(main.children[2], S.ids['aivideo-kok'], 'şerit → yer → kök → panel');
    const p = S.ids['avp-panel'];
    assert.equal(p.children.length, 1, 'panelde yalnız bekleme bloğu (yukleniyor() sözleşmesi)');
    assert.equal(p.children[0].attrs['data-vp-yukle'], '');
    assert.equal(p.children[0].children.some((c) => String(c.className).includes('av-isk-serit')), false, 'panelin içinde değil: panel kaymaz');
    // AI Video'ya dönüp yeniden açınca (panel boşaldıysa yeni bekleme) ikinci satır eklenmez
    S.kit(S.sekmeler[0]); p.textContent = ''; S.kit(S.sekmeler[1]);
    assert.equal(main.children.filter((c) => String(c.className).includes('av-isk-serit')).length, 1, 'tek satır');
    // hak geldi: şerit açılır; satır yerinde kalır, görünürlüğü CSS (şerit görünür → gizli) belirler
    S.window.smcHak.av({ aivideo_pro: PRO });
    assert.equal(S.nav.hidden, false);
  }
  // şerit sayfada yoksa (ör. sahte belge) satır eklenmez, bekleme yine kurulur
  const N = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-oturum': TOK } });
  N.calistir(SEKME_JS); N.calistir(KAPI_JS);
  assert.equal(N.ids['avp-panel'].children[0].attrs['data-vp-yukle'], '');
  assert.equal(N.ids.icerik.children.some((c) => String(c.className).includes('av-isk-serit')), false);
});

test('AX17 A 1.2: hak-cip.js yükleme iskeleti çiziliyse (#hak aria-busy="true") vp-kapi ikinci çubuk eklemez, adı ezmez', () => {
  const S = sayfa({ arama: '?sekme=viral-pro', depo: { 'smc-oturum': TOK } });
  const b = cipli(S);
  b.setAttribute('aria-busy', 'true'); b.setAttribute('aria-label', 'hak-cip adı');
  S.calistir(SEKME_JS); S.calistir(KAPI_JS);
  assert.equal(b.querySelector('.avp-cip-isk'), null, 'çubuk yok');
  assert.equal(b.attrs['aria-label'], 'hak-cip adı'); assert.equal(S.ids['hak-yazi'].hidden, false, 'yazının gizliliği hak-cip.js/CSS işi');
  S.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(b.attrs['aria-busy'], 'true', 'kendi kurmadığını kaldırmaz (hak-cip.js yanıtla yazar)');
  assert.ok(KAPI_JS.includes("if (on && b.getAttribute('aria-busy') === 'true' && !(typeof b.querySelector === 'function' && b.querySelector('.avp-cip-isk'))) return;"));
});

test('vpux37 VK: avp-izlenebilir — AI Video sekmesindeyken eylemli kit toast "Viral Pro videon izlenmeye hazır." · Aç (EN "Your Viral Pro video is ready to watch." · Open); Aç Viral Pro\'ya geçer ve geçmişe yazar; Viral Pro görünürken toast yok; sekmeye kendisi geçerse toast kapanır; arka planda "Hazır · "', () => {
  for (const [lang, metin, eylem, on] of [['tr', 'Viral Pro videon izlenmeye hazır.', 'Aç', 'Hazır · '], ['en', 'Your Viral Pro video is ready to watch.', 'Open', 'Ready · ']]) {
    const S = sayfa({ lang });
    const toastlar = [];
    S.window.ck = { toast: (o) => { const t = { o, kapali: 0, kapat() { t.kapali++; } }; toastlar.push(t); return t; } };
    S.document.title = 'AI Video · Social Media Corner';
    S.document.visibilityState = 'visible';
    S.window.history.pushState = function (s, t, u) { S.adres.push('push:' + u); };
    S.calistir(SEKME_JS); S.calistir(KAPI_JS);
    S.window.smcHak.av({ aivideo_pro: PRO });
    assert.equal(etkinAd(S), 'ai-video', lang);
    S.olay('avp-izlenebilir', { is_id: 'x' });
    assert.equal(toastlar.length, 1, lang);
    const t = toastlar[0];
    assert.equal(t.o.metin, metin); assert.equal(t.o.eylem, eylem); assert.equal(typeof t.o.eylemFn, 'function');
    assert.ok(!('tur' in t.o) && !('sure' in t.o), 'kit varsayılanı: eylemli toast kendiliğinden kapanmaz');
    assert.ok(!/Kalite kontrolünden|quality check|Hazır|Ready(?! to)/.test(metin), 'dürüstlük: izlenebilir, kalite iddiası yok');
    assert.equal(S.document.title, 'AI Video · Social Media Corner', 'görünürken başlık değişmez');
    t.o.eylemFn();
    assert.equal(etkinAd(S), 'viral-pro', 'Aç → Viral Pro ' + lang);
    assert.equal(S.ids['avp-panel'].hidden, false);
    S.olay('avp-izlenebilir', { is_id: 'y' });
    assert.equal(toastlar.length, 1, 'Viral Pro görünürken toast yok ' + lang);
    // AI Video'ya dönüp yeni olay; kişi sekmeye kendisi geçerse toast kapanır
    S.kit(S.sekmeler[0]);
    S.olay('avp-izlenebilir', { is_id: 'z' });
    assert.equal(toastlar.length, 2);
    S.kit(S.sekmeler[1]);
    assert.equal(toastlar[1].kapali, 1, 'sekme açılınca toast kapandı ' + lang);
    // arka planda: başlık işareti (avp-hazir ile aynı)
    S.kit(S.sekmeler[0]);
    const b0 = S.document.title;
    S.document.visibilityState = 'hidden';
    S.olay('avp-izlenebilir', { is_id: 'w' });
    assert.equal(S.document.title, on + b0, lang);
  }
  assert.ok(KAPI_JS.includes("d.addEventListener('avp-izlenebilir', izlenebilir)"));
  assert.ok(KAPI_JS.includes('vpux37 (p80→p81)'));
});
