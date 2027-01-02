// node --test src/aivideo-video3-f6-istemci.test.mjs — video3 F6 istemci: k7 yeteneği, kabuk seçimi, taslak gidiş-dönüşü, istek gövdeleri,
// altı örnek (TR+EN), palet dokunuşu ve ?v zinciri. Kapalıyken bugünkü davranış. Ağ yok; palet/plan akışı tarayıcıda ayrıca denendi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url), KOK = "../../sites/app.socialmediacorner.co/";
const oku = p => readFileSync(new URL(KOK + p, import.meta.url), "utf8"), kopya = x => JSON.parse(JSON.stringify(x));
const S = req(KOK + "assets/aivideo-sema.js"), OZ = req(KOK + "assets/aivideo-ozel.js"), AK = req(KOK + "assets/aivideo-akis.js");
const KM = req(KOK + "assets/aivideo-kompozitor.js"), PU = req(KOK + "assets/aivideo-puan.js"), AV = oku("assets/aivideo.js"), HOST = oku("assets/aivideo-sahne-host.js");
const { ORNEK_FILM_1 } = await import("./aivideo-istem.js");

const ISARET = { v: 1, kart: "kk", dil: "tr", veriler: [] };
const film0 = () => ({ ...kopya(ORNEK_FILM_1), dil: "tr" });
const film7 = () => { const f = film0(); f.anlati = "beklenti_gercek"; f.sahneler.forEach((s, i) => { s.kadraj = ["genis", "yakin", "orta"][i % 3]; });
  f.sahneler[0].karakterler = [{ ad: "Usta", poz: "isaret", ifade: "gulen" }]; return f; };
const temiz = f => { const r = S.aivideoTemizle(f, { dil: "tr", sure: 30, palet: "smc-amber", tarz: f.tarz, kaynakli: true, yaratici: true }); assert.ok(r.ok, JSON.stringify(r)); return r.film; };

function ozel(kredi, cevap = () => ({ ok: true })) {
  const giden = [], w = { console: { warn() {} }, TextEncoder, AbortController, crypto: globalThis.crypto, localStorage: { getItem: () => null, setItem() {} },
    fetch(url, o) { const g = JSON.parse(o.body); if (!url.endsWith("/gen/quota")) giden.push(g);
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(url.endsWith("/gen/quota") ? { ok: true, aivideo_kredi: { birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true, ...kredi } } : cevap(g)) }); } };
  const o = OZ.kur({ w, EN: false, T: t => t, el: () => { throw new Error("DOM yok"); }, uid: p => p, sayi: v => (typeof v === "number" && Number.isFinite(v) ? v : null), duyur() {}, hataYazi: e => e.kod, HATA: {},
    aiAcik: () => true, api: "https://api.example", jeton: () => "tok", ornek: false, S, M: {}, FPS: 30 });
  return { o, giden };
}

test("yetenek: k7 yalnız kotadaki k7_acik === true ile; alan yoksa ya da başka değerse kapalı", async () => {
  for (const [k, v] of [[{}, false], [{ k7_acik: false }, false], [{ k7_acik: "1" }, false], [{ k7_acik: 1 }, false], [{ k7_acik: true }, true]]) {
    const { o } = ozel(k); assert.equal(o.k7Acik(), false, "kota okunmadan kapalı"); await o.oku(); assert.equal(o.k7Acik(), v, JSON.stringify(k));
  }
});

test("kabuk projeden okunur: eski film 3, film.kabuk 7 ya da sahne işareti 7; ayarın açık/kapalı olması değiştirmez", async () => {
  const isaretli = film0(); isaretli.sahneler[1].ozel = { k7: ISARET };
  for (const k of [{}, { k7_acik: true }]) {
    const { o } = ozel(k); await o.oku();
    assert.equal(o.kabukOf(film0()), 3); assert.equal(o.kabukOf({ ...film0(), kabuk: 7 }), 7); assert.equal(o.kabukOf(isaretli), 7);
    for (const x of [null, undefined, {}, { kabuk: 9 }, { kabuk: "7" }]) assert.equal(o.kabukOf(x), 3);
  }
});

