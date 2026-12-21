// SMC Editör E1a (21.12) istemci, 1. adım: sayfa iskeleti + menü bağlantısı + paylaşılan kabuk kayıtları + editor-cizelge.js saf işlevleri.
// - 41 menülü sayfada (kök, en/, hesap/, en/hesap/) AI Video'nun hemen ardından tek [data-editor] bağlantısı (tam biçim).
// - YOL / R_RE / DONUS_RE / YEREL_TAM / palet satırları; hak-cip ed() vm'de (bayrak → görünürlük + önbellek + olay), ku() → ed() zinciri.
// - editor.html + en/editor.html yapısı, CSP (satır içi betik/stil/olay yok), ?v değerleri; editor.css yalnız kit/panel belirteçleri.
// - editor-cizelge.js (Node require): kırpma sınırları, oynatma başında bölme uç durumları, sıra, silme, toplam süre, an → klip,
//   sunucu şemasıyla uyumlu serileştirme, UTF-8 bayt ile 64 KB sınırı. Sunucu editor.js bu dalda yoksa (E1a sunucu main'de) sunucu
//   karşılaştırması atlanır; sabitler aşağıda main'deki değerlerle ayrıca sabitlenir.
// AY_TUR'a satır eklenmez: Editör'ün /gen ucu yok (AY_TUR yalnız /gen/ yollarını eşler).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
const PALET_JS = oku('assets/palet.js');
const CSS = oku('assets/editor.css');
const CIZ_SRC = oku('assets/editor-cizelge.js');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };
const C = createRequire(import.meta.url)(fileURLToPath(new URL('assets/editor-cizelge.js', kok)));
const S = C.SABIT;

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

const IKON = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18M8 15v5M14 15v5"/><path d="m10 7.5 4 2.5-4 2.5z"/></svg>';
const link = (en, kendi) => {
  const [yol, ad] = en ? ['/en/editor', 'Editor'] : ['/editor', 'Editör'];
  return `<a class="st-link" href="${yol}" ${kendi ? 'aria-current="page"' : 'hidden'} data-editor data-ipucu="${ad}" aria-label="${ad}">${IKON}<span class="st-link-ad ck-yan__metin">${ad}</span></a>`;
};

/* ---- menü + kabuk ---- */
test(`menü: ${menulu.length} sayfada AI Video'nun hemen ardından tek Editör bağlantısı (tam biçim)`, () => {
  assert.equal(menulu.length, 41, 'menülü sayfa sayısı ' + menulu.length);
  for (const [ad, H] of menulu) {
    const en = ad.startsWith('en/'), kendi = ad === 'editor.html' || ad === 'en/editor.html';
    assert.equal((H.match(/\sdata-editor[\s>]/g) || []).length, 1, ad + ': tek data-editor');
    const beklenen = link(en, kendi);
    assert.equal(H.split(beklenen).length - 1, 1, ad + ': bağlantı biçimi');
    const i = H.indexOf(`<a class="st-link" href="${en ? '/en/ai-video' : '/ai-video'}"`);
    assert.ok(i > 0, ad + ': AI Video bağlantısı');
    const son = H.indexOf('</a>', i) + 4;
    assert.equal(H.slice(son).trimStart().indexOf(beklenen), 0, ad + ': AI Video\'nun hemen ardından');
    assert.ok((H.match(/aria-current="page"/g) || []).length <= 1, ad + ': en çok bir aria-current');
    if (kendi) {
      assert.ok(H.includes(`href="${en ? '/en/ai-video' : '/ai-video'}" hidden data-aivideo`), ad + ': AI Video kendi sayfası değil, gizli başlar');
      assert.ok(H.includes(`href="${en ? '/en/library' : '/kutuphane'}" hidden data-kutuphane`), ad + ': Kütüphane gizli başlar');
    }
  }
});

test('smc-hesap: YOL, R_RE, YEREL_TAM ve sayfa başlatıcısı', () => {
  assert.ok(HESAP.includes("editor:['/editor','/en/editor']"));
  const R = regexAl(HESAP, 'R_RE');
  for (const y of ['/editor', '/en/editor']) assert.ok(R.test(y), 'R_RE ' + y);
  assert.ok(!R.test('/editorx') && !R.test('/editor/../x'));
  const yerel = (src) => { const m = src.match(/YEREL_TAM=\[([^\]]*)\]/); assert.ok(m); return m[1] };
  assert.ok(yerel(HESAP).includes("'smc-editor'"), 'smc-hesap YEREL_TAM');
  assert.ok(yerel(UST).includes("'smc-editor'"), 'ust-hesap YEREL_TAM');
  assert.match(HESAP, /else if\(SAYFA==='editor'\)\{ekran\('ana'\);if\(typeof window\.smcEditorBasla==='function'\)window\.smcEditorBasla\(\{istek:istek,[^}]*\}\);else hataGoster\('modul'\)\}/);
});

test('studyo-kabuk: DONUS_RE Editör yollarını kabul eder; AY_TUR\'a satır yok (Editör\'ün /gen ucu yok)', () => {
  const R = regexAl(KABUK, 'DONUS_RE');
  for (const y of ['/editor', '/en/editor']) assert.ok(R.test(y), 'DONUS_RE ' + y);
  assert.ok(!R.test('/editor/../x'));
  const ay = KABUK.match(/AY_TUR=\{[^}]*\}/);
  assert.ok(ay, 'AY_TUR');
  assert.ok(!/editor/.test(ay[0]), 'AY_TUR editor içermez');
});

