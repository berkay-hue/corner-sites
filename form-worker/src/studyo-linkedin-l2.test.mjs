// 23.12 LinkedIn gönderisi L2 — Kısalt/Uzat/Ton: dürüst durumlar (liux YOL §1 L2).
// N1 bugün taslak yoksa araçlar kilitli + neden (istek atılmaz); B5-1 3000 üstünde tek uyarı kutusu + "Düzenle";
// B5-2 Yayınla kartında tekrar yok (birincil aria-disabled + tek satır neden); B4-2 meşgulde dönen simge, etiket aynı,
// kardeşler aria-disabled + neden; B4-3 yeniden denenebilir hatada ck-uyari--hata + ck-durum__kod + "Tekrar dene",
// sınır kodlarında --uyari eylemsiz; B4-5 Ton menüsü kit açılırı (seçili ✓ nötr); B4-7 "Düzenlemeler hakkından düşmez."
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const LI = oku('assets/studyo-linkedin.js');
const YY = oku('assets/studyo-linkedin-yayin.js');
const CSS = oku('assets/studyo-linkedin.css');
const TR = oku('index.html');
const EN = oku('en/index.html');
const SAYFA = [['TR', TR], ['EN', EN]];

const win = {};
vm.runInNewContext(LI, { window: win });
const SAF = win.SmcLiSaf;
const duz = (v) => JSON.parse(JSON.stringify(v));

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}

/* ---------- saf yardımcılar ---------- */
test('N1 gunTR: Türkiye takvim günü (kabuk gunAl ile aynı biçim)', () => {
  assert.equal(SAF.gunTR(Date.parse('2026-12-22T21:30:00Z')), '2026-12-23', 'UTC 21:30 = İstanbul ertesi gün 00:30');
  assert.equal(SAF.gunTR(Date.parse('2026-12-22T20:59:00Z')), '2026-12-22');
  assert.match(SAF.gunTR(), /^\d{4}-\d\d-\d\d$/);
  // kabukla aynı Intl ayarı (smc-son bu biçimde yazılıyor)
  assert.ok(oku('assets/studyo-kabuk.js').includes("new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'})"));
  assert.ok(govde(LI, 'function gunTR(').includes("new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'})"));
});

test('aracKilit: öncelik meşgul > uzun (>3000) > bugün taslak yok; gün bilinmiyorsa kilit yok', () => {
  const b = '2026-12-23';
  assert.equal(SAF.aracKilit({ n: 500, son: b, bugun: b }), null);
  assert.equal(SAF.aracKilit({ n: 3000, son: b, bugun: b }), null, '3000 dahil serbest');
  assert.equal(SAF.aracKilit({ n: 3001, son: b, bugun: b }), 'uzun');
  assert.equal(SAF.aracKilit({ n: 500, son: '2026-12-22', bugun: b }), 'gun');
  assert.equal(SAF.aracKilit({ n: 500, son: null, bugun: b }), 'gun', 'hiç üretim yoksa da kilitli');
  assert.equal(SAF.aracKilit({ n: 500, son: null, bugun: '' }), null, 'Intl yok: sunucu karar verir');
  assert.equal(SAF.aracKilit({ n: 4000, son: null, bugun: b }), 'uzun', 'uzun, gün kilidinden önce (eylemi Düzenle)');
  assert.equal(SAF.aracKilit({ mesgul: true, n: 4000, son: null, bugun: b }), 'mesgul');
  assert.equal(SAF.aracKilit({ n: 120, sinir: 100, son: b, bugun: b }), 'uzun', 'sınır parametreyle');
});

test('rfDurum: yeniden denenebilir kodlar hata + Yeniden dene; sınır kodları uyarı, eylemsiz; kod yalnız HTTP durumu', () => {
  for (const [h, tur, tekrar, kod] of [
    [{ kod: 'llm_busy', status: 503 }, 'hata', true, '503'],
    [{ kod: 'llm_fail', status: 502 }, 'hata', true, '502'],
    [{ kod: 'llm_fail' }, 'hata', true, ''],
    [{ kod: 'zaman' }, 'hata', true, ''],
    [{ kod: 'ag' }, 'hata', true, ''],
    [{ kod: 'genel', status: 500 }, 'hata', true, '500'],
    [{ kod: 'genel', status: 418 }, 'hata', true, '418'],
    [{ kod: 'limit', status: 429, scope: 'user' }, 'uyari', false, ''],
    [{ kod: 'trial_ended', status: 403 }, 'uyari', false, ''],
    [{ kod: 'login_required', status: 401 }, 'uyari', false, ''],
    [{ kod: 'bad_input', status: 400, field: 'anon' }, 'uyari', false, ''],
    [{ kod: 'not_ready', status: 503 }, 'uyari', false, '503'],
  ]) assert.deepEqual(duz(SAF.rfDurum(h)), { tur, tekrar, kod }, JSON.stringify(h));
  assert.deepEqual(duz(SAF.rfDurum(null)), { tur: 'hata', tekrar: true, kod: '' });
});

