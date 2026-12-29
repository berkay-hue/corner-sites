// node --test src/smc-kutuphane-kt2ux6.test.mjs — Kütüphane kt2ux6 (29.12): küçük resim hızı ve yeniden deneme, liste sonuna atlama.
// Yalnız istemci (varlik-sayfa.js f54, varlik.css f45). 1 HI-4a tek kare · 2 HI-6 yeniden deneme + online · 3 UX-7 atlama · 4 ızgara/CSS · ?v
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KOD = oku("assets/varlik-sayfa.js").replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");
const KIT = oku("../../kit/panel/bilesenler.css");
const parca = (bas, son) => { const i = KOD.indexOf(bas), j = KOD.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return KOD.slice(i, j); };
const mikro = async () => { for (let i = 0; i < 4; i++) await null; };

/* küçük resim bloğu: sahte kare, saat ve gözcü */
function sahne({ gizli = false } = {}) {
  const t = { istek: [], kare: [], zaman: new Map(), gozle: [], olay: {}, no: 0, yaz: 0, yanit: () => Promise.resolve("blob:x") };
  const d = { hidden: gizli, addEventListener: (a, f) => { t.olay[a] = f; } };
  const ctx = vm.createContext({ Map, TypeError, d, window: { addEventListener: (a, f) => { t.olay[a] = f; } }, V: { blobUrl: (id, k) => { assert.equal(k, true); t.istek.push(id); return t.yanit(id); } },
    kucukKoru() {}, gozcu: { observe: (i) => t.gozle.push(i) },
    requestAnimationFrame: (f) => { t.kare.push({ f, no: ++t.no }); return t.no; }, cancelAnimationFrame: (n) => { t.kare = t.kare.filter((k) => k.no !== n); },
    setTimeout: (f, ms) => { t.zaman.set(++t.no, { f, ms }); return t.no; }, clearTimeout: (z) => t.zaman.delete(z) });
  vm.runInContext(parca("var KUCUK_SINIR=", "var gidNo=0;") + ";this.yukle=resimYukle;this.ele=kucukEle;this.eksik=kucukEksik;this.gozleF=kucukGozle", ctx);
  t.d = d; t.ctx = ctx;
  t.img = (id) => { const s = new Set(); let u = ""; return { isConnected: true, sinif: s, getAttribute: () => id, parentNode: { classList: { add: (x) => s.add(x) } }, get src() { return u; }, set src(x) { t.yaz++; u = x; } }; };
  t.kareCal = () => { const l = t.kare; t.kare = []; l.forEach((k) => k.f()); };
  t.saat = () => { const [[z, x]] = [...t.zaman]; t.zaman.delete(z); x.f(); return x.ms; };
  t.gor = async () => { const l = t.gozle; t.gozle = []; l.forEach((i) => ctx.yukle(i)); await mikro(); };
  return t;
}
const durum = () => Promise.reject(new Error("durum"));
const ag = () => Promise.reject(new TypeError("Failed to fetch"));

test("1 HI-4a: gelen küçük resimler tek karede yazılır (src + vk-kucuk--resim); kareye kadar hiç yazım yok", async () => {
  const t = sahne(), l = ["1", "2", "3"].map(t.img); l.forEach((i) => t.ctx.yukle(i)); await mikro();
  assert.equal(t.yaz, 0); assert.equal(t.kare.length, 1, "üç sonuç, tek kare");
  t.kareCal(); assert.equal(t.yaz, 3); assert.ok(l.every((i) => i.src === "blob:x" && i.sinif.has("vk-kucuk--resim")));
  t.ctx.yukle(t.img("4")); await mikro(); assert.equal(t.kare.length, 1, "sonraki parti yeni kare ister"); t.kareCal(); assert.equal(t.yaz, 4);
});

test("1 HI-4a: gizli sekmede doğrudan yazılır; kare beklerken gizlenirse kuyruk boşalır ve kare iptal olur", async () => {
  const g = sahne({ gizli: true }), a = g.img("1"); g.ctx.yukle(a); await mikro(); assert.equal(a.src, "blob:x"); assert.equal(g.kare.length, 0);
  const t = sahne(), b = t.img("1"); t.ctx.yukle(b); await mikro(); assert.equal(b.src, "");
  t.d.hidden = true; t.olay.visibilitychange(); assert.equal(b.src, "blob:x"); assert.equal(t.kare.length, 0); assert.equal(t.yaz, 1, "iki kez yazılmaz");
});

