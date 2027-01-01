// node --test src/chatbot-ux-c11.test.mjs — Chatbot UX C11 Üst kart, ⋯ Diğer ve kilit uyarısı (cbux YOL §1 C11): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: B-0/1 ⋯ Diğer menüsü (kit ck-acilir + data-ck-acilir-liste, sıra, ayraç, tehlike en altta, Botu sil taşındı),
// ≤768 iki satırlı üst kart ve şerit details özeti, Kaydet yeri aynı (K1); A-16/1 kilitliyken anahtar etiketi + aria-describedby (aktif
// değişmez); A-16/2 tek ck-uyari, öncelik, tek "Planları gör", eski kopyalar yok, Yeni bot nedeni uyarı; C0-2 Gelen/İstatistik'te
// şerit gizli + tek satır kota rozeti; C1-5 Gelen'de Tüm konuşmalar gizli + Tüm görünümünde seçici notu; Y3 ResizeObserver --cb-ust-h
// ve scroll-padding; B-9/2 seçici title; EN dar segment taşması; ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
// tas2-chatbot: ≥1024 sahne/panel yerleşimi bu dosyada
const TAS = oku("assets/tasarim-chatbot.css").replace(/\/\*[\s\S]*?\*\//g, "");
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
const medya = (kosul) => {
  const out = []; let i = 0;
  while ((i = KURAL.indexOf(`@media ${kosul}{`, i)) >= 0) {
    let j = i + `@media ${kosul}{`.length, d = 1; const bas = j;
    while (d && j < KURAL.length) { if (KURAL[j] === "{") d++; else if (KURAL[j] === "}") d--; j++; }
    out.push(KURAL.slice(bas, j - 1)); i = j;
  }
  return out.join("\n");
};
const DAR = medya("(max-width:768px)");
// tas2-chatbot: kart düzeni yalnız 769–1023; ≥1024'te denetimler tek şeritte (TAS), belge kaymaz
const GENIS = medya("(min-width:769px) and (max-width:1023px)");

/* ---------- küçük sahte DOM ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.children = []; this.l = {}; this._text = ""; this.className = ""; this.hidden = false; this.open = false; this.value = ""; this.checked = false; this.parentNode = null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === "id") this.id = String(v); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  appendChild(c) { if (c instanceof El) c.parentNode = this; this.children.push(c); return c; }
  addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
  click() { (this.l.click || []).forEach((fn) => fn({})); }
  focus() { DOC.activeElement = this; }
  get isConnected() { return true; }
  set textContent(v) { this.children = []; this._text = String(v); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  get classList() { const e = this; const l = () => e.className.split(" ").filter(Boolean);
    return { add(x) { if (!l().includes(x)) e.className = (e.className + " " + x).trim(); }, remove(x) { e.className = l().filter((y) => y !== x).join(" "); }, contains(x) { return l().includes(x); },
      toggle(x, on) { if (on === undefined) on = !l().includes(x); if (on) this.add(x); else this.remove(x); } }; }
  hepsi(f, out = []) { for (const c of this.children) if (c instanceof El) { if (f(c)) out.push(c); c.hepsi(f, out); } return out; }
  sinif(x) { return this.hepsi((c) => c.className.split(" ").includes(x)); }
  querySelector(s) { const m = /^\.([\w-]+)$/.exec(s); assert.ok(m, "sahte querySelector yalnız .sınıf"); return this.sinif(m[1])[0] || null; }
}
class Metin { constructor(t) { this.textContent = String(t); } }
const DOC = { createElement: (t) => new El(t), createTextNode: (t) => new Metin(t), activeElement: null };

/* Gerçek parçalar (h, ekle, dugme, anahtar, dby, digerMenu, kilit*, kota*, ustBaglam) sahte DOM'da çalışır; botAyarAc (C14 diyaloğu) sahte */
function kur({ en = false, kota = null, botlar = [{ id: 1 }], bot = 1, sekme = "cevaplar", tum = false, mod = "karma" } = {}) {
  DOC.activeElement = null;
  const T = (tr, enM) => (en ? enM : tr);
  const k = { onay: [], sil: [], tum: 0, sihirbaz: 0, sekmeSec: [], ust: 0, ayar: [] };
  const S = { kota, botlar, tas: { id: bot, ad: "Mağaza asistanı", mod }, sekme };
  const R = {};
  const govde = [
    "var uid=0;function yid(p){return 'cb-'+(p||'x')+'-'+(++uid)}",
    "function f(s,p){return String(s).replace(/\\{(\\w+)\\}/g,function(m,kk){return p&&p[kk]!=null?String(p[kk]):m})}",
    "function bosalt(e){e.children=[];e._text=''}",
    "var MODLAR=[{d:'hazir',ad:T('Hazır cevap','Quick replies')},{d:'ai',ad:'AI'},{d:'karma',ad:T('Karma','Mixed')}];",
    fonk("h"), fonk("ekle"), fonk("dby"), fonk("dugme"), fonk("anahtar"), fonk("sinirDisi"), fonk("limitDolu"),
    fonk("digerMenu"), fonk("botLimitKilit"), fonk("kilitDurum"), fonk("kilitCiz"), fonk("aktifEtiketYaz"),
    fonk("kotaOzet"), fonk("kotaRozetYaz"), fonk("seritOzetYaz"), fonk("ustBaglam"),
    "return {digerMenu:digerMenu,kilitDurum:kilitDurum,kilitCiz:kilitCiz,aktifEtiketYaz:aktifEtiketYaz,kotaOzet:kotaOzet,kotaRozetYaz:kotaRozetYaz,seritOzetYaz:seritOzetYaz,ustBaglam:ustBaglam,anahtar:anahtar,dugme:dugme,h:h};"].join("\n");
  const ikon = (ad) => { const s = new El("svg"); s.className = "cb-ikon"; s.setAttribute("data-ikon", ad); return s; };
  const ALAN = { ad: { i: new El("input") } };
  const fn = new Function("d", "T", "ikon", "api", "S", "R", "PLANLAR", "sayi", "ALAN", "onayla", "botSil", "tumAc", "sihirbaz", "kirli", "kaydet",
    "sekmeBirak", "sekmeSec", "tumMu", "botAdi", "ustYukseklikYaz", "window", "botAyarAc", govde);
  const o = fn(DOC, T, ikon, { bosMu: () => false }, S, R, en ? "/en/pricing" : "/fiyatlar", (n) => Number(n || 0).toLocaleString(en ? "en-US" : "tr-TR"), ALAN,
    (b, m, e, cb, tetik) => k.onay.push({ b, m, e, cb, tetik }), (btn) => k.sil.push(btn), () => k.tum++, () => k.sihirbaz++, () => false, () => Promise.resolve(true),
    () => true, (s) => { k.sekmeSec.push(s); S.sekme = s; }, () => tum, (b) => b.ad, () => k.ust++, {}, (t) => k.ayar.push(t));
  return { ...o, k, S, R, T, ALAN };
}
const DIL = [["tr", false], ["en", true]];
const ust = (s) => { // üst kartın kilit/anahtar/yeni-bot parçalarını kur
  s.R.kilit = new El("div"); s.R.aktif = s.anahtar(s.T("Bot açık", "Bot on"), true, () => {});
  s.R.yeniB = s.dugme("btn-cizgi cb-yeni-b", s.T("Yeni bot", "New bot"), () => {}, {});
  s.R.diger = s.digerMenu();
  return s;
};
const KOTA = { ai: { used: 412, limit: 1000 }, hazir: { used: 1870, limit: 5000 }, bot: { used: 1, limit: 3 } };

/* ---------- B-0/1 ⋯ Diğer menüsü ---------- */
test("B-0/1: ⋯ Diğer kit ck-acilir + data-ck-acilir-liste; öğeler Yeni bot, Tüm konuşmalar, Bot ayarları…, ayraç, Botu sil (tehlike, en altta)", () => {
  for (const [, en] of DIL) {
    const s = kur({ en }); const m = s.digerMenu();
    assert.equal(m.className, "ck-acilir cb-diger");
    const [b, pan] = m.children;
    assert.equal(b.tagName, "BUTTON");
    assert.ok(b.hasAttribute("data-ck-acilir") && b.hasAttribute("data-ck-acilir-liste"), "kit §2.5 liste kipi");
    assert.equal(b.getAttribute("aria-controls"), pan.id);
    assert.equal(b.getAttribute("aria-expanded"), "false");
    assert.equal(b.className, "btn btn-cizgi cb-diger-b");
    assert.equal(b.textContent, en ? "More" : "Diğer");
    assert.equal(s.R.digerB, b);
    assert.equal(pan.className, "ck-acilir__panel cb-diger-panel");
    assert.equal(pan.hidden, true);
    // kit §8 kalıbı (inceleme B6): iki ul.ck-acilir__liste arasında hr.ck-acilir__ayrac; listelerde yalnız li
    assert.deepEqual(pan.children.map((x) => x.tagName + "." + x.className), ["UL.ck-acilir__liste", "HR.ck-acilir__ayrac", "UL.ck-acilir__liste"]);
    const [ul, , ul2] = pan.children;
    assert.equal(ul.getAttribute("aria-label"), en ? "Bot actions" : "Bot işlemleri");
    const li = [...ul.children, ...ul2.children];
    assert.ok(li.every((x) => x.tagName === "LI"));
    assert.deepEqual(li.map((x) => x.className), ["cb-dar-oge", "cb-dar-oge cb-tum-oge", "", ""]);
    // pasif Yeni bot'un görünür neden satırı öğenin hemen altında, başta gizli
    assert.equal(li[0].children[1], s.R.yeniNeden); assert.equal(s.R.yeniNeden.className, "cb-yeni-neden"); assert.equal(s.R.yeniNeden.hidden, true);
    const oge = li.map((x) => x.children[0]);
    assert.ok(oge.every((x) => x.tagName === "BUTTON" && x.getAttribute("type") === "button" && x.classList.contains("ck-acilir__oge")));
    assert.deepEqual(oge.map((x) => x.textContent), en ? ["New bot", "All conversations", "Bot settings…", "Delete bot"] : ["Yeni bot", "Tüm konuşmalar", "Bot ayarları…", "Botu sil"]);
    assert.deepEqual(oge.map((x) => x.children[0].getAttribute("data-ikon")), ["arti", "sohbet", "ayar", "cop"]);
    assert.ok(oge[3].classList.contains("ck-acilir__oge--tehlike"), "tehlike öğesi kit sınıfıyla");
    assert.ok(oge.slice(0, 3).every((x) => !x.classList.contains("ck-acilir__oge--tehlike")));
    assert.equal(s.R.yeniM, oge[0]); assert.equal(s.R.tumM, oge[1]);
  }
  // kit dinamik DOM'u bağlar (ck.baslat), ikonlar IK'da
  assert.match(fonk("ustCiz"), /var K=window\.ck;if\(K&&typeof K\.baslat==='function'\)K\.baslat\(R\.ust\);/);
  assert.match(JS, /,daha:'M6 12a1 1 0 1 1-2 0/); assert.match(JS, /,ayar:'M4 6h9/);
});

test("B-0/1 / B-1/5: Botu sil Cevaplar'ın dibinden menüye taşındı; aynı onay metni, odak tetikleyiciye (Diğer) döner", () => {
  const s = kur(); const m = s.digerMenu();
  const sil = m.children[1].children[2].children[0].children[0];
  sil.click();
  assert.equal(s.k.onay.length, 1);
  const o = s.k.onay[0];
  assert.equal(o.b, "“Mağaza asistanı” botunu sil?");
  assert.equal(o.m, "Bot, konuşmaları ve lead'leri kalıcı olarak silinir. Sitendeki kod çalışmayı bırakır.");
  assert.equal(o.e, "Botu sil");
  assert.equal(o.tetik, s.R.digerB, "onay kapanınca odak Diğer'e");
  o.cb(); assert.deepEqual(s.k.sil, [s.R.digerB]);
  assert.doesNotMatch(fonk("cevaplarCiz").replace(/\/\*[\s\S]*?\*\//g, ""), /Botu sil/);
  assert.equal((KOD.match(/T\('Botu sil','Delete bot'\)/g) || []).length, 2, "yalnız menü öğesi + onay düğmesi");
  assert.equal((JS.match(/dugme\('btn-metin cb-tehlike-metin'/g) || []).length, 1, "kalan tek metin tehlike düğmesi: Bu cevabı sil");
});

test("B-0/1: Tüm konuşmalar ve Bot ayarları… eylemleri; Bot ayarları… (C14) sekme değiştirmeden ayar diyaloğunu açar, tetik menü öğesi", () => {
  const s = kur({ sekme: "gelen" }); s.digerMenu();
  s.R.tumM.click(); assert.equal(s.k.tum, 1);
  const ayar = s.R.digerB.parentNode.children[1].children[0].children[2].children[0];
  assert.equal(ayar.getAttribute("aria-haspopup"), "dialog");
  ayar.click();
  assert.deepEqual(s.k.ayar, [ayar], "botAyarAc(menü öğesi): kit odak dönüşünü ⋯ Diğer'e çevirir");
  assert.deepEqual(s.k.sekmeSec, [], "Gelen'de kalır");
  const s2 = kur({ sekme: "cevaplar" }); s2.digerMenu();
  s2.R.digerB.parentNode.children[1].children[0].children[2].children[0].click();
  assert.equal(s2.k.ayar.length, 1); assert.deepEqual(s2.k.sekmeSec, []);
});

test("B-0/1: üst kart sırası ve ≥769/≤768 düzeni: Yeni bot + Tüm konuşmalar ≥769'da kartta, ≤768'de menüde; Kaydet yeri aynı (K1)", () => {
  const u = fonk("ustCiz");
  assert.match(u, /var satir1=h\('div',\{class:'cb-ust-1'\},\s*h\('div',\{class:'alan-k cb-bot-alan'\},h\('label',\{class:'etiket','for':selId,text:T\('Bot','Bot'\)\}\),sel,R\.tumNot\),\s*h\('div',\{class:'cb-yeni'\},R\.yeniB,R\.tumB\),\s*R\.kotaRozet,\s*digerMenu\(\),\s*h\('div',\{class:'cb-ust-eylem'\},akt,k2\)\);/);
  assert.match(u, /var k2=dugme\('btn-ana cb-kaydet-ust',T\('Kaydet','Save'\),function\(\)\{kaydet\(true\)\},\{'aria-describedby':d2Id,'data-durum':d2Id,'data-birincil':''\}\);/, "Kaydet: aynı sınıf ve tek data-birincil");
  assert.match(u, /R\.ust\.appendChild\(h\('div',\{class:'cb-ust-2'\},R\.rozetler,h\('div',\{class:'cb-ust-kaydet'\},d2\)\)\);/);
  // ≥769: menüde yalnız Bot ayarları + Botu sil; düğme yalnız ikon (ad görsel olarak gizli, erişilebilir ad kalır)
  // tas2-chatbot: 1024–1439'da şeride sığmayan Yeni bot + Tüm konuşmalar yine ⋯ menüsünde (düğmeleri gizli); hiçbir genişlikte ikisi birden kaybolmaz
  assert.match(KURAL, /@media \(min-width:769px\) and \(max-width:1023px\),\(min-width:1440px\)\{\.cb-dar-oge\{display:none\}\}/);
  const ara = TAS.slice(TAS.indexOf("@media (min-width:1024px) and (max-width:1439px){"));
  const aralik = ara.slice(0, ara.indexOf("@media", 1));
  assert.match(aralik, /\.cb-kok :is\(\.cb-yeni-b,\.cb-tum-b\)\{display:none\}/);
  assert.match(aralik, /\.cb-kok \.cb-diger \.cb-dar-oge:not\(\[hidden\]\)\{display:flex\}/);
  assert.match(medya("(min-width:769px)"), /\.cb-diger-b\{min-width:var\(--kontrol\);padding-inline:var\(--s2\)\}/);
  assert.match(medya("(min-width:769px)"), /\.cb-diger-ad\{position:absolute;width:1px;height:1px;/);
  // ≤768: iki satır ızgara; satır sarmalayıcıları display:contents (DOM sırası = görsel sıra); Yeni bot/Tüm kartta gizli
  assert.match(DAR, /\.cb-kok \.cb-ust\{grid-template-columns:auto minmax\(0,1fr\) auto;/);
  assert.match(DAR, /\.cb-ust-1,\.cb-ust-2,\.cb-ust-eylem\{display:contents\}/);
  assert.match(DAR, /(^|\s)\.cb-yeni\{display:none\}/);
  assert.match(DAR, /\.cb-kok \.cb-bot-alan\{grid-row:1;grid-column:1\/3/);
  assert.match(DAR, /\.cb-diger\{grid-row:1;grid-column:3;align-self:start\}/);
  assert.match(DAR, /\.cb-ust \.cb-anahtar\{grid-row:2;grid-column:1\}/);
  assert.match(DAR, /\.cb-rozetler\{grid-row:2;grid-column:2\/-1\}/);
  assert.match(DAR, /\.cb-ust:has\(\.cb-anahtar-kilit\) \.cb-rozetler\{grid-row:3;grid-column:1\/-1\}/, "uzun kilit etiketi: rozetler kendi satırına");
  assert.match(DAR, /\.cb-diger-b\{min-height:var\(--dokunma\)/);
  // menü paneli: sayfanın min-width:0 sıfırlaması kit genişliğini ezmesin (dar ekranda harf harf kırılma)
  assert.match(KURAL, /\.cb-kok \.cb-diger-panel\{min-width:min\(240px,calc\(100vw - var\(--s4\)\)\)\}/);
});

test("B-0/1: ≤768 mod + kota şeridi tek satırlık details özeti; ≥769 hep açık (özet gizli); dar ekrandaki seçim korunur", () => {
  const e = fonk("editorCiz");
  assert.match(e, /R\.serit=h\('details',\{class:'cb-serit-d'\},h\('summary',\{class:'cb-serit-ozet'\},R\.seritOzet,ikon\('asagi'\)\),h\('div',\{class:'cb-serit'\},R\.mod,R\.kota\)\);/);
  assert.match(e, /R\.serit\.addEventListener\('toggle',function\(\)\{if\(mqDar\.matches\)seritAcik=R\.serit\.open\}\);/);
  assert.match(e, /ana\.appendChild\(R\.ust\);ana\.appendChild\(R\.kilit\);ana\.appendChild\(R\.sekmeler\);ana\.appendChild\(R\.testYan\);ana\.appendChild\(R\.serit\);ana\.appendChild\(R\.panel\);/); // tas2-chatbot: sahne önde, sonra şerit ve panel
  assert.match(e, /ustCiz\(\);kotaCiz\(\);modCiz\(\);seritAcikYaz\(\);sekmeBaslikCiz\(\)/);
  assert.match(JS, /var mqDar=window\.matchMedia\?window\.matchMedia\('\(max-width:768px\)'\)/);
  assert.match(JS, /function seritAcikYaz\(\)\{if\(R\.serit\)R\.serit\.open=mqDar\.matches\?seritAcik:true\}/);
  assert.match(KURAL, /\.cb-serit-ozet\{display:none\}/);
  assert.match(DAR, /\.cb-serit-ozet\{display:flex;/);
  assert.match(DAR, /min-height:var\(--dokunma\)/);
  // özet metni: mod + kota; kota yoksa (deneme 0/0) yalnız mod
  for (const [, en] of DIL) {
    const s = kur({ en, kota: KOTA }); s.R.seritOzet = new El("span"); s.seritOzetYaz();
    assert.deepEqual(s.R.seritOzet.children.map((c) => [c.className, c.textContent]), en
      ? [["cb-serit-ozet-ad", "Answer mode: Mixed"], ["cb-serit-ozet-k", "AI 412/1,000 · Quick 1,870/5,000"]]
      : [["cb-serit-ozet-ad", "Cevap modu: Karma"], ["cb-serit-ozet-k", "AI 412/1.000 · Hazır 1.870/5.000"]]);
    const s2 = kur({ en, kota: { ai: { used: 0, limit: 0 }, hazir: { used: 0, limit: 0 }, deneme_bitti: true } }); s2.R.seritOzet = new El("span"); s2.seritOzetYaz();
    assert.equal(s2.R.seritOzet.children.length, 1, "0/0 kota yazılmaz");
  }
  assert.match(fonk("modCiz"), /acik\.textContent=m\?m\.acik:'';seritOzetYaz\(\)/, "mod değişince özet güncel");
});

/* ---------- A-16/2 tek uyarı + öncelik ---------- */
test("A-16/2: öncelik deneme bitti > sınır dışı > bot sınırı dolu > AI hakkı doldu > azalıyor (bilgi); yoksa uyarı yok", () => {
  const bot2 = [{ id: 1 }, { id: 2 }];
  const durum = (kota, bot = 1, botlar = bot2) => { const x = kur({ kota, bot, botlar }).kilitDurum(); return x && x.t; };
  const lim = { used: 2, limit: 1 };
  assert.equal(durum({ ...KOTA, bot: lim, uyari: "dolu", deneme_bitti: true }, 2), "deneme");
  assert.equal(durum({ ...KOTA, bot: lim, uyari: "dolu" }, 2), "sinir");
  assert.equal(durum({ ...KOTA, bot: lim, uyari: "dolu" }, 1), "limit");
  assert.equal(durum({ ...KOTA, uyari: "dolu" }), "ai-dolu");
  assert.equal(durum({ ...KOTA, uyari: "az" }), "ai-az");
  assert.equal(durum(KOTA), null);
  assert.equal(durum(null), null);
  const d = kur({ kota: { ...KOTA, deneme_bitti: true } }).kilitDurum();
  assert.equal(d.b, "Deneme süren bitti; bot şu an kapalı.", "deneme cümlesi aynen");
  assert.equal(kur({ en: true, kota: { ...KOTA, deneme_bitti: true } }).kilitDurum().b, "Your trial has ended; the bot is off for now.");
  assert.equal(d.kilit, true);
  assert.equal(kur({ kota: { ...KOTA, uyari: "az" } }).kilitDurum().m, "Bu ay 588 AI cevabın kaldı.");
});

test("A-16/2: tek ck-uyari ck-uyari--uyari, tek eylem 'Planları gör' (PLANLAR, 44 px); azalıyor tonsuz bilgi; uyarı yokken kap gizli", () => {
  for (const [, en] of DIL) {
    const s = ust(kur({ en, kota: { ...KOTA, uyari: "dolu" } }));
    s.kilitCiz();
    assert.equal(s.R.kilit.hidden, false);
    assert.equal(s.R.kilit.children.length, 1);
    const u = s.R.kilit.children[0];
    assert.equal(u.className, "ck-uyari ck-uyari--uyari cb-kilit-uyari");
    assert.equal(u.getAttribute("role"), "status"); assert.equal(u.getAttribute("data-kilit"), "ai-dolu");
    const [ik, gov] = u.children;
    assert.equal(ik.getAttribute("class"), "cb-ikon ck-ikon");
    assert.deepEqual(gov.children.map((c) => c.className), ["ck-uyari__baslik", "ck-uyari__metin", "ck-uyari__eylem"]);
    const a = gov.children[2].children;
    assert.equal(a.length, 1);
    assert.equal(a[0].tagName, "A"); assert.equal(a[0].className, "btn btn-cizgi cb-plan-b");
    assert.equal(a[0].getAttribute("href"), en ? "/en/pricing" : "/fiyatlar");
    assert.equal(a[0].textContent, en ? "See plans" : "Planları gör");
    assert.ok(!a[0].hasAttribute("data-birincil"), "amber yalnız Kaydet");
    assert.equal(s.k.ust, 1, "kart yüksekliği yeniden ölçülür");
    const az = ust(kur({ en, kota: { ...KOTA, uyari: "az" } })); az.kilitCiz();
    assert.equal(az.R.kilit.children[0].className, "ck-uyari cb-kilit-uyari", "azalıyor: tonsuz bilgi");
    const yok = ust(kur({ en, kota: KOTA })); yok.kilitCiz();
    assert.equal(yok.R.kilit.hidden, true); assert.equal(yok.R.kilit.children.length, 0);
  }
  assert.match(KURAL, /\.cb-plan-b\{min-height:var\(--dokunma\)\}/);
});

test("A-16/2: eski kopyalar kalktı (limit notu, sınır dışı satırı, kota bildirimi); kota değişince uyarı yeniden çizilir", () => {
  assert.doesNotMatch(KOD, /cb-uyari-satir|cb-kota-uyari|cb-limit'/);
  assert.doesNotMatch(KURAL, /cb-uyari-satir|cb-kota-uyari|\.cb-limit\b/);
  // ekranda tek yerde (kilitDurum); ikinci geçiş API hata eşlemesi (deneme_bitti yanıtı), uyarı kopyası değil
  assert.equal((KOD.match(/Deneme süren bitti; bot şu an kapalı\./g) || []).length, 2);
  assert.match(KOD, /if\(j\.error==='deneme_bitti'\)return T\('Deneme süren bitti; bot şu an kapalı\.'/);
  assert.equal((KOD.match(/'Plan sınırı dışında'/g) || []).length, 1);
  assert.doesNotMatch(fonk("kotaCiz"), /bildirim/);
  assert.match(fonk("kotaCiz"), /var k=S\.kota;if\(!k\)\{R\.kota\.hidden=true;kotaYan\(\);return\}/);
  assert.match(JS, /function kotaYan\(\)\{kotaRozetYaz\(\);seritOzetYaz\(\);kilitCiz\(\);karmaGecYaz\(\)\}/);
});

test("A-16/2: Yeni bot (kart + menü) devre dışıyken aria-disabled + nedeni uyarı; sınır açılınca ikisi de kalkar", () => {
  for (const [, en] of DIL) {
    const s = ust(kur({ en, kota: { ...KOTA, bot: { used: 3, limit: 3 } } }));
    s.kilitCiz();
    assert.equal(s.R.kilit.children[0].getAttribute("data-kilit"), "limit");
    assert.equal(s.R.kilit.children[0].children[1].children[1].textContent, en
      ? "Bot limit on your plan: 3. To add a new bot, upgrade your plan or delete one."
      : "Planın en çok 3 bota izin veriyor. Yeni bot eklemek için planını yükselt ya da bir botu sil.");
    for (const y of [s.R.yeniB, s.R.yeniM]) assert.equal(y.getAttribute("aria-disabled"), "true");
    // kart düğmesi uyarıya, menü öğesi hemen altındaki görünür neden satırına (+ uyarının ayrıntısı) bağlı (inceleme B2)
    const yn = s.R.yeniNeden;
    assert.equal(yn.hidden, false); assert.equal(yn.textContent, en ? "You've reached your bot limit" : "Bot sınırın doldu");
    assert.equal(s.R.yeniB.getAttribute("aria-describedby"), "cb-kilit-b cb-kilit-m");
    assert.equal(s.R.yeniM.getAttribute("aria-describedby"), yn.id + " cb-kilit-m");
    s.R.yeniM.click(); assert.equal(s.k.sihirbaz, 0, "devre dışı: sihirbaz açılmaz");
    s.S.kota = KOTA; s.kilitCiz();
    for (const y of [s.R.yeniB, s.R.yeniM]) { assert.ok(!y.hasAttribute("aria-disabled")); assert.ok(!y.hasAttribute("aria-describedby")); }
    assert.equal(yn.hidden, true);
    s.R.yeniM.click(); assert.equal(s.k.sihirbaz, 1);
  }
});

/* ---------- A-16/1 anahtar ---------- */
test("A-16/1: kilitliyken anahtar 'Bot açık · şu an çalışmıyor' + nedene aria-describedby; aktif verisi değişmez; kilit kalkınca geri", () => {
  for (const [, en] of DIL) {
    for (const [kota, botlar, bot, desc] of [[{ ...KOTA, deneme_bitti: true }, [{ id: 1 }], 1, "cb-kilit-b"], [{ ...KOTA, bot: { used: 2, limit: 1 } }, [{ id: 1 }, { id: 2 }], 2, "cb-kilit-b cb-kilit-m"]]) {
      const s = ust(kur({ en, kota, botlar, bot }));
      s.S.tas.aktif = true; s.kilitCiz();
      const ad = s.R.aktif.querySelector(".cb-anahtar-ad");
      assert.equal(ad.textContent, en ? "Bot on · not running right now" : "Bot açık · şu an çalışmıyor");
      assert.ok(s.R.aktif.classList.contains("cb-anahtar-kilit"));
      assert.equal(s.R.aktif.girdi.getAttribute("aria-describedby"), desc);
      assert.equal(s.R.aktif.girdi.checked, true, "anahtar açık kalır");
      assert.equal(s.S.tas.aktif, true, "aktif verisi değişmez");
      s.S.kota = KOTA; s.S.botlar = [{ id: 1 }, { id: 2 }]; s.S.tas.id = 1; s.kilitCiz();
      assert.equal(ad.textContent, en ? "Bot on" : "Bot açık");
      assert.ok(!s.R.aktif.classList.contains("cb-anahtar-kilit"));
      assert.ok(!s.R.aktif.girdi.hasAttribute("aria-describedby"));
    }
  }
  // bot sınırı dolu ya da AI hakkı doldu kilit değildir: etiket değişmez
  const s = ust(kur({ kota: { ...KOTA, uyari: "dolu" } })); s.kilitCiz();
  assert.equal(s.R.aktif.querySelector(".cb-anahtar-ad").textContent, "Bot açık");
});

/* ---------- C0-2 ---------- */
test("C0-2: Gelen ve İstatistik'te şerit + kanal rozetleri gizli, tek satır kota rozeti (ck-rozet); kilit uyarısı her sekmede", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, kota: KOTA }); s.R.kotaRozet = new El("span"); s.kotaRozetYaz();
    assert.equal(s.R.kotaRozet.textContent, en ? "AI 412/1,000 · Quick 1,870/5,000" : "AI 412/1.000 · Hazır 1.870/5.000");
    assert.equal(s.R.kotaRozet.hidden, false);
    assert.equal(s.R.kotaRozet.getAttribute("aria-label"), en ? "Replies this month: AI 412/1,000 · Quick 1,870/5,000" : "Bu ayki cevap hakkı: AI 412/1.000 · Hazır 1.870/5.000");
    const s0 = kur({ en }); s0.R.kotaRozet = new El("span"); s0.kotaRozetYaz();
    assert.equal(s0.R.kotaRozet.hidden, true);
  }
  assert.match(fonk("ustCiz"), /R\.kotaRozet=h\('span',\{class:'ck-rozet cb-kota-rozet'\}\);/);
  assert.match(KURAL, /\.cb-kota-rozet\{display:none/);
  assert.match(KURAL, /:is\(\.cb-duzen-gelen,\.cb-duzen-ist\) \.cb-kota-rozet:not\(\[hidden\]\)\{display:inline-flex/);
  // tas2-chatbot: cevap modu ve kota yalnız Cevaplar sekmesinde (YOL "Aşılan kurallar")
  assert.match(KURAL, /:is\(\.cb-duzen-gelen,\.cb-duzen-ist\) \.cb-rozetler\{display:none\}/);
  assert.ok(TAS.includes(".cb-duzen:not(.cb-duzen-cevap) .cb-serit-d{display:none}"));
  // kilit kabı (.cb-kilit) sekmeye göre gizlenmez
  assert.doesNotMatch(KURAL, /cb-duzen-(gelen|ist)[^{]*\.cb-kilit/);
  assert.doesNotMatch(TAS, /\.cb-kilit[^{]*\{[^}]*display:none/);
  // ustBaglam: sınıflar sekmeye göre
  for (const [sekme, beklenen] of [["gelen", ["cb-duzen-gelen"]], ["istatistik", ["cb-duzen-ist"]], ["cevaplar", ["cb-duzen-cevap"]], ["ai", []]]) {
    const s = kur({ sekme }); s.R.duzen = new El("div"); s.ustBaglam();
    assert.deepEqual(s.R.duzen.className.split(" ").filter(Boolean), beklenen);
  }
  assert.match(fonk("sekmeCiz"), /gelenDurdur\(\);\s*\/\*[^*]*\*\/\s*ustBaglam\(\);/);
  assert.match(fonk("sekmeSec"), /sekmeBaslikCiz\(\);ustBaglam\(\);/);
});

/* ---------- C1-5 ---------- */
test("C1-5: Gelen'de üst kartta 'Tüm konuşmalar' gizli (düğme + menü öğesi); Tüm görünümünde seçicinin altında not + aria-describedby", () => {
  assert.match(KURAL, /\.cb-duzen-gelen \.cb-tum-b,\.cb-duzen-gelen \.cb-tum-oge\{display:none\}/);
  assert.match(KURAL, /\.cb-tum-not\{display:none/);
  assert.match(KURAL, /\.cb-duzen-tum \.cb-tum-not\{display:block/);
  assert.match(fonk("ustCiz"), /R\.tumNot=h\('p',\{class:'ipucu cb-tum-not',id:yid\('tumnot'\),text:T\('Tüm botlar gösteriliyor','Showing all bots'\)\}\);/);
  for (const tum of [true, false]) {
    const s = kur({ sekme: "gelen", tum }); s.R.duzen = new El("div"); s.R.botSec = new El("select"); s.R.tumNot = new El("p"); s.R.tumNot.setAttribute("id", "cb-tumnot-9");
    s.ustBaglam();
    assert.equal(s.R.duzen.classList.contains("cb-duzen-tum"), tum);
    assert.equal(s.R.botSec.getAttribute("aria-describedby"), tum ? "cb-tumnot-9" : null);
  }
  const s = kur({ sekme: "cevaplar", tum: true }); s.R.duzen = new El("div"); s.R.botSec = new El("select"); s.R.tumNot = new El("p"); s.R.tumNot.setAttribute("id", "n");
  s.ustBaglam(); assert.equal(s.R.duzen.classList.contains("cb-duzen-tum"), false, "Tüm notu yalnız Gelen'de");
  assert.match(fonk("gelenIcCiz"), /if\(R\.tumIp\)R\.tumIp\.hidden=!tumMu\(\);\s*ustBaglam\(\);/);
  assert.match(fonk("tumRozet"), /rozetYaz\(R\.tumM,n,a\);/, "menü öğesinde de bekleyen sayısı");
});

/* ---------- Y3 ---------- */
test("Y3: ResizeObserver kart yüksekliğini --cb-ust-h'ye yazar; scroll-padding bundan hesaplanır (sabit 112/300 px kalktı)", () => {
  assert.match(JS, /var ustRO=window\.ResizeObserver\?new ResizeObserver\(function\(\)\{ustYukseklikYaz\(\)\}\):null,ustGozlenen=null;/);
  assert.match(JS, /function ustYukseklikYaz\(\)\{if\(!R\.ust\|\|!R\.ust\.isConnected\)return;var y=Math\.ceil\(R\.ust\.getBoundingClientRect\(\)\.height\);\s*if\(y\)d\.documentElement\.style\.setProperty\('--cb-ust-h',y\+'px'\)[;}]/); // C12 inceleme B2: ardından --cb-kilit-h
  assert.match(JS, /function ustGozle\(\)\{if\(ustGozlenen===R\.ust\)return;if\(ustRO\)\{if\(ustGozlenen\)ustRO\.unobserve\(ustGozlenen\);ustRO\.observe\(R\.ust\)\}ustGozlenen=R\.ust;ustYukseklikYaz\(\)\}/);
  assert.match(fonk("ustCiz"), /ustGozle\(\);\s*\}\s*$/);
  assert.match(GENIS, /html:has\(\.cb-ust\)\{scroll-padding-top:calc\(var\(--st-ust\) \+ var\(--s4\) \+ var\(--cb-ust-h,96px\) \+ var\(--s3\)\)\}/);
  assert.doesNotMatch(KURAL, /var\(--st-ust\) \+ (112|300)px/);
  assert.doesNotMatch(KOD, /\.style\.(?!setProperty)\w+\s*=/, "satır içi stil yok (yalnız CSS değişkeni)");
});

/* ---------- B-9/2 ---------- */
test("B-9/2: bot seçicinin title'ı seçili botun tam adı; dar ekranda seçici esner (flex 1 1 0)", () => {
  assert.match(fonk("ustCiz"), /sel\.value=String\(b\.id\);\s*\/\*[^*]*\*\/\s*var secOpt=sel\.options\[sel\.selectedIndex\];if\(secOpt\)sel\.title=secOpt\.text;/);
  assert.match(KURAL, /\.cb-bot-sec\{flex:1 1 0/);
});

/* ---------- EN dar ekran segment taşması ---------- */
test("EN: ≤560 Gelen segmenti yatay kaydırmaz; uzun etiket (All conversations 2) sözcükten kırılır, rozet alta iner", () => {
  const d560 = medya("(max-width:560px)");
  assert.match(d560, /\.cb-gelen-ust \.cb-seg-kap \.segment\{[^}]*grid-auto-columns:auto\}/);
  assert.doesNotMatch(d560, /\.cb-gelen-ust \.segment\{[^}]*overflow-x:auto/);
  assert.match(d560, /\.cb-kok \.cb-gelen-ust \.segment \.secim label\{flex-wrap:wrap;row-gap:var\(--s0\);white-space:normal;overflow-wrap:normal;text-wrap:balance;/);
});

/* ---------- iskelet ---------- */
test("iskelet: ≤768 üst kart 118 px, şerit tek satırlık özet (46 px); ölçülen ilk çizimle aynı yükseklik", () => {
  assert.match(DAR, /\.cb-isk-ust\{min-height:118px\}/);
  assert.match(DAR, /\.cb-isk-serit>\.ck-iskelet:first-child\{width:100%;height:46px;/);
  assert.match(DAR, /\.cb-isk-serit>\.ck-iskelet:last-child\{display:none\}/);
});

/* ---------- ?v ---------- */
test("?v: chatbot.css f42, chatbot.js f45 (C14 ile arttı), paket p3; TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f69" defer'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7" defer'));
    assert.ok(!/chatbot\.css\?v=f(2\d|3\d|4[01])"|chatbot\.js\?v=f(2\d|3\d|4[0-4])"/.test(h));
    assert.equal((h.match(/\/chatbot\.css\?v=/g) || []).length, 1);
    assert.equal((h.match(/\/chatbot\.js\?v=/g) || []).length, 1);
  }
});

/* ---------- inceleme düzeltmeleri (B1–B8, B10) ---------- */
test("inceleme B1/B2: menüde Botu sil tehlike renginde (studyo button{color:inherit} ezmez); pasif öğe soluk, not-allowed, fc'de GrayText", () => {
  assert.match(KURAL, /\.cb-diger-panel \.ck-acilir__oge--tehlike:not\(\[aria-disabled="true"\]\)\{color:var\(--danger\)\}/);
  assert.match(KURAL, /\.cb-diger-panel \.ck-acilir__oge\[aria-disabled="true"\]\{color:var\(--ink3\);cursor:not-allowed\}/);
  assert.match(KURAL, /\.cb-diger-panel \.ck-acilir__oge\[aria-disabled="true"\]:hover\{background:none\}/);
  assert.match(medya("(forced-colors:active)"), /\.cb-diger-panel \.ck-acilir__oge\[aria-disabled="true"\]\{color:GrayText\}/);
  assert.match(KURAL, /\.cb-kok \.cb-yeni-neden\{margin:0;/);
});

test("inceleme B7: sınır dışı bot seçiliyken Yeni bot uyarıya değil (botun neden çalışmadığını anlatır) kendi neden satırına bağlı", () => {
  for (const [, en] of DIL) {
    const s = ust(kur({ en, kota: { ...KOTA, bot: { used: 2, limit: 1 } }, botlar: [{ id: 1 }, { id: 2 }], bot: 2 }));
    s.kilitCiz();
    assert.equal(s.R.kilit.children[0].getAttribute("data-kilit"), "sinir");
    const yn = s.R.yeniNeden;
    assert.equal(yn.textContent, en ? "You've reached your bot limit" : "Bot sınırın doldu");
    for (const y of [s.R.yeniB, s.R.yeniM]) { assert.equal(y.getAttribute("aria-disabled"), "true"); assert.equal(y.getAttribute("aria-describedby"), yn.id); }
    // deneme bitti: uyarı nedeni anlatır, kart düğmesi ona bağlı; menü satırı "Deneme süren bitti"
    const d = ust(kur({ en, kota: { ...KOTA, deneme_bitti: true } })); d.kilitCiz();
    assert.equal(d.R.yeniB.getAttribute("aria-describedby"), "cb-kilit-b");
    assert.equal(d.R.yeniM.getAttribute("aria-describedby"), d.R.yeniNeden.id);
    assert.equal(d.R.yeniNeden.textContent, en ? "Your trial has ended" : "Deneme süren bitti");
  }
});

test("inceleme B3: içerik değişmeyince uyarı düğümü yeniden çizilmez (role=status yeniden okunmaz); değişince çizilir", () => {
  const s = ust(kur({ kota: { ...KOTA, deneme_bitti: true } }));
  s.kilitCiz(); const u = s.R.kilit.children[0];
  s.kilitCiz(); s.kilitCiz();
  assert.equal(s.R.kilit.children.length, 1); assert.equal(s.R.kilit.children[0], u, "aynı düğüm");
  s.S.kota = { ...KOTA, uyari: "dolu" }; s.kilitCiz();
  assert.notEqual(s.R.kilit.children[0], u); assert.equal(s.R.kilit.children[0].getAttribute("data-kilit"), "ai-dolu");
  s.S.kota = KOTA; s.kilitCiz();
  assert.equal(s.R.kilit.hidden, true); assert.equal(s.R.kilit.children.length, 0);
});

test("inceleme B5: kilitliyken anahtar kapatılınca etiket 'Bot açık' (ek yalnız açıkken); açılınca ek geri gelir; aria-describedby kalır", () => {
  for (const [, en] of DIL) {
    const s = ust(kur({ en, kota: { ...KOTA, deneme_bitti: true } })); s.kilitCiz();
    const ad = s.R.aktif.querySelector(".cb-anahtar-ad");
    s.R.aktif.girdi.checked = false; s.aktifEtiketYaz();
    assert.equal(ad.textContent, en ? "Bot on" : "Bot açık");
    assert.ok(!s.R.aktif.classList.contains("cb-anahtar-kilit"));
    assert.equal(s.R.aktif.girdi.getAttribute("aria-describedby"), "cb-kilit-b");
    s.R.aktif.girdi.checked = true; s.aktifEtiketYaz();
    assert.equal(ad.textContent, en ? "Bot on · not running right now" : "Bot açık · şu an çalışmıyor");
  }
  assert.match(fonk("ustCiz"), /anahtar\(T\('Bot açık','Bot on'\),!!b\.aktif,function\(v\)\{S\.tas\.aktif=v;aktifEtiketYaz\(\);degisti\(\)\}\)/);
});

test("inceleme B4: ≥769 Gelen/İstatistik'te kart tek satır; durum satırı gizlenip açılmaz, Bot açık'ın solunda; kayıtlıyken görsel gizli (role=status kalır)", () => {
  assert.doesNotMatch(KURAL, /\.cb-ust-2:has\(\.cb-durum-ust\[data-tur=ok\]\)\{display:none\}/);
  const G = ":is\\(\\.cb-duzen-gelen,\\.cb-duzen-ist\\) ";
  assert.match(GENIS, new RegExp(G + "\\.cb-ust\\{display:flex;flex-wrap:wrap;"));
  assert.match(GENIS, new RegExp(G + ":is\\(\\.cb-ust-1,\\.cb-ust-2\\)\\{display:contents\\}"));
  assert.match(GENIS, new RegExp(G + "\\.cb-ust-kaydet\\{order:1;margin-left:auto\\}"));
  assert.match(GENIS, new RegExp(G + "\\.cb-ust:has\\(\\.cb-durum-ust:not\\(\\[data-tur=ok\\]\\)\\) \\.cb-kota-rozet\\{display:none\\}"));
  // görsel gizli (display:none değil): canlı bölge erişilebilirlik ağacında kalır
  assert.match(GENIS, new RegExp(G + "\\.cb-ust-kaydet:has\\(\\.cb-durum-ust\\[data-tur=ok\\]\\)\\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\\(50%\\)"));
  assert.doesNotMatch(GENIS, /:is\(\.cb-duzen-gelen,\.cb-duzen-ist\) (?:\.cb-ust-2|\.cb-ust-kaydet|\.cb-durum-ust)[^{\s]*\{display:none\}/);
  // tas2-chatbot: ≥1024'te aynı kural her sekmede; kayıtlıyken yalnız görsel gizli
  assert.match(TAS, /\.cb-kok \.cb-ust-kaydet:has\(\.cb-durum-ust\[data-tur=ok\]\):not\(:focus-within\)\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/);
});

test("inceleme B8/B10: EN ≤560 'All' kısa adı (tam ad ekran okuyucuda); başlıklarda nokta yok (deneme cümlesi aynen)", () => {
  assert.match(JS, /\{d:'tum',ad:T\('Tüm konuşmalar','All conversations'\),kisa:EN\?'All':null,rozet:R\.tumGorR\}/);
  assert.match(fonk("segment"), /h\('span',\{class:'cb-seg-uzun',text:x\.ad\}\),h\('span',\{class:'cb-seg-kisa','aria-hidden':'true',text:x\.kisa\}\)/);
  assert.match(KURAL, /\.cb-seg-kisa\{display:none\}/);
  assert.match(medya("(max-width:560px)"), /\.cb-kok \.cb-seg-kisa\{display:inline\}/);
  assert.match(medya("(max-width:560px)"), /\.cb-kok \.cb-seg-uzun\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/);
  assert.equal(kur({ kota: { ...KOTA, uyari: "az" } }).kilitDurum().b, "AI cevap hakkın azalıyor");
  assert.equal(kur({ en: true, kota: { ...KOTA, uyari: "az" } }).kilitDurum().b, "You are running low on AI replies");
});
