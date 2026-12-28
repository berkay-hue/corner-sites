// SMC Kütüphane K2 (21.12): istemci sayfası + menü bağlantısı + paylaşılan kabuk kayıtları.
// - 39 menülü sayfada (kök, en/, hesap/, en/hesap/) "Bağlı hesaplar"ın hemen ardından tek [data-kutuphane] bağlantısı.
// - YOL / R_RE / DONUS_RE / YEREL_TAM / palet satırları; hak-cip ku() vm'de (bayrak → görünürlük + önbellek + olay).
// - varlik.js saf işlevleri (Node require), yeni sayfaların yapısı ve ?v değerleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const HAK = oku('assets/hak-cip.js');
const HESAP = oku('assets/smc-hesap.js');
const UST = oku('assets/ust-hesap.js');
const KABUK = oku('assets/studyo-kabuk.js');
const PALET = oku('assets/palet-veri.js');
const SAYFA = { tr: oku('kutuphane.html'), en: oku('en/library.html') };
const V = createRequire(import.meta.url)(fileURLToPath(new URL('assets/varlik.js', kok)));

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

const menulu = [];
for (const on of ['', 'en/', 'hesap/', 'en/hesap/']) {
  for (const f of readdirSync(new URL(on || '.', kok))) {
    if (!f.endsWith('.html')) continue;
    const H = oku(on + f);
    if (H.includes('class="st-rail')) menulu.push([on + f, H]);
  }
}

const IKON = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="m15 5.2 3.7-1 3 14.6-3.7 1z"/></svg>';
/* puan turu 2 (h): /ai-video'da bağlantı kota yanıtını beklemeden görünür başlar (hak-cip.js kapalıysa gizler, kilitliyse "Pro" rozeti ekler) */
const AV_GORUNUR = /^(en\/)?ai-video\.html$/;
const link = (en, kendi, gorunur) => {
  const [yol, ad] = en ? ['/en/library', 'Library'] : ['/kutuphane', 'Kütüphane'];
  return `<a class="st-link" href="${yol}" ${kendi ? 'aria-current="page" ' : gorunur ? '' : 'hidden '}data-kutuphane data-ipucu="${ad}" aria-label="${ad}">${IKON}<span class="st-link-ad ck-yan__metin">${ad}</span></a>`;
};

