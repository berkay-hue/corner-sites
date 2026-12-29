// node --test src/smc-c2-ortak-ton.test.mjs — 23.12 Chatbot UX C2 [ortak]: modal tehlike kökü ve uyarı tonu (statik denetim).
// a) Modal kökü: studyo.css taban "button{color:inherit}" katmansız; kit katmanındaki .ck-btn color:var(--_fg)'yi eziyordu.
//    Kök düzeltme SMC katmanında (studyo.css): modal içindeki kit düğmesi kitin --_fg'sine döner (tehlike --ck-danger-fg,
//    devre dışı kitin soluk rengi); yüksek karşıtlıkta sistem renkleri (Canvas üstüne Canvas olmaz, devre dışı GrayText).
//    Kit (kit/panel + SMC kopyası, brandcorner da kullanıyor) değişmez; --ck-danger-fg kitin tehlike dolgusunda iki temada ≥4,5:1.
// b) --warn = SMC marka --ck-warn* (marka-smc.css): iki temada metin ≥4,5:1, --danger'dan ΔE00 ≥18 (önce 14,8 / 17,4), amberden ≥18.
// c) .rozet-bilgi nötr zemin (amber yok). d) .ust-etiket --ink-3 (amber yok). e) ?v tek ve güncel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const KOK = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));
const KIT = fileURLToPath(new URL("../../kit/panel/", import.meta.url));
const oku = (p) => readFileSync(join(KOK, p), "utf8");
const TOKENS = oku("assets/tokens.css");
const STUDYO = oku("assets/studyo.css");
const HESAP = oku("assets/studyo-hesap.css");
const KIT_CSS = oku("kit/bilesenler.css");
const KIT_TOK = oku("kit/tokens.css");

