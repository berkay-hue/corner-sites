// node --test src/chatbot-ux-c14.test.mjs — Chatbot UX C14 Cevaplar sekmesi: bölümler ve menü düzenleyici (cbux YOL §1 C14): yalnız dosya
// okur, ağ/gerçek DOM yok. Her madde bir test: B-1/1 üç bölüm (Karşılama, Hazır cevaplar, Cevap bulunamadığında; 1 ve 3 katlanır, özetli),
// Bot adı + dili ⋯ Diğer › "Bot ayarları…" diyaloğunda (ck.modal.ac), hatalariIsle kapalı bölümü / diyaloğu açıp alana odaklar; B-1/3 buton
// düzenleyici ≥561 tek satır, ⋯ menüsünde Yukarı/Aşağı taşı/Kaldır, tutamaçta ↑/↓, canlı duyuru, Kaldır + Geri al; B-1/4 sözlük (TR/EN),
// sunucu alan adları ve alanAdi anahtarları aynı; B-4/2 hazır/AI modunda tonsuz ck-uyari + "Karma moda geç"; değişmeyenler; ?v.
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
const GENIS = blok("@media (min-width:561px)");
const DAR = blok("@media (max-width:560px)");

/* ---------- küçük sahte DOM: gerçek bolum / butonDuzenleyici / botAyarAc / hatalariIsle / modNot / karmaGec kodu koşar ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.children = []; this.l = {}; this.className = ""; this.hidden = false; this.value = ""; this.checked = false; this.parentNode = null; this.open = false; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === "id") this.id = String(v); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  hasAttribute(k) { return this.attrs.has(k); }
  removeAttribute(k) { this.attrs.delete(k); }
  appendChild(c) { if (c.parentNode && c.parentNode.removeChild) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === BODY; }
  addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
  yay(t, e = {}) { const ev = { target: this, preventDefault() { ev.dp = true; }, ...e }; (this.l[t] || []).forEach((fn) => fn(ev)); return ev; }
  click() { this.yay("click"); }
  focus() { DOC.activeElement = this; }
  set textContent(v) { this.children = [new Metin(v)]; }
  get textContent() { return this.children.map((c) => c.textContent).join(""); }
  set placeholder(v) { this.setAttribute("placeholder", v); }
  get placeholder() { return this.getAttribute("placeholder"); }
  get classList() { const e = this; const l = () => e.className.split(" ").filter(Boolean);
    return { add(x) { if (!l().includes(x)) e.className = (e.className + " " + x).trim(); }, remove(x) { e.className = l().filter((y) => y !== x).join(" "); },
      contains(x) { return l().includes(x); }, toggle(x, on) { if (on === undefined) on = !l().includes(x); if (on) this.add(x); else this.remove(x); } }; }
  hepsi(f, out = []) { for (const c of this.children) if (c instanceof El) { if (f(c)) out.push(c); c.hepsi(f, out); } return out; }
  sinif(x) { return this.hepsi((c) => c.className.split(" ").includes(x)); }
  esle(s) { if (s[0] === "#") return this.id === s.slice(1); if (s[0] === ".") return this.className.split(" ").includes(s.slice(1)); return this.tagName === s.toUpperCase(); }
  querySelector(s) { const p = s.trim().split(/\s+/); let l = [this];
    for (const x of p) l = l.flatMap((e) => e.hepsi((c) => c.esle(x))); return l[0] || null; }
  querySelectorAll(s) { if (s === ".cb-buton-sat input[type=text]") return this.sinif("cb-buton-sat").flatMap((r) => r.hepsi((c) => c.tagName === "INPUT" && c.getAttribute("type") === "text"));
    return this.hepsi((c) => c.esle(s)); }
  closest(sel) { for (let x = this; x instanceof El; x = x.parentNode) if (x.esle(sel)) return x; return null; }
  close(v) { this.open = false; this.returnValue = v || ""; this.yay("close"); }
  /* erişilebilir ad yaklaşığı: aria-hidden alt ağaç sayılmaz */
  ad() { return this.children.map((c) => (c instanceof El ? (c.getAttribute("aria-hidden") === "true" ? "" : c.ad()) : c.textContent)).join(""); }
}
class Metin { constructor(t) { this.textContent = String(t); } }
const BODY = new El("body");
const DOC = { createElement: (t) => new El(t), createTextNode: (t) => new Metin(t), activeElement: null, body: BODY, getElementById: (id) => BODY.hepsi((c) => c.id === id)[0] || null };

const METIN = { tr: { karsilama: "Merhaba!", geri: "Anlamadım.", devir: "Aktarıyorum.", btn_lead: "Bilgilerimi bırak", btn_insan: "Bir insanla görüş" },
  en: { karsilama: "Hi!", geri: "Didn't get it.", devir: "Passing you on.", btn_lead: "Leave my details", btn_insan: "Talk to a human" } };

