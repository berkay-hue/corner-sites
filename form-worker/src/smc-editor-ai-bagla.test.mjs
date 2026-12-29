// SMC Editör E3+E4 bağlama (istemci): editor-ai-panel.js editöre bağlanır (assets/editor.js f10, editor.html + en/editor.html).
// - Betik sırası + ?v (TR/EN): editor-ses → editor-sinyal → editor-ai → editor-ai-panel → editor.js; editor-ai-panel.css f1.
// - Bayrak kapalı / ÖRNEK: AI paneli kurulmaz, rozet yok, istek yok (DOM ve davranış E2 ile aynı).
// - Proje değişince AI.yokEt + yeniden kur; kaydet: kaydetOncesi PUT'tan ÖNCE, kaydedildi başarılı PUT'tan SONRA.
// - AI isteği: /app/editor/:id/ai yalnız aiIstekKur'dan (sinyal + 90 sn); öbür bütün yollar a.istek'e (12 sn) 3 argümanla, değişmeden.
//   Testte GERÇEK istek yok: sahte fetch + sahte zamanlayıcı + sahte AbortController.
// - E2 alanları (muzik, seslendirme, altyazi, logo üst düzey; klipte ses/gecis) AI birleştirmede korunur.
// - 409: başka proje açıldıysa panelin yerel yazımı {_s:409} ile reddedilir; panel bunu çakışma sayar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const yol = (p) => fileURLToPath(new URL(p, kok));
const oku = (p) => readFileSync(yol(p), 'utf8');
const req = createRequire(import.meta.url);
const E = req(yol('assets/editor.js'));
const C = req(yol('assets/editor-cizelge.js'));
const A = req(yol('assets/editor-ai.js'));
const PN = req(yol('assets/editor-ai-panel.js'));
const ED_SRC = oku('assets/editor.js');
const HESAP_SRC = oku('assets/smc-hesap.js');
const kopya = (v) => JSON.parse(JSON.stringify(v));
const duz = (v) => JSON.parse(JSON.stringify(v)); // vm alanından gelen nesneler (başka realm) için

/* işlev gövdesi: "function ad(" ile başlayıp süslü parantez dengesiyle biten kaynak (dizgeler içinde { } yok sayılmaz; bu işlevlerde yok) */
function islev(src, ad) {
  const i = src.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad + ' bulunamadı');
  let j = src.indexOf('{', i), n = 0;
  for (; j < src.length; j++) {
    if (src[j] === '{') n++;
    else if (src[j] === '}' && --n === 0) return src.slice(i, j + 1);
  }
  throw new Error(ad + ' kapanmadı');
}

// ───────────────────────── sayfalar: betik sırası + ?v ─────────────────────────

const SIRA = ['editor-cizelge.js', 'editor-iz.js', 'editor-oynat.js', 'editor-disa.js', 'editor-disa-pencere.js', 'editor-ses.js', 'editor-sinyal.js', 'editor-ai.js', 'editor-ai-panel.js', 'editor-kayit.js', 'editor-liste.js', 'editor.js'];
const V = { 'editor-sinyal.js': 'f1', 'editor-ai.js': 'f3', 'editor-ai-panel.js': 'f12', 'editor.js': 'f48', 'editor-ses.js': 'f12', 'editor-cizelge.js': 'f7', 'editor-iz.js': 'f3', 'editor-disa-pencere.js': 'f13', 'editor-kayit.js': 'f4', 'editor-liste.js': 'f3' };

