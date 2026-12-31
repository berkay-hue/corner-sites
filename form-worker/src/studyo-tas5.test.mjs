/* tas5: Görsel ve karusel SONUÇ ekranının telefon ve tablet kuruluşu (<1024). Üstte tek ince satır, parmakla kayan büyük slayt, küçük slayt
   şeridi, menü çubuğunun üstünde yapışık İndir / Paylaş. Ölçü ve ekran kanıtı tarayıcıda; burada kuruluşu taşıyan sözleşme sabitlenir. */
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), "utf8");
const GC = oku("assets/studyo-gorsel.css"), KU = oku("assets/studyo-kurgu.js"), TS = oku("assets/tasarim-sahne.js");
const B = GC.slice(GC.indexOf("/* ---------- 12 · tas5"));
const kes = (k, a, z) => { const i = k.indexOf(a); assert.ok(i >= 0, a); const j = k.indexOf(z, i); assert.ok(j > i, z); return k.slice(i, j + z.length); };
const YAN = kes(KU, "function yanVar(){", "function esikDegis()").replace(/function esikDegis\(\)$/, "");
const GIT = kes(KU, "function slaytGit(i,dx){", "\n");

/* yandaki slaytlar ve kaydırma: gerçek kod, küçük sahte çerçeve ile */
function kur({ dar = true, tam = false, az = false, n = 5, slayt = 0 } = {}) {
  const mk = () => ({ ch: [], at: {}, din: {}, offsetWidth: 330, sinif: new Set(), stil: {}, hidden: false,
    setAttribute(k, v) { this.at[k] = String(v); }, getAttribute(k) { return this.at[k]; }, addEventListener(t, f) { this.din[t] = f; }, appendChild(c) { this.ch.push(c); }, setPointerCapture() {}, getContext: () => ({}) });
  const c = mk(); c.classList = { add: (x) => c.sinif.add(x), remove: (x) => c.sinif.delete(x) }; c.style = { setProperty: (k, v) => { c.stil[k] = v; (c.iz ||= []).push(v); } };
  const cizim = [], g = { R: { cerceve: c }, st: { slayt, t: { aspect: "4:5" }, sahneler: Array.from({ length: n }, () => ({})) }, GENIS: { matches: !dar }, AZ: az, KE: {}, KAYIT: [],
    tamMi: () => tam, el: (t, s) => Object.assign(mk(), { className: s }), proje: () => ({}), boyut() {}, M: { drawSlide: (_, _p, i) => cizim.push(i) },
    slaytCiz: () => g.yanCiz(), tasarimCiz: () => g.KAYIT.push("tasarim"), kartAc: (i) => g.KAYIT.push("kart" + i), Math, Number };
  vm.runInNewContext(YAN + GIT, g); g.yanKur(c);
  const ol = (t, x, ms = 0, o = {}) => c.din[t]({ type: t, pointerId: 1, clientX: x, timeStamp: ms, button: 0, ...o });
  return { g, c, cizim, ol, cek: (dx, ms = 400) => { ol("pointerdown", 200); ol("pointermove", 200 + dx / 2, ms / 2); ol("pointermove", 200 + dx, ms); ol("pointerup", 200 + dx, ms); } };
}

