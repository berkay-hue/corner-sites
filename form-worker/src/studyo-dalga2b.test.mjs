// dalga2b: ortak kabuk. 1) Boş gönderimde alan ve hata cümlesi görünür (odak zaten alandayken focus() kaydırmaz).
// 2) Geç gelen taslak, o sırada yazılanı ezmez. 3) Üretim başlayınca odak Video ve Görsel'de de gövdeye düşmez.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const K = readFileSync(process.env.DALGA2B_KABUK || new URL("../../sites/app.socialmediacorner.co/assets/studyo-kabuk.js", import.meta.url), "utf8");
function kes(bas, zorunlu = true) {
  const i = K.indexOf("\n" + bas);
  if (i < 0 && !zorunlu) return "";
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(K);
  return K.slice(i + 1, m ? m.index : K.length);
}

/* ---------- 1: formAc ---------- */
function acOrtam({ VK = false, kip = "tam", azalt = false, blokBoy = 200, tag = "TEXTAREA", id = "konu", blokVar = true } = {}) {
  const iz = [];
  const oge = (ad) => ({ offsetHeight: ad === "blok" ? blokBoy : 90, scrollIntoView(o) { iz.push([ad, o.block, o.behavior]); } });
  const blok = oge("blok"), alan = oge("alan"), govde = {};
  Object.assign(alan, { id, tagName: tag, focus(o) { iz.push(["odak", !!(o && o.preventScroll)]); }, closest: (s) => (s === ".st-alan" && blokVar ? blok : null) });
  const ctx = { VK, kip, cek: { acik: false }, cekAc() { iz.push(["cekAc"]); ctx.cek.acik = true; }, yukNotEl: null, form: {}, konu: alan, d: { body: govde }, window: { innerHeight: 800 }, azHareket: () => azalt };
  vm.createContext(ctx);
  vm.runInContext(kes("function alanGoster(", false) + "\n" + kes("function formAc(") + "\nthis.f=formAc;", ctx);
  return { iz, f: ctx.f, alan };
}
test("1 formAc: odaktan sonra etiket + alan + hata bloğu en yakın yere kaydırılır (LinkedIn, IG, Reels ve tam kip)", () => {
  const o = acOrtam(); o.f(o.alan);
  assert.deepEqual(o.iz, [["odak", false], ["blok", "nearest", "smooth"]]);
});
test("1 formAc: kompakt kipte çekmece açılır, odak kaydırmasız kalır, alan çekmecede görünür olur", () => {
  const o = acOrtam({ VK: true, kip: "kompakt" }); o.f(o.alan);
  assert.deepEqual(o.iz, [["cekAc"], ["odak", true], ["blok", "nearest", "smooth"]]);
});
test("1 formAc: azaltılmış harekette yumuşak kaydırma yok", () => {
  const o = acOrtam({ azalt: true }); o.f();
  assert.deepEqual(o.iz.at(-1), ["blok", "nearest", "auto"]);
});
test("1 formAc: blok ekranın yarısından uzunsa ya da yoksa alanın kendisi gösterilir", () => {
  for (const p of [{ blokBoy: 500 }, { blokVar: false }]) { const o = acOrtam(p); o.f(o.alan); assert.deepEqual(o.iz.at(-1), ["alan", "nearest", "smooth"]); }
});
test("1 formAc: çekmece başlığına odaklanınca (Konu ve ayarlar) kaydırılmaz", () => {
  const o = acOrtam({ VK: true, kip: "kompakt", tag: "H2", id: "cek-baslik" }); o.f(o.alan);
  assert.deepEqual(o.iz, [["cekAc"], ["odak", true]]);
});
test("1 dogrula: boş konu, uzun hedef ve uzun örnek metin aynı yoldan (formAc) gösterilir", () => {
  assert.ok(kes("function dogrula(").includes("if(ilk){formAc(ilk);return false}"));
});

test("1 çekmece başlığı: yapışkan başlığın boyu kaydırma payına girer; gizli ya da yapışkan olmayan başlık sayılmaz", () => {
  const src = kes("function formBasYaz(");
  const yaz = (o) => {
    let v = null;
    const ctx = { $: (s) => o[s.replace("#form ", "")] || null, getComputedStyle: (b) => ({ position: b.pos }), Math, document: { documentElement: { style: { setProperty: (a, b) => { assert.equal(a, "--form-bas-h"); v = b; } } } } };
    vm.runInNewContext(src + "\nformBasYaz();", ctx); return v;
  };
  const b = (pos, offsetHeight) => ({ pos, offsetHeight });
  assert.equal(yaz({ ".st-cek-bas": b("sticky", 48), ".st-sayfa-bas": b("sticky", 0) }), "48px", "çekmece açık");
  assert.equal(yaz({ ".st-cek-bas": b("static", 0), ".st-sayfa-bas": b("sticky", 71) }), "71px", "tam kip");
  assert.equal(yaz({ ".st-sayfa-bas": b("static", 80) }), "0px"); assert.equal(yaz({}), "0px");
  assert.ok(K.includes("form.insertBefore(bas,form.firstChild);if(window.ResizeObserver)new ResizeObserver(formBasYaz).observe(bas);"));
  assert.ok(kes("function gonderGozle(").includes("if(b)new ResizeObserver(formBasYaz).observe(b)}"));
});

