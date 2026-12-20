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
  for (const id of ['od-durum', 'od-kapali', 'od-aktif', 'od-dogrula', 'od-hata', 'od-donem-grup', 'oz-plan', 'oz-donem', 'oz-tutar', 'oz-yenile', 'od-ulke-k', 'od-tel-ipucu', 'od-plan-test-k', 'od-eposta',
    // F18-14 paket / ek kipi + kayıtlı fatura
    'od-plan-grup', 'od-paket-grup', 'od-ek-plan', 'od-ek-aktif', 'od-paket-kilit', 'od-pk-vr-tekli', 'od-pk-vr-besli', 'od-pk-vp-tekli', 'od-pk-vp-uclu', 'od-pk-vr-test',
    'oz-plan-e', 'oz-donem-e', 'od-kayitli-k', 'od-kayitli', 'od-kayitli-ozet', 'od-fatura-alan', 'h-od-plan', 'od-alt-not']) byId[id] = new E(id);
  for (const id of ['od-ek-aktif', 'od-paket-kilit', 'od-paket-grup', 'od-pk-vp-tekli', 'od-pk-vp-uclu', 'od-pk-vr-test', 'od-kayitli-k']) byId[id].hidden = true;
  for (const id of ['od-ek-plan', 'od-paket-grup', 'od-kayitli']) byId[id].disabled = true;
  byId['h-od-plan'].textContent = 'Plan ve fatura'; byId['od-alt-not'].textContent = 'Abonelik notu';
  byId['od-kayitli'].name = 'fatura';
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
  const radyo = { plan: ['basic', 'pro', 'test'].map((v) => new E('r-' + v, { name: 'plan', value: v })), donem: ['aylik', 'yillik'].map((v) => new E('r-' + v, { name: 'donem', value: v })),
    paket: ['vr_tekli', 'vr_besli', 'vp_tekli', 'vp_uclu', 'vr_test'].map((v) => new E('r-' + v, { name: 'paket', value: v })) };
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

// ---- F18-14: Viral paketi (tek seferlik) ve aylık Viral ek paketi ----
const PK = (...a) => ({ acik: true, paketler: a.map((anahtar) => ({ anahtar })), test: false });

test('F18-14 istemci fiyatları worker PAKET_KATALOG / VIRAL_EK ile aynı', async () => {
  const { PAKET_KATALOG, VIRAL_EK } = await import('./plans.js');
  const pk = JSON.parse(JS.match(/var PAKET\s*=\s*(\{.*?\});/s)[1]);
  const ek = JSON.parse(JS.match(/var EK\s*=\s*(\{.*?\});/s)[1]);
  assert.deepEqual(Object.keys(pk).sort(), Object.keys(PAKET_KATALOG).sort());
  for (const [k, v] of Object.entries(PAKET_KATALOG)) assert.deepEqual(pk[k], { adet: v.adet, tl: v.tl, usd: v.usd }, k);
  assert.deepEqual(ek, { adet: VIRAL_EK.adet, tl: VIRAL_EK.tl, usd: VIRAL_EK.usd });
});

