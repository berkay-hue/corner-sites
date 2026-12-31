// node --test src/studyo-dalga2c.test.mjs — 30.12 dalga2c: indirme menüsü, gönderim kilidi, slayt işareti.
// 1) gönderim sürerken alanlar kilitli, bitince/hatada/iptalde eski hâli, giden gövde aynı. 2) İndir menüsü altta yer yokken yukarı açılır.
// 3) indirme modülü yüklenirken İndir pasif; karusel notunda "PDF" yok. 4) şeritte seçilen slaytın kartı işaretli. 5) ölü .kr-aktar kuralları yok. 6) ?v.
// Sahte DOM ve sahte ağ (kurulumlar gk2ux10 ve gk2ux5'ten okunur); gerçek AI/yayın çağrısı yok. Taban denemesi: DALGA2C_KOK=<eski assets klasörü>
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url), oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const KOK = process.env.DALGA2C_KOK, js = (f) => (KOK ? readFileSync(KOK + "/" + f, "utf8") : oku("assets/" + f));
const YY = js("studyo-kurgu-yayin.js"), KE = js("studyo-kurgu-ek.js"), KU = js("studyo-kurgu.js"), KD = js("kurgu-degis.js"), KC = js("studyo-kurgu.css");
const fn = (S, ad) => { const i = S.indexOf("\nfunction " + ad + "(") + 1; assert.ok(i > 0, ad + " yok"); const e = S.indexOf("\n", i); return /[}]$/.test(S.slice(i, e)) && !/^ /.test(S.slice(e + 1, e + 2)) ? S.slice(i, e) : S.slice(i, S.indexOf("\n}", i) + 2); };
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const dilim = (p, a, b) => { const s = readFileSync(new URL(p, import.meta.url), "utf8"), i = s.indexOf(a), j = s.indexOf(b); assert.ok(i > 0 && j > i, p); return s.slice(i, j); };

const yKur = (ek) => new Function("vm", "YY", "TOK", "bekle", dilim("./studyo-gk2ux10.test.mjs", "/* ---------- sahte DOM", '/* ---------- 1) "Hızlı').replace("const ctx = { document: d,", "const ctx = { " + ek + "document: d,") + "\nreturn {E,kopruKur,kanal,secili,gonderD};")(vm, YY, "a".repeat(43), bekle);
const Y = yKur("");
const I = new Function("vm", "KE", "KD", "fn", "TR", "EN", dilim("./studyo-gk2ux5.test.mjs", "class E {", "/* ---------- 1) menü") + "\nreturn {E,kur,belge};")(vm, KE, KD, fn, (a) => a, (a, b) => b);

/* ---------- 1) gönderim kilidi ---------- */
const inertMi = (e) => { for (let x = e; x; x = x.parentNode) if (x.attrs && "inert" in x.attrs) return true; return false; };
const ALAN = ["INPUT", "SELECT", "TEXTAREA"];
const alanlar = (k) => k.hepsi().filter((e) => e.nodeType === 1 && ALAN.includes(e.tagName));
const resim = (k) => alanlar(k).map((e) => [e.tagName, e.type, e.value, !!e.checked, !!e.disabled, inertMi(e)]);
const mesgul = (k) => Y.gonderD(k).getAttribute("aria-busy") === "true";
/* /publish/media bırakılana kadar bekler */
function geciken(r) { let birak; const kapi = new Promise((c) => { birak = c; }), asil = r.ctx.fetch; r.ctx.fetch = (u, o) => (/\/publish\/media/.test(String(u)) ? kapi.then(() => asil(u, o)) : asil(u, o)); return birak; }
const bitene = async (k) => { for (let i = 0; i < 500 && mesgul(k); i++) await bekle(2); assert.ok(!mesgul(k), "iş bitti"); await bekle(10); };
const govde = (r) => r.istek.filter((x) => x.yontem === "POST" && x.yol === "/publish/jobs").map((x) => x.govde);

