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

function gozcu() {
  const D = { activeElement: null }, a = {}; let io;
  const atla = { setAttribute(k, v) { a[k] = v; }, removeAttribute(k) { delete a[k]; } };
  const h = { focus(o) { D.activeElement = h; h.o = o; } }, kart = {}, gb = { ad: 'gb' }, kg = { ad: 'kg' }, lr = { ad: 'lr' };
  class IO { constructor(f, s) { this.f = f; this.s = s; this.xs = []; io = this; } observe(x) { this.xs.push(x); } }
  vm.runInNewContext(kes(YY, 'if(atla&&window.IntersectionObserver)'), { atla, window: { IntersectionObserver: IO }, d: D, h, kart, gb, kg, lr });
  return { io, D, atla, h, kart, gb, kg, lr, gizli: () => 'data-kart-ekranda' in a, bildir: (...l) => io.f(l.map(([target, isIntersecting]) => ({ target, isIntersecting }))) };
}

test('1: kartın kendisi değil üç birincil düğme izlenir; alt pay alt gezinme + düğme boyu', () => {
  const g = gozcu();
  assert.ok(g.io.xs.length === 3 && [g.gb, g.kg, g.lr].every((x) => g.io.xs.includes(x)) && !g.io.xs.includes(g.kart));
  assert.equal(g.io.s.rootMargin, '0px 0px -112px 0px');
  g.bildir([g.gb, false], [g.kg, false], [g.lr, false]); assert.equal(g.gizli(), false, 'düğme aşağıdayken "Paylaş ↓" durur');
  g.bildir([g.gb, true]); assert.equal(g.gizli(), true);
  g.bildir([g.gb, false]); assert.equal(g.gizli(), false, 'düğme ekrandan çıkınca döner');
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

test('2: ≤1023 stok fotoğraf en çok 320 px, kırpılmaz; geniş ekran sınırı ayrı (324)', () => {
  const m = kes(CSS.slice(CSS.lastIndexOf('@media (max-width:1023px){')), '@media');
  assert.ok(m.includes('.li-kart .li-gorsel img{max-height:320px;object-fit:contain}'));
  assert.match(CSS, /@media \(min-width:1024px\)\{[^@]*\.li-kart \.li-gorsel img\{max-height:324px;object-fit:contain\}/);
});

test('2: 360 telefonda çubuk taşmasın: "Metni ayarla"nın yalnız simgesi kalkar', () => {
  assert.ok(CSS.includes('@media (max-width:374px){#li-ton>.ikon:first-child{display:none}}'));
  for (const [ad, s] of SAYFA) assert.match(s, /id="li-ton"[^>]*><svg class="ikon"[^]*?<\/svg><span>/, ad);
});

test('3: konu satırı yalnız form kapalıyken; düğme hep durur, aria-expanded doğru (sonuç ve hak duvarı)', () => {
  const y = kes(LI.slice(LI.indexOf('\nfunction formKatla(')), 'function yaz(');
  const i = y.indexOf('me.hidden=a;'); assert.ok(i > 0 && i < y.indexOf('dg.textContent='));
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
