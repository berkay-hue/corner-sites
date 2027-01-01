// tas2-otoblog: Otomatik blog sayfası "sahne önde" yerleşimi (TR + EN). node --test src/studyo-tas2-otoblog.test.mjs
// Korunan: id/name ve eylem envanteri (yalnız ekleme), EN eşliği, DOM = Tab sırası, iki ayrı kaydırma, sahne ve panelin aynı şeyi söylemesi,
// yazı metninin bir kez istenmesi, tek amber düğme, ortak dosyanın özeti, ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const TR = oku("blog-otomatik.html"), EN = oku("en/blog-autopilot.html"), BT = oku("blog.html"), BE = oku("en/blog.html");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const YZ = oku("assets/tasarim-yuzey.css"), TO = yorumsuz(oku("assets/tasarim-otoblog.css")), SB = yorumsuz(oku("assets/studyo-blog.css"));
const JS = oku("assets/cms.js");
const ikonsuz = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, "");
const sirali = (h, l, ad) => l.reduce((o, x) => { const i = h.indexOf(x, o + 1); assert.ok(i > o, ad + " sıra bozuk: " + x); return i; }, -1);
const genis = TO.slice(TO.indexOf("@media (min-width:1024px){"), TO.indexOf("@media (max-width:1023px){"));
const akis = TO.slice(TO.indexOf("@media (max-width:1023px){"), TO.indexOf("@media (forced-colors:active){"));
const govde = (ad) => { const i = JS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); return JS.slice(i, JS.indexOf("\n}", i) + 2); };

/* faz öncesi sayfadaki kimlikler ve cms.js'in ürettiği kancalar */
const ID = "cikis cms cms-govde cms-kaldir-evet dlg-cms-kaldir dlg-cms-kaldir-a dlg-cms-kaldir-b h-cms h-hata h-kapali h-yakinda hak hak-balon hak-k hak-yazi hata-kod hata-tekrar hesap-dugme hesap-menu icerik not pn-menu ray-g-calisma ray-g-marka ray-g-olustur ray-g-otomasyon st-fazla st-rail".split(" ");
const AD = "api-base ck-surum color-scheme description robots theme-color viewport".split(" ");
const DATA_EYLEM = "ayar devam diger duraklat hesap tekrar yaz".split(" ");
const EYLEM = "atla ayar devam duraklat duzenle ertele hesap instagram kaldir linkedin simdi tazele tekrar".split(" ");
const UC = ["/app/cms", "/app/cms/", "/app/cms/connect", "/app/cms/probe", "/app/cmsoauth/finish", "/app/cmsoauth/start", "/app/cmsposts/"];
const kume = (re) => [...new Set([...JS.matchAll(re)].map((m) => m[1]))].sort();

