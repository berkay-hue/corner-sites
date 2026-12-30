// SMC Editör E1a (21.12) istemci, 1. adım: sayfa iskeleti + menü bağlantısı + paylaşılan kabuk kayıtları + editor-cizelge.js saf işlevleri.
// - 41 menülü sayfada (kök, en/, hesap/, en/hesap/) AI Video'nun hemen ardından tek [data-editor] bağlantısı (tam biçim).
//   E1r (UX-PLAN §10): AI Video ve Editör yine iki ayrı menü maddesi; /editor'da sekme şeridi yok.
// - YOL / R_RE / DONUS_RE / YEREL_TAM / palet satırları; hak-cip ed() vm'de (bayrak → görünürlük + önbellek + olay), ku() → ed() zinciri;
//   vp() [data-viralpro] + smc-viralpro (AI Video sayfasındaki Viral Pro sekmesi); ≥1e6 → "Sınırsız".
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
/* puan turu 2 (h): /ai-video'da bağlantı kota yanıtını beklemeden görünür başlar (hak-cip.js kapalıysa gizler, kilitliyse "Pro" rozeti ekler) */
const AV_GORUNUR = /^(en\/)?ai-video\.html$/;
const link = (en, kendi, gorunur) => {
  const [yol, ad] = en ? ['/en/editor', 'Editor'] : ['/editor', 'Editör'];
  return `<a class="st-link" href="${yol}" ${kendi ? 'aria-current="page" ' : gorunur ? '' : 'hidden '}data-editor data-ipucu="${ad}" aria-label="${ad}">${IKON}<span class="st-link-ad ck-yan__metin">${ad}</span></a>`;
};

/* ---- menü + kabuk ---- */
test(`menü: ${menulu.length} sayfada AI Video'nun hemen ardından tek Editör bağlantısı (tam biçim)`, () => {
  assert.equal(menulu.length, 41, 'menülü sayfa sayısı ' + menulu.length);
  for (const [ad, H] of menulu) {
    const en = ad.startsWith('en/'), kendi = ad === 'editor.html' || ad === 'en/editor.html';
    assert.equal((H.replace(/<section class="gb-olustur"[^]*?<\/section>/, '').match(/\sdata-editor[\s>]/g) || []).length, 1, ad + ': tek data-editor'); /* gbux4: Genel bakış Oluştur ızgarasındaki kutu (smc-genel-gbux4) ayrı */
    const beklenen = link(en, kendi, AV_GORUNUR.test(ad));
    assert.equal(H.split(beklenen).length - 1, 1, ad + ': bağlantı biçimi');
    const i = H.indexOf(`<a class="st-link" href="${en ? '/en/ai-video' : '/ai-video'}"`);
    assert.ok(i > 0, ad + ': AI Video bağlantısı');
    const son = H.indexOf('</a>', i) + 4;
    assert.equal(H.slice(son).trimStart().indexOf(beklenen), 0, ad + ': AI Video\'nun hemen ardından');
    const serit = H.match(/<div class="ck-sekmeler av-serit"[^]*?<\/div><\/div>/);   // E1r: /ai-video'daki AI Video | Viral Pro sekme şeridi (kit APG sekmeleri, aria-selected) ayrıca sayılır
    assert.ok(((serit ? H.replace(serit[0], '') : H).match(/aria-current="page"/g) || []).length <= 1, ad + ': en çok bir aria-current');
    assert.equal(Boolean(serit), /^(en\/)?ai-video\.html$/.test(ad), ad + ': şerit yalnız AI Video sayfasında');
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
  assert.ok(PALET.includes("ckModulAl('palet-veri.js','f11')"), 'palet-veri başlık notu f9 (gbux11)');
  assert.ok(PALET_JS.includes("Y('palet-veri.js','f11')"));
  assert.ok(!PALET_JS.includes("'palet-veri.js','f5'") && !PALET_JS.includes("'palet-veri.js','f4'"));
  assert.ok(UST.includes("if(!Y.MOD_V['palet.js'])Y.MOD_V['palet.js']='f29';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f11';"), 'ust-hesap MOD_V palet f25 + palet-veri f9');
});

/* ---- vm: hak-cip.js ed() ---- */
/* menü bağlantısı taklidi: hidden + href (edLink E1'de href yazar) */
const lk = (kendi) => { const o = { hidden: true, href: null, getAttribute: (k) => (k === 'aria-current' && kendi ? 'page' : k === 'href' ? o.href : null), setAttribute: (k, v) => { if (k === 'href') o.href = v }, hasAttribute: () => false }; return o };
function edBaglam(depo, linkler, en) {
  const olaylar = [];
  const d = {
    querySelectorAll: (s) => { assert.equal(s, '.st-rail a.st-link[data-editor]'); return linkler },
    dispatchEvent: (e) => { olaylar.push(e) },
  };
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v) }, removeItem: (k) => { delete depo[k] } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail } }
  const c = { d, H: {}, sessionStorage: ss, CustomEvent, olaylar, T: (a) => a, EN: !!en };
  vm.createContext(c);
  const edk = HAK.match(/^var EDK='smc-editor';$/m);
  assert.ok(edk, 'EDK satırı');
  vm.runInContext([edk[0], kes(HAK, 'function proRozet('), kes(HAK, 'function edLink('), kes(HAK, 'function ed(')].join('\n'), c);
  return c;
}

test('hak-cip ed(): açık → görünür + önbellek + olay; kapalı → gizli + silinir; hata (null) → değişmez; kendi sayfası gizlenmez', () => {
  const depo = {}, kendi = lk(true);kendi.hidden = false;
  const linkler = [lk(), lk()];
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

test('hak-cip ed() S fazı: bayrak açık ama plan kilitli (editor_kilit) → bağlantı görünür, önbellek "k", smcHak.editor {acik:false,kilit:true}', () => {
  const depo = {};
  const linkler = [lk(), lk()];
  const c = edBaglam(depo, linkler);
  c.ed({ editor: false, editor_kilit: true });
  assert.ok(linkler.every((a) => a.hidden === false), 'kilitli de görünür');
  assert.equal(depo['smc-editor'], 'k');
  assert.equal(c.H.editor.acik, false);
  assert.equal(c.H.editor.kilit, true);
  assert.equal(c.olaylar.at(-1).detail.kilit, true);
  c.ed({ editor: true, editor_kilit: true });
  assert.equal(c.H.editor.kilit, false, 'açıkken kilit yok sayılır');
  assert.equal(depo['smc-editor'], '1');
  c.ed({ editor: false });
  assert.ok(linkler.every((a) => a.hidden === true));
  assert.ok(!('smc-editor' in depo));
});

test('hak-cip: ku() ed()\'yi çağırır (av → ku → ed), smcHak.ed dışa açık, önbellek geri yükleme KABUK dönüşünden önce', () => {
  assert.ok(HAK.includes('ed:ed,editor:null'));
  assert.ok(HAK.includes("if(typeof H.ku==='function')H.ku(r)}"), 'av → ku değişmedi');
  const ku = kes(HAK, 'function ku(');
  assert.ok(ku.endsWith("if(typeof H.ed==='function')H.ed(r)}"), 'ku → ed');
  const geri = "try{var ev=sessionStorage.getItem(EDK);if(ev==='1'||ev==='k')edLink(ev==='1',ev==='k')}catch(e){}";
  assert.ok(HAK.includes(geri));
  assert.ok(HAK.indexOf(geri) < HAK.indexOf('if(KABUK)return;'));
});

/* ---- Viral Pro görünürlüğü (AI Video sekmesi), Sınırsız çip ---- */
function vpBaglam(depo, ogeler) {
  const olaylar = [];
  const d = {
    querySelectorAll: (s) => { assert.equal(s, '[data-viralpro]'); return ogeler },
    dispatchEvent: (e) => { olaylar.push(e) },
  };
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v) }, removeItem: (k) => { delete depo[k] } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail } }
  /* AX19: vp() kalıcı bayrağı localStorage'a da yazar (ayrı depo; ayrıntı smc-aivideo-ax19.test.mjs) */
  const ls = { m: {}, getItem(k) { return k in this.m ? this.m[k] : null }, setItem(k, v) { this.m[k] = String(v) }, removeItem(k) { delete this.m[k] } };
  const c = { d, H: {}, sessionStorage: ss, localStorage: ls, CustomEvent, olaylar };
  vm.createContext(c);
  const vpk = HAK.match(/^var VPK='smc-viralpro';$/m);
  assert.ok(vpk, 'VPK satırı');
  vm.runInContext([vpk[0], kes(HAK, 'function vpLink('), kes(HAK, 'function vpOn('), kes(HAK, 'function vp(')].join('\n'), c);
  return c;
}

test('hak-cip vp(): aivideo_pro alanı → [data-viralpro] görünür + smc-viralpro "1" + olay; alan yok → gizli + silinir; null → değişmez', () => {
  const depo = {}, ogeler = [lk(), lk()], kendi = lk(true);
  const c = vpBaglam(depo, [...ogeler, kendi]);
  c.vp({ aivideo: true, aivideo_pro: { bicim: ['9:16'], hak: 0 } });
  assert.ok(ogeler.every((a) => a.hidden === false));
  assert.equal(depo['smc-viralpro'], '1');
  assert.equal(c.H.viralpro.acik, true);
  assert.equal(c.localStorage.m['smc-viralpro'], '1', 'AX19: yeni sekme için kalıcı bayrak');
  assert.equal(c.olaylar.at(-1).type, 'smc:viralpro');
  c.vp(null);
  assert.ok(ogeler.every((a) => a.hidden === false));
  assert.equal(depo['smc-viralpro'], '1');
  assert.equal(c.H.viralpro.acik, null);
  for (const r of [{}, { aivideo: true }, { aivideo_pro: true }, { aivideo_pro: null }]) {
    ogeler.forEach((a) => { a.hidden = false }); kendi.hidden = false; depo['smc-viralpro'] = '1';
    c.vp(r);
    assert.ok(ogeler.every((a) => a.hidden === true), JSON.stringify(r));
    assert.equal(kendi.hidden, false, 'aria-current="page" gizlenmez');
    assert.ok(!('smc-viralpro' in depo));
  }
  assert.equal(c.olaylar.length, 6);
});

