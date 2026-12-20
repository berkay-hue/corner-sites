// node --test src/aivideo-viral-yaratici.test.mjs — Viral ↔ Yaratıcı (Berkay şikâyeti: Yaratıcı seçiliyken "Viral video (deneysel)" tıklanamıyordu).
// Sunucu kipi tek değerli (viral ya da yaratici; birleşim yeni fiyat kararı ister): anahtar hiç pasifleşmez, iki seçim birbirini kapatır.
//   1) kipAnahtar: yaratici(b) ipucu notu + işaret kaldırma, isaretle(b), degisti(fn, duyur); disabled hiç yazılmaz
//   2) OZ.kip().sec(deger): programatik seçim degisti geri çağrısını tetikler; gizli kip / pasif Yaratıcı dokunulmaz
//   3) uçtan uca (gerçek tarzKip + kipAnahtar + kip seçici): Yaratıcıda Viral işaretlenirse kip Standart'a geçer ve duyurulur;
//      Viral işaretliyken Yaratıcı seçilirse işaret kalkar ve duyurulur; gönderim kipi tek değerli kalır
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), "utf8");
const JS = oku("aivideo.js");
const VR_JS = oku("aivideo-viral.js");
const VR = req(KOK + "aivideo-viral.js");
const OZ = req(KOK + "aivideo-ozel.js");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue; } if (c === q) q = null; continue; }
    if (c === "/" && src[j + 1] === "*") { j = src.indexOf("*/", j + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === "`") { q = c; continue; }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const BAS = kes(JS, "function baslangic(");

function sahteDom() {
  const el = (tag) => ({ tagName: tag, children: [], hidden: false, attrs: {}, on: {}, textContent: "", className: "", disabled: false, checked: false,
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, fn) { this.on[t] = fn; } });
  return { createElement: el, createTextNode: (t) => ({ text: t }) };
}
const parcala = (k) => ({ inp: k.kok.children[0].children[0], ipucu: k.kok.children[1] });

/* ---------- 1) kipAnahtar ---------- */
test("kipAnahtar: TR/EN yeni metinler eş; yaratici(b) ipucuna davranış notu ekler, görünür + işaretliyse işareti kaldırıp duyuru metni döndürür", () => {
  for (const L of ["tr", "en"]) {
    const M = VR.KIP_METIN[L];
    for (const a of ["yarNot", "stdDuyur", "yarDuyur"]) assert.ok(typeof M[a] === "string" && M[a].length > 10, L + " " + a);
  }
  assert.equal(VR.KIP_METIN.tr.stdDuyur, "Viral video Standart modda üretilir; mod Standart'a alındı.");
  assert.equal(VR.KIP_METIN.tr.yarDuyur, "Yaratıcı modda viral seçeneği kullanılmaz; Viral işareti kaldırıldı.");
  for (const en of [false, true]) {
    const M = VR.KIP_METIN[en ? "en" : "tr"];
    const k = VR.kipAnahtar(sahteDom(), en), { inp, ipucu } = parcala(k);
    assert.equal(ipucu.textContent, M.not);
    assert.equal(k.yaratici(true), "", "işaretsiz: duyuru yok");
    assert.equal(ipucu.textContent, M.not + " " + M.yarNot, "Yaratıcıda ipucu davranışı söyler");
    assert.equal(inp.disabled, false, "anahtar pasifleşmez");
    k.isaretle(true);
    assert.equal(inp.checked, true);
    assert.equal(k.yaratici(true), "", "gizli anahtar sessizce kalır (viral() zaten false)");
    assert.equal(inp.checked, true);
    k.goster(true);
    assert.equal(k.viral(), true);
    assert.equal(k.yaratici(true), M.yarDuyur, "görünür + işaretli → işaret kalkar, duyuru metni");
    assert.equal(inp.checked, false);
    assert.equal(k.viral(), false);
    assert.equal(k.yaratici(false), "");
    assert.equal(ipucu.textContent, M.not, "Standartta ipucu eski hâli");
    assert.equal(inp.disabled, false);
    k.isaretle(false);
    assert.equal(inp.checked, false);
  }
  assert.doesNotMatch(kes(VR_JS, "function kipAnahtar("), /disabled\s*=/, "kipAnahtar disabled yazmaz");
});