test("envanter: sayfadaki id ve name değerleri, cms.js'in eylemleri ve uçları aynen duruyor; TR ve EN aynı öğe ağacı", () => {
  for (const [h, dil] of [[TR, "tr"], [EN, "en"]]) {
    const id = [...ikonsuz(h).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(id).size, id.length, dil + " yinelenen id");
    assert.deepEqual(ID.filter((x) => !id.includes(x)), [], dil + " kalkan id");
    const ad = [...ikonsuz(h).matchAll(/\sname="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(AD.filter((x) => !ad.includes(x)), [], dil + " kalkan name");
    assert.equal((h.match(/<h1\b/g) || []).length, 1, dil + " tek h1");
    assert.match(h, /<main class="st-icerik bo-sayfa to" id="icerik"/, dil);
  }
  const iskelet = (h) => (h.slice(h.indexOf("<main"), h.indexOf("</main>")).match(/<\/?[a-z0-9]+/gi) || []).join("");
  assert.equal(iskelet(TR), iskelet(EN));
  const de = kume(/'data-eylem':'([^']+)'/g), ey = kume(/\beylem:'([^']+)'/g), uc = kume(/'(\/app\/[^']*)'/g);
  assert.deepEqual(DATA_EYLEM.filter((x) => !de.includes(x)), []);
  assert.deepEqual(EYLEM.filter((x) => !ey.includes(x)), []);
  assert.deepEqual(UC.filter((x) => !uc.includes(x)), []);
  assert.deepEqual(uc.filter((x) => !UC.includes(x)), [], "yeni sunucu ucu yok");
  for (const k of ["cms-kpi", "cms-site", "cms-yazi-liste", "cms-yazi", "cms-form", "cms-ayar", "cms-adimlar", "cms-kilit-alan"]) assert.ok(JS.includes(k), k);
});

test("yerleşim: sahne panelden önce eklenir (DOM = görünen = Tab sırası), css order yok; düzenlerin hepsi aynı iki kabı kullanır", () => {
  assert.match(govde("bolme"), /ekle\(g,K\.sahne,K\.panel\)/);
  assert.doesNotMatch(TO, /[;{]order:/);
  assert.ok((govde("ciz").match(/bolme\(g,/g) || []).length >= 3, "boş, dolu ve kilit");
  const y = govde("yerlestir");
  sirali(y, ["if(genis()){ekle(K.alt,K.yazilarB,K.yazilar);ekle(K.panel,K.bant)}", "else{ekle(K.panel,K.yazilarB,K.yazilar);K.sahne.insertBefore(K.bant,K.yuva)}"], "gönderilenler ve 'Şimdi bir yazı yaz'");
  assert.ok(y.includes("a.focus()"), "genişlik değişince odak kaybolmaz");
});

test("≥1024: belge kaymaz, sahne ve panel ayrı kayar, eylem bandı panelin dibinde; <1024: akış, yapışan satır yok", () => {
  assert.match(genis, /#icerik\.to\{[^}]*height:calc\(100dvh[^}]*overflow:hidden/);
  assert.match(genis, /#cms-govde\{[^}]*grid-template:minmax\(0,1fr\)\/minmax\(0,1fr\) var\(--ts-panel\)/);
  assert.match(genis, /:is\(\.to-sahne,\.to-panel\)\{[^}]*overflow:hidden auto/);
  assert.match(genis, /\.to-bant:not\(\[hidden\]\)\{position:sticky;bottom:0/);
  assert.match(genis, /scroll-padding-bottom:84px/, "odak bandın altında kalmaz");
  /* tas2-ek: yan menü satırları (.st-rail, ≥861 px kısa ekran) bu akış bloğunun parçası değil */
  assert.doesNotMatch(akis.replace(/^@media[^\n]*\.st-rail[^\n]*$/gm, ""), /sticky|fixed/);
  assert.match(akis, /\.to-serit-ey>\.btn\{min-height:44px\}/);
  assert.match(akis, /\.to-tamam\{[^}]*min-height:44px/);
  assert.match(TO, /\.to-bant \.btn\{width:100%;min-height:48px\}/);
});

test("css: her kural bu sayfaya bağlı; !important, ham renk, amber ve hareket yok; kalkan kurallar studyo-blog.css'te de yok", () => {
  assert.doesNotMatch(TO, /!important|#[0-9a-f]{3,8}\b(?=[;}\s,)])|var\(--(on-)?accent|transition|animation/i);
  for (const r of TO.replace(/@media[^{]*\{/g, "").match(/[^{}]+(?=\{)/g) || []) if (r.trim()) assert.match(r.trim(), /^(#icerik|html\S* body\[data-sayfa=blog-otomatik\] \.st-(rail|link))/, r.trim()); // tas2-ek: kısa ekranda ray taşması, yine yalnız bu sayfa
  assert.equal((TO.match(/box-shadow:0 14px/g) || []).length, 1, "tek gölgeli yüzey: kâğıt");
  for (const k of ["auto-fill,minmax(168px", ".bo-sayfa .cms-pl-izgara", ".bo-sayfa .cms-bos{", "repeat(3,minmax(0,1fr));column-gap:var(--s7)"]) assert.ok(!SB.includes(k), "kalktı: " + k);
  assert.ok(TO.includes("#icerik .to-kagit{border:1px solid CanvasText;box-shadow:none}") && TO.includes("[data-sahnede]{border-inline-start:3px solid Highlight}"));
});

/* sahneCiz: bağımlılıkları taklit edilerek çalıştırılır; şerit ya da boş sahneye ne söylendiği okunur */
function sahne(liste, secili) {
  const cikti = {};
  const c = { K: { kagit: {}, duzen: "site", sahneId: secili || null, sahneB: {} }, veri: { sites: [{ id: 1, label: "Örnek Kahve", auto_publish: 0, state: "aktif" }], posts: [] }, SIRA_MAX: 5,
    siraListe: () => liste, sahneIsaret() {}, siteBul: () => c.veri.sites[0], gorunenDurum: (p) => ({ kod: p.state === "hazir" ? "hazir" : "yaziliyor", ad: "Yazılıyor", zaman: "z" }), str: (x) => (x == null ? "" : String(x)), sitePlat: () => "",
    slotBaslik: (t) => "t" + t, siteBozuk: () => false, koru: (_k, f) => f(), kagitCiz: (p) => { cikti.kagit = p.id; }, L: (t) => t,
    seritCiz: (_p, ust, zaman) => { cikti.ust = ust; cikti.zaman = zaman; }, sahneBos: (o) => { cikti.bos = o ? o.t : null; } };
  vm.createContext(c); vm.runInContext(govde("sahneCiz") + ";sahneCiz()", c);
  return cikti;
}
const hazir = (id, t) => ({ p: { id, state: "hazir", title: "a" }, t }), planli = (t) => ({ p: null, t, s: {} }), yazilan = (id, t) => ({ p: { id, state: "uretiliyor" }, t });

test("sahne ve panel aynı şeyi söyler: panelde daha erken planlı gün varken sahne 'Sıradaki yazı' demez; hazır yazı yoksa en yakın gün yazılır", () => {
  assert.deepEqual(sahne([hazir(1, 10), planli(20)]), { ust: "Sıradaki yazı", zaman: "t10", kagit: 1 });
  assert.equal(sahne([hazir(1, 30), planli(20)]).ust, "Sıradaki hazır yazı", "ertelenen yazıdan önce planlı gün var");
  assert.equal(sahne([hazir(1, 10), hazir(2, 20)], "2").ust, "Seçtiğin yazı");
  assert.equal(sahne([hazir(1, 10)], "99").kagit, 1, "silinen ya da gönderilen yazı sahnede kalmaz");
  assert.equal(sahne([yazilan(3, 40), planli(20)]).bos, 20, "atlama sonrası en yakın gün");
  assert.equal(sahne([]).bos, null);
  assert.match(govde("siraCiz"), /koru\(K\.sira,siraCiz0\);sahneCiz\(\)/, "liste ve sahne birlikte çizilir");
});

test("yazı metni: aynı yazı bir kez istenir; düzenlenince yeniden; hata saklanmaz", async () => {
  const istek = []; let durum = 200;
  const c = { metinler: {}, metinSurum: {}, str: (x) => String(x ?? ""), yakinYol: (p, u) => "/app/cmsposts/" + p.id + "/" + u, cagir: (y, m) => { istek.push(m + " " + y); return Promise.resolve({ _s: durum }); } };
  vm.createContext(c); vm.runInContext(govde("metinAl"), c);
  const p = { id: 12, title: "a" };
  await c.metinAl(p); await c.metinAl({ ...p }); assert.deepEqual(istek, ["POST /app/cmsposts/12/view"]);
  c.metinSurum["12"] = 1; await c.metinAl(p); assert.equal(istek.length, 2);
  c.metinSurum["12"] = 2; durum = 0; await c.metinAl(p); durum = 200; await c.metinAl(p); assert.equal(istek.length, 4, "başarısız yanıttan sonra yeniden istenir");
});

test("iskelet her yanıtta kalkar; hata cümlesi ve Yeniden dene; hazır yazı yoksa kâğıt 'Örnek' etiketli; örnekte gerçek ad yok", () => {
  const k = govde("kagitCiz");
  sirali(k, ["metinAl(p).then(", "removeAttribute('aria-busy')", "removeChild(isk)", "if(j._s!==200)", "'Yeniden dene','Try again'"], "kâğıt");
  assert.ok(govde("sahneBos").includes("L('Örnek','Sample')") && JS.includes("L('Örnek hafta','Sample week')"));
  for (const x of [TR, EN, JS]) assert.ok(!/Örnek Marka|Sample Brand/.test(x));
  assert.ok(JS.includes("Örnek Kahve") && JS.includes("Sample Coffee"));
});

test("bayat bilgi kalmaz: elle Yenile metinleri sıfırlar, odak dönüşü sıfırlamaz; Düzenle'nin okuduğu metin kâğıda geçer; kapalı kartlar tazelenir", async () => {
  assert.match(govde("kontrolYenile"), /metinler=\{\};K\.kagitIm=null;/);
  assert.equal((JS.match(/metinler=\{\}/g) || []).length, 2, "tanım + elle Yenile; başka sıfırlama yok");
  assert.match(govde("durumTazele"), /kartTazeKapali\(\)/);
  assert.match(govde("kartTazeKapali"), /icinde\(k\)\|\|k\.querySelector\('\.cms-duzen:not\(\[hidden\]\)'\)\)return;/, "açık form ve odaklı kart korunur");
  const cizilen = [];
  const c = { metinler: {}, metinSurum: { 7: 2 }, K: { sahneId: "7", kagit: { isConnected: true }, kagitIm: "eski" }, str: (x) => String(x ?? ""), kagitCiz: (p) => cizilen.push(p.id) };
  vm.createContext(c); vm.runInContext(govde("metinKoy"), c);
  c.metinKoy({ id: 7, title: "a" }, { _s: 200 });
  assert.equal(c.metinler["7"].im, "a|2"); assert.equal((await c.metinler["7"].s)._s, 200); assert.deepEqual(cizilen, [7]); assert.equal(c.K.kagitIm, null);
  c.metinKoy({ id: 8, title: "b" }, { _s: 200 }); assert.deepEqual(cizilen, [7], "sahnede olmayan yazı kâğıdı değiştirmez");
});

test("şerit: dördüncü eylem doğrudan 'Atla'; <1024'te 'Şimdi bir yazı yaz' sonucu düğmenin altında, ≥1024'te yalnız kartta", () => {
  assert.ok(govde("seritCiz").includes("['atla',L('Atla','Skip')]"));
  assert.match(genis, /\.to-bant-not\{display:none\}/);
  assert.match(govde("bantNotu"), /aria-hidden/, "cümle kart notunda okunur, ikinci kez okunmaz");
  assert.match(govde("kartNotu"), /bantNotu\(\)/); assert.match(govde("bantCiz"), /bantNotu\(\)/);
  const nc = new Function("str", govde("notCumlesi") + "; return notCumlesi")((x) => String(x ?? ""));
  assert.equal(nc({ childNodes: [{ nodeName: "#text", textContent: "Hakkın bitti. " }, { nodeName: "A", textContent: "Planları gör" }] }), "Hakkın bitti.", "bağlantı düz metin olarak tekrarlanmaz");
});

test("kilit: çağrı kartı örnekten önce, üstüne binmez; örnek inert ve okunur", () => {
  assert.match(JS, /'aria-labelledby':'cms-kilit-b'\}\),k,on\)/);
  assert.match(govde("kilitOrnek"), /inert:''/);
  assert.match(TO, /\.cms-kilit-ornek\{opacity:1;filter:none\}/);
});

test("EN eşliği: sahne ve panel işlevlerinde Türkçe metin yalnız L(tr,en) içinde", () => {
  for (const ad of ["sahneCiz", "seritCiz", "kagitCiz", "sahneBos", "ornekYazi", "sahneIsaret", "bantCiz", "bantNotu", "ornekHafta", "kilitOrnek"]) {
    const g = yorumsuz(govde(ad)).replace(/L\('((?:[^'\\]|\\.)*)'(?:\+[a-z]+)?,\s*'((?:[^'\\]|\\.)*)'(?:\+[a-z]+)?\)/g, (_m, tr, en) => { assert.ok(en && !/[ğışİŞĞ]/.test(en), ad + " EN: " + en); return "L"; });
    assert.doesNotMatch(g, /'[^'\n]*[çğıöşüÇĞİÖŞÜ][^'\n]*'/, ad);
  }
});

test("sahnede yazı eylemleri nötr, yeni innerHTML ya da satır içi stil yok; 'Şimdi bir yazı yaz' çizgili kalır", () => {
  for (const ad of ["sahneCiz", "seritCiz", "kagitCiz", "sahneBos", "ornekYazi", "bantCiz", "bantNotu", "ornekHafta"]) assert.doesNotMatch(govde(ad), /innerHTML|\.style\b|btn-marka|btn-birincil|data-ck-birincil/, ad);
  const i = JS.indexOf("'data-eylem':'yaz'"); assert.ok(i > 0); assert.match(JS.slice(i - 200, i + 40), /btn-cizgi/);
});

test("?v ve kaynak: ortak tasarim-yuzey.css bayt bayt aynı; css sırası studyo-blog › yuzey › otoblog; Blog sayfası yeni dosyayı yüklemez", () => {
  assert.equal(createHash("sha1").update(YZ).digest("hex"), "51cf591f6c78babe8c442688f72f873762d9f7a6");
  for (const h of [TR, EN]) {
    sirali(h, ["/assets/cms.css?v=f24", "/assets/studyo-blog.css?v=f58", "/assets/tasarim-yuzey.css?v=f1", "/assets/tasarim-otoblog.css?v=f1"], "css");
    assert.equal(h.split("/assets/cms.js?v=f47").length, 2);
  }
  for (const h of [BT, BE]) { assert.ok(h.includes("/assets/studyo-blog.css?v=f58")); assert.ok(!h.includes("tasarim-otoblog")); }
});
