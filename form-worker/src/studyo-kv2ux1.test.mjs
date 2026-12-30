// node --test src/studyo-kv2ux1.test.mjs — 29.12 Kısa video kv2ux1: sonuç ilk ekranı ve oynatıcı. Ağ yok.
// (1.1) Oynat dairesi 48 px; yeri sahnelerin yazı kutularına göre hesaplanır (studyo-kurgu.js daireYer/daireYaz), kanca metnini örtmez.
// (1.2) ≤600: "Önizleme" başlığı yalnız ekran okuyucuda, Geçmiş notu tek satır (TR), pay 360 px: İndir ilk ekranda.
// (1.3) "5 sahne · 15 sn" ipucu yazısında. (1.4) Geniş ekranda sahne şeridi sarmalı ızgara, kare 120 px, süre karenin altında.
// (1.5) forced-colors'ta kaydırıcı izi. (2.1/2.2) Tam ekran koyu, kontroller en çok 480 px; yalnız Video. (8.3) "Yeni taslak" ile "…" arası --s2.
// ?v: studyo-kurgu.css f31, studyo-kurgu.js f67 (Video + Görsel), studyo-video.css f44 (Video).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const KC = temiz(oku("assets/studyo-kurgu.css")), VC = temiz(oku("assets/studyo-video.css")), KU = oku("assets/studyo-kurgu.js");
const V = 'body[data-studyo="video"] #icerik ', SK = V + ".st-onizle .kr-sahne-k";

function medya(css, bas) {
  const sonuc = [];
  for (let k = css.indexOf(bas); k >= 0; k = css.indexOf(bas, k + 1)) {
    const j = css.indexOf("{", k); let der = 0;
    for (let m = j; m < css.length; m++) { if (css[m] === "{") der++; else if (css[m] === "}" && --der === 0) { sonuc.push(css.slice(j + 1, m)); break; } }
  }
  return sonuc.join("\n");
}
function islev(src, ad) {
  const i = src.indexOf("function " + ad + "(");
  assert.ok(i >= 0, "işlev yok: " + ad);
  let der = 0;
  for (let m = src.indexOf("{", i); m < src.length; m++) { if (src[m] === "{") der++; else if (src[m] === "}" && --der === 0) return src.slice(i, m + 1); }
  throw new Error("kapanmayan işlev: " + ad);
}
const daireYer = vm.runInNewContext("(" + islev(KU, "daireYer") + ")");
const G = 270, Y = 480, C = 48, ET = { g: 124, y: 24, ara: 8 };
/* daire (ve etiket) kutusu ile yazının kesişim alanı */
function kesisim(s, kutular, e) {
  const cx = G * s.x / 100, cy = Y * s.y / 100, k = [[cx - C / 2, cy - C / 2, cx + C / 2, cy + C / 2]];
  if (e) k.push([cx - e.g / 2, cy + C / 2, cx + e.g / 2, cy + C / 2 + e.ara + e.y]);
  let o = 0;
  for (const a of k) for (const b of kutular.flat()) o += Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return o;
}

