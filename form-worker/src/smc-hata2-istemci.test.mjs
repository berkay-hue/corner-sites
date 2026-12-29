// node --test src/smc-hata2-istemci.test.mjs — açık hatalar Paket 2 (istemci): başkasının işini ezen ya da kaybeden üç durum.
// (1) IG açıklaması / Reels kancası (studyo-araclar.js): Kısalt/Uzat/Ton sürerken sekme değişirse sonuç ve taslak kimliği isteğin
//     başladığı taslağa yazılır; Geri al sekme başınadır; yeni üretim ya da Temizle sonrası geç yanıt hiçbir şeyi ezmez;
// (2) Editör kaydı (editor.js kaydet + editor-kayit.js): yanıtı kaybolan PUT'tan sonra gelen 409 kendi kaydımızsa benimsenir ve güncel hâl
//     yeni sürümle gönderilir; emin olunamayan her durumda bugünkü çakışma bandı;
// (3) Editör: art arda açılan iki projede yalnız son istenen açık kalır (geç 200/404/hata dahil).
// (4. durum, Viral Pro › Projeler "Geri al": aivideo-pro-projeler.test.mjs.) Ağ yok; sayfa sahte.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const K = req(fileURLToPath(new URL('assets/editor-kayit.js', kok)));
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const ED = oku('assets/editor.js');
const AR = oku('assets/studyo-araclar.js');
const bekle = () => new Promise((r) => setTimeout(r, 2));
const kopya = (x) => JSON.parse(JSON.stringify(x));
const islev = (src, ad) => {
  const i = src.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad + ' bulunamadı');
  for (let k = src.indexOf('{', i), n = 0; k < src.length; k++) {
    if (src[k] === '{') n++; else if (src[k] === '}' && --n === 0) return src.slice(i, k + 1);
  }
  throw new Error(ad + ' kapanmadı');
};

/* ================= (1) studyo-araclar.js ================= */
function arac(reels) {
  const els = {}, belge = { odak: null };
  const mk = () => {
    const a = {}, l = {};
    const e = {
      _l: l, children: [], lastChild: { textContent: '' }, firstChild: { textContent: '' }, value: '', hidden: false, textContent: '', className: '', isConnected: true,
      setAttribute(k, v) { a[k] = String(v); }, getAttribute(k) { return k in a ? a[k] : null; }, hasAttribute(k) { return k in a; }, removeAttribute(k) { delete a[k]; },
      appendChild(c) { this.children.push(c); if (c.id) els['#' + c.id] = c; return c; }, insertBefore(c) { return this.appendChild(c); },
      addEventListener(t, f) { (l[t] = l[t] || []).push(f); }, focus() { belge.odak = this; }, select() {}, contains() { return false; }, querySelector() { return null; }, closest() { return null; },
      bas() { (l.click || []).forEach((f) => f.call(this, { target: this, preventDefault() {} })); }
    };
    e.parentNode = { insertBefore(c) { if (c.id) els['#' + c.id] = c; } };
    return e;
  };
  const $ = (s) => (s.includes('input[') ? null : (els[s] = els[s] || mk()));
  const kisalt = mk(); kisalt.setAttribute('data-op', 'shorten');
  const bugun = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  const D = { body: { getAttribute: () => (reels ? 'reels' : 'ig') }, get activeElement() { return belge.odak; }, getElementById: (i) => els['#' + i] || null, createElement: mk, createTextNode: (t) => ({ textContent: t }), addEventListener() {}, hidden: false };
  const s = { istek: [], son: [], kopya: [], planla: undefined };
  let cfg;
  const S = {
    T: (t) => t, $, $$: (q) => (q === '#ar-arac [data-op]' ? [kisalt] : []), el: (t, c, x) => { const e = mk(); e.className = c || ''; e.textContent = x || ''; return e; },
    dil: () => 'tr', D: { anon: 'x' }, depo: () => bugun, durum() {}, planlaYaz(id) { s.planla = id; }, DUVAR: { giris: {}, deneme: {}, global: {} }, SINIR: 'sınır',
    kopyala: (t, ok, olmadi) => { s.kopya.push(t); if (s.panoYok) olmadi(); }, olay() {}, kaydet: (c) => { cfg = c; }, sonMetin(n, t, id, b, say) { s.son.push([n, t, id]); },
    // kabuk sırası: başarıda önce kayitNot (taslakId + planlaYaz), sonra araca değer döner
    refine: (q) => new Promise((coz, at) => s.istek.push({ q, coz: (v, id) => { if (id) S.planlaYaz(cfg.taslakId([id], true)); coz(v); }, at }))
  };
  vm.runInNewContext(AR, { window: { Studyo: S, addEventListener() {} }, document: D, localStorage: { getItem() { return null; } }, Intl, Event: class {}, setTimeout, Promise, console });
  cfg.basla();
  const uret = (ad, ids) => { cfg.goster({ drafts: ad.map((x) => ({ angle: '', text: 'metin ' + x, say: 'söz ' + x })) }, {}); S.planlaYaz(cfg.taslakId(ids, false)); };
  uret(['A', 'B', 'C'], [1, 2, 3]);
  const sek = (n) => els['#sekme-' + n].bas();
  const geri = () => $('#ar-geri');
  const duzenle = () => $('#ar-duzenle');
  const oku3 = () => [0, 1, 2].map((i) => { sek(i); s.kopya.length = 0; $('#ar-kopya').bas(); return [s.kopya[0], s.planla]; });
  const metinler = () => oku3().map((x) => x[0]), kimlik = () => oku3().map((x) => x[1]);
  return { cfg, s, sek, geri, duzenle, kisalt, uret, metinler, kimlik, not: () => $('#cubuk-not'), belge, $ };
}
const KISA = { text: 'KISA', say: 'KISA söz', flags: [] };
const m0 = (r, ...ad) => ad.map((x) => (x === 'KISA' ? (r ? 'KISA\nKISA söz' : 'KISA') : (r ? 'metin ' + x + '\nsöz ' + x : 'metin ' + x)));
const sade = (l) => l.map((t) => String(t).replace(/\n+/g, '\n').replace(/^(Ekran metni|Konuşma( satırı)?): ?/gm, ''));

