// node --test src/aivideo-f11d5-istemci.test.mjs — F11d-5 istemci: yaratıcı kip şablonlardan bağımsız (aivideo.js + aivideo-ozel.js):
//   1) kip(degisti) seçim değişince 'yaratici' | 'standart' bildirir (yeniden çizimde kalır; kredi düşer / kip gizlenirse 'standart')
//   2) yaratıcıda Stil ızgarası gizli + not (duyurulur); standartta görünür, değer korunur; Yaratıcı hiç seçilmezse DOM ve sıra değişmez
//   3) İstemi geliştir: yaratıcıda brif tarzı Stil'e yazılmaz; Geri al eski değeri yazar; standart aynen
//   4) plan gövdesi: yaratıcıda tarz oto, kacin yok; standart gövde 86f9b36e (F11d-4) sabit kopyasıyla birebir
//   5) yaratıcı film son tarz listesine girmez (plan + Benzerini yap)
//   6) düzenleyici: yaratıcı filmde Stil seçici yok, fTarz her kullanımda korumalı
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), "utf8");
const JS = oku("aivideo.js");
const CSS = oku("aivideo.css");
const OZ = req(KOK + "aivideo-ozel.js");
const AK = req(KOK + "aivideo-akis.js");

/* süslü parantezle gövde keser; dize ve yorumları atlar */
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue; } if (c === q) q = null; continue; }
    if (c === "/" && src[j + 1] === "*") { j = src.indexOf("*/", j + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === "`") { q = c; continue; }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const BAS = kes(JS, "function baslangic(");

/* ---------- 1) kip(degisti) ---------- */
function kipKurulum(K = { birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true }) {
  const uyari = [];
  const w = {
    console: { warn: (...a) => uyari.push(a) },
    localStorage: { getItem: () => "00000000-0000-4000-8000-000000000000", setItem() {} },
    fetch: (url) => (url.endsWith("/gen/quota") ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ aivideo_kredi: K }) }) : Promise.reject(new Error("ağ yok"))),
  };
  function dugum(etiket, sinif, metin) {
    const n = { etiket, sinif, hidden: false, isConnected: true, childNodes: [], attr: {}, l: {},
      appendChild(x) { this.childNodes.push(x); return x; }, setAttribute(k, v) { this.attr[k] = String(v); },
      addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); } };
    Object.defineProperty(n, "textContent", { get() { return this._t; }, set(v) { this._t = v; if (v === "") this.childNodes = []; } });
    n.textContent = metin || "";
    return n;
  }
  const c = {
    w, EN: false, T: (tr) => tr, el: dugum, uid: (p) => p + "1",
    sayi: (v) => (typeof v === "number" && Number.isFinite(v) ? v : null),
    duyur() {}, hataYazi: (e) => "hata:" + e.kod, HATA: {}, aiAcik: () => true, api: "https://api.example", jeton: () => "tok", ornek: false,
    S: { OZEL_KOD_MAX: 12288, TEKNIK_RE: /^[a-z]{2,3}$/ }, M: {}, FPS: 30,
    AR: { segment(o) { const s = dugum("fieldset", o.sinif); s.value = o.deger; s.radyolar = o.liste.map(() => ({ disabled: false, setAttribute() {} })); return s; } },
  };
  return { o: OZ.kur(c), uyari };
}
const bekle0 = () => new Promise((r) => setTimeout(r, 0));
const degistir = (k, deger) => { k.kok.childNodes[0].value = deger; (k.kok.l.change || []).forEach((f) => f({ target: k.kok.childNodes[0] })); };