test("kipAnahtar degisti(fn, duyur): yalnız işaretlemede fn çağrılır; fn true dönerse stdDuyur duyurulur; hata yutulur", () => {
  const k = VR.kipAnahtar(sahteDom(), false), { inp } = parcala(k);
  const duy = [];
  let cagri = 0, donus = true;
  k.degisti(() => { cagri++; return donus; }, (m) => duy.push(m));
  k.degisti(() => { throw new Error("x"); }, (m) => duy.push("olmamalı " + m));
  inp.checked = true; inp.on.change();
  assert.equal(cagri, 1);
  assert.deepEqual(duy, [VR.KIP_METIN.tr.stdDuyur]);
  inp.checked = false; inp.on.change();
  assert.equal(cagri, 1, "işaret kaldırmada fn çağrılmaz");
  donus = false;
  inp.checked = true; inp.on.change();
  assert.equal(cagri, 2);
  assert.equal(duy.length, 1, "kip değişmediyse duyuru yok");
  assert.equal(inp.checked, true, "işaret kullanıcıda kalır");
});

/* ---------- 2) OZ.kip().sec ---------- */
function kipKurulum(K = { birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true }) {
  const w = {
    console: { warn() {} },
    localStorage: { getItem: () => "00000000-0000-4000-8000-000000000000", setItem() {} },
    fetch: (url) => (url.endsWith("/gen/quota") ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ aivideo_kredi: K }) }) : Promise.reject(new Error("ağ yok"))),
  };
  function dugum(etiket, sinif, metin) {
    const n = { etiket, sinif, hidden: false, isConnected: true, childNodes: [], attr: {}, l: {},
      appendChild(x) { this.childNodes.push(x); return x; }, setAttribute(k, v) { this.attr[k] = String(v); },
      addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); } };
    Object.defineProperty(n, "textContent", { get() { return this._t; }, set(v) { this._t = v; if (v === "") this.childNodes = []; } });
    n.textContent = metin || "";
    return n;
  }
  const c = {
    w, EN: false, T: (tr) => tr, el: dugum, uid: (p) => p + "1",
    sayi: (v) => (typeof v === "number" && Number.isFinite(v) ? v : null),
    duyur() {}, hataYazi: (e) => "hata:" + e.kod, HATA: {}, aiAcik: () => true, api: "https://api.example", jeton: () => "tok", ornek: false,
    S: { OZEL_KOD_MAX: 12288, TEKNIK_RE: /^[a-z]{2,3}$/ }, M: {}, FPS: 30,
    AR: { segment(o) { const s = dugum("fieldset", o.sinif); s.value = o.deger; s.radyolar = o.liste.map(() => ({ disabled: false, setAttribute() {} })); return s; } },
  };
  return OZ.kur(c);
}
const bekle0 = () => new Promise((r) => setTimeout(r, 0));
const degistir = (k, deger) => { k.kok.childNodes[0].value = deger; (k.kok.l.change || []).forEach((f) => f({ target: k.kok.childNodes[0] })); };

test("OZ.kip().sec: programatik seçim degisti'yi tetikler, değiştiyse true; geçersiz değer, gizli kip ve pasif Yaratıcı dokunulmaz", async () => {
  const o = kipKurulum(), bild = [];
  const k = o.kip((x) => bild.push(x));
  await bekle0(); await bekle0();
  assert.equal(k.sec("standart"), false, "zaten standart");
  assert.equal(k.sec("yaratici"), true);
  assert.equal(k.yaratici(), true);
  assert.equal(k.sec("yaratici"), false, "aynı seçim");
  assert.equal(k.sec("x"), false);
  assert.equal(k.sec("standart"), true);
  assert.equal(k.yaratici(), false);
  assert.deepEqual(bild, ["yaratici", "standart"]);
  o.ayarla({ kalan: 5 });                                    // Yaratıcı pasif
  assert.equal(k.sec("yaratici"), false, "pasif Yaratıcı seçilmez");
  assert.equal(k.kok.childNodes[0].value, "standart");
  o.ayarla({ kalan: 40, yaratici_acik: false });             // kip gizli
  assert.equal(k.sec("yaratici"), false);
  assert.deepEqual(bild, ["yaratici", "standart"]);
});

/* ---------- 3) uçtan uca: gerçek tarzKip + kipAnahtar + kip seçici + aivideo.js'teki bağlama satırı ---------- */
const BAGLA = BAS.match(/vrA\.degisti\(function\(\)\{return kipU\.yaratici\(\)&&kipU\.sec\('standart'\)\},duyur\);/);

