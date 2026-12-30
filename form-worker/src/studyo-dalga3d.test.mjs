// dalga3d: ortak kabuk. 1) "Geri al" silmeden sonra yazılanı ezmez. 2) ?taslak= girişten sonra korunur (kapı, kabuk, LinkedIn/video yayın
// kartları, smc-hesap ?r= süzgeci). 3) Açılan ayar satırı yapışkan bandın üstünde görünür. 4) Hata başlıkları noktasız.
// 5) Marka sesi penceresi 561–860'ta ortalı. Tabana karşı koşmak için: DALGA3D_ASSETS=<assets klasörü>/
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const KOK = process.env.DALGA3D_ASSETS ? pathToFileURL(process.env.DALGA3D_ASSETS) : new URL("../../sites/app.socialmediacorner.co/assets/", import.meta.url);
const oku = (f) => readFileSync(new URL(f, KOK), "utf8");
const K = oku("studyo-kabuk.js"), UH = oku("ust-hesap.js"), Y = oku("studyo-linkedin-yayin.js"), KU = oku("studyo-kurgu.js"), H = oku("smc-hesap.js"), G = oku("giris-kapisi.js"), SC = oku("studyo.css");
function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*|\/\/)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---------- 1 ---------- */
function geriOrtam(elle, { ok = true, ayar = [] } = {}) {
  const iz = [];
  let fn;
  const ctx = {
    window: { ck: { toast: (o) => { fn = o.eylemFn; return {}; } } }, T: (a) => a, $: () => null, D: { sonKayit: 7, view: "sonuc", mesgul: false }, gecBek: null, sonDonuk: false,
    gecBekBitir() {}, formFark: () => { iz.push("bak"); return { konu: elle, ayar }; }, sonUygula: () => { iz.push("uygula"); return ok; }, sonYaz: () => iz.push("yaz"),
    formAyar: (q, koru) => iz.push(["form", q.topic].concat(koru)), baslikOdak: () => iz.push("odak"),
  };
  vm.runInNewContext(kes(K, "function gecmisGeriAl(") + "\ngecmisGeriAl({ts:1,q:{topic:'eski'}});", ctx);
  fn();
  return iz;
}
test("1 Geri al: form dokunulmadıysa taslağın konusu gelir; elle yazıldıysa yazılan durur, taslak yine geri gelir", () => {
  assert.deepEqual(geriOrtam(false), ["bak", "uygula", "yaz", ["form", "eski"], "odak"]);
  assert.deepEqual(geriOrtam(true), ["bak", "uygula", "yaz", "odak"]);
  assert.deepEqual(geriOrtam(false, { ok: false }), ["bak", "uygula"]);
  assert.deepEqual(geriOrtam(false, { ayar: ["tone"] }), ["bak", "uygula", "yaz", ["form", "eski", "tone"], "odak"]);
});
/* gerçek gecmisGeriAl + formFark + formAyar; form: konu ve üç ayar */
function gercekGeri(degis) {
  let fn;
  const f = { length: "7", sector: "saas", tone: "samimi" }, konu = { value: "geçmişteki", dispatchEvent() {} };
  const ctx = {
    window: { ck: { toast: (o) => { fn = o.eylemFn; return {}; } } }, T: (a) => a, $: () => null, D: { sonKayit: 7, view: "sonuc", mesgul: false }, sonDonuk: false, konu, KONU_MAX: 600, Event: class {},
    secili: (a) => f[a], formMeta: (q) => { for (const a of ["length", "sector", "tone"]) if (q && q[a] != null) f[a] = String(q[a]); },
    sonUygula: () => { if (!konu.value) konu.value = "eski"; return true; }, sonYaz() {}, baslikOdak() {},
  };
  const v = (b) => (K.includes("\n" + b) ? kes(K, b) : "");
  vm.runInNewContext(["function konuYaz(", "var formIz=", "function formImza(", "function formDegisti(", "var FORM_AYAR=", "function formFark(", "function formAyar(", "var gecBek=", "function gecBekBitir(", "function gecmisGeriAl("].map(v).join("\n") +
    "\nformIz=formImza();gecmisGeriAl({ts:1,q:{topic:'eski',length:3,sector:'eticaret',tone:'resmi'}});this.degisti=formDegisti;", ctx);
  degis(f, konu);
  fn();
  return { konu: konu.value, ...f, elle: ctx.degisti() };
}
test("1 Geri al: yalnız ayar değiştiyse konu ve öteki ayarlar önceki taslağın, değişen ayar kullanıcının; konu yazıldıysa form olduğu gibi", () => {
  assert.deepEqual(gercekGeri(() => {}), { konu: "eski", length: "3", sector: "eticaret", tone: "resmi", elle: false });
  assert.deepEqual(gercekGeri((f) => { f.tone = "esprili"; }), { konu: "eski", length: "3", sector: "eticaret", tone: "esprili", elle: true });
  assert.deepEqual(gercekGeri((f) => { f.length = "5"; f.sector = "finans"; }), { konu: "eski", length: "5", sector: "finans", tone: "resmi", elle: true });
  assert.deepEqual(gercekGeri((f, k) => { k.value = "yeni"; f.tone = "esprili"; }), { konu: "yeni", length: "7", sector: "saas", tone: "esprili", elle: true });
});