test("F11d-5 kip(degisti): seçim değişince bildirir; yeniden çizimde dinleyici kalır; kredi düşer ya da kip gizlenirse 'standart'", async () => {
  const { o } = kipKurulum(), bild = [];
  const k = o.kip((x) => bild.push(x));
  await bekle0(); await bekle0();
  assert.deepEqual(Object.keys(k).sort(), ["kok", "sec", "yaratici"], "dönüş anahtarları: kok, yaratici + sec (Viral ↔ Yaratıcı)");
  assert.equal(k.kok.hidden, false);
  assert.deepEqual(bild, [], "ilk çizim standart: bildirim yok");
  degistir(k, "yaratici");
  assert.deepEqual(bild, ["yaratici"]);
  assert.equal(k.yaratici(), true);
  degistir(k, "yaratici");
  assert.deepEqual(bild, ["yaratici"], "aynı seçim ikinci kez bildirilmez");
  o.ayarla({ kalan: 40 });                                   // yeniden çizim, seçim korunur
  assert.deepEqual(bild, ["yaratici"], "yeniden çizim seçimi korur, bildirim yok");
  assert.equal(k.yaratici(), true);
  o.ayarla({ kalan: 5 });                                    // kredi yetmez → Yaratıcı pasif
  assert.deepEqual(bild, ["yaratici", "standart"], "Yaratıcı pasifleşince 'standart'");
  assert.equal(k.yaratici(), false);
  o.ayarla({ kalan: 40 });
  assert.deepEqual(bild, ["yaratici", "standart"]);
  degistir(k, "yaratici");                                   // yeni çizimin radyosu: dinleyici kapta kaldı
  assert.deepEqual(bild, ["yaratici", "standart", "yaratici"]);
  o.ayarla({ kalan: 40, yaratici_acik: false });             // kip gizlenir
  assert.equal(k.kok.hidden, true);
  assert.deepEqual(bild, ["yaratici", "standart", "yaratici", "standart"], "kip gizlenince 'standart'");
  assert.equal(k.yaratici(), false);
  (k.kok.l.change || []).forEach((f) => f({}));               // gizliyken olay gelse de tekrar bildirmez
  assert.equal(bild.length, 4);
});

test("F11d-5 kip(): geri çağrısız eski kullanım aynı; geri çağrı hatası yutulur (uyarı)", async () => {
  const a = kipKurulum();
  const k = a.o.kip();
  await bekle0(); await bekle0();
  degistir(k, "yaratici");
  assert.equal(k.yaratici(), true);
  const b = kipKurulum();
  const k2 = b.o.kip(() => { throw new Error("x"); });
  await bekle0(); await bekle0();
  assert.doesNotThrow(() => degistir(k2, "yaratici"));
  assert.equal(b.uyari.length, 1);
});

/* ---------- 2) Stil ızgarası ↔ not ---------- */
function tarzKipKur(EN, br) {
  const kardes = { ad: "dil" }, ekler = [];
  const parent = { insertBefore(x, ref) { ekler.push({ x, ref }); x.parentNode = parent; return x; } };
  const tarz = { hidden: false, value: "kinetik", parentNode: parent, nextSibling: kardes };
  const duyurular = [];
  const ctx = { o: { tarz }, T: (tr, en) => (EN ? en : tr), el: (t, s, m) => ({ etiket: t, sinif: s, textContent: m, hidden: false }), duyur: (m) => duyurular.push(m) };
  vm.createContext(ctx);
  ctx.br = br || null;  // F12-6: Brif ayrıntıları (yoksa null: eski davranış)
  const fn = vm.runInContext("var tarzYok=null;" + kes(BAS, "function tarzKip(") + ";tarzKip", ctx);
  return { fn, tarz, ekler, kardes, duyurular };
}