for (const vid of [false, true]) for (const dil of ["tr", "en"]) test("1a) gönderim sürerken kanal, saat ve açıklama kilitli; bitince açılır (" + (vid ? "Video" : "Görsel") + ", " + dil + ")", async () => {
  const r = Y.kopruKur({ dil, vid, medya: true, n: 3 }), k = r.kart, oto = vid ? "ig_reels" : "ig_carousel", birak = geciken(r); await Y.secili(k, [oto]);
  const cip = Y.kanal(k, oto); cip.focus(); assert.ok(resim(k).every((x) => !x[5]), "önkoşul: açık");
  Y.gonderD(k).click(); await bekle(20); assert.ok(mesgul(k), "önkoşul: iş sürüyor");
  for (const e of alanlar(k)) assert.ok(inertMi(e), e.tagName + " " + (e.type || "") + " " + (e.value || "") + " kilitli");
  assert.equal(r.d.activeElement, Y.gonderD(k), "odak Yayınla'da, düşmedi"); assert.ok(!inertMi(Y.gonderD(k)) && !Y.gonderD(k).disabled);
  assert.ok(!cip.disabled, "disabled'a dokunulmaz: iş onu okuyor");
  birak(); await bitene(k); assert.ok(alanlar(k).every((e) => !inertMi(e)), "bitince açık"); assert.equal(govde(r).length, 1);
});
test("1b) hata dönünce alanlar eski hâline gelir, seçim ve metin durur", async () => {
  const r = Y.kopruKur({ medya: true, n: 1, yayin500: true }), k = r.kart, birak = geciken(r); await Y.secili(k, ["ig_post"]); const once = resim(k);
  Y.gonderD(k).click(); await bekle(20); assert.ok(alanlar(k).every(inertMi)); birak(); await bitene(k);
  assert.match(k.querySelector(".kr-yy-cikti").textContent, /server_error/); assert.deepEqual(resim(k), once);
});
test("1c) Video: İptal gönderim boyunca basılabilir; iptalde alanlar eski hâline gelir", async () => {
  const r = Y.kopruKur({ vid: true, medya: true, kopru: (c) => { c.M.exportVideo = (_p, o) => new Promise((_c, red) => { const s = (o && o.signal) || c.st.iptal.signal; s.addEventListener("abort", () => red(Object.assign(new Error("aborted"), { name: "AbortError" }))); }); } }), k = r.kart;
  await Y.secili(k, ["ig_reels"]); const once = resim(k); Y.gonderD(k).click(); await bekle(20); assert.ok(alanlar(k).every(inertMi), "kilitli");
  const ip = k.querySelectorAll("button").find((b) => b.textContent === "İptal" && !b.hidden); assert.ok(ip, "İptal var"); assert.ok(!inertMi(ip)); assert.notEqual(ip.getAttribute("aria-disabled"), "true");
  ip.click(); await bitene(k); assert.deepEqual(resim(k), once); assert.deepEqual(govde(r), []);
});
test("1d) önceden kilitli olan alan iş bitince de kilitli kalır", async () => {
  const r = Y.kopruKur({ medya: true, n: 1 }), k = r.kart, birak = geciken(r); await Y.secili(k, ["ig_post"]);
  Y.gonderD(k).click(); await bekle(20); const kap = k.hepsi().filter((e) => e.nodeType === 1 && "inert" in e.attrs); assert.ok(kap.length >= 3); birak(); await bitene(k);
  const r2 = Y.kopruKur({ medya: true, n: 1 }), k2 = r2.kart, birak2 = geciken(r2); await Y.secili(k2, ["ig_post"]);
  const zf = k2.hepsi().find((e) => e.className === kap[1].className); zf.setAttribute("inert", ""); Y.gonderD(k2).click(); await bekle(20); birak2(); await bitene(k2);
  assert.deepEqual(k2.hepsi().filter((e) => e.nodeType === 1 && "inert" in e.attrs), [zf]);
});
test("1e) giden gövde: gecikmeli ve kilitli gönderim, gecikmesizle aynı", async () => {
  const kos = async (gec) => { const r = Y.kopruKur({ medya: true, n: 3 }), birak = gec ? geciken(r) : null; await Y.secili(r.kart, ["ig_carousel", "linkedin"]); Y.gonderD(r.kart).click(); await bekle(20); if (birak) birak(); await bitene(r.kart); return JSON.stringify(govde(r).map((g) => ({ ...g, rid: 0, run_at: 0 }))); }; /* rid rastgele, run_at şimdi */
  const a = await kos(false), b = await kos(true); assert.ok(a.length > 50); assert.equal(b, a);
});
test("1f) kilitli alan soluk ama okunur; forced-colors'ta soldurma yok, GrayText (Görsel/Video, AI Video, Editör)", () => {
  for (const [c, on] of [[KC, ".kr-yayin "], [js("aivideo.css"), ".av-yy-kart>.kr-yayin "], [js("editor.css"), ".ed-yy-kart>.kr-yayin "]]) {
    const a = on + ".kr-yy-form>[inert]"; const i = c.indexOf("\n" + a + "{opacity:.92}\n"), f = c.indexOf(a + "{opacity:1}" + a + "," + a + " :not(input:checked+label):not(input:checked+label *):not(#icerik #icerik){color:GrayText;border-color:GrayText}", i);
    assert.ok(i > 0 && f > i, on); assert.equal(c.split(a + "{opacity").length, 3, on + " tek soldurma"); assert.ok(c.slice(c.lastIndexOf("@media", f), f).startsWith("@media (forced-colors:active){"), on + " forced-colors içinde");
  }
});
/* stüdyo açıklaması (.kr-ack) formun dışında ve gönderim sürerken açık */
function ackKur(r) { const a = r.d.createElement("textarea"); a.className = "kr-ack"; r.d.body.cocuk[0].appendChild(a); return (v) => { a.value = v; a.dispatchEvent({ type: "input", bubbles: true, target: a }); }; }
const kartAck = (k) => k.hepsi().find((e) => e.nodeType === 1 && e.tagName === "TEXTAREA");
test("1g) gönderim sürerken stüdyo açıklaması değişirse kart giden metni gösterir, bitince yenisi gelir; gövdeye girmez", async () => {
  const r = Y.kopruKur({ medya: true, n: 1 }), k = r.kart, yaz = ackKur(r), birak = geciken(r); await Y.secili(k, ["ig_post"]); const ta = kartAck(k); yaz("İlk metin"); assert.equal(ta.value, "İlk metin", "önkoşul: eşitleniyor");
  Y.gonderD(k).click(); await bekle(20); yaz("İkinci"); yaz("Üçüncü"); assert.equal(ta.value, "İlk metin", "kilitliyken değişmez");
  birak(); await bitene(k); assert.equal(ta.value, "Üçüncü"); assert.equal(govde(r).length, 1); assert.ok(JSON.stringify(govde(r)).includes("İlk metin") && !JSON.stringify(govde(r)).includes("Üçüncü"));
});
test("1h) hatada ve \"Yayın kuyruğunda aç\" sonunda da bekleyen açıklama işlenir", async () => {
  const r = Y.kopruKur({ medya: true, n: 1, yayin500: true }), k = r.kart, yaz = ackKur(r), birak = geciken(r); await Y.secili(k, ["ig_post"]); yaz("Bir");
  Y.gonderD(k).click(); await bekle(20); yaz("İki"); assert.equal(kartAck(k).value, "Bir"); birak(); await bitene(k); assert.equal(kartAck(k).value, "İki"); assert.match(k.querySelector(".kr-yy-cikti").textContent, /server_error/);
  let red; const r2 = yKur("indexedDB: {}, ").kopruKur({ vid: true, medya: true, kopru: (c) => { c.ekKaydet = () => Promise.resolve("x"); c.M.exportVideo = () => new Promise((_c, x) => { red = x; }); } }), k2 = r2.kart, yaz2 = ackKur(r2); await Y.secili(k2, ["ig_reels"]); yaz2("Bir");
  const pb = k2.querySelectorAll("button").find((b) => /Yayın kuyruğunda aç/.test(b.textContent)); pb.click(); await bekle(20); assert.ok(alanlar(k2).every(inertMi), "önkoşul: kilitli"); yaz2("İki"); assert.equal(kartAck(k2).value, "Bir");
  r2.d.activeElement = r2.d.body; red(new Error("x")); await bekle(20); assert.ok(alanlar(k2).every((e) => !inertMi(e))); assert.equal(kartAck(k2).value, "İki"); assert.notEqual(r2.d.activeElement, r2.d.body, "odak boşta kalmaz");
});
test("1i) kilitli alana tıklanıp odak saran kaba düşerse: başarıda \"Kuyrukta gör\", hatada Yayınla; başka alandaki odak çalınmaz", async () => {
  for (const [yayin500, baska] of [[false, false], [true, false], [false, true], [true, true]]) {
    const r = Y.kopruKur({ medya: true, n: 1, yayin500 }), k = r.kart, birak = geciken(r); await Y.secili(k, ["ig_post"]); Y.gonderD(k).click(); await bekle(20);
    let hedef = r.d.body.cocuk[0]; if (baska) { hedef = r.d.createElement("input"); r.d.body.cocuk[0].appendChild(hedef); } hedef.focus();
    birak(); await bitene(k); const o = r.d.activeElement;
    if (baska) assert.equal(o, hedef); else if (yayin500) assert.equal(o, Y.gonderD(k)); else assert.equal(o.textContent, "Kuyrukta gör");
  }
});
test("1j) gönderim sürerken Oran değişirse formun ipuçları iş bitince yenilenir", () => {
  assert.match(YY, /oranEsitle=function\(\)\{if\(is\)\{bekOran=true;return\}/); assert.match(YY, /else\{gonderDurum\(\);bekleneniYaz\(\)\}\}/); assert.match(YY, /if\(o\)oranEsitle\(\)\}/);
  assert.equal(YY.split("is=false;").length - 1, YY.split(/is=false;(?:[gp]b\.removeAttribute\('aria-busy'\);)?pasifYap\(false\)/).length - 1, "her bitiş pasifYap(false)'tan geçer");
});

