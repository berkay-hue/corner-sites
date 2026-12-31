// 30.12 LinkedIn gönderisi dalga3a — sonuç görünümü: "Paylaş ↓" birincil düğmeyi izler, telefonda stok fotoğraf ≤320 px,
// form açıkken konu satırı yok, konuyu açan tek görünür düğme "Konu ve ayarlar".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const YY = oku('assets/studyo-linkedin-yayin.js'), LI = oku('assets/studyo-linkedin.js'), K = oku('assets/studyo-kabuk.js');
const CSS = oku('assets/studyo-linkedin.css').replace(/\/\*[\s\S]*?\*\//g, '');
const SAYFA = [['TR', oku('index.html')], ['EN', oku('en/index.html')]];
/* bas'tan sonraki ilk { ile eşi arası */
function kes(s, bas) { const a = s.indexOf(bas); assert.ok(a >= 0, bas); let i = s.indexOf('{', a), d = 0; for (; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && !--d) break; } return s.slice(a, i + 1); }

function gozcu(cerez = '') {
  const D = { activeElement: null, documentElement: { cerez } }, a = {}, ios = [], mos = [], bekleyen = [];
  const atla = { setAttribute(k, v) { a[k] = v; }, removeAttribute(k) { delete a[k]; } };
  const h = { focus(o) { D.activeElement = h; h.o = o; } }, dugme = (ad) => ({ ad });
  const gb = dugme('gb'), kg = dugme('kg'), lr = dugme('lr'), hb = dugme('hb');
  const kart = { birincil: [hb, gb, kg, lr], querySelectorAll(s) { assert.equal(s, '[data-birincil]'); return kart.birincil; } };
  class IO { constructor(f, s) { this.f = f; this.s = s; this.xs = []; ios.push(this); } observe(x) { this.xs.push(x); } disconnect() { this.bitti = true; } }
  class MO { constructor(f) { this.f = f; mos.push(this); } observe(x, o) { this.x = x; this.o = o; } }
  vm.runInNewContext(kes(YY, 'if(atla&&window.IntersectionObserver)'), { atla, window: { IntersectionObserver: IO, MutationObserver: MO }, MutationObserver: MO, d: D, h, kart,
    getComputedStyle: (e) => ({ getPropertyValue: (k) => (k === '--cerez-h' ? e.cerez : '') }), setTimeout: (f) => bekleyen.push(f), clearTimeout() { bekleyen.length = 0; } });
  const son = () => ios.at(-1);
  return { D, atla, h, kart, gb, kg, lr, hb, dugme, ios, son, gizli: () => 'data-kart-ekranda' in a,
    bildir: (...l) => son().f(l.map(([target, isIntersecting]) => ({ target, isIntersecting }))),
    kartDegisti() { mos.find((m) => m.x === kart).f(); },
    bant(v) { D.documentElement.cerez = v; mos.find((m) => m.x === D.documentElement).f(); bekleyen.splice(0).forEach((f) => f()); }, mos };
}

test('1: kartın kendisi değil bütün birincil düğmeleri izlenir ("Hesap bağla" dahil); alt pay alt gezinme + düğme boyu', () => {
  const g = gozcu();
  assert.ok(g.son().xs.length === 4 && [g.hb, g.gb, g.kg, g.lr].every((x) => g.son().xs.includes(x)));
  assert.equal(g.son().s.rootMargin, '0px 0px -112px 0px');
  g.bildir([g.hb, false], [g.gb, false], [g.kg, false], [g.lr, false]); assert.equal(g.gizli(), false, 'düğme aşağıdayken "Paylaş ↓" durur');
  g.bildir([g.hb, true]); assert.equal(g.gizli(), true, 'hesap bağlı değilken amber "Hesap bağla"dır');
  g.bildir([g.hb, false]); assert.equal(g.gizli(), false, 'düğme ekrandan çıkınca döner');
  g.bildir([g.gb, true]); assert.equal(g.gizli(), true);
});

test('1: sonradan gelen birincil (hata kutusunda "Kuyrukta gör" / "Hesap bağla", "Metni kopyala") izlenir, kalkan bırakılır', () => {
  /* karttaki her birincil aynı öznitelikle işaretlidir; gözlemci onu izler */
  assert.match(YY, /if\(kuyrukta\)\{[^}]*setAttribute\('data-birincil',''\)/);
  assert.match(YY, /if\(bagla\)\{[^}]*setAttribute\('data-birincil',''\)/);
  assert.match(kes(YY, 'function kopyaDuzen('), /if\(ana\)x\.setAttribute\('data-birincil',''\);else x\.removeAttribute\('data-birincil'\)/);
  assert.match(YY, /hb\.setAttribute\('data-birincil',''\)/);
  for (const ad of ['Kuyrukta gör', 'Hesap bağla', 'Metni kopyala']) {
    const g = gozcu(), y = g.dugme(ad), ilk = g.son();
    const mo = g.mos.find((m) => m.x === g.kart).o;
    assert.ok(mo.childList && mo.subtree && mo.attributeFilter.join() === 'data-birincil');
    g.kartDegisti(); assert.equal(g.ios.length, 1, 'aynı küme: yeniden kurulmaz');
    g.kart.birincil = [g.hb, y, g.gb, g.kg]; g.kartDegisti();
    assert.ok(ilk.bitti && g.son() !== ilk && g.son().xs.includes(y) && !g.son().xs.includes(g.lr), ad);
    g.bildir([g.hb, false], [y, true], [g.gb, false], [g.kg, false]); assert.equal(g.gizli(), true, ad);
    /* kutu kalkınca eski düğme "ekranda" sayılı kalmaz; ilk bildirime dek durum değişmez */
    g.kart.birincil = [g.hb, g.gb, g.kg, g.lr]; g.kartDegisti(); assert.equal(g.gizli(), true, 'arada yanıp sönmez');
    g.bildir([g.hb, false], [g.gb, false], [g.kg, false], [g.lr, false]); assert.equal(g.gizli(), false, ad);
  }
});

