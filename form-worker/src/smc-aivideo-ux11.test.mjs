// SMC AI Video UX bölüm 11 (22.12): Kalite kontrolü + viral potansiyeli (B04, B14; ortak dil O5, O6, O12).
// B14-1 iç kodlar (K5, K9 … L7) arayüzde görünmez: "Ölçülemeyen sinyaller (n)" kapalı açılır bölümünde insan dilinde liste, kodlar
// yalnız ck-durum__kod satırında; TR/EN tek sözlük (METIN). B14-3 "Düzelt" / "Değerlendirmeyi yenile" SMC btn tabanıyla
// (btn btn-cizgi btn-kucuk). B14-4 düşük puan uyarısı yalnız kartın içinde (SmcAvBrif.durum sözleşmesi), Paylaş kartının üstünde
// ikinci kopya yok. B04-1 kalite satırında "Sahne 3'e git" düğmesi (TR yönelme eki), B04-3 ihlal yokken "Otomatik düzelt" gizli.
// Puan hesabı, eşikler ve Viral bayrağı mantığı değişmez. aivideo-viral-puan.js f4, aivideo.js f52, aivideo.css f32.
// İnceleme: uyarı kutusuna rol yok (görünür olunca bir kez duyur), AI yokken/beklerken L ölçülemeyen listesine girmez, AI kapalıyken
// "şu an"sız metin, uyarı kutusu tam genişlik, kalite satırları subgrid, sahneGitY kendi satırında (birleştirme yok), ’ tipografik.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/";
const oku = p => readFileSync(new URL(KOK + p, import.meta.url), "utf8");
const C = req(KOK + "assets/aivideo-viral-puan.js");
const PL = req(KOK + "assets/aivideo-platform.js");
const VRM = req(KOK + "assets/aivideo-viral.js");
const SRC = oku("assets/aivideo-viral-puan.js"), JS = oku("assets/aivideo.js"), CSS = oku("assets/aivideo.css");
const TR = oku("ai-video.html"), EN = oku("en/ai-video.html");
function islev(ad, K = JS) { const i = K.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); let n = 0, j = K.indexOf("{", i); for (; j < K.length; j++) { if (K[j] === "{") n++; else if (K[j] === "}" && --n === 0) break; } return K.slice(i, j + 1); }