test('hak-cip: ed() vp()\'yi çağırır (av → ku → ed → vp), smcHak.vp dışa açık, smc-viralpro geri yüklemesi KABUK dönüşünden önce', () => {
  assert.ok(HAK.includes('vp:vp,viralpro:null'));
  assert.ok(kes(HAK, 'function ed(').endsWith("if(typeof H.vp==='function')H.vp(r)}"), 'ed → vp');
  const geri = "try{if(sessionStorage.getItem(VPK)==='1'&&sessionStorage.getItem(AVK)==='1')vpLink(true)}catch(e){}";
  assert.ok(HAK.includes(geri), 'smc-viralpro geri yüklemesi smc-aivideo da ister (çıkışta YEREL_TAM smc-aivideo\'yu siler)');
  assert.ok(HAK.indexOf(geri) < HAK.indexOf('if(KABUK)return;'));
});

test('hak-cip: smc-viralpro yalnız smc-aivideo da "1" iken geri yüklenir (çıkış sonrası eski Pro sekmesi görünmez, vm)', () => {
  const geri = HAK.match(/^try\{if\(sessionStorage\.getItem\(VPK\)==='1'&&.*$/m);
  assert.ok(geri);
  for (const [depo, beklenen] of [[{ 'smc-viralpro': '1' }, true], [{ 'smc-viralpro': '1', 'smc-aivideo': '1' }, false], [{ 'smc-aivideo': '1' }, true]]) {
    const ogeler = [lk(), lk()];
    const c = vpBaglam(depo, ogeler);
    vm.runInContext("var AVK='smc-aivideo';\n" + geri[0], c);
    assert.ok(ogeler.every((a) => a.hidden === beklenen), JSON.stringify(depo));
  }
});

test('E1r: /editor sekme şeridi taşımaz (AI Video | Viral Pro şeridi yalnız /ai-video\'da); hak-cip avLink seçicisi E1 öncesindeki gibi', () => {
  assert.ok(kes(HAK, 'function avLink(').includes("d.querySelectorAll('.st-rail a.st-link[data-aivideo]')"));
  assert.ok(!HAK.includes('data-av-gecis'), 'geçici geçiş seçicisi yok');
  for (const [dil, H] of Object.entries(SAYFA)) {
    for (const y of ['ck-sekmeler', 'ed-sekme', 'data-ed-sekme', 'data-av-gecis', 'data-av-sekme']) assert.equal(H.includes(y), false, dil + ': ' + y + ' yok');
    assert.ok(/<div class="ed-bas-eylem">\s*<button/.test(H), dil + ': başlık eylemlerinde yalnız MP4 düğmesi');
  }
});

/* hak çipi metni (yaz) vm'de: yönetim hesabında sınırlar 1e6 (W/aivideo.js SINIRSIZ) → "Sınırsız"/"Unlimited" */
function cipBaglam(en) {
  const el = () => ({ textContent: '', hidden: false, attrs: {}, cocuk: [], setAttribute(k, v) { this.attrs[k] = v }, appendChild(x) { this.cocuk.push(x); return x } });
  const y = el(), p = el(), bl = el(), fa = Object.assign(el(), { isConnected: true, hidden: true });
  const d = {
    documentElement: { lang: en ? 'en' : 'tr' },
    getElementById: (id) => ({ hak: p, 'hak-yazi': y, 'hak-balon': bl, 'st-form-alt': fa }[id] || null),
    querySelector: () => null, querySelectorAll: () => [],
    createElement: () => el(), createTextNode: (t) => ({ textContent: t }),
  };
  const c = { document: d, window: {}, location: { hostname: 'app.socialmediacorner.co', hash: '' }, sessionStorage: { getItem: () => null }, localStorage: { getItem: () => null }, setTimeout, Date, Math, isFinite };
  vm.createContext(c);
  /* IIFE yalnız yaz'ı window.smcHak'e koyar; fetch yok (KABUK/ORNEK dalları öncesi), meta yok → API boş → ORNEK; ORNEK örnek çizer, sonra test kendi durumunu yazar */
  c.fetch = () => new Promise(() => {});
  vm.runInContext(HAK, c);
  return { c, y, bl, fa };
}

test('hak-cip yaz(): ≥1e6 sınır "Sınırsız" (TR) / "Unlimited" (EN) yazar, sayı göstermez', () => {
  for (const en of [false, true]) {
    const { c, y, bl } = cipBaglam(en);
    const st = { plan: 'enterprise', left: 1e6, cap: 1e6, tur: 'linkedin_blog', ay: { linkedin_blog: { limit: 1e6, used: 3 }, video_gorsel: { limit: 1e6, used: 0 } } };
    c.window.smcHak.yaz(st);
    assert.equal(y.textContent, en ? 'Unlimited' : 'Sınırsız');
    const metin = bl.textContent + bl.cocuk.map((x) => x.textContent || '').join(' ');
    assert.ok(!/1000000|999997/.test(metin), 'balonda ham sayı yok: ' + metin);
    assert.ok(metin.includes(en ? 'unlimited' : 'sınırsız'), metin);
    c.window.smcHak.yaz({ plan: 'anon', left: 1e6, cap: 1e6 });
    assert.equal(y.textContent, en ? 'Unlimited' : 'Sınırsız');
    c.window.smcHak.yaz({ plan: 'basic', left: 7, cap: 20, tur: 'linkedin_blog', ay: { linkedin_blog: { limit: 8, used: 1 } } });
    assert.equal(y.textContent, en ? '7/8 left this month' : 'Bu ay 7/8 kaldı', 'normal plan değişmez');
  }
});

test('hak-cip form altı satırı: sınırsızlık kalan sayıya değil aylık limite bakar (limit 1e6, used 3 → "sınırsız", 999997 yazmaz)', () => {
  for (const en of [false, true]) {
    const { c, fa } = cipBaglam(en);
    c.window.smcHak.yaz({ plan: 'enterprise', left: 40, cap: 40, tur: 'linkedin_blog', ay: { linkedin_blog: { limit: 1e6, used: 3 } } });
    assert.equal(fa.hidden, false);
    assert.equal(fa.textContent, en ? 'Your credits are unlimited this month.' : 'Bu ay hakkınız sınırsız.');
    c.window.smcHak.yaz({ plan: 'basic', left: 7, cap: 20, tur: 'linkedin_blog', ay: { linkedin_blog: { limit: 8, used: 1 } } });
    assert.equal(fa.textContent, en ? 'You have 7 credits left this month.' : 'Bu ay 7 hakkınız kaldı.', 'normal plan değişmez');
  }
});

/* aivideo.js çipi: yönetimde aivideo_kalan.gun = 1e6 − kullanım (W/aivideo.js SINIRSIZ); plan hesabında gun ≤ 40 → eşik 1e5 */
test('aivideo.js cipYaz + revize notu: gun ≥ 1e5 iken "Sınırsız"/"Unlimited" (23.12 yönetici: "Sınırsız · yönetici"), ham sayı yazmaz', () => {
  const AV = oku('assets/aivideo.js');
  assert.ok(AV.includes("else if(KALAN)m+=KALAN.yon?T(' · Sınırsız · yönetici',' · Unlimited · admin'):KALAN.gun>=1e5?T(' · Sınırsız',' · Unlimited'):T(' · bu ay '+KALAN.ay+', bugün '+KALAN.gun+' hak kaldı'"));
  assert.ok(AV.includes("if(sayi(k.gun)>=1e5)ek.push(T('sınırsız','unlimited'));else{"));
  for (const [dil, y] of [['tr', 'ai-video.html'], ['en', 'en/ai-video.html']]) assert.ok(oku(y).includes('/assets/aivideo.js?v=f102"'), dil);
});

/* ---- sayfalar ---- */
for (const [dil, H] of Object.entries(SAYFA)) {
  test(`sayfa ${dil}: yapı, ?v, CSP uyumu, kapalı durum, MP4 dışa aktar (E1b)`, () => {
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
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/editor.css?v=f31">'));
    assert.ok(!H.includes('/assets/varlik.css'), 'varlik.css yok');
    // smcEditorBasla'yı smc-hesap çağırır: editor-cizelge → editor-oynat → (E1b) aivideo-mux → video-kodla → editor-disa →
    // (E2) aivideo-ses → aivideo-seslendir → aivideo-altyazi → editor-ses → editor.js,
    // smc-hesap'tan ÖNCE (defer sırası; video-kodla mux'u yüklemede okur)
    const sira = ['/assets/varlik.js?v=f3" defer', '/assets/editor-cizelge.js?v=f7" defer', '/assets/editor-iz.js?v=f3" defer', '/assets/editor-oynat.js?v=f5" defer',
      '/assets/aivideo-mux.js?v=f2" defer', '/assets/video-kodla.js?v=f2" defer', '/assets/editor-disa.js?v=f10" defer',
      '/assets/aivideo-ses.js?v=f5" defer', '/assets/aivideo-seslendir.js?v=f8" defer', '/assets/aivideo-altyazi.js?v=f1" defer', '/assets/editor-ses.js?v=f14" defer',
      '/assets/editor-sinyal.js?v=f1" defer', '/assets/editor-ai.js?v=f5" defer', '/assets/editor-ai-panel.js?v=f14" defer', '/assets/editor.js?v=f48" defer', '/assets/aivideo-platform.js?v=f2" defer', '/assets/studyo-kurgu-yayin.js?v=f55" defer', '/assets/smc-hesap.js?v=f121" defer',
      '/assets/ust-hesap.js?v=f58" defer', '/assets/hak-cip.js?v=f45" defer'].map((s) => H.indexOf(s));
    assert.ok(sira.every((i) => i > 0), 'betikler: ' + sira);
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, 'sıra: varlik, editor-cizelge, (E6b) editor-iz, editor-oynat, aivideo-mux, video-kodla, editor-disa, (E2) aivideo-ses, aivideo-seslendir, aivideo-altyazi, editor-ses, (E3/E4) editor-sinyal, editor-ai, editor-ai-panel, editor, (E5) aivideo-platform, studyo-kurgu-yayin, smc-hesap, ust-hesap, hak-cip');
    for (const b of ['editor.js', 'editor-oynat.js', 'editor-cizelge.js', 'editor-iz.js', 'aivideo-mux.js', 'video-kodla.js', 'editor-disa.js', 'aivideo-ses.js', 'aivideo-seslendir.js', 'aivideo-altyazi.js', 'editor-ses.js', 'aivideo-platform.js', 'studyo-kurgu-yayin.js']) assert.equal(H.split('/assets/' + b + '?v=').length - 1, 1, 'tek etiket: ' + b);
    // Kütüphane sayfa betikleri taşınmadı
    for (const yok of ['/assets/varlik-sayfa.js', '/assets/varlik-kit.js', '/assets/rakip-radar']) {
      assert.ok(!H.includes(yok), 'olmamalı: ' + yok);
    }
    assert.equal((H.match(/<h1[\s>]/g) || []).length, 1, 'tek h1');
    assert.ok(H.includes(`<h1 id="h-editor" tabindex="-1">${T('Editör', 'Editor')}</h1>`));
    assert.ok(H.includes('<section data-ekran="ana" aria-labelledby="h-editor" hidden>'));
    assert.equal((H.match(/<div id="ed-kok" class="ed-kok"><\/div>/g) || []).length, 1);
    assert.ok(H.includes(`<button type="button" class="btn btn-cizgi" id="ed-disa" aria-haspopup="dialog" disabled>${T('MP4 dışa aktar', 'Export MP4')}</button>`));
    assert.ok(!H.includes('ed-rozet') && !H.includes('ed-disa-not'), 'Yakında rozeti kalktı (E1b)');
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
  assert.ok(CSS.startsWith('/* editor.css?v=f31'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(CSS), 'hex renk yok');
  assert.ok(!/\brgba?\(|\bhsla?\(/.test(CSS), 'rgb/hsl yok');
  assert.ok(!/z-index\s*:\s*-?\d/.test(CSS), 'sayısal z-index yok');
  assert.ok(!/!important/.test(CSS), '!important yok');
  assert.ok(CSS.includes('@media (forced-colors:active)'), 'forced-colors');
  const secici = CSS.replace(/\/\*[^]*?\*\//g, '').replace(/@[^{;]*\{/g, '\n').replace(/\{[^{}]*\}/g, '\n').split(/[\n,]/).map((s) => s.trim()).filter((s) => s && !s.startsWith('@') && s !== '}')
    .filter((s) => !/^(from|to|\d+(\.\d+)?%)$/.test(s)); // UX adım 4: @keyframes adımları öğe seçicisi değil
  for (const s of secici) assert.ok(/\.ed-|body\[data-sayfa="editor"\]/.test(s), 'ed- dışı seçici: ' + s);
});

test('editor-cizelge.js: DOM/ağ yok, window.smcEditorCizelge + module.exports, ?v başlığı', () => {
  assert.ok(CIZ_SRC.startsWith('/* editor-cizelge.js?v=f7'));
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
  assert.deepEqual([...S.ORAN], ['9:16', '4:5', '1:1', '16:9']);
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
    satir(E, /^(?:export )?const enc = .*;$/m), kes(E, 'class EErr'), satir(E, /^(?:export )?const hata = .*;$/m), satir(E, /^(?:export )?const nesne = .*;$/m),
    satir(E, /^(?:export )?const VARLIK_DIZGE = .*;$/m), kes(E, 'export function projeVarlikIdleri(').replace(/^export /, ''),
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
  assert.deepEqual(C.oranBoyut('4:5'), { w: 1080, h: 1350 }); // E1r: AI Video 4:5 aktarımı (OLCU 1080×1350 ile aynı)
  assert.deepEqual(C.oranBoyut('4:5', 720), { w: 720, h: 900 });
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

/* ==== 2. adım: editor.js (sayfa) + editor-oynat.js (önizleme) ==== */
const ED_SRC = oku('assets/editor.js');
const OYN_SRC = oku('assets/editor-oynat.js');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const O = req(fileURLToPath(new URL('assets/editor-oynat.js', kok)));
const kodYalin = (s) => s.replace(/\/\*[^]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');

test('editor.js / editor-oynat.js: ?v başlığı, window + module.exports, ağ yalnız a.istek ile, satır içi stil/HTML yok', () => {
  assert.ok(ED_SRC.startsWith('/* editor.js?v=f48'));
  assert.ok(OYN_SRC.startsWith('/* editor-oynat.js?v=f5'));
  // E3/E4 bağlama: AI ucu (≥75 sn + sinyal) için tek istisna bölgesi; bölge yalnız /app/editor/:id/ai'yi kendi fetch'iyle çağırır
  // (öbür yollar a.istek'e gider: smc-editor-ai-bagla.test.mjs). Bölge dışında yasaklar aynen geçerli.
  const AI_B = ED_SRC.indexOf('/* ---- E3/E4 bağlama: AI isteği ----'), AI_S = ED_SRC.indexOf('/* ---- E3/E4 AI isteği bölgesi sonu ---- */');
  assert.ok(AI_B > 0 && AI_S > AI_B, 'AI isteği bölgesi işaretli');
  const AI_BOLGE = ED_SRC.slice(AI_B, AI_S);
  assert.ok(AI_BOLGE.includes('if(!AI_YOL.test(String(yol||\'\')))return o.istek(yol,yontem,govde);'), 'AI dışı yollar a.istek');
  for (const yasak of ['XMLHttpRequest', 'innerHTML', 'eval(', 'new Function', 'sendBeacon', 'setItem(', 'removeItem(']) assert.ok(!kodYalin(AI_BOLGE).includes(yasak), 'AI bölgesi yasak: ' + yasak);
  // E6b: iptal edilebilir yükleme bölgesi (yalnız PUT /app/varlik/:id/dosya, kendi XHR'i abort edilebilir); bölgede fetch/depolama/HTML yok
  const Y_B = ED_SRC.indexOf('/* ---- E6b bağlama: iptal edilebilir yükleme ----'), Y_S = ED_SRC.indexOf('/* ---- E6b yükleme bölgesi sonu ---- */');
  assert.ok(Y_B > AI_S && Y_S > Y_B, 'E6b yükleme bölgesi işaretli (AI bölgesinden sonra)');
  const Y_BOLGE = ED_SRC.slice(Y_B, Y_S);
  assert.ok(Y_BOLGE.includes("YUKLE_YOL=/^\\/app\\/varlik\\/[1-9]\\d{0,15}\\/dosya$/") && Y_BOLGE.includes("x.open('PUT',api+yol,true)"), 'yalnız dosya PUT ucu');
  for (const yasak of ['fetch(', 'innerHTML', 'outerHTML', 'eval(', 'new Function', 'sendBeacon', 'setItem(', 'removeItem(', 'localStorage', 'sessionStorage', 'document.write'])
    assert.ok(!kodYalin(Y_BOLGE).includes(yasak), 'E6b yükleme bölgesi yasak: ' + yasak);
  const IZ_SRC = oku('assets/editor-iz.js');
  for (const yasak of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'localStorage', 'sessionStorage', 'innerHTML', 'eval(', 'new Function'])
    assert.ok(!kodYalin(IZ_SRC).includes(yasak), 'editor-iz.js yasak: ' + yasak);
  // E8 düzen: yalnız denetçi sekmesi tercihi 'smc-ed8-sekme' anahtarında (proje verisi değil); ağ / HTML / oturum deposu yok
  const E8_B = ED_SRC.indexOf('/* ---- E8 düzen: denetçi sekmesi belleği ----'), E8_S = ED_SRC.indexOf('/* ---- E8 sekme belleği sonu ---- */');
  assert.ok(E8_B > Y_S && E8_S > E8_B, 'E8 sekme belleği bölgesi işaretli (E6b bölgesinden sonra)');
  const E8_BOLGE = kodYalin(ED_SRC.slice(E8_B, E8_S));
  assert.deepEqual([...E8_BOLGE.matchAll(/localStorage\.(\w+)\(([^,)]*)/g)].map((m) => m[1] + ' ' + m[2]).sort(), ['getItem ED8_ANAHTAR', 'setItem ED8_ANAHTAR'].sort());
  assert.ok(ED_SRC.slice(E8_B, E8_S).includes("ED8_ANAHTAR='smc-ed8-sekme'"), 'tek anahtar');
  for (const yasak of ['fetch(', 'XMLHttpRequest', 'innerHTML', 'eval(', 'new Function', 'sendBeacon', 'sessionStorage', 'removeItem(', 'istek('])
    assert.ok(!E8_BOLGE.includes(yasak), 'E8 bölgesi yasak: ' + yasak);
  for (const [ad, src] of [['editor.js', ED_SRC.slice(0, AI_B) + ED_SRC.slice(AI_S, Y_B) + ED_SRC.slice(Y_S, E8_B) + ED_SRC.slice(E8_S)], ['editor-oynat.js', OYN_SRC]]) {
    const kod = kodYalin(src);
    for (const yasak of ['fetch(', 'XMLHttpRequest', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'eval(', 'new Function', 'document.write',
      'localStorage', 'sessionStorage', '.style.cssText', "setAttribute('style'", 'setAttribute("style"', 'sendBeacon']) {
      assert.ok(!kod.includes(yasak), ad + ' yasak: ' + yasak);
    }
  }
  // oynatıcı hiç ağ isteği yapmaz (URL'yi o.url verir); istek yalnız editor.js'te ve yalnız /app/editor uçlarına
  assert.ok(!kodYalin(OYN_SRC).includes('istek('), 'oynatıcıda istek yok');
  const yollar = [...ED_SRC.matchAll(/a\.istek\('([^']*)'(?:\+[^,]*)?,'([A-Z]+)'/g)].map((m) => m[2] + ' ' + m[1]);
  assert.deepEqual(yollar.sort(), ['GET /app/editor', 'GET /app/editor/', 'GET /app/editor/' /* hata2: 409'dan sonra kayıp yanıtın sürümünü doğrulama */, 'POST /app/editor', 'POST /app/editor/', 'PUT /app/editor/', 'POST /gen/quota'].sort());
  assert.ok(ED_SRC.includes("a.istek('/app/editor/'+p.id+'/sil','POST')"), 'sil ucu');
  // tüm istekler uygulama() içinde: bayrak kararından sonra
  const ui = ED_SRC.indexOf('function uygulama(');
  assert.ok(ui > 0 && ED_SRC.indexOf('a.istek(') > ui, 'istek bayrak kararından önce çağrılmaz');
  const w1 = {}, w2 = {};
  vm.runInNewContext(ED_SRC, { window: w1 });
  vm.runInNewContext(OYN_SRC, { window: w2 });
  assert.equal(w1.smcEditorBasla, w1.smcEditor.basla);
  assert.deepEqual(Object.keys(w1.smcEditor).sort(), Object.keys(E).sort());
  assert.deepEqual(Object.keys(w2.smcEditorOynat).sort(), Object.keys(O).sort());
});

test('TR/EN metinler: iki modülde aynı anahtarlar, boş yok, EN\'de Türkçe harf yok, yer tutucular eşit', () => {
  for (const [ad, M] of [['editor.js', E.M], ['editor-oynat.js', O.M]]) {
    assert.deepEqual(Object.keys(M.tr).sort(), Object.keys(M.en).sort(), ad + ' anahtarlar');
    for (const k of Object.keys(M.tr)) {
      assert.ok(M.tr[k] && M.en[k], ad + ' boş: ' + k);
      assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(M.en[k]), ad + ' EN Türkçe harf: ' + k);
      const yt = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
      assert.equal(yt(M.tr[k]), yt(M.en[k]), ad + ' yer tutucu: ' + k);
    }
  }
  assert.equal(E.metin('en', 'limit', { max: 50 }).includes('50'), true);
  assert.equal(E.metin('xx', 'kaydet'), E.M.tr.kaydet, 'bilinmeyen dil TR');
  assert.equal(O.metin('en', 'tuval'), 'Preview');
});

test('bayrakKarar: ÖRNEK → ornek; acik true → acik; false → kapali; null → hata; hak yoksa bekle', () => {
  assert.equal(E.bayrakKarar(undefined, true), 'ornek');
  assert.equal(E.bayrakKarar({ editor: { acik: false } }, true), 'ornek');
  assert.equal(E.bayrakKarar({ editor: { acik: true } }, false), 'acik');
  assert.equal(E.bayrakKarar({ editor: { acik: false } }, false), 'kapali');
  assert.equal(E.bayrakKarar({ editor: { acik: null } }, false), 'hata');
  for (const h of [undefined, null, {}, { editor: null }, { editor: 'x' }]) assert.equal(E.bayrakKarar(h, false), 'bekle');
  // "editor !== true" kuralı: true dışındaki her değer açmaz
  for (const v of [1, 'true', undefined, {}]) assert.equal(E.bayrakKarar({ editor: { acik: v } }, false), 'kapali');
});

function sahteDugum(tag) {
  return { tag, children: [], parentNode: null, className: '', textContent: '', type: '', attr: {}, dinle: {}, hidden: false,
    setAttribute(k, v) { this.attr[k] = String(v); },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); } };
}
function sahteBelge() {
  const kokEl = sahteDugum('div'), kapali = { hidden: true }, kilit = { hidden: true }, dinleyici = {}, cizilen = [];
  return {
    kokEl, kapali, kilit, dinleyici, cizilen,
    getElementById: (id) => (id === 'ed-kok' ? kokEl : id === 'ed-kapali' ? kapali : id === 'ed-kilit' ? kilit : null),
    addEventListener: (t, f) => { (dinleyici[t] = dinleyici[t] || []).push(f); },
    removeEventListener: (t, f) => { dinleyici[t] = (dinleyici[t] || []).filter((g) => g !== f); },
    createElement: (t) => { const e = sahteDugum(t); cizilen.push(e); return e; },
  };
}
function baslaVm(hak, { ornek = false, olay } = {}) {
  const d = sahteBelge(), istekler = [], bildirim = [], zaman = [];
  const win = { document: d, smcHak: hak, location: { search: '?proje=7', pathname: '/editor', hash: '', yenilendi: 0,
    reload() { this.yenilendi++; } } };
  win.window = win;
  vm.runInNewContext(ED_SRC, { window: win, setTimeout: (f, ms) => { zaman.push([f, ms]); return zaman.length; }, clearTimeout: () => {} });
  const a = {
    istek: (...x) => { istekler.push(x); return new Promise(() => {}); },
    bildir: (m, t) => bildirim.push([m, t]), genelHata: () => bildirim.push(['genel']),
    mesgul: () => () => {}, bosMu: () => false, dlgAc: () => {}, ORNEK: ornek, dil: 'tr', kullanici: null,
  };
  win.smcEditorBasla(a);
  if (olay !== undefined) for (const f of d.dinleyici['smc:editor'] || []) f({ detail: olay });
  return { d, istekler, bildirim, zaman, win };
}

test('basla (vm): bayrak kapalı → boş durum görünür, #ed-kok gizli, HİÇ istek yok, DOM çizilmez', () => {
  const r = baslaVm({ editor: { acik: false } });
  assert.equal(r.istekler.length, 0);
  assert.equal(r.d.kapali.hidden, false);
  assert.equal(r.d.kokEl.hidden, true);
  assert.equal(r.bildirim.length, 0);
  assert.equal(r.zaman.length, 0, 'bekleme zamanlayıcısı kurulmaz');
  assert.equal(r.d.cizilen.length, 0, 'DOM çizilmez');
});

test('basla (vm) S fazı: plan kilitli → #ed-kilit görünür, #ed-kapali ve #ed-kok gizli, HİÇ istek yok', () => {
  const r = baslaVm({ editor: { acik: false, kilit: true } });
  assert.equal(r.istekler.length, 0);
  assert.equal(r.d.kilit.hidden, false);
  assert.equal(r.d.kapali.hidden, true);
  assert.equal(r.d.kokEl.hidden, true);
  assert.equal(r.d.cizilen.length, 0);
  const o = baslaVm(undefined, { olay: { acik: false, kilit: true } });
  assert.equal(o.istekler.length, 0, 'geç gelen kilit olayı da istek atmaz');
  assert.equal(o.d.kilit.hidden, false);
});

test('basla (vm): hak-cip yanıtı yoksa smc:editor beklenir; olay kapalı → istek yok; 15 sn yedek de istek atmaz', () => {
  const r = baslaVm(undefined);
  assert.equal(r.istekler.length, 0);
  assert.equal((r.d.dinleyici['smc:editor'] || []).length, 1, 'olay dinleniyor');
  assert.equal(r.zaman[0][1], 15000);
  for (const f of r.d.dinleyici['smc:editor']) f({ detail: { acik: false } });
  assert.equal(r.istekler.length, 0);
  assert.equal(r.d.kapali.hidden, false);
  assert.equal((r.d.dinleyici['smc:editor'] || []).length, 0, 'dinleyici kaldırıldı');
  r.zaman[0][0](); // geç kalan yedek: çift karar yok
  assert.equal(r.istekler.length, 0);
  assert.equal(r.bildirim.length, 0);
  // yedek süre doldu, hak hâlâ yok → kalıcı hata durumu (#ed-kok'ta) + Yeniden dene, istek yok
  const r2 = baslaVm(undefined);
  r2.zaman[0][0]();
  assert.equal(r2.istekler.length, 0);
  assert.equal(r2.d.kapali.hidden, true, 'hata kapalı durumu göstermez');
  assert.equal(r2.bildirim.length, 0, 'yalnız geçici bildirim değil');
  const he = hataDurumu(r2.d);
  assert.equal(he.metin, E.M.tr.bayrak_hata);
  assert.equal(he.dugme.textContent, E.M.tr.yeniden_dene);
  assert.equal(he.dugme.type, 'button');
});

function hataDurumu(d) {
  assert.equal(d.kokEl.children.length, 1, '#ed-kok içinde tek hata kutusu');
  const k = d.kokEl.children[0];
  assert.equal(k.attr.role, 'alert');
  assert.ok(/\bsheet\b/.test(k.className));
  const p = k.children.find((x) => x.tag === 'p'), sira = k.children.find((x) => x.tag === 'div');
  const dugme = sira && sira.children.find((x) => x.tag === 'button');
  assert.ok(p && dugme, 'metin + düğme');
  return { kutu: k, metin: p.textContent, dugme };
}

test('basla (vm): bayrak okunamadı → kalıcı hata durumu; geç gelen smc:editor kararı uygular; Yeniden dene hak varsa uygular yoksa sayfayı yeniler', () => {
  // hak okunamadı (null): toast değil kalıcı durum, istek yok, geç olay dinleniyor
  const r3 = baslaVm({ editor: { acik: null } });
  assert.equal(r3.istekler.length, 0);
  assert.equal(r3.bildirim.length, 0);
  hataDurumu(r3.d);
  assert.equal((r3.d.dinleyici['smc:editor'] || []).length, 1, 'geç olay dinleniyor');
  // geç olay kapalı → boş durum, hata kutusu kalkar, dinleyici kalkar; çift karar yok
  for (const f of r3.d.dinleyici['smc:editor']) f({ detail: { acik: false } });
  assert.equal(r3.d.kapali.hidden, false);
  assert.equal(r3.d.kokEl.children.length, 0, 'hata kutusu kaldırıldı');
  assert.equal((r3.d.dinleyici['smc:editor'] || []).length, 0);
  // geç olay yine null → hata durumu kalır (ikinci kutu açılmaz)
  const r4 = baslaVm(undefined);
  r4.zaman[0][0]();
  for (const f of r4.d.dinleyici['smc:editor'] || []) f({ detail: { acik: null } });
  assert.equal(r4.d.kokEl.children.length, 1);
  // Yeniden dene: hak hâlâ yok → sayfa yenilenir (hak-cip /gen/quota'yı yeniden ister), istek yok
  const he4 = hataDurumu(r4.d);
  he4.dugme.dinle.click[0]();
  assert.equal(r4.win.location.yenilendi, 1);
  assert.equal(r4.istekler.length, 0);
  // Yeniden dene: hak bu arada geldi (kapalı) → yenilemeden uygular
  r4.win.smcHak = { editor: { acik: false } };
  he4.dugme.dinle.click[0]();
  assert.equal(r4.win.location.yenilendi, 1, 'yeniden yüklenmedi');
  assert.equal(r4.d.kapali.hidden, false);
  assert.equal(r4.d.kokEl.children.length, 0);
  // kaynak: hata yolunda bildir yok, karar tek sefer
  const kod = kodYalin(ED_SRC);
  assert.ok(!/a\.bildir\(T\('ag'\),'hata'\)/.test(kod), 'eski toast yolu kalktı');
  assert.ok(kod.includes('if(kararVerildi)return;'));
});

test('basla (vm): bayrak açık ama modüller yoksa genel hata, istek yok; açıkken ?proje= ile GET /app/editor/:id', () => {
  const r = baslaVm({ editor: { acik: true } });
  assert.equal(r.istekler.length, 0);
  assert.deepEqual(r.bildirim, [[E.M.tr.genel, 'hata']]);
  // modüller yüklüyken: ?proje=7 doğrudan projeyi açar (ilk istek); DOM'a dokunmadan yanıt beklenir
  const d = sahteBelge(), istekler = [];
  d.createElement = () => ({ canPlayType: () => '' });
  const win = { document: d, smcHak: { editor: { acik: true } }, location: { search: '?proje=7', pathname: '/editor', hash: '' },
    smcEditorCizelge: C, smcEditorOynat: O, smcVarlik: {} };
  vm.runInNewContext(ED_SRC, { window: win, setTimeout, clearTimeout, Intl, Promise });
  win.smcEditorBasla({ istek: (...x) => { istekler.push(x); return new Promise(() => {}); }, bildir() {}, genelHata() {},
    mesgul: () => () => {}, bosMu: () => false, dlgAc() {}, ORNEK: false, dil: 'tr' });
  assert.deepEqual(istekler, [['/app/editor/7', 'GET']]);
});

test('projeIdOku / tarihCoz / projeJson / kipAl', () => {
  assert.equal(E.projeIdOku('?proje=12'), 12);
  assert.equal(E.projeIdOku('?a=1&proje=5&b=2'), 5);
  for (const s of ['', '?proje=', '?proje=abc', '?proje=1x', '?xproje=3', null]) assert.equal(E.projeIdOku(s), 0, String(s));
  assert.equal(E.tarihCoz('2026-12-21 05:50:00').toISOString(), '2026-12-21T05:50:00.000Z');
  for (const s of ['2026-12-21T05:50:00Z', '', null, '2026-13-45 99:99:99']) assert.equal(E.tarihCoz(s), null, String(s));
  const j = E.projeJson(C, '{"surum":1,"oran":"1:1","klipler":[],"kip":"sigdir"}');
  assert.equal(j.oran, '1:1'); assert.equal(E.kipAl(j), 'sigdir');
  const b = E.projeJson(C, '{bozuk');
  assert.deepEqual(b, C.yeniProje('9:16'));
  assert.equal(E.projeJson(C, { surum: 1, oran: '4:3' }).oran, '9:16');
  assert.deepEqual(E.projeJson(C, { surum: 1, oran: '16:9' }).klipler, []);
  assert.equal(E.kipAl({ kip: 'kapla' }), 'kapla'); assert.equal(E.kipAl({ kip: 'x' }), 'kapla'); assert.equal(E.kipAl(null), 'kapla');
});

test('kayitGovde: sunucu PUT şeması {json, surum, created_at[, ad]} — surum + created_at hep gider, ad yalnız değiştiyse', () => {
  const json = C.yeniProje('9:16');
  const D = { json, surum: 3, created_at: '2026-12-21 05:00:00', ad: 'Tanıtım', kayitliAd: 'Tanıtım', id: 9, kayitli: '{}' };
  const g = E.kayitGovde(D);
  assert.deepEqual(Object.keys(g).sort(), ['created_at', 'json', 'surum']);
  assert.equal(g.json, json); assert.equal(g.surum, 3); assert.equal(g.created_at, '2026-12-21 05:00:00');
  const g2 = E.kayitGovde({ ...D, ad: 'Yeni ad' });
  assert.deepEqual(Object.keys(g2).sort(), ['ad', 'created_at', 'json', 'surum']);
  assert.equal(g2.ad, 'Yeni ad');
  // sunucunun okuduğu alanların dışında alan yok (id/kayitli gibi istemci durumu sızmaz)
  for (const k of Object.keys(g2)) assert.ok(['json', 'surum', 'ad', 'created_at'].includes(k), k);
  // gövde, sunucu doğrulamasından (C.dogrula = projeDogrula) geçer ve 64 KB sınırını aşmaz
  assert.equal(C.dogrula(g.json), null);
  assert.equal(C.dogrula(g2.json), null);
  assert.ok(Number.isSafeInteger(g.surum) && g.surum > 0, 'surum pozitif tamsayı');
  assert.equal(typeof g.created_at, 'string', 'created_at dize (sunucu: string değilse 400)');
  // editor.js PUT'u kayitGovde ile kurar
  assert.ok(/var govde=kayitGovde\(/.test(ED_SRC) || /kayitGovde\(\{/.test(ED_SRC) || /kayitGovde\(p\)/.test(ED_SRC), 'PUT gövdesi kayitGovde');
});

test('kayitYorum: 200 → yeni sürüm; 409 → "Proje başka sekmede değişti" / "Project changed in another tab" + güncel sürüm; diğerleri', () => {
  assert.deepEqual(E.kayitYorum({ _s: 200, ok: true, proje: { id: 1, surum: 4 } }, 'tr'), { durum: 'ok', surum: 4 });
  const c = E.kayitYorum({ _s: 409, ok: false, error: 'surum', surum: 6 }, 'tr');
  assert.equal(c.durum, 'cakisma'); assert.equal(c.surum, 6);
  assert.ok(c.metin.startsWith('Proje başka sekmede değişti'), c.metin);
  const ce = E.kayitYorum({ _s: 409, error: 'surum' }, 'en');
  assert.ok(ce.metin.startsWith('Project changed in another tab'), ce.metin);
  assert.equal(ce.surum, null);
  assert.ok(E.M.tr.yeniden && E.M.en.yeniden, 'Yeniden yükle düğmesi metni');
  assert.equal(E.M.tr.yeniden, 'Yeniden yükle'); assert.equal(E.M.en.yeniden, 'Reload');
  for (const j of [{ _s: 0, error: 'network' }, { _s: 401 }, { _s: 403, error: 'email_unverified' }, null]) {
    assert.equal(E.kayitYorum(j, 'tr').durum, 'genel', JSON.stringify(j));
  }
  assert.deepEqual(E.kayitYorum({ _s: 403, error: 'varlik', id: 5 }, 'en'), { durum: 'hata', metin: E.M.en.varlik });
  assert.deepEqual(E.kayitYorum({ _s: 413, error: 'boyut' }, 'tr'), { durum: 'hata', metin: E.M.tr.boyut_asim });
  assert.deepEqual(E.kayitYorum({ _s: 404, error: 'not_found' }, 'tr'), { durum: 'hata', metin: E.M.tr.proje_yok });
  // 409 akışı: afiş + Yeniden yükle; otomatik kayıt yok (zamanlayıcıyla PUT yok)
  assert.ok(ED_SRC.includes("'ed-cakisma'") || ED_SRC.includes('ed-cakisma'), 'çakışma afişi');
  const put = ED_SRC.indexOf("'PUT'");
  assert.ok(put > 0);
  assert.ok(!/setInterval/.test(kodYalin(ED_SRC)), 'setInterval yok (otomatik kayıt yok)');
  assert.ok(ED_SRC.includes("addEventListener('beforeunload'"), 'kaydedilmemiş değişiklik uyarısı');
});

test('hataMetin: sunucu hata kodları → TR/EN metin', () => {
  const v = (j, dil = 'tr') => E.hataMetin(j, dil);
  assert.equal(v({ _s: 0, error: 'network' }), E.M.tr.ag);
  assert.equal(v({ _s: 429, error: 'limit', max: 50 }), E.metin('tr', 'limit', { max: 50 }));
  assert.ok(v({ _s: 429, error: 'limit', max: 50 }, 'en').includes('50'));
  assert.equal(v({ _s: 429, error: 'rate' }), E.M.tr.cok_istek);
  assert.equal(v({ _s: 400, error: 'varlik_tur' }, 'en'), E.M.en.varlik_tur);
  assert.equal(v({ _s: 400, error: 'bad_input', field: 'ad' }), E.M.tr.ad_gecersiz);
  assert.equal(v({ _s: 400, error: 'bad_input', field: 'json.klipler' }), E.M.tr.bad_input);
  assert.equal(v({ _s: 503, error: 'not_ready' }, 'en'), E.M.en.not_ready);
  assert.equal(v({ _s: 500 }), E.M.tr.genel);
});

test('HEVC: canPlayType tipi; .mov açılamazsa engel (hevc / oynatilamaz), açılırsa uyarı; mp4 sorun yok', () => {
  assert.equal(E.HEVC_TIP, 'video/mp4; codecs="hvc1"');
  assert.ok(ED_SRC.includes('canPlayType(HEVC_TIP)'), 'canPlayType denetimi');
  const mov = { type: 'video/quicktime', name: 'IMG_1.MOV' }, mp4 = { type: 'video/mp4', name: 'a.mp4' };
  assert.deepEqual(E.hevcKarar(mov, false, false), { engel: true, kod: 'hevc' });
  assert.deepEqual(E.hevcKarar(mov, true, false), { engel: true, kod: 'oynatilamaz' });
  assert.deepEqual(E.hevcKarar(mov, false, true), { engel: false, kod: 'hevc_uyari' });
  assert.deepEqual(E.hevcKarar(mov, true, null), { engel: false, kod: 'hevc_uyari' });
  assert.deepEqual(E.hevcKarar({ type: '', name: 'klip.mov' }, false, true), { engel: false, kod: 'hevc_uyari' });
  assert.equal(E.hevcKarar(mp4, false, true), null);
  assert.equal(E.hevcKarar(mp4, false, null), null);
  assert.deepEqual(E.hevcKarar(mp4, false, false), { engel: true, kod: 'oynatilamaz' });
  assert.equal(E.hevcKarar(null, false, null), null);
  for (const k of ['hevc', 'hevc_uyari', 'oynatilamaz']) {
    assert.ok(E.M.tr[k] && E.M.en[k], 'metin ' + k);
  }
  assert.ok(/HEVC/.test(E.M.tr.hevc) && /HEVC/.test(E.M.en.hevc));
});

test('Dışa aktar (E1b): HTML\'de devre dışı başlar, rozet yok; editor.js proje+klip varken etkinleştirir ve dinler', () => {
  for (const [dil, H] of Object.entries(SAYFA)) {
    const m = H.match(/<button[^>]*id="ed-disa"[^>]*>/);
    assert.ok(m && /\sdisabled[\s>]/.test(m[0]), dil + ' disabled');
    assert.ok(!H.includes('>Coming soon</span>') && !H.includes('>Yakında</span>'), dil + ' rozet yok');
  }
  const kod = kodYalin(ED_SRC);
  assert.ok(kod.includes("d.getElementById('ed-disa')"), 'editor.js düğmeyi bulur');
  assert.ok(kod.includes("disaB.addEventListener('click',function(){if(DP)DP.ac();else disaBaslat()})"), 'tıklama dinlenir');
  assert.ok(kod.includes('disaB.disabled=!S.proje||!kl().length||!!DS'), 'yalnız proje + klip varken ve dışa aktarma sürmüyorken etkin');
});

test('editor.html / en: E1a iletişim kutuları (kütüphane seçici video/görsel, sil, çık) ve EN metinleri', () => {
  for (const [dil, H] of Object.entries(SAYFA)) {
    const en = dil === 'en';
    for (const id of ['dlg-ed-sec', 'dlg-ed-sil', 'dlg-ed-terk', 'ed-sec-izgara', 'ed-sec-daha', 'ed-sec-durum', 'ed-sil-evet', 'ed-sil-metin', 'ed-terk-evet']) {
      assert.equal(H.split(`id="${id}"`).length - 1, 1, dil + ' ' + id);
      assert.ok(ED_SRC.includes(`'${id}'`), 'editor.js kullanır: ' + id);
    }
    assert.ok(H.includes('data-ed-tur="video" aria-pressed="true"') && H.includes('data-ed-tur="gorsel" aria-pressed="false"'), dil + ' tür düğmeleri');
    assert.ok(!/data-ed-tur="(logo|ses|belge)"/.test(H), 'yalnız video/görsel');
    assert.ok(H.includes(en ? '>Add from library</h2>' : '>Kütüphaneden ekle</h2>'), dil + ' başlık');
    const dlg = H.slice(H.indexOf('<dialog'), H.lastIndexOf('</dialog>'));
    if (en) assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(dlg), 'EN iletişim kutularında Türkçe harf yok');
  }
});

/* ---- editor-oynat.js saf havuz mantığı ---- */
const VK = (id, bas = 0, bit = 3) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit });
const GK = (id, bit = 3) => ({ kaynak: 'varlik:' + id, tur: 'gorsel', bas: 0, bit });

test('havuzPlan: şimdiki video klip + sıradaki video klip (aynı kaynaktan olsa da, E6c H9), en çok 2; görseller atlanır', () => {
  assert.equal(O.HAVUZ, 2);
  const L = [VK(1), VK(1, 3, 5), GK(2), VK(3), VK(4)];
  assert.deepEqual(O.havuzPlan(L, 0), ['varlik:1#0', 'varlik:1#1'], 'aynı kaynağın ikinci parçası öbür yuvaya önceden yüklenir');
  assert.deepEqual(O.havuzPlan(L, 1), ['varlik:1#1', 'varlik:3#3']);
  assert.deepEqual(O.havuzPlan(L, 2), ['varlik:3#3'], 'görselde: sıradaki video önden yüklenir');
  assert.deepEqual(O.havuzPlan(L, 3), ['varlik:3#3', 'varlik:4#4']);
  assert.deepEqual(O.havuzPlan(L, 4), ['varlik:4#4']);
  assert.deepEqual(O.havuzPlan([], 0), []);
  assert.deepEqual(O.havuzPlan(null, 0), []);
  assert.deepEqual(O.havuzPlan(L, -1), ['varlik:1#0', 'varlik:1#1']);
  assert.equal(O.anahtarKaynak('varlik:1#12'), 'varlik:1');
  assert.equal(O.anahtarSira('varlik:1#12'), 12);
  assert.equal(O.anahtarKaynak('varlik:1'), 'varlik:1');
  assert.equal(O.anahtarSira('varlik:1'), -1);
  assert.deepEqual(O.gorselPlan(L, 0), ['varlik:2']);
  assert.deepEqual(O.gorselPlan([GK(1), GK(1), GK(2), GK(3)], 0), ['varlik:1', 'varlik:2']);
  // her konumda ve rastgele çizelgelerde plan ≤ HAVUZ, tekrarsız
  let tohum = 7; const rnd = () => (tohum = (tohum * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < 200; n++) {
    const L2 = Array.from({ length: 1 + Math.floor(rnd() * 12) }, () => (rnd() < 0.3 ? GK(1 + Math.floor(rnd() * 4)) : VK(1 + Math.floor(rnd() * 5))));
    for (let i = 0; i < L2.length; i++) {
      for (const p of [O.havuzPlan(L2, i), O.gorselPlan(L2, i)]) {
        assert.ok(p.length <= 2 && new Set(p).size === p.length, JSON.stringify(p));
      }
    }
  }
});

test('slotAta: her zaman 2 yuva; plandaki anahtar yerinde kalır (yeniden yüklenmez); düşen boşalır; oynatma boyunca en çok 2 <video>', () => {
  assert.deepEqual(O.slotAta([], ['a', 'b']), ['a', 'b']);
  assert.deepEqual(O.slotAta(['a', 'b'], ['b', 'c']), ['c', 'b'], 'b yerinde, a düştü, c boşa');
  assert.deepEqual(O.slotAta(['a', 'b'], ['b']), ['', 'b']);
  assert.deepEqual(O.slotAta(['a', ''], ['a', 'x']), ['a', 'x']);
  assert.deepEqual(O.slotAta(null, []), ['', '']);
  assert.deepEqual(O.slotAta(['a', 'b'], ['c', 'd', 'e']).filter(Boolean).length, 2, 'fazla plan yuva açmaz');
  // E6c: yeni anahtar aynı kaynağı taşıyan boşalan yuvaya gider (src korunur, yalnız konumlanır)
  assert.deepEqual(O.slotAta(['v:1#0', 'v:2#1'], ['v:2#1', 'v:1#2']), ['v:1#2', 'v:2#1']);
  assert.deepEqual(O.slotAta(['v:2#0', 'v:1#1'], ['v:1#3', 'v:2#4']), ['v:2#4', 'v:1#3'], 'çizelge kayınca kaynaklar yuvasında kalır');
  // çizelgeyi baştan sona yürüt: yuva sayısı hiçbir an 2'yi aşmaz, şimdiki klip hep yüklü, aynı kaynak yeniden yüklenmez
  const L = [VK(1), VK(2), VK(1, 3, 6), GK(9), VK(3), VK(3, 3, 4), VK(4), GK(8), VK(5)];
  let yuva = ['', ''], yukleme = 0;
  for (let i = 0; i < L.length; i++) {
    const hedef = O.slotAta(yuva, O.havuzPlan(L, i));
    assert.equal(hedef.length, 2);
    for (let s = 0; s < 2; s++) if (hedef[s] && O.anahtarKaynak(hedef[s]) !== O.anahtarKaynak(yuva[s])) yukleme++;
    for (let s = 0; s < 2; s++) if (yuva[s] && hedef.includes(yuva[s])) assert.equal(hedef[s], yuva[s], 'yerinde kalır');
    if (O.videoMu(L[i])) assert.ok(hedef.includes(O.anahtarYap(L[i].kaynak, i)), i + ': şimdiki klip yüklü');
    yuva = hedef;
  }
  assert.ok(yukleme <= 7, 'gereksiz yeniden yükleme yok: ' + yukleme);
  // olustur yalnız havuzKur içinde ve yalnız HAVUZ yuvaya <video> yaratır
  const kod = kodYalin(OYN_SRC);
  assert.equal((kod.match(/createElement\('video'\)/g) || []).length, 1, 'tek <video> yaratma noktası');
  assert.ok(/for\(var s=0;s<HAVUZ;s\+\+\)\{[^]*?if\(!yuvalar\[s\]\)yuvalar\[s\]=yuvaYap\(\)/.test(kod), 'yuva yalnız s<HAVUZ için');
  assert.ok(kod.includes("v.crossOrigin='anonymous'"), 'crossOrigin anonymous (tuval kirlenmez)');
  assert.ok(kod.includes('requestVideoFrameCallback') && kod.includes("'timeupdate'"), 'rVFC + timeupdate yedeği');
});

test('olustur (vm, sahte DOM): uzun çizelgede git() ile gezinirken en çok 2 <video> yaratılır, düşen yuvanın src\'si bırakılır', async () => {
  const videolar = [];
  const sahteEl = (tag) => {
    const e = { tag, attr: {}, dinle: {}, src: '', currentTime: 0, paused: true, videoWidth: 0, videoHeight: 0,
      setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; if (k === 'src') this.src = ''; },
      addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, removeEventListener() {},
      load() {}, pause() { this.paused = true; }, play() { this.paused = false; return Promise.resolve(); } };
    if (tag === 'video') videolar.push(e);
    return e;
  };
  const belge = { createElement: sahteEl };
  const tuval = { width: 0, height: 0, getContext: () => ({ clearRect() {}, drawImage() {} }) };
  const win = { document: belge, performance: { now: () => 0 }, requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  vm.runInNewContext(OYN_SRC, { window: win, Promise, Map, Math, setTimeout, clearTimeout });
  const urller = [];
  const P = win.smcEditorOynat.olustur({ belge, C, tuval, url: (k, t) => { urller.push(t + ' ' + k); return 'https://x/' + k; }, olay() {}, birak() {} });
  const L = [VK(1), VK(2), VK(3), GK(9), VK(4), VK(5), VK(6)];
  P.yukle(L, '9:16', 'kapla');
  await new Promise((r) => setImmediate(r));
  assert.ok(videolar.length <= 2, 'ilk yükleme: ' + videolar.length);
  for (let t = 0; t <= C.toplamSure(L); t += 1.5) {
    P.git(t);
    await new Promise((r) => setImmediate(r));
    assert.ok(videolar.length <= 2, 't=' + t + ': ' + videolar.length + ' <video>');
    assert.ok(P.yuklu().length <= 2, 't=' + t + ' yüklü: ' + P.yuklu());
  }
  assert.equal(tuval.width, C.oranBoyut('9:16', O.ONIZ_KISA).w);
  assert.ok(urller.some((u) => u.startsWith('gorsel ')), 'görsel için URL');
  P.yokEt();
  assert.ok(videolar.every((v) => !v.src), 'yokEt tüm src\'leri bırakır');
});

/* ---- Oynatıcı inceleme düzeltmeleri: tek rVFC zinciri, URL yenilemede yeniden başlatma, sessiz kip ---- */
const bekleMikro = () => new Promise((r) => setImmediate(r));
function oynatVm({ iptal = true, playSonuc, yenile } = {}) {
  const videolar = [];
  let cizim = 0, kimlik = 0;
  const sahteEl = (tag) => {
    const e = { tag, attr: {}, dinle: {}, src: '', _t: 0, seeking: false, paused: true, muted: false, error: null,
      videoWidth: 640, videoHeight: 360, cagri: new Map(), oynatSay: 0,
      get currentTime() { return this._t; }, set currentTime(v) { this._t = v; this.seeking = true; this.aramaSay = (this.aramaSay || 0) + 1; },
      setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; if (k === 'src') this.src = ''; },
      addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, removeEventListener() {},
      load() { this._t = 0; this.seeking = false; }, pause() { this.paused = true; },
      play() { this.oynatSay++; const s = playSonuc ? playSonuc(this) : null; if (s) return Promise.reject(s); this.paused = false; return Promise.resolve(); },
      requestVideoFrameCallback(f) { const id = ++kimlik; this.cagri.set(id, f); return id; } };
    if (iptal) e.cancelVideoFrameCallback = function (id) { this.cagri.delete(id); };
    if (tag === 'video') videolar.push(e);
    return e;
  };
  const belge = { createElement: sahteEl };
  const tuval = { width: 0, height: 0, getContext: () => ({ clearRect() {}, drawImage() { cizim++; } }) };
  const win = { document: belge, performance: { now: () => 0 }, requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  vm.runInNewContext(OYN_SRC, { window: win, Promise, Map, Math, Date, setTimeout, clearTimeout });
  const olaylar = [];
  const P = win.smcEditorOynat.olustur({ belge, C, tuval, url: (k) => 'https://x/' + k, yenile, olay: (t, v) => olaylar.push([t, v]), birak() {} });
  const ates = (v, t) => { for (const f of v.dinle[t] || []) f({}); };
  // tarayıcı gibi: o karede kayıtlı TÜM geri çağırmalar (iptal edilmemiş) çağrılır; bu sırada yeni kayıtlar sonraki kareye kalır
  const kare = (v, mediaTime) => { const fs = [...v.cagri.values()]; v.cagri.clear(); for (const f of fs) f(0, { mediaTime }); };
  const vid = (k) => videolar.find((v) => v.src === 'https://x/varlik:' + k);
  return { P, videolar, olaylar, ates, kare, vid, cizim: () => cizim };
}
async function hazirla(r, L, k) {
  r.P.yukle(L, '9:16', 'kapla');
  await bekleMikro();
  const v = r.vid(k);
  assert.ok(v, 'video yuvası kaynak ' + k);
  r.ates(v, 'loadeddata'); v.seeking = false;
  return v;
}

test('oynatıcı (vm): yuva başına tek rVFC zinciri — Durdur→Oynat ve oynarken git() zincir biriktirmez; durdur iptal eder', async () => {
  const r = oynatVm();
  const v = await hazirla(r, [VK(1, 0, 8), VK(2, 0, 3)], 1);
  r.P.oynat();
  assert.equal(v.cagri.size, 1, 'oynat: tek zincir');
  r.P.durdur();
  assert.equal(v.cagri.size, 0, 'durdur bekleyen geri çağırmayı iptal eder');
  r.P.oynat();
  assert.equal(v.cagri.size, 1, 'Durdur→Oynat: yine tek zincir');
  for (const t of [1, 1.5, 2, 2.5, 3]) { r.P.git(t); v.seeking = false; }
  assert.equal(v.cagri.size, 1, 'konum kaydırıcısı sürüklenirken tek zincir');
  const once = r.cizim();
  r.kare(v, 3.2);
  assert.equal(r.cizim() - once, 1, 'karede tek drawImage');
  assert.equal(v.cagri.size, 1, 'zincir kendini bir kez yeniler');
});

test('oynatıcı (vm): cancelVideoFrameCallback yoksa da eski zincir nesil sayacıyla susar (tek çizim/adım)', async () => {
  const r = oynatVm({ iptal: false });
  const v = await hazirla(r, [VK(1, 0, 8), VK(2, 0, 3)], 1);
  r.P.oynat(); r.P.durdur(); r.P.oynat(); r.P.git(1); v.seeking = false; r.P.git(2); v.seeking = false;
  assert.ok(v.cagri.size > 1, 'iptal yok: eski geri çağırmalar tarayıcıda kayıtlı kalır');
  const once = r.cizim();
  r.kare(v, 2.5);
  assert.equal(r.cizim() - once, 1, 'yalnız güncel zincir çizer');
  assert.equal(v.cagri.size, 1, 'yalnız güncel zincir yeniden kaydolur');
  assert.equal(r.P.t(), 2.5);
});

test('oynatıcı (vm): aynı videodan sırası değişmiş klipler ([5-10] → [0-5]) iki yuvada; eski yuvanın karesi yeni klibi atlatmaz', async () => {
  for (const iptal of [true, false]) {
    const r = oynatVm({ iptal });
    const L = [VK(1, 5, 10), VK(1, 0, 5)];
    const v = await hazirla(r, L, 1);
    // E6c H9: aynı kaynağın ikinci parçası öbür yuvaya yüklenir ve bas'ına (0) önceden konumlanır
    assert.equal(r.videolar.length, 2, 'aynı kaynak, iki parça: iki yuva');
    const v2 = r.videolar.find((x) => x !== v);
    assert.equal(v2.src, 'https://x/varlik:1');
    r.ates(v2, 'loadeddata');
    assert.equal(v2.currentTime, 0);
    r.P.oynat(); r.P.durdur(); r.P.oynat(); // eski hata: burada iki zincir oluşuyordu
    v.seeking = false;
    r.kare(v, 7);
    assert.equal(r.P.t(), 2);
    // 1. klibin sonu: sonraki() 2. klibe geçer; 2. yuva zaten 0'da: arama yok, yalnız hangi yuvanın çizildiği değişir
    const once2 = v2.aramaSay || 0;
    r.kare(v, 10);
    assert.equal(r.P.oynuyorMu(), true, 'iptal=' + iptal + ': oynatma sürüyor');
    assert.equal(r.P.t(), 5, '2. klibin başında');
    assert.ok(!r.olaylar.some(([t]) => t === 'bitti'), 'bitti olayı yok');
    assert.equal(v2.currentTime, 0, '2. klip kaynağın 0. saniyesinde');
    assert.equal((v2.aramaSay || 0) - once2, 0, 'geçişte arama yok (önceden konumlu)');
    assert.equal(v2.paused, false, '2. yuva oynuyor');
    assert.equal(v.paused, true, '1. yuva durdu');
    // eski yuvadan gelen kare (10) yeni klibe uygulanmaz
    r.kare(v, 10);
    assert.equal(r.P.t(), 5, 'eski yuvanın karesi adım saymaz');
    assert.equal(v2.cagri.size, 1, 'yeni yuvada tek zincir');
    r.kare(v2, 1);
    assert.equal(r.P.t(), 6);
    r.kare(v2, 5);
    assert.ok(r.olaylar.some(([t]) => t === 'bitti'), 'gerçek sonda bitti');
    assert.equal(v2.cagri.size, 0, 'bitince zincir kalmaz');
  }
});

test('oynatıcı (vm, E6c H9): bölünmüş klipte sıradaki parça öbür yuvada bas\'a önceden aranır (seeked); geçişte arama yok, en çok 2 <video>', async () => {
  const r = oynatVm();
  const L = [VK(1, 0, 4), VK(1, 4, 8), VK(1, 8, 12)];
  const v = await hazirla(r, L, 1);
  const v2 = r.videolar.find((x) => x !== v);
  assert.ok(v2, 'ikinci yuva');
  r.ates(v2, 'loadeddata');
  assert.equal(v2.currentTime, 4, 'yüklenince bas=4\'e aranır');
  assert.equal(v2.seeking, true);
  r.ates(v2, 'seeked'); v2.seeking = false;
  r.P.oynat(); v.seeking = false;
  r.kare(v, 2);
  assert.equal(r.P.t(), 2);
  const a2 = v2.aramaSay;
  r.kare(v, 4);
  assert.equal(r.P.t(), 4, '2. parçaya geçti');
  assert.equal(v2.aramaSay, a2, 'geçişte 2. yuvada arama yok');
  assert.equal(v2.paused, false);
  // boşalan 1. yuva (aynı kaynak) yeniden yüklenmeden 3. parçanın bas'ına (8) sarılır
  assert.equal(r.videolar.length, 2, 'en çok 2 <video>');
  assert.equal(v.src, 'https://x/varlik:1', '1. yuva src korunur (yeniden yükleme yok)');
  assert.equal(v.currentTime, 8, '1. yuva 3. parçanın bas\'ına önceden arandı');
  assert.equal(v.paused, true);
  v.seeking = false;
  const a1 = v.aramaSay;
  r.kare(v2, 8);
  assert.equal(r.P.t(), 8, '3. parçaya geçti');
  assert.equal(v.aramaSay, a1, 'geçişte 1. yuvada arama yok');
  assert.equal(v.paused, false);
  r.P.yokEt();
});

test('oynatıcı (vm): imzalı URL oynatma sırasında dolarsa yeni URL yüklenince oynatma sürer (play yeniden çağrılır, donmaz)', async () => {
  const yenilenen = [];
  const r = oynatVm({ yenile: (k) => { yenilenen.push(k); return 'https://x/varlik:1?yeni'; } });
  const v = await hazirla(r, [VK(1, 0, 8)], 1);
  r.P.oynat();
  await bekleMikro();
  assert.equal(v.oynatSay, 1);
  v.seeking = false; v._t = 3; r.kare(v, 3);
  assert.equal(r.P.t(), 3);
  v.paused = true; v.error = { code: 2 }; // Range isteği 403 → error, tarayıcı duraklatır
  r.ates(v, 'error');
  await bekleMikro();
  assert.deepEqual(yenilenen, ['varlik:1']);
  assert.equal(v.src, 'https://x/varlik:1?yeni');
  v.error = null;
  r.ates(v, 'loadeddata');
  assert.equal(v.currentTime, 3, 'konum korunur');
  assert.equal(v.oynatSay, 2, 'loadeddata oynatırken play() çağırır');
  assert.equal(v.paused, false);
  assert.equal(r.P.oynuyorMu(), true);
  assert.equal(v.cagri.size, 1, 'kare zinciri yeniden kuruldu (tek)');
  v.seeking = false;
  r.kare(v, 3.5);
  assert.equal(r.P.t(), 3.5, 'önizleme ilerliyor');
  // duraklatılmışken gelen loadeddata play çağırmaz
  r.P.durdur();
  r.ates(v, 'loadeddata');
  assert.equal(v.oynatSay, 2);
});

test('oynatıcı (vm): otomatik oynatma reddi (NotAllowedError) yuvayı sessize alır, Oynat sesi geri açar; AbortError sessize almaz', async () => {
  let ret = { name: 'NotAllowedError' };
  const r = oynatVm({ playSonuc: (v) => (v.oynatSay === 1 ? ret : null) });
  const v = await hazirla(r, [VK(1, 0, 8), VK(2, 0, 3)], 1);
  r.P.oynat();
  await bekleMikro();
  assert.equal(v.muted, true, 'red → sessiz + yeniden play');
  assert.equal(v.oynatSay, 2);
  r.P.durdur();
  r.P.oynat();
  assert.equal(v.muted, false, 'Oynat (kullanıcı hareketi) sesi açar');
  r.P.durdur();
  // AbortError (yükleme play'i kesti): sessize almaz
  const r2 = oynatVm({ playSonuc: (x) => (x.oynatSay === 1 ? { name: 'AbortError' } : null) });
  const v2 = await hazirla(r2, [VK(1, 0, 8)], 1);
  r2.P.oynat();
  await bekleMikro();
  assert.equal(v2.muted, false);
  assert.equal(v2.oynatSay, 1, 'AbortError sonrası play loadeddata\'ya kalır');
  ret = null;
});

test('silSonuc: 200 → "Proje silindi" (ok); 404 → proje bulunamadı (uyari); diğerleri null — ekran okuyucu duyurusu görünür bildirimle aynı', () => {
  assert.deepEqual(E.silSonuc({ _s: 200 }, 'tr'), { metin: E.M.tr.sil_ok, tur: 'ok' });
  assert.deepEqual(E.silSonuc({ _s: 404 }, 'tr'), { metin: E.M.tr.proje_yok, tur: 'uyari' });
  assert.deepEqual(E.silSonuc({ _s: 404 }, 'en'), { metin: E.M.en.proje_yok, tur: 'uyari' });
  assert.equal(E.silSonuc({ _s: 500 }, 'tr'), null);
  assert.equal(E.silSonuc(null, 'tr'), null);
  const kod = kodYalin(ED_SRC);
  assert.ok(kod.includes('a.bildir(ss.metin,ss.tur);duyur(ss.metin)'), 'duyuru silSonuc metniyle');
  assert.ok(!kod.includes("duyur(T('sil_ok'))"), 'koşulsuz "silindi" duyurusu yok');
});

test('kaydedilmemiş değişiklik: projeAc kirliyken onay sorar (409 Yeniden yükle dahil); onay metni değişikliklerin kaybolacağını söyler', () => {
  const kod = kodYalin(ED_SRC);
  assert.match(kod, /function projeAc\(id,b,onayli\)\{\s*if\(!onayli&&S\.proje&&kirliMi\(\)&&terkDlg\)\{terkSor\('yeniden',b,function\(\)\{projeAc\(id,b,true\)\},function\(\)\{if\(bekleyen&&bekleyen\.id===id\)bekleyenDusur\(\)\}\);return\}/);
  assert.match(kod, /terkSor\('cik',/, 'Geri düğmesi de aynı kutuyu kullanır');
  for (const dil of ['tr', 'en']) {
    assert.ok(E.M[dil].terk_yeniden && E.M[dil].terk_yeniden_evet, dil);
  }
  assert.match(E.M.tr.terk_yeniden, /kaybolur/);
  assert.match(E.M.en.terk_yeniden, /lost/);
  // 409 şeridindeki Yeniden yükle projeAc'tan geçer (koruma devrede), doğrudan yüklemez
  const yb = kes(kod, "yenidenB.addEventListener('click'");
  assert.ok(/projeAc\(/.test(yb), 'Yeniden yükle projeAc ile');
});

/* ---- S fazı: kilit durumu işaretlemesi ---- */
for (const [dil, H] of Object.entries(SAYFA)) {
  test(`sayfa ${dil} S fazı: #ed-kilit gizli başlar, "Pro" rozeti + yükseltme bağlantısı (data-ck-yukselt)`, () => {
    const en = dil === 'en';
    assert.ok(H.includes('<div class="sheet ed-kapali" id="ed-kilit" role="status" hidden>'));
    assert.ok(H.includes(en ? 'Available on Pro' : 'Pro’da var'));
    assert.ok(H.includes(`<a class="ck-yukselt__bag" href="${en ? '/en/pricing#pl-pro' : '/fiyatlar#pl-pro'}" data-ck-yukselt>`));
    assert.ok(H.indexOf('id="ed-kilit"') < H.indexOf('id="ed-kok"'));
  });
  // puan turu 2 (#5): kilit kartındaki yükseltme bağlantısı fiyatı taşır; fiyat sayfasındaki Pro aylık tutarıyla aynı (studyo-fiyat-uyum kalıbı)
  test(`sayfa ${dil}: kilit kartı yükseltme bağlantısı Pro fiyatını fiyat sayfasıyla aynı gösterir (KDV dahil)`, () => {
    const en = dil === 'en';
    const F = oku(en ? 'en/pricing.html' : 'fiyatlar.html');
    const i = F.indexOf('id="pl-pro"');
    assert.ok(i > 0);
    const tutar = /<p class="pl-tutar" data-donem="ay"><strong>([^<]+)<\/strong>/.exec(F.slice(i))[1].trim();
    const m = /<a class="ck-yukselt__bag"[^>]*>([^<]+)<\/a>/.exec(H);
    assert.ok(m);
    assert.equal(m[1], en ? `Upgrade to Pro · ${tutar}/mo, VAT included` : `Pro’ya geç · ${tutar}/ay, KDV dahil`);
  });
}
