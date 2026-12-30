// node --test src/smc-kutuphane-ktux7.test.mjs — Kütüphane ktux7 (28.12): telefon ızgarası ve kart. Yalnız istemci (varlik-sayfa.js f31 +
// varlik.css f26 + VCSS eşi aivideo-klip-arayuz.js f25; f30/f25/f24 = ilk sürüm, f31/f26/f25 = inceleme + son ?v artışı; kutuphane.html / en/library.html / ai-video TR+EN yalnız ?v); sunucu, varlik.js
// (KUCUK_KENAR), varlik-yayin.js metinleri ve kabuk değişmez.
// 1 UX-1/HI-15: ≤560 iki sütun kompakt kart, ad 2 satır, telefonda ilk etiket + "+n", ayrı Önizle gizli, küçük resim "Önizle: {ad}" düğmesi,
//   ⋯ küçük resmin köşesinde 44 × 44 · 2 UX-10: meta tek satır, ≥561 göreli tarih, pasif Yayınla nedeni ⋯ menüde, PDF/yarım küçük resmi
//   düğme değil · 3 UX-6: ≥561 etiket nötr button.ck-rozet, tıklayınca aramaya yazılır (tek q=)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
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
const Lf = (en) => (tr, e) => (en ? e : tr);
function oge(ad) {
  const o = { ad, tagName: String(ad).toUpperCase(), hidden: false, ozn: {}, cocuk: [], sinif: new Set(), odak: 0, ust: null, _t: "",
    classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
    appendChild(x) { x.ust = o; o.cocuk.push(x); return x; }, focus() { o.odak++; } };
  Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
  Object.defineProperty(o, "textContent", { get() { return o._t; }, set(v) { o._t = String(v); } });
  return o;
}
const E = (tag, cls, txt, ozn) => { const o = oge(tag); if (cls) o.className = cls; if (txt != null) o.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) o.setAttribute(k, ozn[k]); return o; };
const ara = (o, f) => { const r = []; (function g(x) { if (f(x)) r.push(x); (x.cocuk || []).forEach(g); })(o); return r; };
const sinifli = (o, s) => ara(o, (x) => x.sinif && x.sinif.has(s));
/* Testin saati: kart gerçek takvimi değil bunu okur (yıl dönünce de aynı sonuç) */
const SAAT = new Date(2026, 11, 28, 16, 0, 0).getTime();
class SahteDate extends Date { constructor(...a) { super(...(a.length ? a : [SAAT])); } static now() { return SAAT; } }
const sql = (msOnce, simdi = SAAT) => new Date(simdi - msOnce).toISOString().slice(0, 19).replace("T", " ");
const etiketAyir = (s) => ({ liste: String(s || "").split(",").map((x) => x.trim()).filter(Boolean) });

/* ktux11: kartSec (Seç kipi yerinde) için basit seçici ($: "etiket.sınıf" ya da [data-vk="x"]) */
const secEs = (x, s) => { const m = /^\[data-vk="([^"]+)"\]$/.exec(s); if (m) return !!x.ozn && x.ozn["data-vk"] === m[1];
  const [t, ...c] = s.split("."); return (!t || String(x.tagName || x.ad || "").toLowerCase() === t) && c.every((k) => x.sinif && x.sinif.has(k)); };
const secBul = (s, k) => { let r = null; (function g(x) { (x.cocuk || []).forEach((y) => { if (!r && secEs(y, s)) r = y; if (!r) g(y); }); })(k); return r; };
const kalkSar = (o) => { o.remove = () => { if (o.ust) { o.ust.cocuk = o.ust.cocuk.filter((c) => c !== o); o.ust = null; } };
  o.insertBefore = (x, ref) => { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; }; return o; };
