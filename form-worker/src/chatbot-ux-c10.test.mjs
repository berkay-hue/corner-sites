// node --test src/chatbot-ux-c10.test.mjs — Chatbot UX C10 E-ticaret paketi: form ve panel (cbux YOL §1 C10): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: A-06/1 4 temel alan görünür + kapalı "Diğer mağaza bilgileri (7)" + Karma modda paket seçiliyken bilgi tabanı
// kapalı details; A-06/2a mağaza adı istemcide zorunlu (alan altı hata, C4 alanHata deseni); A-06/3 sayaç %90'dan sonra, uzun alan
// tam satır; A-06/4 sektörler ck-onay onay kutusu ızgarası; A-06/5 tek ad ve "Ör."; B-3/1 + B-3/3 paket paneli kit modalında (ck.modal.ac,
// tek birincil "Paketi ekle", odak ilk alana / tetikleyiciye, ≤768 alt sayfa); paket dosyasında yalnız temel:1 işareti; ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const PAKET = oku("assets/chatbot-paket.js");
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
const PK = (() => { const ctx = { window: {} }; vm.runInNewContext(PAKET, ctx); return ctx.window.SMC_CB_PAKET; })();
const jk = (x) => JSON.parse(JSON.stringify(x)); // vm bağlamının dizileri başka realm'de

/* ---------- küçük sahte DOM (tagName büyük harf; details/dialog/form olayları) ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.children = []; this.l = {}; this._text = ""; this.className = ""; this.hidden = false; this.open = false; this.value = ""; this.checked = false; this.parentNode = null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === "id") this.id = String(v); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  _cikar(c) { if (c.parentNode) { const p = c.parentNode; p.children.splice(p.children.indexOf(c), 1); c.parentNode = null; } }
  appendChild(c) { if (c instanceof El) { this._cikar(c); c.parentNode = this; } this.children.push(c); return c; }
  insertBefore(c, ref) { if (c instanceof El) this._cikar(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  removeChild(c) { this._cikar(c); return c; }
  get nextSibling() { if (!this.parentNode) return null; const k = this.parentNode.children; return k[k.indexOf(this) + 1] || null; }
  get isConnected() { return true; }
  addEventListener(t, fn, o) { (this.l[t] = this.l[t] || []).push({ fn, once: !!(o && o.once) }); }
  yay(t, e) { const l = this.l[t] || []; this.l[t] = l.filter((x) => !x.once); const ev = Object.assign({ prevented: false, preventDefault() { this.prevented = true; } }, e); l.forEach((x) => x.fn(ev)); return ev; }
  focus() { DOC.activeElement = this; }
  showModal() { this.open = true; }
  close(v) { this.open = false; this.returnValue = v || ""; this.yay("close"); }
  set textContent(v) { this.children = []; this._text = String(v); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  get classList() { const e = this; const l = () => e.className.split(" ").filter(Boolean);
    return { add(x) { if (!l().includes(x)) e.className = (e.className + " " + x).trim(); }, remove(x) { e.className = l().filter((y) => y !== x).join(" "); }, contains(x) { return l().includes(x); },
      toggle(x, on) { if (on === undefined) on = !l().includes(x); if (on) this.add(x); else this.remove(x); } }; }
  hepsi(f, out = []) { for (const c of this.children) if (c instanceof El) { if (f(c)) out.push(c); c.hepsi(f, out); } return out; }
  sinif(x) { return this.hepsi((c) => c.className.split(" ").includes(x)); }
  etiket(t) { return this.hepsi((c) => c.tagName === t.toUpperCase()); }
}
class Metin { constructor(t) { this.textContent = String(t); } }
const DOC = { createElement: (t) => new El(t), createTextNode: (t) => new Metin(t), activeElement: null, body: new El("body"), kayit: {},
  getElementById(id) { return this.kayit[id] || null; } };
const kayitla = (e) => { e.hepsi(() => true).concat([e]).forEach((x) => { if (x.id) DOC.kayit[x.id] = x; }); };
const cocuk = (e) => e.children.filter((c) => c instanceof El).map((c) => c.tagName.toLowerCase() + (c.className ? "." + c.className.split(" ")[0] : ""));

/* Gerçek form parçaları (paketForm, alanKutu, magazaDogrula, alanHata, dugme, paketPanelAc) sahte DOM'da çalışır */
function kur({ en = false, ck = true } = {}) {
  DOC.body = new El("body"); DOC.kayit = {}; DOC.activeElement = null;
  const T = (tr, enM) => (en ? enM : tr);
  const k = { duyur: [], paketEkle: [], modal: [] };
  const R = {}, S = { tas: { dil: en ? "en" : "tr" } };
  const govde = [
    "var uid=0;function yid(p){return 'cb-'+(p||'x')+'-'+(++uid)}",
    "function f(s,p){return String(s).replace(/\\{(\\w+)\\}/g,function(m,kk){return p&&p[kk]!=null?String(p[kk]):m})}",
    fonk("h"), fonk("ekle"), fonk("dugme"), fonk("ikonDugme"), fonk("sayac"), fonk("alanKutu"), fonk("alanHata"), fonk("hataSil"),
    fonk("paketSektorler"), fonk("paketForm"), fonk("magazaDogrula"), fonk("paketPanelAc"),
    "return {paketForm:paketForm,magazaDogrula:magazaDogrula,alanKutu:alanKutu,paketPanelAc:paketPanelAc};"].join("\n");
  const ikon = (ad) => { const s = new El("svg"); s.className = "cb-ikon"; s.setAttribute("data-ikon", ad); return s; };
  const win = ck ? { ck: { modal: { ac(dlg, tetik) { k.modal.push({ dlg, tetik }); dlg.showModal(); kayitla(dlg); dlg.addEventListener("close", () => tetik.focus(), { once: true }); } } } } : {};
  const fn = new Function("d", "T", "ikon", "api", "PK", "S", "R", "window", "canliDuyur", "kaydetAlan", "sayi", "paketEkle", "setTimeout", govde);
  const o = fn(DOC, T, ikon, { bosMu: () => false }, () => PK, S, R, win, (m) => k.duyur.push(m), () => {}, String,
    (deger, sektor) => k.paketEkle.push({ deger: { ...deger }, sektor: [...sektor], odak: DOC.activeElement }), (f) => f());
  return { ...o, k, R, T };
}
const DIL = [["tr", false], ["en", true]];

