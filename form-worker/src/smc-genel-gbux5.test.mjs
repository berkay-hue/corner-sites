// node --test src/smc-genel-gbux5.test.mjs — gbux5 Genel bakış ilk kullanım: "Başlarken" listesi ve boş durumlar (gbux/YOL.md §1 gbux5). Ağ yok.
// 1) HTML: #gb-adim ile Oluştur ızgarası arasında ck-kart#gb-basla (h2 + "Gizle"), ck-ilerleme, ol.rows içinde dört adım (yol, ad, fiil, ck-rozet--ok);
//    satır içi stil / amber / data-birincil yok; bağlama göre iki sabit giriş cümlesi (TR + EN); EN "content" tek terim; ?v.
// 2) CSS: görünürlük tek kök özniteliğiyle (html[data-gb-basla="1"]): kart, boş-hesap cümlesi, boş kartlar ve hazır olmayan ızgara; satır durumları;
//    ilerleme dolgusu amber değil; çerçevesiz kompakt ck-durum; "Tümünü gör" gizliyken başlık boyu; data-gb-t="0" tek satır.
// 3) gb-iskelet.js: data-gb-basla ipucu (yedinci alan "1" ya da boşken süren deneme; aynı sahip; bayrak yok; deneme bitmemiş) + .gb-yeni çizgi.
// 4) smc-hesap.js (gerçek fonksiyonlar vm'de): GET /app/voice aynı dalgada; adım durumları (marka sesi, bağlantı, taslak ya da bu ay kullanım,
//    rakip); tek amber (şerit > ilk eksik adım > başlık düğmesi); YENİ-Z kuralı ve "kayma yok" (yer ayrılmadıysa bu açılışta yok, ipucu);
//    deneme bitti (Y5: liste yok, "Firma ekle" yok); 4/4 ve Gizle bayrağı; sahip değişince bayrak silinir; boş kart ck-durum; Y6 Tümünü gör.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css"), GI = oku("assets/gb-iskelet.js");
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i > 0 && j > i, bas); return HESAP.slice(i, j); };
const GENEL = kes("function kartBitir(k)", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const KOD = kes("var SON_HATA=null", "function hataSun(");
const BOLUM = kes("function bolumYok(j)", "\n");
const EN = vm.runInNewContext("(" + HESAP.match(/var EN=(\{[\s\S]*?\});\n/)[1] + ")");

const SAYFA = {
  tr: { p: "genel-bakis.html", bas: "Başlarken", gizle: "Gizle", gizleA: "Başlarken listesini gizle", tamam: "Tamam", ilerleme: "Başlarken ilerlemesi",
    dolu: "Taslakların, hesapların ve rakiplerin tek bakışta.", bos: "Birkaç adımda ilk içeriğini hazırlayalım.",
    adim: [["ses", "/hesap/kurulum", "Marka sesini kur", "Kur"], ["bag", "/hesap/baglantilar", "Bir hesap bağla", "Bağla"],
      ["icerik", "#olustur", "İlk içeriğini oluştur", "Oluştur"], ["radar", "/rakip-radari", "Bir rakip ekle", "Ekle"]] },
  en: { p: "en/overview.html", bas: "Getting started", gizle: "Hide", gizleA: "Hide getting started", tamam: "Done", ilerleme: "Getting started progress",
    dolu: "Your drafts, accounts and competitors at a glance.", bos: "Let’s get your first content ready in a few steps.",
    adim: [["ses", "/en/hesap/setup", "Set up your brand voice", "Set up"], ["bag", "/en/hesap/connections", "Connect an account", "Connect"],
      ["icerik", "#olustur", "Create your first content", "Create"], ["radar", "/en/competitor-radar", "Add a competitor", "Add"]] },
};
const basla = (h) => { const m = h.match(/<section class="ck-kart gb-basla" id="gb-basla" aria-labelledby="gb-h-basla">[\s\S]*?\n      <\/section>\n/); assert.ok(m, "Başlarken yok"); return m[0]; };

/* ---------- 1) HTML ---------- */
for (const [dil, S] of Object.entries(SAYFA)) {
  test(`gbux5 HTML ${dil}: Başlarken şerit ile Oluştur ızgarası arasında; ck-kart + ck-ilerleme + ol.rows; dört adım, yollar, adlar, fiiller; amber/stil yok`, () => {
    const h = oku(S.p), b = basla(h);
    /* gbux6: şerit başlık bloğunun içinde; Başlarken başlık bloğundan (ve gizli durum metninden) hemen sonra, ızgaradan önce */
    assert.ok(h.includes('<div class="gb-adim" id="gb-adim" role="status"></div>\n      </div>\n      <p class="ck-gizli" id="gb-durum" role="status">' + (dil === "tr" ? "Yükleniyor…" : "Loading…") + '</p>\n      ' + b + '      <section class="gb-olustur" id="olustur"'), "yer: şerit ile ızgara arası");
    assert.ok(b.includes(`<div class="ck-kart__bas"><h2 class="ck-kart__baslik" id="gb-h-basla">${S.bas}</h2><button type="button" class="btn btn-metin btn-kucuk" id="gb-basla-gizle" aria-label="${S.gizleA}">${S.gizle}</button></div>`));
    assert.ok(S.gizleA.toLowerCase().includes(S.gizle.toLowerCase()), "görünür ad erişilebilir adın içinde");
    /* gbux5 inceleme: ilerleme çubuğunun adı karar gelmeden de var (boş sayaca bağlı değil) */
    assert.ok(b.includes(`<div class="gb-basla-ilerleme"><span class="ck-ilerleme-metin" id="gb-basla-say"></span><progress class="ck-ilerleme" id="gb-basla-cubuk" max="4" value="0" aria-label="${S.ilerleme}"></progress></div>`));
    /* gbux5 inceleme: "İlk içeriğini oluştur" sayfadaki Oluştur ızgarasına götürür (tür seçimi kullanıcıda; amber LinkedIn formuna zorlamaz) */
    assert.ok(h.includes('<section class="gb-olustur" id="olustur"'));
    assert.ok(b.includes('<ol class="rows gb-basla-adimlar">'));
    const li = [...b.matchAll(/<li class="rw gb-basla-adim" data-adim="([a-z]+)"><span class="rw-i gb-basla-no" aria-hidden="true">(\d)<\/span><span class="rw-t gb-basla-ad">([^<]+)<\/span><span class="rw-x gb-basla-sag"><span class="ck-rozet ck-rozet--ok">([^<]+)<\/span><a class="gb-basla-git" href="([^"]+)" aria-label="([^"]+)"><span class="gb-basla-fiil">([^<]+)<\/span><svg class="ikon gb-basla-ok" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6"\/><\/svg><\/a><\/span><\/li>/g)];
    assert.equal(li.length, 4, "dört adım");
    assert.deepEqual(li.map((m) => [m[1], m[5], m[3], m[7]]), S.adim, "sıra, yol, ad, fiil");
    li.forEach((m, i) => { assert.equal(m[2], String(i + 1)); assert.equal(m[4], S.tamam, "ck-rozet--ok"); assert.equal(m[6], m[3], "bağlantının adı adımın adı");
      assert.ok(m[3].toLowerCase().includes(m[7].toLowerCase()), "görünür fiil erişilebilir adın içinde (WCAG 2.5.3): " + m[7]); });
    /* tek amber JS'te (gbBirincil): statik HTML'de birincil/dolgu/rol/satır içi stil yok */
    assert.doesNotMatch(b, /data-birincil|btn-ana|btn-cizgi|style=|role=|\shidden\b/);
    /* "Tümünü gör" ve başlık düğmesi yerinde (K1: başlık düğmesi adı değişmez) */
    assert.ok(h.includes('<a class="btn btn-ana gb-yeni" data-birincil href="' + (dil === "en" ? "/en/" : "/") + '">'));
  });

  test(`gbux5 HTML ${dil}: giriş cümlesi iki sabit biçim (boş hesap / dolu hesap), sayılı dinamik cümle yok`, () => {
    const h = oku(S.p);
    assert.ok(h.includes(`<p class="giris-p"><span class="gb-giris-dolu">${S.dolu}</span><span class="gb-giris-bos">${S.bos}</span></p>`));
    assert.doesNotMatch(h, /Son taslakların ve bağlı hesapların tek yerde|Your latest drafts and connected accounts in one place/);
  });
}

test("gbux5 HTML: EN terim — 'content' tek terim ('Create your first post' yok); TR/EN adım sayısı eşit; ?v güncel", () => {
  const tr = oku(SAYFA.tr.p), en = oku(SAYFA.en.p);
  for (const h of [tr, en]) {
    assert.doesNotMatch(h, /your first post/i);
    assert.ok(h.includes('<script src="/assets/gb-iskelet.js?v=f9"></script>'));
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f72">'));
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f112" defer></script>'));
  }
  assert.ok(en.includes("Create new content") && en.includes("Create your first content"));
  assert.doesNotMatch(HESAP, /Create your first post/);
  assert.equal(basla(tr).split("<li").length, basla(en).split("<li").length);
});

/* ---------- 2) CSS ---------- */
test("gbux5 CSS: görünürlük tek kök özniteliğiyle; boş kartlar ve hazır olmayan ızgara Başlarken kipinde gizli; satır durumları; amber yok", () => {
  for (const k of [
    'body[data-sayfa="genel"] .gb-giris-bos,body[data-sayfa="genel"] .gb-basla{display:none}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-giris-bos{display:inline}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-giris-dolu{display:none}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-basla{display:block}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-kart[data-gb-bos],\nhtml[data-gb-basla="1"] body[data-sayfa="genel"] .gb-izgara:not([data-gb-hazir]),\nhtml[data-gb-basla="1"] body[data-sayfa="genel"] .gb-izgara:not(:has(.gb-kart:not([data-gb-bos]):not([hidden]))){display:none}',
    /* gbux6: şerit başlık bloğunun içinde; Başlarken/Oluştur üst boşluğunu .ekran-bas alt boşluğu verir (kardeş seçicili kural kalktı) */
    'body[data-sayfa="genel"] .gb-basla-adim{position:relative;min-height:calc(var(--dokunma) + 2 * var(--s1));padding-block:var(--s1)}',
    'body[data-sayfa="genel"] .gb-basla-sag{display:flex;align-items:center;justify-content:flex-end;min-height:var(--dokunma)}',
    'body[data-sayfa="genel"] .gb-basla:not([data-gb-hazir]) .gb-basla-sag{visibility:hidden}',
    'body[data-sayfa="genel"] .gb-basla-adim:not([data-durum="tamam"]) .ck-rozet,body[data-sayfa="genel"] .gb-basla-adim[data-durum="tamam"] .gb-basla-git{display:none}',
    'body[data-sayfa="genel"] .gb-basla-adim:not([data-durum="sira"]) .gb-basla-fiil,body[data-sayfa="genel"] .gb-basla-adim[data-durum="sira"] .gb-basla-ok{display:none}',
    'body[data-sayfa="genel"] .gb-basla-adim[data-durum="bekliyor"] .gb-basla-git::after{content:"";position:absolute;inset:0;border-radius:var(--ck-r-md)}',
    'body[data-sayfa="genel"] .gb-basla-adim[data-durum="bekliyor"] .gb-basla-git:focus-visible::after{outline:var(--odak-kalin) solid var(--focus);outline-offset:calc(0px - var(--odak-kalin))}',
    'body[data-sayfa="genel"] .gb-basla .ck-ilerleme::-webkit-progress-value{background:var(--ok)}',
    'body[data-sayfa="genel"] .gb-basla .ck-ilerleme::-moz-progress-bar{background:var(--ok)}',
    /* boş durum: çerçevesiz kompakt ck-durum */
    'body[data-sayfa="genel"] .gb-kart .gb-bos{align-items:flex-start;gap:var(--s1);padding:0;text-align:start}',
    'body[data-sayfa="genel"] .gb-kart .gb-bos>.ck-durum__eylem{justify-content:flex-start;margin-top:var(--s2)}',
    /* Y6: Tümünü gör gizliyken kart başlığı aynı boyda (gbux6: satır yüksekliği; bağlantı negatif dikey boşlukla oturur) */
    'body[data-sayfa="genel"] .gb-kart>.ck-kart__bas>.ck-kart__baslik{display:flex;align-items:center;min-height:var(--ck-lh-16)}',
    /* son açılışta taslak yoksa tek satır boyu */
    'html[data-gb-t="0"] body[data-sayfa="genel"] #gb-taslak>.ck-iskelet--satir:nth-child(n+2){display:none}',
    'body[data-sayfa="genel"] .gb-basla-adim:not(:has(~ .gb-basla-adim:not([hidden]))){border-block-end:0}',
    'html[data-gb-t="0"] body[data-sayfa="genel"] .gb-kart>#gb-taslak{min-height:calc(var(--gb-sh,var(--dokunma)) + 2 * var(--s1) + var(--s2) + var(--ck-s16))}',
  ]) assert.ok(SH.includes(k), k);
  const satirlar = SH.split("\n").filter((x) => /gb-(basla|giris|bos)\b|data-gb-basla/.test(x) && x.includes("{") && !x.trim().startsWith("/*"));
  assert.ok(satirlar.length >= 20);
  for (const s of satirlar) { assert.match(s, /body\[data-sayfa="genel"\]/, s); assert.doesNotMatch(s, /accent|amber|--ck-brand|#[0-9a-f]{3,6}\b|rgb\(/i, "amber/renk yok: " + s); }
});

/* ---------- 3) gb-iskelet.js ---------- */
test("gbux5 gb-iskelet.js: Başlarken yeri — yedinci alan '1' ya da (boşken) süren deneme; aynı sahip, bayrak yok, deneme bitmemiş; .gb-yeni ilk boyamada çizgi", () => {
  const calis = (n, { bayrak = null, sahip = "42" } = {}) => { const oz = {}, ls = { "smc-gb-n": n, "smc-yerel-sahip": sahip, "smc-gb-basla": bayrak };
    const dugme = { s: new Set(["btn", "btn-ana", "gb-yeni"]), b: true }; const ctx = { window: { localStorage: { getItem: (k) => ls[k] ?? null }, sessionStorage: { getItem: () => null } },
      document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; } }, querySelector: (q) => (q === ".gb-yeni" ? { classList: { remove: (c) => dugme.s.delete(c), add: (c) => dugme.s.add(c) }, removeAttribute: () => { dugme.b = false; } } : null) },
      String, parseInt, isNaN, Math, Date };
    vm.runInNewContext(GI, ctx); return { oz, dugme: [...dugme.s].sort().join(" ") + (dugme.b ? " +birincil" : "") }; };
  const ileri = Date.now() + 864e5, geri = Date.now() - 864e5;
  /* yeni hesap: kurulumdan gelen /auth/me dördüncü alanı (deneme bitiş anı) ve sahibi yazmıştır */
  let r = calis(`,,,${ileri},,42`);
  assert.equal(r.oz["data-gb-basla"], "1"); assert.equal(r.dugme, "btn btn-cizgi gb-yeni", "amber ilk boyamada yok");
  assert.equal(calis("2,2,,,,42,1").oz["data-gb-basla"], "1", "son açılışta liste vardı");
  /* gbux5 inceleme: yedinci alan boşken süren deneme yalnız Genel bakış bu cihazda hiç açılmamışsa (1. ve 2. alan boş) — sahipBak 4. ve 6. alanı
     her sayfada yazar; dağıtımdan sonra süren denemedeki eski kullanıcı listeyi ilk açılışta görmez */
  assert.equal(calis(`3,1,,${ileri},,42`).oz["data-gb-basla"], undefined, "eski deneme kullanıcısı (taslak, bağlantı var)");
  assert.equal(calis(`0,1,,${ileri},,42`).oz["data-gb-basla"], undefined, "eski deneme kullanıcısı (taslak 0, bağlantı var)");
  assert.equal(calis(`0,,,${ileri},,42`).oz["data-gb-basla"], undefined, "Genel bakış açılmış (taslak alanı yazılmış)");
  assert.equal(calis(`2,2,,${ileri},,42,0`).oz["data-gb-basla"], undefined, "'0': son açılışta yoktu");
  assert.equal(calis("2,2").oz["data-gb-basla"], undefined, "ipucu yok (eski hesap, deneme bilgisi yok): yer ayrılmaz");
  assert.equal(calis(`,,,${ileri},,42`, { bayrak: "1" }).oz["data-gb-basla"], undefined, "Gizle / 4/4 bayrağı");
  assert.equal(calis(",,,0,,42,1").oz["data-gb-basla"], undefined, "deneme bitti");
  assert.equal(calis(`,,,${geri},,42,1`).oz["data-gb-basla"], undefined, "deneme cihazdan uzaktayken bitti");
  assert.equal(calis(`,,,${ileri},,42,1`, { sahip: "7" }).oz["data-gb-basla"], undefined, "başka hesabın ipucu");
  r = calis("2,2"); assert.equal(r.dugme, "btn btn-ana gb-yeni +birincil", "yer ayrılmadıysa düğmeye dokunulmaz");
  /* taslak 0: kompakt boş durum için tek satır */
  assert.equal(calis("0,2").oz["data-gb-t"], "0");
});

/* ---------- 4) smc-hesap.js: gerçek fonksiyonlar vm'de ---------- */
function sahteDom() {
  const D = {};
  const yeni = (tag, cls) => {
    const e = { tagName: tag.toUpperCase(), cocuk: [], parentNode: null, ozn: {}, _metin: "", olay: {},
      get hidden() { return "hidden" in this.ozn; }, set hidden(v) { if (v) this.ozn.hidden = ""; else delete this.ozn.hidden; },
      classList: { s: new Set((cls || "").split(" ").filter(Boolean)), contains(c) { return this.s.has(c); }, add(...c) { c.forEach((x) => this.s.add(x)); }, remove(...c) { c.forEach((x) => this.s.delete(x)); },
        toggle(c, v) { if (v === undefined ? !this.s.has(c) : v) this.s.add(c); else this.s.delete(c); } },
      get className() { return [...this.classList.s].join(" "); }, set className(v) { this.classList.s = new Set(String(v).split(" ").filter(Boolean)); },
      get id() { return this.ozn.id || ""; },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? this.className : (this.ozn[k] ?? null); },
      removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      get firstChild() { return this.cocuk[0] || null; },
      get textContent() { return this._metin + this.cocuk.map((c) => c.textContent).join(""); },
      set textContent(v) { for (const c of this.cocuk) c.parentNode = null; this.cocuk = []; this._metin = v == null ? "" : String(v); },
      closest(sec) { for (let x = this; x; x = x.parentNode) if (uy(x, sec)) return x; return null; },
      querySelector(sec) { return bul(sec, this); },
      addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
      tikla() { (this.olay.click || []).forEach((f) => f({ detail: 1 })); },
      contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; },
      focus() { D.odak = this; } };
    return e;
  };
  /* seçici: etiket + #id / .sınıf / [öznitelik] / [öznitelik="değer"], boşlukla soy, ">" çocuk */
  const basit = (e, s) => { const m = s.match(/^([a-z0-9]*)((?:[#.][\w-]+|\[[\w-]+(?:="[^"]*")?\])*)$/i); if (!m) throw new Error("seçici: " + s);
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    for (const p of m[2].match(/[#.][\w-]+|\[[\w-]+(?:="[^"]*")?\]/g) || []) {
      if (p[0] === "#") { if (e.id !== p.slice(1)) return false; continue; }
      if (p[0] === ".") { if (!e.classList.contains(p.slice(1))) return false; continue; }
      const q = p.slice(1, -1).match(/^([\w-]+)(?:="([^"]*)")?$/); if (!(q[1] in e.ozn)) return false; if (q[2] !== undefined && e.ozn[q[1]] !== q[2]) return false; }
    return true; };
  const uy = (e, sec) => { if (!e.tagName) return false; const p = sec.trim().replace(/\s*>\s*/g, " > ").split(/\s+/); if (!basit(e, p.pop())) return false;
    let x = e.parentNode, cocuk = false; while (p.length && x) { if (p[p.length - 1] === ">") { p.pop(); cocuk = true; continue; }
      if (basit(x, p[p.length - 1])) { p.pop(); cocuk = false; } else if (cocuk) return false; x = x.parentNode; } return !p.length; };
  const hepsi = (k) => k.cocuk.flatMap((c) => [c, ...hepsi(c)]);
  const bul = (sec, k) => hepsi(k || D.govde).find((x) => uy(x, sec)) || null;
  const bulHepsi = (sec, k) => hepsi(k || D.govde).filter((x) => uy(x, sec));
  D.govde = yeni("body");
  D.hak = D.govde.appendChild(yeni("button", "st-hak")); D.hak.setAttribute("id", "hak"); D.hak.setAttribute("data-hak", "?");
  D.hakYazi = D.hak.appendChild(yeni("span")); D.hakYazi.setAttribute("id", "hak-yazi");
  const ana = D.govde.appendChild(yeni("section"));
  const bas = ana.appendChild(yeni("div", "ekran-bas")); D.yeniBtn = bas.appendChild(yeni("a", "btn btn-ana gb-yeni")); D.yeniBtn.setAttribute("data-birincil", "");
  D.durum = ana.appendChild(yeni("p", "ck-gizli")); D.durum.setAttribute("id", "gb-durum");
  D.adim = ana.appendChild(yeni("div", "gb-adim")); D.adim.setAttribute("id", "gb-adim");
  /* statik Başlarken (HTML ile aynı yapı) */
  D.basla = ana.appendChild(yeni("section", "ck-kart gb-basla")); D.basla.setAttribute("id", "gb-basla");
  const kb = D.basla.appendChild(yeni("div", "ck-kart__bas")); D.gizle = kb.appendChild(yeni("button", "btn btn-metin btn-kucuk")); D.gizle.setAttribute("id", "gb-basla-gizle");
  const gv = D.basla.appendChild(yeni("div", "ck-kart__govde")); const il = gv.appendChild(yeni("div", "gb-basla-ilerleme"));
  D.say = il.appendChild(yeni("span", "ck-ilerleme-metin")); D.say.setAttribute("id", "gb-basla-say");
  D.cubuk = il.appendChild(yeni("progress", "ck-ilerleme")); D.cubuk.setAttribute("id", "gb-basla-cubuk");
  const ol = gv.appendChild(yeni("ol", "rows gb-basla-adimlar")); D.satir = {};
  for (const ad of ["ses", "bag", "icerik", "radar"]) { const li = ol.appendChild(yeni("li", "rw gb-basla-adim")); li.setAttribute("data-adim", ad); D.satir[ad] = li;
    li.ad = li.appendChild(yeni("span", "rw-t gb-basla-ad")); const sg = li.appendChild(yeni("span", "rw-x gb-basla-sag")); sg.appendChild(yeni("span", "ck-rozet ck-rozet--ok")); li.git = sg.appendChild(yeni("a", "gb-basla-git")); }
  D.olustur = ana.appendChild(yeni("section", "gb-olustur")); D.olustur.setAttribute("id", "olustur");
  D.izgara = ana.appendChild(yeni("div", "ck-izgara ck-izgara--2 gb-izgara")); D.kart = {};
  for (const [id, h, ad] of [["gb-taslak", "gb-h-taslak", "taslak"], ["gb-bag", "gb-h-bag", "bag"], ["gb-radar", "gb-radar-b", "radar"]]) {
    const kart = D.izgara.appendChild(yeni("section", "ck-kart gb-kart")); D.kart[ad] = kart;
    const kb2 = kart.appendChild(yeni("div", "ck-kart__bas")); const hh = kb2.appendChild(yeni("h2", "ck-kart__baslik")); hh.setAttribute("id", h); kart.bag = kb2.appendChild(yeni("a", "bag"));
    const g = kart.appendChild(yeni("div", "ck-kart__govde")); g.setAttribute("id", id); g.setAttribute("aria-busy", "true");
  }
  D.hapYaz = (veri, ust) => { D.hak.setAttribute("data-hak", veri); D.hakYazi.textContent = ust;
    Object.defineProperty(D.hakYazi, "firstChild", { configurable: true, get: () => ({ nodeType: 3, nodeValue: ust }) }); };
  return { D, yeni, $: (sec, k) => bul(sec, k), $$: (sec, k) => bulHepsi(sec, k) };
}
const ROZET = { bagli: ["rozet rozet-ok", "Bağlı"], yok: ["rozet rozet-notr", "Bağlı değil"], yenile: ["rozet rozet-uyari", "Yetki yenilenmeli"], hazir: ["rozet rozet-uyari", "Yakında"] };
const BAG_YOK = { linkedin: { s: "yok" }, instagram: { s: "yok" } }, BAG_VAR = { linkedin: { s: "bagli" }, instagram: { s: "yok" } };
const SES_VAR = { _s: 200, ok: true, voice: { sector: "agency", tones: ["samimi"], samples: [], banned: [] } }, SES_YOK = { _s: 200, ok: true, voice: null };
const RADAR_BOS = { _s: 200, ok: true, limits: { max: 3, used: 0 }, ozet: { firma: 0, yeni7: 0, firmalar: [] } };
const RADAR_DOLU = { _s: 200, ok: true, limits: { max: 5, used: 1 }, ozet: { firma: 1, yeni7: 2, firmalar: [{ id: 1, ad: "Örnek", yeni7: 2 }] } };
const DEMO = { plan: "demo", left: 4, month: { linkedin_blog: { used: 0, limit: 4 }, video_gorsel: { used: 0, limit: 1 } } };
const DEMO_KUL = { plan: "demo", left: 3, month: { linkedin_blog: { used: 1, limit: 4 }, video_gorsel: { used: 0, limit: 1 } } };
const BITTI = { plan: "demo", left: 0, trial_ended: true, month: { linkedin_blog: { used: 4, limit: 4 } } };

function kur({ kok: kok0 = {}, gbn = "", bayrak = null, taslak = [], bag = BAG_YOK, ses = SES_YOK, radar = RADAR_BOS, kullanici = {}, sahip = "42", dil = "tr" } = {}) {
  const { D, yeni, $, $$ } = sahteDom();
  const depoV = {}; if (gbn) depoV["smc-gb-n"] = gbn; if (bayrak) depoV["smc-gb-basla"] = bayrak;
  const depoL = { getItem: (k) => (k in depoV ? depoV[k] : null), setItem: (k, v) => { depoV[k] = String(v); }, removeItem: (k) => { delete depoV[k]; } };
  const kok = { ozn: { ...kok0 }, setAttribute(k, v) { this.ozn[k] = String(v); }, removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; }, getAttribute(k) { return this.ozn[k] ?? null; } };
  const belge = { documentElement: kok, get activeElement() { return D.odak || D.govde; }, addEventListener: () => {} };
  let bekleyen = [], hakCb = [], sayac = [], sayac3 = [];
  const istekler = [], tostlar = [];
  const sozVer = (j) => new Promise((ok) => bekleyen.push(() => ok(typeof j === "function" ? j() : { ...j })));
  const ctx = {
    window: { ck: { toast: (o) => { tostlar.push(o); return { kapat() {}, el: null }; } } },
    dil, ORNEK: false, MOCKHOST: false, SAYFA: "genel", KULLANICI: kullanici, SAHIP_ID: sahip, liste: [], bag: {}, bagP: ["linkedin", "instagram"], BAGAD: { linkedin: "LinkedIn", instagram: "Instagram" },
    ROZET, PIKON: { linkedin: [], instagram: [] }, $, $$, setTimeout, document: belge,
    zaman: (f, ms) => { if (ms === 800) sayac.push(f); else if (ms === 3000) sayac3.push(f); else setTimeout(f, ms); },
    el: (tag, cls, txt, ozn) => { const e = yeni(tag, cls); if (txt != null) e.textContent = txt; for (const k in ozn || {}) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => { const m = dil === "en" ? EN[s] || s : s; return p ? m.replace(/\{(\w+)\}/g, (x, k) => p[k]) : m; }, ikonYap: () => yeni("svg", "ikon"),
    yol: (k) => "/" + k, studyoHref: () => "", padAd: () => "Video", tarih: () => "21 Aralık 2026", goreTarih: () => ({ metin: "Bugün 14:20", tam: "24 Aralık 2026 14:20", iso: "2026-12-24T11:20:00.000Z" }),  kalanGun: () => "Silinmesine 2 gün", bugunSilinir: () => false, silinmeBilgi: () => ({ metin: "Silinmesine 2 gün", tam: "27 Aralık 2026 14:20", iso: "2026-12-27T11:20:00.000Z", bugun: false }),
    kotaAl: (cb) => hakCb.push(cb),
    bosMu: (b) => b.getAttribute("aria-busy") === "true", mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    ekran: () => {}, oturumBitti: () => { ctx.oturum = true; }, hataGoster: () => {}, depo: () => depoL, SON_HATA: null,
    ornekListe: () => [], ornekBag: () => {}, radarOrnek: () => ({}),
    taslakGetir: () => sozVer({ _s: 200, drafts: taslak }).then((j) => { ctx.liste = j.drafts || []; return j; }),
    baglarGetir: () => sozVer({ _s: 200 }).then((j) => { ctx.bag = { ...bag }; return j; }),
    istek: (yol) => { istekler.push(yol); return sozVer(yol === "/app/voice" ? ses : yol === "/app/radar?ozet=1" ? radar : { _s: 404 }); },
  };
  vm.runInNewContext(BOLUM + "\n" + KOD + "\n" + GENEL + "\nthis.genelYukle=genelYukle;this.gbNYaz=gbNYaz;", ctx);
  const coz = async () => { while (bekleyen.length) { const b = bekleyen; bekleyen = []; b.forEach((f) => f()); await new Promise((r) => setTimeout(r, 5)); } };
  const hak = (r, veri, ust) => { D.hapYaz(veri, ust); hakCb.splice(0).forEach((f) => f(r)); };
  const durum = () => Object.fromEntries(Object.entries(D.satir).filter(([, li]) => !li.hidden && li.getAttribute("data-durum")).map(([ad, li]) => [ad, li.getAttribute("data-durum")]));
  const birincil = () => { const l = []; const gez = (e) => { if (e.hasAttribute && e.hasAttribute("data-birincil")) l.push(e); e.cocuk.forEach(gez); }; gez(D.govde); return l; };
  const acik = () => kok.getAttribute("data-gb-basla") === "1";
  const ipucu = () => (depoV["smc-gb-n"] || "").split(",")[6] || "";
  return { ctx, D, $, coz, hak, durum, birincil, acik, ipucu, depoV, kok, istekler, tostlar, sure3: () => sayac3.splice(0).forEach((f) => f()) };
}
const YER = { "data-gb-basla": "1" };

test("gbux5 istek dalgası: GET /app/voice taslak, bağlantı ve radar ile aynı anda (şelale yok); yanıtlar gelmeden satır durumu yok", async () => {
  const S = kur({ kok: YER }); S.ctx.genelYukle();
  assert.deepEqual(S.istekler, ["/app/radar?ozet=1", "/app/voice"], "ilk dalgada (taslak/bağlantı kendi getiricileriyle)");
  assert.deepEqual(S.durum(), {}, "karar yokken sağ sütun boş (CSS: data-gb-hazir yok)");
  assert.equal(S.D.basla.hasAttribute("data-gb-hazir"), false);
  await S.coz();
  assert.equal(S.D.basla.hasAttribute("data-gb-hazir"), true);
});

test("gbux5 yeni hesap: 0/4, ilk eksik adım (Marka sesini kur) sayfanın tek birincili; Yeni içerik oluştur çizgiye iner; boş kartlar işaretli; ipucu '1'", async () => {
  const S = kur({ kok: YER }); S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(S.durum(), { ses: "sira", bag: "bekliyor", icerik: "bekliyor", radar: "bekliyor" });
  assert.equal(S.D.say.textContent, "0/4 tamam"); assert.equal(S.D.cubuk.getAttribute("max"), "4"); assert.equal(S.D.cubuk.getAttribute("value"), "0");
  assert.deepEqual(S.birincil(), [S.D.satir.ses.git], "tek amber: ilk eksik adım");
  assert.ok(S.D.satir.ses.git.classList.contains("btn") && S.D.satir.ses.git.classList.contains("btn-ana"));
  for (const ad of ["bag", "icerik", "radar"]) assert.equal(S.D.satir[ad].git.classList.contains("btn"), false, "bekleyen adım düğme değil: satırın tamamı bağlantı");
  assert.ok(S.D.yeniBtn.classList.contains("btn-cizgi") && !S.D.yeniBtn.classList.contains("btn-ana"));
  for (const k of ["taslak", "bag", "radar"]) assert.equal(S.D.kart[k].hasAttribute("data-gb-bos"), true, k + " boş: Başlarken görünürken çizilmez");
  assert.equal(S.D.izgara.hasAttribute("data-gb-hazir"), true, "üç kart birlikte açılır");
  assert.equal(S.ipucu(), "1"); assert.equal(S.acik(), true);
  /* gbux5 inceleme: bağlantısı görünen satırda ad yalnız bağlantının adı olarak okunur (çift okuma yok); tamamlanan satırda ad + "Tamam" */
  for (const ad of ["ses", "bag", "icerik", "radar"]) assert.equal(S.D.satir[ad].ad.getAttribute("aria-hidden"), "true", ad);
  const A2 = kur({ kok: YER, ses: SES_VAR }); A2.ctx.genelYukle(); await A2.coz(); assert.equal(A2.D.satir.ses.ad.hasAttribute("aria-hidden"), false);
  /* EN: ilerleme metni sözlükten */
  const E = kur({ kok: YER, dil: "en" }); E.ctx.genelYukle(); await E.coz();
  assert.equal(E.D.say.textContent, "0 of 4 done");
});

test("gbux5 adım durumları: marka sesi (smc-ses.js kuralı), bağlantı (bağlı ya da yetkisi düşmüş), ilk içerik (taslak ya da bu ay kullanım), rakip (firma > 0)", async () => {
  const A = kur({ kok: YER, ses: SES_VAR }); A.ctx.genelYukle(); await A.coz();
  assert.deepEqual(A.durum(), { ses: "tamam", bag: "sira", icerik: "bekliyor", radar: "bekliyor" }); assert.equal(A.D.say.textContent, "1/4 tamam");
  assert.deepEqual(A.birincil(), [A.D.satir.bag.git]);
  /* boş ses kaydı (alanların hepsi boş) kurulmuş sayılmaz */
  const B = kur({ kok: YER, ses: { _s: 200, voice: { sector: "", tones: [], samples: [], banned: [] } } }); B.ctx.genelYukle(); await B.coz();
  assert.equal(B.durum().ses, "sira");
  /* yetkisi düşmüş hesap bağlı sayılır; bu ay kullanım > 0 ilk içerik sayılır (taslak 0) */
  const C = kur({ kok: YER, bag: { linkedin: { s: "yenile" }, instagram: { s: "yok" } } }); C.ctx.genelYukle(); await C.coz();
  C.hak(DEMO_KUL, "3", "Deneme: 3/4 kaldı");
  assert.deepEqual(C.durum(), { ses: "sira", bag: "tamam", icerik: "tamam", radar: "bekliyor" }); assert.equal(C.D.say.textContent, "2/4 tamam");
  /* taslak > 0 ve firma > 0 */
  const T = kur({ kok: YER, taslak: [{ id: 1, konu: "A", p: "linkedin", tarih: "2026-12-24 10:00:00" }], radar: RADAR_DOLU }); T.ctx.genelYukle(); await T.coz();
  assert.deepEqual(T.durum(), { ses: "sira", bag: "bekliyor", icerik: "tamam", radar: "tamam" });
  assert.equal(T.D.kart.taslak.hasAttribute("data-gb-bos"), false); assert.equal(T.D.kart.radar.hasAttribute("data-gb-bos"), false);
});

test("gbux5 tek amber: Sıradaki adım şeridi varken şerit birincil; ilk eksik adım btn-cizgi; şerit kalkınca adım birincil olur", async () => {
  const S = kur({ kok: YER, bag: { linkedin: { s: "yenile" }, instagram: { s: "yok" } } }); S.ctx.genelYukle(); await S.coz();
  S.hak(DEMO, "4", "Deneme: 4/4 kaldı");
  const serit = S.$("#gb-adim a[data-birincil]"); assert.ok(serit, "yetki şeridi");
  assert.deepEqual(S.birincil(), [serit], "tek birincil şeritte");
  const a = S.D.satir.ses.git; assert.ok(a.classList.contains("btn-cizgi") && !a.classList.contains("btn-ana"));
  assert.ok(S.D.yeniBtn.classList.contains("btn-cizgi"));
});

test("gbux5 YENİ-Z: taslak 0, marka sesi ve bağlantı tamam olan eski kullanıcıda liste görünmez (ipucu '0'); boş kartlar kendi kompakt boş durumunu gösterir", async () => {
  const S = kur({ ses: SES_VAR, bag: BAG_VAR, gbn: "2,2" }); S.ctx.genelYukle(); await S.coz(); S.hak({ plan: "pro", left: 60, month: { linkedin_blog: { used: 0, limit: 60 } } }, "2", "Bu ay 60/60 kaldı");
  assert.equal(S.acik(), false); assert.equal(S.ipucu(), "0");
  assert.deepEqual(S.birincil(), [S.D.yeniBtn], "başlık düğmesi tek birincil");
  /* boş taslak: çerçevesiz ck-durum (iç gri kutu .bos yok), neden + ne olur, eylemsiz; Y6: Tümünü gör gizli */
  const tb = S.$("#gb-taslak .gb-bos"); assert.ok(tb && tb.classList.contains("ck-durum") && !tb.classList.contains("bos"));
  assert.equal(S.$(".ck-durum__baslik", tb).textContent, "Henüz taslak yok.");
  assert.equal(S.$(".ck-durum__metin", tb).textContent, "Stüdyo’da ürettiğin taslaklar burada görünür, 3 gün saklanır.");
  assert.equal(S.$(".ck-durum__eylem", tb), null);
  assert.equal(S.D.kart.taslak.bag.hidden, true, "Y6");
  /* boş radar: neden + ne olur + tek ikincil (btn-cizgi) */
  const rb = S.$("#gb-radar .gb-bos");
  assert.equal(S.$(".ck-durum__metin", rb).textContent, "Firma ekleyince rakiplerinin yeni içerikleri burada görünür.");
  const fe = S.$(".ck-durum__eylem a", rb); assert.ok(fe && fe.classList.contains("btn-cizgi") && !fe.hasAttribute("data-birincil")); assert.equal(fe.textContent, "Firma ekle");
  /* taslak gelince Tümünü gör geri gelir */
  const T = kur({ ses: SES_VAR, bag: BAG_VAR, taslak: [{ id: 1, konu: "A", p: "linkedin" }] }); T.ctx.genelYukle(); await T.coz();
  assert.equal(T.D.kart.taslak.bag.hidden, false);
  /* EN metinleri sözlükte */
  for (const k of ["Stüdyo’da ürettiğin taslaklar burada görünür, 3 gün saklanır.", "Firma ekleyince rakiplerinin yeni içerikleri burada görünür.", "{n}/{t} tamam"]) assert.ok(EN[k], "EN: " + k);
});

test("gbux5 kayma yok: yer ayrılmamışsa (ipucusuz) liste bu açılışta çizilmez, ipucu '1' yazılır; yer ayrılmışken gerek kalmadıysa bu açılış 'Tamam'larla kalır", async () => {
  const S = kur(); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.acik(), false, "geç gelen liste ızgarayı ve kartları itmez"); assert.equal(S.ipucu(), "1", "sonraki açılışta ilk boyamada yerinde");
  assert.deepEqual(S.birincil(), [S.D.yeniBtn]);
  const T = kur({ kok: YER, ses: SES_VAR, bag: BAG_VAR }); T.ctx.genelYukle(); await T.coz();
  assert.equal(T.acik(), true); assert.equal(T.ipucu(), "0", "sonraki açılışta yok");
  assert.deepEqual(T.durum(), { ses: "tamam", bag: "tamam", icerik: "sira", radar: "bekliyor" });
  assert.deepEqual(T.birincil(), [T.D.satir.icerik.git]);
});

test("gbux5 4/4: bayrak yazılır; liste bu açılışta tamamlanmış hâliyle kalır ve başlık düğmesi birincili geri alır", async () => {
  const S = kur({ kok: YER, ses: SES_VAR, bag: BAG_VAR, taslak: [{ id: 1, konu: "A", p: "linkedin" }], radar: RADAR_DOLU }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.depoV["smc-gb-basla"], "1", "yalnız bayrak");
  assert.deepEqual(S.durum(), { ses: "tamam", bag: "tamam", icerik: "tamam", radar: "tamam" }); assert.equal(S.D.say.textContent, "4/4 tamam");
  assert.deepEqual(S.birincil(), [S.D.yeniBtn]); assert.ok(S.D.yeniBtn.classList.contains("btn-ana"));
  /* gbux5 inceleme: 4/4 → #gb-basla[data-gb-tam]: giriş cümlesi dolu biçime döner (CSS) */
  assert.equal(S.D.basla.hasAttribute("data-gb-tam"), true);
  for (const k of ['html[data-gb-basla="1"] body[data-sayfa="genel"]:has(#gb-basla[data-gb-tam]) .gb-giris-bos{display:none}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"]:has(#gb-basla[data-gb-tam]) .gb-giris-dolu{display:inline}']) assert.ok(SH.includes(k), k);
  const Y = kur({ kok: YER, ses: SES_VAR }); Y.ctx.genelYukle(); await Y.coz(); assert.equal(Y.D.basla.hasAttribute("data-gb-tam"), false);
  /* bayrak varken (sonraki açılış) yer ayrılmış olsa da kapanır */
  const B = kur({ kok: YER, bayrak: "1" }); B.ctx.genelYukle(); await B.coz();
  assert.equal(B.acik(), false); assert.equal(B.ipucu(), "0");
});

test("gbux5 Gizle: bayrak '1', liste kapanır, ipucu '0'; odak sayfanın birincil eylemine geçer; boş kartlar geri gelir (kök özniteliği yok)", async () => {
  const S = kur({ kok: YER }); S.ctx.genelYukle(); await S.coz();
  S.D.gizle.focus(); S.D.gizle.tikla();
  assert.equal(S.depoV["smc-gb-basla"], "1"); assert.equal(S.acik(), false); assert.equal(S.ipucu(), "0");
  assert.equal(S.D.odak, S.D.yeniBtn, "odak BODY'ye düşmez"); assert.deepEqual(S.birincil(), [S.D.yeniBtn]);
  /* gbux5 inceleme: kit geri al toast'u (eylemli, kendiliğinden kapanmaz); Geri al bayrağı siler, listeyi açar, odak Gizle'ye */
  assert.equal(S.tostlar.length, 1); const ts = S.tostlar[0];
  assert.equal(ts.metin, "Başlarken listesi gizlendi."); assert.equal(ts.eylem, "Geri al"); assert.equal(ts.tur, "bilgi"); assert.equal(ts.sure, undefined);
  assert.equal(ts.odakGeri, S.D.yeniBtn); assert.ok(EN["Başlarken listesi gizlendi."]);
  ts.eylemFn();
  assert.equal(S.depoV["smc-gb-basla"], undefined); assert.equal(S.acik(), true); assert.equal(S.ipucu(), "1");
  assert.equal(S.D.odak, S.D.gizle); assert.deepEqual(S.birincil(), [S.D.satir.ses.git], "tek amber yine ilk eksik adımda");
  /* şerit varken odak şeridin düğmesine */
  const T = kur({ kok: YER, bag: { linkedin: { s: "yenile" }, instagram: { s: "yok" } } }); T.ctx.genelYukle(); await T.coz(); T.hak(DEMO, "4", "Deneme: 4/4 kaldı");
  T.D.gizle.focus(); T.D.gizle.tikla(); assert.equal(T.D.odak, T.$("#gb-adim a[data-birincil]"));
});

test("gbux5 deneme bitti (Y5): liste çizilmez (yer ayrılmışsa kapanır), ipucu '0'; boş radar kartında 'Firma ekle' yok; plan sınırı 0 iken de yok ve rakip adımı yok", async () => {
  const S = kur({ kok: YER, kullanici: { trial_ended: true } }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.acik(), false); assert.equal(S.ipucu(), "0");
  assert.equal(S.$("#gb-radar .gb-bos .ck-durum__eylem"), null, "radar yazma kapalı");
  /* /auth/me bilmese de hak yanıtı trial_ended → kapanır */
  const H = kur({ kok: YER }); H.ctx.genelYukle(); await H.coz(); assert.equal(H.acik(), true);
  H.hak(BITTI, "0", "Deneme bitti"); assert.equal(H.acik(), false);
  /* plan firma sınırı 0: adım yok (0/3), boş kartta eylem yok */
  const P = kur({ kok: YER, radar: { _s: 200, ok: true, limits: { max: 0, used: 0 }, ozet: { firma: 0, yeni7: 0, firmalar: [] } } }); P.ctx.genelYukle(); await P.coz();
  assert.deepEqual(P.durum(), { ses: "sira", bag: "bekliyor", icerik: "bekliyor" }); assert.equal(P.D.say.textContent, "0/3 tamam");
  assert.equal(P.$("#gb-radar .gb-bos .ck-durum__eylem"), null);
  /* radar bölümü yok (404): kart gizli, adım yok */
  const R = kur({ kok: YER, radar: { _s: 404, error: "not_found" } }); R.ctx.genelYukle(); await R.coz();
  assert.equal(R.D.satir.radar.hidden, true); assert.equal(R.D.say.textContent, "0/3 tamam");
});

test("gbux5 bilinmeyen: ses ucu hata verirse 'yok' sayılmaz (bağlantı varsa liste gerekmez); bağlantı yoksa liste sürer; 401 oturumu bitirir", async () => {
  const S = kur({ kok: YER, ses: { _s: 500, error: "server" }, bag: BAG_VAR }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.ipucu(), "0");
  const T = kur({ kok: YER, ses: { _s: 500, error: "server" } }); T.ctx.genelYukle(); await T.coz();
  assert.equal(T.ipucu(), "1");
  /* gbux5 inceleme: bilinmeyen satır nötr (rozet ve birincil yok); birincil sonraki eksik adımda — marka sesi olan kullanıcı yeniden kurmaya itilmez */
  assert.deepEqual(T.durum(), { ses: "bekliyor", bag: "sira", icerik: "bekliyor", radar: "bekliyor" }); assert.equal(T.D.say.textContent, "0/4 tamam");
  assert.deepEqual(T.birincil(), [T.D.satir.bag.git]); assert.equal(T.D.satir.ses.git.classList.contains("btn"), false);
  /* bağlantı ucu hata: bağlantı satırı da nötr */
  const B = kur({ kok: YER, ses: SES_VAR }); B.ctx.baglarGetir = () => Promise.resolve({ _s: 500, error: "server" }); B.ctx.genelYukle(); await B.coz();
  assert.deepEqual(B.durum(), { ses: "tamam", bag: "bekliyor", icerik: "sira", radar: "bekliyor" });
  const O = kur({ kok: YER, ses: { _s: 401, error: "auth" } }); O.ctx.genelYukle(); await O.coz(); assert.equal(O.ctx.oturum, true);
});

test("gbux5 sahip: hesap değişince smc-gb-basla bayrağı da silinir (paylaşılan cihaz); aynı sahipte kalır", () => {
  const S = kur({ gbn: "2,2,,,,42,0", bayrak: "1", sahip: "42" });
  S.ctx.gbNYaz(0, 3); assert.equal(S.depoV["smc-gb-basla"], "1");
  S.ctx.SAHIP_ID = "7"; S.ctx.gbNYaz(0, 1); assert.equal(S.depoV["smc-gb-basla"], undefined); assert.equal(S.depoV["smc-gb-n"], "1,,,,,7");
  /* yedinci alan yazılır, sondaki boşlar yazılmaz */
  S.ctx.gbNYaz(6, "1"); assert.equal(S.depoV["smc-gb-n"], "1,,,,,7,1"); S.ctx.gbNYaz(6, ""); assert.equal(S.depoV["smc-gb-n"], "1,,,,,7");
});

test("gbux5 kaynak: hak-cip.js / Viral / kilitliMi / fiyat metnine dokunulmaz; yalnız var olan GET /app/voice; hak metni yazılmaz", () => {
  const Z = kes("/* gbux5 (24.12): İlk kullanım", "/* Faz 13/14: GET /app/radar?ozet=1");
  assert.doesNotMatch(Z, /viral|kilitliMi|Planları gör|fiyat|hak-cip|PUT|POST/i);
  assert.equal((Z.match(/istek\('/g) || []).length, 1); assert.match(Z, /istek\('\/app\/voice','GET'\)/);
  assert.doesNotMatch(Z, /innerHTML|style\./);
  assert.match(HESAP, /function genelYukle\(\)\{\n  GB_DURUM=\{\};GB_BS=\{b0:[^\n]*\n[^\n]*\n  ekran\('ana'\);gbTaslakYukle\(\);gbBagYukle\(\);radarKart\(\);gbSesYukle\(\);/);
});
