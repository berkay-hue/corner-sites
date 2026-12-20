// node --test src/aivideo-f12-7d.test.mjs — F12-7d (av-sahne13-y): 2a çıplak yardımcı onarımı (golge → y.golge), 2b YAR3 yardımcı listesi
// y. önekli + k9/k17 metni + B1 ANA ÖĞE satırı, 2c statik ikon döngüsü sayacı (ikonDongu, kare başı ≤6), 3b 1 saat önbellek
// (YAR3 sistem + B1 1h, B2 5 dk, B3 önbelleksiz), istemci ILK_TEK + HATA_KODU denetim:ikon. Çağrı yeri testi aivideo-sahne.test.mjs "F12-7d ikon döngüsü".
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({ resolve(spec, ctx, next) {
  if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
  if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
  return next(spec, ctx); } });
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
const SH = await import("./aivideo-sahne.js");
const SI = await import("./aivideo-sahne-istem.js");
const KD = await import("./aivideo-sahne-kontrol.js");
const h16 = x => createHash("sha256").update(x).digest("hex").slice(0, 16);
const boy = x => Buffer.byteLength(x);
const sar = g => "sahne(function(c,t,y){" + g + "});";

/* ---------- 2a: çıplak yardımcı onarımı ---------- */
test("F12-7d maskele: dizgi ve yorum içi boşlukla maskelenir, uzunluk korunur", () => {
  const k = sar("var a='golge(c)';/* golge(c) */// golge(\nc.fillRect(0,0,1,1);");
  const m = KD.maskele(k);
  assert.equal(m.length, k.length);
  assert.ok(!m.includes("golge"), m);
  assert.ok(m.includes("c.fillRect(0,0,1,1)"));
});

test("F12-7d ciplakOnar: golge → y.golge, ease.inOut → y.ease.inOut; yerel ad, nesne özelliği, dizgi, yorum, parametre dokunulmaz", () => {
  let r = KD.ciplakOnar(sar("golge(c,{renk:y.palet.fg});c.fillRect(0,0,1,1);"));
  assert.deepEqual([r.n, r.kod.includes("y.golge(c,"), /[^.]golge\(/.test(r.kod.replace("y.golge(", ""))], [1, true, false], r.kod);
  r = KD.ciplakOnar(sar("var k=ease.inOut(y.ilerleme);"));
  assert.deepEqual([r.n, r.kod.includes("y.ease.inOut(")], [1, true], r.kod);
  for (const g of ["function golge(a){return a;}golge(c);", "x.golge(c);", "var s='golge(c)';", "/* golge(c) */c.save();",
    "var f=(golge)=>golge(1);f(2);", "var {golge}=y;golge(c);", "y.golge(c,{});"]) {
    const q = KD.ciplakOnar(sar(g));
    assert.deepEqual([q.n, q.kod], [0, sar(g)], g);
  }
  assert.ok(KD.CIPLAK_AD.includes("golge") && KD.CIPLAK_AD.includes("ikon") && KD.CIPLAK_AD.includes("sekil"));
  assert.ok(Object.isFrozen(KD.CIPLAK_AD));
});

test("F12-7d ciplakOnar (inceleme W1): nesne/sınıf metot kısayoluna y. eklenmez; çıktı geçerli JS kalır", () => {
  const gecerli = k => { try { new Function("sahne", k); return true; } catch { return false; } };   /* yalnız test ortamında; worker'da new Function yasak */
  for (const g of ["var o={ daire(c){ c.save(); } };o.daire(c);", "var o={ease(t){return t;}};", "var o={ ease: 1 };c.save();",
    "var o={ get ease(){ return 1; } };", "var o={ async daire(c) { return c; } };", "var o={ *ikon(a){ yield a; } };",
    "class K{ daire(c){ return c; } static ease(t){ return t; } }", "var o={ daire( c , o={a:(1)} )\n  { return c; } };"]) {
    const q = KD.ciplakOnar(sar(g));
    assert.deepEqual([q.n, q.kod], [0, sar(g)], g);
    assert.ok(gecerli(q.kod), g);
  }
  const r = KD.ciplakOnar(sar("var o={ daire(c){ return c; } };daire(c,{x:1});ease.inOut(0.5);"));
  assert.equal(r.n, 2, r.kod);
  assert.ok(r.kod.includes("{ daire(c){") && r.kod.includes(";y.daire(c,{x:1})") && r.kod.includes("y.ease.inOut("), r.kod);
  assert.ok(gecerli(r.kod), r.kod);
  const d = KD.denetleOnar(sar("c.fillStyle=y.palet.bg;c.fillRect(0,0,y.w,y.h);var o={ daire(c){ return c; } };golge(c,{});"));
  assert.ok(d.kod.includes("{ daire(c){") && d.kod.includes("y.golge(c,"), d.kod);
  assert.ok(gecerli(d.kod), d.kod);
});

test("F12-7d denetleOnar: çıplak yardımcı onarılır, ciplak sayısı ve onarim etiketi döner", () => {
  const r = KD.denetleOnar(sar("c.fillStyle=y.palet.bg;c.fillRect(0,0,y.w,y.h);golge(c,{});y.metin(c,'a',{x:1,y:1,boyut:20});"));
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.ciplak, 1);
  assert.match(r.onarim, /ciplak$/);
  assert.ok(r.kod.includes("y.golge(c,"));
  const t = KD.denetleOnar(sar("c.fillStyle=y.palet.bg;c.fillRect(0,0,y.w,y.h);"));
  assert.ok(!t.ciplak, "temiz kodda ciplak yok");
});

