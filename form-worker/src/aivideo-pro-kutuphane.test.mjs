// F19-4: y.pro belgesi (aivideo-pro-kutuphane-doc.js) ile kp1 kabuğundaki gömülü kütüphanenin eşlemesi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PRO_AD, PRO_LISTE, PRO_KARAKTER, PRO_IFADE, PRO_GECIS, PRO_BURC, PRO_MOTIF, PRO_ORTAM, PRO_DOC, PRO_KABUK, PRO_KABUK_V } from "./aivideo-pro-kutuphane-doc.js";

const KOK = new URL("../../apps/smc-sahne/public/", import.meta.url);
// vpux43: seyrek checkout'ta (apps/smc-sahne diskte yok) dosya depodaki HEAD sürümünden okunur; eskiden bu test orada ENOENT ile kırılıyordu
const oku = ad => {
  try { return readFileSync(new URL(ad, KOK), "utf8"); } catch {
    return execFileSync("git", ["show", `HEAD:apps/smc-sahne/public/${ad}`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8", maxBuffer: 8 << 20 });
  }
};
const KP1 = oku("kp1.html");
const K5 = oku("k5.html");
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

test("pro doc (vpux43, kp1?v=3): anlatı primitifleri saat / zamanCizgisi / ortam ve ortam adları kp1 ORTAM_AD ile aynı; kabuk sürümü (vpux45) 4", () => {
  assert.equal(PRO_KABUK_V, "5");
  assert.deepEqual(dizi(/var ORTAM_AD = \[([^\]]*)\]/), [...PRO_ORTAM]);
  assert.equal(PRO_ORTAM.length, 6);
  for (const ad of ["saat", "zamanCizgisi", "ortam"]) assert.ok(PRO_AD.includes(ad) && PRO_DOC.includes(`y.pro.${ad}(c, `), ad);
  assert.ok(PRO_LISTE.includes("ortamlar") && PRO_DOC.includes("y.pro.ortamlar"));
  for (const ad of PRO_ORTAM) assert.ok(new RegExp(`\\b${ad}\\b`).test(PRO_DOC), ad);
  for (const t of ["analog", "dijital", "hap"]) assert.ok(PRO_DOC.includes(t), t);
  assert.ok(KP1.includes("ortamlar: _dondur(ORTAM_AD.slice())"));
  assert.ok(KP1.includes("vpux43 (?v=3)"), "kabuk başlığı v3'ü anar");
});

test("pro doc (vpux45, kp1?v=4): zamanCizgisi saat yuvası belgede ve kabukta aynı adlarla; örnek hapı zaman çizgisine çizdirir", () => {
  assert.ok(KP1.includes("vpux45 (?v=4)"), "kabuk başlığı v4'ü anar");
  // belge ↔ kabuk: seçenek adları kp1'deki okumayla birebir
  assert.ok(KP1.includes("var saO = o.saat, sonO = o.onceki, sakO = o.akis, sbO = o.saatBoy, setO = o.saatEtiket;"));
  for (const ad of ["saat (hap yazısı)", "onceki + akis", "saatBoy", "saatEtiket", "alt etiketler"]) assert.ok(PRO_DOC.includes(ad), ad);
  assert.ok(PRO_DOC.includes("y.pro.zamanCizgisi(c, duraklar, etkin, o) -> {x, y, w, h, alt, saat: {x, y, w, h}, duraklar"));
  assert.ok(KP1.includes("alt: alt, saat: sk || _dondur(yuva)"));
  // örnek: hap zaman çizgisinin seçeneğiyle; ayrı y.pro.saat yalnız durak yoksa
  assert.ok(PRO_DOC.includes("y.pro.zamanCizgisi(c, v.duraklar, v.durak, {t: t, saat: v.saat, onceki: v.onceki_saat"));
  assert.ok(!PRO_DOC.includes("z.y + z.h + 60 * u"), "eski elle konum örneği kalktı");
  // ölçüm ekleri yalnız işaretli satırlardan çağrılır
  assert.equal(KP1.split("\n").filter(l => l.includes("/* kp1-olcum */")).length, 4);
  assert.ok(KP1.includes("var PRO_OLCUM_AD = ['kontrastDusuk', 'ustCakisma', 'ctaKucuk']"));
});
