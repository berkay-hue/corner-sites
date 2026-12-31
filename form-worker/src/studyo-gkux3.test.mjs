// node --test src/studyo-gkux3.test.mjs — 25.12 Görsel ve karusel gkux3 [ortak: studyo-kabuk.js + studyo-kurgu.js] "Görsel yok": brif sonucu anlatır.
// D3 / AK-A4-1: geri yüklemede görsel çipi formdaki radyodan değil sonuçtan (kurgu özeti) yazılır; sonKaydet q.scene_images'ı saklar,
//     sonUygula cfg.sonVer'den sonra brifi yeniden yazar; plan bilgisi geç gelse de kayıtlı seçim (gBek) erişim açılınca uygulanır.
// Y1: sonuç ekranında Görsel radyosu istekten farklıysa çip aynı kalır, "Ayarları değiştirdin" görünür (bekle/kilit/meşgulde karşılaştırma yok).
// DG-A3-2: slayt çipi ekrandaki sayıyı söyler ("6 slayt"); etiket 'Slayt'.
// K6: karusel kipinde kilit ipucu "Slaytlara Pexels fotoğrafı ekleme…" (Video'da "Sahnelere…" aynen). K7: EN Görsel'de "Privacy notice (KVKK)".
// Fonksiyonlar kaynaktan kesilip küçük sahte ortamda çalıştırılır (studyo-gkux1.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const KURGU = oku("assets/studyo-kurgu.js");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* tek fonksiyon: bildirimden sütun 0'daki ilk kapanışa kadar (arkasından bildirim gelmeyen bloklar için) */
function fn(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const j = src.indexOf("\n}", i + 1);
  return src.slice(i + 1, j + 2);
}

