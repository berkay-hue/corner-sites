// node --test src/smc-editor-ux3-istemci.test.mjs — Editör UX adım 3 (E3: dışa aktarma penceresi; I50–I52, O4).
// (1) I50 tahmini dosya boyutu: kodlayıcının GERÇEK ayarından (video-kodla bitHizi(süre) + SES_BIT), min(…, 25 MB); yeniden kodlama
//     dalı yok (inceleme #1: sayı süreyle artar); değişken bit hızında üst sınır → "≈ 18 MB'a kadar"), biçim (TR virgül), süre 0 / engel / kodlayıcı yokken gizli; bit hızı kaliteden bağımsız olduğu için tahmin de;
//     480p'nin "küçük dosya" alt yazısı (yanlış vaat) "SD" oldu.
// (2) I51 yüzde, çubuk (kit progress.ck-ilerleme) ve aşama metni tek kaynaktan (ilerlemeGoster(y, asama)); değer bilinmiyorsa % yok +
//     aria-busy, çubuk 0'da (belirsiz progress yok; inceleme #2); kalan süre yalnız ölçülen aşamada; 'yeniden' ölçümü sıfırlar; canlı bölge seyrek; editor.js pencere varken ayrıca duyurmaz.
// (3) Başlıktaki X kalktı: her durumda tek kapatma yolu altlıkta + Esc; onay/hata/bitti düğme sıraları (Berkay kararı) ve E2 "720p ile
//     yeniden dene" zinciri aynı; Kapat ile kapanınca da odak tetiğe (Esc ile aynı; inceleme #3). ?v: editor-disa-pencere.js f11, .css f6,
//     editor.js f26. Ağ yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const A = '../../sites/app.socialmediacorner.co/';
const P = req(A + 'assets/editor-disa-pencere.js');
const D = req(A + 'assets/editor-disa.js');
const C = req(A + 'assets/editor-cizelge.js');
const K = req(A + 'assets/video-kodla.js');
const E = req(A + 'assets/editor.js');
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const KOD = oku('assets/editor-disa-pencere.js');
const CSS = oku('assets/editor-disa-pencere.css');
const ED = oku('assets/editor.js');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };
const vk = (id, bas, bit, sure) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit, sure });
const gk = (id, bit) => ({ kaynak: 'varlik:' + id, tur: 'gorsel', bas: 0, bit });
const proje = (klipler, ek) => Object.assign({ surum: 1, oran: '9:16', klipler }, ek || {});

/* ---------- (1) I50 tahmini dosya boyutu ---------- */
test('boyutTahmin: video-kodla ayarından min((bitHizi(süre) + SES_BIT) · süre / 8, SINIR); yeniden kodlama dalı yok; 0 / K yok → 0', () => {
  // 11 sn (taban ekranındaki proje): 8 Mbps tavan + 128 kbps ses
  assert.equal(P.boyutTahmin(11, true, K), Math.round((K.AZAMI_BIT + K.SES_BIT) * 11 / 8));
  assert.equal(P.boyutTahmin(11, false, K), Math.round(K.AZAMI_BIT * 11 / 8), 'sessiz çıktıda ses bit hızı eklenmez');
  // uzun çıktı: bit hızı süreye göre düşer (25 MB hedefi); 180 sn sesli hedef 25 MB'ı biraz aşar → üst sınır 25 MB (yeniden kodlama
  // varsayılmaz: ilk geçiş altında kalırsa dosya olduğu gibi döner)
  const ilk = (K.bitHizi(180) + K.SES_BIT) * 180 / 8;
  assert.ok(ilk > K.SINIR, 'ön koşul: hedef 25 MB üstü');
  assert.equal(P.boyutTahmin(180, true, K), K.SINIR);
  // inceleme #1: süreyle hiç azalmaz (eski: 150 sn ≈ 25 MB, 157 sn ≈ 21 MB) ve 25 MB'ı geçmez
  let once = 0;
  for (let s = 1; s <= 180; s++) {
    const b = P.boyutTahmin(s, true, K);
    assert.ok(b >= once, s + ' sn: ' + b + ' < ' + once);
    assert.ok(b <= K.SINIR, s + ' sn sınır');
    once = b;
  }
  assert.ok(P.boyutTahmin(157, true, K) >= P.boyutTahmin(150, true, K));
  for (const s of [0, -1, NaN, null, undefined]) assert.equal(P.boyutTahmin(s, true, K), 0, String(s));
  assert.equal(P.boyutTahmin(11, true, null), 0, 'kodlayıcı yoksa uydurma sayı yok');
  assert.equal(P.boyutTahmin(11, true, {}), 0);
});