function kur({ en = false, tas = {}, bot = {}, ck = true } = {}) {
  DOC.activeElement = null; BODY.children = [];
  const T = (tr, enM) => (en ? enM : tr);
  const k = { degisti: 0, duyuru: [], toast: [], modal: [], sekme: [], niyetAc: [], modCiz: 0, modNot: 0, onizle: 0, dilYaz: 0, liste: 0 };
  const S = { bolum: {}, acik: {}, sekme: "cevaplar", bot: { id: 1, ...bot }, tas: { id: 1, ad: "Mağaza asistanı", dil: "tr", mod: "karma", karsilama: "", menu: [], niyetler: [], bulunamazsa: "ikisi", ...tas } };
  const R = { kaydetler: [], panel: new El("div"), mod: new El("div") };
  BODY.appendChild(R.panel);
  const ikon = (ad) => { const s = new El("svg"); s.className = "cb-ikon"; s.setAttribute("data-ikon", ad); return s; };
  const govde = [
    "var LOC=" + JSON.stringify(en ? "en-US" : "tr-TR") + ";var uid=0;function yid(p){return 'cb-'+(p||'x')+'-'+(++uid)}",
    "function sayi(n){return Number(n||0).toLocaleString(LOC)}",
    "function bosalt(e){e.children=[]}",
    "function sr(t){return h('span',{class:'sr',text:t})}",
    "var SN={AD:60,KARSILAMA:300,GERI:300,DEVIR:300,MENU:13,BUTON:13,ETIKET:20,NIYET:100,NIYET_AD:60,ORNEK:20,ANAHTAR:30,CEVAP:1000,PERSONA:600,BILGI:20000,ALAN:10,BASLIK:40};",
    "var HEDEF_RE=/^(n:[a-z0-9_-]{1,24}|lead|insan|menu|url:https:\\/\\/[^\\s]{1,300})$/;var K_RE=/^[a-z0-9_-]{1,24}$/;var ALAN_RE=/./;var RENK_RE=/./;var EPOSTA_RE=/^[^@\\s]+@[^@\\s]+\\.[a-z]{2,}$/i;",
    "var ALAN={};",
    fonk("f"), fonk("h"), fonk("ekle"), fonk("dby"), fonk("dugme"), fonk("ikonDugme"), fonk("doluMetin"), fonk("metinVars"), fonk("sayac"),
    fonk("alanKutu"), fonk("kaydetAlan"), fonk("alanHata"), fonk("hataSil"), fonk("hedefTur"), fonk("pil"),
    fonk("butonDuzenleyici"), fonk("suruklemeKur"), fonk("dogrulaButonlar"), fonk("dogrula"), fonk("nedenMetni"), fonk("alanSekme"), fonk("alanBul"),
    fonk("hatalariTemizle"), "var AYAR_ALAN={ad:1};", fonk("hatalariIsle"), fonk("alanAdi"), fonk("botAyarAc"),
    fonk("bolum"), fonk("bolumAcik"), fonk("kisalt"), fonk("karsilamaOzet"), fonk("bulunamazMetni"),
    JS.match(/\n  var BULUNAMAZ=[\s\S]*?\]\];/)[0], fonk("bulunamazOzet"), fonk("bildirimIpucu"), fonk("modNot"), fonk("karmaOnerilir"), fonk("karmaGecYaz"), fonk("karmaGec"),
    "var butonYigin=null;", fonk("butonSil"), fonk("butonGeriAl"),
    "return {butonDuzenleyici:butonDuzenleyici,botAyarAc:botAyarAc,hatalariIsle:hatalariIsle,alanAdi:alanAdi,bolum:bolum,bolumAcik:bolumAcik,karsilamaOzet:karsilamaOzet,bulunamazOzet:bulunamazOzet,bulunamazMetni:bulunamazMetni,bildirimIpucu:bildirimIpucu,modNot:modNot,karmaGec:karmaGec,karmaOnerilir:karmaOnerilir,karmaGecYaz:karmaGecYaz,ALAN:function(){return ALAN},nedenMetni:nedenMetni};"].join("\n");
  const ckApi = ck ? { modal: { ac: (dlg, tetik) => { k.modal.push({ dlg, tetik }); dlg.open = true; } }, baslat: () => {} } : undefined;
  const win = { ck: ckApi };
  const fn = new Function("d", "T", "ikon", "api", "S", "R", "METIN", "window", "degisti", "canliDuyur", "geriBildir", "gorunur", "sekmeSec", "niyetKartYenile",
    "karsilamaOnizle", "modCiz", "modNotlari", "setTimeout", "sekmeBirak", "niyetListeCiz", "css", govde);
  const o = fn(DOC, T, ikon, { bosMu: (b) => b.getAttribute("aria-disabled") === "true" }, S, R, METIN, win, () => k.degisti++, (m) => k.duyuru.push(m),
    (m, tur, eylem) => { const el = BODY.appendChild(new El("div")); const t = { m, tur, eylem, el, kapandi: false, kapat() { t.kapandi = true; if (el.parentNode) el.parentNode.removeChild(el); } };
      k.toast.push(t); return ck ? t : null; }, (x) => !!x && x.isConnected && !x.hidden, (s) => { k.sekme.push(s); S.sekme = s; },
    (i) => k.niyetAc.push(i), () => k.onizle++, () => k.modCiz++, () => k.modNot++, (f) => f(), () => true, () => k.liste++, (x) => x);
  return { ...o, k, S, R, T, win };
}
const DIL = [["tr", false], ["en", true]];
const ogeler = (satir) => satir.sinif("ck-acilir__oge");
const islem = (satir, ad) => ogeler(satir).find((x) => x.getAttribute("data-islem") === ad);
const etiketler = (kap) => kap.sinif("cb-buton-sat").map((r) => r.sinif("kutu")[0].value);
const MENU = () => [{ etiket: "Fiyatlar", hedef: "menu" }, { etiket: "Kargo", hedef: "lead" }, { etiket: "İletişim", hedef: "insan" }];