test("F11d-5 Stil: yaratıcıda ızgara gizli + not (TR/EN), standartta geri gelir ve değeri korunur; Yaratıcı seçilmezse DOM aynı", () => {
  for (const EN of [false, true]) {
    const { fn, tarz, ekler, kardes, duyurular } = tarzKipKur(EN);
    fn("standart");
    assert.equal(tarz.hidden, false);
    assert.equal(ekler.length, 0, "Yaratıcı hiç seçilmezse not kurulmaz (standart DOM değişmez)");
    assert.equal(duyurular.length, 0, "standartta duyuru yok");
    fn("yaratici");
    assert.equal(tarz.hidden, true, "Stil ızgarası gizli (hidden: erişilebilirlik ağacından da çıkar)");
    assert.equal(ekler.length, 1);
    const not = ekler[0].x;
    assert.equal(ekler[0].ref, kardes, "not ızgaranın hemen ardında");
    assert.equal(not.etiket, "p");
    assert.equal(not.sinif, "ipucu av-tarz-yok");
    assert.equal(not.hidden, false);
    assert.equal(not.textContent, EN ? "Creative mode uses no templates; the video is composed from scratch." : "Yaratıcı modda şablon kullanılmaz; video sıfırdan kurgulanır.");
    assert.deepEqual(duyurular, [not.textContent], "Yaratıcıya geçişte not ekran okuyucuya duyurulur");
    fn("standart");
    assert.equal(duyurular.length, 1, "Standarda dönüşte duyuru yok");
    assert.equal(tarz.hidden, false);
    assert.equal(not.hidden, true);
    assert.equal(tarz.value, "kinetik", "Stil değeri korunur");
    fn("yaratici");
    assert.equal(ekler.length, 1, "not bir kez kurulur");
    assert.equal(not.hidden, false);
  }
  assert.match(CSS, /\.av-ayar-izgara>\.av-tarz-yok\{grid-column:1\/-1;margin:0\}/, "not ızgarada tam satır");
});

test("F11d-5 baslangic: kip seçici eski yerinde (Ayrıntılar → Akış → kip; standart sıra değişmez), tarzKip'e bağlı", () => {
  assert.ok(BAS.includes("tarz:'oto',palet:'smc-amber',ai:true});f.appendChild(ay);var ak=AK.form({EN:EN});f.appendChild(ak.kok);"), "86f9b36e ile aynı ekleme sırası");
  assert.ok(BAS.includes("var kipU=OZ.kip(tarzKip);f.appendChild(kipU.kok);"));
  const ay = BAS.indexOf("el('details'"), ic = BAS.indexOf("ayarlar(ic,"), ap = BAS.indexOf("f.appendChild(ay)"), akp = BAS.indexOf("f.appendChild(ak.kok)"), kp = BAS.indexOf("f.appendChild(kipU.kok)");
  assert.ok(ay > 0 && ic > ay && ap > ic && akp > ap && kp > akp, "ayarlar → Ayrıntılar → Akış → kip");
  assert.ok(BAS.indexOf("function tarzKip(") < BAS.indexOf("OZ.kip(tarzKip)"));
});

/* ---------- 3) doldur ---------- */
function doldurKur(yaratici, br) {
  const ctx = {
    br: br || null,  // F12-6
    konu: { value: "" }, kitle: { value: "" }, amac: { value: "tanitim" }, ton: { value: "samimi" }, amacSec: false, tonSec: false, kitleSv: null,
    AD: { amac: { tanitim: 1, egitim: 1 }, ton: { samimi: 1, resmi: 1 } },
    S: { TARZ_OTO: "oto", TARZ: ["kinetik", "neon", "minimal"] },
    o: { tarz: { value: "oto" } }, ak: { geri() {}, doldur() { return 0; } }, sayac() {}, alanHata() {},
    kipU: { yaratici: () => yaratici }, onceki: null,
  };
  vm.createContext(ctx);
  vm.runInContext(kes(BAS, "function doldur("), ctx);
  return ctx;
}