test("1 HI-4a: istek ya da kare beklerken sayfadan düşen kart yazılmaz", async () => {
  const t = sahne(), a = t.img("1"), b = t.img("2"); t.ctx.yukle(a); t.ctx.yukle(b); a.isConnected = false; await mikro();
  b.isConnected = false; t.kareCal(); assert.equal(t.yaz, 0);
});

test("2 HI-6: 500 sonra 200 — ilk yeniden deneme 5. saniyede gözleme alınır, resim gelir, kayıt silinir", async () => {
  const t = sahne(), a = t.img("1"); t.yanit = durum; t.ctx.yukle(a); await mikro();
  assert.equal(t.zaman.size, 1); t.yanit = () => Promise.resolve("blob:y"); assert.equal(t.saat(), 5000);
  assert.deepEqual(t.gozle, [a], "doğrudan istek değil: ekranda değilse görünür olunca"); await t.gor(); t.kareCal();
  assert.equal(a.src, "blob:y"); assert.equal(t.ctx.eksik.size, 0); assert.equal(t.zaman.size, 0);
});

test("2 HI-6: kalıcı hata (404/401) en çok 3 istek: 5 sn, 30 sn, sonra durur; online olay başına tek istek verir, zamanlayıcı kurmaz", async () => {
  const t = sahne(), a = t.img("1"); t.yanit = durum; t.ctx.yukle(a); await mikro();
  const s = []; while (t.zaman.size) { s.push(t.saat()); await t.gor(); }
  assert.deepEqual(s, [5000, 30000]); assert.equal(t.istek.length, 3);
  for (let i = 1; i <= 3; i++) { t.olay.online(); await t.gor(); assert.equal(t.istek.length, 3 + i); assert.equal(t.zaman.size, 0); }
  t.yanit = () => Promise.resolve("blob:s"); t.olay.online(); await t.gor(); t.kareCal(); assert.equal(a.src, "blob:s", "sunucu düzelince dolar"); assert.equal(t.ctx.eksik.size, 0);
});

test("2 HI-6: online — ağ hatasıyla boş kalan (hakkı bitmiş olsa da) hemen istenir; yoldaki istek ikilenmez", async () => {
  const t = sahne(), a = t.img("1"); t.yanit = ag; t.ctx.yukle(a); await mikro(); while (t.zaman.size) { t.saat(); await t.gor(); }
  assert.equal(t.istek.length, 3); t.yanit = () => Promise.resolve("blob:z"); t.olay.online(); await t.gor(); t.kareCal(); assert.equal(a.src, "blob:z");
  const y = sahne(), b = y.img("2"); y.yanit = ag; y.ctx.yukle(b); await mikro(); y.yanit = () => new Promise(() => {}); y.saat(); await y.gor();
  y.olay.online(); assert.equal(y.gozle.length, 0); assert.equal(y.istek.length, 2);
  const h = sahne(), c = h.img("3"); h.yanit = durum; h.ctx.yukle(c); await mikro(); h.olay.online(); assert.equal(h.zaman.size, 0, "bekleyen zamanlayıcı kalkar"); assert.deepEqual(h.gozle, [c]);
});

test("2 HI-6: zamanlayıcı sızmaz — düşen kart kucukEle'de, hepsi pagehide'da silinir; düşmüş kart hata alırsa zamanlayıcı kurulmaz", async () => {
  const t = sahne(), a = t.img("1"), b = t.img("2"); t.yanit = durum; t.ctx.yukle(a); t.ctx.yukle(b); await mikro(); assert.equal(t.zaman.size, 2);
  a.isConnected = false; t.ctx.ele(); assert.equal(t.zaman.size, 1); assert.equal(t.ctx.eksik.size, 1); t.ctx.ele(true); assert.equal(t.zaman.size, 0);
  const c = t.img("3"); t.ctx.yukle(c); c.isConnected = false; await mikro(); assert.equal(t.zaman.size, 0); assert.equal(t.ctx.eksik.size, 0);
  assert.ok(KOD.includes("kucukKoru();kucukEle();"), "ızgara çizimi"); assert.ok(KOD.includes("copListe.textContent='';kucukEle();"), "çöp çizimi");
  assert.ok(KOD.includes("window.addEventListener('pagehide',function(){kucukKuy=[];kucukEle(true);V.hepsiniBirak()});"));
  assert.equal(KOD.match(/kucukGozle\(img\)/g).length, 5, "tanım, yeniden deneme, online, kart, çöp satırı");
});

