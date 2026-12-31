// node --test src/studyo-kvux2.test.mjs — 26.12 Kısa video kvux2 [kabuk + ortak + ortak-VID: K + MD + KU] (kvux YOL §1 kvux2).
// DG-A1: sunucu hatasından sonra "Tekrar dene" aynı rid ile gider (D.rid korunur; yeni rid yalnız başarıdan sonra). Sunucu faturalı başarısız
//     denemeden sonra aynı rid'e tek ücretsiz tekrar açar, rid kullanılmışsa normal ücrete kendisi düşer (sunucu değişmedi). Düğme etiketi
//     ve #hata-hak metni aynen. Kabuk ortak: Video, Görsel, LinkedIn, Instagram, Reels ve Blog aynı yoldan (sahte uç: iki kez 500 llm_fail
//     charged:true → ikinci gövdede rid aynı; başarıdan sonra yeni rid).
// Y1: brif tetiği "Düzenle" → "Konu ve ayarlar" (EN "Topic & settings"); çekmece başlığı iki dalda (Video, Görsel karusel/tek) aynı ad;
//     #brif-duzenle kimliği ve davranışı aynı; kilit nedenindeki yönerge yeni adı söyler.
// AK-C2: Video ve Görsel cfg uretSonuc ['Yeniden üret','Regenerate'] (bedel çipi aynen); Görsel biçim seçimi düğme adını yazınca sonuç
//     varken yine "Yeniden üret", sonuç kalkınca son seçimin adı.
// AK-D2: "Yayınla / Paylaş" Video'da da: sıra İndir | Yayınla / Paylaş | Medyayı değiştir | Oran; birincil yalnız İndir; tık odak .kr-yy-baslik.
// Fonksiyonlar kaynaktan kesilip küçük sahte ortamda çalışır (studyo-gkux14.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kabuk.js");
const MD = oku("assets/studyo-medya.js");
const KU = oku("assets/studyo-kurgu.js");
const KE = oku("assets/studyo-kurgu-ek.js");
const GEN = readFileSync(new URL("./generate.js", import.meta.url), "utf8");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}
const bekleMikro = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

/* ---- sahte DOM öğesi (gkux14 domOge'nin küçüğü) ---- */
function oge(tag, id) {
  const o = {
    tagName: String(tag).toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, type: "", dinle: {}, tabIndex: 0, odak: 0,
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle(c, b) { if (b) this._s.add(c); else this._s.delete(c); } },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, tikla() { (this.dinle.click || []).forEach((f) => f({})); },
    appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    get firstChild() { return this.children[0] || null; },
    focus() { o.odak++; },
    querySelector(sel) { const c = sel.replace(/^\./, ""); const ara = (x) => { for (const y of x.children) { if (y.classList.contains(c)) return y; const r = ara(y); if (r) return r; } return null; }; return ara(o); },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; },
  };
  return o;
}

/* =====================================================================================================================
   DG-A1: Yeniden dene aynı rid (kabuk yukle + istekKur + hataIsle + hataGoster + tekrarKur gerçek kaynaktan)
   ===================================================================================================================== */
