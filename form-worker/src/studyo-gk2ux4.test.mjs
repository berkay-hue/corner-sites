// node --test src/studyo-gk2ux4.test.mjs — 29.12 Görsel gk2ux4 (gk2ux YOL): koyu tam ekran, tek satır brif konusu, gelecek biçimi gösteren
// bekleme iskeleti, hak duvarında tek satıra inen form, 44 px önizleme düğmeleri. Hepsi yalnız Görsel'de; hak, fiyat ve KVKK metni aynı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const GC = oku("assets/studyo-gorsel.css"), MD = oku("assets/studyo-medya.js"), TR = oku("gorsel.html"), EN = oku("en/visual.html");
const temiz = GC.replace(/\/\*[\s\S]*?\*\//g, "");
const G = "body[data-studyo=gorsel]";

/* CSS'i [sorgu, seçici, gövde] listesine açar (tek düzey @media/@container) */
const KURAL = (() => {
  const l = [];
  (function gez(m, sorgu) {
    let i = 0;
    while (i < m.length) {
      const a = m.indexOf("{", i); if (a < 0) break;
      let n = 1, j = a + 1; for (; n && j < m.length; j++) { if (m[j] === "{") n++; else if (m[j] === "}") n--; }
      const s = m.slice(i, a).trim(), g = m.slice(a + 1, j - 1);
      if (s[0] === "@") gez(g, (sorgu ? sorgu + " " : "") + s); else l.push([sorgu, s.replace(/\s*\n\s*/g, ""), g.trim()]);
      i = j;
    }
  })(temiz, "");
  return l;
})();
const kurallar = (sorgu, parca) => KURAL.filter(([q, s]) => q === sorgu && s.includes(parca));
const DAR = "@media (max-width:1023px)", GENIS = "@media (min-width:1024px)";

test("8.1) tam ekran (tarayıcı ve pencere yedeği) koyu sahne belirteçlerini alır; forced-colors'ta Canvas", () => {
  const T = [G + " .kr-oyn-sar.kr-tam", G + " .kr-buyut-dlg", G + " .st-onizle .kr-sahne-k"].join(",");
  const k = KURAL.find(([q, s]) => q === "" && s === T);
  assert.ok(k, "ortak kural yok");
  for (const p of ["color-scheme:dark", "--ink:var(--sahne-ink)", "--surface:var(--sahne-yuzey)", "background:var(--sahne-bg)", "color:var(--sahne-ink)"]) assert.ok(k[2].includes(p), p);
  const f = KURAL.find(([q, s]) => q === "@media (forced-colors:active)" && s === T);
  assert.ok(f && f[2].includes("--sunken:Canvas"));
  assert.ok(KURAL.some(([q, s, g]) => q === "" && s === G + " .kr-oyn-sar.kr-tam," + G + " .kr-buyut-dlg" && g === "border-radius:0"));
});
test("8.2) tam ekranda kontrol satırı slaytın genişliğinde, 200 px'in altına inmez", () => {
  const [k] = kurallar("", ".kr-oyn-sar.kr-tam>.kr-kontrol");
  assert.equal(k[2], "width:min(100%,max(var(--s-px200),calc((100dvh - var(--s-px96)) * var(--kr-oran))))");
});
test("3.3) ≤768: brif konusu tek satır, üç nokta; ortak kabuğun sarma kuralını (id'li) geçer", () => {
  const [k] = kurallar("@media (max-width:768px)", ".st-brif-konu");
  assert.equal(k[1], G + " main#icerik .st-brif-konu");
  assert.equal(k[2], "overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
});

test("6.1) iskelet: kapak + 10 küçük slayt + kart sütunu, .isk ile; ekran okuyucuya metin yok (TR + EN)", () => {
  for (const h of [TR, EN]) {
    const m = h.match(/<div class="isk-izgara kare" aria-busy="true">(.*?)<\/div>/);
    assert.ok(m[1].startsWith('<span class="isk isk-kutu isk-kapak"></span><span class="isk-serit">'));
    assert.equal(m[1].match(/<span class="isk isk-kutu"><\/span>/g).length, 10);
    assert.equal(m[1].replace(/<[^>]+>/g, ""), "");
  }
});
test("6.1) küçük slayt sayısı seçimle aynı (5, 7, 10); tek görselde şerit yok", () => {
  const gizli = KURAL.filter(([q, s, g]) => q === "" && s.includes(".isk-serit") && g === "display:none").flatMap(([, s]) => s.split(",").length > 1 ? s.split(/,(?=body)/) : [s]);
  const gorunen = (sec) => {
    let n = 10;
    for (const s of gizli) {
      if (!s.includes(".isk-serit")) continue;
      const d = s.match(/:not\(:has\(#u-(\d+):checked\)\)/), e = s.match(/gorsel\]:has\(#u-(\d+):checked\)/);
      assert.ok(d || e, s);
      if (d ? +d[1] === sec : +e[1] !== sec) continue;
      const c = s.match(/nth-child\(n\+(\d+)\)/); n = Math.min(n, c ? +c[1] - 1 : 0);
    }
    return n;
  };
  assert.deepEqual([5, 7, 10, 1].map(gorunen), [5, 7, 10, 0]);
  for (const h of [TR, EN]) assert.deepEqual([...h.matchAll(/name="length" id="u-(\d+)" value="(\d+)"/g)].map((x) => x[1] + "=" + x[2]), ["1=1", "5=5", "7=7", "10=10"]);
});
test("6.1) kapak boyu sonuçtaki ilk slaytla aynı paydan; ≥1024 sütun ölçüsü sonuçla aynı", () => {
  assert.equal(kurallar("", "#d-yuk .isk-kapak")[0][2], "width:min(100%,calc(max(50svh,100svh - var(--s-px220)) * .8))");
  const g = kurallar(GENIS, "#d-yuk .isk-izgara.kare")[0][2];
  assert.ok(g.includes("--kr-pay:var(--gs-kr-pay)"));
  const sutun = /grid-template-columns:(clamp\([^;]*?minmax\(0,1fr\))/;
  assert.equal(g.match(sutun)[1], kurallar(GENIS, ".kr-izgara")[0][2].match(sutun)[1]);
  assert.ok(kurallar(GENIS, ".kr-cerceve")[0][2].includes("--kr-pay:var(--gs-kr-pay)"));
  assert.deepEqual(kurallar("@media (min-width:861px)", "#d-yuk").map((x) => x[2]), ["--kr-pay:var(--s-px400)", "width:min(100%,calc(min(100dvh - var(--kr-pay),var(--s-px900)) * .8))"]);
});

test("6.1 inceleme) ≥1024: küçük slaytlar sonuçtaki şeritle aynı yerde ve boyda (üstte kontrol satırının payı)", () => {
  const g = kurallar(GENIS, "#d-yuk .isk-serit").map((x) => x[2]);
  assert.equal(g.length, 2);
  for (const p of ["justify-content:flex-start", "gap:var(--s2)", "margin:calc(var(--dokunma) + var(--s4)) ", "overflow:hidden"]) assert.ok(g[0].includes(p), p);
  assert.ok(g[1].startsWith("flex:none;height:var(--s-px84);aspect-ratio:9/16"));
  const KR = oku("assets/studyo-kurgu.css");
  assert.match(KR, /\n\.kr-serit\{--kr-oran:\.5625;display:flex;gap:var\(--s2\);/);
  assert.match(KR, /\n\.kr-kare\{[^}]*height:var\(--s-px84\);aspect-ratio:var\(--kr-oran\)/);
});

test("8.1) hata ve duvar başlığı kaydırılınca simge üst çubuğun altında kalmaz", () => {
  assert.match(kurallar("", "#hata-baslik")[0][1], /:is\(#hata-baslik,#duvar-baslik\)$/);
  assert.match(kurallar("", "#hata-baslik")[0][2], /^scroll-margin-top:calc\(/);
});
test("9.2) ≥1024: duvar varken bant yapışkan değil; duvar yokken kural yok", () => {
  const [k, ...baska] = kurallar(GENIS, "#form .st-gonder").filter((x) => x[2] === "position:static");
  assert.ok(k && !baska.length); assert.ok(k[1].includes("#d-duvar:not([hidden])") && k[1].includes(":not([data-kip=kompakt])"));
});
test("Ek) Önceki, Sonraki ve Tam ekran 44 px; ≥1024’te payı slayt boyundan düşülür", () => {
  const [k] = kurallar("", ".kr-kontrol>.kr-ikon-d");
  assert.ok(k[1].includes(".kr-sahne-ust>.kr-ikon-d")); assert.equal(k[2], "min-height:var(--dokunma)");
  assert.ok(KURAL.some(([q, s, g]) => q === GENIS && s === G && g.includes("+ 2 * var(--s3) + ")));
});

test("9.1) form <1024'te duvarda ve duvar iskeletinde gizli; satır yoksa (JS çalışmazsa) ya da açılınca görünür", () => {
  const k = KURAL.filter(([, s, g]) => /#form(,|$)/.test(s) && g === "display:none");
  assert.equal(k.length, 1); assert.equal(k[0][0], DAR);
  for (const s of k[0][1].split(/,(?=html|body)/)) for (const p of [":has(>.gk-konu-satir)", ":not([data-form-acik])", ":not([data-kip=kompakt])"]) assert.ok(s.includes(p), s + " " + p);
  assert.deepEqual(kurallar("", ".gk-konu-satir").map((x) => x[2]), ["display:none"]);
  assert.match(kurallar(DAR, ".gk-konu-ac")[0][2], /min-height:var\(--dokunma\)/);
});

/* formKatla'yı küçük DOM'da çalıştır */
function kur(dil, deger) {
  const i = MD.indexOf("function formKatla(){"), j = MD.indexOf("\n}\n", i);
  assert.ok(i > 0 && j > i);
  const gozcu = []; const D = { activeElement: null };
  const oge = () => ({ a: {}, d: {}, c: [], setAttribute(k, v) { this.a[k] = v; }, appendChild(x) { this.c.push(x); }, addEventListener(t, f) { this.d[t] = f; }, focus() { D.activeElement = this; } });
  const iz = Object.assign(oge(), { ek: [], classList: { contains: (x) => x === "st-izgara" }, hasAttribute(k) { return k in this.a; }, toggleAttribute(k) { if (k in this.a) delete this.a[k]; else this.a[k] = ""; }, removeAttribute(k) { delete this.a[k]; }, insertBefore(x, o) { this.ek.push([x, o]); } });
  const form = { parentNode: iz }, du = { hidden: true }, ko = Object.assign(oge(), { value: deger }), sy = {};
  class MO { constructor(f) { this.f = f; } observe(o) { gozcu.push([o, this.f]); } }
  vm.runInNewContext(MD.slice(i, j + 2) + "\nformKatla();", { form, $: (s) => ({ "#d-duvar": du, "#konu": ko, "#konu-sayac": sy })[s], window: { MutationObserver: MO }, MutationObserver: MO, document: D, T: (t, e) => (dil === "en" ? e : t), el: (t, c) => Object.assign(oge(), { t, className: c }) });
  const tetik = (o) => gozcu.filter((x) => x[0] === o).forEach((x) => x[1]());
  const [satir, once] = iz.ek[0]; assert.equal(once, form);
  return { iz, du, ko, D, me: satir.c[0], dg: satir.c[1], duvar(h) { du.hidden = h; tetik(du); }, sayac() { tetik(sy); } };
}
test("9.1) satır konuyu söyler, düğme formu açar kapar (TR + EN)", () => {
  const x = kur("tr", " Sepet  terkini\nazalt "); x.duvar(false);
  assert.equal(x.me.textContent, "Konun duruyor: Sepet terkini azalt");
  assert.equal(x.dg.type, "button"); assert.equal(x.dg.a["aria-controls"], "form");
  assert.deepEqual([x.dg.textContent, x.dg.a["aria-expanded"]], ["Formu göster", "false"]);
  x.dg.d.click(); assert.ok(x.iz.hasAttribute("data-form-acik")); assert.deepEqual([x.dg.textContent, x.dg.a["aria-expanded"]], ["Formu gizle", "true"]);
  x.dg.d.click(); assert.ok(!x.iz.hasAttribute("data-form-acik"));
  const e = kur("en", ""); e.duvar(false);
  assert.deepEqual([e.me.textContent, e.dg.textContent], ["Your topic form is right here.", "Show form"]);
  const f = kur("en", "Cart recovery"); f.duvar(false); assert.equal(f.me.textContent, "Your topic: Cart recovery");
});
test("9.1 inceleme) düğme formun neden kilitli olduğunu duvar başlığıyla söyler (TR + EN)", () => {
  assert.equal(kur("tr", "Konu").dg.a["aria-describedby"], "duvar-baslik");
  for (const h of [TR, EN]) assert.equal(h.split('id="duvar-baslik"').length, 2);
});
test("9.1 inceleme) konu programla yazılınca (input olayı yok) satır sayaçla birlikte yenilenir", () => {
  const x = kur("tr", "Eski"); x.duvar(false); x.ko.value = "Yeni konu"; x.sayac();
  assert.equal(x.me.textContent, "Konun duruyor: Yeni konu");
  for (const h of [TR, EN]) assert.equal(h.split('id="konu-sayac"').length, 2);
});
test("9.1 inceleme) odak konuya dönmeden form açılır: goster(), hidden'ı değiştirdiği turda formDuvar()'ı çağırır (gözlemci sonra çalışır)", () => {
  const K = oku("assets/studyo-kabuk.js"), i = K.indexOf("\nfunction goster("), g = K.slice(i, K.indexOf("\n}\n", i));
  const h = g.indexOf("e.hidden=g!==v"), f = g.indexOf("formDuvar();");
  assert.ok(i > 0 && h > 0 && f > h); assert.ok(!/setTimeout|requestAnimationFrame|await|\.then\(/.test(g.slice(h, f)));
  assert.match(K.slice(K.indexOf("\nfunction formDuvar("), K.indexOf("\nfunction formDuvar(") + 1500), /removeAttribute\('inert'\)/);
});
test("9.1) duvar kalkınca açık durumu sıfırlanır, konu durur, odak satırdaysa konuya geçer", () => {
  const x = kur("tr", "Konu"); x.duvar(false); x.dg.d.click(); x.dg.focus(); x.duvar(true);
  assert.ok(!x.iz.hasAttribute("data-form-acik")); assert.equal(x.D.activeElement, x.ko); assert.equal(x.ko.value, "Konu");
  const y = kur("tr", "Konu"), baska = {}; y.duvar(false); y.D.activeElement = baska; y.duvar(true); assert.equal(y.D.activeElement, baska);
});
test("9.1) katlama yalnız Görsel'de kurulur (BIC dalı); medya uç birimi değişmedi", () => {
  const i = MD.indexOf("\nif(BIC){"); assert.ok(MD.slice(i, MD.indexOf("\n}\n", i)).includes("formKatla();"));
  assert.equal(MD.split("formKatla();").length, 2);
});

test("?v: studyo-gorsel.css f35 (Görsel), studyo-medya.js ap27 (Görsel + Video), TR + EN", () => {
  for (const h of [TR, EN]) assert.equal(h.split("studyo-gorsel.css?v=f35").length, 2);
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) { const h = oku(p); assert.equal(h.split("studyo-medya.js?v=ap27").length, 2, p); assert.ok(!/studyo-medya\.js\?v=ap2[56]|studyo-gorsel\.css\?v=f3[34]/.test(h), p); }
});