test('palet-veri: Oluştur/Create Editör satırı AI Video\'nun ardından, yalnız bayrak önbellekte açıkken; palet.js f5\'i yükler', () => {
  assert.ok(PALET.includes("['Oluştur','AI Video','/ai-video','av'],['Oluştur','Editör','/editor','ed']"));
  assert.ok(PALET.includes("['Create','AI Video','/en/ai-video','av'],['Create','Editor','/en/editor','ed']"));
  assert.ok(PALET.includes("'/editor':") && PALET.includes("'/en/editor':"), 'ESAN anahtarları');
  assert.ok(PALET.includes("function edAcik(){try{return sessionStorage.getItem('smc-editor')==='1'}catch(e){return false}}"));
  assert.ok(PALET.includes("if(r[3]==='ed'&&!edAcik())return;"));
  assert.ok(PALET.includes("ckModulAl('palet-veri.js','f5')"), 'palet-veri başlık notu f5');
  assert.ok(PALET_JS.includes("Y('palet-veri.js','f5')"));
  assert.ok(!PALET_JS.includes("'palet-veri.js','f4'"));
  assert.ok(UST.includes("if(!Y.MOD_V['palet.js'])Y.MOD_V['palet.js']='f18';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f5';"), 'ust-hesap MOD_V palet f18 + palet-veri f5');
});

/* ---- vm: hak-cip.js ed() ---- */
function edBaglam(depo, linkler) {
  const olaylar = [];
  const d = {
    querySelectorAll: (s) => { assert.equal(s, '.st-rail a.st-link[data-editor]'); return linkler },
    dispatchEvent: (e) => { olaylar.push(e) },
  };
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v) }, removeItem: (k) => { delete depo[k] } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail } }
  const c = { d, H: {}, sessionStorage: ss, CustomEvent, olaylar };
  vm.createContext(c);
  const edk = HAK.match(/^var EDK='smc-editor';$/m);
  assert.ok(edk, 'EDK satırı');
  vm.runInContext([edk[0], kes(HAK, 'function edLink('), kes(HAK, 'function ed(')].join('\n'), c);
  return c;
}

test('hak-cip ed(): açık → görünür + önbellek + olay; kapalı → gizli + silinir; hata (null) → değişmez; kendi sayfası gizlenmez', () => {
  const depo = {}, at = () => null, kendi = { hidden: false, getAttribute: (k) => (k === 'aria-current' ? 'page' : null) };
  const linkler = [{ hidden: true, getAttribute: at }, { hidden: true, getAttribute: at }];
  const c = edBaglam(depo, [...linkler, kendi]);
  c.ed({ editor: true });
  assert.ok(linkler.every((a) => a.hidden === false));
  assert.equal(depo['smc-editor'], '1');
  assert.equal(c.H.editor.acik, true);
  assert.equal(c.olaylar.at(-1).type, 'smc:editor');
  assert.equal(c.olaylar.at(-1).detail.acik, true);
  c.ed(null);
  assert.ok(linkler.every((a) => a.hidden === false), 'hata yanıtı görünürlüğü değiştirmez');
  assert.equal(depo['smc-editor'], '1');
  assert.equal(c.H.editor.acik, null);
  for (const r of [{}, { editor: false }, { editor: 'true' }, { editor: 1 }, { kutuphane: true }]) {
    linkler.forEach((a) => { a.hidden = false }); depo['smc-editor'] = '1';
    c.ed(r);
    assert.ok(linkler.every((a) => a.hidden === true), JSON.stringify(r));
    assert.equal(kendi.hidden, false, 'aria-current="page" gizlenmez');
    assert.ok(!('smc-editor' in depo));
    assert.equal(c.H.editor.acik, false);
  }
  assert.equal(c.olaylar.length, 7);
});

test('hak-cip: ku() ed()\'yi çağırır (av → ku → ed), smcHak.ed dışa açık, önbellek geri yükleme KABUK dönüşünden önce', () => {
  assert.ok(HAK.includes('ed:ed,editor:null'));
  assert.ok(HAK.includes("if(typeof H.ku==='function')H.ku(r)}"), 'av → ku değişmedi');
  const ku = kes(HAK, 'function ku(');
  assert.ok(ku.endsWith("if(typeof H.ed==='function')H.ed(r)}"), 'ku → ed');
  const geri = "try{if(sessionStorage.getItem(EDK)==='1')edLink(true)}catch(e){}";
  assert.ok(HAK.includes(geri));
  assert.ok(HAK.indexOf(geri) < HAK.indexOf('if(KABUK)return;'));
});

