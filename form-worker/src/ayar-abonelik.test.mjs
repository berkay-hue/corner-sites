// node --test src/ayar-abonelik.test.mjs — Ayarlar > Plan ve haklar: iyzico abonelik özeti, iki adımlı iptal, ?odeme= dönüşü.
// Statik: HTML kimlikleri (TR + EN), CSP kuralları (innerHTML/confirm yok), sürüm pini (MV hesap-ayar f12, hsux7). F18-14: Viral ek paketi bölümü (#ay-viral-ek, iptal {tur:'viral'}).
// vm: hesap-ayar.js küçük sahte DOM ile kurulur; durum metinleri, onay satırı, POST /odeme/iptal ve adres temizliği.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const JS = oku('assets/hesap-ayar.js');
const HESAP = oku('assets/smc-hesap.js');
const SAYFA = { tr: oku('hesap/ayarlar.html'), en: oku('en/hesap/settings.html') };
const VE_KIMLIK = ['ay-viral-ek', 've-durum', 've-tarih-ad', 've-tarih', 've-iptal-sira', 've-iptal-ac', 've-onay', 've-onay-metin', 've-iptal-evet', 've-vazgec', 've-sonuc'];
const KIMLIK = ['ay-abone', 'ab-plan', 'ab-donem', 'ab-durum', 'ab-tarih-ad', 'ab-tarih', 'ab-iptal-sira', 'ab-iptal-ac', 'ab-onay', 'ab-onay-metin', 'ab-iptal-evet', 'ab-vazgec', 'ab-sonuc'];

test('statik: iki sayfada aynı kimlikler, bölüm gizli başlar, sonuç satırı role=status', () => {
  for (const [dil, h] of Object.entries(SAYFA)) {
    for (const id of KIMLIK) assert.equal(h.split(`id="${id}"`).length, 2, `${dil}: #${id} tek`);
    assert.match(h, /<dl class="dokum" id="ay-abone" hidden>/, dil);
    assert.match(h, /id="ab-iptal-sira" hidden>/, dil);
    assert.match(h, /id="ab-onay" hidden>/, dil);
    assert.match(h, /<div class="bildirim" id="ab-sonuc" role="status" aria-live="polite"><\/div>/, dil);
    assert.match(h, /id="ab-iptal-ac" aria-expanded="false" aria-controls="ab-onay"/, dil);
    assert.ok(h.indexOf('id="ay-abone"') > h.indexOf('id="p-plan"') && h.indexOf('id="ay-abone"') < h.indexOf('id="p-gorunum"'), `${dil}: Plan sekmesinde`);
    assert.ok(!/style=|<script>|onclick=/.test(h.slice(h.indexOf('id="p-plan"'), h.indexOf('id="p-gorunum"'))), `${dil}: satır içi stil/betik yok`);
  }
  assert.match(SAYFA.en, />Cancel subscription</);
  assert.match(SAYFA.tr, />Aboneliği iptal et</);
});

