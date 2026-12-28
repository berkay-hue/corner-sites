/* fiyat-plan.js ödeme bağlantıları (progressive enhancement): gerçek betik vm'de, gerçek fiyat sayfalarındaki
   "Satın al" bağlantılarıyla çalıştırılır. /odeme/durum acik + sayfanın para birimi varsa href /odeme?.. (EN /en/checkout?..)
   olur ve tıklama 'smc-odeme-sec'e odeme.js'in okuduğu {plan, donem} biçimini yazar; aksi hâlde iletişim href'i kalır. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), 'utf8');
const JS = oku('assets/fiyat-plan.js');
const ODEME_JS = oku('assets/odeme.js');
const SAYFA = { tr: oku('fiyatlar.html'), en: oku('en/pricing.html') };

/* Sayfadaki plan kartları: her h2#pl-* ile sonraki h2'ye kadar olan data-donem'li bağlantılar */
function kartlar(html) {
  return html.split(/<h2 id="/).slice(1).map((par) => ({
    id: par.slice(0, par.indexOf('"')),
    linkler: [...par.matchAll(/<a\b[^>]*\bdata-donem="(ay|yil)"[^>]*>/g)].map((m) => ({
      donem: m[1], href: m[0].match(/href="([^"]*)"/)[1],
    })),
  }));
}

/* Sahte saat: betiğin setTimeout'u sanal zamanda çalışır (ilerle(ms)); 6 sn'lik iptal ve 1,5 sn'lik bekleme gerçek beklemeden sınanır.
   ertele: true → /odeme/durum yanıtı elle verilir (coz(yanit) / red(hata)); location.assign gidilen adresleri toplar. */
function ortam(dil, yanit, { test = false, ertele = false } = {}) {
  const linkler = [], cagri = [], ss = {}, gidilen = [];
  let simdi = 0, sayac = 0; const zaman = new Map();
  const saat = {
    setTimeout: (f, ms) => { const id = ++sayac; zaman.set(id, { f, t: simdi + (ms || 0) }); return id; },
    clearTimeout: (id) => { zaman.delete(id); },
    ilerle: (ms) => { const son = simdi + ms; for (;;) { const s = [...zaman.entries()].filter(([, z]) => z.t <= son).sort((a, b) => a[1].t - b[1].t)[0]; if (!s) break; zaman.delete(s[0]); simdi = s[1].t; s[1].f(); } simdi = son; },
  };
  let coz, red;
  for (const k of kartlar(SAYFA[dil])) {
    const kart = { querySelector: (s) => (s === 'h2[id]' ? { id: k.id } : null) };
    for (const l of k.linkler) {
      const at = { 'data-donem': l.donem, href: l.href }, dinle = {};
      linkler.push({
        kart: k.id, at, dinle,
        getAttribute: (a) => (a in at ? at[a] : null),
        setAttribute: (a, v) => { at[a] = String(v); },
        removeAttribute: (a) => { delete at[a]; },
        addEventListener: (t, f) => { (dinle[t] ||= []).push(f); },
        closest: (s) => (s === '.pl-kart' ? kart : null),
      });
    }
  }
  /* dönem seçici (fyux8): Aylık/Yıllık düğmeleri; sec() data-donem'li bağlantıların hidden'ını yazar */
  const dugme = (v, b) => { const at = { 'data-secim': v, 'aria-pressed': String(b) }; return { at, getAttribute: (a) => (a in at ? at[a] : null), setAttribute: (a, x) => { at[a] = String(x); } }; };
  const secici = { ay: dugme('ay', true), yil: dugme('yil', false) }, grupDinle = {};
  const grup = { hidden: true, addEventListener: (t, f) => { (grupDinle[t] ||= []).push(f); }, setAttribute: () => {} };
  const donemSec = (v) => { for (const f of grupDinle.click) f({ target: { closest: (q) => (q === '[data-secim]' ? secici[v] : null) } }); };
  const document = {
    documentElement: { lang: dil },
    querySelectorAll: (s) => ({ '.pl-kart a[data-donem]': linkler, '[data-donem]': linkler, '[data-pl-donem]': [grup], '[data-pl-donem] [data-secim]': [secici.ay, secici.yil] }[s] || []),
    querySelector: (s) => (s === 'meta[name="api-base"]' ? { content: 'https://api.socialmediacorner.co' } : null),
  };
  const fetch = (url, opt) => {
    cagri.push({ url, opt });
    if (ertele) {
      const cevap = (y) => ({ ok: y.status === 200, status: y.status, json: () => Promise.resolve(y.body) });
      return new Promise((ok, no) => { coz = (y) => ok(cevap(y)); red = no; });
    }
    if (yanit instanceof Error) return Promise.reject(yanit);
    return Promise.resolve({ ok: yanit.status === 200, status: yanit.status, json: () => Promise.resolve(yanit.body) });
  };
  const c = {
    document, fetch, AbortController, setTimeout: saat.setTimeout, clearTimeout: saat.clearTimeout, JSON,
    location: { assign: (u) => { gidilen.push({ u, t: simdi }); } },
    localStorage: { getItem: (k) => (k === 'smc_odeme_test' && test ? '1' : null) },
    sessionStorage: { setItem: (k, v) => { ss[k] = v; }, getItem: (k) => ss[k] ?? null },
  };
  vm.runInNewContext(JS, c);
  return { linkler, cagri, ss, gidilen, saat, donemSec, coz: (y) => coz(y), red: (e) => red(e), simdi: () => simdi };
}
/* Satın al tıklaması: düz sol tık (ya da değiştirici tuşlu) — dönen olay preventDefault edildi mi */
function tikla(l, ek = {}) {
  const e = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...ek };
  for (const f of l.dinle.click || []) f(e);
  return e;
}
const bekle = () => new Promise((r) => setTimeout(r, 5));
const hrefler = (o) => o.linkler.map((l) => l.at.href);
const iletisim = (dil) => kartlar(SAYFA[dil]).flatMap((k) => k.linkler.map((l) => l.href));

