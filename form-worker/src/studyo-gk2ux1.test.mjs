// node --test src/studyo-gk2ux1.test.mjs — 29.12 Görsel gk2ux1 (gk2ux YOL): form ve boş ekran sadeleşir. Hayalet kart metne binmez, üç segment
// tek kit görünümünde, Görselsiz notu yer tutmaz, <1024'te boş önizleme yok, tek görselin örnekleri tek fikirlik, seçili örnek aria-pressed,
// konu kutusu 2-6 satır, ipucu/hata/sayaç sırası. Video ile ortak dosyalarda (KU, KE, MD) Video dalı aynı kalır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const MD = oku("assets/studyo-medya.js"), KU = oku("assets/studyo-kurgu.js"), KE = oku("assets/studyo-kurgu-ek.js");
const GC = oku("assets/studyo-gorsel.css"), VC = oku("assets/studyo-video.css");
const TR = oku("gorsel.html"), EN = oku("en/visual.html");
const G = "body[data-studyo=gorsel] ";

function kes(src, bas, son) {
  const i = src.indexOf(bas); assert.ok(i >= 0, "bulunamadı: " + bas);
  const j = src.indexOf(son, i + bas.length); assert.ok(j > i, "son bulunamadı: " + son);
  return src.slice(i, j);
}
const kural = (sec) => { const i = GC.indexOf(sec + "{"); assert.ok(i >= 0, "kural yok: " + sec); return GC.slice(i + sec.length + 1, GC.indexOf("}", i)); };