/* ---------- DOM'suz çalıştırma: studyo-linkedin.js'teki gerçek refine/araç bölgesi, küçük sahte öğelerle ---------- */
class E {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.childNodes = []; this.hidden = false; this.t = ''; this.on = {}; this.cls = new Set(); this.id = ''; this.odak = 0;
    const s = this; this.classList = { add: (c) => s.cls.add(c), remove: (c) => s.cls.delete(c), contains: (c) => s.cls.has(c), toggle: (c, v) => { if (v === undefined ? !s.cls.has(c) : v) s.cls.add(c); else s.cls.delete(c); } }; }
  get className() { return [...this.cls].join(' '); }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() { return this.t + this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.t = String(v); this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { this.childNodes.push(c); c.parentNode = this; return c; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  click() { (this.on.click || []).forEach((f) => f({ target: this })); }
  focus() { this.odak++; }
  tum() { return this.childNodes.flatMap((c) => [c, ...c.tum()]); }
  querySelector(sel) {
    if (sel === 'svg.ikon:not(.st-rf-ok)') return this.tum().find((x) => x.tagName === 'svg' && x.cls.has('ikon') && !x.cls.has('st-rf-ok')) || null;
    if (sel === '[data-arac-eylem]') return this.tum().find((x) => 'data-arac-eylem' in x.attrs) || null;
    throw new Error('sahte querySelector: ' + sel);
  }
}
function ortam(o = {}) {
  const dugme = (op) => { const b = new E('button'); b.setAttribute('data-op', op); const v = new E('svg'); v.className = 'ikon'; v.appendChild(new E('path')); b.appendChild(v); b.appendChild(new E('span')); return b; };
  const ton = new E('button'); ton.id = 'li-ton'; const tv = new E('svg'); tv.className = 'ikon'; tv.appendChild(new E('path')); ton.appendChild(tv); const ok = new E('svg'); ok.className = 'ikon st-rf-ok'; ton.appendChild(ok);
  const D = { arac: new E('div'), not: new E('p'), kutu: new E('div'), duzen: new E('textarea'), kisalt: dugme('shorten'), uzat: dugme('lengthen'), ton, tonlar: ['samimi', 'profesyonel'].map((t) => { const b = new E('button'); b.setAttribute('data-ton', t); return b; }), cubuk: { m: '' } };
  D.kutu.hidden = true; D.kutu.className = 'li-arac-durum';
  const istek = [], duyuru = [];
  let cevap = o.cevap || (() => Promise.resolve({ text: 'kısa' }));
  const st = { ds: [{ angle: 'hikaye', text: o.metin || 'Merhaba dünya' }], i: 0, mesgul: false, duzen: false, onceki: [], gt: [], tids: [], sunucu: [], rfI: null, rfNo: 0, tonlar: [] };
  const toastlar = [];
  const c = {
    EN: !!o.en, LI_MAX: 3000, SAF, st, d: { createElementNS: (ns, t) => new E(t) }, document: { getElementById: () => null },
    T: (a, b) => (o.en ? b : a), ACI: { hikaye: 1 }, sekmeAd: () => '', localStorage: { getItem: () => '' },
    metin: () => st.ds[st.i].text, olcuSayi: (n) => (o.en ? n.toLocaleString('en-US') : String(n)),
    el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.t = String(txt); return e; },
    $: (s) => ({ '#li-arac': D.arac, '#li-arac-not': D.not, '#li-arac-durum': D.kutu, '#li-duzen': D.duzen,
      '#li-arac-durum .ck-uyari__baslik': D.kutu.tum().find((x) => x.cls.has('ck-uyari__baslik')) }[s] || null),
    $$: (s) => (s === '#li-tm [data-ton]' ? D.tonlar : s.includes('[data-op="shorten"]') ? [D.kisalt, D.uzat, D.ton] : []),
    not: (m) => { D.cubuk.m = m || ''; }, govdeYaz() {}, olcuYaz() {}, sekmeYaz() {}, tonYaz() {}, kalici() {} /* L14 N2(a): son kayıt (studyo-l14) */,
    anlik: (n) => ({ text: st.ds[n].text, ton: st.tonlar[n], tid: st.tids[n], sunucu: st.sunucu[n] }),
    geriSun: (n, once, metin) => { st.onceki[n] = once; toastlar.push(metin); }, duzenBitir() { st.duzen = false; }, duzenBasla() { st.duzen = true; D.duzen.hidden = false; c.uzunAdYaz(); },
    S: { depo: (k) => (k === 'smc-son' ? (o.son === undefined ? SAF.gunTR() : o.son) : null), D: { anon: 'a1' }, dil: () => (o.en ? 'en' : 'tr'), durum: (m) => duyuru.push(m),
      refine: (q) => { istek.push(q); return cevap(q); }, DUVAR: { giris: { b: 'Giriş' }, deneme: { h: 'Deneme bitti' }, global: { b: 'Yoğun' } }, SINIR: 'Bugünkü 9 düzenleme hakkın doldu; gece yarısı yenilenir.' },
  };
  D.duzen.value = st.ds[0].text; D.duzen.setSelectionRange = (a, b) => { D.duzen.sec = [a, b]; };
  vm.createContext(c);
  const bolge = LI.slice(LI.indexOf('/* refine: üretim hakkı düşmez'), LI.indexOf('/* B4-5: Ton menüsü kit açılırı'));
  vm.runInContext(govde(LI, 'function svgDoldur(') + '\n' + bolge, c);
  return { c, D, st, istek, duyuru, toastlar, cevapVer: (f) => { cevap = f; } };
}
const bekle = () => new Promise((r) => setTimeout(r, 0));
const araclar = (D) => [D.kisalt, D.uzat, D.ton];