const hex = (h) => {
  const m = /^#([0-9a-f]{6})$/i.exec(String(h).trim());
  assert.ok(m, `hex renk bekleniyor: ${h}`);
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
};
const kanal = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b);
const oran = (a, b) => { const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// CIEDE2000 (sRGB → Lab, D65)
const lab = (h) => {
  const [r, g, b] = hex(h).map(kanal);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
};
const de00 = (p, q) => {
  const [L1, a1, b1] = lab(p), [L2, a2, b2] = lab(q), rad = Math.PI / 180;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const ap1 = (1 + G) * a1, ap2 = (1 + G) * a2, C1 = Math.hypot(ap1, b1), C2 = Math.hypot(ap2, b2);
  const hp = (x, y) => { if (!x && !y) return 0; const t = Math.atan2(y, x) / rad; return t < 0 ? t + 360 : t; };
  const h1 = hp(ap1, b1), h2 = hp(ap2, b2);
  let dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; if (!C1 || !C2) dh = 0;
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh * rad / 2);
  const Lm = (L1 + L2) / 2, Cpm = (C1 + C2) / 2;
  let hm = h1 + h2; if (C1 && C2) hm = Math.abs(h1 - h2) > 180 ? (hm < 360 ? hm + 360 : hm - 360) / 2 : hm / 2;
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const dth = 30 * Math.exp(-(((hm - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
  const Sl = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T, Rt = -Math.sin(2 * dth * rad) * Rc;
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
};
const ton = (h) => { const [, a, b] = lab(h); const t = Math.atan2(b, a) * 180 / Math.PI; return t < 0 ? t + 360 : t; };
// "--ad:#xxxxxx" değerleri dosyadaki sırasıyla: [açık, sistem koyu, data-theme=dark]
const uc = (css, ad) => {
  const v = [...css.matchAll(new RegExp(`--${ad}:\\s*(#[0-9a-fA-F]{6})\\s*;`, "g"))].map((m) => m[1]);
  assert.equal(v.length, 3, `--${ad}: açık + iki koyu blok bekleniyor (${v.join(", ")})`);
  return v;
};
const TEMA = ["açık", "sistem koyu", "data-theme=dark"];

test("a) modal kökü: studyo.css'te modal kit düğmesi (devre dışı dahil) kitin --_fg'sine döner; tehlike --_fg'si ezilmez", () => {
  assert.match(STUDYO, /button,input,select,textarea\{font:inherit;color:inherit\}/, "kök neden (taban color:inherit) bilinen yerinde");
  assert.match(STUDYO, /\n\.ck-modal \.ck-btn\{color:var\(--_fg\)\}\n/);
  // tehlike düğmesinin --_fg'si SMC katmanında ezilmez: --on-danger forced-colors'ta Canvas, zorlanan Canvas zeminde görünmez olurdu
  assert.doesNotMatch(STUDYO, /\.ck-btn--tehlike[^{]*\{[^}]*--_fg/);
  assert.doesNotMatch(STUDYO, /\.ck-modal \.ck-btn:not\(:disabled\)/, "devre dışı kit düğmesi taban color:inherit'e düşmez");
  // kural @layer içinde değil (katmansız taban kuralını ancak katmansız kural geçer) ve @media içinde değil
  const i = STUDYO.indexOf("\n.ck-modal .ck-btn{color:var(--_fg)}");
  const once = STUDYO.slice(0, i);
  assert.equal((once.match(/\{/g) || []).length, (once.match(/\}/g) || []).length, "kök kural en dış düzeyde");
  assert.doesNotMatch(STUDYO, /@layer/);
});

test("a) yüksek karşıtlık (forced-colors): modal düğmesi metni sistem rengi; devre dışı GrayText (kitteki gibi)", () => {
  assert.match(STUDYO, /\n@media \(forced-colors:active\)\{\.ck-modal \.ck-btn:disabled,\.ck-modal \.ck-btn\[aria-disabled="true"\]\{color:GrayText\}\}\n/);
  assert.match(KIT_CSS, /\.ck-btn:disabled, \.ck-btn\[aria-disabled="true"\] \{ color: GrayText; border-color: GrayText; \}/);
  // --_fg forced-colors'ta zorlanır (sistem rengi değil); --on-danger:Canvas yalnız SMC .btn-tehlike'de, kit tehlike düğmesine bağlanmaz
  assert.match(TOKENS, /--on-danger:Canvas;/);
  assert.doesNotMatch(STUDYO, /\.ck-btn[^{]*\{[^}]*--on-danger/);
});

test("a) kit değişmez: tehlike düğmesi kuralı ve SMC kopyası kit/panel ile aynı (brandcorner da aynı kiti kullanır)", () => {
  assert.match(KIT_CSS, /\.ck-btn--tehlike \{ --_fg: var\(--ck-danger-fg\); background: var\(--ck-danger-bg\); border-color: var\(--ck-danger-bg\); \}/);
  if (existsSync(join(KIT, "bilesenler.css"))) assert.equal(KIT_CSS, readFileSync(join(KIT, "bilesenler.css"), "utf8"), "kit/bilesenler.css kopyası kit/panel ile aynı");
  if (existsSync(join(KIT, "tokens.css"))) assert.equal(KIT_TOK, readFileSync(join(KIT, "tokens.css"), "utf8"), "kit/tokens.css kopyası kit/panel ile aynı");
});

test("a) kitin --ck-danger-fg'si kitin tehlike dolgusunda (normal + hover) iki temada ≥4,5:1", () => {
  const bg = [...KIT_TOK.matchAll(/--ck-danger-bg:\s*(#[0-9a-f]{6});\s*--ck-danger-bg-hover:\s*(#[0-9a-f]{6});\s*--ck-danger-fg:\s*(#[0-9a-f]{6});/gi)].map((m) => [m[3], [m[1], m[2]]]);
  assert.equal(bg.length, 3, "kit açık + iki koyu tehlike dolgusu");
  bg.forEach(([o, [n, h]], k) => {
    assert.ok(oran(o, n) >= 4.5, `${TEMA[k]} normal ${oran(o, n).toFixed(2)}`);
    assert.ok(oran(o, h) >= 4.5, `${TEMA[k]} hover ${oran(o, h).toFixed(2)}`);
  });
});

test("a) sayfa düzeyi yerel eşler bu fazda kalır (ayrı temizlik): chatbot.css, varlik.css, aivideo-pro.css", () => {
  assert.match(oku("assets/chatbot.css"), /body:has\(#cb-kok\) \.ck-modal \.ck-btn--tehlike:not\(:disabled\)\{color:var\(--_fg\)\}/);
  assert.match(oku("assets/varlik.css"), /body:has\(#vk-kok\) \.ck-modal \.ck-btn:not\(:disabled\)\{color:var\(--_fg\)\}/);
  assert.match(oku("assets/aivideo-pro.css"), /body:has\(#avp-panel\) \.ck-modal \.ck-btn:not\(:disabled\)\{color:var\(--_fg\)\}/);
});

test("b) --warn turuncu ailede: iki temada uyarı metni zeminlerde ≥4,5:1, yumuşak zemin çiftleri ≥4,5:1", () => {
  const w = uc(TOKENS, "warn"), ws = uc(TOKENS, "warn-soft"), wo = uc(TOKENS, "warn-on-soft");
  const zemin = ["bg", "surface", "sunken", "yuzey-2", "yuzey-hover"].map((z) => [z, uc(TOKENS, z)]);
  for (let k = 0; k < 3; k++) {
    for (const [z, v] of zemin) assert.ok(oran(w[k], v[k]) >= 4.5, `${TEMA[k]} --warn/--${z} ${oran(w[k], v[k]).toFixed(2)}`);
    assert.ok(oran(w[k], ws[k]) >= 4.5, `${TEMA[k]} --warn/--warn-soft ${oran(w[k], ws[k]).toFixed(2)}`);
    assert.ok(oran(wo[k], ws[k]) >= 4.5, `${TEMA[k]} --warn-on-soft/--warn-soft ${oran(wo[k], ws[k]).toFixed(2)}`);
  }
});

test("b) --warn* SMC marka --ck-warn* ile birebir (kit uyarıları ile SMC rozet/uyarıları aynı turuncu)", () => {
  const MARKA = oku("kit/marka/marka-smc.css");
  const mk = (ad) => [...MARKA.matchAll(new RegExp(`--ck-${ad}:\\s*(#[0-9a-fA-F]{6});`, "g"))].map((m) => m[1].toLowerCase());
  for (const [t, k] of [["warn", "warn"], ["warn-soft", "warn-soft"], ["warn-on-soft", "warn-on-soft"]]) {
    const m = mk(k), v = uc(TOKENS, t).map((x) => x.toLowerCase());
    assert.equal(m.length, 3, `marka-smc --ck-${k}: açık + iki koyu blok`);
    assert.deepEqual(v, m, `--${t} = marka --ck-${k}`);
  }
  assert.deepEqual(uc(TOKENS, "warn"), ["#b93d0b", "#ff8a4c", "#ff8a4c"]);
});

test("b) --warn --danger'dan ve amberden belirgin ayrı: ΔE00 ≥18, ton açısı turuncu (45–75°), hata kırmızı (<30°)", () => {
  const w = uc(TOKENS, "warn"), d = uc(TOKENS, "danger"), as = uc(TOKENS, "accent-strong"), a = uc(TOKENS, "accent");
  for (let k = 0; k < 3; k++) {
    const fark = de00(w[k], d[k]);
    assert.ok(fark >= 18, `${TEMA[k]} --warn/--danger ΔE00 ${fark.toFixed(1)}`);
    assert.ok(de00(w[k], as[k]) >= 18, `${TEMA[k]} --warn/--accent-strong ΔE00 ${de00(w[k], as[k]).toFixed(1)}`);
    assert.ok(de00(w[k], a[k]) >= 18, `${TEMA[k]} --warn/--accent ΔE00 ${de00(w[k], a[k]).toFixed(1)}`);
    assert.ok(ton(w[k]) >= 45 && ton(w[k]) <= 75, `${TEMA[k]} --warn ton ${ton(w[k]).toFixed(0)}°`);
    assert.ok(ton(d[k]) < 30, `${TEMA[k]} --danger ton ${ton(d[k]).toFixed(0)}°`);
  }
  // önceki kırmızımsı değerler kalmadı
  assert.doesNotMatch(TOKENS, /#a3250a|#ff6f57|#761d0a|#ffb3a3|#fdebe7|#2f140e/i);
  // forced-colors aynen
  assert.match(TOKENS, /--warn:CanvasText;--warn-soft:Canvas;/);
  assert.match(TOKENS, /--warn-on-soft:CanvasText;/);
});

test("b) amber marka ve birincil düğme tonları değişmedi", () => {
  assert.match(TOKENS, /--accent:#ffb71b;--accent-strong:#8a5a00;--accent-soft:#fff4d6;--on-accent:#1f1600;/);
  assert.equal((TOKENS.match(/--accent:#ffb71b;--accent-strong:#ffc547;--accent-soft:#2e2410;--on-accent:#1f1600;--accent-hover:#ffc547;--accent-isaret:#ffb71b;/g) || []).length, 2);
  assert.match(TOKENS, /--danger:#b0163c;--danger-soft:#fdedf1;--on-danger:#ffffff;/);
});

test("c) .rozet-bilgi nötr zemin: amber/bilgi-yumuşak yok, mürekkep metin + belirgin kenar (nötr rozetten ayrılır)", () => {
  const m = /\n\.rozet-bilgi\{([^}]*)\}/.exec(STUDYO);
  assert.ok(m, ".rozet-bilgi kuralı");
  assert.equal(m[1], "background:var(--yuzey-2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--edge)");
  // kenar zeminde ≥3:1 (WCAG 1.4.11): yalnız --line (1,2:1) ile nötr rozetten ayırt edilmiyordu
  const e = uc(TOKENS, "edge"), y2 = uc(TOKENS, "yuzey-2");
  for (let k = 0; k < 3; k++) assert.ok(oran(e[k], y2[k]) >= 3, `${TEMA[k]} edge/yuzey-2 ${oran(e[k], y2[k]).toFixed(2)}`);
  assert.doesNotMatch(m[1], /--accent|--info-soft|--info-on-soft/);
  assert.match(STUDYO, /\.rozet-notr,\.rozet-gri,[^{]*\{background:var\(--yuzey-2\);color:var\(--ink-2\)\}/);
  assert.equal((STUDYO.match(/\.rozet-bilgi\{/g) || []).length, 1, "tek tanım");
});

test("d) .ust-etiket (studyo-hesap.css) --ink-3; .hata ve .acilis istisnaları aynen", () => {
  const m = /\n\.ust-etiket\{([^}]*)\}/.exec(HESAP);
  assert.ok(m);
  assert.equal(m[1], "font:var(--t-12);font-weight:var(--ck-fw-kalin);letter-spacing:var(--ls-ust);text-transform:uppercase;color:var(--ink-3)");
  assert.match(HESAP, /\.hata \.ust-etiket\{color:var\(--danger\)\}/);
  assert.match(HESAP, /\.acilis \.ust-etiket\{color:var\(--accent-strong\)\}/);
  // --ink-3 iki temada sayfa zemininde ≥4,5:1
  const ink3 = uc(TOKENS, "ink3"), bg = uc(TOKENS, "bg"), sf = uc(TOKENS, "surface");
  for (let k = 0; k < 3; k++) {
    assert.ok(oran(ink3[k], bg[k]) >= 4.5, `${TEMA[k]} ink3/bg ${oran(ink3[k], bg[k]).toFixed(2)}`);
    assert.ok(oran(ink3[k], sf[k]) >= 4.5, `${TEMA[k]} ink3/surface ${oran(ink3[k], sf[k]).toFixed(2)}`);
  }
});

const htmlDosyalari = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  if (statSync(p).isDirectory()) return n === "w" ? [] : htmlDosyalari(p);
  return n.endsWith(".html") ? [p] : [];
});

test("e) ?v: tokens.css f21, studyo.css f42 (gbux12), studyo-hesap.css f19 taşıyan TÜM sayfalarda (TR + EN) tek ve güncel; eski yok", () => {
  const beklenen = { "tokens.css": "f21", "studyo.css": "f55", "studyo-hesap.css": "f19" };
  const sayi = {};
  const html = htmlDosyalari(KOK);
  for (const p of html) {
    const s = readFileSync(p, "utf8");
    for (const [d, v] of Object.entries(beklenen)) {
      const hepsi = s.match(new RegExp(`/assets/${d.replace(".", "\\.")}\\?v=[a-z0-9]+`, "g")) || [];
      if (!hepsi.length) { assert.ok(!s.includes(`/assets/${d}"`), `${p}: ${d} ?v'siz`); continue; }
      assert.deepEqual(hepsi, [`/assets/${d}?v=${v}`], `${p} ${d}`);
      sayi[d] = (sayi[d] || 0) + 1;
    }
  }
  assert.equal(sayi["tokens.css"], html.filter((p) => readFileSync(p, "utf8").includes("/assets/tokens.css")).length);
  assert.ok(sayi["tokens.css"] >= 58, `tokens.css ${sayi["tokens.css"]} sayfada`);
  assert.ok(sayi["studyo.css"] >= 53, `studyo.css ${sayi["studyo.css"]} sayfada`);
  assert.ok(sayi["studyo-hesap.css"] >= 39, `studyo-hesap.css ${sayi["studyo-hesap.css"]} sayfada`);
  for (const s of ["chatbot.html", "en/chatbot.html", "kutuphane.html", "en/library.html", "ai-video.html", "en/ai-video.html", "editor.html", "en/editor.html"]) {
    assert.ok(oku(s).includes("/assets/tokens.css?v=f21"), s);
    assert.ok(oku(s).includes("/assets/studyo.css?v=f55"), s);
  }
});
