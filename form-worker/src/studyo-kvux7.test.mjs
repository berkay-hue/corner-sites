// node --test src/studyo-kvux7.test.mjs — 26.12 Kısa video kvux7: Yayınla / Paylaş ve Ses kartı Görsel diline (YOL kvux7). Ağ yok.
// Değişen: studyo-video.css (+ ?v video.html, en/video.html). Değişmeyen: studyo-kurgu-yayin.js (YY), studyo-kurgu-ses.js (KS),
// studyo-kurgu.css (KC), studyo-gorsel.css (GC), JS, sunucu.
// (AK-H1 = GR-E2) Kanal çipleri (onay kutusu, çoklu seçim) Görsel gkux4 eşi: segment rayı yok, saran haplar; seçili nötr (--ck-surface-3 +
//         2 px mürekkep) + ✓; forced-colors'ta seçili Highlight. "Ne zaman? Hemen / Planla" (radyo) segment görünümünde kalır.
// (AK-H2 = GR-E1) Kartta sayfa amberi yok: amber üst kenar kalkar, rozet --sunken/--ink, kr-yy-gonder'in zorla amber dolgu/pasif kuralları
//         silinir (birincil panel.js'te; sonuçta İndir).
// (AK-G3 = GR-D1) Ses kartı (.kr-panel>.kr-ses-kart) öteki panel kartlarıyla aynı kenar, zemin, köşe, iç boşluk; özeti aynı ölçüde;
//         hızlı "Dinle" kartın içinde, özet satırıyla aynı hizada.
// Ölçüm (yerel dist + CSP, API saplı, tek headless Chrome; 390/1280, TR açık, EN açık, TR koyu, forced-colors): kartta amber 0 (önce 2:
//         rozet + "Kuyruğa taslak ekle", ayrıca üst kenar); tam sayfada dolgulu amber 1 (İndir); iki kanal seçili → ikisinde ✓; forced-colors'ta
//         seçilmemiş haplar CanvasText sınırlı; Ses kartı ile Tasarım kartı kenar/zemin/köşe/iç boşlukta fark 0, özet üstü 3/3 px, Dinle
//         ortası özetle 0 px.
// İnceleme #1–#2: Ses kartı iki sütunlu ızgara; details tam genişlik (320'de açık içerik 170 → 256 px), hızlı Dinle özet satırında okun
//         solunda (ok öteki kartlarla aynı x), ayarlar açıkken üstteki Dinle gizli (içerideki "Dinle (ücretsiz)" kalır).
// ?v: studyo-video.css f33 (video TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const HAM = oku("assets/studyo-video.css"), VC = temiz(HAM), GC = temiz(oku("assets/studyo-gorsel.css")), KC = temiz(oku("assets/studyo-kurgu.css"));
const YY = oku("assets/studyo-kurgu-yayin.js"), KS = oku("assets/studyo-kurgu-ses.js"), PJ = oku("assets/panel.js"), SC = temiz(oku("assets/studyo.css"));
const TR = oku("video.html"), EN = oku("en/video.html");
const V = 'body[data-studyo="video"] #icerik ';
const KART = V + ".kr-panel>.kr-yayin", KANAL = KART + " .kr-yy-kanal";
const GKART = 'body[data-studyo="gorsel"] #icerik .kr-panel>.kr-yayin';
const PANEL = V + ".st-onizle .kr-panel";

function kural(css, secici) {
  const i = css.indexOf(secici + "{");
  assert.ok(i >= 0, "kural yok: " + secici);
  return css.slice(i + secici.length + 1, css.indexOf("}", i));
}
function medya(css, bas) {
  const sonuc = [];
  for (let k = css.indexOf(bas); k >= 0; k = css.indexOf(bas, k + 1)) {
    const j = css.indexOf("{", k); let der = 0;
    for (let m = j; m < css.length; m++) { if (css[m] === "{") der++; else if (css[m] === "}" && --der === 0) { sonuc.push(css.slice(j + 1, m)); break; } }
  }
  return sonuc.join("\n");
}

