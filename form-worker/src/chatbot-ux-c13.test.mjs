// node --test src/chatbot-ux-c13.test.mjs — Chatbot UX C13 Gelen liste, süzgeç ve sözlük (cbux YOL §1 C13): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: C0-3 devir her yerde "Ekipte" tek nötr ton, segment rozetleri aynı ölçü (cevap bekleyen; Lead'ler'de yeni), tek
// nötr ck-rozet + sr ölçü metni; C1-1 durum çipleri tek satır yatay kayar, Kanal + Bot/site "Süz · n" açılır panelinde ck-secim ile,
// "Süzgeci temizle"; C1-3 "Cevap bekliyor" nokta + kalın zaman, Cevap bekleyen süzgecinde yok; C1-4 'ara' sunucuya gider (C5), sunucu
// aramadıysa (eski worker / istek düştü) "Yüklenen {n} konuşmada bulunamadı" + "Daha fazlasını yükle"; C3-2 lead satırında "Konuşmayı aç";
// C3-4 lead süzgeci çip, araç çubuğu ortalı; değişmeyenler; ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
const KOD = JS.replace(/\/\*[\s\S]*?\*\//g, "");
const fonk = (ad) => {
  const m = JS.match(new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const blok = (bas) => {
  const out = []; let i = 0;
  while ((i = KURAL.indexOf(bas + "{", i)) >= 0) {
    let j = i + (bas + "{").length, d = 1; const b = j;
    while (d && j < KURAL.length) { if (KURAL[j] === "{") d++; else if (KURAL[j] === "}") d--; j++; }
    out.push(KURAL.slice(b, j - 1)); i = j;
  }
  return out.join("\n");
};
const FC = blok("@media (forced-colors:active)");

/* ---------- küçük sahte DOM (rozetYaz, suzYaz, bosDurum gerçek kodla koşar) ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.children = []; this.l = {}; this.className = ""; this.hidden = false; this.value = ""; this.parentNode = null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === "id") this.id = String(v); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
  click() { (this.l.click || []).forEach((fn) => fn({})); }
  focus() { DOC.activeElement = this; }
  set textContent(v) { this.children = [new Metin(v)]; }
  get textContent() { return this.children.map((c) => c.textContent).join(""); }
  get classList() { const e = this; const l = () => e.className.split(" ").filter(Boolean);
    return { add(x) { if (!l().includes(x)) e.className = (e.className + " " + x).trim(); }, contains(x) { return l().includes(x); } }; }
  hepsi(f, out = []) { for (const c of this.children) if (c instanceof El) { if (f(c)) out.push(c); c.hepsi(f, out); } return out; }
  sinif(x) { return this.hepsi((c) => c.className.split(" ").includes(x)); }
  querySelector(s) { return s[0] === "." ? this.sinif(s.slice(1))[0] || null : null; }
  /* erişilebilir ad yaklaşığı: aria-hidden alt ağaç sayılmaz */
  ad() { return this.children.map((c) => (c instanceof El ? (c.getAttribute("aria-hidden") === "true" ? "" : c.ad()) : c.textContent)).join(""); }
}
class Metin { constructor(t) { this.textContent = String(t); } }
const DOC = { createElement: (t) => new El(t), createTextNode: (t) => new Metin(t), activeElement: null };

function kur({ en = false, gelen = {}, tum = false, bot = "" } = {}) {
  DOC.activeElement = null;
  const T = (tr, enM) => (en ? enM : tr);
  const k = { yukle: [], mesgul: [], bastan: 0, ara: 0 };
  // listeYol sahte: yol = arama; gelen.yol verilmezse yüklü liste şimdiki aramayla istenmiş sayılır (yanıt beklenmiyor)
  const S = { gelen: { ara: "", liste: [], devam: false, durum: "", kanal: "", araYol: null, ...gelen }, tum: { bot } };
  if (!("yol" in gelen)) S.gelen.yol = "Y:" + S.gelen.ara;
  const R = {};
  const ikon = (ad) => { const s = new El("svg"); s.className = "cb-ikon"; s.setAttribute("data-ikon", ad); return s; };
  const govde = [
    "var LOC=" + JSON.stringify(en ? "en-US" : "tr-TR") + ";",
    "function sr(t){return h('span',{class:'sr',text:t})}",
    "function sayi(n){return Number(n||0).toLocaleString(LOC)}",
    "var tekrarOdak='';",
    fonk("f"), fonk("h"), fonk("ekle"), fonk("dugme"), fonk("rozetYaz"), fonk("bekAc"), fonk("yeniAc"), fonk("suzSay"), fonk("suzYaz"),
    fonk("araNorm"), fonk("sunucuAradi"), fonk("araBekliyor"), fonk("araniyor"), fonk("araYuklenende"), fonk("yukBulunamadi"), fonk("bosDurum"),
    "return {rozetYaz:rozetYaz,bekAc:bekAc,yeniAc:yeniAc,suzYaz:suzYaz,bosDurum:bosDurum,tekrar:function(){return tekrarOdak}};"].join("\n");
  const fn = new Function("d", "T", "ikon", "api", "S", "R", "tumMu", "konusmaListeYukle", "araDegisti", "listeBastan", "listeYol", govde);
  const api = { bosMu: () => false, mesgul: (b, m) => { k.mesgul.push(m); return () => {}; } };
  const o = fn(DOC, T, ikon, api, S, R, () => tum, (x) => k.yukle.push(x), () => k.ara++, () => k.bastan++, () => "Y:" + S.gelen.ara);
  return { ...o, k, S, R };
}
const DIL = [["tr", false], ["en", true]];

/* ---------- C0-3 sözlük ve sayı rozetleri ---------- */
test("C0-3: rozetYaz tek nötr ck-rozet; görünür sayı aria-hidden, ekran okuyucu ölçüyü duyar ('Tüm konuşmalar, 2 cevap bekliyor')", () => {
  for (const [, en] of DIL) {
    const s = kur({ en });
    const lb = new El("label"); lb.appendChild(new Metin(en ? "All conversations" : "Tüm konuşmalar"));
    const kap = lb.appendChild(new El("span"));
    s.rozetYaz(kap, 2, s.bekAc());
    const r = kap.sinif("rozet-sayi")[0];
    assert.equal(r.className, "ck-rozet rozet-sayi", "tek nötr kit rozeti; rozet-uyari / ters dolgu yok");
    assert.equal(r.children[0].getAttribute("aria-hidden"), "true");
    assert.equal(r.children[0].textContent, "2");
    assert.equal(lb.ad(), en ? "All conversations, 2 awaiting reply" : "Tüm konuşmalar, 2 cevap bekliyor");
    // yerinde güncellenir, 99+ görünür ama ekran okuyucu gerçek sayıyı duyar; 0'da kalkar
    s.rozetYaz(kap, 1200, s.bekAc());
    assert.equal(kap.sinif("rozet-sayi").length, 1);
    assert.equal(r.children[0].textContent, "99+");
    assert.equal(r.children[1].textContent, en ? ", 1,200 awaiting reply" : ", 1.200 cevap bekliyor");
    s.rozetYaz(kap, 0);
    assert.equal(kap.sinif("rozet-sayi").length, 0);
    // ölçü verilmezse yalnız sayı (çiplerde ad zaten ölçü: "Cevap bekleyen, 2")
    s.rozetYaz(kap, 3);
    assert.equal(kap.sinif("rozet-sayi")[0].children[1].textContent, ", 3");
    // Lead'ler: yeni
    const k2 = new El("span"); s.rozetYaz(k2, 1, s.yeniAc());
    assert.equal(k2.sinif("rozet-sayi")[0].children[1].textContent, en ? ", 1 new" : ", 1 yeni");
  }
});

test("C0-3: segmentte üç rozet aynı ölçüyü sayar — Bu bot ve Tüm konuşmalar cevap bekleyeni, Lead'ler yeniyi; Gelen sekme rozeti okunmamış kalır", () => {
  const g = fonk("gelenRozetler");
  assert.match(g, /rozetYaz\(R\.buBotR,b\.bekleyen\|\|0,bekAc\(\)\)/, "Bu bot artık okunmamışı değil cevap bekleyeni sayar");
  assert.match(g, /rozetYaz\(R\.leadR,b\.yeni_lead\|\|0,yeniAc\(\)\)/);
  assert.match(g, /rozetYaz\(R\.leadYeniR,b\.yeni_lead\|\|0\)/, "lead süzgecinin Yeni çipi");
  assert.doesNotMatch(g, /okunmamis\|\|0,bekAc|buBotR,b\.okunmamis/);
  assert.match(fonk("tumRozet"), /a=bekAc\(\);rozetYaz\(R\.tumB,n,a\);rozetYaz\(R\.tumGorR,n,a\);rozetYaz\(R\.tumM,n,a\);/);
  // rozet sınıfı tek yerde: rozetYaz'a renk/sınıf geçilmez
  assert.doesNotMatch(KOD, /rozetYaz\([^)]*'rozet-/);
  assert.doesNotMatch(fonk("rozetYaz"), /rozet-uyari|cb-sayi-yeni/);
  // sekme başlığı (Gelen) okunmamışı ters dolguyla göstermeyi sürdürür (değişmeyen)
  assert.match(fonk("sekmeBaslikCiz"), /class:'ck-rozet rozet-sayi cb-sayi-yeni'/);
});

test("C0-3: devir her yerde 'Ekipte' ve tek nötr ton — liste, süzgeç çipi ve ayrıntı; 'Devralındı' kalktı; Lead rozeti de nötr", () => {
  assert.doesNotMatch(JS, /Devralındı|Taken over/);
  const satir = fonk("konSatir"), det = fonk("detayCiz");
  assert.match(satir, /k\.devir\?h\('span',\{class:'rozet rozet-notr',text:T\('Ekipte','With team'\)\}\)/);
  assert.match(det, /dev\?h\('span',\{class:'rozet rozet-notr',text:T\('Ekipte','With team'\)\}\)/);
  assert.match(fonk("listePaneCiz"), /\{d:'devir',ad:T\('Ekipte','With team'\)\}/);
  assert.match(satir, /k\.lead\?h\('span',\{class:'rozet rozet-notr',text:'Lead'\}\)/);
  for (const c of [satir, det]) assert.doesNotMatch(c, /rozet-uyari|rozet-ok|rozet-bilgi/, "durum renkli rozet yok");
  // seçili çipin nötr zemininde sayı kaybolmaz
  assert.match(KURAL, /\.cb-kok \.cb-durum-cip \.segment \.secim input:checked\+label \.ck-rozet\{background:var\(--surface\)\}/);
});

/* ---------- C1-1 çipler ve Süz paneli ---------- */
test("C1-1: durum çipleri tek satır, yatay kayar; odak halkası kesilmez; fare için ince çubuk, dokunmatikte gizli; kenar solması", () => {
  assert.match(KURAL, /\.cb-durum-cip \.segment,\.cb-seg-kap\.cb-durum-cip \.segment\{display:flex;flex-wrap:nowrap;width:auto;max-width:none;gap:var\(--s1\);margin:calc\(0px - var\(--s1\)\);padding:var\(--s1\);[^}]*overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:thin\}/);
  assert.doesNotMatch(KURAL, /\.cb-durum-cip \.segment[^{]*\{[^}]*flex-wrap:wrap/, "iki satıra kırılma yok");
  assert.match(KURAL, /\.cb-durum-cip \.segment \.secim\{display:flex;flex:none\}/);
  assert.match(KURAL, /\.cb-seg-kap\.cb-durum-cip\{min-width:0;justify-items:stretch\}/);
  assert.match(blok("@media (pointer:coarse)"), /scrollbar-width:none/);
  assert.match(blok("@supports (animation-timeline:scroll())"), /\.cb-durum-cip \.segment\{[^}]*mask-image:linear-gradient\(to right,transparent 0,var\(--renk-siyah\) var\(--cb-cip-sol\)[^}]*animation:cb-cip-solma linear both;animation-timeline:scroll\(self inline\)\}/);
  assert.match(KURAL, /@property --cb-cip-sol\{syntax:'<length>';inherits:false;initial-value:0px\}/);
  // seçili ve odaktaki çip görünür alana alınır (yeniden çizimde ve ok tuşlarıyla gezinirken)
  const c = fonk("cipKaydir");
  assert.match(c, /s\.addEventListener\('focusin',/);
  assert.match(c, /requestAnimationFrame\(function\(\)\{goster\(s\.querySelector\('input:checked\+label'\)\)\}\)/);
  assert.match(fonk("listePaneCiz"), /cip\.classList\.add\('cb-durum-cip'\);cipKaydir\(cip\);/);
});

test("C1-1: Kanal ve Bot/site seçicileri 'Süz' açılır panelinde (kit ck-acilir disclosure), ck-secim + ck-girdi; eski satır içi seçiciler yok", () => {
  const p = fonk("listePaneCiz");
  assert.match(p, /R\.suzB=h\('button',\{type:'button',class:'btn btn-cizgi cb-suz-b','data-ck-acilir':'','aria-controls':pid,'aria-expanded':'false'\}\)/);
  assert.doesNotMatch(p, /data-ck-acilir-liste/, "içinde seçici var: odak tetikleyicide kalan disclosure");
  assert.match(p, /h\('div',\{class:'ck-alan'\},h\('label',\{class:'ck-etiket','for':id,text:et\}\),h\('span',\{class:'ck-secim'\},sel\)\)/);
  assert.match(p, /var ks=h\('select',\{class:'ck-girdi',id:kid\}/);
  assert.match(p, /bs=h\('select',\{class:'ck-girdi',id:bid\}/);
  assert.match(p, /h\('div',\{class:'ck-acilir cb-suz'\},R\.suzB,pan\)/, "panel tetikleyicinin hemen ardında (kit §8)");
  assert.match(p, /h\('div',\{class:'cb-ara-sira'\},/);
  assert.match(p, /var K=window\.ck;if\(K&&typeof K\.baslat==='function'\)K\.baslat\(R\.listePane\);/);
  assert.doesNotMatch(KOD, /cb-gelen-sec(?!ili)/);
  assert.doesNotMatch(KURAL, /\.cb-gelen-sec(?!ili)/);
  // panel kesilmez: tam genişlik seçici, açıkken taşmaya izin verilir (tas2-chatbot: kesen kutu artık iki bölme değil, liste kartı)
  assert.match(KURAL, /\.cb-kok \.cb-suz-panel \.ck-secim>\.ck-girdi\{width:100%;/);
  assert.match(KURAL, /\.cb-gelen-liste:has\(\.cb-suz-panel:not\(\[hidden\]\)\)\{overflow:visible\}/);
  assert.match(blok("@media (max-width:768px),(pointer:coarse)"), /\.cb-kok \.cb-suz-b\{min-height:var\(--dokunma\)\}/);
});

test("C1-1: 'Süz · n' seçili süzgeç sayısını taşır, ekran okuyucu 'Süz, n süzgeç seçili' duyar; 'Süzgeci temizle' yalnız seçim varken", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, gelen: { kanal: "web" }, tum: true, bot: "3" });
    s.R.suzB = new El("button"); s.R.suzTemizle = new El("button");
    s.suzYaz();
    assert.equal(s.R.suzB.textContent, en ? "Filter · 2, 2 filters on" : "Süz · 2, 2 süzgeç seçili");
    assert.equal(s.R.suzB.ad(), en ? "Filter, 2 filters on" : "Süz, 2 süzgeç seçili");
    assert.equal(s.R.suzTemizle.hidden, false);
    s.S.gelen.kanal = ""; s.S.tum.bot = ""; s.suzYaz();
    assert.equal(s.R.suzB.ad(), en ? "Filter" : "Süz");
    assert.equal(s.R.suzTemizle.hidden, true);
    assert.equal(s.R.suzB.sinif("cb-ikon").length, 1, "ikon bir kez");
  }
  // Bu bot görünümünde bot süzgeci sayılmaz
  const b = kur({ gelen: { kanal: "" }, tum: false, bot: "3" }); b.R.suzB = new El("button"); b.suzYaz();
  assert.equal(b.R.suzB.ad(), "Süz");
  // temizle: iki süzgeç sıfırlanır, liste baştan, odak ilk seçicide; seçim değişince sayı güncellenir
  const p = fonk("listePaneCiz");
  assert.match(p, /S\.gelen\.kanal='';ks\.value='';if\(bs\)\{S\.tum\.bot='';bs\.value='';secimBaslik\(bs\)\}suzYaz\(\);listeBastan\(\);\(bs\|\|ks\)\.focus\(\)/);
  assert.match(p, /S\.gelen\.kanal=ks\.value;suzYaz\(\);listeBastan\(\)/);
  assert.match(p, /S\.tum\.bot=bs\.value;secimBaslik\(bs\);suzYaz\(\);listeBastan\(\)/);
  // inceleme: EN tekil ("1 filter on"), TR aynı
  for (const [, en] of DIL) {
    const s1 = kur({ en, gelen: { kanal: "ig" } }); s1.R.suzB = new El("button"); s1.suzYaz();
    assert.equal(s1.R.suzB.ad(), en ? "Filter, 1 filter on" : "Süz, 1 süzgeç seçili");
  }
});

test("C13 inceleme: uzun bot adı kapalı seçicide kesilirse seçili adın tamamı ipucunda (title); 'Tüm botlar'da ipucu yok", () => {
  const sb = new Function(fonk("secimBaslik") + "return secimBaslik;")();
  const sel = new El("select"); sel.options = [{ text: "Tüm botlar" }, { text: "Çok uzun bir bot adı · ornek-alan-adi.com.tr" }];
  sel.value = "7"; sel.selectedIndex = 1; sb(sel);
  assert.equal(sel.title, "Çok uzun bir bot adı · ornek-alan-adi.com.tr");
  sel.value = ""; sel.selectedIndex = 0; sel.title = "x"; sel.setAttribute("title", "x"); sb(sel);
  assert.equal(sel.getAttribute("title"), null);
  assert.match(fonk("listePaneCiz"), /bs\.value=S\.tum\.bot;secimBaslik\(bs\);/);
});

/* ---------- C1-3 Cevap bekliyor ---------- */
test("C1-3: 'Cevap bekliyor' rozet değil — zamanın önünde nokta + kalın zaman, ekran okuyucuya metin; Cevap bekleyen süzgecinde yok", () => {
  const c = fonk("konSatir");
  assert.match(c, /var bk=!!k\.bekleyen&&S\.gelen\.durum!=='bekleyen';/);
  assert.match(c, /h\('time',\{class:'cb-kon-zaman'\+\(bk\?' cb-kon-bekliyor':''\),[^}]*\},bk\?h\('span',\{class:'cb-nokta','aria-hidden':'true'\}\):null,goreli\(k\.updated_at\)\)/);
  assert.match(c, /bk\?sr\(T\(' · cevap bekliyor',' · awaiting reply'\)\):null/);
  assert.doesNotMatch(c, /'Cevap bekliyor','Awaiting reply'/, "listede rozet yok");
  // ayrıntı meta satırında aynı nokta + metin (aynı ad ve ton)
  assert.match(fonk("detayCiz"), /k\.bekleyen\?h\('span',\{class:'cb-bekliyor'\},h\('span',\{class:'cb-nokta','aria-hidden':'true'\}\),T\('Cevap bekliyor','Awaiting reply'\)\):null/);
  assert.match(KURAL, /\.cb-nokta\{display:inline-block;flex:none;width:calc\(var\(--s2\) - 1px\);height:calc\(var\(--s2\) - 1px\);border-radius:var\(--ck-r-full\);background:var\(--warn\)\}/);
  assert.match(KURAL, /\.cb-kon-zaman\.cb-kon-bekliyor\{[^}]*color:var\(--ink\);font-weight:var\(--w-600\)\}/);
  assert.match(FC, /\.cb-nokta\{forced-color-adjust:none;background:CanvasText\}/);
  assert.doesNotMatch(KURAL, /\.cb-nokta\{[^}]*accent/, "amber yok");
});

/* ---------- C1-4 arama ---------- */
test("C1-4: devam varken sonuçsuz arama 'Yüklenen {n} konuşmada bulunamadı' + 'Daha fazlasını yükle' (sonraki sayfa) + 'Aramayı temizle'", () => {
  for (const [, en] of DIL) {
    const liste = Array.from({ length: 50 }, (_, i) => ({ id: i }));
    const s = kur({ en, gelen: { ara: "zzzz", liste, devam: true } });
    const li = s.bosDurum();
    const p = li.hepsi((x) => x.tagName === "P")[0];
    assert.equal(p.textContent, en ? "Not found in the 50 loaded conversations." : "Yüklenen 50 konuşmada bulunamadı.");
    const b = li.hepsi((x) => x.tagName === "BUTTON");
    assert.deepEqual(b.map((x) => x.textContent), en ? ["Load more", "Clear search"] : ["Daha fazlasını yükle", "Aramayı temizle"]);
    assert.equal(b[0].className, "btn btn-cizgi btn-kucuk");
    b[0].click();
    assert.deepEqual(s.k.yukle, [true], "konusmaListeYukle(true): sonraki sayfa, arama yerinde");
    assert.equal(s.tekrar(), "liste", "yükleme bitince odak listeye döner (düğme çizimle gider)");
    b[1].click();
    assert.equal(s.S.gelen.ara, ""); assert.equal(s.k.ara, 1);
  }
  // devam yoksa eski metin
  const s2 = kur({ gelen: { ara: "zzzz", liste: [{ id: 1 }], devam: false } });
  assert.equal(s2.bosDurum().hepsi((x) => x.tagName === "P")[0].textContent, "Aramana uyan konuşma yok.");
  // altta ikinci düğme çıkmaz; alttaki düğme de aynı adı taşır (inceleme: tek ad "Daha fazlasını yükle")
  const kc = fonk("konusmaListeCiz");
  assert.match(kc, /if\(S\.gelen\.devam&&!\(!l\.length&&\(araYuklenende\(\)\|\|araBekliyor\(\)\)\)\)R\.konDaha\.appendChild\(dugme\('btn-cizgi btn-kucuk',T\('Daha fazlasını yükle','Load more'\)/, "C5: sunucu araması beklenirken altta düğme yok");
  assert.match(fonk("leadTabloCiz"), /R\.leadDaha\.appendChild\(dugme\('btn-cizgi',T\('Daha fazlasını yükle','Load more'\)/);
  assert.doesNotMatch(KOD, /'Daha fazla göster'|'Show more'/);
  // inceleme: canlı bölge "0 sonuç" değil görünür metni duyurur
  assert.match(kc, /if\(R\.araN\)R\.araN\.textContent=!q\?'':!l\.length&&araBekliyor\(\)\?araniyor\(\):!l\.length&&araYuklenende\(\)\?yukBulunamadi\(\):\n\s*f\(S\.gelen\.devam&&sunucuAradi\(\)\?T\('\{n\}\+ sonuç','\{n\}\+ results'\):T\('\{n\} sonuç',l\.length===1\?'\{n\} result':'\{n\} results'\),\{n:l\.length\}\);/);
  assert.match(fonk("bosDurum"), /h\('p',\{text:yukBulunamadi\(\)\}\)/);
});

/* ---------- C5 sunucu araması (istemci) ---------- */
test("C5: 'ara' her istekte sunucuya gider — tek nokta filtreSorgu; boşluk kırpılır/teke iner, en çok 80 karakter (worker sınırı), giriş maxlength 80", () => {
  assert.doesNotMatch(JS, /ARA_SUNUCU/, "bayrak kalktı");
  assert.match(JS, /\n  var ARA_MAX=80;\n/);
  const fs = fonk("filtreSorgu");
  assert.match(fs, /if\(araNorm\(g\.ara\)\)q\.push\('ara='\+encodeURIComponent\(araGonder\(g\.ara\)\)\);/);
  assert.equal((KOD.match(/'ara='/g) || []).length, 1, "tek nokta");
  const calis = (ara, tum = false, bot = "") => new Function("S", "tumMu", "ARA_MAX", fonk("araNorm") + fonk("araGonder") + fonk("filtreSorgu") + "return filtreSorgu();")({ gelen: { durum: "bekleyen", kanal: "web", ara }, tum: { bot } }, () => tum, 80);
  assert.equal(calis(""), "filtre=bekleyen&kanal=web", "aramasız istek bugünküyle aynı");
  assert.equal(calis("   "), "filtre=bekleyen&kanal=web");
  assert.equal(calis("Ayşe Y"), "filtre=bekleyen&kanal=web&ara=Ay%C5%9Fe%20Y");
  assert.equal(calis("  ayşe   \t yılmaz "), "filtre=bekleyen&kanal=web&ara=ay%C5%9Fe%20y%C4%B1lmaz");
  assert.equal(calis("50%_indirim&x=1"), "filtre=bekleyen&kanal=web&ara=50%25_indirim%26x%3D1", "özel karakterler kodlanır (kaçış sunucuda)");
  assert.equal(calis("kerem", true, "7"), "filtre=bekleyen&kanal=web&bot=7&ara=kerem");
  const uzun = decodeURIComponent(calis("ş".repeat(95)).split("ara=")[1]);
  assert.equal([...uzun].length, 80, "80 karakterde kesilir (kod noktası)");
  const p = fonk("listePaneCiz");
  assert.match(p, /enterkeyhint:'search',maxlength:String\(ARA_MAX\),/);
  // ipucu metni aynı kaldı: daha uzun ipucu 390'da kesiliyordu (ölçüm); e-posta araması ek yetenek olarak çalışır
  assert.match(p, /placeholder:tum\?T\('Ad, mesaj ya da bot ara','Search name, message or bot'\):T\('Ad ya da mesaj ara','Search name or message'\)/);
  assert.match(p, /S\.gelen\.ara=R\.ara\.value;araDegisti\(\)/);
  assert.match(p, /R\.ara\.value='';S\.gelen\.ara='';araDegisti\(\)/);
});

/* araDegisti gerçek kodla: sahte zamanlayıcı + sayaçlar */
function araKur(gelen) {
  const k = { ciz: 0, yukle: [], zaman: [] };
  const S = { gelen: { ara: "", yol: null, liste: [], ...gelen } };
  const govde = "var araT=null;" + fonk("araNorm") + fonk("araDegisti") + "return araDegisti;";
  const zam = (fn, ms) => { k.zaman.push(ms); k.fn = fn; return 1; };
  const R = { konHata: { hidden: true, bos: 0 }, iki: { cikan: [], classList: { remove: (c) => R.iki.cikan.push(c) } } };
  const araDegisti = new Function("S", "R", "bosalt", "listeYol", "konusmaListeCiz", "konusmaListeYukle", "setTimeout", "clearTimeout", govde)(S, R, (e) => e.bos++, () => "Y:" + S.gelen.ara, () => k.ciz++, (x) => k.yukle.push(x), zam, () => {});
  return { S, R, k, araDegisti };
}
test("C5: yazarken yüklenenler hemen yerelde süzülür, 300 ms sonra sunucudan istenir (iskelet yok); temizleyince beklemeden; aynı yolsa istek yok", () => {
  const a = araKur({ yol: "Y:" });
  a.S.gelen.ara = "ker"; a.araDegisti();
  assert.equal(a.k.ciz, 1, "anında yerel çizim");
  assert.deepEqual(a.k.zaman, [300]);
  a.k.fn();
  assert.deepEqual(a.k.yukle, [false], "ilk sayfa (listeBastan değil: satırlar yanıta kadar yerinde)");
  // yanıt geldi (yol = ker), aynı değer yeniden: istek yok
  a.S.gelen.yol = "Y:ker"; a.araDegisti();
  assert.deepEqual(a.k.zaman, [300]);
  // temizle: 0 ms
  a.S.gelen.ara = ""; a.araDegisti();
  assert.deepEqual(a.k.zaman, [300, 0]);
  // zamanlayıcı dolunca yol yine aynıysa (başka istek yetişti) istek gitmez
  a.S.gelen.yol = "Y:"; a.k.fn();
  assert.deepEqual(a.k.yukle, [false]);
  assert.doesNotMatch(fonk("araDegisti"), /listeBastan|iskeletCiz/);
  assert.equal(a.R.konHata.hidden, true);
});

test("C5 inceleme B2: arama isteği düştükten sonra yeni arama yazılınca eski hata kalkar (yanıtta liste kaymaz); aynı yolsa dokunulmaz", () => {
  const a = araKur({ yol: null, ara: "mehmet" });
  a.R.konHata.hidden = false;
  a.S.gelen.ara = "mehme"; a.araDegisti();
  assert.deepEqual([a.R.konHata.hidden, a.R.konHata.bos, a.R.iki.cikan], [true, 1, ["cb-gelen-hatali"]]);
  assert.deepEqual(a.k.zaman, [300]);
  // yüklü yol şimdiki yolsa (ör. "Daha fazlasını yükle" hatası, arama aynı) hata yerinde kalır
  const b = araKur({ yol: "Y:kerem", ara: "kerem" });
  b.R.konHata.hidden = false; b.araDegisti();
  assert.deepEqual([b.R.konHata.hidden, b.R.konHata.bos], [false, 0]);
});

test("C5: sunucu aradıysa (yanıtta ara:true) yerel süzme yok, 'yüklenenlerde bulunamadı' yok; yanıt beklenirken 'Tüm konuşmalarda aranıyor…'", () => {
  for (const [, en] of DIL) {
    const liste = Array.from({ length: 50 }, (_, i) => ({ id: i }));
    // sunucu aradı, sonuç yok
    const s = kur({ en, gelen: { ara: "zzzz", liste: [], devam: false, araYol: "Y:zzzz" } });
    const li = s.bosDurum();
    assert.equal(li.hepsi((x) => x.tagName === "P")[0].textContent, en ? "No conversations match your search." : "Aramana uyan konuşma yok.");
    assert.deepEqual(li.hepsi((x) => x.tagName === "BUTTON").map((x) => x.textContent), en ? ["Clear search"] : ["Aramayı temizle"]);
    // sunucu aradı, devamı var ama bu sayfada sonuç yok (olamaz ama güvenli): yine "yüklenenlerde" denmez
    const s1 = kur({ en, gelen: { ara: "zzzz", liste, devam: true, araYol: "Y:zzzz" } });
    assert.notEqual(s1.bosDurum().hepsi((x) => x.tagName === "P")[0].textContent, en ? "Not found in the 50 loaded conversations." : "Yüklenen 50 konuşmada bulunamadı.");
    // yanıt bekleniyor (yüklü yol eski arama): tek satır durum, düğme yok. İnceleme B3: Bu bot görünümünde kapsam "bu botun"
    // (Tüm konuşmalar ayrı görünümün adı); Tüm konuşmalar görünümünde eski metin
    const s2 = kur({ en, gelen: { ara: "zzzz", liste, devam: true, yol: "Y:zz", araYol: "Y:zz" } });
    const li2 = s2.bosDurum();
    assert.equal(li2.hepsi((x) => x.tagName === "P")[0].textContent, en ? "Searching all of this bot's conversations…" : "Bu botun bütün konuşmalarında aranıyor…");
    assert.equal(li2.hepsi((x) => x.tagName === "BUTTON").length, 0);
    assert.equal(li2.className, "bos cb-kon-bos");
    const s2t = kur({ en, tum: true, gelen: { ara: "zzzz", liste, devam: true, yol: "Y:zz", araYol: "Y:zz" } });
    assert.equal(s2t.bosDurum().hepsi((x) => x.tagName === "P")[0].textContent, en ? "Searching all conversations…" : "Tüm konuşmalarda aranıyor…");
    // araYol başka aramanınsa sunucu aramış sayılmaz → yerel yedek (eski worker gibi)
    const s3 = kur({ en, gelen: { ara: "zzzz", liste, devam: true, araYol: "Y:baska" } });
    assert.equal(s3.bosDurum().hepsi((x) => x.tagName === "P")[0].textContent, en ? "Not found in the 50 loaded conversations." : "Yüklenen 50 konuşmada bulunamadı.");
  }
  const kc = fonk("konusmaListeCiz");
  assert.match(kc, /var l=q&&!sunucuAradi\(\)\?S\.gelen\.liste\.filter\(/, "sunucu süzdüyse liste olduğu gibi (e-posta eşleşmesi yerelde düşmez)");
  assert.match(fonk("sunucuAradi"), /return !!S\.gelen\.araYol&&S\.gelen\.araYol===listeYol\(0\)/);
  assert.match(fonk("araBekliyor"), /return !!araNorm\(S\.gelen\.ara\)&&S\.gelen\.yol!==listeYol\(0\)/);
});

/* konusmaListeYukle gerçek kodla: istek sahte, çizim sayaçlı */
function yukKur({ ara = "", liste = [], yanit }) {
  const k = { ciz: 0, hata: [], bildir: 0 };
  const S = { bot: { id: 5 }, tas: { ozet: null }, gelen: { ara, liste, devam: false, sayfa: 1, yuk: false, yol: null, araYol: null } };
  const R = { konListe: { isConnected: true, removeAttribute() {}, querySelector() { return null; } }, konHata: { hidden: true }, iki: null, ilk: null };
  const govde = ["var SAYFA=50;", fonk("araNorm"), fonk("araGonder"), fonk("filtreSorgu"), fonk("listeYol"), fonk("konAnah"), fonk("sayfaSay"), fonk("konusmaListeYukle"), "return {yukle:konusmaListeYukle,listeYol:listeYol};"].join("\n");
  const o = new Function("S", "R", "ARA_MAX", "tumMu", "istek", "genelYol", "hataBildir", "listeHataCiz", "konusmaListeCiz", "listeTazele", "tekrarOdakVer", "durumDugmesi", "bosalt", "tumOzAl", "ozArt", "bekleyenFark", govde)(
    S, R, 80, () => false, () => Promise.resolve(yanit), (j) => j.status === 401, () => k.bildir++, (j, d) => k.hata.push(d), () => k.ciz++, () => {}, () => {}, () => null, () => {}, () => {}, () => {}, () => {});
  return { S, k, ...o };
}
const bekle = () => new Promise((r) => setTimeout(r, 0));
test("C5: yanıtta ara:true → liste sunucu sonucu (araYol); ara:true yoksa (eski worker) yerel yedek; arama isteği düşerse liste yerinde, hata bölmesi yok", async () => {
  const sun = yukKur({ ara: "kerem", yanit: { ok: true, konusmalar: [{ id: 70 }], devam: null, ara: true } });
  sun.yukle(false); await bekle();
  assert.equal(sun.S.gelen.yol, "/gen/bot/5/konusmalar?ara=kerem");
  assert.equal(sun.S.gelen.araYol, sun.S.gelen.yol);
  assert.deepEqual(sun.S.gelen.liste.map((x) => x.id), [70]);
  const eski = yukKur({ ara: "kerem", yanit: { ok: true, konusmalar: [{ id: 1 }, { id: 2 }], devam: 50 } });
  eski.yukle(false); await bekle();
  assert.equal(eski.S.gelen.araYol, null, "eski worker: ara:true yok → yerel süzme");
  assert.equal(eski.S.gelen.yol, "/gen/bot/5/konusmalar?ara=kerem");
  // yüklü liste aramasız (araYol yok): yerel yedek
  const dus = yukKur({ ara: "kerem", liste: [{ id: 1 }], yanit: { ok: false, status: 500, error: "internal" } });
  dus.yukle(false); await bekle();
  assert.deepEqual(dus.k.hata, [], "hata bölmesi açılmaz");
  assert.equal(dus.k.ciz, 1, "yüklenenlerde yerel süzme");
  assert.equal(dus.S.gelen.araYol, null);
  assert.equal(dus.S.gelen.yol, "/gen/bot/5/konusmalar?ara=kerem", "'aranıyor' durumunda takılmaz");
  assert.deepEqual(dus.S.gelen.liste.map((x) => x.id), [1]);
  // arama yokken ya da liste boşken hata eskisi gibi yerinde; 401 genel yolda
  const h1 = yukKur({ ara: "", liste: [{ id: 1 }], yanit: { ok: false, status: 500 } }); h1.yukle(false); await bekle();
  assert.deepEqual(h1.k.hata, [false]);
  const h2 = yukKur({ ara: "kerem", liste: [], yanit: { ok: false, status: 500 } }); h2.yukle(false); await bekle();
  assert.deepEqual(h2.k.hata, [false]);
  const h3 = yukKur({ ara: "kerem", liste: [{ id: 1 }], yanit: { ok: false, status: 401 } }); h3.yukle(false); await bekle();
  assert.deepEqual([h3.k.hata.length, h3.k.bildir], [0, 1]);
});

test("C5 inceleme B2: yüklü liste başka bir aramanın sunucu sonucuysa düşen istekte yerel süzme yok — liste bırakılır, hata yerinde 'Yeniden dene'", async () => {
  // "kerem" sunucuda arandı (1 sonuç), "mehmet" isteği 500: Kerem listesinde süzüp "Aramana uyan konuşma yok" demez
  const b2 = yukKur({ ara: "mehmet", liste: [{ id: 70 }], yanit: { ok: false, status: 500, error: "internal" } });
  b2.S.gelen.araYol = "/gen/bot/5/konusmalar?ara=kerem"; b2.S.gelen.yol = b2.S.gelen.araYol; b2.S.gelen.devam = 50;
  b2.yukle(false); await bekle();
  assert.deepEqual(b2.k.hata, [false], "kodlu hata yerinde (listeHataCiz)");
  assert.equal(b2.k.ciz, 0, "yerel süzme çizimi yok");
  assert.deepEqual([b2.S.gelen.liste.length, b2.S.gelen.devam, b2.S.gelen.araYol, b2.S.gelen.yol], [0, false, null, null]);
  // arama temizlenirken (aramasız liste isteği) düşerse de eski arama sonuçları süzülmemiş liste gibi kalmaz
  const b2t = yukKur({ ara: "", liste: [{ id: 70 }], yanit: { ok: false, status: 500 } });
  b2t.S.gelen.araYol = "/gen/bot/5/konusmalar?ara=kerem";
  b2t.yukle(false); await bekle();
  assert.deepEqual([b2t.k.hata, b2t.S.gelen.liste.length, b2t.S.gelen.araYol], [[false], 0, null]);
  // "Daha fazlasını yükle" (devam) düşerse eskisi gibi: liste yerinde, hata altta
  const b2d = yukKur({ ara: "kerem", liste: [{ id: 70 }], yanit: { ok: false, status: 500 } });
  b2d.S.gelen.araYol = "/gen/bot/5/konusmalar?ara=kerem"; b2d.S.gelen.devam = 50;
  b2d.yukle(true); await bekle();
  assert.deepEqual([b2d.k.hata, b2d.S.gelen.liste.length], [[true], 1]);
});

/* konusmaListeCiz'in başı gerçek kodla: aramasizBekliyor (B1/B4) */
function cizKur(gelen, tum = false) {
  const k = { isk: 0 };
  const S = { gelen: { ara: "", liste: [], devam: false, durum: "", kanal: "", araYol: null, ...gelen }, tum: { bot: "" } };
  const R = { konListe: {}, konHata: { hidden: true }, araN: { textContent: "x" } };
  const bas = fonk("konusmaListeCiz").split("\n").slice(0, 6).join("\n") + "\n  return 'devam';}";
  const govde = [fonk("araNorm"), fonk("aramasizBekliyor"), fonk("ilkKullanim"), bas, "return {ciz:konusmaListeCiz,ilk:ilkKullanim};"].join("\n");
  const o = new Function("S", "R", "tumMu", "listeYol", "iskeletCiz", govde)(S, R, () => tum, () => "Y:" + S.gelen.ara, () => k.isk++);
  return { S, R, k, ...o };
}
test("C5 inceleme B1/B4: arama temizlenince eski sunucu sonucu (0 ya da n satır) yerine iskelet; 'Henüz konuşma yok' (ilk kullanım) çıkmaz", () => {
  assert.match(fonk("konusmaListeCiz"), /^\n  function konusmaListeCiz\(\)\{\n\s*if\(!R\.konListe\)return;\n\s*\/\*[^\n]*\n[^\n]*\*\/\n\s*if\(aramasizBekliyor\(\)&&R\.konHata\.hidden\)\{iskeletCiz\(\);if\(R\.araN\)R\.araN\.textContent='';return\}\n/);
  // "zzzz" sunucuda 0 sonuç, sonra Esc / Aramayı temizle: liste boş, süzgeç yok
  const b1 = cizKur({ ara: "", liste: [], araYol: "Y:zzzz", yol: "Y:zzzz" });
  assert.equal(b1.ilk(), false, "sunucuda süzülmüş boş liste ilk kullanım değil");
  assert.equal(b1.ciz(), undefined, "erken dönüş");
  assert.deepEqual([b1.k.isk, b1.R.araN.textContent], [1, ""]);
  // sonuçlu aramadan sonra temizleme (B4): eski satırlar süzülmemiş liste gibi durmaz
  const b4 = cizKur({ ara: "", liste: [{ id: 1 }, { id: 2 }], araYol: "Y:kerem", yol: "Y:kerem" });
  assert.equal(b4.ciz(), undefined);
  assert.equal(b4.k.isk, 1);
  // arama isteği düşmüş (liste bırakıldı, yol yok), sonra arama temizlendi: ilk kullanım değil, iskelet
  const b2 = cizKur({ ara: "", liste: [], araYol: null, yol: null });
  assert.deepEqual([b2.ilk(), b2.ciz(), b2.k.isk], [false, undefined, 1]);
  // hata bölmesi açıkken iskelet çizilmez (hata yerinde kalır)
  const hk = cizKur({ ara: "", liste: [], araYol: null, yol: null }); hk.R.konHata.hidden = false;
  assert.deepEqual([hk.ciz(), hk.k.isk], ["devam", 0]);
  // aramasız liste geldi (araYol null): gerçekten boşsa ilk kullanım; aramayı değiştirirken (q dolu) iskelet yok, yerel anlık süzme sürer
  const bos = cizKur({ ara: "", liste: [], araYol: null, yol: "Y:" });
  assert.equal(bos.ilk(), true);
  assert.equal(bos.ciz(), "devam");
  const yaz = cizKur({ ara: "mehmet", liste: [{ id: 1 }], araYol: "Y:kerem", yol: "Y:kerem" });
  assert.deepEqual([yaz.ciz(), yaz.k.isk], ["devam", 0]);
  // aynı aramanın sonucu: iskelet yok
  const ayni = cizKur({ ara: "kerem", liste: [], araYol: "Y:kerem", yol: "Y:kerem" });
  assert.deepEqual([ayni.ciz(), ayni.k.isk], ["devam", 0]);
});

/* ---------- C3-2 / C3-4 lead'ler ---------- */
test("C3-2: lead satırında 'Konuşmayı aç' (konusma_id varsa); Bu bot görünümüne geçer, segment güncellenir, konuşma açılır, odak kaybolmaz", () => {
  const t = fonk("leadTabloCiz");
  // C18: metin span'da (kartta görsel gizli, ikon kalır); erişilebilir ad aynı
  assert.match(t, /var kon=x\.konusma_id\?dugme\('btn-metin btn-kucuk cb-lead-konusma',null,function\(b\)\{leadKonusmaAc\(x,b,sel\)\},\{ik:'sohbet','data-ipucu':T\('Konuşmayı aç','Open conversation'\)\}\):null;/); // C18 inceleme 8: ikon hâlinde ipucu
  assert.match(t, /if\(kon\)\{kon\.appendChild\(h\('span',\{class:'cb-lead-konusma-m',text:T\('Konuşmayı aç','Open conversation'\)\}\)\);kon\.appendChild\(sr\(': '\+\(x\.ad\|\|x\.eposta\|\|x\.telefon\|\|'lead'\)\)\)\}/, "aynı adlı düğmeler satır adıyla ayrışır");
  assert.match(t, /h\('td',\{class:'ck-tablo__eylem cb-td-sil'\},h\('span',\{class:'cb-lead-eylem'\},kon,sil\)\)/);
  const a = fonk("leadKonusmaAc");
  assert.match(a, /S\.gelen\.durum='';S\.gelen\.liste=\[\];S\.gelen\.devam=false;\s*var x=R\.gelenUst&&R\.gelenUst\.querySelector\('input\[name="cb-gelen-gor"\]\[value="konusmalar"\]'\);if\(x\)x\.checked=true;\s*gorSec\('konusmalar'\);konusmaSec\(\{id:id\}\);/);
  assert.match(a, /if\(odakKayip\(\)&&R\.detayPane\)\{R\.detayPane\.setAttribute\('tabindex','-1'\);R\.detayPane\.focus\(\)\}/);
  assert.match(KURAL, /\.cb-lead-eylem\{display:flex;align-items:center;justify-content:flex-end;gap:var\(--s1\)\}/);
});

/* inceleme: 90 günlük temizlik konuşmayı siler ama lead konusma_id'yi tutar → önce konuşma istenir; yoksa lead listesinde kalınır */
function leadAcKur(cevap) {
  const k = { gor: [], sec: [], uyari: [], hata: [], mesgul: [] };
  const S = { bot: { id: 5 }, gelen: { gor: "leadler", durum: "bekleyen", liste: [{ id: 1 }], devam: true } };
  const R = { gelenUst: null, detayPane: null };
  let bekle; const istek = (yol) => { k.yol = yol; return { then(fn) { bekle = () => fn(cevap); } }; };
  const fn = new Function("d", "T", "S", "R", "api", "istek", "eylemHata", "geriBildir", "gorSec", "konusmaSec", "odakKayip",
    fonk("leadKonusmaAc") + "return leadKonusmaAc;");
  const ac = fn(DOC, (tr) => tr, S, R, { mesgul: (b, m) => { k.mesgul.push(m); return () => k.mesgul.push("bitti"); } }, istek,
    (j) => k.hata.push(j), (m, t) => k.uyari.push([m, t]), (v) => { k.gor.push(v); S.gelen.gor = v; }, (x) => k.sec.push(x), () => false);
  return { ac, k, S, coz: () => bekle() };
}
test("C13 inceleme: 'Konuşmayı aç' önce konuşmayı ister — silinmişse lead listesinde kalır, düğme kalkar, odak durum seçicisine; varsa 'Tümü' süzgeciyle açar", () => {
  // silinmiş (404)
  {
    const s = leadAcKur({ ok: false, error: "bulunamadi" });
    const td = new El("span"), b = td.appendChild(new El("button")), sel = new El("select");
    b.isConnected = true; b.remove = () => td.removeChild(b); sel.isConnected = true;
    const ld = { konusma_id: 31 };
    s.ac(ld, b, sel);
    assert.equal(s.k.yol, "/gen/bot/5/konusma/31");
    assert.deepEqual(s.k.mesgul, ["Açılıyor…"]);
    s.coz();
    assert.equal(ld.konusma_id, null, "yeniden çizimde düğme çıkmaz");
    assert.equal(td.children.length, 0, "düğme kalktı");
    assert.equal(DOC.activeElement, sel, "odak satırda kalır");
    assert.deepEqual(s.k.gor, [], "görünüm değişmez");
    assert.equal(s.k.uyari[0][1], "uyari");
    assert.match(s.k.uyari[0][0], /artık yok/);
  }
  // başka hata: genel hata yolu, görünüm değişmez
  {
    const s = leadAcKur({ ok: false, error: "sunucu" });
    const b = new El("button"); b.isConnected = true;
    const ld = { konusma_id: 31 };
    s.ac(ld, b, null); s.coz();
    assert.equal(s.k.hata.length, 1); assert.equal(ld.konusma_id, 31); assert.deepEqual(s.k.gor, []);
  }
  // var: durum "Tümü", liste baştan, Bu bot + konuşma açılır
  {
    const s = leadAcKur({ ok: true, konusma: { id: 31 } });
    const b = new El("button"); b.isConnected = true;
    s.ac({ konusma_id: 31 }, b, null); s.coz();
    assert.equal(s.S.gelen.durum, ""); assert.deepEqual(s.S.gelen.liste, []); assert.equal(s.S.gelen.devam, false);
    assert.deepEqual(s.k.gor, ["konusmalar"]); assert.deepEqual(s.k.sec, [{ id: 31 }]);
  }
  // yanıt gelmeden görünüm değiştiyse hiçbir şey yapmaz
  {
    const s = leadAcKur({ ok: true });
    const b = new El("button"); b.isConnected = true;
    s.ac({ konusma_id: 31 }, b, null); s.S.gelen.gor = "konusmalar"; s.coz();
    assert.deepEqual(s.k.gor, []); assert.deepEqual(s.k.sec, []);
  }
});

test("C13 inceleme → C18: kart görünümünde (kap ≤759) eylemler adın üstüne binmez (ızgara alanı: eylemler [💬 sil] en alt satırda); Süz paneli 320'de taşmaz; tekerlek çip şeridini yatay kaydırır", () => {
  const m = blok("@container (max-width:759px)");
  assert.match(m, /grid-template-areas:"ana durum" "ilet ilet" "not eylem"/);
  assert.doesNotMatch(m, /cb-td-sil\{position:absolute/);
  assert.match(m, /\.cb-kok \.cb-lead-tablo\.ck-tablo--kart \.ck-tablo__eylem\{grid-area:eylem;justify-self:end\}/);
  assert.match(KURAL, /\.cb-suz-panel\{[^}]*min-width:min\(280px,calc\(100vw - 40px\)\);max-width:min\(360px,calc\(100vw - 40px\)\);/);
  const c = fonk("cipKaydir");
  assert.match(c, /s\.addEventListener\('wheel',function\(e\)\{if\(e\.ctrlKey\|\|!e\.deltaY\|\|Math\.abs\(e\.deltaX\)>=Math\.abs\(e\.deltaY\)\|\|s\.scrollWidth<=s\.clientWidth\)return;/);
  assert.match(c, /if\(s\.scrollLeft!==o\)e\.preventDefault\(\)\},\{passive:false\}\)/);
});

test("C3-4: lead süzgeci konuşma süzgeciyle aynı çip bileşeni (Yeni çipinde sayı); araç çubuğu dikeyde ortalı", () => {
  const l = fonk("leadlerCiz");
  assert.match(l, /\{d:'yeni',ad:T\('Yeni','New'\),rozet:R\.leadYeniR\}/);
  assert.match(l, /cip\.classList\.add\('cb-durum-cip'\);cipKaydir\(cip\);/);
  assert.match(l, /ust\.appendChild\(cip\);gelenRozetler\(\);/);
  assert.match(KURAL, /\.cb-lead-ust\{display:flex;flex-wrap:wrap;align-items:center;/);
  assert.match(KURAL, /\.cb-lead-d\{display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s2\)\}/);
  assert.match(KURAL, /\.cb-lead-ust>\.cb-durum-cip\{flex:0 1 auto;min-width:0\}/);
});

/* ---------- değişmeyenler ---------- */
test("Değişmeyen: sunucu filtre değerleri ve sorgu adları, okunmamış/bekleyen hesapları (ozArt, tumOzAl), lead durum uçları", () => {
  const p = fonk("listePaneCiz");
  for (const v of ["{d:'bekleyen',", "{d:'',", "{d:'okunmamis',", "{d:'devir',", "{d:'cozuldu',"]) assert.ok(p.includes(v), v);
  assert.match(fonk("filtreSorgu"), /if\(g\.durum\)q\.push\('filtre='\+g\.durum\);if\(g\.kanal\)q\.push\('kanal='\+g\.kanal\);if\(tumMu\(\)&&S\.tum\.bot\)q\.push\('bot='\+S\.tum\.bot\);/);
  assert.match(fonk("ozArt"), /if\(t\)\{t\[a\]=Math\.max\(0,\(t\[a\]\|\|0\)\+n\);/);
  assert.match(fonk("leadYol"), /q\.push\('durum='\+S\.gelen\.leadDurum\)/);
  assert.match(fonk("durumVarsayilan"), /S\.gelen\.durum=n==null\?\(tumMu\(\)\?'bekleyen':''\):\(n>0\?'bekleyen':''\)/);
});

/* ---------- ?v ---------- */
test("?v: chatbot.css f42, chatbot.js f45 (C14 ile arttı), paket p3; TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f68" defer'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7" defer'));
    assert.ok(!/chatbot\.css\?v=f(2\d|3\d|4[01])"|chatbot\.js\?v=f(2\d|3\d|4[0-4])"/.test(h));
    assert.equal((h.match(/\/chatbot\.css\?v=/g) || []).length, 1);
    assert.equal((h.match(/\/chatbot\.js\?v=/g) || []).length, 1);
  }
});