/* ---------- 2) menünün yönü ---------- */
function yon({ ust, vh = 800, cerez = 0, sekme = 0, brif = 0, acik = false }) {
  const sinif = new Set(["kr-indir-menu"]), p = { hidden: !acik, get offsetHeight() { return this.hidden ? 0 : 176; }, scrollIntoView: (o) => { p.kay = o; }, classList: { add: (x) => sinif.add(x), remove: (x) => sinif.delete(x) } };
  let sonra = null; const c = { setTimeout: (f) => { sonra = f; }, p, g: { getBoundingClientRect: () => ({ top: ust, bottom: ust + 44 }) }, window: { innerHeight: vh }, d: { documentElement: {}, querySelector: (s) => (s === ".st-sekme" && sekme ? { offsetHeight: sekme } : null) },
    getComputedStyle: () => ({ getPropertyValue: (a) => ({ "--cerez-h": cerez + "px", "--st-ust": "48px", "--brif-h": brif + "px" })[a] || "" }) };
  vm.runInNewContext(fn(KE, "menuYon") + "\nmenuYon(g,p);", c); assert.equal(p.hidden, !acik, "ölçüm paneli açık bırakmaz"); if (sonra) { sonra(); assert.equal(p.kay, undefined, "kapalı menü sayfayı kaydırmaz"); p.hidden = false; sonra(); }
  const y = sinif.has("kr-indir-menu--ust"); return p.kay ? [y, p.kay.block] : y;
}
test("2a) altta yer varsa aşağı, yoksa ve üstte varsa yukarı; çerez bandı ve sekme çubuğu düşülür", () => {
  assert.equal(yon({ ust: 300 }), false); assert.equal(yon({ ust: 626 }), true, "ölçülen kusur: 1280x800"); assert.equal(yon({ ust: 560, vh: 720 }), true);
  assert.equal(yon({ ust: 500, vh: 740 }), false); assert.equal(yon({ ust: 500, vh: 740, cerez: 60 }), true); assert.equal(yon({ ust: 500, vh: 740, sekme: 56 }), true);
  assert.deepEqual(yon({ ust: 150, vh: 360 }), [false, "nearest"], "iki yön de dar: geniş yön + sayfa menüye kayar"); assert.deepEqual(yon({ ust: 230, vh: 440, brif: 40 }), [false, "nearest"], "yapışkan brif çubuğu üstten düşülür");
  assert.deepEqual(yon({ ust: 200, vh: 340 }), [true, "nearest"], "üst daha geniş");
});
test("2b) yalnız Görsel'de, panel açılmadan önce; satır sırası aynı", () => {
  const s = fn(KE, "indirKur"); assert.match(s, /if\(!VID\)ok\.addEventListener\('click',function\(\)\{menuYon\(g,p\)\}\);/);
  assert.deepEqual(I.kur().oge().map((x) => x.attrs["data-indir"]), ["pdf", "hepsi", "tek"]);
  assert.ok(KC.includes("body[data-studyo=gorsel] .kr-indir-menu--ust{top:auto;bottom:"));
});