test('B4-7: kilit yokken araçlar açık, altlarında "Düzenlemeler hakkından düşmez." ve araçlar onu aria-describedby ile okur', () => {
  for (const en of [false, true]) {
    const { c, D } = ortam({ en });
    c.aracYaz();
    assert.equal(D.not.hidden, false);
    assert.equal(D.not.textContent, en ? 'Edits don’t use credits.' : 'Düzenlemeler hakkından düşmez.');
    assert.ok(!D.not.cls.has('st-neden'));
    for (const b of araclar(D)) { assert.equal(b.getAttribute('aria-disabled'), null); assert.equal(b.getAttribute('aria-describedby'), 'li-arac-not'); }
    assert.equal(D.kutu.hidden, true);
  }
});

test('N1: smc-son bugün değilse üç araç aria-disabled + görünür neden; Kısalt istek ATMAZ', async () => {
  const { c, D, istek } = ortam({ son: '2020-01-01' });
  c.aracYaz();
  for (const b of [...araclar(D), ...D.tonlar]) assert.equal(b.getAttribute('aria-disabled'), 'true');
  assert.equal(D.not.textContent, 'Metni ayarla bugün bir taslak yazdıktan sonra açılır.');
  assert.ok(D.not.cls.has('st-neden'));
  assert.equal(D.kisalt.getAttribute('aria-describedby'), 'li-arac-not');
  c.refine('shorten', null, D.kisalt);
  c.refine('tone', 'cesur', D.ton);
  await bekle();
  assert.equal(istek.length, 0, 'sunucu kuralı (o gün en az bir üretim) istemcide önceden uygulanır');
  // hiç üretim yoksa da aynı
  const y = ortam({ son: null }); y.c.aracYaz(); assert.equal(y.D.kisalt.getAttribute('aria-disabled'), 'true');
  // EN metni yönlendirme dili
  const e = ortam({ son: '2020-01-01', en: true }); e.c.aracYaz();
  assert.equal(e.D.not.textContent, 'Adjust text opens once you’ve written a draft today.');
});

test('B5-1: metin 3000 üstünde tek ck-uyari--uyari (fark başlıkta), "Düzenle" kipi açar + imleç sonda; araçlar kutu metnini okur', () => {
  const uzun = 'a'.repeat(3310);
  const { c, D, st } = ortam({ metin: uzun });
  c.aracYaz();
  assert.equal(D.kutu.hidden, false);
  assert.equal(D.kutu.className, 'li-arac-durum ck-uyari ck-uyari--uyari');
  assert.equal(D.kutu.getAttribute('data-tur'), 'uzun');
  const p = D.kutu.tum();
  assert.equal(p.find((x) => x.cls.has('ck-uyari__baslik')).textContent, '310 karakter fazla');
  const m = p.find((x) => x.id === 'li-arac-durum-metin');
  assert.equal(m.textContent, '3000 karakteri aşan metin otomatik kısaltılamaz; önce elle kısalt.');
  assert.equal(D.not.hidden, true, 'hak notu ve neden satırı gizli: sayfada tek uyarı');
  for (const b of araclar(D)) { assert.equal(b.getAttribute('aria-disabled'), 'true'); assert.equal(b.getAttribute('aria-describedby'), 'li-arac-durum-metin'); }
  const ey = p.find((x) => x.tagName === 'button');
  assert.equal(ey.textContent, 'Düzenle');
  assert.equal(ey.className, 'btn btn-ana', 'li2ux2 DZ-15: paylaş pasifken sıradaki iş kısaltmak; sayfanın birincili');
  assert.equal(ey.hasAttribute ? ey.hasAttribute('data-birincil') : ey.getAttribute('data-birincil') !== null, true);
  ey.click();
  assert.equal(st.duzen, true);
  assert.equal(D.duzen.odak, 1);
  assert.deepEqual(D.duzen.sec, [3310, 3310], 'imleç sonda');
  assert.equal(ey.textContent, 'Metne dön', 'düzenleme açıkken düğmenin adı yaptığı işi söyler');
  // yazarken kutu yeniden kurulmaz (eylem düğmesi aynı öğe), yalnız sayı değişir
  st.ds[0].text = 'a'.repeat(3050); c.aracYaz();
  assert.equal(D.kutu.tum().find((x) => x.tagName === 'button'), ey);
  assert.match(D.kutu.textContent, /^50 karakter fazla/);
  // sınırın altına inince kutu kalkar, araçlar açılır
  st.ds[0].text = 'a'.repeat(2990); c.aracYaz();
  assert.equal(D.kutu.hidden, true);
  assert.equal(D.kisalt.getAttribute('aria-disabled'), null);
  assert.equal(D.not.hidden, false);
  // EN binlik ayraç
  const e = ortam({ metin: uzun, en: true }); e.c.aracYaz();
  assert.match(e.D.kutu.textContent, /^310 characters overText over 3,000 characters can’t be shortened automatically; shorten it by hand first\.Edit$/);
});

