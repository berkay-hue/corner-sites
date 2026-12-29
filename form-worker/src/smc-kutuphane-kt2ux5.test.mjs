// node --test src/smc-kutuphane-kt2ux5.test.mjs — Kütüphane kt2ux5 (29.12): kart görünümü. Yalnız istemci (varlik-sayfa.js f52, varlik.css f43).
// 1 UX-1 11rem ızgara · 2 UX-2 büyük tür simgesi + uzantı · 3 UX-6 kaynaksız img · 4 UX-5 dar meta sırası · 5 UX-11 logo daması
// · 6 HI-3 bekleme soldurması · korunan düğme sırası · ?v
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KOD = oku("assets/varlik-sayfa.js").replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");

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
/* kural gövdesi: seçici satır başında birebir; blok = bir @media ön eki verilirse yalnız o blok(lar) */
const kac = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const govde = (sec, k = CSS) => { const m = k.match(new RegExp("(?:^|[};\\n{])\\s*" + kac(sec) + "\\{([^}]*)\\}")); return m ? m[1] : null; };
function medya(on) {
  const r = []; let i = -1;
  while ((i = CSS.indexOf("@media " + on, i + 1)) >= 0) { let j = CSS.indexOf("{", i), der = 0; const b = j; for (; j < CSS.length; j++) { if (CSS[j] === "{") der++; else if (CSS[j] === "}" && --der === 0) break; } r.push(CSS.slice(b + 1, j)); }
  return r.join("\n");
}

/* sahte öğe (ktux6 düzeneği) */
function oge(ad) {
  const o = { ad, hidden: false, ozn: {}, cocuk: [], sinif: new Set(), odak: 0, dinle: {}, ust: null, _t: "", belge: null,
    classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
    appendChild(x) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; o.cocuk.push(x); return x; },
    insertBefore(x, ref) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; },
    removeChild(x) { o.cocuk = o.cocuk.filter((c) => c !== x); x.ust = null; return x; },
    get parentNode() { return o.ust; }, get firstChild() { return o.cocuk[0] || null; },
    addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); }, ates(t) { (o.dinle[t] || []).forEach((f) => f({ preventDefault() {} })); },
    focus() { o.odak++; if (o.belge) o.belge.activeElement = o; } };
  Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
  Object.defineProperty(o, "textContent", { get() { return o._t; }, set(v) { o._t = String(v); } });
  return o;
}
const el = (belge) => (tag, cls, txt, ozn) => { const o = oge(tag); o.belge = belge; if (cls) o.className = cls; if (txt != null) o.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) o.setAttribute(k, ozn[k]); return o; };
const ara = (o, f) => { const r = []; (function g(x) { if (f(x)) r.push(x); (x.cocuk || []).forEach(g); })(o); return r; };
const sinifli = (o, s) => ara(o, (x) => x.sinif && x.sinif.has(s));
const KB = "2 MB";

/* gerçek kart() */
function kartKur({ en = false, dar = false } = {}) {
  const E = el({ activeElement: null }), kalkSar = (o) => { o.closest = () => null; return o; };
  const ctx = vm.createContext({ L: (tr, e) => (en ? e : tr), EN: en, DIL: en ? "en" : "tr", S: { secKip: false, secili: new Set(), ogeler: [] }, a: { ORNEK: false }, IKON: { gorsel: 1, video: 1, logo: 1, pdf: 1 },
    ikon: (ad) => { const o = oge("svg"); o.ikon = ad; return o; }, $: (s, k) => ara(k, (x) => x.sinif && x.sinif.has(s.replace(/^\./, "")))[0] || null, bul: () => null, gozcu: null, resimYukle() {},
    TUR_AD: { gorsel: en ? "Image" : "Görsel", video: "Video", pdf: "PDF", logo: "Logo" }, V: { boyutYaz: () => KB, etiketAyir: () => ({ liste: [] }) },
    el: E, ekle: (p, ...c) => { c.forEach((x) => x && p.appendChild(x)); return p; }, gidNo: 0, yayinDugme: () => null, kucukErisim() {}, dar: () => dar, copVar: () => true, Date, Intl,
    oge: (m, vk) => { const li = kalkSar(oge("li")); li.appendChild(E("button", "ck-acilir__oge", m, { "data-vk": vk })); return li; }, str: (x) => (x == null ? "" : String(x)) });
  vm.runInContext(["var SUREN_MS=15*60000;var dusen=new Set();", ...["zamanMs", "surenMi", "surenK", "secilir", "sureYaz", "metaYaz", "goreTarih", "kart", "kartSec"].map((x) => kes(KOD, "function " + x + "("))].join("\n") +
    ";this.kart=kart;this.metaYaz=metaYaz", ctx);
  return ctx;
}
const oge1 = (x) => ({ id: "7", ad: "dosya", durum: "hazir", boyut: 2e6, en: null, boy: null, sure: null, kucuk: false, created_at: "2026-12-29 10:00:00", ...x });