test('statik: CSP ve sürüm', () => {
  assert.ok(!/innerHTML|insertAdjacentHTML|confirm\(|alert\(|prompt\(/.test(JS), 'innerHTML/confirm/alert yok');
  assert.match(JS, /istek\('\/odeme\/iptal','POST'\)/);
  assert.match(HESAP, /'hesap-ayar\.js':'f12'/);
  assert.match(JS, /istek\('\/odeme\/iptal','POST',\{tur:'viral'\}\)/);
  // hsux4: kullanıcı gelince AI etiketi tercihi de yeniden çizilir (aiGoster)
  assert.match(JS, /return \{dogrulaDurum:function\(\)\{dogrulaDurum\(\);aboneDurum\(\);if\(aiGoster\)aiGoster\(\)\}\};/);
});

/* ---- küçük sahte DOM ---- */
function kur({ abonelik, viral_ek, search = '', yanit } = {}) {
  const doc = { activeElement: null };
  class E {
    constructor(tag, id) { this.tagName = tag; this.id = id || ''; this.attrs = {}; this.children = []; this.hidden = false; this._t = ''; this.ev = {}; this.className = ''; this.parentNode = null; }
    set textContent(v) { this._t = String(v); this.children = []; }
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; }
    removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(t, f) { (this.ev[t] = this.ev[t] || []).push(f); }
    fire(t, e) { (this.ev[t] || []).forEach((f) => f.call(this, e || { preventDefault() {} })); }
    closest() { return this._kap || null; }
    focus() { doc.activeElement = this; }
  }
  const byId = {};
  for (const id of [...KIMLIK, ...VE_KIMLIK, 'h-ay-plan', 's-profil', 's-plan', 'p-profil', 'p-plan']) byId[id] = new E('div', id);
  const satir = new E('div'); satir.appendChild(byId['ab-tarih']);
  const veSatir = new E('div'); veSatir.appendChild(byId['ve-tarih']);
  const kap = new E('div');
  byId['s-profil'].setAttribute('aria-controls', 'p-profil'); byId['s-plan'].setAttribute('aria-controls', 'p-plan');
  byId['s-plan']._kap = kap; byId['p-plan'].hidden = true;
  for (const id of ['ay-abone', 'ab-iptal-sira', 'ab-onay', 'ay-viral-ek', 've-iptal-sira', 've-onay']) byId[id].hidden = true; // HTML'deki gibi gizli başlar
  const U = { email: 'a@b.co', ...(abonelik && { abonelik }), ...(viral_ek && { viral_ek }) };
  const kayit = { bildir: [], istek: [], genel: [], url: null, cikis: 0 };
  const C = {
    $: (s) => (s[0] === '#' ? byId[s.slice(1)] || null : null),
    $$: (s, r) => (r === kap ? [byId['s-profil'], byId['s-plan']] : []),
    el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; },
    t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m)) : s),
    dil: 'tr', ORNEK: false, perf() {}, hataYaz() {}, epostaBak() {}, ilkHata() {},
    bildir: (...a) => kayit.bildir.push(a),
    bosMu: (b) => b.getAttribute('aria-busy') === 'true',
    mesgul: (b) => { b.setAttribute('aria-busy', 'true'); return () => b.removeAttribute('aria-busy'); },
    zaman: setTimeout, notBirak() {}, gitYol() {}, yol: (x) => x, tokenSil() {}, dlgAc() {}, yerelTemizle() {}, depo() {},
    istek: (p, m, g) => { kayit.istek.push([p, m, g]); return Promise.resolve(yanit || { _s: 0, error: 'network' }); },
    genelHata: (j) => kayit.genel.push(j), oturumBitti: () => { kayit.cikis++; },
    koru: (k, f) => f(), kullanici: () => U, indirKur() {}, en() {},
  };
  const ctx = {
    window: {}, document: doc, Intl, Date,
    location: { search, pathname: '/hesap/ayarlar', hash: '' },
    history: { state: null, replaceState: (s, b, u) => { kayit.url = u; } },
  };
  vm.runInNewContext(JS, ctx);
  const m = ctx.window.ckModul['hesap-ayar'].kur(C);
  return { m, byId, U, kayit, doc };
}
const GELECEK = '2099-03-05 10:00:00';

test('vm: abonelik yoksa bölüm gizli kalır', () => {
  const { m, byId } = kur();
  m.dogrulaDurum();
  assert.equal(byId['ay-abone'].hidden, true);
  assert.equal(byId['ab-iptal-sira'].hidden, true);
});