/* ---------- 3) hazırlanırken İndir pasif ---------- */
function tembelKur(o, gelir) {
  let coz, red; const c = { LZ: {}, LZB: {}, MV: { "kurgu-degis.js": "f1" }, ctx: o.ctx, Error, hata: [], cagri: [] };
  const p = new Promise((a, b) => { coz = a; red = b; });
  c.window = { ckModulAl: () => p, ckModul: { "kurgu-degis": { kur: () => ({ pdfAktar: () => c.cagri.push("pdf") }) } }, ckModulHata: (_k, y) => c.hata.push(y) };
  vm.runInNewContext(["tembel", "tembelBitti"].map((a) => fn(KU, a)).join("\n"), c);
  return { c, bitir: async () => { if (gelir) coz(); else red(new Error("ağ")); await bekle(5); } };
}
const kilitli = (o) => [o.R.indirB, ...o.oge()].map((b) => b.getAttribute("aria-disabled") === "true");
for (const gelir of [true, false]) test("3a) modül yüklenirken İndir ve menü satırları pasif; " + (gelir ? "gelince açılır ve iş başlar" : "gelmezse açılır, yeniden dene yolu var"), async () => {
  const o = I.kur(), t = tembelKur(o, gelir), kap = { querySelector: () => null };
  t.c.tembel("kurgu-degis.js", kap, (m) => m.pdfAktar(), o.api.hazirlik);
  assert.ok(kilitli(o).every(Boolean), "yüklenirken pasif"); assert.equal(o.R.indirB.getAttribute("aria-busy"), "true");
  assert.match(fn(KE, "hazirlik"), /T\('İndirme hazırlanıyor\.','Preparing the download\.'\)/); assert.doesNotMatch(fn(KE, "hazirlik"), /MESGUL_/);
  await t.bitir(); assert.ok(kilitli(o).every((x) => !x), "açıldı"); assert.equal(o.R.indirB.getAttribute("aria-busy"), null);
  assert.deepEqual(t.c.cagri, gelir ? ["pdf"] : []); assert.equal(t.c.hata.length, gelir ? 0 : 1);
});
test("3b) araya giren işin kilidini açmaz; yalnız kendi pasif yaptığını açar", () => {
  const o = I.kur(), b = o.oge()[1]; b.setAttribute("aria-disabled", "true"); o.api.hazirlik(true); o.api.hazirlik(false); assert.deepEqual(kilitli(o), [false, false, true, false]);
  b.removeAttribute("aria-disabled"); o.api.hazirlik(true); o.st.mesgul = true; o.api.hazirlik(false); assert.ok(kilitli(o).every(Boolean));
  assert.match(KU, /ctx\.aktar=function\(fn\)\{.*m\[fn\]\(\)\},KE\.hazirlik\)\};/);
});
test("3c) Görsel'de alttaki ölçü satırı yok (dalga3c: ölçü önizlemenin üstünde, biçim düğmenin rozetinde)", () => {
  const s = fn(KU, "aktarBilgiYaz"), yaz = (tek) => { const c = { VID: false, st: { tek, t: { aspect: "4:5" } }, M: { aspects: { "4:5": [1080, 1350] } }, R: { aktarBilgi: { textContent: "" } }, KE: {}, T: (a) => a, tekMi: () => tek }; vm.runInNewContext(s + "\naktarBilgiYaz();", c); return c.R.aktarBilgi.textContent; };
  assert.equal(yaz(false), ""); assert.equal(yaz(true), "");
});

