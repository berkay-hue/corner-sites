// node --test src/smc-genel-gbux6.test.mjs — gbux6 Genel bakış yerleşimi ve görsel gürültü (gbux/YOL.md §1 gbux6). Ağ yok.
// 1) HTML: iki sütun + sağ yığın (.gb-yigin: Bağlı hesaplar üstte, Rakip Radarı altta; dar ekranda sıra aynı); kart başlığı bağlantıları
//    nötr btn-metin (.gb-git); şerit kabı ve iskelet betiği başlık bloğunun içinde; kapalı ekranı ck-durum ailesinde (h1 "Genel bakış",
//    ust-etiket yok, nötr ikon, var olan metin, ikincil "Yeniden dene", var olan "Stüdyo’yu aç") — TR + EN; ?v.
// 2) CSS: align-items:start + yığın; radar tam satır/--olcu geçersiz; amber ve alt çizgi yok (başlık bağlantısı, taslak/firma başlığı, Bağla,
//    Diğer araçlar); satırın tamamı tıklanır; sağ kenar hizası; başlık alt boşluğu --s2; şerit geniş alanda başlık satırının sağında (CLS).
// 3) smc-hesap.js (gerçek fonksiyonlar vm'de): başlık bağlantısı seçicisi; data-gb-alt yalnız bu açılışta biten deneme geçişinde;
//    kapalı "Yeniden dene" sayfayı yeniler (meşgulken ikinci tık yok).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css"), SC = oku("assets/studyo.css");
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i > 0 && j > i, bas); return HESAP.slice(i, j); };
const GENEL = kes("function kartBitir(k)", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const KOD = kes("var SON_HATA=null", "function hataSun(");
const BOLUM = kes("function bolumYok(j)", "\n");
const EN = vm.runInNewContext("(" + HESAP.match(/var EN=(\{[\s\S]*?\});\n/)[1] + ")");
const SAYFA = { tr: { p: "genel-bakis.html", y: "Yükleniyor…", yeni: "Yeni içerik oluştur", git: [["/hesap/gecmis", "Tümünü gör"], ["/hesap/baglantilar", "Yönet"], ["/rakip-radari", "Radara git"]],
    bas: "Genel bakış", kb: "Şu an ulaşılamıyor. Biraz sonra yeniden dene.", km: "Giriş, kayıt ve bağlantılar şu an kapalı. Açıldığında bu sayfa çalışacak; bu arada Stüdyo’yu kullanabilirsin.",
    ac: ["/", "Stüdyo’yu aç"], tekrar: "Yeniden dene" },
  en: { p: "en/overview.html", y: "Loading…", yeni: "Create new content", git: [["/en/hesap/history", "View all"], ["/en/hesap/connections", "Manage"], ["/en/competitor-radar", "Open radar"]],
    bas: "Overview", kb: "Unavailable right now. Please try again shortly.", km: "Sign-in, registration and connections are closed right now. This page will work once they open; meanwhile you can use Studio.",
    ac: ["/en/", "Open Studio"], tekrar: "Try again" } };
const bolum = (h, ad) => { const m = h.match(new RegExp(`<section data-ekran="${ad}"[\\s\\S]*?\\n  </section>`)); assert.ok(m, ad + " bölümü yok"); return m[0]; };

/* ---------- 1) HTML ---------- */
for (const [dil, S] of Object.entries(SAYFA)) {
  test(`gbux6 HTML ${dil}: iki sütun + sağ yığın, nötr başlık bağlantıları, şerit başlık bloğunda; ?v`, () => {
    const h = oku(S.p), a = bolum(h, "ana");
    /* şerit kabı başlık bloğunun son çocuğu; iskelet betiği hemen önünde (eşzamanlı) */
    assert.ok(a.includes(`<span>${S.yeni}</span></a>\n        <script src="/assets/gb-iskelet.js?v=f7"></script>\n        <div class="gb-adim" id="gb-adim" role="status"></div>\n      </div>\n      <p class="ck-gizli" id="gb-durum" role="status">${S.y}</p>`));
    /* ızgara: solda taslak kartı, sağda yığın (hesaplar, radar) — kaynak sırası dar ekrandaki sırayla aynı */
    const z = a.slice(a.indexOf('<div class="ck-izgara ck-izgara--2 gb-izgara">'));
    const iT = z.indexOf('aria-labelledby="gb-h-taslak"'), iY = z.indexOf('<div class="gb-yigin">'), iB = z.indexOf('aria-labelledby="gb-h-bag"'), iR = z.indexOf('id="gb-radar"');
    assert.ok(iT > 0 && iT < iY && iY < iB && iB < iR, "taslak < yığın(hesaplar < radar)");
    assert.equal((a.match(/class="gb-yigin"/g) || []).length, 1);
    assert.match(z, /<div class="gb-yigin">\n          <section class="ck-kart gb-kart" aria-labelledby="gb-h-bag">[\s\S]*?\n          <section class="ck-kart gb-kart gb-radar" [^>]*>[\s\S]*?\n          <\/section>\n        <\/div>\n      <\/div>/);
    /* başlık bağlantıları: nötr btn-metin; eski a.bag başlıkta yok; amber/data-birincil yok */
    const git = [...a.matchAll(/<a class="btn btn-metin btn-kucuk gb-git" href="([^"]+)">([^<]+)<\/a>/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(git, S.git);
    assert.doesNotMatch(a, /<div class="ck-kart__bas">[^\n]*class="bag"/);
    assert.equal((a.match(/data-birincil/g) || []).length, 1, "tek birincil başlık düğmesi");
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f30">'));
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f49" defer></script>'));
    assert.doesNotMatch(h, /smc-hesap\.css\?v=f28|smc-hesap\.js\?v=f47/);
  });

  test(`gbux6 HTML ${dil}: kapalı ekranı ck-durum ailesinde — başlık bloğu, nötr ikon, var olan metin, birincil Stüdyo + ikincil Yeniden dene`, () => {
    const k = bolum(oku(S.p), "kapali");
    assert.ok(k.startsWith(`<section data-ekran="kapali" aria-labelledby="h-kapali" hidden>\n    <div class="kol">\n      <div class="ekran-bas"><h2>${S.bas}</h2></div>\n      <div class="sheet ck-durum">\n        <span class="ck-durum__ikon" aria-hidden="true"><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">`));
    assert.ok(k.includes(`<h2 class="ck-durum__baslik" id="h-kapali" tabindex="-1">${S.kb}</h2>\n        <p class="ck-durum__metin">${S.km}</p>`));
    assert.ok(k.includes(`<div class="ck-durum__eylem">\n          <a class="btn btn-ana" href="${S.ac[0]}">${S.ac[1]}</a>\n          <button type="button" class="btn btn-cizgi" id="kapali-tekrar">${S.tekrar}</button>\n        </div>`));
    assert.doesNotMatch(k, /ust-etiket|hata acilis|style=|data-birincil|ck-durum--hata/);
    assert.equal((k.match(/<h2/g) || []).length, 2, "durumH1 başlık bloğundaki h2'yi h1 yapar; durum başlığı h2 kalır");
  });
}

/* ---------- 2) CSS ---------- */
test("gbux6 CSS 1: kartlar içerik boyunda; sağ yığın; radar tam satır değil ve --olcu ile daralmaz; Başlarken kipinde yığın subgrid", () => {
  for (const k of ['body[data-sayfa="genel"] .gb-izgara{align-items:start}',
    'body[data-sayfa="genel"] .gb-yigin{display:flex;flex-direction:column;gap:var(--ck-s16);min-width:0}',
    'body[data-sayfa="genel"] .gb-radar .gb-liste{max-inline-size:none}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-izgara:has(>.gb-kart[data-gb-bos])>.gb-yigin{grid-column:1/-1;display:grid;grid-template-columns:subgrid;align-items:start;gap:var(--ck-s16)}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-yigin:not(:has(.gb-kart:not([data-gb-bos]):not([hidden]))){display:none}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-izgara:not(:has(.gb-kart:not([data-gb-bos]):not([hidden]))){display:none}',
    /* inceleme: yığında tek kart görünüyorsa tam satır (sağ yarı boş kalmaz), radar listesi --olcu ile daralır */
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-izgara:has(>.gb-kart[data-gb-bos])>.gb-yigin:not(:has(>.gb-kart:not([data-gb-bos]):not([hidden])~.gb-kart:not([data-gb-bos]):not([hidden])))>.gb-kart{grid-column:1/-1}',
    'html[data-gb-basla="1"] body[data-sayfa="genel"] .gb-izgara:has(>.gb-kart[data-gb-bos])>.gb-yigin:not(:has(>.gb-kart:not([data-gb-bos]):not([hidden])~.gb-kart:not([data-gb-bos]):not([hidden])))>.gb-radar .gb-liste{max-inline-size:var(--olcu)}']) assert.ok(SH.includes(k), k);
  /* studyo.css (kabuk) değişmedi: tam satır kuralı yalnız doğrudan çocuğa bakar, yığındaki radar eşleşmez */
  assert.ok(SC.includes(".gb-izgara>.gb-radar{"), "studyo.css .gb-izgara>.gb-radar doğrudan çocuk seçicisi");
});

test("gbux6 CSS 2: amber ve alt çizgi yok — başlık bağlantısı nötr + ›, taslak/firma başlığı --ink, satırın tamamı tıklanır; Bağla ve Diğer araçlar nötr", () => {
  for (const k of ['body[data-sayfa="genel"] .gb-kart>.ck-kart__bas>.gb-git{--gb-git-y:calc((var(--ck-lh-16) - var(--kontrol-k)) / 2);flex:none;gap:var(--s1);min-height:var(--kontrol-k);margin-block:var(--gb-git-y);margin-inline-end:calc(0px - var(--s2));color:var(--ink2);font:var(--t-13-o)}',
    'body[data-sayfa="genel"] .gb-kart>.ck-kart__bas>.gb-git:hover{color:var(--ink);text-decoration:none}',
    'body[data-sayfa="genel"] .gb-kart>.ck-kart__bas>.gb-git::after,body[data-sayfa="genel"] #gb-bag .gb-alt>a.bag::after{content:"›";content:"›" / "";font:var(--t-14-o)}',
    'body[data-sayfa="genel"] .gb-kart .gb-satir:has(>.gb-konu){position:relative}',
    'body[data-sayfa="genel"] .gb-kart .gb-konu{color:var(--ink);text-decoration:none}',
    'body[data-sayfa="genel"] .gb-kart .gb-konu::after{content:"";position:absolute;inset:0 calc(0px - var(--s2));border-radius:var(--ck-r-sm)}',
    'body[data-sayfa="genel"] .gb-kart .gb-konu:focus-visible::after{outline:var(--odak-kalin) solid var(--focus);outline-offset:calc(0px - var(--odak-kalin))}',
    '  body[data-sayfa="genel"] .gb-kart .gb-satir:has(>.gb-konu):hover{background:var(--yuzey-hover);box-shadow:calc(0px - var(--s2)) 0 0 var(--yuzey-hover),var(--s2) 0 0 var(--yuzey-hover)}',
    'body[data-sayfa="genel"] .gb-diger>.bag{color:var(--ink2);text-decoration:none}',
    '@media (forced-colors:active){body[data-sayfa="genel"] .gb-kart .gb-konu,body[data-sayfa="genel"] .gb-diger>.bag,body[data-sayfa="genel"] #gb-bag .gb-alt>a.bag,body[data-sayfa="genel"] .gb-kart>.ck-kart__bas>.gb-git{color:LinkText}}'])
    assert.ok(SH.includes(k), k);
  /* gbux6 bloğunda amber/accent rengi yok */
  const blok = SH.slice(SH.indexOf("/* ===== gbux6"), SH.indexOf("@container gb-kol"));
  const kurallar = blok.split("\n").filter((x) => x.includes("{") && !x.trim().startsWith("/*"));
  assert.ok(kurallar.length > 10);
  for (const x of kurallar) {
    assert.doesNotMatch(x, /--accent|--eylem|--amber|#ffb71b/i, x);
    if (/text-decoration:underline/.test(x)) assert.match(x, /\.gb-diger>\.bag:hover\{/, "alt çizgi yalnız Diğer araçlar işaretçi durumunda: " + x);
  }
});

test("gbux6 CSS 3: sağ kenar hizası (Bağla flex-end, btn-metin iç boşluğu kadar dışa) ve başlık alt boşluğu --s2; Y6 başlık satırı", () => {
  for (const k of ['body[data-sayfa="genel"] #gb-bag .gb-alt>a.bag{justify-content:flex-end;gap:var(--s1);min-height:var(--kontrol-k);margin-inline-end:calc(0px - var(--s2));padding:0 var(--s2);border-radius:var(--r-dugme);color:var(--ink2);font:var(--t-13-o);text-decoration:none}',
    'body[data-sayfa="genel"] #gb-bag .gb-satir{min-height:calc(var(--dokunma) + 2 * var(--s1))}',
    'body[data-sayfa="genel"] .gb-kart>.ck-kart__govde{padding-top:var(--s2)}',
    'body[data-sayfa="genel"] .gb-kart>.ck-kart__govde[aria-busy="true"]{gap:calc(var(--s2) + 1px);padding-block:calc(var(--s2) + var(--s1)) calc(var(--ck-s16) + var(--s1))}',
    'body[data-sayfa="genel"] .gb-kart>.ck-kart__bas>.ck-kart__baslik{display:flex;align-items:center;min-height:var(--ck-lh-16)}'])
    assert.ok(SH.includes(k), k);
});

test("gbux6 CSS EK: şerit geniş alanda başlık satırının sağında (yer baştan ayrılı, kayma yok); dar alanda başlığın altında tam genişlik; geçişte data-gb-alt", () => {
  for (const k of ['body[data-sayfa="genel"] .kol.gb{container:gb-kol/inline-size}',
    'body[data-sayfa="genel"] #gb-adim{grid-column:1/-1;justify-self:stretch;margin-top:calc(var(--s4) - var(--s0))}',
    'html:not([data-gb-adim]) body[data-sayfa="genel"] #gb-adim:empty{position:absolute}',
    '@container gb-kol (min-width:56rem){\n  body[data-sayfa="genel"] [data-ekran="ana"] .ekran-bas{grid-template-columns:minmax(0,1fr) minmax(0,30rem) auto;min-height:calc(var(--kontrol) + 2 * var(--s2) + 2px)}',
    '  body[data-sayfa="genel"] .st-icerik [data-ekran="ana"] .ekran-bas>.gb-yeni{grid-column:3}',
    '  body[data-sayfa="genel"] #gb-adim:not([data-gb-alt]){grid-column:2;grid-row:1/span 2;align-self:center;justify-self:end;max-width:100%;margin-top:0}',
    '  body[data-sayfa="genel"] #gb-adim:empty{position:absolute}',
    '  body[data-sayfa="genel"] #gb-adim:not([data-gb-alt]) .ck-uyari__baslik{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'])
    assert.ok(SH.includes(k), k);
  /* eski kardeş seçicili boşluk kuralları kalktı (şerit artık Başlarken/Oluştur'un kardeşi değil) */
  assert.doesNotMatch(SH, /#gb-adim:not\(:empty\)(~|\+)/);
  /* tüm #gb-adim kuralları Genel bakış kapsamında */
  for (const sat of SH.split("\n").filter((s) => s.includes("#gb-adim") && s.includes("{") && !s.trim().startsWith("/*"))) assert.match(sat, /body\[data-sayfa="genel"\] #gb-adim/, sat);
});

/* ---------- 3) smc-hesap.js ---------- */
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
  D.adim = bas.appendChild(yeni("div", "gb-adim")); D.adim.setAttribute("id", "gb-adim");
  D.durum = ana.appendChild(yeni("p", "ck-gizli")); D.durum.setAttribute("id", "gb-durum");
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
  D.yigin = D.izgara.appendChild(yeni("div", "gb-yigin"));
  for (const [id, h, ad] of [["gb-taslak", "gb-h-taslak", "taslak"], ["gb-bag", "gb-h-bag", "bag"], ["gb-radar", "gb-radar-b", "radar"]]) {
    const kart = (ad === "taslak" ? D.izgara : D.yigin).appendChild(yeni("section", "ck-kart gb-kart")); D.kart[ad] = kart;
    const kb2 = kart.appendChild(yeni("div", "ck-kart__bas")); const hh = kb2.appendChild(yeni("h2", "ck-kart__baslik")); hh.setAttribute("id", h); kart.bag = kb2.appendChild(yeni("a", "btn btn-metin btn-kucuk gb-git"));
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
    yol: (k) => "/" + k, studyoHref: () => "", padAd: () => "Video", tarih: () => "21 Aralık 2026", kalanGun: () => "Silinmesine 2 gün",
    kotaAl: (cb) => hakCb.push(cb),
    bosMu: (b) => b.getAttribute("aria-busy") === "true", mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    ekran: () => {}, oturumBitti: () => { ctx.oturum = true; }, hataGoster: () => {}, depo: () => depoL, SON_HATA: null,
    ornekListe: () => [], ornekBag: () => {}, radarOrnek: () => ({}),
    taslakGetir: () => sozVer({ _s: 200, drafts: taslak }).then((j) => { ctx.liste = j.drafts || []; return j; }),
    baglarGetir: () => sozVer({ _s: 200 }).then((j) => { ctx.bag = { ...bag }; return j; }),
    istek: (yol) => { istekler.push(yol); return sozVer(yol === "/app/voice" ? ses : yol === "/app/radar?ozet=1" ? radar : { _s: 404 }); },
  };
  vm.runInNewContext(BOLUM + "\n" + KOD + "\n" + GENEL + "\nthis.genelYukle=genelYukle;this.gbNYaz=gbNYaz;this.gbAdimCiz=gbAdimCiz;", ctx);
  const coz = async () => { while (bekleyen.length) { const b = bekleyen; bekleyen = []; b.forEach((f) => f()); await new Promise((r) => setTimeout(r, 5)); } };
  const hak = (r, veri, ust) => { D.hapYaz(veri, ust); hakCb.splice(0).forEach((f) => f(r)); };
  const durum = () => Object.fromEntries(Object.entries(D.satir).filter(([, li]) => !li.hidden && li.getAttribute("data-durum")).map(([ad, li]) => [ad, li.getAttribute("data-durum")]));
  const birincil = () => { const l = []; const gez = (e) => { if (e.hasAttribute && e.hasAttribute("data-birincil")) l.push(e); e.cocuk.forEach(gez); }; gez(D.govde); return l; };
  const acik = () => kok.getAttribute("data-gb-basla") === "1";
  const ipucu = () => (depoV["smc-gb-n"] || "").split(",")[6] || "";
  return { ctx, D, $, coz, hak, durum, birincil, acik, ipucu, depoV, kok, istekler, tostlar, sure3: () => sayac3.splice(0).forEach((f) => f()) };
}

const OK_TASLAK = [{ id: 11, konu: "Yıl sonu", p: "linkedin", tarih: "a" }];

test("gbux6 JS: başlık bağlantısı seçicisi (.ck-kart__bas a) — taslak yoksa 'Tümünü gör' gizli, varsa görünür", async () => {
  assert.ok(GENEL.includes("gk.querySelector('.ck-kart__bas a')"));
  assert.doesNotMatch(GENEL, /ck-kart__bas a\.bag/);
  const B = kur({ taslak: [], bag: BAG_VAR, ses: SES_VAR, radar: RADAR_DOLU }); B.ctx.genelYukle(); await B.coz();
  assert.equal(B.D.kart.taslak.bag.hidden, true, "boş: gizli");
  const D = kur({ taslak: OK_TASLAK, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_DOLU }); D.ctx.genelYukle(); await D.coz();
  assert.equal(D.D.kart.taslak.bag.hidden, false, "dolu: görünür");
});

test("gbux6 JS: data-gb-alt yalnız deneme bu açılışta bittiğinde (Oluştur ilk boyamada görünüyordu); ilk boyamada biliniyorsa ya da başka şeritte yok; şerit kalkınca silinir", async () => {
  /* deneme bu açılışta bitti: Oluştur görünür, kökte data-gb-olustur yok → şerit başlığın altında */
  const A = kur({ taslak: OK_TASLAK, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_DOLU }); A.ctx.genelYukle(); await A.coz();
  A.hak(BITTI, "0", "Deneme bitti");
  assert.ok(A.$("#gb-adim .ck-uyari"), "şerit çizildi");
  /* inceleme: geniş alanda başlık tek satırda kısalabilir — tam metin title'da (metin satırındaki gibi) */
  const bs = A.$("#gb-adim .ck-uyari__baslik"); assert.ok(bs); assert.equal(bs.getAttribute("title"), bs.textContent);
  assert.equal(A.D.adim.hasAttribute("data-gb-alt"), true);
  /* ilk boyamada biliniyordu (ipucu: Oluştur kapalı) → şerit başlık satırının sağında */
  const B = kur({ kok: { "data-gb-olustur": "0" }, taslak: OK_TASLAK, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_DOLU }); B.D.olustur.hidden = true; B.ctx.genelYukle(); await B.coz();
  B.hak(BITTI, "0", "Deneme bitti");
  assert.ok(B.$("#gb-adim .ck-uyari")); assert.equal(B.D.adim.hasAttribute("data-gb-alt"), false);
  /* süren plan, hak bitmedi: şerit yok, öznitelik yok */
  const C = kur({ taslak: OK_TASLAK, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_DOLU }); C.ctx.genelYukle(); await C.coz();
  C.hak({ plan: "pro", left: 56, month: { linkedin_blog: { used: 4, limit: 60 } } }, "2", "Bu ay 56/60 kaldı");
  assert.equal(C.$("#gb-adim .ck-uyari"), null); assert.equal(C.D.adim.hasAttribute("data-gb-alt"), false);
  /* ay hakkı doldu (deneme değil): şerit var, Oluştur kalır → başlık satırının sağında */
  const M = kur({ taslak: OK_TASLAK, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_DOLU }); M.ctx.genelYukle(); await M.coz();
  M.hak({ plan: "basic", left: 0, month: { linkedin_blog: { used: 8, limit: 8 } } }, "0", "Bu ay 0/8 kaldı");
  assert.ok(M.$("#gb-adim .ck-uyari")); assert.equal(M.D.adim.hasAttribute("data-gb-alt"), false);
  /* şerit kalkarsa öznitelik de kalkar */
  A.D.adim.setAttribute("data-gb-alt", ""); A.ctx.gbAdimCiz(null);
  assert.equal(A.D.adim.hasAttribute("data-gb-alt"), false);
});

test("gbux6 JS: kapalı ekranı 'Yeniden dene' sayfayı yeniler; meşgulken ikinci tık yok; düğme yoksa hata vermez", () => {
  const FN = HESAP.slice(HESAP.indexOf("function hataTekrarKur(){"), HESAP.indexOf("\n", HESAP.indexOf("location.reload()})}}", HESAP.indexOf("function hataTekrarKur(){"))));
  assert.ok(FN.includes("$('#kapali-tekrar')"), "kapalı düğmesi bağlanır");
  const yap = (var_) => {
    const ozn = {}, olay = {}; let yenile = 0;
    const btn = { setAttribute(k, v) { ozn[k] = String(v); }, getAttribute(k) { return ozn[k] ?? null; }, removeAttribute(k) { delete ozn[k]; }, addEventListener(t, f) { olay[t] = f; } };
    const ctx = { $: (s) => (var_ && s === "#kapali-tekrar" ? btn : null), bosMu: (b) => b.getAttribute("aria-busy") === "true",
      mesgul: (b, m) => { b.setAttribute("aria-busy", "true"); b.setAttribute("data-m", m); return () => b.removeAttribute("aria-busy"); },
      TEKRAR: null, location: { reload: () => { yenile++; } } };
    vm.runInNewContext(FN + ";hataTekrarKur();", ctx);
    return { ozn, olay, yenile: () => yenile };
  };
  const S = yap(true);
  assert.equal(S.ozn["data-odak-yenile"], "", "yenilemeden sonra odak düğmeye döner (var olan kalıp)");
  S.olay.click(); assert.equal(S.yenile(), 1); assert.equal(S.ozn["data-m"], "Deneniyor…");
  S.olay.click(); assert.equal(S.yenile(), 1, "meşgulken ikinci tık yok");
  assert.doesNotThrow(() => yap(false));
});

test("gbux6 kaynak: hak-cip.js, Viral bayrağı, kilitliMi, fiyat/ödeme metni ve kabuk dosyaları bu fazda değişmez", () => {
  const blok = SH.slice(SH.indexOf("/* ===== gbux6"), SH.indexOf("@container gb-kol"));
  assert.doesNotMatch(blok, /viral|kilitli|fiyat|odeme|hak-cip/i);
  assert.doesNotMatch(GENEL.slice(GENEL.indexOf("/* gbux6"), GENEL.indexOf("/* gbux6") + 600), /viral|kilitliMi|fiyat/i);
});