test('vm: aktif abonelik özeti + iki adımlı iptal (ilk tık onay satırı, ikinci tık POST)', async () => {
  const yeni = { plan: 'pro', donem: 'yillik', para: 'try', durum: 'iptal', donem_bitis: GELECEK, iptal_zaman: '2099-01-01 00:00:00' };
  const { m, byId, U, kayit, doc } = kur({ abonelik: { plan: 'pro', donem: 'yillik', para: 'try', durum: 'aktif', donem_bitis: GELECEK }, yanit: { _s: 200, ok: true, abonelik: yeni } });
  m.dogrulaDurum();
  assert.equal(byId['ay-abone'].hidden, false);
  assert.equal(byId['ab-plan'].textContent, 'Pro');
  assert.equal(byId['ab-donem'].textContent, 'Yıllık');
  assert.equal(byId['ab-durum'].textContent, 'Etkin');
  assert.equal(byId['ab-tarih-ad'].textContent, 'Sonraki yenileme');
  assert.equal(byId['ab-tarih'].textContent, '5 Mart 2099');
  assert.equal(byId['ab-iptal-sira'].hidden, false);
  byId['ab-iptal-ac'].fire('click');
  assert.equal(kayit.istek.length, 0, 'ilk tık istek atmaz');
  assert.equal(byId['ab-onay'].hidden, false);
  assert.equal(byId['ab-iptal-ac'].getAttribute('aria-expanded'), 'true');
  assert.equal(byId['ab-onay-metin'].textContent, 'Emin misin? Planın 5 Mart 2099 tarihine kadar sürer.');
  assert.equal(doc.activeElement, byId['ab-iptal-evet']);
  byId['ab-iptal-evet'].fire('click');
  assert.deepEqual(kayit.istek, [['/odeme/iptal', 'POST', undefined]]);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(U.abonelik, yeni);
  assert.equal(byId['ab-onay'].hidden, true);
  assert.equal(byId['ab-iptal-sira'].hidden, true, 'iptal edilen abonelikte düğme yok');
  assert.equal(byId['ab-durum'].textContent, 'İptal edildi, 5 Mart 2099 tarihine kadar açık');
  assert.equal(byId['ab-tarih-ad'].textContent, 'Bitiş tarihi');
  assert.match(byId['ab-sonuc'].className, /bildirim-ok/);
  assert.match(byId['ab-sonuc'].textContent, /5 Mart 2099 tarihine kadar açık/);
});

test('vm: Vazgeç onay satırını kapatır; 502 iptal_edilemedi satırda kodla duyurulur', async () => {
  const { m, byId, kayit } = kur({ abonelik: { plan: 'basic', donem: 'aylik', durum: 'odenmedi', donem_bitis: GELECEK }, yanit: { _s: 502, ok: false, error: 'iptal_edilemedi' } });
  m.dogrulaDurum();
  assert.equal(byId['ab-durum'].textContent, 'Ödeme alınamadı');
  assert.equal(byId['ab-iptal-sira'].hidden, false, 'odenmedi de iptal edilebilir');
  byId['ab-iptal-ac'].fire('click'); byId['ab-vazgec'].fire('click');
  assert.equal(byId['ab-onay'].hidden, true);
  assert.equal(byId['ab-iptal-ac'].getAttribute('aria-expanded'), 'false');
  byId['ab-iptal-ac'].fire('click'); byId['ab-iptal-evet'].fire('click');
  await new Promise((r) => setTimeout(r, 0));
  assert.match(byId['ab-sonuc'].className, /bildirim-hata/);
  assert.match(byId['ab-sonuc'].textContent, /\(Kod: iptal_edilemedi\)$/);
  assert.equal(kayit.genel.length, 0);
  assert.equal(byId['ab-iptal-evet'].getAttribute('aria-busy'), null, 'meşgul biter');
});

test('vm: bitti ve süresi geçmiş iptal "Sona erdi", düğme yok', () => {
  for (const a of [{ plan: 'basic', donem: 'aylik', durum: 'bitti', donem_bitis: '2020-01-01 00:00:00' }, { plan: 'basic', donem: 'aylik', durum: 'iptal', donem_bitis: '2020-01-01T00:00:00Z' }]) {
    const { m, byId } = kur({ abonelik: a });
    m.dogrulaDurum();
    assert.equal(byId['ab-durum'].textContent, 'Sona erdi');
    assert.equal(byId['ab-iptal-sira'].hidden, true);
  }
});