/* ---- sahte DOM: brif + form radyoları ---- */
function eleman(tag, o = {}) {
  const e = { tagName: tag, className: "", id: "", hidden: false, cocuk: [], attrs: {}, ...o };
  Object.defineProperty(e, "textContent", { get() { return e.cocuk.map((c) => (typeof c === "string" ? c : c.textContent)).join(""); }, set(v) { e.cocuk = v === "" ? [] : [String(v)]; } });
  e.appendChild = (c) => { e.cocuk.push(c.metinDugumu != null ? c.metinDugumu : c); return c; };
  e.getAttribute = (k) => (k in e.attrs ? e.attrs[k] : null);
  e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
  e.removeAttribute = (k) => { delete e.attrs[k]; };
  return e;
}
/* radyo grubu: [ad, [[değer, etiket, {kisa, gorselAd, kilit}]...], seçili] */
function sahteForm(gruplar) {
  const r = [], lab = {};
  for (const [ad, sec, secili] of gruplar) for (const [v, metin, ek = {}] of sec) {
    const id = ad + "-" + v, x = eleman("input", { name: ad, value: v, id, c: v === secili });
    if (ek.kilit) x.attrs["aria-disabled"] = "true";
    Object.defineProperty(x, "checked", { get() { return x.c; }, set(b) { if (b) r.forEach((y) => { if (y.name === ad) y.c = false; }); x.c = !!b; } });
    r.push(x);
    const l = eleman("label"); l.firstChild = { textContent: metin }; l.cocuk = [metin]; if (ek.gorselAd) l.gorselAd = { textContent: ek.gorselAd };
    lab[id] = l;
  }
  const form = {
    r,
    querySelectorAll(sel) { const m = sel.match(/name="([^"]+)"/); return r.filter((x) => x.name === m[1]); },
    querySelector(sel) {
      let m = sel.match(/^input\[name="([^"]+)"\]:checked$/); if (m) return r.find((x) => x.name === m[1] && x.checked) || null;
      m = sel.match(/^input\[name="([^"]+)"\]\[value="([^"]+)"\]$/); if (m) return r.find((x) => x.name === m[1] && x.value === m[2]) || null;
      m = sel.match(/^label\[for="([^"]+)"\]$/); if (m) return lab[m[1]] || null;
      return null;
    },
    sec(ad, v) { r.find((x) => x.name === ad && x.value === v).checked = true; },
    kilit(ad, v, b) { const x = r.find((y) => y.name === ad && y.value === v); if (b) x.attrs["aria-disabled"] = "true"; else delete x.attrs["aria-disabled"]; },
  };
  return form;
}
const GORSEL_G = (secili = "yok", video = false) => ["scene_images", [["yok", "Görselsiz"], ["stok", "", { gorselAd: "Görselli" }], ...(video ? [["video", "", { gorselAd: "Videolu" }]] : [])], secili];
const GORSEL_G_EN = (secili = "yok") => ["scene_images", [["yok", "No images"], ["stok", "", { gorselAd: "With images" }]], secili];
function brifOrtam({ vg = true, en = false, form, ozet, view = "sonuc", kartVar = true, q = null, sonGovde = null, konu = "", durum = "acik", mesgul = false } = {}) {
  const kn = eleman("p"), cl = eleman("ul"), dg = eleman("p", { hidden: true }), kt = eleman("p", { hidden: true }), yu = eleman("button");
  const fs = eleman("fieldset"); fs.attrs["data-durum"] = durum; if (mesgul) fs.attrs["aria-busy"] = "true";
  const ids = { "#brif-konu": kn, "#brif-cip": cl, "#brif-degisti": dg, "#brif-kota": kt, "#brif-yeniden": yu, "#gorsel-secim": fs };
  const d = { createElement: (t) => eleman(t), createTextNode: (t) => ({ metinDugumu: t }) };
  const D = { view, kartVar, son: q ? { q } : null, sonGovde, hakHata: "", mesgul: false };
  const Studyo = ozet === undefined ? {} : { kurguOzet: () => (typeof ozet === "function" ? ozet() : ozet) };
  const ctx = {
    D, VG: vg, VB: false, cfg: null, /* byux12a: cfg.brifCip kancası yok, Blog değil */ form, d, Array, String, JSON, window: { Studyo }, brifEl: null, /* gkux16: brifAd (özet adı) */
    T: (tr, e) => (en ? e : tr),
    $: (s, k) => {
      if (k === form) return form.querySelector(s);
      if (k && k.gorselAd !== undefined && s === ".st-gorsel-ad") return k.gorselAd;
      if (k && s === ".st-gorsel-ad") return k.gorselAd || null;
      if (ids[s]) return ids[s];
      if (s.startsWith("input[") || s.startsWith("label[")) return form.querySelector(s);
      return null;
    },
    el: (t, c, icerik) => { const e = eleman(t); if (c) e.className = c; if (icerik != null) e.textContent = icerik; return e; },
    konuDeger: () => konu,
    secili: (ad) => { const i = form.querySelector('input[name="' + ad + '"]:checked'); return i ? i.value : ""; },
    kotaBaslik: () => "Plan bilgisi alınamadı",
    kilitNeden: () => "", KILIT_SOZ: {}, /* kvux6: kayıt/ses kilidi yok */
  };
  const kod = ["function brifEtiket(", "function kurguOzet(", "function gorselOzet(", "var GORSEL_SEC=", "function gorselDegisti(", "function brifYaz0(", "function tekBicim(", "function brifAd("] /* gkux16: tek görsel çipi + özet adı */.map((b) => kes(KABUK, b)).join("\n");
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.f={brifYaz0:brifYaz0};", ctx);
  /* görünen: "Etiket: görünen metin" (ekran okuyucu metni ayrıysa yalnız aria-hidden kısa biçim); okunan: aria-hidden olmayan her şey */
  const gizli = (c) => typeof c === "object" && c.attrs && c.attrs["aria-hidden"] === "true";
  const metin = (c) => (typeof c === "string" ? c : c.textContent);
  const gorunen = (li) => { const gz = li.cocuk.find(gizli); return gz ? metin(li.cocuk[0]).split(": ")[0] + ": " + gz.textContent : li.textContent; };
  const cipler = () => { ctx.f.brifYaz0(); return cl.cocuk.map(gorunen); };
  const okunan = () => { ctx.f.brifYaz0(); return cl.cocuk.map((li) => li.cocuk.filter((c) => !gizli(c)).map(metin).join("")); };
  return { ctx, D, f: ctx.f, cipler, okunan, dg, fs, Studyo };
}
const KART_G = (secili = "7") => ["length", [["5", "5 slayt"], ["7", "7 slayt"], ["10", "10 slayt"]], secili];
const SEKTOR_G = ["sector", [["Genel", "Genel"], ["E-ticaret", "E-ticaret"]], "Genel"];

test("D3/DG-A3-2: sonuç ekranında çipler kurgu özetinden: '6 slayt', 'Görselli · 6/6'; etiket 'Slayt' (TR)", () => {
  const f = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("yok")]);
  const q = { topic: "Sepet terki", length: "7", sector: "Genel", scene_images: "stok" };
  const o = brifOrtam({ form: f, q, ozet: { sahne: 6, gorselli: 6, video: 0 }, durum: "bekle" });
  assert.deepEqual(o.cipler(), ["Slayt: 6 slayt", "Sektör: Genel", "Görsel: Görselli · 6/6"], "radyo 'yok' (plan bekleniyor) olsa da sonuç görselli");
  assert.equal(o.dg.hidden, true, "plan bilgisi beklenirken görsel karşılaştırılmaz");
  const p = brifOrtam({ form: f, q, ozet: { sahne: 7, gorselli: 0, video: 0 } });
  assert.deepEqual(p.cipler(), ["Slayt: 7 slayt", "Sektör: Genel", "Görsel: Görselsiz"]);
  const k = brifOrtam({ form: f, q, ozet: { sahne: 7, gorselli: 1, video: 0 } });
  assert.equal(k.cipler()[2], "Görsel: Görselli · 1/7", "deneme: yalnız ilk slaytta görsel");
});

