// node --test src/smc-gecmis-igux11.test.mjs — İçerik geçmişi igux11: saklama açıklaması ve kalıcı yollar (YOL igux11, madde 1–5). Ağ yok.
// 1) "Ne ne kadar saklanır?" (saklama 1.3): saklama cümlesi bir <details> özetinde; açınca 5 satır (taslak 3 gün, AI Video bu tarayıcıda,
//    Viral Pro 30 gün, Editör kalıcı 50 proje, Kütüphane kalıcı + çöp 30 gün). Süreler koddaki sabitlerle aynı. Satır bağlantıları yalnız
//    erişim açıkken (gcErisim: data-aivideo, smcHak.viralpro/editor/kutuphane ya da sessionStorage yedeği; yalnız okunur).
// 2) "Tümünü indir: Ayarlar › Veriler" (var olan dışa aktarım, ?sekme=veriler). Dışa aktarım taslakları kapsar; metin bunu söyler.
// 3) AI satırının Diğer menüsünde "Editör’de düzenle" → /ai-video?taslak=<id>&editore=1 (EN ?draft=; igux12 canlı). Yalnız smcHak.editor.acik;
//    kilitte var olan Pro gösterimi (fiyat sayfasına bağlantı + Pro rozeti); kapalıda yok. Bayrak sonradan gelirse avEdYaz yeniden çizmeden yazar.
// 4) AI uyarısı + ATL dizesi: "Kalıcı kopya için Editör’e aktar ya da videoyu indir." (AV14/igux1/ux7 birebir pinleri güncel).
// 5) İlk kullanım boşunda "başka yerler" satırı (Viral Pro › Projeler 30 gün, Editör kalıcı); bağlantılar erişime göre, ikisi de yoksa satır yok.
// + CSS (kapalıyken satır yüksekliği aynı), EN sözlük, kapsam, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const W = new URL("./", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const wOku = (p) => readFileSync(new URL(p, W), "utf8");
const TL = req("../../sites/app.socialmediacorner.co/assets/aivideo-taslak-liste.js");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css"), ATL = oku("assets/aivideo-taslak-liste.js");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const kesVar = (bas) => kes(HESAP, bas).slice(bas.length);
const EN = JSON.parse(kesVar("var EN="));
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.dinle = {}; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; this.parentNode = null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, r) { const i = this.children.indexOf(r); if (i < 0) return this.appendChild(c); this.children.splice(i, 0, c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  get firstChild() { return this.children[0] || null; }
  get classList() { const s = this; return { add: (...c) => { for (const x of c) if (!s.siniflar().includes(x)) s.className = (s.className + " " + x).trim(); }, remove: (...c) => { s.className = s.siniflar().filter((x) => !c.includes(x)).join(" "); }, toggle: (c, v) => { const on = v === undefined ? !s.siniflar().includes(c) : !!v; if (on) s.classList.add(c); else s.classList.remove(c); return on; }, contains: (c) => s.siniflar().includes(c) }; }
  siniflar() { return this.className.split(/\s+/).filter(Boolean); }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
/* yalnız avEdYaz ve gcErisimYaz'ın sorduğu seçiciler (öteki her şey boş liste) */
function seciciKur(kok) {
  return (s, k) => {
    const T = (k || kok).hepsi();
    if (s === "#avp-liste>li") return (k || kok).children.filter((e) => e.tagName === "LI");
    if (s === "#avp-liste li[data-avp-ed]") return T.filter((e) => e.tagName === "LI" && e.hasAttribute("data-avp-ed"));
    if (s === "#avp-liste .avp-diger") return T.filter((e) => e.siniflar().includes("avp-diger"));
    if (s === ".ck-acilir__liste>li") return T.filter((e) => e.tagName === "LI" && e.parentNode && e.parentNode.siniflar().includes("ck-acilir__liste"));
    if (s === "[data-gc-erisim]") return T.filter((e) => e.hasAttribute("data-gc-erisim"));
    return [];
  };
}
function oturum(v) { return { getItem: (k) => (Object.prototype.hasOwnProperty.call(v, k) ? v[k] : null) }; }

/* ---------- avCiz + Editör öğesi ---------- */
const AV_ON = "var SVGNS='http://www.w3.org/2000/svg',AV_ID=/^[A-Za-z0-9_-]{8,64}$/,AV_HEX=/^#[0-9a-f]{6}$/,AV_ORAN=/^\\d{1,2}:\\d{1,2}$/,AV_SINIR=10,bitiyor=false;\n";
const SEC = ["#av-projeler", "#avp-liste", "#avp-bos", "#avp-yeni", "#avp-olustur", "#kayitlar", "#sonuc-say", "#bulunamadi", "#daha", "#f-suzgec", "#gecmis-bos", ".saklama", "#avp-sayac", "#avp-not", "#avp-dolu", "#h-avp", "#h-gecmis"];
const proje = (i, ek = {}) => ({ id: "avtest" + String(i).padStart(4, "0"), baslik: "Proje " + i, sahne: 3, oran: "9:16", sure: 30, tarih: 1766400000000 - i * 1000, renkler: ["#15120e"], ...ek });
function avCalistir({ dil = "tr", liste = [proje(1), proje(2)], hak, ss = {}, silinebilir = false }) {
  const D = {}; for (const k of SEC) D[k] = new E("div");
  D["#avp-not"].className = "ck-uyari avp-not"; D["#avp-dolu"].hidden = true; D["#avp-sayac"].hidden = true;
  const kok = D["#avp-liste"];
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t), querySelector: (s) => (s === ".st-rail a.st-link[data-aivideo]" ? { hidden: false } : null) };
  const $ = (s) => D[s];
  const window = { SmcAvProjeler: { liste() {}, silinebilir: () => silinebilir }, indexedDB: {}, ck: silinebilir ? { toast() { return {}; } } : undefined };
  if (hak !== undefined) window.smcHak = hak;
  const f = new Function("d", "$", "$$", "EN", "dil", "plat", "q", "avListe", "sonSay", "sunucuBos", "ORNEK", "MOCKHOST", "yol", "window", "sessionStorage",
    AV_ON + "var TIKON=" + kesVar("var TIKON=") + ";\n" + F("el", "t", "LOC", "avModul", "avHref", "avSayi", "tarihNesne", "goreTarih", "avCiz", "suzgecGoster", "avYeniAcik", "avYeniYaz", "avSayacCiz", "avSilinir", "bulYaz", "ikonYap", "digerOge", "digerKur", "digerBagla", "avEdDurum", "avEdOge", "avEdYaz") +
    "\navCiz();return {avEdYaz:avEdYaz,avEdDurum:avEdDurum};");
  const api = f(d, $, seciciKur(kok), EN, dil, "hepsi", "", liste, "", false, false, false, (a) => (a === "aivideo" ? (dil === "en" ? "/en/ai-video" : "/ai-video") : "/"), window, oturum(ss));
  return { D, kok, api, window };
}
const satirlar = (kok) => kok.children.filter((e) => e.tagName === "LI");
const menu = (li) => li.hepsi().find((e) => e.siniflar().includes("avp-diger")) || null;
const edLi = (li, s) => li.hepsi().find((e) => e.tagName === "LI" && e.getAttribute("data-avp-ed") === s);
/* görünür = kendisi ve menü kabı gizli değil (kapalı menünün paneli kitçe gizlidir; açılınca öğe görünür) */
const gorunur = (e) => { for (let x = e; x; x = x.parentNode) { if (x.hidden && !x.siniflar().includes("ck-acilir__panel")) return false; } return true; };