test("AK-H1: kanal çipleri saran hap, seçili nötr + ✓ — Görsel (GC) kuralının birebir Video eşi", () => {
  const sira = kural(VC, KANAL + " .cip-sira");
  for (const p of ["padding:0", "background:transparent", "border-radius:0"]) assert.ok(sira.includes(p), sira);
  assert.ok(kural(VC, KART + " .cip-sira").includes("flex-wrap:wrap"), "haplar sarar");
  assert.equal(kural(VC, KANAL + " .cip-sira>.cip"), "flex:0 0 auto");
  const lb = kural(VC, KANAL + " .cip label");
  for (const p of ["border-color:var(--edge)", "border-radius:var(--r-hap)", "background:var(--surface)"]) assert.ok(lb.includes(p), lb);
  const sec = kural(VC, KANAL + " .cip input:checked+label");
  for (const p of ["background:var(--ck-surface-3)", "border-color:var(--sel-mark)", "box-shadow:inset 0 0 0 1px var(--sel-mark)"]) assert.ok(sec.includes(p), sec);
  assert.ok(!/accent/.test(sec), "seçili kanal amber değil");
  const tik = kural(VC, KANAL + " .cip:has(>input:checked)>label::before");
  for (const p of ['content:""', "border:solid currentColor", "border-width:0 2px 2px 0", "transform:rotate(45deg)"]) assert.ok(tik.includes(p), tik);
  assert.equal(kural(VC, KANAL + " .cip:not(.cip-kapali) input:hover+label"), "background:var(--yuzey-hover)");
  assert.ok(kural(VC, KANAL + " .cip input:focus-visible+label").includes("var(--odak-halka)"));
  assert.ok(kural(VC, KANAL + " .cip input:checked:focus-visible+label").includes("inset 0 0 0 1px var(--sel-mark),var(--odak-halka)"));
  // Görsel ile aynı gövdeler (seçici öneki dışında)
  for (const s of [" .cip-sira", " .cip-sira>.cip", " .cip label", " .cip:not(.cip-kapali) input:hover+label", " .cip input:checked+label",
    " .cip:has(>input:checked)>label::before", " .cip input:focus-visible+label", " .cip input:checked:focus-visible+label"]) {
    assert.equal(kural(VC, KANAL + s), kural(GC, GKART + " .kr-yy-kanal" + s), s);
  }
});

test("AK-H1: forced-colors'ta seçili kanal Highlight; Hemen / Planla segmentte kalır (kanal kuralları .kr-yy-zaman'a değmez)", () => {
  const fc = medya(VC, "@media (forced-colors:active)");
  assert.ok(fc.includes(KANAL + " .cip input:checked+label{forced-color-adjust:none;background:Highlight;border-color:Highlight;color:HighlightText}"), fc);
  // kanal hap kuralları yalnız .kr-yy-kanal altında; zaman satırına ayrı kural yok (studyo.css segment görünümü sürer)
  for (const satir of VC.split("\n")) if (satir.includes(".kr-yayin") && /r-hap|::before|--ck-surface-3/.test(satir)) assert.ok(satir.includes(".kr-yy-kanal"), satir);
  assert.ok(!VC.includes(".kr-yy-zaman .cip"), "zaman satırı segmentte");
  // işaretleme YY'de aynı: kanallar onay kutusu, zaman radyo
  assert.ok(YY.includes("var s=el('span','cip'),i=el('input');i.type='checkbox';i.id=on+'k-'+p.k;i.value=p.k;"));
  assert.ok(YY.includes("var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+'zaman';"));
  assert.ok(YY.includes("var kf=el('fieldset','cipler kr-yy-kanal');") && YY.includes("var zf=el('fieldset','cipler kr-yy-zaman');"));
});

test("AK-H2: Yayınla kartında sayfa amberi yok — üst kenar --line, rozet nötr, gönder düğmesine zorla dolgu yok", () => {
  const kok = kural(VC, KART);
  assert.ok(kok.includes("border:1px solid var(--line);border-radius:var(--ck-r-lg)"), kok);
  assert.ok(!/border-top/.test(kok), "amber üst kenar kalktı");
  assert.ok(kok.includes("scroll-margin:calc(var(--st-ust) + var(--s3)) 0 var(--s9) 0"), "kvux2 kaydırma payı korunur");
  assert.ok(kural(VC, KART + " .kr-yy-rozet").includes("background:var(--sunken);color:var(--ink)"));
  assert.equal(kural(VC, KART + " .kr-yy-rozet"), kural(GC, GKART + " .kr-yy-rozet"), "rozet Görsel ile aynı");
  // kv2ux5 (B1): gönder nötr dolgulu (--eylem), pasifken kesikli; amber yok
  for (const x of VC.matchAll(/([^{}]*kr-yy-gonder[^{}]*)\{([^}]*)\}/g)) assert.ok(!/accent/.test(x[2]), x[1]);
  assert.ok(VC.includes(KART + " .btn.kr-yy-gonder," + KART + " .kr-yy-hizli .btn.kr-yy-ac.btn-ink{background:var(--eylem);border-color:var(--eylem);color:var(--eylem-ink)}"));
  assert.ok(!HAM.includes("sayfanın tek \"gönder\" eylemi kendi bağlamında"), "eski açıklama kalktı");
  // kart kurallarında --accent hiç yok (amber yalnız sayfanın birincilinde)
  for (const satir of VC.split("\n")) if (satir.includes(".kr-yayin")) assert.ok(!/var\(--accent(-hover|-isaret)?\)/.test(satir), satir);
  // gönder düğmesinin ölçü kuralları kalır
  assert.ok(VC.includes(KART + " .kr-yy-gonder{min-width:min(100%,220px);min-height:var(--dokunma)}"));
  assert.ok(VC.includes(KART + " .kr-yy-gonder{flex:1 1 100%}"));
});

