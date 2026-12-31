// kaux8f — /gorsel ve /en/visual, <1024 px, hakkı bitmiş hesap: hak duvarının yeri baştan ayrılır, form aşağı kaymaz.
// studyo-gorsel-erken.js açılıştaki hak yanıtını giris-kapisi.js'ten okur (yeni istek yok) ve <html data-gs-duvar> yazar; yer CSS'te ayrılır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/studyo-gorsel-erken.js"), CSS = oku("assets/studyo-gorsel.css"), KABUK = oku("assets/studyo-kabuk.js");
const SAYFA = [["gorsel.html", oku("gorsel.html")], ["en/visual.html", oku("en/visual.html")]];
const TOK = "A".repeat(43), dur = () => new Promise((r) => setTimeout(r, 0));

const ay = (limit, used, ek) => ({ video_gorsel: { limit, used, ...(ek != null && { ek }) }, linkedin_blog: { limit: 60, used: 0 } });
const BITTI = { ok: true, left: 40, cap: 40, scope: "user", plan: "pro", month: ay(60, 60) };

async function ac(yanit, o = {}) {
  const ozn = {}, din = {}, pen = {}, sayac = { ilk: 0, fetch: 0 }, sure = [];
  const depo = (m) => ({ getItem: (k) => (k in m ? m[k] : null) });
  const alan = {}, form = { contains: (x) => x === alan };
  const doc = {
    documentElement: { lang: o.dil || "tr", setAttribute: (k, v) => { ozn[k] = v; }, removeAttribute: (k) => { delete ozn[k]; } },
    activeElement: o.odak ? alan : {}, getElementById: (k) => (k === "form" ? form : null), addEventListener: (k, f) => { din[k] = f; },
  };
  const w = {
    document: doc, location: { search: o.arama || "" }, sessionStorage: depo(o.oturum || {}),
    localStorage: depo({ ...(o.misafir ? {} : { "smc-oturum": TOK }), ...(o.son && { "studyo-son-carousel": JSON.stringify(o.son) }) }),
    addEventListener: (k, f) => { pen[k] = f; }, fetch: () => { sayac.fetch++; return new Promise(() => {}); },
    setTimeout: (f, ms) => { sure.push({ f, ms }); return sure.length; }, clearTimeout: (i) => { if (i) sure[i - 1].bitti = true; },
  };
  w.window = w;
  if (!o.istekYok) w.smcHakIstek = Object.assign(() => ({}), { ilk: (t) => { sayac.ilk++; assert.equal(t, TOK); return yanit === null ? null : yanit instanceof Error ? Promise.reject(yanit) : o.gec ? o.gec.then(() => yanit) : Promise.resolve(yanit); } });
  vm.runInNewContext(JS, w); if (!o.gec) await dur();
  return { odakla: (v) => { doc.activeElement = v ? alan : {}; }, al: () => ozn["data-gs-duvar"], din, pen, sayac, get sure() { return sure.slice(1); } }; /* ilk süre dalga1f'nin data-gs-bekle işaretinin */
}

/* ================= sayfa ================= */
test("1) iki sayfada betik giris-kapisi.js'ten hemen sonra, gövdeden önce ve eşzamanlı; Video'da aynı betik (kaux8g), Studio'da yok", () => {
  assert.ok(existsSync(new URL("assets/studyo-gorsel-erken.js", S)));
  for (const [ad, h] of SAYFA) {
    assert.match(h, /<script src="\/assets\/giris-kapisi\.js\?v=\w+"[^>]*><\/script>\n<script src="\/assets\/studyo-gorsel-erken\.js\?v=f6"><\/script>/, ad);
    assert.equal(h.split("studyo-gorsel-erken.js").length, 2, ad);
    assert.ok(h.indexOf("studyo-gorsel-erken.js") < h.indexOf("<body"), ad);
    assert.ok(h.includes('/assets/studyo-gorsel.css?v=f62"'), ad); assert.ok(!/studyo-gorsel\.css\?v=f2[0-7]"|studyo-gorsel-erken\.js\?v=f[1-5]"/.test(h), ad);
    /* duvar formdan sonraki .st-onizle'nin doğrudan çocuğu ve gizli başlar: iskelet kuralı buna dayanır */
    assert.match(h, /class="st-yuzey st-durum-k" id="d-duvar" hidden/, ad);
  }
  for (const p of ["index.html", "en/index.html"]) assert.ok(!oku(p).includes("studyo-gorsel-erken"), p);
});