test("F11d-5 İstemi geliştir: yaratıcıda brif tarzı Stil'e yazılmaz, Geri al eski değeri yazar; standart aynen yazar", () => {
  const brif = { konu: "Kafe sadakat kartı", kitle: "Kafe sahipleri", amac: "egitim", ton: "resmi", tarz: "neon" };
  const st = doldurKur(false);
  st.onceki = { konu: "x", tarz: "oto" };
  vm.runInContext("doldur(" + JSON.stringify(brif) + ")", st);
  assert.equal(st.o.tarz.value, "neon", "standart: brif tarzı yazılır");
  assert.equal(st.konu.value, brif.konu);
  const yr = doldurKur(true);
  yr.o.tarz.value = "minimal";
  vm.runInContext("onceki={konu:'eski',kitle:'',amac:'tanitim',ton:'samimi',tarz:o.tarz.value,amacSec:false,tonSec:false};doldur(" + JSON.stringify(brif) + ")", yr);
  assert.equal(yr.o.tarz.value, "minimal", "yaratıcı: Stil değişmez");
  assert.equal(yr.konu.value, brif.konu, "öteki alanlar dolar");
  assert.equal(yr.amac.value, "egitim");
  yr.o.tarz.value = "kinetik";                                // geri al öncesi değer başka olsa da
  vm.runInContext("doldur(onceki)", yr);
  assert.equal(yr.o.tarz.value, "minimal", "Geri al (b===onceki) önceki Stil değerini yazar");
  assert.equal(yr.konu.value, "eski");
  assert.ok(BAS.includes("function geriYukle(){if(!onceki)return;doldur(onceki);onceki=null;"), "geri al doldur(onceki) ile, onceki sonra sıfırlanır");
  assert.ok(BAS.includes("onceki=anlik();var an=doldur(b,true),n=aiSay();AR.ayrintiOzet(sm,n,EN);if(puIst){puIst.sifirla();puIst.kok.hidden=false}gelOk("), "AX15 (A 3.2): Ayrıntılar kendiliğinden açılmaz, özet AI doldurdu (n alan)");
});

/* ---------- 4) plan gövdesi ---------- */
const GOVDE_I = BAS.indexOf("var pid=projeId(),govde=");
const GOVDE_SON = "if(yar){govde.tarz=S.TARZ_OTO;delete govde.kacin}";
const GOVDE = BAS.slice(GOVDE_I, BAS.indexOf(GOVDE_SON, GOVDE_I) + GOVDE_SON.length);
function govdeYap(GV, { yar, v, amacSec = false, tonSec = false, yn = null, amacV = "tanitim", tonV = "samimi", kitleV = " Kitle " }) {
  const ctx = {
    projeId: () => "p1", k: "Konu", kitle: { value: kitleV }, amac: { value: amacV }, ton: { value: tonV }, rak: { value: "" },
    v, S: { TARZ_OTO: "oto" }, sonTarzlar: () => ["neon", "pop"], ak: { oku: () => yn }, w: {}, planTohum: 7, yar, amacSec, tonSec,
  };
  vm.createContext(ctx);
  vm.runInContext(GV, ctx);
  return JSON.stringify(vm.runInContext("govde", ctx));
}
const VLER = [
  { sure: 30, oran: "9:16", dil: "tr", tarz: "oto", palet: "smc-amber" },
  { sure: 45, oran: "4:5", dil: "en", tarz: "neon", palet: "marka", renkler: ["#112233", "#445566"] },
  { sure: 15, oran: "16:9", dil: "tr", tarz: "kinetik", palet: "gece" },
  { sure: 60, oran: "1:1", dil: "en", tarz: "oto", palet: "marka", renkler: ["#000000"] },
];

test("F11d-5 plan gövdesi: yaratıcıda tarz oto ve kacin yok; palet/renkler kalır", () => {
  assert.ok(GOVDE_I > 0 && GOVDE.endsWith(GOVDE_SON));
  for (const v of VLER) {
    const g = JSON.parse(govdeYap(GOVDE, { yar: true, v }));
    assert.equal(g.kip, "yaratici");
    assert.equal(g.tarz, "oto", "yaratıcı şablonsuz");
    assert.ok(!("kacin" in g), "kacin yok");
    assert.equal(g.palet, v.palet, "palet tercihi kalır");
    if (v.palet === "marka") assert.deepEqual(g.renkler, v.renkler);
  }
});

