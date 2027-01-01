// node --test src/chatbot-ux-c17.test.mjs — Chatbot UX C17 Oluşturma sonrası adımlar ve Görünüm önizlemesi (cbux YOL §1 C17): yalnız
// dosya okur, ağ/gerçek DOM yok. Her madde bir test: A-10/1 "Botun hazır — iki adım kaldı" kartı (bir kez, Cevaplar'ın üstünde; (1) boş
// yerler yalnız n>0 → C15 süzgeci, (2) "Kodu sitene ekle" → C16 kartı + odak; "Sonra"; localStorage smc-cb-ilk-<id> try içinde; düğmeler
// ikincil); B-6/1 mini önizleme test balonu ve hap sınıflarıyla, ≥1024'te yalnız konum/renk şeridi; B-6/2 renk metin girdisi (RENK_RE,
// yapıştırma, mevcut hata alanı) + 6 hazır renk (aria-pressed, kontrast notu); değişmeyenler; ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
const fonk = (ad) => {
  const m = JS.match(new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const medya = (kosul) => {
  const out = []; let i = 0;
  while ((i = KURAL.indexOf(`@media ${kosul}{`, i)) >= 0) {
    let j = i + `@media ${kosul}{`.length, d = 1; const bas = j;
    while (d && j < KURAL.length) { if (KURAL[j] === "{") d++; else if (KURAL[j] === "}") d--; j++; }
    out.push(KURAL.slice(bas, j - 1)); i = j;
  }
  return out.join("\n");
};
const Tf = (en) => (tr, e) => (en ? e : tr);
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));
const RENK_RE = /^#[0-9a-fA-F]{6}$/;

/* küçük sahte DOM: metni yazılabilir, öznitelik/olay/stil tutar */
function sahteDom() {
  const el = (tag, at, c) => {
    const e = { tag, at: at || {}, c: [], attrs: {}, olay: {}, _t: null, value: (at && at.value) || "", hidden: !!(at && at.hidden), stil: {},
      style: { setProperty(k, v) { e.stil[k] = v; } },
      get textContent() { return this._t != null ? this._t : (this.at.text || "") + this.c.map(x => (x && x.textContent) || "").join(""); },
      set textContent(v) { this._t = v; this.c = []; },
      get children() { return this.c; },
      appendChild(x) { this.c.push(x); return x; },
      setAttribute(a, v) { this.attrs[a] = String(v); }, removeAttribute(a) { delete this.attrs[a]; },
      getAttribute(a) { return a in this.attrs ? this.attrs[a] : this.at[a] != null ? String(this.at[a]) : null; },
      addEventListener(t, fn) { (this.olay[t] = this.olay[t] || []).push(fn); },
      tetik(t, ev) { (this.olay[t] || []).forEach(fn => fn(ev || { preventDefault() {} })); },
      contains() { return false; }, focus() { e.odak = true; } };
    for (const [k, v] of Object.entries(e.at)) if (k !== "text" && k !== "value" && v != null) e.attrs[k] = String(v);
    (c || []).flat().forEach(x => { if (x != null && x !== false) e.c.push(x); });
    return e;
  };
  const h = (tag, at, ...c) => el(tag, at, c);
  const bosalt = (e) => { e.c = []; e._t = null; };
  const ikon = (ad) => el("svg", { ikon: ad }, []);
  const dugme = (cls, metin, fn, o) => { const b = el("button", Object.assign({ class: "btn " + cls }, o || {}), [metin]); b.fn = fn; b.metin = metin; return b; };
  const bul = (e, ok) => { const l = []; const gez = (x) => { if (!x || typeof x !== "object") return; if (ok(x)) l.push(x); (x.c || []).forEach(gez); }; gez(e); return l; };
  let n = 0; const yid = (p) => "cb-" + p + "-" + (++n);
  return { h, bosalt, ikon, dugme, bul, yid };
}

/* ---------- A-10/1 ---------- */
const ADIM = ["adimDurum", "adimListe", "adimKapat", "adimKod", "adimKartKur", "adimKopyaUygun", "adimKopya", "adimKartYaz", "adimTamam", "adimKaldir"];
const ANAHTAR = "wk_ABCDEFGHIJKLMNOPQRSTUVWX";
function kartOrtam({ durum, n = 0, en = false, web = {}, altyapi, pano = true } = {}) {
  const D = sahteDom(), ls = {}, cagri = [], bildirim = [], duyuru = [];
  if (durum != null) ls["smc-cb-ilk-9"] = durum;
  if (altyapi != null) ls["smc-cb-altyapi"] = altyapi;
  const S = { bot: { id: 9 }, tas: { web } }, R = {}, d = { activeElement: null };
  const ctx = { S, R, d, ...D, lsAl: (k) => (k in ls ? ls[k] : null), lsYaz: (k, v) => { ls[k] = v; }, yerSay: () => ctx.n, n,
    f: fF, T: Tf(en), sayi: (x) => String(x), yerGoster: () => cagri.push("yerGoster"), kurGoster: () => cagri.push("kurGoster"),
    KUR_LS: "smc-cb-altyapi", anahtarVar: () => web.anahtar || "", kodSatir: (a) => "<script data-bot=\"" + a + "\"></script>",
    secMetin: () => cagri.push("secMetin"), geriBildir: (m, t) => bildirim.push([m, t]), canliDuyur: (m) => duyuru.push(m),
    navigator: { clipboard: { writeText: (t) => { cagri.push("pano:" + t); return pano ? Promise.resolve() : Promise.reject(new Error("izin")); } } } };
  const ad = Object.keys(ctx);
  const api = new Function(...ad, "var ILK_LS='smc-cb-ilk-';\n" + ADIM.map(fonk).join("\n") +
    "\nreturn {kur:adimKartKur,yaz:adimKartYaz,kod:adimKod,kapat:adimKapat,kopya:adimKopya,uygun:adimKopyaUygun,yerSayAyar:function(x){n=x}};")(...ad.map(k => ctx[k]));
  api.yerSayAyar = (x) => { ctx.n = x; };
  return { api, ls, R, D, cagri, ctx, bildirim, duyuru };
}
const HAZIR_WEB = () => ({ aktif: true, alanlar: ["ornek.com"], anahtar: ANAHTAR });
const adimlar = (R, D) => D.bul(R.adimL, x => x.tag === "button").map(b => b.getAttribute("data-adim"));

