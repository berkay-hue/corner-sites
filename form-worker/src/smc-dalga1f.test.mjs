// dalga1f — Shorts ve Görsel yazma alanı: geç hak yanıtında kayma, telefonda alt sayfa pencereleri, 320 px düzeni.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8"), sade = (p) => oku(p).replace(/\/\*[\s\S]*?\*\//g, "");
const JS = oku("assets/studyo-gorsel-erken.js"), KC = sade("assets/studyo.css"), VC = sade("assets/studyo-video.css"), GC = sade("assets/studyo-gorsel.css");
/* seçicili kuralın içinde durduğu @media koşulu ('' = medya dışında) */
function medya(css, parca) {
  const i = css.indexOf(parca); assert.ok(i > 0, parca); assert.equal(css.split(parca).length, 2, "tek yerde: " + parca);
  const yigin = []; let bas = 0;
  for (let k = 0; k < i; k++) { if (css[k] === "{") { yigin.push(css.slice(bas, k).trim()); bas = k + 1; } else if (css[k] === "}") { yigin.pop(); bas = k + 1; } else if (css[k] === ";") bas = k + 1; }
  return yigin.filter((x) => x.startsWith("@media")).join(" ");
}

/* ================= 1) kayma yer tutucusu ================= */
const TOK = "A".repeat(43), dur = () => new Promise((r) => setTimeout(r, 0));
const hak = (used) => ({ ok: true, left: 40, cap: 40, scope: "user", plan: "pro", month: { video_gorsel: { limit: 60, used } } });
function ac(o = {}) {
  const ozn = {}, din = {}, pen = {}, sure = [], iz = [], alan = {}; let ver, red;
  const soz = new Promise((a, b) => { ver = a; red = b; });
  const doc = { documentElement: { lang: "tr", setAttribute: (k, v) => { ozn[k] = v; iz.push("+" + k); }, removeAttribute: (k) => { if (k in ozn) iz.push("-" + k); delete ozn[k]; } },
    currentScript: { getAttribute: () => "shorts" }, activeElement: {}, getElementById: (k) => (k === "form" ? { contains: (x) => x === alan } : null), addEventListener: (k, f) => { din[k] = f; } };
  const depo = (m) => ({ getItem: (k) => (k in m ? m[k] : null) });
  const w = { document: doc, location: { search: o.arama || "" }, sessionStorage: depo({}), localStorage: depo(o.misafir ? {} : { "smc-oturum": TOK }),
    addEventListener: (k, f) => { pen[k] = f; }, setTimeout: (f, ms) => { sure.push({ f, ms }); return sure.length; }, clearTimeout: (i) => { if (i) sure[i - 1].bitti = true; },
    smcHakIstek: { ilk: () => soz } };
  w.window = w; vm.runInNewContext(JS, w);
  return { ozn, din, pen, sure, iz, ver, red, yaz: (v) => { doc.activeElement = v ? alan : {}; }, yolda: () => "data-gs-bekle" in ozn };
}