/* ---------- B-1/1 üç bölüm ---------- */
test("B-1/1: Cevaplar konuşma sırasıyla üç bölüm — Karşılama, Hazır cevaplar, Cevap bulunamadığında; eski 'Genel' kartı ve Bot adı/dili sekmede yok", () => {
  const c = fonk("cevaplarCiz");
  const i1 = c.indexOf("bolum('karsilama',T('Karşılama','Welcome')"), i2 = c.indexOf("T('Hazır cevaplar','Quick replies')"), i3 = c.indexOf("bolum('bulunamazsa',T('Cevap bulunamadığında','When nothing matches')");
  assert.ok(i1 > 0 && i2 > i1 && i3 > i2, "sıra: Karşılama → Hazır cevaplar → Cevap bulunamadığında");
  assert.doesNotMatch(c, /T\('Genel','General'\)/);
  assert.doesNotMatch(c, /T\('Bot adı','Bot name'\)|T\('Bot dili','Bot language'\)|alan:'ad'/, "Bot adı ve dili diyalogda");
  // Karşılama bölümünde: mesaj, menü butonları (h3), düzenleyici, önizleme; 3. bölümde geri dönüş, seçenek, devir, bildirim
  const k = c.slice(i1, i2), b = c.slice(i3);
  for (const x of ["alan:'karsilama'", "T('Menü butonları','Menu buttons')", "butonDuzenleyici({yol:'menu'", "R.karsOn"]) assert.ok(k.includes(x), x);
  for (const x of ["alan:'geri_donus'", "name:'cb-bulunamazsa'", "alan:'devir_mesaji'", "alan:'bildirim_eposta'"]) assert.ok(b.includes(x), x);
  assert.ok(b.indexOf("alan:'geri_donus'") < b.indexOf("name:'cb-bulunamazsa'") && b.indexOf("name:'cb-bulunamazsa'") < b.indexOf("alan:'devir_mesaji'") && b.indexOf("alan:'devir_mesaji'") < b.indexOf("alan:'bildirim_eposta'"));
  assert.match(c, /if\('bildirim_eposta' in S\.bot\)\{/, "bildirim alanı yalnız sunucu döndürüyorsa (değişmedi)");
});

test("B-1/1: bölüm APG accordion — h2 > düğme[aria-expanded][aria-controls], özet aria-describedby; ilk açılışta kapalı, durum S.bolum'da", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { karsilama: "Merhaba! Size nasıl yardımcı olabilirim? Kargo, iade ve ödeme sorularını cevaplarım.", menu: MENU() } });
    const b = s.bolum("karsilama", en ? "Welcome" : "Karşılama", "açıklama", s.karsilamaOzet);
    BODY.appendChild(b.kok);
    assert.equal(b.kok.tagName, "SECTION"); assert.equal(b.kok.className, "sheet cb-kart cb-bolum"); assert.equal(b.kok.getAttribute("data-bolum"), "karsilama");
    const h2 = b.kok.querySelector("h2"), btn = h2.children[0], oz = b.kok.sinif("cb-bolum-oz")[0];
    assert.equal(b.kok.getAttribute("aria-labelledby"), h2.id);
    assert.equal(btn.tagName, "BUTTON"); assert.equal(btn.getAttribute("type"), "button");
    assert.equal(btn.getAttribute("aria-expanded"), "false"); assert.equal(btn.getAttribute("aria-controls"), b.govde.id);
    assert.equal(btn.getAttribute("aria-describedby"), oz.id);
    assert.equal(b.govde.hidden, true);
    assert.equal(oz.textContent, en ? "“Merhaba! Size nasıl yardımcı olabilirim? Kargo, iade ve öde…” · 3 menu buttons" : "“Merhaba! Size nasıl yardımcı olabilirim? Kargo, iade ve öde…” · 3 menü butonu", "60 karakterde kısalır");
    btn.click();
    assert.equal(btn.getAttribute("aria-expanded"), "true"); assert.equal(b.govde.hidden, false); assert.equal(s.S.bolum.karsilama, true);
    assert.equal(oz.textContent, "açıklama", "açıkken kısa açıklama");
    assert.ok(b.kok.classList.contains("cb-bolum-acik"));
    // yeniden çizimde (sekme / bot değişimi) açık kalır
    const b2 = s.bolum("karsilama", "x", "açıklama", s.karsilamaOzet);
    assert.equal(b2.govde.hidden, false);
    btn.click(); assert.equal(s.S.bolum.karsilama, false);
  }
  // boş karşılama + menü yok özeti; Cevap bulunamadığında özeti seçime göre kısa cümle + bildirim
  const s = kur({ tas: { menu: [], bulunamazsa: "lead", bildirim_eposta: "destek@ornek.com" }, bot: { bildirim_eposta: "" } });
  assert.equal(s.karsilamaOzet(), "Varsayılan karşılama mesajı · Menü butonu yok");
  assert.equal(s.bulunamazOzet(), "Bilgi toplar · Bildirim: destek@ornek.com");
  s.S.tas.bulunamazsa = "ikisi"; s.S.tas.bildirim_eposta = "";
  assert.equal(s.bulunamazOzet(), "Bilgi toplar ve ekibe aktarır · Bildirim e-postası yok");
  const e = kur({ en: true, tas: { bulunamazsa: "yok" } });
  assert.equal(e.bulunamazOzet(), "Only sends the message", "bildirim alanı yoksa (eski worker) yalnız seçim");
  // CSS: başlık satırının tamamı tıklanır, 44 px (--cb-d), ok açıkken döner, odak halkası
  assert.match(KURAL, /\.cb-bolum-ac\{display:flex;[^}]*min-height:var\(--cb-d\)/);
  assert.match(KURAL, /\.cb-bolum-ust\{position:relative;/);
  assert.match(KURAL, /\.cb-bolum-ac::after\{content:"";position:absolute;inset:0;/);
  assert.match(KURAL, /\.cb-bolum-ac\[aria-expanded=true\]>\.cb-ikon\{transform:rotate\(180deg\)\}/);
  assert.match(KURAL, /\.cb-bolum-ac:focus-visible::after\{outline:var\(--odak-kalin\) solid var\(--focus\)/);
  assert.match(KURAL, /\.cb-kok \.cb-bolum-oz\{margin:0;max-inline-size:none;overflow:hidden;white-space:nowrap;text-overflow:ellipsis\}/);
});

test("B-1/1: Bot ayarları diyaloğu — kit ck-modal, ck.modal.ac(dlg, tetik), Bot adı + Bot dili, tek data-ck-birincil 'Bitti'; boş adla kapanmaz", () => {
  for (const [, en] of DIL) {
    const s = kur({ en });
    const tetik = BODY.appendChild(new El("button"));
    const dlg = s.botAyarAc(tetik);
    assert.equal(dlg.tagName, "DIALOG"); assert.equal(dlg.className, "ck-modal cb-ayar-dlg"); assert.equal(dlg.parentNode, BODY, "body'de (panel.js birincil seçimi dışında)");
    assert.deepEqual(s.k.modal.map((x) => x.tetik), [tetik]);
    const bas = dlg.querySelector("h2");
    assert.equal(bas.textContent, en ? "Bot settings" : "Bot ayarları"); assert.equal(dlg.getAttribute("aria-labelledby"), bas.id);
    const fm = dlg.children[0];
    assert.equal(fm.tagName, "FORM"); assert.equal(fm.className, "ck-modal__ic cb-kok"); assert.equal(fm.getAttribute("method"), "dialog");
    const ad = s.ALAN().ad.i, sel = dlg.querySelector("select");
    assert.equal(ad.value, "Mağaza asistanı"); assert.ok(dlg.hepsi((x) => x === ad).length, "Bot adı diyalogda (ALAN.ad)");
    assert.deepEqual(sel.hepsi((x) => x.tagName === "OPTION").map((x) => x.value || x.getAttribute("value")), ["tr", "en"]);
    const bir = dlg.hepsi((x) => x.hasAttribute("data-ck-birincil"));
    assert.equal(bir.length, 1); assert.equal(bir[0].textContent, en ? "Done" : "Bitti"); assert.equal(bir[0].getAttribute("type"), "submit");
    assert.ok(dlg.querySelector(".cb-ayar-not").textContent.length > 0, "otomatik kayıt notu");
    // ikinci çağrı aynı diyaloğu döndürür
    assert.equal(s.botAyarAc(tetik), dlg);
    // boş ad: alan altı hata, açık kalır; ad yazılınca Bitti kapatır
    ad.value = ""; ad.yay("input");
    assert.equal(s.S.tas.ad, ""); assert.ok(s.k.degisti > 0, "canlı: otomatik kayıt akışı");
    fm.yay("submit");
    assert.equal(dlg.open, true);
    assert.equal(ad.getAttribute("aria-invalid"), "true"); assert.equal(s.ALAN().ad.h.textContent, en ? "Give your bot a name." : "Botuna bir ad ver.");
    assert.equal(DOC.activeElement, ad);
    ad.value = "Destek"; ad.yay("input"); fm.yay("submit");
    assert.equal(dlg.open, false); assert.equal(dlg.returnValue, "bitti");
    assert.equal(s.R.ayarDlg, null);
  }
});

test("B-1/1: diyalogda bot dili — S.tas.dil, R.dilYaz (yer tutucular, düğme adlı ipuçları, özetler) ve otomatik kayıt; tetik yoksa görünen Kaydet", () => {
  const s = kur();
  s.R.dilYaz = () => s.k.dilYaz++;
  const kaydet = BODY.appendChild(new El("button")); s.R.kaydetler.push(kaydet);
  const goster = BODY.appendChild(new El("button")); goster.className = "btn cb-goster";
  const dlg = s.botAyarAc(goster);
  assert.equal(s.k.modal[0].tetik, kaydet, "Göster yeniden çizilip kaybolur; odak dönüşü Kaydet'e");
  const sel = dlg.querySelector("select");
  sel.value = "en"; sel.yay("change");
  assert.equal(s.S.tas.dil, "en"); assert.equal(s.k.dilYaz, 1); assert.ok(s.k.degisti >= 1);
  // dil değişince bulunamazsa ipucu ve bildirim ipucu düğme adlarını botun dilinde verir
  assert.equal(s.bulunamazMetni("ikisi"), "Mesajın altına “Leave my details” ve “Talk to a human” düğmeleri eklenir.");
  const f = fonk("cevaplarCiz");
  assert.match(f, /R\.dilYaz=function\(\)\{\s*karsilamaK\.inp\.placeholder=metinVars\(S\.tas,'karsilama'\);geriK\.inp\.placeholder=metinVars\(S\.tas,'geri'\);devirK\.inp\.placeholder=metinVars\(S\.tas,'devir'\);\s*bulIp\.textContent=bulunamazMetni\(S\.tas\.bulunamazsa\|\|'ikisi'\);if\(bilIp\)bilIp\.textContent=bildirimIpucu\(\);\s*kb\.ozetYaz\(\);bb\.ozetYaz\(\);karsilamaOnizle\(\);/);
  assert.match(fonk("sekmeCiz"), /R\.dilYaz=null;/, "başka sekmede eski referans kalmaz");
  // CSS: 480 px; ≤768 alttan açılan sayfa, 44 px düğme
  assert.match(KURAL, /\n\.cb-ayar-dlg\{width:min\(480px,calc\(100vw - 32px\)\)\}/);
  assert.match(blok("@media (max-width:768px)"), /\.cb-ayar-dlg\{width:100%;max-width:100%;margin:auto 0 0;border-radius:var\(--ck-r-lg\) var\(--ck-r-lg\) 0 0;/);
  assert.match(blok("@media (max-width:768px)"), /\.cb-ayar-dlg \.ck-modal__ayak>\.btn\{min-height:var\(--dokunma\)\}/);
});

test("B-1/1: hatalariIsle — eksik Bot adı (ilk hata) Göster'le diyaloğu açıp alana odaklar; otomatik kayıtta diyalog açılmaz", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { ad: "" } });
    s.hatalariIsle([{ alan: "ad", neden: "bos" }], false);
    assert.equal(s.k.modal.length, 0, "otomatik kayıt: kendiliğinden açılmaz");
    s.hatalariIsle([{ alan: "ad", neden: "bos" }], true);
    assert.equal(s.k.modal.length, 1);
    const ad = s.ALAN().ad;
    assert.equal(ad.i.getAttribute("aria-invalid"), "true"); assert.equal(ad.h.textContent, en ? "Give your bot a name." : "Botuna bir ad ver.");
    assert.equal(DOC.activeElement, ad.i);
    assert.deepEqual(s.k.sekme, [], "bot adı için sekme değişmez");
    assert.equal(s.k.toast.length, 0, "alan bulundu: 'Kaydedilemedi' bildirimi yok");
  }
});