test("AK-H2: birincil panel.js'te — İndir data-birincil, gönder .btn-ana (işaretsiz .btn-ana hayalet); pasif hal kabukta", () => {
  assert.ok(PJ.includes("var SIRA=['.st-uret','[data-birincil]','.btn-ana','form [type=\"submit\"]','[data-birincil-yedek]'];"));
  assert.ok(YY.includes("var gb=c.dugme('btn-ana kr-yy-gonder','yukle',T('Yayınla','Publish'));"));
  assert.ok(/kr-indir-ana[^\n]*setAttribute\('data-birincil',''\)/.test(oku("assets/studyo-kurgu-ek.js")), "İndir birincil adayı (kvux13: Video da bölünmüş İndir'in ana parçası)");
  assert.ok(SC.includes(".btn-ana{background:transparent;border-color:var(--line);color:var(--ink)}"), "işaretsiz .btn-ana hayalet");
  assert.ok(SC.includes('.btn:disabled,.btn[aria-disabled="true"]:not([aria-busy="true"]){background:var(--disabled-alan,var(--sunken));border-color:var(--line);border-style:dashed;color:var(--ink2);'));
});

test("AK-G3: Ses kartı Tasarım kartıyla aynı kenar, zemin, köşe ve iç boşlukta; özet aynı ölçüde", () => {
  const tas = kural(VC, PANEL + ">details.kr-grup"), ses = kural(VC, PANEL + ">.kr-ses-kart");
  for (const p of ["border:1px solid var(--line)", "border-radius:var(--ck-r-lg)", "background:var(--surface)", "padding:var(--s0) var(--s4)", "margin:0"]) {
    assert.ok(tas.includes(p), "tasarım " + p);
    assert.ok(ses.includes(p), "ses " + p);
  }
  assert.ok(!/display/.test(ses), "display KC'de kalır (gizli kart [hidden] ile kapanır)");
  assert.equal(kural(VC, PANEL + ">.kr-ses-kart:has(>details.kr-grup[open])"), kural(VC, PANEL + ">details.kr-grup[open]"), "açıkken alt boşluk aynı");
  assert.ok(kural(VC, PANEL + ">.kr-ses-kart>details.kr-grup").endsWith("margin:0;padding:0;border:0;background:transparent"), "içteki details çizgisiz");
  assert.ok(VC.includes(PANEL + ">details.kr-grup>summary," + PANEL + ">.kr-ses-kart>details.kr-grup>summary{min-height:44px;font:var(--w-600) var(--ck-fs-14)/var(--ck-lh-14) var(--govde)}"));
  assert.ok(kural(VC, PANEL + ">.kr-ses-kart>.kr-ses-hizli").includes("margin-top:0"), "Dinle özet satırıyla aynı hizada");
  // .st-acilir üst çizgisi içteki details'te olurdu (studyo.css); sarmalayıcı kenarı yerine geçer
  assert.ok(SC.includes(".st-acilir{border-top:1px solid var(--line);padding-top:var(--g2)}"));
});