test(`menü: ${menulu.length} sayfada "Bağlı hesaplar"ın hemen ardından tek Kütüphane bağlantısı (tam biçim)`, () => {
  assert.equal(menulu.length, 41, 'menülü sayfa sayısı ' + menulu.length);
  for (const [ad, H] of menulu) {
    const en = ad.startsWith('en/'), kendi = ad === 'kutuphane.html' || ad === 'en/library.html';
    assert.equal((H.match(/\sdata-kutuphane[\s>]/g) || []).length, 1, ad + ': tek data-kutuphane');
    const beklenen = link(en, kendi, AV_GORUNUR.test(ad));
    assert.equal(H.split(beklenen).length - 1, 1, ad + ': bağlantı biçimi');
    const bag = en ? '/en/hesap/connections' : '/hesap/baglantilar';
    const i = H.indexOf(`<a class="st-link" href="${bag}"`);
    assert.ok(i > 0, ad + ': Bağlı hesaplar bağlantısı');
    const son = H.indexOf('</a>', i) + 4;
    assert.equal(H.slice(son).trimStart().indexOf(beklenen), 0, ad + ': Bağlı hesaplar\'ın hemen ardından');
    assert.equal((H.replace(/<div class="ck-sekmeler av-serit"[^]*?<\/div><\/div>/, "").match(/aria-current="page"/g) || []).length <= 1, true, ad + ': en çok bir aria-current');
    /* E1r: Oluştur grubu LinkedIn, Kısa video, AI Video, Editör, Görsel, Blog, Diğer araçlar (AI Video ile Editör ayrı öğe); Kütüphane Marka grubunda kalır */
    const g0 = H.indexOf('data-grup="olustur"'), g1 = H.indexOf('<details class="st-diger"', g0);
    const hrefler = (H.slice(g0, g1).match(/<a class="st-link" href="[^"]+"/g) || []).map((x) => x.slice(25, -1));
    assert.deepEqual(hrefler, en ? ['/en/', '/en/video', '/en/ai-video', '/en/editor', '/en/visual', '/en/blog'] : ['/', '/video', '/ai-video', '/editor', '/gorsel', '/blog'], ad + ': Oluştur sırası');
    assert.ok(H.indexOf(beklenen) > H.indexOf('data-grup="marka"'), ad + ': Kütüphane Marka grubunda');
  }
});

test('smc-hesap: YOL, R_RE, YEREL_TAM ve sayfa başlatıcısı', () => {
  assert.ok(HESAP.includes("kutuphane:['/kutuphane','/en/library']"));
  const R = regexAl(HESAP, 'R_RE');
  for (const y of ['/kutuphane', '/en/library']) assert.ok(R.test(y), 'R_RE ' + y);
  const yerel = (src) => { const m = src.match(/YEREL_TAM=\[([^\]]*)\]/); assert.ok(m); return m[1] };
  assert.ok(yerel(HESAP).includes("'smc-kutuphane'"), 'smc-hesap YEREL_TAM');
  assert.ok(yerel(UST).includes("'smc-kutuphane'"), 'ust-hesap YEREL_TAM');
  assert.match(HESAP, /else if\(SAYFA==='kutuphane'\)\{ekran\('ana'\);if\(typeof window\.smcKutuphaneBasla==='function'\)window\.smcKutuphaneBasla\(\{istek:istek,/);
});

test('studyo-kabuk: DONUS_RE Kütüphane yollarını kabul eder', () => {
  const R = regexAl(KABUK, 'DONUS_RE');
  for (const y of ['/kutuphane', '/en/library']) assert.ok(R.test(y), 'DONUS_RE ' + y);
  assert.ok(!R.test('/kutuphane/../x'));
});

test('palet-veri: Marka/Brand Kütüphane satırı yalnız bayrak önbellekte açıkken', () => {
  assert.ok(PALET.includes("['Marka','Kütüphane','/kutuphane','ku']"));
  assert.ok(PALET.includes("['Brand','Library','/en/library','ku']"));
  assert.ok(PALET.includes("'/kutuphane':") && PALET.includes("'/en/library':"), 'ESAN anahtarları');
  assert.ok(PALET.includes("function kuAcik(){try{return sessionStorage.getItem('smc-kutuphane')==='1'}catch(e){return false}}"));
  assert.ok(PALET.includes("if(r[3]==='ku'&&!kuAcik())return;"));
});

/* ---- vm: hak-cip.js ku() ---- */
function kuBaglam(depo, linkler) {
  const olaylar = [];
  const d = {
    querySelectorAll: (s) => { assert.equal(s, '.st-rail a.st-link[data-kutuphane]'); return linkler },
    dispatchEvent: (e) => { olaylar.push(e) },
    createElement: (t) => yeniDugum(t, 1),
    createTextNode: (x) => ({ nodeType: 3, textContent: x, parentNode: null }),
  };
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v) }, removeItem: (k) => { delete depo[k] } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail } }
  const c = { d, H: {}, sessionStorage: ss, CustomEvent, olaylar, T: (a) => a };
  vm.createContext(c);
  const kuk = HAK.match(/^var KUK='smc-kutuphane';$/m);
  assert.ok(kuk, 'KUK satırı');
  vm.runInContext([kuk[0], kes(HAK, 'function proRozet('), kes(HAK, 'function kuLink('), kes(HAK, 'function ku(')].join('\n'), c);
  return c;
}
/* S fazı: rozet testi için küçük DOM taklidi (öznitelik, çocuk ekleme/silme, [data-pro-rozet] ve .st-link-ad araması) */
function yeniDugum(tag, nodeType) {
  const n = { tagName: tag, nodeType, ozn: {}, cocuk: [], parentNode: null, className: '', textContent: '', hidden: false,
    setAttribute(k, v) { this.ozn[k] = String(v) }, getAttribute(k) { return k in this.ozn ? this.ozn[k] : null },
    appendChild(x) { x.parentNode = this; this.cocuk.push(x); return x },
    removeChild(x) { this.cocuk = this.cocuk.filter((y) => y !== x); x.parentNode = null; return x },
    get previousSibling() { const p = this.parentNode; if (!p) return null; const i = p.cocuk.indexOf(this); return i > 0 ? p.cocuk[i - 1] : null },
    querySelector(s) {
      const ara = (k) => { for (const x of k.cocuk || []) { if (x.nodeType === 1 && ((s === '[data-pro-rozet]' && 'data-pro-rozet' in x.ozn) || (s === '.st-link-ad' && x.className.split(' ').includes('st-link-ad')))) return x; const y = ara(x); if (y) return y } return null };
      return ara(this);
    } };
  return n;
}
function menuLink(ad, ozn) {
  const a = yeniDugum('a', 1), m = yeniDugum('span', 1);
  m.className = 'st-link-ad ck-yan__metin'; m.textContent = ad; a.appendChild(m);
  a.hidden = true; a.setAttribute('aria-label', ad); a.setAttribute('data-ipucu', ad);
  for (const k of Object.keys(ozn || {})) a.setAttribute(k, ozn[k]);
  return a;
}