test("EN: '6 slides', '1 slide', 'With images · 6/6', 'No images'; etiket 'Slides'", () => {
  const f = sahteForm([["length", [["7", "7 slides"]], "7"], ["sector", [["Genel", "General"]], "Genel"], GORSEL_G_EN("yok")]);
  const q = { topic: "Cart", length: "7", sector: "Genel" };
  assert.deepEqual(brifOrtam({ en: true, form: f, q, ozet: { sahne: 6, gorselli: 6, video: 0 } }).cipler(), ["Slides: 6 slides", "Sector: General", "Visuals: With images · 6/6"]);
  assert.deepEqual(brifOrtam({ en: true, form: f, q, ozet: { sahne: 1, gorselli: 0, video: 0 } }).cipler(), ["Slides: 1 slide", "Sector: General", "Visuals: No images"]);
});

test("üretim sürerken (yuk), sonuç yokken ya da kurgu yokken çipler eskisi gibi istekten/formdan", () => {
  const f = sahteForm([KART_G("10"), SEKTOR_G, GORSEL_G("stok")]);
  const ozet = { sahne: 6, gorselli: 0, video: 0 };
  const y = brifOrtam({ form: f, view: "yuk", sonGovde: { topic: "X", length: "10", sector: "Genel" }, ozet });
  assert.deepEqual(y.cipler(), ["Slayt: 10 slayt", "Sektör: Genel", "Görsel: Görselli"], "yükleniyor: istek");
  const n = brifOrtam({ form: f, kartVar: false, q: { topic: "X", length: "10" }, ozet });
  assert.deepEqual(n.cipler(), ["Slayt: 10 slayt", "Sektör: Genel", "Görsel: Görselli"]);
  const z = brifOrtam({ form: f, q: { topic: "X", length: "10" } });
  assert.deepEqual(z.cipler(), ["Slayt: 10 slayt", "Sektör: Genel", "Görsel: Görselli"], "S.kurguOzet yok (yedek liste)");
  const h = brifOrtam({ form: f, q: { topic: "X", length: "10" }, ozet: () => { throw new Error("x"); } });
  assert.equal(h.cipler()[0], "Slayt: 10 slayt", "özet hata verirse formdan");
  const s = brifOrtam({ form: f, q: { topic: "X", length: "10" }, ozet: { sahne: 0, gorselli: 0, video: 0 } });
  assert.equal(s.cipler()[0], "Slayt: 10 slayt", "boş özet sayılmaz");
});

test("Video: süre ve oran istekten; görsel çipi sonuçtan ('Videolu · 5/7 (3 klip)' karışıksa, 'Videolu · 7/7', 'Görselli · 7/7', 'Görselsiz')", () => {
  const f = sahteForm([["length", [["30", "30 sn"]], "30"], ["kr_oran", [["9:16", "9:16"]], "9:16"], GORSEL_G("yok", true)]);
  const q = { topic: "V", length: "30" };
  assert.deepEqual(brifOrtam({ vg: false, form: f, q, ozet: { sahne: 7, gorselli: 5, video: 3 } }).cipler(), ["Süre: 30 sn", "Oran: 9:16", "Görsel: Videolu · 5/7 (3 klip)"], "inceleme #4: karışık sonuç klip sayısını söyler");
  assert.equal(brifOrtam({ vg: false, form: f, q, ozet: { sahne: 7, gorselli: 7, video: 7 } }).cipler()[2], "Görsel: Videolu · 7/7", "hepsi klip: ek yok");
  assert.deepEqual(brifOrtam({ vg: false, form: f, q, ozet: { sahne: 7, gorselli: 7, video: 0 } }).cipler(), ["Süre: 30 sn", "Oran: 9:16", "Görsel: Görselli · 7/7"]);
  assert.deepEqual(brifOrtam({ vg: false, form: f, q, ozet: { sahne: 7, gorselli: 0, video: 0 } }).cipler(), ["Süre: 30 sn", "Oran: 9:16", "Görsel: Görselsiz"]);
});

test("Y1: sonuçta Görsel radyosu istekten farklıysa çip aynı, 'Ayarları değiştirdin' görünür; geri dönünce kalkar", () => {
  const f = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("stok")]);
  const q = { topic: "Sepet terki", length: "7", sector: "Genel", scene_images: "stok" };
  const o = brifOrtam({ form: f, q, konu: "Sepet terki", ozet: { sahne: 7, gorselli: 7, video: 0 } });
  o.cipler(); assert.equal(o.dg.hidden, true, "aynı seçim");
  f.sec("scene_images", "yok");
  assert.equal(o.cipler()[2], "Görsel: Görselli · 7/7", "çip sonucu anlatır");
  assert.equal(o.dg.hidden, false, "istekle form farklı");
  f.sec("scene_images", "stok"); o.cipler(); assert.equal(o.dg.hidden, true);
  // Görselsiz istek → Görselli seçimi de fark
  const g = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("stok")]);
  const p = brifOrtam({ form: g, q: { ...q, scene_images: "yok" }, konu: "Sepet terki", ozet: { sahne: 7, gorselli: 0, video: 0 } });
  p.cipler(); assert.equal(p.dg.hidden, false);
});

