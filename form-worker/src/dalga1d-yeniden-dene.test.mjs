// node --test src/dalga1d-yeniden-dene.test.mjs — dalga1d: bütün araçlarda tek söz "Yeniden dene". Ağ yok.
// 1) Arayüz dizelerinde "Tekrar dene" / "tekrar deneyin" yalnız gerekçeli listede (hak, kota, ödeme cümleleri; Berkay kararı olmadan değişmez) + kit kopyası.
// 2) O cümleler bayt bayt eski hâlinde; hak-cip.js eşlemesi (TEKRAR_HAK) kabuktaki düğmeyle aynı söz.
// 3) Anlamı başka olan "tekrar" sözleri (yeniden deneme değil) olduğu gibi.
// 4) EN karşılığı aynı: "Yeniden dene" düğmesinin yanında "Try again"; smc-en.js anahtarları yeni sözle eşleşir.
// 5) ?v: değişen dosyaların eski sürümü hiçbir html/js'te kalmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
function gez(k) {
  return readdirSync(new URL(k, S)).flatMap((a) => (statSync(new URL(k + a, S)).isDirectory() ? gez(k + a + "/") : /\.(js|html)$/.test(a) ? [k + a] : []));
}
const DOSYA = gez("");
// blok yorumu ('image/*' gibi MIME dizeleri yorum sayılmaz), satır başı // ve HTML yorumu
const kod = (p) => oku(p).replace(/(?<![\w'"*])\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ").replace(/<!--[\s\S]*?-->/g, " ");
const ESKI = /tekrar\s+dene/gi; // dene, deneyin, denersen, deneyebilirsin

const KALAN = {
  "assets/hak-cip.js": ["Yeniden dene · 1 hak"],
  "assets/studyo-kabuk.js": ["Hakkının düşüp düşmediği henüz belli değil. Tekrar denersen aynı istek gider; hak iki kez düşmez."],
  "assets/smc-app.js": ["Hakkının düşüp düşmediği henüz belli değil. Tekrar denersen aynı istek gider; hak iki kez düşmez.", "Yeniden dene, 1 hak"],
  "assets/smc-en.js": ["Tekrar denersen aynı istek gider; hak iki kez düşmez.", "Yeniden dene, 1 hak"],
  "assets/aivideo-editore.js": [],
  "assets/chatbot-paket.js": [],
};
const SAYI = {
  "assets/aivideo-editore.js": 3,
  "assets/aivideo-pro-arayuz.js": 1,
  "assets/chatbot-paket.js": 1,
  "assets/smc-app.js": 1,
  "assets/smc-en.js": 1,
  "assets/studyo-kabuk.js": 1,
  "assets/studyo-kuyruk.js": 1
};

test("1) kalan 'Tekrar dene' yalnız gerekçeli dosyalarda ve sayısı sabit", () => {
  const bulunan = {};
  for (const p of DOSYA) {
    if (p.startsWith("kit/")) continue; // kit kopyası (kaynak kit/panel): bu işte değişmez
    const n = (kod(p).match(ESKI) || []).length;
    if (n) bulunan[p] = n;
  }
  assert.deepEqual(bulunan, SAYI);
});

test("2) hak, kota ve ödeme cümleleri bayt bayt eski hâlinde (dalga3f: yalnız '… · 1 hak' düğmesinin sözü 'Yeniden dene')", () => {
  for (const [p, l] of Object.entries(KALAN)) for (const s of l) assert.ok(oku(p).includes(s), `${p}: ${s}`);
  assert.ok(oku("assets/aivideo-editore.js").includes("Kütüphane’den yer açıp tekrar dene ya da 720p ile dışa aktar."));
  const h = oku("assets/hak-cip.js");
  assert.match(h, /textContent===TEKRAR_HAK/);
  const odeme = readFileSync(new URL("./odeme.js", import.meta.url), "utf8");
  assert.ok((odeme.match(ESKI) || []).length >= 4, "odeme.js sunucu cümleleri yerinde");
});

test("3) anlamı başka olan 'tekrar' sözleri değişmedi", () => {
  const hepsi = DOSYA.filter((p) => p.startsWith("assets/")).map(oku).join("\n");
  for (const s of ["Metni tekrar kopyala", "Tekrar gönder", "Tekrar oynat"]) assert.ok(hepsi.includes(s), s);
});

test("4) EN aynı: düğme çifti ve sözlük anahtarları", () => {
  const hepsi = DOSYA.filter((p) => /^assets\/.*\.js$/.test(p)).map((p) => [p, kod(p)]);
  let n = 0;
  for (const [p, s] of hepsi) for (const m of s.matchAll(/\b[TL]\('Yeniden dene','([^']*)'\)/g)) { n++; assert.equal(m[1], "Try again", p); }
  assert.ok(n >= 15, `düğme çifti sayısı ${n}`);
  assert.match(oku("assets/smc-en.js"), /'Yeniden dene':'Try again'/);
  assert.doesNotMatch(oku("assets/smc-en.js"), /'Tekrar dene':/);
  for (const p of DOSYA.filter((p) => /^en\/.*\.html$/.test(p))) assert.doesNotMatch(kod(p), /(yeniden|tekrar) dene/i, p);
});

const V = {
  "aivideo-brif.js": ["f12", "f13", "f14"],
  "aivideo-editore.js": ["f5", "f6", "f7"],
  "aivideo-puan.js": ["f11|f12", "f13", "f14"],
  "aivideo-seslendir.js": ["f6", "f7", "f8"],
  "aivideo-taslak-liste.js": ["f8", "f9", "f10"],
  "aivideo-viral.js": ["f16", "f17", "f18"],
  "aivideo-vp-kapi.js": ["p103|p104", "p105|p106|p107|p108|p109", "p110"],
  "aivideo.js": ["f101|f102|f103", "f104", "f105"],
  "cms.js": ["f46", "f47", "f48"],
  "editor-ai.js": ["f3", "f4", "f5"],
  "editor-disa.js": ["f8", "f9", "f10"],
  "hak-cip.js": ["f45", "f46", "f47"],
  "hesap-giris.js": ["f8", "f9", "f10"],
  "panel.js": ["f28", "f29", "f30"],
  "theme.js": ["f28", "f29", "f30"],
  "seo-analiz.js": ["f25", "f26", "f27"],
  "smc-admin.js": ["a47", "a48", "a49"],
  "smc-en.js": ["ak7", "ak8", "ak9"],
  "smc-hesap.js": ["f120", "f121", "f122"],
  "smc-ses.js": ["f13", "f14", "f15"],
  "studyo-araclar.js": ["f18", "f19", "f20"],
  "studyo-blog-yayin.js": ["f21", "f22", "f23"],
  "studyo-blog.js": ["f42", "f43", "f44"],
  "studyo-kabuk.js": ["f80", "f81", "f82"],
  "studyo-kurgu-ek.js": ["f53", "f54", "f55"],
  "studyo-kurgu-ses.js": ["f19", "f20", "f21"],
  "studyo-kurgu-yayin.js": ["f53", "f54", "f55"],
  "studyo-kurgu.js": ["f106", "f107", "f108"],
  "studyo-kuyruk.js": ["f53", "f54", "f55"],
  "studyo-linkedin-yayin.js": ["f34", "f35", "f36"],
  "studyo-linkedin.js": ["f71", "f72", "f73"],
  "ust-hesap.js": ["f57", "f58", "f59"],
  "varlik.js": ["f1", "f2", "f3"],
  "varlik-kit.js": ["f9", "f10", "f11"],
  "aivideo-klip-arayuz.js": ["f50", "f51", "f52"],
  "editor-ses.js": ["f12", "f13", "f14"],
};
test("5) ?v: eski sürüm hiçbir sayfada ve zincirde yok, yenisi yükleniyor", () => {
  const html = DOSYA.filter((p) => p.endsWith(".html") && !p.startsWith("kit/")).map(oku).join("\n");
  const hepsi = html + DOSYA.filter((p) => /^assets\/.*\.js$/.test(p)).map(oku).join("\n");
  for (const [f, [ilk, ara, yeni]] of Object.entries(V)) {
    assert.ok(!new RegExp(`[/"']${f.replace(".", "\\.")}\\?v=(${ilk}|${ara})(?![0-9])`).test(hepsi), `${f} ${ilk}/${ara} kaldı`);
    if (new RegExp(`/${f.replace(".", "\\.")}\\?v=`).test(html)) assert.ok(html.includes(`/${f}?v=${yeni}`), `${f} ${yeni} yok`);
  }
});