test('hak-cip ku(): açık → görünür + önbellek + olay; kapalı → gizli + silinir; hata → değişmez; kendi sayfası gizlenmez', () => {
  const depo = {}, at = () => null, kendi = { hidden: false, getAttribute: (k) => (k === 'aria-current' ? 'page' : null) };
  const linkler = [{ hidden: true, getAttribute: at }, { hidden: true, getAttribute: at }];
  const c = kuBaglam(depo, [...linkler, kendi]);
  c.ku({ kutuphane: true });
  assert.ok(linkler.every((a) => a.hidden === false));
  assert.equal(depo['smc-kutuphane'], '1');
  assert.equal(c.H.kutuphane.acik, true);
  assert.equal(c.olaylar.at(-1).type, 'smc:kutuphane');
  c.ku(null);
  assert.ok(linkler.every((a) => a.hidden === false));
  assert.equal(depo['smc-kutuphane'], '1');
  assert.equal(c.H.kutuphane.acik, null);
  for (const r of [{}, { kutuphane: false }, { kutuphane: 'true' }, { kutuphane: 1 }]) {
    linkler.forEach((a) => { a.hidden = false }); depo['smc-kutuphane'] = '1';
    c.ku(r);
    assert.ok(linkler.every((a) => a.hidden === true), JSON.stringify(r));
    assert.equal(kendi.hidden, false, 'aria-current="page" gizlenmez');
    assert.ok(!('smc-kutuphane' in depo));
    assert.equal(c.H.kutuphane.acik, false);
  }
  assert.equal(c.olaylar.length, 6);
});

test('S fazı hak-cip ku(): bayrak açık + plan kilitli → bağlantı görünür, "Pro" rozeti, depo "k", smcHak.kutuphane.kilit; açılınca rozet kalkar', () => {
  const depo = {}, a = menuLink('Kütüphane'), kendi = menuLink('Kütüphane', { 'aria-current': 'page' });
  const c = kuBaglam(depo, [a, kendi]);
  c.ku({ kutuphane: false, kutuphane_kilit: true });
  assert.equal(a.hidden, false, 'kilitliyken de görünür');
  assert.equal(depo['smc-kutuphane'], 'k');
  assert.deepEqual({ ...c.H.kutuphane }, { acik: false, kilit: true });
  assert.deepEqual({ ...c.olaylar.at(-1).detail }, { acik: false, kilit: true });
  const r = a.querySelector('[data-pro-rozet]');
  assert.ok(r, 'rozet eklendi');
  assert.equal(r.className, 'ck-rozet ck-rozet--bilgi');
  assert.equal(r.textContent, 'Pro');
  assert.equal(r.getAttribute('aria-hidden'), 'true');
  assert.equal(r.parentNode.className, 'st-link-ad ck-yan__metin', 'rozet ad içinde (dar rayda adla birlikte gizlenir)');
  assert.equal(a.getAttribute('aria-label'), 'Kütüphane · Pro’da var');
  assert.equal(a.getAttribute('data-ipucu'), 'Kütüphane · Pro’da var');
  c.ku({ kutuphane: false, kutuphane_kilit: true });
  assert.equal(a.querySelector('.st-link-ad').cocuk.filter((x) => x.nodeType === 1).length, 1, 'ikinci rozet eklenmez');
  c.ku({ kutuphane: true });
  assert.equal(a.hidden, false);
  assert.equal(a.querySelector('[data-pro-rozet]'), null, 'açılınca rozet kalkar');
  assert.equal(a.querySelector('.st-link-ad').cocuk.length, 0, 'boşluk düğümü de kalkar');
  assert.equal(a.getAttribute('aria-label'), 'Kütüphane');
  assert.equal(depo['smc-kutuphane'], '1');
  assert.equal(c.H.kutuphane.kilit, false);
  c.ku({ kutuphane: false, kutuphane_kilit: true });
  c.ku({ kutuphane: false });
  assert.equal(a.hidden, true, 'bayrak kapalı → gizli');
  assert.equal(a.querySelector('[data-pro-rozet]'), null);
  assert.ok(!('smc-kutuphane' in depo));
  assert.equal(kendi.hidden, false, 'aria-current="page" bağlantısı gizlenmez');
  c.ku({ kutuphane_kilit: true, kutuphane: true });
  assert.deepEqual({ ...c.H.kutuphane }, { acik: true, kilit: false }, 'açık kilidi ezer');
});

