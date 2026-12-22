// node --test src/aivideo-viral-yaratici.test.mjs — Yaratıcı + Viral birlikte (Berkay: "viral videolar standart ile yapılır bilgisini
// verelim; yaratıcı + viral de olabilsin"). #921'deki karşılıklı dışlama kalktı: Viral anahtarı kip seçiciden bağımsızdır.
//   1) kipAnahtar: UX bölüm 3 (G4-3) — tek satır hep görünür (kisa: deneysel + maliyet), "Daha fazla" açılımında nasil + yarBirlikte
//      (varsayılan Standart, Yaratıcıyla birlikte iki düşüm); üçü de aria-describedby'de; disabled yazılmaz;
//      yaratici/degisti yok
//   2) OZ.kip().sec(deger): programatik seçim (başka akışlar kullanır) değişmedi
//   3) uçtan uca (gerçek tarzKip + kipAnahtar + kip seçici): Yaratıcı seçmek Viral işaretini kaldırmaz; Yaratıcıda Viral işaretlemek
//      kipi değiştirmez; gönderim kip:'yaratici' + viral:true (Standartta kip:'viral')
//   4) filmIsle: kip:'yaratici' + viral:{kaynak} yanıtı viral filmdir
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
const parcala = (k) => ({ inp: k.kok.children[0].children[0], ipucu: k.kok.children[1].children[0], daha: k.kok.children[1].children[1], panel: k.kok.children[2],
  nasil: k.kok.children[2].children[0], yarIpucu: k.kok.children[2].children[1] });