/* ---------- 2: yazanlar ---------- */
const konum = (pathname, search) => ({ pathname, search });
const YAZAN = {
  "kabuk hesapYol": (l, EN) => vm.runInNewContext(kes(K, "var DONUS_RE=") + kes(K, "function hesapYol(") + "\nhesapYol(false)", { EN, location: l, URLSearchParams }),
  "LinkedIn girisYol": (l, EN) => vm.runInNewContext(kes(Y, "function girisYol(") + "\ngirisYol()", { EN, location: l, URLSearchParams }),
  "kurgu girisYol": (l, EN) => vm.runInNewContext(kes(KU, "function girisYol(") + "\ngirisYol()", { EN, location: l, URLSearchParams }),
  "giriş kapısı": (l) => {
    let git;
    const depo = { getItem: (k) => (k === "smc-hesap-var" ? "1" : null), setItem() {} };
    const w = { localStorage: depo, sessionStorage: depo, addEventListener() {} };
    vm.runInNewContext(G, { window: w, location: { ...l, hostname: "app.socialmediacorner.co", hash: "", replace: (u) => { git = u; } }, URLSearchParams, document: { documentElement: { classList: { add() {} }, setAttribute() {} }, querySelector: () => null, currentScript: null, addEventListener() {} }, localStorage: depo, sessionStorage: depo });
    return git;
  },
  /* süresi dolmuş oturum: jeton var, /auth/me 401 */
  "401 (ust-hesap)": (l) => {
    let git;
    vm.runInNewContext(kes(UH, "function meIsle(") + "\nmeIsle({_s:401})", { tokenSil() {}, yerelTemizle() {}, yerBirak() {}, ipucuSil() {}, document: { querySelector: () => ({}) }, sessionStorage: { setItem() {} }, location: { ...l, replace: (u) => { git = u; } }, URLSearchParams });
    return git;
  },
};
const rAl = (u) => new URL(u, "https://x.test").searchParams.get("r");
test("2 giriş bağlantısı: beş yazan da taslak kimliğini dönüş yoluna koyar (TR + EN, ?draft= de ?taslak= olur)", () => {
  for (const [ad, f] of Object.entries(YAZAN)) {
    assert.equal(rAl(f(konum("/video", "?taslak=555"), false)), "/video?taslak=555", ad);
    assert.equal(rAl(f(konum("/en/video", "?draft=42&x=1"), true)), "/en/video?taslak=42", ad);
    assert.equal(rAl(f(konum("/video", ""), false)), "/video", ad);
    assert.match(f(konum("/en/video", "?taslak=9"), true), /^\/en\/hesap\/login\?r=%2Fen%2Fvideo%3Ftaslak%3D9$/, ad);
  }
});
test("2 giriş bağlantısı: kimlik biçimine uymayan değer yola girmez", () => {
  for (const [ad, f] of Object.entries(YAZAN)) for (const k of ["0", "01", "-1", "1e3", "abc", "5%2F%2Fevil", "1%26x%3D2", "1234567890123456", ""]) {
    assert.equal(rAl(f(konum("/video", "?taslak=" + k), false)), "/video", ad + " " + k);
  }
});