function kartKur({ en = false, secKip = false, dar = false, yayin = null } = {}) {
  const ctx = vm.createContext({ $: secBul, bul: () => null, L: Lf(en), EN: en, S: { secKip, secili: new Set() }, a: { ORNEK: false }, IKON: { gorsel: 1, video: 1, logo: 1, pdf: 1 },
    ikon: (ad) => { const o = oge("svg"); o.ikon = ad; return o; }, gozcu: null, resimYukle: () => {}, kucukGozle: () => {}, DIL: en ? "en" : "tr",
    TUR_AD: { gorsel: en ? "Image" : "Görsel", video: "Video", logo: "Logo", pdf: "PDF" },
    V: { boyutYaz: (b) => (b === 34100000 ? "34 MB" : b === 1900000 ? (en ? "1.9 MB" : "1,9 MB") : "2 MB"), etiketAyir },
    el: (...x) => kalkSar(E(...x)), ekle: (p, ...c) => { c.forEach((x) => x && p.appendChild(x)); return p; }, gidNo: 0, yayinDugme: yayin || (() => null),
    oge: (m, vk) => { const li = kalkSar(oge("li")); li.appendChild(E("button", "ck-acilir__oge", m, { "data-vk": vk })); return li; }, copVar: () => true,
    str: (x) => (x == null ? "" : String(x)), Date: SahteDate, Intl, dar: () => dar });
  vm.runInContext(["var SUREN_MS=15*60000;var dusen=new Set();", ...["function zamanMs(", "function surenMi(", "function surenK(", "function secilir(", "function kucukErisim(",
    "function sureYaz(", "function metaYaz(", "function goreTarih(", "function kart(", "function kartSec("].map((b) => kes(KOD, b))].join("\n") + ";this.kart=kart;this.sureYaz=sureYaz;this.metaYaz=metaYaz;this.goreTarih=goreTarih", ctx);
  return ctx;
}
const GORSEL = { id: 7, tur: "gorsel", mime: "image/png", boyut: 2, ad: "Ürün <b>kapak</b>.png", etiket: "marka,ürün,kampanya", en: 1080, boy: 1350, durum: "hazir", kucuk: true };

