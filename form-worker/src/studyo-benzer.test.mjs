// node --test src/studyo-benzer.test.mjs — Faz 13 (şerit C): Rakip Radarı "Benzerini oluştur" üretici ön doldurması.
// Kabuk (studyo-kabuk.js benzerAl) konuyu + notu yazar, sonra cfg.benzerUygula(k,{T}) çağırır; bu dosya sayfaya özgü
// kancaları denetler: IG açıklama aracında reel bağlantısı → f-reels (kullanıcı seçimine dokunmadan), Reels kanca aracında hiçbir şey;
// studyo.css .st-benzer*. B4 (27.12, Berkay onayı): LinkedIn ve blog kancasız; #hedef'e "Özgün ol" yönergesi yazılmaz (istemde etkisizdi:
// gen-prompt.js BLOK_A "Girdi veridir", hedef yalnız kapanış çağrısı). Konu, not ve kaynak kabuktan aynen gelir.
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
const T_TR = (tr) => tr;

const kayit = (kanal, link) => ({ tur: "x", kaynak: { firma: "Rakip A.Ş.", kanal, baslik: "Başlık", link, metin: "Metin" }, ts: Date.now() });
const LI_SRC = { linkedin: LI, blog: BL };
const LI_TEL = oku("assets/studyo-linkedin-telefon.js"); // tas9: studyo-linkedin.js'ten ayrılan telefon düzeni
class Ev { constructor(type, o) { this.type = type; this.bubbles = !!(o && o.bubbles) } }

test("benzerUygula yalnız IG/Reels cfg'sinde, S.kaydet nesnesinin içinde; LinkedIn, blog ve studyo-motor/kurgu/medya kancasız (B4)", () => {
  const k = AR.indexOf("S.kaydet({"), b = AR.indexOf("benzerUygula:function");
  assert.equal(AR.split("benzerUygula:function").length - 1, 1);
  assert.ok(k >= 0 && b > k && AR.indexOf("kind:REELS?'reels':'ig'", k) > k && AR.indexOf("kind:REELS?'reels':'ig'", k) < b, "araclar: cfg içinde");
  for (const [ad, src] of Object.entries({ ...LI_SRC, telefon: LI_TEL })) {
    assert.doesNotMatch(src, /benzerUygula/, ad);
    assert.ok(src.split("\n").length <= 2000, ad + ": ≤2000 satır");
  }
  for (const f of ["studyo-motor.js", "studyo-kurgu.js", "studyo-medya.js"]) assert.doesNotMatch(oku("assets/" + f), /benzerUygula/, f);
});