test('F18-14 paket kipi: ?urun=paket&paket=vr_besli → plan grubu kapalı, yalnız satılabilir paketler, gönderim /odeme/paket', async () => {
  const s = kur({ search: '?urun=paket&paket=vr_besli', durum: { ok: true, acik: true, para: ['try'], test: false, paket: PK('vr_tekli', 'vr_besli') } });
  await s.bekle();
  assert.equal(s.f.hidden, false);
  assert.equal(s.secili('paket'), 'vr_besli');
  assert.deepEqual([s.byId['od-plan-grup'].hidden, s.byId['od-plan-grup'].disabled, s.byId['od-paket-grup'].hidden, s.byId['od-paket-grup'].disabled], [true, true, false, false]);
  assert.equal(s.byId['od-donem-grup'].hidden, true);
  assert.deepEqual(['od-pk-vr-tekli', 'od-pk-vr-besli', 'od-pk-vp-tekli', 'od-pk-vp-uclu', 'od-pk-vr-test'].map((id) => s.byId[id].hidden), [false, false, true, true, true]);
  assert.equal(s.radyo.paket.find((r) => r.value === 'vp_tekli').disabled, true);
  assert.equal(s.byId['oz-plan'].textContent, 'Viral · 5’li paket');
  assert.equal(s.byId['oz-tutar'].textContent, `${(1099).toLocaleString('tr-TR')} TL (KDV dahil)`);
  assert.match(s.byId['oz-donem'].textContent, /Tek seferlik/);
  assert.equal(s.byId['h-od-plan'].textContent, 'Viral paketi');
  assert.equal(s.elements.test.disabled, true);
  // abonelik varken de paket alınabilir; Pro paketleri sunucu listelerse görünür
  s.radyo.paket.find((r) => r.value === 'vr_tekli').checked = true;
  s.f.fire('change', { target: { name: 'paket' } });
  assert.equal(s.byId['oz-tutar'].textContent, '299 TL (KDV dahil)');
  s.doldur();
  assert.equal(s.gonder(), false);
  assert.equal(s.f.getAttribute('action'), 'https://api.test/odeme/paket');
  assert.equal(s.elements.access_token.value, TOKEN);

  const pro = kur({ lang: 'en', search: '?urun=paket&paket=vp_uclu', durum: { ok: true, acik: true, para: ['try', 'usd'], abonelik: { durum: 'aktif' }, paket: PK('vr_tekli', 'vr_besli', 'vp_tekli', 'vp_uclu') } });
  await pro.bekle();
  assert.equal(pro.f.hidden, false, 'aktif abonelik paket alımını engellemez');
  assert.equal(pro.secili('paket'), 'vp_uclu');
  assert.equal(pro.byId['oz-tutar'].textContent, '$49 (VAT included)');
  assert.equal(pro.byId['od-pk-vr-test'].hidden, true);
});

test('F18-14 paket kipi: kilitli → #od-paket-kilit; kapalı/boş liste → kapalı notu; vr_test yalnız yönetici + test modu + TL', async () => {
  let s = kur({ search: '?urun=paket', durum: { ok: true, acik: true, para: ['try'], paket: { acik: false, paketler: [], kilitli: true } } });
  await s.bekle();
  assert.equal(s.f.hidden, true);
  assert.equal(s.byId['od-paket-kilit'].hidden, false);
  s = kur({ search: '?urun=paket', durum: { ok: true, acik: true, para: ['try'], paket: { acik: false, paketler: [] } } });
  await s.bekle();
  assert.equal(s.f.hidden, true);
  assert.equal(s.byId['od-kapali'].hidden, false);
  const d = { ok: true, acik: true, para: ['try'], test: true, paket: { ...PK('vr_tekli', 'vr_besli', 'vr_test'), test: true } };
  s = kur({ search: '?urun=paket&paket=vr_test', durum: d, testModu: true, uye: { admin: false } });
  await s.bekle();
  assert.equal(s.byId['od-pk-vr-test'].hidden, true, 'yönetici değil');
  assert.equal(s.secili('paket'), 'vr_tekli');
  s = kur({ search: '?urun=paket&paket=vr_test', durum: d, testModu: true, uye: { admin: true } });
  await s.bekle();
  assert.equal(s.byId['od-pk-vr-test'].hidden, false);
  assert.equal(s.secili('paket'), 'vr_test');
  assert.equal(s.byId['oz-tutar'].textContent, '1 TL');
  assert.equal(s.elements.test.disabled, false, 'vr_test gönderiminde test=1 gider');
  assert.equal(s.kayit.fetch[0][0], 'https://api.test/odeme/durum?test=1');
  // test modunda (sandbox anahtarı) gerçek paketler de test=1 ile gider; yoksa sunucu 503 'ödeme kapalı' der
  s.radyo.paket.find((r) => r.value === 'vr_tekli').checked = true;
  s.f.fire('change', { target: { name: 'paket' } });
  assert.equal(s.byId['oz-tutar'].textContent, '299 TL (KDV dahil)');
  assert.equal(s.elements.test.disabled, false, 'test modunda vr_tekli de test=1 gönderir');
  s = kur({ search: '?urun=ek', durum: { ok: true, acik: true, para: ['try'], test: true, viral_ek: { acik: true, para: ['try'], abonelik: null } }, testModu: true, uye: { admin: true } });
  await s.bekle();
  assert.equal(s.f.hidden, false);
  assert.equal(s.elements.test.disabled, false, 'test modunda ek paket de test=1 gönderir');
});