/* ---------- 1 UX-1 / HI-15 ---------- */
test("1 CSS: ≤560 iki sütun (gap --s2), kart dolgusu --s2; ad en çok 2 satır; tarih yok; ayrı Önizle/İndir gizli; ⋯ köşede 44 × 44, sol sütunda menü sağa açılır", () => {
  const m = CSS.match(/@media \(max-width:560px\)\{\s*\.vk-izgara\{[\s\S]*?\n\}/);
  assert.ok(m, "≤560 bloğu");
  const b = m[0];
  for (const s of [".vk-izgara{grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s2)}", ".vk-kart{padding:var(--s2);gap:var(--s1)}", ".vk-tarih{display:none}",
    ".vk-kart-alt{display:contents}", ".vk-kart-alt>.vk-birincil{display:none}",
    ".vk-kart-alt>.ck-acilir{position:absolute;inset-block-start:calc(var(--s2) + var(--s1));inset-inline:calc(var(--s2) + var(--s1));display:flex;justify-content:flex-end;margin:0;pointer-events:none}",
    ".vk-kart-alt>.ck-acilir>*{pointer-events:auto}", ".vk-izgara>.vk-kart:nth-child(odd) .vk-kart-alt .ck-acilir__panel{inset-inline-end:auto;inset-inline-start:0;transform-origin:top left}"]) assert.ok(b.includes(s), s);
  assert.ok(CSS.includes(".vk-kart .vk-ad{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden}"), "kartta ad 2 satır");
  assert.ok(CSS.includes(".vk-ad{min-width:0;font:var(--t-14-k);color:var(--ink);overflow-wrap:anywhere}") && b.includes(".vk-kart .vk-meta{font:var(--t-12)}"), "çöp listesi satırı aynen");
  /* ⋯ 44 × 44: dokunmatik/dar kuralı (var olan) .vk-menu min-width + kart düğmeleri min-height --dokunma */
  const d = CSS.match(/@media \(pointer:coarse\),\(max-width:560px\)\{[\s\S]*?\n\}/)[0];
  assert.ok(d.includes(".vk-kart-alt .btn,") && d.includes("{min-height:var(--dokunma)}") && d.includes(".vk-menu{min-width:var(--dokunma)}"));
  /* Ç4: ≤560 ve dokunmatikte etiket listesi yok, özet var (tam liste özetin ck-gizli metninde, inceleme #3) */
  assert.ok(d.includes(".vk-etiketler{display:none}") && d.includes(".vk-etiket-kisa{display:flex}"));
  /* inceleme #4: sol sütunda sola hizalı panel animasyonu sol üstten büyür (kit ck-acilir__panel--sol eşi) */
  assert.ok(b.includes(".vk-izgara>.vk-kart:nth-child(odd) .vk-kart-alt .ck-acilir__panel{inset-inline-end:auto;inset-inline-start:0;transform-origin:top left}"));
  assert.ok(CSS.indexOf(".vk-etiket-kisa{display:none;") < CSS.indexOf(".vk-etiket-kisa{display:flex}"), "geniş varsayılan gizli, medya sonra açar");
  /* yarı saydam zemin + forced'ta sistem düğmesi */
  assert.match(CSS, /@media \(max-width:560px\)\{\.vk-kart-alt \.vk-menu\{background:color-mix\(in srgb,var\(--surface\) 86%,transparent\)\}\}/);
  assert.ok(b.includes(".vk-kart-alt .vk-menu{border-color:transparent;background:var(--surface);box-shadow:var(--yuk-1)}"), "color-mix yoksa düz yüzey");
  assert.ok(CSS.includes(".vk-kart-alt .vk-menu,#vk-kok button.vk-etiket{background:ButtonFace;border:1px solid ButtonText;color:ButtonText}"));
});
test("1 kart: önizlenebilen kartta küçük resim button 'Önizle: {ad}' (TR/EN); ad textContent + title; dar ekranda sekme sırasında, genişte tabindex -1 + aria-hidden", () => {
  for (const en of [false, true]) for (const dar of [true, false]) {
    const c = kartKur({ en, dar });
    const k = c.kart({ ...GORSEL, created_at: sql(0) });
    const kk = sinifli(k, "vk-kucuk")[0];
    assert.equal(kk.tagName, "BUTTON"); assert.equal(kk.getAttribute("type"), "button");
    assert.equal(kk.getAttribute("data-vk"), "oniz"); assert.equal(kk.getAttribute("data-id"), "7");
    assert.equal(kk.getAttribute("aria-label"), (en ? "Preview: " : "Önizle: ") + "Ürün <b>kapak</b>.png", "ad öznitelikte düz metin");
    assert.equal(kk.getAttribute("tabindex"), dar ? null : "-1"); assert.equal(kk.getAttribute("aria-hidden"), dar ? null : "true");
    const ad = sinifli(k, "vk-ad")[0];
    assert.equal(ad.textContent, "Ürün <b>kapak</b>.png"); assert.equal(ad.getAttribute("title"), "Ürün <b>kapak</b>.png");
    const bir = sinifli(k, "vk-birincil")[0];
    assert.equal(bir.textContent, en ? "Preview" : "Önizle", "genişte görünen Önizle düğmesi aynı (C ≤560'ta gizler)");
  }
});
test("1 kart: Ç4 — ilk etiket + '+n' düz metin (tek etikette '+' yok); ≥561 etiketler nötr button.ck-rozet (data-etiket); Seç kipinde sekme dışı (ktux11)", () => {
  const c = kartKur();
  const k = c.kart({ ...GORSEL, created_at: sql(0) });
  const kisa = sinifli(k, "vk-etiket-kisa")[0];
  assert.equal(kisa.tagName, "P"); assert.equal(sinifli(kisa, "vk-etiket-ilk")[0].textContent, "marka"); assert.equal(sinifli(kisa, "vk-etiket-arti")[0].textContent, "+2");
  assert.equal(ara(kisa, (x) => x.tagName === "BUTTON").length, 0, "tıklama hedefi değil");
  const dg = sinifli(k, "vk-etiket");
  assert.deepEqual(dg.map((x) => [x.tagName, x.className, x.textContent, x.getAttribute("data-vk"), x.getAttribute("data-etiket")]),
    [["BUTTON", "ck-rozet vk-etiket", "marka", "etiket", "marka"], ["BUTTON", "ck-rozet vk-etiket", "ürün", "etiket", "ürün"], ["BUTTON", "ck-rozet vk-etiket", "kampanya", "etiket", "kampanya"]]);
  assert.ok(dg.every((x) => !x.sinif.has("ck-rozet--bilgi")), "nötr");
  assert.ok(dg.every((x) => x.getAttribute("tabindex") === "-1"), "inceleme #1: etiket Tab durağı değil (klavye eşdeğeri arama kutusu)");
  /* inceleme #3: görünen "marka +2" ekran okuyucudan gizli; yerine tam liste (var olan "Etiketler" + veri) */
  assert.equal(kisa.getAttribute("aria-hidden"), null);
  assert.equal(sinifli(kisa, "vk-etiket-ilk")[0].getAttribute("aria-hidden"), "true"); assert.equal(sinifli(kisa, "vk-etiket-arti")[0].getAttribute("aria-hidden"), "true");
  assert.equal(sinifli(kisa, "ck-gizli")[0].textContent, "Etiketler: marka, ürün, kampanya");
  assert.equal(sinifli(k, "vk-etiketler")[0].getAttribute("aria-label"), "Etiketler");
  const tek = c.kart({ ...GORSEL, id: 8, etiket: "ekip", created_at: sql(0) });
  assert.equal(sinifli(tek, "vk-etiket-arti").length, 0);
  /* ktux11 (HI-8): Seç kipinde kart aynı kurulur (kip geçişi kartı yeniden kurmaz) — etiket düğmesi Tab durağı değil, küçük resim düğmesi
     sekme dışı + aria-hidden (kart tıklaması seçimdir). ktux11b: ⋯ satırı ve onay kutusu her iki kipte DOM'da (görünürlük C'de) */
  const s = kartKur({ secKip: true }).kart({ ...GORSEL, created_at: sql(0) });
  assert.ok(sinifli(s, "vk-etiket").every((x) => x.tagName === "BUTTON" && x.getAttribute("tabindex") === "-1"), "Seç kipinde etiket Tab durağı değil");
  const sk = sinifli(s, "vk-kucuk")[0];
  assert.equal(sk.getAttribute("tabindex"), "-1"); assert.equal(sk.getAttribute("aria-hidden"), "true", "Seç kipinde küçük resim sekme dışı");
  assert.equal(sinifli(s, "vk-kart-alt").length, 1, "⋯ satırı DOM'da (C Seç kipinde visibility:hidden)"); assert.equal(s.vkAlt, undefined, "saklı düğüm yok");
  assert.equal(ara(s, (x) => x.ozn && x.ozn["data-vk"] === "sec").length, 1, "onay kutusu");
  assert.equal(ara(k, (x) => x.ozn && x.ozn["data-vk"] === "sec").length, 1, "kip dışında da kurulu (C gizler)");
  assert.equal(sinifli(c.kart({ ...GORSEL, id: 9, etiket: "", created_at: sql(0) }), "vk-etiket-kisa").length, 0, "etiketsiz kartta satır yok");
});

/* ---------- 2 UX-10 ---------- */
test("2 meta tek satır: Tür · süre (video) · boyut · en×boy; veri yoksa parça atlanır (WebM süre NULL, PDF ölçüsüz); title tam metin", () => {
  for (const en of [false, true]) {
    const c = kartKur({ en });
    assert.equal(c.metaYaz({ tur: "video", boyut: 34100000, en: 1080, boy: 1920, sure: 15.2 }), "Video · 0:15 · 34 MB · 1080×1920");
    assert.equal(c.metaYaz({ tur: "video", boyut: 2, en: 1280, boy: 720, sure: null }), "Video · 2 MB · 1280×720", "WebM");
    assert.equal(c.metaYaz({ tur: "pdf", boyut: 1900000, en: null, boy: null }), "PDF · " + (en ? "1.9 MB" : "1,9 MB"));
    assert.equal(c.metaYaz({ tur: "gorsel", boyut: 2, en: 1080, boy: null }), (en ? "Image" : "Görsel") + " · 2 MB", "tek ölçü yoksa ölçü atlanır");
    assert.equal(c.metaYaz({ tur: "gorsel", boyut: 2, en: 0, boy: 0, sure: 12 }), (en ? "Image" : "Görsel") + " · 2 MB", "süre yalnız videoda");
    const k = c.kart({ ...GORSEL, created_at: sql(0) });
    const m = sinifli(k, "vk-meta--ozet")[0];
    assert.equal(m.textContent, (en ? "Image" : "Görsel") + " · 2 MB · 1080×1350"); assert.equal(m.getAttribute("title"), m.textContent);
  }
  const c = kartKur();
  assert.deepEqual([0.4, 1, 59.6, 94, 3599, 3600, 3725].map(c.sureYaz), ["0:01", "0:01", "1:00", "1:34", "59:59", "1:00:00", "1:02:05"]);
  assert.deepEqual([null, "", 0, -3, NaN, "x"].map(c.sureYaz), ["", "", "", "", "", ""]);
  assert.ok(CSS.includes(".vk-meta--ozet{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}"));
});
test("2 göreli tarih: goreTarih (Genel bakış hesabı) — Bugün 14:20 / Dün / 3 gün önce / kısa tarih; <time datetime title>; okunamazsa satır yok", () => {
  const simdi = new Date(2026, 11, 28, 16, 0, 0).getTime();
  const yerel = (g, s, d) => { const x = new Date(2026, 11, 28 - g, s, d, 0); return x.toISOString().slice(0, 19).replace("T", " "); };
  const tr = kartKur(), en = kartKur({ en: true });
  assert.equal(tr.goreTarih(yerel(0, 14, 20), simdi).metin, "Bugün 14:20");
  assert.equal(tr.goreTarih(yerel(1, 9, 0), simdi).metin, "Dün");
  assert.equal(tr.goreTarih(yerel(3, 9, 0), simdi).metin, "3 gün önce");
  assert.equal(en.goreTarih(yerel(3, 9, 0), simdi).metin, "3 days ago");
  assert.equal(en.goreTarih(yerel(1, 9, 0), simdi).metin, "Yesterday");
  assert.equal(tr.goreTarih(yerel(10, 9, 0), simdi).metin, "18 Ara");
  assert.equal(tr.goreTarih("2025-03-02 10:00:00", simdi).metin, "2 Mar 2025");
  const g = tr.goreTarih(yerel(3, 9, 5), simdi);
  assert.equal(g.tam, "25 Aralık 2026 09:05"); assert.equal(g.iso, new Date(2026, 11, 25, 9, 5).toISOString());
  assert.equal(tr.goreTarih("bozuk", simdi), null); assert.equal(tr.goreTarih(null, simdi), null);
  const k = tr.kart({ ...GORSEL, created_at: sql(3 * 86400000) });
  const t = ara(k, (x) => x.tagName === "TIME")[0];
  assert.equal(t.ust.className, "vk-meta vk-tarih"); assert.equal(t.textContent, "3 gün önce");
  assert.match(t.getAttribute("datetime"), /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.000Z$/); assert.match(t.getAttribute("title"), /^\d+ Aralık 2026 \d\d:\d\d$/);
  assert.equal(ara(tr.kart({ ...GORSEL, created_at: "?" }), (x) => x.tagName === "TIME").length, 0);
});
test("2 pasif Yayınla nedeni karttan ⋯ menüye: öğenin hemen altında, metin ve aria-describedby aynı; gövdede neden satırı yok", () => {
  const p = E("p", "vk-meta", "Bu video yayın sınırını aşıyor (25 MB).", { id: "vk-yn-41" });
  const b = E("button", "btn btn-cizgi btn-kucuk", "Yayınla", { "data-vk": "yayin", "aria-disabled": "true", "data-pasif": "1", "aria-describedby": "vk-yn-41" });
  const c = kartKur({ yayin: () => ({ b, p }) });
  const k = c.kart({ ...GORSEL, tur: "video", boyut: 34100000, created_at: sql(0) });
  const g = sinifli(k, "vk-govde")[0];
  assert.equal(ara(g, (x) => x.getAttribute && x.getAttribute("id") === "vk-yn-41").length, 0, "gövdede yok");
  const li = b.ust;
  assert.equal(li.tagName, "LI"); assert.deepEqual(li.cocuk, [b, p], "düğme + neden aynı öğede");
  assert.ok(li.ust.sinif.has("ck-acilir__liste"));
  assert.equal(b.className, "ck-acilir__oge"); assert.equal(p.className, "vk-menu-not"); assert.equal(p.textContent, "Bu video yayın sınırını aşıyor (25 MB).");
  assert.equal(b.getAttribute("aria-describedby"), p.getAttribute("id"));
  assert.ok(CSS.includes(".vk-menu-not{max-width:32ch;margin:0;padding:0 var(--ck-s12) var(--ck-s8);font:var(--t-12);color:var(--ink2);overflow-wrap:anywhere}"));
  /* VY metni ve yayinDugme değişmedi */
  assert.ok(KOD.includes("return {b:el('button','btn btn-cizgi btn-kucuk',L('Yayınla','Publish'),oz),p:el('p','vk-meta',VY.neden(st,v,DIL),{id:nid})};"));
  assert.match(oku("assets/varlik-yayin.js"), /Bu video yayın sınırını aşıyor \(25 MB\)\./);
});
test("2 PDF ve yarım kart: küçük resim düğme değil (tıklama indirmez), imleç kartınki; PDF menüsünde İndir; ızgara tıklaması küçük resmi birincile bağlamaz", () => {
  for (const dar of [true, false]) {
    const c = kartKur({ dar });
    const pdf = c.kart({ id: 5, tur: "pdf", mime: "application/pdf", boyut: 1900000, ad: "teklif.pdf", etiket: "", durum: "hazir", created_at: sql(0) });
    const kk = sinifli(pdf, "vk-kucuk")[0];
    assert.equal(kk.tagName, "DIV"); assert.equal(kk.getAttribute("data-vk"), null); assert.equal(kk.getAttribute("aria-label"), null);
    assert.deepEqual(sinifli(pdf, "ck-acilir__oge").map((x) => x.getAttribute("data-vk")), ["duz", "indir", "sil"]);
    assert.equal(sinifli(pdf, "vk-birincil")[0].getAttribute("data-vk"), "indir", "genişte İndir düğmesi kalır");
    const yarim = c.kart({ id: 6, tur: "gorsel", ad: "y.png", etiket: "", durum: "yukleniyor", created_at: sql(2 * 86400000) });
    assert.equal(sinifli(yarim, "vk-kucuk")[0].tagName, "DIV");
  }
  assert.ok(!KOD.includes("if(e.target.closest('.vk-kucuk')){var bb=$('.vk-birincil',li);if(bb)bb.click();return}"), "küçük resim tıklaması birincili (PDF'te İndir) tetiklemez");
  assert.ok(/(^|\n)\.vk-kucuk\{position:relative;[^}]*\}/.test(CSS) && !/(^|\n)\.vk-kucuk\{[^}]*cursor:pointer/.test(CSS), "div küçük resimde el imleci yok");
  assert.ok(CSS.includes("button.vk-kucuk{width:100%;margin:0;padding:0;border:0;color:var(--ink2);cursor:pointer}"));
  assert.ok(CSS.includes("button.vk-kucuk:focus-visible{outline:var(--odak-kalin) solid var(--focus);outline-offset:var(--odak-aralik)}"));
  /* ktux11b: Seç kipinde el imleci kartı örten katmanda; ktux11b inceleme (B2): div küçük resim hiç tıklanmaz (pointer-events:none) —
     imleç ve tıklama altındaki katmana/karta düşer, kipe bağlı imleç kuralı yok */
  assert.ok(CSS.includes(".vk-kart::before{content:\"\";position:absolute;inset:0;border-radius:inherit;cursor:pointer;visibility:hidden}")
    && CSS.includes("div.vk-kucuk{pointer-events:none}"), "Seç kipinde kart (ve küçük resim) el imleci");
});
test("2 odak hedefi: birincil() dar ekranda küçük resim düğmesi ya da ⋯ (PDF), genişte .vk-birincil; önizleme kapanınca genişte görünen Önizle'ye", () => {
  const k = { q: { "button.vk-kucuk": "kucuk", ".vk-menu": "menu", ".vk-birincil": "bir" } }, pdf = { q: { ".vk-menu": "menu", ".vk-birincil": "indir" } };
  for (const [dar, bek] of [[true, ["kucuk", "menu"]], [false, ["bir", "indir"]]]) {
    const ctx = vm.createContext({ S: { secKip: false }, dar: () => dar, $: (s, x) => x.q[s] || null });
    vm.runInContext(kes(KOD, "function birincil(") + ";this.f=birincil", ctx);
    assert.deepEqual([ctx.f(k), ctx.f(pdf)], bek);
  }
  for (const s of ["h=k&&(birincil(k)||$('.vk-menu',k));if(h)h.focus()", "h=k&&(birincil(k)||(!S.secKip&&$('.vk-menu',k)))", "h=birincil(kartlar[n-1])||", "return k?birincil(k)||$('.vk-menu',k):null}"]) assert.ok(KOD.includes(s), s);
  assert.ok(!/\$\('\.vk-birincil',k\)\|\|/.test(KOD), "eski doğrudan .vk-birincil odakları kalmadı");
  assert.ok(KOD.includes("if(b.classList.contains('vk-kucuk')){var bb=$('.vk-birincil',li);if(bb&&bb.offsetParent!==null&&!dar())tetik=bb}"));
  assert.ok(KOD.includes("var darMq=typeof window.matchMedia==='function'?window.matchMedia('(max-width:560px)'):null;"), "C ile aynı eşik");
  assert.ok(KOD.includes("$$('button.vk-kucuk',izgara).forEach(function(b){kucukErisim(b)})"), "eşik değişince güncellenir (ktux11b: forEach dizini gizle sayılmaz)");
});