/* ================= davranış ================= */
test("2) hak bittiyse kapsam yazılır; hakkı olan, yönetici ve ek haklı hesapta hiç yazılmaz", async () => {
  assert.equal((await ac(BITTI)).al(), "plan");
  assert.equal((await ac({ ...BITTI, plan: "demo" })).al(), "demo");
  assert.equal((await ac({ ...BITTI, left: 0, month: ay(60, 5) })).al(), "user");
  assert.equal((await ac({ ...BITTI, left: 0, scope: "global", month: ay(60, 5) })).al(), "global");
  assert.equal((await ac({ ...BITTI, trial_ended: true })).al(), "deneme");
  for (const r of [{ ...BITTI, month: ay(60, 59) }, { ...BITTI, month: ay(60, 60, 3) }, { ...BITTI, month: ay(null, 90) }, { ...BITTI, left: 9999, yonetici: true, unlimited: true, month: { video_gorsel: { limit: null, used: 90, sinirsiz: true } } }, { ok: true }, { ok: false, left: 0 }, null])
    assert.equal((await ac(r)).al(), undefined, JSON.stringify(r));
});

test("3) misafirde ve son sonuç açılacaksa hak yanıtına bakılmaz; hata ve eski giris-kapisi.js sessiz geçer", async () => {
  const m = await ac(BITTI, { misafir: true }); assert.equal(m.sayac.ilk, 0); assert.equal(m.al(), undefined);
  assert.equal((await ac(BITTI, { arama: "?taslak=12" })).al(), undefined);
  assert.equal((await ac(BITTI, { arama: "?draft=12" })).al(), undefined);
  const son = { v: 1, ts: Date.now() - 1000, lang: "tr", r: { drafts: [{}] } };
  assert.equal((await ac(BITTI, { son })).al(), undefined);
  assert.equal((await ac(BITTI, { son, dil: "en" })).al(), "plan", "öteki dilin sonucu açılmaz, duvar gelir");
  assert.equal((await ac(BITTI, { son: { ...son, ts: Date.now() - 4 * 864e5 } })).al(), "plan", "süresi geçmiş sonuç açılmaz");
  assert.equal((await ac(new Error("ag"))).al(), undefined);
  assert.equal((await ac(BITTI, { istekYok: true })).al(), undefined);
  assert.equal((await ac(BITTI, { misafir: true, oturum: { "smc-oturum": JSON.stringify({ token: TOK }) } })).al(), "plan", "eski JSON biçimi");
});

test("4) yer tutucu biter: kabuk hakkı öğrenince, bfcache dönüşünde, kabuk hiç gelmezse 15 sn sonra (yazan kişi beklenir)", async () => {
  const a = await ac(BITTI); a.din["studyo:hak"](); assert.equal(a.al(), undefined); assert.equal(a.sure[0].bitti, true);
  const b = await ac(BITTI); b.pen.pageshow({ persisted: false }); assert.equal(b.al(), "plan"); b.pen.pageshow({ persisted: true }); assert.equal(b.al(), undefined);
  const c = await ac(BITTI); assert.equal(c.sure[0].ms, 15000); c.sure[0].f(); assert.equal(c.al(), undefined);
  /* süre dolduğunda kişi formda yazıyorsa iskelet kalır, yazmayı bitirince kalkar */
  const y = await ac(BITTI); y.odakla(true); y.sure[0].f(); assert.equal(y.al(), "plan"); assert.equal(y.sure[1].ms, 1000);
  y.odakla(false); y.sure[1].f(); assert.equal(y.al(), undefined); assert.equal(y.sure.length, 2);
  /* kabuk yanıttan önce davrandıysa geç gelen yanıt işareti geri getirmez */
  let ver; const gec = new Promise((r) => { ver = r; }), d = await ac(BITTI, { gec }); d.din["studyo:hak"](); ver(); await dur(); assert.equal(d.al(), undefined);
});