test("B-1/1: hatalariIsle — kapalı bölümdeki alan Göster'le açılır ve odaklanır; otomatik kayıtta bölüm kapalı kalır", () => {
  const s = kur();
  const b = s.bolum("bulunamazsa", "Cevap bulunamadığında", "açıklama", s.bulunamazOzet);
  BODY.appendChild(b.kok);
  const inp = b.govde.appendChild(new El("input")), hata = b.govde.appendChild(new El("p"));
  s.ALAN().bildirim_eposta = { i: inp, h: hata };
  s.hatalariIsle([{ alan: "bildirim_eposta", neden: "bicim" }], false);
  assert.equal(b.govde.hidden, true, "otomatik kayıt: açılmaz");
  assert.equal(inp.getAttribute("aria-invalid"), "true");
  s.hatalariIsle([{ alan: "bildirim_eposta", neden: "bicim" }], true);
  assert.equal(b.govde.hidden, false); assert.equal(s.S.bolum.bulunamazsa, true);
  assert.equal(DOC.activeElement, inp);
  assert.equal(hata.textContent, "Geçerli bir e-posta adresi yaz, ör. ornek@sirketin.com");
  // menü butonu (Karşılama) hatası da bölümü açar
  const k = s.bolum("karsilama", "Karşılama", "a", s.karsilamaOzet); BODY.appendChild(k.kok);
  const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
  s.S.tas.menu = [{ etiket: "", hedef: "menu" }]; ed.ciz(); k.govde.appendChild(ed.kok);
  s.hatalariIsle([{ alan: "menu.0.etiket", neden: "bos" }], true);
  assert.equal(k.govde.hidden, false);
  assert.equal(DOC.activeElement, s.ALAN()["menu.0.etiket"].i);
  assert.equal(s.ALAN()["menu.0.etiket"].h.textContent, "Butona bir ad ver.");
  // kaynak: bolumAcik yalnız odakla iken; diyalog yalnız ilk hata ayar alanıysa ve alan DOM'da değilse
  const hi = fonk("hatalariIsle");
  assert.match(hi, /if\(odakla&&hl\.length&&AYAR_ALAN\[hl\[0\]\.alan\]&&!alanBul\(hl\[0\]\.alan\)\)botAyarAc\(d\.activeElement\);/);
  assert.match(hi, /if\(odakla\)bolumAcik\(y\.i\);/);
});

/* ---------- B-1/3 buton düzenleyici ---------- */
test("B-1/3: satır [tutamaç][buton yazısı][ne yapsın?][⋯]; sütun başlıkları bir kez (aria-hidden), satır etiketleri ekran okuyucuda", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { menu: MENU() } });
    const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
    const bas = ed.kok.sinif("cb-buton-bas");
    assert.equal(bas.length, 1); assert.equal(bas[0].getAttribute("aria-hidden"), "true");
    assert.deepEqual(bas[0].children.map((x) => x.textContent), en ? ["", "Button label", "What it does", ""] : ["", "Buton yazısı", "Ne yapsın?", ""]);
    const sat = ed.kok.sinif("cb-buton-sat");
    assert.equal(sat.length, 3);
    const r = sat[1];
    assert.deepEqual(r.children.map((x) => x.className), ["cb-ikon-d cb-tut cb-buton-tut", "alan-k cb-be", "alan-k cb-bh", "ck-acilir cb-buton-diger", "cb-buton-url"]);
    assert.equal(r.children[0].getAttribute("aria-label"), en ? "Move: Shipping. Use arrow keys to reorder.".replace("Shipping", "Kargo") : "Taşı: Kargo. Ok tuşlarıyla sırasını değiştir.");
    const lb = r.children[2].querySelector("label");
    assert.equal(lb.ad(), en ? "Button 2: What it does" : "Buton 2: Ne yapsın?", "gizli etiket satırı söyler");
    // inceleme 6 (WCAG 2.5.3): metin girdisinin adı görünen sütun başlığını ("Buton yazısı") da taşır; ≤560'ta görünen "Buton 2" başta
    assert.equal(r.children[1].querySelector("label").ad(), en ? "Button 2: Button label" : "Buton 2: Buton yazısı");
    // ⋯: kit ck-acilir + data-ck-acilir-liste; Yukarı/Aşağı taşı, ayraç, Kaldır (tehlike, en altta)
    const dB = r.children[3].children[0], pan = r.children[3].children[1];
    assert.ok(dB.hasAttribute("data-ck-acilir") && dB.hasAttribute("data-ck-acilir-liste"));
    assert.equal(dB.getAttribute("aria-controls"), pan.id); assert.equal(dB.getAttribute("aria-expanded"), "false");
    assert.equal(dB.getAttribute("aria-label"), en ? "Button actions: Kargo" : "Buton işlemleri: Kargo");
    assert.equal(pan.className, "ck-acilir__panel cb-diger-panel"); assert.equal(pan.hidden, true);
    assert.deepEqual(pan.children.map((x) => x.className), ["ck-acilir__liste", "ck-acilir__ayrac", "ck-acilir__liste"]);
    assert.deepEqual(ogeler(r).map((x) => x.getAttribute("data-islem")), ["yukari", "asagi", "kaldir"]);
    assert.deepEqual(ogeler(r).map((x) => x.children[1].textContent), en ? ["Move up", "Move down", "Remove"] : ["Yukarı taşı", "Aşağı taşı", "Kaldır"]);
    assert.ok(islem(r, "kaldir").classList.contains("ck-acilir__oge--tehlike"));
    // uçlar: ilk satırda Yukarı, son satırda Aşağı devre dışı + neden okunur
    assert.equal(islem(sat[0], "yukari").getAttribute("aria-disabled"), "true");
    assert.equal(islem(sat[0], "yukari").ad(), en ? "Move up, already at the top" : "Yukarı taşı, zaten en üstte");
    assert.equal(islem(sat[2], "asagi").getAttribute("aria-disabled"), "true");
    assert.equal(islem(sat[1], "yukari").getAttribute("aria-disabled"), null);
    // ALAN anahtarları aynı (hatalariIsle ve sunucu hata yolları)
    assert.ok(["menu.0.etiket", "menu.0.hedef", "menu.2.etiket", "menu"].every((x) => s.ALAN()[x]));
  }
  assert.doesNotMatch(KOD, /cb-buton-sil/, "satır içi çöp kutusu kalktı (⋯ › Kaldır)");
});