test('hak-cip: av() ku()\'yu çağırır, smcHak.ku dışa açık, önbellek geri yükleme stüdyo sayfasında da çalışır', () => {
  assert.ok(HAK.includes('ku:ku,kutuphane:null'));
  assert.ok(HAK.includes("if(typeof H.ku==='function')H.ku(r)}"));
  const geri = "try{var kv=sessionStorage.getItem(KUK);if(kv==='1'||kv==='k')kuLink(kv==='1',kv==='k')}catch(e){}";
  assert.ok(HAK.includes(geri));
  assert.ok(HAK.indexOf(geri) < HAK.indexOf('if(KABUK)return;'));
});

/* ---- varlik.js saf işlevler ---- */
test('varlik.js boyutYaz/kotaYaz: ondalık birimler, TR/EN', () => {
  assert.equal(V.kotaYaz({ bayt: 320e6, bayt_max: 500e6, adet: 42 }, 'tr'), '320 MB / 500 MB · 42 dosya');
  assert.equal(V.kotaYaz({ bayt: 320e6, bayt_max: 500e6, adet: 1 }, 'en'), '320 MB / 500 MB · 1 file');
  assert.equal(V.kotaYaz({ bayt: 0, bayt_max: 500e6, adet: 0 }, 'en'), '0 B / 500 MB · 0 files');
  assert.equal(V.boyutYaz(999, 'tr'), '999 B');
  assert.equal(V.boyutYaz(1500, 'tr'), '1,5 KB');
  assert.equal(V.boyutYaz(1500, 'en'), '1.5 KB');
  assert.equal(V.boyutYaz(2.5e6, 'en'), '2.5 MB');
  assert.equal(V.boyutYaz(-5, 'tr'), '0 B');
  assert.equal(V.boyutYaz('x', 'tr'), '0 B');
});

test('varlik.js turBul: mime/uzantı → tür; SVG logo PNG olur; desteklenmeyen null', () => {
  assert.deepEqual(V.turBul('image/png', 'a.png', false), { tur: 'gorsel', mime: 'image/png' });
  assert.deepEqual(V.turBul('image/png', 'a.png', true), { tur: 'logo', mime: 'image/png' });
  assert.deepEqual(V.turBul('image/jpg', 'a.jpg'), { tur: 'gorsel', mime: 'image/jpeg' });
  assert.deepEqual(V.turBul('', 'Klip.MOV'), { tur: 'video', mime: 'video/quicktime' });
  assert.deepEqual(V.turBul('application/octet-stream', 'x.pdf'), { tur: 'pdf', mime: 'application/pdf' });
  assert.deepEqual(V.turBul('image/svg+xml', 'logo.svg'), { tur: 'logo', mime: 'image/png', svg: true });
  assert.equal(V.turBul('image/gif', 'a.gif'), null);
  assert.equal(V.turBul('', 'a.exe'), null);
});