test('B4-2: meşgulde basılan düğmenin etiketi aynı, simgesi dönen yay; kardeşler + Ton aria-disabled; neden metni işe göre; bitince eski simge', async () => {
  let bitir;
  const { c, D, istek, duyuru } = ortam({ cevap: () => new Promise((r) => { bitir = r; }) });
  c.aracYaz();
  const eskiPath = D.kisalt.querySelector('svg.ikon:not(.st-rf-ok)').childNodes[0];
  c.refine('shorten', null, D.kisalt);
  assert.equal(istek.length, 1);
  assert.equal(istek[0].op, 'shorten');
  assert.equal(D.kisalt.getAttribute('aria-busy'), 'true');
  const v = D.kisalt.querySelector('svg.ikon:not(.st-rf-ok)');
  assert.ok(v.cls.has('li-don'), 'dönen simge');
  assert.notEqual(v.childNodes[0], eskiPath);
  for (const b of araclar(D)) assert.equal(b.getAttribute('aria-disabled'), 'true');
  assert.equal(D.ton.getAttribute('aria-busy'), null);
  assert.equal(D.not.textContent, 'Kısaltma sürüyor; bitince diğerlerini kullanabilirsin.');
  assert.equal(D.cubuk.m, '', '#cubuk-not "Kısaltılıyor…" yazmaz');
  assert.deepEqual(duyuru, ['Kısaltılıyor…'], 'başlangıç bir kez, görünmez canlı bölgeden');
  assert.equal(D.arac.getAttribute('aria-busy'), 'true');
  // ikinci istek yok
  c.refine('lengthen', null, D.uzat); assert.equal(istek.length, 1);
  bitir({ text: 'kısa' }); await bekle();
  assert.equal(D.kisalt.getAttribute('aria-busy'), null);
  const v2 = D.kisalt.querySelector('svg.ikon:not(.st-rf-ok)');
  assert.ok(!v2.cls.has('li-don'));
  assert.equal(v2.childNodes[0], eskiPath, 'eski simge parçaları geri');
  assert.equal(D.kisalt.getAttribute('aria-disabled'), null);
  assert.equal(D.not.textContent, 'Düzenlemeler hakkından düşmez.');
  // Ton ve Uzat nedenleri
  const t = ortam({ cevap: () => new Promise(() => {}) }); t.c.refine('tone', 'cesur', t.D.ton);
  assert.equal(t.D.not.textContent, 'Ton değişikliği sürüyor; bitince diğerlerini kullanabilirsin.');
  assert.ok(t.D.ton.querySelector('svg.ikon:not(.st-rf-ok)').cls.has('li-don'), 'Ton tetikleyicisinin sol simgesi döner, ok simgesi değil');
  const u = ortam({ cevap: () => new Promise(() => {}), en: true }); u.c.refine('lengthen', null, u.D.uzat);
  assert.equal(u.D.not.textContent, 'Lengthening in progress; the others unlock when it’s done.');
  // etiket hiçbir yerde değişmez: bölgede düğme etiketine yazan satır yok
  const bolge = LI.slice(LI.indexOf('/* ---- L2: Kısalt/Uzat/Ton'), LI.indexOf('/* B4-5: Ton menüsü kit açılırı'));
  assert.ok(!/lastChild\.textContent|querySelector\('span'\)\.textContent/.test(bolge));
  assert.ok(!LI.includes('Önceki istek sürüyor.'));
});

