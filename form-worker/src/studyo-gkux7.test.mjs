// node --test src/studyo-gkux7.test.mjs — 26.12 Görsel ve karusel gkux7 [ortak: kurgu-degis.js + studyo-kurgu-ek.js + studyo-kurgu.js:443]
// Dışa aktarma doğruluğu, tek duyuru, silmede Geri al (DG-A5-1, DG-A5-2, AK-A5-2, D7, AK-A3-5, GR-A3-7).
// a) pngAktar/hepsiAktar: başarı metni dürüst ("indirmesi başladı/başlatıldı", "indirildi" yok), tek duyuru (yalnız toast; S.durum yok),
//    aktarNot yalnız ilerlemede ("3 / 7 dosya…"), bitince boş; başlangıç ("7 slayt hazırlanıyor…") ayrı olay, bir kez S.durum; dosya adları smc-<slug>-NN.png aynı. Motor png_fail atınca kartta tek hata kutusu
//    (başlık + neden + "Kod: png_fail" + "Yeniden dene"), S.durum bir kez; Yeniden dene işi tekrar başlatır.
// b) Görsel kaynaklarını kopyala: tek bildirim (S.durum yok).
// c) sil: hemen uygulanır, kit bildirimi "N. slayt silindi." + "Geri al"; görsel bildirim kapanana dek bırakılmaz; Geri al aynı sıraya
//    görseliyle koyar; X ile kapanınca görsel bırakılır; ikinci silme öncekini kesinleştirir; Video'da klip aynı kurala uyar.
// d) tasi: odak aynı yöndeki düğmede kalır (uçta pasif olsa da), "Zaten en üstte." pasif düğmenin açıklamasında (S.durum'da tekrar yok);
//    ikinci Enter geri götürmez.
// İnceleme ekleri: kit "Geri al" bildirimi açıkken başarı kit bölgesine (bildir); hata kutusu görünür alana kaydırılır + kit hata ikonu;
//    videoAktar eski PNG hata kutusunu kapatır; kod png_fail / png_hata / indir_hata; Yeniden dene hatadaki slaytı indirir.
// e) KU: R.sira (slayt sayacı) canlı bölge değil. f) ?v.
// Dosyalar vm'de küçük sahte DOM ile çalıştırılır (studyo-gkux3.test.mjs / smc-kutuphane-k4-istemci.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KD = oku("assets/kurgu-degis.js");
const KE = oku("assets/studyo-kurgu-ek.js");
const KU = oku("assets/studyo-kurgu.js");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (tr, en) => tr;
const TEN = (tr, en) => en;