/* ---- sahte DOM (yalnız bu dosya) ---- */
function sahteDom() {
  const yap = ad => {
    const e = { tagName: ad.toUpperCase(), children: [], parentNode: null, hidden: false, id: "", className: "", attr: {}, on: {}, _t: "", value: "", type: "", yazim: 0 };
    Object.defineProperty(e, "textContent", { get() { return e._t + e.children.map(c => c.textContent).join(""); }, set(v) { e.yazim++; e._t = String(v); e.children.forEach(c => { c.parentNode = null; }); e.children = []; } });
    e.appendChild = c => { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = e; e.children.push(c); return c; };
    e.insertBefore = (c, ref) => { if (c.parentNode) c.parentNode.removeChild(c); const i = ref ? e.children.indexOf(ref) : -1; c.parentNode = e; if (i < 0) e.children.push(c); else e.children.splice(i, 0, c); return c; };
    e.removeChild = c => { e.children = e.children.filter(x => x !== c); c.parentNode = null; return c; };
    e.setAttribute = (k, v) => { e.attr[k] = String(v); };
    e.addEventListener = (t, f) => { (e.on[t] ||= []).push(f); };
    e.click = () => (e.on.click || []).forEach(f => f({}));
    e.focus = () => {};
    e.hepsi = f => { const o = [], s = [...e.children]; while (s.length) { const x = s.shift(); if (f(x)) o.push(x); s.unshift(...x.children); } return o; };
    e.bul = f => e.hepsi(f)[0] || null;
    return e;
  };
  return { createElement: yap, createTextNode: t => { const x = yap("#text"); x._t = t; return x; } };
}
const sinifli = (k, s) => k.hepsi(x => (" " + x.className + " ").includes(" " + s + " "));
/* görünen metin: gizli dallar ve kapalı <details> içeriği (summary hariç) sayılmaz */
function gorunenMetin(e, kapaliIc = false) {
  if (e.hidden) return "";
  if (kapaliIc && e.tagName !== "SUMMARY") return "";
  const det = e.tagName === "DETAILS" && !e.open;
  return e._t + e.children.map(c => gorunenMetin(c, det)).join(" ");
}
const bekle = (ms = 0) => new Promise(r => setTimeout(r, ms));
const sah = (metin, o = {}) => ({ tur: "metin", vurus: 4, satirlar: metin ? [metin] : [], ...o });
const IYI = () => ({ kip: "viral", bpm: 120, sahneler: [
  sah("Faturan neden geç ödeniyor?", { hareket: "zoom" }),
  ...Array.from({ length: 8 }, (_, i) => sah(`Adım ${i + 1} kısa`, { hareket: "kay", gecis: i === 0 ? "whip" : "kes" })),
  sah("Dene", { hareket: "kay", efekt: "sarkac" }),
], aciklama: "E-fatura ipuçları #efatura #kobi", etiketler: ["muhasebe"] });
const DUSUK = () => { const f = IYI(); f.sahneler.forEach(s => { s.satirlar = ["bir iki üç dört beş altı yedi sekiz"]; delete s.hareket; s.vurus = 12; }); return f; };
const CTX = (o = {}) => ({ platform: "instagram", tts: true, konusma: [], kisi0: true, gecmis: ["Bambaşka bir açılış", "Yine başka kanca", "Üçüncü örnek metin"], logo: true, PL, ...o });
const OLC = (p = 4) => Object.fromEntries(C.L_KOD.map(k => [k, { puan: k === "L2" ? 2 : p, gerekce: `${k} gerekçe`, oneri: "" }]));
const Q_VIRAL = { aivideo_kredi: { viral: { kalan: 2 } } };

async function panel({ film = IYI(), fetchYanit = { ok: false, error: "llm_busy" }, ctx = {}, EN: en = false } = {}) {
  const d = sahteDom(), govdeEl = d.createElement("div"), kart = d.createElement("div"); kart.id = "av-paylas-kart"; govdeEl.appendChild(kart);
  let paylasCagri = 0; const duyulan = [];
  const w = { fetch: async () => ({ json: async () => fetchYanit }), AbortController };
  const p = C.bagla({ w, d, EN: en, film: () => film, ctx: () => Promise.resolve(CTX(ctx)), VRM: { ...VRM, quotaAl: async () => Q_VIRAL }, api: "https://api.test", jeton: () => "tok", aiAcik: () => true,
    S: { enAzVurus: () => 1 }, yenile() {}, sahne() {}, bolum() {}, talimat: () => d.createElement("textarea"), duyur: m => duyulan.push(m), paylasKart: () => { paylasCagri++; return kart; } });
  await bekle(5); await bekle(5);
  return { p, d, govdeEl, kart, paylasSay: () => paylasCagri, duyulan };
}

