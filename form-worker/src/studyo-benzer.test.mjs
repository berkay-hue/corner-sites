// node --test src/studyo-benzer.test.mjs — Faz 13 (şerit C): Rakip Radarı "Benzerini oluştur" üretici ön doldurması.
// Kabuk (studyo-kabuk.js benzerAl) konuyu + notu yazar, sonra cfg.benzerUygula(k,{T}) çağırır; bu dosya sayfaya özgü
// kancaları denetler: LinkedIn/blog #hedef yalnız boşken özgünlük yönergesi (≤200/≤300, sayaç input olayıyla), IG açıklama
// aracında reel bağlantısı → f-reels (kullanıcı seçimine dokunmadan), Reels kanca aracında hiçbir şey; studyo.css .st-benzer*.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const APP = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));
const oku = (p) => readFileSync(join(APP, p), "utf8");
const LI = oku("assets/studyo-linkedin.js");
const BL = oku("assets/studyo-blog.js");
const AR = oku("assets/studyo-araclar.js");
const CSS = oku("assets/studyo.css");
const KABUK = oku("assets/studyo-kabuk.js");

/* `bas` ile başlayan ifadeyi (function … { … }) dengeli süslü parantezle kes; dize/regex içi parantez yok sayılır */
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, `bulunamadı: ${bas}`);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "/" && src[j - 1] === "(" ) { // satır içi regex: /\/reels?\//i
      j++; for (; j < src.length && src[j] !== "/"; j++) if (src[j] === "\\") j++;
      continue;
    }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const fnKaynak = (src) => kes(src, "benzerUygula:function").replace(/^benzerUygula:/, "");
const T_TR = (tr) => tr, T_EN = (_tr, en) => en;
/* yönerge dizelerini (T('…','…')) çıkar */
const yonerge = (src) => {
  const m = fnKaynak(src).match(/t\('([^']+)','([^']+)'\)\.slice\(0,(\d+)\)/);
  assert.ok(m, "yönerge dizesi");
  return { tr: m[1], en: m[2], sinir: +m[3] };
};

/* ---- sahte DOM: #hedef + #hedef-sayac (kabuk: input → sayacYaz) ---- */
function hedefOrtam(deger, max) {
  const sayac = { textContent: `0 / ${max}` };
  const h = {
    value: deger, olay: 0,
    dispatchEvent(e) { this.olay++; assert.equal(e.type, "input"); assert.equal(e.bubbles, true); sayac.textContent = `${this.value.length} / ${max}`; return true },
  };
  const $ = (s) => (s === "#hedef" ? h : s === "#hedef-sayac" ? sayac : null);
  return { h, sayac, $ };
}
class Ev { constructor(type, o) { this.type = type; this.bubbles = !!(o && o.bubbles) } }
function hedefFn(src, $, T) {
  return vm.runInNewContext(`(${fnKaynak(src)})`, { $, T, Event: Ev });
}
const kayit = (kanal, link) => ({ tur: "x", kaynak: { firma: "Rakip A.Ş.", kanal, baslik: "Başlık", link, metin: "Metin" }, ts: Date.now() });

test("benzerUygula üç cfg'de var, S.kaydet nesnesinin içinde; studyo-motor/kurgu/medya kancasız", () => {
  for (const [ad, src, kind] of [["linkedin", LI, "kind:'linkedin'"], ["blog", BL, "kind:'blog'"], ["araclar", AR, "kind:REELS?'reels':'ig'"]]) {
    assert.equal(src.split("benzerUygula:function").length - 1, 1, ad);
    const k = src.indexOf("S.kaydet({"), b = src.indexOf("benzerUygula:function");
    assert.ok(k >= 0 && b > k && src.indexOf(kind, k) > k && src.indexOf(kind, k) < b, ad + ": cfg içinde");
    assert.ok(src.split("\n").length <= 2000, ad + ": ≤2000 satır");
  }
  for (const f of ["studyo-motor.js", "studyo-kurgu.js", "studyo-medya.js"]) assert.doesNotMatch(oku("assets/" + f), /benzerUygula/, f);
});