test("Y1 karşılaştırma yok: plan bekleniyor, istekteki seçenek kilitli, görsel eklenirken (aria-busy), istekte seçim yok, üretim sürerken", () => {
  const q = { topic: "K", length: "7", sector: "Genel", scene_images: "stok" };
  const ayni = { konu: "K", ozet: { sahne: 7, gorselli: 7, video: 0 } };
  const f1 = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("yok")]);
  const a = brifOrtam({ form: f1, q, durum: "bekle", ...ayni }); a.cipler(); assert.equal(a.dg.hidden, true, "bekle");
  const f2 = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("yok")]); f2.kilit("scene_images", "stok", true);
  const b = brifOrtam({ form: f2, q, durum: "kilit", ...ayni }); b.cipler(); assert.equal(b.dg.hidden, true, "kilit: kullanıcı değiştirmedi");
  const f3 = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("yok")]);
  const c = brifOrtam({ form: f3, q, mesgul: true, ...ayni }); c.cipler(); assert.equal(c.dg.hidden, true, "aria-busy");
  const e = brifOrtam({ form: f3, q: { topic: "K", length: "7", sector: "Genel" }, ...ayni }); e.cipler(); assert.equal(e.dg.hidden, true, "eski kayıt / Geçmiş: seçim bilinmiyor");
  const y = brifOrtam({ form: f3, view: "yuk", sonGovde: q, ...ayni }); y.cipler(); assert.equal(y.dg.hidden, true, "yükleniyor");
  // eski koşullar aynı: slayt sayısı farkı hâlâ uyarır
  const f4 = sahteForm([KART_G("10"), SEKTOR_G, GORSEL_G("stok")]);
  const l = brifOrtam({ form: f4, q, ...ayni }); l.cipler(); assert.equal(l.dg.hidden, false);
});

/* ---- yukle: istekteki görsel seçimi sonuçla saklanır, sunucuya gitmez ---- */
test("yukle: q.scene_images D.son.q ve sonKaydet'e girer; POST gövdesine ve cfg.goster'e girmez; radyosuz sayfada eklenmez", async () => {
  const kos = async (secim) => {
    const kayit = { post: null, goster: null, sonKaydet: null };
    const D = { istek: 0, mesgul: false, sonGovde: null, kartVar: false, son: null };
    const r = { ok: true, drafts: [{ scenes: [] }], draft_ids: [5] };
    const ctx = {
      D, T: (a) => a, T0: 0, Date, window: {},
      cfg: { yol: "/gen/video", ms: 1, goster: (rr, q) => { kayit.goster = JSON.parse(JSON.stringify(q)); } },
      secili: (ad) => (ad === "scene_images" ? secim : ""),
      sonBekBitir() {}, sonDegisti() {}, aktarimBitir() {}, gecBekBitir() {}, uretMesgul() {}, goster() {}, yukGoster() {}, yukBasla() {}, durum() {}, durdur() {}, tsSifirla() {}, $: () => null, hakAl() {}, depo() {}, gunAl: () => "", uretBitti() {},
      hataGoster() {}, hataIsle() {}, sonKoru() {}, kayitNot() {}, kayitHataEk: () => "",
      tsAl: () => Promise.resolve("tok"), post: (yol, q) => { kayit.post = JSON.parse(JSON.stringify(q)); return Promise.resolve(r); },
      sonKaydet: (rr, q) => { kayit.sonKaydet = JSON.parse(JSON.stringify(q)); },
    };
    vm.createContext(ctx);
    vm.runInContext(kes(KABUK, "function yukle(") + "\nthis.yukle=yukle;", ctx);
    ctx.yukle({ topic: "K", length: "7", kind: "carousel" });
    for (let i = 0; i < 6; i++) await new Promise((s) => setImmediate(s));
    return { kayit, D };
  };
  const a = await kos("stok");
  assert.equal("scene_images" in a.kayit.post, false, "sunucuya gitmez");
  assert.equal("scene_images" in a.kayit.goster, false, "sayfa modülü istek gövdesini görür");
  assert.equal(a.D.son.q.scene_images, "stok");
  assert.equal(a.kayit.sonKaydet.scene_images, "stok");
  assert.equal("scene_images" in a.D.sonGovde, false, "Yeniden dene gövdesi değişmez");
  const b = await kos("");
  assert.equal("scene_images" in b.D.son.q, false, "LinkedIn/Blog: alan yok");
});

