// node --test src/studyo-gkux12.test.mjs — 26.12 Görsel ve karusel gkux12 [ortak: studyo-kurgu.css]
// Seçili durumlar nötr, odakta tek halka, pasif simge düğmesi, Tasarım tek ızgara, nokta hedefi, şerit etiketi (GR-A3-2 seçili kısmı, AK-G-amber,
// GR-A3-3, GR-A3-4 ızgara, GR-A3-8 CSS kısmı, AK-A3-6 390 şerit). Yalnız KC değişti; KU, KD, SC, GC aynı.
// a) Seçili kart / açık slayt / basılı düğme: --ck-surface-3 zemin + 2 px mürekkep (--sel-mark) + ✓; amber yok (Video eşleri dahil).
// b) .kr-sahne-o odakta kenar değiştirmez (amber kart + mavi halka = iki çerçeve idi). c) Pasif simge düğmesi zeminsiz, kenarsız, simge --ink3 %45.
// d) Şablon, palet ve "Kendi vurgu rengin" tek ızgarada; vurgu paletin son hücresi. e) ≥600'de nokta ≥ var(--ck-hit). f) Şerit etiketi 390'da gizli,
// 4 satır sarmanın kök nedeni (≤860 sarma listesi) KC'de kapandı. g) Ölü oran kartı CSS'i silindi. h) ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KC = oku("assets/studyo-kurgu.css");
const SC = oku("assets/studyo.css");
const KU = oku("assets/studyo-kurgu.js");
const KD = oku("assets/kurgu-degis.js");
const SAYFALAR = ["gorsel.html", "en/visual.html", "video.html", "en/video.html"];

/* "seçici{...}" kuralının gövdesi (iç içe süslü yok); n: kaçıncı eşleşme */
function kural(css, sec, n = 0) {
  let a = -1;
  for (let i = 0; i <= n; i++) { a = css.indexOf(sec + "{", a + 1); assert.ok(a >= 0, "kural yok: " + sec); }
  const b = css.indexOf("}", a);
  return css.slice(a + sec.length + 1, b);
}
const say = (css, s) => css.split(s).length - 1;
/* @media bloğunun gövdesi (bir seviye iç içe) */
function medya(css, bas) {
  const a = css.indexOf(bas + "{"); assert.ok(a >= 0, "medya yok: " + bas);
  let d = 0;
  for (let i = a + bas.length; i < css.length; i++) { if (css[i] === "{") d++; else if (css[i] === "}" && --d === 0) return css.slice(a + bas.length + 1, i); }
  throw new Error("kapanmayan medya: " + bas);
}

/* ---------- a) seçili durumlar nötr ---------- */
test("a1) .kr-sec seçili kart: --ck-surface-3 zemin, 1 px kenar + 1 px iç çizgi = 2 px mürekkep (--sel-mark), amber yok", () => {
  const g = kural(KC, ".kr-sec input:checked+label");
  assert.equal(g, "border-color:var(--sel-mark);box-shadow:inset 0 0 0 1px var(--sel-mark);background:var(--ck-surface-3)");
  assert.equal(say(KC, ".kr-sec input:checked+label{"), 1, "tek seçili kuralı");
  assert.ok(!/accent/.test(g));
  /* --sel-mark mürekkep (açık/koyu), yüksek karşıtlıkta CanvasText */
  const T = oku("assets/tokens.css");
  assert.ok(T.includes("--sel-mark:var(--ink);") && T.includes("--sel-mark:CanvasText;"));
});