test('boyutTahmin kaliteden bağımsız: kodlayıcının bit hızı yalnız süreye bağlı (video-kodla bitHizi tek argüman); tahmin de kalite almaz', () => {
  assert.equal(K.bitHizi.length, 1, 'video-kodla bit hızına kalite eklerse bu tahmin de kaliteye göre ayrılmalı');
  assert.equal(P.boyutTahmin.length, 3);
  assert.match(oku('assets/video-kodla.js'), /videoBitsPerSecond: Math\.min\(AZAMI_BIT, bitHizi\(sure\)\), audioBitsPerSecond: SES_BIT/, 'MediaRecorder yolu da aynı bit hızı');
});

test('boyutMetin: "≈ 18 MB" biçimi; 10 MB altı tek ondalık (TR virgül, EN nokta), tam sayıda ".0" yok; 0 → boş', () => {
  assert.equal(P.boyutMetin(18.4e6, 'tr'), '≈ 18 MB');
  assert.equal(P.boyutMetin(18.5e6, 'en'), '≈ 19 MB');
  assert.equal(P.boyutMetin(11176000, 'tr'), '≈ 11 MB');
  assert.equal(P.boyutMetin(2.54e6, 'tr'), '≈ 2,5 MB');
  assert.equal(P.boyutMetin(2.54e6, 'en'), '≈ 2.5 MB');
  assert.equal(P.boyutMetin(2e6, 'tr'), '≈ 2 MB');
  assert.equal(P.boyutMetin(9.96e6, 'tr'), '≈ 10 MB');
  assert.equal(P.boyutMetin(3e4, 'tr'), '≈ 0,1 MB', 'çok küçükte en az 0,1');
  for (const b of [0, -5, NaN, null]) assert.equal(P.boyutMetin(b, 'tr'), '');
});

test('sesVarMi: hattın sesGerek kuralı (video klip ya da müzik/seslendirme); yalnız görsel → sessiz', () => {
  assert.equal(P.sesVarMi(proje([gk(1, 3), gk(2, 3)])), false);
  assert.equal(P.sesVarMi(proje([gk(1, 3), vk(2, 0, 4, 6)])), true);
  assert.equal(P.sesVarMi(proje([gk(1, 3)], { muzik: { parca: 'a' } })), true);
  assert.equal(P.sesVarMi(proje([gk(1, 3)], { seslendirme: { metin: 'x' } })), true);
  assert.equal(P.sesVarMi(null), false);
});

