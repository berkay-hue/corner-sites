// node --test src/smc-kutuphane-ktux11b.test.mjs — Kütüphane ktux11b (28.12): Seç kipine geçiş/çıkış 4x CPU'da 120 kartla < 100 ms.
// Yalnız istemci (varlik-sayfa.js f43, varlik.css f36 + VCSS eşi aivideo-klip-arayuz.js f35; kutuphane.html / en/library.html / ai-video
// TR+EN yalnız ?v). Sunucu, varlik.js, varlik-kit.js, varlik-cop.js değişmez; hak/kota/ödeme/yasal metinler ve dizeler aynı.
// 1 kip tek kök sınıfla: onay kutusu kartla kurulur, ⋯ satırı DOM'da; görünürlük C'de visibility (display değişimi yok → yerleşim yok)
// 2 el imleci ::before katmanında (kalıtılan imleç alt ağacı yeniden hesaplatmaz) · 3 :has(#vk-secbar) yerine scroll-margin (kök stili değişmez)
// 4 kartSec / kucukErisim yalnız değişen özniteliği yazar · 5 Seç çubuğu boşta bir kez yerleştirilir (ilk Seç gecikmesi)
// 6 ≥561 + farede Seç kipinde etiketler ck-gizli "Etiketler: …" ile okunur (ktux11 yan etkisi) · 7 değişmeyenler + ?v
// İnceleme (B1–B3): çubuk her liste değişiminden sonra ve Seç'e yaklaşınca ısıtılır; çubuk sınıfla açılır ve metinleri yalnız değişince
// yazılır (kabuk :has kuralları kökü yeniden eşletmez); div küçük resim tıklanmaz (kipe bağlı imleç yok); ad katmanın üstünde (title)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js"), CSS_HAM = oku("assets/varlik.css");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = CSS_HAM.replace(/\/\*[\s\S]*?\*\//g, "");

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
/* CSS kuralları: düz liste (medya içindekiler dahil) — [seçici, gövde] */
function kurallar(css) {
  const r = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  for (const m of css.matchAll(re)) r.push([m[1].trim().replace(/^@media[^{]*$/, ""), m[2]]);
  return r;
}
const KURAL = kurallar(CSS);

/* ---------- 1 kip tek kök sınıfla ---------- */
test("1 C: Seç kipine bağlı her kural yalnız görünürlük/imleç değiştirir — display, boyut, konum yok (ızgara yeniden yerleşmez)", () => {
  const sec = KURAL.filter(([s]) => s.includes("vk-izgara--sec"));
  assert.ok(sec.length >= 5, "kip kuralları");
  for (const [s, g] of sec) {
    for (const ozellik of g.split(";").map((x) => x.split(":")[0].trim()).filter(Boolean)) {
      assert.ok(["visibility", "cursor", "scroll-margin-bottom"].includes(ozellik), s + " → " + ozellik + " (yerleşim değiştiren özellik yok)");
    }
  }
  assert.ok(CSS.includes(".vk-izgara--sec .vk-sec{visibility:visible}"));
  assert.match(CSS, /\n\.vk-sec\{position:absolute;[^}]*visibility:hidden\}/, "onay kutusu kip dışında görünmez (sekmez, okunmaz, tıklanmaz)");
  assert.ok(!CSS.includes(":not(.vk-izgara--sec) .vk-sec"), "eski display:none kuralı kalktı");
  assert.ok(CSS.includes(".vk-izgara--sec .vk-kart-alt{visibility:hidden}"), "⋯ satırı yerinde, görünmez");
  assert.ok(CSS.includes(".vk-izgara--sec .vk-kit-rozet{visibility:hidden}"), "Marka kiti rozeti onay kutusunun altında kalmaz");
  assert.ok(CSS.includes("#vk-kok .vk-sec>input:checked+.vk-sec__rozet>.ikon{visibility:inherit}"), "✓ kip dışında görünmez (visible değil inherit)");
  assert.ok(!/\.vk-izgara--sec \.vk-kart\{cursor/.test(CSS), "kalıtılan imleç karta yazılmaz");
});

test("1 J: kart onay kutusunu kendisi kurar (kk, kr, cs, g, alt); kartSec düğüm eklemez/çıkarmaz; li.vkAlt yok", () => {
  const k = kes(KOD, "function kart(");
  assert.ok(k.includes("var cs=el('span','vk-sec');") && k.includes("ekle(li,kk,kr,cs,g,alt);"));
  assert.ok(k.includes("cb.checked=S.secKip&&S.secili.has(id);"), "kip dışında işaretsiz");
  assert.ok(k.indexOf("if(suren){ekle(li,kk,g);return li}") < k.indexOf("var cs=el('span','vk-sec');"), "süren yüklemenin kartında onay kutusu yok (ktux6)");
  const f = kes(KOD, "function kartSec(");
  for (const yasak of ["insertBefore", "appendChild", ".remove()", "el(", "vkAlt"]) assert.ok(!f.includes(yasak), "kartSec: " + yasak);
  assert.ok(!KOD.includes("vkAlt"), "saklı ⋯ satırı (li.vkAlt) kalmadı");
  const s = kes(KOD, "function secKipAyarla(");
  assert.ok(s.includes("izgara.classList.toggle('vk-izgara--sec',S.secKip);") && !/\bciz\(\)/.test(s));
  /* kartlar sınıftan önce: dar ekranda tabindex yazımının zorladığı stil hesabı boş geçer, asıl hesap karede bir kez */
  assert.ok(s.indexOf("kartSec(c,S.secKip);") < s.indexOf("izgara.classList.toggle('vk-izgara--sec',S.secKip);"));
});

/* ---------- 4 yalnız değişen öznitelik ---------- */
function oge(ad, ozn = {}) {
  const o = { ad, ozn: { ...ozn }, sinif: new Set(), cocuk: [], yaz: 0, checked: false,
    classList: { contains: (k) => o.sinif.has(k), toggle(k, on) { o.yaz++; if (on) o.sinif.add(k); else o.sinif.delete(k); } },
    getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, hasAttribute(k) { return k in o.ozn; },
    setAttribute(k, v) { o.yaz++; o.ozn[k] = String(v); }, removeAttribute(k) { o.yaz++; delete o.ozn[k]; } };
  let c = false; Object.defineProperty(o, "checked", { get: () => c, set(v) { o.yaz++; c = v; } });
  return o;
}
function secKur({ dar = false, secili = [] } = {}) {
  const li = oge("li", { "data-id": "7" }), cb = oge("input", { "data-vk": "sec" }), kk = oge("button"), et = oge("ul");
  kk.sinif.add("vk-kucuk"); et.sinif.add("vk-etiketler");
  const $ = (s) => (s === '[data-vk="sec"]' ? cb : s === "button.vk-kucuk" ? kk : s === ".vk-etiketler" ? et : null);
  const ctx = vm.createContext({ S: { secili: new Set(secili) }, $, str: String, dar: () => dar });
  vm.runInContext(kes(KOD, "function kucukErisim(") + kes(KOD, "function kartSec(") + ";this.f=kartSec;this.k=kucukErisim", ctx);
  const toplam = () => li.yaz + cb.yaz + kk.yaz + et.yaz;
  return { ctx, li, cb, kk, et, toplam };
}
test("4 kartSec: kipe girişte genişte (küçük resim zaten sekme dışı) seçilmemiş kartta yalnız etiket listesi yazılır; aynı kip ikinci kez yazmaz", () => {
  const t = secKur();
  t.ctx.k(t.kk); assert.deepEqual(t.kk.ozn, { tabindex: "-1", "aria-hidden": "true" }, "genişte ilk kurulum");
  const y0 = t.toplam();
  t.ctx.f(t.li, true);
  assert.equal(t.toplam() - y0, 1, "yalnız ul aria-hidden"); assert.equal(t.et.ozn["aria-hidden"], "true");
  const y1 = t.toplam(); t.ctx.f(t.li, true); assert.equal(t.toplam(), y1, "aynı durumda DOM yazımı yok");
  t.ctx.f(t.li, false); assert.ok(!("aria-hidden" in t.et.ozn)); assert.deepEqual(t.kk.ozn, { tabindex: "-1", "aria-hidden": "true" }, "genişte kip kapanınca da sekme dışı");
  const y2 = t.toplam(); t.ctx.f(t.li, false); assert.equal(t.toplam(), y2);
});
test("4 kartSec: dar ekranda küçük resim kipte sekme dışı + aria-hidden, kapanınca yeniden erişilir; seçili kart işaretli + sınıflı", () => {
  const t = secKur({ dar: true, secili: ["7"] });
  t.ctx.k(t.kk); assert.deepEqual(t.kk.ozn, {}, "dar ekranda küçük resim önizleme düğmesi");
  t.ctx.f(t.li, true);
  assert.deepEqual(t.kk.ozn, { tabindex: "-1", "aria-hidden": "true" }); assert.equal(t.cb.checked, true); assert.ok(t.li.sinif.has("vk-kart--secili"));
  t.ctx.f(t.li, false);
  assert.deepEqual(t.kk.ozn, {}); assert.equal(t.cb.checked, false); assert.ok(!t.li.sinif.has("vk-kart--secili"));
  /* süren / iskelet kartta hiçbir şey */
  const s = secKur(); s.li.sinif.add("vk-kart--suren"); const y = s.toplam(); s.ctx.f(s.li, true); assert.equal(s.toplam(), y);
  /* eşik değişiminde forEach dizini "gizle" sayılmaz */
  assert.ok(KOD.includes("('button.vk-kucuk',izgara).forEach(function(b){kucukErisim(b)})"));
});

/* ---------- 2 el imleci ---------- */
test("2 C: Seç kipinde el imleci kartı örten görünmez ::before katmanında; ilk çocuk (konumlu küçük resim ve onay kutusu üstte), z-index yok", () => {
  assert.ok(CSS.includes('.vk-kart::before{content:"";position:absolute;inset:0;border-radius:inherit;cursor:pointer;visibility:hidden}'));
  assert.ok(CSS.includes(".vk-izgara--sec .vk-kart:not(.vk-kart--suren,.vk-kart--iskelet)::before{visibility:visible}"), "süren/iskelet kartta katman yok");
  /* inceleme (B2): PDF/yarım küçük resmi (div) tıklanmaz — imleç ve tıklama altındaki katmana; kipe bağlı imleç kuralı yok */
  assert.ok(CSS.includes("div.vk-kucuk{pointer-events:none}") && !CSS.includes("div.vk-kucuk{cursor:pointer}"), "PDF/yarım küçük resmi katmanın elini alır");
  /* inceleme (B3): ad katmanın üstünde (title ipucu kipte de görünür), kipte el imleci yalnız adda */
  assert.ok(CSS.includes(".vk-kart .vk-ad{position:relative}") && CSS.includes(".vk-izgara--sec .vk-kart:not(.vk-kart--suren) .vk-ad{cursor:pointer}"));
  assert.ok(KOD.includes("el('p','vk-ad',ad,{title:ad})"), "tam ad title'da (ktux7)");
  assert.ok(!/\.vk-kart::after/.test(CSS) && !/\.vk-sec\{[^}]*z-index/.test(CSS), "::after + z-index yok (tree sırası yeter)");
  assert.match(CSS, /\n\.vk-kucuk\{position:relative;/, "küçük resim konumlu: katmanın üstünde, tıklaması önizleme/seçim");
  /* ızgara tıklaması kipte kartın kendisinden seçer (katmana düşen tıklamanın hedefi li) */
  assert.ok(KOD.includes("var li=e.target.closest('.vk-kart');if(!li)return;\n    if(S.secKip){"));
});

/* ---------- 3 scroll-margin ---------- */
test("3 C: ≥861 odak çubuğun altında kalmaz — html:has(#vk-secbar…) yok; onay kutusu ve kipteki 'Daha fazla göster' scroll-margin (f14 toplamı)", () => {
  assert.ok(!CSS.includes(":has(#vk-secbar"), "kökün stili Seç geçişinde değişmez");
  const m = CSS.match(/@media \(min-width:861px\)\{([\s\S]*?)\n\}/)[1];
  assert.ok(m.includes(".vk-sec>input,.vk-izgara--sec~#vk-daha{scroll-margin-bottom:calc(var(--kontrol-k) + var(--s3) * 2 + var(--s2) + var(--ck-toast-pay,0px))}"));
  assert.ok(m.includes("html.ckb-acik:not(.pn-cekmece) :is(.vk-sec>input,.vk-izgara--sec~#vk-daha){scroll-margin-bottom:calc(var(--kontrol-k) + var(--s3) * 2 + var(--s2) * 2 + var(--ck-toast-pay,0px))}"));
  /* html'in kendi payı (studyo.css) --cerez-h + --s2: toplam = f14 değerleri */
  assert.ok(oku("assets/studyo.css").includes("scroll-padding-bottom:calc(var(--cerez-h,0px) + var(--s2))"));
  assert.ok(KOD.includes("ekle(ana,bas,kotaYon,kitAc,arac,izgara,bos,bosCop,dahaB,sonP,secBar);"), "#vk-daha ızgaranın kardeşi (~ seçicisi)");
  assert.ok(!KOD.includes("documentElement.classList.toggle"), "kök sınıf da yazılmaz");
});

/* ---------- 5 Seç çubuğu ısıtma ---------- */
/* sahte classList (sınıf kümesi + iz) */
function sinifListe(iz, ilk = []) {
  const k = new Set(ilk);
  return { k, contains: (x) => k.has(x), add: (...a) => { a.forEach((x) => k.add(x)); iz.push("+" + a.join("+")); }, remove: (...a) => { a.forEach((x) => k.delete(x)); iz.push("-" + a.join("-")); },
    toggle: (x, f) => { const v = f === undefined ? !k.has(x) : !!f; if (v) k.add(x); else k.delete(x); iz.push((v ? "+" : "-") + x); return v; } };
}
test("5 J: Seç çubuğu görünmeden yerleştirilir (her liste değişiminden sonra boşta + Seç'e yaklaşınca); kipte ya da açıkken dokunulmaz; aynı görevde geri kapanır", () => {
  const sonra = kes(KOD, "function izgaraSonra(");
  assert.ok(sonra.includes("barIsitPlanla();"), "inceleme (B1): her liste değişiminden sonra (ilk çizimle sınırlı değil)");
  assert.ok(kes(KOD, "function ogeDegistir(").includes("barIsitPlanla();"), "tek kart değişince de");
  assert.ok(!KOD.includes("barIsindi"), "yalnız ilk çizim bayrağı kalktı");
  assert.ok(KOD.includes("['pointerenter','pointerdown','focus'].forEach(function(t){secKipB.addEventListener(t,barIsit);digerSec.addEventListener(t,barIsit)});"), "Seç düğmesine yaklaşınca");
  const iz = [];
  const secBar = { classList: sinifListe(iz) };
  Object.defineProperty(secBar, "offsetHeight", { get: () => { iz.push("olc:" + [...secBar.classList.k].sort().join(",")); return 60; } });
  const S = { secKip: false, ogeler: [{ id: 1 }] };
  const bekleyen = [];
  const ctx = vm.createContext({ S, secBar, window: { requestIdleCallback: (f) => bekleyen.push(f) } });
  vm.runInContext("var barIsinBekle=false;" + kes(KOD, "function barIsit(") + kes(KOD, "function barIsitPlanla(") + ";this.f=barIsit;this.p=barIsitPlanla", ctx);
  ctx.f();
  assert.deepEqual(iz, ["+vk-secbar--acik+vk-secbar--isin", "olc:vk-secbar--acik,vk-secbar--isin", "-vk-secbar--acik-vk-secbar--isin"]); assert.equal(secBar.classList.k.size, 0, "geri kapalı");
  S.secKip = true; iz.length = 0; ctx.f(); assert.deepEqual(iz, [], "kipte dokunulmaz");
  S.secKip = false; secBar.classList.k.add("vk-secbar--acik"); ctx.f(); assert.deepEqual(iz, [], "açık çubuğa dokunulmaz");
  secBar.classList.k.clear();
  /* planla: boşta bir kez (üst üste çağrı tek iş), boş listede ve kipte yok */
  ctx.p(); ctx.p(); assert.equal(bekleyen.length, 1); bekleyen.shift()(); assert.equal(iz.filter((x) => x.startsWith("olc:")).length, 1);
  ctx.p(); assert.equal(bekleyen.length, 1, "iş bitince yeniden planlanır"); bekleyen.shift()();
  S.ogeler = []; ctx.p(); S.ogeler = [{ id: 1 }]; S.secKip = true; ctx.p(); assert.equal(bekleyen.length, 0);
  assert.ok(CSS.includes(".vk-secbar--isin{visibility:hidden}"));
});

test("5b J+C (inceleme B1/B2): çubuk hidden özniteliğiyle değil sınıfla açılır; çubuk metinleri yalnız değişince yazılır (kabuk :has kuralları kökü yeniden eşletmez)", () => {
  assert.ok(CSS.includes(".vk-secbar:not(.vk-secbar--acik){display:none}"));
  assert.ok(!/secBar\.hidden/.test(KOD), "secBar.hidden yok");
  assert.ok(KOD.includes("var secBar=el('div','vk-secbar',null,{id:'vk-secbar',role:'group','aria-label':L('Seçilen dosyalar','Selected files')});\n"));
  const g = kes(KOD, "function seciliGuncelle(");
  assert.ok(g.includes("secBar.classList.toggle('vk-secbar--acik',S.secKip);"));
  for (const x of ["if(secSayi.textContent!==m)secSayi.textContent=m;", "if(tumB.textContent!==m)tumB.textContent=m;", "if(secTumOge.textContent!==m)secTumOge.textContent=m;",
    "if(topluUzun.textContent!==tm)topluUzun.textContent=tm;", "if(topluKisa.textContent!==String(n))topluKisa.textContent=String(n);"]) assert.ok(g.includes(x), x);
  assert.ok(kes(KOD, "function digerEsle(").includes("if(digerCopRozet.textContent!==copRozet.textContent)digerCopRozet.textContent=copRozet.textContent;"));
  /* aynı metin yeniden yazılmaz (düğüm değişmez) */
  const iz = [];
  const o = (ad) => { let t = ""; return { ad, hidden: false, ozn: {}, get textContent() { return t; }, set textContent(v) { iz.push(ad); t = v; }, setAttribute(k, v) { this.ozn[k] = String(v); }, getAttribute(k) { return k in this.ozn ? this.ozn[k] : null; }, removeAttribute(k) { delete this.ozn[k]; }, contains: () => false, focus() {} }; };
  const g3 = [{ id: "1" }, { id: "2" }];
  const ctx = vm.createContext({ L: (tr, en) => tr, d: { activeElement: null }, S: { secili: new Set(), secKip: true, ogeler: g3, sonraki: null }, str: (x) => (x == null ? "" : String(x)),
    gorunen: () => g3, kalir: () => true, secilir: () => true, copVar: () => true, digerEsle() {},
    secSayi: o("secSayi"), tumB: o("tumB"), secTumOge: o("secTumOge"), secTumLi: o("secTumLi"), secTemizLi: o("secTemizLi"), secDigerA: o("secDigerA"), secDigerB: o("secDigerB"), secDigerP: { ...o("secDigerP"), hidden: true },
    secVaz: o("secVaz"), topluUzun: o("topluUzun"), topluKisa: o("topluKisa"), topluSil: o("topluSil"), secBar: { classList: sinifListe([]) }, secKipB: o("secKipB") });
  vm.runInContext(kes(KOD, "function tumMetin(") + "var topluMesgul=false;" + kes(KOD, "function seciliGuncelle(") + ";this.f=seciliGuncelle", ctx);
  ctx.f(); assert.deepEqual(iz.sort(), ["secSayi", "secTumOge", "topluKisa", "topluUzun", "tumB"]);
  iz.length = 0; ctx.f(); assert.deepEqual(iz, [], "ikinci çağrıda metin değişmez, yazım yok");
  ctx.S.secili.add("1"); ctx.f(); assert.deepEqual(iz.sort(), ["secSayi", "topluKisa", "topluUzun"]);
});

test("5 J: kip dışında odak dönüşü gizli onay kutusuna gitmez (Daha fazla / son kart)", () => {
  const s = kes(KOD, "function izgaraSonra(");
  assert.ok(!KOD.includes("$('[data-vk=\"sec\"]',k)||") && !KOD.includes("||$('[data-vk=\"sec\"]',kartlar[n-1])"));
  assert.ok(KOD.includes("var k=ek>0?kartlar[n0]:null,h=k&&(birincil(k)||(!S.secKip&&$('.vk-menu',k)));"));
  assert.ok(KOD.includes("if(!h&&dahaB.hidden&&n)h=birincil(kartlar[n-1])||(!S.secKip&&$('.vk-menu',kartlar[n-1]));"));
  assert.ok(kes(KOD, "function birincil(").startsWith("function birincil(k){if(S.secKip)return $('[data-vk=\"sec\"]',k);"), "kipte birincil onay kutusu");
  void s;
});

/* ---------- 6 etiketler kipte okunur ---------- */
test("6 C: ≥561 ve farede etiket kısa özeti hep yerleşir (görünen parçaları yok), kip dışında gizli (düğmelerle çift okunmaz), kipte ck-gizli metni okunur", () => {
  const i = CSS.indexOf("@media (min-width:561px) and (pointer:fine),(min-width:561px) and (pointer:none){");
  assert.ok(i > 0, "dokunmatik/≤560 bloğunun tam tersi");
  const b = CSS.slice(i, CSS.indexOf("\n}", i));
  /* inceleme (B2): görünürlük yalnız ck-gizli metinde değişir (özetin gizli parçaları geçişte yeniden hesaplanmaz) */
  for (const s of [".vk-etiket-kisa{display:contents}", ".vk-etiket-kisa>:not(.ck-gizli){display:none}", ".vk-etiket-kisa>.ck-gizli{visibility:hidden}", ".vk-izgara--sec .vk-etiket-kisa>.ck-gizli{visibility:visible}"]) assert.ok(b.includes(s), s);
  /* dokunmatik/≤560 özeti aynen (hep görünür) */
  const d = CSS.match(/@media \(pointer:coarse\),\(max-width:560px\)\{[\s\S]*?\n\}/)[0];
  assert.ok(d.includes(".vk-etiketler{display:none}") && d.includes(".vk-etiket-kisa{display:flex}"));
  /* J: metin var olan dize ("Etiketler" + veri), kipte düğme listesi aria-hidden */
  assert.ok(KOD.includes("el('span','ck-gizli',L('Etiketler','Tags')+': '+etl.join(', '))"));
  assert.ok(kes(KOD, "function kartSec(").includes("if(et){if(ac){if(et.getAttribute('aria-hidden')!=='true')et.setAttribute('aria-hidden','true')}"));
});

/* ---------- 7 değişmeyenler + ?v ---------- */
test("7 değişmeyen: dokunulan işlevlerde yeni dize, innerHTML, satır içi stil, hak/kilit/viral yok; kit dosyası ve sunucu aynı", () => {
  const govde = ["function kartSec(", "function kucukErisim(", "function barIsit(", "function izgaraSonra(", "function yayinKaldir(", "function secKipAyarla("].map((b) => kes(KOD, b)).join("\n");
  for (const yasak of ["L(", "innerHTML", ".style", "kilitliMi", "viral", "fiyat"]) assert.ok(!govde.includes(yasak), yasak);
  assert.ok(!/\.style\b/.test(KOD), "J'de satır içi stil yok");
  assert.ok(oku("kutuphane.html").includes('<script src="/assets/varlik-kit.js?v=f10" defer></script>'), "varlik-kit.js değişmez");
  assert.ok(oku("kutuphane.html").includes('/assets/varlik-cop.js?v=f10"') && oku("kutuphane.html").includes('/assets/varlik.js?v=f2"'));
});

test("7 ?v: varlik-sayfa.js f47 + varlik.css f38 (kutuphane TR/EN), aivideo-klip-arayuz.js f37 + VCSS f38 (ai-video TR/EN); başlık notları; eski sürüm yok", () => {
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f58 ") && SAYFA.slice(0, 2900).includes("f44 (ktux11b inceleme") && SAYFA.slice(0, 3400).includes("f43 (ktux11b"));
  assert.ok(CSS_HAM.startsWith("/* varlik.css?v=f51 ") && CSS_HAM.slice(0, 1900).includes("f37 (ktux11b inceleme") && CSS_HAM.slice(0, 2600).includes("f36 (ktux11b"));
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f51">') && h.includes('<script src="/assets/varlik-sayfa.js?v=f58" defer></script>'), p);
    for (const e of ["varlik.css?v=f36", "varlik.css?v=f35", "varlik-sayfa.js?v=f45", "varlik-sayfa.js?v=f44", "varlik-sayfa.js?v=f43", "varlik-sayfa.js?v=f42", "varlik-sayfa.js?v=f41"]) assert.ok(!h.includes(e), p + " " + e);
  }
  const klip = oku("assets/aivideo-klip-arayuz.js");
  assert.ok(klip.includes("VCSS = '/assets/varlik.css?v=f51'") && klip.includes("?v=f36: VCSS varlik.css f37'ye eş (ktux11b inceleme") && !klip.includes("VCSS = '/assets/varlik.css?v=f36'"));
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f51" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f35") && !h.includes("aivideo-klip-arayuz.js?v=f34"), p);
  }
});
