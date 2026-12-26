// node --test src/studyo-l15.test.mjs — 23.12 Stüdyo L15 [ortak] Görsel/Video → LinkedIn köprü kipi (liux YOL §1 L15) + yönetici hak eki.
// C9-1: dönüş işareti (sessionStorage 'studyo-li-donus', 6 sa) varken "LinkedIn gönderisine ekle" eylem satırının başında, data-birincil
//       (panel.js → data-ck-birincil, tek amber), kendi satırında; Görsel özet çubuğundaki "Yeniden üret · 1 hak" ve yayın kartı bu kipte hayalet.
// C9-2: sayfa başında bilgi şeridi (kit .ck-uyari): "LinkedIn gönderin için karusel/video hazırlıyorsun." + [LinkedIn gönderisine ekle]
//       (sonuç hazırken) + "Eklemeden dön" (/ ya da /en/, işaret silinir). İşaret yoksa ya da süresi dolduysa şerit ve düğme yok.
// Yönetici (#1033 tutarlılığı): hak-cip.js bedelYaz — yöneticide "1 hak" eki (form, Yeniden üret, Tekrar dene) yok; yönetici olmayanda aynen.
// L14 notu: ≤360 px LinkedIn sonuç başlık satırı sarar (studyo.css).
// Kurgu fonksiyonları kaynaktan kesilip küçük sahte DOM'da çalıştırılır (studyo-l14.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KURGU = oku("assets/studyo-kurgu.js");
const CSS = oku("assets/studyo.css");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- küçük sahte DOM ---- */
function oge(tag, cls) {
  const o = {
    tagName: String(tag).toUpperCase(), className: cls || "", hidden: false, children: [], parentNode: null, attrs: {}, _t: "", dinle: {}, odak: 0,
    get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return !!x.kok; },
    get firstChild() { return this.children[0] || null; },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { return this.insertBefore(c, null); },
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); },
    tikla(ek) { (this.dinle.click || []).forEach((f) => f({ target: this, button: 0, ...(ek || {}) })); },
    focus() { this.odak++; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); },
    tum(f, out = []) { for (const c of this.children) { if (f(c)) out.push(c); c.tum(f, out); } return out; },
    querySelector(s) {
      if (s === "button") return this.tum((c) => c.tagName === "BUTTON")[0] || null;
      if (s === ".kr-li-ekle") return this.tum((c) => c.className.split(" ").includes("kr-li-ekle"))[0] || null;
      throw new Error("sahte querySelector: " + s);
    },
  };
  return o;
}
function ortam({ isaret = true, sonuc = false, vid = false, vidFormat = true, en = false, dil = "tr" } = {}) {
  const kok = oge("html"); kok.kok = true;
  const body = oge("body"); kok.appendChild(body);
  const main = oge("main"); body.appendChild(main);
  const bas = oge("div", "st-bas"); main.appendChild(bas);
  const eylem = oge("div", "kr-eylem"); const degis = oge("button", "btn btn-ana kr-degis-ac"); eylem.appendChild(degis);
  if (sonuc) main.appendChild(eylem);
  const ss = new Map();
  if (isaret) ss.set("studyo-li-donus", "1");
  const kayit = { ekle: [] };
  let j = isaret ? { v: 1, ts: Date.now(), mod: vid ? "video" : "gorsel", dil } : null;
  const ctx = {
    VID: vid, EN: en, LI_DONUS: "studyo-li-donus", T: (a, b) => (en ? b : a),
    d: { body }, $: (s) => (s === ".st-bas" ? bas : null),
    el: (t, c, m) => { const x = oge(t, c); if (m != null) x._t = String(m); return x; },
    dugme: (cls, ik, metin) => { const b = oge("button", "btn " + cls); if (metin) b._t = metin; return b; },
    pasifMi: (b) => b.getAttribute("aria-disabled") === "true",
    liIsaret: () => j,
    liEkle: (b) => kayit.ekle.push(b),
    sessionStorage: { getItem: (k) => (ss.has(k) ? ss.get(k) : null), removeItem: (k) => ss.delete(k), setItem: (k, v) => ss.set(k, v) },
    st: sonuc ? {} : null, M: sonuc ? { videoFormat: () => vidFormat } : null, R: { eylem: sonuc ? eylem : null },
  };
  const kod = ["var liB=null,liSer=null;", "function liKur(", "function liDugme(", "function liSerit("].map((b) => kes(KURGU, b)).join("\n");
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.f={liKur:liKur,liSerit:liSerit,liB:function(){return liB}};", ctx);
  const serit = () => bas.tum((c) => c.className.split(" ").includes("kr-li-serit"))[0] || null;
  return { ctx, f: ctx.f, body, bas, eylem, degis, ss, kayit, serit, isaretSil: () => { j = null; } };
}
const gorunen = (x) => { let y = x; while (y) { if (y.hidden) return false; y = y.parentNode; } return true; };