/* ---------- sahte DOM ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get innerText() { return this.hidden ? "" : [this._t, ...this.cocuk.filter((c) => !c.hidden).map((c) => c.innerText)].filter(Boolean).join("\n"); }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  remove() { if (this.parentNode) { this.parentNode.cocuk = this.parentNode.cocuk.filter((x) => x !== this); this.parentNode = null; } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f({ target: this })); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(sel) {
    const m = sel.match(/^\.kr-so-arac button:nth-child\((\d)\)$/);
    if (m) { const ar = this.cocuk.find((c) => c.sinifVar("kr-so-arac")); return ar ? ar.cocuk[+m[1] - 1] || null : null; }
    return this.querySelectorAll(sel)[0] || null;
  }
  querySelectorAll(sel) { const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k)); }
}
function belge() {
  const doc = { activeElement: null };
  doc.body = new E("body", doc);
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  return doc;
}
function el(doc) { return (tag, cls, metin) => { const e = new E(tag, doc, cls); if (metin != null) e.textContent = metin; return e; }; }
function dugmeF(doc) { return (cls, ik, metin, etiket) => { const b = new E("button", doc, "btn " + cls); if (metin) b.appendChild(new E("span", doc)).textContent = metin; if (etiket) b.setAttribute("aria-label", etiket); return b; }; }
const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
const pasifMi = (b) => b.getAttribute("aria-disabled") === "true";

/* ---------- a) kurgu-degis: pngAktar / hepsiAktar ---------- */
function kdOrtam({ vid = false, n = 7, tekRed = null, hepsiRed = null, en = false, indirKir = 0 } = {}) {
  const doc = belge(), K = { toast: [], durum: [], not: [], hata: [], indir: [], mesgul: [] };
  const st = { mesgul: false, slayt: 2, sahneler: Array.from({ length: n }, (_, i) => ({ text: "s" + i })), oynat: null };
  const M = {
    exportVideo: () => new Promise(() => {}),
    exportPng: () => (tekRed ? Promise.reject(tekRed) : Promise.resolve({ blob: "png" })),
    exportAllPng: () => (hepsiRed ? Promise.reject(hepsiRed) : Promise.resolve(st.sahneler.map((_, i) => ({ blob: i })))),
    videoFormat: () => null,
  };
  const KEapi = {
    aktarNot: (m, tur) => K.not.push([m || "", tur || ""]),
    aktarHata: (b, m, kod, fn, odak) => K.hata.push({ b: b || "", m, kod, fn, odak }),
    mesgul: (x) => { st.mesgul = x; K.mesgul.push(x); }, hataMetni: () => "x", ilerleYaz() {}, sure() {}, yerelBirak() {}, vidSekmeVar() {},
  };
  const ctx = { T: en ? TEN : T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st, M, KE: KEapi, R: { pngB: { id: "png" }, hepsiB: { id: "hepsi" } },
    S: { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m) },
    proje: () => ({}), slug: () => "sepet", iki: (x) => ("0" + x).slice(-2), indir: (b, ad) => { if (indirKir && K.indir.length >= indirKir) throw new Error("x"); K.indir.push(ad); }, bekle: () => Promise.resolve(), sahneNo: () => 0,
    tekil: (i) => (vid ? (i + 1) + ". sahne" : (i + 1) + ". slayt") };
  const window = {};
  vm.runInNewContext(KD, { window, Promise, AbortController, setTimeout, clearTimeout, document: doc });
  const api = window.ckModul["kurgu-degis"].kur(ctx);
  return { api, K, st };
}

test("a1) hepsiAktar: dürüst başarı metni, tek duyuru (toast; S.durum yok), ilerleme yalnız aktarNot'ta ve bitince boş; adlar aynı", async () => {
  const o = kdOrtam(); o.api.hepsiAktar(); await bekle(5);
  assert.deepEqual(o.K.indir, ["01", "02", "03", "04", "05", "06", "07"].map((x) => "smc-sepet-" + x + ".png"));
  assert.deepEqual(o.K.toast, ["7 dosyanın indirmesi başlatıldı; tarayıcı izin sorarsa “İzin ver”i seç."]);
  assert.deepEqual(o.K.durum, ["7 slayt hazırlanıyor…"], "başlangıç bir kez; başarı yalnız bildirimde (O5)");
  const notlar = o.K.not.map((x) => x[0]);
  assert.ok(notlar.includes("7 slayt hazırlanıyor…") && notlar.includes("3 / 7 dosya…") && notlar.includes("7 / 7 dosya…"), notlar.join(","));
  assert.equal(notlar.at(-1), "", "bitince not boşalır");
  assert.ok(!notlar.some((m) => /indirildi/.test(m)), "'indirildi' denmez");
  assert.ok(o.K.not.every((x) => x[1] === ""), "not tonu yok (ok/hata kutusu değil)");
  assert.deepEqual(o.K.mesgul, [true, false]);
  assert.equal(o.K.hata.at(0).b, "", "önceki hata kutusu gizlenir");
  const e = kdOrtam({ en: true }); e.api.hepsiAktar(); await bekle(5);
  assert.deepEqual(e.K.toast, ["Started downloading 7 files; if your browser asks, choose “Allow”."]);
  const t1 = kdOrtam({ en: true, n: 1 }); t1.api.hepsiAktar(); await bekle(5);
  assert.deepEqual(t1.K.toast, ["PNG download started."] /* gk2ux3: tek görselde tekil */); assert.equal(t1.K.not[0][0], "Preparing the image…"); assert.deepEqual(t1.K.indir, ["smc-sepet.png"]);
  assert.ok(t1.K.not.some((x) => x[0] === "1 / 1 file…")); assert.ok(e.K.not.some((x) => x[0] === "3 / 7 files…"));
});

