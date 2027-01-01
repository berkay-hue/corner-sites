// node --test src/chatbot-ux-c4.test.mjs — Chatbot UX C4 kayıt ve doğrulama (cbux YOL §1 C4): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: Y1 / A-08/1 çip alanında blur + İleri/Kaydet öncesi ekleme (sahte DOM ile davranış), A-03/4 alan altı hata,
// B-7/1 409 çakışma uyarısı + "Son hâlini yükle", B-7/3 "{n} alan eksik" + Göster, B-7/4 alana özel hata metni,
// C3 notu (lead durumu değişince odak kaybolmaz) ve ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
const medya = (kosul) => {
  const out = [];
  let i = 0;
  while ((i = KURAL.indexOf("@media " + kosul + "{", i)) >= 0) {
    let j = i + ("@media " + kosul + "{").length, d = 1;
    const bas = j;
    for (; j < KURAL.length && d; j++) { if (KURAL[j] === "{") d++; else if (KURAL[j] === "}") d--; }
    out.push(KURAL.slice(bas, j - 1));
    i = j;
  }
  return out.join("\n");
};
// chatbot.js içinden tek fonksiyon (2 boşluk girintili, sonraki "\n  function " ya da "\n  /*"a kadar) — c1/c3 deseni
const fonk = (ad) => {
  const m = JS.match(new RegExp(`function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.)`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const SN = new Function(JS.match(/var SN=\{[\s\S]*?\};/)[0] + " return SN;")();
const ALAN_RE = new Function("return " + JS.match(/var ALAN_RE=(\/[^\n]*\/);/)[1])();
const sayiF = (loc) => (n) => Number(n || 0).toLocaleString(loc);
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

/* ---------- küçük sahte DOM (cipAlan davranışı için) ---------- */
class El {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.l = {}; this.value = ""; this._text = ""; this.hidden = false; this.disabled = false; this.parent = null; this.className = ""; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._text = String(v); this.children = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
  yay(t, e = {}) { let onlendi = false; (this.l[t] || []).forEach((fn) => fn({ preventDefault() { onlendi = true; }, relatedTarget: null, ...e })); return onlendi; }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  get firstChild() { return this.children[0] || null; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parent = null; }
  get isConnected() { return true; }
  get classList() { const el = this; return { contains: (c) => el.className.split(" ").includes(c), add: (c) => { el.className += " " + c; }, toggle() {} }; }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(sel) { return this.hepsi().filter((e) => e.tagName === sel); }
  contains(x) { return x === this || this.hepsi().includes(x); }
  focus() { DOC.activeElement = this; }
}
const DOC = { activeElement: null, odak: true, hasFocus() { return this.odak; } };
function cipKur(o = {}) {
  const h = (tag, at, ...cocuk) => {
    const e = new El(tag);
    for (const k in at || {}) { const v = at[k]; if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k === "value") e.value = v; else e.setAttribute(k, v); }
    cocuk.flat().forEach((c) => { if (c != null && c !== false) e.appendChild(typeof c === "object" ? c : Object.assign(new El("#t"), { _text: String(c) })); });
    return e;
  };
  const dugme = (cls, metin, fn) => { const b = h("button", { class: "btn " + cls }, metin); if (fn) b.addEventListener("click", () => fn(b)); return b; };
  const ikonDugme = (ad, et, fn) => dugme("cb-ikon-d", et, fn);
  const CIP = [];
  const kaynak = fonk("normAlan") + fonk("cipAlan");
  // fare basma bayrağı + bırakma kuyruğu (gerçek kodda window mouseup yakalaması); durumYaz sayacı (S.bot + bağlı R.ust iken)
  const birakKuyruk = [];
  const durum = { n: 0 };
  const cipAlan = new Function("d", "h", "dugme", "ikonDugme", "bosalt", "dby", "f", "T", "doluMetin", "ALAN_RE", "LOC", "kaydetAlan", "CIP", "odakKayip", "yid",
    "BAS", "birakta", "S", "R", "durumYaz",
    `${kaynak}; return cipAlan;`)(DOC, h, dugme, ikonDugme, (e) => { e.children = []; return e; }, () => {}, fF, (tr) => tr, () => "dolu", ALAN_RE, "tr-TR",
    () => {}, CIP, () => true, (p) => "cb-" + p,
    BAS, (fn) => birakKuyruk.push(fn), { bot: o.editor ? { id: 1 } : null }, { ust: { isConnected: true } }, () => { durum.n++; });
  let liste = o.ilk ? o.ilk.slice() : [];
  const cagri = { yaz: 0, gecersiz: 0 };
  const c = cipAlan({ etiket: "Alan", max: o.max || 10, maxUz: 253, alanAdi: !!o.alanAdi, al: () => liste, yaz: (l) => { liste = l; cagri.yaz++; }, gecersiz: o.gecersiz === false ? null : () => { cagri.gecersiz++; } });
  const birak = () => birakKuyruk.splice(0).forEach((fn) => fn());
  return { c, CIP, cagri, liste: () => liste, birak, durum };
}
const BAS = { an: false };

test("Y1 / A-08/1: çip alanında yazılıp bırakılan değer blur'da eklenir; odak geri çekilmez, girdi boşalır", () => {
  const { c, cagri, liste } = cipKur({ alanAdi: true });
  const diger = new El("textarea");
  c.inp.focus(); c.inp.value = "https://Ornek.com/sayfa";
  diger.focus(); // odak başka alana geçti
  c.inp.yay("blur", { relatedTarget: diger });
  assert.deepEqual(liste(), ["ornek.com"], "normAlan ile eklendi");
  assert.equal(c.inp.value, "");
  assert.equal(cagri.yaz, 1);
  assert.equal(DOC.activeElement, diger, "blur'da odak girdiye geri dönmez");
  // boş girdide blur hiçbir şey yapmaz ve var olan doğrulama hatasını silmez
  c.hata.textContent = "En az bir alan adı ekle ya da web kanalını kapat.";
  c.inp.yay("blur");
  assert.equal(cagri.yaz, 1);
  assert.equal(c.hata.textContent, "En az bir alan adı ekle ya da web kanalını kapat.");
});

test("Y1: pencere odağı kaybolunca (d.hasFocus yok) blur ekleme yapmaz; geçersiz değer alan altında hata + aria-invalid + o.gecersiz", () => {
  const { c, cagri, liste } = cipKur({ alanAdi: true });
  c.inp.value = "ornek.com";
  DOC.odak = false; c.inp.yay("blur"); DOC.odak = true;
  assert.deepEqual(liste(), [], "başka uygulamaya geçiş sayılmaz");
  c.inp.value = "gecersiz alan";
  c.inp.yay("blur");
  assert.deepEqual(liste(), []);
  assert.equal(c.inp.value, "gecersiz alan", "yazı kaybolmaz");
  assert.equal(c.hata.textContent, "Geçerli bir alan adı yaz, ör. ornek.com");
  assert.equal(c.inp.getAttribute("aria-invalid"), "true");
  assert.equal(cagri.gecersiz, 1, "editörde otomatik kayıt durumu güncellensin (degisti)");
  // tekrar eden değer de alan altında
  const t = cipKur({ ilk: ["kargo"] });
  t.c.inp.value = "Kargo"; t.c.inp.yay("blur");
  assert.equal(t.c.hata.textContent, "Bu zaten ekli.");
});

test("Y1: ekleIt(sessiz) dönüş değeri — İleri/Kaydet öncesi kullanılır; Enter ve Ekle eski davranışta (odak girdide)", () => {
  const { c, liste } = cipKur({ alanAdi: true });
  assert.equal(c.ekleIt(true), true, "bekleyen yazı yoksa geçer");
  c.inp.value = "a b"; assert.equal(c.ekleIt(true), false, "geçersiz → false");
  c.inp.value = "magaza.com"; const baska = new El("button"); baska.focus();
  assert.equal(c.ekleIt(true), true); assert.deepEqual(liste(), ["magaza.com"]); assert.equal(DOC.activeElement, baska, "sessiz eklemede odak yerinde");
  c.inp.value = "ikinci.com"; c.inp.yay("keydown", { key: "Enter" });
  assert.deepEqual(liste(), ["magaza.com", "ikinci.com"]); assert.equal(DOC.activeElement, c.inp, "Enter sonrası odak girdide");
  // Ekle düğmesine farenin basması odağı girdiden almaz (blur + çift ekleme yok)
  // C15 B-2/4: Ekle artık ikon düğme (cb-cip-ekle); adı aria-label'da
  const ekle = c.kok.querySelectorAll("button").find((b) => b.className.includes("cb-cip-ekle"));
  assert.match(fonk("cipAlan"), /dugme\('btn-cizgi cb-cip-ekle',null,function\(\)\{ekleIt\(\)\},\{ik:'arti','aria-label':ekleAd,'data-ipucu':ekleAd\}\)/, "ikon düğmenin adı var");
  assert.equal(ekle.yay("mousedown"), true, "mousedown preventDefault");
});

test("Y1: çip alanı CIP kaydına girer; Kaydet/otomatik kayıt öncesi bekleyen yazı eklenir, otomatik kayıtta yazılmakta olan hariç", () => {
  const { c, CIP } = cipKur({ alanAdi: true });
  assert.equal(CIP.length, 1); assert.equal(CIP[0].inp, c.inp);
  const k = fonk("cipBekleyen") + fonk("cipYaziliyor");
  const l = [];
  const yap = (deger, odakta, gecerli) => { const inp = new El("input"); inp.className = "kutu cb-cip-giris"; inp.value = deger; if (odakta) DOC.activeElement = inp;
    const x = { inp, ekleIt: () => { l.push(deger); if (gecerli) inp.value = ""; return gecerli; } }; return x; };
  const a = yap("iade nasıl yapılır", false, true), b = yap("gecersiz alan", false, false), od = yap("yazılıyor", true, true);
  const F = new Function("d", "CIP", `${k}; return {cipBekleyen, cipYaziliyor, CIP: () => CIP};`)(DOC, [a, b, od]);
  assert.equal(F.cipYaziliyor(), true);
  const hatali = F.cipBekleyen(false);
  assert.deepEqual(l, ["iade nasıl yapılır", "gecersiz alan"], "otomatik kayıt: odaktaki girdi beklenir");
  assert.deepEqual(hatali.map((x) => x.inp.value), ["gecersiz alan"]);
  l.length = 0; F.cipBekleyen(true);
  assert.deepEqual(l, ["gecersiz alan", "yazılıyor"], "elle Kaydet: odaktaki de eklenir");
  DOC.activeElement = null;
  // kaydet akışı: önce bekleyen çipler, eksik sayısı = doğrulama + geçersiz çip; yazılırken eksik denmez, kayıt yeniden kurulur
  const kd = fonk("kaydet");
  assert.match(kd, /var cipH=cipBekleyen\(elle\);clearTimeout\(KZ\.t\);\n    var fk=farklar\(\)/);
  assert.match(kd, /if\(!elle&&hl\.length&&!cipH\.length&&cipYaziliyor\(\)\)\{durumYaz\(\);KZ\.t=setTimeout\(function\(\)\{kaydet\(false\)\},1500\);return Promise\.resolve\(false\)\}/);
  assert.match(kd, /if\(hl\.length\|\|cipH\.length\)\{KZ\.son='eksik';KZ\.eksik=hl\.length\+cipH\.length;/);
  // otomatik kayıt süresi aynı (1500 ms) ve POST gövdesi aynı ({surum} + değişen üst alanlar)
  assert.match(fonk("degisti"), /KZ\.t=setTimeout\(function\(\)\{kaydet\(false\)\},1500\)/);
  assert.match(kd, /istek\('\/gen\/bot\/'\+id,'POST',Object\.assign\(\{surum:S\.bot\.surum\},fk\)\)/);
  // dört yüzey: sihirbaz alan adı (İleri öncesi), örnek sorular + anahtar kelimeler + izinli alan adları (gecersiz:degisti)
  assert.equal((JS.match(/,gecersiz:degisti\}\)/g) || []).length, 3);
  assert.match(JS, /if\(w\.webAktif\)\{\n          if\(!alanK\.ekleIt\(true\)\)\{alanK\.inp\.focus\(\);return\}\n          if\(!w\.alanlar\.length\)\{alanHata\(alanK\.inp,alanK\.hata,nedenMetni\('bos','web\.alanlar'\)\);return\}/);
  // bot değişince eski kayıtlar silinir
  assert.match(JS, /ALAN=\{\};CIP=\[\];R=\{durumlar:\[\],kaydetler:\[\]\};/);
});

test("inceleme 1-2: fare / dokunma ile çıkışta çip bırakmada (mouseup) eklenir — basma anında kayma tıkı boşa çıkarmaz", () => {
  const { c, liste, birak } = cipKur({ alanAdi: true });
  const olustur = new El("button");
  c.inp.focus(); c.inp.value = "ornek.com";
  BAS.an = true; olustur.focus(); c.inp.yay("blur", { relatedTarget: olustur });
  assert.deepEqual(liste(), [], "basma anında eklenmez (liste görünmez, düğme kaymaz)");
  BAS.an = false; birak();
  assert.deepEqual(liste(), ["ornek.com"], "bırakınca eklendi");
  assert.equal(DOC.activeElement, olustur, "odak basılan düğmede");
  // geçersiz değer: bırakmada hata alanın altında, yazı girdide
  c.inp.value = "gecersiz alan"; c.inp.focus(); BAS.an = true; olustur.focus(); c.inp.yay("blur", { relatedTarget: olustur }); BAS.an = false; birak();
  assert.equal(c.hata.textContent, "Geçerli bir alan adı yaz, ör. ornek.com"); assert.equal(c.inp.value, "gecersiz alan");
  // fareyle bir çipin Kaldır düğmesine basılıyorsa ekleme yok (çip listesi yeniden çizilip tık kaybolmasın)
  const t = cipKur({ ilk: ["kargo"] });
  const x = t.c.kok.querySelectorAll("button").find((b) => b.textContent.startsWith("Kaldır"));
  t.c.inp.value = "iade"; BAS.an = true; x.focus(); t.c.inp.yay("blur", { relatedTarget: x }); BAS.an = false; t.birak();
  assert.deepEqual(t.liste(), ["kargo"]); assert.equal(t.c.inp.value, "iade", "yazı girdide kalır, Kaydet / İleri öncesi eklenir");
  // gerçek kod: basma bayrağı yakalama aşamasında, bırakma mouseup / pointercancel / dragend (tek sefer)
  assert.match(JS, /var BAS=\{an:false\};\n  d\.addEventListener\('mousedown',function\(\)\{BAS\.an=true;setTimeout\(function\(\)\{BAS\.an=false\},0\)\},true\);/);
  assert.match(fonk("birakta"), /var olaylar=\['mouseup','pointercancel','dragend'\]/);
  assert.match(fonk("cipAlan"), /if\(BAS\.an\)\{if\(!icerde\)birakta\(function\(\)\{cikistaEkle\(-1\)\}\);return\}/);
});

test("inceleme 3: çip girdisinde yazı boş ↔ dolu geçişinde durum yazılır (her tuşta değil); eklenince sıfırlanır", () => {
  const { c, durum } = cipKur({ alanAdi: true, editor: true });
  c.inp.value = "y"; c.inp.yay("input"); assert.equal(durum.n, 1);
  c.inp.value = "ye"; c.inp.yay("input"); assert.equal(durum.n, 1, "aynı durumda yeniden okunmaz");
  c.inp.value = ""; c.inp.yay("input"); assert.equal(durum.n, 2);
  c.inp.value = "yeni.com"; c.inp.yay("input"); assert.equal(durum.n, 3);
  assert.equal(c.ekleIt(true), true);
  c.inp.value = "b"; c.inp.yay("input"); assert.equal(durum.n, 4, "eklemeden sonra yeni yazı yine durumu günceller");
  const s = cipKur({ alanAdi: true });
  s.c.inp.value = "y"; s.c.inp.yay("input"); assert.equal(s.durum.n, 0, "sihirbazda (S.bot yok) durum satırı yok");
  // sekme gizlenince odaktaki yazı da eklenir, sonra kaydedilir
  assert.match(JS, /d\.addEventListener\('visibilitychange',function\(\)\{\n    if\(d\.visibilityState!=='hidden'\|\|!S\.bot\|\|KZ\.durdu\)return;\n    if\(cipBekliyor\(\)\)cipBekleyen\(true\);\n    if\(kirli\(\)\)kaydet\(false\);\n  \}\);/);
  const cb = new Function("CIP", fonk("cipBekliyor") + " return cipBekliyor;");
  assert.equal(cb([{ inp: { isConnected: true, value: "  " } }])(), false);
  assert.equal(cb([{ inp: { isConnected: false, value: "a" } }, { inp: { isConnected: true, value: "a" } }])(), true);
  assert.equal(cb([{ inp: { isConnected: false, value: "a" } }])(), false);
});

test("inceleme 4: geçersiz çip yazısı varken sekme değişmez (yazı sessizce silinmez), odak hatalı alana", () => {
  const cagri = [];
  const kur = (gh, sekme = "kanallar") => new Function("S", "cipBekleyen", "alanHata", fonk("sekmeBirak") + " return sekmeBirak;")({ sekme }, () => gh, (...a) => cagri.push(a));
  assert.equal(kur([])("cevaplar"), true);
  const inp = new El("input"), he = new El("p"); he.textContent = "Geçerli bir alan adı yaz, ör. ornek.com";
  assert.equal(kur([{ inp, hata: he }])("cevaplar"), false);
  assert.deepEqual(cagri[0], [inp, he, "Geçerli bir alan adı yaz, ör. ornek.com"]);
  assert.equal(kur([{ inp, hata: he }], "cevaplar")("cevaplar"), true, "aynı sekme: engel yok");
  assert.match(JS, /b\.addEventListener\('click',function\(\)\{if\(sekmeBirak\(s\.d\)\)sekmeSec\(s\.d,true,true\)\}\);/);
  assert.match(JS, /e\.preventDefault\(\);if\(!sekmeBirak\(SEKMELER\[j\]\.d\)\)return;sekmeSec\(SEKMELER\[j\]\.d,false,true\);/);
});

test("inceleme 9: ≥769'da 409 uyarısı yapışkan kartı uzattığında scroll-padding artar (C11 Y3: kartın ölçülen yüksekliği --cb-ust-h)", () => {
  // tas2-chatbot: ≥1024'te belge kaymaz, kontrol kartı sahnenin üst şeridi; yapışkan kart yalnız 769–1023'te
  const genis = medya("(min-width:769px) and (max-width:1023px)");
  // C11: sabit 112/300 px yerine ResizeObserver'ın yazdığı gerçek kart yüksekliği; 409 uyarısı kartın içinde olduğu için kendiliğinden sayılır
  assert.match(genis, /html:has\(\.cb-ust\)\{scroll-padding-top:calc\(var\(--st-ust\) \+ var\(--s4\) \+ var\(--cb-ust-h,96px\) \+ var\(--s3\)\)\}/);
  assert.doesNotMatch(genis, /html:has\(\.cb-ust \.cb-cakisma\)/);
  assert.match(JS, /R\.cakisma\.parentNode!==R\.ust\)R\.ust\.appendChild\(R\.cakisma\)/, "uyarı kartın içinde (ölçülen yüksekliğe girer)");
});

test("A-03/4: sihirbaz hatası formun dibindeki p[role=alert] değil, alanın hata satırında; aria-invalid + odak", () => {
  const sih = fonk("sihirbaz");
  assert.doesNotMatch(sih, /class:'alan-hata',role:'alert'/);
  assert.doesNotMatch(sih, /kutu\.appendChild\(hata\)/);
  assert.match(sih, /if\(!w\.ad\.trim\(\)\)\{alanHata\(a\.inp,a\.hata,nedenMetni\('bos','ad'\)\);return\}/);
  // alanHata davranışı: metin + aria-invalid; odak alanda değilse odaklar, alandaysa (Enter) canlı bölge okur
  const duyur = [];
  const alanHata = new Function("d", "canliDuyur", fonk("alanHata") + " return alanHata;")(DOC, (m) => duyur.push(m));
  const inp = new El("input"), he = new El("p");
  DOC.activeElement = null; alanHata(inp, he, "Botuna bir ad ver.");
  assert.equal(he.textContent, "Botuna bir ad ver."); assert.equal(inp.getAttribute("aria-invalid"), "true"); assert.equal(DOC.activeElement, inp); assert.deepEqual(duyur, []);
  alanHata(inp, he, "Botuna bir ad ver.");
  assert.deepEqual(duyur, ["Botuna bir ad ver."]);
  // hata alanın hemen altında: girdi → hata → ipucu/sayaç (alanKutu ve çip alanı)
  // C10 A-06/3: alt satır (ipucu + sayaç) önce kurulur (sayaç eşiği onu gizleyebilir); sıra aynı: girdi → hata → alt satır
  assert.match(fonk("alanKutu"), /var altE=\(o\.ipucu\|\|sy\)\?h\('div',\{class:'alan-alt'\}/);
  assert.match(fonk("alanKutu"), /h\('label',\{class:'etiket','for':id,text:o\.etiket\}\),inp,hataEl,altE\);/);
  assert.match(fonk("cipAlan"), /h\('div',\{class:'cb-cip-sira'\},inp,ekleB\),hataEl,\n      h\('div',\{class:'alan-alt'\}/);
  // alan-hata ipucuna bağlı (aria-describedby) kalır
  assert.match(fonk("alanKutu"), /'aria-describedby':\(o\.ipucu\?iid\+' ':''\)\+hid/);
});

test("B-7/1: 409'da üst kartta ck-uyari--hata + kod + tek eylem 'Son hâlini yükle'; sayfa bildirimi yok, yeniden POST yok", () => {
  const kd = fonk("kaydet");
  assert.match(kd, /if\(j\.error==='cakisma'\)\{KZ\.durdu=true;KZ\.son='cakisma';durumYaz\(\);return false\}/, "otomatik kayıt durur, bildir yok");
  assert.match(kd, /if\(KZ\.son==='cakisma'\)\{durumYaz\(\);if\(elle\)cakismaOdak\(\);return Promise\.resolve\(false\)\}/, "aynı sürümle yeniden POST yok");
  const cc = fonk("cakismaCiz");
  assert.match(cc, /R\.cakisma=h\('div',\{class:'ck-uyari ck-uyari--hata cb-cakisma',role:'alert',id:uid_\},ik,/);
  assert.match(cc, /ik\.setAttribute\('class','cb-ikon ck-ikon'\)/);
  assert.match(cc, /h\('p',\{class:'ck-uyari__baslik',id:R\.cakismaBas,text:T\('Bu bot başka bir sekmede değişti','This bot changed in another tab'\)\}\)/);
  assert.match(cc, /h\('p',\{class:'ck-durum__kod',text:T\('Kod: 409 · cakisma','Code: 409 · cakisma'\)\}\)/);
  assert.match(cc, /R\.cakismaB=dugme\('btn-cizgi btn-kucuk',T\('Son hâlini yükle','Load the latest version'\),function\(\)\{sonHaliYukle\(\)\},\{ik:'yenile'\}\)/);
  assert.equal((cc.match(/dugme\(/g) || []).length, 1, "tek eylem");
  assert.doesNotMatch(cc, /data-birincil/, "amber yalnız sayfanın tek birincili (Kaydet)");
  assert.match(cc, /R\.ust\.appendChild\(R\.cakisma\)/);
  // Kaydet: aria-disabled + aria-describedby uyarıya
  const dy = fonk("durumYaz");
  assert.match(dy, /var ck=KZ\.son==='cakisma';\n    cakismaCiz\(ck\);/);
  assert.match(dy, /b\.setAttribute\('aria-disabled',\(KZ\.ucuyor&&KZ\.son!=='eksik'\)\|\|ck\?'true':'false'\);\n      if\(b\.dataset\.durum\)dby\(b,b\.dataset\.durum,!ck\);\n      if\(R\.cakismaBas\)dby\(b,R\.cakismaBas,ck\);/,
    "inceleme 8: çakışmada açıklama yalnız uyarı başlığı, durum satırı bağı kalkar");
  assert.match(cc, /R\.cakismaBas=uid_\+'-bas';/);
  assert.equal((JS.match(/'data-durum':d1\.id/g) || []).length + (JS.match(/'data-durum':d2Id/g) || []).length, 2, "iki Kaydet de kendi durum satırını bilir");
  // aria-disabled Kaydet'e basınca (kit yakalaması document'ta) pencere yakalaması uyarının düğmesine götürür
  assert.match(JS, /window\.addEventListener\('click',function\(e\)\{\n    if\(KZ\.son!=='cakisma'\|\|!R\.kaydetler\)return;[\s\S]*?setTimeout\(cakismaOdak,0\);\n  \},true\);/);
  // tek tık: botYukle(S.bot.id) — beforeunload bu eylemde atlanır, yüklenince odak seçili sekmede
  const sh = fonk("sonHaliYukle");
  assert.match(sh, /KZ\.birak=true;clearTimeout\(KZ\.t\);\n    botYukle\(S\.bot\.id,function\(\)\{var x=R\.sekmeler&&R\.sekmeler\.querySelector\('\[aria-selected="true"\]'\);if\(x\)x\.focus\(\)\}\)/);
  assert.match(JS, /window\.addEventListener\('beforeunload',function\(e\)\{if\(api\.ORNEK\|\|KZ\.birak\)return;/);
  assert.match(fonk("botYukle"), /KZ\.durdu=false;KZ\.son='';KZ\.kayitZaman=0;KZ\.birak=false;KZ\.eksik=0;KZ\.sorun=false;[\s\S]*editorCiz\(\);\n      if\(sonra\)sonra\(\);/);
  // kartta durum satırı yerine uyarı
  assert.match(KURAL, /\.cb-ust:has\(\.cb-cakisma\) \.cb-durum-ust\{display:none\}/);
  assert.match(KURAL, /\.cb-kok \.cb-cakisma\{margin:0\}/);
});

test("B-7/1: beforeunload — çakışmada 'Son hâlini yükle' sonrası uyarı çıkmaz, sıradan kirli durumda çıkar", () => {
  const satir = JS.match(/window\.addEventListener\('beforeunload',(function\(e\)\{[^\n]*\})\);/)[1];
  const kur = (KZ, kirli, cip = false) => new Function("api", "KZ", "S", "kirli", "cipBekliyor", `return ${satir};`)({ ORNEK: false }, KZ, { bot: { id: 1 } }, () => kirli, () => cip);
  const ev = () => { const e = { varsayilan: false, preventDefault() { this.varsayilan = true; }, returnValue: null }; return e; };
  let e = ev(); kur({ ucuyor: false, birak: false }, true)(e); assert.equal(e.varsayilan, true);
  e = ev(); kur({ ucuyor: false, birak: true }, true)(e); assert.equal(e.varsayilan, false);
  // inceleme 3: yalnız çip girdisinde eklenmemiş yazı varken de uyarır
  e = ev(); kur({ ucuyor: false, birak: false }, false, true)(e); assert.equal(e.varsayilan, true);
  e = ev(); kur({ ucuyor: false, birak: false }, false, false)(e); assert.equal(e.varsayilan, false);
});

test("B-7/3: durum '{n} alan eksik' (sayı dile bağlı, EN tekil/çoğul) + Göster btn-cizgi btn-kucuk; dar telefonda ayrı tam satır", () => {
  const kur = (EN, KZ, kirli = true, cip = false) => new Function("KZ", "T", "f", "sayi", "kirli", "cipBekliyor", fonk("durumMetni") + " return durumMetni;")(KZ, (tr, en) => (EN ? en : tr), fF, sayiF(EN ? "en-US" : "tr-TR"), () => kirli, () => cip);
  assert.deepEqual(kur(false, { son: "eksik", eksik: 3 })(), { m: "Kaydedilmedi: 3 alan eksik", t: "hata", goster: true });
  assert.equal(kur(false, { son: "eksik", eksik: 0 })().m, "Kaydedilmedi: 1 alan eksik", "sunucu invalid → en az 1");
  assert.equal(kur(true, { son: "eksik", eksik: 1 })().m, "Not saved: 1 field needs attention");
  assert.equal(kur(true, { son: "eksik", eksik: 2 })().m, "Not saved: 2 fields need attention");
  assert.match(fonk("kaydet"), /if\(j\.error==='invalid'\)\{KZ\.son='eksik';KZ\.eksik=1;KZ\.sorun=\(j\.neden\|\|'bos'\)!=='bos';/);
  // inceleme 6: biçim / uzunluk / geçersiz çip yazısı "eksik" değil "düzelt"
  assert.equal(kur(false, { son: "eksik", eksik: 1, sorun: true })().m, "Kaydedilmedi: 1 alanı düzelt");
  assert.equal(kur(false, { son: "eksik", eksik: 2, sorun: true })().m, "Kaydedilmedi: 2 alanı düzelt");
  assert.equal(kur(true, { son: "eksik", eksik: 2, sorun: true })().m, "Not saved: 2 fields need attention");
  assert.match(fonk("kaydet"), /KZ\.sorun=cipH\.length>0\|\|hl\.some\(function\(x\)\{return x\.neden!=='bos'\}\);durumYaz\(\);/);
  // inceleme 3: değişiklik yokken çip girdisinde bekleyen yazı "Kaydedilmemiş değişiklik"
  assert.deepEqual(kur(false, { son: "" }, false, true)(), { m: "Kaydedilmemiş değişiklik", t: "kirli" });
  assert.equal(kur(false, { son: "" }, false, false)().m, "Tüm değişiklikler kayıtlı");
  // inceleme 5: çakışmada durum metni görsel (aria-hidden; uyarı okunur) + alt çubukta "Son hâlini yükle"
  assert.deepEqual(kur(false, { son: "cakisma" })(), { m: "Kaydedilmedi: bot başka sekmede değişti", t: "hata", gizli: true, yukle: true });
  const dy = fonk("durumYaz");
  assert.match(dy, /el\.appendChild\(x\.gizli\?h\('span',\{'aria-hidden':'true',text:x\.m\}\):d\.createTextNode\(x\.m\)\);/);
  assert.match(dy, /if\(x\.yukle\)el\.appendChild\(dugme\('btn-cizgi btn-kucuk cb-goster',T\('Son hâlini yükle','Load the latest version'\),function\(\)\{sonHaliYukle\(\)\},\{ik:'yenile'\}\)\);/);
  assert.match(fonk("durumYaz"), /dugme\('btn-cizgi btn-kucuk cb-goster',T\('Göster','Show'\),function\(\)\{kaydet\(true\)\}\)/);
  assert.doesNotMatch(JS, /btn-metin btn-kucuk cb-goster/);
  assert.doesNotMatch(KURAL, /\.cb-goster\{min-height:auto/, "çıplak metin düğme küçültmesi kalktı");
  const dar = medya("(max-width:430px)");
  assert.match(dar, /\.cb-alt-cubuk \.cb-durum\[data-tur=hata\]\{flex-basis:100%\}/);
  assert.match(dar, /\.cb-alt-cubuk \.cb-durum\[data-tur=hata\] \.cb-goster\{margin-left:auto\}/);
});

test("B-7/4: nedenMetni alana özel, sihirbazla aynı dil (TR 'sen' + EN); bilinmeyen alan genel metne düşer", () => {
  const kur = (EN) => new Function("T", "f", "sayi", "SN", fonk("nedenMetni") + " return nedenMetni;")((tr, en) => (EN ? en : tr), fF, sayiF(EN ? "en-US" : "tr-TR"), SN);
  const tr = kur(false), en = kur(true);
  assert.equal(tr("bos", "ad"), "Botuna bir ad ver.");
  assert.equal(en("bos", "ad"), "Give your bot a name.");
  assert.equal(tr("uzun", "ad"), "Bot adı en çok 60 karakter olabilir.");
  assert.equal(tr("bos", "niyetler.3.ad"), "Bu cevaba bir ad ver.");
  assert.equal(tr("bos", "niyetler.0.cevap"), "Botun bu soruya ne yazacağını yaz.");
  assert.equal(tr("uzun", "niyetler.12.cevap"), "Cevap en çok 1.000 karakter olabilir.");
  assert.equal(en("uzun", "niyetler.12.cevap"), "The reply can be up to 1,000 characters.");
  assert.equal(tr("bos", "niyetler.2.ornekler"), "En az bir örnek soru ya da anahtar kelime ekle.");
  assert.equal(tr("bos", "menu.1.etiket"), "Butona bir ad ver.");
  assert.equal(tr("bos", "niyetler.4.butonlar.0.etiket"), "Butona bir ad ver.");
  assert.equal(tr("bos", "niyetler.4.butonlar.0.hedef"), "Bağlantı adresini yaz, ör. https://ornek.com");
  assert.equal(tr("bicim", "menu.0.hedef"), "Bağlantı https:// ile başlamalı, ör. https://ornek.com");
  assert.equal(tr("bicim", "web.alanlar.2"), "Geçerli bir alan adı yaz, ör. ornek.com");
  assert.equal(tr("bos", "web.alanlar"), "En az bir alan adı ekle ya da web kanalını kapat.");
  assert.equal(tr("bicim", "bildirim_eposta"), "Geçerli bir e-posta adresi yaz, ör. ornek@sirketin.com");
  assert.equal(tr("uzun", "ai.bilgi"), "Bilgi tabanı en çok 20.000 karakter olabilir.");
  assert.equal(tr("baglanti", "menu.0.hedef"), "Bağlı olduğu cevap yok; başka bir hedef seç.");
  assert.equal(tr("tekrar", "niyetler.0.k"), "Bu değer tekrar ediyor.", "eşleşmeyen alan → genel");
  assert.equal(tr("garip", "x"), "Bu alan eksik ya da çok uzun.");
});

test("C3 notu: lead durumu değişince seçici disabled olmaz (odak body'ye düşmez); istek sürerken aria-disabled + aria-busy", () => {
  assert.doesNotMatch(JS, /sel\.disabled=true/);
  assert.match(JS, /if\(sel\.getAttribute\('aria-busy'\)==='true'\)\{sel\.value=sel\.getAttribute\('data-bekle'\)\|\|sel\.value;return\}/);
  assert.match(JS, /sel\.setAttribute\('aria-disabled','true'\);sel\.setAttribute\('aria-busy','true'\);sel\.setAttribute\('data-bekle',v\);/);
  assert.match(JS, /\.then\(function\(r\)\{sel\.removeAttribute\('aria-disabled'\);sel\.removeAttribute\('aria-busy'\);sel\.removeAttribute\('data-bekle'\);/);
});

test("?v: chatbot.css f42 ve chatbot.js f45 (C14 ile arttı), TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f67"'));
    assert.ok(!/chatbot\.css\?v=f(2[456789]|3\d|4[01])"/.test(h) && !/chatbot\.js\?v=f(2[789]|3\d|4[0-4])"/.test(h));
  }
});
