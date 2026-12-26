// node --test src/test-sure.test.mjs — süre/CPU bütçe yardımcısı (test-sure.mjs): istatistik, tur/yeniden ölçüm mantığı
// ve asıl iddia: gürültü bastırılır ama gerçek gerileme (2× iş) eşiği yine düşürür.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SAATLER, yuzdelik, ozet, blok, ornekle, ornekleBirlikte, enIyi, butce, butceOlc } from "./test-sure.mjs";

/* Ana iş parçacığının CPU saatinde tam `ms` kadar harcar (makine yükünden bağımsız, belirlenimci iş). */
const harca = ms => { const c = SAATLER.cpu, t = c(); let x = 0; while (c() - t < ms) x++; return x; };
/* Sabit iş: n tur tamsayı karıştırma (yüke göre süresi oynar; oran korunmalı). */
const karistir = n => { let h = 2166136261; for (let i = 0; i < n; i++) h = Math.imul(h ^ i, 16777619) >>> 0; return h; };

test("yuzdelik/ozet: eski testlerdeki sıra (300 → [150]/[297], 60 → [30]/[59], 420 → [210]/[415]); tek örnekte hepsi aynı", () => {
  for (const [n, m, p] of [[300, 150, 297], [60, 30, 59], [420, 210, 415], [50, 25, 49], [30, 15, 29]]) {
    const xs = Array.from({ length: n }, (_, i) => n - 1 - i); // ters sıralı: ozet sıralamalı
    const o = ozet(xs);
    assert.deepEqual([o.medyan, o.p99, o.en_iyi, o.en_kotu, o.n], [m, p, 0, n - 1, n], String(n));
    assert.equal(yuzdelik([...xs].sort((a, b) => a - b), 0.5), Math.floor(n * 0.5));
  }
  assert.deepEqual(ozet([7]), { medyan: 7, p99: 7, ort: 7, en_iyi: 7, en_kotu: 7, toplam: 7, n: 1 });
  assert.equal(ozet([1, 2, 3, 6]).ort, 3);
  assert.throws(() => ozet([]), RangeError);
});

test("enIyi: her sayısal alanda küçüğü (alanlar farklı turlardan gelebilir); sayı olmayan alan son turdan", () => {
  assert.deepEqual(enIyi({ medyan: 1, p99: 9, ad: "a" }, { medyan: 2, p99: 4, ad: "b" }), { medyan: 1, p99: 4, ad: "b" });
  assert.deepEqual(enIyi({ ek: -0.5 }, { ek: 0.2, yeni: 3 }), { ek: -0.5, yeni: 3 });
});

test("butce: ilk grupta geçerse yeniden ölçmez; hiç geçmezse ara verip en çok 3 kez yeniden ölçer (4 grup × turlar) ve son grubun en iyisini döner", async () => {
  let n = 0;
  const r1 = await butce(() => ({ v: 10 - n++ }), { turlar: 3, kosul: s => s.v <= 100 });
  assert.deepEqual([r1.v, r1.deneme, r1.tur, n], [8, 1, 3, 3]);
  n = 0;
  const t0 = performance.now();
  const r2 = await butce(() => ({ v: 100 - n++ }), { turlar: 3, ara: 20, kosul: () => false });
  assert.deepEqual([r2.v, r2.deneme, r2.tur, n], [89, 4, 12, 12], "1 + 3 yeniden ölçüm");
  assert.ok(performance.now() - t0 >= 55, "yeniden ölçümler arasında ara (3 × 20 ms) beklenir");
  n = 0;
  const r3 = await butce(async () => ({ v: 100 - 10 * n++ }), { turlar: 2, yeniden: 3, ara: 0, kosul: s => s.v <= 75 });
  assert.deepEqual([r3.v, r3.deneme, r3.tur], [70, 2, 4], "ikinci grupta geçti, durdu");
  const r4 = await butce(() => ({ v: 1 }), { turlar: 1, yeniden: 0, kosul: () => false });
  assert.deepEqual([r4.deneme, r4.tur], [1, 1], "yeniden: 0 → tek grup");
  // yeniden ölçüm önceki turları atar: ilk grubun şanslı turu (v 1) sonraki grupların kararına taşınmaz
  n = 0;
  const r5 = await butce(() => ({ v: n++ === 0 ? 1 : 50 }), { turlar: 3, ara: 0, kosul: s => s.v <= 10 });
  assert.deepEqual([r5.v, r5.deneme, r5.tur], [1, 1, 3], "ilk grupta geçti");
  n = 0;
  const r6 = await butce(() => ({ v: n++ === 0 ? 20 : 50, w: n === 1 ? 50 : 1 }), { turlar: 3, ara: 0, kosul: s => s.v <= 10 && s.w <= 10 });
  assert.deepEqual([r6.v, r6.w, r6.deneme, r6.tur], [50, 1, 4, 12], "son grup: ilk turun v'si (20) karara karışmaz");
  await assert.rejects(butce(() => ({ v: 1 }), {}), TypeError, "kosul zorunlu");
  await assert.rejects(butce(() => 5, { kosul: () => true }), TypeError, "tur nesne dönmeli");
  await assert.rejects(butce(() => ({}), { turlar: 0, kosul: () => true }), RangeError);
});

