// node --test src/chatbot-ux-c3.test.mjs — Chatbot UX C3 vurgu rolleri ve tipografi (cbux YOL §1 C3, ortak dil §2.1 ve §2.7):
// yalnız dosya okur, ağ/DOM yok. Her madde bir test: başlık yorumu, nötr seçili durumlar (mod kartı + ✓, anahtar izi, radyo hapı,
// durum çipi, lead durum seçicisi), amber izin listesi, cümle düzeni, .cb-alt-baslik, KPI etiketi, .ust-etiket, cevap gövdesi ve
// buton satırı, bilgi notu ikonu, kit sekmeleri (APG klavye aynı) ve nötr sayı rozeti.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
// yorumlar atılmış CSS (kural denetimi yorumdaki örneklere takılmasın)
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
// @media bloğunun gövdesi (tek düzey iç içe süslü parantez) — chatbot-ux-c1.test.mjs deseni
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
const fonk = (ad) => {
  const m = JS.match(new RegExp(`function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*)`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};

test("başlık yorumu kit §1.9'a göre: amber yalnız tek birincil + seçili gezinme işareti, seçili durum nötr", () => {
  const bas = CSS.slice(0, CSS.indexOf("*/"));
  assert.doesNotMatch(bas, /Vurgu \(--accent\) yalnız seçim ve odak içindir/, "eski 'vurgu seçim içindir' yorumu kalktı");
  assert.match(bas, /STANDART §1\.9/);
  assert.match(bas, /tek birincil eylem/);
  assert.match(bas, /seçili gezinme işareti/);
  assert.match(bas, /--ck-surface-3 zemin \+ --ink çerçeve/);
  assert.match(bas, /cümle düzeninde, büyük harf yok/);
});

test("A-03/3: seçili mod kartı nötr — --ck-surface-3 + 2 px mürekkep + ✓ (fc'de çerçeve + Highlight ✓)", () => {
  assert.match(KURAL, /\.cb-radyo-kart input:checked\+label\{border-color:var\(--ink\);background:var\(--ck-surface-3\);box-shadow:inset 0 0 0 1px var\(--ink\)\}/);
  assert.match(KURAL, /\.cb-radyo-kart \.cb-sec-isaret\{[^}]*visibility:hidden\}/);
  assert.match(KURAL, /\.cb-radyo-kart input:checked\+label \.cb-sec-isaret\{visibility:visible\}/);
  // ✓ ikonu kartın etiketinde (aria-hidden svg; ekran okuyucu radyonun kendi durumunu okur)
  const rk = fonk("radyoKart");
  assert.match(rk, /var isaret=ikon\('tamam'\);isaret\.setAttribute\('class','cb-ikon cb-sec-isaret'\)/);
  assert.match(rk, /h\('label',\{'for':id\},isaret,h\('strong'/);
  const fc = medya("(forced-colors:active)");
  assert.match(fc, /\.cb-radyo-kart input:checked\+label\{outline:2px solid Highlight\}/);
  assert.match(fc, /\.cb-radyo-kart \.cb-sec-isaret\{color:Highlight\}/);
});

test("B-0/3: açık anahtar izi mürekkep; seçili radyo hapı (kabuk .secim amber) nötr 2 px mürekkep (tam piksel)", () => {
  assert.match(KURAL, /\.cb-anahtar-g:checked\+\.cb-anahtar-iz\{background:var\(--ink\)\}/);
  assert.match(KURAL, /\.cb-kok \.secim input:checked\+label\{border-color:var\(--ink\);background:var\(--ck-surface-3\);color:var\(--ink\);box-shadow:inset 0 0 0 1px var\(--ink\)\}/);
  // segment ve durum çipi daha özgül kurallarıyla kendi görünümünde kalır
  assert.match(KURAL, /\.cb-kok \.segment \.secim input:checked\+label\{border-color:var\(--line\);background:var\(--surface\)/);
  assert.match(medya("(forced-colors:active)"), /\.cb-kok \.secim-sira \.secim input:checked\+label\{outline:2px solid Highlight;outline-offset:-2px\}/);
});

test("C1-2: seçili durum çipi nötr (amber zemin yok), odakta çerçeve + halka birlikte", () => {
  assert.match(KURAL, /\.cb-kok \.cb-durum-cip \.segment \.secim input:checked\+label\{border-color:var\(--ink\);background:var\(--ck-surface-3\);color:var\(--ink\);box-shadow:inset 0 0 0 1px var\(--ink\)\}/);
  assert.match(KURAL, /\.cb-kok \.cb-durum-cip \.segment \.secim input:checked:focus-visible\+label\{box-shadow:inset 0 0 0 1px var\(--ink\),var\(--odak-halka\)\}/);
  // inceleme 7: yarım piksel (.5px) iç gölge kalmadı — 1× ekranda bulanık çizilir
  assert.doesNotMatch(KURAL, /inset 0 0 0 \.5px/);
});

test("C3-3: lead durum seçicisi kit ck-secim (select.ck-girdi), amber zemin kuralı yok; masaüstünde 32 px, dokunmada 44 px", () => {
  assert.match(JS, /var sel=h\('select',\{class:'ck-girdi cb-lead-sel',id:sid,/);
  assert.match(JS, /h\('td',\{class:'cb-td-durum','data-etiket':kol\[1\]\},h\('span',\{class:'ck-secim'\},sel\)\)/); // C18: kit data-etiket; durum 2. sütun (kart odak sırası)
  assert.doesNotMatch(KURAL, /cb-lead-sel[^{]*\{[^}]*accent/);
  assert.match(medya("(min-width:769px) and (pointer:fine)"), /\.cb-kok \.cb-tablo \.ck-secim>\.ck-girdi\{min-height:var\(--kontrol\);padding-block:0\}/);
  // inceleme 3: kabuk select{font:inherit;color:inherit} katmanlı kiti ezer — yazı/renk yerelde, dokunmada 16 px (iOS yakınlaştırmaz)
  assert.match(KURAL, /\.cb-kok \.cb-tablo \.ck-secim>\.ck-girdi\{color:var\(--ink\);font:var\(--cb-fk\)\}/);
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-kok \.cb-tablo \.ck-secim>\.ck-girdi\{min-height:var\(--dokunma\);font-size:var\(--ck-fs-16\);line-height:var\(--ck-lh-16\)\}/);
});

test("§2.1 amber izin listesi: chatbot.css'te --accent yalnız seçili konuşma şeridinde (+ C12'ye kalan yer; C18 grafiği nötr)", () => {
  const satirlar = KURAL.split(/\}/).filter(k => /var\(--accent/.test(k)).map(k => k.trim());
  const izinli = [
    /^\.cb-kon\[aria-current="true"\]\{background:var\(--ck-sel\);box-shadow:inset 3px 0 0 var\(--accent-isaret\)$/, // seçili gezinme işareti
    /^\.cb-balon-insan\{/, // C12 konuşma ayrıntısı
    // C18 (§2.9 Ç3): grafik serileri nötr — .cb-g-hazir / .cb-lej-hazir amber listesinden çıktı
  ];
  for (const s of satirlar) assert.ok(izinli.some(re => re.test(s)), "izinsiz amber: " + s);
  assert.match(KURAL, /\.cb-surukle\{outline:2px dashed var\(--ink\)/, "sürükleme işareti nötr");
  // bağlantı (veri) amber değil: kabuk a{color:--accent-strong} tabloda ve lead kutusunda ezilir
  assert.match(KURAL, /\.cb-kok \.cb-tablo a,\.cb-kok \.cb-lead-kutu a\{color:var\(--ink\);text-decoration:underline/);
});

test("§2.7: chatbot.css'te büyük harf yalnız avatar baş harfinde; harf aralığı (--ls-p04) kalmadı", () => {
  const buyuk = KURAL.split(/\}/).filter(k => /text-transform:uppercase/.test(k)).map(k => k.trim().split("{")[0]);
  assert.deepEqual(buyuk, [".cb-avatar"]);
  assert.doesNotMatch(KURAL, /--ls-p04/);
  assert.match(KURAL, /\.cb-tablo th\{height:36px;color:var\(--ink3\);font:var\(--cb-fe\);white-space:nowrap;background:transparent\}/);
  assert.match(KURAL, /\.cb-kok \.cb-bot-alan \.etiket\{flex:none;margin:0;color:var\(--ink3\);font:var\(--cb-fe\)\}/);
  assert.match(KURAL, /\.cb-mod-kap \.cb-seg-kap>\.etiket\{color:var\(--ink3\);font:var\(--cb-fe\)\}/);
});

test("A-21/5, B-2/5: .cb-alt-baslik h3 — 14 px 600 mürekkep, cümle düzeni", () => {
  assert.match(KURAL, /\.cb-alt-baslik\{margin:var\(--s1\) 0 0;color:var\(--ink\);font:var\(--w-600\) var\(--ck-fs-14\)\/var\(--ck-lh-14\) var\(--govde\)\}/);
  // alt başlıklar h3 (hiyerarşi h2 > h3 > etiket)
  const h3 = JS.match(/h\('(\w+)',\{class:'cb-alt-baslik'/g) || [];
  assert.ok(h3.length >= 4); // C16: Kanallar'daki üç alt başlık (kod, Siteme bağla, altyapı) tek rehber başlığına ("Adımlar") indi
  assert.ok(h3.every(x => x.startsWith("h('h3'")), "alt başlık her yerde h3");
});

test("C4-1 etiket kısmı: KPI etiketleri cümle düzeni — C18'den beri kit ck-kpi__etiket (13 px, sönük, büyük harf yok)", () => {
  assert.match(JS, /h\('dt',\{class:'ck-kpi__etiket',text:x\[1\]\}\)/);
  assert.doesNotMatch(KURAL, /\.cb-kpi-k\b/);
});

// C9 A-03/1: "İlk botunu kur" etiketi tanıtım kartıyla (.cb-bos) birlikte kalktı (chatbot-ux-c9)
test(".ust-etiket (Önizleme, Sitende böyle görünür, Bıraktığı bilgiler) yerelde sönük mürekkep ve cümle düzeni", () => {
  assert.match(KURAL, /\.cb-kok \.ust-etiket\{color:var\(--ink3\);letter-spacing:0;text-transform:none\}/);
  for (const m of ["T('Önizleme','Preview')", "T('Sitende böyle görünür','How it looks on your site')"])
    assert.ok(JS.includes("class:'ust-etiket',text:" + m), m);
  // C12 C2-3: lead özet satırının öneki (dar kapta yalnız ekran okuyucuda) — chatbot-ux-c12
  assert.ok(JS.includes("class:'ust-etiket cb-lead-on',text:T('Bıraktığı bilgiler','Contact details')"));
});

test("B-2/5: cevap gövdesi beyaz yüzey + sol 2 px çizgi; buton kartı çizgili satır (iç içe gri yüzey yok)", () => {
  assert.match(KURAL, /\.cb-niyet-govde\{display:grid;gap:var\(--s4\);padding:var\(--s4\);border-top:1px solid var\(--line\);border-inline-start:2px solid var\(--line\);background:var\(--surface\)\}/);
  assert.match(KURAL, /\.cb-buton-sat\{[^}]*padding:var\(--s3\) 0;border:0;border-bottom:1px solid var\(--line\);border-radius:0;background:transparent\}/);
  assert.match(KURAL, /\.cb-buton-liste\{display:grid;gap:0;[^}]*border-top:1px solid var\(--line\)/);
  assert.match(KURAL, /\.cb-buton-liste:empty\{border-top:0\}/);
});

test("A-08/2, A-26/1: bilgi notu ikonu sönük mürekkep; Instagram 'yakında' uyarı değil (C16'dan beri ikonsuz, nötr ck-rozet)", () => {
  assert.match(KURAL, /\.cb-not \.cb-ikon\{color:var\(--ink3\)\}/);
  assert.doesNotMatch(KURAL, /\.cb-not \.cb-ikon\{color:var\(--warn\)\}/);
  assert.match(JS, /bilgi:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h\.01'/);
  assert.match(JS, /if\(R\.igRozet\)R\.igRozet\.hidden=dur!=='yakinda';\n\s*if\(dur==='yakinda'\)\{R\.igKap\.appendChild\(h\('p',\{class:'ipucu cb-ig-yakinda'/);
  assert.doesNotMatch(JS, /if\(dur==='yakinda'\)\{[^\n]*ikon\('uyari'\)/);
  // gerçek sorun (izin yok) uyarı şeklini ve durum rengini korur (inceleme 4, §2.9)
  assert.match(JS, /if\(dur==='izin_yok'\)\{var uy=ikon\('uyari'\);uy\.setAttribute\('class','cb-ikon cb-ikon-uyari'\);R\.igKap\.appendChild\(h\('div',\{class:'cb-not'\},uy,/);
  assert.match(KURAL, /\.cb-not \.cb-ikon-uyari\{color:var\(--warn\)\}/);
});

test("B-0/4: sekmeler kit ck-sekmeler__liste / ck-sekme; APG klavye ve tek panel yerel; kit kabı yok", () => {
  assert.match(JS, /R\.sekmeler=h\('div',\{class:'ck-sekmeler__liste cb-sekmeler',role:'tablist','aria-label':T\('Chatbot bölümleri','Chatbot sections'\)\}\)/);
  const sb = fonk("sekmeBaslikCiz");
  assert.match(sb, /b=h\('button',\{type:'button',role:'tab',id:id,class:'ck-sekme','aria-controls':'cb-panel'\},s\.ad\)/);
  assert.match(sb, /R\.sekmeler\.querySelector\('\.ck-sekme'\)/);
  // klavye: ← → Home End, gezici tabindex — davranış değişmedi
  assert.match(sb, /e\.key==='ArrowRight'\)j=\(i\+1\)%SEKMELER\.length;else if\(e\.key==='ArrowLeft'\)j=\(i-1\+SEKMELER\.length\)%SEKMELER\.length;/);
  assert.match(sb, /else if\(e\.key==='Home'\)j=0;else if\(e\.key==='End'\)j=SEKMELER\.length-1;/);
  assert.match(sb, /b\.tabIndex=sec\?0:-1/);
  // kit .ck-sekmeler kabı kullanılmaz: kit bağlaması aria-controls paneli gizler, beş sekme tek paneli paylaşır
  assert.doesNotMatch(JS, /class:'ck-sekmeler[ ']/);
  assert.doesNotMatch(JS, /class:'cb-sekme'/);
  assert.doesNotMatch(KURAL, /\.cb-sekme\b/);
  // renk ve yazı yerelde (kabuk button{color:inherit} katmanlı kiti ezer)
  // tas2-chatbot: yeni dilde seçili sekme 600 ağırlık + 2 px mürekkep çizgi; amber (kit --ck-brand-mark) yalnız tek birincil eyleme kalır
  assert.match(KURAL, /\.cb-kok \.cb-sekmeler \.ck-sekme\{[^}]*color:var\(--ink3\);font:var\(--cb-fe\)\}/);
  assert.match(KURAL, /\.cb-kok \.cb-sekmeler \.ck-sekme\[aria-selected=true\]\{border-bottom-color:var\(--ink\);color:var\(--ink\);font-weight:var\(--w-600\)\}/);
  assert.doesNotMatch(KURAL.replace(/@media \(forced-colors:active\)\{[\s\S]*?\n\}/g, ""), /\.ck-sekme[^{]*\{[^}]*border-bottom-color:var\(--(?!ink\))/, "seçili çizgi yalnız mürekkep: amber ya da başka renk yok (fc dışında)");
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-kok \.cb-sekmeler \.ck-sekme\{min-height:var\(--dokunma\)\}/);
  // fc: seçili sekme Highlight alt çizgiyle ayrılır, metin CanvasText kalır (Highlight metin 1,5:1 olurdu)
  assert.match(medya("(forced-colors:active)"), /\.cb-kok \.cb-sekmeler \.ck-sekme\[aria-selected=true\]\{border-bottom-color:Highlight;border-bottom-width:3px\}/);
  // inceleme 1: kitin saydam alt çizgisi fc'de CanvasText olur — seçili olmayan sekmede Canvas, yalnız seçili çizgi görünür
  assert.match(medya("(forced-colors:active)"), /\.cb-kok \.cb-sekmeler \.ck-sekme\{border-bottom-color:Canvas\}/);
  assert.doesNotMatch(medya("(forced-colors:active)"), /\.ck-sekme[^{]*\{color:Highlight/);
});

test("B-0/4 sayı ve rozetler nötr: sekme sayısı ck-rozet; chatbot.js'te amber bilgi rozeti (rozet-bilgi) kalmadı", () => {
  assert.match(fonk("sekmeBaslikCiz"), /if\(!r\)\{r=h\('span',\{class:'ck-rozet rozet-sayi cb-sayi-yeni'\}\);b\.appendChild\(r\)\}/);
  assert.doesNotMatch(JS, /rozet-bilgi/);
  // kaynak rozeti (Gelen mesaj etiketi): AI amber 'bilgi' tonunda değil
  assert.match(JS, /var KAYNAK_TON=\{hazir:'ok',ai:'notr',/);
  assert.doesNotMatch(JS, /KAYNAK_TON=\{[^}]*'bilgi'/);
  assert.match(JS, /class:'rozet '\+\(ig\.durum==='aktif'\?'rozet-ok':'rozet-notr'\)/);
});

test("§2.1 okunmamış/yeni sayıları amber olmadan öne çıkar: ters nötr dolgu (cb-sayi-yeni), fc'de sistem renkleriyle ters dolgu", () => {
  assert.match(KURAL, /\.cb-kok \.cb-sayi-yeni\{background:var\(--ink\);color:var\(--surface\)\}/);
  assert.match(medya("(forced-colors:active)"), /\.cb-kok \.cb-sayi-yeni\{forced-color-adjust:none;border:1px solid CanvasText;background:CanvasText;color:Canvas\}/);
  assert.match(fonk("sekmeBaslikCiz"), /class:'ck-rozet rozet-sayi cb-sayi-yeni'/);
  // satırdaki okunmamış sayısı ters dolgu kalır; segment ve çip sayıları C13 C0-3 ile tek nötr ck-rozet (chatbot-ux-c13)
  assert.match(JS, /class:'rozet rozet-notr rozet-sayi cb-kon-sayi cb-sayi-yeni'/);
  assert.match(JS, /rozetYaz\(R\.durumBekR,o\.bekleyen\|\|0\);rozetYaz\(R\.durumOkR,o\.okunmamis\|\|0,T\(', \{n\} okunmamış mesaj'/); // tas2-ek: aynı sayı, okunan adı ve birimi yazar
});

test("?v: chatbot.css f46 ve chatbot.js f49 (C16 ile arttı), TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f69"'));
    assert.ok(["f22", "f23", "f24", "f25", "f26", "f27", "f28", "f29", "f30", "f31", "f32", "f33", "f34", "f35", "f36", "f37", "f38", "f39", "f40", "f41", "f42", "f43", "f44", "f45", "f46", "f47", "f48", "f49"].every(v => !h.includes("chatbot.css?v=" + v)) && ["f25", "f26", "f27", "f28", "f29", "f30", "f31", "f32", "f33", "f34", "f35", "f36", "f37", "f38", "f39", "f40", "f41", "f42", "f43", "f44", "f45", "f46", "f47", "f48", "f49", "f50", "f51", "f52", "f53", "f54", "f55", "f56", "f57"].every(v => !h.includes("chatbot.js?v=" + v)));
  }
});
