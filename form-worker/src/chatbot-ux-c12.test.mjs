// node --test src/chatbot-ux-c12.test.mjs — Chatbot UX C12 Gelen konuşma ayrıntısı (cbux YOL §1 C12): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: C2-1 ≤768 tam ekran görünüm (cb-duzen-detay, C11 gizleme düzeneği; üst çubuk ‹ + ad + ⋯, eylem şeridi,
// akış kendi alanında, yapışkan cevap; liste yeri saklanır); C2-3 rozetler meta satırında, lead tek satır özet + Ayrıntılar, kanal
// ipucu yalnız odakta, devir notu cevap kutusunun üstünde tonsuz ck-uyari (metin aynen); C2-4 kök neden (.sr'nin kapsayan bloğu)
// → .cb-thread position:relative; C2-5 ikonlu ikincil Devral/Çözüldü, Okunmadı + Sil ⋯ menüsünde (onay aynı); C2-7 yoklamada yeni
// ziyaretçi mesajı → tik başına tek canliDuyur, yukarıdaysa "Yeni mesaj ↓" hapı; ?v.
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
// tas2-chatbot: konuşma görünümünün eşiği 768'den 1023'e çıktı (≥1024'te liste panelde, konuşma sahnede yan yana);
// kap sorguları da aynı eşiğe bağlandı. Kuralların kendisi aynen korunur.
const DAR = blok("@media (max-width:768px)") + "\n" + blok("@media (max-width:1023px)");
const DAR_YUKSEK = blok("@media (max-width:1023px) and (min-height:600px)");
const KAP_DAR = blok("@media (max-width:1023px)");
const KAP_GENIS = blok("@media (min-width:1024px)");

/* ---------- küçük sahte DOM ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.children = []; this.l = {}; this._text = ""; this.className = ""; this.hidden = false; this.value = ""; this.parentNode = null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === "id") this.id = String(v); if (k === "hidden") this.hidden = true; }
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
}
class Metin { constructor(t) { this.textContent = String(t); } }
const DOC = { createElement: (t) => new El(t), createTextNode: (t) => new Metin(t), activeElement: null };

/* Gerçek parçalar (h, ekle, ikonDugme, leadKart, detayDiger, yeniZiyaretci, yeniMesajBildir, ustBaglam) sahte DOM'da çalışır */
function kur({ en = false, secili = 31, gor = "bot", sekme = "gelen" } = {}) {
  DOC.activeElement = null;
  const T = (tr, enM) => (en ? enM : tr);
  const k = { onay: [], duy: [], kopya: [], islem: [], mesgul: [] };
  const S = { sekme, gelen: { secili, gor, leadAcik: {}, liste: [] } };
  const R = {};
  const ikon = (ad) => { const s = new El("svg"); s.className = "cb-ikon"; s.setAttribute("data-ikon", ad); return s; };
  const govde = [
    "var uid=0;function yid(p){return 'cb-'+(p||'x')+'-'+(++uid)}",
    "var anketSay=0;function tik(){anketSay++}",
    "function dby(){}function ustYukseklikYaz(){}",
    fonk("h"), fonk("ekle"), fonk("ikonDugme"), fonk("leadKart"), fonk("detayDiger"), fonk("yeniZiyaretci"), fonk("yeniMesajBildir"), fonk("ustBaglam"),
    "return {leadKart:leadKart,detayDiger:detayDiger,yeniZiyaretci:yeniZiyaretci,yeniMesajBildir:yeniMesajBildir,ustBaglam:ustBaglam,tik:tik};"].join("\n");
  const fn = new Function("d", "T", "ikon", "api", "S", "R", "onayla", "canliDuyur", "panoyaKopyala", "konusmaIslem", "tumMu", "window", govde);
  const api = { bosMu: () => false, mesgul: (b, m) => { k.mesgul.push([b, m]); return () => {}; } };
  const o = fn(DOC, T, ikon, api, S, R, (b, m, e, cb, tetik) => k.onay.push({ b, m, e, cb, tetik }), (m) => k.duy.push(m), (x) => k.kopya.push(x),
    (b, uc, g) => k.islem.push({ b, uc, g }), () => false, {});
  return { ...o, k, S, R, T };
}
const DIL = [["tr", false], ["en", true]];