/* ---------- 2: okuyan ---------- */
function donus(r, sayfa = "/hesap/giris") {
  const ctx = { location: { search: "?r=" + encodeURIComponent(r), pathname: sayfa }, URLSearchParams };
  const parca = ["var ACIK_SAYFA=", "var TOKEN_RE="].map((b) => kes(H, b)).join("\n") + (H.includes("\nvar R_TASLAK=") ? kes(H, "var R_TASLAK=") : "") + kes(H, "function donusR(");
  return vm.runInNewContext(parca + "\ndonusR()", ctx);
}
test("2 donusR: tek ?taslak=<kimlik> geçer, aynı değer döner", () => {
  for (const r of ["/gorsel?taslak=555", "/?taslak=1", "/en/?taslak=7", "/en/visual?taslak=123456789012345", "/video", "/blog?taslak=9", "/genel-bakis"]) assert.equal(donus(r), r);
});
test("2 donusR: kötü değerler boş döner (hedef Genel bakış)", () => {
  for (const r of ["//evil", "//evil?taslak=1", "https:", "https://evil.test/gorsel?taslak=1", "javascript:alert(1)", "/gorsel?taslak=1&x=2", "/gorsel?x=2&taslak=1", "/gorsel?taslak=1?taslak=2", "/gorsel?taslak=0",
    "/gorsel?taslak=01", "/gorsel?taslak=", "/gorsel?taslak=abc", "/gorsel?taslak=1234567890123456", "/gorsel?taslak=1#a", "/gorsel#a?taslak=1", "/gorsel?draft=1", "/gorsel?taslak=1/", "/gorsel?taslak=1\n",
    "%2F%2F", "%2F%2Fevil?taslak=1", "/\\evil", "/\\evil?taslak=1", "/gorsel\\?taslak=1", "/../evil?taslak=1", "?taslak=1", " /gorsel?taslak=1"]) assert.equal(donus(r), "", JSON.stringify(r));
});
test("2 donusR: oturum sayfaları ve aynı sayfa parametreyle de reddedilir", () => {
  for (const r of ["/hesap/giris?taslak=1", "/en/hesap/register?taslak=1", "/hesap/kayit"]) assert.equal(donus(r, "/x"), "");
  assert.equal(donus("/hesap/kurulum?taslak=1", "/hesap/kurulum.html"), "");
  assert.equal(donus("/hesap/kurulum", "/hesap/kurulum"), "");
});