test("1 UX-1: ızgara tabanı 11rem (1280'de 5 sütun); ≤560 iki sütun kuralı yerinde", () => {
  assert.ok(govde(".vk-izgara").includes("grid-template-columns:repeat(auto-fill,minmax(11rem,1fr))"));
  assert.ok(!CSS.includes("minmax(13rem,1fr)"));
  const dar = medya("(max-width:560px)");
  assert.match(dar, /\.vk-izgara\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test("2 UX-2: PDF ve video karesinde uzantı mime'dan gelir (TR = EN), bilinmeyen mime'da ve görsel/logoda yok; simge 48 px", () => {
  for (const en of [false, true]) {
    const k = kartKur({ en });
    for (const [tur, mime, bek] of [["pdf", "application/pdf", "PDF"], ["video", "video/mp4", "MP4"], ["video", "video/quicktime", "MOV"], ["video", "video/webm", "WEBM"],
      ["video", "video/x-yeni", null], ["video", null, null], ["gorsel", "image/png", null], ["logo", "image/svg+xml", null]]) {
      const u = sinifli(k.kart(oge1({ tur, mime })), "vk-uzanti");
      assert.deepEqual(u.map((x) => x.textContent), bek ? [bek] : [], tur + " " + mime);
      if (bek) { assert.equal(u[0].getAttribute("aria-hidden"), "true"); assert.equal(u[0].getAttribute("translate"), "no"); assert.ok(u[0].ust.sinif.has("vk-kucuk--" + tur)); }
    }
  }
  const s = ".vk-kart .vk-kucuk:is(.vk-kucuk--pdf,.vk-kucuk--video)";
  assert.ok(govde(s).includes("color:var(--ink3)"));
  const ik = govde(s + ">.ikon");
  assert.ok(ik.includes("width:var(--ck-s48)") && ik.includes("height:var(--ck-s48)"));
  assert.ok(govde(".vk-uzanti").includes("color:var(--ink3)"));
  assert.equal(govde(".vk-kucuk--resim>.vk-uzanti"), "visibility:hidden", "resim gelince uzantı da gizlenir");
  assert.ok(govde(".vk-cop-oge__kucuk>.ikon").includes("var(--ikon-s)"), "çöp satırı değişmez");
});

test("2b inceleme #2: ≤374 px'te simge 40 px ve ⋯ düğmesinin altında; rozetli kartta sol üstte", () => {
  const b = medya("(max-width:374px)"), s = ".vk-kart .vk-kucuk:is(.vk-kucuk--pdf,.vk-kucuk--video)";
  assert.equal(govde(s, b), "align-content:end;padding-block-end:var(--s2)");
  assert.equal(govde(s + ">.ikon", b), "width:var(--s8);height:var(--s8)");
  assert.equal(govde(s + ":has(>.vk-yarim)", b), "align-content:start;justify-content:start;padding:var(--s2)");
  assert.match(oku("assets/tokens.css"), /--s8:\s*40px/);
});

test("3 UX-6: adresi olmayan img görünmez", () => {
  assert.equal(govde(".vk-kucuk__img:not([src])"), "visibility:hidden");
  const im = sinifli(kartKur().kart(oge1({ tur: "gorsel", mime: "image/png", kucuk: true })), "vk-kucuk__img");
  assert.equal(im.length, 1);
  assert.equal(im[0].getAttribute("src"), null, "kart kurulurken src yok");
});

test("4 UX-5: ≤560 Tür · süre · boyut · en×boy; geniş sıra aynı; eşik değişince yalnız metin yazılır", () => {
  const v = oge1({ tur: "video", mime: "video/mp4", sure: 42, en: 1920, boy: 1080 }), g = oge1({ tur: "gorsel", en: 1080, boy: 1080 }), p = oge1({ tur: "pdf", mime: "application/pdf" });
  for (const en of [false, true]) {
    const G = en ? "Image" : "Görsel";
    for (const [dar, bek] of [[true, ["Video · 0:42 · 2 MB · 1920×1080", G + " · 2 MB · 1080×1080", "PDF · 2 MB"]], [false, ["Video · 0:42 · 1920×1080 · 2 MB", G + " · 1080×1080 · 2 MB", "PDF · 2 MB"]]]) {
      const k = kartKur({ en, dar });
      [v, g, p].forEach((x, i) => { const m = sinifli(k.kart(x), "vk-meta--ozet")[0]; assert.equal(m.textContent, bek[i]); assert.equal(m.getAttribute("title"), bek[i]); });
    }
    assert.equal(kartKur({ en, dar: true }).metaYaz(v), "Video · 0:42 · 1920×1080 · 2 MB", "önizleme penceresi (tek değişken) geniş sırayı korur");
  }
  let dar = false, yazim = 0;
  const m = { _t: "Video · 0:42 · 1920×1080 · 2 MB", title: "", get textContent() { return this._t; }, set textContent(x) { yazim++; this._t = x; } }, sor = [];
  const c = vm.createContext({ S: { ogeler: [v, g] }, dar: () => dar, izgara: { querySelector: (s) => { sor.push(s); return s.includes('"7"') && sor.length % 2 ? m : null; } }, str: String, DIL: "tr", TUR_AD: { video: "Video", gorsel: "Görsel" }, V: { boyutYaz: () => KB } });
  vm.runInContext(["sureYaz", "metaYaz", "metaDuzen"].map((x) => kes(KOD, "function " + x + "(")).join("\n") + ";this.f=metaDuzen", c);
  c.f(); assert.equal(yazim, 0, "aynı metin yeniden yazılmaz");
  dar = true; c.f(); assert.equal(yazim, 1); assert.equal(m._t, "Video · 0:42 · 2 MB · 1920×1080"); assert.equal(m.title, m._t);
  assert.ok(KOD.includes("aracDuzen();metaDuzen()};if(typeof darMq.addEventListener"), "eşik dinleyicisine bağlı");
});

test("5 UX-11: dama yalnız yüklenmiş logo karesinde, iki yüzey belirtecinden; forced-colors'ta kalkar", () => {
  const s = ".vk-kart .vk-kucuk--logo.vk-kucuk--resim", b = govde(s);
  assert.ok(b.includes("conic-gradient(var(--surface) 25%,transparent 0 50%,var(--surface) 0 75%,transparent 0)"), b);
  assert.ok(!/#[0-9a-f]{3,8}|rgb|hsl/i.test(b), "sabit renk yok");
  assert.ok(govde(".vk-kucuk").includes("background:var(--yuzey-2)"), "ikinci ton zemin");
  assert.equal(govde(s, medya("(forced-colors:active)")), "background-image:none");
});

test("6 HI-3: beklemede imleç + 250 ms gecikmeli .55; 'Daha fazla' ve sessiz tazeleme soldurmaz; hareket azaltmada geçiş yok; forced-colors GrayText", () => {
  const s = '.vk-izgara[aria-busy="true"]:not(.vk-izgara--sessiz)>.vk-kart:not(.vk-kart--iskelet)';
  assert.equal(govde('.vk-izgara[aria-busy="true"]'), "cursor:progress");
  assert.equal(govde(s), "opacity:.55;transition:opacity var(--sure-hizli) var(--egri) var(--sure-250)");
  assert.equal(govde(s + ':has(.vk-menu[aria-expanded="true"],:focus-visible)'), "opacity:1", "menüsü açık ya da odaktaki kart solmaz");
  assert.equal(govde(s, medya("(prefers-reduced-motion:reduce)")), "transition-duration:0s");
  const f = govde(s, medya("(forced-colors:active)"));
  assert.ok(f.includes("opacity:1") && f.includes("border-color:GrayText"));
  assert.match(oku("assets/tokens.css"), /--sure-250:\s*250ms/);
  const satir = KOD.match(/izgara\.classList\.toggle\('vk-izgara--sessiz',!!\(devam\|\|sessiz\)\);izgara\.setAttribute\('aria-busy','true'\)/);
  assert.ok(satir, "sınıf aria-busy'den önce yazılır");
  for (const [devam, sessiz, bek] of [[false, false, false], [undefined, undefined, false], [true, false, true], [false, true, true]]) {
    const iz = oge("ul"); vm.runInContext(satir[0], vm.createContext({ izgara: iz, devam, sessiz }));
    assert.equal(iz.sinif.has("vk-izgara--sessiz"), bek); assert.equal(iz.getAttribute("aria-busy"), "true");
  }
});

test("korunan: kart düğmeleri ve sekme sırası değişmez; uzantı odak almaz", () => {
  const k = kartKur().kart(oge1({ tur: "video", mime: "video/mp4" }));
  const d = ara(k, (x) => x.ad === "button" && !x.sinif.has("ck-acilir__oge")).map((x) => x.getAttribute("data-vk"));
  assert.deepEqual(d, ["oniz", "oniz", null], "küçük resim, Önizle, ⋯");
  assert.equal(sinifli(k, "vk-uzanti")[0].getAttribute("tabindex"), null);
});

test("?v: varlik.css f43, varlik-sayfa.js f52, aivideo-klip-arayuz.js f42 (VCSS f43); TR + EN aynı, eskisi yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('/assets/varlik.css?v=f43"') && h.includes('/assets/varlik-sayfa.js?v=f52"'), p);
    assert.ok(!/varlik\.css\?v=f4[12]"|varlik-sayfa\.js\?v=f5[01]"/.test(h), p);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) assert.ok(oku(p).includes('/assets/aivideo-klip-arayuz.js?v=f42"'), p);
  assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("VCSS = '/assets/varlik.css?v=f43'"));
});
