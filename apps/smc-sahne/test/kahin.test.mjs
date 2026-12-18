/* kahin.test.mjs — M4 daraltma (18.12): silik muafiyeti yalnız halka op'larına (kahinHalka / kahinSilik / kahinDelik).
   Çalıştırma: node --test apps/smc-sahne/test/kahin.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { kahinHalka, kahinSilik, kahinDelik, blokIhlal, videoDegerlendir, ESIK, KAHIN_KABUK } from './kahin.mjs';

const Z = { id: 'z' };   /* tek dönüşüm düğümü */
const yolOp = (ad, yol, ek) => Object.assign({ ad, a: [], d: { globalAlpha: 0.12, strokeStyle: '#ffffff', fillStyle: '#ffffff' }, yol, n: yol ? yol.length : 0, tam: 0, g: 0 }, ek || {});
const arc = (x, y, r, a0, a1) => ['arc', [x, y, r, a0, a1], Z, null];
const dv = (d, k) => d[k];

test('kahinHalka: gruplanmamış arc stroke halkadır', () => {
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 6.2832)])), true);
  /* yay başlangıcına moveTo (x + r, y) bağlantı çizgisi çizmez */
  assert.equal(kahinHalka(yolOp('stroke', [['moveTo', [140, 100], Z, null], arc(100, 100, 40, 0, 6.2832)])), true);
  /* iki ayrı alt yol (her yay kendi moveTo'suyla) */
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 6.2832), ['moveTo', [160, 100], Z, null], arc(100, 100, 60, 0, 6.2832)])), true);
  /* ellipse */
  assert.equal(kahinHalka(yolOp('stroke', [['ellipse', [50, 50, 30, 10, 0, 0, 6.2832], Z, null]])), true);
});

test('kahinHalka: dolgu, panel, kutu, çizgi, Path2D ve başka grup halka değildir', () => {
  assert.equal(kahinHalka(yolOp('fill', [arc(100, 100, 40, 0, 6.2832)])), false, 'arc dolgusu (disk)');
  assert.equal(kahinHalka(yolOp('fillRect', null)), false, 'fillRect');
  assert.equal(kahinHalka(yolOp('strokeRect', null)), false, 'strokeRect');
  assert.equal(kahinHalka(yolOp('stroke', [['moveTo', [0, 0], Z, null], ['lineTo', [100, 0], Z, null]])), false, 'lineTo çizgisi');
  assert.equal(kahinHalka(yolOp('stroke', [['roundRect', [0, 0, 100, 40, 8], Z, null]])), false, 'panel çerçevesi');
  assert.equal(kahinHalka(yolOp('stroke', [['rect', [0, 0, 100, 40], Z, null]])), false, 'kutu');
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 3.14), ['closePath', [], Z, null]])), false, 'kapalı yay (kiriş çizgisi)');
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 6.2832), ['lineTo', [0, 0], Z, null]])), false, 'yay + çizgi');
  assert.equal(kahinHalka(yolOp('stroke', null, { tam: 1 })), false, 'Path2D');
  /* moveTo merkezde: merkezden yaya çizgi (pasta dilimi) */
  assert.equal(kahinHalka(yolOp('stroke', [['moveTo', [100, 100], Z, null], arc(100, 100, 40, 0, 1)])), false, 'moveTo yay dışında');
  /* moveTo'suz ikinci yay: önceki yayın sonundan bağlantı çizgisi */
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 6.2832), arc(300, 100, 40, 0, 6.2832)])), false, 'moveTo\'suz iki yay');
  /* moveTo ile yay arasında dönüşüm: koordinatlar farklı uzayda, güvenli taraf (halka değil) */
  assert.equal(kahinHalka(yolOp('stroke', [['moveTo', [140, 100], Z, null], ['=T', 'translate', [5, 0], { id: 'y' }], arc(100, 100, 40, 0, 6.2832)])), false, 'araya dönüşüm');
  assert.equal(kahinHalka(yolOp('stroke', [])), false, 'boş yol');
});

test('kahinHalka: kabuğun halka grubu muaf adayıdır, başka gruptaki yay değildir', () => {
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 6.2832)], { g: 3 }), 'halka:halka'), true);
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 6.2832)], { g: 4 }), 'ikon:yildiz'), false);
  assert.equal(kahinHalka(yolOp('stroke', [arc(100, 100, 40, 0, 6.2832)], { g: 5 }), 'daire:daire'), false);
  assert.equal(kahinHalka(yolOp('fill', [arc(100, 100, 40, 0, 6.2832)], { g: 3 }), 'halka:halka'), false, 'halka grubunda dolgu yine değil');
});