test("C9 gerileme: dönüş işareti yokken (doğrudan /gorsel, /video) şerit ve düğme kurulmaz, body işaretsiz", () => {
  for (const sonuc of [false, true]) {
    const o = ortam({ isaret: false, sonuc });
    o.f.liKur();
    assert.equal(o.serit(), null);
    assert.equal(o.eylem.children.length, 1, "eylem satırı aynen");
    assert.equal(o.body.hasAttribute("data-li-kopru"), false);
  }
});

test("C9-1: sonuç varken 'LinkedIn gönderisine ekle' eylem satırının BAŞINDA, .btn-ana + data-birincil (tek birincil adayı), bir kez", () => {
  const o = ortam({ sonuc: true });
  o.f.liKur(); o.f.liKur();
  const b = o.eylem.children[0];
  assert.equal(b.textContent, "LinkedIn gönderisine ekle");
  assert.ok(b.className.split(" ").includes("btn-ana") && b.className.split(" ").includes("kr-li-ekle"), b.className);
  assert.equal(b.className.includes("btn-cizgi"), false, "eski çizgi düğme değil");
  assert.equal(b.hasAttribute("data-birincil"), true);
  assert.equal(o.eylem.children.length, 2, "MutationObserver tekrar çağırınca ikinci düğme yok");
  assert.equal(o.eylem.children[1], o.degis, "Medyayı değiştir ikinci sırada");
  b.tikla();
  assert.deepEqual(o.kayit.ekle, [b]);
  b.setAttribute("aria-disabled", "true"); b.tikla();
  assert.equal(o.kayit.ekle.length, 1, "meşgulken ikinci istek yok");
});