/* ---- sonKaydet + sonUygula ---- */
test("AK-A4-1: sonKaydet q.scene_images'ı saklar (yalnız metin); sonUygula cfg.sonVer'den SONRA brifi yeniden yazar", () => {
  const ls = new Map(), sira = [];
  const D = { kartVar: false, son: null, sonKayit: null };
  const ctx = {
    D, JSON, Date, Array, Number, String, KONU_MAX: 300, konu: { value: "" },
    cfg: { kind: "carousel", sonVer: () => sira.push("sonVer"), goster: () => sira.push("goster"), sonAl: () => null },
    localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) },
    dilAl: () => "tr", konuSay: null, T: (a) => a, sonNotKaldir() {}, sonNot: () => sira.push("sonNot"), sonKoru() {}, sonTarih: () => "", durum() {}, sayacYaz() {}, konuSayacYaz() {},
    goster: () => sira.push("gosterGorunum"), kayitNot() {}, brifYaz: () => sira.push("brif"), kesikAcilis: () => "", // kvux8: eksik kopya açılış notu (studyo-kvux8 9c)
  };
  const kod = ["var GORSEL_SEC=", "function sonAnah(", "function sonAcik(", "function sonMedya(", "var sonDonuk=", "function sonYaz(", "function sonKaydet(", "function sonDegisti(", "function sonUygula("].map((b) => kes(KABUK, b)).join("\n");
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.f={sonKaydet:sonKaydet,sonUygula:sonUygula};", ctx);
  ctx.f.sonKaydet({ drafts: [{ a: 1 }], draft_ids: [9] }, { topic: "K", length: "7", sector: "Genel", tone: "samimi", scene_images: "stok", anon: "x", rid: "y" });
  const k = JSON.parse(ls.get("studyo-son-carousel"));
  assert.deepEqual(k.q, { topic: "K", sector: "Genel", tone: "samimi", length: "7", scene_images: "stok" });
  ctx.f.sonKaydet({ drafts: [{ a: 1 }] }, { topic: "K", scene_images: { kotu: 1 } });
  assert.equal("scene_images" in JSON.parse(ls.get("studyo-son-carousel")).q, false, "metin değilse alınmaz");
  assert.equal(ctx.f.sonUygula({ r: { drafts: [{}] }, q: k.q, media: { mode: "stok" } }, ""), true);
  assert.deepEqual(sira.slice(0, 4), ["goster", "gosterGorunum", "sonVer", "brif"], "kayıtlı medya uygulandıktan sonra brif");
  assert.equal(D.son.q.scene_images, "stok", "brif istekteki seçimi D.son.q'dan okur");
});

test("kabuk S.brifYaz dışa açık (S.brif ile aynı)", () => {
  assert.ok(KABUK.includes("hakYaz:hakYaz,brif:brifYaz,brifYaz:brifYaz,"));
});

/* ---- studyo-kurgu.js: özet, brif kancası, ertelenen görsel seçimi ---- */
function kurguOrtam({ durum = "bekle", depo = null, sahneler = null } = {}) {
  const kayit = { brif: 0, olay: 0, notYaz: 0 };
  const radyo = (v) => { const r = { value: v, c: v === "yok", attrs: {}, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, setAttribute(k, x) { this.attrs[k] = String(x); }, removeAttribute(k) { delete this.attrs[k]; }, dispatchEvent() { kayit.olay++; return true; } };
    Object.defineProperty(r, "checked", { get() { return r.c; }, set(b) { if (b) [gYok, gStok].forEach((y) => { if (y && y !== r) y.c = false; }); r.c = !!b; } }); return r; };
  const gYok = radyo("yok"), gStok = radyo("stok");
  const GS = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
  const ortam = { durum };
  const S = { brif: () => { kayit.brif++; }, depo: () => depo };
  const ctx = {
    S, GS, gYok, gStok, gVid: null, gNot: null, gSecili: "yok", gSon: "", GTK: "smc-gorsel-gorsel", st: sahneler ? { sahneler } : null,
    gDurum: () => ortam.durum, gMesgul: () => false, gNotYaz: () => { kayit.notYaz++; }, dby() {},
  };
  const kod = ["function gIsaretli(", "function gRadyo(", "var gBek=", "function gSec("].map((b) => kes(KURGU, b)).concat([fn(KURGU, "function gYaz(")], ["function kurguOzet(", "var BRIF_IZ=", "function brifTazele("].map((b) => kes(KURGU, b))).join("\n");
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.f={gSec:gSec,gYaz:gYaz,kurguOzet:kurguOzet,brifTazele:brifTazele,gBek:function(){return gBek}};", ctx);
  return { ctx, f: ctx.f, kayit, ortam, gYok, gStok, GS };
}