/* ---------- 2c: ikon döngüsü sayacı ---------- */
test("F12-7d ikonDongu: statik döngü çarpımı, kare başı 6 sınırı; statik olmayan döngü sayılmaz", () => {
  assert.equal(SH.IKON_KARE, 6);
  const D = g => SH.ikonDongu(sar(g));
  const ik = "y.ikon(c,'roket',1,1,10);";
  let r = D("for(var i=0;i<4;i++){for(var j=0;j<6;j++){" + ik + "}}" + ik);
  assert.deepEqual([r.dongu, r.duz, r.asim], [24, 1, true]);
  r = D("for(var i=0;i<3;i++){" + ik + "}" + ik);
  assert.deepEqual([r.dongu, r.duz, r.asim], [3, 1, false]);
  r = D("for(var i=0;i<y.veri.metinler.length;i++){" + ik + "}");
  assert.deepEqual([r.statikDisi, r.asim], [1, false]);
  r = D("['a','b','c'].forEach(function(a){" + ik + "});");
  assert.equal(r.asim, false, "forEach statik sayılmaz");
  r = D("for(const a of ['x','y','z']){" + ik + ik + "}" + ik);
  assert.deepEqual([r.dongu, r.duz, r.asim], [6, 1, true]);
  r = D("for(var i=10;i>0;i-=2){" + ik + "}");
  assert.deepEqual([r.dongu, r.asim], [5, false]);
  r = D("for(var i=0;i<=6;i++){/* çok */" + ik + "}");
  assert.deepEqual([r.dongu, r.asim], [7, true]);
  r = D(ik + ik + ik);
  assert.deepEqual([r.dongu, r.duz, r.asim], [0, 3, false]);
});

test("F12-7d ikonDongu (inceleme W2, üst sınır belgesi): if/else dalları ayrı sayılmaz, toplanır; forEach/map içi hiç sayılmaz", () => {
  const D = g => SH.ikonDongu(sar(g));
  const ik = "y.ikon(c,'roket',1,1,10);", ik4 = ik.repeat(4);
  /* k5 yalnız çalışan dalı çizer (en çok 4), sayaç iki dalı toplar (8): tutucu üst sınır, ilk denemede yanlış ret olabilir, ikon_red günlüğüyle izlenir */
  let r = D("for(var i=0;i<1;i++){if(t<0.5){" + ik4 + "}else{" + ik4 + "}}");
  assert.deepEqual([r.dongu, r.asim], [8, true]);
  /* geri çağırım döngüsü statik sayılmaz: 8 ikon basan forEach/map ret almaz (k5 sınırı ve kahin ikon_sinir bilgisi kalır) */
  r = D("[1,2,3,4,5,6,7,8].forEach(function(a){" + ik + "});");
  assert.deepEqual([r.dongu, r.asim], [0, false]);
  r = D("[1,2,3,4,5,6,7,8].map(function(a){" + ik + "});" + ik + ik);
  assert.equal(r.asim, false);
});

