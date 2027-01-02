// node --test src/smc-aivideo-on.test.mjs — AI Video F5: menü ve sekme entegrasyonu (ön yüz).
// Statik: aivideo.js/css kuralları (CSP, hex/z-index yok), her menülü sayfada Kısa video'nun hemen ardından gizli AI Video
// bağlantısı, kendi sayfasında görünür + aria-current, yönlendirme listeleri (YOL, R_RE, DONUS_RE, JETON_YOL, AY_TUR),
// yerel temizlik (YEREL_TAM smc-aivideo), palet satırları, iki yeni HTML (tek h1, data-studyo, #aivideo-kok, ?v sırası).
// vm: hak-cip.js av() bağlantı görünürlüğü + sessionStorage önbelleği + smc:aivideo olayı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const JS = oku('assets/aivideo.js');
const BRIF = oku('assets/aivideo-brif.js');  // F12-6: KOD/HATA/GUNLUK/AI_HATA tabloları buraya taşındı
const CSS = oku('assets/aivideo.css');
const HESAP = oku('assets/smc-hesap.js');
const UST = oku('assets/ust-hesap.js');
const KABUK = oku('assets/studyo-kabuk.js');
const HAK = oku('assets/hak-cip.js');
const PALET = oku('assets/palet-veri.js');
const STUDYO_CSS = oku('assets/studyo.css');
const SAYFA = { tr: oku('ai-video.html'), en: oku('en/ai-video.html') };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    /* AX2: yorumlar atlanır (yorumdaki tek kesme işareti, ör. "E3'", dizge sanılmaz) */
    if (c === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); j = e < 0 ? src.length : e + 1; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const regexAl = (src, ad) => {
  const m = src.match(new RegExp(ad + '=(\\/\\^.*?\\$\\/)[,;]'));
  assert.ok(m, ad + ' bulunamadı');
  return vm.runInNewContext(m[1]);
};

/* menülü HTML'ler: kökte ve en/ altında .st-rail içeren tüm sayfalar */
const menulu = [];
for (const on of ['', 'en/', 'hesap/', 'en/hesap/']) {
  for (const f of readdirSync(new URL(on || '.', kok))) {
    if (!f.endsWith('.html')) continue;
    const H = oku(on + f);
    if (H.includes('class="st-rail')) menulu.push([on + f, H]);
  }
}

