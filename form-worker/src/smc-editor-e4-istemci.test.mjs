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
      classList: {
        contains: (c) => (oz.get('class') || '').split(/\s+/).includes(c),
        add: (c) => { if (!x.classList.contains(c)) oz.set('class', ((oz.get('class') || '') + ' ' + c).trim()); },
        remove: (c) => oz.set('class', (oz.get('class') || '').split(/\s+/).filter((y) => y !== c).join(' '))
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
      closest(s) { for (let y = x; y; y = y.parentNode) if (s.startsWith('.') ? y.classList.contains(s.slice(1)) : eslesir(y, s)) return y; return null; },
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
  for (const i of ['ed-dp-b', 'ed-dp-x']) id(i === 'ed-dp-b' ? 'h2' : 'button', i);
  const ayar = id('div', 'ed-dp-ayar');
  const oranG = id('div', 'ed-dp-oran', ayar), kaliteG = id('div', 'ed-dp-kalite', ayar);
  for (const v of P.ORAN) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); oranG.appendChild(b); }
  for (const v of P.KALITE) { const b = yeni('button'); b.setAttribute('role', 'radio'); b.setAttribute('data-deger', v); kaliteG.appendChild(b); }
  id('ul', 'ed-dp-liste', ayar); id('p', 'ed-dp-not', ayar);
  const il = id('div', 'ed-dp-ilerleme');
  for (const i of ['ed-dp-yuzde', 'ed-dp-cubuk', 'ed-dp-asama', 'ed-dp-kalan']) id('p', i, il);
  id('span', 'ed-dp-dolu', belge.getElementById('ed-dp-cubuk'));
  const onay = id('div', 'ed-dp-onay'); id('button', 'ed-dp-devam', onay); id('button', 'ed-dp-iptal-onay', onay);
  const sonuc = id('div', 'ed-dp-sonuc'); id('h3', 'ed-dp-sonuc-b', sonuc); id('p', 'ed-dp-mesaj', sonuc);
  id('div', 'ed-dp-kap'); id('p', 'ed-dp-canli');
  const alt = id('div', 'ed-dp-alt');
  for (const i of ['ed-dp-kapat', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat']) id('button', i, alt);
  const panel = yeni('section', 'ed-disa-panel');
  const tetik = yeni('button', 'ed-disa');
  const cagri = { baslat: [], iptal: 0, dlgAc: 0 };
  const zaman = { setTimeout: (f) => f() };
  const kok = Object.assign({ smcEditorDisa: D }, zaman);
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
  assert.equal(cb.getAttribute('aria-valuenow'), '42');
  assert.equal(cb.getAttribute('aria-valuetext'), 'Kodlanıyor…, %42 tamamlandı');
  assert.equal($('ed-dp-yuzde').textContent, '%42');
  assert.equal($('ed-dp-asama').textContent, 'Kodlanıyor…');
  assert.equal($('ed-dp-dolu').style._['--ed-dp-y'], '42%');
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

test('E4 pencere: bitti → indirme odakta / hata → "Yeniden dene" birincil; ayar kipinde gelen ilerleme yok sayılır', () => {
  const { inst, belge, $ } = pencereKur();
  const kap = $('ed-dp-kap');
  inst.ac();
  inst.ilerle(30, 'kodlama', 'x'); // ayar kipi
  assert.equal($('ed-dp-cubuk').getAttribute('aria-valuenow'), null);
  $('ed-dp-baslat').click();
  // editor.js sonucKur'un ürettiği satır
  const satir = belge.createElement('div'); satir.className = 'ed-sonuc';
  const ind = belge.createElement('button'); ind.className = 'btn btn-ana'; satir.appendChild(ind);
  $('ed-disa-panel').appendChild(satir);
  inst.bitti('ok', 'video.mp4 hazır');
  assert.equal(inst.durum(), 'bitti');
  assert.equal($('ed-dp-sonuc-b').textContent, 'Dışa aktarma tamamlandı');
  assert.equal($('ed-dp-mesaj').textContent, 'video.mp4 hazır');
  assert.equal($('ed-dp-cubuk').getAttribute('aria-valuenow'), '100');
  assert.equal(belge.activeElement, ind, 'odak İndir\'e');
  assert.ok(ind.hasAttribute('data-ck-birincil'));
  assert.equal(kap.hidden, false);
  assert.equal($('ed-dp-ayarla').hidden, false);
  inst.gec('ayarla'); $('ed-dp-baslat').click();
  inst.bitti('hata', 'Kodlama başarısız');
  assert.equal(inst.durum(), 'hata');
  assert.equal($('ed-dp-baslat').textContent, 'Yeniden dene');
  assert.ok($('ed-dp-baslat').hasAttribute('data-ck-birincil'));
  assert.equal($('ed-dp-sonuc').getAttribute('data-tur'), 'hata');
  assert.equal(belge.activeElement, $('ed-dp-baslat'));
  $('ed-dp-baslat').click();
  assert.equal(inst.durum(), 'aktariliyor', 'yeniden dene aynı yolu çağırır');
  assert.equal($('ed-dp-cubuk').getAttribute('aria-valuenow'), '0', 'ilerleme sıfırlanır');
});

test('E4 pencere: örnek kipte ve başlamayan dışa aktarmada pencere içi not; ön denetim engelinde başlat aria-disabled', () => {
  const o = pencereKur({ ornek: true });
  o.inst.ac(); o.$('ed-dp-baslat').click();
  assert.equal(o.cagri.baslat.length, 0);
  assert.equal(o.inst.durum(), 'ayar');
  assert.equal(o.$('ed-dp-not').hidden, false);
  assert.match(o.$('ed-dp-not').textContent, /Örnek kipte/);
  const b = pencereKur({ baslat: () => undefined });
  b.inst.ac(); b.$('ed-dp-baslat').click();
  assert.equal(b.inst.durum(), 'ayar');
  assert.match(b.$('ed-dp-not').textContent, /başlamadı/);
  const e = pencereKur({ proje: () => ({ json: proje([vk(1, 0, 200, 200)]) }) });
  e.inst.ac();
  assert.equal(e.$('ed-dp-baslat').getAttribute('aria-disabled'), 'true');
  assert.equal(e.$('ed-dp-baslat').getAttribute('aria-describedby'), 'ed-dp-liste');
  e.$('ed-dp-baslat').click();
  assert.equal(e.cagri.baslat.length, 0);
  assert.equal(e.$('ed-dp-liste').children[0].id, 'ed-dp-engel');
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
  assert.equal(secDurum.parentNode, sb);
  inst.bosSec(secDurum, false);
  assert.equal(secDurum.parentNode, sec);
  assert.equal(sb.parentNode, null);
});

/* ---------- kaynak, CSS, sayfa ---------- */
test('E4 kaynak: ?v başlığı, CSP dostu (innerHTML/eval/on*/satır içi stil yok; yalnız --ed-dp-y setProperty), confirm yok', () => {
  assert.match(KOD, /^\/\* editor-disa-pencere\.js\?v=f1 /);
  assert.match(CSS, /^\/\* editor-disa-pencere\.css\?v=f1 /);
  assert.doesNotMatch(KOD, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\.on[a-z]+\s*=|setAttribute\('style'/);
  const st = [...KOD.matchAll(/\.style\.(\w+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(st)], ['setProperty']);
  for (const m of KOD.matchAll(/setProperty\('([^']+)'/g)) assert.match(m[1], /^--ed-dp-/);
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
  assert.match(CSS, /@media \(prefers-reduced-motion:\s*reduce\)\{\s*\.ed-dp-dolu\{transition:none\}/);
  assert.match(CSS, /@media \(forced-colors:\s*active\)\{[\s\S]*\.ed-mb-b:focus-visible\{outline:2px solid Highlight/);
  assert.match(CSS, /\.ed-dp-dolu\{[^}]*inline-size:var\(--ed-dp-y,0%\)/);
});

test('E4 sayfalar: yeni css/js pinli ve sırada (editor-disa sonra, editor.js önce); editor.js f13; pencere iskeleti TR/EN tek', () => {
  for (const [dil, H] of Object.entries(SAYFA)) {
    assert.equal(H.split('/assets/editor-disa-pencere.js?v=f1" defer></script>').length - 1, 1, dil + ' js');
    assert.equal(H.split('<link rel="stylesheet" href="/assets/editor-disa-pencere.css?v=f1">').length - 1, 1, dil + ' css');
    const i = (s) => H.indexOf(s);
    assert.ok(i('/assets/editor-disa.js?v=f4') < i('/assets/editor-disa-pencere.js?v=f1'));
    assert.ok(i('/assets/editor-disa-pencere.js?v=f1') < i('/assets/editor.js?v=f13'));
    assert.ok(i('/assets/editor-e6.css?v=f3') < i('/assets/editor-disa-pencere.css?v=f1'));
    for (const id of ['dlg-ed-disa', 'ed-dp-b', 'ed-dp-x', 'ed-dp-oran', 'ed-dp-kalite', 'ed-dp-liste', 'ed-dp-cubuk', 'ed-dp-dolu',
      'ed-dp-onay', 'ed-dp-devam', 'ed-dp-iptal-onay', 'ed-dp-sonuc', 'ed-dp-kap', 'ed-dp-canli', 'ed-dp-kapat', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat']) {
      assert.equal(H.split('id="' + id + '"').length - 1, 1, dil + ' #' + id);
    }
    assert.match(H, /<dialog class="dlg-k ed-dp" id="dlg-ed-disa" aria-labelledby="ed-dp-b" data-durum="kapali">/);
    assert.match(H, /id="ed-dp-cubuk" role="progressbar"[^>]*aria-valuemin="0"[^>]*aria-valuemax="100"[^>]*aria-valuenow="0"/);
    assert.match(H, /id="ed-dp-canli" aria-live="polite"/);
    assert.match(H, /class="ck-seg ck-seg--tam" role="radiogroup" id="ed-dp-oran" aria-labelledby="ed-dp-oran-b"/);
    assert.match(H, /class="ck-seg ck-seg--tam" role="radiogroup" id="ed-dp-kalite" aria-labelledby="ed-dp-kalite-b"/);
    for (const v of P.ORAN.concat(P.KALITE)) assert.ok(H.includes('data-deger="' + v + '"'), dil + ' ' + v);
    assert.match(H, /id="ed-disa" aria-haspopup="dialog" disabled>/);
    assert.equal((H.match(/<button[^>]*id="ed-disa"/g) || []).length, 1, 'tetik tek');
  }
  assert.match(SAYFA.tr, /Aktarma iptal edilsin mi\?/);
  assert.match(SAYFA.en, /Cancel the export\?/);
  assert.doesNotMatch(SAYFA.en, /Dışa aktar|Aktarma iptal|Kapat</);
});

test('E4 editor.js: yalnız kancalar — pencere kurulumu, ac, ilerle/bitti bildirimleri, boş durumlar; pencere yoksa eski yol', () => {
  assert.match(ED, /^\/\* editor\.js\?v=f13 /);
  assert.match(ED, /var DP=kok\.smcEditorDisaPencere\?kok\.smcEditorDisaPencere\.kur\(\{belge:d,kok:kok,dil:DIL,C:C,tetik:disaB,dlgAc:a\.dlgAc,ornek:!!ORNEK,/);
  assert.ok(ED.includes("if(disaB)disaB.addEventListener('click',function(){if(DP)DP.ac();else disaBaslat()});"));
  assert.ok(ED.includes('if(DP)DP.ilerle(y,asama,m);'));
  assert.ok(ED.includes('if(DP)DP.bitti(tur,m);'));
  assert.ok(ED.includes('if(DP)DP.bosListe(durum,yeniB,!S.liste.length);'));
  assert.ok(ED.includes('if(DP)DP.bosSec(secDurum,!secIz.children.length);'));
  const db = ED.slice(ED.indexOf('function disaBaslat(o){'), ED.indexOf("if(disaB)disaB.addEventListener('click',"));
  assert.match(db, /var js=o&&o\.oran\?Object\.assign\(\{\},p\.json,\{oran:o\.oran\}\):p\.json,kisa=o&&o\.kisa\?o\.kisa:undefined;/);
  assert.match(db, /D\.aktar\(\{json:js,kisa:kisa,/);
  assert.match(db, /return true;\s*\}\s*$/);
  assert.doesNotMatch(db, /p\.json\.oran\s*=|S\.proje\.json\.oran\s*=/, 'proje oranı değişmez');
});