/* ---- sayfalar ---- */
for (const [dil, H] of Object.entries(SAYFA)) {
  test(`sayfa ${dil}: yapı, ?v, CSP uyumu, kapalı durum, Dışa aktar Yakında`, () => {
    const en = dil === 'en';
    const T = (tr, e) => (en ? e : tr);
    assert.match(H, new RegExp(`<html lang="${dil}">`));
    assert.match(H, /<body class="hs-govde" data-sayfa="editor" data-korumali>/);
    assert.ok(H.includes(`<link rel="canonical" href="${T('/editor', '/en/editor')}">`));
    for (const [hl, y] of [['tr', '/editor'], ['en', '/en/editor'], ['x-default', '/editor']]) {
      assert.ok(H.includes(`<link rel="alternate" hreflang="${hl}" href="${y}">`), 'hreflang ' + hl);
    }
    assert.ok(H.includes(`<title>${T('Editör', 'Editor')} · Social Media Corner</title>`));
    // dil değiştirici karşı sayfanın Editör'üne gider
    assert.ok(H.includes(T('<a href="/en/editor" hreflang="en" lang="en" data-sabit>', '<a href="/editor" hreflang="tr" lang="tr" data-sabit>')), 'dil bağlantısı');
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/editor.css?v=f1">'));
    assert.ok(!H.includes('/assets/varlik.css'), 'varlik.css yok');
    const sira = ['/assets/varlik.js?v=f1" defer', '/assets/editor-cizelge.js?v=f1" defer', '/assets/smc-hesap.js?v=f29" defer',
      '/assets/ust-hesap.js?v=f21" defer', '/assets/hak-cip.js?v=f16" defer'].map((s) => H.indexOf(s));
    assert.ok(sira.every((i) => i > 0), 'betikler: ' + sira);
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, 'sıra: varlik, editor-cizelge, smc-hesap, ust-hesap, hak-cip');
    // 1. adım: editor.js / editor-oynat.js henüz yok, etiketleri de yok (404 olmaz); Kütüphane sayfa betikleri taşınmadı
    for (const yok of ['/assets/editor.js', '/assets/editor-oynat.js', '/assets/varlik-sayfa.js', '/assets/varlik-kit.js', '/assets/rakip-radar']) {
      assert.ok(!H.includes(yok), 'olmamalı: ' + yok);
    }
    assert.equal((H.match(/<h1[\s>]/g) || []).length, 1, 'tek h1');
    assert.ok(H.includes(`<h1 id="h-editor" tabindex="-1">${T('Editör', 'Editor')}</h1>`));
    assert.ok(H.includes('<section data-ekran="ana" aria-labelledby="h-editor" hidden>'));
    assert.equal((H.match(/<div id="ed-kok" class="ed-kok"><\/div>/g) || []).length, 1);
    assert.ok(H.includes(`<button type="button" class="btn btn-cizgi" id="ed-disa" disabled aria-describedby="ed-disa-not">${T('Dışa aktar', 'Export')}</button>`));
    assert.ok(H.includes(`<span class="ed-rozet" id="ed-disa-not">${T('Yakında', 'Coming soon')}</span>`));
    assert.ok(H.includes('<div class="sheet ed-kapali" id="ed-kapali" role="status" hidden>'), 'kapalı durum gizli başlar');
    assert.ok(H.includes(`<h2 class="ed-kapali-b">${T('Bu özellik henüz hesabında açık değil', 'This feature isn’t enabled on your account yet')}</h2>`));
    assert.ok(H.includes(`<a class="btn btn-cizgi" href="${T('/kutuphane', '/en/library')}">${T('Kütüphaneyi aç', 'Open library')}</a>`));
    for (const ekran of ['kapali', 'yakinda', 'hata']) assert.ok(H.includes(`<section data-ekran="${ekran}"`), 'ekran ' + ekran);
    assert.ok(!/\sid="(dlg-)?vk-/.test(H), 'Kütüphane iletişim kutusu kalıntısı yok');
    const idler = [...H.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(idler).size, idler.length, 'tekrarlı id yok');
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(H), 'satır içi betik yok');
    assert.ok(!/<style[\s>]/.test(H) && !/\sstyle="/.test(H), 'satır içi stil yok');
    assert.ok(!/\son[a-z]+="/.test(H), 'satır içi olay yok');
    if (en) assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(H.slice(H.indexOf('<main'), H.indexOf('</main>'))), 'EN gövdesinde Türkçe harf yok');
  });
}