test('1: çerez bandı açıkken alt pay bandın boyunu da sayar; kapanınca 112 px\'e döner', () => {
  const g = gozcu('143.4px'); assert.equal(g.son().s.rootMargin, '0px 0px -256px 0px');
  g.bant('143.4px'); assert.equal(g.ios.length, 1);
  g.bant(''); assert.equal(g.ios.length, 2); assert.ok(g.ios[0].bitti); assert.equal(g.son().s.rootMargin, '0px 0px -112px 0px'); assert.equal(g.son().xs.length, 4);
});

test('1: birincil değişirken (paylaşınca) sıra ne olursa olsun gizli kalır; odak body\'ye düşmez', () => {
  for (const ters of [false, true]) {
    const g = gozcu(); g.bildir([g.gb, true]);
    const l = [[g.gb, false], [g.lr, true]]; g.bildir(...(ters ? l.reverse() : l)); assert.equal(g.gizli(), true, String(ters));
    g.bildir([g.lr, false], [g.kg, true]); assert.equal(g.gizli(), true);
    g.bildir([g.kg, false]); assert.equal(g.gizli(), false);
  }
  const g = gozcu(); g.D.activeElement = g.atla; g.bildir([g.gb, true]);
  assert.ok(g.D.activeElement === g.h); assert.equal(g.h.o.preventScroll, true);
  const y = gozcu(); y.D.activeElement = y.gb; y.bildir([y.gb, true]); assert.ok(y.D.activeElement === y.gb);
});

test('2: ≤1023 stok fotoğraf en çok 520 px (tas6: kart boyunca), kırpılmaz; geniş ekran sınırı ayrı (324)', () => {
  const m = kes(CSS.slice(CSS.lastIndexOf('@media (max-width:1023px){', CSS.indexOf('.li-kart .li-gorsel img{max-height:520px'))), '@media');
  assert.ok(m.includes('.li-kart .li-gorsel img{max-height:520px;object-fit:contain}'));
  assert.match(CSS, /@media \(min-width:1024px\)\{[^@]*\.li-kart \.li-gorsel img\{max-height:324px;object-fit:contain\}/);
});

test('2: 360 telefonda çubuk taşmasın: (tas6) "Metni ayarla" simge durur, Kopyala yalnız yazı', () => {
  assert.ok(CSS.includes('@media (max-width:374px){#li-arac[data-li-alt]>#li-kopya>.ikon{display:none}'));
  for (const [ad, s] of SAYFA) assert.match(s, /id="li-ton"[^>]*><svg class="ikon"[^]*?<\/svg><span>/, ad);
});

test('3: konu satırı yalnız form kapalıyken; düğme hep durur, aria-expanded doğru (sonuç ve hak duvarı)', () => {
  const y = kes(LI.slice(LI.indexOf('\nfunction formKatla(')), 'function yaz(');
  const i = y.indexOf('me.hidden=a;'); assert.ok(i > 0 && i < y.indexOf('dy0.textContent='));
  assert.ok(!/dg\.hidden=a\b/.test(y), 'düğme formla birlikte gizlenmez');
  assert.match(y, /aria-expanded/);
  assert.match(CSS, /#form \.li-konu-satir \.li-konu-metin\[hidden\]\{display:none\}/);
  /* boş kalan satır yer tutmaz: düğme başlığın yanına çıkar */
  assert.match(CSS, /#form \.st-sayfa-bas:has\(>\.li-konu-satir>\.li-konu-metin\[hidden\]\)\{display:flex;/);
});

test('4: LinkedIn\'de "Konuyu değiştir" gizli ama DOM\'da: son menü ve kabuk ona dayanır; görünür tek açan "Konu ve ayarlar"', () => {
  for (const [ad, s] of SAYFA) {
    assert.equal((s.match(/id="yeni-taslak"/g) || []).length, 1, ad);
    assert.match(s, /<button[^>]*id="yeni-taslak" hidden>/, ad);
  }
  assert.match(kes(K, 'function sonMenu('), /\$\('#yeni-taslak'\)/);
  assert.ok(!/yeni-taslak[^;\n]*hidden\s*=\s*false/.test(K + LI + YY), 'hiçbir betik geri göstermez');
  assert.ok(LI.includes("'Konu ve ayarlar'") && LI.includes("'Topic & settings'"));
});