/* ---------- paket: yalnız temel:1 işareti ---------- */
test("paket: temel:1 yalnız 4 alanda (TR/EN aynı anahtarlar), alanlar() işareti taşır; alan anahtarları ve sırası aynı", () => {
  for (const dil of ["tr", "en"]) {
    const al = jk(PK.alanlar(dil));
    assert.deepEqual(al.map((a) => a.a), ["magaza", "takip_url", "kargo_firma", "kargo_gun", "kargo_ucret", "ucretsiz_kargo", "iade_gun", "odeme", "taksit", "iletisim", "saat"]);
    assert.deepEqual(al.filter((a) => a.temel).map((a) => a.a), ["magaza", "takip_url", "kargo_gun", "iletisim"]);
    assert.ok(al.every((a) => typeof a.temel === "boolean"));
  }
  // dosyada başka değişiklik yok: 'temel' yalnız 8 alan satırı + alanlar() eşlemesi + başlık yorumu
  assert.equal((PAKET.match(/temel: 1 \}/g) || []).length, 8);
  assert.equal((PAKET.match(/temel/g) || []).length, 8 + 2 + 2, "8 alan + eşlemede 2 + başlık yorumunda 2");
  assert.match(PAKET, /return \{ a: al\.a, etiket: al\.etiket, yer: al\.yer, max: al\.max, tur: al\.tur, temel: !!al\.temel \};/);
  assert.match(PAKET, /var YER_TUTUCU_RE = \/\\\[\[\^\\\]\]\*\\b\(yaz\|write\)\(\?=\[\\s,\.\\\]\]\)\[\^\\\]\]\*\\\]\/i;/);
});

/* ---------- A-06/1 ---------- */
test("A-06/1: 4 temel alan görünür; kalan 7 alan kapalı 'Diğer mağaza bilgileri (7)' (EN 'More store details (7)') içinde", () => {
  for (const [dil, en] of DIL) {
    const s = kur({ en }); const kap = s.paketForm({}, [], dil, {});
    assert.deepEqual(cocuk(kap), ["h3.cb-alt-baslik", "p.ipucu", "div.cb-paket-alanlar", "details.cb-sih-yedek", "details.cb-sih-yedek"]);
    const [, , temel, dg] = kap.children;
    assert.equal(temel.getAttribute("role"), "group");
    assert.equal(temel.getAttribute("aria-labelledby"), kap.children[0].getAttribute("id"));
    const ad = (g) => g.etiket("label").filter((l) => l.className === "etiket").map((l) => l.textContent);
    assert.deepEqual(ad(temel), en ? ["Store name", "Order tracking page", "Shipping and delivery time", "Contact details"] : ["Mağaza adı", "Sipariş takip sayfası", "Kargo ve teslimat süresi", "İletişim bilgileri"]);
    assert.ok(dg.classList.contains("cb-paket-diger"));
    assert.equal(dg.open, false, "kapalı gelir");
    const ozet = en ? "More store details (7)" : "Diğer mağaza bilgileri (7)";
    assert.equal(dg.children[0].tagName, "SUMMARY");
    assert.equal(dg.children[0].children[0].textContent, ozet);
    assert.equal(dg.children[1].getAttribute("aria-label"), ozet);
    assert.equal(dg.children[1].sinif("alan-k").length, 7);
  }
});