test('varlik.js hataMesaj: her sunucu kodu TR/EN metne eşlenir, sunucu metni sızmaz', () => {
  const durum = [
    [{ _s: 0 }, 'network'], [{ _s: 401 }, 'oturum'], [{ _s: 415, error: 'mime' }, 'mime'], [{ _s: 415, error: 'icerik' }, 'icerik'],
    [{ _s: 503, error: 'not_ready' }, 'not_ready'], [{ _s: 404, error: 'not_found' }, 'not_found'], [{ _s: 411, error: 'length' }, 'length'],
    [{ _s: 409, error: 'hazir' }, 'hazir'], [{ _s: 403, error: 'email_unverified' }, 'email_unverified'],
    [{ _s: 400, error: 'length' }, 'length'], [{ _s: 400, error: 'empty' }, 'empty'],
    [{ _s: 400, error: 'bad_input', field: 'etiket' }, 'bad_etiket'], [{ _s: 400, error: 'bad_input', field: 'ad' }, 'bad_ad'],
    [{ _s: 400, error: 'bad_input', field: 'tur' }, 'bad_input'], [{ _s: 500, error: 'x', detail: 'GİZLİ' }, 'genel'],
  ];
  for (const dil of ['tr', 'en']) {
    for (const [j, k] of durum) assert.equal(V.hataMesaj(j, dil), V.HATA[dil][k], dil + ' ' + JSON.stringify(j));
    assert.ok(!V.hataMesaj({ _s: 500, error: 'x', detail: 'GİZLİ' }, dil).includes('GİZLİ'));
  }
  assert.equal(V.hataMesaj({ _s: 413, error: 'size', max: 10e6 }, 'tr'), 'Dosya bu tür için çok büyük. En fazla 10 MB.');
  assert.match(V.hataMesaj({ _s: 413, error: 'kota_adet', max: 250 }, 'tr'), /en fazla 250 dosya/);
  assert.match(V.hataMesaj({ _s: 413, error: 'kota_boyut', max: 5e8 }, 'en'), /500 MB/);
  assert.match(V.hataMesaj({ _s: 429, error: 'rate', limit: 60 }, 'tr'), /\(60 dosya\)/);
  assert.equal(V.metin('yok-boyle-anahtar', 'en'), V.HATA.en.genel);
});

test('varlik.js HATA: TR ve EN aynı anahtarlar, boş metin yok', () => {
  assert.deepEqual(Object.keys(V.HATA.tr).sort(), Object.keys(V.HATA.en).sort());
  for (const dil of ['tr', 'en']) for (const [k, s] of Object.entries(V.HATA[dil])) assert.ok(s.trim().length > 5, dil + '.' + k);
});

test('varlik.js etiketAyir/adTemiz/kucukOlcu/turUygunMu', () => {
  const e = V.etiketAyir(' Logo, KAMPANYA ,logo,, İstanbul ');
  assert.deepEqual(e.liste, ['logo', 'kampanya', 'istanbul']);
  assert.equal(e.metin, 'logo,kampanya,istanbul');
  assert.equal(e.hata, null);
  assert.equal(V.etiketAyir('a'.repeat(41)).hata, 'bad_etiket');
  assert.equal(V.etiketAyir(Array.from({ length: 30 }, (_, i) => 'etiket' + i).join(',')).hata, 'bad_etiket');
  assert.deepEqual(V.etiketAyir(null).liste, []);
  assert.equal(V.adTemiz('  a\u0000b\n  c  '), 'a b c');
  assert.equal(V.adTemiz('x'.repeat(200)).length, 120);
  assert.deepEqual(V.kucukOlcu(1920, 1080), { w: 320, h: 180 });
  assert.deepEqual(V.kucukOlcu(100, 50), { w: 100, h: 50 });
  assert.deepEqual(V.kucukOlcu(0, 0), { w: 320, h: 320 });
  assert.equal(V.turUygunMu('gorsel', 'image/png', 1000), null);
  assert.deepEqual(V.turUygunMu('gorsel', 'video/mp4', 1000), { _s: 415, error: 'mime' });
  assert.deepEqual(V.turUygunMu('pdf', 'application/pdf', 0), { _s: 400, error: 'empty' });
  assert.deepEqual(V.turUygunMu('video', 'video/mp4', 50e6 + 1), { _s: 413, error: 'size', max: 50e6 });
});

