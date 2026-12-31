// dalga2a: Görsel sayfası stil düzeltmeleri — bildirim bandın üstünde, kapalı ayar satırları eşit, segmentler nötr, 320 brif düğmeleri, kısa pencerede slayt.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const GC = oku("assets/studyo-gorsel.css"), SC = oku("assets/studyo.css");
const say = (s, x) => s.split(x).length - 1;
/* `icerir` metnini taşıyan `bas` medya bloğunun içi (satır başındaki } ile biter) */
const blok = (bas, icerir) => { for (let i = GC.indexOf("\n" + bas + "\n"); i >= 0; i = GC.indexOf("\n" + bas + "\n", i + 1)) { const b = GC.slice(i, GC.indexOf("\n}", i)); if (b.includes(icerir)) return b; } assert.fail(bas + " içinde yok: " + icerir); };
const govde = (b, secici) => { const i = b.indexOf(secici + "{"); assert.ok(i >= 0, secici); return b.slice(i + secici.length + 1, b.indexOf("}", i)); };
const BILDIRIM = "body[data-studyo=gorsel]:not([data-kip=kompakt]):has(#form:not(.ck-kilitli)):has(#d-duvar[hidden]) :is(.ck-toast-bolge,#toast)";
const DAR = "@media (max-width:1023px) and (min-height:501px){", TEL = "@media (max-width:860px) and (min-height:501px){", KISA = "@media (min-width:1024px) and (max-height:899px){";
const TON = "body[data-studyo=gorsel] #form .st-acilir-ic .cip-sira:not(:has(.cip:nth-of-type(5)))", ZAMAN = "body[data-studyo=\"gorsel\"] #icerik .kr-panel>.kr-yayin .kr-yy-zaman";