test('vm: ?odeme=tamam|hata bildirim + Plan sekmesi, parametre adresten silinir', () => {
  const a = kur({ search: '?odeme=tamam&x=1' });
  assert.deepEqual(a.kayit.bildir[0].slice(0, 2), ['Ödemen alındı, planın açıldı.', 'ok']);
  assert.equal(a.kayit.url, '/hesap/ayarlar?x=1&sekme=plan');
  assert.equal(a.byId['s-plan'].getAttribute('aria-selected'), 'true');
  assert.equal(a.byId['p-plan'].hidden, false);
  assert.equal(a.byId['p-profil'].hidden, true);
  const b = kur({ search: '?sekme=profil&odeme=hata' });
  assert.equal(b.kayit.bildir[0][1], 'hata');
  assert.equal(b.kayit.url, '/hesap/ayarlar?sekme=plan');
  const c = kur({ search: '?sekme=veriler' });
  assert.equal(c.kayit.url, null, 'odeme yoksa adres değişmez');
  assert.equal(c.kayit.bildir.length, 0);
});

test('statik: Viral ek paketi bölümü iki sayfada, Plan sekmesinde, gizli başlar', () => {
  for (const [dil, h] of Object.entries(SAYFA)) {
    for (const id of VE_KIMLIK) assert.equal(h.split(`id="${id}"`).length, 2, `${dil}: #${id} tek`);
    assert.match(h, /<dl class="dokum" id="ay-viral-ek" hidden>/, dil);
    assert.match(h, /id="ve-iptal-sira" hidden>/, dil);
    assert.match(h, /id="ve-onay" hidden>/, dil);
    assert.match(h, /<div class="bildirim" id="ve-sonuc" role="status" aria-live="polite"><\/div>/, dil);
    assert.match(h, /id="ve-iptal-ac" aria-expanded="false" aria-controls="ve-onay"/, dil);
    const i = h.indexOf('id="ay-viral-ek"');
    assert.ok(i > h.indexOf('id="ab-sonuc"') && i < h.indexOf('id="ay-kota"'), `${dil}: plan özetinin altında`);
  }
  assert.match(SAYFA.tr, />Viral ek paketini iptal et</);
  assert.match(SAYFA.en, />Cancel Viral add-on</);
  assert.match(SAYFA.tr, /smc-hesap\.js\?v=f100/);
  assert.match(SAYFA.en, /smc-hesap\.js\?v=f100/);
});

test('vm: viral_ek yoksa bölüm gizli; plan özeti etkilenmez', () => {
  const { m, byId } = kur({ abonelik: { plan: 'pro', donem: 'aylik', durum: 'aktif', donem_bitis: GELECEK } });
  m.dogrulaDurum();
  assert.equal(byId['ay-viral-ek'].hidden, true);
  assert.equal(byId['ve-iptal-sira'].hidden, true);
  assert.equal(byId['ay-abone'].hidden, false);
});

test('vm: Viral ek paketi aktif → iki adımlı iptal POST {tur:viral}; plan aboneliğine dokunmaz', async () => {
  const plan = { plan: 'pro', donem: 'aylik', durum: 'aktif', donem_bitis: GELECEK };
  const yeni = { durum: 'iptal', para: 'TRY', donem_bitis: GELECEK, iptal_zaman: '2099-01-01 00:00:00' };
  const { m, byId, U, kayit, doc } = kur({ abonelik: plan, viral_ek: { durum: 'aktif', para: 'TRY', donem_bitis: GELECEK }, yanit: { _s: 200, ok: true, viral_ek: yeni } });
  m.dogrulaDurum();
  assert.equal(byId['ay-viral-ek'].hidden, false);
  assert.equal(byId['ve-durum'].textContent, 'Etkin');
  assert.equal(byId['ve-tarih-ad'].textContent, 'Sonraki yenileme');
  assert.equal(byId['ve-tarih'].textContent, '5 Mart 2099');
  assert.equal(byId['ve-iptal-sira'].hidden, false);
  byId['ve-iptal-ac'].fire('click');
  assert.equal(kayit.istek.length, 0, 'ilk tık istek atmaz');
  assert.equal(byId['ve-onay'].hidden, false);
  assert.equal(byId['ve-iptal-ac'].getAttribute('aria-expanded'), 'true');
  assert.match(byId['ve-onay-metin'].textContent, /5 Mart 2099 tarihine kadar kullanılabilir/);
  assert.equal(byId['ab-onay'].hidden, true, 'plan onay satırı açılmaz');
  assert.equal(doc.activeElement, byId['ve-iptal-evet']);
  byId['ve-iptal-evet'].fire('click');
  assert.equal(JSON.stringify(kayit.istek), JSON.stringify([['/odeme/iptal', 'POST', { tur: 'viral' }]]));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(U.viral_ek, yeni);
  assert.equal(U.abonelik, plan, 'plan özeti değişmez');
  assert.equal(byId['ve-onay'].hidden, true);
  assert.equal(byId['ve-iptal-sira'].hidden, true);
  assert.equal(byId['ve-durum'].textContent, 'İptal edildi, 5 Mart 2099 tarihine kadar açık');
  assert.equal(byId['ve-tarih-ad'].textContent, 'Bitiş tarihi');
  assert.match(byId['ve-sonuc'].className, /bildirim-ok/);
  assert.match(byId['ve-sonuc'].textContent, /^Viral ek paketin iptal edildi\./);
  assert.equal(byId['ab-sonuc'].textContent, '', 'plan sonuç satırı boş');
  assert.equal(byId['ab-durum'].textContent, 'Etkin');
});

