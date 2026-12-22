// node --test src/smc-tehlike-kontrast.test.mjs — 22.12 kabuk tehlike düğmesi (statik denetim).
// kit kontrast.mjs yalnız --ck-* çiftlerini tarar; uygulamanın --danger / --on-danger çifti burada pinlenir:
// a) tokens.css açık, sistem koyu ve data-theme=dark bloklarında --on-danger / --danger ≥ 4,5:1,
//    hover (filter: brightness(.92)) sonrası da ≥ 4,5:1.
// b) Tek kaynak: studyo.css .btn-tehlike metni --on-danger; studyo-hesap.css --on-accent ezmesi yok.
// c) Her temada koyu sahne bloğu (studyo-video.css .kr-sahne-k) --danger'ı yeniden eşliyorsa --on-danger'ı da eşler
//    ve çift ≥ 4,5:1 kalır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/assets/", import.meta.url));
const oku = (p) => readFileSync(join(APP, p), "utf8");
const TOKENS = oku("tokens.css");
const STUDYO = oku("studyo.css");
const HESAP = oku("studyo-hesap.css");
const VIDEO = oku("studyo-video.css");

const hex = (h) => {
  const m = /^#([0-9a-f]{6})$/i.exec(h.trim());
  assert.ok(m, `hex renk bekleniyor: ${h}`);
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
};
const kanal = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b);
const oran = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const parlak = (rgb, k) => rgb.map((c) => Math.min(255, Math.round(c * k)));

// Bir blok metninden "--ad:#xxxxxx" değerini al
const deger = (blok, ad) => {
  const m = new RegExp(`--${ad}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(blok);
  assert.ok(m, `--${ad} bulunamadı`);
  return m[1];
};
// Seçicinin ilk "{"inden eşleşen "}"e kadar blok
const blokAl = (css, secici) => {
  const i = css.indexOf(secici);
  assert.ok(i >= 0, `seçici bulunamadı: ${secici}`);
  let d = 0;
  for (let j = css.indexOf("{", i); j < css.length; j++) {
    if (css[j] === "{") d++;
    else if (css[j] === "}" && --d === 0) return css.slice(i, j + 1);
  }
  assert.fail(`blok kapanmadı: ${secici}`);
};

const TEMALAR = {
  acik: blokAl(TOKENS, ":root{"),
  "sistem koyu": blokAl(TOKENS, ':root:not([data-theme="light"]){'),
  "data-theme=dark": blokAl(TOKENS, ':root[data-theme="dark"]{'),
};

for (const [ad, blok] of Object.entries(TEMALAR)) {
  test(`a) ${ad}: --on-danger / --danger ≥ 4,5:1 (normal + hover ×0,92)`, () => {
    const on = hex(deger(blok, "on-danger"));
    const zemin = hex(deger(blok, "danger"));
    const n = oran(on, zemin);
    const h = oran(parlak(on, 0.92), parlak(zemin, 0.92));
    assert.ok(n >= 4.5, `${ad} normal ${n.toFixed(2)}`);
    assert.ok(h >= 4.5, `${ad} hover ${h.toFixed(2)}`);
  });
}

test("b) tek kaynak: studyo.css .btn-tehlike metni --on-danger, studyo-hesap.css ezmesi yok", () => {
  assert.match(STUDYO, /\.btn-tehlike\{background:var\(--danger\);border-color:var\(--danger\);color:var\(--on-danger\)\}/);
  assert.doesNotMatch(STUDYO, /\.btn-tehlike[^{]*\{[^}]*color:var\(--on-accent\)/);
  assert.doesNotMatch(HESAP, /\.btn-tehlike[^{]*\{[^}]*color:var\(--on-accent\)/);
  assert.match(TOKENS, /--on-danger:Canvas;/, "forced-colors bloğunda --on-danger:Canvas");
});

test("c) koyu sahne bloğu --danger ile birlikte --on-danger'ı da eşler, çift ≥ 4,5:1", () => {
  const sahne = blokAl(VIDEO, '.kr-sahne-k{color-scheme:dark;');
  const dm = /--danger:var\(--([a-z0-9-]+)\)/.exec(sahne);
  assert.ok(dm, "sahne --danger eşlemesi");
  const om = /--on-danger:var\(--([a-z0-9-]+)\)/.exec(sahne);
  assert.ok(om, "sahne --on-danger eşlemesi eksik (açık temada #fff üstüne açık tehlike rengi kalır)");
  const n = oran(hex(deger(TOKENS, om[1])), hex(deger(TOKENS, dm[1])));
  assert.ok(n >= 4.5, `sahne ${n.toFixed(2)}`);
});