test("A-10/1: oluşturunca smc-cb-ilk-<id>='ac' yazılır, sonra editör çizilir; başarıda odak kartın başlığına, toast yalnız kart yoksa", () => {
  const m = JS.match(/var son=function\(b2,sessiz\)\{([\s\S]*?botYukleHazir\(b2\);)\n([^\n]*)\};/);
  assert.ok(m, "son()");
  // inceleme 3: sekme adresten/smc-cb-sekme'den okunur; ikisi de çizimden önce Cevaplar'a çekilir (sekmeSec ile aynı yazım)
  assert.ok(m[1].indexOf("lsYaz('smc-cb-sekme','cevaplar')") >= 0 && m[1].indexOf("lsYaz('smc-cb-sekme','cevaplar')") < m[1].indexOf("botYukleHazir(b2)"));
  assert.match(m[1], /if\(!ORNEK&&window\.history&&history\.replaceState\)\{try\{history\.replaceState\(null,'','#cevaplar'\)\}catch\(e\)\{\}\}\n\s*lsYaz\(ILK_LS/);
  assert.ok(m[1].indexOf("lsYaz(ILK_LS+b2.id,'ac')") >= 0 && m[1].indexOf("lsYaz(ILK_LS+b2.id,'ac')") < m[1].indexOf("botYukleHazir(b2)"), "durum çizimden önce");
  assert.match(m[2], /if\(!sessiz\)\{if\(R\.adimBas&&gorunur\(R\.adimBas\)\)R\.adimBas\.focus\(\);else geriBildir\(T\('Bot hazır\. Önizlemeden hemen deneyebilirsin\.'/);
  assert.equal((JS.match(/lsYaz\(ILK_LS\+[^,]*,'ac'\)/g) || []).length, 1, "'ac' yalnız oluşturmada");
  assert.match(JS, /var ILK_LS='smc-cb-ilk-';/);
  // localStorage yalnız lsAl/lsYaz (try içinde) üzerinden
  for (const a of ADIM) assert.doesNotMatch(fonk(a), /localStorage/, a);
});

test("A-10/1: iki adım — '{n} cevaptaki boş yerleri doldur' (yalnız n>0) + 'Kodu sitene ekle'; başlık adım sayısına göre, TR + EN", () => {
  for (const en of [false, true]) {
    const { api, R, D } = kartOrtam({ durum: "ac", n: 17, en });
    const k = api.kur();
    assert.ok(k, "kart var");
    assert.equal(R.adimBas.textContent, en ? "Your bot is ready — two steps left" : "Botun hazır — iki adım kaldı");
    assert.equal(R.adimBas.getAttribute("tabindex"), "-1", "programla odaklanır");
    assert.equal(R.adimBas.tag, "h2");
    assert.deepEqual(adimlar(R, D), ["doldur", "kod"]);
    const b = D.bul(R.adimL, x => x.tag === "button");
    assert.equal(b[0].metin, en ? "Fill in the blanks in 17 replies" : "17 cevaptaki boş yerleri doldur");
    assert.equal(b[1].metin, en ? "Add the code to your site" : "Kodu sitene ekle");
    for (const x of b) assert.ok(x.getAttribute("aria-describedby"), "açıklama bağlı");
  }
  const tek = kartOrtam({ durum: "ac", n: 1, en: true });
  tek.api.kur();
  assert.equal(D_metin(tek), "Fill in the blanks in 1 reply");
  const yok = kartOrtam({ durum: "ac", n: 0 });
  yok.api.kur();
  assert.deepEqual(adimlar(yok.R, yok.D), ["kod"], "boş yer yoksa 1. adım yok");
  assert.equal(yok.R.adimBas.textContent, "Botun hazır — bir adım kaldı");
});
function D_metin(o) { return o.D.bul(o.R.adimL, x => x.tag === "button")[0].metin; }

test("A-10/1: adım düğmeleri ikincil (btn-cizgi), Sonra metin düğmesi; amber/birincil yok; kart kit ck-uyari--ok", () => {
  const { api, R, D } = kartOrtam({ durum: "ac", n: 3 });
  const k = api.kur();
  assert.equal(k.getAttribute("class"), "ck-uyari ck-uyari--ok cb-ilk");
  assert.equal(k.getAttribute("aria-labelledby"), R.adimBas.getAttribute("id"));
  const dg = D.bul(k, x => x.tag === "button");
  assert.equal(dg.length, 3);
  for (const b of dg) {
    assert.doesNotMatch(b.getAttribute("class"), /btn-ana|ck-btn--birincil/);
    assert.equal(b.getAttribute("data-birincil"), null);
    assert.equal(b.getAttribute("data-ck-birincil"), null);
  }
  assert.deepEqual(dg.slice(0, 2).map(b => b.getAttribute("class")), ["btn btn-cizgi btn-kucuk", "btn btn-cizgi btn-kucuk"]);
  assert.equal(dg[2].getAttribute("class"), "btn btn-metin btn-kucuk cb-ilk-sonra");
  assert.equal(dg[2].metin, "Sonra");
  assert.doesNotMatch(fonk("adimKartKur") + fonk("adimKartYaz"), /data-birincil|btn-ana/);
});

test("A-10/1: düğmeler C15 yerGoster ve C16 kurGoster'u çağırır; Sonra 'kapali' yazar ve kartı kaldırır", () => {
  const { api, R, D, cagri, ls } = kartOrtam({ durum: "ac", n: 2 });
  api.kur();
  const b = D.bul(R.adimL, x => x.tag === "button");
  b[0].fn(); b[1].fn();
  assert.deepEqual(cagri, ["yerGoster", "kurGoster"]);
  const k = R.adimK, sonra = D.bul(k, x => x.tag === "button").pop();
  sonra.fn();
  assert.equal(ls["smc-cb-ilk-9"], "kapali");
  assert.equal(R.adimK, null);
  assert.match(fonk("adimKaldir"), /if\(\(odakla\|\|ic\)&&R\.panel\)R\.panel\.focus\(\{preventScroll:true\}\)/, "odak BODY'ye düşmez");
});

test("A-10/1: bir kez — durum yoksa ya da 'kapali'ysa kart yok; kod adımı bitince 'kod', adım kalmayınca 'kapali' ve kart kalkar", () => {
  for (const v of [null, "kapali", "1", ""]) assert.equal(kartOrtam({ durum: v, n: 5 }).api.kur(), null, String(v));
  // kod kopyalandı, boş yer var → yalnız 1. adım
  const a = kartOrtam({ durum: "ac", n: 2 });
  a.api.kod();
  assert.equal(a.ls["smc-cb-ilk-9"], "kod");
  a.api.kur();
  assert.deepEqual(adimlar(a.R, a.D), ["doldur"]);
  assert.equal(a.R.adimBas.textContent, "Botun hazır — bir adım kaldı");
  // boş yerler doldurulunca (yerIsaretYaz → adimKartYaz) durum kapanır; inceleme 7: kart yazarken kalkmaz, "Adımlar tamam" olur
  const kart = a.R.adimK;
  a.api.yerSayAyar(0);
  a.api.yaz();
  assert.equal(a.R.adimK, kart, "kart yerinde (içerik kaymaz)");
  assert.equal(a.ls["smc-cb-ilk-9"], "kapali");
  assert.equal(a.R.adimBas.textContent, "Adımlar tamam");
  assert.equal(a.R.adimL.c.length, 0);
  assert.equal(a.R.adimL.hidden, true);
  assert.equal(a.R.adimSonra.textContent, "Kapat");
  assert.match(a.R.adimMetin.textContent, /sohbet balonunu kontrol et/);
  assert.deepEqual(a.duyuru, ["Adımlar tamam."], "odak kartta değilse duyurulur");
  a.api.yerSayAyar(2); a.api.yaz();
  assert.equal(a.R.adimBas.textContent, "Adımlar tamam", "tamam durumu geri dönmez");
  // sonraki çizimde kart yok
  assert.equal(a.api.kur(), null);
  // 'kod' durumunda yerler başka yoldan doldurulduysa (sayfa yenilendi) kart hiç çizilmez, durum kapanır
  const y = kartOrtam({ durum: "kod", n: 0 });
  assert.equal(y.api.kur(), null);
  assert.equal(y.ls["smc-cb-ilk-9"], "kapali");
  // boş yer yokken kod kopyalanırsa doğrudan kapanır
  const b = kartOrtam({ durum: "ac", n: 0 });
  b.api.kod();
  assert.equal(b.ls["smc-cb-ilk-9"], "kapali");
  // 'kod' durumunda tekrar kopyalamak durumu değiştirmez
  const c = kartOrtam({ durum: "kod", n: 1 });
  c.api.kod();
  assert.equal(c.ls["smc-cb-ilk-9"], "kod");
});

test("A-10/1: kart Cevaplar'ın en üstünde; boş yer sayısı değişince yenilenir; sekme değişiminde referanslar sıfırlanır", () => {
  const cc = fonk("cevaplarCiz");
  assert.ok(cc.indexOf("var adk=adimKartKur();if(adk)p.appendChild(adk);") >= 0);
  assert.ok(cc.indexOf("adimKartKur()") < cc.indexOf("R.notAi=modNot('ai')"), "en üstte");
  assert.equal((JS.match(/=adimKartKur\(\)/g) || []).length, 1, "yalnız Cevaplar");
  assert.match(fonk("yerIsaretYaz"), /rozetYaz\(R\.niyetDolR,[^\n]*\n\s*adimKartYaz\(\);/);
  assert.match(fonk("sekmeCiz"), /R\.adimK=null;R\.adimBas=null;R\.adimL=null;R\.kurKart=null;/);
  // aynı adım/sayı için liste yeniden yazılmaz (odak korunur)
  assert.match(fonk("adimKartYaz"), /var anah=l\.join\('\|'\)\+'\|'\+n\+'\|'\+kop;if\(k\.anah===anah\)return;/);
});

test("inceleme 2: düz satır kodda (Kod yapıştırarak, web açık, alan adı + anahtar hazır) kod karttan kopyalanır; öteki durumlarda 'Kodu sitene ekle'", () => {
  const o = kartOrtam({ durum: "ac", n: 2, web: HAZIR_WEB() });
  o.api.kur();
  assert.deepEqual(adimlar(o.R, o.D), ["doldur", "kopya", "kod"]);
  const b = o.D.bul(o.R.adimL, x => x.tag === "button");
  assert.equal(b[1].metin, "Kodu kopyala");
  assert.equal(b[1].getAttribute("class"), "btn btn-cizgi btn-kucuk", "ikincil");
  assert.equal(b[1].getAttribute("ik"), "kopya");
  assert.ok(b[1].getAttribute("aria-describedby"));
  assert.equal(b[2].metin, "Kurulum adımları");
  assert.equal(b[2].getAttribute("class"), "btn btn-metin btn-kucuk");
  const sira = o.D.bul(o.R.adimL, x => x.getAttribute && x.getAttribute("class") === "cb-ilk-sira")[0];
  assert.deepEqual(sira.c, [b[1], b[2]]);
  const ip = o.D.bul(o.R.adimL, x => x.getAttribute && x.getAttribute("id") === b[1].getAttribute("aria-describedby"))[0];
  assert.match(ip.textContent, /<\/body> etiketinden hemen önce yapıştır/);
  b[2].fn();
  assert.deepEqual(o.cagri, ["kurGoster"]);
  for (const en of [true]) {
    const e = kartOrtam({ durum: "ac", n: 0, en, web: HAZIR_WEB() }); e.api.kur();
    assert.deepEqual(e.D.bul(e.R.adimL, x => x.tag === "button").map(x => x.metin), ["Copy code", "Setup steps"]);
  }
  // seçili altyapı eklenti/GTM/geliştirici, web kapalı, alan adı ya da anahtar yoksa tek "Kodu sitene ekle"
  const durumlar = [{ altyapi: "wordpress", web: HAZIR_WEB() }, { altyapi: "gtm", web: HAZIR_WEB() }, { altyapi: "gelistirici", web: HAZIR_WEB() },
    { web: { ...HAZIR_WEB(), aktif: false } }, { web: { ...HAZIR_WEB(), alanlar: [] } }, { web: { ...HAZIR_WEB(), anahtar: "wk_kisa" } }, { web: {} }];
  for (const x of durumlar) { const k = kartOrtam({ durum: "ac", n: 0, ...x }); k.api.kur(); assert.deepEqual(adimlar(k.R, k.D), ["kod"], JSON.stringify(x)); }
  const kod = kartOrtam({ durum: "ac", n: 0, altyapi: "kod", web: HAZIR_WEB() }); kod.api.kur();
  assert.deepEqual(adimlar(kod.R, kod.D), ["kopya", "kod"], "kayıtlı seçim 'kod'");
});

test("inceleme 2: karttan kopyalayınca toast + kod adımı biter; pano olmazsa C16 kartına gidip kodu seçer (adım bitmez)", async () => {
  const o = kartOrtam({ durum: "ac", n: 2, web: HAZIR_WEB() });
  o.api.kur();
  const b = o.D.bul(o.R.adimL, x => x.tag === "button")[1];
  b.fn(b);
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(o.cagri, ["pano:<script data-bot=\"" + ANAHTAR + "\"></script>"]);
  assert.equal(o.bildirim.length, 1);
  assert.equal(o.bildirim[0][1], "ok");
  assert.match(o.bildirim[0][0], /^Kod kopyalandı\. Sitendeki her sayfada <\/body> etiketinden hemen önce yapıştır\.$/);
  assert.equal(o.ls["smc-cb-ilk-9"], "kod");
  assert.deepEqual(adimlar(o.R, o.D), ["doldur"], "liste yenilendi");
  assert.equal(o.R.adimBas.textContent, "Botun hazır — bir adım kaldı");
  // boş yer yoksa kopyalayınca kart "Adımlar tamam"
  const t = kartOrtam({ durum: "ac", n: 0, web: HAZIR_WEB() });
  t.api.kur(); const tb = t.D.bul(t.R.adimL, x => x.tag === "button")[0]; tb.fn(tb);
  await new Promise(r => setTimeout(r, 0));
  assert.equal(t.ls["smc-cb-ilk-9"], "kapali");
  assert.equal(t.R.adimBas.textContent, "Adımlar tamam");
  // pano reddederse
  const p = kartOrtam({ durum: "ac", n: 0, web: HAZIR_WEB(), pano: false });
  p.api.kur(); const pb = p.D.bul(p.R.adimL, x => x.tag === "button")[0]; pb.fn(pb);
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(p.cagri.slice(1), ["kurGoster"], "kurGoster; secMetin kartta kod kutusu varsa");
  assert.equal(p.ls["smc-cb-ilk-9"], "ac", "adım bitmez");
  assert.equal(p.bildirim.length, 0);
  assert.match(fonk("adimKopya"), /var olmaz=function\(\)\{kurGoster\(\);var p=R\.kurKart&&R\.kurKart\.querySelector\('\.cb-kur-kod'\);if\(p\)\{p\.focus\(\{preventScroll:true\}\);secMetin\(p\)\}\};/);
  // odak: biten adımın düğmesindeyse kalan ilk adıma geçer
  assert.match(fonk("adimKartYaz"), /if\(ic&&!odaklandi&&ilkB\)ilkB\.focus\(\);/);
  assert.match(fonk("adimTamam"), /if\(ic\)R\.adimBas\.focus\(\);else canliDuyur\(T\('Adımlar tamam\.','Steps done\.'\)\);/);
});

test("A-10/1 (2): Kodu sitene ekle → Kanallar (sekmeBirak), 'Sitene kur' kartı başa, odak 'Siten hangi altyapıda?' seçicisinde", () => {
  const kg = fonk("kurGoster");
  assert.match(kg, /if\(S\.sekme!=='kanallar'\)\{if\(!sekmeBirak\('kanallar'\)\)return;sekmeSec\('kanallar',false\)\}/);
  assert.match(kg, /var s=k\.querySelector\('\.cb-kur-sec select'\);\n\s*k\.scrollIntoView\(\{block:'start'\}\);\n\s*if\(s\)s\.focus\(\{preventScroll:true\}\);/);
  assert.match(fonk("kurCiz"), /k\.classList\.add\('cb-kur'\);R\.kurKart=k;/);
});

test("A-10/1: kod adımı yalnız gerçek eylemle biter — kopyalandı, eklenti indirildi, geliştiriciye gönderildi (seçip bırakmada değil)", () => {
  const kc = fonk("kurCiz");
  assert.match(kc, /canliDuyur\(T\('Kod kopyalandı','Code copied'\)\);adimKod\(\)\};/);
  assert.match(kc, /writeText\(metin\)\.then\(tamam,function\(\)\{secMetin\(pre\)\}\)/, "yedek yol adimKod çağırmaz");
  assert.match(fonk("wpIndir"), /canliDuyur\(T\('Eklenti indirildi','Plugin downloaded'\)\);adimKod\(\);/);
  assert.match(fonk("gelistiriciEposta"), /adimKod\(\);window\.location\.href='mailto:/);
});

test("A-10/1 CSS: kart Cevaplar başında boşlukla, başlık 14 px h3 ölçüsü, adım listesi numaralı; amber yok", () => {
  assert.match(KURAL, /\.cb-kok \.cb-ilk\{margin:var\(--s4\) 0 0\}/);
  assert.match(KURAL, /\.cb-ilk \.ck-uyari__baslik\{margin:0;font:var\(--cb-fh3\);color:var\(--ink\)\}/);
  assert.match(KURAL, /\.cb-ilk-adim\{display:grid;gap:var\(--s3\);margin:0;padding-inline-start:var\(--s4\)/);
  const ilk = KURAL.split("\n").filter(l => /\.cb-ilk/.test(l)).join("\n");
  assert.doesNotMatch(ilk, /--accent|--eylem|--amber|#ffb71b/);
});

/* ---------- B-6/1 ---------- */
test("B-6/1: mini önizleme Test et'in başlık/balon/hap sınıflarını kullanır; menü hapları görünür (url dahil), etkileşimsiz span", () => {
  const D = sahteDom();
  const onizBalon = new Function("h", fonk("onizBalon") + " return onizBalon;")(D.h);
  const b = onizBalon("Merhaba!", [{ etiket: "Fiyatlar", hedef: "n:fiyat" }, { etiket: "", hedef: "url:https://ornek.com" }, { etiket: "", hedef: "insan" }]);
  assert.equal(b.getAttribute("class"), "cb-tel-m cb-tel-bot");
  assert.equal(b.c[0].tag, "p");
  assert.equal(b.c[0].getAttribute("class"), "cb-balon cb-balon-bot");
  assert.equal(b.c[0].textContent, "Merhaba!");
  const hap = D.bul(b, x => /cb-tel-b\b/.test(x.getAttribute ? x.getAttribute("class") || "" : "") && x.tag === "span");
  assert.deepEqual(hap.map(x => x.textContent), ["Fiyatlar", "https://ornek.com", "…"], "testBalon ile aynı etiket kuralı");
  assert.equal(b.c[1].getAttribute("class"), "cb-tel-butonlar");
  assert.equal(onizBalon("x", []).c.length, 1, "menü yoksa hap satırı yok");
  // testBalon aynı sınıflar
  const tb = fonk("testBalon");
  for (const s of ["'cb-tel-m '+(bot?'cb-tel-bot':'cb-tel-kul')", "'cb-balon '+(bot?'cb-balon-bot':'cb-balon-kul')", "{class:'cb-tel-butonlar'}", "{class:'cb-tel-b'"]) assert.ok(tb.includes(s), s);
  const on = fonk("onIzleKanal");
  assert.match(on, /h\('div',\{class:'cb-tel-ust'\},h\('span',\{class:'cb-tel-avatar'\},ikon\('sohbet'\)\),h\('span',\{class:'cb-tel-ad',text:\(g\.baslik\|\|''\)\.trim\(\)\|\|botAdi\(S\.tas\)\}\)\)/);
  assert.match(on, /h\('div',\{class:'cb-mini-log'\},onizBalon\(\(S\.tas\.karsilama\|\|''\)\.trim\(\)\|\|metinVars\(S\.tas,'karsilama'\),S\.tas\.menu\|\|\[\]\)\)/);
  assert.ok(!JS.includes("cb-mini-bas"), "eski başlık sınıfı kalktı");
});

test("B-6/1 CSS: eski gri balon/başlık kuralları kalktı; mini gövde test günlüğüyle aynı zemin; ≥1024'te yalnız konum/renk şeridi + not", () => {
  assert.doesNotMatch(KURAL, /\.cb-mini-panel \.cb-balon\{/);
  assert.doesNotMatch(KURAL, /\.cb-mini-bas\{/);
  assert.match(KURAL, /\.cb-mini-log\{display:flex;flex-direction:column;gap:var\(--s2\);padding:var\(--s3\);background:var\(--sunken\)\}/);
  assert.match(KURAL, /\.cb-tel-log\{display:flex;flex-direction:column;gap:var\(--s2\);[^}]*padding:var\(--s3\);[^}]*background:var\(--sunken\)\}/, "test günlüğü aynı değerler");
  assert.match(KURAL, /\.cb-mini-panel\{[^}]*pointer-events:none\}/);
  const g = medya("(min-width:1024px)"); // tas2-chatbot: yan önizleme eşiği 1100 → 1024
  assert.match(g, /\.cb-site-onizle \.cb-mini-panel\{display:none\}/);
  assert.match(g, /\.cb-onizle-genis\{display:block\}/);
  assert.match(g, /\.cb-site-onizle\{min-height:96px\}/);
  assert.match(KURAL, /\.cb-onizle-genis\{display:none;margin:0\}/);
  const kc = fonk("kanallarCiz");
  assert.ok(kc.includes("T('Sohbet penceresinin tamamı soldaki Test et önizlemesinde.','The full chat window is in the Test preview on the left.')")); // tas2-chatbot: önizleme sahnede, solda
  assert.ok(kc.includes("R.kanalOn=h('div',{class:'cb-site-onizle','aria-hidden':'true'});"), "önizleme ekran okuyucudan gizli kalır");
});

test("B-6/1: test önizlemesinde de renk tüm telefona uygulanır (menü hapları ve ziyaretçi balonu widget gibi bot renginde)", () => {
  const t = fonk("telBasCiz");
  assert.match(t, /var tel=R\.telBas\.parentNode\|\|R\.telBas;tel\.style\.setProperty\('--cb-renk',renk\);tel\.style\.setProperty\('--cb-renk-yazi',renkYazi\(renk\)\);/);
  assert.match(KURAL, /\.cb-tel-b\{[^}]*border:1px solid var\(--cb-renk\)/);
  assert.match(KURAL, /\.cb-tel-kul \.cb-balon-kul\{background:var\(--cb-renk\);color:var\(--cb-renk-yazi\)\}/);
});

/* ---------- B-6/2 ---------- */
const renkFn = new Function("RENK_RE", fonk("renkNorm") + fonk("renkParlak") + fonk("renkKontrast") + fonk("renkYazi") + " return {renkNorm,renkKontrast,renkYazi};")(RENK_RE);

test("B-6/2: yapıştırılan hex esnek okunur — boşluk, # eksik, 3 hane, büyük harf; geçersiz null; çıktı her zaman RENK_RE", () => {
  const { renkNorm } = renkFn;
  const ok = { "  #E11D48 ": "#e11d48", "0F766E": "#0f766e", "#abc": "#aabbcc", "ABC": "#aabbcc", "#4f46e5": "#4f46e5", "# 4f 46 e5": "#4f46e5" };
  for (const [g, c] of Object.entries(ok)) { assert.equal(renkNorm(g), c, g); assert.ok(RENK_RE.test(c)); }
  for (const g of ["#12", "", "rgb(1,2,3)", "#4f46e", "#4f46e5a", "#ggg", "blue", null, undefined]) assert.equal(renkNorm(g), null, String(g));
});

const RENK_HAZIR = (() => { const m = JS.match(/var RENK_HAZIR=(\[[\s\S]*?\]\]);/); assert.ok(m); return (en) => new Function("T", "return " + m[1])(Tf(en)); })();
test("B-6/2: 6 hazır renk (varsayılan #4f46e5 ilk); hepsinde başlık yazısı ≥4,5:1; düşük kontrastlı renkte not koşulu", () => {
  const l = RENK_HAZIR(false), e = RENK_HAZIR(true);
  assert.equal(l.length, 6);
  assert.equal(l[0][0], "#4f46e5");
  assert.equal(new Set(l.map(x => x[0])).size, 6);
  assert.deepEqual(l.map(x => x[0]), e.map(x => x[0]), "renkler iki dilde aynı");
  for (const [hex, ad] of l) { assert.ok(RENK_RE.test(hex), hex); assert.ok(renkFn.renkKontrast(hex) >= 4.5, ad + " " + hex + " " + renkFn.renkKontrast(hex).toFixed(2)); }
  assert.ok(renkFn.renkKontrast("#ff3b30") < 4.5, "kırmızı turuncu uyarı alır");
  assert.ok(renkFn.renkKontrast("#ffd400") >= 4.5, "açık renkte yazı koyu (renkYazi) — uyarı yok");
  assert.match(fonk("renkAlan"), /var dus=!!v&&renkKontrast\(v\)<4\.5;/);
});

/* renkAlan davranışı sahte DOM'da */
function renkOrtam(baslangic = "#4f46e5", kayitli) {
  const D = sahteDom(), olay = { degisti: 0, onIzle: 0, hataSil: 0 };
  const S = { tas: { web: { gorunum: { renk: baslangic, konum: "sag", baslik: "" } } } };
  if (kayitli) S.bot = { web: { gorunum: { renk: kayitli } } };
  const kayit = {};
  const ctx = { S, ...D, T: Tf(false), RENK_RE, RENK_HAZIR: RENK_HAZIR(false), window: {}, ...renkFn,
    renkParlak: null, hataSil: (i) => { olay.hataSil++; i.removeAttribute("aria-invalid"); },
    kaydetAlan: (y, i, h) => { kayit[y] = { i, h }; }, nedenMetni: (n, a) => n + ":" + a, onIzleKanal: () => { olay.onIzle++; }, degisti: () => { olay.degisti++; } };
  delete ctx.renkParlak;
  const ad = Object.keys(ctx);
  const kok = new Function(...ad, fonk("renkParlak") + fonk("renkAlan") + " return renkAlan(S.tas.web.gorunum);")(...ad.map(k => ctx[k]));
  const mt = D.bul(kok, x => x.tag === "input" && x.getAttribute("type") === "text")[0];
  const pk = D.bul(kok, x => x.tag === "input" && x.getAttribute("type") === "color")[0];
  const hz = D.bul(kok, x => x.getAttribute && x.getAttribute("class") === "cb-renk-hazir")[0];
  const hata = D.bul(kok, x => x.getAttribute && x.getAttribute("class") === "alan-hata")[0];
  const kn = D.bul(kok, x => x.getAttribute && x.getAttribute("class") === "cb-renk-uyari-k")[0];
  return { kok, mt, pk, hz, hata, kn, S, olay, kayit, D };
}
const basili = (hz) => hz.c.map(b => b.getAttribute("aria-pressed")).join("");

test("B-6/2: metin girdisi 7 karakter, etiketli (Renk), hata ve not satırına bağlı; seçici ayrı adlı; kayıt alanı aynı yol", () => {
  const o = renkOrtam();
  assert.equal(o.mt.getAttribute("maxlength"), "7");
  assert.equal(o.mt.value, "#4f46e5");
  const lb = o.D.bul(o.kok, x => x.tag === "label")[0];
  assert.equal(lb.getAttribute("for"), o.mt.getAttribute("id"));
  assert.equal(lb.textContent, "Renk");
  assert.equal(o.hata.getAttribute("id"), o.mt.getAttribute("id") + "-hata", "hataSil aynı kimliği bulur");
  assert.deepEqual(o.mt.getAttribute("aria-describedby").split(" "), [o.hata.getAttribute("id"), o.kn.getAttribute("id")]);
  assert.equal(o.kn.getAttribute("aria-live"), "polite");
  assert.equal(o.pk.getAttribute("aria-label"), "Renk seçici");
  assert.equal(o.kayit["web.gorunum.renk"].i, o.mt, "C4 hatalariIsle metin girdisine odaklar");
  assert.equal(o.kayit["web.gorunum.renk"].h, o.hata);
  assert.equal(basili(o.hz), "truefalsefalsefalsefalsefalse");
});

test("B-6/2: yapıştırma — '  #E11D48 ' kabul edilir, durum/seçici/önizleme güncellenir, kayıt tetiklenir; varsayılan engellenir", () => {
  const o = renkOrtam();
  let engel = 0;
  o.mt.tetik("paste", { preventDefault() { engel++; }, clipboardData: { getData: () => "  #E11D48 " } });
  assert.equal(engel, 1);
  assert.equal(o.mt.value, "#e11d48");
  assert.equal(o.S.tas.web.gorunum.renk, "#e11d48");
  assert.equal(o.pk.value, "#e11d48");
  assert.equal(o.olay.degisti, 1);
  assert.equal(o.olay.onIzle, 1);
  assert.equal(basili(o.hz), "falsefalsefalsefalsefalsefalse");
  // yazarken: '#' olmadan 6 hane geçerli → hemen uygulanır; Enter biçimi düzeltir
  o.mt.value = "0F766E"; o.mt.tetik("input");
  assert.equal(o.S.tas.web.gorunum.renk, "#0f766e");
  assert.equal(basili(o.hz), "falsefalsetruefalsefalsefalse", "hazır renk eşleşmesi basılı");
  o.mt.tetik("keydown", { key: "Enter", preventDefault() {} });
  assert.equal(o.mt.value, "#0f766e");
});

test("B-6/2: geçersiz kod değişimde mevcut hata satırına yazılır, aria-invalid, taslağa geçer (kayıt dogrula 'bicim' ile durur); boşsa son geçerli renk", () => {
  const o = renkOrtam("#2563eb");
  o.mt.value = "#12"; o.mt.tetik("input");
  assert.equal(o.S.tas.web.gorunum.renk, "#2563eb", "yazarken yarım kod uygulanmaz");
  o.mt.tetik("change");
  assert.equal(o.S.tas.web.gorunum.renk, "#12");
  assert.equal(o.mt.getAttribute("aria-invalid"), "true");
  assert.equal(o.hata.textContent, "bicim:web.gorunum.renk");
  assert.equal(basili(o.hz), "falsefalsefalsefalsefalsefalse");
  assert.ok(o.olay.degisti >= 1);
  // dogrula aynı kuralı uygular (kayıt durur)
  assert.match(fonk("dogrula"), /if\(g\.renk&&!RENK_RE\.test\(g\.renk\)\)e\('web\.gorunum\.renk','bicim'\);/);
  // düzeltince hata silinir
  o.mt.value = "#be123c"; o.mt.tetik("input");
  assert.equal(o.mt.getAttribute("aria-invalid"), null);
  assert.equal(o.S.tas.web.gorunum.renk, "#be123c");
  // boş bırakılırsa son geçerli renk geri yazılır, hata yok
  o.mt.value = "   "; o.mt.tetik("change");
  assert.equal(o.mt.value, "#be123c");
  assert.equal(o.S.tas.web.gorunum.renk, "#be123c");
  // hata metni insan dili, iki dilde aynı noktalama, kabul edilen biçimle uyumlu (inceleme 12)
  assert.ok(JS.includes("'web.gorunum.renk':{bicim:T('Renk kodunu 6 haneli yaz, ör. #4f46e5','Enter a 6-digit color code, e.g. #4f46e5')}"));
});

test("inceleme 1: taslakta geçersiz kod varken alan yeniden çizilince kutu ham değeri ve hatayı gösterir, hazır renk seçili değil", () => {
  const o = renkOrtam("#12", "#0f766e");
  assert.equal(o.mt.value, "#12");
  assert.equal(o.mt.getAttribute("aria-invalid"), "true");
  assert.equal(o.hata.textContent, "bicim:web.gorunum.renk");
  assert.equal(basili(o.hz), "falsefalsefalsefalsefalsefalse");
  assert.equal(o.pk.value, "#0f766e", "seçici kayıtlı renkte");
  assert.equal(o.S.tas.web.gorunum.renk, "#12", "taslak aynı");
  assert.equal(o.olay.degisti, 0, "çizim kayıt tetiklemez");
  // boşaltınca son geçerli (kayıtlı) renk
  o.mt.value = ""; o.mt.tetik("change");
  assert.equal(o.mt.value, "#0f766e");
  assert.equal(o.S.tas.web.gorunum.renk, "#0f766e");
  assert.equal(o.mt.getAttribute("aria-invalid"), null);
  // kayıtlı renk yoksa varsayılan
  const v = renkOrtam("#zz"); assert.equal(v.pk.value, "#4f46e5"); assert.equal(v.mt.value, "#zz");
  // taslakta renk boşsa varsayılan, hata yok
  const b = renkOrtam(""); assert.equal(b.mt.value, "#4f46e5"); assert.equal(b.mt.getAttribute("aria-invalid"), null);
});

test("inceleme 4 + 6: yazarken 3 hane uygulanmaz (değişimde uygulanır); boşta son geçerli renge döner", () => {
  const o = renkOrtam();
  o.mt.value = "#22c"; o.mt.tetik("input");
  assert.equal(o.S.tas.web.gorunum.renk, "#4f46e5", "#22c yazarken #2222cc olmaz");
  o.mt.value = "#22c55e"; o.mt.tetik("input");
  assert.equal(o.S.tas.web.gorunum.renk, "#22c55e");
  o.mt.value = "#abc"; o.mt.tetik("change");
  assert.equal(o.S.tas.web.gorunum.renk, "#aabbcc", "değişimde 3 hane açılır");
  assert.equal(o.mt.value, "#aabbcc");
  const s = renkOrtam();
  s.hz.c[2].tetik("click");
  s.mt.value = "#12"; s.mt.tetik("change");
  assert.equal(s.S.tas.web.gorunum.renk, "#12");
  s.mt.value = ""; s.mt.tetik("change");
  assert.equal(s.mt.value, "#0f766e", "#4f46e5 değil, son geçerli");
  assert.equal(s.S.tas.web.gorunum.renk, "#0f766e");
});

test("inceleme 5: yapıştırma yalnız tam kod ya da 7'den uzun metinde kutuyu değiştirir; kısa parça tarayıcıya bırakılır", async () => {
  const o = renkOrtam();
  let engel = 0; const ev = (t) => ({ preventDefault() { engel++; }, clipboardData: { getData: () => t } });
  o.mt.value = "#0f766"; o.mt.tetik("paste", ev("e"));
  assert.equal(engel, 0, "kısa parça: varsayılan yapıştırma");
  o.mt.value = "#0f766e"; /* tarayıcı imlece ekledi */
  await new Promise(r => setTimeout(r, 0));
  assert.equal(o.S.tas.web.gorunum.renk, "#0f766e");
  o.mt.value = "#0f7"; o.mt.tetik("paste", ev("x"));
  await new Promise(r => setTimeout(r, 0));
  assert.equal(engel, 0);
  assert.equal(o.mt.getAttribute("aria-invalid"), null, "yarım değerde yapıştırma hata vermez (değişimde verir)");
  o.mt.tetik("paste", ev("rgb(10, 20, 30)"));
  assert.equal(engel, 1, "uzun metin kesilir");
  assert.equal(o.mt.value, "rgb(10,");
  assert.equal(o.mt.getAttribute("aria-invalid"), "true");
});

test("B-6/2: hazır renk tıklanınca uygulanır, aria-pressed tek; seçici değişince metin de güncellenir; düşük kontrastta not", () => {
  const o = renkOrtam();
  const b = o.hz.c[4];
  assert.equal(b.getAttribute("type"), "button");
  assert.equal(b.getAttribute("aria-label"), "Kırmızı", "inceleme 10: ekran okuyucu kodu harf harf okumaz");
  assert.equal(b.getAttribute("data-ipucu"), "Kırmızı · #be123c");
  assert.equal(b.stil["--cb-renk"], "#be123c");
  assert.equal(b.stil["--cb-renk-yazi"], renkFn.renkYazi("#be123c"));
  b.tetik("click");
  assert.equal(o.S.tas.web.gorunum.renk, "#be123c");
  assert.equal(o.mt.value, "#be123c");
  assert.equal(basili(o.hz), "falsefalsefalsefalsetruefalse");
  assert.equal(o.kn.c.length, 0, "yeterli kontrast: not yok");
  o.pk.value = "#FF3B30"; o.pk.tetik("input");
  assert.equal(o.mt.value, "#ff3b30");
  assert.equal(o.S.tas.web.gorunum.renk, "#ff3b30");
  assert.equal(o.kn.c.length, 1, "kontrast notu");
  assert.match(o.kn.textContent, /zor okunur\. Daha koyu bir ton ya da hazır renklerden birini seç\./);
  assert.equal(o.kn.c[0].getAttribute("class"), "ck-uyari ck-uyari--uyari cb-renk-uyari", "inceleme 9: §2.2 uyarı sınıfı");
  // aynı renge tekrar basmak kaydı yeniden tetiklemez
  const n = o.olay.degisti; o.hz.c[0].tetik("click"); o.hz.c[0].tetik("click");
  assert.equal(o.olay.degisti, n + 1);
});

test("B-6/2 CSS: hazır renkler ≥24 px, ≤768/coarse'ta 44 px; seçili nötr halka (--ink) + ✓; fc'de renk korunur; konum üstte hizalı", () => {
  assert.match(KURAL, /\.cb-renk-orn\{[^}]*inline-size:32px;block-size:32px;[^}]*background:var\(--cb-renk\)/);
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-kok \.cb-renk-orn\{inline-size:var\(--dokunma\);block-size:var\(--dokunma\)\}/);
  assert.match(KURAL, /\.cb-renk-orn\[aria-pressed="true"\]\{box-shadow:0 0 0 2px var\(--surface\),0 0 0 3\.5px var\(--ink\)\}/);
  assert.match(KURAL, /\.cb-renk-orn\[aria-pressed="true"\] \.cb-ikon\{visibility:visible\}/);
  assert.match(KURAL, /\.cb-renk-orn:focus-visible\{outline:/);
  assert.match(medya("(forced-colors:active)"), /\.cb-renk-orn\{forced-color-adjust:none;border-color:CanvasText\}/);
  assert.match(KURAL, /\.alan-k \.cb-renk-sira input\.cb-renk-metin\{flex:none;inline-size:calc\(7ch \+ 2 \* var\(--s3\) \+ 2px\);font-family:var\(--sayi\)\}/);
  assert.match(KURAL, /\.cb-gorunum\{[^}]*align-items:start\}/);
  assert.match(KURAL, /\.cb-renk-uyari-k:empty\{display:none\}/);
  assert.match(KURAL, /\.cb-renk-orn\{[^}]*border:1px solid var\(--ink3\);/, "inceleme 11: koyu temada Siyah örnek seçilir");
  assert.match(KURAL, /\.cb-ilk-sira\{display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s2\)\}/);
});

/* ---------- değişmeyenler ---------- */
test("değişmeyenler: web.gorunum alanları ve varsayılanlar, renkYazi, RENK_RE, konum/başlık alanları, sunucu uçları", () => {
  assert.match(JS, /var RENK_RE=\/\^#\[0-9a-fA-F\]\{6\}\$\/;/);
  assert.equal(fonk("renkYazi").trim(), "function renkYazi(hex){var m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex||'');if(!m)return '#fff';\n    var c=[m[1],m[2],m[3]].map(function(x){var v=parseInt(x,16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});\n    return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])>0.55?'#111':'#fff'}");
  assert.match(fonk("webSec"), /gorunum:\{renk:g\.renk\|\|'#4f46e5',konum:g\.konum\|\|'sag',baslik:g\.baslik\|\|''\}/);
  const kc = fonk("kanallarCiz");
  assert.ok(kc.includes("var w=S.tas.web||(S.tas.web={aktif:false,alanlar:[],gorunum:{renk:'#4f46e5',konum:'sag',baslik:''}});"));
  assert.ok(kc.includes("function(v){S.tas.web.gorunum.konum=v;onIzleKanal();degisti()}"));
  assert.ok(kc.includes("alan:'web.gorunum.baslik'"));
  assert.ok(kc.includes("gor.appendChild(renkAlan(w.gorunum));"));
  // C17 yeni istek açmaz
  for (const a of [...ADIM, "kurGoster", "renkAlan", "onizBalon", "renkNorm", "renkKontrast"]) assert.doesNotMatch(fonk(a), /istek\(|fetch\(/, a);
  // satır içi stil yok: yalnız özel özellik
  assert.doesNotMatch(fonk("renkAlan"), /\.style\.(?!setProperty)/);
});

test("?v: chatbot.css f48, chatbot.js f51, chatbot-paket.js p7 — TR + EN, eski yok", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f69" defer'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7" defer'));
    for (const [d, l] of [["chatbot.css", ["f45", "f46", "f47"]], ["chatbot.js", ["f48", "f49", "f50"]]]) for (const v of l) assert.ok(!h.includes(d + "?v=" + v), d + " " + v);
  }
});