test('kahinSilik: yalnız etkin α < 0,25 olan halka seçilir; silik dolgu/çizgi sayılır ama muaf değil', () => {
  const ops = [
    yolOp('stroke', [arc(100, 100, 40, 0, 6.2832)]),                                                   /* silik halka */
    yolOp('fill', [['rect', [0, 0, 50, 50], Z, null]]),                                                /* silik dolgu */
    yolOp('stroke', [['moveTo', [0, 0], Z, null], ['lineTo', [9, 9], Z, null]]),                        /* silik çizgi */
    yolOp('stroke', [arc(100, 100, 40, 0, 6.2832)], { d: { globalAlpha: 1, strokeStyle: '#ffffff' } }), /* opak halka */
    yolOp('stroke', [arc(100, 100, 40, 0, 6.2832)], { d: { globalAlpha: 1, strokeStyle: 'rgba(255, 255, 255, 0.2)' } }), /* renk alfası silik halka */
    { ad: 'fillText', a: ['x'], d: { globalAlpha: 0.1 } }
  ];
  const r = kahinSilik(ops, {}, dv);
  assert.deepEqual(Array.from(r.op), [1, 0, 0, 0, 1, 0]);
  assert.equal(r.n, 2);
  assert.equal(r.disi, 2);
});

test('KAHIN_KABUK yardımcıları kabuğa da enjekte eder', () => {
  for (const ad of ['function kahinHalka(', 'function kahinSilik(', 'function kahinDelik(', 'function kahinCiz(']) assert.ok(KAHIN_KABUK.includes(ad), ad);
  assert.ok(/kahinSilik\(hepsi, GT, dv\)/.test(KAHIN_KABUK));
  assert.ok(/kahinDelik\(A, C, C2, TA, w,/.test(KAHIN_KABUK));
});

/* sentetik kare: 40×20, opak siyah zemin; metin kutusu x 10..29, y 5..14 (glif pikselleri çift sütunlar). Silik öğe tüm tuvali
   (60,60,60)'a boyar; k5 onu metnin altında delmiştir: (a) kutuda siyah. (c) öğe dahil, (c') öğe silik halkaysa hariç. */
const W = 40, H = 20, KX0 = 10, KY0 = 5, KX1 = 30, KY1 = 15;
const tuval = (f) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, c = f(x, y); d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = c[3]; } return d; };
const kutuda = (x, y) => x >= KX0 && x < KX1 && y >= KY0 && y < KY1;
function kareOlc(ops) {
  const SL = kahinSilik(ops, {}, dv);
  const oge = [60, 60, 60, 255], siyah = [0, 0, 0, 255];
  const A = tuval((x, y) => (kutuda(x, y) ? siyah : oge));
  const TA = tuval((x, y) => (kutuda(x, y) && x % 2 === 0 ? [255, 255, 255, 255] : [0, 0, 0, 0]));
  const C = tuval(() => oge);
  const C2 = SL.n ? tuval(() => siyah) : C;
  /* ΔE yerine RGB uzaklığı (sentetik renkler arası fark açık: 60·√3 ≈ 104) */
  const dE = (q3, r, g, b) => { const p = (q3 / 3) * 4; return Math.hypot(A[p] - r, A[p + 1] - g, A[p + 2] - b); };
  const D = kahinDelik(A, C, C2, TA, W, KX0 - 2, KY0 - 2, KX1 + 2, KY1 + 2, dE);
  return { kontrast: 7, eslesme: 1, cakis: 0, halka: 100, delik: D.dt ? +(D.dl / D.dt).toFixed(4) : 0, delikSilik: D.dt ? +(D.ds / D.dt).toFixed(4) : 0,
    silikOge: [], altlik: [], cakisan: [], yazi: 'Deneme', D };
}
const video = (b) => videoDegerlendir([{ id: 's', hazir: 'ok', kareler: [{ t: 0, kahin: { bloklar: [b], birimler: [] } }] }], null);

