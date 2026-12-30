// node --test src/smc-editor-e4-istemci.test.mjs — SMC Editör E4 (21.12): MP4 dışa aktarma penceresi + kalan boş durumlar + mobil alt çubuk.
// sites/app.socialmediacorner.co/assets/editor-disa-pencere.js (window.smcEditorDisaPencere) + editor-disa-pencere.css.
// - Saf durum makinesi: kapali → ayar → aktariliyor → bitti | hata | iptal; aktarılırken kapatma → onay (pencere içi, confirm() yok).
// - Kalan süre tahmini, seyrek canlı bölge eşikleri, yüzde metni (TR %42 / EN 42%), ön denetim (gerçek editor-disa + editor-cizelge).
// - Pencere akışı sahte DOM ile: odak ilk denetime, baslat → editor.js disaBaslat({oran,kisa}), onay/vazgeç/iptal, bitti/hata.
// - Hat (editor-disa.js) DEĞİŞMEZ (yerel kapıda git diff ile denetlenir); editor.js'te yalnız küçük kancalar; sayfa pinleri ve sırası.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const A = '../../sites/app.socialmediacorner.co/';
const P = req(A + 'assets/editor-disa-pencere.js');
const D = req(A + 'assets/editor-disa.js');
const C = req(A + 'assets/editor-cizelge.js');
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const KOD = oku('assets/editor-disa-pencere.js');
const CSS = oku('assets/editor-disa-pencere.css');
const ED = oku('assets/editor.js');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

const vk = (id, bas, bit, sure) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit, sure });
const proje = (klipler, ek) => Object.assign({ surum: 1, oran: '9:16', klipler }, ek || {});

/* ---------- saf durum makinesi ---------- */
test('E4 durum makinesi: mutlu yol, hata, iptal onayı, vazgeç; geçersiz olay durumu değiştirmez', () => {
  const g = P.gecis;
  assert.equal(g('kapali', 'ac'), 'ayar');
  assert.equal(g('ayar', 'baslat'), 'aktariliyor');
  assert.equal(g('aktariliyor', 'bitti'), 'bitti');
  assert.equal(g('aktariliyor', 'hata'), 'hata');
  assert.equal(g('aktariliyor', 'kapat'), 'onay', 'aktarılırken kapatma onaya gider');
  assert.equal(g('onay', 'vazgec'), 'aktariliyor');
  assert.equal(g('onay', 'iptalOnay'), 'iptal');
  assert.equal(g('onay', 'bitti'), 'bitti', 'onay beklerken iş biterse sonuç gösterilir');
  assert.equal(g('hata', 'baslat'), 'aktariliyor', 'hata → yeniden dene');
  assert.equal(g('iptal', 'baslat'), 'aktariliyor');
  for (const s of ['bitti', 'hata', 'iptal']) { assert.equal(g(s, 'ayarla'), 'ayar'); assert.equal(g(s, 'kapat'), 'kapali'); }
  assert.equal(g('ayar', 'kapat'), 'kapali');
  // hazır sonuç yaşarken yeniden açılış ve ayardan sonuca dönüş (kapatınca indirme kartı kaybolmaz)
  assert.equal(g('kapali', 'acSonuc'), 'bitti');
  assert.equal(g('ayar', 'sonuc'), 'bitti');
  for (const s of ['aktariliyor', 'onay', 'bitti', 'hata', 'iptal']) assert.equal(g(s, 'sonuc'), s, s + ' sonuc yok sayılır');
  // geçersiz
  assert.equal(g('kapali', 'baslat'), 'kapali');
  assert.equal(g('ayar', 'bitti'), 'ayar', 'ayar kipinde gelen geç bitiş yok sayılır');
  assert.equal(g('aktariliyor', 'ac'), 'aktariliyor');
  assert.equal(g('bitti', 'baslat'), 'bitti');
  assert.equal(g('yok', 'ac'), 'yok');
  assert.equal(g('ayar', '__proto__'), 'ayar');
  assert.equal(g('__proto__', 'ac'), '__proto__');
  // her hedef durum bilinen bir durum; her durum kapali'ya dönebilir (onay hariç: önce vazgeç/iptal)
  for (const [d, t] of Object.entries(P.GECIS)) {
    assert.ok(P.DURUMLAR.includes(d));
    for (const h of Object.values(t)) assert.ok(P.DURUMLAR.includes(h), d + '→' + h);
  }
  assert.ok(Object.isFrozen(P.GECIS) || typeof P.GECIS === 'object');
  assert.equal(P.calisiyor('aktariliyor'), true);
  assert.equal(P.calisiyor('onay'), true);
  for (const s of ['kapali', 'ayar', 'bitti', 'hata', 'iptal']) assert.equal(P.calisiyor(s), false, s);
  assert.equal(P.bitisOlay('ok'), 'bitti');
  assert.equal(P.bitisOlay('bilgi'), 'iptal');
  assert.equal(P.bitisOlay('hata'), 'hata');
  assert.equal(P.bitisOlay('uyari'), 'hata');
});

test('E4 kalan süre: 2 sn ve %2 ilerlemeden önce tahmin yok; <60 sn 5\'e, üstü 10\'a yuvarlanır; bitince yok', () => {
  assert.equal(P.kalanSn(0, 0, 1999, 0.5), null);
  assert.equal(P.kalanSn(0, 0.1, 5000, 0.11), null);
  assert.equal(P.kalanSn(0, 0, 5000, 1), null);
  assert.equal(P.kalanSn(0, 0.5, 5000, 0.4), null, 'geri giden ilerleme');
  assert.equal(P.kalanSn(0, 0, 10000, 0.5), 10); // 10 sn kaldı
  assert.equal(P.kalanSn(0, 0, 10000, 0.6), 10); // 6,67 → 7 → 10
  assert.equal(P.kalanSn(0, 0, 2000, 0.02), 100); // 98 → 100
  assert.equal(P.kalanSn(0, 0, 4000, 0.99), 5, 'en az 1 sn → 5');
  assert.equal(P.kalanSn(NaN, 0, 4000, 0.5), null);
});

test('E4 canlı bölge seyrek: yalnız 25/50/75 dönüm noktaları; yüzde ve aşama metinleri', () => {
  assert.equal(P.esik(0, 24), 0);
  assert.equal(P.esik(24, 25), 25);
  assert.equal(P.esik(10, 60), 50, 'birden fazla eşik atlanırsa en yükseği tek kez');
  assert.equal(P.esik(50, 74), 0);
  assert.equal(P.esik(74, 100), 75);
  assert.equal(P.yuzdeMetin(42, 'tr'), '%42');
  assert.equal(P.yuzdeMetin(42, 'en'), '42%');
  assert.equal(P.asamaYalin('Kodlanıyor… %37'), 'Kodlanıyor…');
  assert.equal(P.asamaYalin('Encoding… 37%'), 'Encoding…');
  assert.equal(P.asamaYalin(D.metin('tr', 'kodlama', { p: 5 })), D.metin('tr', 'kodlama', { p: 5 }).replace(/\s*%5$/, ''));
  assert.equal(P.asamaYalin(null), '');
  assert.equal(P.metin('tr', 'kalan', { t: '10 sn' }), 'Yaklaşık 10 sn kaldı');
  assert.equal(P.metin('en', 'yuzde', { p: 50 }), '50% done');
  assert.equal(P.metin('xx', 'yuzde', { p: 50 }), '%50 tamamlandı', 'bilinmeyen dil → TR');
  assert.equal(P.metin('tr', 'yok_anahtar'), 'yok_anahtar');
});