test('HTML: Basic/Pro aylık+yıllık bağlantıları varsayılan olarak iletişim formuna gider (JS yokken)', () => {
  for (const dil of ['tr', 'en']) {
    const k = kartlar(SAYFA[dil]).filter((x) => x.linkler.length);
    assert.deepEqual(k.map((x) => x.id), ['pl-basic', 'pl-pro'], dil);
    for (const x of k) assert.deepEqual(x.linkler.map((l) => l.donem), ['ay', 'yil']);
    for (const h of iletisim(dil)) assert.match(h, /^https:\/\/socialmediacorner\.co\/(en\/contact|iletisim)\?konu=/);
  }
});

test('TR: acik + try → /odeme?plan&donem, tıklama smc-odeme-sec yazar (odeme.js biçimi)', async () => {
  const o = ortam('tr', { status: 200, body: { ok: true, acik: true, test: false, para: ['try'], abonelik: null } });
  await bekle();
  assert.equal(o.cagri.length, 1);
  assert.equal(o.cagri[0].url, 'https://api.socialmediacorner.co/odeme/durum');
  assert.equal(o.cagri[0].opt.credentials, 'omit');
  assert.deepEqual(hrefler(o), ['/odeme?plan=basic&donem=aylik', '/odeme?plan=basic&donem=yillik', '/odeme?plan=pro&donem=aylik', '/odeme?plan=pro&donem=yillik']);
  const pro = o.linkler[3];
  for (const f of pro.dinle.click) f({});
  assert.deepEqual(JSON.parse(o.ss['smc-odeme-sec']), { plan: 'pro', donem: 'yillik' });
  /* odeme.js aynı anahtarı ve alanları okur */
  assert.ok(ODEME_JS.includes("sessionStorage.getItem('smc-odeme-sec')"));
  assert.match(ODEME_JS, /s\.plan[\s\S]*s\.donem/);
});

test('EN: acik + usd → /en/checkout; yalnız try varsa iletişim bağlantısı kalır', async () => {
  const a = ortam('en', { status: 200, body: { ok: true, acik: true, para: ['try', 'usd'], abonelik: null } });
  await bekle();
  assert.deepEqual(hrefler(a), ['/en/checkout?plan=basic&donem=aylik', '/en/checkout?plan=basic&donem=yillik', '/en/checkout?plan=pro&donem=aylik', '/en/checkout?plan=pro&donem=yillik']);
  const b = ortam('en', { status: 200, body: { ok: true, acik: true, para: ['try'], abonelik: null } });
  await bekle();
  assert.deepEqual(hrefler(b), iletisim('en'));
});