/* ---------- (2) I51 tek kaynaklı ilerleme ---------- */
test('ilerlemeGoster: aşama metni aşama kodundan; değer bilinmiyorsa (denetim / kod yok) % yok; kalan süre yalnız ölçülen aşamada', () => {
  for (const dil of ['tr', 'en']) {
    const den = P.ilerlemeGoster(0, 'denetim', dil, D);
    assert.deepEqual(den, { deger: null, metin: D.metin(dil, 'denetim'), kalan: false });
    assert.deepEqual(P.ilerlemeGoster(37, '', dil, D), den, 'kod yoksa da denetim: yüzde gösterilmez (I51 "%37 · denetleniyor" olmaz)');
    const ko = P.ilerlemeGoster(37, 'kodlama', dil, D);
    assert.deepEqual(ko, { deger: 37, metin: P.asamaYalin(D.metin(dil, 'kodlama', { p: 37 })), kalan: true });
    assert.ok(!/\d/.test(ko.metin), dil + ' aşama metninde yüzde tekrarlanmaz');
    assert.deepEqual(P.ilerlemeGoster(9, 'ses', dil, D), { deger: 9, metin: D.metin(dil, 'ses'), kalan: true });
    assert.equal(P.ilerlemeGoster(50, 'kayit', dil, D).kalan, true);
    const ye = P.ilerlemeGoster(15, 'yeniden', dil, D);
    assert.equal(ye.metin, D.metin(dil, 'yeniden'));
    assert.equal(ye.deger, 15);
    assert.deepEqual(P.ilerlemeGoster(100, 'yaziliyor', dil, D), { deger: 100, metin: D.metin(dil, 'yaziliyor'), kalan: false }, '%100\'de kalan süre yok');
    const bil = P.ilerlemeGoster(12, 'hazirlik', dil, D);
    assert.equal(bil.metin, P.metin(dil, 'suruyor'), 'bilinmeyen kod denetim metni sanılmaz');
    assert.notEqual(bil.metin, D.metin(dil, 'denetim'));
    // hiçbir değerli durumda aşama metni "denetleniyor" demez
    for (const a of Object.keys(P.OLCULEN).concat(['yaziliyor', 'bilinmeyen'])) {
      const s = P.ilerlemeGoster(37, a, dil, D);
      assert.ok(s.deger != null && s.metin !== D.metin(dil, 'denetim'), dil + ' ' + a);
    }
  }
  assert.equal(P.ilerlemeGoster(140, 'kodlama', 'tr', D).deger, 100, 'sınır');
  assert.equal(P.ilerlemeGoster(-3, 'kodlama', 'tr', D).deger, 0);
  assert.equal(P.ilerlemeGoster(37, 'kodlama', 'tr', null).metin, P.metin('tr', 'suruyor'), 'hat sözlüğü yoksa genel metin');
});