/* ---------- 2: geç taslak ---------- */
function gecOrtam({ konu0 = "", al, uygulaHata = 0 } = {}) {
  const grup = { length: ["1", "5", "7"], sector: ["genel", "emlak"], tone: ["samimi", "resmi"] }, rad = {};
  for (const a in grup) { /* tarayıcıdaki gibi: grupta tek seçili */
    let i = 0; const secim = (v) => { i = grup[a].indexOf(v); };
    rad[a] = grup[a].map((v, j) => ({ name: a, value: v, get checked() { return i === j; }, set checked(x) { if (x) secim(v); }, disabled: false, getAttribute: () => null }));
  }
  const kayit = { uygula: [], tekrar: null, toast: [], baslik: 0 };
  const konu = { value: konu0, dispatchEvent() {} }, ozet = {};
  const form = { contains: (x) => x === konu, dispatchEvent() {}, querySelector: (s) => { const m = /name="(\w+)"\]:checked/.exec(s); return (m && rad[m[1]].find((x) => x.checked)) || null; }, querySelectorAll: (s) => rad[/name="(\w+)"/.exec(s)[1]] };
  const D = { mesgul: false, kartVar: false, view: "bos", sonKayit: null };
  const ctx = {
    D, konu, form, KONU_MAX: 300, EN: false, cfg: { kind: "carousel", taslakCevir: (x) => ({ text: x.body }), sonVer() {} }, T: (a) => a, VK: true, kip: "tam", d: { activeElement: null }, window: { ck: { toast(o) { kayit.toast.push(o); return { kapat() {} }; } } },
    Event: class { constructor(t) { this.type = t; } }, $: (s, k) => (k && k.querySelector ? k.querySelector(s) : null), al, oturumJeton: () => "tok", oturumSina() {}, urlTaslakSil() {}, koruK: (_k, f) => f(), durum() {},
    aktarimDuyur: (_m, _g, ek) => { kayit.tekrar = ek && ek.tekrar; }, aktarimBirak() {}, aktarimBitir() {}, baslikOdak() { kayit.baslik++; }, taslakAcilamadi: (id) => { ctx.sonYedek(id); }, taslakMetaAl: (x) => x.meta || {}, medyaYerel: () => null, dilAl: () => "tr",
    sonOku: () => kayit.yerel || null, sonFarkli: () => true, medyaKapsar: () => false, sonYaz() {},
    /* kabuktaki sonUygula gibi: yalnız boş konu dolar */
    sonUygula: (k) => { kayit.uygula.push(k); D.sonKayit = k; D.kartVar = true; if (!konu.value.trim()) konu.value = k.q.topic;
      if (uygulaHata-- > 0) { D.kartVar = false; D.sonKayit = null; return false; }
      if (ctx.kip === "tam") { ctx.kip = "kompakt"; if (ctx.d.activeElement === konu) ctx.d.activeElement = ozet; } /* kipYaz */
      return true; },
  };
  vm.createContext(ctx);
  vm.runInContext(["function secili(", "function formMeta(", "function konuYaz(", "var FORM_AYAR=", "function formFark(", "function formAyar(", "var gecBek=", "function gecBekBitir(", "function gecmisGeriAl(", "function sonYedek(", "function taslakAc("].map((b) => kes(b)).join("\n") + "\nvar sonDonuk=false;\n" +
    ["var formIz=", "function formImza(", "function formDegisti(", "function odakSonuca("].map((b) => kes(b, false)).join("\n") + "\nthis.f=taslakAc;this.acilis=function(){if(typeof formImza==='function')formIz=formImza()};", ctx);
  ctx.acilis();
  const sec = (a, v) => rad[a].forEach((x) => { if (x.value === v) x.checked = true; });
  const degerler = () => [konu.value, ...["length", "sector", "tone"].map((a) => rad[a].find((x) => x.checked).value)];
  return { ctx, konu, sec, degerler, kayit, D };
}
const TASLAK = { draft: { id: 5, body: "gövde", topic: "Taslağın konusu", platform: "carousel", created_at: "2026-12-30 08:00:00", meta: { length: 7, sector: "emlak", tone: "resmi" } } };
const bekle = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
function ertele() { let coz, red; const p = new Promise((a, b) => { coz = a; red = b; }); return { p, coz, red }; }

