// kv2ux6 · Video sahne kartı (studyo-kurgu.js + studyo-kurgu.css, YALNIZ istemci): odaktaki kartta tek canlı küçük resim, "Vurgula" düğmesi,
// "Medya ekle" / "Değiştir" adları, nötr "Alakasız mı?" notu, tek satır künye, kart iç boşluğu. Görsel aynı kodu paylaşır ve değişmez.
// İşlevler gerçek kaynaktan alınır, küçük sahte DOM ile vm'de çalışır. Ağ/AI yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js"), KC = oku("assets/studyo-kurgu.css"), MO = oku("assets/studyo-motor.js");
const islev = (ad) => { const a = KU.indexOf("function " + ad + "("); assert.ok(a >= 0, ad); const s = KU.indexOf("\n", a), ilk = KU.slice(a, s); return ilk.endsWith("}") ? ilk : KU.slice(a, KU.indexOf("\n}", a) + 2); };
const kural = (sec) => { const a = KC.indexOf("\n" + sec + "{"); assert.ok(a >= 0, "kural yok: " + sec); return KC.slice(a + sec.length + 2, KC.indexOf("}", a)); };
const VB = "body[data-studyo=video] ";

/* ---------- sahte DOM ---------- */
class E {
  constructor(tag, cls, metin) { this.tagName = String(tag).toUpperCase(); this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.dinle = {}; this.parentNode = null; this._t = metin == null ? "" : String(metin); this.value = ""; this.selectionStart = 0; this.selectionEnd = 0; this.maxLength = 160; this.y = 0; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return !!x.kok; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, contains: (k) => e.sinifVar(k) }; }
  insertBefore(c, r) { if (c.parentNode) c.remove(); c.parentNode = this; const i = r ? this.cocuk.indexOf(r) : -1; this.cocuk.splice(i < 0 ? this.cocuk.length : i, 0, c); return c; }
  appendChild(c) { return this.insertBefore(c, null); }
  remove() { if (this.parentNode) this.parentNode.cocuk = this.parentNode.cocuk.filter((x) => x !== this); this.parentNode = null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { (this.dinle[ev.type] || []).forEach((f) => f(ev)); return true; }
  click() { this.dispatchEvent({ type: "click", target: this }); }
  focus() { this.odak = (this.odak || 0) + 1; }
  getBoundingClientRect() { return { top: this.y }; }
  setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }
  setRangeText(m, a, b) { this.value = this.value.slice(0, a) + m + this.value.slice(b); }
  getContext() { return { tuval: this }; }
  closest() { return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  esles(sel) { return sel.split(".").filter(Boolean).length ? sel.startsWith("[") ? this.attrs["data-i"] === /"(.*)"/.exec(sel)[1] : sel.split(".").filter(Boolean).every((k) => this.sinifVar(k)) : false; }
  querySelectorAll(s) { const l = s.split(",").map((x) => x.trim()); return this.hepsi().filter((e) => l.some((x) => e.esles(x))); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const el = (t, c, m) => new E(t, c, m);
const dugme = (cls, ikon, metin, ad) => { const b = el("button", "btn " + cls); if (ikon) b.attrs["data-ikon"] = ikon; if (metin) b.appendChild(el("span", null, metin)); if (ad) b.setAttribute("aria-label", ad); return b; };

/* ---------- 1) canlı küçük resim ---------- */
function kur({ VID = true, n = 3 } = {}) {
  const kok = el("body"); kok.kok = true;
  const c = { VID, el, R: {}, cizim: [], boy: [], kaydir: [], Math, window: { scrollBy: (o) => c.kaydir.push(o) },
    M: { aspects: { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] }, drawSlide: (ctx, p, i) => c.cizim.push([ctx.tuval, i]) },
    proje: () => ({}), boyut: (cv, a, w) => c.boy.push([a, w]), st: { t: { aspect: "9:16" }, sahneler: Array.from({ length: n }, (_, i) => ({ text: "s" + i })) } };
  c.ciz = () => { c.R.liste.textContent = ""; c.st.sahneler.forEach((s, i) => { const li = el("li", "kr-sahne-o"); li.setAttribute("data-i", i); const k = el("div", "kr-so-medya"); k.appendChild(el("span", "kr-medya-renk")); li.appendChild(k); c.R.liste.appendChild(li); }); };
  c.R.liste = kok.appendChild(el("ol")); c.ciz();
  vm.runInNewContext(["canliAc", "canliTak", "canliCiz"].map(islev).join("\n"), c);
  c.tuvaller = () => c.R.liste.hepsi().filter((e) => e.tagName === "CANVAS");
  c.etkin = () => c.R.liste.cocuk.filter((l) => l.sinifVar("kr-etkin")).map((l) => +l.attrs["data-i"]);
  return c;
}
test("1a) odak kartı değişince tek tuval yeni karta geçer, karenin önüne girer; dekoratif (aria-hidden)", () => {
  const c = kur();
  assert.equal(c.tuvaller().length, 0, "odak yokken tuval yok");
  for (const i of [0, 2, 1]) {
    c.canliAc(i, el("textarea"));
    assert.equal(c.tuvaller().length, 1); assert.deepEqual(c.etkin(), [i]);
    const k = c.R.liste.cocuk[i].cocuk[0];
    assert.equal(k.cocuk[0].tagName, "CANVAS"); assert.ok(k.sinifVar("kr-canli-var")); assert.equal(k.cocuk[0].attrs["aria-hidden"], "true");
    assert.equal(c.cizim.at(-1)[1], i, "M.drawSlide o sahneyle");
    assert.equal(c.R.liste.querySelectorAll(".kr-canli-var").length, 1);
  }
  const say = c.cizim.length; c.canliAc(1, el("textarea")); assert.equal(c.cizim.length, say, "aynı kartta yeniden takılmaz");
});
test("1b) tuval sahne nesnesini izler: taşımada doğru kartta kalır, silinince kalkar", () => {
  const c = kur(); c.canliAc(0, el("textarea"));
  const s = c.st.sahneler; s.splice(1, 0, s.shift()); c.ciz(); c.canliTak();
  assert.deepEqual(c.etkin(), [1]); assert.equal(c.tuvaller().length, 1); assert.equal(c.cizim.at(-1)[1], 1);
  s.splice(1, 1); c.ciz(); c.canliTak();
  assert.deepEqual(c.etkin(), []); assert.equal(c.tuvaller().length, 0); assert.equal(c.R.canliS, null);
});
test("1c) uzun kenar her oranda 92 px; kart boyu değişince tıklanan alan yerinde kalır", () => {
  const c = kur();
  for (const [a, w] of [["9:16", 51.75], ["1:1", 92], ["16:9", 92]]) { c.st.t.aspect = a; c.R.canliS = null; c.canliAc(0, el("textarea")); assert.deepEqual(c.boy.at(-1), [a, w]); }
  const alan = el("textarea"); let k = 0; alan.getBoundingClientRect = () => ({ top: k++ ? 340 : 400 });
  c.canliAc(1, alan); assert.equal(c.kaydir.length, 1); assert.equal(c.kaydir[0].top, -60); assert.equal(c.kaydir[0].behavior, "instant");
});
test("1d) yazarken guncelle içinde, film şeridinin beklemesinden önce çizilir; liste ve satır yenilenince yeniden takılır; Görsel'de hiç yok", () => {
  assert.ok(islev("guncelle").includes("daireYaz();canliCiz();ozetYaz();kucuklerZamanla();"));
  assert.ok(islev("kucukler").includes("canliCiz();"));
  assert.ok(islev("listeKur").includes("koruCiz(R.liste,listeCiz);canliTak()"));
  assert.ok(islev("gorselYenile").includes("if(R.canliS===sx)canliTak();"));
  assert.ok(islev("listeCiz").includes("if(e.target.tagName==='BUTTON'||e.target.tagName==='A')return;\n      canliAc(i,e.target);"));
  const c = kur({ VID: false }); c.canliAc(0, el("textarea")); c.canliTak(); c.canliCiz();
  assert.equal(c.tuvaller().length, 0); assert.deepEqual(c.etkin(), []); assert.deepEqual(c.cizim, []);
});

/* ---------- 2) Vurgula ---------- */
const V = {}; vm.runInNewContext(islev("vurguHesap"), V);
const uygula = (v, b, s = b) => { const h = V.vurguHesap(v, b, s); return h && v.slice(0, h.bas) + h.ic + v.slice(h.son); };
test("2a) vurguHesap: seçim, imleçteki kelime, noktalama ve boşluk dışarıda; vurgulu bölümde kaldırır; kelime yoksa null", () => {
  for (const [v, b, s, x] of [
    ["Satış iki kat", 6, 9, "Satış *iki* kat"], ["Satış iki kat", 7, 7, "Satış *iki* kat"], ["Satış iki kat", 0, 9, "*Satış iki* kat"],
    ["Hazır mısın?", 8, 8, "Hazır *mısın*?"], [" iki kat ", 0, 9, " *iki kat* "],
    ["Satış *iki* kat", 7, 10, "Satış iki kat"], ["Satış *iki* kat", 8, 8, "Satış iki kat"], ["Satış *iki* kat", 6, 11, "Satış iki kat"],
    ["*Satış* iki kat", 8, 11, "*Satış* *iki* kat"],
    ["", 0, 0, null], ["   ", 1, 1, null], ["?!", 0, 2, null]]) assert.equal(uygula(v, b, s), x, JSON.stringify([v, b, s]));
});
test("2a-2) imleç yıldızın dış kenarındayken de vurgu tanınır; vurgunun yanındaki kelimeye karışmaz", () => {
  for (const [v, b, x] of [["Kargo *baştan*", 14, "Kargo baştan"], ["Kargo *baştan* göster", 6, "Kargo baştan göster"], ["Bu listeyi *kaydet*", 19, "Bu listeyi kaydet"], ["*Satış* iki", 0, "Satış iki"],
    ["*Satış* iki", 8, "*Satış* *iki*"], ["Satış *iki*", 5, "*Satış* *iki*"]]) assert.equal(uygula(v, b), x, JSON.stringify([v, b]));
  const y = vurgu({ deger: "Bu listeyi *kaydet*", b: 19, s: 19 }); y.ta.dispatchEvent({ type: "keyup" }); assert.equal(y.b.attrs["aria-pressed"], "true");
  y.b.click(); assert.equal(y.ta.value, "Bu listeyi kaydet"); assert.deepEqual(y.duy, ["“kaydet” vurgusu kaldırıldı."]);
});
test("2a-3) vurgunun dışına taşan seçim tek vurgu olur (içindeki yıldızlar temizlenir); yalnız tek vurgunun içindeki seçim kaldırır", () => {
  for (const [v, b, s, x] of [["Bir *iki* üç *dört* beş", 0, 23, "*Bir iki üç dört beş*"], ["Bir *iki* üç dört", 0, 17, "*Bir iki üç dört*"], ["Bir *iki* üç *dört*", 4, 19, "Bir *iki üç dört*"],
    ["Bir *iki üç* dört beş", 9, 17, "Bir *iki üç dört* beş"], ["Bir iki *üç dört* beş", 4, 11, "Bir *iki üç dört* beş"], ["Bir *iki* üç", 3, 10, "Bir iki üç"], ["Bir *iki üç* dört", 5, 8, "Bir iki üç dört"],
    ["Bir *iki* üç 5* dört", 0, 12, "*Bir iki üç* 5 dört"]]) {
    const r = uygula(v, b, s); assert.equal(r, x, JSON.stringify([v, b, s])); assert.equal(r.split("*").length % 2, 1, "yıldız sayısı çift");
  }
  const y = vurgu({ deger: "Bir *iki* üç *dört* beş", b: 0, s: 23 }); y.b.click(); assert.equal(y.b.attrs["aria-pressed"], "true"); y.b.click(); assert.equal(y.ta.value, "Bir iki üç dört beş");
});
test("2b) eşi olmayan yıldız yeni vurguyu boşa düşürmez (motor tek sayıda yıldızı saymaz)", () => {
  assert.match(MO, /tokenize/);
  for (const [v, b, s, x] of [["5* otel tatili", 3, 7, "5 *otel* tatili"], ["otel 5* tatili", 0, 4, "*otel* 5 tatili"]]) {
    assert.equal(uygula(v, b, s), x); assert.equal(x.split("*").length % 2, 1, "yıldız sayısı çift");
  }
});
function vurgu({ en = false, deger = "Satış iki kat", b = 6, s = 9, max = 160 } = {}) {
  const duy = [], ta = el("textarea"); ta.value = deger; ta.maxLength = max; ta.setSelectionRange(b, s);
  const c = { el, dugme, T: (t, e) => (en ? e : t), tekil: (i) => (en ? "Scene " : "Sahne ") + (i + 1), S: { durum: (m) => duy.push(m) }, d: { execCommand: () => false }, Event: class { constructor(t) { this.type = t; } }, ta };
  vm.runInNewContext(islev("vurguHesap") + "\n" + islev("vurgulaDugme") + "\nvar B=vurgulaDugme(ta,1);", c);
  return { b: c.B, ta, duy };
}
test("2c) düğme: ad + sahne no (TR/EN), basış vurgular ve input doğurur, kelime seçili kalır; ikinci basış geri alır; odak metinde kalır", () => {
  for (const en of [false, true]) {
    const x = vurgu({ en }); let g = 0; x.ta.addEventListener("input", () => g++);
    assert.equal(x.b.textContent, en ? "Highlight · Scene 2" : "Vurgula · Sahne 2"); assert.ok(x.b.sinifVar("btn-hafif"));
    let engel = 0; x.b.dispatchEvent({ type: "mousedown", preventDefault: () => engel++ }); assert.equal(engel, 1);
    x.b.click();
    assert.equal(x.ta.value, "Satış *iki* kat"); assert.equal(g, 1); assert.equal(x.b.attrs["aria-pressed"], "true");
    assert.equal(x.ta.value.slice(x.ta.selectionStart, x.ta.selectionEnd), "iki");
    x.b.click(); assert.equal(x.ta.value, "Satış iki kat"); assert.equal(x.b.attrs["aria-pressed"], "false"); assert.ok(x.ta.odak >= 2);
    assert.deepEqual(x.duy, en ? ["“iki” highlighted.", "“iki” no longer highlighted."] : ["“iki” vurgulandı.", "“iki” vurgusu kaldırıldı."]);
  }
});
test("2d) kelime yoksa ve 160 sınırında metin değişmez, nedeni söylenir", () => {
  const a = vurgu({ deger: "", b: 0, s: 0 }); a.b.click(); assert.equal(a.ta.value, ""); assert.deepEqual(a.duy, ["Önce vurgulanacak kelimeyi seç."]);
  const b = vurgu({ max: 14 }); b.b.click(); assert.equal(b.ta.value, "Satış iki kat"); assert.deepEqual(b.duy, ["Vurgu için yer kalmadı; metni biraz kısalt."]);
});
test("2e) yalnız Video ve yalnız Ekran metni (Alt satır motorda vurgu almaz); ipucu iki yolu da söyler, Görsel ipucu aynı", () => {
  assert.ok(islev("yaziAlani").includes("if(VID&&tur==='m')bas.insertBefore(vurgulaDugme(ta,i),say);"));
  assert.ok(KU.includes("Kelimeyi seçip “Vurgula”ya bas ya da *yıldız* içine yaz.") && KU.includes("Select a word and press “Highlight”, or type it between *stars*."));
  assert.ok(KU.includes(":T('*kelime* yazarsan o kelime vurgulanır.','Write *word* to highlight it.')"));
  assert.ok(kural(".kr-vurgula").startsWith("display:none;min-height:var(--dokunma)")); assert.equal(kural(".kr-etkin .kr-vurgula"), "display:inline-flex");
  assert.ok(KC.includes('\n  .kr-vurgula[aria-pressed="true"]{border:2px solid Highlight}'), "yüksek karşıtlıkta basılı hâl");
});

/* ---------- 3) medya adları, künye, not ---------- */
function satir(sahne, tur, en = false) {
  const c = { el, dugme, ikon: () => el("svg"), T: (t, e) => (en ? e : t), VID: true, R: {}, st: { sahneler: [sahne] }, s: sahne, PX: "https://www.pexels.com", dis: (a, h, m) => { a.href = h; a.textContent = m; return a; },
    medyaTur: () => tur, medyaRenk() {}, vidSureSinif: () => 0, kutAcik: () => false, kutYokMetni: () => "silindi", alakasizEkle() {}, alakasizKapat() {}, degisAc() {}, tekil: (i) => (en ? "Scene " : "Sahne ") + (i + 1), kunye: () => el("p", "kr-gorsel-kunye", "varlik künyesi") };
  vm.runInNewContext([islev("medyaAd"), islev("satirKunye"), islev("medyaSatir"), "var K=medyaSatir(s,0);"].join("\n"), c);
  return c.K;
}
const foto = { gorsel: { thumb: "t", photographer: "Ayşe Yılmaz", photographer_url: "https://p/ayse", url: "https://p/1" } }, klip = { video: { poster: "t", user: "Can", user_url: "https://p/can", url: "https://p/2" } };
test("3a) düğme adı duruma göre: boş sahnede Medya ekle, doluda Değiştir (TR/EN); çıplak 'Medya' yok", () => {
  for (const [s, t, tr, en] of [[{}, "yok", "Medya ekle", "Add media"], [foto, "foto", "Değiştir", "Swap"], [klip, "video", "Değiştir", "Swap"]]) {
    assert.equal(satir(s, t).querySelector(".kr-gorsel-degis").textContent, tr + " · Sahne 1"); assert.equal(satir(s, t, true).querySelector(".kr-gorsel-degis").textContent, en + " · Scene 1");
  }
  assert.equal(satir({}, "yok").querySelector(".kr-medya-tur").textContent, "Düz renk zemin"); assert.equal(satir({}, "yok", true).querySelector(".kr-medya-tur").textContent, "Plain colour");
  assert.ok(!KU.includes("“Medya”ya bas") && !KU.includes("Press “Media”"));
});
test("3b) künye tek satır: ad / Pexels, iki bağlantı da kendi hedefinde; adsızda Pexels kalır", () => {
  for (const [s, t, ad, u1, u2] of [[foto, "foto", "Ayşe Yılmaz", "https://p/ayse", "https://p/1"], [klip, "video", "Can", "https://p/can", "https://p/2"]]) {
    const k = satir(s, t).querySelector(".kr-kunye-tek"), a = k.cocuk.filter((x) => x.tagName === "A");
    assert.ok(k.sinifVar("kr-gorsel-kunye")); assert.equal(k.textContent, ad + "/Pexels"); assert.deepEqual(a.map((x) => x.href), [u1, u2]);
  }
  const y = satir({ gorsel: { thumb: "t", url: "https://p/3" } }, "foto").querySelector(".kr-kunye-tek"); assert.equal(y.textContent, "Pexels"); assert.equal(y.cocuk[0].href, "https://p/3");
  assert.equal(kural(".kr-kunye-ara,.kr-kunye-px"), "flex:none", "uzun adda Pexels görünür kalır");
  assert.ok(kural(".kr-kunye-ad").includes("text-overflow:ellipsis"));
  /* Görsel satırı ve pencere uzun künyeyi kullanmaya devam eder */
  assert.ok(islev("gorselSatir0").includes("k.appendChild(kunye(g));")); assert.ok(!islev("gorselSatir0").includes("satirKunye"));
});
function notKur(en, VID = true) {
  const k = el("div", "kr-so-medya"), dg = k.appendChild(el("button", "kr-gorsel-degis")), acilan = [];
  const c = { VID, el, dugme, k, T: (t, e) => (en ? e : t), tekil: (i) => (en ? "Scene " : "Sahne ") + (i + 1), R: {}, st: { sahneler: [{ oto: true, gorsel: {} }] }, alakasizGoruldu: () => false, kapandi: 0, degisAc: (i, f) => acilan.push([i, f]) };
  c.alakasizKapat = () => { c.kapandi++; };
  vm.runInNewContext(islev("alakasizEkle") + "\nalakasizEkle(k,0);", c); return { k, dg, acilan, c, n: k.querySelector(".kr-alakasiz") };
}
test("3c) 'Alakasız mı?' nötr ck-uyari notu; 'Medyayı değiştir' pencereyi o sahnede açar ve notu kapatır; Görsel'de çıkmaz", () => {
  for (const en of [false, true]) {
    const { n, acilan, dg, c } = notKur(en);
    assert.equal(n.className, "ck-uyari kr-alakasiz"); assert.equal(n.attrs.role, "note");
    assert.equal(n.querySelector(".kr-alakasiz-m").textContent, en ? "Not a fit?" : "Alakasız mı?");
    const g = n.querySelector(".kr-alakasiz-git"); assert.equal(g.textContent, en ? "Swap media · Scene 1" : "Medyayı değiştir · Sahne 1"); assert.ok(g.sinifVar("btn-cizgi"));
    g.click(); assert.equal(acilan.length, 1); assert.equal(acilan[0][0], 0); assert.equal(acilan[0][1], dg, "pencere kapanınca odak satırın düğmesine döner"); assert.equal(c.kapandi, 1);
    assert.equal(n.cocuk.at(-1).attrs["aria-label"], en ? "Dismiss note" : "Notu kapat");
  }
  assert.equal(notKur(false, false).n, null);
  assert.ok(!/accent|warn|amber/.test(kural(".ck-uyari.kr-alakasiz")), "amber zemin kalktı"); assert.ok(!KC.includes("\n.kr-alakasiz{"));
});

/* ---------- 4) CSS ---------- */
test("4) kart iç boşluğu yalnız Video'da; küçük resim en çok 92 px; tuval varken kare gizli; Görsel kartı ve 44 px düğmeler aynı", () => {
  assert.equal(kural(VB + ".kr-sahne-o"), "padding:var(--s2) var(--s3) var(--s3)");
  assert.ok(KC.includes("@container krs (min-width:400px){" + VB + ".kr-sahne-o{padding:var(--s3) var(--s4) var(--s4)}}"));
  assert.ok(kural(".kr-sahne-o").includes("gap:var(--s2);padding:var(--s2);"), "ortak kural (Görsel) aynı");
  assert.ok(kural(".kr-canli").includes("max-width:5.75rem;max-height:5.75rem"));
  assert.equal(kural(VB + ".kr-canli-var>:is(.kr-gorsel-kucuk,.kr-medya-renk)"), "display:none");
  for (const x of ["'yukari',null", "'asagi',null", "'btn-hafif kr-ikon-d kr-sil','sil',null"]) assert.ok(islev("listeCiz").includes(x), x);
});
test("5) ?v: studyo-kurgu.js f75 ve studyo-kurgu.css f33 dört sayfada", () => {
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) { const h = oku(p); assert.ok(h.includes("/assets/studyo-kurgu.js?v=f75"), p); assert.ok(h.includes("/assets/studyo-kurgu.css?v=f33"), p); }
});

test("4b dar kart (320): not düğmeleri aynı satırda kalır, 'Ekran metni' etiketi bölünmez", async () => {
  const { readFileSync: oku } = await import("node:fs");
  const css = oku(new URL("../../sites/app.socialmediacorner.co/assets/studyo-kurgu.css", import.meta.url), "utf8");
  const dar = css.match(/@container krs \(max-width:319px\)\{([\s\S]*?)\n\}/);
  assert.ok(dar, "dar kart kuralı yok");
  assert.ok(dar[1].includes(".kr-alakasiz-m{flex-basis:100%}"));
  assert.ok(dar[1].includes(".kr-etkin .kr-yazi-ust:has(.kr-vurgula) .kr-yazi-l{white-space:nowrap}"));
  assert.ok(css.includes('.kr-vurgula[aria-pressed="true"]{border-block:var(--s2) solid transparent;'), "basılı kutu odak halkasının altında kesilmez");
  assert.ok(css.indexOf(".kr-vurgula{display:none") < dar.index, "dar kural ana kuraldan sonra gelmeli");
});
