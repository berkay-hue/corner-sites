// node --test src/aivideo-f12-7e.test.mjs — F12-7e (av-sahne14-y): 2A istem (B1 YERLEŞİM + ANA ÖĞE boyut bütçesi + "ham yol değil",
// k12 bant kuralı ham yol/gölge + son konum, keskin şekil/odak satırında ham yol yok), 2B yalnız günlük sayaçları (yolDenetim:
// ikon_iri, ham_yol, dongu_yol, ikon_dongu; kodDenetim çıktısı ve davranış aynı).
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
const boy = x => Buffer.byteLength(x);
const sar = g => "sahne(function(c,t,y){" + g + "});";
const B1_ONCE = 1428;  // F12-7d B1 baytı (av-sahne13-y)

/* ---------- sürüm + damga ---------- */
test("F12-7e sürüm + damga: av-sahne14-y (F12-7g sonrası av-sahne15-y); av-sahne13-y/14-y ve eski k3 damgaları k3 kalır", () => {
  assert.equal(SI.SAHNE_YAR_SURUM, "av-sahne15-y");
  assert.equal(SH.K3_SURUM, "av-sahne15-y");
  for (const d of ["av-sahne7-y", "av-sahne12-y", "av-sahne13-y", "av-sahne14-y", "av-sahne15-y"]) assert.ok(SH.K3_DAMGA.includes(d), d);
  for (const d of ["av-sahne4-y", "av-sahne5-y", "av-sahne6-y"]) assert.ok(!SH.K3_DAMGA.includes(d), d);
});

/* ---------- 2A: sistem bloğu ---------- */
test("F12-7e YAR3: ≤6144 B, yeni iz; k12 ham yol/gölge + son konum; k15/k16/k17 korunur; YARK, k2, standart birebir", () => {
  const B = SI.SAHNE_SISTEM_YAR3_BLOK;
  assert.ok(boy(B) <= 6144, String(boy(B)));
  assert.equal(h16(B), "708281afc41ff6ae");
  assert.ok(B.includes("12. Metin kendi bandında (üst/orta/alt, ±%6) durur; bant içine ikon, şekil, ham yol, gölge konmaz; son konumda da (metin kartı hariç)."));
  assert.ok(!B.includes("kutu konmaz"));
  // inceleme: k13 zamansal sıra korunur; bayt için yalnız anlam-nötr kısaltmalar (k3, k11, KALİTE)
  for (const p of ["karşılaştırma iki tarafı karşı karşıya, önce/sonra zamanda sırayla.", "while/do/özyineleme yok.", "maxGenislik/satir ile böl.", "renk/hareket ortak,"])
    assert.ok(B.includes(p), p);
  for (const p of ["15. Biçimi y.sekil, y.egri, y.hacim, y.ikon kurar; kutu/daire yalnız metin kartı.", "odak ikonu önce; ≤6 y.ikon, döngüde de; kalabalık y.sekil.",
    "gülen yüz, surat ya da daire+göz çizme", "Kavramsız en çok 1 soluk arka plan şekli, bant dışında.", "boş alan nefes, ana öğe küçük kalmaz."]) assert.ok(B.includes(p), p);
  assert.deepEqual([boy(SI.SAHNE_SISTEM_YARK_BLOK), h16(SI.SAHNE_SISTEM_YARK_BLOK)], [6139, "bd54fce1570b5687"]);
  assert.deepEqual([boy(SI.SAHNE_SISTEM_YAR_BLOK), h16(SI.SAHNE_SISTEM_YAR_BLOK)], [6091, "61960b7ec2983d95"]);
  assert.deepEqual([boy(SI.SAHNE_SISTEM_BLOK), h16(SI.SAHNE_SISTEM_BLOK)], [3648, "a92abfef3424c1b9"]);
  assert.ok(!SI.SAHNE_SISTEM_YARK_BLOK.includes("ham yol"), "YARK eski tabandan türer");
});

/* ---------- 2A: B1 ---------- */
test("F12-7e B1: YERLEŞİM satırı ANA ÖĞE'den sonra; boyut bütçesi, ham yol değil, döngü bant dışı; eklenen ≤480 B (köşe rozeti istisnası dahil)", () => {
  const B1 = SI.SAHNE_MESAJ_SABIT_K3, satir = B1.split("\n");
  const ana = satir.find(x => x.startsWith("ANA ÖĞE:")), yer = satir.find(x => x.startsWith("YERLEŞİM:"));
  assert.ok(ana && yer && satir.indexOf(yer) === satir.indexOf(ana) + 1, "YERLEŞİM ANA ÖĞE'nin hemen ardından");
  assert.ok(ana.includes("y.sekil/y.hacim ile (ham yol değil) kaplar") && !ana.includes("çokgen dolgusuyla"));
  assert.ok(ana.includes("yalnız odak ikonu ≥ y.w*0.35") && ana.includes("Odak ikonu ≤ y.w*0.5") && ana.includes("ikinci ikon ≤ yarısı, odak dışında (rozet hariç)"));
  for (const p of ["kutuları birbirine binmez (sonra çizilen görünmez)", "ikona ikon", "ekran ikonuna grafik koyma", "yan yana diz", "şekildeki ikon tam içinde kalır",
    "Önerilen ikonlar 2+ ise biri odak", "sığmazsa yalnız biri", "Döngüdeki öğeler metin bandına girmez; sığmazsa aralığı/sayıyı küçült."]) assert.ok(yer.includes(p), p);
  // inceleme: genel "ekrana grafik" yasağı yok (veri sahnesinde y.cubuk/y.halka serbest; yasak yalnız ekran ikonuna bindirme)
  assert.ok(!yer.includes("ekrana grafik"));
  // ik'siz sahnede "ÖNERİLEN İKONLAR" satırı yok testi B1 yüzünden bozulmaz (büyük harf etiket yalnız veri satırında)
  assert.ok(!B1.includes("ÖNERİLEN İKONLAR"));
  // F12-7g (ONAY 51): karşıtlık cümlesi onaylı ek, 480 B bütçesinin dışında sayılır
  assert.ok(boy(B1.replace("ana öğe dolgusu zeminle belirgin karşıtlıkta (≥3:1) bir palet rengi; ikincil yalnız yardımcı öğede; ", "")) <= B1_ONCE + 480, String(boy(B1)));
  assert.ok(boy(B1) - B1_ONCE > 0);
});