for (const [sayfa, dil] of [['editor.html', 'tr'], ['en/editor.html', 'en']]) {
  test(`${sayfa}: AI betikleri doğru sırada, defer, ?v doğru; editor-ai-panel.css?v=f5 editor.css'ten sonra; satır içi betik yok`, () => {
    const h = oku(sayfa);
    assert.ok(new RegExp('<html[^>]*lang="' + dil + '"').test(h), 'lang ' + dil);
    const betik = [...h.matchAll(/<script\b([^>]*)><\/script>/g)].map((m) => m[1]);
    const ed = betik.map((a) => (a.match(/src="\/assets\/(editor[\w-]*\.js)\?v=(\w+)"/) || [])).filter((m) => m[1]);
    assert.deepEqual(ed.map((m) => m[1]), SIRA, 'editör betik sırası');
    for (const m of ed) if (V[m[1]]) assert.equal(m[2], V[m[1]], m[1] + ' ?v');
    for (const a of betik.filter((x) => /src="\/assets\/editor/.test(x))) assert.ok(/\bdefer\b/.test(a), 'defer: ' + a);
    for (const a of betik) assert.ok(/\bsrc="/.test(a), 'satır içi betik yok');
    // smc-hesap.js: ?v f32, tek kez, editör betiklerinden sonra (defer sırası korunur)
    const hesap = h.indexOf('/assets/smc-hesap.js?v=f117'), edi = h.indexOf('/assets/editor.js?v=f48');
    assert.ok(edi > 0 && hesap > edi, 'smc-hesap f32 editor.js ardından');
    assert.equal(h.split('/assets/smc-hesap.js').length - 1, 1);
    // CSS: editor.css f16 sonra editor-ai-panel.css f4 (her biri bir kez)
    const css = [...h.matchAll(/<link rel="stylesheet" href="\/assets\/([\w-]+\.css)\?v=(\w+)">/g)].map((m) => m[1] + '@' + m[2]);
    const i1 = css.indexOf('editor.css@f29'), i2 = css.indexOf('editor-ai-panel.css@f5');
    assert.ok(i1 >= 0 && i2 === i1 + 1, 'editor-ai-panel.css editor.css ardından: ' + css.join(','));
    assert.equal(h.split('editor-ai-panel.css').length - 1, 1);
    assert.ok(!/\sstyle=|\son[a-z]+=/i.test(h), 'satır içi stil/olay yok');
  });
}

test('modül başlıkları sayfadaki ?v ile aynı (editor.js f15, editor-ai-panel.js f7, öteki AI modülleri f1)', () => {
  assert.ok(ED_SRC.startsWith('/* editor.js?v=f48'));
  for (const f of ['editor-sinyal.js', 'editor-ai.js']) assert.ok(oku('assets/' + f).startsWith('/* ' + f + '?v=' + V[f]), f);
  assert.ok(oku('assets/editor-ai-panel.js').startsWith('/* editor-ai-panel.js?v=f12'), 'editor-ai-panel.js');
  assert.ok(oku('assets/editor-ai-panel.css').startsWith('/* editor-ai-panel.css?v=f5'));
});

// ───────────────────────── bayrak kapalı / ÖRNEK → E2 ile aynı ─────────────────────────

function sahteDugum(tag) {
  return { tag, children: [], parentNode: null, className: '', textContent: '', attr: {}, hidden: false,
    setAttribute(k, v) { this.attr[k] = String(v); },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); return c; },
    addEventListener() {} };
}
function bayrakVm(hak, ornek) {
  const kokEl = sahteDugum('div'), kapali = { hidden: true }, cizilen = [], istek = [], aiKur = [];
  const d = { getElementById: (id) => (id === 'ed-kok' ? kokEl : id === 'ed-kapali' ? kapali : null),
    addEventListener() {}, removeEventListener() {}, createElement: (t) => { const e = sahteDugum(t); cizilen.push(e); return e; } };
  const win = { document: d, smcHak: hak, location: { search: '?proje=7', pathname: '/editor', hash: '' },
    smcEditorAIPanel: { kur: (...x) => { aiKur.push(x); return null; } }, fetch: () => { throw new Error('fetch çağrıldı'); } };
  win.window = win;
  vm.runInNewContext(ED_SRC, { window: win, setTimeout: () => 0, clearTimeout: () => {} });
  win.smcEditorBasla({ istek: (...x) => { istek.push(x); return new Promise(() => {}); }, bildir() {}, genelHata() {},
    mesgul: () => () => {}, bosMu: () => false, dlgAc() {}, ORNEK: ornek, dil: 'tr', kullanici: null });
  return { kokEl, kapali, cizilen, istek, aiKur };
}

test('bayrak kapalı (vm): AI paneli kurulmaz, istek yok, DOM çizilmez — E2 davranışıyla aynı', () => {
  for (const ornek of [false, true]) {
    const r = bayrakVm({ editor: { acik: false } }, ornek);
    assert.equal(r.aiKur.length, 0, 'smcEditorAIPanel.kur çağrılmadı');
    assert.equal(r.istek.length, 0);
    if (!ornek) {
      assert.equal(r.kapali.hidden, false, 'boş durum görünür');
      assert.equal(r.cizilen.length, 0, 'DOM çizilmez');
    }
  }
});

test('bayrak kapalı / ÖRNEK (kaynak): AI yalnız !ORNEK dalında kurulur; bütün AI çağrıları AI varken; AI başka yerde atanmaz', () => {
  const pg = islev(ED_SRC, 'projeGoster');
  assert.ok(pg.includes("if(!ORNEK&&kok.smcEditorAIPanel&&typeof kok.smcEditorAIPanel.kur==='function'){"), 'mount koşulu');
  assert.ok(pg.includes('AI=aiKur(aiK,p);') && pg.includes('if(!AI)bol.removeChild(aiK);'), 'kur başarısızsa kap kalkar');
  // AI= atamaları: bildirim (null), mount ve oynaticiKapat (null)
  const atama = [...ED_SRC.matchAll(/\bAI=(?!=)([A-Za-z]+)/g)].map((m) => m[1]);
  assert.deepEqual(atama, ['null', 'null', 'aiKur'], 'AI yalnız mount’ta dolar');
  // smcEditorAIPanel.kur tek yerde (aiKur içinde)
  assert.equal(ED_SRC.split('smcEditorAIPanel.kur(').length - 1, 1);
  // AI.x çağrılarının hepsi AI denetimi arkasında
  for (const s of ['AI.rozet(x,\'klip\',i)', 'AI.rozet(x,\'metin\',i)', 'AI.kaydetOncesi(', 'AI.kaydedildi()', 'AI.guncelle()']) {
    const i = ED_SRC.indexOf(s);
    assert.ok(i > 0, s);
    const satir = ED_SRC.slice(ED_SRC.lastIndexOf('\n', i), i);
    assert.ok(/if\(AI(&&!aiYaziyor)?\)/.test(satir), 'AI denetimi: ' + s);
  }
  // E6a: AI paneli yokken elle değişiklikler yerel yığına (YY) gider; AI.adim yine yalnız AI varken
  const ad = islev(ED_SRC, 'aiAdim');
  assert.ok(ad.startsWith('function aiAdim(anahtar){\n      if(aiYaziyor||!S.proje)return;'));
  assert.ok(ad.indexOf('if(!AI){yerelKaydet(YY,S.proje.json,anahtar,t);return}') < ad.indexOf('AI.adim('));
  assert.ok(islev(ED_SRC, 'metinRozetYenile').includes('if(!AI||!U.metinUl)return;'));
  assert.ok(islev(ED_SRC, 'aiUrlIsit').includes('if(!AI||ORNEK)return;'));
  // ÖRNEK kaydetmez (AI kaydetOncesi'ne hiç ulaşılmaz)
  const kd = islev(ED_SRC, 'kaydet');
  const orn = kd.indexOf("if(ORNEK){a.bildir(T('ornek'),'bilgi');return son({durum:'ornek'})}");
  assert.ok(orn > 0 && orn < kd.indexOf('AI.kaydetOncesi('));
});

// ───────────────────────── proje değişince kur / yokEt ─────────────────────────

test('proje değişince: oynaticiKapat AI.yokEt + AI=null; projeKur önce kapatır sonra çizer; listeye dönüş de kapatır', () => {
  const ok = islev(ED_SRC, 'oynaticiKapat');
  assert.ok(ok.includes('if(AI){AI.yokEt();AI=null}'), 'yokEt + null');
  assert.ok(ok.includes('aiUrl.clear();') && ok.includes('aiSon={a:null,t:0}'), 'imzalı URL önbelleği ve adım birleştirme sıfırlanır');
  const pk = islev(ED_SRC, 'projeKur');
  assert.ok(pk.indexOf('oynaticiKapat();') >= 0 && pk.indexOf('oynaticiKapat();') < pk.indexOf('projeGoster();'), 'önce yokEt sonra kur');
  // listeye dönüş yolu (S.proje=null) da oynaticiKapat çağırır
  assert.ok(/oynaticiKapat\(\);S\.proje=null;/.test(ED_SRC));
  // aiYaz kapanışı: projeYaz eski projeye bağlı (p) → proje değişince 409
  assert.ok(islev(ED_SRC, 'aiKur').includes('projeYaz:function(yeni,sec){return aiYaz(p,yeni,sec)}'));
});

test('editör bağlantıları: guncelle her değişiklikte (aiYaziyor değilken), adim jsonKur/metinKur öncesi, rozetler çizelge + metinlerde', () => {
  assert.ok(ED_SRC.includes("if(AI&&!aiYaziyor){aiKalsin=kalsin;try{AI.guncelle()}finally{aiKalsin=undefined}if(kalsin==='metin')metinRozetYenile()}"));
  assert.ok(islev(ED_SRC, 'jsonKur').startsWith('function jsonKur(ek,anahtar){aiAdim(anahtar);S.proje.json=kopya'), 'adım değişiklikten önce');
  assert.ok(islev(ED_SRC, 'metinKur').includes("aiAdim(kalsin==='metin'?'metin':null);"));
  assert.ok(ED_SRC.includes("if(AI){li.appendChild(AI.rozet(x,'klip',i));if(x.ai&&x.ai.gecis)li.appendChild(AI.rozet(x,'gecis',i))}"));
  // metin rozeti silme düğmesinden önce (silB son çocuk kalır)
  const mc = ED_SRC.indexOf("if(AI)bas.appendChild(AI.rozet(x,'metin',i));"), sil = ED_SRC.indexOf('bas.appendChild(silB)', mc);
  assert.ok(mc > 0 && sil > mc, 'rozet silB öncesinde');
  // panelin geçmiş uçları "kip" taşımaz: editor.js kip alanına bakmaz (GET /gecmis sözleşmesi)
  assert.ok(!/gecmis[^\n]*\.kip\b/.test(ED_SRC));
});

// ───────────────────────── AI isteği sarmalayıcısı ─────────────────────────

class SahteSinyal {
  constructor() { this.aborted = false; this.d = []; }
  addEventListener(t, f) { if (t === 'abort') this.d.push(f); }
  removeEventListener(t, f) { this.d = this.d.filter((g) => g !== f); }
}
class SahteAC {
  constructor() { this.signal = new SahteSinyal(); }
  abort() { if (this.signal.aborted) return; this.signal.aborted = true; for (const f of [...this.signal.d]) f(); }
}
function sahteOrtam(yanit) {
  const cagri = [], ist = [], zaman = [], temiz = [];
  const o = {
    api: 'https://api.ornek',
    jeton: () => 'J'.repeat(43),
    istek: (...x) => { ist.push(x); return Promise.resolve({ _s: 200, ok: true }); },
    setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; },
    clearTimeout: (z) => temiz.push(z),
    AbortController: SahteAC,
    fetch: (u, i) => {
      cagri.push([u, i]);
      if (typeof yanit === 'function') return yanit(u, i);
      return new Promise((ok, red) => {
        i.signal.addEventListener('abort', () => red(new Error('AbortError')));
      });
    },
  };
  return { o, cagri, ist, zaman, temiz };
}
const yanitOk = (durum, govde) => () => Promise.resolve({ status: durum, text: () => Promise.resolve(JSON.stringify(govde)) });