test("C9-1: panel.js sırası — [data-birincil] .btn-ana'dan önce: özet çubuğundaki 'Yeniden üret' işaretsiz kalır", () => {
  const P = oku("assets/panel.js");
  const m = P.match(/var SIRA=\[(.*?)\];/);
  assert.ok(m);
  const sira = m[1].split(",").map((x) => x.trim().replace(/^'|'$/g, ""));
  assert.ok(sira.indexOf("[data-birincil]") >= 0 && sira.indexOf("[data-birincil]") < sira.indexOf(".btn-ana"), m[1]);
  // gkux4 (O3): Görsel'de #brif-yeniden'e sayfa amberi yok (dolguyu yalnız panel.js birincil seçimi verir); köprü kipinde studyo.css yine hayalet yapar
  assert.ok(!/#brif-yeniden\{/.test(oku("assets/studyo-gorsel.css")), "studyo-gorsel.css #brif-yeniden'i boyamaz");
  assert.ok(CSS.includes("body[data-li-kopru][data-studyo=gorsel] main#icerik #brif-yeniden{border-color:var(--line);background:transparent;color:var(--ink)}"));
  // yayın kartının gönder düğmesi (studyo-gorsel/video.css hep amber) köprü kipinde dolgusuz; devre dışı görünümü dokunulmaz
  assert.ok(CSS.includes('body[data-li-kopru]:is([data-studyo=video],[data-studyo=gorsel]) #icerik .kr-panel>.kr-yayin .btn.kr-yy-gonder:not(:disabled):not([aria-disabled="true"]){background:transparent;border-color:var(--line);color:var(--ink)}'));
  // kendi satırında, kardeşleriyle aynı ya da daha yüksek (--kontrol-b / --dokunma)
  assert.ok(CSS.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-eylem>.kr-li-ekle{flex:1 1 100%;min-height:max(var(--kontrol-b),var(--dokunma))}"));
});

test("C9-2: form görünümünde (sonuç yok) şerit başlık bloğunda, metin + yalnız 'Eklemeden dön'; body[data-li-kopru]", () => {
  const o = ortam({ sonuc: false });
  o.f.liKur();
  const s = o.serit();
  assert.ok(s && gorunen(s));
  assert.equal(s.parentNode, o.bas, ".st-bas içinde (başlıkla aynı genişlik)");
  assert.ok(s.className.split(" ").includes("ck-uyari"), "kit uyarı (varsayılan = bilgi)");
  assert.equal(s.getAttribute("role"), "note", "sabit bilgi kutusu, canlı bölge değil (tek duyuru #durum'da)");
  assert.equal(s.hasAttribute("aria-live"), false);
  assert.ok(s.textContent.startsWith("LinkedIn gönderin için karusel hazırlıyorsun."), s.textContent);
  const btn = s.tum((c) => c.tagName === "BUTTON")[0], a = s.tum((c) => c.tagName === "A")[0];
  assert.equal(gorunen(btn), false, "sonuç yokken ekle düğmesi gizli");
  assert.equal(a.textContent, "Eklemeden dön");
  assert.equal(a.href, "/");
  assert.ok(a.className.split(" ").includes("btn-metin"));
  assert.equal(o.body.hasAttribute("data-li-kopru"), true);
  // metinler p değil div: kompakt kipte .st-bas p gizlenir / soluk yazı alır
  assert.ok(s.tum((c) => /ck-uyari__(baslik|metin)/.test(c.className)).every((x) => x.tagName === "DIV"));
});

test("C9-2: sonuç gelince şeritteki 'LinkedIn gönderisine ekle' görünür ve eylem satırındaki düğmeyi çalıştırır (odak oraya)", () => {
  const o = ortam({ sonuc: true });
  o.f.liKur();
  const s = o.serit(), btn = s.tum((c) => c.tagName === "BUTTON")[0];
  assert.ok(gorunen(btn));
  assert.equal(btn.textContent, "LinkedIn gönderisine ekle");
  assert.ok(btn.className.split(" ").includes("btn-cizgi"), "şeritteki ikincil (amber yalnız eylem satırında)");
  assert.equal(btn.hasAttribute("data-birincil"), false);
  btn.tikla();
  const rb = o.f.liB();
  assert.equal(rb.odak, 1);
  assert.deepEqual(o.kayit.ekle, [rb]);
  rb.setAttribute("aria-disabled", "true"); btn.tikla();
  assert.equal(o.kayit.ekle.length, 1, "meşgulken şeritten de ikinci istek yok");
  assert.equal(rb.odak, 2, "meşgulken de odak asıl düğmeye (ilerleme orada görünür)");
});

test("C9-2: 'Eklemeden dön' dönüş işaretini siler (?ek yok); EN sayfada /en/ ve İngilizce metin", () => {
  const o = ortam({ sonuc: true });
  o.f.liKur();
  const a = o.serit().tum((c) => c.tagName === "A")[0];
  assert.equal(o.ss.has("studyo-li-donus"), true);
  a.tikla();
  assert.equal(o.ss.has("studyo-li-donus"), false);
  assert.equal(a.href.includes("?ek"), false);
  const e = ortam({ sonuc: true, en: true, dil: "en" });
  e.f.liKur();
  const s = e.serit();
  assert.ok(s.textContent.startsWith("You’re making a carousel for your LinkedIn post."), s.textContent);
  assert.equal(s.tum((c) => c.tagName === "A")[0].href, "/en/");
  assert.equal(s.tum((c) => c.tagName === "A")[0].textContent, "Go back without attaching");
  assert.equal(e.eylem.children[0].textContent, "Attach to LinkedIn post");
});

test("C9-2: 'Eklemeden dön' kabuk çıkış onayı tıklamayı durdurduysa ya da yeni sekmede açılıyorsa işaret KALIR (Vazgeç → köprü kopmaz)", () => {
  const o = ortam({ sonuc: true });
  o.f.liKur();
  const a = o.serit().tum((c) => c.tagName === "A")[0];
  for (const ek of [{ defaultPrevented: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    a.tikla(ek);
    assert.equal(o.ss.has("studyo-li-donus"), true, JSON.stringify(ek));
  }
  a.tikla();
  assert.equal(o.ss.has("studyo-li-donus"), false, "düz tık (bu sekmede gidiş) işareti siler");
  // kabuk (studyo-kabuk.js cikisKur) yakalama aşamasında (true) dinler ve meşgulken preventDefault eder: bizim dinleyiciden önce çalışır
  const K = oku("assets/studyo-kabuk.js");
  assert.match(K, /if\(!sayfaMesgul\(\)\|\|e\.defaultPrevented\|\|e\.button!==0/);
  assert.match(K, /e\.preventDefault\(\);if\(cikisSoruluyor\)return;/);
});

test("C9-2 hiza: 'Eklemeden dön' satır başına inince yazısı şerit başlığıyla aynı hizada; ≤360 Yeni taslak ikonu başlıkla aynı hizada", () => {
  assert.ok(CSS.includes(".st-bas>.kr-li-serit>.ck-uyari__eylem{align-items:center;gap:var(--s2) var(--s4);margin-top:0}"));
  assert.ok(CSS.includes(".st-bas>.kr-li-serit>.ck-uyari__eylem>.btn-metin{margin-inline-start:calc(0px - var(--s2) - 1px)}"));
  // .btn-metin iç boşluğu --s2 (bilesenler.css), .btn kenarı 1px (studyo.css); değişirse hiza bozulur
  assert.match(oku("assets/bilesenler.css"), /\.btn-metin\{min-height:var\(--dokunma\);padding:0 var\(--s2\);/);
  assert.match(CSS, /\.btn\{display:inline-flex;[^}]*border:1px solid transparent;/);
  const i = CSS.indexOf("@media (max-width:360px){");
  const blok = CSS.slice(i, CSS.indexOf("\n}", i));
  assert.ok(blok.includes("#d-sonuc .st-sonuc-ust>.son-bas+.son-menu>.btn-hafif.btn-kucuk:first-child{margin-inline-start:calc(0px - var(--s2b) - 1px)}"));
  assert.match(CSS, /\.btn-kucuk,\.btn-ust\{min-height:var\(--kontrol-k\);padding:0 var\(--s2b\);/);
});

test("C9: video köprüsünde metin 'video'; tarayıcı video kaydedemiyorsa düğme yok, şeritte yalnız 'Eklemeden dön'", () => {
  const o = ortam({ sonuc: true, vid: true, vidFormat: false });
  o.f.liKur();
  assert.equal(o.eylem.children.length, 1);
  const s = o.serit();
  assert.ok(s.textContent.startsWith("LinkedIn gönderin için video hazırlıyorsun."), s.textContent);
  assert.equal(gorunen(s.tum((c) => c.tagName === "BUTTON")[0]), false);
  const v = ortam({ sonuc: true, vid: true, vidFormat: true });
  v.f.liKur();
  assert.equal(v.eylem.children[0].className.includes("kr-li-ekle"), true);
});

test("C9-2: süre (6 sa) dolunca şerit gizlenir ve body işareti kalkar; liEkle'nin süre dolu dalı şeridi de günceller", () => {
  const o = ortam({ sonuc: true });
  o.f.liKur();
  assert.ok(gorunen(o.serit()));
  o.isaretSil();
  o.f.liSerit();
  assert.equal(gorunen(o.serit()), false);
  assert.equal(o.body.hasAttribute("data-li-kopru"), false);
  assert.match(KURGU, /if\(!j\)\{b\.hidden=true;liSerit\(\);aktarNot\(/);
  // süre sabiti ve dönüş adresi değişmedi (IndexedDB aktarımı ve ?ek= dönüşü aynen)
  assert.match(KURGU, /LI_SAAT=6\*36e5/);
  assert.ok(KURGU.includes("location.href=(j.dil==='en'?'/en/':'/')+'?ek='+encodeURIComponent(k.id)"));
});

/* ---- hak-cip.js bedelYaz: yönetici eki ---- */
function hakOge(id, cls) {
  const o = { id, className: cls || "", hidden: false, attrs: {}, _t: "", children: [], parentNode: null,
    classList: { contains: (c) => (o.className || "").split(" ").includes(c), add() {}, remove() {}, toggle() {} },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener() {}, contains: (x) => x === o, querySelector: () => null, matches: () => false,
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; }, insertBefore(c) { return this.appendChild(c); },
    get textContent() { return this._t + this.children.map((c) => (c.nodeType === 3 ? c.data : c.textContent || "")).join(""); },
    set textContent(v) { this._t = String(v); this.children = []; } };
  return o;
}
function hakCip(lang, { brif = true, hata = null } = {}) {
  const og = { "hak-k": hakOge("hak-k"), hak: hakOge("hak"), "hak-yazi": hakOge("hak-yazi"), "hak-balon": hakOge("hak-balon") };
  const bedel = hakOge("", "st-bedel"); bedel.textContent = "1 hak";
  const bb = hakOge("", "st-brif-bedel"); bb.textContent = lang === "en" ? "1 credit" : "1 hak";
  const by = hakOge("brif-yeniden"); by.setAttribute("aria-label", lang === "en" ? "Regenerate, 1 credit" : "Yeniden üret, 1 hak");
  const ht = hakOge("hata-tekrar");
  if (hata) { ht.textContent = hata[0]; if (hata[1]) ht.setAttribute("aria-label", hata[1]); }
  if (brif) og["brif-yeniden"] = by;
  og["hata-tekrar"] = ht;
  const document = {
    documentElement: { lang }, body: {}, activeElement: null,
    getElementById: (id) => og[id] || null,
    querySelector: (s) => (s.includes("studyo-kabuk.js") ? {} : null),
    querySelectorAll: (s) => (s === ".st-bedel,.st-brif-bedel" ? (brif ? [bedel, bb] : [bedel]) : []),
    createElement: (t) => Object.assign(hakOge(), { tagName: t.toUpperCase() }),
    createTextNode: (data) => ({ nodeType: 3, data }),
    addEventListener() {}, dispatchEvent() {},
  };
  const window = { document, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } } };
  const ctx = { window, document, location: { hostname: "app.socialmediacorner.co", hash: "" }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: () => null }, setTimeout, Date, Math, JSON, CustomEvent: window.CustomEvent, Intl };
  vm.runInNewContext(oku("assets/hak-cip.js"), ctx);
  return { H: window.smcHak, bedel, bb, by, ht };
}
const AY = (lb, vg) => ({ linkedin_blog: lb, video_gorsel: vg });
const YON = { left: 1e6, cap: 1e6, plan: "enterprise", yonetici: true, tur: "video_gorsel", ay: AY({ used: 4, limit: null, ek: 0, sinirsiz: true }, { used: 3, limit: null, ek: 0, sinirsiz: true }) };
const PRO = { left: 27, cap: 40, plan: "pro", tur: "video_gorsel", ay: AY({ used: 4, limit: 60 }, { used: 3, limit: 30 }) };

test("yönetici: form '1 hak', özet 'Yeniden üret' eki ve adı, hata 'Tekrar dene · 1 hak' eki yok (TR + EN)", () => {
  for (const [lang, tekrar, tekrarAd, tekrarYeni, yenAd] of [["tr", "Tekrar dene · 1 hak", "Tekrar dene, 1 hak", "Tekrar dene", "Yeniden üret"],
    ["en", "Try again · 1 credit", "Try again, 1 credit", "Try again", "Regenerate"]]) {
    const o = hakCip(lang, { hata: [tekrar, tekrarAd] });
    o.H.yaz(YON);
    assert.equal(o.bedel.hidden, true, lang);
    assert.equal(o.bb.hidden, true, lang);
    assert.equal(o.by.getAttribute("aria-label"), yenAd);
    assert.equal(o.ht.textContent, tekrarYeni);
    assert.equal(o.ht.getAttribute("aria-label"), null, "görünen ad = erişilebilir ad");
  }
  // yalnız ay alanı yönetici (limit null + sinirsiz) olsa da ek gizli
  const m = hakCip("tr");
  m.H.yaz({ ...YON, yonetici: false });
  assert.equal(m.bedel.hidden, true);
});

test("yönetici olmayan: metin, erişilebilir ad ve hak miktarı AYNEN ('1 hak', 'Yeniden üret, 1 hak', 'Tekrar dene · 1 hak')", () => {
  for (const [lang, bedel, yenAd, tekrar, tekrarAd] of [["tr", "1 hak", "Yeniden üret, 1 hak", "Tekrar dene · 1 hak", "Tekrar dene, 1 hak"],
    ["en", "1 credit", "Regenerate, 1 credit", "Try again · 1 credit", "Try again, 1 credit"]]) {
    for (const st of [PRO, { ...PRO, plan: "enterprise", ay: AY({ used: 1, limit: 1e6 }, { used: 1, limit: 1e6 }) }, { bel: true }, { left: 0, plan: "demo", tur: "video_gorsel", ay: AY({ used: 4, limit: 4 }, { used: 1, limit: 1 }) }]) {
      const o = hakCip(lang, { hata: [tekrar, tekrarAd] });
      o.H.yaz(st);
      assert.equal(o.bedel.hidden, false, JSON.stringify(st));
      assert.equal(o.bedel.textContent, bedel);
      assert.equal(o.bb.hidden, false);
      assert.equal(o.by.getAttribute("aria-label"), yenAd);
      assert.equal(o.ht.textContent, tekrar);
      assert.equal(o.ht.getAttribute("aria-label"), tekrarAd);
    }
  }
  // yöneticiden sonra normal hesaba (aynı sayfada yeniden çizim) ek geri gelir
  const o = hakCip("tr");
  o.H.yaz(YON); o.H.yaz(PRO);
  assert.equal(o.bedel.hidden, false);
  assert.equal(o.by.getAttribute("aria-label"), "Yeniden üret, 1 hak");
});

test("yönetici: hak-cip 'Tekrar dene · 1 hak' metni kabuktaki hata düğmesi metniyle birebir aynı (kabuk değişirse bu test kırılır)", () => {
  const K = oku("assets/studyo-kabuk.js"), H = oku("assets/hak-cip.js");
  const m = H.match(/var TEKRAR_HAK=(T\('[^']+','[^']+'\));/);
  assert.ok(m, "hak-cip TEKRAR_HAK");
  assert.ok(K.includes("b.textContent=" + m[1] + ";"), "studyo-kabuk.js hata düğmesi metni: " + m[1]);
});

test("yönetici: başka metinli hata düğmeleri (ör. 'Konuyu düzenle', 'Yeniden dene') ve özet çubuğu olmayan sayfa etkilenmez", () => {
  for (const m of ["Konuyu düzenle", "Sayfayı yenile", "Tekrar dene", "Yeniden dene"]) {
    const o = hakCip("tr", { hata: [m, null], brif: false });
    o.H.yaz(YON);
    assert.equal(o.ht.textContent, m);
  }
  // .st-bedel'in display kuralı [hidden]'ı ezmesin (studyo.css .st-uret .st-bedel{display:inline-flex})
  assert.ok(CSS.includes(".st-uret .st-bedel[hidden]{display:none}"));
});

test("L14 notu: ≤360 px LinkedIn sonuç başlığında başlık bloğu tam satır, Yeni taslak + ⋯ alta sarar (yalnız studyo.css)", () => {
  const i = CSS.indexOf("@media (max-width:360px){");
  assert.ok(i > 0);
  const blok = CSS.slice(i, CSS.indexOf("\n}", i));
  assert.ok(blok.includes("#d-sonuc .st-sonuc-ust:has(>.son-bas){flex-wrap:wrap}"));
  assert.ok(blok.includes("#d-sonuc .st-sonuc-ust>.son-bas{flex:1 1 100%}"));
  // studyo-linkedin.css tek satır kuralı (≤768) aynen; studyo.css kuralı daha özgül (:has) olduğu için kazanır
  assert.ok(oku("assets/studyo-linkedin.css").includes("#d-sonuc .st-sonuc-ust{flex-direction:row;flex-wrap:nowrap;align-items:center}"));
});

test("?v: studyo-kurgu.js f37 (Görsel/Video TR + EN), hak-cip.js f25 ve studyo.css f29 LinkedIn + Görsel + Video sayfalarında; eski yok", () => {
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.js\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.js?v=f37"], p);
  }
  for (const p of ["index.html", "en/index.html", "gorsel.html", "en/visual.html", "video.html", "en/video.html", "ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/hak-cip\.js\?v=[a-z0-9]+/g), ["/assets/hak-cip.js?v=f29"], p);
    assert.deepEqual(h.match(/\/assets\/studyo\.css\?v=[a-z0-9]+/g), ["/assets/studyo.css?v=f38"], p);
  }
});

test("değişmeyenler: fiyat/PRO_CAGRI, hak miktarı metinleri, kurgu-yayin dosyası bu fazda dokunulmadı (kaynak işaretleri)", () => {
  const H = oku("assets/hak-cip.js");
  assert.ok(H.includes("T('Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.','Each generation uses 1 credit; credits renew on the 1st of the month.')"));
  const blok = KURGU.slice(KURGU.indexOf("/* ══ LinkedIn gönderisine ekle (05.12)"), KURGU.indexOf("/* ══ LinkedIn bloğu sonu ══ */"));
  for (const yasak of ["innerHTML", ".style.", "fetch(", "PRO_CAGRI"]) assert.equal(blok.includes(yasak), false, yasak);
});
