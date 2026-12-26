// test-sure.mjs — süre/CPU bütçe testleri için ortak ölçüm yardımcısı (yalnız testler kullanır; worker paketine girmez).
//
// Sorun: kapı tüm test dosyalarını paralel koşar; makine yükündeyken (öteki şeritler, mediaanalysisd) duvar saati
// şişer, tek tur ölçüm rastgele bütçeyi aşar. Çözüm eşiği gevşetmek DEĞİL, gürültüyü bastırmaktır:
//   1) saat: varsayılan "cpu" = ana iş parçacığının CPU süresi (process.threadCpuUsage). Başka süreçler CPU'yu
//      kaptığında bu saat ilerlemez; Cloudflare'in 10 ms bütçesi de duvar değil CPU süresidir. "surec" =
//      process.cpuUsage (GC/derleme iş parçacıkları dahil), "duvar" = performance.now (bekleme/zamanlayıcı da
//      sayılsın isteniyorsa; ör. "önizleme ≤ 300 ms" gibi kullanıcının beklediği süre).
//   2) tur: ölçüm K tur tekrarlanır; her istatistik için turların EN İYİSİ alınır (yük anlık sıçramadır; gerçek
//      maliyet en iyi turda da görünür).
//   3) yeniden: en iyi değerler bütçeyi aşarsa `ara` ms (varsayılan 1000) bekleyip en çok `yeniden` (varsayılan 3)
//      kez K tur daha ölçülür (bekleme, paralel dosyaların anlık yükünün geçmesine fırsat verir). Her yeniden ölçüm
//      önceki turları ATAR: karar yalnız son grubun K turundan verilir (en iyi değer 4 × K turun en küçüğüne inip
//      sınıra yakın bir gerilemeyi şans eseri gizlemesin).
//   Not: ısınmasız tek blok ölçümlerde ilk grup soğuk kodu (JIT/regex derleme dahil), yeniden ölçümler ısınmış kodu
//   ölçer; bütçeler kararlı durum maliyeti içindir.
// Gerçek gerileme her turda görünür; ne en iyi tur ne yeniden ölçüm onu gizler (test-sure.test.mjs: 2× iş düşer).
// TEST_SURE_IZ=1 ile her bütçe ölçümünün en iyi değerleri ve deneme sayısı "# test-sure" satırı olarak yazılır.
import { performance } from "node:perf_hooks";

const IP = typeof process.threadCpuUsage === "function";
const ms = u => (u.user + u.system) / 1000;

/** Saatler (ms döner). */
export const SAATLER = Object.freeze({
  cpu: IP ? () => ms(process.threadCpuUsage()) : () => ms(process.cpuUsage()),
  surec: () => ms(process.cpuUsage()),
  duvar: () => performance.now(),
});

const saatAl = s => {
  const f = typeof s === "function" ? s : SAATLER[s ?? "cpu"];
  if (typeof f !== "function") throw new TypeError("bilinmeyen saat: " + s);
  return f;
};
const sozMu = x => x !== null && typeof x === "object" && typeof x.then === "function";

/** Sıralı dizide yüzdelik (eski testlerdeki xs[Math.floor(n * q)] ile aynı sıra; taşarsa son öğe). */
export const yuzdelik = (sirali, q) => sirali[Math.min(sirali.length - 1, Math.floor(sirali.length * q))];

/** Örnek dizisinin özeti: medyan, p99, ortalama, en iyi (en kısa), en kötü, toplam, n. */
export function ozet(xs) {
  if (!xs.length) throw new RangeError("örnek yok");
  const s = [...xs].sort((a, b) => a - b);
  const toplam = s.reduce((a, b) => a + b, 0);
  return { medyan: yuzdelik(s, 0.5), p99: yuzdelik(s, 0.99), ort: toplam / s.length, en_iyi: s[0], en_kotu: s[s.length - 1], toplam, n: s.length };
}

/** Bir bloğun tek seferlik süresi (ms). Blok söz dönerse beklenir ve bekleme süresi de ölçüme girer. */
export async function blok(is, saat = "cpu") {
  const c = saatAl(saat), t = c(), r = is();
  if (sozMu(r)) await r;
  return c() - t;
}