/* ---------- sahte DOM ---------- */
function sahteDom() {
  const kimlik = new Map();
  let odak = null;
  const belge = {
    body: null,
    get activeElement() { return odak; },
    getElementById: (id) => kimlik.get(id) || null,
    createElement: (t) => yeni(t),
    createElementNS: (_, t) => yeni(t)
  };
  function eslesir(x, s) {
    let m;
    if ((m = s.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/))) return m[2] == null ? x.hasAttribute(m[1]) : x.getAttribute(m[1]) === m[2];
    if ((m = s.match(/^#([\w-]+)$/))) return x.id === m[1];
    if ((m = s.match(/^\.([\w-]+)$/))) return x.classList.contains(m[1]);
    if ((m = s.match(/^\.([\w-]+) (\w+)$/))) return x.tagName === m[2].toUpperCase() && !!x.closest('.' + m[1]);
    if ((m = s.match(/^\.([\w-]+) \.([\w-]+)$/))) return x.classList.contains(m[2]) && !!x.closest('.' + m[1]);
    return false;
  }
  function yeni(tag, id) {
    const oz = new Map(), din = {}, x = {
      tagName: String(tag).toUpperCase(), children: [], parentNode: null, hidden: false, textContent: '', disabled: false, tabIndex: -1, open: false,
      style: { _: {}, setProperty(k, v) { this._[k] = v; } },
      get id() { return oz.get('id') || ''; },
      get className() { return oz.get('class') || ''; }, set className(v) { oz.set('class', v); },
      get firstChild() { return x.children[0] || null; }, get lastChild() { return x.children[x.children.length - 1] || null; },
      get lastElementChild() { return x.lastChild; },
      get nextElementSibling() { const u = x.parentNode; if (!u) return null; return u.children[u.children.indexOf(x) + 1] || null; },
      classList: {
        contains: (c) => (oz.get('class') || '').split(/\s+/).includes(c),
        add: (c) => { if (!x.classList.contains(c)) oz.set('class', ((oz.get('class') || '') + ' ' + c).trim()); },
        remove: (c) => oz.set('class', (oz.get('class') || '').split(/\s+/).filter((y) => y !== c).join(' ')),
        toggle: (c, on) => { if (on === undefined) on = !x.classList.contains(c); if (on) x.classList.add(c); else x.classList.remove(c); return on; }
      },
      setAttribute(k, v) { oz.set(k, String(v)); if (k === 'id') kimlik.set(String(v), x); },
      getAttribute: (k) => (oz.has(k) ? oz.get(k) : null),
      hasAttribute: (k) => oz.has(k),
      removeAttribute: (k) => oz.delete(k),
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = x; x.children.push(c); return c; },
      insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = x; const i = x.children.indexOf(ref); x.children.splice(i < 0 ? x.children.length : i, 0, c); return c; },
      removeChild(c) { const i = x.children.indexOf(c); if (i >= 0) x.children.splice(i, 1); c.parentNode = null; return c; },
      replaceChild(n, o) { const i = x.children.indexOf(o); n.parentNode = x; x.children[i] = n; o.parentNode = null; return o; },
      contains(c) { for (let y = c; y; y = y.parentNode) if (y === x) return true; return false; },
      closest(s) { const ps = s.split(',').map((p) => p.trim()); for (let y = x; y; y = y.parentNode) if (ps.some((p) => (/^\.[\w-]+$/.test(p) ? y.classList.contains(p.slice(1)) : eslesir(y, p)))) return y; return null; },
      querySelectorAll(s) { const r = []; (function gez(n) { for (const c of n.children) { if (s.split(',').some((p) => eslesir(c, p.trim()))) r.push(c); gez(c); } })(x); return r; },
      querySelector(s) { return x.querySelectorAll(s)[0] || null; },
      addEventListener(t, f) { (din[t] = din[t] || []).push(f); },
      dispatch(t, ek) { const e = Object.assign({ type: t, target: x, preventDefault() { e.vazgecildi = true; }, stopImmediatePropagation() {} }, ek); (din[t] || []).forEach((f) => f(e)); return e; },
      click() { x.dispatch('click'); },
      focus() { odak = x; },
      getClientRects: () => [1],
      showModal() { x.open = true; },
      close() { if (!x.open) return; x.open = false; x.dispatch('close'); }
    };
    if (id) x.setAttribute('id', id);
    return x;
  }
  return { belge, yeni, kimlik };
}