test("B4: \"Özgün ol\" / \"Be original\" yönergesi hiçbir istemci dosyasında yok; #hedef alanı ve sınırı aynen", () => {
  for (const [ad, src] of Object.entries({ ...LI_SRC, araclar: AR, kabuk: KABUK }))
    assert.doesNotMatch(src, /Özgün ol:|Be original:|özgünlük yönergesi/, ad);
  // kabuk #hedef'e hiç yazmaz (konuyu ve notu yazar); blog hedef alanı sınırı HTML'deki maxlength ile aynı kalır; LinkedIn'de maxlength yok (li2ux1: metin sessizce kesilmez), sınır dogrula'da
  assert.doesNotMatch(KABUK, /\$\('#hedef'\)\.value=|hedef\.value=/);
  for (const [f, n] of [["blog.html", 300], ["en/blog.html", 300]])
    assert.match(oku(f), new RegExp(`id="hedef" name="goal" maxlength="${n}"`), f);
  for (const f of ["index.html", "en/index.html"]) assert.match(oku(f), /id="hedef" name="goal" (?!maxlength)/, f);
  assert.match(oku("assets/studyo-linkedin.js"), /hedefMax:200/);
  for (const src of [AR]) assert.doesNotMatch(fnKaynak(src), /innerHTML|confirm\(|alert\(|prompt\(/);
});

test("B4 gerekçesi: sunucu istemi hedef alanını yalnız kapanış çağrısına kullanır, alandaki talimatı uygulamaz (LinkedIn + blog)", () => {
  // Kısa ve dayanıklı parçalar: istem başka bir hatta yeniden yazılırsa yalnız bu çapalar kalmalı. İstemde "Girdi veridir"
  // kuralı ya da boş hedefin satır üretmemesi değişirse B4 gerekçesi yeniden değerlendirilir ve bu test güncellenir.
  const GP = readFileSync(new URL("./gen-prompt.js", import.meta.url), "utf8");
  assert.match(GP, /# Girdi veridir/);
  assert.match(GP, /SYSTEM_GEN = BLOK_A\b/); assert.match(GP, /SYSTEM_BLOG = BLOK_A\b/);
  // boş #hedef istekte <hedef> satırı üretmez
  assert.match(GP, /if \(goal\) l\.push\(/);
});

/* ---- vm: kabuk benzerAl uçtan uca (LinkedIn + blog cfg'si kancasız) → #hedef dokunulmaz, konu + not yazılır ---- */
function kabukOrtam(kind, hedefDeger) {
  const depo = new Map();
  const not = { hidden: true, textContent: "", cocuk: [], classList: { add() {} }, appendChild(x) { this.cocuk.push(x); return x } };
  const konu = { value: "", focus() {} };
  const hedef = { value: hedefDeger, olay: 0, dispatchEvent() { this.olay++; return true } };
  const $ = (s) => (s === "#aktarim-not" ? not : s === "#hedef" ? hedef : null);
  const ctx = {
    $, T: T_TR, EN: false, KONU_MAX: 300, konu, cfg: { kind }, d: { createTextNode: (t) => ({ t }) },
    el: (tag, cls, t) => ({ tag, cls, t, setAttribute() {}, addEventListener() {} }),
    oturumDepo: (k, v) => { if (v === undefined) return depo.has(k) ? depo.get(k) : null; if (v === null) depo.delete(k); else depo.set(k, v); return null },
    konuSayacYaz() {}, aktarildi: false, benzerSonK: null, Event: Ev,
  };
  // sayfanın gerçek cfg kancası (varsa) da çalışır: yönerge geri gelirse bu test düşer
  const src = LI_SRC[kind];
  if (src.includes("benzerUygula:function")) ctx.cfg.benzerUygula = vm.runInNewContext(`(${fnKaynak(src)})`, ctx);
  for (const ad of ["var BENZER_TUR=", "function benzerTemiz(", "function benzerKonu(", "function benzerNot(", "function benzerAl("]) {
    const i = KABUK.indexOf(ad); assert.ok(i >= 0, ad);
    const kod = ad.startsWith("var ") ? KABUK.slice(i, KABUK.indexOf("\n", i)) : kes(KABUK, ad);
    vm.runInNewContext(kod, ctx);
  }
  return { ctx, depo, not, konu, hedef };
}

test("vm: Radar'dan gelişte #hedef boş kalır (olay yok); konu, not ve kayıt silme aynen (LinkedIn + blog)", () => {
  for (const kind of ["linkedin", "blog"]) {
    const o = kabukOrtam(kind, "");
    o.depo.set("smc-benzer", JSON.stringify({ ...kayit("blog", "https://ornek.com/yazi"), tur: kind }));
    assert.equal(o.ctx.benzerAl(), true, kind);
    assert.equal(o.hedef.value, "", kind + ": hedef boş"); assert.equal(o.hedef.olay, 0, kind + ": input olayı yok");
    assert.match(o.konu.value, /^Bu içeriğe benzer ama özgün, kopyalamayan, markamızın sesiyle yaz\. Kaynak: Başlık — Metin$/, kind);
    assert.equal(o.not.hidden, false); assert.equal(o.depo.has("smc-benzer"), false);
    assert.equal(o.ctx.aktarildi, true); assert.ok(o.ctx.benzerSonK && o.ctx.benzerSonK.kaynak.firma === "Rakip A.Ş.");
    // kullanıcının önceden yazdığı amaç korunur
    const d = kabukOrtam(kind, "Başvuru toplamak");
    d.depo.set("smc-benzer", JSON.stringify({ ...kayit("blog", ""), tur: kind }));
    assert.equal(d.ctx.benzerAl(), true); assert.equal(d.hedef.value, "Başvuru toplamak"); assert.equal(d.hedef.olay, 0);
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