test("a2) köşede ✓: seçili etiketin ::after'ı, ekran okuyucuya okunmaz (alternatif metin boş), etiket konum kökü", () => {
  const g = kural(KC, ".kr-sec input:checked+label::after");
  assert.match(g, /^content:"✓"\/"";position:absolute;inset-block-start:var\(--s1\);inset-inline-end:var\(--s1\);/);
  assert.ok(g.includes("background:var(--sel-mark);color:var(--surface)") && g.includes("pointer-events:none"));
  assert.ok(kural(KC, ".kr-sec label").startsWith("position:relative;"));
  /* klavye odağında seçili iç çizgi kaybolmaz; halka kitin odak gölgesi */
  assert.equal(kural(KC, ".kr-sec input:checked:focus-visible+label"), "box-shadow:inset 0 0 0 1px var(--sel-mark),var(--odak-halka)");
  assert.ok(KC.indexOf(".kr-sec input:checked:focus-visible+label{") > KC.indexOf(".kr-sec input:focus-visible+label{"), "odak+seçili kuralı sonra gelir");
});

test("a3) Medyayı değiştir: açık slayt karesi nötr, 'hazır' ✓ rozeti seçili ✓'sinden ayrı (durum tonu), basılı 'Görselsiz (renk)' ve 'beğendim' nötr; ✓ ikisinde de satır sonunda", () => {
  assert.equal(kural(KC, ".kr-degis-kare[aria-current]"), "border-color:var(--sel-mark);background:var(--ck-surface-3);color:var(--ink)");
  assert.ok(kural(KC, ".kr-degis-kare").includes("border:2px solid transparent"), "kare kenarı 2 px");
  const tik = kural(KC, ".kr-degis-tik");
  /* inceleme: dolu mürekkep daire Tasarım kartlarındaki seçili ✓'si ile birebir aynıydı; "hazır" durum tonunda çizilir */
  assert.ok(tik.includes("background:var(--ok-soft);color:var(--ok-on-soft);box-shadow:0 0 0 1px var(--ok)") && !/accent|sel-mark/.test(tik));
  const b = kural(KC, '.kr-degis-renk[aria-pressed="true"],.kr-degis-begen[aria-pressed="true"]');
  assert.equal(b, "border-color:var(--sel-mark);background:var(--ck-surface-3);color:var(--ink);box-shadow:inset 0 0 0 1px var(--sel-mark)");
  assert.ok(kural(KC, '.kr-degis-renk[aria-pressed="true"]::after').startsWith('content:"✓"/"";margin-inline-start:auto'));
  assert.ok(kural(KC, ".kr-degis-begen-tik").startsWith("order:1;margin-inline-start:auto"));
  /* KD aynı: beğendim ✓'si span, renk düğmesinde ✓ yok (CSS çizer) */
  assert.ok(KD.includes("var gt=el('span','kr-degis-begen-tik','✓');gt.setAttribute('aria-hidden','true');"));
  assert.ok(KD.includes("rb.setAttribute('aria-pressed',t==='yok'?'true':'false');"));
});

test("a4) Video eşleri: basılı 'Dinle' ve sessiz düğmesi de nötr (ykux O3 dili)", () => {
  for (const s of ['.kr-ses-dinle[aria-pressed="true"]', '.kr-sessiz[aria-pressed="true"]']) {
    assert.equal(kural(KC, s), "border-color:var(--sel-mark);background:var(--ck-surface-3);color:var(--ink);box-shadow:inset 0 0 0 1px var(--sel-mark)", s);
  }
  /* inceleme: Video sahnesi belirteçleri yerinde yeniden eşler; --sel-mark kökte çözülüp koyu kalıyor, --ck-surface-3 açık gri kalıyordu
     (açık temada basılı Sessiz simgesi 1,09:1). Sahnede --sel-mark sahnenin --ink'inden türetilir, zemin sahnenin yükseltilmiş yüzeyi. */
  assert.ok(KC.includes("\n.kr-sahne-k{--sel-mark:var(--ink)}\n"));
  assert.equal(kural(KC, '.kr-sahne-k .kr-sessiz[aria-pressed="true"]'), "background:var(--yuzey-hover)");
  const SV = oku("assets/studyo-video.css");
  assert.ok(/\.kr-sahne-k\{color-scheme:dark;[^}]*--yuzey-hover:var\(--renk-sahne-hover\)[^}]*--ink:var\(--sahne-ink\)/.test(SV), "sahne --yuzey-hover ve --ink'i eşliyor");
  assert.ok(!/--sel-mark|--ck-surface-3/.test(kural(SV, 'body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k')), "sahne bu ikisini eşlemiyor (KC eşler)");
});