test("1.1 daireYer: yazı yoksa ortada; ortadaki yazıdan kaçar ve yatayda ortada kalır; etiket de yazıya binmez", () => {
  const bos = daireYer([[]], G, Y, C, null);
  assert.deepEqual([bos.x, bos.y, bos.o], [50, 50, 0]);
  const kanca = [[[20, 180, 250, 300]]];
  assert.ok(kesisim({ x: 50, y: 50 }, kanca) > 0, "taban: ortadaki daire kancayı örtüyordu");
  for (const e of [null, ET]) {
    const s = daireYer(kanca, G, Y, C, e);
    assert.equal(s.o, 0); assert.equal(kesisim(s, kanca, e), 0); assert.equal(s.x, 50, "yatayda ortada");
  }
});
test("1.1 daireYer: bütün sahnelerin yazısı birlikte gözetilir; çerçeveden taşmaz; yer yoksa en az örteni verir", () => {
  const sahneler = [[[20, 180, 250, 300]], [[20, 310, 250, 460]], [[20, 20, 250, 90]]];
  const s = daireYer(sahneler, G, Y, C, null);
  assert.equal(kesisim(s, sahneler), 0, JSON.stringify(s));
  /* boş yer kenarda: daire yine çerçevenin 8 px içinde */
  const k = daireYer([[[0, 0, 270, 400]]], G, Y, C, null);
  assert.equal(k.o, 0); assert.ok(Y * k.y / 100 + C / 2 <= Y - 8);
  /* tamamen dolu: ince satırın üstü, kalın satırdan yeğ */
  const dolu = [[[0, 0, 270, 380], [100, 380, 170, 480]]];
  const d = daireYer(dolu, G, Y, C, null);
  assert.ok(d.o < daireYer([[[0, 0, 270, 480]]], G, Y, C, null).o);
  /* çok küçük çerçeve: hata yok, orta */
  assert.deepEqual([daireYer([[]], 40, 40, C, null).x, daireYer([[]], 40, 40, C, null).y], [50, 50]);
});
test("1.1 daireYaz: yalnız Video'da ve düğme görünürken; önce bütün sahneler, sonra duran sahne, etiket sığmazsa yalnız daire", () => {
  const kos = (o = {}) => {
    const yaz = {}, cagri = [];
    const ctx = { VID: true, st: { oynat: { time: 0 } }, sahneNo: () => 0, yaziKutulari: () => [[[0.1, 0.4, 0.9, 0.6]], [[0.1, 0.7, 0.9, 0.9]]],
      R: { cerceve: { clientWidth: G, clientHeight: Y }, buyuk: { hidden: false, offsetWidth: C, hasAttribute: () => true, style: { setProperty: (k, v) => { yaz[k] = v; } } } },
      daireYer: (...a) => { cagri.push([a[0].length, !!a[4]]); return o.sahte ? { o: 9, x: 1, y: 2 } : daireYer(...a); } };
    Object.assign(ctx, o.ctx); if (o.gizli) ctx.R.buyuk.hidden = true;
    vm.runInNewContext(islev(KU, "daireYaz") + ";daireYaz();", ctx);
    return { yaz, cagri };
  };
  const a = kos(); assert.equal(a.cagri.length, 1); assert.match(a.yaz["--kr-x"], /^\d+%$/); assert.match(a.yaz["--kr-y"], /^\d+%$/);
  assert.deepEqual(kos({ sahte: true }).cagri, [[2, true], [1, true], [2, false], [1, false]]);
  assert.deepEqual(kos({ ctx: { VID: false } }).yaz, {}, "Görsel"); assert.deepEqual(kos({ gizli: true }).yaz, {}, "oynarken");
});
test("1.1 daire: 48 px (dokunma hedefi), yer değişkenden, yedeği orta; yer hazır olunca, durunca, sahne ve içerik değişince yazılır", () => {
  assert.ok(KC.includes(".kr-buyuk{position:absolute;left:var(--kr-x,50%);top:var(--kr-y,50%);display:grid;place-items:center;width:calc(var(--s8) + var(--s2));height:calc(var(--s8) + var(--s2));margin:calc(0px - var(--s6)) 0 0 calc(0px - var(--s6));"));
  for (const ad of ["hazir", "oynatYaz", "guncelle"]) assert.ok(islev(KU, ad).includes("daireYaz();"), ad);
  assert.ok(islev(KU, "zamanda").includes("if(st.oynat&&!st.oynat.playing)daireYaz()"), "oynarken hesap yok");
  assert.match(KU, /R\.ro=new ResizeObserver\(function\(\)\{[^\n]*daireYaz\(\)/);
});
test("1.1 yaziKutulari: motorun çizdiği her görünür yazının kutusu (0–1); saydam ve boş yazı sayılmaz; aynı içerikte yeniden çizilmez", () => {
  let cizim = 0; const anlar = [];
  const cv = () => { const c = { globalAlpha: 1, fillText() {}, measureText: () => ({ actualBoundingBoxLeft: 0, actualBoundingBoxRight: 180, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 0 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }; return { getContext: () => c }; };
  const ctx = { st: { t: { template: "x", aspect: "9:16" }, basla: [0], sahneler: [{ text: "a", secs: 3 }] }, marka: {}, R: {}, el: cv, proje: () => ({}), oturan: () => 2,
    M: { aspects: { "9:16": [1080, 1920] }, draw(c, p, z) { cizim++; c.globalAlpha = 1; anlar.push(z); if (z > 2.5) c.fillText("Alt satır", 90, 480); c.fillText("Kanca", 90, 320); c.fillText("  ", 0, 0); c.globalAlpha = 0; c.fillText("gizli", 0, 0); } } };
  const v = JSON.parse(vm.runInNewContext("var yaziOnb={k:'',v:[]};" + islev(KU, "yaziKutulari") + ";yaziKutulari();JSON.stringify(yaziKutulari())", ctx));
  /* iki an: oturan kare + sahnenin son anı (kısa sahnede geç giren alt satır da sayılır) */
  const kanca = [0.25, 300 / 640, 0.75, 0.5];
  assert.deepEqual(v, [[kanca, [0.25, 460 / 640, 0.75, 0.75], kanca]]); assert.equal(cizim, 2); assert.deepEqual(anlar, [2, 2.95]);
});

test("1.2 ≤600: başlık yalnız ekran okuyucuda, pay 360 px, üst satır ve sahne aralıkları dar; TR'de Geçmiş notu tek satır, sığmazsa üç nokta", () => {
  const b = VC.slice(VC.indexOf(SK + " .kr-baslik{")); const r = b.slice(0, b.indexOf("}"));
  assert.ok(r.includes("position:absolute;width:1px;height:1px") && r.includes("clip-path:inset(50%)") && !r.includes("display:none"), r);
  assert.match(KU, /kr-baslik/);
  const m = medya(VC, "@media (max-width:600px)");
  assert.ok(m.includes(SK + "{gap:var(--s3);padding-top:var(--s1)}"));
  assert.ok(m.includes(".kr-oyn-sar:not(.kr-tam) .kr-cerceve{--kr-pay:360px;"));
  assert.ok(m.includes(V + "#d-sonuc .st-sonuc-ust{padding-block:var(--s1)}"));
  assert.ok(m.includes(V + "#d-sonuc .st-sonuc-meta>.not{font:var(--t-12)}"));
  const t = medya(VC, "@media (min-width:360px) and (max-width:600px)");
  assert.ok(t.includes(':lang(tr) #icerik #d-sonuc #kayit-bilgi-m{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;flex:0 1 auto;min-width:0;overflow:hidden}'));
  assert.ok(t.includes("#kayit-bilgi>:not(#kayit-bilgi-m){flex:none}"), "bağlantı kırpılmaz");
  assert.ok(!t.includes(":lang(en)"));
});
test("1.3 yalnız sahne/süre satırı ipucu yazısında; saat mono kalır", () => {
  assert.ok(VC.includes(SK + " .kr-meta{font:var(--f-ipucu);font-variant-numeric:tabular-nums}"));
  assert.match(KC, /\.kr-saat\{[^}]*font:var\(--f-sayac\)/);
});
test("1.4 geniş ekran: şerit sarmalı ızgara, kare 120 px (16:9'da 84), süre rozeti karenin altında; dar ekranda ve Görsel'de şerit aynı", () => {
  const g = medya(VC, "@container kr (min-width:900px)");
  assert.ok(g.includes(SK + ">.kr-serit{--kr-sutun:2;display:grid;grid-template-columns:repeat(var(--kr-sutun),max-content);"));
  for (const [n, s] of [[5, 3], [7, 4], [9, 5]]) assert.ok(g.includes(`>.kr-serit:has(>li:nth-child(${n})){--kr-sutun:${s}}`), n);
  assert.ok(g.includes(" .kr-kare{height:var(--s-px120);overflow:visible}"));
  assert.ok(g.includes(':has(.kr-cerceve[data-aspect="16:9"]) .kr-kare{height:var(--s-px84)}'));
  assert.ok(g.includes(" .kr-kare-sn{top:100%;right:0;bottom:auto;left:0;margin-top:var(--s1);background:none;color:var(--ink2);text-align:center}"));
  assert.ok(!KC.includes("--kr-sutun"), "ortak dosya değişmedi");
  assert.ok(islev(KU, "kucukler").includes("(b.offsetHeight||84)*a[0]/a[1]"), "küçük tuval karenin gerçek boyunda");
});
test("sahne karesi: süre rozeti tek satır (\"3,5 sn\"); zorlanmış renkte seçili karenin numarası okunur", () => {
  assert.ok(KC.includes(".kr-kare-sn{right:var(--s-px3);padding-inline:var(--s-px3);font-family:var(--govde);font-variant-numeric:tabular-nums;white-space:nowrap}"));
  assert.ok(medya(KC, "@media (forced-colors:active)").includes('.kr-kare[aria-current="true"] .kr-kare-no{forced-color-adjust:none;background:Highlight;color:HighlightText}'));
});
test("1.5 forced-colors: kaydırıcının izi silinmez, odak halkası sistem renginde", () => {
  assert.ok(medya(KC, "@media (forced-colors:active)").includes(".kr-kaydir{forced-color-adjust:none;--odak-halka:0 0 0 2px Canvas,0 0 0 4px CanvasText}"));
});
test("2.1/2.2 tam ekran: Video'da sahnenin koyu renkleri, kontroller en çok 480 px; ortak dosyada (Görsel) kural yok", () => {
  const T = 'body[data-studyo="video"] .kr-oyn-sar.kr-tam';
  assert.ok(VC.includes(T + ",\n" + SK + "{color-scheme:dark;"));
  assert.ok(VC.includes("background:var(--sahne-bg);color:var(--sahne-ink)}"));
  assert.ok(VC.includes(T + " .kr-kontrol{width:min(100%,480px)}"));
  assert.ok(!/\.kr-tam[^{]*\{[^}]*480px/.test(KC) && !/\.kr-tam[^{]*\{[^}]*--sahne-bg/.test(KC));
});
test("8.3 'Yeni taslak' ile '…' arası --s2", () => {
  assert.ok(VC.includes(V + "#d-sonuc .st-sonuc-ust .son-menu[data-grup]{display:inline-flex;align-items:center;gap:var(--s2)}"));
});
test("kv2ux1 ?v: Video ve Görsel, TR + EN", () => {
  for (const h of ["video.html", "en/video.html", "gorsel.html", "en/visual.html"]) {
    const s = oku(h);
    assert.ok(s.includes('/assets/studyo-kurgu.css?v=f43"') && s.includes('/assets/studyo-kurgu.js?v=f102"'), h);
    if (h.includes("video")) assert.ok(s.includes('/assets/studyo-video.css?v=f57"'), h);
  }
});
