// node --test src/odeme-davranis.test.mjs — assets/odeme.js davranışı (vm + küçük sahte DOM):
// ödeme kapalı/açık, engelleyen abonelik, test planı yalnız yönetici, istemci doğrulaması, gönderimde action + access_token.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const JS = readFileSync(new URL('../../sites/app.socialmediacorner.co/assets/odeme.js', import.meta.url), 'utf8');
const TOKEN = 'A'.repeat(43);
const ALANLAR = ['ad', 'soyad', 'tel', 'tckn', 'vkn', 'adres', 'sehir', 'ulke', 'onbilgi', 'mesafeli', 'para', 'test', 'access_token'];

function kur({ durum = { ok: true, acik: true, para: ['try'], test: false }, durumOk = true, lang = 'tr', search = '', uye = null, oturum = TOKEN, testModu = false, sec = null } = {}) {
  const doc = { activeElement: null };
  class E {
    constructor(id, ek = {}) { Object.assign(this, { id, hidden: false, disabled: false, value: '', checked: false, attrs: {}, ev: {}, _t: '' }, ek); }
    set textContent(v) { this._t = String(v); }
    get textContent() { return this._t; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(t, fn) { (this.ev[t] = this.ev[t] || []).push(fn); }
    fire(t, e) { (this.ev[t] || []).forEach((fn) => fn.call(this, e)); }
    focus() { doc.activeElement = this; }
    closest() { return this._kap || null; }
  }
  const byId = {};
  for (const id of ['od-durum', 'od-kapali', 'od-aktif', 'od-dogrula', 'od-hata', 'od-donem-grup', 'oz-plan', 'oz-donem', 'oz-tutar', 'oz-yenile', 'od-ulke-k', 'od-tel-ipucu', 'od-plan-test-k', 'od-eposta']) byId[id] = new E(id);
  for (const id of ['od-kapali', 'od-aktif', 'od-dogrula', 'od-hata', 'od-plan-test-k']) byId[id].hidden = true; // HTML'deki gibi
  byId['od-durum'].setAttribute('aria-busy', 'true');
  const elements = {};
  for (const n of ALANLAR) {
    const el = new E('f-' + n, { name: n });
    const hata = new E('hata-' + n);
    el._kap = { querySelector: (s) => (s === '.alan-hata' ? hata : null) };
    el._hata = hata;
    elements[n] = el;
  }
  const radyo = { plan: ['basic', 'pro', 'test'].map((v) => new E('r-' + v, { name: 'plan', value: v })), donem: ['aylik', 'yillik'].map((v) => new E('r-' + v, { name: 'donem', value: v })) };
  const btn = new E('btn'); btn.textContent = 'Ödemeye geç';
  const f = new E('f-odeme', { elements });
  f.hidden = true;
  f.querySelector = (s) => {
    if (s === '[type="submit"]') return btn;
    let m = s.match(/^input\[name="(\w+)"\]\[value="(\w+)"\]$/);
    if (m) return (radyo[m[1]] || []).find((r) => r.value === m[2]) || null;
    m = s.match(/^input\[name="(\w+)"\]:checked$/);
    if (m) return (radyo[m[1]] || []).find((r) => r.checked) || null;
    return null;
  };
  // radyo seçimi tektir
  for (const grup of Object.values(radyo)) for (const r of grup) {
    let c = false;
    Object.defineProperty(r, 'checked', { get: () => c, set: (v) => { if (v) grup.forEach((o) => { if (o !== r) o._c(false); }); c = !!v; } });
    r._c = (v) => { c = v; };
  }
  byId['f-odeme'] = f;
  Object.assign(doc, {
    documentElement: { lang },
    getElementById: (id) => byId[id] || null,
    querySelector: (s) => (s === 'meta[name="api-base"]' ? { content: 'https://api.test/' } : null),
    ev: {}, addEventListener(t, fn) { (this.ev[t] = this.ev[t] || []).push(fn); },
  });
  const depo = (ilk) => { const m = new Map(Object.entries(ilk)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
  const ss = depo({ ...(oturum && { 'smc-oturum': oturum }), ...(sec && { 'smc-odeme-sec': JSON.stringify(sec) }) });
  const ls = depo(testModu ? { smc_odeme_test: '1' } : {});
  const kayit = { fetch: [], reload: 0 };
  const win = { sessionStorage: ss, localStorage: ls, ev: {}, addEventListener(t, fn) { (this.ev[t] = this.ev[t] || []).push(fn); }, ...(uye && { smcUye: uye }) };
  const ctx = {
    window: win, document: doc, sessionStorage: ss, localStorage: ls, URLSearchParams, JSON, Date, String, isNaN,
    location: { search, reload: () => { kayit.reload++; } },
    fetch: (url, opt) => { kayit.fetch.push([url, opt]); return Promise.resolve({ ok: durumOk, json: () => Promise.resolve(durum) }); },
  };
  vm.runInNewContext(JS, ctx);
  const bekle = () => new Promise((r) => setTimeout(r, 0));
  const doldur = (o = {}) => {
    Object.assign(elements.ad, { value: 'Ayşe' }); elements.soyad.value = 'Yılmaz'; elements.tel.value = '0532 123 45 67';
    elements.adres.value = 'Atatürk Cad. No 1 Kadıköy'; elements.sehir.value = 'İstanbul';
    elements.onbilgi.checked = true; elements.mesafeli.checked = true;
    for (const [k, v] of Object.entries(o)) elements[k][typeof v === 'boolean' ? 'checked' : 'value'] = v;
  };
  const gonder = () => { let engel = false; f.fire('submit', { preventDefault() { engel = true; } }); return engel; };
  return { byId, f, elements, radyo, btn, kayit, bekle, doldur, gonder, win, secili: (ad) => (radyo[ad].find((r) => r.checked) || {}).value };
}

test('ödeme kapalı (acik:false, 503) → form gizli, iletişim notu görünür, durum satırı meşgul değil', async () => {
  for (const o of [{ durum: { ok: true, acik: false, para: [] } }, { durumOk: false, durum: { error: 'odeme_kapali' } }]) {
    const s = kur(o);
    await s.bekle();
    assert.equal(s.f.hidden, true);
    assert.equal(s.byId['od-kapali'].hidden, false);
    assert.equal(s.byId['od-durum'].hidden, true);
    assert.equal(s.byId['od-durum'].getAttribute('aria-busy'), null);
  }
  // EN sayfada usd yoksa da kapalı
  const en = kur({ lang: 'en', durum: { ok: true, acik: true, para: ['try'] } });
  await en.bekle();
  assert.equal(en.f.hidden, false, 'EN usd yoksa TRY ile açılır');
  assert.equal(en.elements.para.value, 'try');
});

test('aktif ya da dönemi süren iptal abonelik → form gizli, #od-aktif görünür; süresi geçmiş iptal engellemez', async () => {
  const ileri = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 19).replace('T', ' ');
  const geri = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 19).replace('T', ' ');
  for (const abonelik of [{ durum: 'aktif' }, { durum: 'iptal', donem_bitis: ileri }, { durum: 'odenmedi', donem_bitis: ileri }]) {
    const s = kur({ durum: { ok: true, acik: true, para: ['try'], abonelik } });
    await s.bekle();
    assert.equal(s.f.hidden, true, JSON.stringify(abonelik));
    assert.equal(s.byId['od-aktif'].hidden, false);
  }
  const s = kur({ durum: { ok: true, acik: true, para: ['try'], abonelik: { durum: 'iptal', donem_bitis: geri } } });
  await s.bekle();
  assert.equal(s.f.hidden, false);
  assert.equal(s.byId['od-aktif'].hidden, true);
});

test('seçim: ?plan=pro&donem=yillik özet + KDV dahil tutar; sessionStorage seçimi; bozuk seçim → Basic aylık; EN usd', async () => {
  let s = kur({ search: '?plan=pro&donem=yillik' });
  await s.bekle();
  assert.deepEqual([s.secili('plan'), s.secili('donem')], ['pro', 'yillik']);
  assert.equal(s.byId['oz-plan'].textContent, 'Pro');
  assert.equal(s.byId['oz-tutar'].textContent, `${(34046).toLocaleString('tr-TR')} TL (KDV dahil)`);
  s = kur({ sec: { plan: 'pro', donem: 'aylik' } });
  await s.bekle();
  assert.deepEqual([s.secili('plan'), s.secili('donem')], ['pro', 'aylik']);
  s = kur({ search: '?plan=gold&donem=haftalik' });
  await s.bekle();
  assert.deepEqual([s.secili('plan'), s.secili('donem')], ['basic', 'aylik']);
  s = kur({ lang: 'en', durum: { ok: true, acik: true, para: ['try', 'usd'] }, search: '?plan=basic&donem=yillik' });
  await s.bekle();
  assert.equal(s.elements.para.value, 'usd');
  assert.equal(s.byId['oz-tutar'].textContent, '$402 (VAT included)');
  assert.equal(s.byId['od-ulke-k'].hidden, false);
});

test('test planı: yönetici + test modu + sunucu test:true ise seçilir; yönetici olmayan ?plan=test → Basic, test alanı kapalı', async () => {
  const durum = { ok: true, acik: true, para: ['try'], test: true };
  let s = kur({ durum, testModu: true, search: '?plan=test', uye: { email: 'a@b.co', name: 'A B', admin: true } });
  await s.bekle();
  assert.equal(s.kayit.fetch[0][0], 'https://api.test/odeme/durum?test=1');
  assert.equal(s.secili('plan'), 'test');
  assert.equal(s.byId['od-plan-test-k'].hidden, false);
  assert.equal(s.elements.test.disabled, false);
  assert.equal(s.byId['oz-tutar'].textContent, '1 TL');
  assert.equal(s.byId['od-donem-grup'].disabled, true);
  s = kur({ durum, testModu: true, search: '?plan=test', uye: { email: 'm@b.co', name: 'M', admin: false } });
  await s.bekle();
  assert.equal(s.secili('plan'), 'basic');
  assert.equal(s.byId['od-plan-test-k'].hidden, true);
  s = kur({ search: '?plan=test' });
  await s.bekle();
  assert.equal(s.secili('plan'), 'basic');
  assert.equal(s.elements.test.disabled, true);
});

test('doğrulama: bozuk telefon ve işaretsiz onay gönderimi durdurur, özet + alan hatası; düzeltince hata silinir', async () => {
  const s = kur();
  await s.bekle();
  s.doldur({ tel: '12345', mesafeli: false });
  assert.equal(s.gonder(), true);
  assert.equal(s.byId['od-hata'].hidden, false);
  assert.equal(s.byId['od-hata'].textContent, 'Formda düzeltilmesi gereken 2 alan var.');
  assert.equal(s.elements.tel.getAttribute('aria-invalid'), 'true');
  assert.equal(s.elements.tel._hata.textContent, 'Cep telefonunu 05xx xxx xx xx biçiminde yaz.');
  assert.equal(s.elements.mesafeli.getAttribute('aria-invalid'), 'true');
  assert.equal(s.f.getAttribute('action'), null);
  assert.equal(s.elements.access_token.value, '');
  s.f.fire('input', { target: s.elements.tel });
  assert.equal(s.elements.tel.getAttribute('aria-invalid'), null);
  // TRY'de yabancı numara, 10 haneli TCKN, kısa adres de reddedilir
  s.doldur({ tel: '+44 7700 900123', tckn: '1234567890', adres: 'kısa' });
  assert.equal(s.gonder(), true);
  assert.equal(s.byId['od-hata'].textContent, 'Formda düzeltilmesi gereken 3 alan var.');
});

test('geçerli gönderim: action API/odeme/sayfa, access_token oturum belirteci, düğme meşgul; pageshow belirteci siler; oturum yoksa yeniden yükler', async () => {
  let s = kur();
  await s.bekle();
  assert.equal(s.kayit.fetch[0][1].headers.Authorization, `Bearer ${TOKEN}`);
  s.doldur({ tckn: '12345678901' });
  assert.equal(s.gonder(), false);
  assert.equal(s.f.getAttribute('action'), 'https://api.test/odeme/sayfa');
  assert.equal(s.elements.access_token.value, TOKEN);
  assert.equal(s.byId['od-hata'].hidden, true);
  assert.deepEqual([s.btn.disabled, s.btn.getAttribute('aria-busy'), s.btn.textContent], [true, 'true', 'Ödeme sayfası açılıyor…']);
  s.win.ev.pageshow.forEach((fn) => fn());
  assert.equal(s.elements.access_token.value, '');
  assert.deepEqual([s.btn.disabled, s.btn.getAttribute('aria-busy'), s.btn.textContent], [false, null, 'Ödemeye geç']);
  s = kur({ oturum: null });
  await s.bekle();
  assert.equal(s.kayit.fetch[0][1].headers, undefined);
  s.doldur();
  assert.equal(s.gonder(), true);
  assert.equal(s.kayit.reload, 1);
  assert.equal(s.f.getAttribute('action'), null);
});

test('e-posta doğrulanmamış üye: uyarı görünür, düğme kapalı; ad/soyad üyeden dolar', async () => {
  const s = kur({ uye: { email: 'a@b.co', name: 'Ayşe Nur Yılmaz', email_verified: false } });
  await s.bekle();
  assert.equal(s.byId['od-dogrula'].hidden, false);
  assert.equal(s.btn.disabled, true);
  assert.deepEqual([s.elements.ad.value, s.elements.soyad.value, s.byId['od-eposta'].value], ['Ayşe Nur', 'Yılmaz', 'a@b.co']);
});