/* ---------- 4) seçilen slaytın kartı ---------- */
function isaret({ tek = false, vid = false, uzun = false, slayt = 0 } = {}) {
  const kart = [0, 1, 2].map(() => ({ a: {}, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } }));
  const c = { VID: vid, katli: () => uzun, sahneNo: (t) => t, st: { tek, slayt, oynat: { time: slayt } }, R: { liste: { querySelectorAll: (s) => (s === ".kr-sahne-o" ? kart : []) } } }; vm.createContext(c); vm.runInContext(fn(KU, "kartIsaret"), c);
  return { git: (i) => { c.st.slayt = i; c.st.oynat.time = i; c.kartIsaret(); return kart.map((k) => k.a["aria-current"] || null); } };
}
test("4) ekrandaki slaytın kartı tek başına aria-current; tek görselde ve kısa Video listesinde yok, uzun Video listesinde var (dalga3f); çizgi amber değil", () => {
  const o = isaret(); assert.deepEqual(o.git(0), ["true", null, null]); assert.deepEqual(o.git(2), [null, null, "true"]);
  assert.deepEqual(isaret({ tek: true }).git(0), [null, null, null]); assert.deepEqual(isaret({ vid: true }).git(1), [null, null, null]); assert.deepEqual(isaret({ vid: true, uzun: true }).git(1), [null, "true", null]);
  assert.ok(fn(KU, "slaytCiz").includes("kartIsaret()")); assert.ok(fn(KU, "listeKur").includes("kartIsaret()"));
  assert.ok(KC.includes(':is(body[data-studyo=gorsel],.kr-katli) .kr-sahne-o[aria-current="true"]{border-color:var(--ink)}')); assert.ok(KC.includes('.kr-sahne-o[aria-current="true"]{border-color:Highlight}'));
});