test('kapalı (acik:false, 503 odeme_kapali), ağ hatası, bozuk yanıt → iletişim bağlantısı aynen kalır', async () => {
  for (const y of [
    { status: 200, body: { ok: true, acik: false, para: ['try'] } },
    { status: 503, body: { error: 'odeme_kapali' } },
    { status: 200, body: { ok: true, acik: true } },
    new Error('ağ'),
  ]) {
    const o = ortam('tr', y);
    await bekle();
    assert.deepEqual(hrefler(o), iletisim('tr'));
    /* yanıttan sonra tıklama tarayıcıya bırakılır (iletişim formu), seçim yazılmaz, meşgul görünüm yok */
    const e = tikla(o.linkler[2]);
    assert.equal(e.defaultPrevented, false);
    assert.equal(o.ss['smc-odeme-sec'], undefined);
    assert.equal(o.linkler[2].at['aria-busy'], undefined);
    assert.deepEqual(o.gidilen, []);
  }
});

test('smc_odeme_test=1 → /odeme/durum?test=1', async () => {
  const o = ortam('tr', { status: 200, body: { ok: true, acik: true, test: true, para: ['try'] } }, { test: true });
  await bekle();
  assert.equal(o.cagri[0].url, 'https://api.socialmediacorner.co/odeme/durum?test=1');
  assert.equal(hrefler(o)[0], '/odeme?plan=basic&donem=aylik');
});

/* ---- fyux8 (HI-9): /odeme/durum beklenirken gelen "Satın al" tıklaması ---- */
const ACIK = { status: 200, body: { ok: true, acik: true, test: false, para: ['try', 'usd'], abonelik: null } };

test('fyux8 HI-9: yanıt beklenirken tıklama iletişim formuna gitmez; 1 sn gecikmeli açık yanıtta /odeme?plan=…’ya gider, seçim yazılır', async () => {
  for (const [dil, yol] of [['tr', '/odeme'], ['en', '/en/checkout']]) {
    const o = ortam(dil, null, { ertele: true });
    o.saat.ilerle(500); /* açılıştan 0,5 sn sonra dokunuş */
    const pro = o.linkler[2];
    const e = tikla(pro);
    assert.equal(e.defaultPrevented, true, dil + ': bekleme sırasında iletişim formuna gidilmez');
    assert.equal(pro.at['aria-busy'], 'true', 'beklerken meşgul görünüm (studyo-hesap.css .btn[aria-busy] göstergesi)');
    assert.deepEqual(o.gidilen, []);
    o.saat.ilerle(500); /* yanıt 1. saniyede */
    o.coz(ACIK); await bekle();
    assert.deepEqual(o.gidilen.map((g) => g.u), [yol + '?plan=pro&donem=aylik']);
    assert.equal(o.gidilen[0].t, 1000, 'yanıt gelir gelmez');
    assert.deepEqual(JSON.parse(o.ss['smc-odeme-sec']), { plan: 'pro', donem: 'aylik' });
    o.saat.ilerle(5000);
    assert.equal(o.gidilen.length, 1, 'bekleme süresi dolunca ikinci kez gidilmez');
  }
});

test('fyux8 HI-9 (inceleme 2): beklerken dönem değişirse bekleme biter; gizlenen dönemin adresine gidilmez, yeni dokunuş yeniden bekler', async () => {
  const o = ortam('tr', null, { ertele: true });
  o.saat.ilerle(300);
  const proAy = o.linkler[2], proYil = o.linkler[3];
  assert.equal(proAy.at['data-donem'], 'ay'); assert.equal(proYil.at['data-donem'], 'yil');
  assert.equal(tikla(proAy).defaultPrevented, true);
  assert.equal(proAy.at['aria-busy'], 'true');
  o.saat.ilerle(400);
  o.donemSec('yil');
  assert.equal(proAy.hidden, true, 'aylık bağlantı gizlendi');
  assert.equal(proAy.at['aria-busy'], undefined, 'meşgul görünüm kalkar');
  o.saat.ilerle(1200); /* ilk dokunuşun 1,5 sn sınırı geçti */
  assert.deepEqual(o.gidilen, [], 'gizlenen aylık adrese (ne iletişim ne ödeme) gidilmez');
  assert.equal(tikla(proYil).defaultPrevented, true, 'yıllık dokunuş yeniden bekler');
  o.coz(ACIK); await bekle();
  assert.deepEqual(o.gidilen.map((g) => g.u), ['/odeme?plan=pro&donem=yillik']);
  assert.deepEqual(JSON.parse(o.ss['smc-odeme-sec']), { plan: 'pro', donem: 'yillik' });
  /* aynı dönem yeniden seçilirse bekleme etkilenmez */
  const o2 = ortam('tr', null, { ertele: true });
  o2.donemSec('yil');
  const yil2 = o2.linkler[3];
  assert.equal(tikla(yil2).defaultPrevented, true);
  o2.donemSec('yil');
  assert.equal(yil2.at['aria-busy'], 'true', 'aynı düğmeye yeniden basmak beklemeyi bozmaz');
  o2.saat.ilerle(200);
  o2.coz(ACIK); await bekle();
  assert.deepEqual(o2.gidilen.map((g) => g.u), ['/odeme?plan=pro&donem=yillik']);
});

