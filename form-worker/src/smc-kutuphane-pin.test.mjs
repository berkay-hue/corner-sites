// node --test src/smc-kutuphane-pin.test.mjs — Kütüphane sayfa varlıklarının ?v pinleri (UX-PLAN §6, E1'de studyo-deneme-kilit'ten taşındı).
// Kilit testiyle aynı sayım kuralı: tüm HTML'lerde (TR + en/) tek ?v= değeri; bu dosyalar yalnız Kütüphane sayfalarında
// (kutuphane.html + en/library.html). varlik.js pini kilit testinde kalır (Editör sayfalarında da yüklenir).
// K izi bu dosyaya, E izi kilit testindeki varlik-* satırlarına dokunmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));

function htmller(dir = APP, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) htmller(p, out);
    else if (f.endsWith(".html")) out.push(p);
  }
  return out;
}

test("Kütüphane varlıkları: tüm HTML'lerde tek ?v, yalnız kutuphane.html + en/library.html", () => {
  const beklenen = {
    /* K2: Kütüphane sayfası */
    "varlik-sayfa.js": "f11", "varlik.css": "f6", "varlik-kit.js": "f1",
    /* K1: çöp kutusu istemcisi (varlik-sayfa.js'ten önce) */
    "varlik-cop.js": "f4",
    /* K6: kütüphaneden yayın yardımcısı (varlik-sayfa.js'ten önce; kuyruk tembel yükler) */
    "varlik-yayin.js": "f2",
  };
  const sayi = {}, sayfa = {};
  for (const p of htmller()) {
    const h = readFileSync(p, "utf8");
    for (const [ad, v] of Object.entries(beklenen)) {
      const re = new RegExp(`/assets/${ad.replace(/\./g, "\\.")}(\\?v=([A-Za-z0-9._-]+))?["']`, "g");
      for (const m of h.matchAll(re)) {
        assert.equal(m[2], v, `${p.slice(APP.length)}: ${ad}?v=${m[2] || "(yok)"}`);
        sayi[ad] = (sayi[ad] || 0) + 1;
        (sayfa[ad] ||= []).push(p.slice(APP.length));
      }
    }
  }
  for (const ad of Object.keys(beklenen)) {
    assert.equal(sayi[ad], 2, ad);
    assert.deepEqual(sayfa[ad].sort(), ["en/library.html", "kutuphane.html"], ad);
  }
});