test('aiIstekKur: AI dışı yollar a.istek\'e 3 argümanla, değişmeden gider (sinyal/zaman eklenmez); fetch çağrılmaz', async () => {
  const s = sahteOrtam();
  const ai = E.aiIstekKur(s.o);
  for (const [y, m, g] of [['/app/editor/7', 'GET'], ['/app/editor/7', 'PUT', { json: {} }], ['/app/editor/7/gecmis', 'GET'],
    ['/gen/quota', 'GET'], ['/app/editor/7/ai/x', 'POST', {}], ['/app/editor/abc/ai', 'POST', {}], ['/app/editor/7/ai?x=1', 'POST', {}]]) {
    const r = await ai(y, m, g, { signal: new SahteSinyal() });
    assert.deepEqual(r, { _s: 200, ok: true });
    const son = s.ist[s.ist.length - 1];
    assert.equal(son.length, 3, y + ': tam 3 argüman');
    assert.deepEqual(son, [y, m, g]);
  }
  assert.equal(s.cagri.length, 0, 'fetch yok');
  assert.equal(s.zaman.length, 0, 'zamanlayıcı yok');
});

test('aiIstekKur: /app/editor/:id/ai kendi fetch\'i — sinyal geçer, 90 sn (≥ 75 sn) zaman aşımı, aynı başlıklar, {_s} biçimi', async () => {
  assert.equal(E.AI_ZAMAN, 90000);
  assert.ok(E.AI_ZAMAN >= 75000);
  const s = sahteOrtam(yanitOk(200, { ok: true, kurgu: { klipler: [] } }));
  const dis = new SahteSinyal();
  const r = await E.aiIstekKur(s.o)('/app/editor/7/ai', 'POST', { kip: 'kurgu', surum: 3 }, { signal: dis });
  assert.equal(s.ist.length, 0, 'a.istek kullanılmadı');
  assert.equal(s.cagri.length, 1);
  const [u, i] = s.cagri[0];
  assert.equal(u, 'https://api.ornek/app/editor/7/ai');
  assert.equal(i.method, 'POST');
  assert.equal(i.credentials, 'omit'); assert.equal(i.cache, 'no-store'); assert.equal(i.mode, 'cors');
  assert.deepEqual(i.headers, { Accept: 'application/json', Authorization: 'Bearer ' + 'J'.repeat(43), 'Content-Type': 'application/json' });
  assert.equal(i.body, JSON.stringify({ kip: 'kurgu', surum: 3 }));
  assert.ok(i.signal instanceof SahteSinyal, 'fetch iç sinyali alır');
  assert.equal(s.zaman.length, 1); assert.equal(s.zaman[0].ms, 90000);
  assert.deepEqual(r, { ok: true, kurgu: { klipler: [] }, _s: 200 });
  assert.deepEqual(s.temiz, [1], 'zamanlayıcı temizlendi');
  assert.equal(dis.d.length, 0, 'dış sinyal dinleyicisi kaldırıldı');
  // sunucu hata kodu da {_s} ile döner (panel 409'u çakışma sayar)
  const s2 = sahteOrtam(yanitOk(409, { error: 'surum' }));
  const r2 = await E.aiIstekKur(s2.o)('/app/editor/7/ai', 'POST', {}, {});
  assert.deepEqual(r2, { error: 'surum', _s: 409 });
  assert.equal(PN.cakismaMi(r2), true);
  // jeton yoksa Authorization gönderilmez
  const s3 = sahteOrtam(yanitOk(401, { error: 'auth' }));
  s3.o.jeton = () => null;
  await E.aiIstekKur(s3.o)('/app/editor/7/ai', 'POST', {}, {});
  assert.equal(s3.cagri[0][1].headers.Authorization, undefined);
});