test('fyux8 HI-9: yanıt 1,5 sn içinde gelmezse bugünkü yedek adrese (iletişim formu) gidilir; geç gelen yanıt ikinci gidiş yapmaz', async () => {
  const o = ortam('tr', null, { ertele: true });
  o.saat.ilerle(500);
  const basicYil = o.linkler[1];
  const eski = basicYil.at.href;
  assert.equal(tikla(basicYil).defaultPrevented, true);
  o.saat.ilerle(1499);
  assert.deepEqual(o.gidilen, [], '1,5 sn dolmadan gidilmez');
  o.saat.ilerle(1);
  assert.deepEqual(o.gidilen, [{ u: eski, t: 2000 }], 'tıklamadan 1,5 sn sonra iletişim adresi (bugünkü yedek)');
  assert.match(eski, /^https:\/\/socialmediacorner\.co\/iletisim\?konu=Basic/);
  assert.equal(o.ss['smc-odeme-sec'], undefined, 'ödeme seçimi yazılmaz');
  o.coz(ACIK); await bekle(); /* 3. sn'de gelen yanıt */
  assert.equal(o.gidilen.length, 1);
});

test('fyux8 HI-9: kapalı / hata yanıtı beklerken gelirse hemen iletişim adresine gidilir', async () => {
  for (const son of [(o) => o.coz({ status: 503, body: { error: 'odeme_kapali' } }), (o) => o.coz({ status: 200, body: { ok: true, acik: false, para: ['try'] } }), (o) => o.red(new Error('ağ'))]) {
    const o = ortam('tr', null, { ertele: true });
    const pro = o.linkler[2], eski = pro.at.href;
    tikla(pro);
    o.saat.ilerle(300);
    son(o); await bekle();
    assert.deepEqual(o.gidilen, [{ u: eski, t: 300 }]);
    assert.equal(o.ss['smc-odeme-sec'], undefined);
  }
});

test('fyux8 HI-9: değiştirici tuşlu / orta tık engellenmez; ikinci tıklama hedefi değiştirir ama bekleme uzamaz', async () => {
  const o = ortam('tr', null, { ertele: true });
  for (const ek of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) assert.equal(tikla(o.linkler[0], ek).defaultPrevented, false, JSON.stringify(ek));
  assert.equal(o.linkler[0].at['aria-busy'], undefined);
  tikla(o.linkler[0]); o.saat.ilerle(1000);
  tikla(o.linkler[3]);
  assert.equal(o.linkler[0].at['aria-busy'], undefined, 'önceki meşgul işaret kalkar');
  assert.equal(o.linkler[3].at['aria-busy'], 'true');
  o.saat.ilerle(500);
  assert.equal(o.gidilen.length, 1, 'süre ilk tıklamadan sayılır (en çok 1,5 sn)');
  assert.match(o.gidilen[0].u, /konu=Pro%20%E2%80%93%20Y%C4%B1ll%C4%B1k/);
});

test('fyux8 HI-9: 6 sn iptal sınırı korunur; iptal sonrası tıklama tarayıcıya kalır', async () => {
  const o = ortam('tr', null, { ertele: true });
  o.saat.ilerle(6000);
  o.red(new Error('AbortError')); await bekle();
  assert.equal(tikla(o.linkler[2]).defaultPrevented, false);
  assert.deepEqual(o.gidilen, []);
});

test('fyux8 HI-9: hedef adresler bugünküyle aynı (yalnız zamanlama değişti)', async () => {
  const a = ortam('tr', ACIK); await bekle();
  assert.deepEqual(hrefler(a), ['/odeme?plan=basic&donem=aylik', '/odeme?plan=basic&donem=yillik', '/odeme?plan=pro&donem=aylik', '/odeme?plan=pro&donem=yillik']);
  /* açık yanıttan sonra düz tık tarayıcıya bırakılır, seçim yazılır (önceki davranış) */
  const e = tikla(a.linkler[0]);
  assert.equal(e.defaultPrevented, false);
  assert.deepEqual(JSON.parse(a.ss['smc-odeme-sec']), { plan: 'basic', donem: 'aylik' });
  assert.match(JS, /var BEKLE = 1500;/);
  assert.match(JS, /setTimeout\(function \(\) \{ if \(ac\) ac\.abort\(\); \}, 6000\)/);
});