const RID_KOD = ["var HATA=", "function istekKur(", "function yukle(", "function hataIsle(", "function hataGoster(", "function tekrarKur("].map((b) => kes(K, b)).join("\n");
const SAYFALAR = [
  { ad: "Video", yol: "/gen/video", kind: "video" }, { ad: "Görsel", yol: "/gen/video", kind: "carousel" }, { ad: "LinkedIn", yol: "/gen/linkedin" },
  { ad: "Instagram", yol: "/gen/instagram", kind: "caption" }, { ad: "Reels", yol: "/gen/instagram", kind: "reels" }, { ad: "Blog", yol: "/gen/blog" },
];
/* yanitlar: sıradaki her post için {hata:{...}} ya da {ok:{...}} */
function ridOrtam({ sayfa, yanitlar, en = false }) {
  const E = {}; for (const id of ["hata-baslik", "hata-metin", "hata-hak", "hata-tekrar", "hata-kod", "yuk-metin"]) E["#" + id] = oge(id === "hata-tekrar" ? "button" : "p", id);
  E["#d-hata .st-simge"] = oge("span");
  const K2 = { govde: [], goster: [], hataSay: 0, sayac: 0 };
  let sira = 0;
  const cfg = { yol: sayfa.yol, ms: 70000, kind: sayfa.kind, yuk: [[0, "Yazılıyor…", "Writing…"]], goster() { K2.goster.push("cfg"); }, govde(q) { if (sayfa.kind) q.kind = sayfa.kind; } };
  const uuid = () => "00000000-0000-4000-8000-" + String(++K2.sayac).padStart(12, "0");
  const ctx = {
    D: { anon: null, left: 27, cap: 40, hakBilinmez: false, rid: null, deneme: 0, kartVar: false, istek: 0, plan: null }, cfg, T: (tr, e) => (en ? e : tr), $: (s) => E[s] || null,
    window: {}, Date, JSON, Object, Promise, Array, Math, form: null, hedef: null, stil: null, STIL_MAX: 1500, T0: 0,
    anonAl: () => "anon-1", uuid, dilAl: () => (en ? "en" : "tr"), konuDeger: () => "Sepet terkini azaltmak", secili: () => "", retAl: () => null,
    sonBekBitir() {}, sonDegisti() {}, aktarimBitir() {}, gecBekBitir() {}, uretMesgul() {}, goster: (v) => K2.goster.push(v), yukGoster() {}, yukBasla() {}, durum() {}, durdur() {}, tsSifirla() {}, uretBitti() {}, sonKoru() {},
    tsAl: () => Promise.resolve("ts"), hakAl() {}, depo() {}, gunAl: () => "", sonKaydet() {}, kayitNot() {}, kayitHataEk: () => "", ayBilgi: () => null,
    oturumSina() {}, duvarGoster() {}, formNot() {}, alanHata() {}, formAc() {}, hedefAd: () => ["", ""], hakYok() { K2.hakYok = true; }, oturumDepo() {}, location: {}, konu: {},
    // byux10: kod satırı hataKodYaz(kodAd, kod, rid) ile öğelere bölünür (studyo-byux10.test.mjs); burada argümanlar eski tek satır biçiminde okunur
    hataKodYaz: (a, k, r) => { E["#hata-kod"].textContent = a + ": " + k + (r ? (en ? " · Request ID: " : " · İstek no: ") + r : ""); },
    post: (yol, q) => {
      K2.govde.push({ yol, ...JSON.parse(JSON.stringify(q)) });
      const y = yanitlar[sira++] || { ok: { ok: true, drafts: [{ text: "x" }] } };
      return y.hata ? Promise.reject(y.hata) : Promise.resolve(y.ok);
    },
  };
  vm.createContext(ctx);
  vm.runInContext(RID_KOD + "\nthis.f={istekKur:istekKur,yukle:yukle,hataGoster:hataGoster,tekrarKur:tekrarKur};", ctx);
  ctx.f.tekrarKur();
  const uret = async () => { ctx.f.yukle(ctx.f.istekKur()); await bekleMikro(); };
  const tekrar = async () => { E["#hata-tekrar"].tikla(); await bekleMikro(); };
  return { ctx, E, K: K2, uret, tekrar };
}
const LLM500 = { hata: { kod: "llm_fail", status: 500, charged: true, left: 27, cap: 40 } };
const BASARI = { ok: { ok: true, drafts: [{ text: "x" }], left: 26, cap: 40 } };

