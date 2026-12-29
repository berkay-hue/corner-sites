// node --test src/smc-genel-gbux4.test.mjs — gbux4 Genel bakış "Oluştur" ızgarası (gbux/YOL.md §1 gbux4). Ağ yok.
// 1) HTML: #gb-adim ile kartlar arasında section.gb-olustur#olustur (h2 "Oluştur" = ray grup adı); ul > li > a.gb-arac, ray sırası, ray adları,
//    ray yolları ve raydaki SVG'nin aynısı (aria-hidden); K2 açıklama satırları (yalnız geniş ekranda); "Diğer araçlar:" satırı raydaki üç araç.
//    Amber / data-birincil / satır içi stil yok. EN yolları ve adları raydakiyle (palet-veri YEDEK tablosu) birebir.
// 2) CSS: yalnız body[data-sayfa="genel"] kapsamı; ≥ 1100 px açıklamalı tek satır, 561–1099 px sabit 3 sütun + açıklama gizli 56 px kutu,
//    ≤ 560 px iki sütun, ≤ 359 px Diğer araçlar iki sütun; bilinmeyen AI Video / Editör kutusunun yeri görünmez ayrılır (data-gb-bek);
//    kök ipuçları (data-gb-av / data-gb-ed / data-gb-olustur).
// 3) gb-iskelet.js: sessionStorage bayrakları + smc-gb-n 4. ve 5. alan → kök ipuçları; 4. alan "0" ya da geçmiş deneme bitiş anı; 4./5. alan
//    yalnız 6. alan (sahip) smc-yerel-sahip ile aynıysa.
// 4) smc-hesap.js (gerçek fonksiyonlar vm'de): bayrak/kilit dürüstlüğü (sessionStorage → smc:aivideo / smc:editor olayları; kilitli Editör
//    "Pro" rozeti + " · Pro’da var"), deneme bittiyse ızgara gizli (şeritle aynı anda), boş kartta "İlk içeriğini oluştur" yok; ızgara ya da
//    kutu kapanınca odak BODY'ye düşmez; /auth/me deneme ipucunu tazeler.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css"), HC = oku("assets/hak-cip.js"), GI = oku("assets/gb-iskelet.js"), PV = oku("assets/palet-veri.js");
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i > 0 && j > i, bas); return HESAP.slice(i, j); };
const GENEL = kes("function kartBitir(k)", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const KOD = kes("var SON_HATA=null", "function hataSun(");
const BOLUM = kes("function bolumYok(j)", "\n");
const GBN = kes("var GB_N='smc-gb-n';", "/* gbux1 inceleme: kod satırı");

const SAYFA = {
  tr: { p: "genel-bakis.html", bas: "Oluştur", diger: "Diğer araçlar:", pro: " · Pro’da var",
    araclar: [["/", "LinkedIn gönderisi", "Konudan hazır gönderi"], ["/video", "Kısa video", "Reels ve Shorts için dikey video"],
      ["/ai-video", "AI Video", "Brifini yaz, sahneli video al"], ["/editor", "Editör", "Videonu kes, yazı ve ses ekle"],
      ["/gorsel", "Görsel ve karusel", "Tek görsel ya da kaydırmalı karusel"], ["/blog", "Blog yazısı", "Uzun yazı, başlık ve bölümlerle"]],
    ek: [["/instagram-aciklama-uretici", "Instagram açıklaması"], ["/reels-kanca-uretici", "Reels kancası"], ["/seo-analizi", "SEO analizi"]] },
  en: { p: "en/overview.html", bas: "Create", diger: "More tools:", pro: " · Available on Pro",
    araclar: [["/en/", "LinkedIn post", "From topic to ready post"], ["/en/video", "Short video", "Vertical video for Reels and Shorts"],
      ["/en/ai-video", "AI Video", "Write a brief, get a video with scenes"], ["/en/editor", "Editor", "Trim, add text and audio"],
      ["/en/visual", "Images &amp; carousels", "Single image or swipe carousel"], ["/en/blog", "Blog post", "Long-form post with headings"]],
    ek: [["/en/instagram-caption-generator", "Instagram caption"], ["/en/reels-hook-generator", "Reels hook"], ["/en/seo-analysis", "SEO analysis"]] },
};
const izgara = (h) => { const m = h.match(/<section class="gb-olustur" id="olustur" aria-labelledby="gb-h-olustur">[\s\S]*?\n      <\/section>/); assert.ok(m, "ızgara yok"); return m[0]; };
/* raydaki "Oluştur" grubu: [yol, ad, svg] sırasıyla (Diğer araçlar içindekiler ayrı) */
const ray = (h) => { const g = h.match(/<div class="st-grup" data-grup="olustur"[\s\S]*?<\/details><\/div>/)[0], ic = g.indexOf('<div class="st-diger-ic">');
  const al = (s) => [...s.matchAll(/<a class="st-link" href="([^"]+)"[^>]*aria-label="([^"]+)"><(svg class="ikon"[\s\S]*?<\/svg>)/g)].map((m) => [m[1], m[2], m[3]]);
  return { ana: al(g.slice(0, ic)), diger: al(g.slice(ic)) }; };

/* ---------- 1) HTML ---------- */
for (const [dil, S] of Object.entries(SAYFA)) {
  test(`gbux4 HTML ${dil}: ızgara şeritle kartlar arasında; ray sırası, adları, yolları ve ikonları birebir; K2 açıklamaları; Diğer araçlar satırı`, () => {
    const h = oku(S.p), z = izgara(h), R = ray(h);
    assert.ok(h.includes('<div class="gb-adim" id="gb-adim" role="status"></div>\n      </div>\n      <p class="ck-gizli" id="gb-durum" role="status">' + (dil === "tr" ? "Yükleniyor…" : "Loading…") + '</p>\n      <section class="ck-kart gb-basla" id="gb-basla"'), "şeridin (gbux6: başlık bloğunda) hemen altında Başlarken (gbux5)");
    assert.ok(h.includes('          </ol>\n        </div>\n      </section>\n      <section class="gb-olustur" id="olustur" aria-labelledby="gb-h-olustur">'), "ızgara Başlarken'in hemen altında");
    assert.ok(h.includes('      </section>\n      <div class="ck-izgara ck-izgara--2 gb-izgara">'), "kartlardan önce");
    assert.ok(z.includes(`<h2 class="ck-kart__baslik" id="gb-h-olustur">${S.bas}</h2>`));
    assert.ok(h.includes(`<p class="st-grup-ad" id="ray-g-olustur">${S.bas}</p>`), "başlık raydaki grup adıyla aynı");
    const li = [...z.matchAll(/<li([^>]*)><a class="gb-arac" aria-describedby="gb-not-([a-z]+)" href="([^"]+)">(<svg class="ikon"[\s\S]*?<\/svg>)<span class="gb-arac-ad">([\s\S]*?)<\/span> <span class="gb-arac-not" id="gb-not-([a-z]+)" aria-hidden="true">([^<]+)<\/span><\/a><\/li>/g)]
      .map((m) => { assert.equal(m[2], m[6], "aria-describedby kendi açıklamasına"); return [m[0], m[1], m[3], m[4], m[5], m[7], m[2]]; });
    assert.equal(li.length, 6, "altı araç kutusu");
    /* gbux4 inceleme: açıklama adın parçası değil (aria-hidden), aria-describedby ile bağlı: "LinkedIn gönderisi Konudan…" bitişik okunmaz */
    assert.deepEqual(li.map((m) => m[6]), ["li", "video", "av", "ed", "gorsel", "blog"]);
    assert.deepEqual(li.map((m) => [m[2], m[4].replace(/<span[\s\S]*$/, ""), m[5]]), S.araclar, "ray sırası + adlar + K2 açıklamaları");
    assert.deepEqual(li.map((m) => [m[2], m[4].replace(/<span[\s\S]*$/, "")]), R.ana.map((r) => [r[0], r[1]]), "raydakiyle birebir");
    li.forEach((m, i) => { assert.equal(m[3], "<" + R.ana[i][2], "aynı SVG: " + m[2]); assert.match(m[3], /aria-hidden="true" focusable="false"/); });
    /* bayrak/kilit: AI Video ve Editör kutusu durum bilinene kadar yer tutar (data-gb-bek), öteki kutularda öznitelik yok */
    assert.deepEqual(li.map((m) => m[1]), ["", "", " data-aivideo data-gb-bek", " data-editor data-gb-bek", "", ""]);
    assert.equal(li[3][4], `${S.araclar[3][1]}<span class="ck-gizli" data-gb-pro hidden>${S.pro}</span> <span class="ck-rozet ck-rozet--bilgi" data-gb-pro aria-hidden="true" hidden>Pro</span>`);
    /* Diğer araçlar: raydaki üç araç, düz .bag bağlantıları (44 px; ayraç yok) */
    assert.ok(z.includes(`<div class="gb-diger"><span class="gb-diger-ad">${S.diger}</span>` + S.ek.map(([y, a]) => `<a class="bag" href="${y}">${a}</a>`).join("") + "</div>"));
    assert.deepEqual(S.ek, R.diger.map((r) => [r[0], r[1]]), "Diğer araçlar raydakiyle aynı");
    /* tek amber başlıkta (ya da şeritte): ızgarada birincil/dolgu yok; satır içi stil yok; Viral Pro ayrı kutu değil, Kütüphane yok */
    /* gbux12: başlık satırında yalnız "Tüm araçlar" (btn-metin, amber değil) — ızgaranın kendisinde düğme yok */
    const zb = z.match(/<div class="gb-olustur-bas">[\s\S]*?<\/div>\n/)[0];
    assert.deepEqual(zb.match(/class="btn[^"]*"/g), ['class="btn btn-metin btn-kucuk gb-tum"']);
    assert.doesNotMatch(z.replace(zb, ""), /data-birincil|btn-ana|btn|style=|role=|viral|kutuphane|library/i);
    assert.ok(h.includes('<script src="/assets/gb-iskelet.js?v=f9"></script>'));
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f75">'));
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f116" defer></script>'));
  });
}

test("gbux4 HTML: EN adları ve yolları palet-veri YEDEK tablosuyla, Pro eki hak-cip.js'teki dizeyle aynı; TR/EN kutu sayısı farkı 0", () => {
  for (const [y, a] of [...SAYFA.en.araclar, ...SAYFA.en.ek]) assert.ok(PV.includes(`'${a.replace("&amp;", "&")}','${y}'`), "palet-veri EN: " + a);
  for (const [y, a] of [...SAYFA.tr.araclar, ...SAYFA.tr.ek]) assert.ok(PV.includes(`'${a}','${y}'`), "palet-veri TR: " + a);
  assert.ok(HC.includes("T(' · Pro’da var',' · Available on Pro')"), "yeni dize yok: hak-cip.js proRozet eki");
  assert.equal(izgara(oku(SAYFA.tr.p)).split("<li").length, izgara(oku(SAYFA.en.p)).split("<li").length);
});

/* ---------- 2) CSS ---------- */
test("gbux4 CSS: ızgara kuralları yalnız Genel bakış kapsamında; amber yok; < 1100 açıklama gizli 56 px, 561–1099 üç sütun, ≤ 560 iki sütun; yer ayırma ve kök ipuçları", () => {
  for (const k of [
    'body[data-sayfa="genel"] .gb-olustur{display:grid;gap:var(--s3)}',
    'html[data-gb-olustur="0"] body[data-sayfa="genel"] .gb-olustur{display:none}',
    'body[data-sayfa="genel"] .gb-araclar{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:var(--s3);margin:0;padding:0;list-style:none}',
    'body[data-sayfa="genel"] .gb-araclar>li[data-gb-bek]{visibility:hidden}',
    'html[data-gb-av="1"] body[data-sayfa="genel"] .gb-araclar>li[data-aivideo][data-gb-bek],',
    'html:is([data-gb-ed="1"],[data-gb-ed="k"]) body[data-sayfa="genel"] .gb-araclar>li[data-editor][data-gb-bek]{visibility:visible}',
    'html[data-gb-av="0"] body[data-sayfa="genel"] .gb-araclar>li[data-aivideo][data-gb-bek],',
    'html[data-gb-ed="0"] body[data-sayfa="genel"] .gb-araclar>li[data-editor][data-gb-bek]{display:none}',
    'border:1px solid var(--line);border-radius:var(--ck-r-md);background:var(--surface);color:var(--ink);text-decoration:none;',
    'body[data-sayfa="genel"] .gb-arac-not{display:-webkit-box;min-height:calc(2 * var(--ck-lh-12));',
    'body[data-sayfa="genel"] .gb-arac:focus-visible{outline:var(--odak-kalin) solid var(--focus);outline-offset:var(--s0)}',
    '@media (hover:hover) and (pointer:fine){body[data-sayfa="genel"] .gb-arac:hover{border-color:var(--cizgi-guclu);background:var(--yuzey-hover)}}',
    '  body[data-sayfa="genel"] .gb-arac{grid-template-columns:auto minmax(0,1fr);align-items:center;align-content:center;gap:var(--s2);min-height:var(--s9);padding:var(--s2) var(--s3)}',
    '  body[data-sayfa="genel"] .gb-arac-not{display:none}',
    '  body[data-sayfa="genel"] .gb-araclar{grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s2)}',
    '  body[data-sayfa="genel"] .gb-diger>.gb-diger-ad{flex-basis:100%;margin-inline-end:0}',
    '@media (min-width:561px) and (max-width:1099px){body[data-sayfa="genel"] .gb-araclar{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '@media (max-width:359px){\n  body[data-sayfa="genel"] .gb-diger{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 var(--s3)}\n  body[data-sayfa="genel"] .gb-diger>.gb-diger-ad{grid-column:1/-1}\n}',
    '@media (forced-colors:active){body[data-sayfa="genel"] .gb-arac{border-color:CanvasText}}',
  ]) assert.ok(SH.includes(k), k);
  assert.match(SH, /@media \(max-width:1099px\)\{\n  body\[data-sayfa="genel"\] \.gb-arac\{grid-template-columns:auto/);
  assert.doesNotMatch(SH, /gb-arac-yer|@media \(max-width:860px\)\{\n  body\[data-sayfa="genel"\] \.gb-arac\{/, "eski eşik ve iskelet yer tutucu yok");
  const satirlar = SH.split("\n").filter((x) => /gb-(olustur|araclar|arac|diger)\b/.test(x) && x.includes("{") && !x.trim().startsWith("/*"));
  assert.ok(satirlar.length >= 15);
  for (const s of satirlar) { assert.match(s, /body\[data-sayfa="genel"\] [#.]gb-/, s); assert.doesNotMatch(s, /accent|amber|--ck-brand|#[0-9a-f]{3,6}\b|rgb\(/i, "amber/renk yok: " + s); }
  assert.doesNotMatch(SH, /\.gb-arac[^{]*\{[^}]*text-decoration:underline/, "kutuda alt çizgi yok");
});

/* ---------- 3) gb-iskelet.js ---------- */
test("gbux4 gb-iskelet.js: sessionStorage bayrakları → data-gb-av / data-gb-ed; smc-gb-n 5. alan kapalı ipucu (sessionStorage önce); 4. alan '0' ya da geçmiş bitiş anı → data-gb-olustur; 4./5. alan yalnız aynı sahipte", () => {
  const calis = (n, ss = {}, sahip = "42") => { const oz = {}; const ls = { "smc-gb-n": n, "smc-yerel-sahip": sahip };
    const ctx = { window: { localStorage: { getItem: (k) => ls[k] ?? null } , sessionStorage: { getItem: (k) => ss[k] ?? null } },
    document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; } }, querySelector: () => null }, String, parseInt, isNaN, Math };
    vm.runInNewContext(GI, ctx); return oz; };
  assert.deepEqual(calis("3,2", { "smc-aivideo": "1", "smc-editor": "k" }), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-av": "1", "data-gb-ed": "k" });
  assert.deepEqual(calis("3,2", { "smc-editor": "1" }), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-ed": "1" }, "ipucu yok: AI Video bilinmiyor (kökte öznitelik yok)");
  assert.deepEqual(calis("3,2,,,ae,42"), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-av": "0", "data-gb-ed": "0" }, "son açılışta kapalı görülmüştü");
  assert.deepEqual(calis("3,2,,,ae,42", { "smc-aivideo": "1" }), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-av": "1", "data-gb-ed": "0" }, "oturumdaki taze bayrak önce");
  assert.deepEqual(calis("3,2,1,0,,42"), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-adim": "1", "data-gb-olustur": "0" });
  assert.deepEqual(calis("3,2,,x,,42", { "smc-editor": "0" }), { "data-gb-t": "3", "data-gb-b": "2" }, "yalnız bilinen değerler");
  /* gbux4 inceleme: deneme bitiş anı (ms) geçtiyse ilk boyamada gizli; gelecekteyse dokunulmaz */
  assert.deepEqual(calis(`3,2,,${Date.now() - 864e5},,42`), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-olustur": "0" }, "deneme cihazdan uzaktayken bitti");
  assert.deepEqual(calis(`3,2,,${Date.now() + 864e5},,42`), { "data-gb-t": "3", "data-gb-b": "2" }, "deneme sürüyor, Genel bakış daha önce açılmış (gbux5 inceleme: Başlarken yeri yalnız ilk açılışta)");
  assert.deepEqual(calis(`,,,${Date.now() + 864e5},,42`), { "data-gb-basla": "1" }, "deneme sürüyor, Genel bakış ilk kez (gbux5: yeni hesap ipucu → Başlarken yeri)");
  /* paylaşılan cihaz: sahip yoksa ya da başka hesabınsa 4. ve 5. alan yok sayılır (1–3. alan gbux1/gbux2 kuralıyla kalır) */
  assert.deepEqual(calis("3,2,1,0,ae,7"), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-adim": "1" }, "başka hesabın ipucu");
  assert.deepEqual(calis("3,2,,0,ae"), { "data-gb-t": "3", "data-gb-b": "2" }, "sahipsiz ipucu");
  assert.deepEqual(calis("3,2,,0,ae,42", {}, null), { "data-gb-t": "3", "data-gb-b": "2" }, "çıkışta sahip etiketi silinmiş");
  /* localStorage atarsa sessionStorage ipuçları yine yazılır */
  const oz = {}; vm.runInNewContext(GI, { window: { get localStorage() { throw new Error("yok"); }, sessionStorage: { getItem: (k) => (k === "smc-aivideo" ? "1" : null) } },
    document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; } }, querySelector: () => null }, String, parseInt, isNaN, Math });
  assert.deepEqual(oz, { "data-gb-av": "1" });
});

test("gbux4 gbNYaz: dört/beş alan, sondaki boşlar yazılmaz; gbux1/gbux2 biçimi korunur; altıncı alan sahip, sahip değişince eski alanlar silinir", () => {
  const d = {}; const ctx = { ORNEK: false, SAHIP_ID: null, depo: () => ({ getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }) };
  vm.runInNewContext(GBN, ctx);
  const yaz = (i, n) => { vm.runInContext(`gbNYaz(${i},${JSON.stringify(n)})`, ctx); return d["smc-gb-n"]; };
  assert.equal(yaz(0, 2), "2,"); assert.equal(yaz(1, 3), "2,3"); assert.equal(yaz(3, "0"), "2,3,,0"); assert.equal(yaz(4, "ae"), "2,3,,0,ae");
  assert.equal(yaz(3, ""), "2,3,,,ae"); assert.equal(yaz(4, ""), "2,3"); assert.equal(yaz(2, 1), "2,3,1"); assert.equal(yaz(2, ""), "2,3");
  ctx.SAHIP_ID = "42"; assert.equal(yaz(3, "0"), "2,3,,0,,42", "sahip yazılır; sahipsiz eski alanlar bu hesabındır (gbux2'den kalma)");
  ctx.SAHIP_ID = "7,x"; assert.equal(yaz(4, "a"), ",,,,a,7x", "başka hesap: eski alanlar silinir; sahip yalnız [\\w-]");
  ctx.SAHIP_ID = null; assert.equal(yaz(0, 4), "4,,,,a,7x", "sahip bilinmiyorsa eski sahip kalır");
});

test("gbux4 inceleme gbDenemeSon / gbDenemeKullanici: deneme sürüyorsa bitiş anı, bittiyse '0'; plan alanı yoksa (giriş yanıtı) dokunulmaz", () => {
  const d = {}; const ctx = { ORNEK: false, SAHIP_ID: "42", depo: () => ({ getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }) };
  vm.runInNewContext(GBN, ctx);
  const son = "2027-01-05T10:00:00.000Z", ms = String(Date.parse(son));
  assert.equal(vm.runInContext(`gbDenemeSon(${JSON.stringify({ plan: "demo", trial_ends_at: son, trial_ended: false })})`, ctx), ms);
  assert.equal(vm.runInContext(`gbDenemeSon(${JSON.stringify({ plan: "demo", trial_ends_at: son, trial_ended: true })})`, ctx), "");
  assert.equal(vm.runInContext(`gbDenemeSon(${JSON.stringify({ plan: "pro", trial_ends_at: son })})`, ctx), "");
  assert.equal(vm.runInContext("gbDenemeSon(null)", ctx), "");
  const kul = (u) => { vm.runInContext(`gbDenemeKullanici(${JSON.stringify(u)})`, ctx); return d["smc-gb-n"]; };
  assert.equal(kul({ id: 42, plan: "demo", trial_ends_at: son, trial_ended: false }), `,,,${ms},,42`);
  assert.equal(kul({ id: 42, name: "x" }), `,,,${ms},,42`, "giriş yanıtında plan yok: ipucu korunur");
  assert.equal(kul({ id: 42, plan: "demo", trial_ends_at: son, trial_ended: true }), ",,,0,,42");
  assert.equal(kul({ id: 42, plan: "pro" }), ",,,,,42", "ödeme sonrası '0' kalkar");
  /* sahipBak her oturum yanıtında çağırır */
  assert.match(HESAP, /function sahipBak\(u\)\{if\(!u\|\|u\.id==null\)return;var id=String\(u\.id\);SAHIP_ID=id;gbDenemeKullanici\(u\);/);
});

/* ---------- 4) smc-hesap.js: gerçek fonksiyonlar vm'de ---------- */
function sahteDom() {
  const D = {};
  const yeni = (tag, cls) => {
    const e = { tagName: tag.toUpperCase(), cocuk: [], parentNode: null, ozn: {}, _metin: "", olay: {},
      get hidden() { return "hidden" in this.ozn; }, set hidden(v) { if (v) this.ozn.hidden = ""; else delete this.ozn.hidden; },
      classList: { s: new Set((cls || "").split(" ").filter(Boolean)), contains(c) { return this.s.has(c); }, add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); },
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
      contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; },
      focus() { D.odak = this; } };
    return e;
  };
  /* seçici: etiket + #id / .sınıf / [öznitelik] parçaları, boşlukla soy; ">" çocuk */
  const basit = (e, s) => { const m = s.match(/^([a-z0-9]*)((?:[#.][\w-]+|\[[\w-]+\])*)$/i); if (!m) throw new Error("seçici: " + s);
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    for (const p of m[2].match(/[#.][\w-]+|\[[\w-]+\]/g) || []) if (p[0] === "#" ? e.id !== p.slice(1) : p[0] === "." ? !e.classList.contains(p.slice(1)) : !(p.slice(1, -1) in e.ozn)) return false;
    return true; };
  const uy = (e, sec) => { const p = sec.trim().replace(/\s*>\s*/g, " > ").split(/\s+/); if (!basit(e, p.pop())) return false;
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
  /* statik ızgara: altı kutu; AI Video ve Editör data-gb-bek; Editör adında [data-gb-pro] gizli ek + rozet */
  D.olustur = ana.appendChild(yeni("section", "gb-olustur")); D.olustur.setAttribute("id", "olustur");
  const ul = D.olustur.appendChild(yeni("ul", "gb-araclar"));
  D.li = {};
  for (const ad of ["li", "video", "av", "ed", "gorsel", "blog"]) { const l = ul.appendChild(yeni("li")); D.li[ad] = l; const a = l.appendChild(yeni("a", "gb-arac")); const s = a.appendChild(yeni("span", "gb-arac-ad"));
    if (ad === "av") { l.setAttribute("data-aivideo", ""); l.setAttribute("data-gb-bek", ""); }
    if (ad === "ed") { l.setAttribute("data-editor", ""); l.setAttribute("data-gb-bek", ""); D.proEk = s.appendChild(yeni("span", "ck-gizli")); D.proRozet = s.appendChild(yeni("span", "ck-rozet ck-rozet--bilgi"));
      for (const x of [D.proEk, D.proRozet]) { x.setAttribute("data-gb-pro", ""); x.hidden = true; } } }
  for (const [id, h] of [["gb-taslak", "gb-h-taslak"], ["gb-bag", "gb-h-bag"], ["gb-radar", "gb-radar-b"]]) {
    const kart = ana.appendChild(yeni("section", "ck-kart gb-kart"));
    const kb = kart.appendChild(yeni("div", "ck-kart__bas")); const hh = kb.appendChild(yeni("h2", "ck-kart__baslik")); hh.setAttribute("id", h); kb.appendChild(yeni("a", "bag"));
    const g = kart.appendChild(yeni("div", "ck-kart__govde")); g.setAttribute("id", id); g.setAttribute("aria-busy", "true");
  }
  D.hapYaz = (veri, ust) => { D.hak.setAttribute("data-hak", veri); D.hakYazi.textContent = ust;
    Object.defineProperty(D.hakYazi, "firstChild", { configurable: true, get: () => ({ nodeType: 3, nodeValue: ust }) }); };
  return { D, yeni, $: (sec, k) => bul(sec, k), $$: (sec, k) => bulHepsi(sec, k) };
}
const ROZET = { bagli: ["rozet rozet-ok", "Bağlı"], yok: ["rozet rozet-notr", "Bağlı değil"], yenile: ["rozet rozet-uyari", "Yetki yenilenmeli"], hazir: ["rozet rozet-uyari", "Yakında"] };

function kur({ ss = {}, kok: kok0 = {}, gbn = "", yanit, kullanici = {} } = {}) {
  const { D, yeni, $, $$ } = sahteDom();
  const depoV = gbn ? { "smc-gb-n": gbn } : {}, depoL = { getItem: (k) => (k in depoV ? depoV[k] : null), setItem: (k, v) => { depoV[k] = String(v); } };
  const depoS = { getItem: (k) => ss[k] ?? null };
  const kok = { ozn: { ...kok0 }, setAttribute(k, v) { this.ozn[k] = String(v); }, removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; }, getAttribute(k) { return this.ozn[k] ?? null; } };
  const dinle = {};
  const belge = { documentElement: kok, get activeElement() { return D.odak || D.govde; }, addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); } };
  let bekleyen = [], hakCb = [], sayac = [], sayac3 = [];
  const sozVer = (j) => new Promise((ok) => bekleyen.push(() => ok({ ...j })));
  const Y = yanit || { drafts: () => ({ _s: 200, drafts: [] }), connections: () => ({ _s: 200, bag: { linkedin: { s: "bagli" } } }) };
  const ctx = {
    dil: "tr", ORNEK: false, MOCKHOST: false, SAYFA: "genel", KULLANICI: kullanici, SAHIP_ID: null, liste: [], bag: {}, bagP: ["linkedin"], BAGAD: { linkedin: "LinkedIn" },
    ROZET, PIKON: { linkedin: [] }, $, $$, setTimeout, document: belge,
    zaman: (f, ms) => { if (ms === 800) sayac.push(f); else if (ms === 3000) sayac3.push(f); else setTimeout(f, ms); },
    el: (tag, cls, txt, ozn) => { const e = yeni(tag, cls); if (txt != null) e.textContent = txt; for (const k in ozn || {}) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => p[k]) : s), ikonYap: () => yeni("svg", "ikon"),
    yol: (k) => "/" + k, studyoHref: () => "", padAd: () => "Video", tarih: () => "21 Aralık 2026", goreTarih: () => ({ metin: "Bugün 14:20", tam: "24 Aralık 2026 14:20", iso: "2026-12-24T11:20:00.000Z" }),  kalanGun: () => "Silinmesine 2 gün", bugunSilinir: () => false, silinmeBilgi: () => ({ metin: "Silinmesine 2 gün", tam: "27 Aralık 2026 14:20", iso: "2026-12-27T11:20:00.000Z", bugun: false }),
    kotaAl: (cb) => hakCb.push(cb),
    bosMu: (b) => b.getAttribute("aria-busy") === "true", mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    ekran: () => {}, oturumBitti: () => {}, hataGoster: () => {}, depo: (t) => (t === "l" ? depoL : depoS), SON_HATA: null,
    ornekListe: () => [], ornekBag: () => {}, radarOrnek: () => ({}),
    taslakGetir: () => sozVer(Y.drafts()).then((j) => { if (j._s === 200) ctx.liste = j.drafts || []; return j; }),
    baglarGetir: () => sozVer(Y.connections()).then((j) => { if (j._s === 200) ctx.bag = j.bag || {}; return j; }),
    istek: () => sozVer({ _s: 404 }),
  };
  vm.runInNewContext(BOLUM + "\n" + KOD + "\n" + GENEL + "\nthis.genelYukle=genelYukle;this.gbAracKur=gbAracKur;", ctx);
  const coz = async () => { while (bekleyen.length) { const b = bekleyen; bekleyen = []; b.forEach((f) => f()); await new Promise((r) => setTimeout(r, 5)); } };
  const hak = (r, veri, ust) => { D.hapYaz(veri, ust); hakCb.splice(0).forEach((f) => f(r)); };
  const olay = (t, detail) => (dinle[t] || []).forEach((f) => f({ detail }));
  const durum = () => ({ av: D.li.av.hidden ? (D.li.av.hasAttribute("data-gb-bek") ? "?" : "yok") : D.li.av.hasAttribute("data-gb-bek") ? "bek" : "var",
    ed: D.li.ed.hidden ? (D.li.ed.hasAttribute("data-gb-bek") ? "?" : "yok") : D.li.ed.hasAttribute("data-gb-bek") ? "bek" : "var",
    pro: !D.proRozet.hidden && !D.proEk.hidden, proTek: D.proRozet.hidden === D.proEk.hidden });
  return { ctx, D, $, coz, hak, olay, durum, depoV, kok, dinle, sure: () => sayac.splice(0).forEach((f) => f()), sure3: () => sayac3.splice(0).forEach((f) => f()) };
}

test("gbux4 bayrak: ipucu yokken AI Video / Editör yer tutar (data-gb-bek, görünmez); olay açık derse yerinde belirir, kapalı derse yer de kalkar", () => {
  const S = kur(); S.ctx.gbAracKur();
  assert.deepEqual(S.durum(), { av: "bek", ed: "bek", pro: false, proTek: true }, "bilinmiyor: yer ayrılmış, görünmez (CSS visibility:hidden)");
  assert.ok(S.dinle["smc:aivideo"] && S.dinle["smc:editor"], "hak-cip.js olayları dinlenir");
  S.olay("smc:aivideo", { acik: true, kalan: null }); S.olay("smc:editor", { acik: true, kilit: false });
  assert.deepEqual(S.durum(), { av: "var", ed: "var", pro: false, proTek: true });
  S.olay("smc:aivideo", { acik: false }); S.olay("smc:editor", { acik: false, kilit: false });
  assert.deepEqual(S.durum(), { av: "yok", ed: "yok", pro: false, proTek: true }, "bayrak kapalıyken kutu 0");
  assert.equal(S.depoV["smc-gb-n"], ",,,,ae", "kapalı görülen kutu ipucu (smc-gb-n 5. alan)");
  S.olay("smc:aivideo", { acik: true }); assert.equal(S.depoV["smc-gb-n"], ",,,,e");
});

test("gbux4 kilit: Editör kilitliyse kutu görünür, 'Pro' rozeti ve ' · Pro’da var' eki birlikte; kilit kalkınca ikisi de gider", () => {
  const S = kur(); S.ctx.gbAracKur();
  S.olay("smc:editor", { acik: false, kilit: true });
  assert.deepEqual(S.durum(), { av: "bek", ed: "var", pro: true, proTek: true });
  S.olay("smc:editor", { acik: true, kilit: false });
  assert.deepEqual(S.durum(), { av: "bek", ed: "var", pro: false, proTek: true });
  assert.doesNotMatch(S.depoV["smc-gb-n"] || "", /e/, "kilit/açık 'kapalı' ipucu yazmaz (oturum bayrağı hak-cip.js'te)");
});

test("gbux4 ilk durum: sessionStorage (hak-cip.js kuralı) → kutular baştan yerinde; kök '0' ipucu → kapalı; kökteki ipuçları kurulunca kalkar", () => {
  const S = kur({ ss: { "smc-aivideo": "1", "smc-editor": "k" }, kok: { "data-gb-av": "1", "data-gb-ed": "k", "data-gb-t": "3" } }); S.ctx.gbAracKur();
  assert.deepEqual(S.durum(), { av: "var", ed: "var", pro: true, proTek: true });
  assert.deepEqual(S.kok.ozn, { "data-gb-t": "3" }, "data-gb-av / data-gb-ed kalkar; öteki ipuçlarına dokunulmaz");
  const K = kur({ kok: { "data-gb-av": "0", "data-gb-ed": "0" } }); K.ctx.gbAracKur();
  assert.deepEqual(K.durum(), { av: "yok", ed: "yok", pro: false, proTek: true });
  const E = kur({ ss: { "smc-editor": "1", "smc-aivideo": "0" } }); E.ctx.gbAracKur();
  assert.deepEqual(E.durum(), { av: "bek", ed: "var", pro: false, proTek: true }, "yalnız '1' açık sayılır");
});

test("gbux4 hata: olay null getirirse (hak alınamadı) bilinmeyen kutu gizlenir ama kapalı ipucu yazılmaz; bilinen durum değişmez", () => {
  const S = kur({ ss: { "smc-editor": "k" } }); S.ctx.gbAracKur();
  S.olay("smc:aivideo", { acik: null, kalan: null }); S.olay("smc:editor", { acik: null, kilit: false });
  assert.deepEqual(S.durum(), { av: "yok", ed: "var", pro: true, proTek: true });
  assert.equal(S.depoV["smc-gb-n"], undefined);
  /* sonradan gelen kesin yanıt yine uygulanır */
  S.olay("smc:aivideo", { acik: true }); assert.equal(S.durum().av, "var");
});

const DENEME_BITTI = { plan: "demo", left: 0, trial_ended: true, month: { linkedin_blog: { used: 4, limit: 4 } } };
const PRO = { plan: "pro", left: 56, month: { linkedin_blog: { used: 4, limit: 60 } } };

test("gbux4 deneme bitti: hak 0 + trial_ended iken ızgara gizli (gbux7 EK: bu açılışta bittiyse yerinde kalır, ipucuyla sonraki açılışta gizli); ipucu smc-gb-n 4. alan; dönüşte kök ipucu kalkar", async () => {
  const S = kur(); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.D.olustur.hidden, false, "hak bilinmeden ızgara durur (kartlar iki kez kaymaz)");
  S.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(S.D.olustur.hidden, false, "gbux7 EK: ilk boyamada görünen ızgara bu açılışta kalkmaz (kartlar kaymaz)"); assert.ok(S.$("#gb-adim .ck-uyari"), "şerit aynı çizimde");
  assert.equal(S.depoV["smc-gb-n"], "0,1,1,0");
  /* sonraki açılış: ipucu "0" ızgarayı ilk boyamada gizler, hak gelince hidden olur */
  const S2 = kur({ kok: { "data-gb-olustur": "0" }, gbn: "0,1,1,0" }); S2.ctx.genelYukle(); await S2.coz();
  S2.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(S2.D.olustur.hidden, true); assert.equal(S2.kok.hasAttribute("data-gb-olustur"), false);
  /* gbux4 inceleme: ızgara gizliyken de boş kartta düğme yok (Planları gör tek yol şeritte; hakkı olmayan forma götürmez) */
  assert.equal(S.$("#gb-taslak .gb-bos > a"), null); assert.equal(S.$("#gb-taslak .gb-bos .ck-durum__baslik").textContent, "Henüz taslak yok.");
  /* dönüş: ipucu ilk boyamada gizliyor; plan yükseltildiyse hak gelince ızgara geri gelir, kök ipucu kalkar */
  const D2 = kur({ kok: { "data-gb-olustur": "0" }, gbn: "0,1,,0" }); D2.ctx.genelYukle(); await D2.coz();
  D2.hak(PRO, "2", "Bu ay 56/60 kaldı");
  assert.equal(D2.D.olustur.hidden, false); assert.equal(D2.kok.hasAttribute("data-gb-olustur"), false); assert.equal(D2.depoV["smc-gb-n"], "0,1");
});

test("gbux4 deneme bitti kuralı: trial_ended ama hak 0 değilse (ek hak) ızgara görünür; hak alınamazsa 3 sn sonra görünür; günlük sınır ızgarayı gizlemez", async () => {
  const E = kur(); E.ctx.genelYukle(); await E.coz();
  E.hak({ ...DENEME_BITTI, left: 2, month: { linkedin_blog: { used: 4, limit: 4, ek: 2 } } }, "2", "Deneme: 0/4 · +2 ek");
  assert.equal(E.D.olustur.hidden, false);
  const N = kur({ kok: { "data-gb-olustur": "0" } }); N.ctx.genelYukle(); await N.coz(); N.sure();
  assert.equal(N.kok.ozn["data-gb-olustur"], "0", "hak kesin değilken ipucu durur"); N.sure3();
  assert.equal(N.D.olustur.hidden, false); assert.equal(N.kok.hasAttribute("data-gb-olustur"), false, "bayat ipucu kalıcı boşluk bırakmaz");
  const G = kur(); G.ctx.genelYukle(); await G.coz();
  G.hak({ plan: "basic", left: 0, month: { linkedin_blog: { used: 2, limit: 8 } } }, "0", "Bu ay 6/8 kaldı");
  assert.equal(G.D.olustur.hidden, false);
  /* /auth/me tek başına ızgarayı gizlemez (şerit gelmeden kartlar kaymaz) */
  const A = kur({ kullanici: { trial_ended: true } }); A.ctx.genelYukle(); await A.coz();
  assert.equal(A.D.olustur.hidden, false);
});

test("gbux4 HZ-1.2: boş taslak kartında 'İlk içeriğini oluştur' çizilmez (araçlar ızgarada); metin kalır; dize sözlükte de yok", async () => {
  const S = kur(); S.ctx.genelYukle(); await S.coz(); S.hak(PRO, "2", "Bu ay 56/60 kaldı");
  assert.equal(S.$("#gb-taslak .gb-bos .ck-durum__baslik").textContent, "Henüz taslak yok.");
  assert.equal(S.$("#gb-taslak .gb-bos > a"), null);
  assert.equal(S.D.olustur.hidden, false);
  assert.doesNotMatch(HESAP, /t\('İlk içeriğini oluştur'\)|"İlk içeriğini oluştur":|Create your first post/);
});

test("gbux4 inceleme odak (gbux7 EK): deneme bu açılışta bitince ızgara kalktığı için odak ızgaradaki kutuda kalır; şerit odağı çalmaz", async () => {
  const S = kur(); S.ctx.genelYukle(); await S.coz();
  const a = S.$("li a.gb-arac", S.D.olustur); a.focus(); assert.equal(S.D.odak, a);
  S.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(S.D.olustur.hidden, false);
  assert.equal(S.D.odak, a, "odak yerinde");
  const T = kur(); T.ctx.genelYukle(); await T.coz(); T.D.odak = null; T.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(T.D.odak, null);
});

test("gbux4 inceleme odak: odaktaki AI Video / Editör kutusu sonradan kapanırsa odak ızgaranın ilk görünür aracına geçer", () => {
  const S = kur(); S.ctx.gbAracKur();
  S.olay("smc:aivideo", { acik: true }); S.olay("smc:editor", { acik: true, kilit: false });
  const av = S.$("a.gb-arac", S.D.li.av); av.focus();
  S.olay("smc:aivideo", { acik: false });
  assert.equal(S.D.li.av.hidden, true); assert.equal(S.D.odak, S.$("a.gb-arac", S.D.li.li));
  /* odak başka kutudaysa yerinde kalır */
  const ed = S.$("a.gb-arac", S.D.li.ed); ed.focus(); S.olay("smc:aivideo", { acik: true }); S.olay("smc:aivideo", { acik: false });
  assert.equal(S.D.odak, ed);
});

test("gbux4 kaynak: hak-cip.js, Viral bayrağı ve kilitliMi değişmeden; ızgara kodu yalnız olay dinler, hak metni yazmaz", () => {
  const Z = kes("var GB_ARAC=", "function genelYukle(");
  assert.doesNotMatch(Z, /viral|kilitliMi|Planları gör|fiyat/i);
  assert.match(Z, /document\.addEventListener\('smc:aivideo'/); assert.match(Z, /document\.addEventListener\('smc:editor'/);
  assert.ok(HESAP.includes("girisKur();cikisKur();baglarKur();gecmisKur();ayarSekmeKur();modBasla();gbAracKur();"));
  /* hak-cip.js avLink/edLink hâlâ yalnız ray (ızgarayı J günceller) */
  assert.ok(HC.includes("d.querySelectorAll('.st-rail a.st-link[data-aivideo]')"));
  assert.ok(HC.includes("d.querySelectorAll('.st-rail a.st-link[data-editor]')"));
});