test('B4-3: yeniden denenebilir hatada ck-uyari--hata + ck-durum__kod + "Yeniden dene" (aynı op/ton ile 1 istek); metin aynen', async () => {
  const { c, D, istek, duyuru, cevapVer } = ortam({ cevap: () => Promise.reject({ kod: 'llm_busy', status: 503 }) });
  c.refine('tone', 'cesur', D.ton);
  await bekle();
  assert.equal(D.kutu.className, 'li-arac-durum ck-uyari ck-uyari--hata');
  const p = D.kutu.tum();
  assert.equal(p.find((x) => x.cls.has('ck-uyari__metin')).textContent, 'Yoğunluk var, 1 dakika sonra dene.', 'metin değişmedi, kod metne gömülmez');
  assert.equal(p.find((x) => x.cls.has('ck-durum__kod')).textContent, 'Kod: 503');
  assert.equal(D.cubuk.m, '');
  assert.deepEqual(duyuru.slice(-1), ['Ton değiştirilemedi. Yoğunluk var, 1 dakika sonra dene.'], 'tek duyuru');
  const tekrar = p.find((x) => x.tagName === 'button');
  assert.equal(tekrar.textContent, 'Yeniden dene');
  assert.equal(tekrar.className, 'btn btn-cizgi btn-kucuk');
  cevapVer(() => Promise.resolve({ text: 'yeni' }));
  tekrar.click();
  assert.equal(istek.length, 2);
  assert.deepEqual([istek[1].op, istek[1].tone], ['tone', 'cesur']);
  assert.ok(D.ton.odak >= 1, 'odak kaybolan düğmeden araca döner');
  assert.equal(D.kutu.hidden, true, 'yeni istekte kutu kalkar');
  await bekle();
  assert.equal(D.kutu.hidden, true);
  // ağ hatası: kodsuz; boş yanıt: llm_fail
  const a = ortam({ cevap: () => Promise.reject({ kod: 'ag' }) }); a.c.refine('shorten', null, a.D.kisalt); await bekle();
  assert.equal(a.D.kutu.tum().filter((x) => x.cls.has('ck-durum__kod')).length, 0);
  assert.ok(a.D.kutu.tum().some((x) => x.textContent === 'Yeniden dene'));
  const b = ortam({ cevap: () => Promise.resolve({ text: null }) }); b.c.refine('shorten', null, b.D.kisalt); await bekle();
  assert.equal(b.D.kutu.className, 'li-arac-durum ck-uyari ck-uyari--hata');
  // EN
  const e = ortam({ en: true, cevap: () => Promise.reject({ kod: 'genel', status: 500 }) }); e.c.refine('shorten', null, e.D.kisalt); await bekle();
  assert.ok(e.D.kutu.tum().some((x) => x.textContent === 'Code: 500'));
  assert.ok(e.D.kutu.tum().some((x) => x.textContent === 'Try again'));
});