for (const sayfa of SAYFALAR) {
  test(`DG-A1 ${sayfa.ad} (${sayfa.yol}): iki kez 500 llm_fail charged:true → Yeniden dene aynı rid; başarı aynı rid; başarıdan sonraki üretim yeni rid`, async () => {
    const o = ridOrtam({ sayfa, yanitlar: [LLM500, LLM500, BASARI, BASARI] });
    await o.uret();
    assert.equal(o.E["#hata-tekrar"].getAttribute("data-e"), "sunucu");
    await o.tekrar();
    assert.equal(o.K.govde.length, 2);
    assert.equal(o.K.govde[1].rid, o.K.govde[0].rid, "ikinci gövdede rid ilkiyle aynı");
    assert.match(o.K.govde[0].rid, /^[0-9a-f-]{36}$/);
    await o.tekrar();
    assert.equal(o.K.govde[2].rid, o.K.govde[0].rid, "üçüncü deneme (başarı) yine aynı istek");
    assert.equal(o.ctx.D.rid, null, "başarıda rid sıfırlanır");
    await o.uret();
    assert.notEqual(o.K.govde[3].rid, o.K.govde[0].rid, "başarıdan sonraki ilk üretimde rid yeni");
    assert.equal(o.K.govde.every((g) => g.yol === sayfa.yol), true);
    assert.equal(o.K.sayac, 2, "uuid yalnız iki kez: ilk üretim + başarıdan sonraki üretim");
  });
}

test("DG-A1 hata kartı metinleri DEĞİŞMEDİ: faturalı hatada 'Yeniden dene · 1 hak' + aria-label + #hata-hak; kodda istek no aynı rid (TR + EN)", async () => {
  for (const en of [false, true]) {
    const o = ridOrtam({ sayfa: SAYFALAR[0], yanitlar: [LLM500, LLM500], en });
    await o.uret();
    const rid = o.K.govde[0].rid;
    for (let i = 0; i < 2; i++) {
      assert.equal(o.E["#hata-tekrar"].textContent, en ? "Try again · 1 credit" : "Yeniden dene · 1 hak");
      assert.equal(o.E["#hata-tekrar"].getAttribute("aria-label"), en ? "Try again, 1 credit" : "Yeniden dene, 1 hak");
      assert.equal(o.E["#hata-hak"].textContent, en ? "This attempt used 1 credit. 27 of today’s 40 left." : "Bu deneme 1 hak kullandı. Bugün 40 hakkından 27 kaldı.");
      assert.equal(o.E["#hata-kod"].textContent, (en ? "Code: llm_fail · Request ID: " : "Kod: llm_fail · İstek no: ") + rid);
      if (!i) await o.tekrar();
    }
    assert.equal(o.K.govde[1].rid, rid);
  }
  /* kaynak: metin satırları bayt bayt aynı */
  const hg = kes(K, "function hataGoster(");
  assert.ok(hg.includes("else{b.textContent=T('Yeniden dene · 1 hak','Try again · 1 credit');b.setAttribute('aria-label',T('Yeniden dene, 1 hak','Try again, 1 credit'))}"));
  assert.ok(hg.includes(":h.e==='istemci'?T('Hakkının düşüp düşmediği henüz belli değil. Tekrar denersen aynı istek gider; hak iki kez düşmez.','We can’t tell yet whether a credit was used. Trying again sends the same request; you won’t be charged twice.'):T('Hakkın düşmedi.','No credit used.');"));
});

test("DG-A1 bağlantı hatası (istemci) eskisi gibi: aynı rid, her istemci tekrarında sayaç artar; ardından sunucu hatasında da rid aynı", async () => {
  const AG = { hata: { kod: "ag" } };
  const o = ridOrtam({ sayfa: SAYFALAR[2], yanitlar: [AG, AG, LLM500, BASARI] });
  await o.uret(); assert.equal(o.E["#hata-tekrar"].textContent, "Yeniden dene"); assert.equal(o.E["#hata-tekrar"].getAttribute("data-e"), "istemci");
  await o.tekrar(); assert.equal(o.ctx.D.deneme, 1);
  await o.tekrar(); assert.equal(o.ctx.D.deneme, 2);
  assert.equal(o.E["#hata-tekrar"].getAttribute("data-e"), "sunucu");
  await o.tekrar(); assert.equal(o.ctx.D.deneme, 0);
  assert.equal(o.K.govde.length, 4); assert.equal(new Set(o.K.govde.map((g) => g.rid)).size, 1, "dört gövdede tek rid");
});