test('varlik.js sunucu sınırlarıyla aynı (TUR_MAX, MIME)', () => {
  // sunucu modülü cloudflare: içe aktardığı için Node'da yüklenmez; sabit satırları vm'de değerlendirilir
  const S = readFileSync(new URL('./varlik.js', import.meta.url), 'utf8');
  const satir = (re) => { const m = S.match(re); assert.ok(m, String(re)); return m[0].replace(/^export /, '') };
  const c = vm.createContext({});
  vm.runInContext([satir(/^export const TUR_MAX = .*;$/m), satir(/^const RESIM = .*;$/m), satir(/^export const TUR_MIME = .*;$/m),
    'globalThis.S={TUR_MAX,TUR_MIME}'].join('\n'), c);
  assert.deepEqual(JSON.parse(JSON.stringify(V.TUR_MAX)), JSON.parse(JSON.stringify(c.S.TUR_MAX)));
  assert.deepEqual(JSON.parse(JSON.stringify(V.MIME)), JSON.parse(JSON.stringify(c.S.TUR_MIME)));
});

/* ---- sayfalar ---- */
for (const [dil, H] of Object.entries(SAYFA)) {
  test(`sayfa ${dil}: yapı, ?v, CSP uyumu, iletişim kutuları`, () => {
    const en = dil === 'en';
    assert.match(H, new RegExp(`<html lang="${dil}">`));
    assert.match(H, /<body class="hs-govde" data-sayfa="kutuphane" data-korumali>/);
    assert.ok(H.includes(`<link rel="canonical" href="${en ? '/en/library' : '/kutuphane'}">`));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f35">'));
    const sira = ['/assets/varlik.js?v=f1" defer', '/assets/varlik-sayfa.js?v=f42" defer', '/assets/smc-hesap.js?v=f113" defer',
      '/assets/ust-hesap.js?v=f50" defer', '/assets/hak-cip.js?v=f37" defer'].map((s) => H.indexOf(s));
    assert.ok(sira.every((i) => i > 0), 'betikler: ' + sira);
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, 'sıra: varlik, varlik-sayfa, smc-hesap, ust-hesap, hak-cip');
    assert.equal((H.match(/<div id="vk-kok"><\/div>/g) || []).length, 1);
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(H), 'satır içi betik yok');
    assert.ok(!/<style[\s>]/.test(H) && !/\sstyle="/.test(H), 'satır içi stil yok');
    assert.ok(!/\son[a-z]+="/.test(H), 'satır içi olay yok');
    for (const id of ['dlg-vk-sil', 'vk-sil-b', 'vk-sil-metin', 'vk-sil-evet', 'dlg-vk-duz', 'vk-duz-form', 'vk-duz-ad', 'vk-duz-ad-hata',
      'vk-duz-et', 'vk-duz-et-ipucu', 'vk-duz-et-hata', 'dlg-vk-oniz', 'vk-oniz-b', 'vk-oniz-govde']) {
      assert.equal((H.match(new RegExp(`\\sid="${id}"`, 'g')) || []).length, 1, 'id ' + id);
    }
    assert.ok(!H.includes('/assets/rakip-radar'), 'radar kalıntısı yok');
    assert.ok(!H.includes('dlg-rr-'), 'radar iletişim kutusu kalıntısı yok');
  });
}