test("1) bildirim yapışkan bandın üstünde: bant, notlar, çerez bandı ve güvenli alan toplanır; ≤860'ta alt sekme çubuğu da", () => {
  const alt = govde(blok(DAR, BILDIRIM), BILDIRIM);
  assert.match(alt, /^bottom:calc\(/);
  for (const p of ["var(--gs-alt,0px)", "var(--gs-bant-h)", "var(--gs-ek)", "env(safe-area-inset-bottom,0px)", "var(--cerez-h,0px)", "var(--s2)"]) assert.equal(say(alt, p), 1, p);
  assert.ok(blok(TEL, "--gs-alt").includes("html:has(>body[data-studyo=gorsel]){--gs-alt:var(--alt-bar)}"));
  assert.equal(say(GC, "--gs-alt:"), 1, "861–1023'te alt sekme çubuğu yok");
  assert.equal(say(GC, ".ck-toast-bolge"), 2, "kilitte, duvarda, ≤500 px yükseklikte ve ≥1024'te bildirim eski yerinde; ikincisi tas5 sonucunun yapışkan çubuğu");
  assert.ok(GC.includes("body[data-studyo=gorsel][data-kip=kompakt]:has(#icerik .kr-eylem) :is(.ck-toast-bolge,#toast){bottom:"), "tas5 sonuç");
});
test("1) bandı büyüten her not kendi payını ekler (plan uyarısı, e-posta doğrulama, form hatası)", () => {
  const b = blok(DAR, BILDIRIM);
  assert.ok(b.includes("--gs-ek:calc(var(--gs-ek-u,0px) + var(--gs-ek-d,0px) + var(--gs-ek-n,0px))"));
  for (const [k, v] of [["#st-kota-uyari:not([hidden])", "--gs-ek-u:var(--gs-uyari-h)"], ["#st-dogrula-not:not([hidden])", "--gs-ek-d:var(--gs-not-h)"], ["#form-not:not(:empty,[hidden])", "--gs-ek-n:var(--gs-not-h)"]]) assert.ok(b.includes("html:has(" + k + "):has(>body[data-studyo=gorsel]){" + v + "}"), k);
  // odaklanan alan da aynı payla bandın üstünde durur
  for (const [bas, on] of [[DAR, ""], [TEL, "var(--alt-bar) + "]]) assert.ok(blok(bas, "scroll-padding-bottom").includes("html:has(>body[data-studyo=gorsel]:not([data-kip=kompakt])){scroll-padding-bottom:calc(" + on + "var(--gs-bant-h) + var(--gs-ek) + "), bas);
  assert.equal(say(GC, "scroll-padding-bottom:"), 3, "üçüncüsü tas5 sonucu");
  assert.ok(GC.includes(":root:has(>body[data-studyo=gorsel][data-kip=kompakt] .kr-eylem){scroll-padding-bottom:"));
  for (const h of ["gorsel.html", "en/visual.html"]) assert.match(oku(h), /class="gs-bant">\s*<button[^>]*id="uret"[\s\S]*?<\/button>\s*<p class="not" id="form-not" role="alert"><\/p>\s*<\/div>/, h);
});
test("3) sonuçtaki kapalı ayar satırları eşit: üst ve alt boşluk aynı, ortak 16 px geri çekme burada 8 px", () => {
  const P = "body[data-studyo=gorsel] .kr-panel>.kr-grup";
  assert.equal(govde(GC, P), "padding-block-start:var(--s1)");
  assert.equal(govde(GC, P + ":not([open])"), "padding-block-end:var(--s1)");
  assert.equal(govde(GC, P + "[open]"), "padding-block-end:var(--s4)");
  assert.equal(govde(GC, P + "~.kr-grup"), "margin-block-start:calc(0px - var(--s2))");
});
test("4) Ton ve Hemen/Planla Biçim ile aynı nötr rayda; Sektör hapları ve ortak kural değişmez; forced-colors sistem rengi", () => {
  for (const [s, ek] of [[TON, ""], [ZAMAN, " .cip-sira"]]) {
    assert.equal(govde(GC, s + ek), "border-radius:var(--ck-r-md);background:var(--ck-surface-3)", s);
    const b = blok("@media not (forced-colors:active){", s + " .cip input:checked+label");
    assert.equal(govde(b, s + " .cip input:checked+label"), "background:var(--ck-seg-thumb);color:var(--ck-fg)");
    assert.equal(govde(b, s + " .cip input:not(:checked,:hover)+label"), "color:var(--ck-mute)");
    assert.equal(govde(b, s + " .cip input:checked:not(:focus-visible)+label"), "box-shadow:var(--ck-sh-1),var(--ck-seg-ic),inset 0 -2px 0 var(--ink)");
  }
  assert.doesNotMatch(SC, /dalga2a/);
});
test("6) 320 px'te Yeniden üret düğmesi kredi yazısını içine alır; metin aynı, 360 ve üstü değişmez", () => {
  const b = blok("@media (max-width:359px){", ".st-brif-d");
  assert.equal(govde(b, "body[data-studyo=gorsel] main#icerik .st-brif-d"), "flex:1 1 auto;padding-inline:var(--s2);gap:var(--s1)");
  assert.equal(govde(b, "body[data-studyo=gorsel] main#icerik .st-brif-bedel"), "margin-left:var(--s0)");
});
test("7) kısa pencerede slayt sahnenin kalan boyundan gelir (tas2): kontrol satırının 60 px'i düşülür, iskelet aynı pencereyi doldurur, tam ekran değişmez", () => {
  const b = GC.slice(GC.indexOf("/* büyük slayt sahnenin ortasında"), GC.indexOf("/* sahne düğmeleri gri zeminde"));
  assert.match(b, /\.kr-oyn-sar:not\(\.kr-tam\)>\.kr-cerceve\{grid-area:1\/1;width:min\(100cqw,\(100cqh - 60px\)\*var\(--kr-oran,\.8\)\)\}/);
  for (const l of b.split("\n").filter((x) => x.includes(".kr-oyn-sar"))) assert.ok(l.includes(".kr-oyn-sar:not(.kr-tam)"), l);
  assert.ok(oku("assets/tasarim-sahne.css").includes(".kr-sahne-k>.kr-oyn-sar:not(.kr-tam){grid-area:1/2/-1/3;display:grid;grid-template-rows:minmax(0,1fr) 60px;"), "60 px kontrol satırı gerçekten ayrılır");
  assert.doesNotMatch(GC, /--gs-kr-pay/);
  assert.ok(oku("assets/tasarim-sahne.css").includes("#d-yuk .bk-cerceve{width:min(100cqw,(100cqh - 60px)*var(--bk-oran,.5625))}"), "tas8: bekleme çerçevesi sonuçla aynı formülden");
  assert.match(GC, /\.kr-kontrol>\.kr-ikon-d,\n[^{]*\{min-height:var\(--dokunma\)\}/, "‹ › 44 px");
});
test("7) 16:9 slayt yan sütunlarla daralmaz: her oranda tek sütun, kontrol satırı altta", () => {
  assert.match(GC, /\.kr-sahne-k>\.kr-oyn-sar:not\(\.kr-tam\)\{grid-template-columns:minmax\(0,1fr\);column-gap:0\}/);
  assert.match(GC, /\.kr-oyn-sar:not\(\.kr-tam\)>\.kr-kontrol:not\(\[hidden\]\)\{grid-area:2\/1;display:flex;/);
  assert.ok(oku("assets/studyo-kurgu.js").includes("R.cerceve.setAttribute('data-aspect',st.t.aspect)"));
});
test("?v: studyo-gorsel.css f52, TR + EN tek sürüm", () => {
  for (const h of ["gorsel.html", "en/visual.html"]) assert.deepEqual([...new Set(oku(h).match(/studyo-gorsel\.css\?v=\w+/g))], ["studyo-gorsel.css?v=f64"], h);
});