test("a2) pngAktar: tek bildirim, dürüst metin, ad smc-<slug>-NN.png; Video'da sahne dili", async () => {
  const o = kdOrtam(); o.api.pngAktar(); await bekle(5);
  assert.deepEqual(o.K.indir, ["smc-sepet-03.png"]);
  assert.deepEqual(o.K.toast, ["3. slaytın PNG indirmesi başladı."]); assert.deepEqual(o.K.durum, []);
  assert.ok(!o.K.not.some((x) => x[0]), "not boş kalır");
  const v = kdOrtam({ vid: true }); v.api.pngAktar(); await bekle(5);
  assert.deepEqual(v.K.toast, ["1. sahnenin PNG indirmesi başladı."]); assert.deepEqual(v.K.indir, ["smc-sepet-01.png"]);
  const e = kdOrtam({ en: true }); e.api.pngAktar(); await bekle(5);
  assert.deepEqual(e.K.toast, ["Slide 3 PNG download started."]);
});

test("a3) png_fail: kartta tek hata kutusu (başlık + neden + kod + Yeniden dene), toast yok; Yeniden dene işi tekrar başlatır", async () => {
  const o = kdOrtam({ hepsiRed: new Error("png_fail") }); o.api.hepsiAktar(); await bekle(5);
  const h = o.K.hata.at(-1);
  assert.equal(h.b, "PNG dosyaları oluşturulamadı."); assert.equal(h.m, "Tarayıcı slaytları dosyaya çeviremedi."); assert.equal(h.kod, "png_fail");
  assert.equal(h.fn, o.api.hepsiAktar, "Yeniden dene aynı işi çağırır"); assert.equal(h.odak.id, "hepsi");
  assert.deepEqual(o.K.toast, []); assert.deepEqual(o.K.indir, []); assert.equal(o.K.not.at(-1)[0], "", "ilerleme notu temizlenir");
  assert.deepEqual(o.K.mesgul, [true, false]);
  const t = kdOrtam({ tekRed: new Error("png_fail") }); t.api.pngAktar(); await bekle(5);
  const th = t.K.hata.at(-1);
  assert.equal(th.b, "3. slaytın PNG’si oluşturulamadı."); assert.equal(th.kod, "png_fail"); assert.equal(th.odak.id, "png"); assert.deepEqual(t.K.toast, []);
  /* Yeniden dene hatadaki slaytı indirir (o an başka slayt seçili olsa da) */
  t.st.slayt = 0; th.fn(); await bekle(5); assert.ok(t.K.hata.length >= 2);
  const r2 = kdOrtam(); r2.st.slayt = 4; r2.api.pngAktar(2); await bekle(5); assert.deepEqual(r2.K.indir, ["smc-sepet-03.png"]);
  const r3 = kdOrtam(); r3.api.pngAktar({ type: "click" }); await bekle(5); assert.deepEqual(r3.K.indir, ["smc-sepet-03.png"], "sayı değilse seçili slayt");
  const v = kdOrtam({ vid: true, tekRed: new Error("png_fail") }); v.api.pngAktar(); await bekle(5); assert.equal(v.K.hata.at(-1).b, "1. sahnenin PNG’si oluşturulamadı.");
  const ve = kdOrtam({ en: true, tekRed: new Error("png_fail") }); ve.api.pngAktar(); await bekle(5); assert.equal(ve.K.hata.at(-1).b, "Couldn’t create the PNG for slide 3.");
  /* motorun png_fail'i dışındaki düşüş (kirli tuval, ready reddi) → png_hata; ham mesaj gösterilmez */
  const g = kdOrtam({ hepsiRed: new Error("Bir şey <b>oldu</b>") }); g.api.hepsiAktar(); await bekle(5);
  assert.equal(g.K.hata.at(-1).kod, "png_hata"); assert.ok(!/oldu/.test(JSON.stringify(g.K.hata)));
  const gs = kdOrtam({ tekRed: Object.assign(new Error("tainted"), { name: "SecurityError" }) }); gs.api.pngAktar(); await bekle(5); assert.equal(gs.K.hata.at(-1).kod, "png_hata");
  /* indirme zinciri yarıda kalırsa: kaç dosyanın başladığı söylenir, "oluşturulamadı" denmez */
  const y = kdOrtam({ indirKir: 2 }); y.api.hepsiAktar(); await bekle(5);
  const yh = y.K.hata.at(-1); assert.equal(yh.b, "İndirme yarıda kaldı."); assert.equal(yh.m, "2 / 7 dosyanın indirmesi başladı; gerisi başlatılamadı."); assert.equal(yh.kod, "indir_hata");
  assert.equal(yh.fn, y.api.hepsiAktar); assert.deepEqual(y.K.toast, []); assert.deepEqual(y.K.mesgul, [true, false]);
  const g2 = kdOrtam({ hepsiRed: null }); g2.api.hepsiAktar(); await bekle(5); assert.equal(g2.K.hata.filter((x) => x.b).length, 0);
});

