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
  assert.ok(menulu.length >= 37, 'menülü sayfa sayısı ' + menulu.length);
  for (const [ad, H] of menulu) {
    const EN = ad.startsWith('en/'), kendi = ad === 'ai-video.html' || ad === 'en/ai-video.html';
    const yol = EN ? '/en/ai-video' : '/ai-video';
    assert.equal((H.match(/\sdata-aivideo[\s>]/g) || []).length, 1, ad + ': tek data-aivideo');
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
    assert.equal((H.match(/aria-current="page"/g) || []).length <= 1, true, ad + ': en çok bir aria-current');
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
    }, { 'aivideo.css': 'f4', 'aivideo.js': 'f4', 'studyo.css': 'f21', 'studyo-kabuk.js': 'f19', 'hak-cip.js': 'f13', 'ust-hesap.js': 'f19' });
    const sira = ['/assets/hak-cip.js?v=f13" defer', '/assets/studyo-kabuk.js?v=f19" defer', '/assets/ust-hesap.js?v=f19" defer',
      '/assets/aivideo-palet.js?v=f1" defer', '/assets/aivideo-sema.js?v=f1" defer', '/assets/aivideo-motor.js?v=f1" defer',
      '/assets/aivideo-mux.js?v=f2" defer', '/assets/aivideo-ses.js?v=f2" defer', '/assets/aivideo-disa.js?v=f2" defer', '/assets/studyo-kurgu-yayin.js?v=f8" defer', '/assets/aivideo.js?v=f4" defer'].map((s) => H.indexOf(s));
    assert.ok(sira.every((x) => x > 0), 'on bir defer script var');
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, 'sıra: hak-cip, studyo-kabuk, ust-hesap, palet, sema, motor, mux, ses, disa, kurgu-yayin, aivideo');
    assert.ok(H.indexOf('/assets/panel.css') < H.indexOf('/assets/aivideo.css'), 'aivideo.css panel.css\'ten sonra');
    assert.ok(H.includes(TR ? '<a href="/en/ai-video" hreflang="en" lang="en" data-sabit>' : '<a href="/ai-video" hreflang="tr" lang="tr" data-sabit>'), 'dil değiştirici');
  });
}

/* ---- vm: hak-cip.js av() ---- */
function hakBaglam(depo, linkler) {
  const olaylar = [];
  const d = {
    querySelectorAll: (s) => { assert.equal(s, '.st-rail a.st-link[data-aivideo]'); return linkler },
    dispatchEvent: (e) => { olaylar.push(e) },
  };
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v) }, removeItem: (k) => { delete depo[k] } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail } }
  const c = { d, H: {}, sessionStorage: ss, CustomEvent, olaylar };
  vm.createContext(c);
  const avk = HAK.match(/^var AVK='smc-aivideo';$/m);
  assert.ok(avk, 'AVK satırı');
  vm.runInContext([avk[0], kes(HAK, 'function avLink('), kes(HAK, 'function av(')].join('\n'), c);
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
