// SMC Kütüphane K4 (21.12): marka kiti istemcisi — yalnız ön yüz (varlik-kit.js + aivideo.js + studyo-kurgu-ek.js); sunucu kodu değişmez.
// a) Saf işlevler: HEX doğrulama, renk sayısı kuralı ([] ya da 2–5), PUT gövdesi TAM YAZIM (beş alan her zaman), sunucu metni ekrana çıkmaz.
// b) Geri uyum: kit yok (null) / 404 / 503 / bayrak kapalı → ağdan sonra hiçbir şey değişmez, not yok, taşı sorusu yok.
// c) Dolu alan ezilmez: seçili logo, dokunulmuş renk/palet kitle değişmez; yalnız boş alan dolar + "Marka kitinden dolduruldu — değiştir" (TR/EN).
// d) "Kütüphaneye taşı?" bir kez sorulur; Hayır = bir daha sorulmaz; düğmeye basılmadan yükleme/PUT yok (onaysız taşıma yok).
//    Görmezden gelinirse en çok TASI_MAX oturum; Taşı taze kiti (önbelleksiz GET) yazar, kitte logo varsa ezmez; yeniden deneme ikinci yükleme yapmaz;
//    odak düğmeler gizlenince durum satırına taşınır. kitBagla (aivideo.js) modülü yalnız kütüphane bayrağı açıkken yükler.
// e) markaKur (studyo-kurgu-ek.js): kutDurum false/null → eski akış (modül yüklenmez); true + boş logo → kitten; dolu logo ezilmez.
// f) ?v sabitleri + sayfa bağları.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KIT_SRC = oku("assets/varlik-kit.js");
const AV = oku("assets/aivideo.js");
const EK = oku("assets/studyo-kurgu-ek.js");
const K = createRequire(import.meta.url)("../../sites/app.socialmediacorner.co/assets/varlik-kit.js");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const bekle = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM (olaylı) ---------- */
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = ""; this.hidden = false; this.parentNode = null; this.id = ""; this._l = {}; this.value = ""; this.disabled = false; this._doc = doc }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join("") }
  set textContent(v) { this._t = String(v); this.children = [] }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = this; this.children.push(c); return c }
  insertBefore(c, r) { if (r == null) return this.appendChild(c); const i = this.children.indexOf(r); if (i < 0) throw new Error("NotFoundError"); if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = this; this.children.splice(this.children.indexOf(r), 0, c); return c }
  remove() { if (this.parentNode) { this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null } }
  get firstChild() { return this.children[0] || null }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === (this._doc && this._doc.body) }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); if (k === "href") this.href = String(v) }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null }
  addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f) }
  removeEventListener(t, f) { const l = this._l[t] || []; const i = l.indexOf(f); if (i >= 0) l.splice(i, 1) }
  dispatchEvent(e) { (this._l[e.type] || []).slice().forEach((f) => f.call(this, e)); if (e.bubbles && this.parentNode) this.parentNode.dispatchEvent(e); return true }
  click() { this.dispatchEvent({ type: "click" }) }
  focus() { if (this._doc) this._doc.activeElement = this }
  tum(sinif) { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.className && c.className.split(/\s+/).includes(sinif)) o.push(c); gez(c) }); gez(this); return o }
  dugmeler() { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.tagName === "BUTTON") o.push(c); gez(c) }); gez(this); return o }
}
class Depo { constructor(o) { this.m = Object.assign({}, o || {}) } getItem(k) { return k in this.m ? this.m[k] : null } setItem(k, v) { this.m[k] = String(v) } }
function belge(lang) {
  const d = { _l: {} };
  d.createElement = (t) => new E(t, d);
  d.createElementNS = (ns, t) => new E(t, d);
  d.createTextNode = (s) => { const e = new E("#text", d); e._t = String(s); return e };
  d.body = new E("body", d);
  d.activeElement = d.body;
  d.documentElement = { getAttribute: (k) => (k === "lang" ? lang : null) };
  d.querySelector = (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.ornek.test" } : null);
  d.addEventListener = (t, f) => { (d._l[t] = d._l[t] || []).push(f) };
  d.removeEventListener = (t, f) => { const l = d._l[t] || []; const i = l.indexOf(f); if (i >= 0) l.splice(i, 1) };
  d.olay = (t, detail) => (d._l[t] || []).slice().forEach((f) => f({ type: t, detail }));
  return d;
}
const TOKEN = "a".repeat(43);

/* varlik-kit.js'yi sahte pencerede çalıştırır. yanit(yol, o) → {status, body}; kayıt: istekler */
function kitKur({ lang = "tr", yanit, hak, depo, oturum, varlik } = {}) {
  const d = belge(lang), istekler = [], moduller = [];
  const win = {
    document: d, smcHak: hak, localStorage: depo || new Depo(), sessionStorage: oturum || new Depo({ "smc-oturum": TOKEN }), indexedDB: {},
    ckModulAl(ad, v) { moduller.push(ad + "?v=" + v); if (ad === "varlik.js") win.smcVarlik = varlik; return Promise.resolve() },
  };
  if (!win.sessionStorage.getItem("smc-oturum")) win.sessionStorage.setItem("smc-oturum", TOKEN);
  const fetch = (url, o) => {
    const yol = String(url).replace("https://api.ornek.test", ""); istekler.push({ yol, yontem: o.method || "GET", govde: o.body ? JSON.parse(o.body) : null, yetki: o.headers && o.headers.Authorization });
    const r = yanit ? yanit(yol, o) : { status: 404, body: { ok: false, error: "not_found" } };
    return Promise.resolve({ ok: r.status >= 200 && r.status < 300, status: r.status, json: () => Promise.resolve(r.body), blob: () => Promise.resolve(r.blob) });
  };
  const ctx = { window: win, fetch, setTimeout, clearTimeout, Promise, Blob, Event: class { constructor(t, o) { this.type = t; this.bubbles = !!(o && o.bubbles) } }, console };
  vm.runInNewContext(KIT_SRC, ctx);
  return { win, d, istekler, moduller, kit: win.smcKit };
}

/* ---------- a) saf işlevler ---------- */
test("a1) HEX doğrulama: #RRGGBB / RRGGBB kabul, büyük harfe çevrilir; kısa, 8 haneli, harf dışı reddedilir", () => {
  assert.equal(K.hexNorm("#ffb71b"), "#FFB71B");
  assert.equal(K.hexNorm("1b1f24"), "#1B1F24");
  assert.equal(K.hexNorm("  #AbCdEf "), "#ABCDEF");
  for (const k of ["#fff", "#ffb71b00", "#ggg000", "ffb71", "", null, 123, "#ffb71b;", "red"]) assert.equal(K.hexNorm(k), null, String(k));
  assert.equal(K.hexKucuk("#ABCDEF"), "#abcdef");
  assert.match(K.hexKucuk("#FFB71B"), /^#[0-9a-f]{6}$/, "aivideo.js HEX kalıbına uyar");
});

test("a2) renk sayısı kuralı: [] ya da 2–5 renk; 1 ve 6 reddedilir; tekrar KABUL (sunucu varlik.js gibi)", () => {
  assert.deepEqual(K.renkDenetle([]), { ok: true, renkler: [] });
  assert.deepEqual(K.renkDenetle(["#ffb71b", "1b1f24"]), { ok: true, renkler: ["#FFB71B", "#1B1F24"] });
  assert.equal(K.renkDenetle(["#111111", "#222222", "#333333", "#444444", "#555555"]).ok, true);
  assert.deepEqual(K.renkDenetle(["#111111"]), { ok: false, kod: "renk_sayi", sira: -1 });
  assert.equal(K.renkDenetle(["#111111", "#222222", "#333333", "#444444", "#555555", "#666666"]).kod, "renk_sayi");
  assert.deepEqual(K.renkDenetle(["#111111", "#12345"]), { ok: false, kod: "renk_hex", sira: 1 });
  assert.deepEqual(K.renkDenetle(["#aaaaaa", "#AAAAAA"]), { ok: true, renkler: ["#AAAAAA", "#AAAAAA"] }, "sunucu tekrarı kabul eder; istemci reddetmez");
  assert.ok(!("renk_tekrar" in K.HATA.tr) && !("renk_tekrar" in K.HATA.en), "artık kullanılmayan hata metni yok");
  assert.equal(K.renkDenetle("#111111").ok, false);
  assert.equal(K.RENK_MIN, 2); assert.equal(K.RENK_MAX, 5);
});

test("a3) PUT gövdesi TAM YAZIM: beş alan her zaman gider; değişmeyen alan mevcut kitten taşınır, kit yoksa null/[]", () => {
  const ANAH = ["logo_id", "logo_koyu_id", "renkler", "font_baslik", "font_govde"];
  const bos = K.putGovde(null, { logo_id: 9 });
  assert.deepEqual(Object.keys(bos).sort(), [...ANAH].sort());
  assert.deepEqual(bos, { logo_id: 9, logo_koyu_id: null, renkler: [], font_baslik: null, font_govde: null });
  const kit = { logo_id: 3, logo_koyu_id: 4, renkler: ["#FFB71B", "#1B1F24"], font_baslik: "serif", font_govde: "sans", updated_at: "2026-12-21T10:00:00Z" };
  const g = K.putGovde(kit, { logo_id: 12 });
  assert.deepEqual(g, { logo_id: 12, logo_koyu_id: 4, renkler: ["#FFB71B", "#1B1F24"], font_baslik: "serif", font_govde: "sans" }, "koyu logo/renk/font kaybolmaz");
  assert.ok(!("updated_at" in g), "sunucu alanı geri gönderilmez");
  assert.deepEqual(K.putGovde(kit, { logo_koyu_id: null, renkler: [] }).renkler, []);
  assert.equal(K.putGovde(kit, { logo_koyu_id: null }).logo_koyu_id, null, "açıkça null = sil");
  assert.equal(K.putGovde(null, { logo_id: "0" }).logo_id, null, "id yalnız pozitif güvenli tam sayı");
  assert.equal(K.putGovde(null, { logo_id: -1 }).logo_id, null);
  assert.equal(K.putGovde(null, { logo_id: 2 ** 53 }).logo_id, null);
  assert.equal(K.putGovde(null, { font_baslik: "comic" }).font_baslik, null, "font yalnız sans|serif");
  assert.deepEqual(K.putGovde(null, { renkler: ["#abcdef", "#123456"] }).renkler, ["#ABCDEF", "#123456"]);
});

test("a4) kitNorm: sunucu yanıtı güvenilmez sayılır (bozuk id/renk/font düşer, en çok 5 renk)", () => {
  assert.equal(K.kitNorm(null), null);
  const k = K.kitNorm({ logo_id: "x", logo_koyu_id: 5, renkler: ["#ffffff", "bozuk", "#000000", 7], font_baslik: "<b>", font_govde: "serif", updated_at: 5 });
  assert.deepEqual(k, { logo_id: null, logo_koyu_id: 5, renkler: ["#FFFFFF", "#000000"], font_baslik: null, font_govde: "serif", updated_at: null });
});

test("a5) hata metinleri: sunucu metni çıkmaz; kod → TR/EN eş metin", () => {
  assert.deepEqual(Object.keys(K.HATA.tr).sort(), Object.keys(K.HATA.en).sort(), "TR/EN anahtarları eş");
  for (const k of Object.keys(K.HATA.tr)) assert.notEqual(K.HATA.tr[k], K.HATA.en[k], k);
  const sizinti = { ok: false, error: "bad_input", field: "logo_id", message: "<script>SQL hata</script>" };
  assert.equal(K.hataMesaj(sizinti, "tr"), K.HATA.tr.bad_input);
  assert.equal(K.hataMesaj({ ok: false, error: "bad_input", field: "renkler" }, "en"), K.HATA.en.renk_sayi);
  assert.equal(K.hataMesaj({ ok: false, error: "varlik_tur", _s: 400 }, "tr"), K.HATA.tr.varlik_tur);
  assert.equal(K.hataMesaj({ ok: false, error: "email_unverified", _s: 403 }, "en"), K.HATA.en.email_unverified);
  assert.equal(K.hataMesaj({ ok: false, error: "bilinmeyen", _s: 500, message: "iç ayrıntı" }, "tr"), K.HATA.tr.genel);
  assert.equal(K.hataMesaj({ _s: 503 }, "tr"), K.HATA.tr.not_ready);
  assert.equal(K.metin("yok-boyle", "en"), K.HATA.en.genel);
});

test("a6) doldurPlan: yalnız boş alan; kit yoksa boş plan; renkler küçük harf, en çok 3, 2'den azsa hiç", () => {
  const kit = { logo_id: 8, renkler: ["#FFB71B", "#1B1F24", "#FFFFFF", "#000000"] };
  assert.deepEqual(K.doldurPlan(null, {}), { logo: 0, renkler: [] }, "kit yok → hiçbir şey");
  assert.deepEqual(K.doldurPlan(kit, { logoVar: false, renkDokunuldu: false, paletVarsayilan: true }), { logo: 8, renkler: ["#ffb71b", "#1b1f24", "#ffffff"] });
  assert.equal(K.doldurPlan(kit, { logoVar: true }).logo, 0, "seçili logo ezilmez");
  assert.deepEqual(K.doldurPlan(kit, { renkDokunuldu: true, paletVarsayilan: true }).renkler, [], "dokunulmuş renk ezilmez");
  assert.deepEqual(K.doldurPlan(kit, { paletVarsayilan: false }).renkler, [], "kullanıcı başka palet seçtiyse ezilmez");
  assert.deepEqual(K.doldurPlan({ logo_id: null, renkler: [] }, {}), { logo: 0, renkler: [] });
});

test("a7) taşı sorusu: yalnız açık + yerel logo + kitte logo yok + karar yok + bu oturumda sorulmamış; Hayır kalıcı", () => {
  const temel = () => ({ kutAcik: true, kit: null, yerelLogoVar: true, depo: new Depo(), oturum: new Depo() });
  assert.equal(K.tasiSorulsunMu(temel()), true);
  for (const [ad, deg] of [["kutAcik", false], ["kutAcik", null], ["yerelLogoVar", false], ["kit", { logo_id: 4 }], ["depo", null]]) {
    const a = temel(); a[ad] = deg; assert.equal(K.tasiSorulsunMu(a), false, ad + "=" + JSON.stringify(deg));
  }
  const a = temel(); K.tasiSoruldu(a.oturum); assert.equal(K.tasiSorulsunMu(a), false, "aynı oturumda ikinci kez sorulmaz");
  const b = temel(); K.tasiKarar(b.depo, "hayir"); assert.equal(b.depo.getItem(K.TASI_ANAHTAR), "hayir");
  assert.equal(K.tasiSorulsunMu(Object.assign(b, { oturum: new Depo() })), false, "Hayır sonrası yeni oturumda da sorulmaz");
  const c = temel(); K.tasiKarar(c.depo, "tasindi"); assert.equal(K.tasiSorulsunMu(c), false);
  const e = temel(); K.tasiKarar(e.depo, "evet-zorla"); assert.equal(e.depo.getItem(K.TASI_ANAHTAR), null, "bilinmeyen karar yazılmaz");
  const bozuk = temel(); bozuk.depo = { getItem() { throw new Error("SecurityError") } }; assert.equal(K.tasiSorulsunMu(bozuk), false, "depo okunamazsa sormaz");
  assert.equal(K.tasiSorulsunMu({ kutAcik: true, kit: { logo_id: null }, yerelLogoVar: true, depo: new Depo(), oturum: null }), true, "kit var ama logosuz → sorulur");
  /* görmezden gelinen soru: kalıcı sayaç, en çok TASI_MAX oturum */
  assert.equal(K.TASI_MAX, 3);
  const depo = new Depo();
  for (let i = 1; i <= K.TASI_MAX; i++) {
    const t = Object.assign(temel(), { depo });
    assert.equal(K.tasiSorulsunMu(t), true, i + ". oturum sorulur");
    K.tasiSoruldu(t.oturum, depo); assert.equal(depo.getItem(K.TASI_SAYI), String(i));
  }
  assert.equal(K.tasiSorulsunMu(Object.assign(temel(), { depo })), false, "TASI_MAX oturumdan sonra sorulmaz");
  for (const v of ["abc", "-4", "0"]) assert.equal(K.tasiSorulsunMu(Object.assign(temel(), { depo: new Depo({ [K.TASI_SAYI]: v }) })), true, "bozuk sayaç = 0: " + v);
});

/* ---------- b) ağ katmanı ---------- */
test("b1) yukle: 404 ve 503 → 'kapali' (sessiz), kit:null → 'acik' kitsiz, ağ hatası → 'hata'; önbellek tek GET", async () => {
  for (const [s, dr] of [[404, "kapali"], [503, "kapali"], [500, "hata"]]) {
    const k = kitKur({ yanit: () => ({ status: s, body: { ok: false, error: s === 404 ? "not_found" : "not_ready" } }) });
    const r = await k.kit.yukle();
    assert.deepEqual(JSON.parse(JSON.stringify(r)), { durum: dr, kit: null, ...(dr === "hata" ? { _s: s } : {}) }, String(s));
    assert.equal(await k.kit.al(), null);
  }
  const k = kitKur({ yanit: () => ({ status: 200, body: { ok: true, kit: null, fontlar: ["sans", "serif"] } }) });
  assert.equal((await k.kit.yukle()).durum, "acik");
  await k.kit.yukle(); await k.kit.al();
  assert.equal(k.istekler.length, 1, "önbellekli");
  assert.equal(k.istekler[0].yol, "/app/marka-kit");
  assert.equal(k.istekler[0].yetki, "Bearer " + TOKEN);
});

test("b2) kaydet: PUT /app/marka-kit gövdesi beş alanlı tam yazım; sil: POST /app/marka-kit/sil {}", async () => {
  const k = kitKur({ yanit: (yol, o) => (o.method === "PUT" ? { status: 200, body: { ok: true, kit: { logo_id: 3, logo_koyu_id: null, renkler: ["#FFB71B", "#1B1F24"], font_baslik: null, font_govde: null } } } : { status: 200, body: { ok: true, silindi: true } }) });
  const r = await k.kit.kaydet({ logo_id: 3, renkler: ["#ffb71b", "#1b1f24"] });
  assert.equal(r.ok, true);
  assert.deepEqual(k.istekler[0], { yol: "/app/marka-kit", yontem: "PUT", govde: { logo_id: 3, logo_koyu_id: null, renkler: ["#FFB71B", "#1B1F24"], font_baslik: null, font_govde: null }, yetki: "Bearer " + TOKEN });
  const s = await k.kit.sil();
  assert.deepEqual(JSON.parse(JSON.stringify(s)), { ok: true, silindi: true });
  assert.equal(k.istekler[1].yol, "/app/marka-kit/sil"); assert.equal(k.istekler[1].yontem, "POST"); assert.deepEqual(k.istekler[1].govde, {});
  const h = kitKur({ yanit: () => ({ status: 400, body: { ok: false, error: "bad_input", field: "renkler" } }) });
  const x = await h.kit.kaydet({ renkler: ["#111111"] });
  assert.equal(x.ok, false); assert.equal(h.kit.hataMesaj(x.j, "tr"), K.HATA.tr.renk_sayi);
});

/* ---------- c/d) AI Video bağı (aiBagla) ---------- */
/* kit / durum: değer ya da (n = kaçıncı GET) → değer; put(o) → {status, body} verilirse PUT yanıtı o olur */
function aiOrtam({ lang = "tr", hak = { kutuphane: { acik: true } }, kit = null, durum = 200, logoVar = false, taslak = null, depo, oturum, varlik, put } = {}) {
  let getSay = 0;
  const yan = (yol, o) => {
    if (yol === "/app/marka-kit" && (o.method || "GET") === "GET") {
      const n = ++getSay, ds = typeof durum === "function" ? durum(n) : durum;
      return ds === 200 ? { status: 200, body: { ok: true, kit: typeof kit === "function" ? kit(n) : kit, fontlar: [] } } : { status: ds, body: { ok: false, error: ds === 404 ? "not_found" : "not_ready" } };
    }
    if (yol.startsWith("/app/varlik/")) return { status: 200, blob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" }) };
    if (yol === "/app/marka-kit" && o.method === "PUT") return put ? put(o) : { status: 200, body: { ok: true, kit: Object.assign({}, typeof kit === "function" ? null : kit, JSON.parse(o.body)) } };
    return { status: 404, body: {} };
  };
  const k = kitKur({ lang, yanit: yan, hak, depo, oturum, varlik });
  const d = k.d, s = d.body.appendChild(new E("section", d)), sonK = s.appendChild(new E("div", d)), f = s.appendChild(new E("form", d)), ay = f.appendChild(new E("div", d));
  const girdiler = [0, 1, 2].map(() => { const g = new E("input", d); g.value = "#000000"; return g });
  const palet = new E("fieldset", d); palet.value = "smc-amber"; palet.yenile = () => {}; f.appendChild(palet);
  const logo = { blob: logoVar ? { eski: true } : null, bmp: null, kilitli: false, ilkOto: false, ayar: { boyut: "k", renk: "oto" }, gosterildi: 0, goster() { this.gosterildi++ }, degisti() {} };
  const duyurular = [];
  const c = { o: { logo, renk: { girdiler }, palet }, s, sonK, f, ay, EN: lang === "en", ilk: girdiler.map((g) => g.value), logoDogrula: () => Promise.resolve({ bmp: 1 }), sonTaslaklar: () => Promise.resolve(taslak ? [taslak] : []), duyur: (m) => duyurular.push(m) };
  return Object.assign(k, { c, s, f, ay, girdiler, palet, logo, duyurular, bagla: () => k.kit.aiBagla(c) });
}
const KIT = { logo_id: 21, logo_koyu_id: null, renkler: ["#FFB71B", "#1B1F24"], font_baslik: null, font_govde: null };

test("c1) geri uyum: kit null / 404 / 503 / bayrak kapalı → hiçbir alan değişmez, not ve taşı sorusu yok", async () => {
  const taslak = { logo: new Blob([new Uint8Array([1])], { type: "image/png" }) };
  for (const [ad, o] of [["kit null", { kit: null }], ["404", { durum: 404, kit: KIT }], ["503", { durum: 503, kit: KIT }], ["bayrak kapalı", { hak: { kutuphane: { acik: false } }, kit: KIT }]]) {
    const z = aiOrtam(Object.assign({ taslak }, o)); z.bagla(); await bekle(10);
    assert.equal(z.logo.blob, null, ad);
    assert.deepEqual(z.girdiler.map((g) => g.value), ["#000000", "#000000", "#000000"], ad);
    assert.equal(z.palet.value, "smc-amber", ad);
    assert.equal(z.f.tum("av-kit-not").length, 0, ad + ": not yok");
    if (ad !== "kit null") assert.equal(z.s.tum("av-kit-tasi").length, 0, ad + ": taşı sorusu yok");
    else assert.equal(z.s.tum("av-kit-tasi").length, 1, "kit null + yerel logo: yalnız soru (taşıma yok)");
    if (ad === "bayrak kapalı") assert.equal(z.istekler.length, 0, "bayrak kapalıyken ağ isteği yok");
    assert.ok(z.istekler.every((i) => i.yontem === "GET"), ad + ": yazma isteği yok");
  }
});

test("c2) bayrak bilinmiyor (null): 'smc:kutuphane' bekler; false gelirse ağ yok, true gelirse dolar", async () => {
  const z = aiOrtam({ hak: { kutuphane: { acik: null } }, kit: KIT }); z.bagla(); await bekle();
  assert.equal(z.istekler.length, 0);
  z.d.olay("smc:kutuphane", { acik: false }); await bekle();
  assert.equal(z.istekler.length, 0, "kapalı → eski akış");
  z.d.olay("smc:kutuphane", { acik: true }); await bekle();
  assert.equal(z.istekler.length, 0, "dinleyici bir kez");
  const y = aiOrtam({ hak: {}, kit: KIT }); y.bagla(); y.d.olay("smc:kutuphane", { acik: true }); await bekle(10);
  assert.equal(y.palet.value, "marka");
});

test("c3) boş alanlar kitten dolar: renkler küçük harf + palet 'marka', logo kütüphaneden; not TR 'değiştir' bağlantılı", async () => {
  const z = aiOrtam({ kit: KIT }); z.bagla(); await bekle(10);
  assert.deepEqual(z.girdiler.map((g) => g.value), ["#ffb71b", "#1b1f24", "#000000"]);
  assert.equal(z.palet.value, "marka");
  assert.ok(z.logo.blob, "logo dolar"); assert.ok(z.istekler.some((i) => i.yol === "/app/varlik/21"));
  const n = z.f.tum("av-kit-not"); assert.equal(n.length, 1, "tek not");
  assert.equal(n[0].textContent, "Marka kitinden dolduruldu — değiştir");
  assert.equal(n[0].children[1].href, "/kutuphane#marka-kit");
  assert.equal(n[0].nextSibling, z.ay, "not ayarların hemen önünde");
  assert.ok(!z.istekler.some((i) => i.yontem !== "GET"), "doldurma sunucuya yazmaz");
});

test("c4) EN: not İngilizce ve /en/library bağlantılı", async () => {
  const z = aiOrtam({ lang: "en", kit: KIT }); z.bagla(); await bekle(10);
  const n = z.f.tum("av-kit-not")[0];
  assert.equal(n.textContent, "Filled from your brand kit — change");
  assert.equal(n.children[1].href, "/en/library#marka-kit");
  assert.ok(z.duyurular.includes("Logo and colors were filled from your brand kit."));
});

test("c5) dolu alan ezilmez: seçili logo, yüklemeden önce değişmiş renk, sonra dokunulan renk/palet", async () => {
  const a = aiOrtam({ kit: KIT, logoVar: true }); a.bagla(); await bekle(10);
  assert.deepEqual(a.logo.blob, { eski: true }, "seçili logo aynen");
  assert.ok(!a.istekler.some((i) => i.yol.startsWith("/app/varlik/")), "logo blob'u hiç istenmez");
  const b = aiOrtam({ kit: KIT }); b.girdiler[0].value = "#123456"; b.bagla(); await bekle(10);
  assert.equal(b.girdiler[0].value, "#123456", "modül yüklenmeden önce yazılan renk (ilk ≠ şimdiki) korunur");
  assert.equal(b.palet.value, "smc-amber");
  const c = aiOrtam({ kit: KIT }); c.bagla(); c.girdiler[1].dispatchEvent({ type: "input" }); await bekle(10);
  assert.deepEqual(c.girdiler.map((g) => g.value), ["#000000", "#000000", "#000000"], "kit gelmeden dokunulan renk");
  const p = aiOrtam({ kit: KIT }); p.bagla(); p.palet.value = "gece"; p.palet.dispatchEvent({ type: "change" }); await bekle(10);
  assert.equal(p.palet.value, "gece", "kullanıcı paleti korunur");
  const q = aiOrtam({ kit: KIT }); q.palet.value = "pastel"; q.bagla(); await bekle(10);
  assert.equal(q.palet.value, "pastel", "taslaktan gelen palet korunur");
});

test("d1) taşı: yerel logo + kitte logo yok → bir kez sorulur; düğmesiz hiçbir şey taşınmaz; aynı oturumda tekrar sorulmaz", async () => {
  const taslak = { logo: new Blob([new Uint8Array([137, 80])], { type: "image/png" }) };
  const yuklenen = [];
  const varlik = { yukle: (b, o) => { yuklenen.push([b, o]); return Promise.resolve({ ok: true, id: 77 }) }, hataMesaj: () => "x" };
  const depo = new Depo(), oturum = new Depo();
  const z = aiOrtam({ kit: { logo_id: null, logo_koyu_id: 5, renkler: [], font_baslik: "serif", font_govde: null }, taslak, depo, oturum, varlik }); z.bagla(); await bekle(10);
  const kut = z.s.tum("av-kit-tasi"); assert.equal(kut.length, 1);
  assert.equal(z.s.children.indexOf(kut[0]), z.s.children.indexOf(z.c.sonK) + 1, "son proje satırının hemen altında");
  assert.equal(kut[0].getAttribute("role"), "group");
  assert.match(kut[0].textContent, /Kütüphanene taşıyalım mı\?/);
  assert.deepEqual(z.moduller, [], "soru varlik.js yüklemez");
  assert.equal(yuklenen.length, 0, "onaysız taşıma yok");
  assert.ok(!z.istekler.some((i) => i.yontem !== "GET"), "onaysız PUT yok");
  assert.equal(depo.getItem(K.TASI_ANAHTAR), null, "soru karar yazmaz");
  const ikinci = aiOrtam({ kit: { logo_id: null, renkler: [] }, taslak, depo, oturum, varlik }); ikinci.bagla(); await bekle(10);
  assert.equal(ikinci.s.tum("av-kit-tasi").length, 0, "aynı oturumda bir kez");
  /* Taşı düğmesi: yükle + TAM YAZIM PUT (koyu logo ve font korunur) */
  const [evet] = kut[0].dugmeler(); assert.equal(evet.textContent, "Kütüphaneye taşı");
  evet.click(); await bekle(10);
  assert.deepEqual(z.moduller, ["varlik.js?v=f3"]);
  assert.equal(yuklenen.length, 1); assert.equal(yuklenen[0][0], taslak.logo); assert.equal(yuklenen[0][1].logo, true);
  const put = z.istekler.find((i) => i.yontem === "PUT");
  assert.deepEqual(put.govde, { logo_id: 77, logo_koyu_id: 5, renkler: [], font_baslik: "serif", font_govde: null });
  const sira = z.istekler.map((i) => i.yontem + " " + i.yol).filter((x) => x.includes("marka-kit"));
  assert.deepEqual(sira.slice(-2), ["GET /app/marka-kit", "PUT /app/marka-kit"], "PUT'tan hemen önce önbelleksiz GET");
  assert.equal(depo.getItem(K.TASI_ANAHTAR), "tasindi");
  const dur = kut[0].children[kut[0].children.length - 1];
  assert.equal(dur.textContent, "Logo Kütüphanene taşındı ve marka kitine eklendi.");
  assert.equal(dur.getAttribute("tabindex"), "-1"); assert.equal(dur.getAttribute("aria-live"), "polite");
  assert.equal(z.d.activeElement, dur, "düğmeler gizlenince odak durum satırına (body'ye düşmez)");
});

test("d2) Hayır: kalıcı bayrak, düğmeler gizlenir + odak durum satırında (body değil), yeni oturumda da sorulmaz; yükleme/PUT yok", async () => {
  const taslak = { logo: new Blob([new Uint8Array([1])], { type: "image/jpeg" }) };
  const yuklenen = [], depo = new Depo();
  const varlik = { yukle: () => { yuklenen.push(1); return Promise.resolve({ ok: true, id: 1 }) } };
  const z = aiOrtam({ lang: "en", kit: null, taslak, depo, oturum: new Depo(), varlik }); z.bagla(); await bekle(10);
  const kut = z.s.tum("av-kit-tasi")[0]; assert.ok(kut);
  const [evet, hayir] = kut.dugmeler();
  assert.equal(evet.textContent, "Move to Library"); assert.equal(hayir.textContent, "No, don’t ask again");
  hayir.focus(); hayir.click(); await bekle();
  assert.equal(depo.getItem(K.TASI_ANAHTAR), "hayir");
  assert.equal(z.s.tum("av-kit-tasi").length, 1, "kutu kalır (odak kaybolmasın)");
  assert.equal(hayir.parentNode.hidden, true, "düğmeler gizlenir");
  const dur = kut.children[kut.children.length - 1];
  assert.equal(dur.textContent, "OK, we won’t ask again.");
  assert.equal(z.d.activeElement, dur, "odak durum satırına taşınır");
  assert.ok(dur.isConnected, "odaklanan öğe belgede");
  /* kullanıcı başka yere geçtiyse odak çalınmaz */
  const w = aiOrtam({ kit: null, taslak, depo: new Depo(), oturum: new Depo(), varlik }); w.bagla(); await bekle(10);
  const baska = w.f.appendChild(new E("input", w.d)); baska.focus();
  w.s.tum("av-kit-tasi")[0].dugmeler()[1].click(); await bekle();
  assert.equal(w.d.activeElement, baska, "odak başka öğedeyse yerinde kalır");
  assert.equal(yuklenen.length, 0); assert.ok(!z.istekler.some((i) => i.yontem !== "GET"));
  const yeni = aiOrtam({ kit: null, taslak, depo, oturum: new Depo(), varlik }); yeni.bagla(); await bekle(10);
  assert.equal(yeni.s.tum("av-kit-tasi").length, 0, "bir daha sorulmaz");
});

test("d3) taşıma hatası: sunucu metni gösterilmez, düğmeler yeniden açılır, karar yazılmaz", async () => {
  const taslak = { logo: new Blob([new Uint8Array([1])], { type: "image/png" }) }, depo = new Depo();
  const varlik = { yukle: () => Promise.resolve({ ok: false, hata: { error: "quota", message: "iç ayrıntı" } }), hataMesaj: () => "Kota doldu." };
  const z = aiOrtam({ kit: null, taslak, depo, oturum: new Depo(), varlik }); z.bagla(); await bekle(10);
  const kut = z.s.tum("av-kit-tasi")[0], [evet, hayir] = kut.dugmeler();
  evet.click(); await bekle(10);
  assert.equal(evet.disabled, false); assert.equal(hayir.disabled, false);
  assert.ok(kut.textContent.includes("Kota doldu.")); assert.ok(!kut.textContent.includes("iç ayrıntı"));
  assert.equal(depo.getItem(K.TASI_ANAHTAR), null);
  assert.ok(!z.istekler.some((i) => i.yontem === "PUT"));
});

test("d4) kitte logo varsa ya da yerel logo yoksa taşı sorulmaz", async () => {
  const taslak = { logo: new Blob([new Uint8Array([1])], { type: "image/png" }) };
  const a = aiOrtam({ kit: KIT, taslak, depo: new Depo(), oturum: new Depo() }); a.bagla(); await bekle(10);
  assert.equal(a.s.tum("av-kit-tasi").length, 0);
  const b = aiOrtam({ kit: null, taslak: { logo: null }, depo: new Depo(), oturum: new Depo() }); b.bagla(); await bekle(10);
  assert.equal(b.s.tum("av-kit-tasi").length, 0);
});

test("d5) Taşı GÜNCEL kiti yazar: sayfa açılışındaki kit değil, önbelleksiz GET (başka sekmedeki renk/font/koyu logo ezilmez)", async () => {
  const taslak = { logo: new Blob([new Uint8Array([137, 80])], { type: "image/png" }) };
  const varlik = { yukle: () => Promise.resolve({ ok: true, id: 77 }) };
  const ESKI = { logo_id: null, logo_koyu_id: null, renkler: [], font_baslik: null, font_govde: null };
  const YENI = { logo_id: null, logo_koyu_id: 9, renkler: ["#112233", "#445566"], font_baslik: "serif", font_govde: "sans" };
  const z = aiOrtam({ kit: (n) => (n === 1 ? ESKI : YENI), taslak, depo: new Depo(), oturum: new Depo(), varlik }); z.bagla(); await bekle(10);
  z.s.tum("av-kit-tasi")[0].dugmeler()[0].click(); await bekle(10);
  const put = z.istekler.filter((i) => i.yontem === "PUT"); assert.equal(put.length, 1);
  assert.deepEqual(put[0].govde, { logo_id: 77, logo_koyu_id: 9, renkler: ["#112233", "#445566"], font_baslik: "serif", font_govde: "sans" }, "taze kit + yeni logo");
  assert.equal(z.istekler.filter((i) => i.yontem === "GET" && i.yol === "/app/marka-kit").length, 2, "açılış GET + taşı öncesi taze GET");
});

test("d6) bu arada kite logo eklendiyse ezilmez: dosya kütüphaneye taşınır, PUT yok, kullanıcıya söylenir", async () => {
  const taslak = { logo: new Blob([new Uint8Array([137, 80])], { type: "image/png" }) }, depo = new Depo(), yuklenen = [];
  const varlik = { yukle: () => { yuklenen.push(1); return Promise.resolve({ ok: true, id: 77 }) } };
  const z = aiOrtam({ kit: (n) => (n === 1 ? null : { logo_id: 40, logo_koyu_id: null, renkler: [], font_baslik: null, font_govde: null }), taslak, depo, oturum: new Depo(), varlik }); z.bagla(); await bekle(10);
  const kut = z.s.tum("av-kit-tasi")[0], [evet] = kut.dugmeler(); evet.focus(); evet.click(); await bekle(10);
  assert.equal(yuklenen.length, 1);
  assert.ok(!z.istekler.some((i) => i.yontem === "PUT"), "mevcut kit logosu ezilmez");
  assert.equal(depo.getItem(K.TASI_ANAHTAR), "tasindi");
  const dur = kut.children[kut.children.length - 1];
  assert.equal(dur.textContent, "Logo Kütüphanene taşındı; marka kitindeki mevcut logo değiştirilmedi.");
  assert.equal(z.d.activeElement, dur);
});

test("d7) kit yazımı düşerse yeniden deneme dosyayı ikinci kez yüklemez; taze GET kapalı/ağ hatası → genel metin, PUT yok", async () => {
  const taslak = { logo: new Blob([new Uint8Array([137, 80])], { type: "image/png" }) }, depo = new Depo(), yuklenen = [];
  const varlik = { yukle: () => { yuklenen.push(1); return Promise.resolve({ ok: true, id: 77 }) } };
  let putSay = 0;
  const put = (o) => (++putSay === 1 ? { status: 500, body: { ok: false, error: "internal", message: "iç ayrıntı" } } : { status: 200, body: { ok: true, kit: JSON.parse(o.body) } });
  const z = aiOrtam({ kit: null, taslak, depo, oturum: new Depo(), varlik, put }); z.bagla(); await bekle(10);
  const kut = z.s.tum("av-kit-tasi")[0], [evet, hayir] = kut.dugmeler();
  evet.focus(); evet.click(); await bekle(10);
  assert.equal(evet.disabled, false); assert.equal(hayir.disabled, false);
  assert.equal(z.d.activeElement, evet, "hata: odak Taşı düğmesinde kalır");
  assert.ok(!kut.textContent.includes("iç ayrıntı"));
  assert.equal(depo.getItem(K.TASI_ANAHTAR), null);
  evet.click(); await bekle(10);
  assert.equal(yuklenen.length, 1, "dosya bir kez yüklenir");
  assert.equal(putSay, 2); assert.equal(z.istekler.filter((i) => i.yontem === "PUT")[1].govde.logo_id, 77);
  assert.equal(depo.getItem(K.TASI_ANAHTAR), "tasindi");
  /* taze GET 503 (bayrak bu arada kapandı) ya da ağ hatası → PUT yok, karar yok, düğmeler geri gelir */
  for (const [ds, beklenen] of [[503, K.HATA.tr.not_ready], [500, K.HATA.tr.network]]) {
    const dp = new Depo(), y = aiOrtam({ kit: null, durum: (n) => (n === 1 ? 200 : ds), taslak, depo: dp, oturum: new Depo(), varlik }); y.bagla(); await bekle(10);
    const yk = y.s.tum("av-kit-tasi")[0], [e2, h2] = yk.dugmeler(); e2.click(); await bekle(10);
    assert.ok(!y.istekler.some((i) => i.yontem === "PUT"), ds + ": PUT yok");
    assert.equal(e2.disabled, false); assert.equal(h2.disabled, false); assert.equal(dp.getItem(K.TASI_ANAHTAR), null);
    assert.equal(yk.children[yk.children.length - 1].textContent, beklenen, String(ds));
  }
});

test("c7) kitBagla varlik-kit.js'yi yalnız kütüphane bayrağı açıkken yükler (true → hemen, false → hiç, null → olay bir kez)", async () => {
  const govde = kes(AV, "function kitBagla(");
  const kur = (hak) => {
    const d = belge("tr"), yuk = [], bag = [];
    const w = { smcHak: hak, ckModulAl(a, v) { yuk.push(a + "?v=" + v); w.smcKit = { aiBagla: (c) => bag.push(c) }; return Promise.resolve() } };
    const c = { o: { renk: { girdiler: [{ value: "#000000" }] } } };
    vm.runInNewContext(govde + ";kitBagla(c);", { w, d, c, Promise, KIT_V: "f11", EN: false, aiAcik: () => true, logoDogrula() {}, sonTaslaklar() {}, duyur() {} });
    return { d, yuk, bag, c };
  };
  const a = kur({ kutuphane: { acik: true } }); await bekle();
  assert.deepEqual(a.yuk, ["varlik-kit.js?v=f11"]); assert.equal(a.bag.length, 1); assert.deepEqual(a.c.ilk, ["#000000"]);
  const b = kur({ kutuphane: { acik: false } }); await bekle();
  assert.deepEqual(b.yuk, [], "bayrak kapalı → modül yüklenmez");
  assert.equal((b.d._l["smc:kutuphane"] || []).length, 0, "dinleyici de kurulmaz");
  const n = kur({ kutuphane: { acik: null } }); await bekle();
  assert.deepEqual(n.yuk, [], "bilinmiyor → bekler");
  n.d.olay("smc:kutuphane", { acik: false }); await bekle();
  assert.deepEqual(n.yuk, [], "false gelirse yüklenmez");
  n.d.olay("smc:kutuphane", { acik: true }); await bekle();
  assert.deepEqual(n.yuk, [], "dinleyici bir kez");
  for (const hak of [undefined, {}]) {
    const u = kur(hak); await bekle(); assert.deepEqual(u.yuk, []);
    u.d.olay("smc:kutuphane", { acik: true }); await bekle();
    assert.deepEqual(u.yuk, ["varlik-kit.js?v=f11"], "smcHak henüz yok → olay true ile yüklenir");
  }
});

test("c6) aivideo.js bağı: tek satırlık kitBagla, aiAcik arkasında, ilk renkler yüklemeden önce alınır; ≤889 satır; doğrudan ağ yok", () => {
  assert.ok(AV.split("\n").length <= 890, "satır bütçesi");
  const b = kes(AV, "function kitBagla(");
  assert.match(b, /^function kitBagla\(c\)\{if\(!aiAcik\(\)\)return;c\.ilk=c\.o\.renk\.girdiler\.map/);
  assert.ok(b.includes("Y('varlik-kit.js',KIT_V)") && b.includes("K.aiBagla(c)"));
  assert.ok(!/fetch\(/.test(b), "aivideo.js kit için ağa çıkmaz");
  assert.match(AV, /var KIT_V='f11';function kitBagla/);
  assert.ok(AV.includes("f.appendChild(ak.kok);kitBagla({o:o,s:s,sonK:sonK,f:f,ay:ay});"));
  assert.equal((AV.match(/kitBagla\(/g) || []).length, 2, "tanım + tek çağrı");
  assert.match(KIT_SRC, /^\/\* varlik-kit\.js\?v=f11 /, "KIT_V dosya sürümüyle aynı");
});

/* ---------- e) studyo-kurgu-ek.js markaKur ---------- */
function kurguOrtam({ kd, marka = {}, kit = { logo_id: 31 }, durum = "acik" } = {}) {
  const doc = belge("tr"), yuk = [], src = [], birak = [], durumlar = [];
  const ctx = { marka, kutDurum: () => (typeof kd === "function" ? kd() : kd), varlikSrc: (id) => { src.push(id); return Promise.resolve({ url: "blob:x/" + id }) }, varlikBirak: (id) => birak.push(id), st: {} };
  const smcKit = { yukle: () => { yuk.push(1); return Promise.resolve({ durum, kit }) } };
  class Image { set src(u) { this._s = u; this.naturalWidth = 10; setTimeout(() => this.onload && this.onload(), 0) } get src() { return this._s } }
  const window = { ckModulAl: (a, v) => { window.yuklenen = a + "?v=" + v; window.smcKit = smcKit; return Promise.resolve() }, yuklenen: null };
  const kod = "var KN=null,KD=false,KIT_V='f11';var MY={},MBEK={};" + kes(EK, "function kitDoldur(") + kes(EK, "function markaBirak(") + kes(EK, "function markaVarlik(") + "\nthis.kitDoldur=kitDoldur;this.markaVarlik=markaVarlik;this.MBEK=MBEK;this.KNal=function(){return KN};this.KNkur=function(k){KN=k}";
  const g = { ctx, d: doc, window, Image, URL: { revokeObjectURL() {} }, Promise, setTimeout, T: (a) => a, guncelle: () => {}, markaYokMetni: () => "yok", S: { durum: (m) => durumlar.push(m), toast() {} } };
  vm.runInNewContext(kod, g);
  const kn = new E("p", doc); kn.hidden = true; g.KNkur(kn);
  return { g, doc, yuk, src, birak, kn, marka, window, durumlar };
}

test("e1) markaKur: kutDurum false → eski akış (modül yüklenmez, ağ yok); null → olay bekler, null/false gelirse yine yok", async () => {
  const a = kurguOrtam({ kd: false }); a.g.kitDoldur(); await bekle(10);
  assert.equal(a.window.yuklenen, null); assert.equal(a.yuk.length, 0); assert.equal(a.marka.logo, undefined);
  let durum = null; const b = kurguOrtam({ kd: () => durum }); b.g.kitDoldur(); await bekle(10);
  assert.equal(b.window.yuklenen, null, "bilinmiyorken yüklenmez");
  b.doc.olay("smc:kutuphane", { acik: false }); await bekle(10);
  assert.equal(b.window.yuklenen, null, "olay geldi ama kutDurum hâlâ true değil");
  durum = true; b.doc.olay("smc:kutuphane", { acik: true }); await bekle(10);
  assert.equal(b.window.yuklenen, null, "dinleyici bir kez çalışır");
  const c = kurguOrtam({ kd: undefined }); c.g.kitDoldur(); c.doc.olay("smc:kutuphane", {}); await bekle(10);
  assert.equal(c.window.yuklenen, null);
});

test("e2) markaKur: kutDurum true + boş logo → kit logosu (varlik-kit.js?v=f11), not görünür, kayıt bayrağı; kit yok/404 → sessiz", async () => {
  const a = kurguOrtam({ kd: true }); a.g.kitDoldur(); await bekle(15);
  assert.equal(a.window.yuklenen, "varlik-kit.js?v=f11");
  assert.deepEqual(a.src, [31]); assert.equal(a.marka.logoVarlik, 31); assert.equal(a.marka.logoKit, true);
  assert.equal(a.marka.logoAd, "Marka kiti"); assert.equal(a.kn.hidden, false);
  assert.deepEqual(a.durumlar, [], "geri yükleme gibi sessiz (toast/durum yok)");
  a.g.kitDoldur(); await bekle(10); assert.equal(a.yuk.length, 1, "bir kez");
  for (const o of [{ kit: null }, { kit: { logo_id: null } }, { durum: "kapali" }]) {
    const z = kurguOrtam(Object.assign({ kd: true }, o)); z.g.kitDoldur(); await bekle(10);
    assert.equal(z.src.length, 0, JSON.stringify(o)); assert.equal(z.marka.logo, undefined); assert.equal(z.kn.hidden, true);
  }
});

test("e3) markaKur: dolu logo ezilmez; kit yüklenirken kullanıcı seçerse kullanıcı kazanır; kayıttan geri yükleme kit logosunun üstüne yazar", async () => {
  const a = kurguOrtam({ kd: true, marka: { logo: { im: 1 } } }); a.g.kitDoldur(); await bekle(10);
  assert.equal(a.yuk.length, 0, "dolu logo → kit hiç istenmez"); assert.deepEqual(a.marka.logo, { im: 1 });
  const b = kurguOrtam({ kd: true, marka: { logoVarlik: 4 } }); b.g.kitDoldur(); await bekle(10); assert.equal(b.yuk.length, 0);
  /* yarış: kit isteği sürerken kullanıcı kütüphaneden seçer → kit sonucu atılır */
  const c = kurguOrtam({ kd: true }); c.g.markaVarlik("logo", 31, "Marka kiti", { geri: true, kit: true }); c.g.markaVarlik("logo", 55, "Seçim"); await bekle(15);
  assert.equal(c.marka.logoVarlik, 55); assert.ok(!c.marka.logoKit); assert.ok(c.birak.includes(31), "kit blob'u bırakılır");
  /* kitten dolan logonun üstüne kayıttan geri yükleme yazabilir; kullanıcı seçiminin üstüne yazamaz */
  const e = kurguOrtam({ kd: true }); e.g.kitDoldur(); await bekle(15); assert.equal(e.marka.logoKit, true);
  e.g.markaVarlik("logo", 66, "Kayıt", { geri: true }); await bekle(15);
  assert.equal(e.marka.logoVarlik, 66); assert.equal(e.marka.logoKit, false); assert.equal(e.kn.hidden, true, "not kalkar");
  e.g.markaVarlik("logo", 77, "Kayıt 2", { geri: true }); await bekle(15);
  assert.equal(e.marka.logoVarlik, 66, "kayıttan gelen logo ezilmez");
  e.g.markaVarlik("logo", 88, "Kit", { geri: true, kit: true }); await bekle(15);
  assert.equal(e.marka.logoVarlik, 66, "kit dolu alanı ezmez");
});

test("e4) markaKur: kit logosu silinmişse sessiz (uyarı/toast yok), eski akış sürer", async () => {
  const a = kurguOrtam({ kd: true }); a.g.ctx.varlikSrc = () => Promise.reject(new Error("yok"));
  a.g.kitDoldur(); await bekle(15);
  assert.equal(a.marka.logo, undefined); assert.equal(a.kn.hidden, true); assert.deepEqual(a.durumlar, []);
  assert.equal(a.g.MBEK.logo, undefined, "kırmızı uyarı yazılmaz");
});

test("e5) markaKur metni: not TR/EN eş ve 'değiştir' Kütüphane kartına gider; kitDoldur yalnız markaKur'dan", () => {
  const m = kes(EK, "function markaKur(");
  assert.ok(m.includes("T('Marka kitinden dolduruldu — ','Filled from your brand kit — ')"));
  assert.ok(m.includes("T('değiştir','change')") && m.includes("EN?'/en/library#marka-kit':'/kutuphane#marka-kit'"));
  assert.ok(m.includes("kitDoldur();"));
  assert.equal((EK.match(/kitDoldur\(\)/g) || []).length, 3, "tanım + markaKur + olaydan yeniden deneme");
  assert.ok(!/fetch\(/.test(kes(EK, "function kitDoldur(")), "kurgu-ek doğrudan ağa çıkmaz");
});

/* ---------- f) ?v ve sayfalar ---------- */
test("f1) ?v: Kütüphane sayfaları varlik-kit f1 + varlik-sayfa f7 (K2) + varlik.css f4; ai-video aivideo f39; 4 stüdyo sayfası kurgu-ek f9", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const H = oku(p);
    const a = H.indexOf('/assets/varlik.js?v=f3"'), b = H.indexOf('<script src="/assets/varlik-kit.js?v=f11" defer></script>'), c = H.indexOf('/assets/varlik-sayfa.js?v=f58"');
    assert.ok(a > 0 && b > a && c > b, p + ": varlik → varlik-kit → varlik-sayfa");
    assert.ok(H.includes('href="/assets/varlik.css?v=f51"'), p);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) assert.ok(oku(p).includes('/assets/aivideo.js?v=f102"'), p);
  for (const p of ["gorsel.html", "video.html", "en/video.html", "en/visual.html"]) assert.ok(oku(p).includes('/assets/studyo-kurgu-ek.js?v=f48"'), p);
  assert.match(EK, /KIT_V='f11'/);
});

test("f2) Kütüphane kartı: CSP uyumu (innerHTML/confirm/alert/satır içi stil yok), TR/EN eş metinler", () => {
  const kart = kes(KIT_SRC, "function kartKur(");
  const kod = KIT_SRC.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/innerHTML|confirm\(|alert\(|\.style\.|eval\(/.test(kod), "güvenli DOM");
  const cift = [...kart.matchAll(/L\('([^']*)','([^']*)'\)/g)];
  assert.ok(cift.length >= 20, "kart metinleri L(tr,en) ile");
  for (const [, tr, en] of cift) { assert.ok(tr && en, "boş metin yok"); }
  assert.ok(kart.includes("L('Marka kiti','Brand kit')"));
  assert.ok(kart.includes("kart.hidden=true") && kart.includes("if(r.durum!=='acik')return;"), "404/503'te kart gizli kalır");
});