test("A-06/1: içindeki bir alan doluysa ya da önceden açıldıysa Diğer açık gelir; açık/kapalı durumu durum nesnesinde kalır", () => {
  const s = kur();
  assert.equal(s.paketForm({ saat: "09-18" }, [], "tr", {}).children[3].open, true);
  assert.equal(s.paketForm({ magaza: "Lina" }, [], "tr", {}).children[3].open, false, "temel alan Diğer'i açmaz");
  const durum = {}; const k1 = s.paketForm({}, [], "tr", durum);
  k1.children[3].open = true; k1.children[3].yay("toggle");
  assert.equal(durum.digerAcik, true);
  assert.equal(s.paketForm({}, [], "tr", durum).children[3].open, true);
});

test("A-06/1: Karma modda E-ticaret paketi seçiliyken bilgi tabanı kapalı 'Bilgi tabanı ekle (isteğe bağlı)' details; başka seçimde düz alan (yerinde değişir)", () => {
  const sih = fonk("sihirbaz");
  assert.match(sih, /var kbD=h\('details',\{class:'cb-sih-yedek cb-sih-bilgi'\},h\('summary',null,h\('span',\{class:'cb-sih-yedek-ad',text:T\('Bilgi tabanı ekle \(isteğe bağlı\)','Add a knowledge base \(optional\)'\)\}\),ikon\('asagi'\)\)\);/);
  assert.match(sih, /var ist=w\.sablon==='eticaret'&&paketVar\(\)\?kbD:b\.kok;if\(ist===kbEl\)return;/);
  assert.match(sih, /if\(ist===kbD\)\{kbD\.open=w\.bilgiAcik\|\|!!w\.bilgi\.trim\(\);p\.insertBefore\(kbD,sn\);kbD\.appendChild\(b\.kok\)\}/);
  assert.match(sih, /else\{p\.insertBefore\(b\.kok,sn\);p\.removeChild\(kbD\)\}/);
  assert.match(sih, /w\.sablon=o\.d;pf\.hidden=o\.d!=='eticaret';ozetSec\.textContent=secAd\(\);bilgiYerlestir\(\)/);
  assert.match(sih, /kbD\.addEventListener\('toggle',function\(\)\{w\.bilgiAcik=kbD\.open\}\);/);
  // yalnız Karma: AI modunda bilgi tabanı en üstte açık kalır, Hazır modda hiç yok (C9 düzeni)
  assert.match(sih, /if\(ai\)kutu\.appendChild\(yd\);\n[\s\S]*?else if\(w\.mod!=='hazir'\)\{\n\s+var kbD=/);
  // gerçek akış sahte DOM'da: yer değiştirme sırası (pf'den sonra, çubuktan önce)
  const kutu = new El("div"), pf = new El("div"), alan = new El("div"), alt = new El("div");
  alan.className = "alan-k"; kutu.appendChild(pf); kutu.appendChild(alan); kutu.appendChild(alt);
  const kbD = new El("details"); kbD.className = "cb-sih-yedek cb-sih-bilgi";
  const w = { sablon: "eticaret", bilgi: "", bilgiAcik: false };
  const yerlestirKaynak = sih.match(/bilgiYerlestir=function\(\)\{\n([\s\S]*?)\n          \};/)[1];
  const yer = new Function("w", "b", "kbD", "paketVar", "st", `var kbEl=st.el;var f=function(){${yerlestirKaynak}};f();st.el=kbEl;`);
  const st = { el: alan };
  yer(w, { kok: alan }, kbD, () => true, st);
  assert.deepEqual(cocuk(kutu), ["div", "details.cb-sih-yedek", "div"]); assert.equal(kbD.children[0], alan); assert.equal(kbD.open, false);
  w.sablon = "genel"; yer(w, { kok: alan }, kbD, () => true, st);
  assert.deepEqual(cocuk(kutu), ["div", "div.alan-k", "div"]);
  w.sablon = "eticaret"; w.bilgi = "Ürünlerimiz…"; yer(w, { kok: alan }, kbD, () => true, st);
  assert.equal(kbD.open, true, "yazı varsa açık");
});

/* ---------- A-06/2a ---------- */
test("A-06/2a: mağaza adı boşsa hata alanın altında (aria-invalid + odak), kapalı details içindeyse açılır; doluysa geçer (TR/EN)", () => {
  for (const [dil, en] of DIL) {
    const s = kur({ en }); const kap = s.paketForm({}, [], dil, {});
    kayitla(kap);
    const m = kap.magaza;
    assert.ok(m && m.inp.tagName === "INPUT");
    assert.equal(s.magazaDogrula(kap), false);
    assert.equal(m.hata.textContent, en ? "Enter your store name; it appears in the welcome message and replies." : "Mağaza adını yaz; karşılama mesajında ve cevaplarda görünür.");
    assert.equal(m.inp.getAttribute("aria-invalid"), "true");
    assert.equal(DOC.activeElement, m.inp);
    assert.ok(m.inp.getAttribute("aria-describedby").split(" ").includes(m.hata.getAttribute("id")), "hata alana bağlı");
    // yazınca hata kalkar (C4 hataSil)
    m.inp.value = "Lina"; m.inp.yay("input");
    assert.equal(m.inp.getAttribute("aria-invalid"), null); assert.equal(m.hata.textContent, "");
    assert.equal(s.magazaDogrula(kap), true);
    m.inp.value = "   "; assert.equal(s.magazaDogrula(kap), false, "yalnız boşluk sayılmaz");
  }
  // kapalı details (AI modundaki yedek bölüm) önce açılır
  const s = kur(); const kap = s.paketForm({}, [], "tr", {}); const dt = new El("details"); dt.appendChild(kap);
  s.magazaDogrula(kap); assert.equal(dt.open, true);
  assert.equal(s.magazaDogrula(null), true, "paket formu yoksa engellemez");
});

test("A-06/2a: sihirbaz 2. adımda yalnız E-ticaret paketi seçiliyse doğrular; diyalogda Paketi ekle aynı doğrulamadan geçer", () => {
  const sih = fonk("sihirbaz");
  assert.match(sih, /if\(w\.adim===2\)\{\n[^\n]*\n\s+if\(w\.sablon==='eticaret'&&!magazaDogrula\(pkf\)\)return;\n\s+w\.adim=3;ciz\(true\);return;\n\s+\}/);
  assert.match(sih, /pkf=paketForm\(w\.paket,w\.sektor,EN\?'en':'tr',w\.paketDurum\);pf\.appendChild\(pkf\)/);
  assert.match(sih, /var pkf=null,bilgiYerlestir=function\(\)\{\};/, "her çizimde sıfırlanır");
  assert.match(fonk("paketPanelAc"), /fm\.addEventListener\('submit',function\(e\)\{e\.preventDefault\(\);if\(magazaDogrula\(pf\)\)dlg\.close\('ekle'\)\}\);/);
  // POST gövdesi ve paket doldurma aynı
  assert.match(sih, /istek\('\/gen\/bot','POST',\{ad:w\.ad\.trim\(\),mod:w\.mod,dil:EN\?'en':'tr',sablon:eti\?'bos':\(w\.sablon==='eticaret'\?'genel':w\.sablon\)\}\)/);
  assert.match(sih, /if\(eti\)\{var pk=PK\(\)\.doldur\(EN\?'en':'tr',w\.paket,w\.sektor\);ek\.karsilama=pk\.karsilama;ek\.niyetler=pk\.niyetler;ek\.menu=pk\.menu\}/);
});

/* ---------- A-06/3 ---------- */
test("A-06/3: paket alanlarında sayaç yalnız %90 eşiğinden sonra (ipucusuz alanda alt satır da gizli); öteki alanlarda sayaç hep görünür", () => {
  const s = kur(); const kap = s.paketForm({}, [], "tr", {});
  const m = kap.magaza, alt = m.kok.sinif("alan-alt")[0], sy = m.kok.sinif("sayac")[0];
  assert.equal(sy.hidden, true); assert.equal(alt.hidden, true);
  m.inp.value = "x".repeat(53); m.inp.yay("input");
  assert.equal(sy.hidden, true, "53/60 < %90");
  m.inp.value = "x".repeat(54); m.inp.yay("input");
  assert.equal(sy.hidden, false); assert.equal(alt.hidden, false); assert.equal(sy.textContent, "54 / 60"); assert.ok(sy.classList.contains("sayac-uyari"));
  assert.equal(kap.sinif("sayac").filter((x) => !x.hidden).length, 1, "yalnız eşiği geçen alanın sayacı");
  // sayacEsik verilmeyen alan (ör. bot adı) eskisi gibi
  const b = s.alanKutu({ etiket: "Bot adı", max: 60, deger: "" });
  assert.equal(b.kok.sinif("sayac")[0].hidden, false); assert.equal(b.kok.sinif("alan-alt")[0].hidden, false);
});

test("A-06/3: uzun alanlar (url dışı, en az 100 karakter) satırın tamamını kaplar; her grupta kısalar önce (görsel sıra = Tab sırası)", () => {
  const s = kur(); const kap = s.paketForm({}, [], "tr", {});
  const ad = (g) => g.sinif("alan-k").map((x) => x.children[0].textContent + (x.classList.contains("cb-paket-uzun") ? "*" : ""));
  assert.deepEqual(ad(kap.children[2]), ["Mağaza adı", "Sipariş takip sayfası", "Kargo ve teslimat süresi*", "İletişim bilgileri*"]);
  assert.deepEqual(ad(kap.children[3].children[1]), ["Kargo firması", "Kargo ücreti", "İade süresi", "Çalışma saatleri", "Ücretsiz kargo koşulu*", "Ödeme yöntemleri*", "Taksit seçenekleri*"]);
  assert.match(KURAL, /\n\.cb-paket-alanlar>\.cb-paket-uzun\{grid-column:1\/-1\}/);
  // en çok 2 sütun: tam satır uzun alanlar auto-fit'in boş izi daraltmasını engeller; 732–768'de 3. sütun boş kalmasın (inceleme #3)
  assert.match(KURAL, /\n\.cb-paket-alanlar\{display:grid;gap:var\(--s2\) var\(--s3\);grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,max\(220px,calc\(\(100% - var\(--s3\)\)\/2\)\)\),1fr\)\)\}/);
});

