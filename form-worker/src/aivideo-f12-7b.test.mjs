// node --test src/aivideo-f12-7b.test.mjs — F12-7 madde 8b istem turu (av-sahne11-y, yalnız k3): k15 biçimi y.sekil/egri/hacim/ikon'a verir,
// kutu/daire yalnız metin kartı; klipsiz k3 mesajında BİÇİM DİLİ satırı. YARK, k2, standart ve klip mesajı bayt bayt aynı; cache_control (#890) aynı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";

registerHooks({ resolve(spec, ctx, next) {
  if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
  if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
  return next(spec, ctx); } });
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
const SH = await import("./aivideo-sahne.js");
const SI = await import("./aivideo-sahne-istem.js");
const h16 = x => createHash("sha256").update(x).digest("hex").slice(0, 16);

test("8b blok: av-sahne11-y, ≤6144 B; k15 biçim kuralı; k12/k16/k17 (≤4 ikon, ≤1 soluk şekil) aynı; YARK/k2/standart izleri aynı", () => {
  const B = SI.SAHNE_SISTEM_YAR3_BLOK;
  assert.equal(SI.SAHNE_YAR_SURUM, "av-sahne15-y"); // F12-7g: B1 karşıtlık; F12-7e: k12 ham yol/gölge; F12-7d: y. önekli yardımcılar, k9/k17 yeni metin (F12-7c: k17 döngü ikon sınırı + bloklu mesaj)
  assert.ok(Buffer.byteLength(B) <= 6144, String(Buffer.byteLength(B)));
  assert.match(B, /\n15\. Biçimi y\.sekil, y\.egri, y\.hacim, y\.ikon kurar; kutu\/daire yalnız metin kartı\.\n/);
  assert.ok(!B.includes("Kompozisyonu"), "eski k15 yok (k13 + k17 taşır)");
  for (const p of ["12. Metin kendi bandında (üst/orta/alt, ±%6) durur; bant içine ikon, şekil, ham yol, gölge konmaz; son konumda da (metin kartı hariç)",
    "16. İnsan ve nesneyi listedeki adla y.ikon ile çiz", "gülen yüz, surat ya da daire+göz çizme", "odak ikonu önce; ≤6 y.ikon, döngüde de; kalabalık y.sekil.",
    "Kavramsız en çok 1 soluk arka plan şekli, bant dışında. blob/damla/bulut/yildiz yalnız metin anarsa.", "baslik, metinler[]",
    "her sahne şablonsuz yazılır."]) assert.ok(B.includes(p), p);
  assert.ok(!B.includes("\n18. ") && !B.includes("daire ve kutu yalnız") && !B.includes("fillRect("));
  assert.equal(h16(SI.SAHNE_SISTEM_YARK_BLOK), "bd54fce1570b5687", "klip istemi bayt bayt aynı");
  assert.equal(Buffer.byteLength(SI.SAHNE_SISTEM_YARK_BLOK), 6139);
  assert.equal(SI.SAHNE_YARK_SURUM, "av-sahne10-yk3");
  assert.equal(h16(SI.SAHNE_SISTEM_YAR_BLOK), "61960b7ec2983d95", "k2 aynı");
  assert.equal(h16(SI.SAHNE_SISTEM_BLOK), "a92abfef3424c1b9", "standart aynı");
  assert.equal(SI.SAHNE_YAR2_SURUM, "av-sahne6-y");
});

test("8b damga + önbellek: eski av-sahne10-y kodu k3 kalır; dört ONB cache_control ephemeral (F12-7d: YAR3 1 saat), YAR3_ONB yeni blok", () => {
  for (const d of ["av-sahne7-y", "av-sahne8-y", "av-sahne9-y", "av-sahne10-y", "av-sahne11-y"]) assert.ok(SH.K3_DAMGA.includes(d), d);
  assert.ok(!SH.K3_DAMGA.includes("av-sahne6-y"));
  for (const [o, b] of [[SH.SAHNE_SISTEM_YAR3_ONB, SI.SAHNE_SISTEM_YAR3_BLOK], [SH.SAHNE_SISTEM_YARK_ONB, SI.SAHNE_SISTEM_YARK_BLOK],
    [SH.SAHNE_SISTEM_YAR_ONB, SI.SAHNE_SISTEM_YAR_BLOK], [SH.SAHNE_SISTEM_ONB, SI.SAHNE_SISTEM_BLOK]]) {
    assert.deepEqual(o, [{ type: "text", text: b, cache_control: o === SH.SAHNE_SISTEM_YAR3_ONB ? { type: "ephemeral", ttl: "1h" } : { type: "ephemeral" } }]);
    assert.ok(Object.isFrozen(o) && Object.isFrozen(o[0]));
  }
});