test('aiIstekKur: süre dolunca {error:"zaman",_s:0}; dış iptal → reject; önceden iptal → fetch yok; ağ hatası → network', async () => {
  // süre doldu
  const s = sahteOrtam();
  const p = E.aiIstekKur(s.o)('/app/editor/7/ai', 'POST', {}, { signal: new SahteSinyal() });
  s.zaman[0].f();
  assert.deepEqual(await p, { error: 'zaman', _s: 0 });
  assert.equal(A.hataMetin({ error: 'zaman', _s: 0 }, 'tr'), A.M.tr.zaman);
  assert.equal(A.hataMetin({ error: 'zaman', _s: 0 }, 'en'), A.M.en.zaman);
  // dışarıdan iptal (panel İptal / yokEt)
  const s2 = sahteOrtam();
  const ac = new SahteAC();
  const p2 = E.aiIstekKur(s2.o)('/app/editor/7/ai', 'POST', {}, { signal: ac.signal });
  ac.abort();
  await assert.rejects(p2);
  assert.equal(s2.cagri[0][1].signal.aborted, true, 'iç fetch de durdu');
  assert.deepEqual(s2.temiz, [1]);
  // önceden iptal edilmiş sinyal
  const s3 = sahteOrtam();
  const ac3 = new SahteAC(); ac3.abort();
  await assert.rejects(E.aiIstekKur(s3.o)('/app/editor/7/ai', 'POST', {}, { signal: ac3.signal }));
  assert.equal(s3.cagri.length, 0);
  // ağ hatası
  const s4 = sahteOrtam(() => Promise.reject(new TypeError('Failed to fetch')));
  assert.deepEqual(await E.aiIstekKur(s4.o)('/app/editor/7/ai', 'POST', {}, {}), { error: 'network', _s: 0 });
  // fetch eşzamanlı fırlatırsa da network
  const s5 = sahteOrtam(() => { throw new Error('x'); });
  assert.deepEqual(await E.aiIstekKur(s5.o)('/app/editor/7/ai', 'POST', {}, {}), { error: 'network', _s: 0 });
});

test('a.istek değişmedi: smc-hesap.js istek() varsayılan 12 sn, üç parametreli çağrı aynı (rrux1: isteğe bağlı 4. sec); editor.js AI isteğini panele aiIstek ile verir', () => {
  assert.ok(HESAP_SRC.startsWith('/* smc-hesap.js') || HESAP_SRC.includes('smc-hesap'), 'smc-hesap.js okunur');
  assert.ok(HESAP_SRC.includes('function istek(yolu,yontem,govde,sec){'));
  assert.ok(HESAP_SRC.includes("var ms=sec&&typeof sec.sure==='number'&&isFinite(sec.sure)&&sec.sure>0?sec.sure:12000;"), 'sec yoksa 12 sn');
  assert.ok(HESAP_SRC.includes('z=zaman(function(){ac.abort()},ms)'));
  assert.ok(ED_SRC.includes('var aiIstek=aiIstekKur({fetch:aiFetch(kok),api:apiTaban(d),jeton:function(){return jetonOku(kok)},istek:a.istek,'));
  assert.ok(islev(ED_SRC, 'aiKur').includes('istek:oturumSar(aiIstek,a.genelHata),'), 'panel isteği oturumSar ile sarılı (401 → genelHata)');
  // editor.js'in kendi istekleri a.istek ile kalır (AI dışında aiIstek kullanılmaz)
  assert.equal(ED_SRC.split('aiIstek').length - 1, 2 + (ED_SRC.split('aiIstekKur').length - 1), 'aiIstek yalnız tanım + panel');
});

test('jetonOku / apiTaban: smc-hesap ile aynı kaynak (sessionStorage → localStorage "smc-oturum", 43 karakter; meta api-base)', () => {
  const dep = (v) => ({ getItem: (k) => (k === 'smc-oturum' ? v : null) });
  const t = 'a'.repeat(43);
  assert.equal(E.jetonOku({ sessionStorage: dep(t), localStorage: dep('b'.repeat(43)) }), t);
  assert.equal(E.jetonOku({ sessionStorage: dep(null), localStorage: dep('b'.repeat(43)) }), 'b'.repeat(43));
  assert.equal(E.jetonOku({ sessionStorage: dep('kisa'), localStorage: dep(null) }), null);
  assert.equal(E.jetonOku({ get sessionStorage() { throw new Error('engelli'); }, localStorage: dep(t) }), t);
  assert.equal(E.jetonOku(null), null);
  const belge = (v) => ({ querySelector: (s) => (s === 'meta[name="api-base"]' && v != null ? { getAttribute: () => v } : null) });
  assert.equal(E.apiTaban(belge(' https://api.x/ ')), 'https://api.x');
  assert.equal(E.apiTaban(belge(null)), '');
  // smc-hesap.js ile aynı anahtar/doğrulama
  assert.ok(HESAP_SRC.includes("'smc-oturum'") && HESAP_SRC.includes('meta[name="api-base"]'));
});

// ───────────────────────── E2 alanları AI birleştirmede korunur ─────────────────────────

const E2_PROJE = () => ({
  surum: 1, oran: '9:16',
  klipler: [
    { kaynak: 'varlik:11', tur: 'video', bas: 0, bit: 4, ses: { duzey: 0.5 } },
    { kaynak: 'varlik:12', tur: 'video', bas: 0, bit: 4, gecis: 'soluk', ses: { sessiz: true } },
  ],
  metinler: [{ metin: 'Merhaba', konum: 'alt', bas: 0, sure: 2, ai: { id: 'm1' } }],
  muzik: { parca: 'lofi', duzey: 0.5, giris: 1, cikis: 2 },
  seslendirme: { metin: 'Selam', ses: 'ece' },
  altyazi: { acik: true, kip: 'oto', metin: '' },
  logo: { kaynak: 'varlik:40', konum: 'sag-ust', opaklik: 0.9 },
});
const OZET = [{ kaynak: 'varlik:11', sure: 10 }, { kaynak: 'varlik:12', sure: 8 }];