/* ---------- 1) Ne ne kadar saklanır? ---------- */
const SATIR = {
  tr: [["Stüdyo taslakları", "3 gün; sonra kendiliğinden silinir.", null],
    ["AI Video projeleri", "Yalnız bu tarayıcıda, en çok 10; çıkış yaptığında ya da oturumun sona erdiğinde (en geç 30 gün) silinir.", ["/ai-video", "av", "AI Video’yu aç"]],
    ["Viral Pro videoları", "30 gün; Viral Pro › Projeler’de durur.", ["/ai-video?sekme=viral-pro", "vp", "Viral Pro’yu aç"]],
    ["Editör projeleri", "Sen silene kadar kalır; en çok 50 proje.", ["/editor", "ed", "Editör’ü aç"]],
    ["Kütüphane", "Sen silene kadar kalır; sildiğin dosyalar 30 gün çöp kutusunda durur.", ["/kutuphane", "ku", "Kütüphane’yi aç"]]],
  en: [["Studio drafts", "3 days, then deleted automatically.", null],
    ["AI Video projects", "Only in this browser, up to 10; deleted when you log out or your session ends (30 days at most).", ["/en/ai-video", "av", "Open AI Video"]],
    ["Viral Pro videos", "30 days, in Viral Pro › Projects.", ["/en/ai-video?tab=viral-pro", "vp", "Open Viral Pro"]],
    ["Editor projects", "Kept until you delete them; up to 50 projects.", ["/en/editor", "ed", "Open Editor"]],
    ["Library", "Kept until you delete it; deleted files stay in the trash for 30 days.", ["/en/library", "ku", "Open Library"]]],
};
const OZET = { tr: ["Stüdyo taslakları 3 gün saklanır.", "Ne ne kadar saklanır?"], en: ["Studio drafts are kept for 3 days.", "Retention periods"] };
const INDIR = { tr: ['Taslaklarının tümünü tek dosyada indir: <a href="/hesap/ayarlar?sekme=veriler">Ayarlar › Veriler</a>'], en: ['Download all your drafts in one file: <a href="/en/hesap/settings?sekme=veriler">Settings › Data</a>'] };
const blok = (h) => { const i = h.indexOf('<details class="gc-sakla-d" id="gc-sakla-d">'); assert.ok(i >= 0, "details"); return h.slice(i, h.indexOf("</details>", i) + 10); };