/* ---------- 2b: tekrar kuralı + istem metni ---------- */
test("F12-7d denetim:ikon tekrar kuralı: ONCEKI_HATA_KABUL + ONCEKI_CUMLE; HATA_KODU (standart) değişmez", () => {
  assert.ok(SH.ONCEKI_HATA_KABUL.includes("denetim:ikon"));
  assert.ok(SH.ONCEKI_HATA_KABUL.includes("denetim:bicim_son"));
  assert.ok(!SH.HATA_KODU.includes("denetim:ikon"));
  assert.match(SI.ONCEKI_CUMLE["denetim:ikon"], /odak ikonunu/);
  assert.match(SI.ONCEKI_CUMLE["denetim:ikon"], /y\.ikon ≤6/);
});

test("F12-7d sürüm + damga: av-sahne13-y; av-sahne12-y k3 sayılır", () => {
  assert.equal(SI.SAHNE_YAR_SURUM, "av-sahne15-y");  // F12-7g
  assert.equal(SH.K3_SURUM, "av-sahne15-y");
  for (const d of ["av-sahne12-y", "av-sahne13-y"]) assert.ok(SH.K3_DAMGA.includes(d), d);
});

test("F12-7d YAR3 bloğu: tam 6144 B, y. önekli yardımcı listesi, k9/k17 yeni metin; YARK, k2 ve standart birebir", () => {
  const B = SI.SAHNE_SISTEM_YAR3_BLOK;
  assert.equal(boy(B), 6144);
  assert.equal(h16(B), "708281afc41ff6ae");
  assert.deepEqual([boy(SI.SAHNE_SISTEM_YARK_BLOK), h16(SI.SAHNE_SISTEM_YARK_BLOK)], [6139, "bd54fce1570b5687"]);
  assert.deepEqual([boy(SI.SAHNE_SISTEM_YAR_BLOK), h16(SI.SAHNE_SISTEM_YAR_BLOK)], [6091, "61960b7ec2983d95"]);
  assert.deepEqual([boy(SI.SAHNE_SISTEM_BLOK), h16(SI.SAHNE_SISTEM_BLOK)], [3648, "a92abfef3424c1b9"]);
  for (const ad of SI.YAR3_YRD_AD) assert.ok(B.includes("y." + ad), "y." + ad);
  assert.ok(!/[\s,(]golge\(/.test(B), "çıplak golge( yok");
  assert.ok(B.includes("boş alan nefes, ana öğe küçük kalmaz."));
  assert.ok(B.includes("odak ikonu önce; ≤6 y.ikon, döngüde de; kalabalık y.sekil."));
  assert.ok(!B.includes("sahnede en çok 4 ikon") && !B.includes("boş alan doğrudur."));
});

test("F12-7d B1 (SAHNE_MESAJ_SABIT_K3): ANA ÖĞE satırı BİÇİM DİLİ'nden sonra, ≤1908 B (F12-7e)", () => {
  const B1 = SI.SAHNE_MESAJ_SABIT_K3;
  const i = B1.indexOf("ANA ÖĞE: ana öğe tuvalin ≥%20'sini y.sekil/y.hacim ile (ham yol değil) kaplar");
  assert.ok(i > 0 && i > B1.indexOf("BİÇİM DİLİ"), B1);
  assert.ok(B1.includes("yalnız odak ikonu ≥ y.w*0.35"));
  assert.ok(boy(B1.replace("ana öğe dolgusu zeminle belirgin karşıtlıkta (≥3:1) bir palet rengi; ikincil yalnız yardımcı öğede; ", "")) <= 1908, String(boy(B1))); // F12-7g: ONAY 51 cümlesi (112 B) onaylı ek, bütçe dışı
});

test("F12-7d BİÇİM DİLİ (inceleme W4): kontursuz cizgi kipi ana öğe dolgusunu söyler (B1 ANA ÖĞE ile uyumlu); kontur kipi dolgu önermez", () => {
  for (const a of ["cizgi_ikon", "akiskan_egri"]) {
    const t = SI.bicimDili(a, null, false);
    assert.ok(t.includes("konturuyla kur, ana öğe dolgulu y.sekil kemer ya da dalga") && !t.includes("gerekirse"), t);
    assert.ok(Buffer.byteLength(t) <= 370, String(Buffer.byteLength(t)));
    const k = SI.bicimDili(a, null, true);
    assert.ok(k.includes("gerekirse y.sekil kemer ya da dalga") && !k.includes("dolgulu") && k.includes("dolgusuz kontur"), k);
  }
  assert.ok(SI.bicimDili(null, "cizgisel", false).includes("ana öğe dolgulu"));
  assert.ok(SI.bicimDili("organik", null, true).includes("gerekirse y.sekil") && !SI.bicimDili("organik", null, true).includes("dolgulu"));
  assert.ok(SI.SAHNE_MESAJ_SABIT_K3.includes("BİÇİM DİLİ dolgusuz kontur derse dolgu yok"));
});

/* ---------- 3b: 1 saat önbellek ---------- */
test("F12-7d önbellek: YAR3 sistem ve B1 ttl 1h; diğer sistem blokları ve B2 5 dk; B3 önbelleksiz; 1h önce", () => {
  assert.deepEqual(SI.ONB_1SA, { type: "ephemeral", ttl: "1h" });
  assert.ok(Object.isFrozen(SI.ONB_1SA));
  assert.deepEqual(SH.SAHNE_SISTEM_YAR3_ONB[0].cache_control, { type: "ephemeral", ttl: "1h" });
  for (const o of ["SAHNE_SISTEM_ONB", "SAHNE_SISTEM_YAR_ONB"]) assert.deepEqual(SH[o][0].cache_control, { type: "ephemeral" }, o);
  const V = { i: 2, n: 7, sure: 4, oran: "9:16", dil: "tr", brif: "Haftalık rapor", gorsel: "masa", metin: "Raporlar tek ekranda",
    veri: { baslik: 18, metinler: [20], sayilar: 0, etiketler: [] }, komsu: { once: "kapak", sonra: "grafik" }, ikonlar: ["roket"],
    aile: "kesik_katman", onceAile: "akiskan_egri", sekilDili: "keskin", gd: "gb", k3: true };
  const b = SI.sahneMesajiYarBloklar(V);
  assert.equal(b.length, 3);
  assert.deepEqual(b.map(x => x.cache_control ?? null), [{ type: "ephemeral", ttl: "1h" }, { type: "ephemeral" }, null]);
  assert.equal(b[0].text, SI.SAHNE_MESAJ_SABIT_K3);
});

/* ---------- istemci: HATA_KODU + ILK_TEK + ?v ---------- */
test("F12-7d istemci: HATA_KODU denetim:ikon içerir, ILK_TEK açık, ai-video ?v=f9 (tr + en)", () => {
  const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
  const kaynak = readFileSync(new URL("assets/aivideo-ozel.js", kok), "utf8");
  assert.match(kaynak, /var ILK_TEK = true;/);
  assert.match(kaynak, /limit = ILK_TEK \? 1 : ESZAMANLI/);
  assert.equal((kaynak.match(/if \(ilk\) \{ ilk = false; limit = ESZAMANLI; \}/g) || []).length, 2, "başarı ve hata yolunda havuz açılır");
  assert.match(kaynak, /'denetim:bicim_son', 'denetim:ikon'/);
  for (const y of ["ai-video.html", "en/ai-video.html"]) assert.ok(readFileSync(new URL(y, kok), "utf8").includes("aivideo-ozel.js?v=f10"), y);
});