test("DG-A1 inceleme #3: 200 + boş taslak → hata kartı; Yeniden dene yeni rid (sunucu eskisini başarılı saydı); o rid faturalı hatada da korunur", async () => {
  const BOS = { ok: { ok: true, drafts: [], left: 26, cap: 40 } };
  for (const sayfa of SAYFALAR) {
    const o = ridOrtam({ sayfa, yanitlar: [BOS, LLM500, LLM500, BASARI] });
    await o.uret();
    assert.equal(o.ctx.D.rid, null, sayfa.ad + ": başarı dalı sıfırladı");
    assert.equal(o.E["#hata-tekrar"].getAttribute("data-e"), "sunucu", sayfa.ad);
    await o.tekrar();
    assert.notEqual(o.K.govde[1].rid, o.K.govde[0].rid, sayfa.ad + ": boş taslaktan sonra yeni rid");
    assert.match(o.K.govde[1].rid, /^[0-9a-f-]{36}$/);
    assert.equal(o.E["#hata-kod"].textContent, "Kod: llm_fail · İstek no: " + o.K.govde[1].rid, sayfa.ad + ": kartta istek no görünür");
    await o.tekrar();
    assert.equal(o.K.govde[2].rid, o.K.govde[1].rid, sayfa.ad + ": faturalı hatadan sonra aynı rid (ücretsiz tekrar)");
    assert.equal(o.K.sayac, 2, sayfa.ad + ": uuid iki kez (ilk üretim + boş taslak sonrası)");
  }
});