// 86f9b36e (F11d-4) aivideo.js gövde kurucusunun sabit kopyası: yeni koddan türetilmez, gövdeyi etkileyen başka bir değişikliği de yakalar
const ESKI_GOVDE = "var pid=projeId(),govde={mod:'plan',proje_id:pid,konu:k,kitle:kitle.value.trim(),amac:amac.value,ton:ton.value,kaynakli_rakam:rak.value.trim(),\n      sure:v.sure,oran:v.oran==='4:5'?'9:16':v.oran,dil:v.dil,tarz:v.tarz,palet:v.palet};\n    if(v.palet==='marka')govde.renkler=v.renkler;if(v.tarz===S.TARZ_OTO)govde.kacin=sonTarzlar();\n    var yn=ak.oku();if(yn)govde.yonetim=yn;var KM=w.SmcAvKompozitor;if(planTohum==null&&KM)planTohum=KM.yeniTohum();if(planTohum!=null)govde.tohum=planTohum;if(yar)govde.kip='yaratici';if(yar&&!amacSec)delete govde.amac;if(yar&&!tonSec)delete govde.ton;";

test("F11d-5 plan gövdesi: standart gövde birebir (86f9b36e sabit kopyasıyla aynı JSON; fark yalnız F11d-5 eki)", () => {
  const ESKI = ESKI_GOVDE;
  assert.ok(GOVDE.startsWith(ESKI), "yeni gövde kurucusu eskinin aynısı + yalnız ek");
  assert.match(GOVDE.slice(ESKI.length), /^\/\* F11d-5:[^*]*\*\/if\(yar\)\{govde\.tarz=S\.TARZ_OTO;delete govde\.kacin\}$/, "ek yalnız yaratıcı satırı");
  for (const v of VLER) for (const yn of [null, { tempo: "hizli" }]) {
    const yeni = govdeYap(GOVDE, { yar: false, v, yn }), eski = govdeYap(ESKI, { yar: false, v, yn });
    assert.equal(yeni, eski, "standart gövde bayt bayt aynı");
    const g = JSON.parse(yeni);
    assert.equal(g.tarz, v.tarz);
    assert.equal("kacin" in g, v.tarz === "oto", "standartta kacin yalnız oto");
    assert.ok(!("kip" in g));
  }
  assert.ok(JS.includes("if(v.tarz===S.TARZ_OTO)govde.kacin=sonTarzlar();"), "standart satır dokunulmadı");
});

/* ---------- F12-1: İstemi geliştir sonrası amaç/ton/kitle ---------- */
const BRIF12 = { konu: "Kafe sadakat kartı", kitle: "Kafe sahipleri", amac: "egitim", ton: "resmi", tarz: "neon" };
const ONCEKI12 = "onceki={konu:'eski',kitle:kitle.value,amac:amac.value,ton:ton.value,tarz:o.tarz.value,amacSec:amacSec,tonSec:tonSec};";

test("F12-1 (a) yaratıcıda İstemi geliştir sonrası plan gövdesinde amac ve ton var; geliştirmeden önce yok", () => {
  const yr = doldurKur(true);
  const once = JSON.parse(govdeYap(GOVDE, { yar: true, v: VLER[0], amacSec: yr.amacSec, tonSec: yr.tonSec }));
  assert.ok(!("amac" in once) && !("ton" in once), "seçilmemiş amaç/ton yaratıcıda gitmez (F11d §4c)");
  vm.runInContext(ONCEKI12 + "doldur(" + JSON.stringify(BRIF12) + ",true)", yr);
  assert.equal(yr.amacSec, true, "sunucu brifi amaç seçilmiş");
  assert.equal(yr.tonSec, true, "sunucu brifi ton seçilmiş");
  assert.equal(yr.amac.value, "egitim");
  assert.equal(yr.ton.value, "resmi");
  for (const v of VLER) {
    const g = JSON.parse(govdeYap(GOVDE, { yar: true, v, amacSec: yr.amacSec, tonSec: yr.tonSec, amacV: yr.amac.value, tonV: yr.ton.value }));
    assert.equal(g.amac, "egitim", "amaç gövdede");
    assert.equal(g.ton, "resmi", "ton gövdede");
    assert.equal(g.kip, "yaratici");
  }
});