test("5) kişi formda yazıyorsa geç gelen yanıt formu altından çekmez; hiçbir durumda yeni istek atılmaz", async () => {
  assert.equal((await ac(BITTI, { odak: true })).al(), undefined);
  const a = await ac(BITTI); assert.equal(a.sayac.fetch, 0); assert.equal(a.sayac.ilk, 1);
  assert.ok(!/fetch|XMLHttp|setItem|innerHTML|\.style/.test(JS));
});

test("6) kapsam kuralı kabuğunkiyle aynı: hakAl + ayBilgi + duvarSc aynı yanıtlarda aynı sonucu verir", async () => {
  const al = (ad) => { const i = KABUK.indexOf("\nfunction " + ad + "("); assert.ok(i > 0, ad); let n = 0, j = KABUK.indexOf("{", i); for (let k = j; ; k++) { if (KABUK[k] === "{") n++; else if (KABUK[k] === "}" && !--n) return KABUK.slice(i, k + 1); } };
  const tur = KABUK.match(/\nvar AY_TUR=\{[^}]*\};/)[0], src = tur + al("ayBilgi") + al("hakAl") + al("duvarSc");
  const kabuk = (r) => vm.runInNewContext(`var cfg={yol:'/gen/instagram'},D={hakScope:''};function planlaGoster(){}function stokDenemeAl(){}${src};hakAl(r);typeof D.left==='number'&&D.left<=0?duvarSc():''`, { r });
  let n = 0, dolu = 0;
  for (const left of [0, 1, 40]) for (const scope of [undefined, "user", "plan", "global", "baska"]) for (const plan of ["anon", "demo", "basic", "pro", undefined])
    for (const month of [undefined, null, ay(60, 60), ay(60, 59), ay(60, 60, 2), ay(60, 90), ay(null, 5), {}]) for (const ek of [{}, { trial_ended: true }, { login_required: true }, { trial_ended: false, login_required: false }]) {
      const r = { ok: true, left, plan, ...(scope && { scope }), ...(month !== undefined && { month }), ...ek }, k = kabuk(r);
      assert.equal((await ac(r)).al() || "", k, JSON.stringify(r)); n++; if (k) dolu++;
    }
  assert.ok(n > 1000 && dolu > 300);
});

/* ================= yer ================= */
test("7) yer yalnız <1024 px'te ve işaret varken ayrılır; son yerleşimin gkux6 kuralları durur", () => {
  const D = CSS.replace(/\/\*[\s\S]*?\*\//g, ""), parca = []; let i = 0;
  while ((i = D.indexOf("@media", i)) >= 0) { let n = 0, k = D.indexOf("{", i); for (; ; k++) { if (D[k] === "{") n++; else if (D[k] === "}" && !--n) break; } parca.push(D.slice(i, k + 1)); i = k + 1; }
  const bizim = parca.filter((p) => p.includes("data-gs-duvar"));
  assert.ok(bizim.length >= 5);
  for (const p of bizim) assert.match(p.slice(0, p.indexOf("{")), /max-width:(1023|379|349)px/);
  /* tas2: tek istisna, hak bitmişken örnek sahnenin her genişlikte gizlenmesi */
  let dis = D; for (const p of parca) dis = dis.replace(p, "");
  const disK = dis.split("}").filter((r) => r.includes("data-gs-duvar")).map((r) => r.trim());
  assert.equal(disK.length, 1); assert.match(disK[0], /^html\[data-gs-duvar\][^{]*#d-bos\{display:none$/);
  /* gk2ux1: ilk blok artık "boş önizleme <1024'te yok" kuralının :not([data-gs-duvar]) dışlaması; iskelet kuralları kendi bloğunda */
  const b = bizim.find((p) => p.includes("--gs-duvar-h")); assert.ok(b);
  assert.match(b, /\.st-onizle:has\(>#d-duvar\[hidden\]\)\{order:-1;position:relative\}/);
  assert.match(b, /::before\{content:"";[^}]*height:var\(--gs-duvar-h\)/);
  assert.match(b, /#form \.gs-bant\{position:static\}/);
  assert.ok(D.includes('main#icerik .st-izgara>.st-onizle:has(>:is(#d-hata,#d-duvar):not([hidden])){order:-1}'), "gkux6 kararı durur");
  assert.ok(bizim.some((p) => /prefers-reduced-motion:reduce/.test(p) && /animation:none/.test(p)));
  assert.ok(bizim.some((p) => /forced-colors:active/.test(p)));
});