test("2 geç taslak: beklerken yazılan konu ve ayarlar durur; taslak yine açılır", async () => {
  const e = ertele(), o = gecOrtam({ al: () => e.p });
  o.ctx.f("5"); o.konu.value = "Kendi konum"; e.coz(TASLAK); await bekle();
  assert.equal(o.kayit.uygula.length, 1, "taslak açıldı");
  assert.deepEqual(o.degerler(), ["Kendi konum", "1", "genel", "samimi"]);
});
test("2 geç taslak: yalnız ayar değiştiyse o da durur", async () => {
  const e = ertele(), o = gecOrtam({ konu0: "Hazır konu", al: () => e.p });
  o.ctx.f("5"); o.sec("length", "5"); e.coz(TASLAK); await bekle();
  assert.deepEqual(o.degerler(), ["Hazır konu", "5", "genel", "samimi"]);
});
test("2 geç taslak: forma dokunulmadıysa taslağın konusu ve ayarları gelir (boş ya da önceden dolu alan)", async () => {
  for (const konu0 of ["", "Eski konu"]) {
    const o = gecOrtam({ konu0, al: () => Promise.resolve(TASLAK) });
    o.ctx.f("5"); await bekle();
    assert.deepEqual(o.degerler(), ["Taslağın konusu", "7", "emlak", "resmi"]);
  }
});
test("2 Yeniden dene: hatadan sonra yazılan konu ikinci istekte de durur", async () => {
  let n = 0; const o = gecOrtam({ al: () => (n++ ? Promise.resolve(TASLAK) : Promise.reject({ kod: "ag" })) });
  o.ctx.f("5"); await bekle();
  assert.equal(typeof o.kayit.tekrar, "function");
  o.konu.value = "Kendi konum"; o.kayit.tekrar(); await bekle();
  assert.equal(o.kayit.uygula.length, 1); assert.equal(o.konu.value, "Kendi konum");
});
test("2 zorla (Blog'un bekleyen yoklaması): istekten önce yazılan da durur; kabuğun kendi yazdığı kullanıcı değişikliği sayılmaz", async () => {
  const o = gecOrtam({ al: () => Promise.resolve(TASLAK) });
  o.konu.value = "Kendi konum"; o.ctx.f("5", true); await bekle();
  assert.equal(o.konu.value, "Kendi konum");
  const p = gecOrtam({ al: () => Promise.resolve(TASLAK) });
  p.ctx.f("5"); await bekle();
  p.ctx.al = () => Promise.resolve({ draft: { ...TASLAK.draft, id: 6, topic: "İkinci" } });
  p.ctx.f("6", true); await bekle();
  assert.equal(p.konu.value, "İkinci");
});
test("2 Geri al (Geçmiş'ten açılan taslak) aynen: önceki taslağın konusu ve ayarları forma döner", async () => {
  const o = gecOrtam({ al: () => Promise.resolve(TASLAK) });
  o.kayit.yerel = { ts: Date.parse("2026-12-30T09:00:00Z"), r: { draft_ids: [4] }, q: { topic: "Önceki", length: 5 } };
  o.ctx.f("5"); await bekle();
  assert.equal(o.kayit.toast.length, 1); o.kayit.toast[0].eylemFn();
  assert.deepEqual(o.degerler().slice(0, 2), ["Önceki", "5"]);
});
test("2 kaynak: iz açılışın sonunda alınır; değişiklik sonUygula'dan (boş konuyu doldurur) önce ölçülür; Geri al da yazılanı ezmez (dalga3d)", () => {
  assert.ok(K.includes("cikisKur();geriYukle();formIz=formImza();"));
  const b = kes("function basla(");
  assert.ok(b.indexOf("formElle=!!") > 0 && b.indexOf("formElle=!!") < b.indexOf("aktarimAl();"), "erken yazılan konu, kabuk konuya yazmadan önce ölçülür");
  const t = kes("function taslakAc(");
  assert.ok(t.indexOf("var elle=formDegisti()") > 0 && t.indexOf("var elle=formDegisti()") < t.indexOf("sonUygula(k,") && t.includes("if(!elle)formAyar(q);"));
  const g = kes("function gecmisGeriAl(");
  assert.ok(g.indexOf("var fark=formFark()") > 0 && g.indexOf("var fark=formFark()") < g.indexOf("sonUygula(") && g.includes("if(!fark.konu)formAyar(y.q,fark.ayar)"));
});

