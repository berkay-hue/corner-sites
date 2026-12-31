// gk2ux6 · Görsel slayt kartı (studyo-kurgu.js + studyo-gorsel.css, YALNIZ istemci): <1024'te odaktaki kartta 72 px canlı küçük resim, Tasarım açıkken 120 px
// canlı önizleme, "Vurgula" düğmesi, kart iç boşluğu, uzun metin için tek özet + "İlkine git", "kesildi" sözü yalnız motor gerçekten kesince.
// Bileşen kv2ux6'nın (Video) bileşenidir; Video görünümü studyo-kv2ux6'da korunur. İşlevler gerçek kaynaktan alınır, sahte DOM ile vm'de çalışır. Ağ/AI yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js"), GC = oku("assets/studyo-gorsel.css"), MO = oku("assets/studyo-motor.js");
const islev = (ad) => { const a = KU.indexOf("function " + ad + "("); assert.ok(a >= 0, ad); const s = KU.indexOf("\n", a), ilk = KU.slice(a, s); return ilk.endsWith("}") ? ilk : KU.slice(a, KU.indexOf("\n}", a) + 2); };
const satir = (bas) => { const a = KU.indexOf(bas); assert.ok(a >= 0, bas); return KU.slice(a, KU.indexOf("\n", a) + 1); };
const BOLUM = GC.slice(GC.indexOf("/* ---------- 7) gk2ux6"));
const G = "body[data-studyo=gorsel] ";