test("sahne isteği projenin kabuğunu yollar; dönen k7 işareti koda bağlı saklanır, işaretsiz yeni kod eskisini siler", async () => {
  for (const [kabuk, k7, eski] of [[3, undefined, 0], [7, ISARET, 1], [7, undefined, 1]]) {
    const { o, giden } = ozel({ k7_acik: true }, () => ({ ok: true, kod_id: 5, kod: "sahne(function(){})", teknik: "cv", ...(k7 ? { k7 } : {}) }));
    await o.oku();
    const f = film0(); if (kabuk === 7) f.kabuk = 7;
    const s = f.sahneler[1]; f.sahneler[1] = { ...s, tur: "ozel", ozel: { teknik: "cv", yedek_tur: s.tur, kod_id: "p1", ...(eski ? { k7: { ...ISARET, kart: "hy" } } : {}) } };
    await o.kodlar(f, { yaratici: true }, "proje-k7-0001", () => {});
    assert.ok(giden.length && giden.filter(g => g.mod === "sahne").every(g => g.kabuk === kabuk), JSON.stringify(giden));
    assert.deepEqual(f.sahneler[1].ozel.k7, k7);
  }
});

test("sema: k7 alanları süzülür ve kompozitörden sonra da durur; eski filmde yeni alan belirmez", () => {
  const w = { localStorage: { getItem: () => null, setItem() {} } };
  const f = KM.yeniFilm(temiz(film7()), w, { sure: 30, tohum: 7 });
  assert.equal(f.anlati, "beklenti_gercek"); assert.equal(f.sahneler[0].kadraj, "genis");
  assert.deepEqual(f.sahneler[0].karakterler, [{ ad: "Usta", poz: "isaret", ifade: "gulen" }]);
  assert.equal(AK.k7Plan(film7()), true); assert.equal(AK.k7Plan(film0()), false);
  const e = JSON.stringify(temiz(film0())); for (const a of ["anlati", "kadraj", "karakterler", "kabuk", "k7"]) assert.ok(!e.includes(`"${a}"`), a);
  const b = film7(); b.anlati = "roman"; b.sahneler[0].kadraj = "uzay"; b.sahneler[0].karakterler = [{ ad: "A", poz: "ucuyor", ifade: "?" }, { ad: "a" }, { ad: "B" }, { ad: "C" }];
  const t = temiz(b); assert.ok(!("anlati" in t) && !("kadraj" in t.sahneler[0])); assert.deepEqual(t.sahneler[0].karakterler.map(k => [k.ad, k.poz, k.ifade]), [["A", "ayakta", "notr"], ["B", "ayakta", "notr"]]);
});

test("taslak: k7 projesi sürüm 7 ile yazılır ve kodu, işareti, kabuğu aynen geri gelir; eski kayıt k3'te kalır", async () => {
  const w = { localStorage: { getItem: k => (k === "smc-yerel-sahip" ? "s1" : null), setItem() {} } };
  new Function("window", "module", oku("assets/aivideo-taslak-db.js"))(w, undefined);
  const TK = w.SmcAvTaslakDb.kur({ S, OZ: { yaraticiFilm: () => true, kabuk: 3 }, VRM: null, AK, SV: null, TY: null, EN: false, ORANLAR: ["9:16", "1:1"], logoAyarAl: x => x || {}, duyur() {}, taslaklar() {}, P: () => null });
  const kur = (f, kabuk, k7) => { const s = f.sahneler[1]; f.sahneler[1] = { ...s, tur: "ozel", ozel: { teknik: "cv", yedek_tur: s.tur, kod_id: 4, kod: "sahne(function(){})", ...(k7 ? { k7 } : {}) } };
    return { id: "taslak-k7-0001", ad: "x", film: f, oran: "9:16", sure: 30, logo: null, tarih: 1, sahip: "s1", kabuk }; };
  const y = TK.kayitOku(kur({ ...temiz(film7()), kabuk: 7 }, 7, ISARET)), e = TK.kayitOku(kur(temiz(film0()), 3)), g = TK.kayitOku(kur(temiz(film0()), 9));
  const fY = (y.film || y.P?.film), fE = (e.film || e.P?.film), fG = (g.film || g.P?.film);
  assert.equal(S.filmKabuk(fY), 7); assert.equal(fY.sahneler[1].ozel.kod, "sahne(function(){})"); assert.deepEqual(fY.sahneler[1].ozel.k7, ISARET); assert.equal(fY.sahneler[0].kadraj, "genis");
  assert.equal(S.filmKabuk(fE), 3); assert.ok(!("kabuk" in fE)); assert.ok(fE.sahneler[1].ozel.kod);
  assert.ok(!fG.sahneler[1].ozel.kod, "bilinmeyen yeni kabuğun kodu yine düşer");
  assert.match(oku("assets/aivideo-taslak-db.js"), /kabuk:S\.filmKabuk\?S\.filmKabuk\(P\.film\):OZ\.kabuk/);
});