test("B-1/3: tutamaçta ↑/↓ sırayı değiştirir, odak tutamaçta kalır, canlı duyurulur; uçta etkisiz", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { menu: MENU() } });
    const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
    BODY.appendChild(ed.kok);
    let tut = ed.kok.sinif("cb-buton-tut")[0];
    const ev = tut.yay("keydown", { key: "ArrowDown" });
    assert.ok(ev.dp, "preventDefault (sayfa kaymaz)");
    assert.deepEqual(s.S.tas.menu.map((x) => x.etiket), ["Kargo", "Fiyatlar", "İletişim"]);
    assert.deepEqual(etiketler(ed.kok), ["Kargo", "Fiyatlar", "İletişim"]);
    assert.equal(DOC.activeElement, ed.kok.sinif("cb-buton-tut")[1], "odak taşınan satırın tutamacında");
    assert.deepEqual(s.k.duyuru, [en ? "Fiyatlar: moved to position 2" : "Fiyatlar: 2. sıraya taşındı"]);
    assert.ok(s.k.degisti > 0);
    ed.kok.sinif("cb-buton-tut")[1].yay("keydown", { key: "ArrowUp" });
    assert.deepEqual(s.S.tas.menu.map((x) => x.etiket), ["Fiyatlar", "Kargo", "İletişim"]);
    const n = s.k.duyuru.length;
    ed.kok.sinif("cb-buton-tut")[0].yay("keydown", { key: "ArrowUp" });
    assert.equal(s.k.duyuru.length, n, "en üstte: değişiklik ve duyuru yok");
  }
  // niyetTasi deseni ve sürükleme ortak yardımcıda
  const bd = fonk("butonDuzenleyici");
  assert.match(bd, /tut\.addEventListener\('keydown',function\(e\)\{if\(e\.key==='ArrowUp'\)\{e\.preventDefault\(\);tasi\(i,i-1\)\}else if\(e\.key==='ArrowDown'\)\{e\.preventDefault\(\);tasi\(i,i\+1\)\}\}\);/);
  assert.match(bd, /suruklemeKur\(tut,li,i,\{liste:ul,sinif:'cb-buton-sat',/);
  assert.match(fonk("surukleKur"), /suruklemeKur\(tut,li,i,\{liste:function\(\)\{return R\.niyetListe\},sinif:'cb-niyet',tasi:niyetTasi,iptal:niyetListeCiz\}\)/, "niyet listesi aynı davranış");
});

test("B-1/3: ⋯ Yukarı/Aşağı taşı — sıra değişir, odak taşınan satırın ⋯ düğmesine, canlı duyuru; devre dışı öğe bir şey yapmaz", () => {
  const s = kur({ tas: { menu: MENU() } });
  const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
  BODY.appendChild(ed.kok);
  islem(ed.kok.sinif("cb-buton-sat")[0], "asagi").click();
  assert.deepEqual(etiketler(ed.kok), ["Kargo", "Fiyatlar", "İletişim"]);
  assert.equal(DOC.activeElement, ed.kok.sinif("cb-buton-diger-b")[1]);
  assert.deepEqual(s.k.duyuru, ["Fiyatlar: 2. sıraya taşındı"]);
  islem(ed.kok.sinif("cb-buton-sat")[2], "yukari").click();
  assert.deepEqual(etiketler(ed.kok), ["Kargo", "İletişim", "Fiyatlar"]);
  islem(ed.kok.sinif("cb-buton-sat")[0], "yukari").click();
  assert.deepEqual(etiketler(ed.kok), ["Kargo", "İletişim", "Fiyatlar"], "aria-disabled");
});

test("B-1/3: ⋯ Kaldır onaysız, toast + Geri al (§2.4); odak aynı sıradaki ⋯'ye, liste boşalınca 'Buton ekle'ye; Geri al eski yerine koyar", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { menu: MENU() } });
    const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
    BODY.appendChild(ed.kok);
    islem(ed.kok.sinif("cb-buton-sat")[1], "kaldir").click();
    assert.deepEqual(s.S.tas.menu.map((x) => x.etiket), ["Fiyatlar", "İletişim"]);
    assert.equal(DOC.activeElement, ed.kok.sinif("cb-buton-diger-b")[1]);
    assert.equal(s.k.toast.length, 1);
    assert.equal(s.k.toast[0].m, en ? "“Kargo” button removed." : "“Kargo” butonu kaldırıldı.");
    assert.equal(s.k.toast[0].tur, "ok"); assert.equal(s.k.toast[0].eylem.ad, en ? "Undo" : "Geri al");
    s.k.toast[0].eylem.fn();
    assert.deepEqual(s.S.tas.menu.map((x) => x.etiket), ["Fiyatlar", "Kargo", "İletişim"]);
    assert.equal(DOC.activeElement, ed.kok.sinif("cb-buton-diger-b")[1]);
    assert.equal(s.k.duyuru.pop(), en ? "“Kargo” button is back." : "“Kargo” butonu geri geldi.");
    // bot değiştiyse Geri al geri koymaz ve nedenini söyler
    islem(ed.kok.sinif("cb-buton-sat")[0], "kaldir").click();
    const eski = s.S.tas; s.S.tas = { id: 2, menu: [] }; s.S.bot = { id: 2 };
    s.k.toast[s.k.toast.length - 1].eylem.fn();
    assert.deepEqual(eski.menu.map((x) => x.etiket), ["Kargo", "İletişim"]); assert.deepEqual(s.S.tas.menu, []);
    assert.equal(s.k.toast.pop().m, en ? "This removal can't be undone because the bot changed." : "Bot değiştiği için bu kaldırma geri alınamadı.");
  }
  const s = kur({ tas: { menu: [{ etiket: "Tek", hedef: "menu" }] } });
  const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
  BODY.appendChild(ed.kok);
  const tek = ed.kok.sinif("cb-buton-sat")[0];
  assert.equal(islem(tek, "yukari").getAttribute("aria-disabled"), "true"); assert.equal(islem(tek, "asagi").getAttribute("aria-disabled"), "true");
  islem(tek, "kaldir").click();
  assert.equal(s.S.tas.menu.length, 0);
  assert.equal(ed.kok.sinif("cb-buton-bas").length, 0, "boş listede başlık satırı yok");
  assert.equal(DOC.activeElement.textContent, "Buton ekle");
  // kit yoksa canlı bölge okur
  const y = kur({ ck: false, tas: { menu: MENU() } });
  const ey = y.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => y.S.tas.menu, yaz: (l) => { y.S.tas.menu = l; } });
  BODY.appendChild(ey.kok);
  islem(ey.kok.sinif("cb-buton-sat")[0], "kaldir").click();
  assert.deepEqual(y.k.duyuru, ["“Fiyatlar” butonu kaldırıldı."]);
});