test('E2 alanları: A.uygula (kurgu + revize) muzik/seslendirme/altyazi/logo ve klipte ses/gecis korur', () => {
  const p = E2_PROJE();
  const k = A.uygula(p, { kurgu: { klipler: [{ kaynak: 'varlik:12', araliklar: [[1, 3]] }, { kaynak: 'varlik:11', araliklar: [[0, 2]] }],
    metinler: [{ t_bas: 0, t_bit: 1, metin: 'Yeni' }] } }, { kip: 'kurgu', ozet: OZET });
  assert.ok(!k.hata);
  for (const a of E.E2_ALAN) assert.deepEqual(k.proje[a], p[a], 'kurgu ' + a);
  assert.equal(k.proje.klipler[0].gecis, 'soluk'); assert.deepEqual(k.proje.klipler[0].ses, { sessiz: true });
  assert.deepEqual(k.proje.klipler[1].ses, { duzey: 0.5 });
  assert.equal(C.dogrula(k.proje), null);
  const r = A.uygula(k.proje, { kurgu: { klipler: [{ id: k.proje.klipler[1].ai.id, kaynak: 'varlik:11', araliklar: [[1, 3]] }] } },
    { kip: 'revize', ozet: OZET });
  assert.ok(!r.hata);
  for (const a of E.E2_ALAN) assert.deepEqual(r.proje[a], p[a], 'revize ' + a);
  assert.deepEqual(E.E2_ALAN, ['muzik', 'seslendirme', 'altyazi', 'logo']);
});

test('e2Koru: AI yanıtı E2 üst alanlarını düşürse de geri konur; AI alanları (klipler/metinler/ai) geri konmaz; girdi değişmez', () => {
  const eski = E2_PROJE(); eski.ai = { baslik: 'Eski' }; eski.ozel = { x: 1 };
  const once = kopya(eski);
  const yeni = { surum: 1, oran: '9:16', klipler: [{ kaynak: 'varlik:11', tur: 'video', bas: 0, bit: 2 }] };
  const yOnce = kopya(yeni);
  const r = E.e2Koru(eski, yeni);
  for (const a of E.E2_ALAN) assert.deepEqual(r[a], eski[a], a);
  assert.deepEqual(r.ozel, { x: 1 }, 'bilinmeyen üst alan da korunur');
  assert.equal(r.metinler, undefined, 'metinler AI alanı: yanıt düşürdüyse düşer');
  assert.equal(r.ai, undefined);
  assert.deepEqual(r.klipler, yeni.klipler);
  assert.deepEqual(eski, once); assert.deepEqual(yeni, yOnce);
  // yanıtta olan alan ezilmez; eksik yoksa aynı nesne döner
  const tam = { ...E2_PROJE(), muzik: { parca: 'yeni', duzey: 1, giris: 0, cikis: 0 } };
  const r2 = E.e2Koru(E2_PROJE(), tam);
  assert.equal(r2, tam); assert.equal(r2.muzik.parca, 'yeni');
  assert.equal(E.e2Koru(null, yeni), yeni);
});

/* aiYaz'ı kaynaktan çıkarıp sahte kapanışla çalıştırır (editor.js'in gerçek gövdesi) */
function aiYazVm() {
  const c = {
    S: { proje: null }, E2: { var: true }, aiYaziyor: false, aiKalsin: 'metin', aiSon: { a: 'x', t: 5 },
    e2Koru: E.e2Koru, projeJson: (Cz, j) => ({ ...j, klipler: [] }), C,
    e2Imza: (j) => JSON.stringify(E.E2_ALAN.map((k) => j && j[k])),
    e2Yenile: (p) => c.log.push(['e2Yenile', p.id]),
    degisti: (y, k) => c.log.push(['degisti', y, k, c.aiYaziyor]),
    aiVurguBitir: () => c.log.push(['vurguBitir']),
    log: [],
  };
  vm.runInNewContext(islev(ED_SRC, 'aiYaz') + ';this.aiYaz=aiYaz;', c);
  return c;
}

test('aiYaz (vm): ai_kurgu/ai_revize E2 alanlarını korur; E2 değişmediyse panel yeniden kurulmaz; geri al E2\'yi değiştirirse kurulur', () => {
  const c = aiYazVm();
  const p = { id: 7, json: E2_PROJE() };
  c.S.proje = p;
  const yanitProje = { surum: 1, oran: '9:16', klipler: [{ kaynak: 'varlik:11', tur: 'video', bas: 0, bit: 2 }] }; // E2 alanları düşmüş
  assert.equal(c.aiYaz(p, yanitProje, { neden: 'ai_kurgu' }), undefined);
  for (const a of E.E2_ALAN) assert.deepEqual(p.json[a], E2_PROJE()[a], 'ai_kurgu ' + a);
  assert.deepEqual(c.log, [['degisti', false, undefined, true]], 'E2 aynı → e2Yenile yok; yazım sürerken aiYaziyor');
  assert.equal(c.aiYaziyor, false); assert.deepEqual(duz(c.aiSon), { a: null, t: 0 });
  // geri al: E2 alanı farklı durum → E2 paneli yeniden kurulur (e2Koru uygulanmaz)
  c.log = [];
  const geri = { ...E2_PROJE(), muzik: undefined };
  delete geri.muzik;
  c.aiYaz(p, geri, { neden: 'geri' });
  assert.equal(p.json.muzik, undefined, 'geri al E2 durumunu aynen getirir');
  assert.deepEqual(c.log, [['vurguBitir'], ['e2Yenile', 7], ['degisti', false, undefined, true]], 'UX adım 4: geri al AI vurgusunu kaldırır');
  // elle (esitle/kaydetOncesi): E2 yeniden kurulmaz, kalsin korunur (metin düzenlenirken odak kalır)
  c.log = [];
  c.aiYaz(p, E2_PROJE(), { neden: 'elle' });
  assert.deepEqual(c.log, [['degisti', false, 'metin', true]]);
});