test('editor.css: yalnız belirteç (hex/rgb/z-index sayısı yok), ed- önekli, forced-colors bloğu', () => {
  assert.ok(CSS.startsWith('/* editor.css?v=f1'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(CSS), 'hex renk yok');
  assert.ok(!/\brgba?\(|\bhsla?\(/.test(CSS), 'rgb/hsl yok');
  assert.ok(!/z-index\s*:\s*-?\d/.test(CSS), 'sayısal z-index yok');
  assert.ok(!/!important/.test(CSS), '!important yok');
  assert.ok(CSS.includes('@media (forced-colors:active)'), 'forced-colors');
  const secici = CSS.replace(/\/\*[^]*?\*\//g, '').replace(/\{[^{}]*\}/g, '\n').split(/[\n,]/).map((s) => s.trim()).filter((s) => s && !s.startsWith('@') && s !== '}');
  for (const s of secici) assert.ok(/\.ed-|body\[data-sayfa="editor"\]/.test(s), 'ed- dışı seçici: ' + s);
});

test('editor-cizelge.js: DOM/ağ yok, window.smcEditorCizelge + module.exports, ?v başlığı', () => {
  assert.ok(CIZ_SRC.startsWith('/* editor-cizelge.js?v=f1'));
  const kod = CIZ_SRC.replace(/\/\*[^]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  for (const yasak of ['document', 'fetch(', 'XMLHttpRequest', 'localStorage', 'sessionStorage', 'innerHTML', 'eval(', 'Function(', 'setTimeout']) {
    assert.ok(!kod.includes(yasak), 'yasak: ' + yasak);
  }
  const win = {};
  vm.runInNewContext(CIZ_SRC, { window: win, TextEncoder });
  assert.equal(typeof win.smcEditorCizelge.bol, 'function');
  assert.deepEqual(Object.keys(win.smcEditorCizelge).sort(), Object.keys(C).sort());
});

/* ---- editor-cizelge.js saf işlevler ---- */
const V = (id, bas, bit, sure) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit, sure: sure ?? bit });
const G = (id, bit) => ({ kaynak: 'varlik:' + id, tur: 'gorsel', bas: 0, bit });
const CIZ = Object.freeze([V(1, 0, 4, 10), G(2, 3), V(3, 2, 7, 9)]); // 4 + 3 + 5 = 12 sn

test('sabitler sunucuyla aynı (main form-worker/src/editor.js değerleri)', () => {
  assert.equal(S.SURUM, 1);
  assert.equal(S.MAX_BAYT, 65_536);
  assert.equal(S.KLIP_MAX, 200);
  assert.equal(S.AD_MAX, 80);
  assert.equal(S.DERINLIK, 32);
  assert.deepEqual([...S.ORAN], ['9:16', '1:1', '16:9']);
  assert.deepEqual([...S.KLIP_TUR], ['video', 'gorsel']);
  assert.ok(S.MIN_SURE > 0 && S.MIN_SURE < S.GORSEL_SURE && S.GORSEL_SURE <= S.GORSEL_MAX);
});

test('varlikRef / varlikId: sunucu VARLIK_REF ile aynı kural (1..16 hane, baştaki 0 yok, güvenli tamsayı)', () => {
  assert.equal(C.varlikRef(12), 'varlik:12');
  assert.equal(C.varlikRef('12'), 'varlik:12');
  assert.equal(C.varlikRef('012'), 'varlik:12', 'rakam dizgisi sayıya çevrilir');
  for (const x of [0, -1, 1.5, NaN, Infinity, '', '1a', ' 1', null, undefined, {}, 2 ** 53, 1e16]) assert.equal(C.varlikRef(x), '', String(x));
  assert.equal(C.varlikId('varlik:7'), 7);
  assert.equal(C.varlikId('varlik:9007199254740991'), 9007199254740991);
  for (const x of ['varlik:0', 'varlik:007', 'varlik:', 'varlik:1.5', 'varlik:-1', ' varlik:1', 'varlik:1 ', 'VARLIK:1', 'varlik:12345678901234567',
    'varlik:9007199254740993', 7, null]) assert.equal(C.varlikId(x), 0, String(x));
});

test('adDogrula: kırpılır, boş olmaz, 80 kod noktası (emoji 1 sayılır)', () => {
  assert.equal(C.adDogrula('  Proje  '), 'Proje');
  assert.equal(C.adDogrula(''), null);
  assert.equal(C.adDogrula('   '), null);
  assert.equal(C.adDogrula(5), null);
  assert.equal(C.adDogrula('a'.repeat(80)), 'a'.repeat(80));
  assert.equal(C.adDogrula('a'.repeat(81)), null);
  assert.equal(C.adDogrula('😀'.repeat(80)), '😀'.repeat(80), '80 emoji = 160 UTF-16 birimi ama 80 kod noktası');
  assert.equal(C.adDogrula('😀'.repeat(81)), null);
});

test('yeniProje / klipYap: varsayılan 9:16; video 0..sure, görsel 0..GORSEL_SURE; geçersiz girdi null', () => {
  assert.deepEqual(C.yeniProje(), { surum: 1, oran: '9:16', klipler: [] });
  assert.deepEqual(C.yeniProje('16:9'), { surum: 1, oran: '16:9', klipler: [] });
  assert.deepEqual(C.yeniProje('4:3'), { surum: 1, oran: '9:16', klipler: [] });
  assert.deepEqual(C.klipYap({ id: 5, tur: 'video', sure: 12.34567 }), { kaynak: 'varlik:5', tur: 'video', bas: 0, bit: 12.346, sure: 12.346 });
  assert.deepEqual(C.klipYap({ id: 6, tur: 'gorsel' }), { kaynak: 'varlik:6', tur: 'gorsel', bas: 0, bit: S.GORSEL_SURE });
  for (const v of [null, {}, { id: 0, tur: 'video', sure: 3 }, { id: 5, tur: 'pdf' }, { id: 5, tur: 'logo' }, { id: 5, tur: 'video' },
    { id: 5, tur: 'video', sure: 0 }, { id: 5, tur: 'video', sure: 0.05 }, { id: 5, tur: 'video', sure: NaN }, { id: 5, tur: 'video', sure: Infinity }]) {
    assert.equal(C.klipYap(v), null, JSON.stringify(v));
  }
});

test('klipSure / toplamSure / klipBaslangic: ms yuvarlama, bozuk klip 0 sayılır', () => {
  assert.equal(C.klipSure(CIZ[0]), 4);
  assert.equal(C.klipSure(CIZ[2]), 5);
  assert.equal(C.klipSure({ bas: 0.1, bit: 0.3 }), 0.2, 'kayan nokta 0.19999… değil');
  for (const k of [null, {}, { bas: 2, bit: 2 }, { bas: 3, bit: 1 }, { bas: NaN, bit: 1 }, { bas: 0, bit: '5' }]) assert.equal(C.klipSure(k), 0);
  assert.equal(C.toplamSure(CIZ), 12);
  assert.equal(C.toplamSure([]), 0);
  assert.equal(C.toplamSure(null), 0);
  assert.equal(C.toplamSure(Array.from({ length: 10 }, () => ({ bas: 0, bit: 0.1 }))), 1, '10 × 0.1 = 1 (sürüklenme yok)');
  assert.deepEqual([0, 1, 2, 3, 9].map((i) => C.klipBaslangic(CIZ, i)), [0, 4, 7, 12, 12]);
});

test('zamanKlip: yarı açık aralık, sınır sonraki klipte, uçlar, bozuk klip atlanır', () => {
  assert.equal(C.zamanKlip([], 0), null);
  assert.equal(C.zamanKlip(null, 0), null);
  assert.deepEqual(C.zamanKlip(CIZ, 0), { index: 0, bas: 0, yerel: 0, kaynakT: 0 });
  assert.deepEqual(C.zamanKlip(CIZ, 3.999), { index: 0, bas: 0, yerel: 3.999, kaynakT: 3.999 });
  assert.deepEqual(C.zamanKlip(CIZ, 4), { index: 1, bas: 4, yerel: 0, kaynakT: 0 }, 'sınır sonraki klibe düşer');
  assert.deepEqual(C.zamanKlip(CIZ, 5.5), { index: 1, bas: 4, yerel: 1.5, kaynakT: 1.5 });
  assert.deepEqual(C.zamanKlip(CIZ, 7), { index: 2, bas: 7, yerel: 0, kaynakT: 2 }, 'kırpılmış video: kaynak anı bas + yerel');
  assert.deepEqual(C.zamanKlip(CIZ, 10.25), { index: 2, bas: 7, yerel: 3.25, kaynakT: 5.25 });
  assert.deepEqual(C.zamanKlip(CIZ, 12), { index: 2, bas: 7, yerel: 5, kaynakT: 7 }, 'son an: son klibin sonu');
  assert.deepEqual(C.zamanKlip(CIZ, 99), { index: 2, bas: 7, yerel: 5, kaynakT: 7 });
  for (const t of [-1, NaN, undefined, '3']) assert.deepEqual(C.zamanKlip(CIZ, t), { index: 0, bas: 0, yerel: 0, kaynakT: 0 }, String(t));
  const bozuk = [{ kaynak: 'varlik:1', bas: 2, bit: 2 }, V(2, 0, 3)];
  assert.equal(C.zamanKlip(bozuk, 0).index, 1, 'süresi 0 klip atlanır');
  assert.equal(C.zamanKlip([{ bas: 1, bit: 1 }], 0), null, 'yalnız bozuk klip');
  // kayan nokta: 0.1 + 0.2 sınırı
  const k3 = [{ bas: 0, bit: 0.1 }, { bas: 0, bit: 0.2 }, { bas: 0, bit: 1 }];
  assert.equal(C.zamanKlip(k3, 0.3).index, 2);
});

test('kirp video: bas [0, bit−MIN], bit [bas+MIN, sure]; ikisi birden; sure bilinmiyorsa üst sınır yok; diğer alanlar korunur', () => {
  const k = [{ ...V(1, 2, 6, 10), ozel: { x: 1 } }];
  assert.deepEqual(C.kirp(k, 0, { bas: 3 })[0], { ...k[0], bas: 3 });
  assert.equal(C.kirp(k, 0, { bas: -5 })[0].bas, 0);
  assert.equal(C.kirp(k, 0, { bas: 99 })[0].bas, 5.9, 'bas bit−MIN ile sınırlı');
  assert.equal(C.kirp(k, 0, { bit: 99 })[0].bit, 10, 'bit kaynak süresiyle sınırlı');
  assert.equal(C.kirp(k, 0, { bit: 0 })[0].bit, 2.1, 'bit bas+MIN ile sınırlı');
  assert.deepEqual(C.kirp(k, 0, { bas: 1, bit: 8 })[0], { ...k[0], bas: 1, bit: 8 });
  assert.deepEqual(pick(C.kirp(k, 0, { bas: 9.95, bit: 3 })[0]), { bas: 9.9, bit: 10 }, 'ikisi birden: bas sure−MIN, bit sure');
  assert.deepEqual(pick(C.kirp(k, 0, { bas: 4, bit: 4 })[0]), { bas: 4, bit: 4.1 });
  assert.equal(C.kirp(k, 0, { bas: 1.23456 })[0].bas, 1.235, 'ms yuvarlama');
  assert.equal(C.kirp([V(1, 0, 5, undefined)].map((x) => ({ ...x, sure: undefined })), 0, { bit: 500 })[0].bit, 500, 'sure yok: üst sınır yok');
  assert.equal(C.kirp(k, 0, { bas: 2 }), k, 'değişiklik yok → aynı başvuru');
  assert.equal(C.kirp(k, 0, {}), k);
  assert.equal(C.kirp(k, 0, { bas: NaN, bit: Infinity }), k, 'sonlu olmayan değer yok sayılır');
  assert.equal(C.kirp(k, 1, { bas: 1 }), k, 'geçersiz index');
  assert.equal(C.kirp(k, -1, { bas: 1 }), k);
  assert.equal(C.kirp(k, 0, null), k);
  const y = C.kirp(k, 0, { bas: 3 });
  assert.notEqual(y, k);
  assert.deepEqual(k[0], { ...V(1, 2, 6, 10), ozel: { x: 1 } }, 'girdi değişmez');
  assert.ok(C.klipSure(y[0]) >= S.MIN_SURE);
});
const pick = (k) => ({ bas: k.bas, bit: k.bit });

test('kirp görsel: bas hep 0, bit [MIN, GORSEL_MAX]; bas isteği yok sayılır', () => {
  const k = [G(1, 3)];
  assert.deepEqual(C.kirp(k, 0, { bit: 5 })[0], G(1, 5));
  assert.equal(C.kirp(k, 0, { bit: 0 })[0].bit, S.MIN_SURE);
  assert.equal(C.kirp(k, 0, { bit: 1e6 })[0].bit, S.GORSEL_MAX);
  assert.equal(C.kirp(k, 0, { bas: 2 }), k, 'görselde bas kırpılmaz');
  assert.deepEqual(C.kirp(k, 0, { bas: 2, bit: 4 })[0], G(1, 4));
  assert.equal(C.kirp(k, 0, { bit: 3 }), k);
});

test('bol: oynatma başında iki parça; sınırda / uçta / MIN altı parçada / boşta / KLIP_MAX doluyken değişmez', () => {
  // video 0: [0,4) → t=1.5'te [0,1.5) + [1.5,4)
  const y = C.bol(CIZ, 1.5);
  assert.equal(y.length, 4);
  assert.deepEqual(pick(y[0]), { bas: 0, bit: 1.5 });
  assert.deepEqual(pick(y[1]), { bas: 1.5, bit: 4 });
  assert.equal(y[0].kaynak, 'varlik:1'); assert.equal(y[1].sure, 10, 'öbür alanlar kopyalanır');
  assert.equal(y[2], CIZ[1], 'dokunulmayan klip aynı nesne');
  assert.equal(C.toplamSure(y), C.toplamSure(CIZ), 'toplam süre değişmez');
  // kırpılmış video 2: bas 2, t=8 → yerel 1 → kaynak 3
  const y2 = C.bol(CIZ, 8);
  assert.deepEqual([pick(y2[2]), pick(y2[3])], [{ bas: 2, bit: 3 }, { bas: 3, bit: 7 }]);
  // görsel 1: [4,7), t=5 → 0..1 + 0..2
  const y3 = C.bol(CIZ, 5);
  assert.deepEqual([y3[1], y3[2]], [G(2, 1), G(2, 2)]);
  // bölünen parçaların zaman eşlemesi sürekli: t ve t+ε aynı kaynak anını verir
  assert.equal(C.zamanKlip(y, 1.5).kaynakT, C.zamanKlip(CIZ, 1.5).kaynakT);
  for (const t of [0, 4, 7, 12, 13, -1, NaN, '2']) assert.equal(C.bol(CIZ, t), CIZ, 'değişmez t=' + t);
  assert.equal(C.bol(CIZ, 4 + S.MIN_SURE / 2), CIZ, 'baştan MIN altı');
  assert.equal(C.bol(CIZ, 4 - S.MIN_SURE / 2), CIZ, 'sondan MIN altı');
  assert.equal(C.bol(CIZ, 4 + S.MIN_SURE).length, 4, 'tam MIN olur');
  assert.equal(C.bol(CIZ, 7 - S.MIN_SURE).length, 4);
  const bos = []; assert.equal(C.bol(bos, 0), bos, 'boş çizelge');
  const kisa = [V(1, 0, 0.15)];
  assert.equal(C.bol(kisa, 0.075), kisa, 'iki parça da MIN altı');
  const dolu = Array.from({ length: S.KLIP_MAX }, (_, i) => G(i + 1, 1));
  assert.equal(C.bol(dolu, 0.5), dolu, 'KLIP_MAX dolu');
  const birEksik = dolu.slice(1);
  assert.equal(C.bol(birEksik, 0.5).length, S.KLIP_MAX);
});

test('tasi / sil / ekle: yeni dizi, geçersizde aynı başvuru, KLIP_MAX', () => {
  const a = [G(1, 1), G(2, 1), G(3, 1), G(4, 1)];
  const id = (k) => k.map((x) => C.varlikId(x.kaynak));
  assert.deepEqual(id(C.tasi(a, 0, 3)), [2, 3, 4, 1]);
  assert.deepEqual(id(C.tasi(a, 3, 0)), [4, 1, 2, 3]);
  assert.deepEqual(id(C.tasi(a, 1, 2)), [1, 3, 2, 4], 'klavye: bir sağa');
  assert.deepEqual(id(C.tasi(a, 2, 1)), [1, 3, 2, 4], 'klavye: bir sola');
  for (const [f, t] of [[1, 1], [-1, 0], [0, 4], [4, 0], [0.5, 1], ['0', 1], [0, null]]) assert.equal(C.tasi(a, f, t), a, `tasi ${f}→${t}`);
  assert.deepEqual(id(a), [1, 2, 3, 4], 'girdi değişmez');
  assert.deepEqual(id(C.sil(a, 0)), [2, 3, 4]);
  assert.deepEqual(id(C.sil(a, 3)), [1, 2, 3]);
  for (const i of [-1, 4, 1.5, '1', undefined]) assert.equal(C.sil(a, i), a, 'sil ' + i);
  assert.deepEqual(C.sil([G(1, 1)], 0), []);
  assert.deepEqual(id(C.ekle(a, G(9, 1))), [1, 2, 3, 4, 9]);
  assert.deepEqual(id(C.ekle(a, G(9, 1), 0)), [9, 1, 2, 3, 4]);
  assert.deepEqual(id(C.ekle(a, G(9, 1), 2)), [1, 2, 9, 3, 4]);
  assert.deepEqual(id(C.ekle(a, G(9, 1), 99)), [1, 2, 3, 4, 9], 'index sınırlanır');
  assert.deepEqual(id(C.ekle(a, G(9, 1), -5)), [9, 1, 2, 3, 4]);
  assert.equal(C.ekle(a, null), a);
  assert.equal(C.ekle(a, [G(9, 1)]), a, 'dizi klip değildir');
  const dolu = Array.from({ length: S.KLIP_MAX }, (_, i) => G(i + 1, 1));
  assert.equal(C.ekle(dolu, G(999, 1)), dolu, 'KLIP_MAX');
  assert.equal(C.tasi(null, 0, 1), null);
  assert.equal(C.sil(null, 0), null);
});

test('bayt: UTF-8 (TextEncoder ile aynı; TextEncoder yoksa elle sayım da aynı)', () => {
  const ornek = ['', 'abc', 'çğışöü', '€', '😀', 'a😀b', '\ud800', 'x\udc00y', '日本語', '"\\\n'];
  const enc = new TextEncoder();
  for (const s of ornek) assert.equal(C.bayt(s), enc.encode(s).length, JSON.stringify(s));
  const win = {};
  vm.runInNewContext(CIZ_SRC, { window: win }); // TextEncoder yok → elle sayım
  for (const s of ornek) assert.equal(win.smcEditorCizelge.bayt(s), enc.encode(s).length, 'elle: ' + JSON.stringify(s));
  assert.equal(C.bayt('ş'.repeat(10)), 20, 'Türkçe harf 2 bayt (uzunluk 10 değil)');
});

test('serilestir / ayristir / boyutDurum: JSON gidiş-dönüş, bilinmeyen alan korunur, 64 KB UTF-8 sınırı, %90 uyarı', () => {
  const p = { ...C.yeniProje('1:1'), klipler: [...CIZ], baslik_notu: 'ş', ek: { a: [1, 2] } };
  const m = C.serilestir(p);
  assert.equal(m, JSON.stringify(p));
  assert.deepEqual(C.ayristir(m), p);
  for (const x of ['[]', 'null', '1', '"a"', '{', '', undefined]) assert.equal(C.ayristir(x), null, String(x));
  assert.equal(C.dogrula(C.ayristir(m)), null);
  const doldur = (hedef, harf) => {
    const q = { surum: 1, oran: '9:16', klipler: [], n: '' };
    const bos = C.bayt(JSON.stringify(q)), tek = C.bayt(harf);
    q.n = harf.repeat(Math.floor((hedef - bos) / tek));
    return q;
  };
  const tam = doldur(S.MAX_BAYT, 'a');
  assert.equal(C.boyutDurum(tam).bayt, S.MAX_BAYT);
  assert.deepEqual(C.boyutDurum(tam), { bayt: S.MAX_BAYT, max: S.MAX_BAYT, uyari: true, asim: false });
  assert.equal(C.dogrula(tam), null, 'tam 64 KB geçer');
  const fazla = { ...tam, n: tam.n + 'a' };
  assert.equal(C.boyutDurum(fazla).asim, true);
  assert.deepEqual(C.dogrula(fazla), { hata: 'boyut', alan: 'json', max: S.MAX_BAYT });
  // UTF-8: 40 000 'ş' = 40 000 karakter ama 80 000 bayt → aşım (karakter sayısı 64 K'nın altında olsa da)
  const tr = { surum: 1, oran: '9:16', klipler: [], n: 'ş'.repeat(40_000) };
  assert.ok(JSON.stringify(tr).length < S.MAX_BAYT);
  assert.equal(C.boyutDurum(tr).asim, true);
  assert.equal(C.dogrula(tr).hata, 'boyut');
  const sinir = doldur(S.MAX_BAYT, 'ş');
  assert.ok(C.boyutDurum(sinir).bayt <= S.MAX_BAYT && C.boyutDurum(sinir).bayt >= S.MAX_BAYT - 1);
  assert.equal(C.dogrula(sinir), null);
  const az = doldur(Math.floor(S.MAX_BAYT * S.UYARI_ORAN) - 10, 'a');
  assert.equal(C.boyutDurum(az).uyari, false);
  // 200 klip ve uzun kaynak id'leriyle gerçekçi proje 64 KB'ın altında kalır
  const buyuk = { surum: 1, oran: '16:9', klipler: Array.from({ length: S.KLIP_MAX }, (_, i) => V(9_007_199_254_740_991 - i, 12.345, 98.765, 123.456)) };
  assert.equal(C.dogrula(buyuk), null);
  assert.ok(C.boyutDurum(buyuk).bayt < S.MAX_BAYT * S.UYARI_ORAN, 'en büyük klip listesi uyarı eşiğinin altında: ' + C.boyutDurum(buyuk).bayt);
});

// Sunucu projeDogrula ile aynı girdilerin ortak kümesi: [ad, belge, beklenen istemci sonucu]
const kisaYol = (n) => { let v = { klipler: [] }; for (let i = 0; i < n; i++) v = { x: v }; return v };
const VAKA = [
  ['geçerli boş', { surum: 1, oran: '9:16', klipler: [] }, null],
  ['geçerli dolu + bilinmeyen alan', { surum: 1, oran: '16:9', klipler: [...CIZ], x: { y: ['varlik:5'] } }, null],
  ['dizi', [], { hata: 'bad_input', alan: 'json' }],
  ['null', null, { hata: 'bad_input', alan: 'json' }],
  ['dizgi', 'x', { hata: 'bad_input', alan: 'json' }],
  ['surum yok', { oran: '9:16', klipler: [] }, { hata: 'bad_input', alan: 'json.surum' }],
  ['surum "1"', { surum: '1', oran: '9:16', klipler: [] }, { hata: 'bad_input', alan: 'json.surum' }],
  ['surum 2', { surum: 2, oran: '9:16', klipler: [] }, { hata: 'bad_input', alan: 'json.surum' }],
  ['oran 4:3', { surum: 1, oran: '4:3', klipler: [] }, { hata: 'bad_input', alan: 'json.oran' }],
  ['klipler yok', { surum: 1, oran: '1:1' }, { hata: 'bad_input', alan: 'json.klipler', max: 200 }],
  ['klipler nesne', { surum: 1, oran: '1:1', klipler: {} }, { hata: 'bad_input', alan: 'json.klipler', max: 200 }],
  ['201 klip', { surum: 1, oran: '1:1', klipler: Array.from({ length: 201 }, () => G(1, 1)) }, { hata: 'bad_input', alan: 'json.klipler', max: 200 }],
  ['200 klip', { surum: 1, oran: '1:1', klipler: Array.from({ length: 200 }, () => G(1, 1)) }, null],
  ['klip null', { surum: 1, oran: '1:1', klipler: [G(1, 1), null] }, { hata: 'bad_input', alan: 'json.klipler', index: 1 }],
  ['klip dizi', { surum: 1, oran: '1:1', klipler: [[]] }, { hata: 'bad_input', alan: 'json.klipler', index: 0 }],
  ['kaynak yok', { surum: 1, oran: '1:1', klipler: [{ bas: 0, bit: 1 }] }, { hata: 'bad_input', alan: 'kaynak', index: 0 }],
  ['kaynak varlik:0', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:0', bas: 0, bit: 1 }] }, { hata: 'bad_input', alan: 'kaynak', index: 0 }],
  ['kaynak 17 hane', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:12345678901234567', bas: 0, bit: 1 }] }, { hata: 'bad_input', alan: 'kaynak', index: 0 }],
  ['kaynak güvensiz', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:9999999999999999', bas: 0, bit: 1 }] }, { hata: 'bad_input', alan: 'kaynak', index: 0 }],
  ['kaynak url', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'https://x/y.mp4', bas: 0, bit: 1 }] }, { hata: 'bad_input', alan: 'kaynak', index: 0 }],
  ['bas negatif', { surum: 1, oran: '1:1', klipler: [G(1, 1), { kaynak: 'varlik:1', bas: -0.001, bit: 1 }] }, { hata: 'bad_input', alan: 'bas', index: 1 }],
  ['bas dizgi', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:1', bas: '0', bit: 1 }] }, { hata: 'bad_input', alan: 'bas', index: 0 }],
  ['bas yok', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:1', bit: 1 }] }, { hata: 'bad_input', alan: 'bas', index: 0 }],
  ['bit = bas', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:1', bas: 2, bit: 2 }] }, { hata: 'bad_input', alan: 'bit', index: 0 }],
  ['bit < bas', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:1', bas: 2, bit: 1 }] }, { hata: 'bad_input', alan: 'bit', index: 0 }],
  ['bit null', { surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:1', bas: 0, bit: null }] }, { hata: 'bad_input', alan: 'bit', index: 0 }],
  ['en derin nesne d=31 (geçer)', { surum: 1, oran: '1:1', klipler: [], d: kisaYol(29) }, null],
  ['en derin nesne d=32 (red)', { surum: 1, oran: '1:1', klipler: [], d: kisaYol(30) }, { hata: 'bad_input', alan: 'json', derinlik: 32 }],
  ['derinlik surum’dan önce', { surum: 9, d: kisaYol(40) }, { hata: 'bad_input', alan: 'json', derinlik: 32 }],
];

test('dogrula: sunucu projeDogrula sırası ve alanlarıyla aynı (yerel vaka kümesi)', () => {
  for (const [ad, j, beklenen] of VAKA) assert.deepEqual(C.dogrula(j), beklenen, ad);
  // NaN/Infinity JSON'da yok ama nesnede olabilir: istemci reddeder (sunucu Number.isFinite)
  assert.deepEqual(C.dogrula({ surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:1', bas: 0, bit: Infinity }] }), { hata: 'bad_input', alan: 'bit', index: 0 });
  assert.deepEqual(C.dogrula({ surum: 1, oran: '1:1', klipler: [{ kaynak: 'varlik:1', bas: NaN, bit: 1 }] }), { hata: 'bad_input', alan: 'bas', index: 0 });
  // kırp/böl/taşı/sil/ekle sonrası belge her zaman geçerli kalır
  let k = [...CIZ];
  k = C.bol(k, 1.5); k = C.kirp(k, 0, { bas: 0.5 }); k = C.tasi(k, 3, 0); k = C.sil(k, 1); k = C.ekle(k, C.klipYap({ id: 77, tur: 'gorsel' }), 1);
  k = C.kirp(k, 1, { bit: 0 }); k = C.bol(k, C.toplamSure(k) - 0.2);
  assert.equal(C.dogrula({ ...C.yeniProje(), klipler: k }), null, JSON.stringify(k));
});

// Sunucu editor.js (E1a sunucu, main 2a5a036e) bu dalda yoksa atlanır; dal main'le birleşince aynı vakalarda sunucu kodu da koşar.
const SUNUCU = new URL('./editor.js', import.meta.url);
test('dogrula: sunucu projeDogrula ile birebir (form-worker/src/editor.js varsa)', (t) => {
  if (!existsSync(SUNUCU)) { t.skip('form-worker/src/editor.js bu dalda yok (E1a sunucu main\'de)'); return; }
  const E = readFileSync(SUNUCU, 'utf8'), VS = readFileSync(new URL('./varlik.js', import.meta.url), 'utf8');
  if (!VS.includes('const VARLIK_REF')) { t.skip('varlik.js VARLIK_REF yok'); return; }
  const satir = (src, re) => { const m = src.match(re); assert.ok(m, String(re)); return m[0].replace(/^export /, '') };
  const c = vm.createContext({ TextEncoder });
  vm.runInContext([
    satir(VS, /^const VARLIK_REF = .*;$/m), kes(VS, 'export const varlikRefId = ').replace(/^export /, ''),
    ...['EDITOR_MAX_BAYT', 'EDITOR_KLIP_MAX', 'EDITOR_AD_MAX', 'EDITOR_ORAN', 'EDITOR_KLIP_TUR', 'EDITOR_DERINLIK'].map((n) => satir(E, new RegExp(`^export const ${n} = .*;`, 'm')).replace(/\s*\/\/.*$/, '')),
    satir(E, /^const enc = .*;$/m), kes(E, 'class EErr'), satir(E, /^const hata = .*;$/m), satir(E, /^const nesne = .*;$/m),
    satir(E, /^const VARLIK_DIZGE = .*;$/m), kes(E, 'export function projeVarlikIdleri(').replace(/^export /, ''),
    kes(E, 'export function projeDogrula(').replace(/^export /, ''),
    'globalThis.SV={EDITOR_MAX_BAYT,EDITOR_KLIP_MAX,EDITOR_AD_MAX,EDITOR_ORAN,EDITOR_KLIP_TUR,EDITOR_DERINLIK,projeDogrula}',
  ].join('\n'), c);
  const SV = c.SV;
  assert.deepEqual([S.MAX_BAYT, S.KLIP_MAX, S.AD_MAX, S.DERINLIK], [SV.EDITOR_MAX_BAYT, SV.EDITOR_KLIP_MAX, SV.EDITOR_AD_MAX, SV.EDITOR_DERINLIK]);
  assert.deepEqual([...S.ORAN], [...SV.EDITOR_ORAN]);
  assert.deepEqual([...S.KLIP_TUR], [...SV.EDITOR_KLIP_TUR]);
  const sunucu = (j) => {
    try { const r = SV.projeDogrula(j); assert.equal(r.metin, C.serilestir(j), 'saklanan metin = serilestir'); return null }
    catch (e) {
      if (!e || !e.code) throw e;
      const x = e.extra || {}, o = { hata: e.code, alan: x.field || 'json' };
      for (const a of ['index', 'max', 'derinlik']) if (a in x) o[a] = x[a];
      return o;
    }
  };
  const ek = [['64 KB tam', { surum: 1, oran: '9:16', klipler: [], n: '' }]];
  ek[0][1].n = 'a'.repeat(S.MAX_BAYT - C.bayt(JSON.stringify(ek[0][1])));
  assert.equal(C.bayt(JSON.stringify(ek[0][1])), S.MAX_BAYT);
  ek.push(['64 KB + 1', { ...ek[0][1], n: ek[0][1].n + 'a' }], ['ş 40 000', { surum: 1, oran: '9:16', klipler: [], n: 'ş'.repeat(40_000) }]);
  for (const [ad, j] of [...VAKA.map(([a, b]) => [a, b]), ...ek]) assert.deepEqual(C.dogrula(j), sunucu(j), ad);
});

test('oranBoyut / yerlesim / sureBicim', () => {
  assert.deepEqual(C.oranBoyut('9:16'), { w: 1080, h: 1920 });
  assert.deepEqual(C.oranBoyut('1:1'), { w: 1080, h: 1080 });
  assert.deepEqual(C.oranBoyut('16:9'), { w: 1920, h: 1080 });
  assert.deepEqual(C.oranBoyut('16:9', 720), { w: 1280, h: 720 });
  assert.deepEqual(C.oranBoyut('x', 0), { w: 1080, h: 1920 });
  // 16:9 kaynak 9:16 hedefte: kapla = yükseklik dolar, yanlar kırpılır; sigdir = genişlik dolar, üst/alt boşluk
  assert.deepEqual(C.yerlesim(1920, 1080, 1080, 1920, 'kapla'), { x: -(3413.333333333333 - 1080) / 2, y: 0, w: 3413.333333333333, h: 1920 });
  assert.deepEqual(C.yerlesim(1920, 1080, 1080, 1920, 'sigdir'), { x: 0, y: (1920 - 607.5) / 2, w: 1080, h: 607.5 });
  assert.deepEqual(C.yerlesim(1080, 1080, 1080, 1080, 'kapla'), { x: 0, y: 0, w: 1080, h: 1080 });
  assert.deepEqual(C.yerlesim(0, 0, 1080, 1920, 'kapla'), { x: 0, y: 0, w: 1080, h: 1920 }, 'boyut bilinmiyor: hedefi doldur');
  assert.deepEqual(['0', 0, 0.04, 0.05, 9.96, 59.95, 60, 61.25, 3599.9, -3, NaN].map(C.sureBicim),
    ['0:00.0', '0:00.0', '0:00.0', '0:00.1', '0:10.0', '1:00.0', '1:00.0', '1:01.3', '59:59.9', '0:00.0', '0:00.0']);
});