test("B-1/3: buton yazısı değişince tutamaç ve ⋯ adı güncellenir; adsız buton 'Buton n' diye anılır", () => {
  const s = kur({ tas: { menu: [{ etiket: "", hedef: "menu" }] } });
  const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
  const r = ed.kok.sinif("cb-buton-sat")[0];
  assert.equal(r.children[3].children[0].getAttribute("aria-label"), "Buton işlemleri: Buton 1");
  const et = r.sinif("kutu")[0]; et.value = "Kampanya"; et.yay("input");
  assert.equal(r.children[0].getAttribute("aria-label"), "Taşı: Kampanya. Ok tuşlarıyla sırasını değiştir.");
  assert.equal(r.children[3].children[0].getAttribute("aria-label"), "Buton işlemleri: Kampanya");
});

test("B-1/3 CSS: ≥561 tek satır ızgara + görsel gizli etiket + başlık satırı; ≤560 yığılı (tutamaç ve ⋯ girdinin hizasında), çizgili satır", () => {
  assert.match(KURAL, /\.cb-buton-sat\{display:grid;grid-template-columns:var\(--cb-d\) minmax\(0,1fr\) minmax\(0,1fr\) var\(--cb-d\);[^}]*padding:var\(--s3\) 0;border:0;border-bottom:1px solid var\(--line\);border-radius:0;background:transparent\}/);
  assert.match(KURAL, /\n\.cb-buton-bas\{display:none\}/);
  assert.match(GENIS, /\.cb-buton-bas\{display:grid;grid-template-columns:var\(--cb-d\) minmax\(0,1fr\) minmax\(0,1fr\) var\(--cb-d\);/);
  assert.match(GENIS, /\.cb-buton-sat \.etiket\{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset\(50%\);white-space:nowrap;border:0\}/);
  assert.match(GENIS, /\.cb-buton-sat\{padding-block:var\(--s2\)\}/);
  assert.match(DAR, /\.cb-buton-sat\{grid-template-columns:var\(--cb-d\) minmax\(0,1fr\) var\(--cb-d\);gap:var\(--s2\)\}/);
  assert.match(DAR, /\.cb-bh\{grid-column:2;grid-row:2\}/);
  assert.match(DAR, /\.cb-buton-diger\{grid-column:3;grid-row:1;align-self:end\}/);
  assert.doesNotMatch(KURAL, /cb-buton-sil/);
});

test("İnceleme 3: art arda Kaldır tek Geri al toast'unda ('3 buton kaldırıldı'); eski toast kapanır; Geri al hepsini eski sırasıyla koyar", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { menu: MENU() } });
    const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
    BODY.appendChild(ed.kok);
    islem(ed.kok.sinif("cb-buton-sat")[0], "kaldir").click();
    islem(ed.kok.sinif("cb-buton-sat")[1], "kaldir").click();
    islem(ed.kok.sinif("cb-buton-sat")[0], "kaldir").click();
    assert.equal(s.S.tas.menu.length, 0);
    assert.equal(s.k.toast.filter((t) => !t.kapandi).length, 1, "ekranda tek kalıcı Geri al");
    const t = s.k.toast[s.k.toast.length - 1];
    assert.equal(t.m, en ? "3 buttons removed." : "3 buton kaldırıldı.");
    t.eylem.fn();
    assert.deepEqual(s.S.tas.menu.map((x) => x.etiket), ["Fiyatlar", "Kargo", "İletişim"]);
    assert.equal(s.k.duyuru.pop(), en ? "3 buttons are back." : "3 buton geri geldi.");
    assert.equal(DOC.activeElement, ed.kok.sinif("cb-buton-diger-b")[0], "odak ilk kaldırılanın ⋯'sinde");
    t.eylem.fn(); assert.equal(s.S.tas.menu.length, 3, "ikinci Geri al etkisiz");
    // toast kapandıktan sonraki kaldırma yeni yığın açar
    islem(ed.kok.sinif("cb-buton-sat")[2], "kaldir").click();
    assert.equal(s.k.toast[s.k.toast.length - 1].m, en ? "“İletişim” button removed." : "“İletişim” butonu kaldırıldı.");
  }
  // menü + cevap butonları aynı yığında; her biri kendi listesine döner (veri S.tas'tan, k ile)
  const s = kur({ tas: { menu: MENU(), niyetler: [{ k: "kargo", ad: "Kargo", butonlar: [{ etiket: "İade", hedef: "insan" }] }] } });
  const m = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
  const nesne = () => s.S.tas.niyetler[0];
  const n = s.butonDuzenleyici({ yol: "niyetler.0.butonlar", max: 13, alan: "butonlar", sahip: nesne, al: () => nesne().butonlar, yaz: (v) => { nesne().butonlar = v; } });
  BODY.appendChild(m.kok); BODY.appendChild(n.kok);
  islem(n.kok.sinif("cb-buton-sat")[0], "kaldir").click();
  islem(m.kok.sinif("cb-buton-sat")[2], "kaldir").click();
  assert.equal(s.k.toast.filter((t) => !t.kapandi).length, 1);
  s.k.toast[s.k.toast.length - 1].eylem.fn();
  assert.deepEqual(s.S.tas.menu.map((x) => x.etiket), ["Fiyatlar", "Kargo", "İletişim"]);
  assert.deepEqual(s.S.tas.niyetler[0].butonlar.map((x) => x.etiket), ["İade"]);
  // kaynak: niyet kartı düzenleyicisi sahip/alan geçirir
  assert.match(fonk("niyetKart"), /butonDuzenleyici\(\{yol:y\+'\.butonlar',max:SN\.BUTON,alan:'butonlar',sahip:nesne,/);
});

test("İnceleme 4: Geri al düzenleyici ekrandan kalksa da (sekme / kart / yeniden çizim) geri koyar; konamazsa nedenini söyler", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { menu: MENU() } });
    const ed = s.butonDuzenleyici({ yol: "menu", max: 13, onIzle: false, al: () => s.S.tas.menu, yaz: (l) => { s.S.tas.menu = l; } });
    BODY.appendChild(ed.kok);
    islem(ed.kok.sinif("cb-buton-sat")[1], "kaldir").click();
    BODY.removeChild(ed.kok); s.S.sekme = "ai";
    s.k.toast[s.k.toast.length - 1].eylem.fn();
    assert.deepEqual(s.S.tas.menu.map((x) => x.etiket), ["Fiyatlar", "Kargo", "İletişim"], "veri geri geldi");
    assert.deepEqual(s.k.sekme, ["cevaplar"], "Cevaplar'a geçilir");
    assert.equal(s.k.duyuru.pop(), en ? "“Kargo” button is back." : "“Kargo” butonu geri geldi.");
    // liste doldu
    const t = kur({ en, tas: { menu: MENU() } });
    const e2 = t.butonDuzenleyici({ yol: "menu", max: 3, onIzle: false, al: () => t.S.tas.menu, yaz: (l) => { t.S.tas.menu = l; } });
    BODY.appendChild(e2.kok);
    islem(e2.kok.sinif("cb-buton-sat")[0], "kaldir").click();
    t.S.tas.menu.push({ etiket: "Yeni", hedef: "menu" });
    t.k.toast[t.k.toast.length - 1].eylem.fn();
    assert.equal(t.S.tas.menu.length, 3);
    assert.equal(t.k.toast.pop().m, en ? "“Fiyatlar” button couldn't be restored. The list is full: up to 3 buttons." : "“Fiyatlar” butonu geri konamadı. Liste dolu: en çok 3 buton olabilir.");
    // ait olduğu cevap silindi
    const u = kur({ en, tas: { niyetler: [{ k: "kargo", ad: "Kargo", butonlar: [{ etiket: "İade", hedef: "insan" }] }] } });
    const ns = () => u.S.tas.niyetler[0];
    const e3 = u.butonDuzenleyici({ yol: "niyetler.0.butonlar", max: 13, alan: "butonlar", sahip: ns, al: () => ns().butonlar, yaz: (v) => { ns().butonlar = v; } });
    BODY.appendChild(e3.kok);
    islem(e3.kok.sinif("cb-buton-sat")[0], "kaldir").click();
    u.S.tas.niyetler = [];
    u.k.toast[u.k.toast.length - 1].eylem.fn();
    assert.equal(u.k.toast.pop().m, en ? "“İade” button couldn't be restored. The reply it belonged to was deleted." : "“İade” butonu geri konamadı. Ait olduğu cevap silindi.");
  }
});

