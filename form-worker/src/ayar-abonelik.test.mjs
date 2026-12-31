// node --test src/ayar-abonelik.test.mjs — Ayarlar > Plan ve haklar: iyzico abonelik özeti, iki adımlı iptal, ?odeme= dönüşü.
// Statik: HTML kimlikleri (TR + EN), CSP kuralları (innerHTML/confirm yok), sürüm pini (MV hesap-ayar f14, fyux10). F18-14: Viral ek paketi bölümü (#ay-viral-ek, iptal {tur:'viral'}).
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
  assert.match(HESAP, /'hesap-ayar\.js':'f18'/);
  assert.match(JS, /istek\('\/odeme\/iptal','POST',\{tur:'viral'\}\)/);
  // hsux4: kullanıcı gelince AI etiketi tercihi de yeniden çizilir (aiGoster)
  assert.match(JS, /return \{dogrulaDurum:function\(\)\{dogrulaDurum\(\);aboneDurum\(\);if\(aiGoster\)aiGoster\(\)\}\};/);
});

/* ---- küçük sahte DOM ---- */
function kur({ abonelik, viral_ek, search = '', yanit, dil = 'tr', ana, gozcu } = {}) {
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
  for (const id of [...KIMLIK, ...VE_KIMLIK, 'h-ay-plan', 's-profil', 's-plan', 'p-profil', 'p-plan', 'not']) byId[id] = new E('div', id);
  byId.not.className = 'bildirim'; byId.not.setAttribute('role', 'status');
  const satir = new E('div'); satir.appendChild(byId['ab-tarih']);
  const veSatir = new E('div'); veSatir.appendChild(byId['ve-tarih']);
  const kap = new E('div');
  byId['s-profil'].setAttribute('aria-controls', 'p-profil'); byId['s-plan'].setAttribute('aria-controls', 'p-plan');
  byId['s-plan']._kap = kap; byId['p-plan'].hidden = true;
  for (const id of ['ay-abone', 'ab-iptal-sira', 'ab-onay', 'ay-viral-ek', 've-iptal-sira', 've-onay']) byId[id].hidden = true; // HTML'deki gibi gizli başlar
  const U = { email: 'a@b.co', ...(abonelik && { abonelik }), ...(viral_ek && { viral_ek }) };
  const kayit = { bildir: [], istek: [], genel: [], url: null, cikis: 0 };
  const C = {
    $: (s) => (s[0] === '#' ? byId[s.slice(1)] || null : s === '[data-ekran="ana"]' ? ana || null : null),
    $$: (s, r) => (r === kap ? [byId['s-profil'], byId['s-plan']] : []),
    el: (tag, cls, txt, ozn) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m)) : s),
    dil, ORNEK: false, perf() {}, hataYaz() {}, epostaBak() {}, ilkHata() {},
    bildir: (...a) => kayit.bildir.push(a),
    bosMu: (b) => b.getAttribute('aria-busy') === 'true',
    mesgul: (b) => { b.setAttribute('aria-busy', 'true'); return () => b.removeAttribute('aria-busy'); },
    zaman: setTimeout, notBirak() {}, gitYol() {}, yol: (x) => ({ genel: ['/genel-bakis', '/en/overview'] }[x] || [x, x])[dil === 'en' ? 1 : 0], tokenSil() {}, dlgAc() {}, yerelTemizle() {}, depo() {},
    istek: (p, m, g) => { kayit.istek.push([p, m, g]); return Promise.resolve(yanit || { _s: 0, error: 'network' }); },
    genelHata: (j) => kayit.genel.push(j), oturumBitti: () => { kayit.cikis++; },
    koru: (k, f) => f(), kullanici: () => U, indirKur() {}, en() {},
  };
  const ctx = {
    window: gozcu ? { MutationObserver: gozcu } : {}, document: doc, Intl, Date,
    location: { search, pathname: dil === 'en' ? '/en/hesap/settings' : '/hesap/ayarlar', hash: '' },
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
  assert.equal(a.kayit.bildir.length, 0, 'fyux10: tamam bildir() satırı değil, #not başarı kutusu');
  assert.equal(a.byId.not.className, 'ck-uyari ck-uyari--ok');
  assert.match(a.byId.not.textContent, /^Ödemen alındı, planın açıldı\./);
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
  assert.match(SAYFA.tr, /smc-hesap\.js\?v=f122/);
  assert.match(SAYFA.en, /smc-hesap\.js\?v=f122/);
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

/* ---- fyux10: ödeme sonrası sonraki adım (OZ-18) + Türkiye saati (VE-15) ---- */
const agac = (e) => ({ tag: e.tagName, cls: e.className, metin: e.children.length ? undefined : e.textContent, attrs: { ...e.attrs }, alt: e.children.map(agac) });
const birincilSay = (e) => (e.attrs && 'data-birincil' in e.attrs ? 1 : 0) + e.children.reduce((n, c) => n + birincilSay(c), 0);

test('fyux10 vm: ?odeme=tamam → #not kit başarı kutusu; başlık var olan cümle; birincil Yeni içerik oluştur (/), ikincil Genel bakış', () => {
  const { byId, kayit } = kur({ search: '?odeme=tamam' });
  const n = byId.not;
  assert.equal(n.className, 'ck-uyari ck-uyari--ok');
  assert.equal(n.getAttribute('role'), 'status', 'canlı bölge aynı kalır');
  assert.deepEqual(agac(n).alt, [{ tag: 'div', cls: 'ck-uyari__govde', metin: undefined, attrs: {}, alt: [
    { tag: 'p', cls: 'ck-uyari__baslik', metin: 'Ödemen alındı, planın açıldı.', attrs: {}, alt: [] },
    { tag: 'div', cls: 'ck-uyari__eylem', metin: undefined, attrs: {}, alt: [
      { tag: 'a', cls: 'btn btn-ana', metin: 'Yeni içerik oluştur', attrs: { href: '/', 'data-birincil': '' }, alt: [] },
      { tag: 'a', cls: 'btn btn-cizgi', metin: 'Genel bakış', attrs: { href: '/genel-bakis' }, alt: [] },
    ] },
  ] }]);
  assert.equal(birincilSay(n), 1, 'kutuda tek birincil');
  assert.equal(kayit.bildir.length, 0);
  assert.equal(kayit.url, '/hesap/ayarlar?sekme=plan', 'parametre temizliği aynı');
  assert.equal(byId['s-plan'].getAttribute('aria-selected'), 'true');
  assert.equal(byId['p-plan'].hidden, false);
});

test('fyux10 vm: EN dönüşte bağlantılar /en/ ve /en/overview; parametre temizliği korunur', () => {
  const { byId, kayit } = kur({ search: '?odeme=tamam&a=1', dil: 'en' });
  const ey = byId.not.children[0].children[1].children;
  assert.deepEqual(ey.map((a) => [a.attrs.href, a.className, 'data-birincil' in a.attrs]), [['/en/', 'btn btn-ana', true], ['/en/overview', 'btn btn-cizgi', false]]);
  assert.equal(kayit.url, '/en/hesap/settings?a=1&sekme=plan');
});

test('fyux10 inceleme vm: eylem satırı yalnız ana ekran görünürken; /auth/me hatasında gizli (amber Yeniden dene\'de kalır), ana dönünce geri gelir', () => {
  const ana = { hidden: false };
  const gozler = [];
  class Gozcu { constructor(f) { this.f = f; } observe(hedef, s) { gozler.push({ f: this.f, hedef, s }); } }
  const { byId } = kur({ search: '?odeme=tamam', ana, gozcu: Gozcu });
  const ey = byId.not.children[0].children[1];
  assert.equal(ey.className, 'ck-uyari__eylem');
  assert.equal(ey.hidden, false, 'ana görünürken düğmeler açık');
  assert.equal(gozler.length, 1);
  assert.equal(gozler[0].hedef, ana);
  assert.equal(JSON.stringify(gozler[0].s), '{"attributes":true,"attributeFilter":["hidden"]}');
  ana.hidden = true; gozler[0].f(); // ekran('hata')
  assert.equal(ey.hidden, true, 'hata ekranında eylem satırı gizli: panel.js [hidden] içindeki data-birincil\'i atlar');
  assert.match(byId.not.textContent, /^Ödemen alındı, planın açıldı\./, 'başlık eskisi gibi kalır');
  ana.hidden = false; gozler[0].f(); // Yeniden dene başarılı → ekran('ana')
  assert.equal(ey.hidden, false);
  // ana ekran ödeme dönüşü sırasında zaten gizliyse (önce hata geldi) satır gizli başlar
  const ana2 = { hidden: true };
  const b = kur({ search: '?odeme=tamam', ana: ana2 });
  assert.equal(b.byId.not.children[0].children[1].hidden, true);
});

test('fyux10 inceleme vm: abTarih yedeği (Intl timeZone yoksa) İstanbul günü yazar', () => {
  const f = JS.slice(JS.indexOf('function abTarih(s){'), JS.indexOf('function abIptalEdilir('));
  assert.match(f, /catch\(e\)\{return new Date\(ms\+3\*3600e3\)\.toISOString\(\)\.slice\(0,10\)\}/);
  assert.equal(new Date(Date.parse('2027-01-28T23:30:00Z') + 3 * 3600e3).toISOString().slice(0, 10), '2027-01-29');
});

test('fyux10 vm: ?odeme=hata eski tek satır (K4 + YENİ-1): aynı cümle, bildir hata, kutu ve düğme yok', () => {
  const { byId, kayit } = kur({ search: '?odeme=hata' });
  assert.deepEqual(kayit.bildir, [['Ödeme tamamlanamadı. Yeniden deneyebilir ya da bize yazabilirsin.', 'hata']]);
  assert.equal(byId.not.className, 'bildirim');
  assert.equal(byId.not.children.length, 0);
  assert.equal(kayit.url, '/hesap/ayarlar?sekme=plan');
});

test('fyux10 statik: düğme dizeleri yeni değil — TR/EN karşılıkları ray ve Genel bakış başlığında zaten var; EN sözlükte', () => {
  const GB = { tr: oku('genel-bakis.html'), en: oku('en/overview.html') };
  // inceleme: yalnız dize varlığı (Genel bakış düğmesinin işaretlemesi değişse de dize sitede kaldıkça geçer)
  assert.ok(GB.tr.includes('>Yeni içerik oluştur<'), 'TR dize Genel bakış başlığında var');
  assert.ok(GB.en.includes('>Create new content<'), 'EN dize Genel bakış başlığında var');
  assert.ok(SAYFA.tr.includes('href="/genel-bakis" data-ipucu="Genel bakış" aria-label="Genel bakış"'));
  assert.ok(SAYFA.en.includes('href="/en/overview" data-ipucu="Overview" aria-label="Overview"'));
  assert.ok(JS.includes('"Yeni içerik oluştur":"Create new content","Genel bakış":"Overview",'));
  for (const h of Object.values(SAYFA)) assert.match(h, /<div id="not" class="bildirim" role="status" aria-live="polite"><\/div>/);
  // satır içi stil / HTML dizesi yok; kutu yalnız el() ile kurulur
  const f = JS.slice(JS.indexOf('function odemeTamam(){'), JS.indexOf('function odemeDonus(){'));
  assert.ok(f.length > 100 && !/style|innerHTML|<[a-z]/i.test(f), 'odemeTamam yalnız el()');
  assert.match(JS, /if\(q\[1\]==='tamam'\)odemeTamam\(\);\n  else if\(q\[1\]==='hata'\)bildir\('Ödeme tamamlanamadı\. Yeniden deneyebilir ya da bize yazabilirsin\.','hata'\);/);
});

/* inceleme: bütün dosyanın karması yerine adlandırılmış liste — hak/ödeme/plan/iptal cümleleri (TR kaynakta, EN sözlükte) main 7943e8d3 ile
   bayt bayt aynı. hesap-ayar.js'e ilgisiz yeni cümle eklemek bu testi kırmaz; bu cümlelerden biri değişirse kırılır. */
const HAK_ODEME = [
  ['Etkin', 'Active'],
  ['Ödeme alınamadı', 'Payment failed'],
  ['İptal edildi', 'Cancelled'],
  ['Sona erdi', 'Ended'],
  ['İptal edildi, {t} tarihine kadar açık', 'Cancelled, open until {t}'],
  ['Sonraki yenileme', 'Next renewal'],
  ['Bitiş tarihi', 'End date'],
  ['İptal ediliyor…', 'Cancelling…'],
  ['Aylık', 'Monthly'],
  ['Yıllık', 'Yearly'],
  ['Emin misin? Planın {t} tarihine kadar sürer.', 'Are you sure? Your plan stays open until {t}.'],
  ['Emin misin? Planın dönem sonuna kadar sürer.', 'Are you sure? Your plan stays open until the end of the billing period.'],
  ['Aboneliğin iptal edildi. Planın {t} tarihine kadar açık; sonra yenilenmez.', 'Your subscription is cancelled. Your plan stays open until {t} and won’t renew.'],
  ['Aboneliğin iptal edildi. Planın dönem sonuna kadar açık; sonra yenilenmez.', 'Your subscription is cancelled. Your plan stays open until the end of the billing period and won’t renew.'],
  ['ÖRNEK: Aboneliğin iptal edildi.', 'SAMPLE: Your subscription is cancelled.'],
  ['İptal edilecek etkin bir abonelik bulunamadı. Sayfayı yenileyip yeniden bak. (Kod: {k})', 'No active subscription to cancel was found. Reload the page and check again. (Code: {k})'],
  ['Abonelik şu an iptal edilemedi. Biraz sonra yeniden dene. (Kod: {k})', 'The subscription couldn’t be cancelled right now. Try again in a little while. (Code: {k})'],
  ['İptal ödeme sağlayıcısında yapıldı ama hesabına henüz yansımadı. Yenileme durdu; birkaç dakika sonra sayfayı yenile, sorun sürerse bize yaz. (Kod: {k})', 'The cancellation went through at the payment provider but isn’t on your account yet. Renewal has stopped; reload the page in a few minutes and write to us if it persists. (Code: {k})'],
  ['Ödeme sistemi şu an kapalı. Biraz sonra yeniden dene. (Kod: {k})', 'Payments are unavailable right now. Try again in a little while. (Code: {k})'],
  ['Emin misin? Bu dönemin Viral hakları {t} tarihine kadar kullanılabilir; ek paket sonra yenilenmez.', 'Are you sure? This period’s Viral credits stay usable until {t}; the add-on won’t renew after that.'],
  ['Emin misin? Bu dönemin Viral hakları dönem sonuna kadar kullanılabilir; ek paket sonra yenilenmez.', 'Are you sure? This period’s Viral credits stay usable until the end of the period; the add-on won’t renew after that.'],
  ['Viral ek paketin iptal edildi. Bu dönemin hakları {t} tarihine kadar geçerli; sonra yenilenmez.', 'Your Viral add-on is cancelled. This period’s credits stay valid until {t}; it won’t renew after that.'],
  ['Viral ek paketin iptal edildi. Bu dönemin hakları dönem sonuna kadar geçerli; sonra yenilenmez.', 'Your Viral add-on is cancelled. This period’s credits stay valid until the end of the period; it won’t renew after that.'],
  ['ÖRNEK: Viral ek paketin iptal edildi.', 'SAMPLE: Your Viral add-on is cancelled.'],
  ['İptal edilecek etkin bir Viral ek paketi bulunamadı. Sayfayı yenileyip yeniden bak. (Kod: {k})', 'No active Viral add-on to cancel was found. Reload the page and check again. (Code: {k})'],
  ['Aboneliğin iptal edilemediği için hesabın silinmedi. Biraz sonra yeniden dene.', 'Your account wasn’t deleted because the subscription couldn’t be cancelled. Try again in a little while.'],
  ['Ödemen alındı, planın açıldı.', 'Payment received, your plan is now active.'],
  ['Ödeme tamamlanamadı. Yeniden deneyebilir ya da bize yazabilirsin.', 'The payment couldn’t be completed. You can try again or write to us.'],
];
test('fyux10 statik: hak/ödeme/plan/iptal metinleri bayt bayt aynı (TR kaynakta, EN karşılığı sözlükte; main 7943e8d3)', () => {
  assert.equal(HAK_ODEME.length, 28);
  for (const [tr, en] of HAK_ODEME) {
    assert.ok(JS.includes("'" + tr + "'"), `TR: ${tr}`);
    assert.ok(JS.includes(JSON.stringify(tr) + ':' + JSON.stringify(en)), `EN: ${tr}`);
  }
});

test('fyux10 vm: abTarih Türkiye saatiyle — 23:30 UTC yenileme, işlem saat dilimi New York/UTC olsa da e-postayla aynı gün', () => {
  assert.match(JS, /new Intl\.DateTimeFormat\(dil==='en'\?'en-GB':'tr-TR',\{timeZone:'Europe\/Istanbul',day:'numeric',month:'long',year:'numeric'\}\)/);
  const W = readFileSync(new URL('./odeme.js', import.meta.url), 'utf8');
  assert.ok(W.includes('{ timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" }'), 'W tarihYaz ile aynı biçim');
  const eski = process.env.TZ;
  try {
    for (const tz of ['America/New_York', 'UTC']) {
      process.env.TZ = tz;
      const ab = { plan: 'basic', donem: 'aylik', para: 'try', durum: 'aktif', donem_bitis: '2027-01-28 23:30:00' };
      const tr = kur({ abonelik: ab }); tr.m.dogrulaDurum();
      assert.equal(tr.byId['ab-tarih'].textContent, '29 Ocak 2027', tz);
      const en = kur({ abonelik: ab, dil: 'en' }); en.m.dogrulaDurum();
      assert.equal(en.byId['ab-tarih'].textContent, '29 January 2027', tz);
      const ip = kur({ abonelik: { ...ab, durum: 'iptal', donem_bitis: '2099-01-28T23:30:00Z' } }); ip.m.dogrulaDurum();
      assert.equal(ip.byId['ab-durum'].textContent, 'İptal edildi, 29 Ocak 2099 tarihine kadar açık', tz);
    }
  } finally { if (eski === undefined) delete process.env.TZ; else process.env.TZ = eski; }
});

test('fyux10 ?v: smc-hesap.js f103 (33 HTML) TR + EN, f102 hiçbir HTML’de yok; MV hesap-ayar f14; V tablolarında f103 başta', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const sayfalar = [];
  const gez = (u, onek = '') => { for (const f of readdirSync(u)) { const s = statSync(new URL(f, u)); if (s.isDirectory()) { if (!['assets', 'kit', 'demo'].includes(f)) gez(new URL(f + '/', u), onek + f + '/'); } else if (f.endsWith('.html')) sayfalar.push(onek + f); } };
  gez(kok);
  let j = 0;
  for (const p of sayfalar) { const h = oku(p); j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length; assert.ok(!h.includes('smc-hesap.js?v=f102'), p); }
  assert.equal(j, 35);
  assert.equal(SAYFA.tr.split('smc-hesap.js?v=f122').length, 2);
  assert.equal(SAYFA.en.split('smc-hesap.js?v=f122').length, 2);
  assert.match(HESAP, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
  for (const f of ['hak-yonetici-istemci.test.mjs', 'smc-aivideo-ax19.test.mjs']) assert.ok(readFileSync(new URL('./' + f, import.meta.url), 'utf8').includes('"smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100"'), f);
});