test("tas5 kaydırma: sola çekince sonraki, sağa çekince önceki slayt; seçim tek yerde (slaytGit → st.slayt)", () => {
  const o = kur({ slayt: 1 }); o.cek(-120); assert.equal(o.g.st.slayt, 2); assert.deepEqual(o.g.KAYIT, ["tasarim", "kart2"]);
  assert.equal(o.c.iz.at(-2), "218px", "yeni slayt parmağın bıraktığı yerden gelir: 330 + 8 - 120"); assert.equal(o.c.stil["--kr-cek"], "0px"); assert.ok(o.c.sinif.has("kr-gecis"));
  o.cek(120); o.cek(120); assert.equal(o.g.st.slayt, 0);
  assert.doesNotMatch(YAN, /st\.slayt\s*=[^=]/, "kaydırma kendi durumunu tutmaz"); assert.doesNotMatch(YAN, /fetch|localStorage|innerHTML/);
});
test("tas5 kaydırma: kısa çekiş yerine döner, hızlı fiske geçer, uçta dirençle geri gelir, iptal seçim değiştirmez", () => {
  const o = kur({ slayt: 1 }); o.cek(-40, 400); assert.equal(o.g.st.slayt, 1); o.cek(-5, 10); assert.equal(o.g.st.slayt, 1);
  o.cek(-40, 60); assert.equal(o.g.st.slayt, 2);
  const u = kur({ slayt: 0 }); u.cek(200); assert.equal(u.g.st.slayt, 0); assert.equal(u.c.iz.at(-2), "60px"); assert.equal(u.c.stil["--kr-cek"], "0px");
  const i = kur({ slayt: 1 }); i.ol("pointerdown", 200); i.ol("pointermove", 40, 90); i.ol("pointercancel", 40, 100); assert.equal(i.g.st.slayt, 1); assert.equal(i.c.stil["--kr-cek"], "0px");
});
test("tas5 kaydırma: ≥1024'te, tam ekranda ve ikinci parmakla çalışmaz; az harekette yerine anında oturur", () => {
  for (const x of [{ dar: false }, { tam: true }]) { const o = kur({ slayt: 1, ...x }); o.cek(-200); assert.equal(o.g.st.slayt, 1); assert.equal(o.c.iz, undefined); }
  const p = kur({ slayt: 1 }); p.ol("pointerdown", 200, 0, { isPrimary: false }); p.ol("pointermove", 20, 90); assert.equal(p.c.iz, undefined);
  const a = kur({ slayt: 1, az: true }); a.cek(-200); assert.equal(a.g.st.slayt, 2); assert.ok(!a.c.sinif.has("kr-gecis"));
});
test("tas5 yandaki slaytlar: önceki ve sonraki çizilir, uçta gizlenir, ekran okuyucuya kapalı; tıklanınca o slayta geçer", () => {
  const o = kur({ slayt: 0, n: 3 }); o.g.yanCiz(); const [on, son] = o.c.ch;
  assert.deepEqual([on.hidden, son.hidden], [true, false]); assert.deepEqual(o.cizim, [1]); assert.equal(son.at["aria-hidden"], "true");
  o.ol("pointerdown", 300); son.din.click(); assert.equal(o.g.st.slayt, 1); assert.deepEqual([on.hidden, son.hidden], [false, false]);
  son.din.click(); assert.deepEqual([on.hidden, son.hidden], [false, true]);
  const g = kur({ dar: false, slayt: 1 }); g.g.yanCiz(); assert.ok(g.c.ch.every((x) => x.hidden)); assert.deepEqual(g.cizim, [], "masaüstünde boşuna çizim yok");
  assert.ok(KU.includes("if(!VID&&!st.tek)yanKur(cer);"), "tek görselde ve Kısa video'da kurulmaz");
});
test("tas5 kuruluş: telefon düzeni yalnız Görsel'de ve <1024'te; taban kuralı yalnız gizler, sıra css ile değişmez", () => {
  const bas = B.indexOf("@media (max-width:1023px){"); assert.ok(bas > 0);
  assert.ok(B.slice(0, bas).includes("body[data-studyo=gorsel] :is(.vd-i,.vd-gecmis,.kr-yan){display:none}"));
  for (const m of B.matchAll(/@media ([^{]+)\{/g)) assert.match(m[1], /^\((max-width:\d+px|max-height:\d+px|min-width:861px|forced-colors:active|prefers-reduced-motion:reduce)\)|^screen and \(min-height:501px\)/, m[1]);
  const bant = ".st-onizle:has(>#d-bos:not([hidden])){order:0}"; assert.equal(B.split(bant).length, 2, "tek order:0: çerez bandı açıkken DOM sırasına döner");
  assert.doesNotMatch(B.replace(bant, ""), /!important|[{;]order:|min-width:(1024|1[1-9]\d\d)px|100vw/);
});
test("tas5 slayt ölçüsü: görünür yükseklikten türetilir (100vh → 100svh), çerez bandı düşülür, dikey kaydırma sayfada kalır", () => {
  assert.ok(B.indexOf("--gt-boy:100vh") < B.indexOf("--gt-boy:100svh")); assert.ok(B.includes("--gt-bant:max(0px,var(--cerez-h,0px) - 24px)"));
  const c = B.match(/\.kr-cerceve\{[^}]*touch-action:[^}]*\}/)[0];
  assert.ok(c.includes("width:min(100% - 26px,var(--gt-slayt)*var(--kr-oran))")); assert.ok(c.includes("touch-action:pan-y pinch-zoom")); assert.ok(c.includes("translateX(var(--kr-cek,0px))"));
});
test("tas5 yapışık çubuk: İndir ve Paylaş menü çubuğunun üstünde, yalnız yeterli yükseklikte; odak ve bildirim örtülmez", () => {
  const y = B.slice(B.indexOf("@media screen and (min-height:501px){"));
  assert.match(y, /\.kr-indir-g[^{]*\{[^}]*position:fixed/); assert.match(y, /\.kr-yayin-git[^{]*\{[^}]*position:fixed|:is\([^)]*\.kr-yayin-git[^)]*\)\{[^}]*position:fixed/);
  assert.ok(y.includes("scroll-padding-bottom:")); assert.ok(y.includes(":is(.ck-toast-bolge,#toast){bottom:calc(var(--gt-dip) + var(--gt-bant) + var(--gt-bar) + var(--s2))}"));
});
test("tas5 indirme ilerlemesi: yapışık çubuğun hemen üstünde okunur; büyük başlık yüklemede de çekilir, sonuç gelince satır zıplamaz", () => {
  const y = B.slice(B.indexOf("@media screen and (min-height:501px){"));
  assert.match(y, /\.kr-mesgul \.kr-aktar-durum:has\(>\.kr-aktar-not:not\(:empty\)\)\{position:fixed;[^}]*bottom:calc\(var\(--gt-kon\) \+ var\(--gt-bar\)\)/);
  assert.ok(B.includes(":has(:is(#d-sonuc,#d-yuk):not([hidden]))>.st-bas"));
});
test("tas5 üst satır: tas4'ün taşıma betiği Görsel'de de çalışır, şeride karışmaz; iki dilde de sayfa yeni sürümleri yükler", () => {
  assert.ok(TS.includes("var GOR=b.dataset.studyo==='gorsel';")); assert.ok(TS.includes("if(GOR)return;"));
  for (const h of ["gorsel.html", "en/visual.html"].map(oku)) for (const v of ["studyo-gorsel.css?v=f64", "studyo-kurgu.js?v=f106", "tasarim-sahne.js?v=f6"]) assert.ok(h.includes(v), v);
});
test("tas5 açılış + çerez bandı: yalnız bant açıkken sahne formun altına iner, konu alanı açıkta kalır; bant kapalıyken kural yok", () => {
  const b = B.slice(B.indexOf("@media (max-width:767px){"), B.indexOf("body[data-studyo=gorsel] :is(.vd-i,.vd-gecmis,.kr-yan){display:none}"));
  assert.match(b, /html\.ckb-acik:not\(\[data-gs-bekle\]\)[^{]*\.st-onizle:has\(>#d-bos:not\(\[hidden\]\)\)\{order:0\}/);
  assert.match(b, /\.gs-bant\{bottom:calc\(var\(--gt-dip\) \+ var\(--gt-bant\)\)\}/);
  for (const m of b.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)) assert.ok(m[1].includes("html.ckb-acik"), m[1]);
});
test("tas5 Kısa video: hak beklenirken gizlenen sahnenin yeri, sahnenin kendi boyuyla tutulur (CLS .42 -> 0)", () => {
  const VC = oku("assets/studyo-video.css"), SC = oku("assets/tasarim-sahne.css");
  assert.ok(VC.includes('@media (min-height:561px){html[data-gs-bekle] body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik .st-izgara::before{content:"";flex:none;order:-1;height:calc(96px + clamp(212px,30dvh,340px) + var(--s1));'));
  assert.ok(SC.includes("44px clamp(212px,30dvh,340px) 52px"), "boy sahnenin satırlarından gelir: 44 + 52 = 96");
  for (const h of ["video.html", "en/video.html"].map(oku)) assert.ok(h.includes("studyo-video.css?v=f64"));
});
test("tas5 küçük slaytlar: kare slaytın kendi oranını alır (9:16'ya sıkışmaz), dokunma eni en az 44px", () => {
  const k = B.match(/>\.kr-serit \.kr-kare\{[^}]*\}/)[0];
  assert.ok(k.includes("min-width:44px;aspect-ratio:auto"));
  assert.match(B, />\.kr-serit \.kr-kare canvas\{width:auto;margin-inline:auto;/);
});
test("tas5 kayıt satırı: 'Geçmişi aç' telefonda 44 px satırda (yalnız ≤359'da 40); ≤359'da Geçmiş simgesi yalnız o bağlantı varken gizlenir", () => {
  assert.ok(B.includes("--gt-not:44px")); assert.deepEqual(B.match(/--gt-not:\d+px/g), ["--gt-not:44px", "--gt-not:40px", "--gt-not:28px"]);
  assert.ok(B.includes("@media (max-width:359px){body[data-studyo=gorsel]{--gt-not:40px}}"));
  assert.ok(B.includes("#icerik#icerik:has(#d-sonuc:not([hidden]) #kayit-bilgi:not([hidden])>a) .vd-gecmis,"));
});