test('vm: Viral ek iptali abonelik_yok → kodlu hata, onay kapanır; ağ hatası satırda', async () => {
  const a = kur({ viral_ek: { durum: 'odenmedi', para: 'USD', donem_bitis: GELECEK }, yanit: { _s: 404, ok: false, error: 'abonelik_yok' } });
  a.m.dogrulaDurum();
  assert.equal(a.byId['ve-durum'].textContent, 'Ödeme alınamadı');
  a.byId['ve-iptal-ac'].fire('click'); a.byId['ve-iptal-evet'].fire('click');
  await new Promise((r) => setTimeout(r, 0));
  assert.match(a.byId['ve-sonuc'].className, /bildirim-hata/);
  assert.match(a.byId['ve-sonuc'].textContent, /Viral ek paketi bulunamadı.*\(Kod: abonelik_yok\)$/);
  assert.equal(a.byId['ve-onay'].hidden, true);
  assert.equal(a.byId['ve-iptal-evet'].getAttribute('aria-busy'), null);
  const b = kur({ viral_ek: { durum: 'aktif', donem_bitis: GELECEK } });
  b.m.dogrulaDurum();
  b.byId['ve-iptal-ac'].fire('click'); b.byId['ve-iptal-evet'].fire('click');
  await new Promise((r) => setTimeout(r, 0));
  assert.match(b.byId['ve-sonuc'].textContent, /\(Kod: network\)$/);
  assert.equal(b.byId['ve-onay'].hidden, false, 'ağ hatasında onay açık kalır');
});

test('vm: viral_ek bitti → Sona erdi, iptal düğmesi yok', () => {
  const { m, byId } = kur({ viral_ek: { durum: 'bitti', donem_bitis: '2000-01-01 00:00:00' } });
  m.dogrulaDurum();
  assert.equal(byId['ay-viral-ek'].hidden, false);
  assert.equal(byId['ve-durum'].textContent, 'Sona erdi');
  assert.equal(byId['ve-iptal-sira'].hidden, true);
});

test('statik: Viral ek metinlerinin EN karşılığı var', () => {
  for (const k of ['Emin misin? Bu dönemin Viral hakları {t} tarihine kadar kullanılabilir; ek paket sonra yenilenmez.',
    'Viral ek paketin iptal edildi. Bu dönemin hakları {t} tarihine kadar geçerli; sonra yenilenmez.',
    'İptal edilecek etkin bir Viral ek paketi bulunamadı. Sayfayı yenileyip yeniden bak. (Kod: {k})', 'ÖRNEK: Viral ek paketin iptal edildi.']) {
    assert.ok(JS.includes(JSON.stringify(k) + ':'), `EN sözlükte: ${k}`);
  }
});