/* ---------- C2-1 ≤768 tam ekran konuşma görünümü ---------- */
test("C2-1: Gelen'de konuşma seçiliyken R.duzen.cb-duzen-detay (C11 ustBaglam düzeneği); Lead'ler görünümü ve seçimsiz hal hariç", () => {
  const durum = (o) => { const s = kur(o); s.R.duzen = new El("div"); s.ustBaglam(); return s.R.duzen.classList.contains("cb-duzen-detay"); };
  assert.equal(durum({ secili: 31 }), true);
  assert.equal(durum({ secili: null }), false);
  assert.equal(durum({ secili: 31, gor: "leadler" }), false);
  assert.equal(durum({ secili: 31, sekme: "cevaplar" }), false);
  // seçim değişince ustBaglam yeniden koşar (detayPaneCiz)
  assert.match(fonk("detayPaneCiz"), /R\.iki\.classList\.toggle\('cb-gelen-secili',S\.gelen\.secili!=null\);\s*ustBaglam\(\);/);
});

test("C2-1: ≤1023'te üst kart, kilit uyarısı, şerit, sekmeler ve görünüm segmenti gizli; sayfa başlığı yalnız ekran okuyucuda; yükseklik ekrana sığar", () => {
  assert.match(DAR, /\.cb-duzen-detay :is\(\.cb-ust,\.cb-kilit:not\(\.cb-kilit-sert\),\.cb-serit-d,\.cb-sekmeler,\.cb-gelen-ust\)\{display:none\}/);
  assert.match(DAR, /\.cb-sayfa:has\(\.cb-duzen-detay\) \.cb-bas\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/);
  // tam ekran: ekran − üst çubuk − s4 − alt çubuk − g4 − çerez bandı − güvenli alan; akış esner, cevap kutusu altta
  assert.match(DAR_YUKSEK, /\.cb-duzen-detay \.cb-gelen-iki\{grid-template-rows:minmax\(0,1fr\);height:calc\(100dvh - var\(--st-ust\) - var\(--s4\) - var\(--cb-alt-bar\) - var\(--g4\) - var\(--cerez-h,0px\) - env\(safe-area-inset-bottom,0px\) - var\(--cb-kilit-y,0px\)\)\}/);
  assert.match(DAR_YUKSEK, /\.cb-duzen-detay \.cb-thread-kap\{flex:1 1 auto;min-height:160px\}/);
  assert.match(DAR_YUKSEK, /\.cb-duzen-detay \.cb-thread\{flex:1 1 auto;min-height:0;max-height:none\}/);
  // kısa ekranda (yatay telefon) sabit yükseklik yok: sayfa kayar, kutu yine yapışkan
  assert.doesNotMatch(DAR, /\.cb-gelen-iki\{[^}]*100dvh/);
});