/* ---------- sahte DOM ---------- */
class E {
  constructor(tag, cls, metin) { this.tagName = String(tag).toUpperCase(); this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.dinle = {}; this.parentNode = null; this._t = metin == null ? "" : String(metin); this.hidden = false; this.id = ""; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return !!x.kok; }
  get offsetParent() { return this.isConnected ? this.parentNode : null; }
  var_(k) { return this.className.split(/\s+/).includes(k); }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.var_(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, contains: (k) => e.var_(k), toggle: (k, v) => { e.classList[v ? "add" : "remove"](k); } }; }
  insertBefore(c, r) { if (c.parentNode) c.remove(); c.parentNode = this; const i = r ? this.cocuk.indexOf(r) : -1; this.cocuk.splice(i < 0 ? this.cocuk.length : i, 0, c); return c; }
  appendChild(c) { return this.insertBefore(c, null); }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  remove() { if (this.parentNode) this.parentNode.cocuk = this.parentNode.cocuk.filter((x) => x !== this); this.parentNode = null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f({ target: this })); }
  focus(o) { this.odak = o || {}; }
  scrollIntoView(o) { this.kaydi = o; }
  getBoundingClientRect() { return { top: 0 }; }
  getContext() { return { tuval: this }; }
  closest(t) { let x = this; while (x && x.tagName !== t.toUpperCase()) x = x.parentNode; return x; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  esles(s) { return s.startsWith("[") ? this.attrs["data-i"] === /"(.*)"/.exec(s)[1] : s.startsWith("#") ? this.id === s.slice(1) : s.startsWith(".") ? this.var_(s.slice(1)) : false; }
  querySelectorAll(s) { return s.split(",").flatMap((y) => y.trim().split(" ").reduce((l, p) => l.flatMap((e) => e.hepsi().filter((x) => x.esles(p))), [this])); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const el = (t, c, m) => new E(t, c, m);
const dugme = (cls, ikon, metin) => el("button", "btn " + cls, metin || "");

/* sahne listesi + canlı tuvaller + özet, hepsi gerçek işlevlerle */
function kur({ genis = false, tek = false, en = false, oran = "4:5", sahneler = [{}, {}, {}], acik = false } = {}) {
  const kok = el("body"); kok.kok = true; const duy = [];
  const d = { activeElement: null, getElementById: (id) => kok.hepsi().find((e) => e.id === id) || null };
  const c = { VID: false, MOD: "gorsel", UZ_MET: 70, UZ_ALT: 120, el, dugme, d, Math, String, GENIS: { matches: genis }, R: {}, cizim: [], boy: [], window: { scrollBy() {} }, T: (t, e) => (en ? e : t), S: { durum: (m) => duy.push(m) },
    M: { aspects: { "4:5": [1080, 1350], "1:1": [1080, 1080], "16:9": [1920, 1080], "9:16": [1080, 1920] }, drawSlide: (ctx, p, i) => c.cizim.push([ctx.tuval, i]) },
    proje: () => ({}), boyut: (cv, a, w) => c.boy.push([cv, Math.round(w * 10) / 10]), st: { t: { aspect: oran }, slayt: 0, tek, sahneler: sahneler.map((s) => ({ text: "", sub: "", ...s })) }, koruCiz: (k, f) => f(), dby() {} };
  c.listeCiz = () => { c.R.liste.textContent = ""; c.st.sahneler.forEach((s, i) => { const li = el("li", "kr-sahne-o"); li.setAttribute("data-i", i);
    if (!tek) li.appendChild(el("div", "kr-so-ust")).appendChild(el("h4"));
    for (const x of ["m", "a"]) { const k = li.appendChild(el("div", "kr-yazi")), t = k.appendChild(el("textarea")), n = k.appendChild(el("p", "kr-yazi-not")); t.id = `kr-gorsel-${x}-${i}`; n.hidden = !(x === "a" && s.sub.length > 120); }
    c.R.liste.appendChild(li); }); };
  c.R.liste = kok.appendChild(el("ol"));
  const g = kok.appendChild(el("details")); g.open = acik; c.R.canliT = g.appendChild(el("canvas", "kr-canli-tasarim"));
  vm.runInNewContext(["yerTut", "canliAc", "canliEsik", "canliTak", "canliYaz", "canliCiz", "tasarimCiz", "tasarimOran", "uzunNot", "uzunOzetKur", "uzunlar", "uzunOzetYaz", "kesikCiz", "kesikYaz", "kartIsaret", "oneriSayac", "katli", "satirlarYaz", "kartAc", "listeKur"].map(islev).join("\n") + "\n" + satir("var KESIK=") + satir("var KESILEN="), c);
  kok.appendChild(c.uzunOzetKur()); c.listeKur();
  c.tuval = () => c.R.liste.hepsi().filter((e) => e.tagName === "CANVAS"); c.etkin = () => c.R.liste.cocuk.filter((l) => l.var_("kr-etkin")).map((l) => +l.attrs["data-i"]);
  return Object.assign(c, { duy, grup: g });
}

/* ---------- 1) kartta canlı küçük resim ---------- */
test("1a) <1024: odaktaki kartta tek tuval, slayt adının solunda, uzun kenar 72 px; dekoratif", () => {
  const c = kur();
  assert.equal(c.tuval().length, 0, "odak yokken yok");
  for (const i of [0, 2, 1]) {
    c.canliAc(i, el("textarea"));
    assert.equal(c.tuval().length, 1); assert.deepEqual(c.etkin(), [i]);
    const u = c.R.liste.cocuk[i].cocuk[0]; assert.ok(u.var_("kr-so-ust") && u.var_("kr-canli-var")); assert.equal(u.cocuk[0].tagName, "CANVAS"); assert.equal(u.cocuk[0].attrs["aria-hidden"], "true");
    assert.equal(c.cizim.at(-1)[1], i);
  }
  for (const [o, w] of [["4:5", 57.6], ["1:1", 72], ["16:9", 72], ["9:16", 40.5]]) { const x = kur({ oran: o }); x.canliAc(0, el("textarea")); assert.equal(x.boy.at(-1)[1], w, o); }
  assert.ok(BOLUM.includes("\n" + G + ".kr-canli{max-width:4.5rem;max-height:4.5rem}"));
});
test("1b) tek görselde başlık satırı yok: tuval kartın başında", () => {
  const c = kur({ tek: true, sahneler: [{}] }); c.canliAc(0, el("textarea")); assert.equal(c.R.liste.cocuk[0].cocuk[0].tagName, "CANVAS");
});
test("1c) ≥1024'te tuval yok (önizleme yanda), kart yine etkin; eşik geçilince takılır ya da kalkar", () => {
  const c = kur({ genis: true }); c.canliAc(1, el("textarea")); assert.equal(c.tuval().length, 0); assert.deepEqual(c.etkin(), [1]); assert.equal(c.cizim.length, 0);
  c.GENIS.matches = false; c.canliEsik(); assert.equal(c.tuval().length, 1); assert.deepEqual(c.etkin(), [1]);
  c.GENIS.matches = true; c.canliEsik(); assert.equal(c.tuval().length, 0); assert.deepEqual(c.etkin(), [1]);
  assert.ok(KU.includes("GENIS.addEventListener('change',canliEsik)"));
});

/* ---------- 2) Tasarım önizlemesi ---------- */
test("2) Tasarım açıkken seçili slayt 120 px boyda; kapalıyken çizilmez; yalnız Görsel'de ve <1024'te", () => {
  const k = kur(); k.tasarimCiz(); assert.equal(k.cizim.length, 0, "kapalı grup çizilmez");
  for (const [o, w] of [["4:5", 96], ["1:1", 120], ["9:16", 67.5], ["16:9", 213.3]]) {
    const c = kur({ acik: true, oran: o }); c.cizim.length = 0; c.st.slayt = 2; c.tasarimCiz(); assert.equal(c.cizim.length, 1); assert.equal(c.cizim[0][1], 2, "seçili slayt"); assert.equal(c.boy.at(-1)[1], w, o + ": boy 120 px");
  }
  assert.ok(islev("canliCiz").includes("{\n  tasarimCiz();"), "her çizimde güncel"); assert.ok(/slaytCiz\(\);.*tasarimCiz\(\);kartAc/.test(islev("slaytGit")));
  assert.ok(islev("grup").includes("if(!VID&&ad==='tasarim')g.addEventListener('toggle',tasarimCiz);"));
  assert.ok(islev("tasarimKur").includes("if(!VID){var tc=R.canliT=el('canvas','kr-canli-tasarim');tc.setAttribute('aria-hidden','true');ic.appendChild(tc)}"));
  assert.ok(BOLUM.includes("max-height:7.5rem") && BOLUM.includes("@media (min-width:1024px){.kr-canli-tasarim{display:none}}"));
});

/* ---------- 3) Vurgula ---------- */
test("3) Vurgula Görsel'de de Ekran metninde; ipucu düğmeyi söyler (TR/EN), yıldız yazımı anlatılmaz", () => {
  assert.ok(islev("yaziAlani").includes("if(tur==='m')bas.insertBefore(vurgulaDugme(ta,i),say);"));
  assert.ok(islev("sahnelerKur").includes(":T('Kelimeyi seç, “Vurgula”ya bas.','Select a word, then “Highlight”.')"));
  assert.ok(!KU.includes("*kelime* yazarsan"));
});

/* ---------- 4) kart iç boşluğu ---------- */
test("4) iç boşluk 390'da --s3, geniş kartta --s4; başlık satırı kendi yüksekliğini eklemez; kurallar yalnız Görsel'de", () => {
  assert.ok(BOLUM.includes("\n" + G + ".kr-sahne-o{--gs-ic:var(--s3);padding:var(--gs-ic)}\n@container krs (min-width:480px){" + G + ".kr-sahne-o{--gs-ic:var(--s4)}}"));
  assert.ok(BOLUM.includes(G + ".kr-so-ust{margin:calc(0px - var(--s3)) calc(0px - var(--s3)) calc(0px - var(--s3)) 0}"));
  for (const h of ["video.html", "en/video.html"]) assert.ok(!oku(h).includes("studyo-gorsel.css"), h);
});

test("4b) dar ekranda önizleme satırı kart içinde yapışık, odaktaki alan altında durur; alçak pencerede brif bandı yapışmaz; yüksek karşıtlıkta eksi boşluk yok", () => {
  const dar = BOLUM.slice(BOLUM.indexOf("@media (max-width:1023px){"), BOLUM.indexOf("@media (max-width:1023px) and (max-height:520px){"));
  assert.match(dar, /\.kr-so-ust\.kr-canli-var\{position:sticky;top:var\(--gs-yapis\);z-index:var\(--ck-z-ust\)/); assert.match(dar, /\.kr-sahne-o>\.kr-canli\{position:sticky/); assert.match(dar, /width:100%;height:4\.5rem;max-width:none;object-fit:contain/); assert.match(dar, /:is\(textarea,\.kr-vurgula\)\{scroll-margin-top:/);
  const alcak = BOLUM.slice(BOLUM.indexOf("(max-height:520px){")); assert.match(alcak, /\.st-brif\{position:static\}/); assert.match(alcak, /--gs-yapis:var\(--st-ust,48px\)/);
  const fc = BOLUM.slice(BOLUM.indexOf("@media (forced-colors:active){"), BOLUM.indexOf("/* ---- 8) gk2ux5")); assert.match(fc, /\.kr-so-ust\{margin-block:0\}/); assert.match(fc, /\.kr-vurgula\{margin-block:0\}/);
  assert.match(BOLUM, /\.kr-vurgula:focus-visible::after\{[^}]*outline:var\(--odak-kalin\) solid var\(--focus\)\}/);
});

/* ---------- 5) uzun metin ---------- */
const U = "x".repeat(71), A = "y".repeat(121);
test("5a) tek özet: kaç slaytta uzun olduğunu ve ilkine götüren düğmeyi yazar; 1'de tekil; 0'da ve tek görselde gizli; canlı bölge değil", () => {
  for (const [sah, tr, trB, en, enB] of [[[{}, { text: U }, { sub: A }, { text: U, sub: A }], "3 slaytta metin uzun.", "İlkine git", "3 slides have long text.", "Go to first"], [[{ text: U }, {}], "1 slaytta metin uzun.", "Slayta git", "1 slide has long text.", "Go to slide"]])
    for (const e of [false, true]) { const c = kur({ en: e, sahneler: sah }); assert.equal(c.R.uzunOzet.hidden, false); assert.equal(c.R.uzunMetin.textContent, e ? en : tr); assert.equal(c.R.uzunB.textContent, e ? enB : trB); assert.equal(c.R.uzunOzet.attrs.role, "note"); assert.equal(c.R.uzunOzet.getAttribute("aria-live"), null); }
  assert.equal(kur({ sahneler: [{ text: "x".repeat(70), sub: "y".repeat(120) }] }).R.uzunOzet.hidden, true, "sınırın kendisi uzun değil");
  assert.equal(kur({ tek: true, sahneler: [{ text: U }] }).R.uzunOzet.hidden, true);
  const c = kur({ sahneler: [{ text: U }, {}] }); c.st.sahneler[0].text = "kısa"; c.uzunOzetYaz(); assert.equal(c.R.uzunOzet.hidden, true, "kısalınca kalkar");
  assert.ok(islev("yaziAlani").includes("oneriSayac(ta,say,not,oneri,etiket,true);uzunOzetYaz();"));
});
test("5b) düğme ilk uzun alana götürür: önce Ekran metni, o kısaysa Alt satır", () => {
  for (const [s, id] of [[{ text: U, sub: A }, "kr-gorsel-m-1"], [{ sub: A }, "kr-gorsel-a-1"]]) {
    const c = kur({ sahneler: [{}, s, { text: U }] }); c.R.uzunB.click();
    assert.deepEqual(c.R.liste.hepsi().filter((e) => e.odak).map((e) => e.id), [id]); const t = c.d.getElementById(id), li = t.closest("li"); assert.equal(li.kaydi.block, "start", "kartın başı ve önizleme görünür"); assert.equal(t.kaydi.block, "nearest");
    const g = kur({ genis: true, sahneler: [{}, s] }); g.R.uzunB.click(); assert.equal(g.d.getElementById(id).kaydi.block, "center"); assert.equal(g.d.getElementById(id).closest("li").kaydi, undefined);
  }
});
test("5c) alan notu iki alanda da aynı kısa cümle; uyarı tonu yalnız kesilince, not yalnız etkin kartta", () => {
  for (const en of [false, true]) { const c = kur({ en }); for (const t of ["m", "a"]) assert.equal(c.uzunNot(t), en ? "Shorter text shows larger." : "Kısaltırsan daha büyük görünür."); }
  assert.ok(BOLUM.includes(G + ".kr-yazi .sayac.kr-sayac-uzun{color:var(--ink3)}")); assert.ok(BOLUM.includes(G + ".kr-sahne-o:not(.kr-etkin) .kr-yazi:not(.kr-kesik)>.kr-yazi-not{display:none}"));
  assert.ok(BOLUM.includes(".kr-yazi.kr-kesik .sayac.kr-sayac-uzun{color:var(--ck-warn)}"));
  assert.ok(KU.includes("UZ_MET=70") && KU.includes("UZ_ALT=120"), "eşikler aynı");
});
test("5d) 'kesildi' yalnız motor fazladan '…' çizdiyse: kaynaktaki '…' sayılmaz; fillText geri verilir", () => {
  const say = (metin, cizilen) => { const c = kur({ sahneler: [{ sub: metin }] }), cx = Object.create({ fillText() {} }); c.M.drawSlide = (x) => cizilen.forEach((t) => x.fillText(t, 0, 0)); const r = c.kesikCiz(cx, {}, 0); assert.ok(!Object.hasOwn(cx, "fillText")); return r; };
  assert.equal(say("Uzun metin", ["Uzun", "…"]), true); assert.equal(say("Uzun metin", ["Uzun", "metin"]), false);
  assert.equal(say("Devamı … yarın", ["Devamı", "…", "yarın"]), false); assert.equal(say("Devamı … yarın", ["Devamı", "…", "…"]), true);
  assert.equal(say("Bitti…", ["Bitti…"]), false);
  assert.ok(MO.includes("ln.items.push({ t: '…', hl: false,"), "motorun kesme işareti ayrı parça");
});
test("5e) kesilince alan notu değişir, düzelince geri döner; yalnız yazılan alanda ve bir kez duyurulur", () => {
  for (const en of [false, true]) {
    const c = kur({ en, sahneler: [{ sub: A }, { sub: A }, {}] }), k = c.R.liste.cocuk[0].cocuk[2], n = k.cocuk[1], m = en ? "The end is cut off; shorten it to show it all." : "Sonu kesildi; kısaltırsan tamamı görünür.";
    c.kesikYaz([true, true, true]); assert.ok(k.var_("kr-kesik")); assert.equal(n.textContent, m); assert.deepEqual(c.duy, [], "odak başka yerdeyken sessiz");
    assert.ok(!c.R.liste.cocuk[2].cocuk[2].var_("kr-kesik"), "öneri sınırının altındaki alana not yazılmaz");
    c.kesikYaz([]); assert.ok(!k.var_("kr-kesik")); assert.equal(n.textContent, c.uzunNot("a"));
    c.d.activeElement = k.cocuk[0]; c.kesikYaz([true]); c.kesikYaz([true]); assert.deepEqual(c.duy, [(en ? "Sub line" : "Alt satır") + ": " + m]);
  }
  assert.ok(islev("kucukler").includes("if(VID)M.drawSlide(cv.getContext('2d'),p,i);else kesik[i]=kesikCiz(cv.getContext('2d'),p,i)") && islev("kucukler").includes("if(!VID)kesikYaz(kesik);"));
});

test("5f) Alt satır eşiği yazarken tek cümle duyurulur: kesildiyse kesik notu, değilse uzun notu; Ekran metni hemen duyurulur", () => {
  for (const kes of [true, false]) {
    const c = kur({ sahneler: [{}] }), k = c.R.liste.cocuk[0].cocuk[2], ta = k.cocuk[0], n = k.cocuk[1], say = el("span"); c.d.activeElement = ta; ta.value = A; n.textContent = c.uzunNot("a");
    c.oneriSayac(ta, say, n, 120, "Alt satır", true); assert.deepEqual(c.duy, [], "çizim beklenir");
    c.kesikYaz([kes]); c.kesikYaz([kes]); assert.deepEqual(c.duy, ["Alt satır: " + (kes ? "Sonu kesildi; kısaltırsan tamamı görünür." : "Kısaltırsan daha büyük görünür.")]);
  }
  const c = kur({ sahneler: [{}] }), k = c.R.liste.cocuk[0].cocuk[1]; k.cocuk[0].value = U; c.oneriSayac(k.cocuk[0], el("span"), k.cocuk[1], 70, "Ekran metni", true); assert.equal(c.duy.length, 1);
  const g = kur({ sahneler: [{}] }), a = g.R.liste.cocuk[0].cocuk[2]; g.d.activeElement = a.cocuk[0]; a.cocuk[0].value = A; g.oneriSayac(a.cocuk[0], el("span"), a.cocuk[1], 120, "Alt satır", true);
  a.cocuk[0].value = "kısa"; g.oneriSayac(a.cocuk[0], el("span"), a.cocuk[1], 120, "Alt satır", true); g.kesikYaz([false]); assert.deepEqual(g.duy, [], "çizimden önce kısaldıysa sessiz");
});
test("5g) taşıma sonrası kesik notu listeyle birlikte, yeniden duyurulmadan gelir", () => {
  const c = kur({ sahneler: [{ sub: A }, {}] }); c.kesikYaz([true, false]); c.st.sahneler.reverse(); c.listeKur();
  const k = (i) => c.R.liste.cocuk[i].cocuk[2]; assert.ok(!k(0).var_("kr-kesik")); assert.ok(k(1).var_("kr-kesik")); assert.equal(k(1).cocuk[1].textContent, "Sonu kesildi; kısaltırsan tamamı görünür."); assert.deepEqual(c.duy, []);
  assert.ok(islev("listeKur").includes("if(!VID){kesikYaz();kartIsaret()}"), "Video değişmez");
});

/* ---------- 6) sınırlar ve sürüm ---------- */
test("6) karakter sınırları aynı (160/240, açıklama 2200); CSS yalnız Görsel'in dosyasında; ?v f77/f41", () => {
  assert.ok(KU.includes("s.text,UZ_MET,160,2,") && KU.includes("s.sub,UZ_ALT,240,2,") && /2200/.test(KU));
  assert.ok(!oku("assets/studyo-kurgu.css").includes("gk2ux6"));
  assert.ok(BOLUM.includes("body[data-studyo=gorsel] .kr-vurgula:focus-visible{position:relative;z-index:var(--ck-z-ust)}"), "odak halkası alanın üstünde");
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) assert.ok(oku(p).includes("/assets/studyo-kurgu.js?v=f106"), p);
  for (const p of ["gorsel.html", "en/visual.html"]) assert.ok(oku(p).includes("/assets/studyo-gorsel.css?v=f64"), p);
});