test('varlik-sayfa.js: sayfa yalnız iletişim kutusu kimliklerini kullanır, innerHTML/confirm yok', () => {
  const S = oku('assets/varlik-sayfa.js');
  assert.ok(S.includes('window.smcKutuphaneBasla'));
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\bconfirm\(|\balert\(/.test(S));
  for (const id of ['dlg-vk-sil', 'vk-sil-evet', 'dlg-vk-duz', 'vk-duz-form', 'dlg-vk-oniz', 'vk-oniz-govde', 'vk-kok']) assert.ok(S.includes(id), id);
});

/* ---- varlik.js tarayıcı tarafı (vm; sahte fetch/XHR/URL) ---- */
const VSRC = oku('assets/varlik.js');
function tarayici({ imzaSon = 0, put = { s: 200, j: { ok: true } } } = {}) {
  const k = { fetch: [], revoke: [], olustur: 0, saat: { v: 1_700_000_000_000 } };
  const c = {
    document: { querySelector: (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => 'https://api.test' } : null) },
    sessionStorage: { getItem: () => null }, localStorage: { getItem: () => null },
    setTimeout, clearTimeout,
    URL: { createObjectURL: (b) => 'blob:' + b.yol + '#' + (++k.olustur), revokeObjectURL: (u) => k.revoke.push(u) },
    fetch: (url, o = {}) => {
      const yol = url.replace('https://api.test', ''), yontem = o.method || 'GET';
      k.fetch.push(yontem + ' ' + yol);
      const yanit = (status, j) => Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(j),
        blob: () => Promise.resolve({ yol }) });
      if (/\/imza$/.test(yol)) return yanit(200, { ok: true, url: 'https://api.test/v/1?s=' + k.fetch.length, son: imzaSon });
      if (/\/sil$/.test(yol)) return yanit(200, { ok: true, silindi: true });
      if (yontem === 'POST' && yol === '/app/varlik') return yanit(200, { ok: true, id: 7 });
      return yanit(200, {});
    },
    XMLHttpRequest: function () {
      this.upload = {}; this.open = () => {}; this.setRequestHeader = () => {};
      this.send = () => setImmediate(() => {
        if (put.s === 0) { this.onerror(); return }
        this.status = put.s; this.responseText = JSON.stringify(put.j); this.onload();
      });
    },
  };
  c.window = c;
  vm.createContext(c);
  c.__saat = k.saat;
  vm.runInContext('Date.now=function(){return __saat.v}', c);
  vm.runInContext(VSRC, c);
  return { V: c.smcVarlik, k };
}
const bekle = () => new Promise((r) => setImmediate(r));

test('varlik.js blob önbelleği: tamBirak küçük resmi korur; kip tam/kucuk/hepsi', async () => {
  const { V: W, k } = tarayici();
  const kucuk = await W.blobUrl(1, true), tam = await W.blobUrl(1, false);
  W.tamBirak(1); await bekle();
  assert.deepEqual(k.revoke, [tam]);
  assert.equal(await W.blobUrl(1, true), kucuk);
  assert.equal(k.fetch.filter((f) => f === 'GET /app/varlik/1/kucuk').length, 1, 'küçük resim yeniden çekilmez');
  await W.blobUrl(1, false); W.blobBirak(1, 'kucuk'); await bekle();
  assert.deepEqual(k.revoke, [tam, kucuk]);
  const t2 = await W.blobUrl(1, false), k2 = await W.blobUrl(1, true);
  W.blobBirak(1); await bekle();
  assert.deepEqual(k.revoke.slice(2).sort(), [t2, k2].sort(), 'varsayılan hepsi');
});

test('varlik.js küçük resim LRU: 200 üstü en eskiyi bırakır, ızgaradakiler korunur, ızgara dışı bırakılır', async () => {
  const { V: W, k } = tarayici();
  const u = [];
  for (let i = 1; i <= 205; i++) u[i] = await W.blobUrl(i, true);
  await bekle();
  assert.deepEqual(k.revoke, u.slice(1, 6), 'en eski 5 küçük resim');
  await W.blobUrl(6, true); // isabet → sona taşınır
  await W.blobUrl(206, true); await bekle();
  assert.equal(k.revoke.at(-1), u[7], 'isabet alan 6 değil 7 bırakılır');

  const b = tarayici();
  b.V.kucukBirakHaric(Array.from({ length: 210 }, (_, i) => String(i + 1)));
  for (let i = 1; i <= 210; i++) await b.V.blobUrl(i, true);
  await bekle();
  assert.equal(b.k.revoke.length, 0, 'ızgaradakiler tavan aşılsa da bırakılmaz');
  b.V.kucukBirakHaric(['3']); await bekle();
  assert.equal(b.k.revoke.length, 209, 'ızgara dışı küçük resimler bırakılır');
  assert.ok(!b.k.revoke.some((x) => x.startsWith('blob:/app/varlik/3/')), '3 kalır');
});