/** is(i)'yi `ornek` kez ayrı ayrı ölçer ve özetler. Eşzamanlı işte await yoktur (ölçüme mikro görev girmez). */
export async function ornekle(is, { saat = "cpu", ornek = 300 } = {}) {
  const c = saatAl(saat), xs = new Array(ornek);
  for (let i = 0; i < ornek; i++) {
    const t = c(), r = is(i);
    if (sozMu(r)) await r;
    xs[i] = c() - t;
  }
  return ozet(xs);
}

/**
 * Birden çok işi iç içe örnekler: her adımda her iş bir kez (sıra her adımda döner: A B, B A, …) ölçülür; her işin
 * özeti ayrı döner. "B'nin A'ya göre ek maliyeti" gibi farklarda iki iş aynı yük anını paylaşır (art arda iki ayrı blok
 * ölçülünce anlık yük birine denk gelip farkı şişirir).
 */
export async function ornekleBirlikte(isler, { saat = "cpu", ornek = 300 } = {}) {
  const c = saatAl(saat), n = isler.length, xs = isler.map(() => new Array(ornek));
  for (let i = 0; i < ornek; i++) {
    for (let j = 0; j < n; j++) {
      const k = (i + j) % n, t = c(), r = isler[k](i);
      if (sozMu(r)) await r;
      xs[k][i] = c() - t;
    }
  }
  return xs.map(ozet);
}

/** İki özetin her sayısal alanda küçüğü (turların en iyisi). */
export function enIyi(a, b) {
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = typeof v === "number" && typeof o[k] === "number" ? Math.min(o[k], v) : v;
  return o;
}

/**
 * Bütçe ölçümü: tur() bir tur ölçer ve sayısal alanlı nesne döner (ör. ornekle(...) ya da { kurma, dongu }).
 * `turlar` tur koşulur, her alanın en iyisi alınır; kosul(enIyi) sağlanmazsa `ara` ms bekleyip en çok `yeniden` kez
 * `turlar` tur daha (önceki grup atılır; en iyi değerler yalnız yeni grubun turlarından hesaplanır).
 * Dönüş: son grubun en iyi değerleri + deneme (kaç ölçüm grubu koşuldu, 1…yeniden+1) + tur (toplam tur).
 * Eşiği test yine kendi assert'iyle (aynı ifade ve mesajla) denetler; kosul yalnız "yeniden ölç" kararını verir.
 */
export async function butce(tur, { turlar = 3, yeniden = 3, ara = 1000, kosul } = {}) {
  if (typeof kosul !== "function") throw new TypeError("kosul gerekli");
  if (!(turlar >= 1) || !(yeniden >= 0)) throw new RangeError("turlar ≥ 1, yeniden ≥ 0");
  let en = null, sayi = 0, deneme = 0;
  while (deneme <= yeniden) {
    if (deneme++ > 0 && ara > 0) await new Promise(c => setTimeout(c, ara));
    en = null;
    for (let k = 0; k < turlar; k++) {
      const s = await tur(sayi++);
      if (s === null || typeof s !== "object") throw new TypeError("tur() nesne dönmeli");
      en = en ? enIyi(en, s) : { ...s };
    }
    if (kosul(en)) break;
  }
  if (process.env.TEST_SURE_IZ) console.log("# test-sure " + JSON.stringify({ ...en, deneme, tur: sayi, gecti: kosul(en) }, (k, v) => typeof v === "number" ? +v.toFixed(3) : v));
  return { ...en, deneme, tur: sayi };
}

/** Kısayol: `isinma` kez ısıtır, sonra her turda is(i)'yi `ornek` kez ölçen butce(). */
export async function butceOlc(is, { saat = "cpu", isinma = 0, ornek = 300, turlar = 3, yeniden = 3, ara = 1000, kosul } = {}) {
  for (let i = 0; i < isinma; i++) { const r = is(i); if (sozMu(r)) await r; }
  return butce(() => ornekle(is, { saat, ornek }), { turlar, yeniden, ara, kosul });
}
