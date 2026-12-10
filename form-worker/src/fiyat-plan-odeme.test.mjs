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

function ortam(dil, yanit, { test = false } = {}) {
  const linkler = [], cagri = [], ss = {};
  for (const k of kartlar(SAYFA[dil])) {
    const kart = { querySelector: (s) => (s === 'h2[id]' ? { id: k.id } : null) };
    for (const l of k.linkler) {
      const at = { 'data-donem': l.donem, href: l.href }, dinle = {};
      linkler.push({
        kart: k.id, at, dinle,
        getAttribute: (a) => (a in at ? at[a] : null),
        setAttribute: (a, v) => { at[a] = String(v); },
        addEventListener: (t, f) => { (dinle[t] ||= []).push(f); },
        closest: (s) => (s === '.pl-kart' ? kart : null),
      });
    }
  }
  const document = {
    documentElement: { lang: dil },
    querySelectorAll: (s) => (s === '.pl-kart a[data-donem]' ? linkler : []),
    querySelector: (s) => (s === 'meta[name="api-base"]' ? { content: 'https://api.socialmediacorner.co' } : null),
  };
  const fetch = (url, opt) => {
    cagri.push({ url, opt });
    if (yanit instanceof Error) return Promise.reject(yanit);
    return Promise.resolve({ ok: yanit.status === 200, status: yanit.status, json: () => Promise.resolve(yanit.body) });
  };
  const c = {
    document, fetch, AbortController, setTimeout, clearTimeout, JSON,
    localStorage: { getItem: (k) => (k === 'smc_odeme_test' && test ? '1' : null) },
    sessionStorage: { setItem: (k, v) => { ss[k] = v; }, getItem: (k) => ss[k] ?? null },
  };
  vm.runInNewContext(JS, c);
  return { linkler, cagri, ss };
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
    assert.ok(o.linkler.every((l) => !l.dinle.click));
  }
});

test('smc_odeme_test=1 → /odeme/durum?test=1', async () => {
  const o = ortam('tr', { status: 200, body: { ok: true, acik: true, test: true, para: ['try'] } }, { test: true });
  await bekle();
  assert.equal(o.cagri[0].url, 'https://api.socialmediacorner.co/odeme/durum?test=1');
  assert.equal(hrefler(o)[0], '/odeme?plan=basic&donem=aylik');
});