function pencereKur(ek) {
  const { belge, yeni } = sahteDom();
  const dlg = yeni('dialog', 'dlg-ed-disa');
  const id = (t, i, ust) => { const x = yeni(t, i); (ust || dlg).appendChild(x); return x; };
  id('h2', 'ed-dp-b');
  const ayar = id('div', 'ed-dp-ayar');
  const oranG = id('div', 'ed-dp-oran', ayar), kaliteG = id('div', 'ed-dp-kalite', ayar);
  for (const v of P.ORAN) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); oranG.appendChild(b); }
  for (const v of P.KALITE) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); kaliteG.appendChild(b); }
  const boy = id('p', 'ed-dp-boyut', ayar); boy.hidden = true;
  id('ul', 'ed-dp-liste', ayar);
  const il = id('div', 'ed-dp-ilerleme');
  id('p', 'ed-dp-yuzde', il); id('progress', 'ed-dp-cubuk', il); id('p', 'ed-dp-asama', il); id('p', 'ed-dp-kalan', il);
  const onay = id('div', 'ed-dp-onay'); id('button', 'ed-dp-devam', onay); id('button', 'ed-dp-iptal-onay', onay);
  const sonuc = id('div', 'ed-dp-sonuc'); id('h3', 'ed-dp-sonuc-b', sonuc); id('div', 'ed-dp-mesaj', sonuc);
  id('p', 'ed-dp-not'); id('div', 'ed-dp-kap');
  const canliEl = id('p', 'ed-dp-canli'), duyuru = [];
  let ct = '';
  Object.defineProperty(canliEl, 'textContent', { get: () => ct, set: (v) => { ct = v; if (v) duyuru.push(v); } });
  const alt = id('div', 'ed-dp-alt');
  for (const i of ['ed-dp-kapat', 'ed-dp-sonuca', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat']) id('button', i, alt);
  const panel = yeni('section', 'ed-disa-panel');
  const cagri = { baslat: [] };
  let js = (ek && ek.js) || proje([vk(1, 0, 4, 6), vk(2, 1, 5, 5), gk(3, 3)]);
  const kokO = Object.assign({ smcEditorDisa: D, SmcVideoKodla: K, setTimeout: (f) => f(), clearTimeout() {} }, (ek && ek.kokEk) || {});
  const inst = P.kur(Object.assign({
    belge, kok: kokO, dil: (ek && ek.dil) || 'tr', C, tetik: yeni('button', 'ed-disa'),
    dlgAc: (d) => d.showModal(), baslat: (o) => { cagri.baslat.push(o); return true; }, iptal() {},
    proje: () => ({ json: js }), panel: () => panel,
    durumYaz: (kap, tur, m, kod, eylem, e2) => E.durumKur(belge, 'tr', kap, tur, m, kod, eylem, e2)
  }, ek && ek.o));
  return { inst, belge, dlg, cagri, duyuru, alt, $: (i) => belge.getElementById(i), projeYaz: (j) => { js = j; } };
}
const gorunenAlt = (alt) => alt.children.filter((b) => !b.hidden).map((b) => b.id);

test('I50 pencere: kalite grubunun altında "Dosya boyutu: ≈ 11 MB\'a kadar" (taban projesi 11 sn, sesli); kalite değişince aynı; EN', () => {
  const { inst, $ } = pencereKur();
  inst.ac();
  const b = $('ed-dp-boyut'), bek = P.boyutMetin(P.boyutTahmin(11, true, K), 'tr');
  assert.equal(bek, '≈ 11 MB');
  assert.equal(b.hidden, false);
  assert.equal(b.textContent, 'Dosya boyutu: ≈ 11 MB\'a kadar');
  for (const k of ['720', '480', '1080']) {
    $('ed-dp-kalite').dispatch('ck-secim', { detail: { deger: k } });
    assert.equal(b.textContent, 'Dosya boyutu: ≈ 11 MB\'a kadar', k + 'p: kodlayıcı aynı bit hızını kullanır');
  }
  const en = pencereKur({ dil: 'en' });
  en.inst.ac();
  assert.equal(en.$('ed-dp-boyut').textContent, 'File size: ≈ 11 MB at most');
});

test('I50 pencere: süre 0 (boş proje), engel (3 dk üstü) ya da kodlayıcı yokken boyut satırı gizli ve boş', () => {
  const bos = pencereKur({ js: proje([]) });
  bos.inst.ac();
  assert.equal(bos.$('ed-dp-boyut').hidden, true);
  assert.equal(bos.$('ed-dp-boyut').textContent, '');
  const uzun = pencereKur({ js: proje([vk(1, 0, 181, 200)]) });
  uzun.inst.ac();
  assert.equal(uzun.$('ed-dp-boyut').hidden, true, 'dışa aktarılamayan videonun boyutu yazılmaz');
  const yok = pencereKur({ kokEk: { SmcVideoKodla: null } });
  yok.inst.ac();
  assert.equal(yok.$('ed-dp-boyut').hidden, true);
  // yalnız görsel (sessiz) proje: ses bit hızı eklenmez
  const gor = pencereKur({ js: proje([gk(1, 12)]) });
  gor.inst.ac();
  assert.equal(gor.$('ed-dp-boyut').textContent, 'Dosya boyutu: ' + P.boyutMetin(P.boyutTahmin(12, false, K), 'tr') + '\'a kadar');
});

test('I51 pencere: %37 kodlamada aşama "Kodlanıyor…" (denetim değil); denetimde % görünmez + aria-busy + çubuk sıfırda (belirsiz değil); %100 yazılırken kalan süre yok', () => {
  const { inst, $ } = pencereKur();
  inst.ac(); $('ed-dp-baslat').click();
  const cb = $('ed-dp-cubuk'), il = $('ed-dp-ilerleme');
  // başlangıç: denetim (değer bilinmiyor)
  assert.equal(cb.getAttribute('value'), '0', 'inceleme #2: belirsiz progress yok (kit stil vermez; Firefox dolu çizer)');
  assert.equal(il.getAttribute('aria-busy'), 'true');
  assert.equal($('ed-dp-asama').textContent, D.metin('tr', 'denetim'));
  assert.equal(cb.getAttribute('aria-valuetext'), D.metin('tr', 'denetim'), 'yüzde söylenmez');
  assert.equal($('ed-dp-kalan').textContent, '', 'denetimde kalan süre satırı yok');
  // I51 taban çekimi: ilerle(37, 'kodlama', '') → eskiden "Klipler denetleniyor…"
  inst.ilerle(37, 'kodlama', '');
  assert.equal($('ed-dp-asama').textContent, 'Kodlanıyor…');
  assert.equal($('ed-dp-yuzde').textContent, '%37');
  assert.equal(cb.getAttribute('value'), '37');
  assert.equal(cb.getAttribute('aria-valuetext'), 'Kodlanıyor…, %37 tamamlandı');
  assert.equal(il.getAttribute('aria-busy'), null);
  assert.equal($('ed-dp-kalan').textContent, 'Kalan süre hesaplanıyor…');
  // editor.js'in serbest metni yok sayılır: kaynak aşama kodudur
  inst.ilerle(40, 'kodlama', 'Klipler denetleniyor…');
  assert.equal($('ed-dp-asama').textContent, 'Kodlanıyor…');
  inst.ilerle(100, 'yaziliyor', D.metin('tr', 'yaziliyor'));
  assert.equal($('ed-dp-yuzde').textContent, '%100');
  assert.equal($('ed-dp-asama').textContent, D.metin('tr', 'yaziliyor'));
  assert.equal($('ed-dp-kalan').textContent, '', '%100\'de "Kalan süre hesaplanıyor…" yok');
  // EN yüzde biçimi
  const en = pencereKur({ dil: 'en' });
  en.inst.ac(); en.$('ed-dp-baslat').click(); en.inst.ilerle(37, 'kodlama');
  assert.equal(en.$('ed-dp-yuzde').textContent, '37%');
  assert.equal(en.$('ed-dp-asama').textContent, 'Encoding…');
});

test('I51 canlı bölge seyrek: tam bir aktarmada yalnız aşama değişimleri + %25/50/75 (her % değil)', () => {
  const { inst, $, duyuru } = pencereKur();
  inst.ac(); $('ed-dp-baslat').click();
  duyuru.length = 0;
  inst.ilerle(0, 'denetim');
  for (let i = 0; i <= 10; i++) inst.ilerle(Math.round(5 + i), 'ses');
  for (let y = 15; y <= 100; y++) inst.ilerle(y, 'kodlama');
  inst.ilerle(100, 'yaziliyor');
  assert.deepEqual(duyuru, [D.metin('tr', 'denetim'), D.metin('tr', 'ses'), 'Kodlanıyor…', '%25 tamamlandı', '%50 tamamlandı', '%75 tamamlandı', D.metin('tr', 'yaziliyor')]);
  // pencere varken editor.js aşamayı kabuk duyurusuna ayrıca yazmaz (çift duyuru yok)
  assert.ok(ED.includes('if(asama!==ds.asama){ds.asama=asama;U.disaDurum.textContent=m;if(!DP)duyur(m)}'));
});

test('I51 kalan süre: 25 MB üstü "yeniden" aşaması ölçümü sıfırlar (eski tahmin kalmaz), sonra yeniden tahmin eder', () => {
  const asil = Date.now;
  let t = 1e6;
  Date.now = () => t;
  try {
    const { inst, $ } = pencereKur();
    inst.ac(); $('ed-dp-baslat').click();
    inst.ilerle(20, 'kodlama'); t += 4000; inst.ilerle(60, 'kodlama');
    assert.match($('ed-dp-kalan').textContent, /^Yaklaşık .+ kaldı$/);
    t += 1000; inst.ilerle(15, 'yeniden');
    assert.equal($('ed-dp-kalan').textContent, 'Kalan süre hesaplanıyor…', 'yeni deneme: ölçüm baştan');
    assert.equal($('ed-dp-asama').textContent, D.metin('tr', 'yeniden'));
    t += 4000; inst.ilerle(55, 'yeniden');
    assert.match($('ed-dp-kalan').textContent, /^Yaklaşık .+ kaldı$/);
  } finally { Date.now = asil; }
});

/* ---------- (3) tek kapatma yolu ---------- */
test('Tek kapatma yolu: X yok; her durumda altlıkta tek kapatma/iptal düğmesi; Esc aktarılırken onaya, onayda devama; sıralar aynı', () => {
  const { inst, dlg, alt, $ } = pencereKur();
  assert.equal($('ed-dp-x'), null);
  inst.ac();
  assert.deepEqual(gorunenAlt(alt), ['ed-dp-kapat', 'ed-dp-baslat'], 'ayar: Kapat · birincil');
  $('ed-dp-baslat').click();
  assert.deepEqual(gorunenAlt(alt), ['ed-dp-iptal'], 'aktarılırken yalnız "Aktarmayı iptal et"');
  assert.equal(dlg.dispatch('cancel', { cancelable: true }).vazgecildi, true);
  assert.equal(inst.durum(), 'onay');
  assert.equal(alt.hidden, true, 'onayda altlık gizli; onay kutusu sırası değişmedi');
  assert.deepEqual($('ed-dp-onay').children.map((b) => b.id), ['ed-dp-devam', 'ed-dp-iptal-onay'], 'Berkay kararı: Aktarmaya devam et · Evet, iptal et');
  dlg.dispatch('cancel', { cancelable: true });
  assert.equal(inst.durum(), 'aktariliyor', 'onayda Esc = devam');
  // E2 zinciri: kodlama hatası → "720p ile yeniden dene", sıra Kapat · Ayarları değiştir · birincil
  inst.bitti('hata', D.metin('tr', 'genel'), 'kodlama');
  assert.deepEqual(gorunenAlt(alt), ['ed-dp-kapat', 'ed-dp-ayarla', 'ed-dp-baslat']);
  assert.equal($('ed-dp-baslat').textContent, '720p ile yeniden dene');
  $('ed-dp-kapat').click();
  assert.equal(inst.durum(), 'kapali');
  assert.equal(dlg.open, false);
});

test('inceleme #3: Kapat ile kapanınca odak tetiğe döner (Esc ile aynı), tarayıcı odağı başka düğmeye verse bile; iptal onayında da', () => {
  const { inst, belge, $ } = pencereKur();
  const baska = belge.createElement('button');
  for (const kur of [
    () => { inst.ac(); },
    () => { inst.ac(); $('ed-dp-baslat').click(); inst.bitti('ok', 'Hazır.'); },
    () => { inst.ac(); $('ed-dp-baslat').click(); inst.bitti('hata', D.metin('tr', 'genel'), 'kodlama'); }
  ]) {
    kur(); baska.focus();
    $('ed-dp-kapat').click();
    assert.equal(inst.durum(), 'kapali');
    assert.equal(belge.activeElement, $('ed-disa'));
  }
  inst.ac(); $('ed-dp-baslat').click(); $('ed-dp-iptal').click(); baska.focus();
  $('ed-dp-iptal-onay').click();
  assert.equal(inst.durum(), 'kapali');
  assert.equal(belge.activeElement, $('ed-disa'), 'iptal onayından sonra da tetik');
});

/* ---------- kaynak, CSS, sayfa ---------- */
test('Sayfalar TR+EN: X yok, kit <progress class="ck-ilerleme">, boyut satırı kalite grubunda (aria-describedby), 480p "SD"; ?v f11/f6/f25', () => {
  for (const [dil, H] of Object.entries(SAYFA)) {
    assert.doesNotMatch(H, /ed-dp-x|ed-dp-dolu|role="progressbar"/, dil);
    assert.match(H, /<div class="dlg-bas"><h2 class="dlg-baslik" id="ed-dp-b" tabindex="-1">[^<]+<\/h2><\/div>/, dil + ' başlıkta yalnız h2');
    assert.match(H, /<progress class="ck-ilerleme ed-dp-cubuk" id="ed-dp-cubuk" max="100" value="0" aria-label="[^"]+"><\/progress>/);
    assert.match(H, /id="ed-dp-kalite" aria-labelledby="ed-dp-kalite-b" aria-describedby="ed-dp-kalite-not ed-dp-boyut">/);
    assert.match(H, /<p class="ed-dp-yardim" id="ed-dp-kalite-not">[^<]+<\/p><p class="ed-dp-yardim ed-dp-boyut" id="ed-dp-boyut" hidden><\/p><\/div>/);
    assert.match(H, /data-deger="480" aria-checked="false" tabindex="-1">480p<span class="ed-dp-alt-m"> SD<\/span>/);
    assert.doesNotMatch(H, /küçük dosya|small file/);
    assert.equal(H.split('/assets/editor-disa-pencere.js?v=f13" defer').length - 1, 1, dil);
    assert.equal(H.split('/assets/editor-disa-pencere.css?v=f6"').length - 1, 1, dil);
    assert.equal(H.split('/assets/editor.js?v=f37" defer').length - 1, 1, dil);
    assert.doesNotMatch(H, /editor-disa-pencere\.js\?v=f(9|10)"|editor-disa-pencere\.css\?v=f[45]"|\/editor\.js\?v=f2[34]"/, dil + ' eski ?v yok');
  }
  assert.ok(KOD.startsWith('/* editor-disa-pencere.js?v=f13 '));
  assert.ok(CSS.startsWith('/* editor-disa-pencere.css?v=f6 '));
  assert.ok(ED.startsWith('/* editor.js?v=f37 '));
});

test('Kaynak: X bağı ve satır içi stil yok; pencere metni sözlükte TR+EN; CSS yeni bölüm dosya sonunda, tabular-nums dar ekran kuralından sonra', () => {
  const k = yorumsuz(KOD);
  assert.doesNotMatch(k, /ed-dp-x|ed-dp-dolu|\.style\b|innerHTML/);
  for (const dil of ['tr', 'en']) for (const a of ['suruyor', 'boyut']) assert.ok(Object.prototype.hasOwnProperty.call(P.M[dil], a), dil + ' ' + a);
  assert.equal(P.metin('tr', 'boyut', { b: '≈ 18 MB' }), 'Dosya boyutu: ≈ 18 MB\'a kadar', 'değişken bit hızı: tahmin üst sınırdır');
  assert.equal(P.metin('en', 'boyut', { b: '≈ 18 MB' }), 'File size: ≈ 18 MB at most');
  assert.doesNotMatch(KOD, /removeAttribute\('value'\)/, 'inceleme #2: belirsiz progress yok');
  const c = yorumsuz(CSS);
  const bol = CSS.indexOf('/* ---- UX adım 3 (E3');
  assert.ok(bol > CSS.indexOf('@media (forced-colors:active)'), 'yeni bölüm dosya sonunda');
  assert.ok(c.indexOf('.ed-dp-boyut,.ed-dp-yuzde,.ed-dp-kalan{font-variant-numeric:tabular-nums}') > c.indexOf('.ed-dp-yuzde{font:var(--t-24-o)}'), 'font kısayolundan sonra');
  assert.ok(c.includes('.ed-dp-ilerleme[aria-busy="true"] .ed-dp-yuzde{visibility:hidden}'), 'belirsizken yüzde yer tutar');
  assert.doesNotMatch(c, /\.ed-dp-dolu|--ed-dp-y|\.ed-dp-x\b/);
  assert.doesNotMatch(c.slice(c.indexOf('.ed-dp-boyut,')), /#[0-9a-f]{3,8}\b|rgba?\(/i, 'renk verilmez');
});