test("8b mesaj: BİÇİM DİLİ yalnız klipsiz k3'te; k2 ve klip mesajı aynı; blob/damla/bulut/yildiz önermez; metin kartı tek kutu", () => {
  const v = { i: 2, n: 7, sure: 4, oran: "9:16", dil: "tr", brif: "Haftalık rapor", gorsel: "masa", metin: "Raporlar tek ekranda", veri: { metinler: [20], sayilar: 0 } };
  const k2 = SI.sahneMesajiYar(v), k3 = SI.sahneMesajiYar({ ...v, k3: true });
  assert.ok(!k2.includes("BİÇİM DİLİ"), "k2 mesajı değişmez");
  assert.equal(k3, k2.replace("\nTüm boyut", "\n" + SI.BICIM_DILI + "\nTüm boyut"), "k3'te tek fark BİÇİM DİLİ satırı (sondan bir önce)");
  const kl = SI.sahneMesajiYar({ ...v, k3: true, klip: true, klipKisi: true });
  assert.ok(!kl.includes("BİÇİM DİLİ") && kl.includes("KLİP: altta video klip oynar"), "klip mesajı değişmez");
  assert.equal(SI.sahneMesajiYar({ ...v, k3: true, klip: false }), k3);
  const D = SI.BICIM_DILI;
  assert.equal(D, SI.bicimDili(), "aile/şekil dili yokken yumuşak liste");
  for (const p of ["y.sekil (squircle, kapsul, kemer, yaprak, dalga)", "y.egri", "c.bezierCurveTo", "y.hacim", "adıyla y.ikon",
    "stil:'dolu'/'rozet'", "odak nesne dolgulu", "ikon altına ayrı kart/hale yok", "gölge y.golge, kopya kutu yok", "süs noktası yok"]) assert.ok(D.includes(p), p);
  for (const y of ["blob", "damla", "bulut", "yildiz", "yuz_", "daire ve kutu yalnız"]) assert.ok(!D.includes(y), y);
});

test("8b inceleme: BİÇİM DİLİ ŞEKİL AİLESİ / ŞEKİL DİLİ ile çelişmez (kesik_katman kaydırılmış katman, keskin köşeli, çizgisel kontur); ≤370 B (F12-7c BICIM_ODAK)", () => {
  const v = { i: 1, n: 6, sure: 3, oran: "9:16", dil: "tr", metin: "m", veri: { metinler: [3] } };
  const yumusakListe = /squircle|kapsul|yaprak/;
  // keskin seçimi + kesik_katman (SEKIL_DILI_AILE.keskin) — incelemedeki senaryo
  const kk = SI.sahneMesajiYar({ ...v, k3: true, aile: "kesik_katman", onceAile: "izometrik", sekilDili: "keskin" });
  const sat = kk.split("\n").find(x => x.startsWith("BİÇİM DİLİ:"));
  assert.equal(sat, SI.bicimDili("kesik_katman", "keskin"));
  assert.ok(kk.indexOf("ŞEKİL AİLESİ: kesik_katman") < kk.indexOf("BİÇİM DİLİ:"), "aile satırı önce");
  assert.ok(sat.includes("katmanlar y.sekil/y.egri, hafif kaydırılmış; gölge y.golge") && !sat.includes("kopya kutu yok"), "kesik_katman gölgesi yasaklanmaz");
  assert.ok(sat.includes("y.sekil cokgen ile köşeli") && !sat.includes("lineTo") && !yumusakListe.test(sat), "keskin seçimde yuvarlak şekil önerilmez");
  // aile kipi şekil dilinden önce gelir; aile yoksa şekil dili; ikisi de yoksa yumuşak
  for (const a of ["keskin_geometrik", "izometrik"]) assert.ok(SI.bicimDili(a, null).includes("köşeli") && !yumusakListe.test(SI.bicimDili(a, null)), a);
  for (const a of ["cizgi_ikon", "akiskan_egri"]) assert.ok(SI.bicimDili(a, "yumusak").includes("konturuyla") && !SI.bicimDili(a).includes("y.hacim"), a);
  for (const a of ["organik", "yumusak", "dolu_ikon"]) assert.ok(SI.bicimDili(a, "cizgisel").includes("squircle"), a);
  assert.ok(SI.bicimDili(null, "keskin").includes("köşeli") && SI.bicimDili(null, "cizgisel").includes("konturuyla"));
  assert.equal(SI.bicimDili("kesik_katman", "organik"), SI.bicimDili("kesik_katman"), "kesik_katman + yumuşak dil → yumuşak liste");
  assert.equal(SI.bicimDili("yok_boyle", "yok"), SI.BICIM_DILI, "geçersiz değer varsayılana düşer");
  assert.equal(SI.sahneMesajiYar({ ...v, k3: true, aile: "yok_boyle", sekilDili: "keskin" }).includes(SI.bicimDili(null, "keskin")), true, "geçersiz aile mesajda yok sayılır");
  // önbelleksiz girdi bütçesi: her birleşim ≤370 B (F12-7c odak dolgu/kontur cümlesi +≤44 B; eski sabit 446 B), hiçbirinde süs şekli/kaydırılmış kopya kutu yok
  for (const a of [null, "organik", "yumusak", "kesik_katman", "cizgi_ikon", "akiskan_egri", "izometrik", "dolu_ikon", "keskin_geometrik"])
    for (const d of [null, "yumusak", "keskin", "organik", "cizgisel"]) {
      const t = SI.bicimDili(a, d);
      assert.ok(Buffer.byteLength(t) <= 370, `${a}/${d} ${Buffer.byteLength(t)}`);
      for (const y of ["blob", "damla", "bulut", "yildiz"]) assert.ok(!t.includes(y), `${a}/${d} ${y}`);
    }
  // klip ve k2 mesajı aile/şekil diliyle de BİÇİM DİLİ almaz
  assert.ok(!SI.sahneMesajiYar({ ...v, aile: "kesik_katman", sekilDili: "keskin" }).includes("BİÇİM DİLİ"));
  assert.ok(!SI.sahneMesajiYar({ ...v, k3: true, klip: true, aile: "kesik_katman", sekilDili: "keskin" }).includes("BİÇİM DİLİ"));
});
