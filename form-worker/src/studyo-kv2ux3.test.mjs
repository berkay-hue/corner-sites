// kv2ux3 · Kısa video: form dili ve kapalı form (YALNIZ istemci): iki seçici dili, görünür "Örnek:", etiket biçimi, gereksiz Görselsiz notu,
// seçili örnekte kalan şerit, büyüyen konu alanı, üretimde tek satır özet, duvarda yapışmayan bant ve form yerine tek satır.
// videoForm() vm'de küçük sahte DOM ile çalışır. Gerçek AI/ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const VC = oku("assets/studyo-video.css").replace(/\/\*[\s\S]*?\*\//g, ""), MD = oku("assets/studyo-medya.js"), KU = oku("assets/studyo-kurgu.js"), KB = oku("assets/studyo-kabuk.js");
/* tas1: yeni kuruluşun kuralları ortak sahne katmanında */
const TS = oku("assets/tasarim-sahne.css").replace(/\/\*[\s\S]*?\*\//g, "");
const HTML = { tr: oku("video.html"), en: oku("en/video.html") };
const B = 'body[data-studyo="video"] #icerik #form ', IK = 'body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik #form ';
const DUVAR = 'body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik .st-izgara';

/* üst düzey bloklar: [başlık, gövde]; kural(sel, sorgu) = o sorgunun içindeki kural gövdeleri */
function bloklar(s) { const o = []; let i = 0; while (i < s.length) { const a = s.indexOf("{", i); if (a < 0) break; let n = 1, k = a + 1; for (; n; k++) { if (s[k] === "{") n++; else if (s[k] === "}") n--; } o.push([s.slice(i, a).trim(), s.slice(a + 1, k - 1)]); i = k; } return o; }
const UST = bloklar(VC);
const duz = (l) => l.flatMap(([b, g]) => b.startsWith("@") ? [] : b.split(/,\s*\n\s*/).map((x) => [x.trim(), g]));
const kural = (sel, sorgu) => (sorgu ? UST.filter(([b]) => b === sorgu).flatMap(([, g]) => duz(bloklar(g))) : duz(UST)).filter(([b]) => b === sel).map(([, g]) => g);
const DAR = "@media (max-width:1023px)", FS = "@supports (field-sizing:content)";

/* ---------- sahte DOM ---------- */
class E {
  constructor(tag, sinif = "", metin = "") { this.tag = tag; this.sinif = sinif; this._t = metin; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this.izle = []; this.value = ""; this.classList = { contains: (k) => this.sinif.split(" ").includes(k) }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this.cocuk = []; this._t = String(v); this.yazma = (this.yazma || 0) + 1; for (const f of [...this.izle]) SIRA.push(f); }
  appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, r) { c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(r), 0, c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
}
const SIRA = []; const bosalt = () => { let n = 0; while (SIRA.length) { assert.ok(++n < 20, "gözlemci döngüsü"); SIRA.shift()(); } };
const kes = (src, bas) => { const a = src.indexOf(bas); assert.ok(a >= 0, bas); let k = src.indexOf("{", a), n = 0; for (; ; k++) { if (src[k] === "{") n++; else if (src[k] === "}" && !--n) return src.slice(a, k + 1); } };
const ORNEKLER = (dil) => [...HTML[dil].slice(HTML[dil].indexOf('class="vd-ornek-kay"'), HTML[dil].indexOf('id="oran-secim"')).matchAll(/<button[^>]*data-konu="([^"]*)"/g)].map((m) => m[1]);
function sahne(dil = "tr", { konu = "", not = "", duvar = true } = {}) {
  SIRA.length = 0;
  const iz = new E("div", "st-izgara"), form = iz.appendChild(new E("form")), ko = new E("textarea"), sy = new E("span"), no = new E("p", "", not), dv = new E("div");
  ko.value = konu; const dg = ORNEKLER(dil).slice(0, 3).flatMap((k) => [0, 1].map(() => { const b = new E("button"); b.setAttribute("data-konu", k); return b; }));
  const M = { "#konu": ko, "#konu-sayac": sy, "#gorsel-not": no, "#d-duvar": duvar ? dv : null };
  class MO { constructor(f) { this.f = f; } observe(e) { e.izle.push(this.f); } }
  const d = { createTextNode: (t) => new E("#text", "", t), querySelectorAll: (s) => { assert.equal(s, "#form .vd-ornek-kay>button,#d-bos .st-ornek"); return dg; } };
  vm.runInNewContext(kes(MD, "function videoForm()") + "\nvideoForm();", { $: (s) => M[s] || null, form, d, el: (t, c, m) => new E(t, c || "", m || ""), T: (a, b) => (dil === "en" ? b : a), MutationObserver: MO, Array });
  const yaz = (v) => { ko.value = v; (ko.dinle.input || []).forEach((f) => f()); }, motor = (v) => { ko.value = v; sy.textContent = v.length + " / 300"; bosalt(); };
  bosalt(); return { iz, form, ko, sy, no, dg, yaz, motor, satir: iz.cocuk.find((c) => c.sinif === "vd-konu-satir") };
}
const secili = (h) => h.dg.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.getAttribute("data-konu"));