test('varlik.js imza: önbellek istemci saatine değil alındığı ana göre 600 sn; imzaYenile zorlar', async () => {
  for (const son of [1, 9_999_999_999]) { // saat çok ileri / çok geri kaymış istemci
    const { V: W, k } = tarayici({ imzaSon: son });
    const say = () => k.fetch.filter((f) => f.endsWith('/imza')).length;
    const a1 = await W.imza(1);
    k.saat.v += 599_000; assert.equal((await W.imza(1)).url, a1.url); assert.equal(say(), 1);
    k.saat.v += 2_000; await W.imza(1); assert.equal(say(), 2, 'son ' + son + ': 600 sn sonra yenilenir');
    await W.imzaYenile(1); assert.equal(say(), 3);
  }
});

test('varlik.js yukle: PUT kalıcı olmayan hatada yarım satırı siler; 415 icerik/409/404/401 dokunmaz', async () => {
  const pdf = { type: 'application/pdf', name: 'a.pdf', size: 1000 };
  const durumlar = [
    [{ s: 0, j: {} }, true], [{ s: 500, j: { ok: false } }, true], [{ s: 400, j: { ok: false, error: 'length' } }, true],
    [{ s: 415, j: { ok: false, error: 'icerik' } }, false], [{ s: 415, j: { ok: false, error: 'mime' } }, true],
    [{ s: 409, j: { ok: false, error: 'hazir' } }, false], [{ s: 404, j: { ok: false } }, false], [{ s: 401, j: { ok: false } }, false],
  ];
  for (const [put, sil] of durumlar) {
    const { V: W, k } = tarayici({ put });
    const r = await W.yukle(pdf, {});
    assert.equal(r.ok, false); assert.equal(r.id, 7);
    assert.equal(k.fetch.includes('POST /app/varlik/7/sil'), sil, JSON.stringify(put));
    assert.equal(!!r.kaldirildi, sil);
  }
  const { V: W, k } = tarayici();
  assert.deepEqual(JSON.parse(JSON.stringify(await W.yukle(pdf, {}))), { ok: true, id: 7, kucuk: false });
  assert.ok(!k.fetch.some((f) => f.endsWith('/sil')));
  assert.equal(W.metin('yarim', 'tr'), 'Yarıda kaldı, kaldırıldı.');
});

test('varlik-sayfa.js bellek: video/PDF indirme imzalı URL, tam boy bırakılır, video imzası yenilenir, yarım satır metni', () => {
  const S = oku('assets/varlik-sayfa.js');
  const indir = kes(S, 'function indir(');
  assert.match(indir, /if\(v\.tur==='video'\|\|v\.tur==='pdf'\)\{\s*V\.imza\(id\)/);
  assert.ok(indir.indexOf('V.blobUrl(id,false)') > indir.indexOf("v.tur==='pdf'"), 'blob yolu yalnız görselde');
  assert.match(indir, /V\.tamBirak\(id\)/);
  assert.match(kes(S, 'function videoKoru('), /V\.imzaYenile\(id\)/);
  assert.match(S, /videoKoru\(vd,id\);vd\.src=r\.url/);
  assert.match(S, /dOn\.addEventListener\('close'[^]*?V\.tamBirak\(onId\)/);
  /* ktux13: ciz → kucukKoru (ana liste + çöpteki görünen satırlar korunur) → V.kucukBirakHaric; ktux11: ciz'in sonu izgaraSonra, bırakma yalnız 200 sınırında */
  assert.match(kes(S, 'function ciz('), /izgaraSonra\(\)/);
  assert.match(kes(S, 'function izgaraSonra('), /kucukKoru\(\)/);
  assert.match(kes(S, 'function kucukKoru('), /V\.kucukBirakHaric\(/);
  assert.match(S, /r\.kaldirildi\?' '\+V\.metin\('yarim',DIL\)/);
});
