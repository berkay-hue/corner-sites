/* fyux9 — Fiyatlar üyeyi tanır: "Şu anki planın". Veri ust-hesap.js'in /auth/me'si (window.smcUye + 'smc-uye'); ek istek yok,
   fiyat-plan.js /odeme/durum'u credentials:'omit' ile ister (Bearer yok). Yeni görünür dize yalnız "Şu anki planın" / "Your current
   plan" ve "Planını yönet" / "Manage your plan". Fiyat, plan, hak, KDV, not, tablo ve yasal metin bayt bayt aynı (fyux8 <main> özeti).
   1 UH durum() üyeyi yayar · 2 FJ rozet + "Planını yönet" + amber yalnız üst plana, odak korunur · 3 elle plan yalnız rozet
   4 misafir/deneme aynen
   5 engel kuralı odeme.js ile aynı · 6 ?v ve pinler. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), 'utf8');
const SAYFA = { tr: oku('fiyatlar.html'), en: oku('en/pricing.html') };
const FJ = oku('assets/fiyat-plan.js');
const FC = oku('assets/fiyat-plan.css');
const UH = oku('assets/ust-hesap.js');
const OJ = oku('assets/odeme.js');
const PIN = readFileSync(new URL('./studyo-deneme-kilit.test.mjs', import.meta.url), 'utf8');

const DIZE = { tr: { rozet: 'Şu anki planın', yonet: 'Planını yönet', yol: '/hesap/ayarlar?sekme=plan', odeme: '/odeme' },
  en: { rozet: 'Your current plan', yonet: 'Manage your plan', yol: '/en/hesap/settings?sekme=plan', odeme: '/en/checkout' } };

/* ---------- küçük DOM: gerçek <main> işaretlemesi ayrıştırılır (yalnız betiğin kullandığı seçiciler) ---------- */
const BOS = new Set(['img', 'br', 'hr', 'input', 'meta', 'link', 'path', 'circle', 'rect', 'line', 'source', 'col', 'wbr']);
class El {
  constructor(tag, at = {}) { this.tagName = tag.toUpperCase(); this.at = at; this.children = []; this.parentNode = null; this.metin = ''; this.dinle = {}; }
  get hidden() { return 'hidden' in this.at; }
  set hidden(v) { if (v) this.at.hidden = ''; else delete this.at.hidden; }
  get id() { return this.at.id || ''; }
  get className() { return this.at.class || ''; }
  set className(v) { this.at.class = String(v); }
  get classList() {
    const e = this, l = () => (e.at.class || '').split(/\s+/).filter(Boolean);
    return { contains: (c) => l().includes(c), add: (c) => { if (!l().includes(c)) e.at.class = [...l(), c].join(' '); }, remove: (c) => { e.at.class = l().filter((x) => x !== c).join(' '); } };
  }
  get textContent() { return this.metin + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children = []; this.metin = String(v); }
  getAttribute(a) { return a in this.at ? this.at[a] : null; }
  setAttribute(a, v) { this.at[a] = String(v); }
  removeAttribute(a) { delete this.at[a]; }
  hasAttribute(a) { return a in this.at; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  focus() { El.odak = this; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  hepsi() { const r = []; const gez = (e) => { for (const c of e.children) { r.push(c); gez(c); } }; gez(this); return r; }
  querySelectorAll(s) { return this.hepsi().filter((e) => uyar(e, s)); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  closest(s) { for (let e = this; e && e instanceof El; e = e.parentNode) if (uyar(e, s)) return e; return null; }
  matches(s) { return uyar(this, s); }
}
function birlesik(e, s) {
  const m = s.match(/^([a-z0-9]*)((?:#[\w-]+|\.[\w-]+|\[[\w-]+(?:="[^"]*")?\])*)$/i); assert.ok(m, 'seçici: ' + s);
  if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
  for (const p of m[2].match(/#[\w-]+|\.[\w-]+|\[[^\]]+\]/g) || []) {
    if (p[0] === '#' && e.id !== p.slice(1)) return false;
    if (p[0] === '.' && !e.classList.contains(p.slice(1))) return false;
    if (p[0] === '[') { const [, a, v] = p.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/); if (!(a in e.at) || (v !== undefined && e.at[a] !== v)) return false; }
  }
  return true;
}
function uyar(e, s) {
  return s.split(',').some((parca) => {
    const z = parca.trim().split(/\s+/);
    if (!birlesik(e, z[z.length - 1])) return false;
    let x = e.parentNode;
    for (let i = z.length - 2; i >= 0; i--) { while (x && x instanceof El && !birlesik(x, z[i])) x = x.parentNode; if (!x || !(x instanceof El)) return false; x = x.parentNode; }
    return true;
  });
}
function ayristir(html) {
  const kok = new El('kok'); let cur = kok;
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g;
  for (let m; (m = re.exec(html));) {
    if (m[5] !== undefined) { if (m[5].trim()) cur.appendChild(Object.assign(new El('#text'), { metin: m[5].replace(/&amp;/g, '&') })); continue; }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) { let x = cur; while (x !== kok && x.tagName !== tag.toUpperCase()) x = x.parentNode; if (x !== kok) cur = x.parentNode; continue; }
    const at = {}; for (const a of (m[3] || '').matchAll(/([^\s=>/]+)(?:="([^"]*)")?/g)) at[a[1]] = a[2] === undefined ? '' : a[2].replace(/&amp;/g, '&');
    const e = cur.appendChild(new El(tag, at));
    if (!m[4] && !BOS.has(tag)) cur = e;
  }
  return kok;
}
/* metin düğümleri textContent'te görünür, seçicilere girmez */
const _hepsi = El.prototype.hepsi;
El.prototype.hepsi = function () { return _hepsi.call(this).filter((e) => e.tagName !== '#TEXT'); };

/* Sahte saat + sahte fetch: /odeme/durum yanıtı elle (coz) ya da hemen; olaylar belgeye dağıtılır */
function ortam(dil, { smcUye = null, durum = { ok: true, acik: true, para: ['try', 'usd'], abonelik: null }, ertele = false } = {}) {
  const H = SAYFA[dil];
  const kok = ayristir(H.slice(H.indexOf('<main'), H.indexOf('</main>') + 7));
  const cagri = [], gidilen = [], ss = {}, belgeDinle = {};
  let simdi = 0, sayac = 0; const zaman = new Map();
  const saat = {
    setTimeout: (f, ms) => { const id = ++sayac; zaman.set(id, { f, t: simdi + (ms || 0) }); return id; },
    clearTimeout: (id) => { zaman.delete(id); },
    ilerle: (ms) => { const son = simdi + ms; for (;;) { const s = [...zaman.entries()].filter(([, z]) => z.t <= son).sort((a, b) => a[1].t - b[1].t)[0]; if (!s) break; zaman.delete(s[0]); simdi = s[1].t; s[1].f(); } simdi = son; },
  };
  const pencere = { smcUye, addEventListener: () => {} };
  const document = {
    documentElement: { lang: dil },
    defaultView: pencere,
    querySelectorAll: (s) => kok.querySelectorAll(s),
    querySelector: (s) => (s === 'meta[name="api-base"]' ? { content: 'https://api.socialmediacorner.co' } : kok.querySelector(s)),
    createElement: (t) => new El(t),
    addEventListener: (t, f) => { (belgeDinle[t] ||= []).push(f); },
    activeElement: null,
  };
  let coz;
  const fetch = (url, opt) => {
    cagri.push({ url, opt });
    const cevap = (b) => ({ ok: true, status: 200, json: () => Promise.resolve(b) });
    return ertele ? new Promise((ok) => { coz = (b) => ok(cevap(b)); }) : Promise.resolve(cevap(durum));
  };
  vm.runInNewContext(FJ, {
    document, fetch, AbortController, JSON, Date, setTimeout: saat.setTimeout, clearTimeout: saat.clearTimeout,
    location: { assign: (u) => gidilen.push(u) },
    localStorage: { getItem: () => null },
    sessionStorage: { setItem: (k, v) => { ss[k] = v; }, getItem: (k) => ss[k] ?? null },
  });
  const uye = (u) => { for (const f of belgeDinle['smc-uye'] || []) f({ detail: u }); };
  const kart = (id) => kok.querySelector('h2#' + id).closest('.pl-kart');
  const donemSec = (v) => { const g = kok.querySelector('[data-pl-donem]'); const b = kok.querySelector(`[data-secim="${v}"]`); for (const f of g.dinle.click) f({ target: { closest: () => b } }); };
  /* görünür (hidden olmayan) kart düğmeleri: "kart:sınıf:metin:href" */
  const dugmeler = () => kok.querySelectorAll('.pl-kart .pl-eylem a').filter((a) => !a.hidden && !a.classList.contains('pl-dene'))
    .map((a) => `${a.closest('.pl-kart').querySelector('h2[id]').id}:${a.className}:${a.textContent.trim()}:${a.getAttribute('href')}`);
  const amber = () => kok.querySelectorAll('.pl-kart a.btn-ana').filter((a) => !a.hidden);
  const rozetler = () => kok.querySelectorAll('.pl-ust span, .pl-ust p').filter((e) => /rozet/.test(e.className))
    .filter((e) => !e.hidden).map((e) => `${e.closest('.pl-kart').querySelector('h2[id]').id}:${e.className}:${e.textContent.trim()}`);
  return { kok, cagri, gidilen, ss, saat, uye, kart, donemSec, dugmeler, amber, rozetler, coz: (b) => coz(b), pencere, belge: document };
}
const bekle = () => new Promise((r) => setTimeout(r, 5));
/* kart bölümünün tam görüntüsü (sıra, sınıf, öznitelik, metin) — misafir/deneme "değişmez" karşılaştırması */
const goruntu = (o) => JSON.stringify(o.kok.querySelector('.pl-kartlar'), (k, v) => (k === 'parentNode' || k === 'dinle' ? undefined : v));
const GELECEK = '2099-01-01 10:00:00', GECMIS = '2020-01-01 10:00:00';
const abone = (plan, donem, ek = {}) => ({ id: 7, plan, abonelik: { plan, donem, para: 'try', durum: 'aktif', donem_bitis: GELECEK, ...ek } });

/* ---------- 1 UH ---------- */
test('fyux9 UH: durum() doğrulanmış üyeyi window.smcUye + smc-uye olayıyla yayar (SH sözleşmesi); misafirde ve kullanıcısız üyede yaymaz', () => {
  const i = UH.indexOf('function durum(s,u){'), j = UH.indexOf('\n}\n', i);
  const kaynak = UH.slice(i, j + 2);
  assert.match(kaynak, /window\.smcUye=u;try\{d\.dispatchEvent\(new CustomEvent\('smc-uye',\{detail:u\}\)\)\}catch\(e\)\{\}/);
  const olaylar = [], pencere = {};
  const c = {
    window: pencere, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o.detail; } },
    d: { dispatchEvent: (e) => olaylar.push(e) }, kart: null, ust: { setAttribute() {} }, EN: false,
    $: () => null, $$: () => [], T: (a) => a, Array, String, menuUye: () => {}, dogrulaUyari: () => {}, hesapAd: () => {}, /* kaux6: ad menuUye'de */
  };
  vm.runInNewContext(kaynak + '\ndurum("misafir");durum("uye");', c);
  assert.equal(olaylar.length, 0, 'misafir ve /auth/me beklenirken (kullanıcı yok) olay yok');
  assert.equal(pencere.smcUye, undefined);
  const u = { name: 'Deniz', email: 'd@ornek.com', plan: 'basic' };
  vm.runInNewContext('durum("uye", U);', Object.assign(c, { U: u }));
  assert.equal(olaylar.length, 1);
  assert.equal(olaylar[0].type, 'smc-uye');
  assert.equal(olaylar[0].detail, u);
  assert.equal(pencere.smcUye, u);
});

test('fyux9 UH: ek istek yok — /auth/me çağrı sayısı aynı (studyoBasla + uyelikYokla); hesap sayfası dinleyicisi yalnız !ust', () => {
  /* kaux2: üçüncü çağrı yalnız bfcache dönüşünde (donusBak, e.persisted); soğuk açılıştaki istek sayısı aynı */
  assert.equal((UH.match(/istek\('\/auth\/me'[,)]/g) || []).length, 3);
  assert.equal((UH.match(/dispatchEvent\(/g) || []).length, 1, 'olay tek yerden yayılır');
  assert.match(UH, /if\(!ust&&\$\('#hesap-menu'\)\)\{var uyeOl=/);
  /* olay ancak 200 yanıtındaki kullanıcıyla: durum('uye',j.user) */
  assert.match(UH, /if\(j\._s===200&&j\.user&&typeof j\.user==='object'\)\{sahipBak\(j\.user\);durum\('uye',j\.user\);return\}/);
});

/* ---------- 2 FJ: abone ---------- */
for (const dil of ['tr', 'en']) {
  const D = DIZE[dil];

  test(`fyux9 ${dil}: Basic aylık abone → Basic kartında rozet + btn-cizgi "${D.yonet}", amber Pro'da, toplam amber 1 (her dönemde)`, async () => {
    const o = ortam(dil);
    await bekle();
    o.uye(abone('basic', 'aylik'));
    assert.deepEqual(o.rozetler(), [`pl-basic:ck-rozet pl-simdiki:${D.rozet}`, `pl-pro:pl-isaret rozet rozet-bilgi:${dil === 'tr' ? 'Önerilen' : 'Recommended'}`]);
    /* rozet başlığın hemen ardında (ekran okuyucu: "Basic" → "Şu anki planın") */
    const h = o.kok.querySelector('h2#pl-basic');
    assert.equal(h.nextSibling.className, 'ck-rozet pl-simdiki');
    assert.equal(h.nextSibling.tagName, 'SPAN');
    for (const v of ['ay', 'yil']) {
      o.donemSec(v);
      const pv = v === 'ay' ? 'aylik' : 'yillik';
      assert.deepEqual(o.dugmeler().filter((x) => !x.startsWith('pl-enterprise')), [
        `pl-basic:btn btn-cizgi:${D.yonet}:${D.yol}`,
        `pl-pro:btn btn-ana:${dil === 'tr' ? 'Satın al' : 'Buy'}:${D.odeme}?plan=pro&donem=${pv}`,
      ], v);
      assert.equal(o.amber().length, 1, v + ': tek amber');
      assert.equal(o.amber()[0].closest('.pl-kart').querySelector('h2[id]').id, 'pl-pro');
    }
    /* "Planını yönet" ödeme seçimini yazmaz, dinleyicisi yok; kartta Satın al kalmadı */
    const yonet = o.kart('pl-basic').querySelector('.pl-eylem a.btn');
    assert.deepEqual(yonet.dinle, {});
    assert.equal(o.kart('pl-basic').querySelectorAll('a[data-donem]').length, 0);
    assert.equal(o.cagri.length, 1, 'ek istek yok');
  });

  test(`fyux9 ${dil}: Pro yıllık abone → Pro'da rozet ("Önerilen" gizli) + "${D.yonet}"; amber alt plana (Basic) geçmez, Basic Satın al aynen`, async () => {
    const o = ortam(dil);
    o.uye(abone('pro', 'yillik')); /* olay /odeme/durum yanıtından önce */
    await bekle();
    assert.deepEqual(o.rozetler(), [`pl-pro:ck-rozet pl-simdiki:${D.rozet}`]);
    assert.equal(o.kart('pl-pro').querySelector('.pl-isaret').hidden, true);
    for (const v of ['yil', 'ay']) {
      o.donemSec(v);
      const pv = v === 'ay' ? 'aylik' : 'yillik';
      assert.deepEqual(o.dugmeler().filter((x) => !x.startsWith('pl-enterprise')), [
        `pl-basic:btn btn-cizgi:${dil === 'tr' ? 'Satın al' : 'Buy'}:${D.odeme}?plan=basic&donem=${pv}`,
        `pl-pro:btn btn-cizgi:${D.yonet}:${D.yol}`,
      ], v);
      assert.equal(o.amber().length, 0, v + ': plan düşürmeye amber yok (ödeme engeli yüzünden sonuç vermez)');
    }
    /* Basic Satın al davranışı K7'ye kadar aynı: tıklama seçimi yazar */
    const b = o.kart('pl-basic').querySelector('a[data-donem="ay"]');
    for (const f of b.dinle.click) f({ button: 0 });
    assert.deepEqual(JSON.parse(o.ss['smc-odeme-sec']), { plan: 'basic', donem: 'aylik' });
  });
}

test('fyux9: engel kuralı — dönemi süren iptal/ödenmedi "Planını yönet"; dönemi bitmiş iptal, bekliyor ve bozuk satır yalnız rozet', async () => {
  const durumlar = [
    [{ durum: 'iptal', donem_bitis: GELECEK }, true], [{ durum: 'odenmedi', donem_bitis: '2099-01-01T10:00:00Z' }, true],
    [{ durum: 'iptal', donem_bitis: GECMIS }, false], [{ durum: 'iptal' }, false], [{ durum: 'bekliyor' }, false], [{ durum: 'aktif', donem_bitis: GECMIS }, true],
  ];
  for (const [ek, yonetVar] of durumlar) {
    const o = ortam('tr');
    await bekle();
    o.uye({ plan: 'basic', abonelik: { plan: 'basic', donem: 'aylik', para: 'try', ...ek } });
    assert.equal(o.rozetler()[0], 'pl-basic:ck-rozet pl-simdiki:Şu anki planın', JSON.stringify(ek));
    assert.equal(o.dugmeler().some((x) => x.includes('Planını yönet')), yonetVar, JSON.stringify(ek));
    assert.equal(o.amber().length, 1);
  }
});

test('fyux9: kaldırılan Satın al odaktaysa odak "Planını yönet"e geçer; odak başka yerdeyse dokunulmaz', async () => {
  for (const dil of ['tr', 'en']) {
    const o = ortam(dil); await bekle();
    o.belge.activeElement = o.kart('pl-basic').querySelector('a[data-donem="ay"]');
    El.odak = null;
    o.uye(abone('basic', 'aylik'));
    const yonet = o.kart('pl-basic').querySelector('.pl-eylem a.btn');
    assert.equal(yonet.textContent, DIZE[dil].yonet);
    assert.equal(El.odak, yonet, dil);
    const b = ortam(dil); await bekle();
    b.belge.activeElement = b.kart('pl-pro').querySelector('a[data-donem="ay"]');
    El.odak = null;
    b.uye(abone('basic', 'aylik'));
    assert.equal(El.odak, null, dil + ': öteki kartın düğmesindeki odak yerinde kalır');
  }
});

test('fyux9: üyenin planı ile abonelik satırının planı farklı (elle Pro, abonelik Basic) → "Planını yönet" üyenin kartında, amber Basic\'e geçmez', async () => {
  const o = ortam('tr'); await bekle();
  o.uye({ plan: 'pro', abonelik: { plan: 'basic', donem: 'aylik', para: 'try', durum: 'aktif', donem_bitis: GELECEK } });
  assert.deepEqual(o.rozetler(), ['pl-pro:ck-rozet pl-simdiki:Şu anki planın']);
  assert.ok(o.dugmeler().includes(`pl-pro:btn btn-cizgi:Planını yönet:${DIZE.tr.yol}`));
  assert.equal(o.amber().length, 0);
});

/* ---------- 3 elle plan (abonelik satırı yok): yalnız rozet, ödeme engeli K8 ---------- */
test('fyux9: elle Pro ve elle Enterprise → yalnız rozet; Satın al / Teklif alın aynen, amber Pro\'da kalır', async () => {
  for (const dil of ['tr', 'en']) {
    const once = ortam(dil); await bekle();
    const o = ortam(dil); await bekle();
    o.uye({ plan: 'pro' });
    assert.deepEqual(o.rozetler(), [`pl-pro:ck-rozet pl-simdiki:${DIZE[dil].rozet}`]);
    assert.deepEqual(o.dugmeler(), once.dugmeler(), dil + ' düğmeler aynı');
    assert.equal(o.amber().length, 1);
    const e = ortam(dil); await bekle();
    e.uye({ plan: 'enterprise', abonelik: { plan: 'pro', durum: 'aktif' } });
    assert.deepEqual(e.rozetler(), [`pl-pro:pl-isaret rozet rozet-bilgi:${dil === 'tr' ? 'Önerilen' : 'Recommended'}`, `pl-enterprise:ck-rozet pl-simdiki:${DIZE[dil].rozet}`]);
    assert.deepEqual(e.dugmeler(), once.dugmeler());
  }
});

/* ---------- 4 misafir ve deneme: görünüm değişmez ---------- */
test('fyux9: misafir (olay yok), deneme (demo), deneme bitti, plansız ve bozuk kullanıcı → kart bölümü bayt bayt aynı', async () => {
  for (const dil of ['tr', 'en']) {
    const once = ortam(dil); await bekle();
    for (const u of [{ plan: 'demo', trial_ends_at: '2099-01-01T00:00:00Z' }, { plan: 'demo', trial_ended: true }, {}, null, 'x', { plan: 'viral' }, { plan: 'test' }]) {
      const o = ortam(dil); await bekle();
      o.uye(u);
      assert.equal(goruntu(o), goruntu(once), dil + ' ' + JSON.stringify(u));
    }
  }
});

test('fyux9: smcUye betikten önce hazırsa hemen uygulanır; ikinci olay rozeti ikilemez; beklenen Satın al kaldırılınca bekleme biter', async () => {
  const o = ortam('tr', { smcUye: abone('basic', 'aylik') });
  await bekle();
  assert.equal(o.rozetler().filter((x) => x.includes('pl-simdiki')).length, 1);
  o.uye(abone('basic', 'aylik'));
  o.uye(abone('pro', 'yillik'));
  assert.equal(o.rozetler().filter((x) => x.includes('pl-simdiki')).length, 1, 'tek rozet');
  assert.equal(o.kart('pl-basic').querySelectorAll('.pl-eylem a.btn').length, 1, 'tek Planını yönet');

  /* /odeme/durum yanıtı beklenirken Basic Satın al'a basıldı, sonra üye bilgisi geldi: Basic adresine gidilmez */
  const b = ortam('tr', { ertele: true });
  b.saat.ilerle(300);
  const sa = b.kart('pl-basic').querySelector('a[data-donem="ay"]');
  const e = { button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
  for (const f of sa.dinle.click) f(e);
  assert.equal(e.defaultPrevented, true);
  assert.equal(sa.getAttribute('aria-busy'), 'true');
  b.uye(abone('basic', 'aylik'));
  assert.equal(sa.getAttribute('aria-busy'), null);
  b.saat.ilerle(5000);
  b.coz({ ok: true, acik: true, para: ['try'] }); await bekle();
  assert.deepEqual(b.gidilen, []);
});

/* ---------- 5 engel() odeme.js ile aynı sonuç ---------- */
test('fyux9: fiyat-plan.js engel() odeme.js engel() ile aynı karar verir', () => {
  const al = (src) => { const i = src.indexOf('function engel(a) {'); const j = src.indexOf('\n  }\n', i); return src.slice(i, j + 4); };
  const fj = vm.runInNewContext(al(FJ) + ';engel', { Date, String, isNaN });
  const oj = vm.runInNewContext(al(OJ) + ';engel', { Date, String, isNaN });
  for (const a of [null, undefined, {}, { durum: 'aktif' }, { durum: 'iptal', donem_bitis: GELECEK }, { durum: 'iptal', donem_bitis: GECMIS },
    { durum: 'odenmedi', donem_bitis: '2099-01-01T00:00:00+03:00' }, { durum: 'odenmedi' }, { durum: 'bekliyor', donem_bitis: GELECEK }, { durum: 'iptal', donem_bitis: 'bozuk' }]) {
    assert.equal(fj(a), oj(a), JSON.stringify(a));
  }
});

/* ---------- 6 değişmeyecekler, CSS, ?v ---------- */
test('fyux9: yeni görünür dize yalnız rozet + Planını yönet (TR + EN); /odeme/durum credentials:omit, Bearer yok', () => {
  for (const dil of ['tr', 'en']) for (const s of [DIZE[dil].rozet, DIZE[dil].yonet, DIZE[dil].yol]) assert.ok(FJ.includes(`'${s}'`), s);
  assert.match(FJ, /credentials: 'omit'/);
  assert.ok(!/Authorization|Bearer|smc-oturum/.test(FJ));
  for (const dil of ['tr', 'en']) assert.ok(!SAYFA[dil].includes(DIZE[dil].rozet) && !SAYFA[dil].includes(DIZE[dil].yonet), 'HTML metni değişmez');
});

test('fyux9 FC: rozet "Önerilen" ile aynı ızgara yerinde; gizlenen işaret yer tutmaz; forced-colors kenar', () => {
  assert.ok(FC.includes('.pl-sayfa .pl-simdiki{grid-column:2;grid-row:1;justify-self:end}'));
  assert.ok(FC.includes('.pl-sayfa .pl-ust>[hidden]{display:none}'));
  const fc = FC.slice(FC.indexOf('@media (forced-colors:active){'));
  assert.ok(fc.includes('.pl-sayfa .pl-simdiki{border:1px solid CanvasText}'));
  /* .pl-ust>p:not(.pl-isaret) kuralı span rozete uymaz (açıklama satırı biçimi rozete geçmez) */
  assert.ok(FC.includes('.pl-sayfa .pl-ust>p:not(.pl-isaret){'));
});

test('fyux9 ?v: fiyat-plan.js fp6, fiyat-plan.css f19 (TR + EN + PIN), ust-hesap.js f37 (43 HTML + PIN); eski sürüm yok', () => {
  for (const dil of ['tr', 'en']) {
    assert.ok(SAYFA[dil].includes('/assets/fiyat-plan.js?v=fp6" defer'));
    assert.ok(SAYFA[dil].includes('/assets/fiyat-plan.css?v=f19"'));
    assert.ok(SAYFA[dil].includes('/assets/ust-hesap.js?v=f48" defer'));
    assert.ok(!/fiyat-plan\.js\?v=fp[45]"|fiyat-plan\.css\?v=f18"|ust-hesap\.js\?v=f36"/.test(SAYFA[dil]));
  }
  assert.match(PIN, /"fiyat-plan\.js": "fp6"/);
  assert.match(PIN, /"fiyat-plan\.css": "f19"/);
  assert.match(PIN, /"ust-hesap\.js": "f48"/);
});