for (const reels of [false, true]) {
  const ad = reels ? 'Reels kancası' : 'IG açıklaması';
  test(ad + ': istek askıdayken sekme değişirse yalnız isteğin başladığı taslağın metni ve kimliği değişir; Geri al o sekmede kalır', async () => {
    const o = arac(reels);
    o.kisalt.bas(); assert.equal(o.s.istek.length, 1); assert.equal(o.s.istek[0].q.draft_id, 1);
    o.sek(1);
    o.s.istek[0].coz(KISA, 99); await bekle();
    assert.equal(o.geri().hidden, true, '2. sekmede geri alınacak bir şey yok');
    assert.equal(o.s.planla, 2, 'açık sekmenin Planla kimliği değişmez');
    assert.match(o.not().textContent, /Kısaltıldı/, 'sonuç yine duyurulur');
    assert.ok(o.s.son.every((x) => x[0] === 0), 'son kayıtta yalnız 1. taslak');
    if (!reels) assert.deepEqual(o.s.son.at(-1), [0, 'KISA', 99]);
    assert.deepEqual(sade(o.metinler()), m0(reels, 'KISA', 'B', 'C'));
    assert.deepEqual(o.kimlik(), [99, 2, 3]);
    o.sek(2); assert.equal(o.geri().hidden, true);
    o.sek(0); assert.equal(o.geri().hidden, false, 'sekme gezilince Geri al kaybolmaz');
    o.geri().bas();
    assert.deepEqual(sade(o.metinler()), m0(reels, 'A', 'B', 'C')); assert.deepEqual(o.kimlik(), [1, 2, 3]);
    o.sek(0); assert.equal(o.geri().hidden, true);
  });

  test(ad + ': sekme değişmeden Kısalt bugünkü gibi; Geri al sekme başına ayrı tutulur', async () => {
    const o = arac(reels);
    o.kisalt.bas(); o.s.istek[0].coz(KISA, 99); await bekle();
    assert.equal(o.geri().hidden, false); assert.equal(o.s.planla, 99);
    o.sek(1); o.kisalt.bas(); assert.equal(o.s.istek[1].q.draft_id, 2);
    o.s.istek[1].coz(KISA, 98); await bekle();
    assert.deepEqual(o.kimlik(), [99, 98, 3]);
    o.sek(0); o.geri().bas(); assert.deepEqual(o.kimlik(), [1, 98, 3]);
    o.sek(1); assert.equal(o.geri().hidden, false); o.geri().bas();
    assert.deepEqual(o.kimlik(), [1, 2, 3]); assert.deepEqual(sade(o.metinler()), m0(reels, 'A', 'B', 'C'));
  });

  test(ad + ': istek sürerken o taslakta Düzenle açılmaz (nedeni bağlı), öteki sekmede açılır; bitince kilit kalkar', async () => {
    const o = arac(reels), basili = () => o.duzenle().getAttribute('aria-pressed') === 'true';
    o.kisalt.bas(); o.duzenle().bas();
    assert.equal(basili(), false); assert.equal(o.duzenle().getAttribute('aria-disabled'), 'true');
    assert.match(o.duzenle().getAttribute('aria-describedby') || '', /ar-mesgul-neden/);
    o.sek(1); assert.equal(o.duzenle().getAttribute('aria-disabled'), null);
    o.duzenle().bas(); assert.equal(basili(), true);
    // 2. taslak düzenlenirken 1.'nin yanıtı gelir: yazılan kapanmaz, ezilmez
    const kutu = o.$(reels ? '#ar-duzen-kanca' : '#ar-duzen'); kutu.value = 'elle B';
    o.s.istek[0].coz(KISA, 99); await bekle();
    assert.equal(basili(), true, 'açık düzenleme sürer'); assert.equal(kutu.value, 'elle B');
    o.duzenle().bas();
    const m = sade(o.metinler()); assert.equal(m[0], m0(reels, 'KISA')[0]); assert.match(m[1], /^elle B/);
    o.sek(0); assert.equal(o.duzenle().getAttribute('aria-disabled'), null); assert.equal(o.duzenle().getAttribute('aria-describedby'), null);
  });

  test(ad + ': yeni üretim ya da Temizle istek sürerken gelirse geç yanıt yeni sonucu, kimlikleri ve Geri al\'ı değiştirmez', async () => {
    const o = arac(reels);
    o.kisalt.bas(); o.uret(['D', 'E', 'F'], [11, 12, 13]);
    o.kisalt.bas(); assert.equal(o.s.istek.length, 1, 'eski istek bitmeden ikinci istek gitmez');
    o.s.istek[0].coz(KISA, 99); await bekle();
    assert.equal(o.s.planla, 11); assert.equal(o.geri().hidden, true); assert.equal(o.s.son.length, 0);
    assert.deepEqual(sade(o.metinler()), m0(reels, 'D', 'E', 'F')); assert.deepEqual(o.kimlik(), [11, 12, 13]);
    o.sek(0); o.kisalt.bas(); assert.equal(o.s.istek.length, 2, 'eski istek bitince yeniden kullanılabilir');
    o.cfg.temizle();
    o.s.istek[1].coz(KISA, 98); await bekle();
    assert.equal(o.geri().hidden, true); assert.equal(o.s.son.length, 0); assert.ok(!/Kısaltıldı/.test(o.not().textContent));
  });

  test(ad + ': inceleme 1: istek sürerken o taslakta Geri al bekler (nedeni bağlı), öteki sekmede çalışır; bitince kalkar', async () => {
    const o = arac(reels);
    o.kisalt.bas(); o.s.istek[0].coz(KISA, 99); await bekle();
    o.sek(1); o.kisalt.bas(); o.s.istek[1].coz(KISA, 98); await bekle();
    o.sek(0); o.kisalt.bas();
    assert.equal(o.geri().getAttribute('aria-disabled'), 'true'); assert.match(o.geri().getAttribute('aria-describedby') || '', /ar-mesgul-neden/);
    o.geri().bas(); assert.equal(o.geri().hidden, false); assert.equal(o.s.planla, 99, 'kilitliyken geri alınmaz');
    o.sek(1); assert.equal(o.geri().getAttribute('aria-disabled'), null); o.geri().bas(); assert.equal(o.s.planla, 2);
    o.sek(0); o.s.istek[2].coz({ text: 'KISA2', say: 'KISA2 söz', flags: [] }, 97); await bekle();
    assert.equal(o.geri().getAttribute('aria-disabled'), null); assert.equal(o.geri().getAttribute('aria-describedby'), null);
    o.geri().bas(); assert.deepEqual(o.kimlik(), [99, 2, 3]); assert.equal(sade(o.metinler())[0], m0(reels, 'KISA')[0], 'bir önceki hâle döner');
  });

  test(ad + ': inceleme 2: istek sürerken pano başarısız olup kutu açılırsa sonuç kutunun altında kalmaz; Geri al kutudakini getirir', async () => {
    const o = arac(reels), kutu = o.$(reels ? '#ar-duzen-kanca' : '#ar-duzen');
    o.kisalt.bas(); o.s.panoYok = true; o.$('#ar-kopya').bas(); o.s.panoYok = false;
    assert.equal(o.duzenle().getAttribute('aria-pressed'), 'true'); assert.equal(o.duzenle().getAttribute('aria-disabled'), null, 'açık kutu Bitti ile kapanabilir');
    kutu.value = 'elle A';
    o.s.istek[0].coz(KISA, 99); await bekle();
    assert.equal(o.duzenle().getAttribute('aria-pressed'), 'false');
    assert.equal(sade(o.metinler())[0], m0(reels, 'KISA')[0]);
    o.sek(0); o.geri().bas(); assert.match(sade(o.metinler())[0], /^elle A/);
    // kutu Bitti ile kapanırsa kilit geri gelir
    o.sek(0); o.kisalt.bas(); o.s.panoYok = true; o.$('#ar-kopya').bas(); o.duzenle().bas();
    assert.equal(o.duzenle().getAttribute('aria-disabled'), 'true');
  });

  test(ad + ': inceleme 4 + 5: başka sekmede hata taslağın adıyla söylenir; süren isteğin sekmesine dönünce ilerleme metni geri gelir', async () => {
    const o = arac(reels);
    o.kisalt.bas(); assert.equal(o.not().textContent, 'Kısaltılıyor…');
    o.sek(1); assert.equal(o.not().textContent, '');
    o.sek(0); assert.equal(o.not().textContent, 'Kısaltılıyor…');
    o.sek(2); o.s.istek[0].at({ kod: 'llm_busy' }); await bekle();
    assert.match(o.not().textContent, /^Seçenek 1: .*Yoğunluk/);
    o.sek(0); assert.equal(o.not().textContent, '', 'bitince ilerleme metni gelmez');
    o.kisalt.bas(); o.s.istek[1].at({ kod: 'llm_busy' }); await bekle();
    assert.match(o.not().textContent, /^Yoğunluk/, 'aynı sekmede ad yok');
  });

  test(ad + ': hata dalı: metin ve kimlik aynı kalır, önceki Geri al durur, sonraki istek doğru taslağa yazar', async () => {
    const o = arac(reels);
    o.kisalt.bas(); o.s.istek[0].coz(KISA, 99); await bekle();
    o.kisalt.bas(); o.sek(1); o.s.istek[1].at({ kod: 'llm_busy' }); await bekle();
    assert.match(o.not().textContent, /Yoğunluk/); assert.equal(o.kisalt.getAttribute('aria-disabled'), null);
    assert.deepEqual(o.kimlik(), [99, 2, 3]);
    o.sek(0); assert.equal(o.geri().hidden, false); o.geri().bas(); assert.deepEqual(o.kimlik(), [1, 2, 3], 'Geri al ilk kimliğe döner');
    o.sek(2); o.kisalt.bas(); o.s.istek[2].coz(KISA, 97); await bekle();
    assert.deepEqual(o.kimlik(), [1, 2, 97]);
  });
}

