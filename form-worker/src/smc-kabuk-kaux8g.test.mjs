// kaux8g — /video ve /en/video, <1024 px, hakkı bitmiş hesap: duvarın yeri baştan ayrılır, form aşağı kaymaz (Görsel kaux8f ile aynı betik).
// Ek: "Kütüphanemi kullan" satırının yeri iki sayfada da satır eklenene dek ayrılır, stil bölümü inmez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/studyo-gorsel-erken.js"), CSS = oku("assets/studyo-video.css"), GCSS = oku("assets/studyo-gorsel.css"), KABUK = oku("assets/studyo-kabuk.js");
const SAYFA = [["video.html", oku("video.html")], ["en/video.html", oku("en/video.html")]];
const TOK = "A".repeat(43), dur = () => new Promise((r) => setTimeout(r, 0));
const ay = (limit, used, ek) => ({ video_gorsel: { limit, used, ...(ek != null && { ek }) } });
const BITTI = { ok: true, left: 40, cap: 40, scope: "user", plan: "pro", month: ay(60, 60) };
const HAKLI = { ...BITTI, month: ay(60, 5) };

async function ac(yanit, o = {}) {
  const ozn = {}, din = {}, sayac = { ilk: 0, fetch: 0 }, sure = [], depo = (m) => ({ getItem: (k) => (k in m ? m[k] : null) });
  const alan = {}, form = { contains: (x) => x === alan };
  const doc = {
    currentScript: o.betiksiz ? null : { getAttribute: (k) => (k === "data-son" ? (o.dataSon === undefined ? "video" : o.dataSon) : null) },
    documentElement: { lang: o.dil || "tr", setAttribute: (k, v) => { ozn[k] = v; }, removeAttribute: (k) => { delete ozn[k]; } },
    activeElement: o.odak ? alan : {}, getElementById: (k) => (k === "form" ? form : null), addEventListener: (k, f) => { din[k] = f; },
  };
  const w = {
    document: doc, location: { search: o.arama || "" }, sessionStorage: depo({}), localStorage: depo({ ...(o.misafir ? {} : { "smc-oturum": TOK }), ...(o.kayit || {}) }),
    addEventListener: () => {}, fetch: () => { sayac.fetch++; return new Promise(() => {}); },
    setTimeout: (f, ms) => { sure.push({ f, ms }); return sure.length; }, clearTimeout: () => {},
    smcHakIstek: { ilk: () => { sayac.ilk++; return Promise.resolve(yanit); } },
  };
  w.window = w; vm.runInNewContext(JS, w); await dur();
  return { al: () => ozn["data-gs-duvar"], kut: () => "data-gs-kut" in ozn, odakla: (v) => { doc.activeElement = v ? alan : {}; }, din, sayac, sure };
}