test("1.1) hayalet kartlar her genişlikte dar yelpaze (3%/3°, 6%/6°); tek tanım", () => {
  assert.ok(GC.includes("#d-bos .kr-ornek-cerceve::before{transform:translateX(3%) rotate(3deg)}"));
  assert.ok(GC.includes("#d-bos .kr-ornek-cerceve::after{transform:translateX(6%) rotate(6deg);opacity:.6}"));
  assert.equal((GC.match(/kr-ornek-cerceve::(before|after)\{transform:/g) || []).length, 2);
});

test("1.2, 1.7) üç segment tek kit görünümünde; slayt sayısı üç eş sütun, iç boşluk --ck-s8", () => {
  assert.equal(kural(G + "#form .cipler:not(.st-gorsel) .st-bolum"), "grid-template-columns:repeat(3,minmax(0,1fr))");
  assert.equal(kural(G + "#form .st-bolum .cip label:has(small)"), "min-height:44px;padding-inline:var(--ck-s8)");
  assert.match(kural(G + "#form .st-bolum"), /background:var\(--ck-surface-3\)/);
  assert.match(kural(G + "#form .st-bolum .cip label"), /font-weight:var\(--ck-fw-orta\)/);
  assert.match(kural(G + "#form .st-bolum .cip input:checked+label"), /background:var\(--ck-seg-thumb\)/);
  assert.match(kural(G + '.gs-bicim .ck-seg>[role="radio"]'), /;padding:var\(--ck-s4\) var\(--ck-s8\);font-weight:var\(--ck-fw-orta\)/);
  assert.doesNotMatch(kes(GC, "/* gk2ux1: Biçim, Slayt sayısı", "/* gk2ux1: not ile"), /amber|--accent|#ffb71b/i, "segmentte amber yok");
});

/* gNotYaz: sahte sayfa */
function notSahne({ vid = false, en = false, dr = "acik", sec = "yok", deneme = "yok", kalan = 1, tek = false } = {}) {
  const gNot = { textContent: "eski", hidden: true }, T = (t, e) => (en ? e : t);
  const ctx = { VID: vid, T, gNot, gDurum: () => dr, gMesgul: () => false, gYaz() {}, G_MESGUL: "mesgul", gVid: null, gStok: { checked: sec === "stok" }, denemeDurum: () => deneme, denemeKalan: () => kalan,
    $: (s) => (s === "#u-1" ? { checked: tek } : null), S: { stokKilitNot: () => ({ metin: "kilit", dugme: false }) }, gNeden: () => "Plan bilgisi alınıyor…" };
  vm.runInNewContext(kes(KU, "var gTek=false;", "\n}\n") + "\n}\ngNotYaz();", ctx);
  return gNot;
}
test("1.3, 2.2) Görselsiz ve plan yeterliyken not gizli; Görselli, kilit, bekleme ve deneme notları kalır", () => {
  for (const en of [false, true]) {
    const a = notSahne({ en }); assert.equal(a.textContent, ""); assert.equal(a.hidden, true);
    for (const o of [{ sec: "stok" }, { dr: "kilit" }, { dr: "bekle" }, { dr: "yok" }, { deneme: "var" }]) { const n = notSahne({ en, ...o }); assert.equal(n.hidden, false, JSON.stringify(o)); assert.ok(n.textContent.trim(), JSON.stringify(o)); }
  }
  assert.equal(notSahne({ deneme: "var" }).textContent, "1 deneme görseli hakkın var; Pro’da sınırsız.");
  assert.equal(notSahne({ deneme: "var", en: true }).textContent, "You have 1 trial image; unlimited on Pro.");
});
test("Y2) tek görselde Görselli notu tekil, karuselde aynen; biçim değişince yenilenir", () => {
  assert.equal(notSahne({ sec: "stok", tek: true }).textContent, "Taslak hazır olunca arka plana Pexels’ten otomatik fotoğraf eklenir; istersen değiştirir ya da kaldırırsın.");
  assert.equal(notSahne({ sec: "stok", tek: true, en: true }).textContent, "When the draft is ready, the background gets a Pexels photo automatically; you can change or remove it.");
  assert.equal(notSahne({ sec: "stok", tek: true, deneme: "var" }).textContent, "Taslak hazır olunca arka plana 1 deneme görseli otomatik eklenir; istersen kaldırırsın. Pro’da sınırsız.");
  assert.equal(notSahne({ sec: "stok" }).textContent, "Taslak hazır olunca her slayta Pexels’ten otomatik fotoğraf eklenir; istersen değiştirir ya da kaldırırsın.");
  assert.ok(KU.includes("if(!VID&&GS.form)GS.form.addEventListener('change',function(){if(gTekMi()!==gTek)gNotYaz()});"));
});
test("Video dalı aynı: Görselsiz notu, deneme notu ve gizlilik değişmez", () => {
  const a = notSahne({ vid: true });
  assert.equal(a.textContent, "Sahneler yalnız metin ve renkle hazırlanır. Görsel istersen “Görselli”yi seç."); assert.equal(a.hidden, true, "Video'da hidden'a dokunulmaz");
  assert.equal(notSahne({ vid: true, deneme: "var" }).textContent, "Sahneler yalnız metin ve renkle hazırlanır. Görsel istersen “Görselli”yi seç. 1 deneme görseli hakkın var; Pro’da sınırsız.");
  assert.ok(KE.includes("VID?T('Örnek önizleme · taslağın böyle oynar','Sample preview · your draft plays like this'):T('Slaytların böyle görünür','Your slides look like this')"));
  assert.doesNotMatch(VC, /gk2ux1/);
});

test("1.5) <1024'te boş önizleme yok; hak duvarı iskeleti ve öteki durumlar görünür", () => {
  const sec = "html:not([data-gs-duvar]) body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik .st-izgara>.st-onizle:has(>#d-bos:not([hidden]))";
  assert.equal(kural(sec), "display:none");
  const m = GC.lastIndexOf("\n@media", GC.indexOf(sec)); assert.match(GC.slice(m, m + 60), /max-width:1023/);
});

test("1.6) örnek alt yazısı kısa; oynat düğmesi kenarlı kare, yalnız Görsel'de", () => {
  assert.ok(MD.includes("T('Görselin böyle görünür','Your image looks like this')"));
  assert.match(kural(G + "main#icerik #d-bos .kr-ornek-alt>.kr-ikon-d"), /width:var\(--kontrol-k\);min-height:var\(--kontrol-k\);border-color:var\(--line\)/);
});

/* örnek konular + aria-pressed: MD'den kesilen kod, sahte düğmelerle */
function ornekSahne(en) {
  const h = en ? EN : TR, T = (t, e) => (en ? e : t);
  const dug = (metin, konu) => ({ a: { "data-konu": konu }, textContent: metin, getAttribute(k) { return this.a[k] ?? null; }, setAttribute(k, v) { this.a[k] = String(v); } });
  const serit = [...kes(h, 'class="gs-ornek-kay', "</div>").matchAll(/<button[^>]*data-konu="([^"]+)"[^>]*>([^<]+)</g)].map((m) => dug(m[2], m[1]));
  const liste = [...h.matchAll(/<button[^>]*class="[^"]*st-ornek[" ][^>]*data-konu="([^"]+)"/g)].map((m) => dug("", m[1]));
  assert.equal(serit.length, 3); assert.equal(liste.length, 3);
  const satir = liste.map((l) => ({ textContent: l.getAttribute("data-konu") }));
  const hata = { hidden: true }, alt = { a: new Set(), toggleAttribute(k, v) { v ? this.a.add(k) : this.a.delete(k); } }, konu = { value: "", olay: 0, a: {}, getAttribute(k) { return this.a[k] ?? null; }, setAttribute(k, v) { this.a[k] = v; }, dispatchEvent(e) { assert.equal(e.type, "input"); this.olay++; } }, body = { kip: null, getAttribute() { return this.kip; } };
  const $ = (s) => { let m;
    if (s === "#konu") return konu; if (s === "#konu-sayac") return { parentNode: alt }; if (s === "#konu-hata") return hata;
    if ((m = /^#form \.gs-ornek-kay>button:nth-of-type\((\d)\)$/.exec(s))) return serit[m[1] - 1];
    if ((m = /^#d-bos \.st-ornek:nth-of-type\((\d)\)(>span)?$/.exec(s))) return m[2] ? satir[m[1] - 1] : liste[m[1] - 1];
    return null; };
  const ctx = { T, $, BICIM_METIN: [], ASIL: {}, d: { body, querySelectorAll: (q) => (q.includes("st-ornek") ? [...serit, ...liste] : serit) }, Array, Event, bicimSessiz: false };
  vm.runInNewContext(kes(MD, "[T('Sepet terkini azaltan tek ipucu'", "\nfunction konuDurum") + "\n" + kes(MD, "function konuDurum(", "\nfunction metinYaz(") + "\n" + kes(MD, "function metinYaz(", "\n/*") + "\nthis.yaz=function(t){var sira=ornekSira();metinYaz(BICIM_METIN,t);ornekEsle(sira)};this.konuDurum=konuDurum;", ctx);
  return { ctx, serit, liste, satir, alt, konu, hata, body };
}
test("2.1) tek görselde örnekler tek fikirlik, karusele dönünce eski metinler geri gelir (TR + EN)", () => {
  for (const [en, B] of [[false, ["Sepet terkini azaltan tek ipucu", "Bütçede ilk kural: önce birikim", "Masa başında 30 dakikada bir kalk"]], [true, ["One tip to cut cart abandonment", "Budget rule one: save first", "Get up from your desk every 30 minutes"]]]) {
    const s = ornekSahne(en), once = JSON.stringify([s.serit, s.liste, s.satir]);
    s.ctx.yaz(true);
    assert.deepEqual(s.serit.map((b) => b.textContent), B); assert.deepEqual(s.serit.map((b) => b.getAttribute("data-konu")), B);
    assert.deepEqual(s.liste.map((b) => b.getAttribute("data-konu")), B); assert.deepEqual(s.satir.map((b) => b.textContent), B);
    s.ctx.yaz(false); assert.equal(JSON.stringify([s.serit, s.liste, s.satir]), once);
  }
});
test("3.1) seçili örnek aria-pressed olur, konu değişince kalkar; şerit seçiliyken gizlenmez", () => {
  const s = ornekSahne(false), basili = () => s.serit.map((b) => b.getAttribute("aria-pressed")).join() + "|" + s.liste.map((b) => b.getAttribute("aria-pressed")).join();
  s.ctx.konuDurum(); assert.equal(basili(), "false,false,false|false,false,false", "boş konu hiçbirini seçmez");
  s.konu.value = " " + s.serit[1].getAttribute("data-konu") + " "; s.ctx.konuDurum(); assert.equal(basili(), "false,true,false|false,true,false");
  s.konu.value += "x"; s.ctx.konuDurum(); assert.equal(basili(), "false,false,false|false,false,false");
  assert.ok(GC.includes('#form:has(#konu:not(:placeholder-shown)):not(:has(.gs-ornek-serit [aria-pressed="true"])) .gs-ornek-serit{display:none}'));
  assert.match(GC, /@media \(forced-colors:active\)\{body\[data-studyo=gorsel\] :is\([^{]+\[aria-pressed="true"\]\{border:2px solid Highlight\}\}/);
  assert.ok(MD.includes("new MutationObserver(konuDurum).observe($('#konu-sayac')"), "her konu değişiminde");
});
test("inceleme 1) örnek seçiliyken biçim değişince yeni biçimin aynı sıradaki örneği yazılır; elle yazılan, geri yüklenen ve taslağı ekranda olan konu kalır", () => {
  for (const en of [false, true]) {
    const s = ornekSahne(en), kar = s.serit.map((b) => b.getAttribute("data-konu"));
    s.konu.value = kar[1]; s.ctx.yaz(true); assert.equal(s.konu.value, s.serit[1].getAttribute("data-konu")); assert.notEqual(s.konu.value, kar[1]); assert.equal(s.konu.olay, 1);
    s.ctx.konuDurum(); assert.equal(s.serit[1].getAttribute("aria-pressed"), "true", "şerit seçiliyle kalır");
    s.ctx.yaz(true); assert.equal(s.konu.olay, 1, "biçim aynıysa dokunmaz");
    s.ctx.yaz(false); assert.equal(s.konu.value, kar[1]);
    s.konu.value = kar[1] + " için"; s.ctx.yaz(true); assert.equal(s.konu.value, kar[1] + " için"); s.ctx.yaz(false);
    s.konu.value = ""; s.ctx.yaz(true); assert.equal(s.konu.value, ""); s.ctx.yaz(false);
    s.konu.value = kar[0]; s.ctx.bicimSessiz = true; s.ctx.yaz(true); assert.equal(s.konu.value, kar[0], "geri yükleme"); s.ctx.yaz(false); s.ctx.bicimSessiz = false;
    s.body.kip = "kompakt"; s.ctx.yaz(true); assert.equal(s.konu.value, kar[0], "sonuç ekranda");
  }
  assert.ok(MD.includes("var sira=ornekSira();metinYaz(BICIM_METIN,tek);ornekEsle(sira);konuDurum();"));
});
test("inceleme 3) aria-describedby yalnız görünen parçaları okutur; hatanın görünürlüğü de izlenir", () => {
  const s = ornekSahne(false), dby = (n, h) => { s.konu.value = "a".repeat(n); s.hata.hidden = !h; s.ctx.konuDurum(); return s.konu.getAttribute("aria-describedby"); };
  assert.equal(dby(0, false), "gs-konu-ipucu"); assert.equal(dby(0, true), "konu-hata");
  assert.equal(dby(250, false), "konu-sayac"); assert.equal(dby(320, true), "konu-sayac konu-hata"); assert.equal(dby(5, false), "gs-konu-ipucu");
  assert.ok(MD.includes("new MutationObserver(konuDurum).observe($('#konu-hata'),{attributes:true,attributeFilter:['hidden']})"));
});
test("inceleme 2, 4, 5, 7) Biçim 44 px ve tek satır; sayaç ipucunun satırında sağda; forced-colors'ta ek alt çizgi yok", () => {
  assert.match(kural(G + '.gs-bicim .ck-seg>[role="radio"]'), /^min-height:44px;/);
  assert.equal(kural(G + ".gs-bicim .ck-seg--tam"), "grid-auto-columns:auto"); /* dalga1f: her genişlikte; 320-360 EN iki satıra düşüyordu */
  assert.equal(kural(G + "#form .st-alt>*"), "grid-area:1/1"); assert.equal(kural(G + "#form .st-alt>#konu-sayac"), "justify-self:end");
  assert.equal(kural(G + "#form .st-alt:is([data-sayac],:has(>:is(.sayac-yakin,.sayac-uyari)))>#gs-konu-ipucu"), "visibility:hidden");
  assert.ok(GC.includes("@media not (forced-colors:active){" + G + '.gs-bicim .ck-seg>[role="radio"][aria-checked="true"]{'));
});
test("5.4) sayaç 240 karakterden (%80) sonra görünür; yakın/aşım sınıfı tek başına yeter", () => {
  const s = ornekSahne(false);
  for (const [n, v] of [[0, false], [239, false], [240, true], [330, true], [10, false]]) { s.konu.value = "a".repeat(n); s.ctx.konuDurum(); assert.equal(s.alt.a.has("data-sayac"), v, String(n)); }
  assert.equal(kural(G + "#form .st-alt:not([data-sayac])>#konu-sayac:not(.sayac-yakin,.sayac-uyari)"), "display:none");
});
test("3.3, 5.3) konu kutusu 2-6 satır büyür", () => {
  const b = kes(GC, "@supports (field-sizing:content){", "\n}");
  assert.match(b, /field-sizing:content;min-height:calc\(2lh \+ var\(--gs-konu-pay\)\);max-height:calc\(6lh \+ var\(--gs-konu-pay\)\)/);
  assert.match(b, /body\[data-studyo=gorsel\] #form \.st-konu\{/);
});
test("5.1, 5.2) ipucu açıklamanın başında; hata varken ipucu gizli", () => {
  for (const h of [TR, EN]) assert.match(h, /<textarea[^>]* id="konu"[^>]* aria-describedby="gs-konu-ipucu konu-sayac konu-hata">/);
  assert.equal(kural(G + "#form .st-alan:has(>#konu-hata:not([hidden])) #gs-konu-ipucu"), "display:none");
});
test("11.1, 12.2) boşluklar s2/s3; kütüphane satırının yeri notla ve not gizliyken aynı payı ayırır", () => {
  assert.match(kural(G + "#form .st-gorsel-not"), /^margin-top:var\(--s2\)/);
  assert.equal(kural(G + "#form .st-gorsel-eylem"), "margin:var(--s2) 0 var(--s3)");
  const k = GC.split("\n").filter((l) => l.startsWith("html[data-gs-kut]"));
  assert.equal(k.length, 2);
  assert.ok(k[0].endsWith("{--gs-kut-h:calc(16px + 2.25rem);margin-top:calc(var(--s2) + var(--s2) + var(--gs-kut-h))}"));
  assert.ok(k[1].includes(":has(>.st-gorsel-not[hidden])>.st-bolum{--gs-kut-h:calc(16px + 2.25rem);margin-bottom:calc(var(--s2) + var(--gs-kut-h))}"));
});
test("?v: sayfalar yeni sürümleri çağırır", () => {
  for (const h of [TR, EN]) for (const v of ["studyo-gorsel.css?v=f57", "studyo-medya.js?v=ap29", "studyo-kurgu.js?v=f101", "studyo-kurgu-ek.js?v=f49"]) assert.ok(h.includes(v), v);
  for (const h of [oku("video.html"), oku("en/video.html")]) for (const v of ["studyo-medya.js?v=ap29", "studyo-kurgu.js?v=f101", "studyo-kurgu-ek.js?v=f49"]) assert.ok(h.includes(v), v);
});