test("İpucu: boş yerlerin [buraya yaz] kalacağını ve sonra nereden doldurulacağını söyler (TR/EN); yer tutucu tırnaksız (diyalog metniyle aynı)", () => {
  for (const [dil, en] of DIL) {
    const kap = kur({ en }).paketForm({}, [], dil, {});
    assert.equal(kap.children[1].textContent, en ? "Anything left blank stays as [write here]; you can fill it in later under Quick replies."
      : "Boş bıraktığın yerler [buraya yaz] olarak kalır; sonra Hazır cevaplar listesinden doldurursun.");
  }
  assert.doesNotMatch(fonk("paketForm"), /“\[|\]”/);
});

/* ---------- A-06/4 ---------- */
test("A-06/4: sektörler anahtar değil ck-onay onay kutusu ızgarası; seçim dizisi yerinde güncellenir, özet seçilenleri gösterir (TR/EN)", () => {
  for (const [dil, en] of DIL) {
    const s = kur({ en }); const sektor = [];
    const kap = s.paketForm({}, sektor, dil, {});
    const sd = kap.children[4];
    assert.ok(sd.classList.contains("cb-paket-sektor-d")); assert.equal(sd.open, false);
    const ad = en ? "Industry replies (optional)" : "Sektöre özel cevaplar (isteğe bağlı)";
    assert.equal(sd.children[0].children[0].textContent, ad);
    const fs = sd.children[1];
    assert.equal(fs.tagName, "FIELDSET"); assert.equal(fs.children[0].tagName, "LEGEND"); assert.equal(fs.children[0].className, "sr"); assert.equal(fs.children[0].textContent, ad);
    const izg = fs.children[1]; assert.equal(izg.className, "cb-paket-onaylar");
    const l = izg.children;
    assert.equal(l.length, 4);
    for (const x of l) { assert.equal(x.tagName, "LABEL"); assert.equal(x.className, "ck-onay"); const i = x.children[0]; assert.equal(i.getAttribute("type"), "checkbox"); assert.equal(i.getAttribute("role"), null, "switch değil"); }
    assert.deepEqual(l.map((x) => x.children[0].value), ["giyim", "kozmetik", "elektronik", "gida"]);
    l[0].children[0].checked = true; l[0].children[0].yay("change");
    l[3].children[0].checked = true; l[3].children[0].yay("change");
    assert.deepEqual(sektor, ["giyim", "gida"]);
    assert.equal(sd.children[0].children[1].textContent, en ? "Clothing, Food" : "Giyim, Gıda");
    l[0].children[0].checked = false; l[0].children[0].yay("change");
    assert.deepEqual(sektor, ["gida"]);
    assert.equal(s.paketForm({}, ["kozmetik"], dil, {}).children[4].open, true, "seçim varsa açık gelir");
  }
  assert.doesNotMatch(fonk("paketForm"), /anahtar\(|cb-paket-sira|kucuk:true/);
  assert.match(KURAL, /\n\.cb-paket-onaylar\{display:grid;gap:0 var\(--s4\);grid-template-columns:repeat\(auto-fill,minmax\(min\(100%,140px\),1fr\)\)\}/);
  assert.match(KURAL, /\n\.cb-paket-onaylar>\.ck-onay\{min-height:var\(--cb-d\);color:var\(--ink\);font:var\(--cb-f\)\}/);
  assert.doesNotMatch(KURAL, /\.cb-paket-sira/);
});

/* ---------- A-06/5 ---------- */
test("A-06/5: tek ad 'E-ticaret paketi' / 'E-commerce pack'; düğme 'E-ticaret paketini ekle'; hata metni aynı ada; 'Ör.' tek biçim", () => {
  assert.match(KOD, /ad:T\('E-ticaret paketi','E-commerce pack'\)/);
  assert.match(KOD, /dugme\('btn-cizgi cb-paket-ac',T\('E-ticaret paketini ekle','Add the e-commerce pack'\)/);
  assert.ok(JS.includes(`Hazır cevaplar bölümünden "E-ticaret paketini ekle" ile tekrar ekle.','The bot was created but the e-commerce replies were not saved; add them again with "Add the e-commerce pack" under Quick replies.'`));
  assert.doesNotMatch(JS, /hazır sistem|E-commerce ready system|Hazır paket ekle|ready-made pack|E-ticaret hazır paket/i);
  for (const [dil, en] of DIL) {
    const s = kur({ en }); const kap = s.paketForm({}, [], dil, {});
    const yer = kap.etiket("input").map((i) => i.getAttribute("placeholder")).filter((x) => x && x !== "https://…");
    assert.equal(yer.length, 10);
    for (const y of yer) assert.ok(en ? y.startsWith("e.g. ") : y.startsWith("Ör. "), y);
  }
  // paketteki metinler değişmedi (yalnız gösterimde büyür)
  assert.ok(PAKET.includes("yer: 'ör. Lina Butik'"));
});

/* ---------- B-3/1 + B-3/3 ---------- */
test("B-3/1: Cevaplar'daki paket düğmesi kit modalını açar (ck.modal.ac, tetik düğme); diyalog body'de, iskelet kit §9", () => {
  for (const [dil, en] of DIL) {
    const s = kur({ en }); const tetik = new El("button"); const pd = { deger: {}, sektor: [] };
    s.paketPanelAc(pd, tetik);
    assert.equal(s.k.modal.length, 1); const { dlg } = s.k.modal[0];
    assert.equal(s.k.modal[0].tetik, tetik);
    assert.equal(dlg.parentNode, DOC.body, "main#icerik dışında (panel.js birincil işaretini silmez)");
    assert.equal(dlg.className, "ck-modal cb-paket-dlg"); assert.equal(dlg.tagName, "DIALOG"); assert.equal(dlg.open, true);
    const fm = dlg.children[0];
    assert.equal(fm.tagName, "FORM"); assert.equal(fm.className, "ck-modal__ic cb-kok"); assert.equal(fm.getAttribute("method"), "dialog"); assert.ok(fm.hasAttribute("novalidate"));
    assert.deepEqual(cocuk(fm), ["div.ck-modal__bas", "div.ck-modal__govde", "div.ck-modal__ayak", "p.sr"]);
    const cn = fm.children[3];
    assert.equal(dlg.cbCanli, cn, "diyalogun kendi canlı bölgesi"); assert.equal(cn.getAttribute("role"), "status"); assert.equal(cn.getAttribute("aria-live"), "polite");
    const bas = fm.children[0].children[0];
    assert.equal(bas.tagName, "H2"); assert.equal(bas.className, "ck-modal__baslik"); assert.equal(bas.textContent, en ? "E-commerce pack" : "E-ticaret paketi");
    assert.equal(dlg.getAttribute("aria-labelledby"), bas.getAttribute("id"));
    assert.equal(fm.children[0].children[1].getAttribute("aria-label"), en ? "Close" : "Kapat");
    assert.deepEqual(cocuk(fm.children[1]), ["div.cb-paket", "p.ipucu"]);
    assert.equal(pd.durum && typeof pd.durum, "object", "arayüz durumu S.pd'de");
  }
  assert.match(JS, /R\.paketDugme=dugme\('btn-cizgi cb-paket-ac',T\('E-ticaret paketini ekle','Add the e-commerce pack'\),function\(b\)\{paketPanelAc\(pd,b\)\},\{ik:'indir','aria-haspopup':'dialog'\}\);/);
  assert.doesNotMatch(JS, /R\.paketPanel\b|cb-paket-panel|scrollIntoView\(\{block:'nearest'\}\);if\(x\)x\.focus\(\)/);
  assert.doesNotMatch(KURAL, /\.cb-paket-panel/);
});

test("B-3/3: diyalogda tek dolgulu düğme 'Paketi ekle' (submit, data-ck-birincil, birincil sağda); Vazgeç ikincil çizgi", () => {
  for (const [dil, en] of DIL) {
    const s = kur({ en }); s.paketPanelAc({ deger: {}, sektor: [] }, new El("button"));
    const dlg = s.k.modal[0].dlg, ayak = dlg.children[0].children[2];
    assert.deepEqual(ayak.children.map((b) => [b.className, b.textContent, b.getAttribute("type"), b.hasAttribute("data-ck-birincil")]),
      [["btn btn-cizgi", en ? "Cancel" : "Vazgeç", "button", false], ["btn btn-ana", en ? "Add pack" : "Paketi ekle", "submit", true]]);
    assert.equal(dlg.hepsi((e) => e.hasAttribute("data-ck-birincil") || /btn-ana/.test(e.className)).length, 1, "diyalogda tek dolgulu");
  }
});

test("B-3/1: odak — kit ilk alana (Mağaza adı) götürür, kapanınca tetikleyiciye; ekleme kapandıktan SONRA çalışır (odak C6'daki gibi ilk yeni cevaba)", () => {
  const s = kur(); const tetik = new El("button"); const pd = { deger: {}, sektor: [] };
  s.paketPanelAc(pd, tetik); let dlg = s.k.modal[0].dlg;
  const fm = dlg.children[0];
  // boş mağaza adıyla gönderim: kapanmaz, hata alanın altında, ekleme yok
  let ev = fm.yay("submit");
  assert.equal(ev.prevented, true); assert.equal(dlg.open, true); assert.equal(s.k.paketEkle.length, 0);
  const m = fm.children[1].children[0].magaza;
  assert.equal(m.inp.getAttribute("aria-invalid"), "true"); assert.equal(DOC.activeElement, m.inp);
  // dolu: kapanır, kitin odak dönüşünden sonra paketEkle (değerlerle) çağrılır
  m.inp.value = "Lina Butik"; m.inp.yay("input");
  fm.yay("submit");
  assert.equal(dlg.open, false); assert.equal(dlg.returnValue, "ekle");
  assert.equal(s.k.paketEkle.length, 1); assert.deepEqual(s.k.paketEkle[0].deger, { magaza: "Lina Butik" });
  assert.equal(s.k.paketEkle[0].odak, tetik, "kit odağı tetikleyiciye döndürdükten sonra ekleme (paketEkle odağı ilk yeni cevaba taşır)");
  assert.equal(dlg.parentNode, null, "kapanınca DOM'dan kalkar"); assert.equal(s.R.paketDlg, null);
  // Vazgeç ve Esc (returnValue boş) hiçbir şey eklemez; yazılanlar S.pd'de kalır
  s.paketPanelAc(pd, tetik); dlg = s.k.modal[1].dlg;
  assert.equal(dlg.children[0].children[1].children[0].magaza.inp.value, "Lina Butik", "yeniden açınca aynı");
  dlg.children[0].children[2].children[0].yay("click");
  assert.equal(dlg.open, false); assert.equal(dlg.returnValue, "iptal"); assert.equal(DOC.activeElement, tetik); assert.equal(s.k.paketEkle.length, 1);
  s.paketPanelAc(pd, tetik); dlg = s.k.modal[2].dlg; dlg.close();
  assert.equal(s.k.paketEkle.length, 1);
  // kit yoksa: yerel showModal + ilk alana odak + kapanınca tetikleyici
  assert.match(fonk("paketPanelAc"), /if\(ck&&ck\.modal&&ck\.modal\.ac\)ck\.modal\.ac\(dlg,tetik\);\n\s+else\{\n\s+try\{dlg\.showModal\(\)\}catch\(e\)\{dlg\.setAttribute\('open',''\)\}\n\s+var x=dlg\.querySelector\('\.ck-modal__govde input'\);if\(x\)x\.focus\(\);/);
  assert.match(fonk("paketPanelAc"), /if\(R\.paketDlg&&R\.paketDlg\.open\)return;/, "çift açılmaz");
});

test("B-3/1: odak zaten Mağaza adı'ndayken boş Enter — hata diyalogun canlı bölgesinden okunur (body'deki #ck-duyuru modal açıkken inert)", () => {
  for (const [dil, en] of DIL) {
    const s = kur({ en }); s.paketPanelAc({ deger: {}, sektor: [] }, new El("button"));
    const dlg = s.k.modal[0].dlg, fm = dlg.children[0], m = fm.children[1].children[0].magaza;
    m.inp.focus();
    fm.yay("submit");
    const msj = en ? "Enter your store name; it appears in the welcome message and replies." : "Mağaza adını yaz; karşılama mesajında ve cevaplarda görünür.";
    assert.equal(dlg.open, true); assert.equal(m.inp.getAttribute("aria-invalid"), "true"); assert.equal(m.hata.textContent, msj);
    assert.equal(dlg.cbCanli.textContent, msj);
    assert.deepEqual(s.k.duyur, [], "sayfa geneli canlı bölgeye yazılmaz");
    assert.equal(DOC.activeElement, m.inp);
  }
  // diyalog dışında (sihirbaz) eski davranış: odak alandaysa sayfa geneli canlı bölge
  const s = kur(); const a = s.alanKutu({ etiket: "Mağaza adı", deger: "" }); a.inp.focus();
  s.magazaDogrula({ magaza: a });
  assert.deepEqual(s.k.duyur, ["Mağaza adını yaz; karşılama mesajında ve cevaplarda görünür."]);
});

test("B-3/1: zemine tıklayınca kapanır (basma da zeminde başladıysa), içerikte başlayıp zeminde biten sürükleme kapatmaz; hiçbir şey eklenmez", () => {
  const s = kur(); const tetik = new El("button"); const pd = { deger: { magaza: "Lina" }, sektor: [] };
  s.paketPanelAc(pd, tetik); let dlg = s.k.modal[0].dlg;
  const inp = dlg.children[0].children[1].children[0].magaza.inp;
  dlg.yay("pointerdown", { target: inp }); dlg.yay("click", { target: dlg });
  assert.equal(dlg.open, true, "girdide başlayan seçim zeminde bitince kapanmaz");
  dlg.yay("click", { target: inp });
  assert.equal(dlg.open, true);
  dlg.yay("pointerdown", { target: dlg }); dlg.yay("click", { target: dlg });
  assert.equal(dlg.open, false); assert.equal(dlg.returnValue, "iptal"); assert.equal(DOC.activeElement, tetik);
  assert.equal(s.k.paketEkle.length, 0);
});

test("B-3/1: ≤768'de alttan açılan tam genişlik sayfa (kitin 560 eşiği 768'e), ≤560 düğmeler alt alta tam genişlik, 44 px; geniş ekranda 640 px", () => {
  assert.match(KURAL, /\n\.cb-paket-dlg\{width:min\(640px,calc\(100vw - 32px\)\)\}/);
  const m = medya("(max-width:768px)");
  assert.match(m, /\.cb-paket-dlg\{width:100%;max-width:100%;margin:auto 0 0;border-radius:var\(--ck-r-lg\) var\(--ck-r-lg\) 0 0;padding-bottom:env\(safe-area-inset-bottom,0px\)\}/);
  assert.match(m, /\.cb-paket-dlg \.ck-modal__ayak>\.btn\{min-height:var\(--dokunma\)\}/);
  assert.match(medya("(max-width:560px)"), /\.cb-paket-dlg \.ck-modal__ayak\{flex-direction:column-reverse\}\.cb-paket-dlg \.ck-modal__ayak>\.btn\{inline-size:100%\}/);
});

/* ---------- korunanlar ---------- */
test("Korunan: C6 paket sonucu (paketMetni + toast + ilk yeni cevaba odak), C9 sihirbaz çubuğu; paket cevap mantığı aynı", () => {
  const pe = fonk("paketEkle");
  assert.match(pe, /var sn=PK\(\)\.birlestir\(l,pk\.niyetler,SN\.NIYET\)/);
  assert.match(pe, /geriBildir\(paketMetni\(\{e:eklenen\.length,d:degisen\.length,v:vardi,s:atlanan-vardi,menu:menuDoldu,kars:karsDoldu,/);
  assert.match(pe, /\(ilk\|\|R\.yeniNiyet\|\|d\.body\)\.focus\(\);/);
  assert.match(fonk("sihirbaz"), /var ana=dugme\('btn-ana',w\.adim<3\?T\('İleri','Next'\):T\('Botu oluştur','Create bot'\),function\(b\)\{ileri\(b\)\},\{'data-birincil':''\}\);/);
});

/* ---------- ?v ---------- */
test("?v: chatbot.css f42, chatbot.js f45, chatbot-paket.js p3 (TR + EN); eski sürüm yok; paket chatbot.js'ten önce", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f46"'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7" defer'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f49" defer'));
    assert.ok(!/chatbot\.css\?v=f(3[2-9]|4[01])"|chatbot\.js\?v=f(3[56789]|4[0-4])"|chatbot-paket\.js\?v=p[12]"/.test(h));
    assert.ok(h.indexOf("chatbot-paket.js?v=p7") < h.indexOf("chatbot.js?v=f49"));
  }
});