test("geliştir/benzer/puan gövdesi: kabuk 7 yalnız k7 projesinde; çocuk kabuğu devralır; eski gövdeler aynı", () => {
  const e = temiz(film0()), y = { ...temiz(film7()), kabuk: 7 };
  const g3 = AK.gelistirGovde(e, "ebeveynA1b2", [1], "daha kısa", 30), g7 = AK.gelistirGovde(y, "ebeveynA1b2", [1], "daha kısa", 30);
  assert.ok(g3 && !("kabuk" in g3.govde)); assert.equal(g7.govde.kabuk, 7); assert.doesNotMatch(JSON.stringify(g7.govde), /"kod"|"k7"/);
  const cev = { ok: true, proje_id: "cocukZ9y8x7", tohum: 777, ozel: [] };
  assert.equal(AK.cocukFilm(y, [], cev, {}).film.kabuk, 7); assert.ok(!("kabuk" in AK.cocukFilm(e, [], cev, {}).film));
  const t = { sure: 30, oran: "9:16", dil: "tr", palet: "smc-amber", renkler: null }, al = { konu: "Yeni bir kahve tanıtımı", kitle: "" };
  const b3 = AK.benzerGovde(al, "ebeveynA1b2", t); assert.ok(!("kabuk" in b3)); assert.deepEqual(AK.benzerGovde(al, "ebeveynA1b2", { ...t, kabuk: 7 }), { ...b3, kabuk: 7 }); assert.deepEqual(AK.benzerGovde(al, "ebeveynA1b2", { ...t, kabuk: 3 }), b3);
});

/* ---- örnekler ---- */
class D { constructor(a) { this.tagName = a.toUpperCase(); this.children = []; this.attrs = {}; this.dinle = {}; this.className = ""; this._y = ""; this.style = { setProperty() {} }; this.disabled = false; }
  appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; } remove() { const e = this.parentNode; if (e) e.children = e.children.filter(x => x !== this); this.parentNode = null; }
  setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  click() { (this.dinle.click || []).forEach(f => f({ target: this, preventDefault() {} })); } get textContent() { return this._y + this.children.map(c => c.textContent).join(""); } set textContent(v) { this._y = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach(c => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; } querySelectorAll(s) { return this.hepsi(c => (" " + c.className + " ").includes(" " + s.slice(1) + " ")); } }
globalThis.document = { createElement: a => new D(a), createElementNS: (n, a) => new D(a) };
const AR = req(KOK + "assets/aivideo-arayuz.js");
const AD = { tr: ["Beklenti ve gerçek", "Önce ve sonra", "Ürün 30 saniyede", "Karşılaştırma", "İtiraza cevap", "Perde arkası"],
  en: ["Expectation vs reality", "Before and after", "Product in 30 seconds", "Side by side", "Answer an objection", "Behind the scenes"] };