test("ön koşul: sözdizimi, DOM yalnız createElement/textContent, satır içi stil yok; aivideo.js ≤889 satır", () => {
  assert.doesNotThrow(() => new Function(SRC));
  assert.doesNotThrow(() => new Function(JS));
  assert.doesNotMatch(SRC, /innerHTML|outerHTML|insertAdjacentHTML|\.style\.|cssText|setAttribute\('style'/);
  assert.ok(JS.split("\n").length - (JS.endsWith("\n") ? 1 : 0) <= 889, "aivideo.js satır bütçesi");
});

test("B14-1 sözlük: her K/L kodunun TR ve EN insan dilinde adı var, adlarda kod yok; eski 'ölçülemedi: <kod>' satırı ve '(L)' jargonu kalktı", () => {
  for (const dil of ["tr", "en"]) {
    const M = C.METIN[dil];
    for (const k of C.K_KOD.concat(C.L_KOD)) { assert.ok(M.ad[k] && M.ad[k].length > 3, dil + " " + k); assert.doesNotMatch(M.ad[k], /\b[KL]\d/, dil + " " + k); }
    for (const a of ["olcmeyenNot", "lYok", "lKapali", "lNot", "lYukleniyor"]) assert.doesNotMatch(M[a], /\b[KL]\d|\([KL]\)|\b[KL] (ölçülemedi|not measurable)/, dil + " " + a);
    assert.equal(M.olculemedi, undefined, "kod listeli eski etiket kalktı");
    assert.match(M.olcmeyen(3), /3/);
  }
  assert.equal(C.METIN.tr.olcmeyen(4), "Ölçülemeyen sinyaller (4)");
  assert.equal(C.METIN.en.olcmeyen(4), "Signals not measured (4)");
  assert.match(C.METIN.tr.olcmeyenNot, /puanı düşürmez/); assert.match(C.METIN.en.olcmeyenNot, /don’t lower it/);
  assert.doesNotMatch(SRC, /M\.olculemedi|olcmeyen\.join\(/, "kodlar düz metinle birleştirilmez");
});

test("B14-1 olcmeyenler(): K12 (videoda uygulanmaz) listelenmez; L'nin hepsi ölçülemediyse tek satır; kısmi L tek tek; puan hesabı aynı", () => {
  const r = C.hesapla(IYI(), CTX({ tts: null, kisi0: null, gecmis: [] }), null);
  const x = C.olcmeyenler(r, false);
  assert.deepEqual(x.kodlar, ["K4", "K5", "K9", "K10", "L1", "L2", "L3", "L4", "L5", "L6", "L7"]);
  assert.equal(x.say, 11);
  assert.deepEqual(x.satirlar, ["Seslendirme ve ses efekti", "Ekran yazısı seslendirmeden farklı", "İlk sahnede insan", "Kanca özgünlüğü", "Yapay zekâ değerlendirmesi (7 sinyal)"]);
  assert.deepEqual(C.olcmeyenler(r, true).satirlar.slice(-1), ["AI review (7 signals)"]);
  // kısmi L: geçersiz puanlı ölçüt tek başına adıyla
  const o = OLC(); o.L3 = { puan: "x" };
  const r2 = C.hesapla(IYI(), CTX(), o), x2 = C.olcmeyenler(r2, false);
  assert.deepEqual(x2.kodlar, ["L3"]); assert.deepEqual(x2.satirlar, ["Gönderilebilirlik"]);
  // her şey ölçüldüyse (K12 hariç) boş
  assert.deepEqual(C.olcmeyenler(C.hesapla(IYI(), CTX(), OLC()), false), { say: 0, satirlar: [], kodlar: [] });
  // yalnız gösterim: hesapla K12'yi hâlâ ölçülemedi döndürür, puan değişmedi
  assert.equal(r.K.find(k => k.kod === "K12").durum, "olculemedi");
  assert.equal(C.birlestir(80, 60), Math.round(0.55 * 80 + 0.45 * 60));
  assert.equal(C.SABIT.ESIK.uyari, 50);
});

test("B14-1 panel: kodlar görünür metinde yok; kapalı 'Ölçülemeyen sinyaller (n)' içinde insan dilinde liste + kodlar yalnız ck-durum__kod (TR/EN)", async () => {
  for (const en of [false, true]) {
    const x = await panel({ EN: en, ctx: { tts: false, kisi0: null } });
    const oy = x.p.kok.bul(e => e.tagName === "DETAILS");
    assert.ok(oy, "açılır bölüm");
    assert.equal(oy.className, "st-acilir av-vp-olcmeyen"); assert.equal(oy.hidden, false); assert.ok(!oy.open, "varsayılan kapalı");
    assert.equal(oy.children[0].tagName, "SUMMARY");
    // inceleme: AI değerlendirmesi alınamadıysa L listeye girmez (nedeni durum satırında; "yeterli veri yok" L için yanlış olurdu)
    assert.equal(oy.children[0].textContent, en ? "Signals not measured (2)" : "Ölçülemeyen sinyaller (2)");
    const li = oy.bul(e => e.className === "av-vp-olcmeyen-liste").children.map(c => c.textContent);
    assert.deepEqual(li, en ? ["On-screen text differs from voiceover", "Person in the first scene"] : ["Ekran yazısı seslendirmeden farklı", "İlk sahnede insan"]);
    const kod = sinifli(oy, "ck-durum__kod");
    assert.equal(kod.length, 1); assert.equal(kod[0].textContent, (en ? "Signal codes: " : "Sinyal kodları: ") + "K5, K9");
    assert.doesNotMatch(gorunenMetin(x.p.kok), /\b[KL]\d{1,2}\b/, "kapalıyken hiçbir kod görünmez");
    // açılınca kod yalnız ck-durum__kod satırında
    const kodsuz = x.p.kok.hepsi(e => e._t && /\b[KL]\d{1,2}\b/.test(e._t));
    assert.deepEqual(kodsuz, kod, "kod içeren tek düğüm ck-durum__kod");
    const lDurum = x.p.kok.bul(e => e.className === "ince");
    assert.equal(lDurum.textContent, en ? "The AI review isn’t available right now; the score uses only the plan and scene data." : "Yapay zekâ değerlendirmesi şu an alınamadı; puan yalnız plan ve sahne verisinden hesaplandı.");
    x.p.kapat();
  }
  // olcmeyenler(r, en, lDis): lDis iken L hiç sayılmaz; sayı ile madde sayısı tutar
  const rH = C.hesapla(IYI(), CTX({ tts: false, kisi0: null }), null), xH = C.olcmeyenler(rH, false, true);
  assert.deepEqual(xH, { say: 2, satirlar: ["Ekran yazısı seslendirmeden farklı", "İlk sahnede insan"], kodlar: ["K5", "K9"] });
  assert.equal(xH.say, xH.satirlar.length);
  // AI beklenirken de L listede yok (sonuç gelince sayı zıplamaz)
  const fb = { ok: true, olcutler: OLC(5) }; let coz; const askida = new Promise(r => { coz = r; });
  { const d = sahteDom(), film = IYI();
    const w = { fetch: () => askida, AbortController };
    const p = C.bagla({ w, d, EN: false, film: () => film, ctx: () => Promise.resolve(CTX({ tts: false, kisi0: null })), VRM: { ...VRM, quotaAl: async () => Q_VIRAL }, api: "https://api.test", jeton: () => "tok", aiAcik: () => true,
      S: { enAzVurus: () => 1 }, yenile() {}, sahne() {}, bolum() {}, talimat: () => d.createElement("textarea"), duyur() {} });
    await bekle(5); await bekle(5);
    assert.equal(p.kok.bul(e => e.className === "ince").textContent, "Yapay zekâ değerlendirmesi alınıyor…");
    assert.equal(p.kok.bul(e => e.tagName === "DETAILS").children[0].textContent, "Ölçülemeyen sinyaller (2)");
    coz({ json: async () => fb }); await bekle(5); await bekle(5);
    assert.equal(p.kok.bul(e => e.tagName === "DETAILS").children[0].textContent, "Ölçülemeyen sinyaller (2)", "sonuç gelince sayı aynı");
    p.kapat(); }
  // AI hiç açık değilse (örnek kip) "şu an alınamadı" denmez; yenile düğmesi gizli
  for (const en of [false, true]) {
    const d = sahteDom(), film = IYI();
    const p = C.bagla({ w: { fetch: async () => ({ json: async () => ({}) }), AbortController }, d, EN: en, film: () => film, ctx: () => Promise.resolve(CTX()), VRM: { ...VRM, quotaAl: async () => Q_VIRAL }, api: "https://api.test", jeton: () => "tok", aiAcik: () => false,
      S: { enAzVurus: () => 1 }, yenile() {}, sahne() {}, bolum() {}, talimat: () => d.createElement("textarea"), duyur() {} });
    await bekle(5); await bekle(5);
    const t = p.kok.bul(e => e.className === "ince").textContent;
    assert.equal(t, en ? "The score uses only the plan and scene data; no AI review was used." : "Puan yalnız plan ve sahne verisinden hesaplandı; yapay zekâ değerlendirmesi kullanılmadı.");
    assert.doesNotMatch(t, /şu an|right now/);
    assert.equal(p.kok.bul(e => e.tagName === "BUTTON" && /yenile|Refresh/.test(e.textContent)).hidden, true);
    p.kapat();
  }
  // hepsi ölçüldüyse açılır bölüm gizli; durum satırı "hak harcamaz"
  const y = await panel({ fetchYanit: { ok: true, olcutler: OLC(5) } });
  assert.equal(y.p.kok.bul(e => e.tagName === "DETAILS").hidden, true);
  assert.equal(y.p.kok.bul(e => e.className === "ince").textContent, "Yapay zekâ puanları son değerlendirmeye göre; hak harcamaz.");
  y.p.kapat();
});

test("B14-3: panelin bütün düğmeleri SMC btn tabanıyla (btn btn-cizgi btn-kucuk); tabansız btn-cizgi kalmadı; satır kalite satırı düzeninde", async () => {
  const x = await panel({ film: DUSUK(), ctx: { tts: false, kisi0: false } });
  const d = x.p.kok.hepsi(e => e.tagName === "BUTTON");
  assert.ok(d.length >= 2, "Düzelt + Yenile");
  for (const b of d) { assert.equal(b.className, "btn btn-cizgi btn-kucuk", b.textContent); assert.equal(b.type, "button"); }
  assert.ok(d.some(b => b.textContent === "Değerlendirmeyi yenile"));
  for (const li of x.p.kok.bul(e => e.className === "av-kalite-liste").children) assert.equal(li.className, "av-kalite-oge av-kalite-on");
  assert.doesNotMatch(SRC, /el\('button', 'btn-/, "tabansız düğme yok");
  assert.ok(!d.some(b => b.attr["data-ck-birincil"] != null), "amber yalnız sayfanın tek birincilinde");
  x.p.kapat();
});

test("B14-4: puan < 50 → uyarı kartın içinde rozetin hemen altında (kit ck-uyari--uyari), Paylaş kartına dokunulmaz; ≥ 50 gizli; kapat gizler", async () => {
  const x = await panel({ film: DUSUK(), ctx: { tts: false, kisi0: false } });
  assert.ok(x.p.sonuc().uyari);
  assert.deepEqual(x.govdeEl.children, [x.kart], "Paylaş kartının önüne kopya eklenmez");
  assert.equal(x.paylasSay(), 0, "paylasKart hiç çağrılmaz");
  const k = x.p.kok, u = k.bul(e => e.id === "av-vp-uyari"), i = k.children.indexOf(u);
  assert.equal(u.parentNode, k); assert.equal(k.children[i - 1].children[0].className, "rozet rozet-uyari", "rozetin altında (rozet rengi O8 kabuk işi, değişmedi)");
  assert.equal(u.hidden, false); assert.equal(u.attr.role, undefined, "SmcAvBrif.durum sözleşmesi: kutuya rol verilmez (çift okuma olmaz)");
  assert.equal(x.duyulan.filter(m => m === "Tahmini puan düşük. En zayıf sinyallerden başlayabilirsin.").length, 1, "gizliden görünüre geçince bir kez duyurulur");
  x.p.tazele(); await bekle(450);
  assert.equal(x.duyulan.filter(m => /Tahmini puan düşük/.test(m)).length, 1, "görünür kaldıkça yeniden duyurulmaz");
  assert.match(u.className, /^ck-uyari ck-uyari--uyari av-durum/); assert.match(u.className, /av-vp-uyari/);
  assert.equal(sinifli(u, "ck-uyari__metin")[0].textContent, "Tahmini puan düşük. En zayıf sinyallerden başlayabilirsin.");
  // "engellemez" kartta tek yerde (açıklama); uyarı aynı bilgiyi tekrar etmez
  const metin = gorunenMetin(k); assert.equal(metin.split("engellemez").length - 1, 1, metin);
  assert.doesNotMatch(u.textContent, /\b[KL]\d/);
  x.p.kapat(); assert.equal(u.hidden, true);
  const y = await panel({ fetchYanit: { ok: true, olcutler: OLC(5) } });
  assert.ok(!y.p.sonuc().uyari); assert.equal(y.p.kok.bul(e => e.id === "av-vp-uyari").hidden, true);
  y.p.kapat();
});

test("B14-4 sözleşme: SmcAvBrif.durum yüklüyse uyarı kutusunu o kurar; aynı metin yeniden yazılmaz (ekran okuyucu tekrar okumaz)", async () => {
  const d0 = sahteDom(), eskiDoc = globalThis.document, eskiB = globalThis.SmcAvBrif;
  globalThis.document = d0;
  globalThis.SmcAvBrif = req(KOK + "assets/aivideo-brif.js");
  let cagri = 0; const asil = globalThis.SmcAvBrif.durum;
  globalThis.SmcAvBrif = { ...globalThis.SmcAvBrif, durum: (k, o) => { cagri++; assert.equal(o.tur, "uyari"); return asil(k, o); } };
  try {
    const x = await panel({ film: DUSUK(), ctx: { tts: false, kisi0: false } });
    const u = x.p.kok.bul(e => e.id === "av-vp-uyari");
    assert.equal(cagri, 1);
    assert.equal(u.className, "ck-uyari ck-uyari--uyari av-durum av-vp-uyari");
    assert.equal(u.children[0].className, "ck-uyari__govde"); assert.equal(u.children[0].children[0].className, "ck-uyari__metin");
    assert.equal(sinifli(u, "ck-durum__kod").length, 0, "uyarıda kod yok");
    const yazim = u.yazim;
    x.p.tazele(); await bekle(450);
    assert.equal(cagri, 1); assert.equal(u.yazim, yazim, "metin aynıysa kutu yeniden kurulmaz");
    x.p.kapat();
  } finally { globalThis.document = eskiDoc; if (eskiB === undefined) delete globalThis.SmcAvBrif; else globalThis.SmcAvBrif = eskiB; }
});

test("B04-1: 'Sahne N’e git' (tipografik kesme) — TR yönelme eki sayının okunuşuna göre, EN 'Go to scene N'; kalite satırı SMC btn-cizgi düğmesi, sahneyeGit'e bağlı", () => {
  const kod = JS.match(/var GIT_EK=[^;]*;function sahneGitY\(n\)\{[^\n]*?\}(?=\n|$)/);
  assert.ok(kod, "sahneGitY bulundu");
  // inceleme: yardımcı var olan dugme satırına eklenmez (satır bütçesi birleştirmeyle tutulmaz), kendi satırında
  const satir = JS.split("\n").find(l => l.includes("function sahneGitY("));
  assert.ok(!satir.includes("function dugme("), "dugme satırıyla birleşik değil");
  const yap = en => new Function("EN", "function T(tr,en){return EN?en:tr}\n" + kod[0] + "\nreturn sahneGitY;")(en);
  const tr = yap(false), beklenen = { 1: "1’e", 2: "2’ye", 3: "3’e", 4: "4’e", 5: "5’e", 6: "6’ya", 7: "7’ye", 8: "8’e", 9: "9’a", 10: "10’a", 11: "11’e", 12: "12’ye",
    16: "16’ya", 19: "19’a", 20: "20’ye", 30: "30’a", 40: "40’a", 50: "50’ye", 60: "60’a", 70: "70’e", 80: "80’e", 90: "90’a", 100: "100’e" };
  for (const [n, y] of Object.entries(beklenen)) assert.equal(tr(Number(n)), "Sahne " + y + " git", n);
  assert.equal(yap(true)(3), "Go to scene 3");
  const k = islev("kalite");
  assert.ok(k.includes("li.appendChild(dugme(sahneGitY(n+1),'btn-cizgi btn-kucuk',function(){sahneyeGit(n)}))"));
  assert.ok(!k.includes("btn-metin"), "düz metin görünümlü düğme kalmadı");
  assert.ok(!k.includes("T('Sahne ','Scene ')+(n+1)"), "eski yalın etiket kalmadı");
  // dugme() 'btn ' tabanını ekler; sahneyeGit kartı açıp ilk alana odaklanır (odak kartı görünür alana kaydırır)
  assert.ok(JS.includes("function dugme(yazi,sinif,fn){var b=el('button','btn '+(sinif||'btn-cizgi'),yazi)"));
  assert.match(islev("sahneyeGit"), /if\(c\.ac\)c\.ac\(true\);var f=c\.querySelector\('select,input,textarea'\);if\(f\)f\.focus\(\)/);
});

test("B04-3: 'Otomatik düzelt' yalnız ihlal varken görünür (öneri tek başına göstermez); puan/kalite kapısı aynı", () => {
  const k = islev("kalite");
  assert.ok(k.endsWith("oto.hidden=!ih.length;\n  }"), "ihlal yokken gizli");
  assert.ok(JS.includes("var oto=dugme(T('Otomatik düzelt','Fix automatically'),'btn-cizgi btn-kucuk',function(){"));
});

test("CSS: aivideo.css sonunda 'UX bölüm 11' bölümü; satır düğmesi sıkışmaz; ölçülemeyen listesi belirteçlerle; sabit renk yok", () => {
  const i = CSS.indexOf("/* ---------- UX bölüm 11");
  assert.ok(i > 0 && CSS.indexOf("UX bölüm 7") < i, "en sonda");
  const b = CSS.slice(i);
  assert.ok(b.includes(".av-kalite-oge>.btn{flex:none;white-space:nowrap}"));
  assert.ok(b.includes(".av-vp-olcmeyen-liste{"));
  assert.ok(b.includes(".av-viral-puan>.av-vp-uyari{margin:0;justify-self:stretch}"), "uyarı kutusu tam genişlik");
  assert.ok(b.includes(".av-kalite .av-kalite-oge{grid-column:1/-1;grid-template-columns:subgrid}"), "satırlar ortak sütunlarda");
  assert.ok(b.indexOf(".av-kalite .av-kalite-oge{display:grid;grid-template-columns:auto minmax(0,1fr) auto") < b.indexOf("grid-template-columns:subgrid"), "subgrid yoksa yedek ızgara");
  assert.doesNotMatch(b, /#[0-9a-f]{3,8}\b|rgba?\(|!important/i);
});

test("?v: aivideo-viral-puan.js f4, aivideo.js f52, aivideo.css f32 (TR+EN); eski sürümler yok; yükleme sırası korunur", () => {
  for (const [ad, H] of [["tr", TR], ["en", EN]]) {
    assert.ok(H.includes('<script src="/assets/aivideo-viral-puan.js?v=f4" defer></script>'), ad);
    assert.ok(H.includes('<script src="/assets/aivideo.js?v=f103" defer></script>'), ad);
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f74">'), ad);
    for (const eski of ["aivideo-viral-puan.js?v=f2\"", "aivideo-viral-puan.js?v=f3\"", "/aivideo.js?v=f50\"", "/aivideo.js?v=f51\"", "aivideo.css?v=f30\"", "aivideo.css?v=f31\""]) assert.ok(!H.includes(eski), ad + " " + eski);
    assert.ok(H.indexOf("aivideo-viral-puan.js?v=f4") < H.indexOf("/assets/aivideo.js?v=f103"), ad);
  }
});