/* ---------- 5) ölü kurallar ---------- */
test("5) .kr-aktar, -h ve -d kuralları yok ve bu sınıfları basan kod yok; kullanılan komşular duruyor", () => {
  const css = KC.replace(/\/\*[\s\S]*?\*\//g, ""); assert.ok(!/\.kr-aktar(-h|-d|-ana)?(?![\w-])/.test(css), "ölü kural");
  for (const s of [KU, KE, KD, YY]) assert.ok(!/['" ]kr-aktar(-h|-d)?['" ]/.test(s.replace(/\/\*[\s\S]*?\*\//g, "")));
  for (const k of [".kr-aktar-durum", ".kr-aktar-not", ".kr-aktar-hata", ".kr-aktar-bilgi"]) assert.ok(css.includes(k), k);
});

/* ---------- 6) sürüm ---------- */
test("6) ?v: yükleyen her sayfada yeni sürüm (TR + EN)", () => {
  const say = (l, s) => { for (const p of l) assert.ok(oku(p).includes("/assets/" + s), p + " " + s); };
  const GV = ["video.html", "gorsel.html", "en/video.html", "en/visual.html"];
  for (const s of ["studyo-kurgu.js?v=f107", "studyo-kurgu-ek.js?v=f54", "studyo-kurgu.css?v=f44", "studyo-kurgu-yayin.js?v=f55"]) say(GV, s);
  say(["ai-video.html", "en/ai-video.html"], "aivideo.css?v=f73"); say(["editor.html", "en/editor.html"], "editor.css?v=f31"); say(["ai-video.html", "en/ai-video.html", "editor.html", "en/editor.html"], "studyo-kurgu-yayin.js?v=f55");
});