test('E4 sözlük: TR/EN aynı anahtarlar, boş metin yok; onay metni pencere içinde (confirm() yok)', () => {
  assert.deepEqual(Object.keys(P.M.tr).sort(), Object.keys(P.M.en).sort());
  for (const dil of ['tr', 'en']) for (const [k, v] of Object.entries(P.M[dil])) assert.ok(v && v.trim(), dil + ':' + k);
  assert.equal(P.M.tr.onay_b, 'Aktarma iptal edilsin mi?');
  assert.doesNotMatch(KOD.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''), /\bconfirm\(|\balert\(|\bprompt\(/);
  assert.deepEqual(P.KALITE, ['1080', '720', '480']);
  assert.deepEqual(P.ORAN, ['9:16', '4:5', '1:1', '16:9']);
});

/* ---------- ön denetim (gerçek hat işlevleriyle; hat değişmez) ---------- */
test('E4 ön denetim: temiz projede özet satırı (klip, süre, piksel); kalite kısa kenarı değiştirir', () => {
  const r = P.onDenetim(proje([vk(1, 0, 10, 60), vk(2, 0, 5, 60)]), C, D, 1080, 'tr');
  assert.equal(r.engel, false);
  assert.equal(r.satirlar.length, 1);
  assert.equal(r.satirlar[0].tur, 'tamam');
  assert.match(r.satirlar[0].metin, /^2 klip, .+\. Çıktı 1080×1920 piksel\.$/);
  const r7 = P.onDenetim(proje([vk(1, 0, 10, 60)], { oran: '16:9' }), C, D, 720, 'en');
  assert.match(r7.satirlar[0].metin, /^1 clips, .+\. Output 1280×720 pixels\.$/);
  const r4 = P.onDenetim(proje([vk(1, 0, 10, 60)], { oran: '1:1' }), C, D, 480, 'tr');
  assert.match(r4.satirlar[0].metin, /480×480/);
});

test('E4 ön denetim: boş proje, 3 dk üstü klip (klip numaralı, tek satır), 1080 üstü çözünürlük engeller; "başlamadı" eki atılır', () => {
  const bos = P.onDenetim(proje([]), C, D, 1080, 'tr');
  assert.equal(bos.engel, true);
  assert.equal(bos.satirlar[0].tur, 'hata');
  assert.doesNotMatch(bos.satirlar[0].metin, /Dışa aktarma başlamadı\.$/);
  const uzun = P.onDenetim(proje([vk(1, 0, 5, 60), vk(2, 0, 181, 200)]), C, D, 1080, 'tr');
  assert.equal(uzun.engel, true);
  assert.equal(uzun.satirlar.filter((s) => s.tur === 'hata').length, 1, 'aynı klip için tek satır (klipUyari, sinir_klip_sure tekrarlanmaz)');
  assert.match(uzun.satirlar[0].metin, /^2\. klip: /);
  const buyuk = P.onDenetim(proje([vk(1, 0, 5, 60)]), C, D, 1440, 'en');
  assert.equal(buyuk.engel, true);
  assert.doesNotMatch(buyuk.satirlar[0].metin, /Export did not start\.$/);
  assert.equal(P.onDenetim(null, C, D, 1080, 'tr').engel, true);
});

/* ---------- sahte DOM ile pencere akışı ---------- */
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
  id('h2', 'ed-dp-b'); // UX adım 3 (E3): başlıkta X yok; tek kapatma yolu altlıkta (Kapat) + Esc
  const ayar = id('div', 'ed-dp-ayar');
  const oranG = id('div', 'ed-dp-oran', ayar), kaliteG = id('div', 'ed-dp-kalite', ayar);
  for (const v of P.ORAN) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); oranG.appendChild(b); }
  for (const v of P.KALITE) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); kaliteG.appendChild(b); }
  id('ul', 'ed-dp-liste', ayar);
  const il = id('div', 'ed-dp-ilerleme');
  id('p', 'ed-dp-yuzde', il); id('progress', 'ed-dp-cubuk', il); id('p', 'ed-dp-asama', il); id('p', 'ed-dp-kalan', il);
  const onay = id('div', 'ed-dp-onay'); id('button', 'ed-dp-devam', onay); id('button', 'ed-dp-iptal-onay', onay);
  const sonuc = id('div', 'ed-dp-sonuc'); id('h3', 'ed-dp-sonuc-b', sonuc); id('p', 'ed-dp-mesaj', sonuc);
  id('p', 'ed-dp-not'); // UX E4 düzeltme: not ayar bölümünün dışında (hata/iptal'de de görünür)
  id('div', 'ed-dp-kap'); id('p', 'ed-dp-canli');
  const alt = id('div', 'ed-dp-alt');
  for (const i of ['ed-dp-kapat', 'ed-dp-sonuca', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat']) id('button', i, alt);
  const panel = yeni('section', 'ed-disa-panel');
  const tetik = yeni('button', 'ed-disa');
  const cagri = { baslat: [], iptal: 0, dlgAc: 0 };
  const zaman = { setTimeout: (f) => f() };
  const kok = Object.assign({ smcEditorDisa: D }, zaman, (ek && ek.kokEk) || {});
  const inst = P.kur(Object.assign({
    belge, kok, dil: 'tr', C, tetik,
    dlgAc: (d) => { cagri.dlgAc++; d.showModal(); },
    baslat: (o) => { cagri.baslat.push(o); return true; },
    iptal: () => { cagri.iptal++; },
    proje: () => ({ json: proje([vk(1, 0, 10, 60)], { oran: '4:5' }) }),
    panel: () => panel
  }, ek || {}));
  return { inst, belge, dlg, panel, cagri, $: (i) => belge.getElementById(i) };
}

test('E4 pencere: açılışta ayar, odak seçili orana (proje oranı), panel pencereye taşınır, başlat birincil', () => {
  const { inst, belge, dlg, panel, cagri, $ } = pencereKur();
  assert.equal(inst.durum(), 'kapali');
  inst.ac();
  assert.equal(inst.durum(), 'ayar');
  assert.equal(cagri.dlgAc, 1, 'smc-hesap dlgAc (tetiğe dönüş) kullanılır');
  assert.equal(dlg.getAttribute('data-durum'), 'ayar');
  assert.equal(belge.activeElement.getAttribute('data-deger'), '4:5');
  assert.equal(belge.activeElement.getAttribute('aria-checked'), 'true');
  assert.equal(panel.parentNode, $('ed-dp-kap'));
  assert.equal($('ed-dp-ayar').hidden, false);
  assert.equal($('ed-dp-ilerleme').hidden, true);
  assert.equal($('ed-dp-baslat').hidden, false);
  assert.ok($('ed-dp-baslat').hasAttribute('data-ck-birincil'));
  assert.equal($('ed-dp-baslat').getAttribute('aria-disabled'), null);
  assert.equal($('ed-dp-liste').children[0].classList.contains('ed-dp-s-tamam'), true);
  inst.ac(); // açıkken ikinci açma etkisiz
  assert.equal(cagri.dlgAc, 1);
});

test('E4 pencere: başlat → disaBaslat({oran:null, kisa}); oran/kalite seçimi geçer; ilerleme progressbar\'a yazılır', () => {
  const { inst, belge, cagri, $ } = pencereKur();
  inst.ac();
  $('ed-dp-kalite').dispatch('ck-secim', { detail: { deger: '720' } });
  $('ed-dp-baslat').click();
  assert.deepEqual(cagri.baslat[0], { oran: null, kisa: 720 }, 'proje oranı aynıysa oran gönderilmez');
  assert.equal(inst.durum(), 'aktariliyor');
  assert.equal(belge.activeElement, $('ed-dp-iptal'), 'odak İptal\'e');
  assert.equal($('ed-dp-ilerleme').hidden, false);
  assert.equal($('ed-dp-baslat').hidden, true);
  inst.ilerle(42, 'kodlama', 'Kodlanıyor… %42');
  const cb = $('ed-dp-cubuk');
  assert.equal(cb.getAttribute('value'), '42', 'UX adım 3: kit progress.ck-ilerleme value');
  assert.equal(cb.getAttribute('aria-valuetext'), 'Kodlanıyor…, %42 tamamlandı');
  assert.equal($('ed-dp-yuzde').textContent, '%42');
  assert.equal($('ed-dp-asama').textContent, 'Kodlanıyor…');
  assert.equal($('ed-dp-ilerleme').getAttribute('aria-busy'), null, 'değer belli: meşgul değil');
  assert.equal($('ed-dp-kalan').textContent, 'Kalan süre hesaplanıyor…');
  // yeni dışa aktarmada oran farklıysa gönderilir
  inst.bitti('ok', 'Hazır'); inst.gec('ayarla');
  $('ed-dp-oran').dispatch('ck-secim', { detail: { deger: '16:9' } });
  $('ed-dp-baslat').click();
  assert.deepEqual(cagri.baslat[1], { oran: '16:9', kisa: 720 });
});

test('E4 pencere: aktarılırken Esc/kapat → pencere içi onay; vazgeç devam eder; evet → iptal yolu çağrılır ve pencere kapanır', () => {
  const { inst, belge, dlg, cagri, $ } = pencereKur();
  inst.ac(); $('ed-dp-baslat').click();
  const e = dlg.dispatch('cancel');
  assert.equal(e.vazgecildi, true, 'Esc pencereyi kapatmaz');
  assert.equal(inst.durum(), 'onay');
  assert.equal($('ed-dp-onay').hidden, false);
  assert.equal($('ed-dp-alt').hidden, true);
  assert.equal(belge.activeElement, $('ed-dp-devam'));
  const e2 = dlg.dispatch('cancel');
  assert.equal(e2.vazgecildi, true, 'onaydayken Esc pencereyi kapatmaz');
  assert.equal(inst.durum(), 'aktariliyor', 'onaydayken Esc = Aktarmaya devam et');
  assert.equal(cagri.iptal, 0);
  dlg.dispatch('cancel');
  assert.equal(inst.durum(), 'onay');
  $('ed-dp-devam').click();
  assert.equal(inst.durum(), 'aktariliyor');
  assert.equal($('ed-dp-onay').hidden, true);
  $('ed-dp-iptal').click(); // alt çubuktaki İptal de onaya gider
  assert.equal(inst.durum(), 'onay');
  $('ed-dp-iptal-onay').click();
  assert.equal(cagri.iptal, 1);
  assert.equal(inst.durum(), 'kapali');
  assert.equal(dlg.open, false);
  inst.bitti('bilgi', 'İptal edildi'); // hattın geç iptal bildirimi yok sayılır
  assert.equal(inst.durum(), 'kapali');
  // kapali iken close olayı (dışarıdan) tekrar açmaz; aktarılırken close → yeniden açılır ve onay
  inst.ac(); $('ed-dp-baslat').click(); dlg.close();
  assert.equal(dlg.open, true);
  assert.equal(inst.durum(), 'onay');
});

/* editor.js sonucKur'un ürettiği kart: .ed-sonuc > .ed-sonuc-sira (İndir, Kütüphaneye kaydet, Yayınla / Paylaş) + yayın kartı yuvası */
function sonucKart(belge, panel) {
  const kart = belge.createElement('div'); kart.className = 'ed-sonuc';
  const sira = belge.createElement('div'); sira.className = 'ed-sonuc-sira'; kart.appendChild(sira);
  const b = (c) => { const x = belge.createElement('button'); x.className = c; sira.appendChild(x); return x; };
  const ind = b('btn btn-cizgi btn-kucuk ed-sonuc-indir'), kay = b('btn btn-cizgi btn-kucuk ed-sonuc-kaydet'), yay = b('btn btn-ana btn-kucuk ed-sonuc-yayinla');
  const yuva = belge.createElement('div'); yuva.className = 'ed-yy-kart'; kart.appendChild(yuva);
  // editor.js yayB işleyicisi gibi: kart açılınca aria-expanded="true"
  let tik = 0; yay.addEventListener('click', () => { tik++; yay.setAttribute('aria-expanded', 'true'); });
  panel.appendChild(kart);
  return { kart, sira, ind, kay, yay, yuva, tik: () => tik };
}
const gorunen = (alt) => alt.children.filter((x) => !x.hidden);

test('Puan 3 pencere: iptal edilemeyen Esc (Chrome: araya etkinleşme girmeyen ikinci Esc) durumu değiştirmez; kapanan pencere olaydan sonra onayda yeniden açılır, odak "Aktarmaya devam et"', () => {
  const sira = [];
  const { inst, belge, dlg, cagri, $ } = pencereKur({ kokEk: { setTimeout: (f) => { sira.push(f); return sira.length; }, clearTimeout() {} } });
  const bosalt = () => { while (sira.length) sira.shift()(); };
  inst.ac(); $('ed-dp-baslat').click(); bosalt();
  const e1 = dlg.dispatch('cancel', { cancelable: true });
  assert.equal(e1.vazgecildi, true);
  assert.equal(inst.durum(), 'onay');
  assert.equal(belge.activeElement, $('ed-dp-devam'));
  // ikinci Esc iptal edilemez: preventDefault boşuna çağrılmaz, onay "vazgeç" ile aktarılıyora dönmez
  const e2 = dlg.dispatch('cancel', { cancelable: false });
  assert.notEqual(e2.vazgecildi, true);
  assert.equal(inst.durum(), 'onay', 'iptal edilemeyen Esc onayı bozmaz');
  // tarayıcı pencereyi kapatır; close olayı gelmeyebilir
  dlg.open = false;
  bosalt();
  assert.equal(dlg.open, true, 'pencere yeniden açık');
  assert.equal(inst.durum(), 'onay');
  assert.equal($('ed-dp-onay').hidden, false);
  assert.equal(belge.activeElement, $('ed-dp-devam'), 'odak Aktarmaya devam et');
  assert.equal(cagri.iptal, 0, 'aktarma iptal edilmedi');
  // aktarılırken: iptal edilemeyen Esc + close olayı → olay içinde değil, zamanlayıcıda tek açılış
  $('ed-dp-devam').click();
  assert.equal(inst.durum(), 'aktariliyor');
  const n = cagri.dlgAc;
  dlg.dispatch('cancel', { cancelable: false });
  dlg.close();
  assert.equal(dlg.open, false, 'olay içinde yeniden açılmaz');
  bosalt();
  assert.equal(dlg.open, true);
  assert.equal(cagri.dlgAc, n + 1, 'tek yeniden açılış');
  assert.equal(inst.durum(), 'onay');
  assert.equal(belge.activeElement, $('ed-dp-devam'));
  // pencere kapanmadıysa zamanlayıcı dokunmaz; iş bittiyse yeniden açmaz
  dlg.dispatch('cancel', { cancelable: false });
  bosalt();
  assert.equal(cagri.dlgAc, n + 1);
  $('ed-dp-iptal-onay').click();
  assert.equal(inst.durum(), 'kapali');
  dlg.dispatch('cancel', { cancelable: false });
  bosalt();
  assert.equal(dlg.open, false);
  assert.equal(cagri.iptal, 1);
});

test('Puan 3 CSS: dokunmatik / ≤560 px blokta Sessiz/altyazı/logo etiketi ve oran/yerleşim segmentleri 44 px; editor.css?v=f31', () => {
  const ECSS = oku('assets/editor.css');
  const i = ECSS.indexOf('@media (pointer:coarse),(max-width:560px)');
  assert.ok(i > 0, 'dokunmatik blok var');
  const blok = ECSS.slice(i, ECSS.indexOf('\n}', i));
  assert.match(blok, /\.ed-e2-kutu,\.ed-seg>\[role="radio"\]\{min-block-size:var\(--dokunma\)\}/);
  for (const H of Object.values(SAYFA)) assert.equal(H.split('/assets/editor.css?v=f31"').length - 1, 1);
});

test('Puan 3 inceleme: iş bitmişken (bitti/hata/ayar) iptal edilemeyen Esc pencereyi close olayı olmadan kapatırsa durum olaydan sonra kapali, odak tetiğe; close geldiyse dokunulmaz', () => {
  const sira = [];
  const { inst, belge, dlg, cagri, $ } = pencereKur({ kokEk: { setTimeout: (f) => { sira.push(f); return sira.length; }, clearTimeout() {} } });
  const bosalt = () => { while (sira.length) sira.shift()(); };
  const tetik = belge.getElementById('ed-disa');
  for (const son of ['ok', 'hata']) {
    inst.ac(); $('ed-dp-baslat').click(); bosalt();
    inst.bitti(son, son === 'ok' ? 'video.mp4 hazır' : 'Kodlama başarısız');
    assert.equal(inst.durum(), son === 'ok' ? 'bitti' : 'hata');
    const n = cagri.dlgAc;
    const e = dlg.dispatch('cancel', { cancelable: false });
    assert.notEqual(e.vazgecildi, true);
    dlg.open = false; // tarayıcı kapattı, close olayı yok
    assert.notEqual(inst.durum(), 'kapali', 'olay içinde dokunulmaz');
    bosalt();
    assert.equal(inst.durum(), 'kapali', son + ': bayat durum kalmaz');
    assert.equal(dlg.open, false, son + ': yeniden açılmaz');
    assert.equal(cagri.dlgAc, n);
    assert.equal(belge.activeElement, tetik, son + ': odak tetiğe');
  }
  // ayar kipinde de aynı
  inst.ac(); bosalt(); assert.equal(inst.durum(), 'ayar');
  dlg.dispatch('cancel', { cancelable: false }); dlg.open = false; bosalt();
  assert.equal(inst.durum(), 'kapali');
  // close olayı önce geldiyse zamanlayıcı bir şey değiştirmez; pencere açık kaldıysa da dokunmaz
  inst.ac(); bosalt();
  dlg.dispatch('cancel', { cancelable: false }); dlg.close();
  assert.equal(inst.durum(), 'kapali');
  const yeni = $('ed-dp-kapat'); yeni.focus();
  bosalt();
  assert.equal(inst.durum(), 'kapali');
  inst.ac(); bosalt();
  dlg.dispatch('cancel', { cancelable: false }); bosalt();
  assert.equal(dlg.open, true);
  assert.equal(inst.durum(), 'ayar', 'pencere kapanmadıysa durum aynı');
  assert.equal(cagri.iptal, 0);
});

test('Puan 3 inceleme: yeniden açılış onay düzeni çizilmiş ve "Aktarmaya devam et" autofocus\'lu açılır (başlıktan geçmez), sonra autofocus kalkar; onayda arka plan tıklaması odağı onda tutar', () => {
  const sira = [], gor = [];
  let $ = null;
  const k = pencereKur({
    kokEk: { setTimeout: (f) => { sira.push(f); return sira.length; }, clearTimeout() {} },
    dlgAc: (d) => { if ($) gor.push({ af: $('ed-dp-devam').autofocus, onay: $('ed-dp-onay').hidden, ayar: $('ed-dp-ayar').hidden }); d.showModal(); }
  });
  $ = k.$;
  const { inst, belge, dlg } = k;
  const bosalt = () => { while (sira.length) sira.shift()(); };
  inst.ac(); $('ed-dp-baslat').click(); bosalt();
  gor.length = 0;
  dlg.dispatch('cancel', { cancelable: false }); dlg.close(); bosalt();
  assert.equal(gor.length, 1, 'tek açılış');
  assert.deepEqual(gor[0], { af: true, onay: false, ayar: true }, 'açılış anında onay çizili, devam autofocus');
  assert.equal($('ed-dp-devam').autofocus, false, 'açılıştan sonra autofocus kalkar');
  assert.equal(inst.durum(), 'onay');
  assert.equal(belge.activeElement, $('ed-dp-devam'));
  // açılış hata verirse eski durum geri gelir
  $('ed-dp-devam').click(); assert.equal(inst.durum(), 'aktariliyor');
  const bozuk = pencereKur({ kokEk: { setTimeout: (f) => { sira.push(f); return sira.length; }, clearTimeout() {} }, dlgAc: (d) => { if (bozuk && bozuk.hata) throw new Error('x'); d.showModal(); } });
  bozuk.inst.ac(); bozuk.$('ed-dp-baslat').click(); bosalt();
  bozuk.hata = true;
  bozuk.dlg.dispatch('cancel', { cancelable: false }); bozuk.dlg.open = false; bosalt();
  assert.equal(bozuk.inst.durum(), 'aktariliyor', 'açılamadıysa durum geri döner');
  assert.equal(bozuk.$('ed-dp-devam').autofocus, false);
  // arka plan tıklaması: aktarılırken → onay, odak devam; onaydayken fare basışı odağı pencereye alsa da devam'a döner
  dlg.dispatch('click', { target: dlg });
  assert.equal(inst.durum(), 'onay');
  assert.equal(belge.activeElement, $('ed-dp-devam'));
  dlg.focus();
  const e = dlg.dispatch('click', { target: dlg });
  assert.equal(e.vazgecildi, true);
  assert.equal(inst.durum(), 'onay', 'onayda arka plan tıklaması durumu değiştirmez');
  assert.equal(belge.activeElement, $('ed-dp-devam'), 'odak Aktarmaya devam et');
  // pencere içi tıklama (hedef pencere değil) dokunulmaz
  $('ed-dp-kapat').focus();
  dlg.dispatch('click', { target: $('ed-dp-b') });
  assert.equal(belge.activeElement, $('ed-dp-kapat'));
});

test('Puan 3 inceleme CSS: forced-colors\'ta etkin .btn-tehlike ButtonFace/ButtonText (Canvas arka planı metni yutmaz), pasif düğme kabuk kuralında; editor.css?v=f31', () => {
  const ECSS = oku('assets/editor.css');
  assert.ok(ECSS.startsWith('/* editor.css?v=f31'));
  const i = ECSS.indexOf('@media (forced-colors:active)');
  assert.ok(i > 0, 'forced-colors bloğu var');
  const blok = ECSS.slice(i, ECSS.indexOf('\n}', i));
  assert.ok(blok.includes('body[data-sayfa="editor"] .btn-tehlike:not(:disabled):not([aria-disabled="true"]){background:ButtonFace;color:ButtonText;border:1px solid ButtonText}'));
  assert.ok(blok.includes('body[data-sayfa="editor"] .btn-tehlike:not(:disabled):not([aria-disabled="true"]):hover,body[data-sayfa="editor"] .btn-tehlike:not(:disabled):not([aria-disabled="true"]):focus-visible{border-color:Highlight}'));
  for (const H of Object.values(SAYFA)) assert.match(H, /<body[^>]*data-sayfa="editor"/);
});

test('E4 pencere: bitti → indirme odakta / hata → (UX adım 2) "Yeniden dene" birincil ve sonda, "Ayarları değiştir" ikincil yerinde; ayar kipinde gelen ilerleme yok sayılır', () => {
  const { inst, belge, $ } = pencereKur();
  const kap = $('ed-dp-kap');
  inst.ac();
  inst.ilerle(30, 'kodlama', 'x'); // ayar kipi
  assert.equal($('ed-dp-cubuk').getAttribute('value'), null);
  $('ed-dp-baslat').click();
  const K = sonucKart(belge, $('ed-disa-panel'));
  inst.bitti('ok', 'video.mp4 hazır');
  assert.equal(inst.durum(), 'bitti');
  assert.equal($('ed-dp-sonuc-b').textContent, 'Dışa aktarma tamamlandı');
  assert.equal($('ed-dp-mesaj').textContent, 'video.mp4 hazır');
  assert.equal($('ed-dp-cubuk').getAttribute('value'), '100');
  assert.equal(belge.activeElement, K.yay, 'E4-ek: odak altlıktaki birincile (Yayınla / Paylaş)');
  assert.ok(K.yay.hasAttribute('data-ck-birincil'));
  assert.equal(kap.hidden, false);
  assert.equal($('ed-dp-ayarla').hidden, false);
  assert.equal($('ed-dp-ayarla').hasAttribute('data-ck-birincil'), false, 'bitti: Ayarları değiştir ikincil');
  inst.gec('ayarla');
  assert.equal($('ed-dp-sonuca').hidden, false, 'ayarda hazır sonuç varken "Hazır videoya dön" görünür');
  assert.equal(K.yay.parentNode, K.sira, 'bitti dışında Yayınla kartta');
  $('ed-dp-baslat').click();
  inst.bitti('hata', 'Kodlama başarısız');
  assert.equal(K.yay.parentNode, K.sira, 'hata: Yayınla altlığa taşınmaz');
  assert.equal(K.yay.hasAttribute('data-ck-birincil'), false);
  assert.equal(inst.durum(), 'hata');
  const ay = $('ed-dp-ayarla'), bs = $('ed-dp-baslat'), alt = $('ed-dp-alt');
  // UX adım 2 (E2, I53/I54): hata ve iptal tek sıra (Kapat · Ayarları değiştir · birincil yeniden dene); kodsuz hatada alt kalite önerilmez
  assert.equal(bs.textContent, 'Yeniden dene');
  assert.ok(bs.hasAttribute('data-ck-birincil'), 'hata: Yeniden dene birincil');
  assert.ok(bs.classList.contains('btn-ana') && !bs.classList.contains('btn-cizgi'));
  assert.equal(ay.hasAttribute('data-ck-birincil'), false, 'hata: Ayarları değiştir ikincil');
  assert.ok(ay.classList.contains('btn-cizgi') && !ay.classList.contains('btn-ana'));
  assert.equal(alt.lastChild, bs, 'birincil alt çubukta sonda (DOM sırası = görsel sıra)');
  assert.equal(ay.nextElementSibling, $('ed-dp-iptal'), 'Ayarları değiştir yerinden oynamaz');
  assert.equal($('ed-dp-sonuc').getAttribute('data-tur'), 'hata');
  assert.equal(belge.activeElement, bs, 'odak birincile');
  assert.equal(alt.querySelectorAll('[data-ck-birincil]').length, 1, 'tek birincil');
  bs.click();
  assert.equal(inst.durum(), 'aktariliyor', 'yeniden dene aynı yolu çağırır');
  assert.equal($('ed-dp-cubuk').getAttribute('value'), '0', 'ilerleme sıfırlanır: yeni aktarma denetimle (değer bilinmiyor, çubuk 0; E3 inceleme #2) başlar');
  assert.equal($('ed-dp-ilerleme').getAttribute('aria-busy'), 'true');
  inst.bitti('hata', 'yine'); ay.click();
  assert.equal(inst.durum(), 'ayar');
  assert.equal(ay.nextElementSibling, $('ed-dp-iptal'), 'ayarda da Ayarları değiştir aynı yerde');
  assert.equal(ay.hasAttribute('data-ck-birincil'), false);
  assert.ok(bs.hasAttribute('data-ck-birincil'), 'ayar: Başlat birincil');
});

test('E4 pencere: hazır sonuç yaşarken kapatıp yeniden açınca bitti (indirme kartı); ayardan "Hazır videoya dön"; sonuç yoksa düğme gizli', () => {
  const { inst, belge, dlg, cagri, $ } = pencereKur();
  inst.ac();
  assert.equal($('ed-dp-sonuca').hidden, true, 'sonuç yokken gizli');
  $('ed-dp-baslat').click();
  const K = sonucKart(belge, $('ed-disa-panel')), satir = K.kart;
  inst.bitti('ok', 'video.mp4 hazır');
  $('ed-dp-kapat').click();
  assert.equal(inst.durum(), 'kapali'); assert.equal(dlg.open, false);
  assert.equal(K.yay.parentNode, K.sira, 'kapanınca Yayınla karta döner');
  inst.ac();
  assert.equal(inst.durum(), 'bitti', 'yeniden açılış sonucu gösterir');
  assert.equal(dlg.getAttribute('data-durum'), 'bitti');
  assert.equal($('ed-dp-kap').hidden, false);
  assert.equal(belge.activeElement, K.yay, 'E4-ek: odak altlıktaki birincile');
  assert.equal($('ed-dp-alt').lastChild, K.yay);
  assert.equal(cagri.dlgAc, 2);
  $('ed-dp-ayarla').click();
  assert.equal(inst.durum(), 'ayar');
  assert.equal($('ed-dp-sonuca').hidden, false);
  $('ed-dp-sonuca').click();
  assert.equal(inst.durum(), 'bitti', 'yeni aktarma başlatmadan sonuca dönülür');
  assert.equal(cagri.baslat.length, 1);
  // sonuç bırakıldı (ör. proje değişti): yeniden açılış ayar
  satir.parentNode.removeChild(satir);
  $('ed-dp-kapat').click(); inst.ac();
  assert.equal(inst.durum(), 'ayar');
  assert.equal($('ed-dp-sonuca').hidden, true);
});

test('E4-ek pencere: bitti\'de kartın birincili altlığın sağında (ikincil solda), tek öğe + aynı işleyici, 44 px (btn-kucuk düşer); odak ona; ayar/kapanışta karta geri döner', () => {
  const { inst, belge, dlg, $ } = pencereKur();
  const alt = $('ed-dp-alt');
  inst.ac(); $('ed-dp-baslat').click();
  const K = sonucKart(belge, $('ed-disa-panel'));
  inst.bitti('ok', 'video.mp4 hazır');
  assert.deepEqual(gorunen(alt).map((x) => x.id || x.className), ['ed-dp-kapat', 'ed-dp-ayarla', 'btn btn-ana ed-sonuc-yayinla'],
    'altlık: Kapat, Ayarları değiştir (ikincil, solda) → Yayınla / Paylaş (birincil, sağda; DOM sırası = görsel sıra)');
  assert.equal(alt.lastChild, K.yay);
  assert.equal(K.yay.classList.contains('btn-kucuk'), false, 'altlıkta 28 px küçük düğme değil (altlık .btn = --dokunma)');
  assert.equal(dlg.querySelectorAll('.ed-sonuc-yayinla').length, 1, 'çift düğme yok');
  assert.equal(dlg.querySelectorAll('[data-ck-birincil]').filter((x) => !x.hidden).length, 1, 'tek birincil');
  assert.equal($('ed-dp-baslat').hidden, true);
  assert.equal($('ed-dp-kapat').hasAttribute('data-ck-birincil'), false);
  assert.equal($('ed-dp-ayarla').hasAttribute('data-ck-birincil'), false);
  assert.deepEqual(K.sira.children, [K.ind, K.kay], 'kartta İndir + Kütüphaneye kaydet kalır');
  assert.equal(belge.activeElement, K.yay, 'bitti\'ye girişte odak birincile');
  K.yay.click();
  assert.equal(K.tik(), 1, 'aynı işleyici (editor.js yayB) çalışır');
  // ayar'a geçiş: Yayınla eski yerine (Kaydet'ten sonra), btn-kucuk geri, birincil değil; Başlat birincil
  $('ed-dp-ayarla').click();
  assert.equal(inst.durum(), 'ayar');
  assert.deepEqual(K.sira.children, [K.ind, K.kay, K.yay]);
  assert.ok(K.yay.classList.contains('btn-kucuk'));
  assert.equal(K.yay.hasAttribute('data-ck-birincil'), false);
  assert.ok($('ed-dp-baslat').hasAttribute('data-ck-birincil'));
  assert.equal(alt.querySelectorAll('.ed-sonuc-yayinla').length, 0);
  // Hazır videoya dön → yine altlıkta, odak birincilde
  $('ed-dp-sonuca').click();
  assert.equal(inst.durum(), 'bitti');
  assert.equal(alt.lastChild, K.yay); assert.equal(belge.activeElement, K.yay);
  // Esc/Kapat: pencere kapanır, düğme karta döner (odak dönüşü smc-hesap dlgAc'de)
  dlg.close();
  assert.equal(inst.durum(), 'kapali');
  assert.equal(K.yay.parentNode, K.sira);
  assert.equal(alt.querySelectorAll('.ed-sonuc-yayinla').length, 0);
});

test('E4-ek inceleme: yayın kartı açılınca altlıktaki Yayınla ikincile döner (tek dolgulu birincil işi yapmayan düğmede kalmaz); karta dönünce özgün sınıflar', () => {
  const { inst, belge, dlg, $ } = pencereKur();
  const alt = $('ed-dp-alt');
  inst.ac(); $('ed-dp-baslat').click();
  const K = sonucKart(belge, $('ed-disa-panel'));
  inst.bitti('ok', 'video.mp4 hazır');
  assert.ok(K.yay.classList.contains('btn-ana') && K.yay.hasAttribute('data-ck-birincil'), 'kart kapalıyken birincil');
  K.yay.click();
  assert.equal(K.tik(), 1);
  assert.equal(K.yay.getAttribute('aria-expanded'), 'true');
  assert.equal(K.yay.hasAttribute('data-ck-birincil'), false, 'kart açık: altlıktaki düğme birincil değil');
  assert.ok(K.yay.classList.contains('btn-cizgi') && !K.yay.classList.contains('btn-ana'));
  assert.equal(dlg.querySelectorAll('[data-ck-birincil]').filter((x) => !x.hidden).length, 0, 'dolgulu yanlış eylem yok');
  assert.equal(alt.lastChild, K.yay, 'yeri değişmez');
  // ayar → karta döner: özgün sınıflar (btn-ana, btn-kucuk), birincil işareti yok
  $('ed-dp-ayarla').click();
  assert.equal(K.yay.parentNode, K.sira);
  assert.ok(K.yay.classList.contains('btn-ana') && !K.yay.classList.contains('btn-cizgi') && K.yay.classList.contains('btn-kucuk'));
  assert.equal(K.yay.hasAttribute('data-ck-birincil'), false);
  // Hazır videoya dön: kart hâlâ açık → altlıkta ikincil, odak düğmede (tıklayınca editor.js karta taşır)
  $('ed-dp-sonuca').click();
  assert.equal(alt.lastChild, K.yay);
  assert.equal(K.yay.hasAttribute('data-ck-birincil'), false);
  assert.ok(K.yay.classList.contains('btn-cizgi'));
  assert.equal(belge.activeElement, K.yay);
  // ikinci tıklama dinleyiciyi çoğaltmaz, durum aynı
  K.yay.click();
  assert.equal(K.tik(), 2);
  assert.ok(K.yay.classList.contains('btn-cizgi'));
});

test('E4-ek pencere: kart bırakılınca (yeni aktarma / proje değişimi) altlıkta yetim Yayınla kalmaz; yeni kartın düğmesi taşınır; onay düzeni değişmez', () => {
  const { inst, belge, dlg, $ } = pencereKur();
  const alt = $('ed-dp-alt');
  inst.ac(); $('ed-dp-baslat').click();
  const K1 = sonucKart(belge, $('ed-disa-panel'));
  inst.bitti('ok', 'a.mp4 hazır');
  assert.equal(alt.lastChild, K1.yay);
  // editor.js birak(): kart kaldırılır ve altlığa taşınmış yayB de çıkarılır; burada yalnız kart kalkar → pencere temizler
  K1.kart.parentNode.removeChild(K1.kart);
  const K2 = sonucKart(belge, $('ed-disa-panel'));
  $('ed-dp-ayarla').click(); $('ed-dp-sonuca').click();
  assert.equal(inst.durum(), 'bitti');
  assert.equal(alt.querySelectorAll('.ed-sonuc-yayinla').length, 1, 'eski kartın düğmesi altlıktan çıktı');
  assert.equal(alt.lastChild, K2.yay);
  assert.equal(K1.yay.parentNode === alt, false);
  // onay: altlık gizli, onay düğmeleri (devam, iptal-onay) sırası aynı
  $('ed-dp-ayarla').click(); $('ed-dp-baslat').click(); $('ed-dp-kapat').click();
  assert.equal(inst.durum(), 'onay');
  assert.equal(alt.hidden, true);
  const onay = $('ed-dp-onay');
  assert.deepEqual(onay.children.map((x) => x.id), ['ed-dp-devam', 'ed-dp-iptal-onay']);
  assert.equal(K2.yay.parentNode, K2.sira);
  // vazgeç → aktarma sürer; hat iptal bildirir → iptal: Yayınla kartta, "Yeniden başlat" birincil ve odakta
  $('ed-dp-devam').click(); assert.equal(inst.durum(), 'aktariliyor');
  inst.bitti('bilgi', 'İptal edildi');
  assert.equal(inst.durum(), 'iptal');
  assert.equal(K2.yay.parentNode, K2.sira);
  assert.equal(K2.yay.hasAttribute('data-ck-birincil'), false);
  assert.ok($('ed-dp-baslat').hasAttribute('data-ck-birincil'));
  assert.equal(belge.activeElement, $('ed-dp-baslat'));
  assert.equal(dlg.open, true);
});

test('E4 pencere: örnek kipte ve başlamayan dışa aktarmada pencere içi not (editör nedeni aynen); not hata/iptal\'de de görünür; ön denetim engelinde başlat aria-disabled ve tıklama açıklanır', () => {
  const o = pencereKur({ ornek: true });
  o.inst.ac(); o.$('ed-dp-baslat').click();
  assert.equal(o.cagri.baslat.length, 0);
  assert.equal(o.inst.durum(), 'ayar');
  assert.equal(o.$('ed-dp-not').hidden, false);
  assert.match(o.$('ed-dp-not').textContent, /Örnek kipte/);
  assert.equal(o.$('ed-dp-canli').textContent, '', 'role=status nota yazılan metin canlı bölgeye ikinci kez yazılmaz');
  const b = pencereKur({ baslat: () => undefined });
  b.inst.ac(); b.$('ed-dp-baslat').click();
  assert.equal(b.inst.durum(), 'ayar');
  assert.match(b.$('ed-dp-not').textContent, /başlamadı/);
  assert.match(b.$('ed-dp-not').textContent, /yenile/, 'genel başlamadı metni sonraki adımı söyler');
  // editör nedeni (a.bildir metni) pencereye döner
  const n = pencereKur({ baslat: () => 'Önce çizelgeye bir klip ekle.' });
  n.inst.ac(); n.$('ed-dp-baslat').click();
  assert.equal(n.inst.durum(), 'ayar');
  assert.equal(n.$('ed-dp-not').textContent, 'Önce çizelgeye bir klip ekle.');
  assert.equal(n.$('ed-dp-not').hidden, false);
  // hata kipinde yeniden dene başlamazsa not görünür kalır (ayar dışında da)
  let ilk = true;
  const h = pencereKur({ baslat: () => { if (ilk) { ilk = false; return true; } return 'Dışa aktarma zaten sürüyor.'; } });
  h.inst.ac(); h.$('ed-dp-baslat').click(); h.inst.bitti('hata', 'x');
  assert.equal(h.$('ed-dp-not').hidden, true, 'durum değişiminde temizlenir');
  h.$('ed-dp-baslat').click();
  assert.equal(h.inst.durum(), 'hata');
  assert.equal(h.$('ed-dp-not').hidden, false, 'hata kipinde not görünür');
  assert.equal(h.$('ed-dp-not').textContent, 'Dışa aktarma zaten sürüyor.');
  assert.equal(h.$('ed-dp-not').parentNode, h.dlg, 'not ayar bölümünün dışında');
  h.$('ed-dp-ayarla').click();
  assert.equal(h.$('ed-dp-not').hidden, true);
  // engel: aria-disabled + kit yokken tıklama → açıklama notu
  const e = pencereKur({ proje: () => ({ json: proje([vk(1, 0, 200, 200)]) }) });
  e.inst.ac();
  assert.equal(e.$('ed-dp-baslat').getAttribute('aria-disabled'), 'true');
  assert.equal(e.$('ed-dp-baslat').getAttribute('aria-describedby'), 'ed-dp-liste');
  e.$('ed-dp-baslat').click();
  assert.equal(e.cagri.baslat.length, 0);
  assert.equal(e.$('ed-dp-liste').children[0].id, 'ed-dp-engel');
  assert.equal(e.$('ed-dp-not').hidden, false);
  assert.match(e.$('ed-dp-not').textContent, /^Dışa aktarma henüz başlatılamaz: /);
});

test('E4 pasif tıklama: kit tıklamayı keserken pencere yakalama dinleyicisi Başlat engelini ve mobil çubuğu açıklar', () => {
  const dinle = [];
  const kokEk = { addEventListener: (t, f, yak) => { if (t === 'click' && yak === true) dinle.push(f); } };
  const e = pencereKur({ kokEk, proje: () => ({ json: proje([vk(1, 0, 200, 200)]) }) });
  assert.equal(dinle.length, 1, 'tek pencere yakalama dinleyicisi');
  e.inst.ac();
  const bs = e.$('ed-dp-baslat');
  dinle[0]({ target: bs });
  assert.match(e.$('ed-dp-not').textContent, /^Dışa aktarma henüz başlatılamaz: /);
  // pasif olmayan / ilgisiz hedef: dokunulmaz
  e.inst.gec('kapat');
  const b = pencereKur({ kokEk: { addEventListener: (t, f) => dinle.push(f) } });
  b.inst.ac(); dinle[dinle.length - 1]({ target: b.$('ed-dp-baslat') });
  assert.equal(b.$('ed-dp-not').hidden, true);
  assert.equal(b.cagri.baslat.length, 0, 'yakalama dinleyicisi başlatmaz');
});

test('E4 mobil çubuk: pasif düğme dokunuşu sessiz kalmaz — boş çizelgede "önce klip ekle", aria-disabled hedef (Böl) kendi notunu gösterir, doğal disabled genel açıklama', () => {
  function kurMb(klipler) {
    const dinle = [], duyuru = [];
    const kokEk = { addEventListener: (t, f, yak) => { if (t === 'click' && yak === true) dinle.push(f); }, MutationObserver: function () { this.observe = () => {}; } };
    const { belge, yeni } = sahteDom();
    const edKok = yeni('div', 'ed-kok'), pr = yeni('div'); pr.className = 'ed-proje'; edKok.appendChild(pr);
    const oy = yeni('button'); oy.className = 'ed-oynat'; pr.appendChild(oy);
    const bol = yeni('button'); bol.setAttribute('data-ed6', 'bol'); bol.setAttribute('aria-disabled', 'true'); pr.appendChild(bol);
    const not = yeni('p', 'ed6-bol-not'); not.hidden = false; let kay = 0; not.scrollIntoView = () => { kay++; }; pr.appendChild(not);
    const den = yeni('section'); den.className = 'ed8-denetci'; pr.appendChild(den);
    const kut = yeni('button', 'ed-kutuphane'); pr.appendChild(kut);
    const disa = yeni('button', 'ed-disa'); disa.disabled = true; pr.appendChild(disa);
    let bolTik = 0; bol.addEventListener('click', () => bolTik++);
    P.kur({ belge, kok: Object.assign({ smcEditorDisa: D, setTimeout: (f) => f() }, kokEk), dil: 'tr', C, edKok, tetik: disa,
      bildir: (m, t) => duyuru.push([m, t]), proje: () => ({ json: proje(klipler) }) });
    const mb = belge.getElementById('ed-mb');
    const b = (ad) => mb.children.find((x) => x.getAttribute('data-ed-mb') === ad);
    return { dinle, duyuru, mb, b, bolTik: () => bolTik, kay: () => kay };
  }
  const k = kurMb([vk(1, 0, 10, 60)]);
  assert.ok(k.mb, 'çubuk projede kurulur');
  assert.equal(k.b('bol').getAttribute('aria-disabled'), 'true');
  assert.equal(k.b('disa').getAttribute('aria-disabled'), 'true');
  assert.equal(k.b('oynat').getAttribute('aria-disabled'), null);
  k.b('bol').click(); // kabarcık tıklaması pasif düğmede bir şey yapmaz
  assert.equal(k.bolTik(), 0);
  k.dinle[0]({ target: k.b('bol') });
  assert.equal(k.bolTik(), 1, 'Böl hedefi tıklanır: editörün yakalama dinleyicisi satır içi notunu gösterir');
  assert.equal(k.kay(), 1, 'not görünür alana kaydırılır');
  assert.equal(k.duyuru.length, 0);
  k.dinle[0]({ target: k.b('disa') });
  assert.deepEqual(k.duyuru.pop(), ['Dışa aktar şu an kullanılamıyor.', 'bilgi']);
  k.dinle[0]({ target: k.b('oynat') }); // pasif değil: dokunulmaz
  assert.equal(k.duyuru.length, 0);
  const bos = kurMb([]);
  bos.dinle[0]({ target: bos.b('bol') });
  assert.equal(bos.bolTik(), 0);
  assert.deepEqual(bos.duyuru.pop(), ['Önce çizelgeye klip ekle; bu düğme ondan sonra açılır.', 'bilgi']);
  assert.equal(P.metin('en', 'mb_kapali', { m: P.metin('en', 'disa') }), 'Export is not available right now.');
});

test('E4 boş durumlar: proje listesi ve Kütüphane seçicisi tek birincil eylemli blok; dolunca eski düzene döner', () => {
  const { inst, belge } = pencereKur();
  const yeni = (t, i) => { const x = belge.createElement(t); if (i) x.setAttribute('id', i); return x; };
  const liste = yeni('div'), durum = yeni('p', 'ed-durum'), yeniB = yeni('button', 'ed-yeni');
  let tik = 0; yeniB.addEventListener('click', () => tik++);
  liste.appendChild(durum); liste.appendChild(yeniB);
  inst.bosListe(durum, yeniB, true);
  const blok = belge.getElementById('ed-bos-liste');
  assert.ok(blok && blok.classList.contains('ed-dp-bos'));
  assert.equal(durum.parentNode, blok, 'durum metni bloğun içinde');
  assert.equal(yeniB.hidden, true, 'tek birincil eylem: üstteki Yeni proje gizlenir');
  const eylem = blok.querySelector('.ed-dp-bos-eylem');
  assert.equal(eylem.textContent, 'Yeni proje oluştur');
  assert.ok(eylem.classList.contains('btn-ana'));
  assert.ok(eylem.hasAttribute('data-ck-birincil'), 'studyo.css .btn-ana dolgusu yalnız [data-ck-birincil] ile');
  eylem.click(); assert.equal(tik, 1);
  inst.bosListe(durum, yeniB, true);
  assert.equal(liste.querySelectorAll('#ed-bos-liste').length, 1, 'tekrar çağrıda çoğalmaz');
  inst.bosListe(durum, yeniB, false);
  assert.equal(belge.getElementById('ed-bos-liste').parentNode, null);
  assert.equal(durum.parentNode, liste);
  assert.equal(yeniB.hidden, false);
  // seçici
  const sec = yeni('div'), secDurum = yeni('p', 'ed-sec-durum'); sec.appendChild(secDurum);
  inst.bosSec(secDurum, true);
  const sb = belge.getElementById('ed-bos-sec');
  assert.equal(sb.querySelector('.ed-dp-bos-eylem').textContent, 'Bilgisayarından yükle');
  assert.ok(sb.querySelector('.ed-dp-bos-eylem').hasAttribute('data-ck-birincil'));
  assert.equal(sb.querySelector('.ed-dp-bos-d').textContent, 'Bilgisayarındaki dosyayı doğrudan çizelgeye ekleyebilirsin.', 'gövde metni sonraki adımı söyler');
  assert.equal(secDurum.parentNode, sb);
  inst.bosSec(secDurum, false);
  assert.equal(secDurum.parentNode, sec);
  assert.equal(sb.parentNode, null);
});

/* ---------- kaynak, CSS, sayfa ---------- */
test('E4 kaynak: ?v başlığı, CSP dostu (innerHTML/eval/on*/satır içi stil yok; UX adım 3: .style hiç yok), confirm yok', () => {
  assert.match(KOD, /^\/\* editor-disa-pencere\.js\?v=f13 /);
  assert.match(CSS, /^\/\* editor-disa-pencere\.css\?v=f6 /);
  assert.doesNotMatch(KOD, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\.on[a-z]+\s*=|setAttribute\('style'/);
  assert.doesNotMatch(KOD, /\.style\b/, 'UX adım 3: çubuk kit <progress> value ile; satır içi stil yok');
  assert.doesNotMatch(KOD, /fetch\(|XMLHttpRequest|localStorage/);
});

test('E4 CSS: renk sabiti yok, z-index token, 44 px dokunma, güvenli alan, <600 px alt çubuk, reduced-motion + forced-colors', () => {
  const ana = CSS.replace(/@media \(forced-colors[\s\S]*$/, '');
  assert.doesNotMatch(ana.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  for (const m of CSS.matchAll(/z-index:\s*([^;}]+)/g)) assert.match(m[1], /^var\(--ck-z-/);
  assert.match(CSS, /\.ed-mb\{display:none\}/);
  assert.match(CSS, /@media \(max-width:\s*599\.98px\)/);
  assert.match(CSS, /env\(safe-area-inset-bottom\)/);
  assert.match(CSS, /\.ed-mb-b\{[^}]*min-width:var\(--dokunma\);min-height:var\(--dokunma\)/);
  assert.doesNotMatch(CSS.replace(/\/\*[\s\S]*?\*\//g, ''), /\.ed-dp-dolu|--ed-dp-y|\.ed-dp-x\b/, 'UX adım 3: eski dolgu çubuğu ve X kuralları kalktı');
  assert.match(CSS, /@media \(forced-colors:\s*active\)\{[\s\S]*\.ed-mb-b:focus-visible\{outline:2px solid Highlight/);
  assert.doesNotMatch(CSS.replace(/\/\*[\s\S]*?\*\//g, ''), /column-reverse/, 'DOM sırası = görsel sıra');
  assert.match(CSS, /\.ed-dp-alt\{flex-direction:column;align-items:stretch\}/);
  // E4-ek: pencerede kart düğmeleri --ck-h-md (btn-kucuk 28 px değil); mobilde kart düğmeleri de tam genişlik alt alta
  assert.match(CSS, /\.ed-dp-kap \.ed-sonuc-sira \.btn\{min-block-size:var\(--ck-h-md\)/);
  assert.match(CSS, /@media \(max-width:599\.98px\)\{[^@]*\.ed-dp-kap \.ed-sonuc-sira\{flex-direction:column;align-items:stretch\}/);
  assert.match(CSS, /\.ed-dp-alt\{justify-content:flex-end\}/, 'masaüstü: birincil sağda');
  // E4-ek inceleme: <600 px'te ayak düğmeleri 48 px (--ck-h-lg), kart düğmeleri ince işaretçide de --dokunma (--ck-h-md 40'ı ezer)
  const dar = CSS.slice(CSS.indexOf('@media (max-width:599.98px){'));
  assert.match(dar, /^@media \(max-width:599\.98px\)\{[^@]*\.ed-dp-alt \.btn,\.ed-dp-onay-e \.btn\{min-block-size:var\(--ck-h-lg\)\}/);
  assert.match(dar, /^@media \(max-width:599\.98px\)\{[^@]*\.ed-dp-kap \.ed-sonuc-sira \.btn\{min-block-size:var\(--dokunma\)\}/);
  assert.ok(CSS.indexOf('.ed-dp-kap .ed-sonuc-sira .btn{min-block-size:var(--ck-h-md)') < CSS.indexOf('.ed-dp-kap .ed-sonuc-sira .btn{min-block-size:var(--dokunma)}'), 'dar ekran kuralı sonra (aynı özgüllük)');
  assert.match(CSS, /body\.ed-mb-acik \.st-ust-orta \.pn-menu\{display:inline-grid\}/, 'mobilde menü düğmesi üst çubukta');
  assert.match(CSS, /#ed-bos-sec>\.ed-sec-durum\{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset\(50%\)/);
});

test('E4 sayfalar: yeni css/js pinli ve sırada (editor-disa sonra, editor.js önce); editor.js f14; pencere iskeleti TR/EN tek', () => {
  for (const [dil, H] of Object.entries(SAYFA)) {
    assert.equal(H.split('/assets/editor-disa-pencere.js?v=f13" defer></script>').length - 1, 1, dil + ' js');
    assert.equal(H.split('<link rel="stylesheet" href="/assets/editor-disa-pencere.css?v=f6">').length - 1, 1, dil + ' css');
    const i = (s) => H.indexOf(s);
    assert.ok(i('/assets/editor-disa.js?v=f10') < i('/assets/editor-disa-pencere.js?v=f13'));
    assert.ok(i('/assets/editor-disa-pencere.js?v=f13') < i('/assets/editor.js?v=f48'));
    assert.ok(i('/assets/editor-e6.css?v=f9') < i('/assets/editor-disa-pencere.css?v=f6'));
    for (const id of ['dlg-ed-disa', 'ed-dp-b', 'ed-dp-oran', 'ed-dp-kalite', 'ed-dp-boyut', 'ed-dp-liste', 'ed-dp-cubuk',
      'ed-dp-onay', 'ed-dp-devam', 'ed-dp-iptal-onay', 'ed-dp-sonuc', 'ed-dp-kap', 'ed-dp-canli', 'ed-dp-kapat', 'ed-dp-sonuca', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat', 'ed-dp-not']) {
      assert.equal(H.split('id="' + id + '"').length - 1, 1, dil + ' #' + id);
    }
    assert.match(H, /<dialog class="dlg-k ed-dp" id="dlg-ed-disa" aria-labelledby="ed-dp-b" data-durum="kapali">/);
    assert.match(H, /<progress class="ck-ilerleme ed-dp-cubuk" id="ed-dp-cubuk" max="100" value="0" aria-label="[^"]+"><\/progress>/);
    assert.doesNotMatch(H, /id="ed-dp-x"|id="ed-dp-dolu"|role="progressbar"/);
    assert.match(H, /id="ed-dp-canli" aria-live="polite"/);
    assert.match(H, /class="ck-seg ck-seg--tam" role="radiogroup" id="ed-dp-oran" aria-labelledby="ed-dp-oran-b"/);
    assert.match(H, /class="ck-seg ck-seg--tam" role="radiogroup" id="ed-dp-kalite" aria-labelledby="ed-dp-kalite-b"/);
    for (const v of P.ORAN.concat(P.KALITE)) assert.ok(H.includes('data-deger="' + v + '"'), dil + ' ' + v);
    assert.match(H, /id="ed-disa" aria-haspopup="dialog" disabled>/);
    // not ayar bölümünün dışında: sonuç ile kap arasında (hata/iptal'de de görünür)
    assert.ok(i('id="ed-dp-sonuc"') < i('id="ed-dp-not"') && i('id="ed-dp-not"') < i('id="ed-dp-kap"'));
    const ayarBol = H.slice(i('id="ed-dp-ayar"'), i('id="ed-dp-ilerleme"'));
    assert.ok(ayarBol.length > 0 && !ayarBol.includes('ed-dp-not'));
    assert.match(H, /id="ed-dp-not" role="status" hidden>/);
    assert.match(H, /id="ed-dp-kapat">[^<]+<\/button><button type="button" class="btn btn-cizgi" id="ed-dp-sonuca" hidden>/);
    assert.equal((H.match(/<button[^>]*id="ed-disa"/g) || []).length, 1, 'tetik tek');
  }
  assert.match(SAYFA.tr, /Aktarma iptal edilsin mi\?/);
  assert.match(SAYFA.en, /Cancel the export\?/);
  assert.match(SAYFA.tr, /id="ed-dp-sonuca" hidden>Hazır videoya dön</);
  assert.match(SAYFA.en, /id="ed-dp-sonuca" hidden>Back to finished video</);
  assert.doesNotMatch(SAYFA.en, /Dışa aktar|Aktarma iptal|Kapat</);
});

test('E4 editor.js: yalnız kancalar — pencere kurulumu, ac, ilerle/bitti bildirimleri, boş durumlar; pencere yoksa eski yol', () => {
  assert.match(ED, /^\/\* editor\.js\?v=f48 /);
  assert.match(ED, /var DP=kok\.smcEditorDisaPencere\?kok\.smcEditorDisaPencere\.kur\(\{belge:d,kok:kok,dil:DIL,C:C,tetik:disaB,dlgAc:a\.dlgAc,ornek:!!ORNEK,bildir:a\.bildir,/);
  // başlamama nedeni (a.bildir metni) pencereye döner; a.bildir her durumda geri yüklenir
  assert.ok(ED.includes("baslat:function(o){var b=a.bildir,n='';a.bildir=function(m,t){n=m;return b(m,t)};try{return disaBaslat(o)===true||n||false}finally{a.bildir=b}}"));
  assert.ok(ED.includes("if(disaB)disaB.addEventListener('click',function(){if(DP)DP.ac();else disaBaslat()});"));
  assert.ok(ED.includes('if(DP)DP.ilerle(y,asama,m);'));
  assert.ok(ED.includes('if(DP)DP.bitti(tur,m,kod);'));
  // E4-ek: pencere bitti'deyse İndir'e odak çekilmez; birak altlığa taşınmış Yayınla'yı da kaldırır
  assert.ok(ED.includes("if(ayni&&SON&&!(DP&&DP.durum()==='bitti'))SON.odak.focus();"));
  assert.ok(ED.includes('if(yayB.parentNode&&yayB.parentNode!==sira)yayB.parentNode.removeChild(yayB);'));
  // E4-ek inceleme: altlıktaki Yayınla kartı açınca odak karta (kart DOM'da düğmeden önce); kanal/uyarı düğmenin açıklaması
  assert.ok(ED.includes("yayB.setAttribute('aria-expanded',s.yayin?'true':'false');\n    /* E4-ek"));
  assert.ok(ED.includes('if(s.yayin&&yayB.parentNode!==sira)kartOdak();'));
  // E11 inceleme: açıklama kanal satırının yalnız metin kısmı (bağlantı adları karışmaz) + uyarı
  assert.ok(ED.includes("'aria-describedby':'ed-sonuc-kanal-m ed-sonuc-uyari'"));
  assert.ok(KOD.includes("kart.querySelector('.ed-sonuc-yayinla')"), 'pencere kartın birincilini sınıfla bulur (yayın kartındaki .btn-ana değil)');
  assert.ok(ED.includes('if(DP)DP.bosListe(durum,yeniB,!S.liste.length);'));
  assert.ok(ED.includes('if(DP)DP.bosSec(secDurum,!secIz.children.length);'));
  const db = ED.slice(ED.indexOf('function disaBaslat(o){'), ED.indexOf("if(disaB)disaB.addEventListener('click',"));
  assert.match(db, /var js=o&&o\.oran\?Object\.assign\(\{\},p\.json,\{oran:o\.oran\}\):p\.json,kisa=o&&o\.kisa\?o\.kisa:undefined;/);
  assert.match(db, /D\.aktar\(\{json:js,kisa:kisa,/);
  assert.match(db, /return true;\s*\}\s*$/);
  assert.doesNotMatch(db, /p\.json\.oran\s*=|S\.proje\.json\.oran\s*=/, 'proje oranı değişmez');
});