test("D3 31b: plan bilgisi beklenirken kayıtlı 'stok' ertelenir; erişim açılınca uygulanır, brif yenilenir, change olayı atılmaz", () => {
  const o = kurguOrtam({ durum: "bekle", depo: null });
  o.f.gSec("stok");
  assert.equal(o.gYok.checked, true, "bekle: radyo değişmez");
  assert.equal(o.f.gBek(), "stok");
  o.f.gYaz(); assert.equal(o.gYok.checked, true, "hâlâ bekleniyor");
  assert.equal(o.f.gBek(), "stok", "bekle: kayıtlı seçim düşmez");
  const b0 = o.kayit.brif;
  o.ortam.durum = "acik"; o.f.gYaz();
  assert.equal(o.gStok.checked, true, "erişim açıldı: kayıtlı seçim (depo boş olsa da)");
  assert.equal(o.f.gBek(), "");
  assert.ok(o.kayit.brif > b0, "brif yenilendi");
  assert.equal(o.kayit.olay, 0, "change atılmaz (otoDur/duyuru yan etkisi yok)");
  assert.equal(o.ctx.gSecili, "stok");
});

test("D3: kilit ya da görsel arama yoksa ertelenen seçim düşer; plan hatasında bekler; erişim açıksa hemen uygulanır", () => {
  const o = kurguOrtam({ durum: "bekle" });
  o.f.gSec("stok"); o.ortam.durum = "kilit"; o.f.gYaz();
  assert.equal(o.f.gBek(), ""); assert.equal(o.gYok.checked, true);
  o.ortam.durum = "acik"; o.f.gYaz();
  assert.equal(o.gYok.checked, true, "düşen seçim sonradan uygulanmaz");
  const h = kurguOrtam({ durum: "bekle" });
  h.f.gSec("stok"); h.ortam.durum = "hata"; h.f.gYaz();
  assert.equal(h.f.gBek(), "stok", "plan hatası: Yeniden dene ile açılabilir");
  h.ortam.durum = "acik"; h.f.gYaz(); assert.equal(h.gStok.checked, true);
  const a = kurguOrtam({ durum: "acik" });
  a.f.gSec("stok"); assert.equal(a.gStok.checked, true); assert.equal(a.f.gBek(), "");
  a.f.gSec("yok"); assert.equal(a.gYok.checked, true);
});

test("kurguOzet: slayt sayısı, görseli (fotoğraf/yüklenen/klip) olan slayt, klip sayısı; kurgu yoksa null", () => {
  assert.equal(kurguOrtam().f.kurguOzet(), null);
  const s = [{ gorsel: {} }, { bekleyen: {} }, { video: {} }, { vbekleyen: {} }, {}, { gorsel: {}, video: {} }];
  assert.deepEqual(JSON.parse(JSON.stringify(kurguOrtam({ sahneler: s }).f.kurguOzet())), { sahne: 6, gorselli: 5, video: 3 });
});

test("brifTazele: özet değişince (silme, görsel ekleme/kaldırma) S.brif bir kez; değişmeyince çağrılmaz", () => {
  const s = [{ gorsel: {} }, { gorsel: {} }, {}];
  const o = kurguOrtam({ sahneler: s, durum: "acik" });
  o.f.brifTazele(); assert.equal(o.kayit.brif, 1);
  o.f.brifTazele(); assert.equal(o.kayit.brif, 1, "aynı özet");
  s.pop(); o.f.brifTazele(); assert.equal(o.kayit.brif, 2, "slayt silindi");
  s[0].gorsel = null; o.f.brifTazele(); assert.equal(o.kayit.brif, 3, "görsel kaldırıldı");
});

test("kanca yerleri: guncelle ve gorselYenile sonunda brifTazele; S.kurguOzet dışa açık", () => {
  assert.match(kes(KURGU, "function guncelle("), /kayitZamanla\(\);brifTazele\(\);\n\}/);
  assert.match(kes(KURGU, "function gorselYenile("), /brifTazele\(\);\n\}/);
  assert.ok(KURGU.includes("S.kurguOzet=kurguOzet;"));
  // sonVer'deki gSec çağrısı aynı; radyo işleyicisi (change) dokunulmadı
  assert.ok(KURGU.includes("if(GS&&(m.mode==='video'||m.mode==='stok'||m.mode==='yok')&&(m.mode!=='video'||gVid)){try{S.depo(GTK,m.mode)}catch(e){}gSec(m.mode)}"));
});