/* ================= (2) editor.js kaydet: yanıtı kaybolan PUT ================= */
/* sahte sunucu: PUT kuralı src/editor.js ile aynı (sürüm tutmazsa 409, tutarsa +1). kaybet: PUT işlenir ama yanıt gelmez. */
function kayitOrtam(ek = {}) {
  const sun = { id: 7, ad: 'Video', json: { klipler: [1], notlar: { b: 2, a: 1 } }, surum: 3, created_at: 100, updated_at: 1 };
  const g = { put: [], get: 0, kaybet: 0, getHata: 0, once: null };
  const p = { id: 7, ad: 'Video', kayitliAd: 'Video', surum: 3, created_at: 100, updated_at: 1, json: kopya(sun.json) };
  p.kayitli = JSON.stringify(p.json);
  const S = { proje: p }, U = { cakisma: { hidden: true, querySelector: () => ({ focus() { g.odak = 'cakisma'; } }) }, kayitDurum: null, kaydetB: { focus() { g.odak = 'kaydet'; } } };
  /* hata4: kabuğun #not bandı (smc-hesap.js bildir): her çağrı eskiyi siler, metin varsa tek <p> koyar */
  const not = { lastElementChild: null, contains: (x) => !!x && (x === not || x === not.lastElementChild) };
  const d = { activeElement: null, getElementById: (id) => (id === 'not' ? not : null) };
  const band = (m) => { if (not.lastElementChild) not.lastElementChild.parentNode = null; not.lastElementChild = m ? { m, parentNode: not } : null; };
  const a = {
    bosMu: () => false, mesgul: () => () => {}, bildir: (m, t) => { g.bildir = [m, t]; band(m); }, genelHata: () => { g.genel = (g.genel || 0) + 1; band('ag'); },
    istek(yol, y, govde) {
      if (g.once) g.once(y);
      if (y === 'GET') { g.get++; if (g.getHata) return Promise.resolve({ _s: 0, error: 'network' }); return Promise.resolve({ _s: 200, proje: ek.ters ? ters(sun) : kopya(sun) }); }
      const b = kopya(govde); g.put.push(b);
      if (b.surum !== sun.surum) { return Promise.resolve({ _s: 409, error: 'surum', surum: sun.surum }); }
      sun.json = b.json; if (typeof b.ad === 'string') sun.ad = b.ad.trim(); sun.surum++; sun.updated_at++;
      if (g.kaybet) { g.kaybet--; return Promise.resolve(ek.kayipYanit || { _s: 0, error: 'network' }); }
      return Promise.resolve({ _s: 200, proje: { id: 7, ad: sun.ad, surum: sun.surum, updated_at: sun.updated_at } });
    }
  };
  // D1'den dönen metin: anahtar sırası değişmiş olsa da içerik aynıdır
  const ters = (x) => { const c = (v) => (Array.isArray(v) ? v.map(c) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, w]) => [k, c(w)])) : v); return c(x); };
  const C = { adDogrula: (x) => String(x).trim() || null, dogrula: () => null, metinlerDogrula: () => null, boyutDurum: () => ({}), serilestir: JSON.stringify };
  const kapsam = { kok: { smcEditorKayit: ek.modulYok ? undefined : K }, d, S, U, a, C, T: (x) => x, DIL: 'tr', ORNEK: false, AI: null, E2: null, boyutOto: null, saatYaz: () => '14:05',
    kayitYorum: E.kayitYorum, kayitGovde: E.kayitGovde, kirliKur() {}, setTimeout };
  const f = new Function(...Object.keys(kapsam), islev(ED, 'kirliMi') + '\n' + islev(ED, 'kaydet') + '\nreturn {kaydet,kirliMi};')(...Object.values(kapsam));
  const r = [];
  const kaydet = async (kip = 'elle') => { f.kaydet({}, { kip, bitti: (x) => r.push(x.durum) }); await bekle(); };
  const yaz = (x) => { p.json = { ...kopya(p.json), klipler: x }; };
  return { sun, g, p, S, U, r, d, not, band, kaydet, yaz, kirli: f.kirliMi };
}
for (const kip of ['elle', 'oto', 'sessiz']) {
  test('Editör kaydı (' + kip + '): yanıtı düşen PUT kendi kaydımızdır → kilit yok; arada düzenleme varken güncel hâl yeni sürümle gider, yokken yalnız benimsenir', async () => {
    const o = kayitOrtam({ ters: true });
    o.g.kaybet = 1; o.yaz([1, 2]); await o.kaydet(kip); assert.deepEqual(o.r, ['genel']);
    o.yaz([1, 2, 3]); await o.kaydet(kip);
    assert.deepEqual(o.r, ['genel', 'ok'], 'bitti her turda bir kez'); assert.equal(o.U.cakisma.hidden, true);
    assert.deepEqual(o.sun.json.klipler, [1, 2, 3]); assert.equal(o.sun.surum, 5); assert.equal(o.p.surum, 5); assert.equal(o.kirli(), false);
    assert.equal(o.g.put.at(-1).surum, 4);
    const y = kayitOrtam({ ters: true });
    y.g.kaybet = 1; y.yaz([9]); await y.kaydet(kip); await y.kaydet(kip);
    assert.deepEqual(y.r, ['genel', 'ok']); assert.equal(y.sun.surum, 4, 'değişiklik yoksa yeni PUT yok'); assert.equal(y.p.surum, 4); assert.equal(y.p.updated_at, 2); assert.equal(y.kirli(), false);
    y.yaz([10]); await y.kaydet(kip); assert.equal(y.sun.surum, 5, 'sonraki kayıt olağan');
  });
}
test('Editör kaydı: art arda kaybolan PUT\'lar ve ad değişikliği; 5xx yanıtı da belirsiz sayılır', async () => {
  const o = kayitOrtam({ kayipYanit: { _s: 502 } });
  o.g.kaybet = 1; o.yaz([2]); o.p.ad = 'Yeni ad'; await o.kaydet('oto');
  // 2. deneme de ağda düşer ve sunucuya hiç ulaşmaz
  const ist = o.g; ist.once = null; const asil = o.sun.surum; assert.equal(asil, 4);
  o.yaz([2, 3]); await o.kaydet('oto');
  assert.deepEqual(o.r, ['hata', 'ok']); assert.equal(o.sun.ad, 'Yeni ad'); assert.equal(o.p.kayitliAd, 'Yeni ad'); assert.deepEqual(o.sun.json.klipler, [2, 3]);
  // benimseme sonrası gönderim yine kaybolursa sonraki kayıtta yine çözülür
  const t = kayitOrtam(); t.g.kaybet = 2; t.yaz([5]); await t.kaydet(); t.yaz([6]); await t.kaydet(); t.yaz([7]); await t.kaydet();
  assert.deepEqual(t.r, ['genel', 'genel', 'ok']); assert.deepEqual(t.sun.json.klipler, [7]); assert.equal(t.U.cakisma.hidden, true);
});
test('Editör kaydı: gerçek çakışmada başkasının değişikliği ezilmez, bant çıkar', async () => {
  const bant = (o, son, not) => { assert.equal(o.r.at(-1), 'cakisma', not); assert.equal(o.U.cakisma.hidden, false, not); assert.deepEqual(o.sun.json.klipler, son, not); };
  // kayıp PUT yok: GET atılmaz, bugünkü gibi hemen bant
  const a = kayitOrtam(); a.sun.json.klipler = ['baska']; a.sun.surum = 4; a.yaz([2]); await a.kaydet(); bant(a, ['baska'], 'kayıpsız'); assert.equal(a.g.get, 0);
  // kayıp PUT işlendi, üstüne başkası yazdı (sürüm +2)
  const b = kayitOrtam(); b.g.kaybet = 1; b.yaz([2]); await b.kaydet(); b.sun.json = { klipler: ['baska'] }; b.sun.surum++; b.yaz([3]); await b.kaydet(); bant(b, ['baska'], 'üstüne yazılmış');
  // kayıp PUT sunucuya ulaşmadı, aynı sürümü başkası aldı (+1 ama içerik başka)
  const c = kayitOrtam(); c.g.kaybet = 1; c.yaz([2]); await c.kaydet(); c.sun.json.klipler = ['baska']; c.yaz([3]); await c.kaydet(); bant(c, ['baska'], 'içerik farklı');
  // yalnız ad farklı
  const d = kayitOrtam(); d.g.kaybet = 1; d.yaz([2]); await d.kaydet(); d.sun.ad = 'Başka ad'; d.yaz([3]); await d.kaydet(); bant(d, [2], 'ad farklı');
  // doğrulama okunamadı
  const e = kayitOrtam(); e.g.kaybet = 1; e.yaz([2]); await e.kaydet(); e.g.getHata = 1; e.yaz([3]); await e.kaydet(); bant(e, [2], 'GET hatası');
  // GET ile yeni PUT arasında başkası yazdı: ikinci 409 bantla biter, döngü yok
  const f = kayitOrtam(); f.g.kaybet = 1; f.yaz([2]); await f.kaydet(); let n = 0;
  f.g.once = (y) => { if (y === 'PUT' && ++n === 2) { f.sun.json.klipler = ['araya giren']; f.sun.surum++; } };
  f.yaz([3]); await f.kaydet(); bant(f, ['araya giren'], 'araya giren'); assert.equal(f.g.put.length, 3); assert.equal(f.g.get, 1);
  // modül yüklenmediyse bugünkü davranış
  const h = kayitOrtam({ modulYok: true }); h.g.kaybet = 1; h.yaz([2]); await h.kaydet(); await h.kaydet(); bant(h, [2], 'modülsüz');
});
test('Editör kaydı: doğrulama sürerken proje değişirse eski projeye dokunulmaz', async () => {
  const o = kayitOrtam(); o.g.kaybet = 1; o.yaz([2]); await o.kaydet(); o.yaz([3]);
  o.g.once = (y) => { if (y === 'GET') o.S.proje = { id: 8 }; };
  await o.kaydet(); assert.equal(o.r.at(-1), 'eski'); assert.equal(o.g.put.length, 2); assert.equal(o.p.surum, 3);
});