for (const dil of ["tr", "en"]) {
  test(`igux11 #1 ${dil}: saklama cümlesi details özetinde, sayaçtan hemen sonra; 5 satır kullanıcı dilinde, sırayla; bağlantılar gizli başlar`, () => {
    const h = SAYFA[dil], b = blok(h);
    assert.ok(h.includes(`<p class="sonuc-say" id="sonuc-say" role="status"></p>\n        <details class="gc-sakla-d" id="gc-sakla-d">\n          <summary class="gc-sakla-ozet"><span class="saklama" id="gc-saklama">${OZET[dil][0]}</span> <span class="gc-sakla-ac">${OZET[dil][1]}</span></summary>`));
    assert.doesNotMatch(b, /\bopen\b(?!-)/, "kapalı başlar");
    const li = [...b.matchAll(/<li><b class="gc-sakla-ad">([^<]+)<\/b><span class="gc-sakla-m">([^<]+)<\/span>(?:<a class="gc-sakla-bag" href="([^"]+)" data-gc-erisim="([a-z]+)" hidden>([^<]+)<\/a>)?<\/li>/g)];
    assert.equal((b.match(/<li>/g) || []).length, 5);
    assert.deepEqual(li.map((m) => [m[1], m[2], m[3] ? [m[3], m[4], m[5]] : null]), SATIR[dil]);
    assert.doesNotMatch(b, /<a (?![^>]*\bhidden\b)[^>]*data-gc-erisim/, "erişim bağlantısı gizli başlar (JS açar)");
    assert.doesNotMatch(b, /style=|onclick=|data-ck-birincil|btn-/, "satır içi stil yok, düğme ya da amber yok");
    assert.doesNotMatch(b, /role=|aria-live/, "canlı bölge değil (tek duyuru #sonuc-say)");
  });
}
test("igux11 #1: süreler koddaki sabitlerle aynı (taslak 3, Viral Pro 30, Editör 50, çöp 30, AI Video 10); süre değişmedi", () => {
  assert.match(wOku("platform.js"), /export const DRAFT_KEEP_DAYS = 3;/);
  assert.match(wOku("generate.js"), /export const PRO_SAKLAMA_GUN = 30;/);
  assert.match(wOku("editor.js"), /export const EDITOR_MAX_ADET = 50;/);
  assert.match(wOku("varlik.js"), /export const COP_GUN = 30;/);
  assert.match(HESAP, /AV_SINIR=10\b/);
  assert.match(oku("assets/aivideo-projeler.js"), /\b10\b/);
});
test("igux11 #1: gcErisim — AI Video raydaki bağlantıdan, Viral Pro/Editör/Kütüphane smcHak'tan; hak yoksa sessionStorage yedeği; yalnız okur", () => {
  const er = (hak, ss = {}, ray = { hidden: false }) => new Function("d", "window", "sessionStorage", F("avYeniAcik", "gcErisim") + "\nreturn gcErisim();")(
    { querySelector: (s) => (s === ".st-rail a.st-link[data-aivideo]" ? ray : null) }, hak === undefined ? {} : { smcHak: hak }, oturum(ss));
  assert.deepEqual(er({ viralpro: { acik: true }, editor: { acik: true, kilit: false }, kutuphane: { acik: true } }), { av: true, vp: true, ed: true, ku: true });
  assert.deepEqual(er({ viralpro: { acik: false }, editor: { acik: false, kilit: true }, kutuphane: { acik: false } }, {}, { hidden: true }), { av: false, vp: false, ed: false, ku: false }, "kilitte bağlantı yok");
  assert.deepEqual(er({}, { "smc-viralpro": "1", "smc-aivideo": "1", "smc-editor": "1", "smc-kutuphane": "1" }), { av: true, vp: true, ed: true, ku: true }, "bayrak gelmeden yedek");
  assert.deepEqual(er(undefined, { "smc-viralpro": "1", "smc-editor": "k" }, null), { av: false, vp: false, ed: false, ku: false }, "Viral Pro yedeği AI Video'suz sayılmaz; 'k' = kilit");
  assert.deepEqual(er({ editor: { acik: false } }, { "smc-editor": "1" }), { av: true, vp: false, ed: false, ku: false }, "bayrak gelince yedek değil bayrak");
  const c = F("gcErisim", "gcErisimYaz");
  assert.doesNotMatch(c, /setItem|removeItem|\.acik\s*=(?!=)|kilitliMi|innerHTML|style/, "yalnız okur; HTML/stil yok");
});
test("igux11 #1/#5: gcErisimYaz bağlantıları açar/kapatır; 'başka yerler' satırı Viral Pro ya da Editör açıksa görünür", () => {
  const kur = (e) => {
    const kok = new E("main"), baska = new E("p"); baska.hidden = true;
    const ogeler = ["av", "vp", "ed", "ku", "vp", "ed"].map((k) => { const a = new E("a"); a.setAttribute("data-gc-erisim", k); a.hidden = true; kok.appendChild(a); return a; });
    kok.appendChild(baska);
    new Function("$", "$$", "gcErisim", kes(HESAP, "function gcErisimYaz(") + "\ngcErisimYaz();")((s) => (s === "#gc-baska" ? baska : null), seciciKur(kok), () => e);
    return { ac: ogeler.map((a) => !a.hidden), baska: !baska.hidden };
  };
  assert.deepEqual(kur({ av: true, vp: true, ed: true, ku: true }), { ac: [true, true, true, true, true, true], baska: true });
  assert.deepEqual(kur({ av: true, vp: false, ed: false, ku: true }), { ac: [true, false, false, true, false, false], baska: false });
  assert.deepEqual(kur({ av: false, vp: false, ed: true, ku: false }), { ac: [false, false, true, false, false, true], baska: true });
});
test("igux11 #1/#3/#5: gecmisKur ilk yazımı yapar; bayrak olayları yalnız görünürlüğü günceller (liste yeniden çizilmez)", () => {
  const g = kes(HESAP, "function gecmisKur(");
  assert.ok(g.includes("gcErisimYaz();d.addEventListener('smc:aivideo',gcErisimYaz);d.addEventListener('smc:viralpro',gcErisimYaz);d.addEventListener('smc:kutuphane',gcErisimYaz);\n  d.addEventListener('smc:editor',function(){gcErisimYaz();avEdYaz()});"));
  assert.ok(g.includes("d.addEventListener('smc:aivideo',function(){avYeniYaz()});"), "igux1 dinleyicisi aynen");
  assert.doesNotMatch(kes(HESAP, "function gcErisimYaz("), /avCiz\(|gecmisCiz\(/);
  const y = kes(HESAP, "function avEdYaz(");
  assert.doesNotMatch(y, /gecmisCiz\(/);
  assert.equal((y.match(/avCiz\(/g) || []).length, 1, "yalnız menüsüz çizilmiş liste için tek yeniden çizim");
  assert.ok(y.includes("if(s!=='yok'&&$$('#avp-liste>li').length&&!$$('#avp-liste li[data-avp-ed]').length){avCiz();return}"));
});

/* ---------- 2) Tümünü indir ---------- */
for (const dil of ["tr", "en"]) {
  test(`igux11 #2 ${dil}: açıklamanın sonunda var olan dışa aktarıma bağlantı (Ayarlar › Veriler, ?sekme=veriler); satır başına .txt yok`, () => {
    const b = blok(SAYFA[dil]);
    assert.ok(b.includes(`<p class="gc-sakla-indir">${INDIR[dil][0]}</p>`));
    assert.doesNotMatch(b, /download=|\.txt/);
  });
}
test("igux11 #2: ?sekme=veriler Ayarlar'da Veriler sekmesini açar; dışa aktarım taslakları içerir (metin 'taslakların' der)", () => {
  assert.match(HESAP, /var AY_SEKME=\{[^}]*veriler:'veri'/);
  assert.match(HESAP, /\[\?&\]sekme=\(\[a-z\]\+\)/);
  assert.ok(oku("en/hesap/settings.html").length > 0 && oku("hesap/ayarlar.html").length > 0);
  const P = wOku("platform.js"), i = P.indexOf("exportData");
  assert.ok(i >= 0 && /drafts|taslak/i.test(P.slice(i, i + 4000)), "dışa aktarım taslakları kapsar");
});

/* ---------- 3) Editör’de düzenle ---------- */
test("igux11 #3: avEdDurum — smcHak.editor önce, yoksa sessionStorage ('1' açık, 'k' kilit); bayrak kapalıysa yedek okunmaz", () => {
  const D = (hak, ss = {}) => new Function("window", "sessionStorage", F("avEdDurum") + "\nreturn avEdDurum();")(hak === undefined ? {} : { smcHak: hak }, oturum(ss));
  assert.equal(D({ editor: { acik: true, kilit: false } }), "acik");
  assert.equal(D({ editor: { acik: false, kilit: true } }), "kilit");
  assert.equal(D({ editor: { acik: false, kilit: false } }, { "smc-editor": "1" }), "yok");
  assert.equal(D(undefined, { "smc-editor": "1" }), "acik");
  assert.equal(D({}, { "smc-editor": "k" }), "kilit");
  assert.equal(D(undefined), "yok");
});
for (const dil of ["tr", "en"]) {
  test(`igux11 #3 ${dil}: Editör açıkken her AI satırının Diğer menüsünde ilk öğe "Editör’de düzenle" → taslak + editore=1; Sil'siz hesapta da menü var`, () => {
    const { kok } = avCalistir({ dil, hak: { editor: { acik: true, kilit: false } } });
    const s = satirlar(kok); assert.equal(s.length, 2);
    s.forEach((li, i) => {
      const m = menu(li); assert.ok(m && gorunur(m), "menü görünür");
      const a = edLi(li, "acik"); assert.ok(a && gorunur(a));
      const o = a.children[0];
      assert.equal(o.tagName, "A"); assert.equal(o.className, "ck-acilir__oge");
      assert.equal(o.getAttribute("href"), (dil === "en" ? "/en/ai-video?draft=" : "/ai-video?taslak=") + proje(i + 1).id + "&editore=1");
      assert.equal(o.textContent, dil === "en" ? "Edit in Editor" : "Editör’de düzenle");
      assert.equal(edLi(li, "kilit").hidden, true, "kilit öğesi gizli");
      assert.equal(m.hepsi().filter((e) => e.siniflar().includes("avp-sil")).length, 0, "silinemez hesapta Sil yok");
      assert.ok(!/data-ck-birincil|btn-birincil/.test(JSON.stringify(o.attrs) + o.className), "amber değil");
    });
  });
  test(`igux11 #3 ${dil}: kilitte var olan Pro gösterimi — fiyat sayfasına bağlantı + Pro rozeti (aria-hidden), ad aria-label'da`, () => {
    const { kok } = avCalistir({ dil, hak: { editor: { acik: false, kilit: true } }, silinebilir: true });
    const li = satirlar(kok)[0], k = edLi(li, "kilit"), o = k.children[0];
    assert.ok(gorunur(k)); assert.equal(edLi(li, "acik").hidden, true);
    assert.equal(o.getAttribute("href"), dil === "en" ? "/en/pricing#pl-pro" : "/fiyatlar#pl-pro");
    assert.equal(o.getAttribute("aria-label"), dil === "en" ? "Edit in Editor · Available on Pro" : "Editör’de düzenle · Pro’da var");
    const r = o.children.find((e) => e.siniflar().includes("ck-rozet"));
    assert.ok(r && r.className === "ck-rozet ck-rozet--bilgi" && r.textContent === "Pro" && r.getAttribute("aria-hidden") === "true" && r.hasAttribute("data-pro-rozet"));
    const m = menu(li), oge = m.hepsi().filter((e) => e.tagName === "LI");
    assert.ok(oge.indexOf(k) < oge.findIndex((e) => e.hepsi().some((x) => x.siniflar().includes("avp-sil"))), "Editör öğesi Sil'den önce");
  });
}
test("igux11 #3: Editör kapalı hesapta öğe görünmez; Sil de yoksa menü hiç kurulmaz", () => {
  const a = avCalistir({ hak: { editor: { acik: false, kilit: false } } });
  satirlar(a.kok).forEach((li) => assert.equal(menu(li), null));
  const b = avCalistir({ hak: { editor: { acik: false, kilit: false } }, silinebilir: true });
  satirlar(b.kok).forEach((li) => { assert.ok(gorunur(menu(li))); assert.equal(gorunur(edLi(li, "acik")), false); assert.equal(gorunur(edLi(li, "kilit")), false); });
});
test("igux11 #3: bayrak sonradan gelince (smc:editor → avEdYaz) öğe açılır/kapanır, liste yeniden çizilmez; boş kalan menü gizlenir", () => {
  const hak = { editor: { acik: false, kilit: false } };
  const r = avCalistir({ hak, silinebilir: true });
  const li0 = satirlar(r.kok)[0], m0 = menu(li0);
  hak.editor = { acik: true, kilit: false }; r.api.avEdYaz();
  assert.equal(satirlar(r.kok)[0], li0, "aynı satır (yeniden çizim yok)");
  assert.ok(gorunur(edLi(li0, "acik"))); assert.equal(edLi(li0, "kilit").hidden, true);
  hak.editor = { acik: false, kilit: true }; r.api.avEdYaz();
  assert.equal(edLi(li0, "acik").hidden, true); assert.ok(gorunur(edLi(li0, "kilit")));
  /* Sil'siz hesap: Editör açıkken kurulan menü, Editör kapanınca gizlenir */
  const h2 = { editor: { acik: true, kilit: false } }, r2 = avCalistir({ hak: h2 });
  const m2 = menu(satirlar(r2.kok)[0]); assert.ok(gorunur(m2));
  h2.editor = { acik: false, kilit: false }; r2.api.avEdYaz();
  assert.equal(m2.hidden, true, "görünür öğesi kalmayan menü gizli");
  h2.editor = { acik: true, kilit: false }; r2.api.avEdYaz();
  assert.equal(m2.hidden, false);
  assert.ok(m0 && gorunur(m0));
  /* menüsüz çizilmiş satır (Sil yok, Editör henüz bilinmiyor): bayrak gelince liste bir kez yeniden çizilir ve öğe görünür */
  const h3 = {}, r3 = avCalistir({ hak: h3 });
  assert.equal(menu(satirlar(r3.kok)[0]), null);
  h3.editor = { acik: true, kilit: false }; r3.api.avEdYaz();
  const li3 = satirlar(r3.kok)[0]; assert.ok(menu(li3) && gorunur(edLi(li3, "acik")));
  assert.equal(satirlar(r3.kok).length, 2, "satır sayısı aynı (yeniden çizim, ikileme yok)");
});
test("igux11 #3: aktarım mantığı aivideo-editore.js'te (değişmedi); Geçmiş yalnız bağlantı kurar, igux12 açılışı okur", () => {
  const c = F("avEdDurum", "avEdOge", "avEdYaz");
  assert.doesNotMatch(c, /SmcAvEditore|fetch\(|api\(|innerHTML|outerHTML|insertAdjacentHTML|style|kilitliMi/);
  assert.match(oku("assets/aivideo.js"), /r\.ed=q\.get\('editore'\)==='1'/, "igux12 canlı: ai-video ?editore=1 okur");
  assert.ok(kes(HESAP, "function avCiz(").includes("if(sil||eds!=='yok'){"), "menü Sil ya da Editör durumu varsa kurulur");
});

/* ---------- 4) AI uyarısı kalıcı yol ---------- */
const AI_NOT = {
  tr: "AI Video projelerin yalnız bu tarayıcıda durur (en çok 10). Çıkış yaptığında ya da oturumun sona erdiğinde (en geç 30 gün) silinir. Kalıcı kopya için Editör’e aktar ya da videoyu indir.",
  en: "Your AI Video projects live only in this browser (up to 10). They’re deleted when you log out or your session ends (30 days at most). For a permanent copy, send it to Editor or download the video.",
};
for (const dil of ["tr", "en"]) {
  test(`igux11 #4 ${dil}: AI uyarısında kalıcı yol cümlesi; ATL dizesi birebir aynı (AI Video sayfası da aynı cümleyi gösterir)`, () => {
    assert.equal(TL.M[dil].sakla, AI_NOT[dil]);
    assert.ok(SAYFA[dil].includes(`<p class="ck-uyari__metin">${AI_NOT[dil]}</p>`));
  });
}

/* ---------- 5) başka yerler ---------- */
const BASKA = {
  tr: '<p class="ck-durum__metin gc-baska" id="gc-baska" hidden><span data-gc-erisim="vp" hidden>Viral Pro videoların <a href="/ai-video?sekme=viral-pro">Viral Pro</a> › Projeler’de 30 gün kalır.</span> <span data-gc-erisim="ed" hidden>Editör projelerin sen silene kadar <a href="/editor">Editör</a>’de kalır.</span></p>',
  en: '<p class="ck-durum__metin gc-baska" id="gc-baska" hidden><span data-gc-erisim="vp" hidden>Your Viral Pro videos stay in <a href="/en/ai-video?tab=viral-pro">Viral Pro</a> › Projects for 30 days.</span> <span data-gc-erisim="ed" hidden>Your Editor projects stay in <a href="/en/editor">Editor</a> until you delete them.</span></p>',
};
for (const dil of ["tr", "en"]) {
  test(`igux11 #5 ${dil}: ilk kullanım boşunda eylemin altında "başka yerler" satırı; gizli başlar, iki parça erişime göre`, () => {
    const h = SAYFA[dil], i = h.indexOf('id="gecmis-bos"'), j = h.indexOf("</div>\n", h.indexOf("ck-durum__eylem", i));
    assert.ok(i >= 0 && j > i);
    const b = h.slice(i, h.indexOf("</div>", j + 7) + 6);
    assert.ok(b.includes(BASKA[dil]), "satır");
    assert.ok(b.indexOf("ck-durum__eylem") < b.indexOf('id="gc-baska"'), "eylemden sonra");
    assert.equal((h.match(/data-ck-birincil/g) || []).length, 0, "statik HTML'de amber eklenmedi (tek amber JS'teki boş durum eylemi)");
    assert.doesNotMatch(BASKA[dil], /btn|data-ck-birincil/, "satır düz bağlantı");
  });
}

/* ---------- CSS ---------- */
test("igux11 CSS: kapalı açıklama satır yüksekliğini değiştirmez (>600 float + satır içi özet; ≤600 iki sabit satır); panel tam genişlik altta", () => {
  for (const s of [
    'body[data-sayfa="gecmis"] .st-icerik .sonuc-satir:has(>.gc-sakla-d){display:flow-root}',
    'body[data-sayfa="gecmis"] .st-icerik .sonuc-satir:has(>.gc-sakla-d)>.sonuc-say:not(:empty):not(.ck-gizli){float:left;margin-inline-end:var(--s2);line-height:var(--ck-lh-13)}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-sakla-ozet{display:inline;list-style:none;cursor:pointer;',
    'body[data-sayfa="gecmis"] .st-icerik .gc-sakla-ozet::-webkit-details-marker{display:none}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-sakla-ozet:focus-visible{outline:',
    'body[data-sayfa="gecmis"] .st-icerik .gc-sakla-ic{clear:both;display:grid;',
    'body[data-sayfa="gecmis"] .st-icerik .gc-bos>.gc-baska[hidden]{display:none}',
    '.avp-diger[hidden]{display:none}',
  ]) assert.ok(CSS.includes(s), s);
  const i = CSS.indexOf("@media (max-width:600px){\n  /* igux3 inceleme 4"), m = CSS.slice(i, CSS.indexOf("\n}", i));
  for (const s of ['.sonuc-satir>.gc-sakla-d{grid-row:2}', '.sonuc-satir:has(>.gc-sakla-d){display:grid}', '.gc-sakla-l>li{grid-template-columns:minmax(0,1fr)}', '.gc-sakla-ac{margin-inline-start:0}', '.gc-sakla-bag{grid-column:1;justify-self:start}'])
    assert.ok(m.includes(s), s);
  assert.match(CSS, /@media \(pointer:coarse\)\{body\[data-sayfa="gecmis"\] \.st-icerik :is\(\.gc-sakla-ozet,\.gc-sakla-bag\)\{padding-block:var\(--s3\);margin-block:calc\(0px - var\(--s3\)\)\}\}/, "dokunmatikte 44 px");
  assert.match(CSS, /@media \(forced-colors:active\)\{\n  body\[data-sayfa="gecmis"\] \.st-icerik \.gc-sakla-ac\{color:ButtonText\}\n  body\[data-sayfa="gecmis"\] \.st-icerik \.gc-sakla-ic\{border-color:CanvasText\}/);
  const yeni = CSS.split("\n").filter((l) => /gc-sakla|gc-baska|avp-diger(\[hidden\]| \.ck-acilir__oge>\.ck-rozet)/.test(l) && !l.trim().startsWith("/*")).join("\n");
  assert.doesNotMatch(yeni, /#[0-9a-f]{3,6}\b|rgb\(|z-index:\d/i, "sabit renk ya da z-index yok");
});

/* ---------- EN sözlük ---------- */
test("igux11 EN: yeni menü dizeleri sözlükte; sayfa metinleri HTML'de (EN sayfası kendi dilinde)", () => {
  assert.equal(EN["Editör’de düzenle"], "Edit in Editor");
  assert.equal(EN["Editör’de düzenle · Pro’da var"], "Edit in Editor · Available on Pro");
  assert.doesNotMatch(blok(SAYFA.en), /[ğüşıöçĞÜŞİÖÇ]/, "EN açıklamada Türkçe harf yok");
});

/* ---------- kapsam ---------- */
test("igux11 kapsam: Viral bayrağı, kilitliMi, fiyat/hak metni, hak-cip ve sunucu değişmedi; yeni işlevlerde HTML dizesi/satır içi stil yok", () => {
  const c = F("avEdDurum", "avEdOge", "avEdYaz", "gcErisim", "gcErisimYaz");
  assert.doesNotMatch(c, /kilitliMi|viral_?aylik|VIRAL_|innerHTML|insertAdjacentHTML|outerHTML|\.style\b|setItem/);
  assert.doesNotMatch(c, /<[a-z]+[\s>]/i, "HTML dizesi yok");
  assert.doesNotMatch(c, /₺|\d ?TL\b|\$\d|fiyat(?!lar#pl-pro)/, "fiyat metni yok (yalnız var olan Pro bağlantısı)");
});

/* ---------- ?v ---------- */
function htmller(dir, acc = []) {
  for (const a of readdirSync(dir)) { const p = dir + "/" + a; const st = statSync(p); if (st.isDirectory()) htmller(p, acc); else if (a.endsWith(".html")) acc.push(p); }
  return acc;
}
test("igux11 ?v: smc-hesap.js f80 (33 sayfa), smc-hesap.css f59 (12; gbux12), aivideo-taslak-liste.js f8 (ai-video TR + EN); eski sürüm yok", () => {
  const kokDir = new URL(".", S).pathname.replace(/\/$/, "");
  let js = 0, css = 0, atl = 0;
  for (const p of htmller(kokDir)) {
    const h = readFileSync(p, "utf8");
    if (h.includes("smc-hesap.js")) { assert.match(h, /smc-hesap\.js\?v=f122"/, p); js++; }
    if (h.includes("smc-hesap.css")) { assert.match(h, /smc-hesap\.css\?v=f76"/, p); css++; }
    if (h.includes("aivideo-taslak-liste.js")) { assert.match(h, /aivideo-taslak-liste\.js\?v=f10"/, p); atl++; }
  }
  assert.equal(js, 35); assert.equal(css, 12); assert.equal(atl, 2);
  assert.match(ATL.slice(0, 200), /aivideo-taslak-liste\.js\?v=f10/);
});