test("yönerge dizeleri: LinkedIn ≤200, blog ≤300; TR ve EN aynı; innerHTML/confirm yok", () => {
  const li = yonerge(LI), bl = yonerge(BL);
  assert.equal(li.sinir, 200); assert.equal(bl.sinir, 300);
  for (const y of [li, bl]) {
    assert.ok(y.tr.length <= y.sinir && y.en.length <= y.sinir, `${y.tr.length}/${y.en.length} ≤ ${y.sinir}`);
    assert.match(y.tr, /^Özgün ol: /); assert.match(y.en, /^Be original: /);
  }
  assert.deepEqual([li.tr, li.en], [bl.tr, bl.en], "iki üreticide aynı metin");
  for (const src of [LI, BL, AR]) assert.doesNotMatch(fnKaynak(src), /innerHTML|confirm\(|alert\(|prompt\(/);
  // hedef alanı sınırı HTML'deki maxlength ile aynı
  for (const [f, n] of [["index.html", 200], ["en/index.html", 200], ["blog.html", 300], ["en/blog.html", 300]])
    assert.match(oku(f), new RegExp(`id="hedef" name="goal" maxlength="${n}"`), f);
});

test("vm: #hedef yalnız boşken dolar, sayaç input olayıyla güncellenir (LinkedIn + blog, TR + EN)", () => {
  for (const [src, max] of [[LI, 200], [BL, 300]]) {
    for (const [T, on] of [[T_TR, "Özgün ol"], [T_EN, "Be original"]]) {
      const o = hedefOrtam("", max);
      hedefFn(src, o.$, T_TR)(kayit("blog", "https://ornek.com/yazi"), { T });
      assert.ok(o.h.value.startsWith(on), o.h.value);
      assert.ok(o.h.value.length <= max);
      assert.equal(o.h.olay, 1);
      assert.equal(o.sayac.textContent, `${o.h.value.length} / ${max}`);
    }
    // boşluktan ibaret de boş sayılır
    const b = hedefOrtam("   ", max); hedefFn(src, b.$, T_TR)(kayit("blog", ""), { T: T_TR });
    assert.match(b.h.value, /^Özgün ol/);
    // dolu hedefe dokunulmaz, olay yok
    const d = hedefOrtam("Başvuru toplamak", max); hedefFn(src, d.$, T_TR)(kayit("blog", ""), { T: T_EN });
    assert.equal(d.h.value, "Başvuru toplamak"); assert.equal(d.h.olay, 0); assert.equal(d.sayac.textContent, `0 / ${max}`);
    // o yoksa dosyanın kendi T'si; #hedef yoksa sessiz
    const e = hedefOrtam("", max); hedefFn(src, e.$, T_EN)(kayit("blog", ""));
    assert.match(e.h.value, /^Be original/);
    assert.doesNotThrow(() => hedefFn(src, () => null, T_TR)(kayit("blog", ""), { T: T_TR }));
  }
});

/* ---- IG açıklama aracı: gerçek radyoVer + sahte radyo grubu ---- */
function igOrtam(REELS, secili = "post", kullaniciDegistirdi = false) {
  const olaylar = [];
  const radyolar = ["post", "carousel", "reels"].map((v) => ({
    value: v, name: "format", checked: v === secili, defaultChecked: kullaniciDegistirdi ? v === "post" : v === secili,
    dispatchEvent(e) { olaylar.push([v, e.type, e.bubbles]); return true },
  }));
  const $$ = (s) => (s === '#form input[name="format"]' ? radyolar : []);
  const $ = (s) => (s === '#form input[name="format"]:checked' ? radyolar.find((r) => r.checked) || null : null);
  const ctx = { $, $$, REELS, Event: Ev };
  vm.runInNewContext(kes(AR, "function radyoVer("), ctx);
  // radyoVer yalnız işaretler; yeni seçim eski seçimi tarayıcıda kaldırır → sahte grupta da kaldır
  const ham = ctx.radyoVer;
  ctx.radyoVer = (ad, v) => { const once = radyolar.find((r) => r.checked); ham(ad, v); const yeni = radyolar.filter((r) => r.checked); if (yeni.length > 1 && once) once.checked = false };
  const fn = vm.runInNewContext(`(${fnKaynak(AR)})`, ctx);
  const sec = () => radyolar.filter((r) => r.checked).map((r) => r.value);
  return { fn, sec, olaylar };
}

test("vm: IG reel bağlantısı → f-reels; gönderi/LinkedIn/blog → biçim değişmez; kullanıcı seçimi ve Reels aracı korunur", () => {
  const a = igOrtam(false);
  a.fn(kayit("instagram", "https://www.instagram.com/reel/Cx12_ab/"), { T: T_TR });
  assert.deepEqual(a.sec(), ["reels"]); assert.deepEqual(a.olaylar, [["reels", "change", true]]);
  const a2 = igOrtam(false); a2.fn(kayit("instagram", "https://instagram.com/reels/Cx12/"), { T: T_TR });
  assert.deepEqual(a2.sec(), ["reels"]);
  for (const [kanal, link] of [["instagram", "https://www.instagram.com/p/Cx12/"], ["linkedin", "https://www.linkedin.com/posts/reel/x"], ["blog", "https://ornek.com/reel/"], ["instagram", ""]]) {
    const b = igOrtam(false); b.fn(kayit(kanal, link), { T: T_TR });
    assert.deepEqual(b.sec(), ["post"], `${kanal} ${link}`); assert.equal(b.olaylar.length, 0);
  }
  // kullanıcı karuseli seçtiyse (defaultChecked değil) dokunulmaz
  const c = igOrtam(false, "carousel", true); c.fn(kayit("instagram", "https://www.instagram.com/reel/Cx12/"), { T: T_TR });
  assert.deepEqual(c.sec(), ["carousel"]); assert.equal(c.olaylar.length, 0);
  // Reels kanca aracı (kind 'reels'): hiçbir şey yapmaz
  const r = igOrtam(true); r.fn(kayit("instagram", "https://www.instagram.com/reel/Cx12/"), { T: T_TR });
  assert.deepEqual(r.sec(), ["post"]); assert.equal(r.olaylar.length, 0);
  // bozuk kayıt sessiz
  const z = igOrtam(false);
  assert.doesNotThrow(() => { z.fn(null); z.fn({}); z.fn({ kaynak: {} }) });
  assert.deepEqual(z.sec(), ["post"]);
});

test("studyo.css: .st-benzer, __telif, __kapat (44 px, odak halkası, şeffaf zemin); [hidden] gizler; ham hex yok", () => {
  const kural = (sec) => { const m = CSS.match(new RegExp(`(^|\\n)${sec.replace(/[.[\]]/g, "\\$&")}\\{([^}]*)\\}`)); assert.ok(m, sec); return m[2] };
  const b = kural(".st-benzer");
  assert.match(b, /display:flex/); assert.match(b, /flex-wrap:wrap/); assert.match(b, /gap:/);
  assert.match(kural(".st-benzer[hidden]"), /display:none/);
  const t = kural(".st-benzer__telif");
  assert.match(t, /color:var\(--ink3\)/); assert.match(t, /font:var\(--t-12\)/); assert.match(t, /flex:1 1 100%/);
  const k = kural(".st-benzer__kapat");
  assert.match(k, /min-width:var\(--dokunma\)/); assert.match(k, /min-height:var\(--dokunma\)/);
  assert.match(k, /background:transparent/); assert.match(k, /color:var\(--ink2\)/);
  assert.match(kural(".st-benzer__kapat:focus-visible"), /box-shadow:var\(--odak-halka\)/);
  // bildirim bloğunda .not kuralının hemen ardından
  assert.ok(CSS.indexOf(".st-benzer{") > CSS.indexOf(".not:focus{outline:none}"));
  // ham hex: yalnız bildirim gövdelerinde ara (seçicilerdeki #id'ler hariç)
  for (const m of CSS.matchAll(/\{([^{}]*)\}/g)) assert.doesNotMatch(m[1], /#[0-9a-fA-F]{3,8}\b/, m[1].slice(0, 80));
  // mor yok: yalnız bu fazın .st-benzer kurallarında (dosyanın eski yorumlarında "mor" geçer)
  for (const m of CSS.matchAll(/(^|\n)(\.st-benzer[^{]*)\{([^}]*)\}/g)) assert.doesNotMatch(m[3], /purple|violet|--accent\b|--mor/i, m[2]);
});

test("kabuk sözleşmesi (B4): varsa cfg.benzerUygula(k,{T:T}) çağrısı hata yutarak yapılır", (t) => {
  if (!/benzerUygula/.test(KABUK)) return t.skip("B4 kabuk kancası henüz yok");
  assert.match(KABUK, /try\{(if\(cfg&&typeof cfg\.benzerUygula==='function'\)|cfg\.benzerUygula&&)cfg\.benzerUygula\(k,\{T:T\}\)\}catch\(e\)\{\}/);
  // kanca konu yazıldıktan ve not kurulduktan sonra çağrılır (sayaç dinleyicisi formKur'da)
  assert.ok(KABUK.indexOf('cfg.benzerUygula(k') > KABUK.indexOf('benzerNot(k);benzerSonK=k'));
  assert.match(KABUK, /linkedin:'linkedin'/); assert.match(KABUK, /carousel:'gorsel'/);
  assert.doesNotMatch(KABUK, /reels:'/);
});
