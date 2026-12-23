// aivideo-akis.js (SmcAvAkis, F10 U5) — Akış formu (Oto gönderilmez, brif.yonetim elle seçileni ezmez), sahne sayısı notu,
// Varyasyon/Geri (yalnız kompozitör, metin ve sahne sırası korunur, son 5 tohum birebir döner) ve aivideo.js bağlantısı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

let ag = 0;
globalThis.fetch = () => { ag++; throw new Error("gerçek ağ isteği yasak"); };

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: "", id: "", _yazi: "", attrs: {}, dinle: {}, checked: false, open: false, type: "", name: "", value: "", htmlFor: "" }); }
  appendChild(c) { this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  olay(t, e = {}) { (this.dinle[t] || []).forEach(f => f.call(this, e)); return e; }
  get textContent() { return this._yazi + this.children.map(c => c.textContent).join(""); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach(c => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
}
globalThis.document = { createElement: ad => new Dugum(ad) };

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const S = req(KOK + "aivideo-sema.js");
const KY = req(KOK + "aivideo-paket/kayit.js");
for (const ad of S.TARZ) KY.kaydet(req(KOK + "aivideo-paket/" + ad + ".js"));
const K = req(KOK + "aivideo-kompozitor.js");
const AK = req(KOK + "aivideo-akis.js");
const JS = readFileSync(new URL(KOK + "aivideo.js", import.meta.url), "utf8");
const KAYNAK = readFileSync(new URL(KOK + "aivideo-akis.js", import.meta.url), "utf8");
/* AX2: taslak okuma/yazma (kilit, tv alanları) aivideo-taslak-db.js'te */
const TDB = readFileSync(new URL(KOK + "aivideo-taslak-db.js", import.meta.url), "utf8");
const kopya = x => JSON.parse(JSON.stringify(x));

/* ---------- form ---------- */
const alan = (F, ad) => F.kok.hepsi(x => x.name === ad);
const sec = (F, ad, v) => { const s = alan(F, "akis_" + ad)[0]; s.value = v; s.olay("change"); };
const isaretle = (F, v, acik = true) => { const i = alan(F, "akis_vurgu").find(x => x.value === v); i.checked = acik; i.olay("change"); };
const ozet = F => F.kok.hepsi(x => x.className === "st-ozet")[0].textContent;

test("form: varsayılan kapalı, hepsi Oto → gövdeye hiçbir şey gitmez; etiket, aria-expanded, TR/EN", () => {
  for (const EN of [false, true]) {
    const F = AK.form({ EN });
    assert.equal(F.kok.tagName, "DETAILS"); assert.equal(F.kok.open, false);
    assert.equal(F.oku(), null);
    assert.equal(ozet(F), EN ? "Automatic" : "Otomatik");
    const sm = F.kok.children[0];
    assert.equal(sm.tagName, "SUMMARY"); assert.equal(sm.getAttribute("aria-expanded"), "false");
    F.kok.open = true; F.kok.olay("toggle"); assert.equal(sm.getAttribute("aria-expanded"), "true");
    const giris = F.kok.hepsi(x => x.tagName === "SELECT" || x.tagName === "INPUT"), etiket = F.kok.hepsi(x => x.tagName === "LABEL");
    assert.equal(giris.length, 10);
    assert.equal(new Set(giris.map(x => x.id)).size, 10);
    for (const g of giris) assert.ok(etiket.some(l => l.htmlFor === g.id && l.textContent), g.name);
    assert.equal(F.kok.hepsi(x => x.tagName === "LEGEND").length, 1);
    assert.deepEqual(alan(F, "akis_sahne_sayisi")[0].children.map(x => x.value), ["oto", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14"]);
  }
  assert.ok(!/—/.test(AK.form({ EN: true }).kok.textContent + AK.form({}).kok.textContent), "arayüz metninde uzun tire yok");
});

test("form: yalnız seçilen alanlar gider; değerler worker sözleşmesinden (yonetimTemizle aynen kabul eder)", () => {
  const F = AK.form({});
  sec(F, "tempo", "hizli");
  assert.deepEqual(F.oku(), { tempo: "hizli" });
  sec(F, "sahne_sayisi", "7"); isaretle(F, "fiyat"); isaretle(F, "rakam"); sec(F, "kapanis", "cta");
  assert.deepEqual(F.oku(), { tempo: "hizli", sahne_sayisi: 7, kapanis: "cta", vurgu: ["rakam", "fiyat"] });
  assert.equal(ozet(F), "Hızlı · 7 sahne · Kapanış: Eylem çağrısıyla · Vurgu: Rakamlar, Fiyat");
  sec(F, "tempo", "oto"); sec(F, "sahne_sayisi", "oto"); sec(F, "kapanis", "oto"); isaretle(F, "fiyat", false); isaretle(F, "rakam", false);
  assert.equal(F.oku(), null);
  assert.equal(typeof S.yonetimTemizle, "function");
  const dis = { vurgu: "vurgu" };
  for (const s of F.kok.hepsi(x => x.tagName === "SELECT")) for (const op of s.children.slice(1)) {
    const k = s.name.slice(5), v = k === "sahne_sayisi" ? Number(op.value) : op.value;
    assert.deepEqual(S.yonetimTemizle({ [k]: v })[k], v, k + " " + v);
  }
  const hepsi = alan(F, "akis_vurgu").map(x => x.value);
  assert.deepEqual([...S.yonetimTemizle({ [dis.vurgu]: hepsi }).vurgu].sort(), [...hepsi].sort());
});

test("form: brif.yonetim doldurur ve bölümü açar; elle seçilen ezilmez; önceki briften kalan temizlenir", () => {
  const F = AK.form({});
  sec(F, "tempo", "sakin");
  assert.equal(F.doldur({ tempo: "hizli", ton: "ilham", vurgu: ["urun"], sahne_sayisi: 8, acilis: "oto" }), 3);
  assert.equal(F.kok.open, true);
  assert.deepEqual(F.oku(), { tempo: "sakin", ton: "ilham", sahne_sayisi: 8, vurgu: ["urun"] });
  F.doldur({ acilis: "soru" });
  assert.deepEqual(F.oku(), { tempo: "sakin", acilis: "soru" }, "önceki briften gelen ton/sahne/vurgu kalmaz, elle seçilen kalır");
  F.doldur(undefined); assert.deepEqual(F.oku(), { tempo: "sakin" });
  F.doldur({ ton: "yok", sahne_sayisi: 99, vurgu: "x", kapanis: "<b>" }); assert.deepEqual(F.oku(), { tempo: "sakin" }, "tanınmayan değer Oto");
  const bos = AK.form({}); assert.equal(bos.doldur({}), 0); assert.equal(bos.kok.open, false, "doldurulan yoksa kapalı kalır");
});

test("form: anlik/geri (Önceki metne dön) alanları ve elle seçimi birlikte döndürür", () => {
  const F = AK.form({});
  sec(F, "ton", "ciddi"); const a = F.anlik();
  F.doldur({ tempo: "hizli" }); F.geri(a);
  assert.deepEqual(F.oku(), { ton: "ciddi" });
  F.doldur({ ton: "samimi" }); assert.deepEqual(F.oku(), { ton: "ciddi" });
});

test("form: onay kutusunda Enter formu göndermez, Boşluk serbest", () => {
  const i = alan(AK.form({}), "akis_vurgu")[0]; let n = 0;
  i.olay("keydown", { key: "Enter", preventDefault: () => n++ }); i.olay("keydown", { key: " ", preventDefault: () => n++ });
  assert.equal(n, 1);
});

test("sahneNot: yalnız istenen ≠ gelen; TR/EN; bozuk girdi sessiz", () => {
  assert.match(AK.sahneNot([{ kod: "sahne_sayisi", istenen: 5, gelen: 6 }], false), /5 sahne istemiştin.*6 sahnede.*silebilirsin/);
  assert.match(AK.sahneNot([{ kod: "x" }, { kod: "sahne_sayisi", istenen: 9, gelen: 6 }], true), /asked for 9 scenes.* 6\. .*duplicate/);
  for (const x of [null, "x", [], [null], [{ kod: "sahne_sayisi", istenen: 5, gelen: 5 }], [{ kod: "sahne_sayisi", istenen: "<b>", gelen: 5 }]]) assert.equal(AK.sahneNot(x, false), "");
});

/* ---------- varyasyon ---------- */
const ANA = ["tohum", "imza", "yonetim"];
const kisisel = f => ({ baslik: f.baslik, palet: f.palet, tarz: f.tarz, s: f.sahneler.map(s => { const k = kopya(s); for (const a of ["hareket", "gecis", "bolum", "vurus"]) delete k[a]; return k; }) });
function yeni(tarz = "kinetik") {
  const r = S.sablonUret(S.SABLONLAR[0].id, {}, { dil: "tr", sure: 30, tarz }); assert.ok(r.ok);
  const u = K.uret(kopya(r.film), { tohum: 12345 }); assert.equal(u.film.tohum, 12345); return u.film;
}
function kur(film, ek = {}) {
  const depo = new Map(), w = { SmcAvPaket: KY, localStorage: { getItem: k => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, v) } };
  const P = { film, uyg: 0, soz: [] };
  P.v = AK.varyasyon({ film: () => P.film, w, K, S, EN: false, sesli: () => false, uygula: () => P.uyg++, duyur: t => P.soz.push(t), ...ek });
  P.dugme = P.v.kok.hepsi(x => x.tagName === "BUTTON");
  return P;
}

test("varyasyon: yeni tohum + hareket; metin, sıra, palet, stil aynı; ağ yok; Geri birebir döner", () => {
  const P = kur(yeni()), ilk = kopya(P.film), n = ag;
  assert.equal(P.v.degistir(), true);
  assert.notEqual(P.film.tohum, ilk.tohum);
  assert.notDeepEqual(P.film.sahneler.map(s => s.hareket), ilk.sahneler.map(s => s.hareket));
  assert.deepEqual(kisisel(P.film), kisisel(ilk));
  assert.deepEqual(P.v.kilit(), { zaman: false, bolum: false, gecis: [] }, "varyasyonun kendi yazdıkları elle düzenleme sayılmaz");
  assert.equal(P.v.geri(), true);
  assert.deepEqual(kopya(P.film), ilk);
  assert.equal(P.v.geri(), false); assert.equal(P.uyg, 2); assert.equal(ag, n);
});

test("varyasyon: sınırsız basılır, Geri en çok 5 adım; her adım o anki filmi birebir verir; düğme durumu", () => {
  const P = kur(yeni("neon")), iz = [kopya(P.film)], [vb, gb] = P.dugme;
  assert.equal(gb.getAttribute("aria-disabled"), "true"); assert.equal(vb.type, "button");
  for (let i = 0; i < 12; i++) { vb.olay("click"); iz.push(kopya(P.film)); }
  assert.equal(new Set(iz.map(f => f.tohum)).size, 13);
  assert.equal(gb.getAttribute("aria-disabled"), null); assert.match(gb.getAttribute("aria-label"), /5 adım/);
  for (let i = 11; i >= 7; i--) { gb.olay("click"); assert.deepEqual(kopya(P.film), iz[i], "adım " + i); }
  const u = P.uyg; gb.olay("click"); assert.equal(P.uyg, u); assert.deepEqual(kopya(P.film), iz[7]);
  assert.equal(gb.getAttribute("aria-disabled"), "true");
});

test("varyasyon: elle metin, silme, taşıma, kopya korunur; Geri silinen sahneyi getirmez, sırayı bozmaz", () => {
  const P = kur(yeni("pop")); P.v.degistir();
  const b = P.film.sahneler[1], alanlar = Object.keys(b).filter(k => typeof b[k] === "string" && !["tur", "gecis", "bolum"].includes(k));
  if (alanlar.length) b[alanlar[0]] = "Elle yazdım";
  P.film.baslik = "Benim başlığım";
  P.film.sahneler.splice(3, 1);
  P.film.sahneler.splice(2, 0, P.film.sahneler.splice(1, 1)[0]);
  const c = kopya(P.film.sahneler[0]); AK.kopya(P.film.sahneler[0], c); P.film.sahneler.splice(1, 0, c);
  const once = kisisel(P.film);
  for (let i = 0; i < 4; i++) { assert.equal(P.v.degistir(), true); assert.deepEqual(kisisel(P.film), once); }
  for (let i = 0; i < 5; i++) { P.v.geri(); assert.deepEqual(kisisel(P.film), once); }
});

test("varyasyon: elle seçilen geçiş o sahnede, elle zamanlama ve bölüm tüm filmde korunur", () => {
  const P = kur(yeni("retro")); P.v.degistir();
  const yg = P.film.sahneler[2].gecis === "fade" ? "cut" : "fade"; P.film.sahneler[2].gecis = yg;
  P.film.sahneler[1].vurus += 3;
  const v = P.film.sahneler.map(s => s.vurus), bpm = P.film.bpm;
  for (let i = 0; i < 5; i++) { P.v.degistir(); assert.equal(P.film.sahneler[2].gecis, yg); assert.deepEqual(P.film.sahneler.map(s => s.vurus), v); assert.equal(P.film.bpm, bpm); }
  P.v.geri(); assert.equal(P.film.sahneler[2].gecis, yg); assert.deepEqual(P.film.sahneler.map(s => s.vurus), v);
  const k = P.v.kilit(); assert.equal(k.zaman, true); assert.deepEqual(k.gecis, [2]);
  /* kilit taslakla taşınır; düzenlenen sahne nesnesi değişse de (tasi) sürer */
  const Q = kur(kopya(P.film), { kilit: AK.kilitAl(kopya(k)) });
  Q.film.sahneler[2] = AK.tasi(Q.film.sahneler[2], kopya(Q.film.sahneler[2]));
  Q.v.degistir(); assert.equal(Q.film.sahneler[2].gecis, yg); assert.deepEqual(Q.film.sahneler.map(s => s.vurus), v);
});

test("varyasyon: seslendirme varken zamanlama değişmez", () => {
  const P = kur(yeni("minimal"), { sesli: () => true }), v = P.film.sahneler.map(s => s.vurus), bpm = P.film.bpm;
  for (let i = 0; i < 4; i++) P.v.degistir();
  assert.deepEqual(P.film.sahneler.map(s => s.vurus), v); assert.equal(P.film.bpm, bpm);
});

test("varyasyon: kilitsiz eski kayıt (tohumsuz) açılınca değişmez; varyasyonda yalnız hareket gelir, Geri eskiye döner", () => {
  const r = S.sablonUret(S.SABLONLAR[1].id, {}, { dil: "tr", sure: 30, tarz: "veri" }), eski = kopya(r.film);
  const P = kur(r.film, { kilit: null });
  assert.deepEqual(kopya(P.film), eski, "açmak filmi değiştirmez");
  P.v.degistir();
  assert.ok(P.film.tohum != null);
  for (const k of ["gecis", "bolum", "vurus"]) assert.deepEqual(P.film.sahneler.map(s => s[k]), eski.sahneler.map(s => s[k]), k);
  P.v.geri(); assert.deepEqual(kopya(P.film), eski);
});

test("varyasyon: kompozitör hata verirse film aynı kalır, Geri adımı yazılmaz; localStorage kapalıysa da çalışır", () => {
  const P = kur(yeni(), { K: { yeniFilm: f => f } }), ilk = kopya(P.film);
  assert.equal(P.v.degistir(), false); assert.deepEqual(kopya(P.film), ilk); assert.equal(P.uyg, 0); assert.equal(P.v.geri(), false);
  const w = { SmcAvPaket: KY }; Object.defineProperty(w, "localStorage", { get() { throw new Error("SecurityError"); } });
  const Q = kur(yeni(), { w }); assert.equal(Q.v.degistir(), true);
});

test("varyasyon: sonuç şemadan ve kalite kapısından geçer; kayda yazılan film açılınca birebir aynı (tohum dahil)", () => {
  for (const tarz of S.TARZ) {
    const P = kur(yeni(tarz));
    for (let i = 0; i < 6; i++) {
      P.v.degistir();
      assert.ok(P.film.sahneler.filter(s => s.gecis === "flash").length <= S.AV.FLASH, tarz);
      assert.ok(P.film.sahneler.filter(s => s.bolum === "peak").length <= 1, tarz);
      const t = S.aivideoTemizle(kopya(P.film), { dil: "tr", palet: P.film.palet, tarz, kaynakli: true });
      assert.ok(t.ok, tarz);
      for (const k of ANA) assert.deepEqual(t.film[k], P.film[k], tarz + " " + k);
      assert.deepEqual(t.film.sahneler.map(s => s.hareket), P.film.sahneler.map(s => s.hareket), tarz);
    }
  }
});

/* ---------- aivideo.js bağlantısı ---------- */
test("bağlantı: yonetim gövdeye yalnız doluysa girer; uyarı, kilit, tohumlu dosya adı; akış dosyasında ağ/innerHTML yok", () => {
  assert.match(JS, /var yn=ak\.oku\(\);if\(yn\)govde\.yonetim=yn;/);
  assert.match(JS, /akisNot=AK\.sahneNot\(y\.uyarilar,EN\)/);
  assert.match(TDB, /kilit:P\.vr\?P\.vr\.kilit\(\):null/);
  assert.match(JS, /kilit:t\.kilit\|\|null/);
  /* U7: MP4, WAV, SRT, VTT, kapak ve Yayınla adı aynı tohumu taşır (her dosyaAdi çağrısı tohumla biter) */
  const adlar = JS.split("D.dosyaAdi(").slice(1).map(p => p.slice(0, p.search(/[;}]/)));
  assert.equal(adlar.length, 6);
  for (const p of adlar) assert.match(p, /(?:P\.film|anl\.film|\bf)\.tohum\)/, p);
  assert.ok(!/fetch|XMLHttp|WebSocket|innerHTML|insertAdjacentHTML|eval\(/.test(KAYNAK.replace(/\/\*[\s\S]*?\*\//g, "")));
});

/* ---------- U7 ---------- */
test("U7 form.konu: konu yarıdan çok değişince brifin doldurduğu alanlar Oto'ya döner, elle seçilen kalır; küçük düzeltmede kalır", () => {
  const F = AK.form({});
  sec(F, "ton", "ciddi");
  F.doldur({ tempo: "hizli", sahne_sayisi: 5 }, "Yeni panel tanıtımı, hızlı tempolu, 5 sahne");
  assert.equal(F.konu("Yeni panel tanıtımı, hızlı tempolu, 5 sahne olsun"), false);
  assert.deepEqual(F.oku(), { tempo: "hizli", ton: "ciddi", sahne_sayisi: 5 }, "küçük düzeltme");
  const a = F.anlik();
  assert.equal(F.konu("8 sahnelik sakin bir kafe sadakat videosu"), true);
  assert.deepEqual(F.oku(), { ton: "ciddi" }, "eski konunun tempo/sahne değeri yeni konuyu ezmez");
  assert.equal(F.konu("tamamen başka bir şey"), false, "temizlendikten sonra tekrar tetiklenmez");
  F.geri(a); assert.deepEqual(F.oku(), { tempo: "hizli", ton: "ciddi", sahne_sayisi: 5 });
  assert.equal(F.konu(""), true, "konu silinince de temizlenir");
  const G = AK.form({}); G.doldur({ tempo: "sakin" }); assert.equal(G.konu("x y z"), false, "konusuz doldurma (eski çağrı) dokunulmaz");
  assert.deepEqual(G.oku(), { tempo: "sakin" });
});

test("U7 varyasyon.stil: stil değişince hareket yeni paketin yapısından (aynı tohum), metin/zamanlama/geçiş aynı; tohumsuz film değişmez", () => {
  const P = kur(yeni("neon")), once = kopya(P.film);
  P.film.tarz = "minimal";
  assert.equal(P.v.stil(), true);
  const isk = { acilis: once.imza.split("|")[4], kapanis: once.imza.split("|")[5] };
  const bek = K.uret(kopya({ ...once, tarz: "minimal" }), { tohum: once.tohum, iskelet: isk, koru: true }).film;
  assert.deepEqual(P.film.sahneler.map(s => s.hareket), bek.sahneler.map(s => s.hareket));
  assert.deepEqual(P.film.sahneler.map(s => [s.vurus, s.gecis, s.bolum]), once.sahneler.map(s => [s.vurus, s.gecis, s.bolum]));
  assert.deepEqual(kisisel(P.film), kisisel({ ...once, tarz: "minimal" }));
  const Y = req(KOK + "aivideo-paket/minimal.js").yapi;
  /* ilk/son sahne iskelet arketipini taşır (sert → sars gibi, paket setinin dışında olabilir); aradakiler paketin kamerasından */
  P.film.sahneler.slice(1, -1).forEach(s => { if (s.hareket && s.hareket.kamera_stil && s.bolum !== "peak") assert.ok(s.hareket.kamera_stil in Y.kamera, s.hareket.kamera_stil); });
  const eski = kopya(once); delete eski.tohum; for (const s of eski.sahneler) delete s.hareket;
  const Q = kur(eski); Q.film.tarz = "minimal"; assert.equal(Q.v.stil(), false);
});

test("U7b varyasyon.stil + degistir: sunucu iskeleti (açılış/kapanış) korunur; doruk sahnesi yeni paketin doruk ritmini alır", () => {
  const RE = /\|(soru|rakam|sert)\|(cta|hap|sessiz)$/;
  let n = 0;
  for (const tarz of S.TARZ) for (const sab of [0, 2, 4]) for (const tohum of [7, 90001, 3000000000]) {
    const r = S.sablonUret(S.SABLONLAR[sab].id, {}, { dil: "tr", sure: 30, tarz }); assert.ok(r.ok);
    const w = { SmcAvPaket: KY, localStorage: { getItem: () => null, setItem: () => {} } };
    const f = K.yeniFilm(kopya(r.film), w, { sure: 30, tohum, iskelet: { acilis: "soru", kapanis: "sessiz" } });
    if (!f.imza) continue;
    assert.match(f.imza, /\|soru\|sessiz$/);
    const P = kur(f), peak = () => P.film.sahneler.findIndex(s => s.bolum === "peak"), p0 = peak();
    const yeniTarz = S.TARZ[(S.TARZ.indexOf(tarz) + 1 + (tohum % 7)) % S.TARZ.length];
    P.film.tarz = yeniTarz;
    if (!P.v.stil()) continue;
    n++;
    assert.match(P.film.imza, /\|soru\|sessiz$/, `${tarz}→${yeniTarz} ${tohum}`);
    assert.equal(peak(), p0, "doruk yeri değişmez");
    const Y = K.yapiAl(KY.al(yeniTarz));
    if (p0 >= 0 && P.film.sahneler[p0].hareket) assert.equal(P.film.sahneler[p0].hareket.ritim, Y.ritim[0], `${tarz}→${yeniTarz} ${tohum} doruk ritmi`);
    assert.equal(P.v.degistir(), true);
    assert.match(P.film.imza, /\|soru\|sessiz$/, "Varyasyon iskeleti korur");
    assert.match(P.film.imza, RE);
  }
  assert.equal(n, S.TARZ.length * 9, "her bileşim ölçülür");
});

test("U7c 8 alanlı imza (F11b |g:xx): stil + degistir sunucu iskeletini (açılış/kapanış) korur", () => {
  let n = 0;
  for (const tarz of S.TARZ) for (const tohum of [7, 90001]) {
    const r = S.sablonUret(S.SABLONLAR[0].id, {}, { dil: "tr", sure: 30, tarz }); assert.ok(r.ok);
    const w = { SmcAvPaket: KY, localStorage: { getItem: () => null, setItem: () => {} } };
    const f = K.yeniFilm({ ...kopya(r.film), gorsel_dil: "hy" }, w, { sure: 30, tohum, iskelet: { acilis: "soru", kapanis: "sessiz" } });
    if (!f.imza) continue;
    assert.equal(f.imza.split("|").length, 8, f.imza);
    assert.match(f.imza, /\|soru\|sessiz\|[^|]+\|g:hy$/);
    const P = kur(f);
    P.film.tarz = S.TARZ[(S.TARZ.indexOf(tarz) + 1 + (tohum % 7)) % S.TARZ.length];
    if (!P.v.stil()) continue;
    n++;
    assert.match(P.film.imza, /\|soru\|sessiz\|/, `${tarz} ${tohum} stil iskeleti korur`);
    assert.equal(P.v.degistir(), true);
    assert.match(P.film.imza, /\|soru\|sessiz\|/, `${tarz} ${tohum} Varyasyon iskeleti korur`);
  }
  assert.ok(n >= S.TARZ.length, "ölçülen bileşim " + n);
});

test("U7 varyasyon: hedef süredeki film basışlardan sonra da ±%10 içinde (15/30/60 sn, hızlı tempo)", () => {
  for (const sure of [15, 30, 60]) for (const tarz of ["neon", "kinetik", "organik", "sinematik"]) {
    const r = S.sablonUret(S.SABLONLAR[1].id, {}, { dil: "tr", sure, tarz }); assert.ok(r.ok);
    const f = K.uret(kopya({ ...r.film, yonetim: { tempo: "hizli" } }), { tohum: 4242, sure }).film;
    const P = kur(f, { sure: () => sure });
    for (let i = 0; i < 12; i++) {
      assert.equal(P.v.degistir(), true);
      const sn = S.filmSuresi(P.film);
      assert.ok(Math.abs(sn - sure) <= 0.1 * sure + 1e-6, `${tarz} ${sure} basış ${i} → ${sn}`);
    }
  }
});

/* ---------- F11b Geliştir: çocuk proje (ebeveyn bozulmaz, kodlar hep sunucudan) ---------- */
const OZ = req(KOK + "aivideo-ozel.js");
const EB_ID = "ebeveynA1b2", COCUK_ID = "cocukZ9y8x7";
function ebeveyn() {
  const f = yeni();
  /* 1. sahne ebeveynde özel, kodu yerelde (kompozitör özel sahneye hareket vermez) */
  const s = f.sahneler[1]; delete s.hareket;
  f.sahneler[1] = { ...s, tur: "ozel", ozel: { teknik: "cv", yedek_tur: s.tur, kod_id: 41, kod: "sahne(function(){/*ebeveyn*/})" } };
  return f;
}
/* sunucu taklidi: geliştir yanıtı → seçilen sahneler; 4. sahne özele çevrilir */
function gelistirYanit(eb) {
  const s3 = kopya(eb.sahneler[3]); s3.satirlar = ["Yeni satır üç"];
  const s4 = kopya(eb.sahneler[4]); s4.satirlar = ["Yeni dört"];
  return { ok: true, proje_id: COCUK_ID, ebeveyn_id: EB_ID, tohum: 777, sahneler: [{ i: 3, sahne: s3 }, { i: 4, sahne: s4 }], ozel: [{ sahne_i: 4, teknik: "par" }, { sahne_i: 1, teknik: "zz" }] };
}
function ozelKur(cevap) {
  const giden = [];
  const w = { console: { warn() {} }, TextEncoder, AbortController,
    fetch(url, o) { const g = JSON.parse(o.body); giden.push({ url, g }); const y = cevap(g); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(y) }); } };
  const o = OZ.kur({ w, EN: false, T: (tr) => tr, el: () => { throw new Error("DOM yok"); }, uid: p => p, sayi: v => (typeof v === "number" && Number.isFinite(v) ? v : null),
    duyur() {}, hataYazi: e => e.kod, HATA: {}, aiAcik: () => true, api: "https://api.example", jeton: () => "tok", ornek: false,
    S: { OZEL_KOD_MAX: 12288, TEKNIK_RE: S.TEKNIK_RE }, M: {}, FPS: 30 });
  return { o, giden };
}

test("gelistir adaylar + govde: 0<i<n, kapanış hariç, en çok 3 sahne, istek 3..300, kod gövdeye girmez, ≤8192 bayt", () => {
  const eb = ebeveyn(), n = eb.sahneler.length;
  const ad = AK.gelistirAdaylar(eb).map(x => x.i);
  assert.ok(!ad.includes(0) && !ad.includes(n - 1) && ad.length === n - 2);
  assert.equal(AK.gelistirAdaylar(eb).find(x => x.i === 1).ozel, true);
  assert.equal(AK.gelistirGovde(eb, EB_ID, [0], "daha kısa", 30), null, "açılış seçilemez");
  assert.equal(AK.gelistirGovde(eb, EB_ID, [n - 1], "daha kısa", 30), null, "kapanış seçilemez");
  assert.equal(AK.gelistirGovde(eb, EB_ID, [1, 2, 3, 4], "daha kısa", 30), null, "4 sahne olmaz");
  assert.equal(AK.gelistirGovde(eb, EB_ID, [2], "ab", 30), null);
  assert.equal(AK.gelistirGovde(eb, EB_ID, [2], "x".repeat(301), 30), null);
  assert.equal(AK.gelistirGovde(eb, "kısa", [2], "daha kısa", 30), null, "ebeveyn kimliği biçimi");
  const g = AK.gelistirGovde(eb, EB_ID, [3, 1, 3], "  daha kısa  ", 30);
  assert.deepEqual(g.govde.sahneler, [1, 3]);
  assert.equal(g.govde.mod, "gelistir"); assert.equal(g.govde.ebeveyn_id, EB_ID); assert.equal(g.govde.istek, "daha kısa");
  assert.ok(!JSON.stringify(g.govde).includes("sahne(function"), "özel kod gövdeye girmez");
  assert.equal(g.gon.get(1).ozel.kod, eb.sahneler[1].ozel.kod, "gönderilen kopya revize temizliği için tam");
  assert.ok(Buffer.byteLength(JSON.stringify(g.govde)) <= 8192);
  const d = AK.gelistirDurum(eb, [1, 2, 3, 4]);
  assert.deepEqual(d.sinif, { 1: "ozel", 2: "cevir", 3: "cevir", 4: "metin" }, "ebeveynde 1 özel: en çok 2 çevrim");
  assert.equal(d.hepsiMetin, false);
  assert.equal(AK.gelistirDurum({ sahneler: [{}, { tur: "ozel", ozel: {} }, { tur: "ozel", ozel: {} }, { tur: "ozel", ozel: {} }, { tur: "kinetic" }] }, [4]).hepsiMetin, true);
});

test("gelistir seçilmeyen sahneler bayt eşit", async () => {
  const eb = ebeveyn(), ebOnce = JSON.stringify(eb), y = gelistirYanit(eb);
  const g = AK.gelistirGovde(eb, EB_ID, [3, 4], "daha vurucu", 30);
  const r = S.revizeTemizle(y, g.gon, { dil: eb.dil, bpm: eb.bpm }); assert.ok(r.ok);
  const { o } = ozelKur(b => ({ ok: true, kod: b.sahne_i === 1 ? eb.sahneler[1].ozel.kod : "sahne(function(){/*yeni4*/})", kod_id: b.sahne_i === 1 ? 41 : 90 }));
  const c = AK.cocukFilm(eb, r.sahneler, y, { isaretle: o.isaretle, S });
  await o.kodlar(c.film, y, COCUK_ID, () => {});
  assert.equal(JSON.stringify(eb), ebOnce, "ebeveyn bozulmaz");
  assert.deepEqual(c.secili, [3, 4]);
  for (let i = 0; i < eb.sahneler.length; i++) if (i !== 3 && i !== 4) assert.equal(JSON.stringify(c.film.sahneler[i]), JSON.stringify(eb.sahneler[i]), "sahne " + i);
  assert.equal(c.film.tohum, 777, "tohum sunucudan");
  for (const a of ["tarz", "palet", "bpm", "dil", "imza", "baslik"]) assert.deepEqual(c.film[a], eb[a], a);
  assert.deepEqual(c.film.sahneler[3].satirlar, ["Yeni satır üç"]);
  assert.deepEqual(c.film.sahneler[3].hareket, eb.sahneler[3].hareket, "metin revizesi hareketi korur");
  assert.equal(c.film.sahneler[4].tur, "ozel"); assert.equal(c.film.sahneler[4].ozel.teknik, "par");
  assert.equal(c.film.sahneler[4].hareket, undefined);
});

test("çocuk sahneleri sunucudan", async () => {
  const eb = ebeveyn(), y = gelistirYanit(eb);
  const g = AK.gelistirGovde(eb, EB_ID, [3, 4], "daha vurucu", 30);
  const r = S.revizeTemizle(y, g.gon, { dil: eb.dil, bpm: eb.bpm });
  const { o, giden } = ozelKur(b => ({ ok: true, kod: "sahne(function(){/*sunucu " + b.sahne_i + "*/})", kod_id: 100 + b.sahne_i }));
  const c = AK.cocukFilm(eb, r.sahneler, y, { isaretle: o.isaretle, S });
  /* gelmeden önce: bütün özel sahneler yer tutuculu, yerel kod yok */
  const oz = c.film.sahneler.map((s, i) => [s, i]).filter(([s]) => s.tur === "ozel");
  assert.deepEqual(oz.map(([, i]) => i), [1, 4]);
  for (const [s, i] of oz) { assert.deepEqual(Object.keys(s.ozel).sort(), ["kod_id", "teknik", "yedek_tur"]); assert.equal(s.ozel.kod_id, "p" + i); }
  assert.ok(!JSON.stringify(c.film).includes("ebeveyn*/"), "ebeveynin yerel kodu çocuğa geçmez");
  await o.kodlar(c.film, y, COCUK_ID, () => {});
  assert.deepEqual(giden.map(x => x.g).sort((a, b) => a.sahne_i - b.sahne_i), [{ mod: "sahne", kabuk: 3, proje_id: COCUK_ID, sahne_i: 1 }, { mod: "sahne", kabuk: 3, proje_id: COCUK_ID, sahne_i: 4 }]);
  for (const x of giden) assert.equal(x.url, "https://api.example/gen/aivideo");
  assert.equal(c.film.sahneler[1].ozel.kod, "sahne(function(){/*sunucu 1*/})");
  assert.equal(c.film.sahneler[1].ozel.kod_id, 101);
  assert.equal(c.film.sahneler[4].ozel.kod_id, 104);
  assert.equal(eb.sahneler[1].ozel.kod_id, 41, "ebeveyn kodu yerinde");
  /* sunucu tekniği bozuk çevrim: yedek türde düz sahne */
  const y2 = { ...y, ozel: [{ sahne_i: 4, teknik: "BOZUK!" }] };
  const c2 = AK.cocukFilm(eb, r.sahneler, y2, { isaretle: o.isaretle, S });
  assert.notEqual(c2.film.sahneler[4].tur, "ozel");
  assert.equal(c2.film.sahneler[4].ozel, undefined);
});

test("çocuk etiketi (akis) + tvAl: geliştir/benzer, ebeveyn kimliği biçimi, TR/EN", () => {
  assert.equal(AK.cocukEtiket({ tur: "gelistir", ebeveyn_id: EB_ID, ebeveyn_ad: " Ana " }, false), "Geliştirilmiş · Ana");
  assert.equal(AK.cocukEtiket({ tur: "gelistir", ebeveyn_id: EB_ID, ebeveyn_ad: "Ana" }, true), "Improved · Ana");
  assert.equal(AK.cocukEtiket({ tur: "benzer", ebeveyn_id: EB_ID }, true), "Similar");
  assert.equal(AK.cocukEtiket({ tur: "benzer", ebeveyn_id: EB_ID }, false), "Benzeri");
  for (const x of [null, {}, { tur: "gelistir", ebeveyn_id: "x" }, { tur: "baska", ebeveyn_id: EB_ID }]) assert.equal(AK.cocukEtiket(x, false), "");
});

test("aivideo.js bağı: Geliştir paneli, gelistir gövde sınırı 8192, kodlar çocuk proje kimliğiyle, tv gelistir", () => {
  assert.match(JS, /govde\.mod==='gelistir'&&bayt>8192/);
  assert.match(JS, /V\.gelistirPanel\(\{film:f,adaylar:AK\.gelistirAdaylar\(f\)/);
  assert.match(JS, /gonder:function\(dz,t,ilerle,sk\)\{var g=AK\.gelistirGovde\(f,pid,dz,t,pp\.sure,sk\)/, 'F12-6: Şekil seçimi gövdeye');
  assert.match(JS, /OZ\.kodlar\(c\.film,y,y\.proje_id,ilerle\)/);
  assert.match(JS, /tv:\{tur:'gelistir',ebeveyn_id:pid,ebeveyn_ad:f\.baslik,konu:pp\.tv&&pp\.tv\.konu\}/);
  assert.match(JS, /AK\.cocukEtiket\(t\.tv,EN\)/);
  assert.equal((JS.match(/fetch\(/g) || []).length, 1);
});

/* ---------- F11b C3: Benzerini yap gövdesi, aynı konu, görsel dil geçmişi ---------- */
test("benzerGovde: plan alanları + ebeveyn_id, kip yaratici, proje_id yok, ≤4096 bayt, 4:5→9:16, marka renkleri", () => {
  const g = AK.benzerGovde({ konu: "  Yeni ürünün 3 faydası ", kitle: "KOBİ" }, EB_ID, { sure: 45, oran: "4:5", dil: "en", palet: "marka", renkler: ["#AABBCC", "red", " #112233 ", "#123"], gecmis_dil: ["ab", "XX", "ab", "cd"] });
  assert.deepEqual(g, { mod: "benzer", ebeveyn_id: EB_ID, konu: "Yeni ürünün 3 faydası", kitle: "KOBİ", sure: 45, oran: "9:16", dil: "en", kip: "yaratici", palet: "marka", renkler: ["#aabbcc", "#112233"], gecmis_dil: ["ab", "cd"] });
  assert.equal("proje_id" in g, false);
  assert.ok(new TextEncoder().encode(JSON.stringify(g)).length <= 4096);
  const v = AK.benzerGovde({ konu: "abc" }, EB_ID, null);
  assert.deepEqual(v, { mod: "benzer", ebeveyn_id: EB_ID, konu: "abc", kitle: "", sure: 30, oran: "9:16", dil: "tr", kip: "yaratici" });
  assert.equal(AK.benzerGovde({ konu: "abc" }, EB_ID, { palet: "marka", renkler: ["kirmizi"] }).palet, undefined, "renksiz marka paleti gönderilmez");
  assert.equal(AK.benzerGovde({ konu: "abc" }, EB_ID, { palet: "smc-amber", oran: "1:1", sure: 17 }).palet, "smc-amber");
  assert.equal(AK.benzerGovde({ konu: "abc" }, EB_ID, { oran: "1:1", sure: 17 }).sure, 30);
  for (const [al, id] of [[{ konu: "ab" }, EB_ID], [{ konu: "x".repeat(301) }, EB_ID], [{ konu: "abc", kitle: "k".repeat(121) }, EB_ID], [{ konu: "abc" }, "kisa"], [null, EB_ID]]) assert.equal(AK.benzerGovde(al, id, {}), null);
});

test("ayniKonu: küçük harf (tr), noktalama ve boşluk farkı yok sayılır", () => {
  assert.equal(AK.konuNormal("  İSTANBUL'da   Kahve! "), "istanbul da kahve");
  assert.equal(AK.ayniKonu("Yeni ürünün 3 faydası.", "yeni  ürünün 3 FAYDASI"), true);
  assert.equal(AK.ayniKonu("Yeni ürün", "Eski ürün"), false);
  assert.equal(AK.ayniKonu("", ""), false);
  assert.equal(AK.ayniKonu("...", "!!!"), false);
});

test("dilOku/dilYaz: Studyo.depo metin saklar, son 5, tekrar yok, geçersiz kod yazılmaz, depo hatası sessiz", () => {
  const kayit = {}, w = { Studyo: { depo: (k, v) => { if (v === undefined) return kayit[k]; assert.equal(typeof v, "string"); kayit[k] = v; } } };
  assert.deepEqual(AK.dilOku(w), []);
  for (const k of ["aa", "bb", "cc", "dd", "ee", "ff"]) AK.dilYaz(w, { kod: k, ad: "x" });
  assert.deepEqual(AK.dilOku(w), ["ff", "ee", "dd", "cc", "bb"]);
  assert.deepEqual(AK.dilYaz(w, "cc"), ["cc", "ff", "ee", "dd", "bb"]);
  assert.equal(AK.dilYaz(w, { kod: "ABC" }), null);
  assert.equal(AK.dilYaz(w, undefined), null);
  assert.deepEqual(AK.dilOku(w), ["cc", "ff", "ee", "dd", "bb"]);
  kayit["smc-av-dil"] = "{bozuk";
  assert.deepEqual(AK.dilOku(w), []);
  const bozuk = { Studyo: { depo: () => { throw new Error("dolu"); } } };
  assert.deepEqual(AK.dilOku(bozuk), []);
  assert.deepEqual(AK.dilYaz(bozuk, "aa"), ["aa"]);
});

test("tvAl konu: kırpılır, yalnız konu da saklanır; yoksa eski biçim", () => {
  assert.deepEqual(AK.tvAl({ konu: "  Kahve  " }), { begeni: false, tur: null, ebeveyn_id: null, ebeveyn_ad: "", konu: "Kahve" });
  assert.equal(AK.tvAl({ konu: "x".repeat(400) }).konu.length, 300);
  assert.equal("konu" in AK.tvAl({ begeni: true }), false);
  assert.equal(AK.tvAl({ konu: "   " }), null);
});

test("aivideo.js bağı: Benzerini yap (çubuk + Beğendiklerim), benzer gövdesi, gecmis_dil yalnız Yaratıcı açıkken, dilYaz, tv benzer", () => {
  assert.match(JS, /benzer:function\(b\)\{bzAc\(V,\{proje_id:pp\.id,baslik:pp\.film\.baslik\},pp,b\)\}/);
  assert.match(JS, /benzer:function\(x,b\)\{sonTaslaklar\(\)\.then/);
  assert.match(JS, /V\.benzerPanel\(\{ad:x\.baslik,gd:x\.gorsel_dil,ayniKonu:/);
  assert.match(JS, /AK\.benzerGovde\(al,x\.proje_id,/);
  assert.match(JS, /govde\.mod==='benzer'&&bayt>4096/);
  assert.match(JS, /if\(OZ\.K\(\)&&OZ\.K\(\)\.acik\)\{var gdl=AK\.dilOku\(w\);if\(gdl\.length\)govde\.gecmis_dil=gdl\}/);
  assert.equal((JS.match(/AK\.dilYaz\(w,y\.gorsel_dil\)/g) || []).length, 2, "plan ve benzer yanıtı görsel dili geçmişe yazar");
  assert.match(JS, /iskelet:y\.yapi,benzer:\{imza:y\.benzer&&y\.benzer\.imza\}/);
  assert.match(JS, /tv:\{tur:'benzer',ebeveyn_id:x\.proje_id,ebeveyn_ad:x\.baslik,konu:al\.konu\}/);
  assert.match(JS, /tv:OZ\.K\(\)&&OZ\.K\(\)\.acik\?\{konu:k\}:null/);
  assert.equal((JS.match(/fetch\(/g) || []).length, 1);
  assert.ok(JS.split("\n").length <= 900);
});

/* ---------- F11c D: inceleme düzeltmeleri ---------- */
/* F11d §9 bu kuralı genişletti: yaratıcı filmde sahne 0 ve özel kapanış da aday (sunucu gelistirGirdi {yaratici:true} ile aynı) */
test("F11c D → F11d gelistir adaylar yaratıcı film: sahne 0 ve özel kapanış (yedek_tur kapanis) dahil hepsi aday; gövdeye girer", () => {
  const f = yeni(), n = f.sahneler.length;
  f.sahneler = f.sahneler.map((s, i) => { const c = { ...s }; delete c.hareket; return { ...c, tur: "ozel", ozel: { teknik: "cv", yedek_tur: s.tur, kod_id: 100 + i } }; });
  assert.equal(f.sahneler[n - 1].ozel.yedek_tur, "kapanis");
  const ad = AK.gelistirAdaylar(f).map(x => x.i);
  assert.deepEqual(ad, Array.from({ length: n }, (_, k) => k));
  assert.ok(AK.gelistirAdaylar(f).every(x => x.ozel === true));
  assert.deepEqual(AK.gelistirGovde(f, EB_ID, [n - 1], "daha kısa", 30).govde.sahneler, [n - 1], "yaratıcı özel kapanış seçilebilir");
  assert.ok(AK.gelistirGovde(f, EB_ID, [1, n - 2], "daha kısa", 30));
  // standart film: aday listesi aynı (0<i<n-1)
  assert.deepEqual(AK.gelistirAdaylar(ebeveyn()).map(x => x.i), Array.from({ length: n - 2 }, (_, k) => k + 1));
});

/* ---- F12-6: gelistirGovde şekil yönergesi: yalnız yumusak|ikon|organik|keskin gövdeye girer; ayni/bilinmeyen/yok → alan yok ---- */
test("F12-6 gelistirGovde sekil: geçerli değer govde.sekil, 'ayni'/bilinmeyen/yok alan eklemez; sözlük sunucu enum'u ile aynı", () => {
  const eb = ebeveyn();
  assert.deepEqual([...AK.SEKIL_YONERGE], ["yumusak", "ikon", "organik", "keskin"]);
  assert.ok(Object.isFrozen(AK));
  for (const v of AK.SEKIL_YONERGE) assert.equal(AK.gelistirGovde(eb, EB_ID, [2], "daha sade", 30, v).govde.sekil, v);
  for (const v of ["ayni", "YUMUSAK", "kare", "", null, undefined, 3, ["ikon"]]) {
    const g = AK.gelistirGovde(eb, EB_ID, [2], "daha sade", 30, v);
    assert.ok(g && !("sekil" in g.govde), "alan yok: " + String(v));
  }
  const tam = AK.gelistirGovde(eb, EB_ID, [2], "daha sade", 30, "ikon").govde, yok = AK.gelistirGovde(eb, EB_ID, [2], "daha sade", 30).govde;
  delete tam.sekil; assert.deepEqual(tam, yok, "şekil dışındaki gövde aynı");
  assert.equal(AK.gelistirGovde(eb, EB_ID, [0], "daha sade", 30, "ikon"), null, "geçersiz seçim şekille de null");
});