test("3 UX-7: bağlantı araç satırında; hedef görünür 'Daha fazla', yoksa sonuç satırı; TR/EN", () => {
  for (const en of [false, true]) {
    const k = [], dug = (ad) => ({ ad, hidden: false, focus() { k.push(ad); }, addEventListener(o, f) { this[o] = f; } });
    const d = { activeElement: null }, son = dug("son"), daha = dug("daha"), atla = dug("atla"); let arg;
    const ara = dug("ara"); const c = vm.createContext({ d, araI: ara, gorunurMu: (x) => !x.hidden, odakYedek: () => k.push("baslik"), L: (tr, e) => (en ? e : tr), arac: { appendChild: (x) => assert.equal(x, atla) }, dahaB: daha, gorunen: () => [1, 2], sonucMetni: (n) => n + (en ? " files" : " dosya"),
      el: (tag, cls, txt, oz) => { if (tag === "a") { arg = { cls, txt, oz }; return atla; } assert.equal(cls, "sr vk-son"); assert.equal(oz.tabindex, "-1"); return son; } });
    vm.runInContext(parca("var atlaA=", "ekle(ana,bas,"), c);
    assert.equal(atla.hidden, true, "başta kapalı"); assert.equal(arg.txt, en ? "Skip to end of file list" : "Dosya listesinin sonuna geç"); assert.equal(arg.cls, "ck-atla vk-atla"); assert.equal(arg.oz.href, "#vk-daha");
    let dur = 0; const e = { preventDefault: () => dur++ };
    atla.click(e); assert.deepEqual(k, ["daha"]); daha.hidden = true; atla.click(e); assert.deepEqual(k, ["daha", "son"]); assert.equal(dur, 2, "adres çubuğuna # yazılmaz");
    assert.equal(son.textContent, en ? "End of list. 2 files" : "Listenin sonu. 2 dosya"); d.activeElement = son; son.blur(); assert.notEqual(son.textContent, "", "pencere değişimi metni silmez"); d.activeElement = null; son.blur(); assert.equal(son.textContent, "");
    k.length = 0; c.atlaGizle(false); assert.equal(atla.hidden, false); c.atlaGizle(true); assert.deepEqual(k, [], "odakta değilken odak taşınmaz");
    c.atlaGizle(false); d.activeElement = atla; c.atlaGizle(true); assert.deepEqual(k, ["ara"]); assert.equal(atla.hidden, true);
    c.atlaGizle(false); ara.disabled = true; c.atlaGizle(true); assert.deepEqual(k, ["ara", "baslik"]);
  }
});

test("3 UX-7: liste boşken ve iskelette gizli; CSS kitin gizli bağlantısı, >= 44 px, yalnız odakta tıklanır", () => {
  assert.ok(KOD.includes("atlaGizle(!gor.length);"), "ızgara");
  assert.ok(KOD.includes("izgara.textContent='';bos.hidden=true;atlaGizle(true);"), "iskelet");
  assert.match(KIT, /\.ck-atla\s*\{/); assert.match(CSS, /\.vk-atla\[hidden\]/);
  assert.match(CSS, /\n\.vk-atla\{[^}]*min-height:var\(--dokunma\)/); assert.match(CSS, /\n\.vk-atla:not\(:focus\)\{clip-path:inset\(50%\);pointer-events:none\}/);
  assert.match(CSS, /\n\.vk-arac\{position:relative;/);
});

test("4 HI-4: kart tek sütunlu esnek kutu; küçük resim küçülmez, gövde kalanı doldurur; 'Daha fazla'da aria-busy düğmede, ızgarada değil", () => {
  assert.match(CSS, /\n\.vk-kart\{[^}]*display:flex;flex-direction:column/);
  assert.match(CSS, /\.vk-kart>\.vk-kucuk\{flex:none\}/); assert.match(CSS, /\.vk-kart>\.vk-govde\{flex:1 0 auto\}/);
  const s = parca("dahaB.setAttribute('aria-busy','true');", "izgara.setAttribute('aria-busy','true')}"); assert.match(s, /if\(!devam\)\{/);
});

test("?v: varlik-sayfa f57, varlik.css f47 (kutuphane TR/EN); aivideo-klip-arayuz f46 + VCSS f47 (ai-video TR/EN); eski sürüm yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p); assert.ok(h.includes("/assets/varlik-sayfa.js?v=f58\"") && h.includes("/assets/varlik.css?v=f51\""), p);
    assert.ok(["varlik-sayfa.js?v=f52", "varlik-sayfa.js?v=f53", "varlik.css?v=f43", "varlik.css?v=f44"].every((e) => !h.includes(e)), p);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) { const h = oku(p); assert.ok(h.includes("aivideo-klip-arayuz.js?v=f50\"") && !h.includes("aivideo-klip-arayuz.js?v=f42") && !h.includes("aivideo-klip-arayuz.js?v=f43"), p); }
  assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("VCSS = '/assets/varlik.css?v=f51'"));
});