test('sentetik M4: metin altında delik açılan silik DOLGU M4 sayılır (muaf değil)', () => {
  const b = kareOlc([yolOp('fill', [['rect', [0, 0, 40, 20], Z, null]])]);
  assert.ok(b.D.dl > 0 && b.D.ds === 0, JSON.stringify(b.D));
  assert.ok(b.delik > ESIK.M4_DELIK);
  assert.ok(blokIhlal(b).includes('M4'));
  const R = video(b);
  assert.equal(R.m4, 1);
  assert.equal(R.m4Muaf, 0);
});

test('sentetik M4: silik PANEL çerçevesi ve çizgisi de M4 sayılır', () => {
  for (const op of [yolOp('stroke', [['roundRect', [0, 0, 40, 20, 4], Z, null]]), yolOp('stroke', [['moveTo', [0, 10], Z, null], ['lineTo', [40, 10], Z, null]])]) {
    const b = kareOlc([op]);
    assert.ok(blokIhlal(b).includes('M4'), op.yol[0][0]);
  }
});

test('sentetik M4: silik arc HALKA deliği muaf (ayrı sayılır), M4 değil', () => {
  const b = kareOlc([yolOp('stroke', [arc(20, 10, 15, 0, 6.2832)])]);
  assert.ok(b.D.ds > 0 && b.D.dl === 0, JSON.stringify(b.D));
  assert.equal(b.delik, 0);
  assert.ok(!blokIhlal(b).includes('M4'));
  const R = video(b);
  assert.equal(R.m4, 0);
  assert.equal(R.m4Muaf, 1);
});

test('sentetik M4: opak halka (α ≥ 0,25) deliği yine M4 sayılır', () => {
  const b = kareOlc([yolOp('stroke', [arc(20, 10, 15, 0, 6.2832)], { d: { globalAlpha: 0.6, strokeStyle: '#ffffff' } })]);
  assert.ok(blokIhlal(b).includes('M4'));
});

/* 18.12 madde 9: 8b tavanıyla (ikon>6) çizilmeyen ikon M2'ye ve en büyük öğe sayacına sayılmaz; ikonSinir'de bilgi olarak görünür */
const kare = (t, birimler, tavan8b) => ({ t, kahin: { bloklar: [], birimler, tavan8b } });
const sahne = (id, kareler) => ({ id, hazir: 'ok', kareler });
const uc = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test('M2: 8b tavanı ikonu (en büyük öğe dahil) M2 değil, ikonSinir; gerçek silme yine M2', () => {
  const k3 = [sahne('s', uc(12, (t) => kare(t, [{ key: 'g31', tur: 'ikon:buyutec', opak: 5000, gor: 5000 }, { key: 'g2', tur: 'daire:daire', opak: 800, gor: 800 }])))];
  /* k5: g31 hiç çizilmedi (8b tavanında), g2 yerinde → M2 0, ikonSinir 1, m2Buyuk 0, geçer */
  const k5a = [sahne('s', uc(12, (t) => kare(t, [{ key: 'g2', tur: 'daire:daire', opak: 800, gor: 800 }], ['g31'])))];
  const A = videoDegerlendir(k5a, k3);
  assert.equal(A.m2, 0);
  assert.equal(A.ikonSinir, 1);
  assert.equal(A.ikonSinirBuyuk, 12);
  assert.equal(A.m2Buyuk, 0);
  assert.equal(A.kaldi, false);
  /* k5: g31 tavanda değil ama silinmiş → eski davranış: M2 1 ve en büyük öğe silindi → KALDI */
  const k5b = [sahne('s', uc(12, (t) => kare(t, [{ key: 'g2', tur: 'daire:daire', opak: 800, gor: 800 }], [])))];
  const B = videoDegerlendir(k5b, k3);
  assert.equal(B.m2, 1);
  assert.equal(B.ikonSinir, 0);
  assert.equal(B.m2Buyuk, 12);
  assert.equal(B.kaldi, true);
});

test('M2: tavanda olup k5\'te opak çizilen öğe silinmişse 8b sayılmaz, M2 sayılır', () => {
  const k3 = [sahne('s', uc(12, (t) => kare(t, [{ key: 'g9', tur: 'ikon:yildiz', opak: 900, gor: 900 }])))];
  const k5 = [sahne('s', uc(12, (t) => kare(t, [{ key: 'g9', tur: 'ikon:yildiz', opak: 900, gor: 100 }], ['g9'])))];
  const R = videoDegerlendir(k5, k3);
  assert.equal(R.m2, 1);
  assert.equal(R.ikonSinir, 0);
});