test('aivideo.js: satır sınırı, CSP, diyalogsuz onay ve doğrudan ağ yok', () => {
  assert.ok(JS.split('\n').length <= 900, 'aivideo.js 900 satırı aşmamalı');
  for (const yasak of ['confirm(', 'alert(', 'prompt(', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function']) {
    assert.ok(!JS.includes(yasak), 'aivideo.js içinde yasak: ' + yasak);
  }
  for (const yasak of ['XMLHttpRequest', 'sendBeacon', 'importScripts', 'WebSocket', 'EventSource']) {
    assert.ok(!JS.includes(yasak), 'aivideo.js içinde yasak ağ yolu: ' + yasak);
  }
  /* F5: tek ağ çağrısı kendi API'mize (/gen/aivideo, plan + revize) */
  assert.equal((JS.match(/fetch\(/g) || []).length, 1, 'tek fetch');
  assert.ok(JS.includes("fetch(API+'/gen/aivideo'"), 'fetch yalnız /gen/aivideo');
  /* dış adres yok: Turnstile studyo-kabuk.js'teki tek yükleyiciden (Studyo.ts) paylaşılır; aivideo.js betik yüklemez */
  assert.ok(!/https?:\/\//.test(JS), 'aivideo.js içinde dış adres olmamalı');
  assert.ok(!JS.includes("createElement('script')"), 'aivideo.js betik yüklemez');
  assert.ok(JS.includes('St.ts.al()') && JS.includes('St.ts.sifirla()'), 'Turnstile Studyo.ts üzerinden');
  assert.ok(JS.includes("tsKutu.id='turnstile'"), 'kabuğun #turnstile kutusu');
  assert.match(KABUK, /\bts:\{al:tsAl,sifirla:tsSifirla\}/, 'studyo-kabuk Studyo.ts dışa açar');
  assert.ok(!JS.includes('localStorage.setItem'), 'logo/taslak localStorage\'a yazılmaz (IndexedDB)');
  assert.ok(JS.includes('aivideoTemizle'), 'taslaklar yüklenirken temizlenir');
  assert.match(JS, /addEventListener\('smc:aivideo'/);
  assert.match(JS, /window\.smcHak/);
  assert.ok(JS.includes("getElementById('aivideo-kok')"));
});

test('aivideo.css: ham renk ve z-index yok', () => {
  const C = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(C.replace(/#aivideo-kok/g, '')), 'ham hex olmamalı');
  assert.ok(!/\b(rgb|rgba|hsl|hsla)\(/.test(C), 'ham rgb/hsl olmamalı');
  assert.ok(!/z-index/.test(C), 'z-index olmamalı');
  assert.ok(!/url\(/.test(C), 'dış kaynak olmamalı');
});

test('studyo.css: gizli ray bağlantısı display:flex\'e yenilmez', () => {
  assert.match(STUDYO_CSS, /\.st-link\[hidden\]\{display:none\}/);
});

test(`menü: ${menulu.length} sayfada Kısa video'nun hemen ardından tek AI Video bağlantısı`, () => {
  assert.equal(menulu.length, 43, 'menülü sayfa sayısı ' + menulu.length);
  for (const [ad, H] of menulu) {
    const EN = ad.startsWith('en/'), kendi = ad === 'ai-video.html' || ad === 'en/ai-video.html';
    const yol = EN ? '/en/ai-video' : '/ai-video';
    assert.equal((H.replace(/<section class="gb-olustur"[^]*?<\/section>/, '').match(/\sdata-aivideo[\s>]/g) || []).length, 1, ad + ': tek data-aivideo'); /* gbux4: Genel bakış Oluştur ızgarasındaki kutu (smc-genel-gbux4) ayrı */
    const ac = kendi
      ? `<a class="st-link" href="${yol}" aria-current="page" data-aivideo data-ipucu="AI Video" aria-label="AI Video">`
      : `<a class="st-link" href="${yol}" hidden data-aivideo data-ipucu="AI Video" aria-label="AI Video">`;
    const i = H.indexOf(ac);
    assert.ok(i > 0, ad + ': AI Video bağlantısı biçimi');
    const kv = EN ? 'data-ipucu="Short video"' : 'data-ipucu="Kısa video"';
    const k = H.lastIndexOf(kv, i);
    assert.ok(k > 0, ad + ': Kısa video önce gelmeli');
    assert.ok(H.slice(k, i).endsWith('</a>'), ad + ': AI Video, Kısa video\'nun hemen ardından');
    assert.ok(!/<a\b/.test(H.slice(k, i).replace(/^[^>]*>/, '')), ad + ': arada başka bağlantı yok');
    const kap = H.indexOf('</a>', i);
    assert.ok(H.slice(i, kap).includes('<span class="st-link-ad ck-yan__metin">AI Video</span>'), ad + ': görünür ad');
    assert.ok(H.slice(i, kap).includes('aria-hidden="true" focusable="false"'), ad + ': ikon gizli');
    /* E1r: AI Video sekme şeridi (.av-serit: AI Video | Viral Pro) kit APG sekmesidir: etkin sekme aria-selected, aria-current yok */
    const serit = H.match(/<div class="ck-sekmeler av-serit"[^]*?<\/div><\/div>/);
    assert.equal((H.match(/aria-current="page"/g) || []).length <= 1, true, ad + ': en çok bir aria-current');
    if (serit) {
      assert.equal((serit[0].match(/aria-selected="true"/g) || []).length, 1, ad + ': şeritte tek etkin sekme');
      assert.equal(serit[0].includes('aria-current'), false, ad + ': şeritte aria-current yok');
    }
    assert.equal(Boolean(serit), kendi, ad + ': sekme şeridi yalnız AI Video sayfalarında');
    /* E1r (UX-PLAN §10): AI Video ve Editör ayrı öğeler; Oluştur sırası LinkedIn, Kısa video, AI Video, Editör, Görsel, Blog, Diğer araçlar */
    const g0 = H.indexOf('data-grup="olustur"'), g1 = H.indexOf('</div></details></div>', g0);
    assert.ok(g0 > 0 && g1 > g0, ad + ': Oluştur grubu');
    const sira = (H.slice(g0, g1).match(/data-ipucu="[^"]+"/g) || []).slice(0, 7).map((x) => x.slice(12, -1));
    assert.deepEqual(sira, EN
      ? ['LinkedIn post', 'Short video', 'AI Video', 'Editor', 'Images &amp; carousels', 'Blog post', 'More tools']
      : ['LinkedIn gönderisi', 'Kısa video', 'AI Video', 'Editör', 'Görsel ve karusel', 'Blog yazısı', 'Diğer araçlar'], ad + ': Oluştur sırası');
  }
});

test('yönlendirme: smc-hesap YOL/R_RE ve kabuk DONUS_RE AI Video sayfalarını tanır', () => {
  assert.match(HESAP, /aivideo:\['\/ai-video','\/en\/ai-video'\]/);
  const R_RE = regexAl(HESAP, 'R_RE'), DONUS_RE = regexAl(KABUK, 'DONUS_RE');
  for (const re of [R_RE, DONUS_RE]) {
    for (const y of ['/ai-video', '/en/ai-video', '/video', '/en/video']) assert.ok(re.test(y), re + ' ' + y);
    for (const y of ['/ai-video/x', '//evil.example', '/ai-video.html?x', '/en/ai-videox', '/ai-videos']) assert.ok(!re.test(y), re + ' ' + y);
  }
});

test('kabuk: JETON_YOL ve AY_TUR AI Video ucunu bilir, avBildir smcHak.av\'a iletir', () => {
  assert.match(KABUK, /JETON_YOL=[^;]*aivideo/);
  assert.match(KABUK, /'\/gen\/aivideo':'video_gorsel'/);
  assert.match(KABUK, /function avBildir\(r\)\{var H=window\.smcHak;if\(H&&typeof H\.av==='function'\)H\.av\(r\)\}/);
  assert.ok((KABUK.match(/avBildir\(/g) || []).length >= 5, 'quotaSor + hakHafif başarı/hata/API yok yolları');
});

test('yerel temizlik: smc-aivideo iki dosyada da YEREL_TAM içinde', () => {
  for (const [ad, src] of [['smc-hesap.js', HESAP], ['ust-hesap.js', UST]]) {
    const m = src.match(/YEREL_TAM=(\[[^\]]*\])/);
    assert.ok(m, ad + ' YEREL_TAM yok');
    assert.ok(JSON.parse(m[1].replace(/'/g, '"')).includes('smc-aivideo'), ad + ' smc-aivideo silinmeli');
  }
});

test('palet: TR/EN AI Video yedek satırları bayrağa bağlı, eş anlamlılar var', () => {
  assert.ok(PALET.includes("['Oluştur','Kısa video','/video'],['Oluştur','AI Video','/ai-video','av']"));
  assert.ok(PALET.includes("['Create','Short video','/en/video'],['Create','AI Video','/en/ai-video','av']"));
  assert.match(PALET, /'\/ai-video':'[^']*ai video[^']*'/);
  assert.match(PALET, /'\/en\/ai-video':'[^']*ai video[^']*'/);
  assert.ok(PALET.includes("if(r[3]==='av'&&!avAcik())return;"), 'yedek satır bayrak görülmeden eklenmez');
  assert.ok(PALET.includes('.st-rail a.st-link[href]:not([hidden])'), 'gizli ray bağlantısı palete girmez');
});

for (const dil of ['tr', 'en']) {
  const H = SAYFA[dil], TR = dil === 'tr';
  test(`${TR ? 'ai-video.html' : 'en/ai-video.html'}: yapı, ?v, CSP`, () => {
    assert.match(H, new RegExp('<html lang="' + dil + '">'));
    assert.equal((H.match(/<h1\b/g) || []).length, 1, 'tek h1');
    assert.match(H, /<h1 id="h-aivideo" tabindex="-1">AI Video<\/h1>/);
    assert.match(H, /<body data-studyo="aivideo">/);
    assert.match(H, /<main class="st-icerik" id="icerik" tabindex="-1" aria-labelledby="h-aivideo">/);
    assert.equal((H.match(/<div id="aivideo-kok"><\/div>/g) || []).length, 1);
    assert.ok(H.includes('<link rel="canonical" href="' + (TR ? '/ai-video' : '/en/ai-video') + '">'));
    assert.ok(H.includes('<link rel="alternate" hreflang="tr" href="/ai-video">'));
    assert.ok(H.includes('<link rel="alternate" hreflang="en" href="/en/ai-video">'));
    assert.ok(H.includes('<link rel="alternate" hreflang="x-default" href="/ai-video">'));
    assert.ok(H.includes('<meta name="robots" content="noindex">'));
    assert.ok(H.includes('<title>AI Video · Social Media Corner</title>'));
    assert.ok(!/\sstyle=/.test(H), 'style= olmamalı');
    for (const s of H.match(/<script\b[^>]*>/g)) assert.match(s, /\ssrc="\//, 'satır içi script olmamalı: ' + s);
    assert.ok(!/<(script|link)\b[^>]*(src|href)="https?:/.test(H), 'dış script/stil olmamalı');
    assert.ok(!/\b(confirm|alert|prompt)\(/.test(H));
    assert.ok(!/studyo-(kurgu|video)\.css|\/assets\/(kurgu|video)\.js/.test(H), 'kısa video varlıkları yüklenmemeli');
    const v = (yol) => { const m = H.match(new RegExp('"' + yol.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\?v=([^"]+)"')); return m && m[1] };
    assert.deepEqual({
      'aivideo.css': v('/assets/aivideo.css'), 'aivideo.js': v('/assets/aivideo.js'), 'studyo.css': v('/assets/studyo.css'),
      'studyo-kabuk.js': v('/assets/studyo-kabuk.js'), 'hak-cip.js': v('/assets/hak-cip.js'), 'ust-hesap.js': v('/assets/ust-hesap.js'),
    }, { 'aivideo.css': 'f75', 'aivideo.js': 'f105', 'studyo.css': 'f62', 'studyo-kabuk.js': 'f82', 'hak-cip.js': 'f47', 'ust-hesap.js': 'f59' });
    const sira = ['/assets/hak-cip.js?v=f47" defer', '/assets/studyo-kabuk.js?v=f82" defer', '/assets/ust-hesap.js?v=f59" defer',
      '/assets/aivideo-gorsel-dil.js?v=f1" defer', '/assets/aivideo-palet.js?v=f2" defer', '/assets/aivideo-sema.js?v=f12" defer', '/assets/aivideo-klip.js?v=f7" defer',
      '/assets/aivideo-paket/kayit.js?v=f1" defer', '/assets/aivideo-paket/neon.js?v=f2" defer', '/assets/aivideo-paket/editoryal.js?v=f2" defer',
      '/assets/aivideo-paket/brutal.js?v=f2" defer', '/assets/aivideo-paket/sinematik.js?v=f2" defer',
      '/assets/aivideo-paket/minimal.js?v=f2" defer', '/assets/aivideo-paket/pop.js?v=f2" defer', '/assets/aivideo-paket/retro.js?v=f2" defer',
      '/assets/aivideo-paket/organik.js?v=f2" defer', '/assets/aivideo-paket/kinetik.js?v=f2" defer',
      '/assets/aivideo-paket/veri.js?v=f2" defer', '/assets/aivideo-paket/kurumsal.js?v=f2" defer', '/assets/aivideo-hareket.js?v=f1" defer', '/assets/aivideo-viral-puan.js?v=f4" defer', '/assets/aivideo-sahne-host.js?v=f16" defer', '/assets/aivideo-motor.js?v=f13" defer', '/assets/aivideo-kompozitor.js?v=f4" defer',
      '/assets/aivideo-mux.js?v=f2" defer', '/assets/video-kodla.js?v=f2" defer', '/assets/aivideo-ses.js?v=f5" defer', '/assets/aivideo-seslendir.js?v=f8" defer', '/assets/aivideo-altyazi.js?v=f1" defer', '/assets/aivideo-arayuz.js?v=f33" defer', '/assets/aivideo-akis.js?v=f10" defer', '/assets/aivideo-disa.js?v=f13" defer', '/assets/aivideo-kabuk-tekrar.js?v=f1" defer', '/assets/aivideo-ozel.js?v=f17" defer', '/assets/aivideo-platform.js?v=f2" defer', '/assets/studyo-kurgu-yayin.js?v=f55" defer', '/assets/aivideo-puan-etiket.js?v=f1" defer', '/assets/aivideo-puan.js?v=f14" defer', '/assets/aivideo-ayrinti.js?v=f4" defer', '/assets/aivideo-brif.js?v=f14" defer', '/assets/aivideo-klip-arayuz.js?v=f52" defer', '/assets/aivideo-taslak-yaz.js?v=f5" defer', '/assets/aivideo-taslak-liste.js?v=f10" defer', '/assets/aivideo-sahne-kart.js?v=f2" defer', '/assets/aivideo.js?v=f105" defer'].map((s) => H.indexOf(s));
    assert.ok(sira.every((x) => x > 0), 'kırk defer script var (F14: klip + klip-arayuz; F18-1: altyazi; F18-6: platform; F12-7f: kabuk-tekrar)');
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, 'sıra: hak-cip, studyo-kabuk, ust-hesap, gorsel-dil (F11b), palet, sema, klip (F14), paket kaydı + 11 paket (F9D2/D3/S), hareket (F10 U2), sahne-host (F11), motor, kompozitör (F10 U3), mux, video-kodla (E1b), ses, seslendir, arayuz, akis (F10 U5), disa, kabuk-tekrar (F12-7f), ozel (F11), kurgu-yayin, puan-etiket + puan (F13-1), brif (F12-6), klip-arayuz (F14), taslak-yaz (E3 taslak), aivideo');
    assert.ok(H.indexOf('/assets/panel.css') < H.indexOf('/assets/aivideo.css'), 'aivideo.css panel.css\'ten sonra');
    assert.ok(H.includes(TR ? '<a href="/en/ai-video" hreflang="en" lang="en" data-sabit>' : '<a href="/ai-video" hreflang="tr" lang="tr" data-sabit>'), 'dil değiştirici');
  });
}

/* ---- vm: hak-cip.js av() ---- */
function hakBaglam(depo, linkler, avptler = []) {
  const olaylar = [];
  const d = {
    querySelectorAll: (s) => { if (s === '[data-avpt]') return avptler; assert.equal(s, '.st-rail a.st-link[data-aivideo]'); return linkler },
    dispatchEvent: (e) => { olaylar.push(e) },
  };
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v) }, removeItem: (k) => { delete depo[k] } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail } }
  const c = { d, H: {}, sessionStorage: ss, CustomEvent, olaylar };
  vm.createContext(c);
  const avk = HAK.match(/^var AVK='smc-aivideo';$/m);
  assert.ok(avk, 'AVK satırı');
  const avpt = HAK.match(/^var AVPT='smc-avpt',avptAcik=false;.*$/m);  // F18-2 Videoya çevir durumu
  assert.ok(avpt, 'AVPT satırı');
  vm.runInContext([avk[0], kes(HAK, 'function avLink('), avpt[0], kes(HAK, 'function avpt('), kes(HAK, 'function avptYaz('), kes(HAK, 'function av(')].join('\n'), c);
  return c;
}

test('hak-cip av(): açık → bağlantı görünür + önbellek + olay; kapalı → gizli + önbellek silinir; hata → değişmez', () => {
  const depo = {}, at = () => null, linkler = [{ hidden: true, getAttribute: at }, { hidden: true, getAttribute: at }];
  const c = hakBaglam(depo, linkler);
  c.av({ aivideo: true, aivideo_kalan: { ay: 3, gun: 1 } });
  assert.ok(linkler.every((a) => a.hidden === false));
  assert.equal(depo['smc-aivideo'], '1');
  assert.deepEqual(JSON.parse(JSON.stringify(c.H.aivideo)), { acik: true, kalan: { ay: 3, gun: 1 } });
  assert.equal(c.olaylar.at(-1).type, 'smc:aivideo');
  // hata (null) görünürlüğü ve önbelleği değiştirmez
  c.av(null);
  assert.ok(linkler.every((a) => a.hidden === false));
  assert.equal(depo['smc-aivideo'], '1');
  assert.equal(c.H.aivideo.acik, null);
  // kapalı (alan yok ya da true değil) → gizle, önbelleği sil
  for (const r of [{}, { aivideo: false }, { aivideo: 'true' }, { aivideo: 1 }]) {
    linkler.forEach((a) => { a.hidden = false }); depo['smc-aivideo'] = '1';
    c.av(r);
    assert.ok(linkler.every((a) => a.hidden === true), JSON.stringify(r));
    assert.ok(!('smc-aivideo' in depo), JSON.stringify(r));
    assert.equal(c.H.aivideo.acik, false);
    assert.equal(c.H.aivideo.kalan, null);
  }
  // açık ama kalan nesne değil → kalan null
  c.av({ aivideo: true, aivideo_kalan: 'x' });
  assert.equal(c.H.aivideo.kalan, null);
  assert.equal(c.olaylar.length, 7);
});

test('hak-cip av() F18-2: aivideo_posttan:true → [data-avpt] görünür + smc-avpt; yoksa gizli + silinir; hata değiştirmez; olay sayısı aynı', () => {
  const depo = {}, at = () => null, linkler = [{ hidden: true, getAttribute: at }], dug = [{ hidden: true }, { hidden: true }];
  const c = hakBaglam(depo, linkler, dug);
  assert.equal(c.avpt(), false);
  c.av({ aivideo: true, aivideo_posttan: true });
  assert.ok(dug.every((x) => x.hidden === false));
  assert.equal(depo['smc-avpt'], '1');
  assert.equal(c.avpt(), true);
  c.av(null);
  assert.ok(dug.every((x) => x.hidden === false));
  assert.equal(depo['smc-avpt'], '1');
  for (const r of [{ aivideo: true }, { aivideo: true, aivideo_posttan: 'true' }, { aivideo: false, aivideo_posttan: true }, {}]) {
    dug.forEach((x) => { x.hidden = false }); depo['smc-avpt'] = '1';
    c.av(r);
    assert.ok(dug.every((x) => x.hidden === true), JSON.stringify(r));
    assert.ok(!('smc-avpt' in depo), JSON.stringify(r));
    assert.equal(c.avpt(), false);
  }
  assert.equal(c.olaylar.length, 6);
  // önbellekte açıksa açılışta avpt() true
  const c2 = hakBaglam({ 'smc-avpt': '1' }, linkler, []);
  assert.equal(c2.avpt(), true);
  assert.match(HAK, /window\.smcHak=\{[^}]*avpt:avpt/);
});

test('hak-cip av(): kapalıyken de kendi sayfasındaki (aria-current="page") bağlantı gizlenmez', () => {
  const depo = {}, buSayfa = { hidden: false, getAttribute: (k) => (k === 'aria-current' ? 'page' : null) }, oteki = { hidden: false, getAttribute: () => null };
  const c = hakBaglam(depo, [buSayfa, oteki]);
  c.av({});
  assert.equal(buSayfa.hidden, false);
  assert.equal(oteki.hidden, true);
});

test('hak-cip: önbellekte açık görülmüşse sayfa açılışında bağlantı yanıt beklemeden görünür, smcHak.av dışa açık', () => {
  assert.ok(HAK.includes("try{if(sessionStorage.getItem(AVK)==='1')avLink(true)}catch(e){}"));
  assert.ok(HAK.indexOf("sessionStorage.getItem(AVK)==='1'") < HAK.indexOf('if(KABUK)return;'), 'stüdyo sayfalarında da çalışır');
  assert.match(HAK, /\bav:av\b/);
});

/* F8 → AX6: "Paylaş veya planla" artık HTML'de değil; aivideo-paylas.js (SmcAvPaylas) bölümü kurar, aivideo.js düzenleyicinin sağ sütununa koyar.
   Yayın kartı yalnız burada (çift kart yok); sonuçtaki yönlendirme cümlesi/düğmesi kalktı. */
const PYS = oku('assets/aivideo-paylas.js');
for (const [dil, H] of Object.entries(SAYFA)) {
  test(`${dil} ai-video: "Paylaş veya planla" iskeleti HTML'de yok (AX6: JS kurar), aivideo-paylas.js aivideo.js'ten önce`, () => {
    assert.ok(!H.includes('id="av-paylas"') && !H.includes('av-paylas-durum') && !H.includes('av-paylas-kart'), 'kökün dışındaki bölüm kalktı');
    assert.equal((H.match(/<h1\b/g) || []).length, 1, 'tek h1');
    assert.ok(H.indexOf('<script src="/assets/aivideo-paylas.js?v=f2" defer></script>') > 0 && H.indexOf('/assets/aivideo-paylas.js?v=') < H.indexOf('/assets/aivideo.js?v='));
    assert.ok(H.indexOf('/assets/studyo-kurgu-yayin.js?v=') < H.indexOf('/assets/aivideo-paylas.js?v='), 'yayın kartı (SmcYayin) önce');
  });
}

test('aivideo.js + aivideo-paylas.js: PY kartı düzenleyicide yönetir; dışa aktarma sonucunda kart ve yönlendirme yok', () => {
  for (const id of ['av-paylas', 'av-paylas-durum', 'av-paylas-kart', 'h-av-paylas']) assert.ok(PYS.includes("'" + id + "'"), id);
  assert.ok(JS.includes("var PY=w.SmcAvPaylas&&typeof w.SmcAvPaylas.kur==='function'?w.SmcAvPaylas.kur({d:d,w:w,EN:EN,AZ:AZ,jeton:oturumJeton,api:API}):null;"));
  assert.ok(!JS.includes("getElementById('av-paylas"), 'aivideo.js HTML iskeleti aramaz');
  const yk = kes(JS, 'function yayinKur(');
  assert.ok(yk.includes('PY.video({') && !yk.includes('PY.git()'), 'kart PY ile açılır; oraya götüren düğme yok');
  assert.ok(!JS.includes('sayfanın altında') && !JS.includes('bottom of the page') && !JS.includes('av-yy-ac') && !JS.includes('av-disa-yayin'), 'yönlendirme cümlesi ve düğmesi kalktı');
  assert.equal((JS.match(/w\.SmcYayin\.ac\(/g) || []).length, 1, 'tek kart açma yeri');
  assert.ok(/kok:host\}/.test(yk), 'kart PY kutusuna (#av-paylas-kart) kurulur');
  assert.ok(yk.includes("kur:!w.SmcYayin||typeof w.SmcYayin.ac!=='function'?null:function(host){"), 'bileşen yoksa uyarıyı kart yazar');
  assert.ok(JS.includes("kaynak:'aivideo',aiEtiketi:true"));
  // üç yol + indir; video düzenleyicide hazırken ayrı "oluştur" adımı yok
  assert.ok(PYS.includes("['hemen','plan','hizli'].forEach("));
  assert.ok(PYS.includes("yollar(yolAc,a)") && kes(PYS, 'function yolAc(').includes('if(yay){if(yay.yol)yay.yol(x);return}'), 'yollar yayın kartına (ilk seçimde kurulur: AX6 inceleme 4)');
  assert.ok(!PYS.includes('oluştur ve paylaş') && !PYS.includes('Create and share') && !PYS.includes('henüz oluşturulmadı'), 'oluştur adımı metni yok');
  const hz = kes(PYS, 'hazir:function(');
  assert.ok(hz.includes('yollar(git1,b)') && hz.includes("git1('indir')"), 'hazırda üç yol + indir doğrudan');
  assert.match(PYS, /if\(dis\.getAttribute\('aria-disabled'\)!=='true'\)\{altan=true;sec=y;dis\.click\(\)\}/);
  assert.match(PYS, /if\(dis\.getAttribute\('aria-busy'\)!=='true'\)\{altan=false;sec=null;/, 'başlamazsa seçim düşer');
  const vd = kes(PYS, 'video:function(');
  assert.ok(vd.startsWith('video:function(o){var y=sec;sec=null;temiz();'), 'seçim temizlikten önce alınır');
  assert.ok(vd.includes("if(y==='indir')a.click()") && vd.includes("if(y&&y!=='indir')yolAc(y)"), 'seçilen yol kendiliğinden açılır');
  assert.ok(!kes(PYS, 'function temiz(').includes('sec='), 'temiz seçimi silmez (dışa aktarma başında hazir yeniden çalışır)');
  assert.ok(kes(PYS, 'altan:function(').includes('sec=null'), 'iptal/hata seçimi tüketir');
  assert.ok(JS.includes('var r=IL.yaz(o,asama);if(PY)PY.ilerle(r.y);') && kes(PYS, 'isliyor:function(').includes("el('progress','ck-ilerleme av-ilerleme')"));
  // odak: dışa aktarım bitince karta (A 8.1); hata olunca alttan başlatıldıysa karta, yoksa dışa aktar düğmesine
  assert.ok(JS.includes("/* AX6 (A 8.1): bitince odak paylaş kartına; inceleme 3: \"Editör’de düzenle\" başlattıysa odak sonuçta (Kütüphane yüklemesi bu sekmede) */if(PY)PY.altan();if(PY&&!edaB)PY.git();else a.focus();edaB=false}"));
  assert.match(JS, /if\(PY&&PY\.altan\(\)\)PY\.git\(\);else git\.focus\(\)/);
  assert.match(JS, /if\(PY\)\{PY\.altan\(\);PY\.hazir\(git\)\}/, 'iptalde bayrak tüketilir');
  const tz = kes(PYS, 'function temiz(');
  assert.ok(tz.indexOf('var ic=s.contains(d.activeElement)') < tz.indexOf("kart.textContent=''") && tz.includes('if(ic)'), 'odak temizlikten önce okunur');
  // giriş ve hesap bağlama bağlantısı yeni sekmede: video yalnız bu sayfanın belleğinde
  assert.ok(kes(PYS, 'function bag(').includes("a.target='_blank';a.rel='noopener'"));
  assert.match(JS, /E\.appendChild\(git\);E\.appendChild\(iptal\);if\(PY\)PY\.hazir\(git\);/);
  assert.match(JS, /serbest\(\);if\(PY\)PY\.isliyor\(\);/);
  assert.match(JS, /function serbest\(\)\{if\(PY&&git\)PY\.hazir\(git\);/);
  assert.match(JS, /if\(PY\)PY\.bos\(\);alan\.textContent=''/);
  assert.ok(PYS.includes("'/hesap/giris?r=%2Fai-video'") && PYS.includes("'/en/hesap/login?r=%2Fen%2Fai-video'"));
  assert.ok(PYS.includes("'/hesap/baglantilar'") && PYS.includes("'/en/hesap/connections'"));
  assert.match(CSS, /\.av-paylas\[hidden\]/);
});

test('AI Video F8d: dinamik düzenleyici — yapışkan çubuk, ilerleme şeridi, sahne kartları, örnekli başlangıç (statik)', () => {
  // yapışkan çubuk: z-index yerine DOM'da son eleman; dışa aktar düğmesi tek düğüm (taşınır, kopyalanmaz)
  const iSag = JS.indexOf('duz.appendChild(sag)'), iCb = JS.indexOf('duz.appendChild(cb.kok)');
  assert.ok(iSag > 0 && iCb > iSag, 'çubuk sol/sağ sütunlardan sonra eklenir');
  assert.equal(JS.split("dugme(T('Videoyu dışa aktar'").length - 1, 1, 'tek dışa aktar düğmesi');
  assert.ok(JS.includes('git:dp.git,iptal:dp.iptal,ilerleme:dp.il,hata:dp.hata});duz.appendChild(cb.kok)'), 'aynı git/iptal düğümü çubuğa; bileşen yoksa hata metni');
  assert.ok(JS.includes("b.appendChild(hp);return {b:b,yenile:bos,kapat:bos,ms:null,hata:hp}"), 'dışa aktarma yüklenemezse hata düğümü çubuğa verilir');
  // metin değişince önce metinYaz (sonSahne sıfırlar), sonra cizKare (şerit + aria-current yeniden yazılır)
  assert.match(JS, /function degisti\(yapi\)\{if\(yapi!==false\)metinYaz\(\);cizKare\(\);/);
  // açık sahne kümesi sil/çoğalt/taşı ile yeni sıraya uyar; görünüm değişince örnek önizleme kapanır
  assert.ok(JS.includes('AR.acikTakas(P.acikSahne,i,j)') && JS.includes('AR.acikKaydir(P.acikSahne,i,-1)') && JS.includes('AR.acikKaydir(P.acikSahne,i+1,1)'));
  assert.ok(JS.includes('oynatDur();AR.ornekKapat();'));
  // ilerleme şeridi yalnız sahne değişince yazılır
  assert.match(JS, /if\(r\.sahne!==sonSahne\)\{sonSahne=r\.sahne;ilr\.sec\(r\.sahne\);/);
  // sahneyeGit: önce kartı açar, sonra odak
  const sg = kes(JS, 'function sahneyeGit(');
  assert.ok(sg.indexOf('c.ac(true)') > 0 && sg.indexOf('c.ac(true)') < sg.indexOf('.focus()'));
  // sahne kartı eylemleri: data-k + aria-label + Alt+↑/↓ korunur
  // UX bölüm 10: düğmeler aivideo-sahne-kart.js eylem()'inde (data-k ve "Sahne n yeniden yaz" adı orada)
  const KS = oku('assets/aivideo-sahne-kart.js');
  for (const k of ['yukari', 'asagi', 'kopya', 'revize', 'diger', 'sil']) assert.ok(KS.includes("'" + k + "'"), k);
  assert.ok(KS.includes("yenidenE: 'Sahne {n} yeniden yaz'") && KS.includes("yenidenE: 'Rewrite scene {n}'"));
  assert.match(JS, /if\(!e\.altKey\|\|\(e\.key!=='ArrowUp'&&e\.key!=='ArrowDown'\)\)return;/);
  assert.ok(JS.includes('P.acikSahne=AR.acikIlk('), 'varsayılan açık kartlar');
  // UX bölüm 12 (B07-2): dışa aktarma başlayınca odak taşınmaz; ilerleme çubukta düğmenin yanında, düğme süren fiil ("Dışa aktarılıyor…")
  assert.ok(JS.includes("git.textContent=T('Dışa aktarılıyor…','Exporting…');iptal.hidden=false;") && !/ilE\.focus/.test(JS));
  // örnekle dene: konu brif'e taşınır; F8c açılış yolu korunur
  assert.ok(JS.includes("yazi(typeof k0==='string'?k0:g0?g0.konu:''"), 'E3\': Taslaklar\'dan Geri brifi geri yükler');
  assert.ok(JS.includes('AR.ornekler(') && JS.includes('AR.ornek(') && JS.includes('AR.basIzgara('));
  assert.ok(JS.includes("q.get('taslak')||q.get('draft')") && JS.includes("q.has('yeni')"));
  assert.ok(JS.includes("'av-eylem av-son'") && JS.includes("'btn-cizgi btn-kucuk av-yeni av-ust-genis'"));
});

test('F9A logo: boyut kaydırıcısı + konum seçimi TR/EN, durum metni konuma göre, önizleme ortak logoCiz ile', () => {
  assert.ok(!JS.includes('sol üstte görünür.') && !JS.includes('appears top left in the preview'), 'eski sabit "sol üstte" metni kalmadı');
  assert.ok(JS.includes("T('Logo boyutu','Logo size')") && JS.includes("T('Logo konumu','Logo position')"));
  assert.ok(JS.includes("by.min='8';by.max='40'"), 'kaydırıcı %8–40');
  for (const k of ["'sol-ust'", "'sag-ust'", "'sol-alt'", "'sag-alt'"]) assert.ok(JS.includes(k), k);
  assert.ok(JS.includes("T('Logo hazır: önizlemede '+a[2]+' görünür.','Logo ready: it appears '+a[3]+' in the preview.')"));
  assert.ok(JS.includes("aria-valuetext"), 'kaydırıcı değeri ekran okuyucuya yüzdeyle');
  assert.ok(JS.includes('w.SmcAvDisa.logoCiz(cx,P.logoBmp,cv.width,cv.height,P.film,P.logoAyar,oy.t,P.logoKarar)'), 'önizleme dışa aktarmayla aynı yerleşim');
  assert.ok(!/G\.w\*0\.2/.test(JS), 'eski sabit yerleşim kalmadı');
  assert.equal((JS.match(/logoAyar:P\.logoAyar/g) || []).length, 3, 'kapak + anl + aktar');
  assert.ok(JS.includes('logoAyar:anl.logoAyar'), 'otomatik kapak aynı ayarla');
  assert.ok(CSS.includes('.av-logo-ayar[hidden]{display:none}'));
});

test('F9B başlangıç: yalnız istemden video — şablon kartı yok, tek istem alanı + sayaç, Video oluştur + İstemi geliştir, Ayrıntılar açılır', () => {
  // şablon yolu arayüzden kalktı (sablonUret sema'da ve kendi testlerinde kalır)
  for (const y of ['Şablondan başla', 'Start from a template', 'function sablon(', 'sablon()', 'SAB_ALAN', "'av-secim", 'function brif(', 'şablondan başla']) assert.ok(!JS.includes(y), 'kalmamalı: ' + y);
  assert.ok(!CSS.includes('.av-secim') && !CSS.includes('.av-sablon'), 'ölü şablon/seçim kuralları silindi');
  const b = kes(JS, 'function baslangic(');
  assert.ok(!b.includes('sablon'), 'başlangıçta şablon yolu yok');
  assert.ok(b.includes("T('Ne anlatan bir video istiyorsun?','What should your video be about?')"));
  assert.ok(b.includes("yazi(typeof k0==='string'?k0:g0?g0.konu:'',300,4)"), 'istem 300 karakter');
  assert.ok(b.includes("'ipucu av-sayac'") && b.includes("+' / 300'"), 'karakter sayacı');
  assert.ok(b.includes("T('Video oluştur','Create video')") && b.includes("setAttribute('data-birincil','')"), 'birincil düğme');
  assert.ok(b.includes("T('İstemi geliştir','Improve prompt')") && b.includes("T('Geri al','Undo')"));
  assert.ok(b.includes("T('Proje aç','Open a project')") && b.includes("'av-eylem av-son'"), 'son proje + Proje aç korunur (AX16: eski Taslak aç)');
  // Ayrıntılar: kitle/amaç/ton/rakamlar + ayarlar açılır bölümde (F9D1: tarz varsayılanı oto)
  assert.ok(b.includes("el('details','st-acilir av-ayrinti')") && b.includes("T('Ayrıntılar','Details')"));
  const ay = b.indexOf("el('details'"), ic = b.indexOf('ayarlar(ic,');
  assert.ok(ay > 0 && ic > ay, 'ayarlar Ayrıntılar içinde');
  assert.ok(b.includes("tarz:'oto'") && b.includes("'tanitim'") && b.includes("'samimi'"), 'varsayılanlar dolu');
  assert.ok(b.includes("T('Hedef kitle (isteğe bağlı)','Audience (optional)')") && b.includes("T('Kaynaklı rakamlar (isteğe bağlı)','Sourced figures (optional)')"));
  // ayarlar hatalıysa Ayrıntılar açılıp odak oraya
  assert.ok(b.includes('if(!v){ay.open=true;'));
  // İstemi geliştir: mod istem, fikir + dil; dönen brifle doldurur, Geri al önceki anlık görüntüyü döndürür
  assert.ok(b.includes("var ig={mod:'istem',fikir:k,dil:o.dil.value};if(kipU.yaratici())ig.kip='yaratici';istek(ig,30000)"), 'F12-6: Yaratıcıda istem kip ile gider');
  assert.ok(b.includes('onceki=anlik();var an=doldur(b,true),n=aiSay();AR.ayrintiOzet(sm,n,EN);if(puIst){puIst.sifirla();puIst.kok.hidden=false}gelOk('), 'UX bölüm 4: Geri al sonuç şeridinde; AX15: Ayrıntılar kapalı kalır');
  assert.ok(b.includes('S.TARZ.indexOf(b.tarz)>=0') && b.includes('AD.amac[b.amac]') && b.includes('AD.ton[b.ton]'), 'brif değerleri istemcide de sınanır');
  assert.ok(b.includes("mesgulYap(gel)") && JS.includes("b.setAttribute('aria-busy','true')"), 'yüklenirken meşgul');
  // AI kapalıysa iki düğme gerekçeyle pasif; hak yoksa yalnız plan (istem hak düşmez); şablona düşmez
  assert.ok(b.includes("T('Örnek kipte AI kapalı.','AI is off in sample mode.')") && b.includes("planNot=aiNot||(hakYok()?hakNot():'')") && JS.includes("T('Bu ayki video hakkın bitti.','Your video allowance for this month is used up.')") && JS.includes("T('Hakkın kalmadı.','No allowance left.')"), 'UX adım 1 inceleme: hak metni hakNot()\'tan (ay/gün ayrımı)');
  assert.ok(b.includes("if(planNot){gonder.setAttribute('aria-disabled','true')") && b.includes("if(aiNot)gel.setAttribute('aria-disabled','true')"));
  // istem hataları TR/EN
  assert.ok(BRIF.includes("istem:['Bugünkü istem geliştirme hakkın bitti; yarın yenilenir.','You have used today\\'s prompt improvements; they reset tomorrow.']"));
  assert.ok(JS.includes("r.mod==='istem'&&(k==='llm_fail'||k==='invalid_output')"));
  // istem Turnstile istemez
  assert.ok(JS.includes("((govde.mod==='istem'||govde.mod==='posttan')?Promise.resolve(''):tsAl())"), 'F18-2: posttan da Turnstile istemez');
  // HTML giriş metinleri yeni akışa göre (AX10: açıklama HTML'den başlangıç formunun ilk satırına taşındı)
  assert.ok(!SAYFA.tr.includes('şablon seç') && !SAYFA.en.includes('pick a template'));
  assert.ok(!SAYFA.tr.includes('istemini AI ile geliştir') && !SAYFA.en.includes('let AI improve your prompt'));
  assert.ok(b.includes('istemini AI ile geliştir') && b.includes('let AI improve your prompt'));
});

test('F9B örnek döşemesi istemi doldurur, planı başlatmaz', () => {
  const b = kes(JS, 'function baslangic(');
  assert.ok(b.includes('AR.ornekler({EN:EN,sec:ornSec})') && b.includes('AR.ornekCip({EN:EN,sec:ornSec})'), 'ornekler sec bulunamadı (AX15: kart listesi ve çipler aynı işlev)');
  const fn = kes(b, 'function ornSec(k){'), govde = fn.slice(fn.indexOf('{') + 1, -1);
  assert.ok(govde.includes('konu.value=k'), 'istemi doldurur');
  assert.ok(!/istek|submit|requestSubmit|click|mod:/.test(govde), 'planı başlatmaz: ' + govde);
  // vm: sec çağrısı yalnız istem alanını ve sayacı günceller
  const konu = { value: '', focus() { this.odak = true } }, hata = [];
  const ctx = { konu, mesgul: false, sayac() { ctx.sayildi = true }, alanHata(k, mm) { hata.push(mm) }, istek() { throw new Error('istek çağrılmamalı') }, ak: { konu(k) { ctx.akKonu = k } } };
  vm.createContext(ctx);
  const sec = vm.runInContext('(function(k){' + govde + '})', ctx);
  sec('Kafe sadakat kartı');
  assert.equal(konu.value, 'Kafe sadakat kartı');
  assert.ok(ctx.sayildi && konu.odak);
  assert.equal(ctx.akKonu, 'Kafe sadakat kartı', 'Akış konu değişimini görür (U7 bayat değer)');
  assert.deepEqual(hata, ['']);
  // F15 §2: üretim sürerken (mesgul) örnek döşemesi istemi değiştirmez
  ctx.mesgul = true; sec('Başka konu');
  assert.equal(konu.value, 'Kafe sadakat kartı', 'kilitliyken istem aynı');
});

test('F9D1 tarz: seçici Otomatik (önerilen) + 11 paket TR/EN; oto planda kacin = son 3 tarz (Studyo.depo), plan dönünce güncellenir', () => {
  const ARAYUZ = oku('assets/aivideo-arayuz.js');
  assert.ok(JS.includes("oto:['Otomatik (önerilen)','Automatic (recommended)']"));
  for (const t of ['neon', 'editoryal', 'brutal', 'minimal', 'pop', 'sinematik', 'retro', 'organik']) {
    assert.match(JS, new RegExp(t + ":\\['[^']+','[^']+'\\]"), 'AD.tarz ' + t);
    assert.match(ARAYUZ, new RegExp(t + ": \\['[^']+', '[^']+'\\]"), 'ALT.tarz ' + t);
  }
  assert.ok(JS.includes("secenek('tarz',[S.TARZ_OTO].concat(S.TARZ))"), 'oto ilk seçenek');
  assert.ok(JS.includes('if(v.tarz===S.TARZ_OTO)govde.kacin=sonTarzlar();'), 'kacin yalnız oto');
  assert.ok(JS.includes('sonTarzEkle(r.film.tarz);'), 'plan dönünce son tarzlar');
  assert.ok(JS.includes('St.depo(SON_TARZ,v)') && JS.includes('.slice(0,3)'), 'kabuk deposu, en çok 3');
  assert.ok(JS.includes('b.tarz===S.TARZ_OTO||S.TARZ.indexOf(b.tarz)>=0'), 'istem brifi oto da olabilir');
});

test('U7 plan tohumu: istemci tohumu gönderir (hata sonrası aynı, başarıdan sonra yeni); kompozitör sunucunun tohumu, hedef süre ve iskeletiyle kurar', () => {
  assert.ok(JS.includes('var planTohum=null;'));
  assert.ok(JS.includes('if(planTohum==null&&KM)planTohum=KM.yeniTohum();if(planTohum!=null)govde.tohum=planTohum;'), 'gövdede tohum');
  assert.ok(JS.includes('bitir();planTohum=null;'), 'yalnız başarılı yanıtta sıfırlanır');
  assert.ok(JS.includes('KM.yeniFilm(r.film,w,{sure:v.sure,tohum:r.film.tohum,iskelet:y.yapi})'), 'iskelet = yanıttaki yapi');
  assert.ok(JS.indexOf('govde.tohum=planTohum') < JS.indexOf('istek(govde,95000)'), 'tohum istekten önce');
});

/* F9Y: TR ve EN sayfa aynı varlık sürümlerini yükler (birinde artırılıp ötekinde unutulan ?v önbellekte eski dosya bırakır) */
test('ai-video.html ve en/ai-video.html: /assets/… ?v değerleri ve sırası birebir aynı', () => {
  const surumler = (H) => [...H.matchAll(/(?:src|href)="(\/assets\/[^"?]+)\?v=([^"]+)"/g)].map((m) => m[1] + '?v=' + m[2]);
  const tr = surumler(SAYFA.tr), en = surumler(SAYFA.en);
  assert.ok(tr.length >= 25, 'en az 25 sürümlü varlık: ' + tr.length);
  assert.deepEqual(en, tr);
  assert.equal(new Set(tr.map((s) => s.split('?')[0])).size, tr.length, 'aynı varlık iki kez yüklenmemeli');
});

/* ---- F11c: Yönetim > Maliyet "Yaratıcı" kartı (smc-admin.js yaraticiSatir/yaraticiCiz; veri B'nin §2.6 rapor satırı j.yaratici={g7,g30}) ---- */
test('F11c Maliyet Yaratıcı kartı: 7/30 gün alanları, boş/eksik veri, dipnot sınırları, yalnız textContent', () => {
  const ADM = oku('assets/smc-admin.js'), HTML = oku('hesap/admin.html'), ACSS = oku('assets/smc-admin.css');
  const dilim = (bas, son) => { const b = ADM.indexOf(bas), e = ADM.indexOf(son, b); assert.ok(b > 0 && e > b, bas); return ADM.slice(b, e); };
  const bicim = dilim('  var NF={};', '\n  function ondalik(');
  const kart = dilim('  var YR_OLCUT=', '\n  /* yığılmış sütun grafik');
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(kart));
  // küçük sahte DOM: el/tablo smc-admin.js ile aynı sözleşme (tablo boşsa ad-bos yazar ve null döner)
  const dugum = (tag, cls, txt) => ({ tag, className: cls || '', textContent: txt == null ? '' : String(txt), cocuk: [],
    appendChild(x) { this.cocuk.push(x); return x }, insertBefore(x) { this.cocuk.unshift(x); return x }, get firstChild() { return this.cocuk[0] } });
  const sayi = (n) => (n == null || n === '') ? '—' : Number(n).toLocaleString('tr-TR');
  let sonTablo = null;
  const tablo = (kap, kol, satir, bos) => { kap.cocuk = []; if (!satir.length) { kap.appendChild(dugum('p', 'ad-bos', bos)); return null }
    sonTablo = { kol: kol.map((k) => k.b), satir: satir.map((r) => kol.map((k) => k.v(r))) }; kap.appendChild(dugum('table')); return {}; };
  const kap = dugum('div');
  const F = new Function('sayi', 'el', 'tablo', '$', bicim + kart + '\nreturn {yaraticiSatir, yaraticiCiz, YR_NOT};')(sayi, dugum, tablo, (q) => (q === '#ad-m-yaratici' ? kap : null));
  const g = { video: 12, sahne: 120, saniye: 600, cagri_sahne: 150, cizilen: 110, iade_video: 1,
    usd_video: 0.85, usd_cizilen_sahne: 0.0612, usd_saniye: 0.01417, tekrar_orani: 0.25, kesin_hata_orani: 0.05, cizim_orani: 0.917, iade_orani: 0.083 };
  const s = F.yaraticiSatir({ g7: g, g30: { ...g, video: 40 } });
  assert.deepEqual(s.map((r) => r[0]), ['Video', 'Planlanan sahne', 'Çizilen sahne', 'Video başı USD', 'Çizilen sahne başı USD', 'Saniye başı USD',
    'Tekrar oranı', 'Kesin hata oranı', 'Çizim başarı oranı', 'İade oranı (video)']);
  assert.equal(s[0][1], '12'); assert.equal(s[0][2], '40');
  const usd = s.find((r) => r[0] === 'Video başı USD')[1];
  assert.ok(/0,8500/.test(usd) && /\$/.test(usd), usd);
  assert.ok(/25/.test(s.find((r) => r[0] === 'Tekrar oranı')[1]) && /%/.test(s.find((r) => r[0] === 'Tekrar oranı')[1]));
  // payda 0 → sunucu null; eksik pencere → '—'
  const bos = F.yaraticiSatir({ g7: { video: 0, usd_video: null, tekrar_orani: null } });
  assert.equal(bos[0][1], '0'); assert.ok(bos.slice(3).every((r) => r[1] === '—' && r[2] === '—'));
  assert.ok(F.yaraticiSatir(null).every((r) => r[1] === '—'));
  // çizim: veri var → tablo (Ölçüt / Son 7 gün / Son 30 gün) + 4 dipnot; dipnot Geliştir/Benzer ve yeniden plan sınırını söyler
  F.yaraticiCiz({ yaratici: { g7: g, g30: g } });
  assert.deepEqual(sonTablo.kol, ['Ölçüt', 'Son 7 gün', 'Son 30 gün']);
  const ul = kap.cocuk.at(-1);
  assert.equal(ul.className, 'ad-m-dipnot'); assert.equal(ul.cocuk.length, 4);
  assert.ok(F.YR_NOT.some((t) => t.includes('Geliştir') && t.includes('Benzerini yap')));
  assert.ok(F.YR_NOT.some((t) => t.includes('yeniden plan') && t.includes('2 kat')));
  // eski sunucu (alan yok) → "henüz yok"; 30 günde video yok → bilgi satırı en üstte
  F.yaraticiCiz({});
  assert.equal(kap.cocuk.length, 1); assert.equal(kap.cocuk[0].textContent, 'Yaratıcı mod raporu henüz yok.');
  F.yaraticiCiz({ yaratici: { g7: { video: 0 }, g30: { video: 0 } } });
  assert.equal(kap.cocuk[0].textContent, 'Son 30 günde yaratıcı video yok.');
  // bağlantı: maliyetCiz tavandan sonra kartı çizer; admin.html kap + ?v; css dipnot kit belirteçli
  assert.ok(ADM.includes('    tavanCiz(j);\n    yaraticiCiz(j);\n    grafikCiz(j);'));
  assert.ok(HTML.includes('<div class="ad-bolum ad-bolum-tam"><h2>Yaratıcı AI video</h2><div id="ad-m-yaratici"></div></div>'));
  assert.ok(HTML.includes('/assets/smc-admin.js?v=a49" defer') && HTML.includes('/assets/smc-admin.css?v=f23"'));
  assert.ok(/\.ad-m-dipnot\{margin:0;padding:var\(--s3\) var\(--s4\) 0;color:var\(--ink3\);font:var\(--t-12\)\}/.test(ACSS));
});