test('B4-3: limit / trial_ended --uyari ve eylemsiz; sekme değişince hata kutusu kalkar', async () => {
  for (const [h, metin] of [[{ kod: 'limit', status: 429, scope: 'user' }, 'Bugünkü 9 düzenleme hakkın doldu; gece yarısı yenilenir.'], [{ kod: 'trial_ended', status: 403 }, 'Deneme bitti.']]) {
    const { c, D } = ortam({ cevap: () => Promise.reject(h) });
    c.refine('shorten', null, D.kisalt); await bekle();
    assert.equal(D.kutu.className, 'li-arac-durum ck-uyari ck-uyari--uyari', h.kod);
    assert.equal(D.kutu.tum().filter((x) => x.tagName === 'button').length, 0, h.kod + ' eylemsiz');
    assert.equal(D.kutu.tum().filter((x) => x.cls.has('ck-durum__kod')).length, 0);
    assert.equal(D.kutu.tum().find((x) => x.cls.has('ck-uyari__metin')).textContent, metin);
    c.hataSil(); assert.equal(D.kutu.hidden, true);
  }
  assert.match(govde(LI, 'function sec('), /hataSil\(\);/);
  assert.match(LI, /goster:function\(r,q,o\)\{[\s\S]*?hataSil\(\);kartBas\(\);/);
});

test('inceleme: gün sekme açıkken dönerse Kısalt/Ton basılınca kilit gösterilir ve neden BİR KEZ duyurulur; istek yok', async () => {
  const { c, D, istek, duyuru } = ortam({ son: '2020-01-01' });
  // araçlar henüz açık görünür (aracYaz hiç çağrılmadı)
  assert.equal(D.kisalt.getAttribute('aria-disabled'), null);
  c.refine('shorten', null, D.kisalt);
  await bekle();
  assert.equal(istek.length, 0);
  assert.equal(D.kisalt.getAttribute('aria-disabled'), 'true', 'kilit şimdi görünür');
  assert.deepEqual(duyuru, ['Metni ayarla bugün bir taslak yazdıktan sonra açılır.'], 'canlı bölge boş kalmaz');
  // 3000 üstü kilitte duyuru kutu metnidir
  const u = ortam({ metin: 'a'.repeat(3100) }); u.c.refine('lengthen', null, u.D.uzat); await bekle();
  assert.equal(u.istek.length, 0);
  assert.deepEqual(u.duyuru, ['3000 karakteri aşan metin otomatik kısaltılamaz; önce elle kısalt.']);
  // Ton tetikleyicisi açılmadan önce kilidi tazeler; yeni kilitlendiyse duyurur
  const k = govde(LI, 'function tonKapali(');
  assert.match(k, /var once=tt\.getAttribute\('aria-disabled'\)==='true';aracYaz\(\);/);
  assert.match(k, /if\(!once\)S\.durum\(kilitNeden\(kilitAl\(\)\)\)/);
  // sekmeye/pencereye dönüşte kilit önceden tazelenir
  assert.match(LI, /d\.addEventListener\('visibilitychange',function\(\)\{if\(!d\.hidden&&st\.ds\.length\)aracYaz\(\)\}\);/);
  assert.match(LI, /window\.addEventListener\('focus',function\(\)\{if\(st\.ds\.length\)aracYaz\(\)\}\);/);
});

test('inceleme: Ton sekme başına (st.tonlar); refine tonu yalnız seçili sekmeye yazar, geri al önceki tonu da geri koyar; sekme değişince etiket yenilenir', async () => {
  const { c, D, st } = ortam();
  c.refine('tone', 'cesur', D.ton); await bekle();
  assert.equal(st.tonlar[0], 'cesur');
  assert.equal(st.onceki[0].ton, undefined, 'önceki ton (üretimdeki) geri al için saklı (L3: sekme başına)');
  assert.equal(st.tonlar[1], undefined, 'diğer sekmeye dokunulmaz');
  assert.ok(!/st\.ton[^l]/.test(LI), 'genel st.ton kalmadı');
  assert.match(govde(LI, 'function tonYaz('), /var cur=st\.tonlar\[st\.i\]\|\|\(st\.q&&st\.q\.tone\)\|\|'samimi';/);
  assert.match(govde(LI, 'function sec('), /olcuYaz\(\);tonYaz\(\);/);
  // L3: geri al toast'ta (geriAl), önceki tonu da geri koyar; kanca da aynı anlığı (ton dahil) kullanır
  assert.match(govde(LI, 'function geriAl('), /st\.ds\[n\]\.text=o\.text;st\.tonlar\[n\]=o\.ton;/);
  assert.match(govde(LI, 'function anlik('), /ton:st\.tonlar\[n\]/);
  assert.match(LI, /kancaUygula:function\(k\)\{[\s\S]*?var once=anlik\(st\.i\);/, 'kanca değişimi de tonu korur');
  assert.match(LI, /goster:function\(r,q,o\)\{\s*st\.q=q;st\.tonlar=\[\];/);
});

test('inceleme: elle düzenleme başlayınca eski refine hatası (Yeniden dene) kalkar', () => {
  assert.match(LI, /\$\('#li-duzen'\)\.addEventListener\('input',function\(\)\{if\(st\.ds\[st\.i\]\)st\.ds\[st\.i\]\.text=this\.value;boyDuz\(this\);hataSil\(\);olcuYaz\(\)\}\);/);
});

/* ---------- işaretleme, CSS, kart ---------- */
test('B4-5 (+L9 B2-3): Ton menüsü kit açılırı (data-ck-acilir + data-ck-acilir-liste), <details> yok; 4 öğe ✓ simgeli; tetikleyici "Metni ayarla" (TR + EN)', () => {
  for (const [ad, s, et, tonlar] of [['TR', TR, 'Metni ayarla', ['Samimi', 'Profesyonel', 'Öğretici', 'Cesur']], ['EN', EN, 'Adjust text', ['Friendly', 'Professional', 'Educational', 'Bold']]]) {
    const ar = s.slice(s.indexOf('id="li-arac"'), s.indexOf('id="cubuk-not"'));
    assert.ok(!ar.includes('<details') && !ar.includes('<summary'), ad);
    assert.match(ar, /<div class="ck-acilir st-ton" id="li-tm"><button type="button" class="btn btn-cizgi btn-kucuk" id="li-ton" data-ck-acilir data-ck-acilir-liste aria-controls="li-ton-menu">/, ad);
    assert.ok(ar.includes(`<span>${et}</span>`) && !ar.includes('li-ton-deger'), ad + ' L9: tetikleyici değer yazmaz, seçili ton menüde ✓');
    assert.match(ar, /<div class="ck-acilir__panel li-ton-panel" id="li-ton-menu" hidden><ul class="ck-acilir__liste">/, ad);
    const og = [...ar.matchAll(/<li><button type="button" class="ck-acilir__oge" data-op="tone" data-ton="([a-z]+)"><svg class="ikon li-ton-isaret"[^>]*aria-hidden="true"[^>]*>.*?<\/svg><span>([^<]+)<\/span><\/button><\/li>/g)];
    assert.deepEqual(og.map((m) => m[1]), ['samimi', 'profesyonel', 'ogretici', 'cesur'], ad);
    assert.deepEqual(og.map((m) => m[2]), tonlar, ad);
    assert.ok(!/data-ck-acilir="/.test(ar), 'data-ck-acilir değersiz (kit bağlama işareti)');
  }
  // JS: eski details denetimleri kalktı; öğe tıklanınca odak tetikleyiciye; kilitliyken yakalama evresinde açılmaz
  assert.ok(!/tm\.open|\$\('summary'/.test(LI));
  assert.match(LI, /\$\$\('#li-tm \[data-ton\]'\)\.forEach\(function\(b\)\{b\.addEventListener\('click',function\(\)\{if\(b\.getAttribute\('aria-disabled'\)==='true'\)return;if\(tt\)tt\.focus\(\);refine\('tone',b\.getAttribute\('data-ton'\),tt\)\}\)\}\);/);
  assert.match(LI, /tm\.addEventListener\('click',tonKapali,true\);tm\.addEventListener\('keydown',tonKapali,true\)/);
  assert.match(govde(LI, 'function tonKapali('), /e\.preventDefault\(\);e\.stopPropagation\(\)/);
  // tonYaz: aria-current (L9: tetikleyicide değer yok)
  const g = govde(LI, 'function tonYaz(');
  assert.match(g, /setAttribute\('aria-current'/);
  assert.ok(!/li-ton-deger|textContent/.test(g));
});

test('B4-5 CSS: seçili ton nötr (✓ + --w-600, --ink; amber yok), açık tetikleyici --yuzey-hover, panel yukarı/aşağı, forced Highlight (L9: değer satırı yok)', () => {
  const l2 = CSS.slice(CSS.indexOf('L2 · Kısalt/Uzat/Ton'), CSS.indexOf('/* ================= tas3 · Sahne önde'));
  assert.ok(l2.length > 100);
  assert.match(l2, /#li-tm \.ck-acilir__oge\[aria-current="true"\]\{font-weight:var\(--w-600\);color:var\(--ink\)\}/);
  assert.match(l2, /#li-tm \.li-ton-isaret\{[^}]*visibility:hidden\}/);
  assert.match(l2, /#li-tm \.ck-acilir__oge\[aria-current="true"\] \.li-ton-isaret\{visibility:visible\}/);
  assert.match(l2, /#li-ton\[aria-expanded="true"\]\{background:var\(--yuzey-hover\)\}/);
  assert.match(l2, /#li-tm \.li-ton-panel\{top:auto;bottom:calc\(100% \+ var\(--s2\)\)/);
  assert.match(l2, /#li-tm \.li-ton-panel--alt\{top:calc\(100% \+ var\(--s2\)\);bottom:auto/);
  assert.ok(!/li-ton-deger/.test(CSS), 'L9: tetikleyicide değer yok, gizleme kuralı da yok');
  assert.match(l2, /@media \(forced-colors:active\)\{[^@]*#li-tm \.ck-acilir__oge\[aria-current="true"\]\{forced-color-adjust:none;background:Highlight;color:HighlightText\}/);
  assert.match(l2, /#li-arac \.ikon\.li-don\{animation:st-don var\(--sure-1000\) linear infinite\}/);
  assert.ok(!/accent/.test(l2), 'L2 kurallarında amber yok');
  // panel yönü: üstte yer yoksa aşağı (tas3: sınır kayan metin sütunu, yoksa pencere)
  assert.match(govde(LI, 'function tonYon('), /var y=r\.top-kaydirUst\(\);p\.classList\.toggle\('li-ton-panel--alt',y<260&&kaydirAlt\(\)-r\.bottom>y\)/);
});

test('B4-7 + yerleşim: araç çubuğu → #li-arac-not (hak notu) → #li-arac-durum (gizli kutu) → #cubuk-not (TR + EN)', () => {
  for (const [ad, s, m] of [['TR', TR, 'Düzenlemeler hakkından düşmez.'], ['EN', EN, 'Edits don’t use credits.']]) {
    const b = s.slice(s.indexOf('id="d-sonuc"'), s.indexOf('id="d-hata"'));
    const yer = ['id="li-arac"', 'id="li-arac-not"', 'id="li-arac-durum"', 'id="cubuk-not"'].map((x) => b.indexOf(x));
    for (let i = 1; i < yer.length; i++) assert.ok(yer[i - 1] > 0 && yer[i - 1] < yer[i], ad + ' sıra');
    assert.ok(b.includes(`<p class="ipucu li-arac-not" id="li-arac-not">${m}</p>`), ad);
    assert.ok(b.includes('<div class="li-arac-durum" id="li-arac-durum" hidden></div>'), ad + ': kutuya rol yok (tek duyuru S.durum)');
    assert.ok(!/\d+\s*(düzenleme|edits)/i.test(m), 'miktar yazılmaz');
  }
});

test('B5-2: Yayınla kartında 3000 uyarısı tekrar edilmez — birincil aria-disabled + paylaş düğmesinin üstünde tek satır neden', () => {
  assert.ok(!YY.includes("'not not-uyari li-yy-uzun'"), 'eski kırmızı kutu yok');
  assert.ok(!YY.includes('Paylaşmadan önce kısalt.'));
  assert.match(YY, /var uzP=el\('p','ipucu st-neden li-yy-uzun',T\('Önce metni 3000 karaktere indir\.','Shorten the text to 3,000 characters first\.'\)\);uzP\.id=on\+'uzun';uzP\.hidden=true;kart\.appendChild\(uzP\);/);
  // sıra: hata satırı → neden → eylem satırı
  const i = YY.indexOf('kart.appendChild(hata);'), j = YY.indexOf('kart.appendChild(uzP);'), k = YY.indexOf("var ey=el('div','li-yy-eylem');");
  assert.ok(i < j && j < k);
  const g = govde(YY, 'function gbYaz(');
  // L6: özet (aynı taslak az önce yayına alındı) da birincili pasif tutar
  assert.match(g, /uzP\.hidden=!uz;pasif\(gb,is\|\|uz\|\|oz\);/);
  assert.match(g, /if\(uz\)v\.push\(uzP\.id\)/);
  assert.match(govde(YY, 'function durumYaz('), /gbYaz\(u\);/);
  // iş bitince birincil sınıra göre yeniden yazılır (pasif(gb,false) ile açılmaz)
  assert.ok(!/is=false;pasif\(gb,false\)/.test(YY));
  assert.match(govde(YY, 'function hizliPaylas('), /if\(uzunluk\(t\)>LIM\)\{gbYaz\(\);return\}/);
  assert.match(CSS, /\.li-yayin \.li-yy-uzun\{margin:0;color:var\(--ink2\)\}/);
});

test('sınır sayıları, refine istemi ve kabuk değişmez: LI_MAX 3000, istek gövdesi alanları aynı', () => {
  assert.match(LI, /var KAT=210,LI_MAX=3000;/);
  assert.match(YY, /var LIM=3000,/);
  const r = govde(LI, 'function refine(');
  assert.match(r, /var q=\{anon:S\.D\.anon\|\|'',op:op,text:t,lang:S\.dil\(\)\};/);
  assert.match(r, /if\(ACI\[a\]\)q\.angle=a;if\(op==='tone'\)q\.tone=ton;/);
  assert.match(oku('../../form-worker/src/generate.js'), /if \(n\.u < 1 && n\.anon < 1\) return fail\("bad_input", 400, origin, \{ field: "anon"/);
});

test('L2+L7+L3+L4+L5 ?v: studyo-linkedin.css f64, .js f59, -yayin.js f30 (TR + EN tek sürüm)', () => {
  for (const [ad, s] of SAYFA) {
    for (const [d, v] of [['studyo-linkedin.css', 'f71'], ['studyo-linkedin.js', 'f68'], ['studyo-linkedin-yayin.js', 'f36']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});

test('L3 B4-6/B4-4: refine başarısı tek duyuru — S.durum yalnız başlangıçta, bitiş toast\'ta (Geri al); #cubuk-not boş; sonuç isteğin başladığı sekmeye', async () => {
  for (const en of [false, true]) {
    let bitir;
    const { c, D, st, duyuru, toastlar } = ortam({ en, cevap: () => new Promise((r) => { bitir = r; }) });
    st.ds.push({ angle: 'liste', text: 'İkinci' });
    st.tids = [9101, 9102];
    c.refine('shorten', null, D.kisalt);
    assert.equal(st.rfI, 0);
    st.i = 1; // istek sürerken başka sekmeye geçildi
    bitir({ text: 'kısa' }); await bekle();
    assert.equal(st.ds[0].text, 'kısa', 'isteğin başladığı sekmeye yazılır');
    assert.equal(st.ds[1].text, 'İkinci');
    assert.equal(st.rfI, null);
    assert.deepEqual(duyuru, [en ? 'Shortening…' : 'Kısaltılıyor…'], 'bitişte S.durum yok');
    assert.deepEqual(toastlar, [en ? 'Shortened.' : 'Kısaltıldı.']);
    assert.equal(D.cubuk.m, '');
    assert.equal(st.onceki[0].text, 'Merhaba dünya', 'geri al anlığı o sekmenin');
  }
  // hata yolunda rfI temizlenir
  const h = ortam({ cevap: () => Promise.reject({ kod: 'llm_busy', status: 503 }) });
  h.c.refine('shorten', null, h.D.kisalt); await bekle();
  assert.equal(h.st.rfI, null);
  assert.deepEqual(h.toastlar, []);
});