test('F18-14 ek kipi: ?urun=ek → plan=viral açılır, aylık tutar, /odeme/sayfa; açık ek abonelik → #od-ek-aktif', async () => {
  const ve = { acik: true, para: ['try', 'usd'], abonelik: null };
  let s = kur({ search: '?urun=ek', durum: { ok: true, acik: true, para: ['try', 'usd'], abonelik: { durum: 'aktif' }, viral_ek: ve } });
  await s.bekle();
  assert.equal(s.f.hidden, false, 'ana plan aboneliği ek paketi engellemez');
  assert.equal(s.byId['od-ek-plan'].disabled, false);
  assert.deepEqual([s.byId['od-plan-grup'].disabled, s.byId['od-paket-grup'].disabled, s.byId['od-donem-grup'].hidden], [true, true, true]);
  assert.equal(s.byId['oz-tutar'].textContent, `${(1099).toLocaleString('tr-TR')} TL/ay (KDV dahil)`);
  assert.match(s.byId['oz-yenile'].textContent, /sonraki aya geçmez/);
  assert.equal(s.elements.test.disabled, true);
  s.doldur();
  assert.equal(s.gonder(), false);
  assert.equal(s.f.getAttribute('action'), 'https://api.test/odeme/sayfa');
  const en = kur({ lang: 'en', search: '?urun=ek', durum: { ok: true, acik: true, para: ['try', 'usd'], viral_ek: ve } });
  await en.bekle();
  assert.equal(en.byId['oz-tutar'].textContent, '$25/month (VAT included)');
  for (const abonelik of [{ durum: 'aktif' }, { durum: 'iptal', donem_bitis: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 19).replace('T', ' ') }]) {
    s = kur({ search: '?urun=ek', durum: { ok: true, acik: true, para: ['try'], viral_ek: { ...ve, abonelik } } });
    await s.bekle();
    assert.equal(s.f.hidden, true);
    assert.equal(s.byId['od-ek-aktif'].hidden, false);
  }
  s = kur({ search: '?urun=ek', durum: { ok: true, acik: true, para: ['try'], viral_ek: { acik: false, para: [], abonelik: null } } });
  await s.bekle();
  assert.equal(s.f.hidden, true);
  assert.equal(s.byId['od-kapali'].hidden, false);
});

test('F18-14 kayıtlı fatura: varsa işaretli gelir, alanlar gizli+kapalı, doğrulama atlanır; kaldırılınca alanlar döner', async () => {
  const fk = { ad: 'Ayşe', soyad: 'Yılmaz', sehir: 'İstanbul', ulke: 'Türkiye', adres_kisa: 'Atatürk Cad…', tckn_son4: '1234' };
  const s = kur({ durum: { ok: true, acik: true, para: ['try'], fatura_kayitli: fk } });
  await s.bekle();
  assert.equal(s.byId['od-kayitli-k'].hidden, false);
  assert.equal(s.byId['od-kayitli'].checked, true);
  assert.equal(s.byId['od-fatura-alan'].hidden, true);
  assert.equal(s.elements.ad.disabled, true);
  assert.equal(s.byId['od-kayitli-ozet'].textContent, 'Ayşe Yılmaz · Atatürk Cad… · İstanbul · TCKN …1234');
  s.elements.onbilgi.checked = true; s.elements.mesafeli.checked = true;
  assert.equal(s.gonder(), false, 'kayıtlı faturayla boş alanlar engel değil');
  s.byId['od-kayitli'].checked = false;
  s.f.fire('change', { target: { name: 'fatura' } });
  assert.equal(s.byId['od-fatura-alan'].hidden, false);
  assert.equal(s.elements.ad.disabled, false);
  assert.equal(s.elements.ulke.disabled, true, 'TL ödemede ülke kapalı kalır');
  const yok = kur({});
  await yok.bekle();
  assert.equal(yok.byId['od-kayitli-k'].hidden, true);
  assert.equal(yok.byId['od-kayitli'].disabled, true);
});