/* ================= (3) editor.js projeAc sırası ================= */
function acOrtam(bekleyen, ek = {}) {
  const g = { acik: [], liste: 0, bildir: [], hata: 0, istek: [], bitir: 0 };
  const govde = `var acSira=0,acSon={no:0,id:0},bekleyen=B,adOtoId=0;
    function projeKur(p){acSira++;S.proje=p;g.acik.push(p.id)}
    function listeGoster(){acSira++;S.proje=null;U.listeCiz=1;g.liste++;if(bekleyen&&bekleyen.id!==null)bekleyenDusur()}
    ${ED.includes('function bekleyenDusur(') ? islev(ED, 'bekleyenDusur') : ''}
    ${islev(ED, 'projeAc')}\n${islev(ED, 'yeniProje')}
    return {projeAc,yeniProje,listeGoster,bekleyen:function(){return bekleyen}};`;
  const S = { proje: null }, U = { listeCiz: 1 };
  const kapsam = { B: bekleyen || null, g, S, U, terkDlg: ek.terk || null, terkSor: (...x) => (g.terk = x), kirliMi: () => !!ek.terk, DIL: 'tr', hataMetin: (j) => 'hata' + j._s, genelMi: (j) => !j._s || j._s === 401, kokEl: { contains: () => false }, d: {}, ORNEK: false, ornekProje() {}, T: (x) => x, C: { adDogrula: (x) => x, yeniProje: () => ({}) }, LS: null, SB: { ORAN: ['9:16'] },
    surenKur: () => () => g.bitir++, hataBildir: () => g.hata++, proMu: (j) => j.error === 'plan_required', kapaliGoster() { g.kapali = 1; }, kilitGoster() { g.kilit = 1; },
    a: { bosMu: () => false, bildir: (m) => g.bildir.push(m), istek: (yol, y) => new Promise((r) => g.istek.push({ yol, y, coz: r })) } };
  return { g, S, ...new Function(...Object.keys(kapsam), govde)(...Object.values(kapsam)) };
}
const pr = (id) => ({ _s: 200, proje: { id } });
test('Editör: ters sırada dönen iki GET\'te son istenen proje açık kalır; geç 404 ve hata onu kapatmaz', async () => {
  for (const gec of [pr(1), { _s: 404 }, { _s: 0 }, { _s: 500 }]) {
    const o = acOrtam(); o.projeAc(1, {}); o.projeAc(2, {});
    o.g.istek[1].coz(pr(2)); await bekle(); o.g.istek[0].coz(gec); await bekle();
    assert.equal(o.S.proje && o.S.proje.id, 2); assert.deepEqual(o.g.acik, [2]); assert.equal(o.g.liste, 0); assert.deepEqual(o.g.bildir, []); assert.equal(o.g.hata, 0);
    assert.equal(o.g.bitir, 2, 'geç dönen satırın düğmesi de eski hâline döner');
    // düz sıra: ilk yanıt (2 beklenirken) 1'i açmaz
    const d = acOrtam(); d.projeAc(1, {}); d.projeAc(2, {}); d.g.istek[0].coz(gec); await bekle(); d.g.istek[1].coz(pr(2)); await bekle();
    assert.deepEqual(d.g.acik, [2]); assert.equal(d.g.liste, 0);
  }
});
test('Editör: açılırken listeye dönülürse geç yanıt proje açmaz; tek açma, 404 ve hata bugünkü gibi', async () => {
  const o = acOrtam(); o.projeAc(1, null); o.listeGoster(); o.g.istek[0].coz(pr(1)); await bekle(); assert.deepEqual(o.g.acik, []);
  const t = acOrtam(); t.projeAc(1, {}); t.g.istek[0].coz(pr(1)); await bekle(); assert.deepEqual(t.g.acik, [1]);
  const y = acOrtam(); y.projeAc(1, {}); y.g.istek[0].coz({ _s: 404 }); await bekle(); assert.deepEqual(y.g.bildir, ['proje_yok']); assert.equal(y.g.liste, 1);
  const h = acOrtam(); h.projeAc(1, {}); h.g.istek[0].coz({ _s: 0 }); await bekle(); assert.equal(h.g.hata, 1);
});
test('Editör: yeni proje kurulurken başka proje istenirse geç kurulan proje onu kapatmaz; bırakılan dosyalar yeni projede beklemeye devam eder', async () => {
  const o = acOrtam(); o.yeniProje({}, null); o.projeAc(2, {}); o.g.istek[1].coz(pr(2)); await bekle(); o.g.istek[0].coz(pr(5)); await bekle();
  assert.deepEqual(o.g.acik, [2]); assert.equal(o.g.istek.length, 2);
  const n = acOrtam(); n.yeniProje({}, null); n.g.istek[0].coz(pr(5)); await bekle(); n.g.istek[1].coz(pr(5)); await bekle(); assert.deepEqual(n.g.acik, [5]);
  // dosya bırakılarak kurulan proje düşürülmez (dosyalar kaybolmasın)
  const b = acOrtam({ dosyalar: [1], id: null }); b.yeniProje({}, null); b.projeAc(2, {}); b.g.istek[1].coz(pr(2)); await bekle(); b.g.istek[0].coz(pr(5)); await bekle();
  assert.equal(b.bekleyen().id, 5); b.g.istek[2].coz(pr(5)); await bekle(); assert.deepEqual(b.g.acik, [2, 5]);
});
test('Editör: proje görünümü ve liste kurulurken bekleyen açma istekleri geçersizleşir (kaynak)', () => {
  assert.match(islev(ED, 'projeKur'), /^function projeKur\(p\)\{\s*acSira\+\+;/);
  assert.match(islev(ED, 'listeGoster'), /^function listeGoster\(odak\)\{\s*acSira\+\+;/);
});

/* ================= hata4 (3): kayıt hatası bandı kendiliğinden kapanır ================= */
test('hata4 Editör: ağ hatası bandı sonraki başarılı kayıtta (elle, oto, sessiz) kapanır; odağa dokunulmaz', async () => {
  for (const kip of ['elle', 'oto', 'sessiz']) {
    const o = kayitOrtam(); o.g.kaybet = 1; o.yaz([1, 2]); await o.kaydet();
    assert.equal(o.not.lastElementChild.m, 'ag');
    o.yaz([1, 2, 3]); await o.kaydet(kip);
    assert.equal(o.r.at(-1), 'ok'); assert.equal(o.not.lastElementChild, null, kip); assert.equal(o.g.odak, undefined, kip);
  }
});
test('hata4 Editör: çakışma bandı çıkınca ağ hatası bandı kapanır', async () => {
  for (const kip of ['elle', 'oto']) {
    const o = kayitOrtam(); o.g.kaybet = 1; o.yaz([2]); await o.kaydet(); o.sun.json = { klipler: ['baska'] }; o.sun.surum++; o.yaz([3]); await o.kaydet(kip);
    assert.equal(o.r.at(-1), 'cakisma'); assert.equal(o.U.cakisma.hidden, false); assert.equal(o.not.lastElementChild, null, kip);
    assert.equal(o.g.odak, kip === 'elle' ? 'cakisma' : undefined);
  }
});
test('hata4 Editör: bant odağı tutuyorsa kapanınca Kaydet\'e (çakışmada bandın düğmesine) geçer', async () => {
  const o = kayitOrtam(); o.g.kaybet = 1; o.yaz([2]); await o.kaydet(); o.d.activeElement = o.not; o.yaz([3]); await o.kaydet('oto');
  assert.equal(o.g.odak, 'kaydet');
  const c = kayitOrtam(); c.g.kaybet = 1; c.yaz([2]); await c.kaydet(); c.d.activeElement = c.not; c.sun.surum += 2; c.yaz([3]); await c.kaydet('oto');
  assert.equal(c.g.odak, 'cakisma');
});
test('hata4 Editör: araya giren başka mesaj ve başka projenin bandı kapanmaz', async () => {
  const o = kayitOrtam(); o.g.kaybet = 1; o.yaz([2]); await o.kaydet(); o.band('baska mesaj'); o.yaz([3]); await o.kaydet('oto');
  assert.equal(o.r.at(-1), 'ok'); assert.equal(o.not.lastElementChild.m, 'baska mesaj');
  const s = kayitOrtam(); s.band('eski uyarı'); s.yaz([3]); await s.kaydet(); assert.equal(s.not.lastElementChild.m, 'eski uyarı');
});

/* ================= hata4 (4): geride kalan bırakma projesi söylenir ================= */
test('hata4 Editör: bırakma için kurulan proje geride kalınca kısa cümle çıkar; bırakma yoksa ya da proje açıldıysa çıkmaz', async () => {
  const o = acOrtam({ id: 1, dosyalar: [] }); o.projeAc(1, null); o.projeAc(2, {});
  o.g.istek[0].coz(pr(1)); await bekle(); o.g.istek[1].coz(pr(2)); await bekle();
  assert.deepEqual(o.g.bildir, ['birak_geride']); assert.equal(o.bekleyen(), null);
  const y = acOrtam(); y.projeAc(1, null); y.projeAc(2, {}); y.g.istek[0].coz(pr(1)); await bekle(); y.g.istek[1].coz(pr(2)); await bekle();
  assert.deepEqual(y.g.bildir, []);
  const h = acOrtam({ id: 1, dosyalar: [] }); h.projeAc(1, null); h.g.istek[0].coz({ _s: 404 }); await bekle(); assert.deepEqual(h.g.bildir, ['proje_yok birak_eksik'], '404: proje yok, dosyalar da eklenmedi; "listende duruyor" denmez');
});
test('hata4 inceleme: bırakma projesi açılamazsa hata ile birlikte dosyaların eklenmediği tek bildirimde söylenir, liste tazelenir', async () => {
  for (const _s of [500, 503, 429, 0]) {
    const o = acOrtam({ id: 1, dosyalar: [] }); o.projeAc(1, null); o.g.istek[0].coz({ _s }); await bekle();
    assert.deepEqual(o.g.bildir, [`hata${_s} birak_geride`]); assert.equal(o.g.hata, 0); assert.equal(o.bekleyen(), null); assert.equal(o.g.liste, 1);
  }
  // oturum ve plan kendi ekranını gösterir; bırakma yoksa davranış aynı
  for (const j of [{ _s: 401 }, { _s: 403, error: 'plan_required' }]) {
    const o = acOrtam({ id: 1, dosyalar: [] }); o.projeAc(1, null); o.g.istek[0].coz(j); await bekle();
    assert.deepEqual(o.g.bildir, []); assert.equal(o.g.hata, 1); assert.equal(o.bekleyen(), null);
  }
  const y = acOrtam(); y.projeAc(1, null); y.g.istek[0].coz({ _s: 500 }); await bekle(); assert.deepEqual(y.g.bildir, []); assert.equal(y.g.hata, 1); assert.equal(y.g.liste, 0);
});
test('hata4 inceleme: başka proje 404 verince geride kalan bırakma da aynı bildirimde kalır (son mesaj ötekini silmez)', async () => {
  const o = acOrtam({ id: 1, dosyalar: [] }); o.projeAc(2, {}); o.g.istek[0].coz({ _s: 404 }); await bekle();
  assert.equal(o.g.bildir.at(-1), 'proje_yok birak_geride'); assert.equal(o.g.liste, 1); assert.equal(o.bekleyen(), null);
});
test('hata4 inceleme: "kaydedilmemiş değişiklik" sorusunda vazgeçilirse bekleyen dosyalar söylenir ve yeni bırakma kilitlenmez', async () => {
  const o = acOrtam({ id: 1, dosyalar: [] }, { terk: {} }); o.S.proje = { id: 9 }; o.projeAc(1, null);
  assert.equal(o.g.istek.length, 0); assert.equal(o.g.terk[0], 'yeniden'); o.g.terk[3]();
  assert.deepEqual(o.g.bildir, ['birak_geride']); assert.equal(o.bekleyen(), null);
  const y = acOrtam({ id: 5, dosyalar: [] }, { terk: {} }); y.S.proje = { id: 9 }; y.projeAc(2, null); y.g.terk[3](); assert.equal(y.bekleyen().id, 5); assert.deepEqual(y.g.bildir, []);
  // pencere: kapanış (Esc, vazgeç) vazgeç'i bir kez çağırır; onayda çağrılmaz
  const g = [], din = [], dlg = { addEventListener: (t, f, o) => din.push({ f, once: !!(o && o.once) }), close() { for (const x of din.slice()) { x.f(); if (x.once) din.splice(din.indexOf(x), 1); } } };
  const kapanis = ED.match(/if\(terkDlg\)terkDlg\.addEventListener\('close',.*\);/)[0];
  const m = new Function('terkDlg', 'KY', 'terkMetin', 'terkEvet', 'a', 'T', 'terkIlk', `var terkEylem=null,terkVazgec=null;${islev(ED, 'terkSor')}\n${islev(ED, 'terkGec')}\n${kapanis}\nreturn {terkSor,terkGec}`)(dlg, null, null, null, { dlgAc() {} }, (x) => x, {});
  m.terkSor('yeniden', null, () => g.push('eylem'), () => g.push('vazgec')); dlg.close(); dlg.close(); assert.deepEqual(g, ['vazgec']);
  m.terkSor('yeniden', null, () => g.push('eylem'), () => g.push('vazgec')); m.terkGec(); await new Promise((r) => setTimeout(r, 5)); assert.deepEqual(g, ['vazgec', 'eylem']);
  m.terkSor('cik', null, () => g.push('cik')); dlg.close(); assert.deepEqual(g, ['vazgec', 'eylem']);
});
test('hata4 Editör: başka proje açılınca ve listeye dönülünce de aynı cümle; proje görünümü kurulduktan sonra yazılır', () => {
  const kur = islev(ED, 'projeKur'), liste = islev(ED, 'listeGoster');
  assert.match(kur, /projeGoster\(\);[\s\S]*else if\(bekleyen\.id!==null\)bekleyenDusur\(\);/);
  assert.match(liste, /if\(bekleyen&&bekleyen\.id!==null\)bekleyenDusur\(\);/);
  assert.equal(ED.split('birak_geride:').length - 1, 2, 'TR + EN');
  assert.ok(ED.includes("birak_geride:'Bıraktığın dosyalar eklenmedi. Onlar için açılan boş proje, proje listende duruyor.'"));
  assert.ok(ED.includes("birak_geride:'The files you dropped weren’t added. The empty project created for them is in your project list.'"));
});