test("F12-1 (b) İstemi geliştir elle yazılmış kitleyi ezmez; kitle yalnız boşsa dolar", () => {
  for (const yaratici of [true, false]) {
    const el = doldurKur(yaratici);
    el.kitle.value = "Elle yazılmış kitle";
    vm.runInContext(ONCEKI12 + "doldur(" + JSON.stringify(BRIF12) + ",true)", el);
    assert.equal(el.kitle.value, "Elle yazılmış kitle", "elle kitle korunur");
    assert.equal(el.konu.value, BRIF12.konu, "konu yine dolar");
    const bos = doldurKur(yaratici);
    vm.runInContext(ONCEKI12 + "doldur(" + JSON.stringify(BRIF12) + ",true)", bos);
    assert.equal(bos.kitle.value, "Kafe sahipleri", "boş kitle brifle dolar");
    const bosluk = doldurKur(yaratici);
    bosluk.kitle.value = "   ";
    vm.runInContext("doldur(" + JSON.stringify(BRIF12) + ",true)", bosluk);
    assert.equal(bosluk.kitle.value, "Kafe sahipleri", "yalnız boşluk = boş");
    // ikinci Geliştir: önceki Geliştir'in yazdığı (dokunulmamış) kitle yeni brifle güncellenir; kullanıcı değiştirdiyse korunur
    vm.runInContext("doldur(" + JSON.stringify({ ...BRIF12, kitle: "Restoran zincirleri" }) + ",true)", bos);
    assert.equal(bos.kitle.value, "Restoran zincirleri", "Geliştir'in kitlesi bayat kalmaz");
    bos.kitle.value = "Kendi kitlem";
    vm.runInContext("doldur(" + JSON.stringify({ ...BRIF12, kitle: "Otel sahipleri" }) + ",true)", bos);
    assert.equal(bos.kitle.value, "Kendi kitlem", "Geliştir sonrası elle değiştirilen kitle korunur");
  }
});

test("F12-1 (c) Geri al eski değerleri ve amacSec/tonSec bayraklarını aynen geri getirir", () => {
  const yr = doldurKur(true);
  yr.kitle.value = "";
  vm.runInContext(ONCEKI12 + "doldur(" + JSON.stringify(BRIF12) + ",true)", yr);
  assert.deepEqual([yr.amacSec, yr.tonSec, yr.kitle.value], [true, true, "Kafe sahipleri"]);
  vm.runInContext("doldur(onceki)", yr);
  assert.deepEqual([yr.amacSec, yr.tonSec, yr.amac.value, yr.ton.value, yr.kitle.value, yr.konu.value], [false, false, "tanitim", "samimi", "", "eski"],
    "Geri al: seçilmemiş bayraklar, eski amaç/ton ve boş kitle geri gelir");
  const g = JSON.parse(govdeYap(GOVDE, { yar: true, v: VLER[0], amacSec: yr.amacSec, tonSec: yr.tonSec }));
  assert.ok(!("amac" in g) && !("ton" in g), "Geri al sonrası yaratıcı gövdede amaç/ton yine yok");
  // Geri al kitleSv'yi de geri getirir: geri alınan durumda boş kitle sonraki Geliştir'de dolar, elle yazılan korunur
  const z = doldurKur(true);
  vm.runInContext("onceki={konu:'eski',kitle:kitle.value,amac:amac.value,ton:ton.value,tarz:o.tarz.value,amacSec:amacSec,tonSec:tonSec,kitleSv:kitleSv};doldur(" + JSON.stringify(BRIF12) + ",true)", z);
  assert.equal(z.kitleSv, "Kafe sahipleri");
  vm.runInContext("doldur(onceki)", z);
  assert.deepEqual([z.kitle.value, z.kitleSv], ["", null], "Geri al: kitle ve kitleSv önceki hâlinde");
  const sec = doldurKur(true);                                 // kullanıcı önceden yalnız amacı seçmişti
  sec.amacSec = true; sec.amac.value = "egitim";
  vm.runInContext(ONCEKI12 + "doldur(" + JSON.stringify({ ...BRIF12, amac: "tanitim", ton: "samimi" }) + ",true)", sec);
  vm.runInContext("doldur(onceki)", sec);
  assert.deepEqual([sec.amacSec, sec.tonSec, sec.amac.value], [true, false, "egitim"], "önceki bayraklar birebir");
});