/* ---- inceleme düzeltmeleri ---- */
test("inceleme #4: görsel çipi ekran okuyucuda cümle ('7 slaytın 7 tanesinde görsel var'); kısa biçim aria-hidden (TR/EN, Video klip)", () => {
  const f = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("stok")]);
  const q = { topic: "K", length: "7", sector: "Genel", scene_images: "stok" };
  assert.deepEqual(brifOrtam({ form: f, q, ozet: { sahne: 7, gorselli: 7, video: 0 } }).okunan(), ["Slayt: 7 slayt", "Sektör: Genel", "Görsel: Görselli, 7 slaytın 7 tanesinde görsel var"]);
  assert.equal(brifOrtam({ form: f, q, ozet: { sahne: 7, gorselli: 0, video: 0 } }).okunan()[2], "Görsel: Görselsiz", "görselsiz: kısa biçim yok, düz metin");
  const e = sahteForm([["length", [["7", "7 slides"]], "7"], ["sector", [["Genel", "General"]], "Genel"], GORSEL_G_EN("stok")]);
  assert.equal(brifOrtam({ en: true, form: e, q, ozet: { sahne: 7, gorselli: 1, video: 0 } }).okunan()[2], "Visuals: With images, 1 of 7 slides has visuals");
  assert.equal(brifOrtam({ en: true, form: e, q, ozet: { sahne: 1, gorselli: 1, video: 0 } }).okunan()[2], "Visuals: With images, 1 of 1 slide has visuals");
  const v = sahteForm([["length", [["30", "30 sn"]], "30"], ["kr_oran", [["9:16", "9:16"]], "9:16"], GORSEL_G("video", true)]);
  assert.equal(brifOrtam({ vg: false, form: v, q: { topic: "V" }, ozet: { sahne: 7, gorselli: 7, video: 4 } }).okunan()[2], "Görsel: Videolu, 7 sahnenin 7 tanesinde görsel var, 4 tanesi video klibi");
  const ve = sahteForm([["length", [["30", "30 s"]], "30"], ["kr_oran", [["9:16", "9:16"]], "9:16"], ["scene_images", [["yok", "No images"], ["video", "", { gorselAd: "With video" }]], "video"]]);
  const o = brifOrtam({ vg: false, en: true, form: ve, q: { topic: "V" }, ozet: { sahne: 7, gorselli: 7, video: 1 } });
  assert.equal(o.cipler()[2], "Visuals: With video · 7/7 (1 clip)");
  assert.equal(o.okunan()[2], "Visuals: With video, 7 of 7 scenes have visuals, 1 is a video clip");
});

test("inceleme #3: bozuk kayıttaki scene_images seçiciye girmez (hata yok, uyarı yok); sonKaydet yalnız yok|stok|video saklar", () => {
  const f = sahteForm([KART_G("7"), SEKTOR_G, GORSEL_G("stok")]);
  for (const kotu of ['a"b', "stok]", "", "VIDEO", 5]) {
    const o = brifOrtam({ form: f, konu: "K", q: { topic: "K", length: "7", sector: "Genel", scene_images: kotu }, ozet: { sahne: 7, gorselli: 7, video: 0 } });
    assert.doesNotThrow(() => o.cipler(), String(kotu));
    assert.equal(o.dg.hidden, true, String(kotu));
  }
  const ls = new Map();
  const ctx = { D: { sonKayit: null }, JSON, Date, Array, cfg: { kind: "carousel", sonVer() {}, sonAl: () => null }, dilAl: () => "tr", sonNotKaldir() {},
    localStorage: { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) } };
  vm.createContext(ctx);
  vm.runInContext(["var GORSEL_SEC=", "function sonAnah(", "function sonAcik(", "function sonMedya(", "var sonDonuk=", "function sonYaz(", "function sonKaydet("].map((b) => kes(KABUK, b)).join("\n") + "\nthis.k=sonKaydet;", ctx);
  for (const [v, var_] of [['a"b', false], ["stok", true], ["video", true], ["yok", true], ["foo", false]]) {
    ctx.k({ drafts: [{}] }, { topic: "K", scene_images: v });
    assert.equal("scene_images" in JSON.parse(ls.get("studyo-son-carousel")).q, var_, v);
  }
});

test("inceleme #1: plan bilgisi beklenirken ara kayıt (medyaAl) bekleyen seçimi yazar; bekleyen yoksa radyo/erişim kuralı aynı", () => {
  const kos = (gBek, tercih) => {
    const ctx = { st: { sahneler: [{ text: "a", sub: "" }], t: { template: "t", aspect: "4:5", ad: "", kulp: "", vurgu: "" }, aciklama: "" }, GS: {}, gBek, gTercih: () => tercih,
      VID: false, PX: "https://www.pexels.com", marka: {}, kirp: (x, n) => String(x == null ? "" : x).slice(0, n), kutDurum: () => false, varlikId: () => 0, varlikRef: () => 0,
      altTemiz: () => "", pxVid: () => false, pxSrc: () => false, pxSayfa: () => false, paletId: () => "p", sesVarsayilan: () => "", ridGecerli: () => false, boyutB: (o) => JSON.stringify(o).length, MB_HEDEF: 1e6, MEDYA_STR: 2000, JSON, Number, Math, String, window: {} };
    vm.createContext(ctx); vm.runInContext(fn(KURGU, "function medyaAl(") + "\nthis.m=medyaAl;", ctx);
    return ctx.m().mode;
  };
  assert.equal(kos("stok", "yok"), "stok", "kayıtlı Görselli korunur (stokVar false iken gTercih 'yok')");
  assert.equal(kos("", "yok"), "yok");
  assert.equal(kos("", "stok"), "stok");
});