/* ---------- 3 UX-6 ---------- */
test("3 etiket tıklaması: arama kutusuna değer olarak yazar, hemen bir kez süzer (bekleyen gecikme iptal), odak aramada; boş etiket bir şey yapmaz", () => {
  const cagri = [], araI = { value: "", odak: 0, focus() { this.odak++; } };
  const ctx = vm.createContext({ str: (x) => (x == null ? "" : String(x)), araI, araZ: 5, clearTimeout: (z) => cagri.push("iptal:" + z), araUygula: () => cagri.push("uygula:" + araI.value) });
  vm.runInContext(kes(KOD, "function etiketAra(") + ";this.f=etiketAra", ctx);
  ctx.f("<b>ürün</b>");
  assert.equal(araI.value, "<b>ürün</b>"); assert.deepEqual(cagri, ["iptal:5", "uygula:<b>ürün</b>"]); assert.equal(araI.odak, 1);
  ctx.f(""); ctx.f(null); assert.equal(cagri.length, 2);
  ctx.f("x".repeat(120)); assert.equal(araI.value.length, 80, "arama kutusu sınırı (maxlength 80)");
  const tik = kes(KOD, "izgara.addEventListener('click',function(e){");
  assert.ok(tik.includes("if(t==='etiket'){etiketAra(b.getAttribute('data-etiket'));return}"));
  assert.ok(tik.indexOf("if(S.secKip){") < tik.indexOf("etiketAra"), "Seç kipinde etiket aramaz");
  const ua = kes(KOD, "function araUygula(");
  assert.ok(ua.includes("if(sunucuAra()){yukleListe(false);return}"), "sunucu ad + etiket arar: tek q= isteği");
  for (const s of ["#vk-kok button.vk-etiket{min-height:var(--ck-s24);border:0;font:var(--ck-fw-orta) var(--ck-fs-12)/var(--ck-lh-12) var(--ck-font);color:var(--ink2);",
    "#vk-kok button.vk-etiket:hover{background:var(--yuzey-hover);box-shadow:inset 0 0 0 1px var(--cizgi-guclu);color:var(--ink);text-decoration:underline;text-underline-offset:2px}", "#vk-kok button.vk-etiket:focus-visible{outline:var(--odak-kalin) solid var(--focus);"]) assert.ok(CSS.includes(s), s);
});