async function kur(EN) {
  const ekler = [];
  const parent = { insertBefore(x, ref) { ekler.push({ x, ref }); x.parentNode = parent; return x; } };
  const tarz = { hidden: false, value: "kinetik", parentNode: parent, nextSibling: {} };
  const duyurular = [];
  const ctx = { o: { tarz }, T: (tr, en) => (EN ? en : tr), el: (t, s, m) => ({ etiket: t, sinif: s, textContent: m, hidden: false }), duyur: (m) => duyurular.push(m), br: null };
  vm.createContext(ctx);
  const tarzKip = vm.runInContext("var tarzYok=null;" + kes(BAS, "function tarzKip(") + ";tarzKip", ctx);
  const oz = kipKurulum();
  ctx.kipU = oz.kip(tarzKip);
  ctx.vrA = VR.kipAnahtar(sahteDom(), EN);
  ctx.vrA.goster(true);
  vm.runInContext(BAGLA[0], ctx);
  await bekle0(); await bekle0();
  return { ctx, tarz, duyurular, ...parcala(ctx.vrA), M: VR.KIP_METIN[EN ? "en" : "tr"], tarzNot: () => ekler[0] && ekler[0].x.textContent };
}

test("uçtan uca: Yaratıcıda Viral işaretlenince kip Standart'a geçer (Stil geri gelir) ve duyurulur; Viral işaretliyken Yaratıcı seçilince işaret kalkar ve duyurulur", async () => {
  assert.ok(BAGLA, "aivideo.js bağlama satırı");
  for (const EN of [false, true]) {
    const { ctx, tarz, duyurular, inp, ipucu, M, tarzNot } = await kur(EN);
    degistir(ctx.kipU, "yaratici");
    assert.equal(ctx.kipU.yaratici(), true);
    assert.equal(tarz.hidden, true);
    assert.deepEqual(duyurular, [tarzNot()], "işaretsizken yalnız Stil notu");
    assert.equal(ipucu.textContent, M.not + " " + M.yarNot, "Yaratıcıda ipucu davranışı söyler");
    assert.equal(inp.disabled, false, "Yaratıcıda da tıklanabilir");
    // kullanıcı Viral'i işaretler
    inp.checked = true; inp.on.change();
    assert.equal(ctx.kipU.yaratici(), false, "kip Standart'a alındı");
    assert.equal(ctx.kipU.kok.childNodes[0].value, "standart");
    assert.equal(tarz.hidden, false, "tarzKip('standart') çalıştı: Stil ızgarası geri geldi");
    assert.equal(ipucu.textContent, M.not);
    assert.equal(ctx.vrA.viral(), true);
    assert.equal(duyurular.at(-1), M.stdDuyur);
    assert.equal(duyurular.length, 2);
    // Viral işaretliyken Yaratıcı seçilir
    degistir(ctx.kipU, "yaratici");
    assert.equal(ctx.kipU.yaratici(), true);
    assert.equal(inp.checked, false, "Viral işareti kalktı");
    assert.equal(ctx.vrA.viral(), false);
    assert.equal(duyurular.at(-1), M.yarDuyur + " " + tarzNot(), "tek duyuruda iki not");
    assert.equal(inp.disabled, false);
    // Standart'ta Viral işaretlemek kipe dokunmaz, duyuru yok
    degistir(ctx.kipU, "standart");
    const n = duyurular.length;
    inp.checked = true; inp.on.change();
    assert.equal(ctx.kipU.yaratici(), false);
    assert.equal(duyurular.length, n);
    assert.equal(ctx.vrA.viral(), true);
  }
});

test("aivideo.js: anahtar pasifleştirilmez; gönderim kipi tek değerli (yar → yaratici, değilse vir → viral); satır bütçesi", () => {
  assert.doesNotMatch(JS, /vrA\.kapat\(/, "vrA.kapat çağrısı yok");
  assert.ok(BAS.includes("f.appendChild(vrA.kok);vrA.yaratici(kipU.yaratici());vrA.degisti("), "ilk durumda ipucu Yaratıcıya göre");
  assert.ok(BAS.includes("var vY=typeof vrA!=='undefined'&&vrA?vrA.yaratici(y):'';if(y)duyur((vY?vY+' ':'')+tarzYok.textContent)}"));
  assert.ok(BAS.includes("if(yar)govde.kip='yaratici';"));
  assert.ok(BAS.includes("var vir=!yar&&!!vrA&&vrA.viral();if(vir)govde.kip='viral';"));
  // gönderimde F15 kilidi (mesgulYap) viral okumasından önce kurulur: viral() disabled'a bakmamalı
  assert.ok(BAS.indexOf("mesgulYap(gonder);il.hidden=false") < BAS.indexOf("var vir=!yar"), "kilit viral okumasından önce");
  const sat = JS.split("\n").length - (JS.endsWith("\n") ? 1 : 0);
  assert.ok(sat <= 889, String(sat));
});