test("bas 1.1) iki seçici dili: kısa seçenek bölmeli ray (Sektör dahil), açıklamalı seçenek simgeli kart; seçim ve seçenek değerleri aynı", () => {
  const ray = B + ".st-acilir-ic .cip-sira:has(.cip:nth-of-type(5))";
  assert.match(kural(ray)[0], /background:var\(--sunken\)/); assert.match(kural(ray + " .cip label")[0], /background:transparent/);
  assert.match(kural(ray + " .cip input:checked+label")[0], /background:var\(--segment-secili\)/); assert.match(kural(ray + " .cip input:focus-visible+label")[0], /--odak-halka/);
  /* tas1: açıklamalı seçenek kutusuz: üstte şekil, altında ad + açıklama; seçili = dolu şekil/kalın ad + altta mürekkep çizgi */
  assert.ok(TS.includes("#form #gorsel-secim .cip-sira .cip>label{padding:var(--ts-resim) 0 var(--s2);text-align:left}"));
  assert.ok(TS.includes(":is(#oran-secim,#gorsel-secim) .cip-sira .cip>input:checked+label{border-bottom-color:var(--ink);background:none;box-shadow:none;font:var(--t-13-k)}"));
  assert.ok(TS.includes(".cip>label>.vd-gorsel-ikon{display:none}"), "kilitte tek simge: kilit"); assert.ok(!/st-gorsel-kilit[^}]*display:none/.test(TS));
  for (const [dil, h] of Object.entries(HTML)) {
    const f = h.slice(h.indexOf('id="gorsel-secim"'), h.indexOf("</fieldset>", h.indexOf('id="gorsel-secim"')));
    assert.equal(f.split('class="ikon vd-gorsel-ikon"').length, 4, dil); assert.equal(f.split('class="st-gorsel-ad"').length, 4, dil); assert.equal(f.split('class="ikon st-gorsel-kilit"').length, 3, dil);
    assert.deepEqual([...f.matchAll(/name="scene_images" id="([\w-]+)" value="(\w+)"/g)].map((m) => m[1] + m[2]), ["g-yokyok", "g-stokstok", "g-videovideo"], dil);
    for (const m of f.matchAll(/<svg [^>]*>/g)) assert.match(m[0], /aria-hidden="true"/);
  }
});

test('bas 1.3) görünür "Örnek:" / "Example:" satırın içinde, ilk düğmenin solunda; ekran okuyucudaki grup adı değişmez', () => {
  for (const [dil, ad] of [["tr", "Örnek:"], ["en", "Example:"]]) {
    assert.match(HTML[dil], new RegExp(`class="vd-ornek-kay"[^>]*>\\s*<span class="vd-ornek-et" aria-hidden="true">${ad}</span>\\s*<button`), dil); assert.match(HTML[dil], /id="vd-ornek-ad"/);
  }
  assert.match(kural(B + ".vd-ornek-et", DAR)[0], /flex:none/);
});

test("bas 1.5) bölüm etiketleri konu etiketiyle aynı biçimde: büyük harf, soluk renk ve ayrı boy kalktı", () => {
  assert.deepEqual(kural(B + ".st-acilir-ic .cipler>legend"), ["margin-bottom:var(--s1b)"]);
  for (const h of Object.values(HTML)) for (const id of ["oran-secim", "gorsel-secim"]) assert.match(h.slice(h.indexOf(`id="${id}"`)), /^[^>]*>\s*<legend class="st-etiket"/, id);
});