test("DG-A1 kaynak: tekrarKur'da rid sıfırlama ve uuid yok; yeni rid yalnız başarıda (yukle) ve istekKur'da; sayfa modülleri rid'e dokunmaz; sunucu kuralı aynı", () => {
  const yorumsuz = (x) => x.replace(/\/\*[\s\S]*?\*\//g, "");
  const tk = yorumsuz(kes(K, "function tekrarKur("));
  assert.ok(tk.includes("if(e==='istemci')D.deneme++;else D.deneme=0;\n  \n  if(!D.rid&&D.sonGovde)D.sonGovde.rid=D.rid=uuid();\n  yukle(D.sonGovde);"));
  /* inceleme #3: tek uuid yeri koşullu (rid yalnız başarı dalı sıfırladıysa); rid sıfırlama yok */
  assert.equal((tk.match(/uuid\(/g) || []).length, 1); assert.ok(!/D\.rid=null/.test(tk), "Yeniden dene rid sıfırlamaz");
  assert.equal((yorumsuz(K).match(/D\.rid=null/g) || []).length, 1, "tek sıfırlama yeri");
  assert.ok(kes(K, "function yukle(").includes("D.deneme=0;D.rid=null;uretMesgul(false);uretBitti();"), "başarı dalı");
  assert.ok(kes(K, "function istekKur(").includes("rid:D.rid||(D.rid=uuid())"));
  for (const f of ["studyo-medya.js", "studyo-linkedin.js", "studyo-araclar.js", "studyo-blog.js"]) {
    const s = oku("assets/" + f), i = s.indexOf("govde:function(q){");
    assert.ok(i >= 0, f); assert.ok(!/q\.rid|\.rid\s*=|rid:/.test(s.slice(i, i + 600)), f + " govde rid'e dokunmaz");
  }
  /* araclar'ın hataIsle'si yalnız ses reddini alır; llm_fail kabuğa düşer */
  const ar = oku("assets/studyo-araclar.js"); assert.ok(ar.includes("if(h&&h.kod==='bad_input'&&/^voice/.test(h.field||'')){"));
  /* sunucu değişmedi: faturalı başarısız denemeden sonra rid 2 → 1 (tek ücretsiz tekrar); rid 1 = retry; ayrılamazsa normal ücret */
  assert.ok(GEN.includes("const retry = n.rid === 1;"));
  assert.ok(GEN.includes('if (!r.ok && r.failed.length === 1 && r.failed[0] === "rid") {\n    mode = "normal"; n.rid = 2;'));
  assert.ok(GEN.includes("try { await db.prepare(DECR).bind(1, day, ridK).run(); }"));
});

/* =====================================================================================================================
   Y1: brif tetiği ve çekmece başlığı aynı ad
   ===================================================================================================================== */
function brifOrtam({ vg, en = false }) {
  const govde = oge("body"), iz = oge("div"), kap = oge("div"), form = oge("form", "form"), konu = oge("textarea", "konu");
  iz.className = "st-izgara"; kap.appendChild(iz); govde.appendChild(kap); kap.appendChild(form);
  const E = { ".st-izgara": iz };
  const d = { body: govde, createTextNode: (t) => { const n = oge("#text"); n._t = String(t); return n; }, addEventListener() {} };
  const ctx = {
    VK: true, VG: vg, VB: false, /* byux12a: Blog değil */ form, konu, d, root: { style: { setProperty() {} } }, brifEl: null, cek: { acik: false }, T: (tr, e) => (en ? e : tr), window: { addEventListener() {} },
    $: (s) => E[s] || (s === "#cek-baslik" ? (function ara(x) { for (const c of x.children) { if (c.id === "cek-baslik") return c; const r = ara(c); if (r) return r; } return null; })(form) : null),
    el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    brifYaz() {}, cekKapat() {}, formAc() {}, uret() {}, geriYut() {}, D: {},
  };
  vm.createContext(ctx);
  vm.runInContext(kes(K, "function brifKur(") + "\nthis.f=brifKur;", ctx);
  ctx.f();
  const bul = (x, id) => { for (const c of x.children) { if (c.id === id) return c; const r = bul(c, id); if (r) return r; } return null; };
  return { du: bul(kap, "brif-duzenle"), h: bul(form, "cek-baslik"), yu: bul(kap, "brif-yeniden") };
}
test("Y1 brif: tetik 'Konu ve ayarlar' (EN 'Topic & settings'), çekmece başlığı Video ve Görsel'de aynı ad; kimlik + aria aynı; Yeniden üret aynen", () => {
  for (const en of [false, true]) for (const vg of [false, true]) {
    const o = brifOrtam({ vg, en });
    const ad = en ? "Topic & settings" : "Konu ve ayarlar";
    assert.equal(o.du.textContent, ad); assert.equal(o.h.textContent, ad, "başlık = tetik");
    assert.equal(o.du.id, "brif-duzenle"); assert.equal(o.du.getAttribute("aria-controls"), "form"); assert.equal(o.du.getAttribute("aria-expanded"), "false");
    assert.equal(o.du.className, "btn btn-cizgi st-brif-d");
    assert.equal(o.yu.textContent, en ? "Regenerate1 credit" : "Yeniden üret1 hak", "Yeniden üret + bedel çipi aynen");
    assert.equal(o.yu.getAttribute("aria-label"), en ? "Regenerate, 1 credit" : "Yeniden üret, 1 hak");
  }
});
test("Y1 Görsel tek görsel: brifAd başlığa dokunmaz (biçim değişse de 'Konu ve ayarlar'); eski adlar kaynakta yok; kilit yönergesi yeni adı söyler", () => {
  const h = { textContent: "Konu ve ayarlar" }, el = { attrs: {}, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = v; } };
  const ctx = { T: (a) => a, brifEl: el, $: (s) => (s === "#cek-baslik" ? h : null) };
  vm.createContext(ctx); vm.runInContext(kes(K, "function brifAd(") + "\nthis.f=brifAd;", ctx);
  ctx.f(true); assert.equal(h.textContent, "Konu ve ayarlar"); assert.equal(el.attrs["aria-label"], "Görsel özeti");
  ctx.f(false); assert.equal(h.textContent, "Konu ve ayarlar"); assert.equal(el.attrs["aria-label"], "Karusel özeti");
  for (const x of ["Videoyu düzenle", "Karuseli düzenle", "Görseli düzenle", "'Edit video'", "'Edit carousel'", "'Edit image'", "T('Düzenle','Edit')", "Düzenle’yi", "Open Edit"]) assert.ok(!K.includes(x), x);
  assert.ok(kes(K, "function brifYaz0(").includes("kotaBaslik()+T('. “Konu ve ayarlar”ı açıp yeniden dene.','. Open “Topic & settings” to try again.')"));
  assert.ok(kes(K, "function brifYaz0(").includes("if(VG)brifAd(tk);"));
});

/* =====================================================================================================================
   AK-C2: çekmecedeki form düğmesi sonuç varken "Yeniden üret"
   ===================================================================================================================== */
function etiketOrtam({ en = false, ilk, uretSonuc = ["Yeniden üret", "Regenerate"] }) {
  const s = { textContent: ilk }, D = { kartVar: false };
  const ctx = { D, cfg: { uretSonuc }, T: (tr, e) => (en ? e : tr), Array, uretB: { querySelector: () => s } };
  vm.createContext(ctx); vm.runInContext(kes(K, "var uretIlk=") + kes(K, "function uretEtiket(") + "\nthis.f=uretEtiket;", ctx);
  return { s, D, f: ctx.f };
}
test("AK-C2 Video/Görsel cfg uretSonuc tek değer; bedel çipi HTML'de aynen; Studyo.uretEtiket dışarı açık; MD biçim yazımından sonra çağırır", () => {
  assert.ok(MD.includes("  uretSonuc:['Yeniden üret','Regenerate'],\n"), "tek değer, üçlü koşul yok");
  assert.equal((MD.match(/uretSonuc:/g) || []).length, 1);
  assert.ok(K.includes("brifYaz:brifYaz,uretEtiket:uretEtiket,"));
  assert.ok(MD.includes("  var sira=ornekSira();metinYaz(BICIM_METIN,tek);ornekEsle(sira);konuDurum();\n  /* kvux2 AK-C2: #gs-uret-ad biçimin adını aldı; sonuç ekrandaysa kabuk yine \"Yeniden üret\" yazar, sonuç kalkınca bu ad döner */\n  if(typeof S.uretEtiket==='function')S.uretEtiket();\n}"));
  for (const [p, ad, b] of [["video.html", "<span>Video taslağı yaz</span>", "1 hak"], ["gorsel.html", '<span id="gs-uret-ad">Karusel yaz</span>', "1 hak"], ["en/video.html", null, "1 credit"], ["en/visual.html", '<span id="gs-uret-ad">Write carousel</span>', "1 credit"]]) {
    const h = oku(p); if (ad) assert.ok(h.includes(ad + `<span class="st-bedel">${b}</span></button>`), p);
    else assert.ok(new RegExp(`<span>[^<]+</span><span class="st-bedel">${b}</span></button>`).test(h), p);
  }
});
test("AK-C2 Video: boşta 'Video taslağı yaz', sonuç varken 'Yeniden üret' (EN Regenerate), sonuç kalkınca geri", () => {
  for (const en of [false, true]) {
    const ilk = en ? "Write video draft" : "Video taslağı yaz", o = etiketOrtam({ en, ilk });
    o.f(); assert.equal(o.s.textContent, ilk);
    o.D.kartVar = true; o.f(); assert.equal(o.s.textContent, en ? "Regenerate" : "Yeniden üret");
    o.D.kartVar = false; o.f(); assert.equal(o.s.textContent, ilk);
  }
});
test("AK-C2 Görsel: biçim seçimi #gs-uret-ad'ı yazınca sonuç varken yine 'Yeniden üret'; sonuç kalkınca son seçimin adı ('Görsel yaz'); geri yüklemede load sonrası da", () => {
  const o = etiketOrtam({ ilk: "Karusel yaz" });
  o.f(); assert.equal(o.s.textContent, "Karusel yaz");
  o.D.kartVar = true; o.f(); assert.equal(o.s.textContent, "Yeniden üret");
  /* çekmecede Tek görsel seçildi: MD metinYaz "Görsel yaz" yazar, ardından S.uretEtiket */
  o.s.textContent = "Görsel yaz"; o.f(); assert.equal(o.s.textContent, "Yeniden üret", "sonuç varken ad değişmez");
  o.D.kartVar = false; o.f(); assert.equal(o.s.textContent, "Görsel yaz", "Temizle sonrası son seçimin adı (eski 'Karusel yaz' değil)");
  o.s.textContent = "Karusel yaz"; o.f(); assert.equal(o.s.textContent, "Karusel yaz");
  /* geri yükleme: sonuç load'dan önce geldi, load'daki bicimYaz ASIL adı yazar → yine Yeniden üret */
  const g = etiketOrtam({ ilk: "Karusel yaz" }); g.D.kartVar = true; g.f(); g.s.textContent = "Karusel yaz"; g.f(); assert.equal(g.s.textContent, "Yeniden üret");
  /* LinkedIn (L14 B2-1) aynı: yalnız kendi uretSonuc'u */
  const l = etiketOrtam({ ilk: "LinkedIn taslağı yaz", uretSonuc: ["Yeni taslaklar yaz", "Write new drafts"] });
  l.D.kartVar = true; l.f(); assert.equal(l.s.textContent, "Yeni taslaklar yaz"); l.D.kartVar = false; l.f(); assert.equal(l.s.textContent, "LinkedIn taslağı yaz");
});

/* =====================================================================================================================
   AK-D2: Video'da "Yayınla / Paylaş" İndir'in ardından; odak .kr-yy-baslik
   ===================================================================================================================== */
function eylemOrtam({ vid, en = false }) {
  const K2 = { degis: 0, yayina: 0 };
  const ctx = {
    VID: vid, MOD: vid ? "video" : "gorsel", st: { tek: false, t: { aspect: "9:16" }, slayt: 0 }, R: {}, T: (tr, e) => (en ? e : tr), ORANLAR: ["9:16", "1:1", "4:5", "16:9"],
    el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    dugme: (cls, ik, metin) => { const b = oge("button"); b.className = "btn " + cls; b.type = "button"; b.textContent = metin; return b; },
    indirKur: () => { const g = oge("div"); g.className = "kr-indir-g"; const b = oge("button"); b.className = "btn btn-ana kr-indir-d"; b.setAttribute("data-birincil", ""); b.textContent = en ? "Download" : "İndir"; g.appendChild(b); return g; },
    yayinaGit: () => { K2.yayina++; }, degisAc: () => { K2.degis++; }, sahneNo: () => 0, oranSec() {}, oranDuyuru: () => "", S: { durum() {} },
  };
  vm.createContext(ctx); vm.runInContext(kes(KU, "var ORAN_AD=") + kes(KU, "function eylemKur(") + "\nthis.f=eylemKur;", ctx);
  const ey = ctx.f();
  return { ey, ctx, K: K2 };
}
const etk = (ey) => ey.children.map((c) => (c.classList.contains("kr-oran-k") ? "Oran" : c.textContent));
test("AK-D2 Video: satır İndir ▾ | Yayınla / Paylaş | Medyayı değiştir | Oran (kvux13: İndir eylemKur'da, Görsel'deki gibi); Yayınla çizgili, birincil yalnız İndir; tık yayinaGit (TR + EN)", () => {
  for (const en of [false, true]) {
    const o = eylemOrtam({ vid: true, en });
    assert.deepEqual(etk(o.ey), en ? ["Download", "Publish / Share", "Swap media", "Oran"] : ["İndir", "Yayınla / Paylaş", "Medyayı değiştir", "Oran"]);
    const yb = o.ctx.R.yayinB; assert.equal(yb.className, "btn btn-cizgi kr-yayin-git"); assert.equal(yb.hasAttribute("data-birincil"), false);
    const bir = o.ey.children.flatMap((c) => [c, ...c.children]).filter((c) => c.hasAttribute("data-birincil") || /btn-ana/.test(c.className)); assert.equal(bir.length, 1, "tek birincil");
    yb.tikla(); assert.equal(o.K.yayina, 1);
  }
  assert.ok(!KE.includes("ctx.R.eylem.insertBefore(vb,ctx.R.eylem.firstChild)"), "kvux13: KE satıra ayrı İndir (MP4) koymaz");
});
test("AK-D2 Görsel dalı değişmedi: İndir ▾ | Yayınla / Paylaş | Medyayı değiştir | Oran", () => {
  const o = eylemOrtam({ vid: false });
  assert.deepEqual(etk(o.ey), ["İndir", "Yayınla / Paylaş", "Medyayı değiştir", "Oran"]);
  assert.equal(o.ey.getAttribute("aria-label"), "Karusel eylemleri");
  assert.equal(eylemOrtam({ vid: true }).ey.getAttribute("aria-label"), "Video eylemleri");
});
test("AK-D2 yayinaGit: odak Video'da da .kr-yy-baslik (kart başlığı), kart görünür alana; CSS kuralı iki sayfada", () => {
  const a = KU.indexOf("function yayinaGit(){"), src = KU.slice(a, KU.indexOf("\n}\n", a) + 2);
  const kr = oge("div"), k = oge("section"), h = oge("h3"); k.className = "kr-yayin"; h.className = "kr-yy-baslik"; k.appendChild(h); kr.appendChild(k);
  const kay = []; k.scrollIntoView = (x) => kay.push(x); let odak = null; h.focus = (x) => { odak = x; };
  const g = { R: { kr }, S: { durum() { throw new Error("durum yazılmamalı"); } }, AZ: true, T: (a2) => a2 };
  vm.runInNewContext(src + ";this.f=yayinaGit;", g); g.f();
  assert.equal(JSON.stringify(odak), JSON.stringify({ preventScroll: true })); assert.equal(JSON.stringify(kay), JSON.stringify([{ block: "start", behavior: "auto" }]));
  /* inceleme #1: Video'da da kompakt kipte kaydırma payı brifi sayar (Görsel GR-A3-6 ile aynı kural) */
  const pay = "{scroll-padding-top:calc(var(--st-ust,48px) + var(--brif-h,0px) + var(--s3))}";
  assert.ok(oku("assets/studyo-video.css").includes(':root:has(>body[data-studyo="video"][data-kip="kompakt"])' + pay));
  assert.ok(oku("assets/studyo-gorsel.css").includes(":root:has(>body[data-studyo=gorsel][data-kip=kompakt])" + pay));
  assert.ok(oku("assets/studyo-kurgu.css").includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-yayin-git{flex:1 1 var(--s-px140);min-height:var(--dokunma)}"));
  assert.ok(oku("assets/studyo-kurgu-yayin.js").includes("var h=el('h3','kr-yy-baslik',T('Yayınla / Paylaş','Publish / Share'));h.id=on+'h';h.tabIndex=-1;"));
});

/* =====================================================================================================================
   ?v
   ===================================================================================================================== */
test("?v: studyo-kabuk.js f50, studyo-medya.js ap21, studyo-kurgu.js f45 yükleyen her HTML'de (TR + EN); eski sürüm yok", () => {
  const V = { "studyo-kabuk.js": ["f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48"], "studyo-medya.js": ["ap29", "ap28", "ap27", "ap26", "ap25", "ap24", "ap23", "ap22", "ap21", "ap20", "ap19"], "studyo-kurgu.js": ["f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43"] };
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [y, e]] of Object.entries(V)) {
      const q = f.replace(/\./g, "\\.");
      assert.equal((h.match(new RegExp(`/assets/${q}\\?v=${e}"`, "g")) || []).length, 0, `${p} ${f} eski ${e}`);
      const tum = (h.match(new RegExp(`/assets/${q}\\?v=`, "g")) || []).length, yeni = (h.match(new RegExp(`/assets/${q}\\?v=${y}"`, "g")) || []).length;
      assert.equal(tum, yeni, `${p} ${f}`); say[f] = (say[f] || 0) + yeni;
    }
  }
  assert.equal(say["studyo-kabuk.js"], 20); assert.equal(say["studyo-medya.js"], 4); assert.equal(say["studyo-kurgu.js"], 4);
});