test("C2-1: dar kapta üst çubuk [‹] [ad + meta] [⋯], altında eylem şeridi [Devral] [Çözüldü] 44 px; geniş kapta ‹ yok", () => {
  assert.match(KAP_DAR, /\.cb-detay-bas\{display:grid;grid-template-columns:var\(--dokunma\) minmax\(0,1fr\) auto;/);
  assert.match(KAP_DAR, /\.cb-detay-d\{display:contents\}/);
  assert.match(KAP_DAR, /\.cb-detay-e\{grid-row:2;grid-column:1\/-1;flex-wrap:nowrap\}/);
  assert.match(KAP_DAR, /\.cb-detay-diger\{grid-row:1;grid-column:3;/);
  assert.match(KAP_DAR, /\.cb-detay-e>\.btn\{flex:1 1 0;[^}]*min-height:var\(--dokunma\)/);
  assert.match(KAP_DAR, /\.cb-kok \.cb-detay-diger-b\{min-width:var\(--dokunma\);min-height:var\(--dokunma\)\}/);
  assert.match(KAP_GENIS, /\.cb-kok \.cb-geri\{display:none\}/);
  // ‹ ikon düğme, görünür ad yalnız ekran okuyucuda ("Bu bot" / "Tüm konuşmalar")
  const pane = fonk("detayPaneCiz");
  assert.match(pane, /dugme\('btn-metin btn-kucuk cb-geri',null,listeyeDon,\{ik:'geri',/);
  assert.match(pane, /h\('span',\{class:'cb-geri-ad',text:/);
  assert.match(KURAL, /\.cb-kok \.cb-geri\{position:absolute;[^}]*min-width:var\(--dokunma\);min-height:var\(--dokunma\)/);
});

test("C2-1: liste yeri saklanır — dar ekranda seçince sayfa başına, ‹ ile dönünce eski yere; odak ‹'e, dönüşte satıra", () => {
  const sec = fonk("konusmaSec"), don = fonk("listeyeDon");
  assert.match(sec, /var dar=!mqGenis\.matches&&S\.gelen\.secili==null;if\(dar\)R\.listeY=window\.scrollY;/);
  assert.match(sec, /if\(dar&&window\.scrollY\)window\.scrollTo\(0,0\);/);
  assert.match(sec, /var g=R\.detay&&R\.detay\.querySelector\('\.cb-geri'\);if\(gorunur\(g\)\)g\.focus\(\);/);
  assert.match(don, /if\(!mqGenis\.matches&&R\.listeY!=null\)\{window\.scrollTo\(0,R\.listeY\);R\.listeY=null\}/);
  assert.match(don, /x\.focus\(\)/);
});

test("C2-1: akış kendi alanında kayar, cevap kutusu dar ekranda yapışkan (C4 cevap-kap sticky kuralı korunur)", () => {
  assert.match(KURAL, /\.cb-thread\{position:relative;[^}]*overflow-y:auto;/);
  assert.match(DAR, /\.cb-cevap-kap\{position:sticky;/);
});

/* ---------- C2-3 bilgi yükü ---------- */
test("C2-3: rozetler başlığın meta satırında; ayrı rozet satırı (cb-detay-rozet) yok", () => {
  const c = fonk("detayCiz");
  assert.match(c, /var meta=h\('p',\{class:'ipucu cb-detay-meta'\},\s*h\('span',\{text:/);
  // C13 C0-3: devir listedeki gibi "Ekipte" (Devralındı kalktı; chatbot-ux-c13)
  for (const r of ["'Cevap bekliyor','Awaiting reply'", "'Ekipte','With team'", "'Çözüldü','Resolved'", "'Ziyaretçi puanı: {n}/5','Visitor rating: {n}/5'"]) assert.ok(c.includes(r), r);
  assert.doesNotMatch(KOD, /cb-detay-rozet/);
  assert.match(c, /h\('div',\{class:'cb-detay-kim-m'\},h\('h3',\{text:kisiAd\(k\)\}\),meta\)/);
  assert.match(KURAL, /\.cb-kok \.cb-detay-meta\{display:flex;flex-wrap:wrap;/);
});

test("C2-3: lead kutusu tek satır özet (e-posta > telefon > ad) + Ayrıntılar; açık hali konuşma başına saklanır", () => {
  for (const [, en] of DIL) {
    const s = kur({ en });
    const kutu = s.leadKart({ ad: "Ayşe Y.", eposta: "ayse@ornek.com", telefon: "+90 555 111 22 33", notu: "Toptan fiyat" }, 31);
    assert.equal(kutu.className, "cb-lead-kutu");
    const [ozet, dl] = kutu.children;
    assert.equal(ozet.className, "cb-lead-ozet");
    assert.equal(ozet.sinif("cb-lead-on")[0].textContent, en ? "Contact details" : "Bıraktığı bilgiler");
    const bir = ozet.sinif("cb-lead-bir")[0].children[0];
    assert.equal(bir.tagName, "A"); assert.equal(bir.getAttribute("href"), "mailto:ayse@ornek.com");
    const ac = ozet.sinif("cb-lead-ac")[0];
    assert.equal(ac.className, "btn btn-metin btn-kucuk cb-lead-ac");
    assert.equal(ac.textContent, en ? "Details" : "Ayrıntılar");
    assert.equal(ac.getAttribute("aria-controls"), dl.id);
    assert.equal(ac.getAttribute("aria-expanded"), "false");
    assert.equal(dl.tagName, "DL"); assert.equal(dl.hidden, true);
    assert.deepEqual(dl.hepsi((x) => x.tagName === "DT").map((x) => x.textContent), en ? ["Name", "Email", "Phone", "Note"] : ["Ad", "E-posta", "Telefon", "Not"]);
    ac.click();
    assert.equal(dl.hidden, false); assert.equal(ac.getAttribute("aria-expanded"), "true"); assert.equal(s.S.gelen.leadAcik[31], true);
    // yeniden çizimde (yoklama) açık kalır
    const kutu2 = s.leadKart({ ad: "Ayşe Y.", eposta: "ayse@ornek.com" }, 31);
    assert.equal(kutu2.children[1].hidden, false);
    assert.equal(kutu2.children[0].sinif("cb-lead-ac")[0].getAttribute("aria-expanded"), "true");
  }
  // tek bilgi varsa Ayrıntılar yok; yalnız telefon → tel: bağlantısı
  const s = kur();
  const tek = s.leadKart({ telefon: "+90 555 111 22 33" }, 9);
  assert.equal(tek.children.length, 1);
  assert.equal(tek.sinif("cb-lead-bir")[0].children[0].getAttribute("href"), "tel:+905551112233");
  assert.equal(tek.sinif("cb-lead-ac").length, 0);
  // dar kapta "Bıraktığı bilgiler" görünmez (ekran okuyucuda kalır); bağlantı dokunma hedefi satır yüksekliğinde
  assert.match(KAP_DAR, /\.cb-lead-on\{position:absolute;width:1px;height:1px;/);
  assert.match(KURAL, /\.cb-lead-bir>a\{display:block;overflow:hidden;line-height:var\(--cb-d\);text-overflow:ellipsis\}/);
});

test("C2-3: kanal ipucu ve Enter kısayolu yalnız cevap kutusu odaktayken görünür", () => {
  assert.match(KURAL, /(^|\n)\.cb-cevap:not\(:focus-within\):not\(:has\(\.cb-cevap-g:disabled\)\) \.cb-cevap-alt\{display:none\}/);
  const c = fonk("cevapKur");
  assert.match(c, /h\('div',\{class:'cb-cevap-alt'\},h\('span',\{class:'cb-cevap-bilgi'\},R\.cevapIp,/);
  // ipucu aria-describedby ile bağlı kalır (gizliyken de okunur)
  assert.match(c, /'aria-describedby':iid\+' '\+hid/);
});

test("C2-3: devir notu cevap kutusunun hemen üstünde tek tonsuz ck-uyari; metin aynen; IG penceresi kapalıyken gizli", () => {
  const c = fonk("cevapKur");
  assert.match(c, /R\.cevapDevir=h\('div',\{class:'ck-uyari cb-devir-not',id:id\+'-dv',hidden:true\},dik,h\('div',\{class:'ck-uyari__govde'\},\s*h\('p',\{class:'ck-uyari__metin',text:T\(/);
  assert.ok(c.includes("T('Bu konuşmayı devraldın; bot burada cevap vermez. Aşağıdan cevap yaz ya da işin bitince \"Bota geri bırak\" ile botu yeniden aç.','You took over this conversation; the bot won\\'t reply here. Reply below, or use \"Hand back to bot\" when you\\'re done.')"));
  // sıra: uyarı (IG), devir notu, kutu satırı
  assert.match(c, /R\.cevapUyari,R\.cevapDevir,\s*h\('div',\{class:'cb-cevap-satir'\},R\.cevapG,/);
  assert.doesNotMatch(c, /ck-uyari--/, "tonsuz");
  assert.match(fonk("cevapDurum"), /var dvn=!!k\.devir&&!kapali;if\(R\.cevapDevir\)\{R\.cevapDevir\.hidden=!dvn;dby\(R\.cevapG,R\.cevapDevir\.id,dvn\)\}/);
  // eski tonlu bildirim ayrıntıdan kalktı; metin tek yerde
  assert.doesNotMatch(fonk("detayCiz"), /cb-devir-not|Bu konuşmayı devraldın/);
  assert.equal(JS.split("Bu konuşmayı devraldın; bot burada cevap vermez.").length - 1, 1);
});

test("C2-3: cevap kutusu her genişlikte tek satırdan büyür; geniş kapta sayaç + Gönder kutunun yanında", () => {
  assert.doesNotMatch(fonk("cevapBoy"), /DAR|matchMedia/);
  assert.match(KAP_GENIS, /\.cb-cevap-satir\{display:flex;align-items:flex-end;gap:var\(--s2\)\}/);
  assert.match(KURAL, /(^|\n)\.cb-cevap-satir\{display:contents\}/);
});

/* ---------- C2-4 kök neden ---------- */
test("C2-4: belge yüksekliği kök nedeni — akıştaki .sr (absolute) kaydırıcı dışında konumlanıyordu; .cb-thread position:relative", () => {
  assert.match(KURAL, /(^|\n)\.cb-thread\{position:relative;/);
  assert.match(CSS, /C2-4[^*]*kök neden/i);
  // aday [data-gm-list] min-height ölçümle elendi: mevcut iki kural aynen (C12 yeni gm-list kuralı eklemez)
  assert.equal((KURAL.match(/data-gm-list/g) || []).length, 2);
  assert.match(KURAL, /\n\[data-gm-list\]\{min-height:var\(--gm-min,auto\)\}/);
  assert.match(KAP_GENIS, /\.cb-thread\{flex:1 1 auto;min-height:0;max-height:none\}/);
});

/* ---------- C2-5 eylemler ---------- */
test("C2-5: Devral / Bota geri bırak ve Çözüldü / Yeniden aç ikonlu ikincil (btn-cizgi); amber birincil değil", () => {
  const c = fonk("detayCiz");
  assert.match(c, /var devB=dugme\('btn-cizgi btn-kucuk',dev\?T\('Bota geri bırak','Hand back to bot'\):T\('Devral','Take over'\),/);
  assert.match(c, /\{ik:dev\?'sohbet':'kisi','data-islem':'devir','data-odak-anahtar':'devir'\}/);
  assert.match(c, /var durB=dugme\('btn-cizgi btn-kucuk',coz\?T\('Yeniden aç','Reopen'\):T\('Çözüldü işaretle','Mark resolved'\),/);
  assert.match(c, /\{ik:coz\?'yenile':'tamam','data-islem':'durum','data-odak-anahtar':'durum'\}/);
  assert.match(c, /h\('div',\{class:'cb-detay-d'\},h\('div',\{class:'cb-detay-e'\},devB,durB\),detayDiger\(k\)\)/);
  assert.doesNotMatch(c, /btn-ana|data-ck-birincil/);
  // Okunmadı / Sil görünür düğme değil
  assert.doesNotMatch(c, /okB|silB|'Okunmadı işaretle'|'Konuşmayı sil'/);
  assert.match(c, /K\.baslat\(bas\)/);
});

test("C2-5: ⋯ menüsü kit ck-acilir + data-ck-acilir-liste; Okunmadı, ayraç, Konuşmayı sil (tehlike, en altta)", () => {
  for (const [, en] of DIL) {
    const s = kur({ en });
    const m = s.detayDiger({ id: 31, bekleyen: 1 });
    assert.equal(m.className, "ck-acilir cb-detay-diger");
    const [b, pan] = m.children;
    assert.equal(b.className, "btn btn-cizgi btn-kucuk cb-detay-diger-b");
    assert.ok(b.hasAttribute("data-ck-acilir") && b.hasAttribute("data-ck-acilir-liste"));
    assert.equal(b.getAttribute("aria-controls"), pan.id);
    assert.equal(b.getAttribute("aria-expanded"), "false");
    assert.equal(b.children[0].getAttribute("data-ikon"), "daha");
    assert.equal(b.children[1].className, "sr");
    assert.equal(b.textContent, en ? "Conversation actions" : "Konuşma işlemleri");
    assert.equal(s.R.detayDigerB, b);
    assert.equal(pan.className, "ck-acilir__panel cb-diger-panel"); assert.equal(pan.hidden, true);
    assert.deepEqual(pan.children.map((x) => x.tagName + "." + x.className), ["UL.ck-acilir__liste", "HR.ck-acilir__ayrac", "UL.ck-acilir__liste"]);
    const oge = pan.hepsi((x) => x.tagName === "BUTTON");
    assert.deepEqual(oge.map((x) => x.textContent), en ? ["Mark unread", "Delete conversation"] : ["Okunmadı işaretle", "Konuşmayı sil"]);
    assert.deepEqual(oge.map((x) => x.className), ["ck-acilir__oge", "ck-acilir__oge ck-acilir__oge--tehlike"]);
    assert.deepEqual(oge.map((x) => x.children[0].getAttribute("data-ikon")), ["posta", "cop"]);
    assert.deepEqual(oge.map((x) => x.getAttribute("data-islem")), ["okundu", "sil"]);
    // Okunmadı: aynı uç (durum, okundu:false)
    oge[0].click();
    assert.deepEqual(s.k.islem.map((x) => [x.uc, x.g]), [["durum", { okundu: false }]]);
    // Sil: onay metni aynen, tetik ⋯ (Vazgeç'te odak oraya döner)
    oge[1].click();
    assert.equal(s.k.onay.length, 1);
    const o = s.k.onay[0];
    assert.deepEqual([o.b, o.m, o.e], en ? ["Delete conversation?", "Messages are deleted for good. A linked lead is kept.", "Delete conversation"] : ["Konuşmayı sil?", "Mesajlar kalıcı olarak silinir. Bağlı lead kalır.", "Konuşmayı sil"]);
    assert.equal(o.tetik, b);
  }
  // silme ucu ve sonrası (sonraki satıra odak) aynen
  const dd = fonk("detayDiger");
  assert.match(dd, /istek\('\/gen\/bot\/'\+sid\+'\/konusma\/'\+k\.id\+'\/sil','POST',\{\}\)/);
  assert.match(dd, /var geri=api\.mesgul\(btn,T\('Siliniyor…','Deleting…'\)\);/);
  assert.match(dd, /geriBildir\(T\('Konuşma silindi\.','Conversation deleted\.'\),'ok'\)/);
});

/* ---------- C2-7 yeni mesaj ---------- */
test("C2-7: yeniZiyaretci yalnız önceki halde olmayan ziyaretçi mesajlarını sayar", () => {
  const s = kur();
  const eski = [{ id: 1, rol: "kullanici" }, { id: 2, rol: "bot" }];
  assert.equal(s.yeniZiyaretci(eski, eski), 0);
  assert.equal(s.yeniZiyaretci(eski, [...eski, { id: 3, rol: "bot" }]), 0);
  assert.equal(s.yeniZiyaretci(eski, [...eski, { id: 3, rol: "kullanici" }, { id: 4, rol: "kullanici" }]), 2);
  assert.equal(s.yeniZiyaretci(null, [{ id: 1, rol: "kullanici" }]), 1);
});

test("C2-7: tik başına en çok bir 'Yeni mesaj' duyurusu; yukarı kaydırılmışsa hap görünür, sondaysa çıkmaz", () => {
  for (const [, en] of DIL) {
    const s = kur({ en });
    s.R.hap = new El("button"); s.R.hap.hidden = true;
    s.tik();
    s.yeniMesajBildir(31, false); s.yeniMesajBildir(31, false);
    assert.deepEqual(s.k.duy, [en ? "New message" : "Yeni mesaj"]);
    assert.equal(s.R.hap.hidden, true, "sondayken hap yok");
    s.tik();
    s.yeniMesajBildir(31, true);
    assert.equal(s.k.duy.length, 2);
    assert.equal(s.R.hap.hidden, false); assert.equal(s.R.hapKid, 31);
    // başka konuşma seçiliyse hap çıkmaz
    const s2 = kur({ secili: 7 }); s2.R.hap = new El("button"); s2.R.hap.hidden = true; s2.tik();
    s2.yeniMesajBildir(31, true);
    assert.equal(s2.R.hap.hidden, true);
  }
});

test("C2-7: konusmaAc yalnız yoklamada bildirir; kaydırma yeri yeniden çizimden önce okunur; akışa aria-live eklenmez", () => {
  const a = fonk("konusmaAc");
  assert.match(a, /var yeni=sessiz&&once\?yeniZiyaretci\(once\.mesajlar,j\.mesajlar\):0,yukari=yeni&&!threadAltta\(\);/);
  assert.ok(a.indexOf("yukari=yeni&&!threadAltta()") < a.indexOf("koruCiz(R.detay"));
  assert.match(a, /if\(yeni\)yeniMesajBildir\(kid,yukari\);/);
  assert.match(a, /if\(!sessiz\)tekrarOdakVer\('detay',R\.detayIc&&R\.detayIc\.querySelector\('\.cb-detay-bas h3'\)\)/);
  assert.match(fonk("yeniMesajBildir"), /if\(R\.duyTik!==anketSay\)\{R\.duyTik=anketSay;canliDuyur\(T\('Yeni mesaj','New message'\)\)\}/);
  assert.doesNotMatch(fonk("detayCiz"), /aria-live/);
});

test("C2-7: hap akışın dışında (kaymaz), tıklayınca sona iner + odak akışa; sona inince kalkar; azaltılmış harekette anında", () => {
  const c = fonk("detayCiz");
  assert.match(c, /R\.hap=h\('button',\{type:'button',class:'btn btn-cizgi btn-kucuk cb-yeni-hap',hidden:true\},T\('Yeni mesaj','New message'\),ikon\('asagi'\)\);/);
  assert.match(c, /R\.hap\.addEventListener\('click',hapGit\);/);
  assert.match(c, /det\.appendChild\(h\('div',\{class:'cb-thread-kap'\},log,R\.hap\)\);R\.thread=log;/);
  assert.match(c, /sonda=threadAltta\(\);if\(sonda&&R\.hap&&!R\.hap\.hidden\)hapGizle\(\)/);
  assert.match(c, /if\(R\.hapKid===k\.id&&!altta\)R\.hap\.hidden=false;else R\.hapKid=null;/);
  const g = fonk("hapGit");
  assert.match(g, /t\.focus\(\{preventScroll:true\}\);hapGizle\(\);/);
  assert.match(g, /prefers-reduced-motion: reduce/);
  assert.match(g, /behavior:az\?'auto':'smooth'/);
  // hap odaktayken gizlenirse odak akışa (body'ye düşmez)
  assert.match(fonk("hapGizle"), /if\(d\.activeElement===R\.hap&&R\.thread\)R\.thread\.focus\(\{preventScroll:true\}\);R\.hap\.hidden=true/);
  assert.match(KURAL, /\.cb-kok \.cb-yeni-hap\{position:absolute;inset-block-end:var\(--s2\);/);
  assert.match(KURAL, /\.cb-thread-kap\{position:relative;/);
  // sonda okuyan, akış kısalınca da sonda kalır; gözlemci yeniden çizimde kapanır
  assert.match(c, /R\.threadRO=window\.ResizeObserver\?new ResizeObserver\(/);
  assert.match(fonk("detayPaneCiz"), /if\(R\.threadRO\)\{R\.threadRO\.disconnect\(\);R\.threadRO=null\}/);
});

test("C12: satır içi stil ve HTML dizesi yok", () => {
  for (const ad of ["leadKart", "detayDiger", "detayCiz", "cevapKur", "yeniMesajBildir", "hapGit", "hapGizle"]) {
    const g = fonk(ad).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(g, /\.style\.(?!setProperty)\w+\s*=/, ad);
    assert.doesNotMatch(g, /innerHTML|insertAdjacentHTML/, ad);
  }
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

/* ---------- C12 inceleme düzeltmeleri ---------- */
test("İnceleme B1: Gönder'e basış kutu odaktayken odağı almaz (Safari/Firefox'ta ipucu kalkıp düğme kaymaz, click kaybolmaz)", () => {
  const c = fonk("cevapKur");
  assert.match(c, /R\.cevapB\.addEventListener\('mousedown',function\(e\)\{if\(e\.button===0&&d\.activeElement===R\.cevapG\)e\.preventDefault\(\)\}\);/);
  // gönderim yolu aynı (submit → cevapGonder)
  assert.match(c, /form\.addEventListener\('submit',function\(e\)\{e\.preventDefault\(\);if\(!api\.bosMu\(R\.cevapB\)\)cevapGonder\(sy\)\}\);/);
});

test("İnceleme B2: gönderimi engelleyen kilit (deneme, sınır dışı) ≤1023 tam ekranda görünür, yüksekliği bölmeden düşülür", () => {
  const k = fonk("kilitCiz");
  assert.match(k, /R\.kilit\.classList\.toggle\('cb-kilit-sert',!!\(x&&x\.kilit\)\);/);
  // kilit:true yalnız deneme ve sınır dışında
  const kd = fonk("kilitDurum");
  assert.equal((kd.match(/kilit:true/g) || []).length, 2);
  assert.match(kd, /\{t:'deneme',kilit:true,/); assert.match(kd, /\{t:'sinir',kilit:true,/);
  assert.match(DAR, /\.cb-duzen-detay:has\(\.cb-kilit-sert\)\{--cb-kilit-y:calc\(var\(--cb-kilit-h,0px\) \+ var\(--s3\)\)\}/);
  assert.match(fonk("ustYukseklikYaz"), /if\(R\.kilit\)d\.documentElement\.style\.setProperty\('--cb-kilit-h',Math\.ceil\(R\.kilit\.getBoundingClientRect\(\)\.height\)\+'px'\)/);
  assert.match(JS, /R\.kilit=h\('div',\{class:'cb-kilit'\}\);if\(ustRO\)ustRO\.observe\(R\.kilit\);/);
});

test("İnceleme B3: ⋯ menüsü açıkken yoklama ayrıntıyı yeniden çizmez (menü ve odak korunur)", () => {
  const ka = fonk("konusmaAc");
  assert.match(ka, /if\(sessiz&&digerAcik\(\)\)return;/);
  assert.ok(ka.indexOf("if(sessiz&&digerAcik())return;") < ka.indexOf("S.gelen.detay=j"), "durum güncellenmeden önce: sonraki tik yeni mesajı yakalar");
  const R = {}; const da = new Function("R", fonk("digerAcik") + "\nreturn digerAcik;")(R);
  assert.equal(da(), false);
  R.detayDigerB = new El("button"); R.detayDigerB.setAttribute("aria-expanded", "false"); assert.equal(da(), false);
  R.detayDigerB.setAttribute("aria-expanded", "true"); assert.equal(da(), true);
});

test("İnceleme B4: IG penceresi kapalıyken yönlendirme cümlesi görünür, Enter ipucu gizli", () => {
  assert.match(KURAL, /(^|\n)\.cb-cevap:has\(\.cb-cevap-g:disabled\) \.cb-cevap-kisa\{display:none\}/);
  assert.match(fonk("cevapDurum"), /else if\(kapali\)ip=T\('Ziyaretçi yeniden yazarsa buradan cevap verebilirsin\.','If they message again, you can reply here\.'\);/);
});

test("İnceleme B5: kısa ekranda (≤1023, <600 yükseklik) cevap kutusu yapışkan değil, akışı örtmez", () => {
  assert.match(blok("@media (max-width:1023px) and (max-height:599px)"), /\.cb-gelen-secili \.cb-cevap-kap\{position:static;box-shadow:none\}/);
  assert.ok(KURAL.indexOf("@media (max-width:1023px) and (max-height:599px)") > KURAL.indexOf(".cb-gelen-secili .cb-cevap-kap{position:sticky"), "yapışkan kuraldan sonra (aynı özgüllük)");
});

test("İnceleme B8: lead'de yalnız not varsa özet notun ilk satırı", () => {
  for (const [, en] of DIL) {
    const s = kur({ en });
    const kutu = s.leadKart({ notu: "Toptan fiyat istiyorum\nYarın arayın" }, 12);
    assert.equal(kutu.sinif("cb-lead-bir")[0].textContent, "Toptan fiyat istiyorum");
    assert.equal(kutu.sinif("cb-lead-ac").length, 1, "tam not Ayrıntılar'da");
    const ad = s.leadKart({ ad: "Ayşe", notu: "Not" }, 13);
    assert.equal(ad.sinif("cb-lead-bir")[0].textContent, "Ayşe");
  }
});

test("İnceleme B6: geniş kapta meta satırı adın altında tam genişlikte (EN devralınmışta akış ≥300); yatay telefonda üst çubuk tek satır", () => {
  assert.match(KAP_GENIS, /\.cb-detay-bas\{display:grid;grid-template-columns:auto minmax\(0,1fr\) auto;align-items:center;gap:var\(--s0\) var\(--s2b\)\}/);
  assert.match(KAP_GENIS, /\.cb-detay-kim,\.cb-detay-kim-m\{display:contents\}/);
  assert.match(KAP_GENIS, /\.cb-detay-meta\{grid-row:2;grid-column:2\/-1\}/);
  assert.match(KAP_GENIS, /\.cb-detay-d\{grid-row:1;grid-column:3\}/);
  const Y = blok("@media (max-width:1023px) and (max-height:599px) and (min-width:600px)");
  assert.match(Y, /\.cb-detay-bas\{grid-template-columns:var\(--dokunma\) minmax\(0,1fr\) auto auto\}/);
  assert.match(Y, /\.cb-detay-e\{grid-row:1;grid-column:3\}/);
  assert.match(Y, /\.cb-detay-diger\{grid-column:4\}/);
});