test("bas 1.6) Görselsiz'de kartı yineleyen cümle yok, plan bilgisi kalır; öteki notlar aynen; cümle motorun yazdığıyla harfi harfine aynı", () => {
  const F = { tr: "Sahneler yalnız metin ve renkle hazırlanır. Görsel istersen “Görselli”yi seç.", en: "Scenes use text and color only. Pick “With images” if you want photos." };
  for (const dil of ["tr", "en"]) {
    assert.ok(KU.includes(F[dil]) && MD.includes(F[dil]), dil + ": motor cümlesi değişirse burası da değişmeli");
    const h = sahne(dil, { not: F[dil] }); assert.equal(h.no.hidden, true); assert.equal(h.no.textContent, "");
    h.no.textContent = F[dil] + " Deneme görseli kullanıldı."; bosalt(); assert.equal(h.no.textContent, "Deneme görseli kullanıldı."); assert.equal(h.no.hidden, false, "plan bilgisi görünür");
    h.no.textContent = "Pexels fotoğrafı eklenir."; bosalt(); assert.equal(h.no.textContent, "Pexels fotoğrafı eklenir."); assert.equal(h.no.hidden, false);
    h.no.textContent = F[dil]; bosalt(); assert.equal(h.no.hidden, true);
  }
});

test("bas 2.1) örnek seçilince şerit kalır ve seçili okunur; kendi cümlende örnekler çekilir, yazdığın silinmez", () => {
  for (const dil of ["tr", "en"]) {
    const [a, b] = ORNEKLER(dil), h = sahne(dil); assert.ok(a && b); assert.deepEqual(secili(h), []); assert.ok(h.dg.every((x) => x.getAttribute("aria-pressed") === "false"));
    h.motor(a); assert.deepEqual(secili(h), [a, a], "şerit ve tuval eş"); h.motor(b); assert.deepEqual(secili(h), [b, b]);
    h.yaz(b + " ve fiyatlar"); assert.deepEqual(secili(h), []); assert.equal(h.ko.value, b + " ve fiyatlar", "konu alanına yazılmaz");
    h.yaz("  "); assert.deepEqual(secili(h), []);
  }
  assert.doesNotMatch(kes(MD, "function videoForm()"), /ko\.value\s*=[^=]/, "bu işlev konuyu hiç değiştirmez");
  assert.deepEqual(kural(IK.replace("#form ", '#form:has(#konu:not(:placeholder-shown)):not(:has(.vd-ornek-serit [aria-pressed="true"])) ') + ".vd-ornek-serit"), ["display:none"], "tas1: her genişlikte");
  assert.ok(TS.includes("#d-bos>:is(.st-simge,.kr-ornek,.st-ornekler){display:none}"), "tuvaldeki örnekler de basılamaz");
  assert.match(VC, /forced-colors:active\)\{body\[data-studyo="video"\] #icerik #form \.vd-ornek-kay>\.btn\[aria-pressed="true"\][^}]*Highlight/);
});

test("bas 3.1) konu alanı 7 satıra kadar büyür; boş boy aynı (geniş 4, dar 3 satır); desteklemeyen tarayıcı eski sabit boyda", () => {
  const boy = (n) => `calc(var(--ck-lh-16) * ${n} + var(--s2b) * 2 + 2px)`;
  assert.equal(kural(B + "textarea.st-konu", FS)[0], `field-sizing:content;min-height:${boy(4)};max-height:${boy(7)}`);
  assert.deepEqual(kural(IK + "textarea.st-konu", DAR), [`height:${boy(3)}`]);
  const ic = UST.filter(([b]) => b === DAR).flatMap(([, g]) => bloklar(g)).find(([b]) => b === FS); assert.equal(ic[1], `${IK}textarea.st-konu{height:auto;min-height:${boy(3)}}`);
});

test("bas 4.3, tas8) dar ekranda üretilirken seçimler tek satır özet: çiplerin kendi metni çerçevenin altında; geniş ekranda çipler üst satırda, özet yok", () => {
  const KE = oku("assets/studyo-kurgu-ek.js"), T = oku("assets/tasarim-sahne.css");
  assert.ok(KE.includes("document.querySelectorAll('.st-brif-cip .st-brif-c')")); assert.ok(KE.includes("cip.join(' · ')")); assert.ok(KE.includes("+' · '+oran;"));
  assert.ok(T.includes("#d-yuk .bk-cerceve>.bk-yan,#d-yuk .bk-bilgi{display:none}"));
  assert.ok(T.indexOf("#d-yuk .bk-bilgi{display:none}") > T.indexOf("@media (min-width:1024px)", T.indexOf("tas8: üretim anı")), "yalnız geniş ekranda gizli");
});

test("bas 6.1) duvarda gönder bandı yapışmaz; form kilidi (inert + ck-kilitli) kabukta aynen", () => {
  const G = 'body[data-studyo="video"] #icerik #form.ck-kilitli ';
  assert.deepEqual(kural(G + ".st-gonder"), ["position:static"]); assert.deepEqual(kural(G + ".vd-bant"), ["position:static"]);
  const y = [...VC.matchAll(/#form \.(?:vd-bant|st-gonder)\{[^}]*position:sticky/g)].map((m) => m.index); assert.ok(y.length && VC.lastIndexOf(G + ".vd-bant") > Math.max(...y), "sırayla kazanır");
  assert.match(kes(KB, "function formDuvar("), /inert/); assert.match(kes(KB, "function formDuvar("), /ck-kilitli/); assert.doesNotMatch(kes(MD, "function videoForm()"), /inert|disabled|ck-kilitli/);
});

test("bas 6.2) dar ekranda duvar varken form yerine tek satır; konu boşsa yalnız ayarlar; uzun konu kesilmez; form DOM'da kalır", () => {
  const h = sahne("tr", { konu: "Fırında bir sabah" });
  assert.equal(h.satir.textContent, "Konun ve ayarların duruyor · Fırında bir sabah"); assert.ok(h.iz.cocuk.indexOf(h.satir) < h.iz.cocuk.indexOf(h.form)); assert.ok(h.iz.cocuk.includes(h.form));
  h.yaz(""); assert.equal(h.satir.textContent, "Ayarların duruyor"); h.motor("Yeni"); assert.match(h.satir.textContent, / · Yeni$/);
  assert.equal(sahne("en", { konu: "A" }).satir.textContent, "Your topic and settings are still here · A"); assert.equal(sahne("en").satir.textContent, "Your settings are still here"); assert.equal(sahne("tr", { duvar: false }).satir, undefined);
  assert.match(kural('body[data-studyo="video"] #icerik .st-izgara>.vd-konu-satir')[0], /^display:none/, "duvar kuralı dışında kapalı");
  assert.deepEqual(kural(DUVAR + ":has(>.st-onizle>#d-duvar:not([hidden]))>#form", DAR), ["display:none"]); assert.deepEqual(kural("html[data-gs-duvar] " + DUVAR + ">#form", DAR), ["display:none"], "yer tutucuyla aynı anda: kayma yok");
  for (const x of [DUVAR + ":has(>.st-onizle>#d-duvar:not([hidden]))", "html[data-gs-duvar] " + DUVAR]) assert.deepEqual(kural(x + ">.vd-konu-satir", DAR), ["display:block"], "duvarla da yer tutucuyla da açık");
  const g = kural('body[data-studyo="video"] #icerik .st-izgara>.vd-konu-satir')[0]; assert.match(g, /max-width:none/, "satır ızgara genişliğinde"); assert.doesNotMatch(g, /nowrap|ellipsis|overflow:hidden/, "konu kesilmez");
});

test("yalnız Video: ortak studyo-medya.js Görsel'de bu işlevi çağırmaz; satır içi stil ve HTML dizesi yok; ?v TR + EN", () => {
  assert.equal(MD.split("videoForm()").length, 3); assert.match(MD, /if\(MOD==='video'&&form&&window\.MutationObserver\)videoForm\(\);/);
  assert.doesNotMatch(kes(MD, "function videoForm()"), /\.style\b|innerHTML|insertAdjacentHTML/);
  for (const h of Object.values(HTML)) { assert.ok(h.includes("studyo-video.css?v=f65")); assert.ok(h.includes("studyo-medya.js?v=ap29")); }
  for (const p of ["gorsel.html", "en/visual.html"]) { const h = oku(p); assert.ok(h.includes("studyo-medya.js?v=ap29"), p); assert.ok(!h.includes("studyo-video.css"), p); }
});

test("bas 1.1: yüksek karşıtlıkta seçili kartın simgesi ve seçili Sektör bölmesi okunur (Highlight / HighlightText)", () => {
  const f = VC.slice(VC.lastIndexOf("@media (forced-colors:active)"));
  assert.ok(TS.slice(TS.lastIndexOf("@media (forced-colors:active)")).includes(":is(#oran-secim,#gorsel-secim) .cip-sira .cip>input:checked+label{border-bottom:3px solid Highlight;background:Canvas}"), "tas1: seçili 3 px Highlight çizgi");
  assert.match(f, /\.cip-sira:has\(\.cip:nth-of-type\(5\)\) \.cip input:checked\+label\{forced-color-adjust:none;border-color:Highlight;background:Highlight;color:HighlightText/);
});