/* yerel yedek (taslak açılamadı, bu tarayıcıdaki kopya açıldı) */
const YEREL = { ts: Date.parse("2026-12-30T07:00:00Z"), r: { draft_ids: [5] }, q: { topic: "Yerel konu", length: 5 } };
test("2 yerel yedek: istek geç düşerse yazılan konu durur; forma dokunulmadıysa kopyanın konusu ve ayarları gelir", async () => {
  for (const [yaz, bekle_] of [["Kendi konum", ["Kendi konum", "1"]], [null, ["Yerel konu", "5"]]]) {
    const e = ertele(), o = gecOrtam({ konu0: "Eski konu", al: () => e.p }); o.kayit.yerel = YEREL;
    o.ctx.f("5"); if (yaz) o.konu.value = yaz; e.red({ kod: "ag" }); await bekle();
    assert.equal(o.kayit.uygula.length, 1, "yerel kopya açıldı"); assert.deepEqual(o.degerler().slice(0, 2), bekle_);
  }
});
test("2 yerel yedek: açılamayan taslağın boş konuya yazdığı metin kullanıcı değişikliği sayılmaz", async () => {
  const o = gecOrtam({ uygulaHata: 1, al: () => Promise.resolve(TASLAK) }); o.kayit.yerel = { ...YEREL, ts: Date.parse("2026-12-30T07:00:00Z") };
  o.ctx.f("5"); await bekle();
  assert.equal(o.kayit.uygula.length, 2); assert.deepEqual(o.degerler().slice(0, 2), ["Yerel konu", "5"]);
});
test("2 betik geç indiyse: kabuk başlamadan yazılan konu da durur; sonraki açılış yeniden normaldir", async () => {
  const src = /formElle=!![^;]*;/.exec(K); assert.ok(src);
  const olc = (konu) => vm.runInNewContext("var formElle;" + src[0] + "formElle", { konu });
  assert.equal(olc({ value: "Kendi konum", defaultValue: "" }), true);
  for (const k of [null, { value: "", defaultValue: "" }, { value: "  ", defaultValue: "" }, { value: "a", defaultValue: "a" }]) assert.equal(olc(k), false);
  const o = gecOrtam({ konu0: "Kendi konum", al: () => Promise.resolve(TASLAK) });
  vm.runInContext("formElle=true", o.ctx); o.ctx.f("5"); await bekle();
  assert.equal(o.kayit.uygula.length, 1); assert.equal(o.konu.value, "Kendi konum");
});
test("2 odak: yazarken taslak açılıp form çekmeceye kapanınca odak sonuç başlığına gider ('Konu ve ayarlar'da kalsa boşluk tuşu çekmeceyi açardı)", async () => {
  for (const hata of [false, true]) {
    const e = ertele(), o = gecOrtam({ al: () => e.p }); o.kayit.yerel = hata ? YEREL : null;
    o.ctx.f("5"); o.ctx.d.activeElement = o.konu; if (hata) e.red({ kod: "ag" }); else e.coz(TASLAK); await bekle();
    assert.equal(o.kayit.baslik, 1);
  }
  const p = gecOrtam({ al: () => Promise.resolve(TASLAK) }); p.ctx.f("5"); await bekle(); assert.equal(p.kayit.baslik, 0, "odak formda değilse dokunulmaz");
  const r = gecOrtam({ al: () => Promise.resolve(TASLAK) }); r.ctx.VK = false; r.ctx.kip = ""; r.ctx.d.activeElement = r.konu; r.ctx.f("5"); await bekle();
  assert.equal(r.kayit.baslik, 0, "form açık kalan sayfalarda (LinkedIn, IG, Reels) odak alanda kalır");
});

/* ---------- 3: odak ---------- */
function kipOrtam(odakFormda, once = "tam") {
  const uret = {}, dis = {}, iz = [], bd = { focus: (o) => iz.push(o.preventScroll) };
  const ctx = { VK: true, VB: false, form: { contains: (x) => x === uret, setAttribute() {}, removeAttribute() {} }, d: { activeElement: odakFormda ? uret : dis, body: { setAttribute() {} } }, D: { view: "yuk", kartVar: false }, kip: once, kipGor: "bos", cek: { acik: false }, cekKapat() {}, brifYaz() {}, $: (s) => (s === "#brif-duzenle" ? bd : null), window: { scrollTo() {} } };
  vm.createContext(ctx); vm.runInContext(kes("function kipYaz(") + "\nkipYaz();", ctx);
  return iz;
}
test("3 Video ve Görsel: üretim başlayınca odak formdaysa özetteki 'Konu ve ayarlar'a geçer; form dışındaysa ve sayfa açılışında dokunulmaz", () => {
  assert.deepEqual(kipOrtam(true), [true]);
  assert.deepEqual(kipOrtam(false), []);
  assert.deepEqual(kipOrtam(true, ""), []);
});
test("3 goster: kayıp odak kompakt kipte üç sayfada da özet düğmesine gider", () => {
  assert.ok(kes("function goster(").includes("O.odakVer([h,VK&&kip==='kompakt'&&$('#brif-duzenle'),konu].filter(Boolean));"));
});