test("a4) videoAktar: başlarken eski PNG hata kutusu kapanır (duyurusuna dokunulmaz)", async () => {
  const o = kdOrtam({ vid: true }); o.api.videoAktar(); await bekle(5);
  /* kvux4: kayıt desteklenmiyorsa (sahte M.videoFormat null) ikinci çağrı kvux4 hata kutusudur (studyo-kvux4.test.mjs) */
  assert.equal(o.K.hata[0].b, "");
  assert.ok(/function videoAktar\(gecti\)\{\n  if\(ctx\.st\.mesgul\)return;\n  aktarHata\(''\);/.test(KD));
});

/* ---------- b, c, d) studyo-kurgu-ek ---------- */
function keOrtam({ vid = false, n = 7, en = false, kit = true } = {}) {
  const doc = belge(), K = { toast: [], durum: [], kitToast: [], yerel: [], varlik: [], vidBirak: [], git: [], kopya: [] };
  const window = { addEventListener() {}, Studyo: {} };
  const sahne = (i) => ({ text: "s" + i, sub: "", gorsel: i === 5 ? { yerel: true, src: "blob:x/" + i, img: { id: i } } : i === 4 ? { kaynak: "varlik", varlik: 44 } : null, video: vid && i === 3 ? { el: { pause() { K.pause = (K.pause || 0) + 1; } }, hazir: true } : null });
  const st = { mesgul: false, slayt: 0, sahneler: Array.from({ length: n }, (_, i) => sahne(i)) };
  const liste = new E("ol", doc); doc.body.appendChild(liste);
  function listeKur() {
    liste.cocuk = []; const m = st.sahneler.length;
    st.sahneler.forEach((s, i) => {
      const li = new E("li", doc, "kr-sahne-o"); li.attrs["data-i"] = String(i); li.s = s;
      const ar = new E("div", doc, "kr-so-arac"); const yu = new E("button", doc), as = new E("button", doc);
      pasif(yu, i === 0); pasif(as, i === m - 1); ar.appendChild(yu); ar.appendChild(as); li.appendChild(ar);
      li.ta = li.appendChild(new E("textarea", doc)); liste.appendChild(li);
    });
  }
  liste.querySelector = (sel) => {
    const m = sel.match(/^\[data-i="(\d+)"\]( textarea)?$/); if (m) { const li = liste.cocuk[+m[1]]; return li ? (m[2] ? li.ta : li) : null; }
    return null;
  };
  listeKur();
  const ekle = new E("button", doc);
  const bolge = new E("div", doc, "ck-toast-bolge"); doc.body.appendChild(bolge);
  const mos = [];
  class MO { constructor(f) { this.f = f; mos.push(this); } observe() {} disconnect() { this.f = null; } }
  const tetikle = () => mos.forEach((m) => m.f && m.f([]));
  const ck = kit ? { toast(o) {
    const t = new E("div", doc, "ck-toast"); K.kitToast.push(o); if (!o.eylemFn) return { el: t, kapat() {} }; bolge.appendChild(t);
    const api = { el: t, kapandi: false, kapat() { if (api.kapandi) return; api.kapandi = true; t.setAttribute("data-cikis", ""); tetikle(); t.remove(); tetikle(); } };
    t.eylem = () => { o.eylemFn(); api.kapat(); }; t.kapatX = () => api.kapat(); return api;
  } } : undefined;
  window.ck = ck; window.MutationObserver = MO;
  const ctx = { T: en ? TEN : T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st, el: el(doc), dugme: dugmeF(doc), ikon: () => new E("svg", doc), pasif, pasifMi, dby() {}, nedenP() {},
    S: { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m), kopyala: (m, ok) => { K.kopya.push(m); ok(); } },
    M: { videoFormat: () => (vid ? { ext: "webm" } : null) }, R: { liste, ekle }, listeKur, kartAc() {} /* dalga3f: 7 slaytta (eşiğin altında) kart kapanmaz */, guncelle() {}, oynatYaz() {},
    slaytGit: (j) => { st.slayt = j; K.git.push(["slayt", j]); }, sahneyeGit: (j) => K.git.push(["sahne", j]),
    tekil: (i) => (vid ? (en ? "Scene " + (i + 1) : (i + 1) + ". sahne") : (en ? "Slide " + (i + 1) : (i + 1) + ". slayt")), tekilK: (i) => (vid ? (en ? "Scene " + (i + 1) : (i + 1) + ". sahne") : (en ? "Slide " + (i + 1) : (i + 1) + ". slayt")).toLocaleLowerCase("en-US"),
    kaynakMetni: () => "Foto: Ayşe (Pexels)", AZ: false, vidBirak: (v) => K.vidBirak.push(v), varlikBirak: (id) => K.varlik.push(id), stokVar: () => true, denemeDurum: () => "",
    MESGUL_NEDEN: "", kutDurum: () => false, marka: {}, $: () => null };
  const g = { window, document: doc, MutationObserver: MO, URL: { revokeObjectURL: (u) => K.yerel.push(u) }, Promise, setTimeout, clearTimeout };
  vm.runInNewContext(KE, g);
  const api = window.Studyo.kurguEk(ctx);
  return { api, K, st, liste, doc, ctx, ekle, sonToast: () => bolge.cocuk.at(-1) || null };
}

