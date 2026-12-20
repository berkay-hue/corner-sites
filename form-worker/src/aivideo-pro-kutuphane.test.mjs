// F19-4: y.pro belgesi (aivideo-pro-kutuphane-doc.js) ile kp1 kabuğundaki gömülü kütüphanenin eşlemesi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRO_AD, PRO_LISTE, PRO_KARAKTER, PRO_IFADE, PRO_GECIS, PRO_BURC, PRO_MOTIF, PRO_DOC, PRO_KABUK } from "./aivideo-pro-kutuphane-doc.js";

const KOK = new URL("../../apps/smc-sahne/public/", import.meta.url);
const KP1 = readFileSync(new URL("kp1.html", KOK), "utf8");
const K5 = readFileSync(new URL("k5.html", KOK), "utf8");
const dizi = (re) => { const m = KP1.match(re); assert.ok(m, String(re)); return [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]); };

test("pro doc: kp1 PRO nesnesinin anahtarları = PRO_AD + PRO_LISTE (aynı sıra)", () => {
  assert.equal(PRO_KABUK, "kp1");
  const blok = KP1.match(/var PRO = _dondur\(\{([\s\S]*?)\}\);/)[1];
  const anahtar = [...blok.matchAll(/(\w+):/g)].map((m) => m[1]);
  assert.deepEqual(anahtar, [...PRO_AD, ...PRO_LISTE]);
  for (const ad of PRO_AD) assert.ok(blok.includes(`${ad}: grupla('${ad}', ${ad}Ciz)`), ad);
  assert.ok(/, pro: PRO\n/.test(KP1) && !/pro: PRO/.test(K5), "yalnız kp1 y.pro verir");
});

test("pro doc: karakter / ifade / geçiş adları kp1 tablolarıyla aynı; her ad ve işlev belgede geçer", () => {
  const kar = [...KP1.matchAll(/^\s+\['([a-z]+)', '#[0-9a-f]{6}', '#[0-9a-f]{6}', '[a-z]+', '#[0-9a-f]{6}',/gm)].map((m) => m[1]);
  assert.deepEqual(kar, [...PRO_KARAKTER]);
  assert.equal(PRO_KARAKTER.length, 16);
  assert.deepEqual(dizi(/IFADE_AD = \[([^\]]*)\]/), [...PRO_IFADE]);
  assert.deepEqual(dizi(/var GECIS_AD = \[([^\]]*)\]/), [...PRO_GECIS]);
  for (const ad of PRO_AD) assert.ok(PRO_DOC.includes(`y.pro.${ad}(c, `), ad);
  for (const ad of [...PRO_KARAKTER, ...PRO_IFADE, ...PRO_GECIS]) assert.ok(new RegExp(`\\b${ad}\\b`).test(PRO_DOC), ad);
});

test("pro doc: kabuğun yasak sözcüklerinden hiçbirini içermez (istem örneği denetimden geçer); makul boy", () => {
  const blok = KP1.match(/var YASAK_SOZ = \[([\s\S]*?)\];/)[1].replace(/\/\*[\s\S]*?\*\//g, "");
  const yasak = [...blok.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(yasak.length > 60);
  const re = new RegExp(`\\b(${yasak.join("|")})\\b`);
  assert.equal(PRO_DOC.match(re), null);
  assert.ok(PRO_DOC.length > 1500 && PRO_DOC.length < 9000, String(PRO_DOC.length));
});

test("pro doc (F19-11 beta): burç ve motif adları kp1 BURC_AD / MOTIF_AD ile aynı; beta işlevleri ve listeleri belgede", () => {
  assert.deepEqual(dizi(/var BURC_AD = \[([^\]]*)\]/), [...PRO_BURC]);
  assert.deepEqual(dizi(/var MOTIF_AD = \[([^\]]*)\]/), [...PRO_MOTIF]);
  assert.equal(PRO_BURC.length, 12);
  assert.equal(PRO_MOTIF.length, 10);
  for (const ad of ["burc", "burcIzgara", "ilkGor", "mum"]) assert.ok(PRO_AD.includes(ad) && PRO_DOC.includes(`y.pro.${ad}(c, `), ad);
  for (const ad of ["burclar", "motifler"]) assert.ok(PRO_LISTE.includes(ad) && PRO_DOC.includes(`y.pro.${ad}`), ad);
  for (const ad of [...PRO_BURC, ...PRO_MOTIF]) assert.ok(new RegExp(`\\b${ad}\\b`).test(PRO_DOC), ad);
  assert.ok(KP1.includes("burclar: _dondur(BURC_AD.slice()), motifler: _dondur(MOTIF_AD.slice())"));
  // belge glif yazı tipi / emoji önermez: burç Unicode işaretleri (U+2648..2653) yok
  assert.equal(/[\u2648-\u2653]/.test(PRO_DOC), false);
});