test("a5) KC'de seçili/basılı durumlarda amber kalmadı; amber yalnız ilerleme (kaydırıcı), konum işareti (nokta, film şeridi) ve bilgi metinlerinde", () => {
  const kurallar = [...KC.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
  const secili = kurallar.filter(([s]) => /:checked|aria-pressed="true"|kr-degis-kare\[aria-current\]|kr-degis-tik/.test(s) && !/forced-colors/.test(s));
  assert.ok(secili.length >= 6, "seçili kuralları bulundu");
  for (const [s, g] of secili) assert.ok(!/--accent/.test(g), "amber: " + s);
  /* oran kartlarının seçili amberi de gitti (g) */
  assert.ok(!KC.includes("input:checked+label .kr-oran-sekil"));
});

test("a6) yüksek karşıtlık: seçili kart Highlight 2 px, ✓ sistem renginde, basılı düğmeler Highlight", () => {
  const fc = [...KC.matchAll(/@media \(forced-colors:active\)\{/g)].map((m) => medya(KC.slice(m.index), "@media (forced-colors:active)")).join("\n");
  assert.ok(fc.includes('.kr-sec input:checked+label,.kr-kare[aria-current="true"]{border:2px solid Highlight}'));
  assert.ok(fc.includes(".kr-sec input:checked+label::after{border:1px solid CanvasText;background:Canvas;color:CanvasText;box-shadow:none}"));
  assert.ok(fc.includes('.kr-degis-renk[aria-pressed="true"],.kr-degis-begen[aria-pressed="true"]{border:2px solid Highlight}'));
  /* inceleme: basılı Dinle ve Sessiz'de iç çizgi ve zemin yüksek karşıtlıkta silinir; Highlight kenar ayırır */
  assert.ok(fc.includes('.kr-ses-dinle[aria-pressed="true"],.kr-sessiz[aria-pressed="true"]{border:2px solid Highlight}'));
});

/* ---------- b) odakta tek halka ---------- */
test("b1) .kr-sahne-o odakta kenar rengini değiştirmez: kart amberi kalktı, halka yalnız alanın --ck-focus halkası", () => {
  assert.ok(!KC.includes(".kr-sahne-o:focus-within"), "focus-within kuralı yok");
  assert.ok(!/kr-sahne-o[^{]*\{[^}]*accent/.test(KC));
  assert.ok(kural(KC, ".kr-sahne-o").includes("border:1px solid var(--line)"), "kart kenarı nötr");
});

/* ---------- c) pasif simge düğmesi ---------- */
const PAS = '.btn.kr-ikon-d:is(:disabled,[aria-disabled="true"]):not([aria-busy="true"])';
test("c1) pasif simge düğmesi (↑ ↓ sil, ‹ ›, kapat) zeminsiz ve kenarsız; simge --ink3 ve %45 opak, odak halkası soluklaşmaz", () => {
  assert.equal(kural(KC, PAS), "border-color:transparent;background:transparent;box-shadow:none;color:var(--ink3)");
  assert.equal(kural(KC, PAS + " .ikon"), "opacity:.45");
  assert.ok(!/opacity/.test(kural(KC, PAS)), "düğmenin kendisi soluk değil (odak halkası tam görünür)");
});

test("c2) studyo.css pasif kuralı (SC:818) değişmedi ve KC kuralı onu yener (özgüllük 0,4,0 > 0,3,0; KC studyo.css'ten sonra yüklenir)", () => {
  assert.ok(SC.includes('.btn:disabled,.btn[aria-disabled="true"]:not([aria-busy="true"]){background:var(--disabled-alan,var(--sunken));border-color:var(--line);border-style:dashed;color:var(--ink2);box-shadow:none;filter:none;cursor:not-allowed}'));
  for (const p of SAYFALAR) {
    const h = oku(p); const a = h.indexOf("/assets/studyo.css?v="), b = h.indexOf("/assets/studyo-kurgu.css?v=");
    assert.ok(a > 0 && b > a, p + ": KC studyo.css'ten sonra");
  }
  /* KU ve KD pasif simge düğmelerini aria-disabled ile işaretler (odaklanabilir kalır) */
  assert.ok(KU.includes("function pasif(b,x){if(!b)return;if(x)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}"));
  assert.ok(KU.includes("var yu=dugme('btn-hafif kr-ikon-d','yukari'") && KU.includes("var g=dugme('btn-cizgi kr-ikon-d','geri'"));
});

test("c3) yüksek karşıtlıkta pasif simge GrayText (sınır da GrayText; tam opak)", () => {
  const fc = [...KC.matchAll(/@media \(forced-colors:active\)\{/g)].map((m) => medya(KC.slice(m.index), "@media (forced-colors:active)")).join("\n");
  assert.ok(fc.includes(PAS + "{color:GrayText;border-color:GrayText}"));
  assert.ok(fc.includes(PAS + " .ikon{opacity:1}"));
});

/* ---------- d) Tasarım tek ızgara ---------- */
test("d1) şablon ve palet aynı sütun tanımını kullanır; palet ızgarası fieldset'e açılır, 'Kendi vurgu rengin' paletin son hücresi (iki hücre)", () => {
  assert.equal(kural(KC, ".kr-sablonlar,.kr-paletler"), "--kr-hucre:minmax(var(--s-px96),1fr)");
  assert.ok(kural(KC, ".kr-sablon-izgara").startsWith("display:grid;grid-template-columns:repeat(auto-fill,var(--kr-hucre));gap:var(--s2)"));
  assert.ok(kural(KC, ".kr-paletler", 1).startsWith("display:grid;grid-template-columns:repeat(auto-fill,var(--kr-hucre));gap:var(--s2)"));
  assert.equal(kural(KC, ".kr-palet-izgara"), "display:contents");
  const v = kural(KC, ".kr-vurgu");
  assert.ok(v.startsWith("grid-column:span 2;") && !v.includes("margin-top"));
  /* .kr-paletler, .kr-alan'ın flex düzenini ezer (aynı özgüllük, sonra gelir) */
  assert.ok(KC.indexOf(".kr-paletler{display:grid") > KC.indexOf(".kr-alan{"));
  /* işaretleme aynı (KU değişmedi): vurgu satırı palet ızgarasından sonra aynı fieldset'te */
  const tk = KU.slice(KU.indexOf("function tasarimKur(){"), KU.indexOf("function paletRadyoYaz(){"));
  assert.ok(tk.indexOf("f3.appendChild(g3);") > 0 && tk.indexOf("f3.appendChild(g3);") < tk.indexOf("f3.appendChild(vk);"));
  assert.ok(tk.includes("var vk=el('div','kr-vurgu');"));
});

test("d2) palet kartı şablon kartı gibi dikey (renk üstte, ad altta; ad kesilmez); vurgu etiketi satırda kalan yeri alır, Sıfırla alta sarar", () => {
  assert.equal(kural(KC, ".kr-palet-izgara label"), "flex-direction:column;justify-content:center;gap:var(--s1b);min-height:var(--dokunma);padding:var(--s2) var(--s1b);text-align:center");
  assert.ok(kural(KC, ".kr-vurgu-l").startsWith("flex:1 1 var(--s-px96);min-width:0;") && kural(KC, ".kr-vurgu-l").includes("text-align:start"));
  /* palet kartı kuralı yalnız palet etiketlerine (vurgu etiketi aynı fieldset'te; ona sütun düzeni ve ortalama geçmez) */
  assert.ok(!KC.includes(".kr-paletler label{"));
  assert.ok(kural(KC, ".kr-sifir").includes("margin-left:auto"));
  /* çeşitlilik: şablon ve palet seçenekleri KU'da aynen (stil sabitlenmez) */
  assert.ok(KU.includes("M.templates.forEach(function(tp){") && KU.includes("M.palettes.forEach(function(p){"));
});

/* ---------- e) noktalar ---------- */
test("e1) ≥600'de nokta en az var(--ck-hit) (24 px) genişlikte; 12 noktada satırı taşırmasın diye sıranın 1/12'si ile sınırlı", () => {
  assert.ok(KC.includes("@media (min-width:600px){.kr-nokta{min-width:min(var(--ck-hit),calc(100% / 12))}}"));
  assert.ok(oku("kit/tokens.css").includes("--ck-hit: 24px;"));
  /* <600 gizleme ve 12 üstü gizleme KU'da (gkux11) */
  assert.ok(KU.includes("599.98px"));
});

/* ---------- f) şerit etiketi ---------- */
test("f1) şerit karesi etiketi: ≤860 sarma listesinde yok (76 px'de 4 satıra sarıyordu), <600'de gizli; metin aria-label'da kalır", () => {
  const sarma = KC.match(/@media \(max-width:860px\)\{\n  \.kr-sec-ad,[^{]*\{min-width:0;overflow:visible;text-overflow:clip;white-space:normal;/);
  assert.ok(sarma, "kaskad koruması satırı");
  assert.ok(!sarma[0].includes(".kr-degis-kmet"), "kmet sarma listesinde değil");
  assert.ok(sarma[0].includes(".kr-sec-ad") && sarma[0].includes(".kr-degis-q"), "listenin geri kalanı aynı");
  assert.ok(kural(KC, ".kr-degis-kmet").includes("white-space:nowrap") && kural(KC, ".kr-degis-kmet").includes("text-overflow:ellipsis"), "tek satır");
  /* inceleme: kırılım gkux11 noktalarıyla aynı (<600 dar, ≥600 geniş); tam 600'de iki kural birden geçerli olmasın */
  assert.ok(KC.includes("@media (max-width:599.98px){.kr-degis-kmet{display:none}}"));
  assert.ok(!KC.includes("@media (max-width:600px){.kr-degis-kmet"));
  /* studyo.css sarma kuralı aynı (SC değişmedi); KC sonra yüklendiği için KC'nin tek satır kuralı kazanır */
  assert.ok(SC.includes(".kr-sec-ad,.kr-no,.kr-degis-kmet,.kr-degis-q,"));
  /* ekran okuyucu metni kaybetmez */
  assert.ok(KD.includes("km.setAttribute('aria-hidden','true')") && KD.includes("b.setAttribute('aria-label',tekil(k)+(z.text?': '+kisaMetin(z):'')"));
});

/* ---------- g) ölü oran kartı CSS'i ---------- */
test("g1) gkux11'de kalkan oran kartlarının CSS'i KC'den silindi; işaretleme de yok", () => {
  for (const s of [".kr-oran-izgara", ".kr-oranlar", ".kr-oran-sekil", ".kr-oran-yazi"]) {
    assert.ok(!KC.includes(s), "KC: " + s);
    assert.ok(!KU.includes(s.slice(1)), "KU: " + s);
  }
  /* önizleme altındaki oran seçimi kuralları yerinde */
  assert.ok(KC.includes(".kr-oran-k{") && KC.includes(".kr-oran-sec{"));
});

/* ---------- h) ?v ---------- */
test("h1) ?v: studyo-kurgu.css f13 Görsel + Video (TR + EN); eski f8/f9/f10 yok; KC yalnız bu 4 sayfada", () => {
  for (const p of SAYFALAR) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.css\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.css?v=f17"], p);
    assert.ok(!h.includes("studyo-kurgu.css?v=f8") && !h.includes("studyo-kurgu.css?v=f9") && !h.includes("studyo-kurgu.css?v=f10"), p);
  }
});