test("ornekle/blok/butceOlc: örnek sayısı, ısınma çağrıları, söz dönen iş beklenir; bilinmeyen saat hata", async () => {
  let cagri = 0;
  const o = await ornekle(() => { cagri++; }, { ornek: 40 });
  assert.equal(o.n, 40); assert.equal(cagri, 40);
  cagri = 0;
  const r = await butceOlc(() => { cagri++; }, { isinma: 7, ornek: 10, turlar: 2, kosul: () => true });
  assert.deepEqual([cagri, r.n, r.deneme, r.tur], [7 + 20, 10, 1, 2]);
  const d = await blok(() => new Promise(c => setTimeout(c, 30)), "duvar");
  assert.ok(d >= 25, "duvar saati beklemeyi sayar: " + d);
  const c = await blok(() => new Promise(c => setTimeout(c, 30)), "cpu");
  assert.ok(c < 25, "CPU saati beklemeyi saymaz: " + c);
  await assert.rejects(blok(() => {}, "takvim"), TypeError);
  assert.ok(SAATLER.surec() >= SAATLER.cpu() - 1, "süreç CPU'su ana iş parçacığınınkinden az değil");
});

test("ornekleBirlikte: işler iç içe ve sırası dönerek ölçülür (A B, B A, …); her işin özeti ayrı; aradaki fark korunur", async () => {
  const sira = [];
  const [a, b] = await ornekleBirlikte([() => sira.push("A"), () => sira.push("B")], { ornek: 4 });
  assert.equal(sira.join(""), "ABBAABBA");
  assert.deepEqual([a.n, b.n], [4, 4]);
  const [x, y] = await ornekleBirlikte([() => harca(0.1), async () => { harca(0.4); }], { ornek: 20 });
  assert.ok(y.medyan - x.medyan >= 0.29, `fark ${(y.medyan - x.medyan).toFixed(3)} ms`);
});

test("gerileme yakalanır (CPU saati): 0,4 ms iş medyan ≤ 0,6 ms bütçesini geçer; aynı işin 2× hali 3 yeniden ölçümden sonra da düşer", async () => {
  const kosul = s => s.medyan <= 0.6 && s.p99 <= 0.6;
  const bir = await butceOlc(() => harca(0.4), { isinma: 5, ornek: 40, kosul });
  assert.ok(kosul(bir), `1×: medyan ${bir.medyan.toFixed(3)} p99 ${bir.p99.toFixed(3)}`);
  const iki = await butceOlc(() => { harca(0.4); harca(0.4); }, { isinma: 5, ornek: 40, ara: 50, kosul });
  assert.equal(kosul(iki), false, `2× gizlenmemeli: medyan ${iki.medyan.toFixed(3)}`);
  assert.ok(iki.medyan >= 0.8 && iki.deneme === 4 && iki.tur === 12, `en iyi tur bile 2×: ${iki.medyan.toFixed(3)} ms, deneme ${iki.deneme}`);
});

test("gerileme yakalanır (duvar ve süreç saati): 2× iş en iyi turda da bütçenin üstünde (duvar ≥ CPU)", async () => {
  for (const saat of ["duvar", "surec"]) {
    const iki = await butceOlc(() => { harca(0.4); harca(0.4); }, { saat, ornek: 30, ara: 50, kosul: s => s.medyan <= 0.6 });
    assert.ok(iki.medyan >= 0.79 && iki.deneme === 4, `${saat}: ${iki.medyan.toFixed(3)} ms, deneme ${iki.deneme}`);
  }
});

test("gerileme yakalanır (sabit iş, döngüye 2× iş): aynı turda iç içe ölçülen 2× işin en iyi medyanı 1× işinkinin ≥ 1,5 katı", async () => {
  const N = 20000;
  for (let i = 0; i < 50; i++) { karistir(N); karistir(2 * N); }
  const c = SAATLER.cpu;
  const tur = () => {
    const a = [], b = [];
    for (let i = 0; i < 60; i++) { let t = c(); karistir(N); a.push(c() - t); t = c(); karistir(2 * N); b.push(c() - t); }
    return { bir: ozet(a).medyan, iki: ozet(b).medyan };
  };
  const r = await butce(tur, { turlar: 3, kosul: s => s.iki >= 1.5 * s.bir });
  // en iyi tur oranı korur: eşik 1×'in 1,5 katında olsaydı 2× iş en iyi turda da onu aşardı
  assert.ok(r.iki >= 1.5 * r.bir, `oran ${(r.iki / r.bir).toFixed(2)} (1× ${r.bir.toFixed(4)} ms, 2× ${r.iki.toFixed(4)} ms)`);
});

test("gerileme yakalanır (sabit iş, eşik denetimi): 1× işin en iyi medyanından türetilen 1,5× sınırı 2× iş 3 yeniden ölçümden sonra da aşar", async () => {
  const N = 100000;
  for (let i = 0; i < 30; i++) { karistir(N); karistir(2 * N); }
  // sınır 1× işin en iyi medyanının 1,5 katı; 1× işin önce ve sonra ölçülür, küçüğü alınır (ölçüm arasında süreç
  // hızlı/verimli çekirdek değiştirirse sınır yavaş çekirdekten türemesin)
  const sinirAl = async () => 1.5 * (await butceOlc(() => karistir(N), { ornek: 60, kosul: () => true })).medyan;
  let sinir = await sinirAl();
  const iki = await butceOlc(() => karistir(2 * N), { ornek: 60, ara: 50, kosul: s => s.medyan <= sinir });
  sinir = Math.min(sinir, await sinirAl());
  assert.ok(iki.medyan > sinir, `2× en iyi medyan ${iki.medyan.toFixed(4)} ms, sınır ${sinir.toFixed(4)} ms, deneme ${iki.deneme}`);
});