/* ---------- 5) son tarz listesi ---------- */
test("F11d-5 yaratıcı film sonTarzEkle çağırmaz (plan yolu + Benzerini yap)", () => {
  assert.ok(BAS.includes("if(!yar)sonTarzEkle(r.film.tarz);"), "plan yolu yalnız standartta");
  assert.equal((JS.match(/sonTarzEkle\(/g) || []).length, 2, "tanım + standart plan yolu");
  assert.doesNotMatch(kes(JS, "function bzAc("), /sonTarzEkle/, "Benzerini yap (hep yaratıcı) listeye yazmaz");
});

/* ---------- 6) düzenleyici ---------- */
test("F11d-5 düzenleyici: yaratıcı filmde Stil seçici yok; fTarz her kullanımda korumalı; müzik film.tarz okur", () => {
  const D = kes(JS, "function duzenleyici(");
  assert.ok(D.includes("var fTarz=AK.yaraticiMi(P.film)?null:AR.tarzSec({EN:EN,baslik:T('Stil','Style'),liste:secenek('tarz',S.TARZ),deger:P.film.tarz,"));
  const DIN = kes(D, "if(fTarz)fTarz.addEventListener('change',function(");
  const D2 = D.replace(DIN, "if(fTarz)fTarz.addEventListener('change',DINLEYICI)");   // dinleyici içi: fTarz zaten var
  assert.ok(DIN.includes("P.film.tarz=fTarz.value;"));
  const kul = [...D2.matchAll(/fTarz\./g)];
  assert.ok(kul.length >= 3);
  for (const m of kul) {
    const once = D2.slice(Math.max(0, m.index - 40), m.index);
    assert.match(once, /(if\(fTarz\)|fTarz&&|if\(fTarz&&fTarz\.kapat\))$/, "korumasız fTarz kullanımı: " + D2.slice(m.index - 30, m.index + 30));
  }
  assert.ok(D.includes("if(fTarz)gor.appendChild(fTarz);"));
  assert.ok(D.includes("if(fTarz)fTarz.value=P.film.tarz;"), "yenidenKur korumalı");
  assert.ok(JS.includes("tarz:function(){return P.film.tarz}"), "müzik seçici film.tarz okumayı sürdürür");
  assert.ok(JS.includes("palet:f.palet,tarz:f.tarz,sahne_sayisi:f.sahneler.length}"), "revize film_ozet.tarz değişmedi");
  const sahne = (tur) => (tur === "ozel" ? { tur, sure: 3, ozel: { teknik: "cv", yedek_tur: "madde" } } : { tur, sure: 3 });
  assert.equal(AK.yaraticiMi({ sahneler: [sahne("ozel"), sahne("ozel")] }), true, "yaratıcı film → fTarz null");
  assert.equal(AK.yaraticiMi({ sahneler: [sahne("baslik"), sahne("kapanis")] }), false, "standart film → Stil seçici var");
});