test("b1) aktarKur: hata kutusu kit ck-uyari--hata, rolsüz, kod yalnız ck-durum__kod; aktarHata bir kez duyurur, Yeniden dene çalışır", () => {
  /* gkux9: Görsel'de İndir eylem satırında (indirKur, KU sırası: önce satır, sonra durum bloğu) */
  const o = keOrtam(); o.doc.body.appendChild(o.api.indirKur()); const k = o.api.aktarKur(); o.doc.body.appendChild(k);
  const hk = k.querySelector("kr-aktar-hata");
  assert.ok(hk && hk.sinifVar("ck-uyari") && hk.sinifVar("ck-uyari--hata")); assert.equal(hk.hidden, true); assert.equal(hk.getAttribute("role"), null, "rol yok: tek duyuru S.durum'dan");
  assert.equal(hk.cocuk[0].tagName, "SVG", "kit hata ikonu (.ck-uyari > .ck-ikon) gövdeden önce");
  assert.ok(KE.includes("hk.appendChild(ikon('uyari','ck-ikon'))") && /uyari:'M12 3a9 9/.test(KU));
  const kay = []; hk.scrollIntoView = (x) => kay.push(x);
  let cagri = 0; const odak = o.ctx.R.indirB; /* gkux17: ana parça (Tümü PDF); R.hepsiB artık menü öğesi */
  o.api.aktarHata("PNG dosyaları oluşturulamadı.", "Tarayıcı slaytları dosyaya çeviremedi.", "png_fail", () => cagri++, odak);
  assert.equal(hk.hidden, false); assert.equal(JSON.stringify(kay), JSON.stringify([{ block: "nearest", behavior: "smooth" }]), "kutu görünür alana yakın kaydırılır");
  assert.equal(hk.querySelector("ck-uyari__baslik").textContent, "PNG dosyaları oluşturulamadı.");
  assert.equal(hk.querySelector("ck-durum__kod").textContent, "Kod: png_fail");
  assert.equal(hk.querySelector("ck-uyari__eylem").hidden, false);
  const yd = hk.querySelector("kr-aktar-yeniden"); assert.ok(yd.sinifVar("btn-cizgi"), "çizgili düğme (amber değil)"); assert.equal(yd.textContent, "Yeniden dene");
  assert.deepEqual(o.K.durum, ["PNG dosyaları oluşturulamadı. Tarayıcı slaytları dosyaya çeviremedi."]); assert.deepEqual(o.K.toast, []);
  yd.focus(); yd.click();
  assert.equal(cagri, 1); assert.equal(hk.hidden, true); assert.equal(o.doc.activeElement, odak, "odak gizlenen kutudan işin düğmesine döner");
  o.st.mesgul = true; o.api.aktarHata("X", "", "png_fail", () => cagri++, odak); hk.querySelector("kr-aktar-yeniden").click(); assert.equal(cagri, 1, "meşgulken çalışmaz");
  assert.equal(hk.querySelector("ck-uyari__metin").hidden, true, "neden yoksa satır gizli");
  const e = keOrtam({ en: true }); const ke = e.api.aktarKur(); e.api.aktarHata("Couldn’t create the PNG.", "", "png_fail", () => {});
  assert.equal(ke.querySelector("ck-durum__kod").textContent, "Code: png_fail"); assert.equal(ke.querySelector("kr-aktar-yeniden").textContent, "Try again");
});

test("b2) Görsel kaynaklarını kopyala: tek bildirim, S.durum yok", () => {
  const o = keOrtam(); const k = o.api.kaynakKur();
  k.querySelector("kr-kaynak-kopya").click();
  assert.deepEqual(o.K.kopya, ["Foto: Ayşe (Pexels)"]); assert.deepEqual(o.K.toast, ["Görsel kaynakları kopyalandı."]); assert.deepEqual(o.K.durum, []);
});

test("b3) kit 'Geri al' bildirimi açıkken başarı kit bölgesine gider (üst üste binmez); kapanınca yine kabuk bildirimi", () => {
  const o = keOrtam(); const k = o.api.kaynakKur(); o.api.sil(5);
  k.querySelector("kr-kaynak-kopya").click();
  assert.deepEqual(o.K.toast, [""]); assert.equal(JSON.stringify(o.K.kitToast.at(-1)), JSON.stringify({ metin: "Görsel kaynakları kopyalandı.", tur: "basari" })); assert.deepEqual(o.K.durum, []);
  o.api.bildir("3. slaytın PNG indirmesi başladı."); assert.equal(JSON.stringify(o.K.kitToast.at(-1)), JSON.stringify({ metin: "3. slaytın PNG indirmesi başladı.", tur: "basari" }));
  o.sonToast().kapatX(); o.api.bildir("x"); assert.deepEqual(o.K.toast, ["", "x"]);
  assert.ok(KD.includes("bildir=KE.bildir||S.toast") && !/S\.toast\(/.test(KD.slice(KD.indexOf("function pngAktar("), KD.indexOf("/* ---- görsel değiştir"))));
});

test("c1) sil: hemen uygulanır, kit bildirimi '6. slayt silindi.' + 'Geri al'; görsel bildirim kapanana dek bellekte", () => {
  const o = keOrtam(); const s5 = o.st.sahneler[5];
  o.api.sil(5);
  assert.equal(o.st.sahneler.length, 6); assert.ok(!o.st.sahneler.includes(s5));
  assert.equal(o.K.kitToast.length, 1); const t = o.K.kitToast[0];
  assert.equal(t.metin, "6. slayt silindi."); assert.equal(t.eylem, "Geri al"); assert.equal(typeof t.eylemFn, "function");
  assert.deepEqual(o.K.durum, [], "tek duyuru: bildirim kendi canlı bölgesinden"); assert.deepEqual(o.K.toast, [""], "açık kabuk bildirimi kapanır (üst üste binmez)");
  assert.deepEqual(o.K.yerel, [], "blob bildirim açıkken bırakılmaz");
  assert.equal(o.doc.activeElement, o.liste.cocuk[5].ta, "odak aynı yerdeki slaytın metninde"); assert.equal(t.odakGeri, o.liste.cocuk[5].ta);
  /* Geri al: aynı sıraya, aynı görselle */
  o.sonToast().eylem();
  assert.equal(o.st.sahneler.length, 7); assert.equal(o.st.sahneler[5], s5); assert.equal(o.st.sahneler[5].gorsel.img.id, 5, "görsel kırık değil");
  assert.deepEqual(o.K.yerel, []); assert.deepEqual(o.K.git.at(-1), ["slayt", 5]);
  assert.equal(o.doc.activeElement, o.liste.cocuk[5].ta); assert.deepEqual(o.K.durum, ["6. slayt geri geldi."]);
  assert.equal(o.sonToast(), null, "bildirim kapandı");
  const e = keOrtam({ en: true }); e.api.sil(2); assert.equal(e.K.kitToast[0].metin, "Slide 3 deleted."); assert.equal(e.K.kitToast[0].eylem, "Undo");
});

test("c2) sil: bildirim X ile kapanınca görsel bırakılır (yerel blob + kütüphane varlığı); ikinci silme öncekini kesinleştirir", () => {
  const o = keOrtam();
  o.api.sil(5); o.sonToast().kapatX();
  assert.deepEqual(o.K.yerel, ["blob:x/5"]); assert.equal(o.st.sahneler.length, 6);
  o.api.sil(4); assert.deepEqual(o.K.varlik, []);
  o.api.sil(0); assert.deepEqual(o.K.varlik, [44], "yeni silme bekleyen silmeyi bitirir");
  assert.equal(o.K.kitToast.length, 3); assert.equal(o.sonToast().parentNode.cocuk.length, 1, "aynı anda tek silme bildirimi");
  /* eski bildirimin Geri al'ı artık bir şey yapmaz */
  o.K.kitToast[1].eylemFn(); assert.equal(o.st.sahneler.length, 4);
});

test("c3) sil: yeni kurgu kurulunca (aktarKur) bekleyen silme kesinleşir; kurgu değiştiyse Geri al geri koymaz; liste doluysa söyler", () => {
  const o = keOrtam(); o.api.sil(5); o.api.aktarKur();
  assert.deepEqual(o.K.yerel, ["blob:x/5"]); assert.equal(o.sonToast(), null);
  const b = keOrtam(); b.api.sil(5); const t = b.K.kitToast[0]; b.ctx.st = { sahneler: [] };
  t.eylemFn(); assert.deepEqual(b.K.yerel, ["blob:x/5"]);
  const c = keOrtam(); c.api.sil(5); pasif(c.ekle, true); c.K.kitToast[0].eylemFn();
  assert.equal(c.st.sahneler.length, 6); assert.deepEqual(c.K.toast, ["", "Liste dolu; 6. slayt geri alınamadı."]); assert.deepEqual(c.K.yerel, ["blob:x/5"]);
  const d = keOrtam({ n: 1 }); d.api.sil(0); assert.equal(d.st.sahneler.length, 1, "son öğe silinmez"); assert.equal(d.K.kitToast.length, 0);
});

test("c4) sil: kit toast'u yoksa eski davranış (hemen bırakılır, S.durum)", () => {
  const o = keOrtam({ kit: false }); o.api.sil(5);
  assert.deepEqual(o.K.yerel, ["blob:x/5"]); assert.deepEqual(o.K.durum, ["6. slayt silindi."]);
});

test("c5) Video eşi: sahne silinince klip durur ama bırakılmaz; Geri al klibiyle aynı sıraya, sahneyeGit; kapanınca vidBirak", () => {
  const o = keOrtam({ vid: true, n: 5 }); const s3 = o.st.sahneler[3], v = s3.video.el;
  o.api.sil(3);
  assert.equal(o.K.kitToast[0].metin, "4. sahne silindi."); assert.equal(o.K.pause, 1); assert.deepEqual(o.K.vidBirak, []);
  o.sonToast().eylem(); assert.equal(o.st.sahneler[3], s3); assert.equal(s3.video.el, v); assert.deepEqual(o.K.git.at(-1), ["sahne", 3]);
  assert.deepEqual(o.K.durum, ["4. sahne geri geldi."]);
  o.api.sil(3); o.sonToast().kapatX(); assert.deepEqual(o.K.vidBirak, [v]); assert.equal(s3.video, null);
});

test("d1) tasi: odak aynı yöndeki düğmede kalır; uçta pasif olsa da orada, 'Zaten en üstte.' açıklamada (tekrar yok); ikinci Enter geri götürmez", () => {
  const o = keOrtam();
  o.api.tasi(1, -1, "yukari");
  assert.equal(o.st.sahneler[0].text, "s1"); const yu = o.liste.cocuk[0].querySelector(".kr-so-arac button:nth-child(1)");
  assert.equal(o.doc.activeElement, yu, "odak yukarı düğmesinde (pasif)"); assert.ok(pasifMi(yu));
  assert.deepEqual(o.K.durum, ["2. slayt artık 1. sırada."], "uç açıklaması pasif düğmenin aria-describedby'ında okunur");
  assert.ok(KU.includes("[yu,i===0,'yu',T('Zaten en üstte.','Already at the top.')]")); assert.deepEqual(o.K.git, [["slayt", 0]]);
  /* ikinci Enter: pasif düğmenin tıklaması kurgu tarafında yutulur (listeCiz: if(!pasifMi(yu))) → sıra aynı */
  assert.ok(KU.includes("yu.addEventListener('click',function(){if(!pasifMi(yu))tasi(i,-1,'yukari')})"));
  o.api.tasi(4, 1, "asagi");
  assert.equal(o.doc.activeElement, o.liste.cocuk[5].querySelector(".kr-so-arac button:nth-child(2)")); assert.equal(o.K.durum.at(-1), "5. slayt artık 6. sırada.");
  o.api.tasi(5, 1, "asagi"); assert.equal(o.K.durum.at(-1), "6. slayt artık 7. sırada.");
  assert.equal(o.doc.activeElement, o.liste.cocuk[6].querySelector(".kr-so-arac button:nth-child(2)"));
  const e = keOrtam({ en: true }); e.api.tasi(1, -1, "yukari"); assert.equal(e.K.durum[0], "Slide 2 is now number 1.");
  const v = keOrtam({ vid: true, n: 4 }); v.api.tasi(1, -1, "yukari"); assert.deepEqual(v.K.git, [["sahne", 0]]); assert.equal(v.K.durum[0], "2. sahne artık 1. sırada.");
});

/* ---------- e) KU:443 ---------- */
test("e1) KU: slayt sayacı (R.sira) canlı bölge değil; sayaç görsel kalır, uçtaki ok açıklaması aynı", () => {
  const sat = KU.split("\n").find((l) => l.includes("R.sira=el("));
  assert.ok(sat && !/aria-live/.test(sat), sat);
  assert.ok(KU.includes("dby(R.onceki,R.sira.id,st.slayt<=0);dby(R.sonraki,R.sira.id,st.slayt>=n-1);"));
  assert.ok(!/R\.sira\.setAttribute\('aria-live'/.test(KU));
});

test("e2) kaynak: CSP uyumu (innerHTML/satır içi stil yok), motor ve PNG adları değişmedi", () => {
  const kd = KD.replace(/\/\*[\s\S]*?\*\//g, ""), ke = KE.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const s of [kd, ke]) assert.ok(!/innerHTML|\.style\.(?!setProperty)|confirm\(|alert\(/.test(s));
  assert.ok(KD.includes("indir(b,'smc-'+slug()+(tk?'':'-'+iki(i+1))+'.png')") /* gkux16: tek görselde sırasız ad */ && KD.includes("indir(b,'smc-'+s+(tk?'':'-'+iki(i+1))+'.png')") /* gk2ux3 */);
  const basari = KD.slice(KD.indexOf("function pngAktar("), KD.indexOf("/* gkux17 (K2")); /* PDF yolu studyo-gkux17.test.mjs */
  assert.ok(!/indirildi|downloaded as PNG/.test(basari), "PNG yolunda 'indirildi' yok");
  assert.deepEqual(basari.match(/S\.durum\([^)]*\)/g), ["S.durum(hz)"], "PNG yolunda tek S.durum: hepsiAktar başlangıcı (hata duyurusu aktarHata'da)");
  const motor = oku("assets/studyo-motor.js"); assert.ok(motor.includes("rej(new Error('png_fail'))"));
});

/* ---------- f) ?v ---------- */
test("f1) ?v: studyo-kurgu.js f39 + studyo-kurgu-ek.js f11 (Görsel + Video, TR + EN); tembel kurgu-degis.js f6 (gkux10); eski yok", () => {
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.js\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.js?v=f102"], p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu-ek\.js\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu-ek.js?v=f51"], p);
  }
  assert.match(KU, /var MV=\{'kurgu-degis\.js':'f29',/);
});