/* ---------- 3 ---------- */
function acOrtam({ acikti = false, acilir = true, sinif = true, azalt = false, kvkk = "", ozet = true } = {}) {
  const iz = [], kuyruk = [];
  const dt = { open: acikti, matches: (s) => (assert.equal(s, "details.st-acilir"), sinif), style: { setProperty(k, v) { this[k] = v; } }, scrollIntoView: (o) => iz.push([o.block, o.behavior].concat(dt.style["--st-ac-pay"] === "0px" ? [] : dt.style["--st-ac-pay"])) };
  const ctx = { $: (s) => (assert.equal(s, "#form>.st-kvkk"), kvkk ? { offsetHeight: 82, poz: kvkk } : null), getComputedStyle: (n) => ({ position: n.poz }), requestAnimationFrame: (f) => kuyruk.push(f), azHareket: () => azalt };
  vm.runInNewContext(kes(K, "function acilirGoster(") + "\nthis.f=acilirGoster;", ctx);
  ctx.f({ target: { closest: (s) => (s === "summary" && ozet ? { parentNode: dt } : null) } });
  assert.deepEqual(iz, [], "tıklama anında satır daha kapalı: kaydırma yok");
  if (acilir) dt.open = !acikti;
  kuyruk.forEach((f) => f());
  return iz;
}
test("3 ayar satırı: kullanıcı açınca satır içeriğiyle en yakın yere kaydırılır; azaltılmış harekette anında", () => {
  assert.deepEqual(acOrtam(), [["nearest", "smooth"]]);
  assert.deepEqual(acOrtam({ azalt: true }), [["nearest", "auto"]]);
});
test("3 ayar satırı: KVKK notu bandın üstüne yapışıksa (Blog, geniş ekran) yüksekliği paya eklenir; yapışık değilse pay yok", () => {
  assert.deepEqual(acOrtam({ kvkk: "sticky" }), [["nearest", "smooth", "82px"]]);
  assert.deepEqual(acOrtam({ kvkk: "static" }), [["nearest", "smooth"]]);
  assert.ok(SC.includes("details.st-acilir{scroll-margin-bottom:var(--st-ac-pay,0px)}"));
});
test("3 ayar satırı: kapatma, açılmayan satır, başka açılır ve özet dışı tık kaydırmaz", () => {
  for (const p of [{ acikti: true }, { acilir: false }, { sinif: false }, { ozet: false }]) assert.deepEqual(acOrtam(p), [], JSON.stringify(p));
});
test("3 ayar satırı: yalnız formdaki tıklamaya bağlı; toggle dinlenmez (sayfanın açtığı satır ve yükleme kaydırmaz)", () => {
  assert.equal(K.split("form.addEventListener('click',acilirGoster)").length, 2);
  assert.equal(K.split("acilirGoster").length, 3);
  assert.ok(!/addEventListener\('toggle',acilirGoster/.test(K) && !kes(K, "function formAc(").includes("acilirGoster"));
});

/* ---------- 4 ---------- */
const HATA = (EN) => vm.runInNewContext(kes(K, "var HATA=") + "\nHATA", { T: (a, b) => (EN ? b : a) });
test("4 hata başlıkları noktasız (TR + EN), sözcükler aynı", () => {
  for (const EN of [false, true]) for (const [k, h] of Object.entries(HATA(EN))) assert.ok(h.b && !/[.!…]$/.test(h.b), k + ": " + h.b);
  assert.deepEqual(Object.values(HATA(false)).map((h) => h.b), ["Gönderdiğin bilgi kabul edilmedi", "Gönderdiğin bilgi kabul edilmedi", "Bir sorun oldu", "Doğrulama tamamlanamadı",
    "Bu konuyla taslak üretilemedi, konuyu değiştir", "Taslak yazılamadı", "Yoğunluk var, 1 dakika sonra dene", "Bağlantı yok", "Yanıt gelmedi", "Bir sorun oldu"]);
  assert.ok(K.includes("T('Taslak bu sayfada açılamadı','The draft couldn’t be opened on this page')"));
});
test("4 konu alanının altındaki birleşik hata cümlesi değişmez", () => {
  const f = vm.runInNewContext(kes(K, "function hataCumle(") + "\nhataCumle", {});
  assert.equal(f(HATA(false).bad_input), "Gönderdiğin bilgi kabul edilmedi. Konuyu kontrol edip yeniden dene.");
  assert.equal(f(HATA(true).refused), "No drafts could be written for this topic; change the topic. Put it in other words or take another angle.");
  assert.equal(f(HATA(false).llm_busy), "Yoğunluk var, 1 dakika sonra dene.");
  assert.ok(K.includes("hataCumle(HATA.bad_input)") && K.includes("alanHata(konu,konuHataEl,hataCumle(hh))"));
  assert.ok(!/\.b\+' '\+HATA|hh\.b\+/.test(K), "noktasız başlık başka yerde gövdeye yapışmaz");
});

/* ---------- 5 ---------- */
test("5 marka sesi penceresi: 561–860'ta yatayda ortalı, genel dialog kuralından sonra; genişlik aynı", () => {
  const k = "@media (min-width:561px) and (max-width:860px){dialog.ses-dlg{margin-inline:auto}}";
  assert.equal(SC.split(k).length, 2);
  assert.ok(SC.indexOf(k) > SC.indexOf("max-height:85dvh;margin:auto 0 0"));
  assert.ok(SC.includes("dialog.ses-dlg{width:min(var(--s-px560),calc(100% - var(--g3)))}"));
});