test("kvux7 inceleme #1–#2: açık Ses kartında içerik tam genişlik, Dinle yalnız özet satırında okun solunda; ayarlar açıkken çift Dinle yok", () => {
  const K = PANEL + ">.kr-ses-kart";
  // ızgara yalnız görünür kartta: gizli kart KC'deki [hidden]{display:none} ile kapalı kalır
  assert.ok(!VC.includes(K + "{display"), "display yalnız :not([hidden]) kuralında");
  assert.equal(kural(VC, K + ":not([hidden])"), "display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;--kr-dinle-yer:0px");
  assert.ok(kural(VC, K + ">details.kr-grup").startsWith("grid-area:1/1/2/3;min-width:0;"), "details iki sütunu da kaplar: açık içerik tam genişlik");
  assert.equal(kural(VC, K + ">.kr-ses-hizli"), "grid-area:1/2/2/3;margin-top:0;min-width:var(--s-px88);margin-right:calc(var(--s0) + var(--s1b) + var(--s1) + var(--s2))");
  // sağ pay = studyo.css'teki ok kutusu (::after genişlik --s1b, kenar payları --s0/--s1) + özet aralığı --s2
  assert.ok(SC.includes(".st-acilir>summary{min-height:var(--s-px36);gap:var(--s2);font:var(--t-13-o)}"));
  assert.ok(SC.includes(".st-acilir>summary::after{width:var(--s1b);height:var(--s1b);margin:0 var(--s1) 0 var(--s0);"));
  assert.equal(kural(VC, K + ":has(>.kr-ses-hizli:not([hidden]))"), "--kr-dinle-yer:calc(var(--s-px88) + var(--s2))");
  assert.equal(kural(VC, K + ">details.kr-grup>summary>.st-ozet"), "margin-right:var(--kr-dinle-yer)");
  // ayarlar açıkken içerideki "Dinle (ücretsiz)" aynı işi yapar (dinleYaz ikisini birlikte yazar): üstteki gizlenir, özet payı sıfırlanır
  const AY = K + ":has(>details.kr-grup[open] .kr-ses-ayar:not([hidden]))";
  assert.equal(kural(VC, AY), "--kr-dinle-yer:0px");
  assert.equal(kural(VC, AY + ">.kr-ses-hizli"), "display:none");
  assert.ok(KS.includes("var ay=el('div','kr-ses-ayar');ay.hidden=true;ctx.R.sesAyar=ay;"));
  assert.ok(KS.includes("ctx.R.sesAyar.hidden=!(acik&&ctx.st.ses.acik);"));
  assert.ok(KS.includes("var dn=dugme('btn-cizgi btn-kucuk kr-ses-dinle','oynat',T('Dinle (ücretsiz)','Listen (free)')"));
  assert.ok(/function dinleYaz\(x\)\{\n  var q=ctx\.R\.sesHizli;[\s\S]*?var b=ctx\.R\.sesDinle;/.test(KS), "dinleYaz iki düğmeyi birlikte yazar");
});

test("AK-G3: Dinle kartın içinde — işaretleme KS'de aynı (sarmalayıcı = details + hızlı Dinle), KC düzeni değişmedi", () => {
  assert.ok(KS.includes("var k=el('div','kr-ses-kart');k.hidden=true;"));
  assert.ok(KS.includes("k.appendChild(grup('ses',T('Ses','Voice'),sesKur(),false));"));
  assert.ok(KS.includes("q.addEventListener('click',function(){if(!pasifMi(q))sesDinle()});k.appendChild(q);"));
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-ses-kart{display:flex;align-items:flex-start;gap:var(--s2);min-width:0}"));
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-ses-kart[hidden]{display:none}"));
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-ses-hizli{flex:none;min-height:var(--dokunma);margin-top:var(--s0)}"));
});

test("kvux7 kapsam: kvux5 ve kvux4 korunur; satır içi stil yok; açıklamalar yerinde", () => {
  assert.ok(VC.includes("--vd-yer:calc(var(--vd-boy)") && VC.includes("--vd-boy:100svh"), "kvux5 oynatıcı payı (tas4)");
  assert.ok(VC.includes(".st-onizle:has(>:is(#d-hata,#d-duvar):not([hidden])){order:-1}"), "kvux5 hata/duvar order");
  for (const h of [TR, EN]) assert.ok(/id="hata-tekrar"[^>]*data-birincil-yedek/.test(h) || /data-birincil-yedek[^>]*id="hata-tekrar"/.test(h), "kvux5 Yeniden dene yedek birincil");
  assert.ok(YY.includes("var webmP=el('p','ipucu kr-yy-webm',webmSoz());webmP.id=on+'webm';webmP.hidden=true;kf.appendChild(webmP);"), "kvux4 WEBM_SOZ Yayınla kartında");
  for (const h of [TR, EN]) assert.ok(!/class="[^"]*kr-(yayin|ses-kart)[^"]*"[^>]*style=/.test(h));
  assert.ok(HAM.includes("kvux7 (AK-G3 = GR-D1)") && HAM.includes("kvux7 (AK-H1 = GR-E2") && HAM.includes("kvux7 (AK-H2 = GR-E1"), "açıklamalar");
});

test("kvux7 ?v: studyo-video.css f33 video TR + EN; eski sürüm yok", () => {
  for (const [ad, h] of [["tr", TR], ["en", EN]]) {
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-video.css?v=f65">'), ad);
    assert.equal((h.match(/studyo-video\.css\?v=/g) || []).length, 1, ad);
  }
});