/* ---------- 1) kipAnahtar ---------- */
test("kipAnahtar: TR/EN yarBirlikte metni birebir; tek satır görünür + Daha fazla açılımı, üç metin aria-describedby'de; eski dışlama anahtarları yok", () => {
  assert.equal(VR.KIP_METIN.tr.yarBirlikte, "Viral video varsayılan olarak Standart modla üretilir. Yaratıcı ile birlikte seçersen Yaratıcı kredisi ve 1 Viral hakkı düşer.");
  assert.equal(VR.KIP_METIN.en.yarBirlikte, "Viral videos are made in Standard mode by default. If you pick it with Creative, Creative credits and 1 Viral credit are used.");
  for (const L of ["tr", "en"]) for (const a of ["yarNot", "stdDuyur", "yarDuyur"]) assert.equal(VR.KIP_METIN[L][a], undefined, L + " " + a);
  assert.deepEqual(Object.keys(VR.KIP_METIN.tr).sort(), Object.keys(VR.KIP_METIN.en).sort(), "TR/EN anahtarları eş");
  for (const en of [false, true]) {
    const M = VR.KIP_METIN[en ? "en" : "tr"];
    const k = VR.kipAnahtar(sahteDom(), en), { inp, ipucu, daha, panel, nasil, yarIpucu } = parcala(k);
    assert.deepEqual(Object.keys(k).sort(), ["goster", "isaretle", "kok", "viral"], "yaratici/degisti yok");
    assert.equal(k.kok.children.length, 4, "F18-14: 4. çocuk gizli Hak al ipucu");
    assert.equal(k.kok.children[3].hidden, true);
    assert.equal(k.kok.children[3].children[0].href, en ? "/en/checkout?urun=paket" : "/odeme?urun=paket");
    assert.equal(k.kok.children[0].className, "ck-onay", "G4-2: kit onay kutusu");
    assert.equal(k.kok.children[1].className, "av-viral-satir");
    assert.equal(ipucu.textContent, M.kisa);
    assert.equal(ipucu.attrs.id ?? ipucu.id, "av-viral-kip-not");
    assert.equal(ipucu.hidden, false, "tek satır hep görünür");
    assert.equal(daha.tagName, "button"); assert.equal(daha.type, "button"); assert.equal(daha.textContent, M.daha);
    assert.equal(daha.className, "btn btn-hafif btn-kucuk av-viral-daha");
    assert.equal(daha.attrs["aria-expanded"], "false"); assert.equal(daha.attrs["aria-controls"], "av-viral-kip-daha"); assert.equal(daha.attrs["aria-label"], M.dahaAd);
    assert.ok(M.dahaAd.toLocaleLowerCase(en ? "en" : "tr").includes(M.daha.toLocaleLowerCase(en ? "en" : "tr")), "görünür ad erişilebilir adın içinde (2.5.3)");
    assert.equal(panel.id, "av-viral-kip-daha"); assert.equal(panel.hidden, true, "Daha fazla başta kapalı");
    assert.equal(nasil.textContent, M.nasil); assert.equal(nasil.id, "av-viral-kip-nasil");
    assert.equal(yarIpucu.textContent, M.yarBirlikte);
    assert.equal(yarIpucu.id, "av-viral-kip-yar");
    assert.equal(yarIpucu.className, "ipucu");
    daha.on.click(); assert.equal(panel.hidden, false); assert.equal(daha.attrs["aria-expanded"], "true");
    daha.on.click(); assert.equal(panel.hidden, true); assert.equal(daha.attrs["aria-expanded"], "false");
    assert.equal(inp.attrs["aria-describedby"], "av-viral-kip-not av-viral-kip-nasil av-viral-kip-yar");
    assert.deepEqual(Object.keys(inp.on), [], "change dinleyicisi yok (kipe dokunmaz)");
    assert.equal(k.viral(), false, "gizliyken seçim yok");
    k.isaretle(true);
    assert.equal(k.viral(), false, "gizli anahtar işaretli olsa da viral değil");
    k.goster(true);
    assert.equal(k.viral(), true);
    k.isaretle(false);
    assert.equal(k.viral(), false);
    assert.equal(inp.disabled, false);
  }
  const KA_SRC = kes(VR_JS, "function kipAnahtar(");
  assert.doesNotMatch(KA_SRC, /disabled\s*=/, "kipAnahtar disabled yazmaz");
  assert.doesNotMatch(KA_SRC, /innerHTML/, "metin textContent ile");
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

/* ---------- 3) uçtan uca: gerçek tarzKip + kipAnahtar + kip seçici (aivideo.js'te bağlama satırı yok) ---------- */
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
  await bekle0(); await bekle0();
  return { ctx, tarz, duyurular, ...parcala(ctx.vrA), M: VR.KIP_METIN[EN ? "en" : "tr"], tarzNot: () => ekler[0] && ekler[0].x.textContent };
}
// aivideo.js gönderim satırı (yar + vir → gövde) vm'de çalıştırılır
const GOVDE = "var vir=!!vrA&&vrA.viral();if(vir){if(yar)govde.viral=true;else govde.kip='viral'}";
const govdeKur = (ctx) => { const g = { mod: "plan" }; const yar = ctx.kipU.yaratici(); if (yar) g.kip = "yaratici";
  vm.runInContext("(function(govde,yar){" + GOVDE + "})", ctx)(g, yar); return g; };

test("uçtan uca: Yaratıcı seçmek Viral işaretini korur; Yaratıcıda Viral işaretlemek kipi değiştirmez; duyuru yalnız Stil notu; gövde kip yaratici + viral:true", async () => {
  for (const EN of [false, true]) {
    const { ctx, tarz, duyurular, inp, ipucu, yarIpucu, M, tarzNot } = await kur(EN);
    // Viral işaretliyken Yaratıcı seçilir
    ctx.vrA.isaretle(true);
    degistir(ctx.kipU, "yaratici");
    assert.equal(ctx.kipU.yaratici(), true);
    assert.equal(tarz.hidden, true);
    assert.equal(inp.checked, true, "Viral işareti kalmaz kalkmaz");
    assert.equal(ctx.vrA.viral(), true);
    assert.deepEqual(duyurular, [tarzNot()], "yalnız Stil notu duyurulur");
    assert.equal(ipucu.textContent, M.kisa, "ipucu kipten bağımsız");
    assert.equal(yarIpucu.textContent, M.yarBirlikte);
    assert.equal(inp.disabled, false);
    assert.deepEqual(govdeKur(ctx), { mod: "plan", kip: "yaratici", viral: true });
    // Yaratıcıda Viral kaldırılıp yeniden işaretlenir: kip yaratıcı kalır
    ctx.vrA.isaretle(false);
    assert.deepEqual(govdeKur(ctx), { mod: "plan", kip: "yaratici" });
    ctx.vrA.isaretle(true);
    assert.equal(ctx.kipU.yaratici(), true);
    assert.equal(ctx.kipU.kok.childNodes[0].value, "yaratici");
    assert.equal(duyurular.length, 1);
    // Standart'a dönülür: işaret kalır, gövde kip viral
    degistir(ctx.kipU, "standart");
    assert.equal(tarz.hidden, false);
    assert.equal(ctx.vrA.viral(), true);
    assert.deepEqual(govdeKur(ctx), { mod: "plan", kip: "viral" });
    ctx.vrA.isaretle(false);
    assert.deepEqual(govdeKur(ctx), { mod: "plan" });
    // anahtar gizliyse (viral alanı yok / kilitli) Yaratıcı gövdesi viral taşımaz
    degistir(ctx.kipU, "yaratici");
    ctx.vrA.isaretle(true); ctx.vrA.goster(false);
    assert.deepEqual(govdeKur(ctx), { mod: "plan", kip: "yaratici" });
  }
});

test("aivideo.js: dışlama bağlantısı kalktı; gönderim yar+vir → kip yaratici + viral:true; tarzKip yalnız Stil notu duyurur; satır bütçesi", () => {
  assert.doesNotMatch(BAS, /vrA\.(yaratici|degisti|kapat)\(/, "vrA.yaratici/degisti/kapat çağrısı yok");
  assert.doesNotMatch(JS, /kipU\.sec\('standart'\)/, "Viral işaretlemek kipi Standart'a almaz");
  assert.ok(BAS.includes("f.appendChild(vrA.kok);if(aiAcik())"), "anahtar kip seçiciden bağımsız eklenir");
  assert.ok(BAS.includes("if(y)duyur(tarzYok.textContent)}"));
  assert.ok(BAS.includes("if(yar)govde.kip='yaratici';"));
  assert.ok(BAS.includes(GOVDE));
  // gönderimde F15 kilidi (mesgulYap) viral okumasından önce kurulur: viral() disabled'a bakmamalı
  assert.ok(BAS.indexOf("mesgulYap(gonder);il.hidden=false") < BAS.indexOf("var vir=!!vrA"), "kilit viral okumasından önce");
  assert.ok(BAS.indexOf("if(yar)govde.kip='yaratici';") < BAS.indexOf("var vir=!!vrA"), "yar önce, viral sonra");
  const sat = JS.split("\n").length - (JS.endsWith("\n") ? 1 : 0);
  assert.ok(sat <= 889, String(sat));
});

/* ---------- 4) filmIsle: Yaratıcı + Viral yanıtı ---------- */
test("filmIsle: kip yaratici + viral:{kaynak} → film.kip viral + kanca_b; düz yaratıcı ve geçersiz viral alanı filme dokunmaz", () => {
  const film = () => ({ sahneler: [{ satirlar: ["A"] }] });
  const f1 = VR.filmIsle(film(), { kip: "yaratici", viral: { kaynak: "dahil" }, kanca_b: ["Kanca B"] });
  assert.equal(f1.kip, "viral");
  assert.deepEqual(f1.kanca_b, ["Kanca B"]);
  const f1t = VR.filmIsle(film(), { kip: "yaratici", viral: { kaynak: "dahil", tekrar: true } });
  assert.equal(f1t.kip, "viral");
  assert.equal(f1t.kanca_b, undefined);
  for (const y of [{ kip: "yaratici" }, { kip: "yaratici", viral: true }, { kip: "yaratici", viral: { iade: true } }, { kip: "yaratici", viral: null }, { kip: "standart", viral: { kaynak: "dahil" } }]) {
    const f = VR.filmIsle(film(), y);
    assert.equal(f.kip, undefined, JSON.stringify(y));
    assert.equal(f.kanca_b, undefined);
  }
  // kancaDegistir film.kip 'viral' olduğundan Yaratıcı + Viral filminde de çalışır
  assert.equal(VR.kancaDegistir(f1), "b");
  assert.deepEqual(f1.sahneler[0].satirlar, ["Kanca B"]);
});
