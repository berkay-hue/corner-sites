// SMC Kütüphane K2 (Dalga 3, 21.12): çöp kutusu görünümü + arama + Sırala — istemci (varlik-cop.js f4 + varlik-sayfa.js f10 +
// varlik.css f5 + kutuphane.html / en/library.html). Sunucu tarafı varlik-liste-ara.test.mjs'te.
// a) varlik-cop.js: cop:false ana liste; q/sirala gönderimi; yankı → arama() true, yankısız 200 / 400 bad_param → false ve
//    sonra q/sirala gönderilmez; boşaltma ilerleme geri çağrısı + 10 tur sınırı; copKota.
// b) varlik-sayfa.js: URL durumu (TR cop/sirala, EN trash/sort) gidiş-dönüş; TR+EN metinler; onaylı kit diyalogları; aria-live.
// c) varlik.css: yeni sınıflar, gizleme kuralları, forced-colors; diyalog kuralları kalktı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const COP = oku("assets/varlik-cop.js");
const SAYFA = oku("assets/varlik-sayfa.js");
const CSS = oku("assets/varlik.css");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}

function copKur(yanit) {
  const cagri = [];
  const fetch = (url, o) => {
    cagri.push({ url, method: o.method });
    const r = yanit(url, o, cagri.length);
    return Promise.resolve({ ok: r.s >= 200 && r.s < 300, status: r.s, json: () => Promise.resolve(r.j) });
  };
  const depo = { getItem: (k) => (k === "smc-oturum" ? "A".repeat(43) : null) };
  const ctx = {
    window: {},
    document: { querySelector: (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.ornek.test/" } : null) },
    sessionStorage: depo, localStorage: depo, fetch, AbortController, setTimeout, clearTimeout, Promise, JSON, encodeURIComponent, String, Array,
  };
  vm.createContext(ctx);
  vm.runInContext(COP, ctx);
  return { VC: ctx.window.smcVarlikCop, cagri };
}
const T = "https://api.ornek.test/app/varlik";

/* ---------- a) varlik-cop.js ---------- */
test("a0: K-sira dil — dil=en yalnız sirala=ad ile gider; tr/varsayılan ya da başka sıralamada gönderilmez", async () => {
  const { VC, cagri } = copKur(() => ({ s: 200, j: { varliklar: [], sonraki: null, kota: {}, sirala: "ad", q: "" } }));
  await VC.liste({ cop: false, sirala: "ad", dil: "en" });
  assert.equal(cagri[0].url, T + "?sirala=ad&dil=en");
  await VC.liste({ cop: false, sirala: "ad", dil: "tr" });
  assert.equal(cagri[1].url, T + "?sirala=ad");
  await VC.liste({ cop: false, sirala: "boyut", dil: "en" });
  assert.equal(cagri[2].url, T + "?sirala=boyut");
  await VC.liste({ sirala: "ad", dil: "en", once: "imlec" });
  assert.equal(cagri[3].url, T + "?cop=1&once=imlec&sirala=ad&dil=en");
});

test("a1: cop:false ana liste — cop=1 yok; destek bilinmezken sirala=yeni yoklaması, yankısız 200 → false", async () => {
  const { VC, cagri } = copKur(() => ({ s: 200, j: { varliklar: [], sonraki: null, kota: {} } }));
  await VC.liste({ cop: false });
  assert.equal(cagri[0].url, T + "?sirala=yeni", "ilk istek desteği yoklar");
  assert.equal(VC.arama(), false, "yankısız 200 = eski worker");
  await VC.liste({ cop: false, tur: "gorsel", once: "x1" });
  assert.equal(cagri[1].url, T + "?tur=gorsel&once=x1", "eski worker'a q/sirala gitmez");
  assert.equal(VC.destek(), null, "ana liste çöp desteğini değiştirmez");
});

test("a1b: yoklama yankılanırsa arama() true; sonra varsayılan sıra gönderilmez", async () => {
  const { VC, cagri } = copKur(() => ({ s: 200, j: { varliklar: [], sonraki: null, kota: {}, sirala: "yeni", q: "" } }));
  await VC.liste({ cop: false });
  assert.equal(cagri[0].url, T + "?sirala=yeni");
  assert.equal(VC.arama(), true);
  await VC.liste({ cop: false, tur: "video" });
  assert.equal(cagri[1].url, T + "?tur=video");
});

test("a2: q ve sirala gönderilir; yankı → arama() true; yeni varsayılanı gönderilmez", async () => {
  const { VC, cagri } = copKur(() => ({ s: 200, j: { varliklar: [], sonraki: null, kota: {}, sirala: "ad", q: "logo %" } }));
  await VC.liste({ cop: false, q: "  logo %  ", sirala: "ad" });
  assert.equal(cagri[0].url, T + "?q=" + encodeURIComponent("logo %") + "&sirala=ad");
  assert.equal(VC.arama(), true);
  await VC.liste({ cop: false, sirala: "yeni" });
  assert.equal(cagri[1].url, T);
  await VC.liste({ cop: false, sirala: "hepsi" });
  assert.equal(cagri[2].url, T, "bilinmeyen sirala gönderilmez");
  await VC.liste({ cop: false, q: "x".repeat(120) });
  assert.equal(cagri[3].url, T + "?q=" + "x".repeat(80), "q 80 karakterde kesilir");
});

test("a3: yankısız 200 (eski worker) → arama() false; sonra q/sirala hiç gönderilmez", async () => {
  const { VC, cagri } = copKur(() => ({ s: 200, j: { varliklar: [], sonraki: null, kota: {} } }));
  await VC.liste({ cop: false, q: "a", sirala: "boyut" });
  assert.equal(VC.arama(), false);
  await VC.liste({ cop: false, q: "a", sirala: "boyut", tur: "video" });
  assert.equal(cagri[1].url, T + "?tur=video");
});

test("a4: 400 bad_param (q|sirala|once) → arama() false; başka alan değiştirmez", async () => {
  const a = copKur(() => ({ s: 400, j: { ok: false, error: "bad_param", field: "tur" } }));
  await a.VC.liste({ cop: false, sirala: "eski" });
  assert.equal(a.VC.arama(), null);
  const b = copKur(() => ({ s: 400, j: { ok: false, error: "bad_param", field: "sirala" } }));
  await b.VC.liste({ cop: false, sirala: "eski" });
  assert.equal(b.VC.arama(), false);
});

test("a5: çöp listesi q ile adet sayacını ezmez; copKota sunulur", async () => {
  let n = 0;
  const { VC, cagri } = copKur(() => ({ s: 200, j: { varliklar: [{ id: "c" + ++n }], sonraki: null, kota: {}, sirala: "yeni", cop_kota: { adet: 7, adet_max: 250, bayt: 10, bayt_max: 500 } } }));
  await VC.liste({});
  assert.equal(VC.adet(), 7);
  assert.equal(VC.destek(), true);
  assert.equal(VC.copKota().adet_max, 250);
  assert.equal(cagri[0].url, T + "?cop=1&sirala=yeni", "destek bilinmezken yoklama");
  assert.equal(VC.arama(), true);
  await VC.liste({ q: "logo" });
  assert.equal(cagri[1].url, T + "?cop=1&q=logo");
});

test("a6: boşaltma ilerleme geri çağrısı her tur; kalan:true iken en çok 10 tur", async () => {
  const { VC, cagri } = copKur(() => ({ s: 200, j: { ok: true, silinen: 200, kalan: true } }));
  const ilerleme = [];
  const r = await VC.bosalt((x) => ilerleme.push(x));
  assert.equal(cagri.length, 10);
  assert.equal(ilerleme.length, 10);
  assert.deepEqual({ ...ilerleme[0] }, { tur: 1, silinen: 200, kalan: true });
  assert.equal(r.ok, true);
  assert.equal(r.kalan, true);
  assert.equal(r.silinen, 2000);
  const b = copKur((u, o, i) => ({ s: 200, j: { ok: true, silinen: i === 1 ? 200 : 3, kalan: i === 1 } }));
  const r2 = await b.VC.bosalt(() => { throw new Error("geri çağrı hatası yutulur") });
  assert.equal(b.cagri.length, 2);
  assert.deepEqual([r2.ok, r2.kalan, r2.silinen], [true, false, 203]);
  assert.equal(b.VC.adet(), 0);
});

/* ---------- b) varlik-sayfa.js ---------- */
function urlKur(href, lang) {
  const gecmis = [];
  const S = { gorunum: "ana", araHam: "", ara: "", sirala: "yeni" };
  const ctx = {
    S, URL, String, location: { href }, araI: { value: "" },
    history: {
      pushState: (_s, _t, u) => { gecmis.push(["push", u]); ctx.location.href = "https://app.ornek.test" + u },
      replaceState: (_s, _t, u) => { gecmis.push(["replace", u]); ctx.location.href = "https://app.ornek.test" + u },
    },
  };
  vm.createContext(ctx);
  const src = [
    "var EN=" + (lang === "en") + ";function L(t,e){return EN?e:t}",
    "function str(v){return v==null?'':String(v)}",
    SAYFA.match(/var SIRA=\[.*?\];/)[0],
    kes(SAYFA, "function siraBul("),
    kes(SAYFA, "function urlOku("),
    kes(SAYFA, "function urlYaz("),
  ].join("\n");
  vm.runInContext(src, ctx);
  return { ctx, S, gecmis, oku: () => vm.runInContext("urlOku()", ctx), yaz: (it) => vm.runInContext("urlYaz(" + !!it + ")", ctx) };
}

test("b1: URL durumu TR — cop/q/sirala okunur, yazılır; değişmeyince geçmişe eklenmez", () => {
  const u = urlKur("https://app.ornek.test/kutuphane?cop=1&q=Logo%20A&sirala=ad", "tr");
  u.oku();
  assert.deepEqual([u.S.gorunum, u.S.araHam, u.S.sirala, u.ctx.araI.value], ["cop", "Logo A", "ad", "Logo A"]); // puan 3 (g): sayfa içi Temizle düğmesi (araT) kalktı
  u.yaz(true);
  assert.equal(u.gecmis.length, 0, "aynı URL: pushState yok");
  u.S.gorunum = "ana"; u.S.araHam = ""; u.S.sirala = "boyut";
  u.yaz(true);
  assert.deepEqual(u.gecmis[0], ["push", "/kutuphane?sirala=boyut"]);
  u.S.araHam = "x"; u.yaz(false);
  assert.deepEqual(u.gecmis[1], ["replace", "/kutuphane?q=x&sirala=boyut"]);
});

test("b2: URL durumu EN — trash/sort slug; TR adları da okunur; geçersiz → yeni", () => {
  const u = urlKur("https://app.ornek.test/en/library?trash=1&sort=name", "en");
  u.oku();
  assert.deepEqual([u.S.gorunum, u.S.sirala], ["cop", "ad"]);
  u.S.sirala = "eski"; u.yaz(true);
  assert.deepEqual(u.gecmis[0], ["push", "/en/library?trash=1&sort=oldest"]);
  const v = urlKur("https://app.ornek.test/en/library?sirala=boyut&q=" + "z".repeat(100), "en");
  v.oku();
  assert.deepEqual([v.S.gorunum, v.S.sirala, v.S.araHam.length], ["ana", "boyut", 80]);
  const w = urlKur("https://app.ornek.test/kutuphane?sirala=rastgele&cop=0", "tr");
  w.oku();
  assert.deepEqual([w.S.gorunum, w.S.sirala], ["ana", "yeni"]);
});

test("b3: TR+EN metinler — Sırala seçenekleri, boş durumlar, kalan gün, kota yönlendirmesi", () => {
  for (const s of [
    "L('En yeni','Newest')", "L('En eski','Oldest')", "L('Ada göre (A-Z)','Name (A-Z)')", "L('Boyuta göre','Size')",
    "Ara: ad veya etiket", "Search: name or tag", "Aramayı temizle", "Clear search",
    "Çöp kutusu boş", "Trash is empty.", "Aramaya uyan dosya yok", "No files match your search",
    "gün kaldı", "days left", "Geri yükle", "Restore", "Kalıcı sil", "Delete permanently",
    "Çöp kutusunu boşalt", "Boşaltılıyor", "L('Çöp kutusu','Trash')", "'←',{'aria-hidden':'true'}", "L('Kütüphane','Library')",
    "Kota dolu", "Storage is full", "Büyük dosyaları göster", "Show largest files", "Yükleniyor…", "Loading…",
  ]) assert.ok(SAYFA.includes(s), s);
  assert.ok(!SAYFA.includes("Çöp kutusunu aç"), "kota yönlendirmesi çöpe götürmez (çöp kotaya sayılmaz)");
  /* ktux13: çift başlık ve "Kütüphaneye dön" düğmesi kalktı (tek h1 "Çöp kutusu" + "← Kütüphane" bağlantısı) */
  for (const s of ["Kütüphane › Çöp kutusu", "Library › Trash", "Kütüphaneye dön", "Back to library", "Bugün silinecek"]) assert.ok(!SAYFA.replace(/\/\*[\s\S]*?\*\//g, "").includes(s), "kalktı: " + s);
  assert.ok(!/çöp kutusunu boşaltarak/i.test(SAYFA), "boşaltmak yer açmaz");
});

test("b3b: gözden geçirme düzeltmeleri — imleç sıfırlama, Boşalt + arama, kota → boyut, destek bilinmeden Sırala gizli", () => {
  const yukle = SAYFA.slice(SAYFA.indexOf("function copYukle(devam,ozetKoru){"), SAYFA.indexOf("function copSonra("));
  assert.ok(/if\(!devam\)\{copSonraki=null;copDaha\.hidden=true;/.test(yukle), "yeniden yüklemede eski imleç atılır, Daha fazla gizlenir");
  assert.ok(yukle.indexOf("copSonraki=null") < yukle.indexOf("listeIste("), "imleç istekten önce sıfırlanır");
  assert.ok(SAYFA.includes("copBosalt.hidden=copOgeler.length===0||!!S.ara;"), "arama varken Boşalt gizli");
  assert.ok(SAYFA.includes("var n=Math.max(VC.adet()||0,copOgeler.length);"), "onayda toplam sayı");
  assert.ok(SAYFA.includes("if(sunucuSuzdu()||S.gorunum!=='ana')return;"), "çöpteyken ana liste arama devamı yok");
  assert.ok(SAYFA.includes("copListe.getAttribute('aria-busy')==='true')return;"), "yüklenirken satır eylemleri kilitli");
  assert.ok(SAYFA.includes("VC.arama()!==true"), "Sırala destek kesinleşmeden gizli");
  assert.ok(SAYFA.includes("siraA.hidden=gizli;kotaYonB.hidden=gizli;"));
  const kota = SAYFA.slice(SAYFA.indexOf("kotaYonB.addEventListener('click'"));
  assert.ok(/S\.sirala='boyut'/.test(kota.slice(0, 400)), "kota dolu → boyuta göre sıralı ana liste");
  assert.ok(!/gorunumGec\('cop'\)/.test(kota.slice(0, 400)));
});

test("b4: onaylı kit diyalogları (Kalıcı sil + Boşalt), geçmiş, aria-live, 300 ms gecikme, eski worker yedeği", () => {
  assert.equal(SAYFA.split("tehlike:true}):onaySiz();").length - 1, 2, "iki onaylı yıkıcı eylem");
  for (const s of ["pushState", "replaceState", "addEventListener('popstate'", "aria-live", "setTimeout(araUygula,300)",
    "VC.arama()===false", "function yereldeSirala(", "function sunucuSuzdu(", "kotaYonZorla=true", "data-ck-acilir"]) {
    assert.ok(SAYFA.includes(s), s);
  }
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|confirm\(|alert\(/.test(SAYFA));
  assert.ok(!SAYFA.includes("dlg-vk-cop"), "çöp diyaloğu kalktı");
  assert.ok(SAYFA.includes("VC.bosalt(function(p){"), "ilerleme geri çağrısı verilir");
  assert.ok(/role:'status'[^)]*'aria-live':'polite'/.test(SAYFA), "sonuç sayısı canlı bölgede");
});

/* ---------- c) varlik.css ---------- */
test("c1: K2 sınıfları, gizleme, dokunma hedefi, forced-colors; diyalog kuralı ve iç kaydırma kalktı", () => {
  for (const s of [".vk-copk{", ".vk-copk__bas{", ".vk-ara__satir{", ".vk-sirala{", ".vk-cop-ac__rozet{", ".vk-kota-yon{",
    ".vk-cop-oge__kalan{", ".vk-copk[hidden]", ".vk-kota-yon[hidden]", ".vk-sirala[hidden]"]) {
    assert.ok(CSS.includes(s), s);
  }
  assert.ok(!CSS.includes(".vk-cop-dlg"));
  assert.ok(!/\.vk-cop-liste\{[^}]*overflow-y/.test(CSS));
  const fc = CSS.slice(CSS.indexOf("@media (forced-colors:active)"));
  assert.ok(/\.vk-kota-yon[^{]*\{border:1px solid CanvasText\}/.test(fc));
  assert.ok(/\.vk-copk \.btn[^{]*\{min-height:var\(--dokunma\)\}/.test(CSS));
  /* varlik.css f11: forced-colors'ta tehlike düğmesi kabuktan (--danger CanvasText zemin, --on-danger Canvas yazı); sayfa kuralı kalktı */
  assert.ok(!/\.btn-tehlike/.test(fc), "forced-colors: .btn-tehlike sayfa kuralı yok, kabuk Canvas/CanvasText verir");
  assert.ok(CSS.includes('.vk-cop-liste[aria-busy="true"] .vk-cop-oge__govde{color:var(--ink3)}'));
});