/* ---------- değişmeyenler + ?v ---------- */
test("değişmeyen: V KUCUK_KENAR 320, hak/kota/kilit metinleri bayt bayt aynı; innerHTML yok; yeni L() dizesi yok (yalnız Intl tarih ve '+n')", () => {
  assert.match(oku("assets/varlik.js"), /KUCUK_KENAR=320,/);
  for (const s of [
    "L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',\n    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.')",
    "L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans')",
    "el('span','ck-rozet ck-rozet--bilgi',L('Pro’da var','Available on Pro'))",
    "el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':'','data-birincil-yedek':''})",
    "kotaMetin.textContent=V.kotaYaz(k,DIL);",
  ]) assert.ok(SAYFA.includes(s), s.slice(0, 60));
  assert.equal((KOD.match(/L\('Önizle: ','Preview: '\)/g) || []).length, 2, "erişilebilir ad var olan 'Önizle: ' + ad");
  const yeni = [kes(KOD, "function sureYaz("), kes(KOD, "function metaYaz("), kes(KOD, "function goreTarih("), kes(KOD, "function etiketAra("), kes(KOD, "function birincil("), kes(KOD, "function kucukErisim(")].join("\n");
  assert.doesNotMatch(yeni, /\bL\(/, "yeni yardımcılarda yeni dize yok");
  assert.ok(KOD.includes("etl.length>1?el('span','vk-etiket-arti','+'+(etl.length-1),{'aria-hidden':'true'}):null"));
  /* inceleme #3: ekran okuyucu metni var olan "Etiketler"/"Tags" etiketi + veri (yeni dize yok) */
  assert.ok(KOD.includes("el('span','ck-gizli',L('Etiketler','Tags')+': '+etl.join(', '))"));
  assert.equal((KOD.match(/L\('Etiketler','Tags'\)/g) || []).length, 2, "liste aria-label + özetin gizli metni");
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
});
test("?v: varlik-sayfa.js + varlik.css güncel sürüm (TR+EN), VCSS eşi aivideo-klip-arayuz.js güncel sürüm (ai-video TR+EN); eski sürüm yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f51">') && h.includes('<script src="/assets/varlik-sayfa.js?v=f58" defer></script>'), p);
    for (const e of ["varlik.css?v=f25", "varlik.css?v=f24", "varlik.css?v=f23", "varlik-sayfa.js?v=f30", "varlik-sayfa.js?v=f29", "varlik-sayfa.js?v=f28"]) assert.ok(!h.includes(e), p + " eski " + e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f51" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f24") && !h.includes("aivideo-klip-arayuz.js?v=f23") && !h.includes("aivideo-klip-arayuz.js?v=f22"), p);
  }
  assert.match(oku("assets/aivideo-klip-arayuz.js"), /VCSS = '\/assets\/varlik\.css\?v=f51'/);
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f58 ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f51 "));
});