test('409 (vm): başka proje açıldıysa / geçersiz yazım {_s:409} döner, proje değişmez; panel bunu çakışma sayar', () => {
  const c = aiYazVm();
  const eski = { id: 7, json: E2_PROJE() }, yeni = { id: 8, json: E2_PROJE() };
  c.S.proje = yeni;
  const once = kopya(eski.json);
  const r = c.aiYaz(eski, { klipler: [] }, { neden: 'ai_kurgu' });
  assert.deepEqual(duz(r), { _s: 409 });
  assert.equal(PN.cakismaMi(r), true);
  assert.deepEqual(eski.json, once);
  assert.equal(c.log.length, 0, 'degisti çağrılmadı');
  c.S.proje = eski;
  assert.deepEqual(duz(c.aiYaz(eski, null, { neden: 'geri' })), { _s: 409 });
  // proje kapandıysa (liste) da 409
  c.S.proje = null;
  assert.deepEqual(duz(c.aiYaz(eski, E2_PROJE(), {})), { _s: 409 });
  // PUT 409 akışı değişmedi: çakışma bandı gösterilir, kaydedildi çağrılmaz
  const kd = islev(ED_SRC, 'kaydet');
  const cak = kd.indexOf("if(y.durum==='cakisma'){if(U.cakisma){U.cakisma.hidden=false;");
  assert.ok(cak > 0 && kd.indexOf('AI.kaydedildi()') < cak);
  assert.ok(!kd.slice(cak).includes('AI.'), '409 dalında AI çağrısı yok');
});

// ───────────────────────── kaydet: kaydetOncesi / kaydedildi sırası ─────────────────────────

test('kaydet: kaydetOncesi doğrulama ve PUT\'tan ÖNCE; kaydedildi yalnız başarılı PUT\'tan SONRA (kirliKur ardından)', () => {
  const kd = islev(ED_SRC, 'kaydet');
  const i = (s) => { const x = kd.indexOf(s); assert.ok(x >= 0, s); return x; };
  const once = i('if(AI){var kj=AI.kaydetOncesi(p.json);if(kj!==p.json)aiYaz(p,kj,{neden:\'elle\'})}');
  assert.ok(i('p.ad=ad;') < once, 'ad doğrulandıktan sonra');
  assert.ok(once < i('var h=C.dogrula(p.json);'), 'doğrulamadan önce');
  assert.ok(once < i('govde=kayitGovde(p)'), 'gövde kilitli json ile kurulur');
  assert.ok(i('govde=kayitGovde(p)') < i("a.istek('/app/editor/'+p.id,'PUT',govde)"));
  const ok = i("if(y.durum==='ok'){"), kirli = i('S.kaydedildi=true;kirliKur();'), sonra = i('if(AI)AI.kaydedildi();');
  assert.ok(ok < kirli && kirli < sonra, 'kaydedildi ok dalında kirliKur ardından');
  assert.ok(sonra < kd.indexOf('return;', ok), 'ok dalının içinde');
  assert.equal(kd.split('AI.kaydedildi(').length - 1, 1);
  // E10: eski projenin yanıtı yeni panele kaydedildi demez (editor-kayit'e 'eski' döner)
  assert.ok(i("if(S.proje!==p){bitir();return son({durum:'eski'})}") < ok, 'eski projenin yanıtı yeni panele kaydedildi demez');
});