test("1) iki Video sayfasında ortak betik giris-kapisi.js'ten hemen sonra, eşzamanlı ve data-son=video ile; ?v'ler yeni", () => {
  for (const [ad, h] of SAYFA) {
    assert.match(h, /<script src="\/assets\/giris-kapisi\.js\?v=\w+"[^>]*><\/script>\n<script src="\/assets\/studyo-gorsel-erken\.js\?v=f6" data-son="video"><\/script>/, ad);
    assert.equal(h.split("studyo-gorsel-erken.js").length, 2, ad); assert.ok(h.indexOf("studyo-gorsel-erken.js") < h.indexOf("<body"), ad);
    assert.ok(h.includes('/assets/studyo-video.css?v=f60"'), ad); assert.ok(!/studyo-video\.css\?v=f(\d|[1234]\d|5[0-3])"/.test(h), ad);
    assert.match(h, /id="d-duvar" hidden/, ad);
  }
  for (const p of ["gorsel.html", "en/visual.html"]) assert.ok(!/studyo-gorsel-erken\.js\?v=f6" data-son/.test(oku(p)), p);
});

test("2) son sonuç kaydı sayfanın kendi anahtarından okunur: Video kaydı Video'yu, Görsel kaydı Görsel'i etkiler", async () => {
  const son = JSON.stringify({ v: 1, ts: Date.now() - 1000, lang: "tr", r: { drafts: [{}] } });
  assert.equal((await ac(BITTI, { kayit: { "studyo-son-video": son } })).al(), undefined);
  assert.equal((await ac(BITTI, { kayit: { "studyo-son-carousel": son } })).al(), "plan");
  assert.equal((await ac(BITTI, { kayit: { "studyo-son-carousel": son }, dataSon: null })).al(), undefined);
  assert.equal((await ac(BITTI, { kayit: { "studyo-son-carousel": son }, betiksiz: true })).al(), undefined);
  assert.ok(KABUK.includes("'studyo-son-'"), "anahtar kabukla aynı"); assert.match(oku("video.html"), /data-studyo="video"/);
});

test("3) hakkı olan, yönetici ve misafirde duvar yeri ayrılmaz; istek yok; 15 sn yedek, yazan kişi beklenir", async () => {
  for (const r of [HAKLI, { ...BITTI, month: ay(60, 60, 3) }, { ...BITTI, left: 9999, unlimited: true, month: { video_gorsel: { limit: null, used: 90, sinirsiz: true } } }]) assert.equal((await ac(r)).al(), undefined);
  const m = await ac({ ...BITTI, kutuphane: true }, { misafir: true }); assert.equal(m.al(), undefined); assert.equal(m.kut(), false); assert.equal(m.sayac.ilk, 0);
  const a = await ac(BITTI); assert.equal(a.al(), "plan"); assert.equal(a.sayac.fetch, 0); assert.equal(a.sayac.ilk, 1); assert.equal(a.sure[0].ms, 15000);
  a.odakla(true); a.sure[0].f(); assert.equal(a.al(), "plan"); a.odakla(false); a.sure[1].f(); assert.equal(a.al(), undefined);
});

test("4) kapsam kuralı kabuğun Video'daki kuralıyla aynı", async () => {
  const al = (ad) => { const i = KABUK.indexOf("\nfunction " + ad + "("); assert.ok(i > 0, ad); let n = 0; for (let k = KABUK.indexOf("{", i); ; k++) { if (KABUK[k] === "{") n++; else if (KABUK[k] === "}" && !--n) return KABUK.slice(i, k + 1); } };
  const src = KABUK.match(/\nvar AY_TUR=\{[^}]*\};/)[0] + al("ayBilgi") + al("hakAl") + al("duvarSc");
  const yol = oku("assets/studyo-medya.js").match(/kind:KIND,yol:'(\/gen\/\w+)'/)[1];
  const kabuk = (r) => vm.runInNewContext(`var cfg={yol:${JSON.stringify(yol)}},D={hakScope:''};function planlaGoster(){}function stokDenemeAl(){}${src};hakAl(r);typeof D.left==='number'&&D.left<=0?duvarSc():''`, { r });
  let dolu = 0;
  for (const left of [0, 40]) for (const scope of [undefined, "user", "plan", "global"]) for (const plan of ["anon", "demo", "pro"])
    for (const month of [undefined, ay(60, 60), ay(60, 59), ay(60, 60, 2), ay(null, 5)]) for (const ek of [{}, { trial_ended: true }, { login_required: true }]) {
      const r = { ok: true, left, plan, ...(scope && { scope }), ...(month && { month }), ...ek }, k = kabuk(r);
      assert.equal((await ac(r)).al() || "", k, JSON.stringify(r)); if (k) dolu++;
    }
  assert.ok(dolu > 50);
});

test("5) Kütüphane satırının yeri yalnız kutuphane===true hesapta ayrılır ve 15 sn sonra her durumda bırakılır", async () => {
  for (const k of [false, undefined, null, 1, "true"]) assert.equal((await ac({ ...HAKLI, kutuphane: k })).kut(), false, String(k));
  assert.equal((await ac({ ok: false, kutuphane: true })).kut(), false);
  assert.equal((await ac({ ...HAKLI, kutuphane: true }, { odak: true })).kut(), false, "yazarken form kaymaz");
  const a = await ac({ ...HAKLI, kutuphane: true }); assert.equal(a.kut(), true); assert.equal(a.al(), undefined); assert.equal(a.sure[0].ms, 15000);
  a.odakla(true); a.sure[0].f(); assert.equal(a.kut(), true); a.odakla(false); a.sure[1].f(); assert.equal(a.kut(), false);
  const b = await ac({ ...BITTI, kutuphane: true }); assert.equal(b.kut(), true); assert.equal(b.al(), "plan");
  /* satır eklenince CSS yeri aynı karede bırakır; satırın adı medya betiğindekiyle aynı */
  assert.ok(oku("assets/studyo-medya.js").includes("el('div','st-kut-sira')"));
  for (const [c, g] of [[CSS, "video"], [GCSS, "gorsel"]]) {
    const hep = c.split("\n").filter((l) => l.startsWith("html[data-gs-kut]")), k = hep.filter((l) => !l.includes(".st-gorsel-not[hidden]")); assert.equal(k.length, 1, g);
    /* gk2ux1: Görsel'de not gizliyken (Görselsiz) aynı yer segmentin altında ayrılır */
    assert.equal(hep.length, g === "gorsel" ? 2 : 1, g);
    /* tas1/tas2: Kısa video ve Görsel'de satır artık tek dokunma boyu; ayrılan yer de o kadar */
    assert.match(k[0], g === "video" || g === "gorsel" ? /#gorsel-secim:not\(:has\(\.st-kut-sira\)\) \.st-gorsel-not\{--(vd|gs)-kut-h:var\(--dokunma\);margin-top:calc\(/
      : /#gorsel-secim:not\(:has\(\.st-kut-sira\)\) \.st-gorsel-not\{--\w\w-kut-h:calc\(1[68]px \+ 2\.25rem\);margin-top:calc\(/, g); assert.ok(k[0].includes("data-studyo"), g);
  }
});

test("6) duvarın yeri yalnız <1024 px'te ve işaret varken ayrılır; her kapsam ve dilin boyu var; hareket ve renk tercihleri gözetilir", () => {
  const D = CSS.replace(/\/\*[\s\S]*?\*\//g, ""), parca = []; let i = 0;
  while ((i = D.indexOf("@media", i)) >= 0) { let n = 0, k = D.indexOf("{", i); for (; ; k++) { if (D[k] === "{") n++; else if (D[k] === "}" && !--n) break; } parca.push(D.slice(i, k + 1)); i = k + 1; }
  const bizim = parca.filter((p) => p.includes("data-gs-duvar"));
  assert.equal(bizim.join("").split("data-gs-duvar").length, D.split("data-gs-duvar").length, "medya sorgusu dışında kural yok");
  for (const p of bizim) { const m = p.slice(0, p.indexOf("{")).match(/max-width:(\d+)px/); assert.ok(m && +m[1] <= 1023, p.slice(0, 80)); }
  const b = bizim[0];
  assert.match(b, /\.st-onizle:has\(>#d-duvar\[hidden\]\)\{order:-1;position:relative\}/); assert.match(b, /::before\{content:"";[^}]*height:var\(--vd-duvar-h\)/);
  const hep = bizim.join("");
  for (const dil of ["tr", "en"]) for (const k of ["plan", "user", "global", "demo", "deneme"]) assert.ok(hep.includes(`html[lang=${dil}][data-gs-duvar=${k}]`), dil + " " + k);
  assert.ok(D.includes(".st-onizle:has(>:is(#d-hata,#d-duvar):not([hidden])){order:-1}"), "duvar gelince sırayı veren eski kural durur");
  assert.ok(bizim.some((p) => /prefers-reduced-motion:reduce/.test(p) && /animation:none/.test(p))); assert.ok(bizim.some((p) => /forced-colors:active/.test(p) && /GrayText/.test(p)));
});