test("1a) işaret istekle birlikte konur; hak bittiyse duvarın yeri ayrılmadan kalkmaz", async () => {
  const a = ac(); assert.ok(a.yolda()); a.ver(hak(60)); await dur();
  assert.ok(!a.yolda()); assert.equal(a.ozn["data-gs-duvar"], "plan");
  assert.deepEqual(a.iz, ["+data-gs-bekle", "+data-gs-duvar", "-data-gs-bekle"]); assert.equal(a.sure[0].bitti, true);
});
test("1b) hak varsa, yanıt hatalıysa, kabuk önce davrandıysa ve bfcache dönüşünde kalkar", async () => {
  const b = ac(); b.ver(hak(5)); await dur(); assert.ok(!b.yolda()); assert.equal(b.ozn["data-gs-duvar"], undefined);
  for (const r of [null, { ok: false, left: 0 }]) { const x = ac(); x.ver(r); await dur(); assert.ok(!x.yolda()); }
  const h = ac(); h.red(new Error("ag")); await dur(); assert.ok(!h.yolda());
  const k = ac(); k.din["studyo:hak"](); assert.ok(!k.yolda()); k.ver(hak(60)); await dur(); assert.equal(k.ozn["data-gs-duvar"], undefined);
  const p = ac(); p.pen.pageshow({ persisted: true }); assert.ok(!p.yolda());
});
test("1c) yanıt hiç gelmezse 15 sn sonra kalkar; girişsiz sayfada ve taslakla açılışta hiç konmaz", () => {
  const a = ac(); assert.equal(a.sure[0].ms, 15000); a.sure[0].f(); assert.ok(!a.yolda());
  assert.ok(!ac({ misafir: true }).yolda()); assert.ok(!ac({ arama: "?taslak=3" }).yolda());
});
test("1d) kişi yazarken hak bitti yanıtı gelirse kutu çizilmeden bekler, kabuk duvarı gösterince kalkar", async () => {
  const a = ac(); a.yaz(true); a.ver(hak(60)); await dur(); assert.ok(a.yolda()); assert.equal(a.ozn["data-gs-duvar"], undefined);
  a.din["studyo:hak"](); assert.ok(!a.yolda());
  const b = ac(); b.yaz(true); b.ver(hak(5)); await dur(); assert.ok(!b.yolda());
});
test("1e) Video CSS'i yalnız <1024 px'te ve yalnız boş önizlemeyi gizler; form gizlenmez, duvar iskeleti durur", () => {
  const k = 'html[data-gs-bekle] body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik .st-izgara>.st-onizle:has(>#d-bos:not([hidden])){display:none}';
  assert.match(medya(VC, k), /max-width:1023px/); assert.equal(VC.split("data-gs-bekle").length, 3);
  // tas5: ikinci geçiş, gizlenen sahnenin yerini tutan kuraldır (yer kayması .42 -> 0)
  assert.match(VC, /@media \(min-height:561px\)\{html\[data-gs-bekle\] body\[data-studyo="video"\]:not\(\[data-kip="kompakt"\]\) #icerik \.st-izgara::before\{/);
  assert.ok(VC.includes('html[data-gs-duvar] body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik .st-izgara>.st-onizle:has(>#d-duvar[hidden]){order:-1;position:relative}'));
  for (const p of ["video.html", "en/video.html"]) { const h = oku(p); assert.match(h, /id="d-bos"/, p); assert.ok(h.indexOf("studyo-gorsel-erken.js?v=f6") < h.indexOf("<body"), p); }
});

/* ================= 2) alt sayfa ================= */
test("2) telefonda ses, teklif ve stok pencereleri alttan açılır: boy içerik kadar, tavanı ekran; auto olsa inset:0 pencereyi üstte bırakırdı", () => {
  const k = "dialog.ses-dlg,dialog#teklif,dialog.kr-stok-dlg{width:100%;max-width:none;height:fit-content;max-height:calc(100dvh - var(--s5));margin:auto 0 0;";
  const m = medya(KC, k); assert.match(m, /max-width:\d+px/);
  const son = KC.indexOf("dialog.kr-stok-dlg{height:calc(100dvh - var(--s5))}"); assert.ok(son > KC.indexOf(k), "stok penceresi tam boy kalır");
});

/* ================= 3-5) dar ekran ================= */
test("3) Görsel biçim sütunları her genişlikte metne göre", () => {
  assert.equal(medya(GC, "body[data-studyo=gorsel] .gs-bicim .ck-seg--tam{grid-auto-columns:auto}"), "");
});
test("4, 5) dar telefon: brif düğmeleri tek satırda ikon (tas4); ≤389 süre sürgünün altında, sürgü aradaki yeri doldurur (360 ve 375 px'lik telefonlar dahil)", () => {
  const V = 'body[data-studyo="video"] #icerik ';
  /* tas4: <1024'te brif düğmeleri 44 px ikon düğme, sıra her genişlikte tek satır */
  assert.ok(VC.includes(V + ".st-brif-eylem .btn{display:inline-flex;flex:none;") && VC.includes(V + ".st-brif-eylem{flex:none;flex-wrap:nowrap;gap:0}"));
  for (const k of [".kr-kontrol{display:grid;grid-template-columns:auto minmax(0,1fr);grid-auto-columns:auto;grid-auto-flow:column}",
    ".kr-kontrol>.kr-kaydir{grid-column:2;align-self:start;width:100%;margin-block:calc(0px - var(--s2)) var(--s2)}", ".kr-kontrol>.kr-saat{grid-column:2;place-self:end center;pointer-events:none}"])
    assert.equal(medya(VC, V + k), "@media (max-width:389px)", k);
});