test("inceleme #2: yeni taslak (geri yükleme değil) eski kaydın bekleyen görsel seçimini düşürür; geri yüklemede kalır", () => {
  const i = KURGU.indexOf("kok.addEventListener('studyo:taslak'");
  const blok = KURGU.slice(i, KURGU.indexOf("\n});", i));
  assert.match(blok, /sonDet=det;\n[^\n]*\n  if\(!det\.geri\)gBek='';\n  try\{kur\(det\);/);
  const o = kurguOrtam({ durum: "bekle" });
  o.f.gSec("stok"); assert.equal(o.f.gBek(), "stok");
  vm.runInContext("(function(det){if(!det.geri)gBek=''})({geri:true})", o.ctx); assert.equal(o.f.gBek(), "stok");
  vm.runInContext("(function(det){if(!det.geri)gBek=''})({})", o.ctx); assert.equal(o.f.gBek(), "");
  o.ortam.durum = "acik"; o.f.gYaz(); assert.equal(o.gYok.checked, true, "plan gelince eski seçim uygulanmaz");
});

test("K6: karusel kipinde kilit ipucu 'Slaytlara…', Video'da 'Sahnelere…' aynen; plan çağrısı aynı", () => {
  const ipucu = (vid, en) => {
    const el = (t, c, m) => { const e = { t, c, m: m == null ? "" : String(m), cocuk: [], appendChild(x) { this.cocuk.push(x); return x; }, setAttribute() {} }; return e; };
    const ctx = { el, ikon: () => ({}), MOD: vid ? "video" : "gorsel", VID: vid, T: (a, b) => (en ? b : a), denemeDurum: () => "", DENEME_BITTI: "x", PRO_CAGRI: "PRO", PRO_BAG: "/fiyatlar#pl-pro" };
    vm.createContext(ctx); vm.runInContext(kes(KURGU, "function kilitSatir(") + "\nthis.k=kilitSatir;", ctx);
    const k = ctx.k(0); return k.cocuk.find((x) => /kr-gorsel-ipucu/.test(x.c)).m;
  };
  assert.equal(ipucu(false, false), "Slaytlara Pexels fotoğrafı ekleme Pro ve Enterprise planlarında.");
  assert.equal(ipucu(false, true), "Adding Pexels photos to slides comes with the Pro and Enterprise plans.");
  assert.equal(ipucu(true, false), "Sahnelere Pexels fotoğrafı ekleme Pro ve Enterprise planlarında.");
  assert.equal(ipucu(true, true), "Adding Pexels photos to scenes comes with the Pro and Enterprise plans.");
  assert.ok(KURGU.includes("var PRO_CAGRI=T('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included')"), "fiyat metni aynı");
});

test("K7: EN Görsel'de bağlantı metni 'Privacy notice (KVKK)' (4 yer), eski metin yok; TR ve KVKK cümlesi aynı", () => {
  const EN = oku("en/visual.html"), TR = oku("gorsel.html");
  assert.equal(EN.split('<a href="/en/privacy">Privacy notice (KVKK)</a>').length - 1, 4);
  assert.equal(EN.includes("KVKK privacy notice"), false);
  assert.ok(EN.includes('<p class="st-kvkk">Your topic text is sent to an AI provider (USA) to write the draft; the draft and its topic are saved to your account’s history for 3 days. Don’t include personal data. <a href="/en/privacy">Privacy notice (KVKK)</a></p>'));
  assert.ok(TR.includes('<a href="/kvkk">KVKK Aydınlatma Metni</a></p>'));
  assert.ok(EN.includes('<span id="gs-uret-ad">Write carousel</span><span class="st-bedel">1 credit</span></button>'), "hak metni aynı (K8; gkux16 ad parçasına id)");
});

test("?v: studyo-kabuk.js f46 her stüdyo HTML'sinde (20), studyo-kurgu.js f39 Görsel + Video (TR + EN); eski sürüm yok", () => {
  const say = { kabuk: 0, kurgu: 0 };
  const gez = (dir, rel = "") => {
    for (const ad of readdirSync(new URL(dir, S))) {
      const p = rel + ad, u = new URL(dir + ad, S);
      if (statSync(u).isDirectory()) { if (!ad.startsWith(".")) gez(dir + ad + "/", p + "/"); continue; }
      if (!ad.endsWith(".html")) continue;
      const h = readFileSync(u, "utf8");
      for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f82", p); say.kabuk++; }
      for (const x of h.match(/\/assets\/studyo-kurgu\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kurgu.js?v=f107", p); say.kurgu++; }
    }
  };
  gez("");
  assert.deepEqual(say, { kabuk: 20, kurgu: 4 });
});