test('kaydetOncesi sözleşmesi: panel elle değişen AI öğelerini kilitler, değişiklik yoksa aynı nesneyi döner (aiYaz yalnız değiştiyse)', () => {
  // gerçek panel modülünün sözleşme metni: kaydetOncesi(json) → json (aynı ya da kilitli kopya)
  const ps = oku('assets/editor-ai-panel.js');
  assert.ok(/kaydetOncesi\s*\(/.test(ps));
  assert.ok(ED_SRC.includes('if(kj!==p.json)aiYaz(p,kj,{neden:\'elle\'})'));
});

// ───────────────────────── TR / EN ─────────────────────────

test('TR/EN: panel editörün dilini alır; AI modülü ve panelde TR/EN anahtarları eşit; EN sayfa aynı betikler', () => {
  assert.ok(islev(ED_SRC, 'aiKur').includes('kur(kap,{dil:DIL,'));
  for (const [ad, M] of [['editor-ai.js', A.M], ['editor-ai-panel.js', PN.M], ['editor.js', E.M]]) {
    assert.deepEqual(Object.keys(M.tr).sort(), Object.keys(M.en).sort(), ad);
    for (const k of Object.keys(M.en)) assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(M.en[k]), ad + ' EN Türkçe harf: ' + k);
  }
  const tr = oku('editor.html'), en = oku('en/editor.html');
  const ad = (h) => [...h.matchAll(/src="\/assets\/([\w.-]+\?v=\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(ad(en), ad(tr), 'EN ve TR aynı betik/?v');
});

// ───────────────────────── inceleme düzeltmeleri: kredi bakiyesi, 401, geç imza ─────────────────────────

test('krediKalan: /gen/quota aivideo_kredi.kalan → tam sayı; alan yok / negatif / ağ hatası → null', () => {
  assert.equal(E.krediKalan({ _s: 200, aivideo_kredi: { kalan: 35 } }), 35);
  assert.equal(E.krediKalan({ _s: 200, aivideo_kredi: { kalan: 0 } }), 0);
  assert.equal(E.krediKalan({ _s: 200, aivideo_kredi: { kalan: 12.7 } }), 12);
  assert.equal(E.krediKalan({ aivideo_kredi: { kalan: 5 } }), 5, 'smcHak.son (_s yok)');
  for (const r of [null, undefined, 'x', {}, { _s: 200 }, { _s: 200, aivideo_kredi: null }, { _s: 200, aivideo_kredi: { kalan: -1 } },
    { _s: 200, aivideo_kredi: { kalan: '9' } }, { _s: 200, aivideo_kredi: { kalan: Infinity } }, { _s: 0, error: 'network', aivideo_kredi: { kalan: 9 } }]) {
    assert.equal(E.krediKalan(r), null, JSON.stringify(r));
  }
});

test('anonOku: smc-anon geçerliyse o; değilse crypto.randomUUID; o da yoksa \'\'; localStorage\'a ASLA yazmaz', () => {
  const U = '0f8fad5b-d9cb-469f-a165-70867728950e', U2 = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
  const yaz = [];
  const dep = (v) => ({ getItem: (k) => (k === 'smc-anon' ? v : null), setItem: (...x) => yaz.push(x), removeItem: (...x) => yaz.push(x) });
  assert.equal(E.anonOku({ localStorage: dep(U), crypto: { randomUUID: () => U2 } }), U);
  assert.equal(E.anonOku({ localStorage: dep('bozuk'), crypto: { randomUUID: () => U2 } }), U2);
  assert.equal(E.anonOku({ localStorage: dep(null), crypto: { randomUUID: () => U2 } }), U2);
  assert.equal(E.anonOku({ get localStorage() { throw new Error('engelli'); }, crypto: { randomUUID: () => U2 } }), U2);
  assert.equal(E.anonOku({ localStorage: dep(null) }), '');
  assert.equal(E.anonOku({ localStorage: dep(null), crypto: { randomUUID: () => 'kisa' } }), '');
  assert.equal(E.anonOku({ localStorage: dep(null), crypto: { randomUUID: () => { throw new Error('x'); } } }), '');
  assert.equal(E.anonOku(null), '');
  assert.equal(yaz.length, 0, 'setItem/removeItem çağrılmadı');
  assert.ok(!/smc-anon'[^\n]*setItem|setItem\('smc-anon'/.test(ED_SRC), 'editor.js smc-anon yazmaz');
});

test('oturumSar: 401 → genelHata (yanıt panele aynen döner); 200/0/402/409 → genelHata yok; 4. argüman (sinyal) geçer', async () => {
  const hata = [], cagri = [];
  const yanitlar = { a: { _s: 401, error: 'unauthorized' }, b: { _s: 200, ok: true }, c: { _s: 0, error: 'network' },
    d: { _s: 402, error: 'kredi' }, e: { _s: 409, error: 'surum' } };
  const ist = (y, m, g, s) => { cagri.push([y, m, g, s]); return Promise.resolve(yanitlar[y]); };
  const f = E.oturumSar(ist, (j) => hata.push(j));
  const sin = { aborted: false };
  assert.equal(await f('a', 'POST', { x: 1 }, { signal: sin }), yanitlar.a);
  assert.deepEqual(hata, [yanitlar.a]);
  assert.equal(cagri[0][3].signal, sin, 'sinyal aynen geçer');
  for (const k of ['b', 'c', 'd', 'e']) assert.equal(await f(k, 'GET'), yanitlar[k]);
  assert.equal(hata.length, 1, 'yalnız 401 genelHata');
  // genelHata fırlatsa da yanıt döner; genelHata yoksa da çalışır
  assert.equal(await E.oturumSar(ist, () => { throw new Error('x'); })('a'), yanitlar.a);
  assert.equal(await E.oturumSar(ist, null)('a'), yanitlar.a);
  // eşzamanlı (Promise olmayan) dönüş de sarılır
  assert.deepEqual(await E.oturumSar(() => ({ _s: 401 }), (j) => hata.push(j))('z'), { _s: 401 });
  assert.equal(hata.length, 2);
});

/* aiKrediYaz/aiKrediYenile/aiKrediIlk'i kaynaktan çıkarıp sahte kapanışla çalıştırır */
function krediVm(ornek, hak) {
  const istek = [];
  let coz = [];
  const c = {
    ORNEK: ornek, AI: {}, aiKrediSira: 0, aiYon: false, aiKrediEl: { hidden: true, textContent: '' },
    kok: { smcHak: hak, localStorage: { getItem: (k) => (k === 'smc-anon' ? '0f8fad5b-d9cb-469f-a165-70867728950e' : null) } },
    anonOku: E.anonOku, krediKalan: E.krediKalan, krediYon: E.krediYon,
    T: (k, v) => k + ':' + v.n,
    a: { istek: (...x) => { istek.push(x); return new Promise((ok) => coz.push(ok)); } },
  };
  vm.runInNewContext(['aiKrediYaz', 'aiKrediYenile', 'aiKrediIlk'].map((n) => islev(ED_SRC, n)).join('\n') +
    ';this.aiKrediYaz=aiKrediYaz;this.aiKrediYenile=aiKrediYenile;this.aiKrediIlk=aiKrediIlk;', c);
  return { c, istek, coz: () => coz };
}
const bekle = () => new Promise((r) => setImmediate(r));

test('krediYenile (vm): {bakiye} doğrudan yazılır; null → POST /gen/quota {anon}; yalnız en son okuma ve AI varken yazar; ÖRNEK no-op', async () => {
  const k = krediVm(false, { hazir: true, son: { aivideo_kredi: { kalan: 40 } } });
  k.c.aiKrediIlk();
  assert.deepEqual([k.c.aiKrediEl.hidden, k.c.aiKrediEl.textContent], [false, 'ai_kredi:40'], 'ilk değer smcHak.son');
  k.c.aiKrediYenile({ dusen: 10, bakiye: 30 });
  assert.deepEqual([k.c.aiKrediEl.hidden, k.c.aiKrediEl.textContent], [false, 'ai_kredi:30']);
  assert.equal(k.istek.length, 0, 'bakiye varken istek yok');
  // null → quota; iki okuma üst üste: yalnız ikincisi yazar
  k.c.aiKrediYenile(null);
  k.c.aiKrediYenile(null);
  assert.deepEqual(duz(k.istek), [['/gen/quota', 'POST', { anon: '0f8fad5b-d9cb-469f-a165-70867728950e' }], ['/gen/quota', 'POST', { anon: '0f8fad5b-d9cb-469f-a165-70867728950e' }]]);
  k.coz()[1]({ _s: 200, aivideo_kredi: { kalan: 25 } });
  await bekle();
  assert.equal(k.c.aiKrediEl.textContent, 'ai_kredi:25');
  k.coz()[0]({ _s: 200, aivideo_kredi: { kalan: 99 } });
  await bekle();
  assert.equal(k.c.aiKrediEl.textContent, 'ai_kredi:25', 'eski okuma yazmaz');
  // proje kapandı (AI null) → yazmaz; ağ hatası → dokunmaz
  k.c.aiKrediYenile(null); k.c.AI = null; k.coz()[2]({ _s: 200, aivideo_kredi: { kalan: 1 } }); await bekle();
  assert.equal(k.c.aiKrediEl.textContent, 'ai_kredi:25');
  k.c.AI = {}; k.c.aiKrediYenile(null); k.coz()[3]({ _s: 0, error: 'network' }); await bekle();
  assert.equal(k.c.aiKrediEl.textContent, 'ai_kredi:25');
  // geçersiz bakiye → satır gizlenir
  k.c.aiKrediYaz(-3);
  assert.deepEqual([k.c.aiKrediEl.hidden, k.c.aiKrediEl.textContent], [true, '']);
  // smcHak hazır değil → satır gizli kalır
  const h = krediVm(false, { hazir: false, son: null }); h.c.aiKrediIlk();
  assert.equal(h.c.aiKrediEl.hidden, true);
  // aiKrediEl yoksa (bayrak kapalı / kur başarısız) hiçbir şey yazmaz, fırlatmaz
  h.c.aiKrediEl = null; h.c.aiKrediYaz(5); h.c.aiKrediIlk();
  // ÖRNEK: istek yok
  const o = krediVm(true, null);
  o.c.aiKrediYenile(null); o.c.aiKrediYenile({ bakiye: 3 });
  assert.equal(o.istek.length, 0);
  assert.equal(o.c.aiKrediEl.textContent, '');
});

test('kredi bağlantısı (kaynak): panele krediYenile verilir; bakiye satırı yalnız AI kurulunca eklenir (bayrak kapalı DOM aynı); TR/EN metni', () => {
  assert.ok(islev(ED_SRC, 'aiKur').includes('krediYenile:aiKrediYenile,'));
  const pg = islev(ED_SRC, 'projeGoster');
  const kur = pg.indexOf('AI=aiKur(aiK,p);'), sat = pg.indexOf("aiKrediEl=el(kYuva?'span':'p',");
  assert.ok(kur > 0 && sat > kur, 'satır kurulumdan sonra');
  assert.ok(/if\(!AI\)bol\.removeChild\(aiK\);\s*else\{[^}]*var kYuva=aiK\.querySelector\('\.eap-kredi-yuva'\);\s*aiKrediEl=el\(/.test(pg), 'yalnız AI kurulduysa');
  // UX adım 4 (O11): bakiye Düzelt'in hemen üstündeki kredi satırına eklenir; yuva yoksa eskisi gibi panelin altına
  assert.ok(pg.includes("(kYuva||aiK).appendChild(aiKrediEl)"));
  assert.equal(ED_SRC.split("aiKrediEl=el(").length - 1, 1, 'satır tek yerde oluşur');
  assert.ok(/ai_kredi:'Kalan AI Video kredisi: \{n\}'/.test(ED_SRC) && /ai_kredi:'AI Video credits left: \{n\}'/.test(ED_SRC));
  assert.equal(E.M.tr.ai_kredi.includes('{n}') && E.M.en.ai_kredi.includes('{n}'), true);
  // panel sözleşmesi: krediYenile(r.yanit.kredi) başarıda, null eski/iptal ve kredi hatasında
  const PS = oku('assets/editor-ai-panel.js');
  assert.ok(PS.includes('krediYenile'), 'panel krediYenile çağırır');
});

test('geç imza (kaynak): proje değişince aiIsit sıfırlanır, aiNesil artar; imza sözleri yalnız aynı nesilde aiUrl\'e yazar', () => {
  const ok = islev(ED_SRC, 'oynaticiKapat');
  for (const s of ['aiUrl.clear();', 'aiIsit={};', 'aiNesil++;', 'aiKrediEl=null;', 'aiKrediSira++;']) assert.ok(ok.includes(s), s);
  const ui = islev(ED_SRC, 'aiUrlIsit');
  assert.ok(ui.includes('var n=aiNesil,is=aiIsit;is[k]=1;'));
  assert.ok(ui.includes('delete is[k];var u=r&&r.url;if(u&&n===aiNesil)aiUrl.set(k,u)'));
  assert.ok(islev(ED_SRC, 'aiYenile').includes('if(u&&n===aiNesil)aiUrl.set(k,u)'));
  assert.equal(ED_SRC.split('var aiIsit=').length - 1, 0, 'aiIsit kapanış başında tek tanım (var aiNesil=0,aiIsit={}…)');
  assert.ok(ED_SRC.includes('var aiNesil=0,aiIsit={},aiKrediEl=null,aiKrediSira=0,aiYon=false;'));
});

test('geç imza (vm): eski projenin imza sözü yeni projenin aiUrl önbelleğine yazmaz; aynı projede yazar', async () => {
  const sozler = [];
  let klipler = [{ tur: 'video', kaynak: 'varlik:11' }];
  const c = { AI: {}, ORNEK: false, aiNesil: 0, aiIsit: {}, aiUrl: new Map(), C, kl: () => klipler,
    V: { imza: (id) => new Promise((ok) => sozler.push({ id, ok })) } };
  vm.runInNewContext(islev(ED_SRC, 'aiUrlIsit') + ';this.aiUrlIsit=aiUrlIsit;', c);
  c.aiUrlIsit();
  c.aiUrlIsit(); // ısınırken ikinci istek yok
  assert.equal(sozler.length, 1);
  // proje değişti (oynaticiKapat eşleniği)
  c.aiUrl.clear(); c.aiIsit = {}; c.aiNesil++;
  c.aiUrlIsit(); // yeni projede aynı varlık yeniden ısıtılır (eski aiIsit taşınmadı)
  assert.equal(sozler.length, 2);
  sozler[0].ok({ url: 'https://eski' }); await bekle();
  assert.equal(c.aiUrl.has('varlik:11'), false, 'eski nesil yazmaz');
  sozler[1].ok({ url: 'https://yeni' }); await bekle();
  assert.equal(c.aiUrl.get('varlik:11'), 'https://yeni');
  klipler = [{ tur: 'video', kaynak: 'varlik:12' }];
  c.aiUrlIsit(); sozler[2].ok({ url: 'https://k2' }); await bekle();
  assert.equal(c.aiUrl.get('varlik:12'), 'https://k2');
  assert.deepEqual(duz(c.aiIsit), {}, 'ısıtma kaydı temizlenir');
});