test("örnekler: kapalıyken bugünkü üç, açıkken tam altı; metinler kısa, tekrarsız, rakam iddiası ve F7 türleri yok", () => {
  assert.equal(AR.ORNEKLER.length, 3); assert.equal(AR.ORNEKLER7.length, 6);
  assert.deepEqual(AR.ORNEKLER7.map(x => x[3]), AD.tr); assert.deepEqual(AR.ORNEKLER7.map(x => x[4]), AD.en);
  for (const x of AR.ORNEKLER7) {
    for (const m of [x[1], x[2]]) { assert.ok(m.length >= 40 && m.length <= 300, m.length + " " + m); assert.ok(AR.ornekMi(m)); assert.doesNotMatch(m, /[%₺$€]|—|\d{3,}/); }
    for (const m of [x[3], x[4]]) assert.ok(m.length <= 24, m);
    for (const m of [x[5], x[6]]) assert.ok(m && m.length <= 44, m);
  }
  assert.equal(new Set(AR.ORNEKLER7.map(x => x[1])).size, 6);
  assert.doesNotMatch(JSON.stringify(AR.ORNEKLER7), /Rakamlarla|Gizli maliyet|Hidden cost|By the numbers/i);
  assert.equal(AR.ornekMi("benim yazdığım"), false);
});

test("örnek listesi kota gelince 3'ten 6'ya döner; aynı durumda dokunmaz; kilidi ve kullanıcının metnini korur", () => {
  for (const en of [false, true]) {
    const secilen = [], k = AR.ornekler({ en, EN: en, sec: m => secilen.push(m) }), ad = () => k.querySelectorAll(".av-ornek");
    assert.equal(ad().length, 3); assert.equal(k.yenile(false), false);
    ad()[0].disabled = true; assert.equal(k.yenile(true), true); assert.equal(k.yenile(true), false);
    assert.equal(ad().length, 6); assert.ok(ad().every(b => b.disabled)); ad().forEach((b, i) => assert.ok(b.textContent.includes(AD[en ? "en" : "tr"][i]), b.textContent));
    ad()[0].click(); assert.equal(secilen.length, 1); assert.ok(AR.ornekMi(secilen[0]));
    k.dur = () => true; ad()[1].click(); assert.equal(secilen.length, 1, "korumada metin ezilmez");
    assert.equal(k.yenile(false), true); assert.equal(ad().length, 3);
  }
});

test("aivideo.js: kabuk 7 ve paletSec yalnız yaratıcı + k7Acik; paletSec dokunulmamış varsayılan palette; sürüm yanıttan", () => {
  assert.ok(AV.includes("if(yar&&OZ.k7Acik()){govde.kabuk=7;if(!o.dokundu&&v.palet==='smc-amber')govde.paletSec=true}"));
  assert.ok(AV.includes("if(govde.mod==='istem'&&govde.kip==='yaratici'&&OZ.k7Acik())govde.kabuk=7;"));
  assert.ok(AV.includes("if(AK.k7Plan(y.film))r.film.kabuk=7;")); assert.equal((AV.match(/paletSec=true/g) || []).length, 1);
  assert.equal(typeof PU.kur, "function"); assert.match(oku("assets/aivideo-puan.js"), /kabukAl\(pid\) === 7\) g\.kabuk = 7/);
  assert.match(HOST, /https:\/\/smc-sahne\.pages\.dev\/k7\?v=1/);
});

test("?v: değişen dosyalar TR+EN'de aynı yeni sürümde; sahne-host yönetimde de", () => {
  const V = { "aivideo-sema.js": "f12", "aivideo-sahne-host.js": "f16", "aivideo-ozel.js": "f17", "aivideo-taslak-db.js": "f3", "aivideo-akis.js": "f10", "aivideo-puan.js": "f14", "aivideo-arayuz.js": "f33", "aivideo.js": "f105" };
  for (const p of ["ai-video.html", "en/ai-video.html"]) { const h = oku(p); for (const [d, v] of Object.entries(V)) assert.deepEqual([...h.matchAll(new RegExp(`/${d.replace(".", "\\.")}\\?v=(f\\d+)`, "g"))].map(m => m[1]), [v], p + " " + d); }
  assert.match(oku("hesap/admin.html"), /aivideo-sahne-host\.js\?v=f16/);
});