test("İnceleme 1–2: Bot ayarları kapanınca odak güncel ⋯ Diğer'e (üst kart yeniden kurulduysa da); Göster/body'den açıldıysa görünen Kaydet'e", () => {
  const s = kur();
  const diger = BODY.appendChild(new El("div")); diger.className = "ck-acilir cb-diger";
  const dB = diger.appendChild(new El("button")); s.R.digerB = dB;
  const oge = diger.appendChild(new El("div")).appendChild(new El("button"));
  const dlg = s.botAyarAc(oge);
  assert.equal(s.k.modal[0].tetik, dB, "menü öğesi değil ⋯ Diğer");
  // otomatik kayıt üst kartı yeniden kurdu: eski ⋯ Diğer DOM'dan çıktı
  BODY.removeChild(diger); const yeni = BODY.appendChild(new El("button")); s.R.digerB = yeni;
  DOC.activeElement = BODY; dlg.close("bitti");
  assert.equal(DOC.activeElement, yeni);
  // Göster: durumYaz düğmeyi yeniledi, activeElement body → görünen Kaydet; Kaydet de yeniden kurulduysa yenisi
  const t = kur(); const k1 = BODY.appendChild(new El("button")); t.R.kaydetler.push(k1);
  const d2 = t.botAyarAc(DOC.body);
  assert.equal(t.k.modal[0].tetik, k1);
  BODY.removeChild(k1); const k2 = BODY.appendChild(new El("button")); t.R.kaydetler = [k2];
  DOC.activeElement = BODY; d2.close("iptal");
  assert.equal(DOC.activeElement, k2);
  assert.match(fonk("botAyarAc"), /dlg\.addEventListener\('close',function\(\)\{\s*var x=donus\(\);if\(x&&d\.activeElement!==x\)x\.focus\(\);/);
});

/* ---------- B-1/4 sözlük ---------- */
test("B-1/4: iç terimler sözlükle — 'Anlamadığında yazacağı mesaj', 'Ekibe aktarırken yazacağı mesaj', bildirim ipucunda “Bir insanla görüş” (TR/EN)", () => {
  const c = fonk("cevaplarCiz");
  assert.match(c, /etiket:T\('Anlamadığında yazacağı mesaj','Message when it doesn\\'t understand'\)/);
  assert.match(c, /etiket:T\('Ekibe aktarırken yazacağı mesaj','Message when handing off to your team'\)/);
  assert.doesNotMatch(KOD, /Geri dönüş mesajı|Devir mesajı|Fallback message|Handoff message|'insanla konuş'|ve\/veya/);
  const s = kur(), e = kur({ en: true, tas: { dil: "en" } });
  assert.equal(s.bildirimIpucu(), "Biri bilgilerini bıraktığında ya da “Bir insanla görüş” düğmesine bastığında bu adrese e-posta gelir.");
  assert.equal(e.bildirimIpucu(), "We email this address when someone leaves their details or taps “Talk to a human”.");
  // "Cevap bulunamazsa" seçime göre tek cümle (ve/veya yok); düğme adları ziyaretçinin gördüğü gibi
  assert.deepEqual(["lead", "devir", "ikisi", "yok"].map(s.bulunamazMetni), [
    "Mesajın altına “Bilgilerimi bırak” düğmesi eklenir.", "Mesajın altına “Bir insanla görüş” düğmesi eklenir.",
    "Mesajın altına “Bilgilerimi bırak” ve “Bir insanla görüş” düğmeleri eklenir.", "Yalnız mesaj yazılır; düğme eklenmez."]);
  assert.deepEqual(["lead", "devir", "ikisi", "yok"].map(e.bulunamazMetni), [
    "Adds a “Leave my details” button under the message.", "Adds a “Talk to a human” button under the message.",
    "Adds “Leave my details” and “Talk to a human” buttons under the message.", "Only the message is sent; no buttons are added."]);
  assert.match(c, /inp\.addEventListener\('change',function\(\)\{if\(inp\.checked\)\{S\.tas\.bulunamazsa=x\[0\];bulIp\.textContent=bulunamazMetni\(x\[0\]\);degisti\(\);bb\.ozetYaz\(\)\}\}\);/);
  assert.match(c, /h\('fieldset',\{class:'secim-grup','aria-describedby':bulId\+'-ip'\},h\('legend',\{text:T\('Sonra ne olsun\?','What happens next\?'\)\}\)\)/);
});

test("B-1/4: alanAdi sözlükteki adları verir; anahtarlar (sunucu alan adları) aynı", () => {
  const s = kur(), e = kur({ en: true });
  assert.equal(s.alanAdi("geri_donus"), "Anlamadığında yazacağı mesaj");
  assert.equal(s.alanAdi("devir_mesaji"), "Ekibe aktarırken yazacağı mesaj");
  assert.equal(e.alanAdi("geri_donus"), "Message when it doesn't understand");
  assert.equal(e.alanAdi("devir_mesaji"), "Message when handing off to your team");
  assert.equal(s.alanAdi("menu.3.etiket"), "Menü butonları");
  assert.equal(s.alanAdi("ad"), "Bot adı");
  const m = fonk("alanAdi");
  for (const k of ["ad:", "karsilama:", "geri_donus:", "devir_mesaji:", "bulunamazsa:", "menu:", "bildirim_eposta:", "niyetler:", "'ai.persona':", "'ai.bilgi':", "'web.alanlar':", "'web.gorunum.renk':", "'web.gorunum.baslik':"]) assert.ok(m.includes(k), k);
  // nedenMetni yolları aynı
  assert.equal(s.nedenMetni("uzun", "geri_donus"), "Bu mesaj en çok 300 karakter olabilir.");
});

/* ---------- B-4/2 mod notu ---------- */
test("B-4/2: hazır modda AI notu (ve AI modunda Cevaplar notu) tonsuz ck-uyari: başlık + metin + tek eylem 'Karma moda geç'", () => {
  for (const [, en] of DIL) {
    const s = kur({ en });
    for (const tur of ["hazir", "ai"]) {
      const n = s.modNot(tur);
      assert.equal(n.className, "ck-uyari cb-mod-not", "tonsuz (bilgi); ck-uyari--bilgi kitte yok");
      assert.equal(n.getAttribute("role"), "status"); assert.equal(n.getAttribute("data-mod"), tur);
      const g = n.sinif("ck-uyari__govde")[0];
      assert.deepEqual(g.children.map((x) => x.className), ["ck-uyari__baslik", "ck-uyari__metin", "ck-uyari__eylem"]);
      const b = n.sinif("cb-karma-gec")[0];
      assert.equal(b.textContent, en ? "Switch to Hybrid" : "Karma moda geç");
      assert.ok(b.className.includes("btn-cizgi") && !b.hasAttribute("data-ck-birincil"), "ikincil; amber yalnız Kaydet");
    }
    assert.equal(s.modNot("hazir").sinif("ck-uyari__baslik")[0].textContent, en ? "Your bot is using quick replies only" : "Bot şu an yalnız hazır cevaplarla çalışıyor");
    assert.equal(s.modNot("ai").sinif("ck-uyari__metin")[0].textContent, en ? "These replies are only used as a backup when your AI quota runs out." : "Bu cevaplar yalnız AI kotası dolarsa yedek olarak kullanılır.");
  }
  assert.match(fonk("aiCiz"), /R\.notHazir=modNot\('hazir'\);/);
  assert.match(fonk("cevaplarCiz"), /R\.notAi=modNot\('ai'\);/);
  assert.doesNotMatch(KOD, /bildirim bildirim-bilgi cb-mod-not|ck-uyari--bilgi/);
  assert.match(fonk("modNotlari"), /if\(R\.notAi\)R\.notAi\.hidden=m!=='ai';\s*if\(R\.notHazir\)R\.notHazir\.hidden=m!=='hazir';/, "görünürlük kuralı aynı");
});

test("B-4/2: 'Karma moda geç' — mod Karma, mod seçici ve notlar yenilenir, otomatik kayıt, odak seçili moda (görünmüyorsa sekme paneline), duyuru", () => {
  for (const [, en] of DIL) {
    const s = kur({ en, tas: { mod: "hazir" } });
    const r = new El("input"); r.setAttribute("value", "karma"); s.R.mod.appendChild(r); BODY.appendChild(s.R.mod);
    r.closest = () => null; s.R.mod.querySelector = () => r;
    const n = s.modNot("hazir"); n.sinif("cb-karma-gec")[0].click();
    assert.equal(s.S.tas.mod, "karma"); assert.equal(s.k.modCiz, 1); assert.equal(s.k.modNot, 1); assert.equal(s.k.degisti, 1);
    assert.equal(DOC.activeElement, r);
    assert.deepEqual(s.k.duyuru, [en ? "Answer mode is now Hybrid: quick replies first, then AI." : "Cevap modu Karma oldu: önce hazır cevaplar, bulunamazsa AI."]);
    // zaten Karma: bir şey yapmaz
    s.karmaGec(); assert.equal(s.k.modCiz, 1);
    // ≤768: şerit details kapalıyken radyo odak alamaz → panel
    const d = kur({ tas: { mod: "ai" } });
    const r2 = new El("input"); r2.closest = () => ({}); d.R.mod.querySelector = () => r2; BODY.appendChild(d.R.mod); d.R.mod.appendChild(r2);
    let pOdak = null; d.R.panel.focus = (o) => { pOdak = o; DOC.activeElement = d.R.panel; };
    d.karmaGec();
    assert.equal(DOC.activeElement, d.R.panel); assert.deepEqual(pOdak, { preventScroll: true });
  }
});

test("İnceleme 8: deneme bittiyse ya da AI hakkı yoksa (doldu, plan 0) 'Karma moda geç' gizli, not kalır; kota değişince yenilenir", () => {
  const s = kur({ tas: { mod: "hazir" } });
  for (const [kota, ok] of [[undefined, true], [{ deneme_bitti: true }, false], [{ uyari: "dolu" }, false], [{ ai: { limit: 0, used: 0 } }, false], [{ ai: { limit: 300, used: 12 }, uyari: "az" }, true]]) {
    s.S.kota = kota;
    assert.equal(s.karmaOnerilir(), ok, JSON.stringify(kota));
    const n = s.modNot("hazir");
    assert.equal(n.sinif("ck-uyari__eylem")[0].hidden, !ok);
    assert.equal(n.sinif("ck-uyari__metin")[0].textContent.length > 0, true, "not metni kalır");
  }
  s.S.kota = { deneme_bitti: true }; s.R.notHazir = s.modNot("hazir"); s.R.notAi = null;
  s.S.kota = { ai: { limit: 300, used: 0 } }; s.karmaGecYaz();
  assert.equal(s.R.notHazir.sinif("ck-uyari__eylem")[0].hidden, false);
  assert.match(JS, /function kotaYan\(\)\{kotaRozetYaz\(\);seritOzetYaz\(\);kilitCiz\(\);karmaGecYaz\(\)\}/);
});

test("İnceleme 9: ≤560 kapalı bölüm özeti iki satıra kadar", () => {
  assert.match(DAR, /\.cb-kok \.cb-bolum-oz\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;white-space:normal;overflow-wrap:anywhere\}/);
});

/* ---------- değişmeyenler ---------- */
test("Değişmeyenler: devir mesajı ipucu (#842), 'Cevap bulunamazsa' değer ve etiketleri, bot JSON alanları, widget düğme adları", () => {
  const c = fonk("cevaplarCiz");
  assert.ok(c.includes("ipucu:T('Instagram\\'da ziyaretçi bir insanla görüşmek istediğinde yazılır. Web sitesinde önce e-posta istenir.','Sent on Instagram when the visitor asks for a human. On the website we ask for an email first.')"));
  const B = JS.match(/\n  var BULUNAMAZ=([\s\S]*?\]\]);/)[1];
  assert.deepEqual([...B.matchAll(/\['(\w+)',T\('([^']+)','([^']+)'\)/g)].map((m) => [m[1], m[2], m[3]]),
    [["lead", "Bilgi topla", "Collect details"], ["devir", "İnsana devret", "Hand off to a human"], ["ikisi", "İkisi", "Both"], ["yok", "Hiçbiri", "Neither"]]);
  assert.match(c, /checked:\(b\.bulunamazsa\|\|'ikisi'\)===x\[0\]/, "varsayılan aynı");
  for (const k of ["S.tas.karsilama=v", "S.tas.geri_donus=v", "S.tas.devir_mesaji=v", "S.tas.bildirim_eposta=v.trim()", "S.tas.menu=l"]) assert.ok(c.includes(k), k);
  assert.match(fonk("botAyarAc"), /S\.tas\.ad=v;degisti\(\)/);
  assert.match(fonk("botAyarAc"), /S\.tas\.dil=dilSel\.value;/);
  assert.match(JS, /btn_lead:'Bilgilerimi bırak',btn_insan:'Bir insanla görüş'\}/);
  // ⋯ Diğer menüsünde "Bot ayarları…" diyaloğu açar (aria-haspopup=dialog); Botu sil yeri ve onayı aynı
  assert.match(fonk("digerMenu"), /var ayar=oge\('ayar',T\('Bot ayarları…','Bot settings…'\),function\(x\)\{botAyarAc\(x\)\}\);ayar\.setAttribute\('aria-haspopup','dialog'\);/);
  assert.match(fonk("digerMenu"), /T\('Botu sil','Delete bot'\),function\(\)\{botSil\(btn\)\},btn\);\s*\},'ck-acilir__oge--tehlike'\);/);
});

test("?v: chatbot.css f44, chatbot.js f47 (C15), paket p5; TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f68" defer'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7" defer'));
    assert.ok(!/chatbot\.css\?v=f(2\d|3\d|4[0-2])"|chatbot\.js\?v=f(2\d|3\d|4[0-5])"/.test(h));
    assert.equal((h.match(/\/chatbot\.css\?v=/g) || []).length, 1);
    assert.equal((h.match(/\/chatbot\.js\?v=/g) || []).length, 1);
  }
});