/* ---------- 2A-5: BİÇİM DİLİ ham yol önermez ---------- */
test("F12-7e BİÇİM DİLİ: keskin şekil y.sekil cokgen (lineTo yok), keskin odak dolgulu + kart/hale yok; ≤370 B", () => {
  for (const [a, sd] of [["keskin_geometrik", null], ["izometrik", null], [null, "keskin"], ["kesik_katman", "keskin"]]) {
    const s = SI.bicimDili(a, sd);
    assert.ok(s.includes("y.sekil cokgen ile köşeli") && !/lineTo|closePath/.test(s), s);
    assert.ok(s.includes("odak nesne dolgulu (y.sekil cokgen ya da y.hacim dolgu ya da y.ikon stil:'rozet'); ikon altına ayrı kart/hale yok"), s);
    assert.ok(boy(s) <= 370, String(boy(s)));
  }
  assert.ok(SI.BICIM_ODAK_KONTUR.endsWith("ikon altına ayrı kart/hale yok"), "KONTUR korunur");
  const v = { i: 1, n: 6, sure: 3, oran: "9:16", dil: "tr", metin: "m", veri: { metinler: [3] }, k3: true, sekilDili: "keskin" };
  assert.ok(!SI.sahneMesajiYar(v).includes("lineTo"));
});

/* ---------- 2B: yalnız günlük sayaçları ---------- */
test("F12-7e yolDenetim: ham_yol / dongu_yol / ikon_dongu / ikon_iri sayılır; dizgi maskelenir, y. yardımcısı ve Array.fill sayılmaz", () => {
  const SIFIR = { ikon_iri: 0, ham_yol: 0, dongu_yol: 0, ikon_dongu: 0 };
  for (const x of [undefined, null, 5, "", "x".repeat(12289)]) assert.deepEqual(SH.yolDenetim(x), SIFIR);
  assert.deepEqual(SH.yolDenetim(sar("c.fillStyle=y.palet.bg;y.sekil(c,'cokgen',1,2,3,4,{});y.ikon(c,'kalp',0,0,y.w*0.5,{});")), SIFIR);
  // ham yol: dışarıda 2, döngüde 2 (gövdeli) + 1 (gövdesiz tek deyim)
  const k = sar("c.beginPath();c.moveTo(0,0);c.lineTo(1,1);c.fill();" +
    "for(let i=0;i<3;i++){c.moveTo(i,0);c.lineTo(i,1);}" +
    "for(let j=0;j<2;j++)c.fillRect(j,0,1,1);var a=Array(3).fill(0);");
  assert.deepEqual(SH.yolDenetim(k), { ikon_iri: 0, ham_yol: 6, dongu_yol: 3, ikon_dongu: 0 });
  // inceleme: ham yol kümesi atlama-iz/ozellik.mjs ile aynı (arc/bezierCurveTo/quadraticCurveTo da); döngüdeki y.ikon ayrı sayılır
  const e = sar("c.beginPath();c.arc(W*0.5,H*0.5,W*0.3,0,6.28);c.fill();c.bezierCurveTo(1,2,3,4,5,6);c.quadraticCurveTo(1,2,3,4);" +
    "for(let i=0;i<3;i++){y.ikon(c,'a',W*0.2*i,H*0.6,W*0.1,{});}y.ikon(c,'b',0,0,W*0.2,{});");
  assert.deepEqual(SH.yolDenetim(e), { ikon_iri: 0, ham_yol: 4, dongu_yol: 0, ikon_dongu: 1 });
  // dizgi ve yorum içi sayılmaz
  assert.deepEqual(SH.yolDenetim(sar("var s='c.lineTo(1,1)';/* c.fill() */")), SIFIR);
  // ikon_iri: boyut bağımsız değişkeni >0.5 W; 0.5 ve altı, ikinci argümandaki çarpım sayılmaz
  const ik = sar("var W=y.w;y.ikon(c,'kalp',W*0.5,0,W*0.6,{});y.ikon(c,'yildiz',0,0,0.7*y.w,{renk:y.palet.fg});" +
    "y.ikon(c,'ev',W*0.9,0,W*0.5,{});y.ikon(c,'kutu',0,0,Math.min(W*0.3,y.h*0.9),{});y.ikon(c,'x',0,0,w*0.55);");
  assert.equal(SH.yolDenetim(ik).ikon_iri, 3);
  // kodDenetim çıktısı değişmedi (2B yeni anahtar eklemez)
  assert.deepEqual(Object.keys(SH.kodDenetim(k, "m")), ["ikonSay", "susSekil", "dokuYuksek", "alfaDusuk", "disAtama", "paletDisi", "anahtarRenk", "ikonYok"]);
});

test("F12-7e rozet: ikon üstüne ikon yalnız köşe rozeti olarak serbest (k5 E9 istisnası ile aynı)", () => {
  const B1 = SI.SAHNE_MESAJ_SABIT_K3;
  assert.ok(B1.includes("ikona ikon (köşede ≤1/3 rozet hariç)"));
  assert.ok(B1.includes("ikinci ikon ≤ yarısı, odak dışında (rozet hariç)"));
});
