// node --test src/chatbot-ux-c16.test.mjs — Chatbot UX C16 Kanallar "Sitene kur" (cbux YOL §1 C16): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: A-21/1 tek kart en üstte, "Siten hangi altyapıda?" (ck-secim, 10 seçenek), yalnız seçilen rehber + doğru kod (GTM),
// tek "Kodu kopyala", WordPress eklentisi adımın içinde, seçim localStorage'da (try); A-21/3 seçicisiz details işaret ikonu + name +
// not boşluğu; A-21/4 Anahtarı yenile kod kutusunun ⋯ menüsünde tehlike öğesi (onay aynı); A-26/1 Instagram "yakında" nötr ck-rozet,
// ipuçları yalnız hazır/aktif; A-21/7 son ziyaretçi konuşması (Gelen liste ucu, kanal=web, ilk kayıt); değişmeyenler; ?v.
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
const Tf = (en) => (tr, e) => (en ? e : tr);
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

/* küçük sahte DOM: h(tag, öznitelik, ...çocuk) */
function sahteDom() {
  const yap = (tag, at, c) => {
    const e = { tag, at: at || {}, c: [], attrs: {}, hidden: !!(at && at.hidden), title: "",
      get textContent() { return (this.at && this.at.text ? this.at.text : "") + this.c.map(x => (x && x.textContent) || "").join(""); },
      appendChild(x) { this.c.push(x); return x; }, setAttribute(a, v) { this.attrs[a] = v; }, removeAttribute(a) { delete this.attrs[a]; if (a === "title") this.title = ""; } };
    (c || []).flat().forEach(x => { if (x != null && x !== false) e.c.push(x); });
    return e;
  };
  const h = (tag, at, ...c) => yap(tag, at, c);
  const bosalt = (e) => { e.c = []; };
  const ikon = (ad) => ({ ikon: ad, textContent: "" });
  const dugme = (cls, metin, fn, o) => ({ tag: "button", cls, metin, fn, o, textContent: metin });
  const bul = (e, ok) => { const l = []; const gez = (x) => { if (!x || typeof x !== "object") return; if (ok(x)) l.push(x); (x.c || []).forEach(gez); }; gez(e); return l; };
  return { h, bosalt, ikon, dugme, bul };
}

/* kurSecenekler gerçek kodu (paket + araNorm) */
function secenekler(en) {
  const kaynak = fonk("PK") + fonk("paketVar") + fonk("araNorm") + fonk("kurSecenekler");
  return new Function("window", "T", "EN", `${kaynak}; return kurSecenekler();`)({ SMC_CB_PAKET: PK }, Tf(en), en);
}
const SIRA = ["kod", "shopify", "wordpress", "ikas", "ticimax", "ideasoft", "tsoft", "wix", "gtm", "gelistirici"];

test("A-21/1: seçici 10 seçenek — Kod yapıştırarak, 8 altyapı (paketten, aynı sıra), Geliştiricim kuracak; kimlikler iki dilde aynı", () => {
  for (const en of [false, true]) {
    const l = secenekler(en);
    assert.deepEqual([...l.map(x => x.id)], SIRA, en ? "EN" : "TR");
    assert.equal(l[0].ad, en ? "By pasting the code" : "Kod yapıştırarak");
    assert.equal(l.at(-1).ad, en ? "My developer will set it up" : "Geliştiricim kuracak");
    assert.deepEqual([...l.slice(1, 9).map(x => x.ad)], [...PK.platformlar(en ? "en" : "tr").map(p => p.ad)], "altyapı adları paketten");
    for (const x of l) assert.ok(x.adimlar.length >= 3 && x.adimlar.every(t => typeof t === "string" && t.trim().length > 10), x.id + " adımlar");
    assert.equal(l.filter(x => x.kod === "gtm").length, 1, "tek GTM");
  }
  // paket yoksa yalnız iki yerel seçenek kalır, hata yok
  const kaynak = fonk("PK") + fonk("paketVar") + fonk("araNorm") + fonk("kurSecenekler");
  const yok = new Function("window", "T", "EN", `${kaynak}; return kurSecenekler();`)({}, Tf(false), false);
  assert.deepEqual([...yok.map(x => x.id)], ["kod", "gelistirici"]);
});

test("A-21/1: Kanallar'ın en üstünde tek 'Sitene kur' kartı; eski dört bölüm (kod / Siteme bağla / CSP / 8 details) kalktı", () => {
  const kc = fonk("kanallarCiz");
  assert.ok(kc.indexOf("p.appendChild(kurCiz());") >= 0 && kc.indexOf("p.appendChild(kurCiz());") < kc.indexOf("kart(T('Web sitesi','Website')"), "kurulum kartı web ayarlarından önce");
  assert.equal((JS.match(/kurCiz\(\)\)/g) || []).length, 1, "tek kart");
  for (const eski of ["Siteme bağla", "Mağaza altyapına göre kurulum", "cb-platform'", "details',{class:'cb-csp", "GTM kodunu kopyala", "cb-kod-alt"]) assert.ok(!JS.includes(eski), "kalmamalı: " + eski);
  const k = fonk("kurCiz");
  assert.match(k, /kart\(T\('Sitene kur','Add to your site'\)/);
  assert.match(k, /h\('div',\{class:'ck-alan cb-kur-sec'\},h\('label',\{class:'etiket','for':sid,text:T\('Siten hangi altyapıda\?','What is your site built on\?'\)\}\),h\('span',\{class:'ck-secim'\},sel\)\)/);
  assert.match(k, /var sel=h\('select',\{class:'ck-girdi',id:sid\}\);/);
  // tek "Kodu kopyala": kod kutusunun başlık satırında, ⋯ ile birlikte; kart başka kopyala düğmesi taşımaz
  assert.equal((k.match(/T\('Kodu kopyala','Copy code'\)/g) || []).length, 1, "tek Kodu kopyala");
  // C17 inceleme 2: ikinci kopya yalnız oluşturma sonrası "Botun hazır" kartının kod adımında (adimKartYaz)
  assert.equal((JS.match(/T\('Kodu kopyala','Copy code'\)/g) || []).length, 2);
  assert.equal((fonk("adimKartYaz").match(/T\('Kodu kopyala','Copy code'\)/g) || []).length, 1);
  assert.doesNotMatch(JS, /T\('Kopyala','Copy'\)/);
  assert.match(k, /h\('div',\{class:'cb-kur-kod-k'\},h\('div',\{class:'cb-kur-kod-bas'\},R\.kodAd,h\('div',\{class:'cb-kur-eylem'\},kop,kurDiger\(\)\)\),pre\)/);
  // sıra: seçim → kod → rehber → ön koşul / alan adı notu (kurOnYaz) → CSP
  const s = ["cb-kur-sec", "cb-kur-kod-k", "R.kurRehber=h(", "R.kurOn=h(", "cb-kur-ek"].map(x => k.indexOf(x));
  assert.ok(s.every((x, i) => x > 0 && (i === 0 || x > s[i - 1])), "sıra " + s);
  assert.match(KURAL, /\.cb-kur-kod-bas\{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;/);
});

test("A-21/1: seçim localStorage'da (smc-cb-altyapi, lsAl/lsYaz try içinde); bilinmeyen kayıt 'Kod yapıştırarak'a düşer", () => {
  assert.match(JS, /var KUR_LS='smc-cb-altyapi';/);
  const k = fonk("kurCiz");
  assert.match(k, /var kayit=lsAl\(KUR_LS\);\n\s*sel\.value=l\.some\(function\(x\)\{return x\.id===kayit\}\)\?kayit:'kod';/);
  assert.match(k, /sel\.addEventListener\('change',function\(\)\{lsYaz\(KUR_LS,sel\.value\);kurRehberCiz\(sel\.value\)\}\);/);
  assert.match(fonk("lsAl"), /try\{return window\.localStorage\.getItem\(k\)\}catch\(e\)\{return null\}/);
  assert.match(fonk("lsYaz"), /try\{window\.localStorage\.setItem\(k,v\)\}catch\(e\)\{\}/);
});

/* kurRehberCiz + kodYaz gerçek kodu */
function rehberKur(en, anahtar = "wk_ABCDEFGHIJKLMNOPQRSTUVWX") {
  const D = sahteDom();
  const R = { kurRehber: D.h("div", { class: "cb-kur-rehber" }), kodAd: { textContent: "" }, kod: { textContent: "" } };
  const S = { tas: { web: { anahtar } } };
  const wpIndir = () => "wp", gelistiriciEposta = () => "eposta";
  const kaynak = fonk("kurRehberCiz") + fonk("gtmKod") + fonk("kodSatir") + fonk("kodYaz");
  const ciz = new Function("R", "S", "h", "bosalt", "dugme", "T", "f", "wpIndir", "gelistiriciEposta",
    `${kaynak}; return kurRehberCiz;`)(R, S, D.h, D.bosalt, D.dugme, Tf(en), fF, wpIndir, gelistiriciEposta);
  R.kurL = secenekler(en);
  return { R, ciz, D, wpIndir, gelistiriciEposta };
}

test("A-21/1: yalnız seçilen rehber — adımlar ol, not, doğru kod (GTM'de GTM kodu); WordPress eklentisi ve e-posta 1. adımın içinde", () => {
  for (const en of [false, true]) {
    const { R, ciz, D, wpIndir, gelistiriciEposta } = rehberKur(en);
    const pl = PK.platformlar(en ? "en" : "tr");
    for (const id of SIRA) {
      ciz(id);
      const x = R.kurL.find(o => o.id === id);
      const ol = D.bul(R.kurRehber, e => e.tag === "ol");
      assert.equal(ol.length, 1, id + " tek rehber");
      assert.equal(ol[0].c.length, x.adimlar.length, id + " adım sayısı");
      assert.deepEqual(ol[0].c.map(li => li.c[0].at.text), [...x.adimlar]);
      const btn = D.bul(R.kurRehber, e => e.tag === "button");
      if (id === "wordpress") {
        assert.equal(btn.length, 1); assert.equal(btn[0].fn, wpIndir); assert.equal(btn[0].o.ik, "indir");
        assert.equal(btn[0].metin, en ? "Download WordPress plugin" : "WordPress eklentisini indir");
        assert.ok(ol[0].c[0].c.includes(btn[0]), "düğme 1. adımın içinde");
        assert.ok(x.adimlar[0].includes('"' + btn[0].metin + '"'), "adım düğmeyi adıyla anar");
      } else if (id === "gelistirici") {
        assert.equal(btn.length, 1); assert.equal(btn[0].fn, gelistiriciEposta); assert.ok(ol[0].c[0].c.includes(btn[0]));
      } else assert.equal(btn.length, 0, id + " rehberde düğme yok");
      const h3 = D.bul(R.kurRehber, e => e.tag === "h3")[0].at.text;
      if (id === "kod" || id === "gelistirici") assert.equal(h3, en ? "Steps" : "Adımlar");
      else assert.equal(h3, fF(en ? "Steps for {a}" : "{a} için adımlar", { a: x.ad }));
      const not = D.bul(R.kurRehber, e => e.at && e.at.class === "cb-platform-not").map(e => e.at.text);
      const p = pl.find(q => q.ad === x.ad);
      if (p && p.not) assert.equal(not[0], p.not);
      if (id === "gtm") {
        assert.equal(R.kodGtm, true);
        assert.equal(R.kodAd.textContent, en ? "Google Tag Manager code" : "Google Tag Manager kodu");
        assert.match(R.kod.textContent, /^<script>\(function\(\)\{var s=document\.createElement\('script'\);/);
        assert.ok(R.kod.textContent.includes("s.setAttribute('data-bot','wk_ABCDEFGHIJKLMNOPQRSTUVWX')"));
      } else {
        assert.equal(R.kodGtm, false);
        assert.equal(R.kodAd.textContent, en ? "Code for your site" : "Sitene eklenecek kod");
        assert.equal(R.kod.textContent, '<!-- Social Media Corner sohbet -->\n<script src="https://app.socialmediacorner.co/w/sohbet.js?v=1" data-bot="wk_ABCDEFGHIJKLMNOPQRSTUVWX" async></script>');
      }
    }
    // bilinmeyen kimlik ilk seçeneğe (Kod yapıştırarak) düşer
    ciz("yok"); assert.equal(R.kodGtm, false); assert.equal(D.bul(R.kurRehber, e => e.tag === "ol")[0].c.length, 3);
  }
  // WordPress'te anahtar yenileme notu
  const { R, ciz, D } = rehberKur(false); ciz("wordpress");
  assert.ok(D.bul(R.kurRehber, e => e.at && e.at.text === "Anahtarı yenilersen eklentiyi yeniden indirip güncelle.").length === 1);
});

test("A-21/1: Kodu kopyala her kipte anahtar şartıyla (yer tutuculu kod kopyalanmaz), GTM'de GTM kodunu kopyalar; e-posta her zaman standart tek satırı yollar", () => {
  const k = fonk("kurCiz");
  // inceleme #5: anahtar yokken (wk_…) tek satır kipi de "Önce botu kaydet" der, sessizce yer tutucu kopyalamaz
  assert.match(k, /var an=anahtarVar\(\);if\(!an\)return;\n[^\n]*\n\s*var metin=R\.kodGtm\?gtmKod\(an\):kodSatir\(an\);R\.kod\.textContent=metin;/);
  assert.doesNotMatch(k, /var metin=R\.kod\.textContent/);
  assert.match(k, /navigator\.clipboard\.writeText\(metin\)\.then\(tamam,function\(\)\{secMetin\(pre\)\}\);else secMetin\(pre\);/);
  const e = fonk("gelistiriciEposta");
  assert.match(e, /var a=anahtarVar\(\);if\(!a\)return;/);
  assert.match(e, /\+kodSatir\(a\)\+/);
  assert.doesNotMatch(e, /R\.kod\.textContent/);
});

test("A-21/3: seçicisiz kalan tek details — işaret ikonu (asagi, açıkken döner), name ile tek açık akordeon; rehber notu boşluklu", () => {
  const k = fonk("kurCiz");
  assert.match(k, /h\('details',\{class:'cb-sih-yedek cb-kur-ek',name:'cb-kur-ek'\},\s*h\('summary',null,h\('span',\{class:'cb-sih-yedek-ad',text:T\('Sitende CSP \(içerik güvenlik politikası\) varsa','If your site uses a Content Security Policy'\)\}\),ikon\('asagi'\)\)/);
  assert.equal((k.match(/h\('details'/g) || []).length, 1, "kartta tek details (seçicisiz kalan CSP)");
  assert.match(KURAL, /\.cb-sih-yedek\[open\]>summary>\.cb-ikon\{transform:rotate\(180deg\)\}/);
  assert.match(KURAL, /\.cb-sih-yedek>summary::-webkit-details-marker\{display:none\}/);
  assert.match(KURAL, /\.cb-kur-rehber\{display:grid;gap:var\(--s2\)\}/);
  assert.match(KURAL, /\.cb-platform-not\{margin:0;color:var\(--ink3\);font:var\(--cb-fi\)\}/);
  assert.doesNotMatch(KURAL, /\.cb-csp/, "eski inline-flex summary (işaretsiz) kuralı kalktı");
  assert.doesNotMatch(KURAL, /\.cb-platform\{/);
});

test("A-21/4: Anahtarı yenile kod kutusunun ⋯ menüsünde — ayraçtan sonra en altta ck-acilir__oge--tehlike; onay metni ve uç aynı", () => {
  const m = fonk("kurDiger");
  assert.match(m, /class:'btn btn-cizgi btn-kucuk cb-kur-diger-b','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false'/);
  assert.match(m, /ikon\('daha'\),h\('span',\{class:'sr',text:ad\}\)/);
  assert.match(m, /,ad=T\('Kod işlemleri','Code actions'\)/);
  // inceleme #3: e-posta seçilince kit paneli odaksız kapatır; odak ⋯ düğmesine döner
  assert.match(m, /'eposta',function\(\)\{gelistiriciEposta\(\);btn\.focus\(\)\}\);/);
  assert.match(m, /menuOge\('yenile',T\('Anahtarı yenile','Regenerate key'\),'yenile',function\(\)\{\n\s*onayla\(T\('Anahtarı yenile\?','Regenerate the key\?'\),T\('Eski kod çalışmayı bırakır; sitendeki kodu güncellemen gerekir\.','The old code stops working; you\\'ll need to update the code on your site\.'\),T\('Anahtarı yenile','Regenerate key'\),function\(\)\{anahtarYenile\(btn\)\},btn\);\n\s*\},null,'ck-acilir__oge--tehlike'\);/);
  assert.match(m, /h\('ul',\{class:'ck-acilir__liste','aria-label':ad\},h\('li',null,ep\)\),\n\s*h\('hr',\{class:'ck-acilir__ayrac'\}\),h\('ul',\{class:'ck-acilir__liste'\},h\('li',null,yen\)\)\);pan\.hidden=true;/);
  assert.doesNotMatch(JS, /dugme\('btn-metin btn-kucuk',T\('Anahtarı yenile'/, "Kopyala'nın yanındaki düğme kalktı");
  assert.match(fonk("anahtarYenile"), /istek\('\/gen\/bot\/'\+S\.bot\.id\+'\/anahtar','POST',\{\}\)/);
  assert.match(fonk("kurCiz"), /K\.baslat\(k\)/, "kit menüyü bağlar");
  // C11/C12/C15 ⋯ deseni: aynı panel sınıfı, tehlike rengi ve dokunma
  assert.match(KURAL, /\.cb-diger-panel \.ck-acilir__oge--tehlike:not\(\[aria-disabled="true"\]\)\{color:var\(--danger\)\}/);
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-kok \.cb-kur-diger-b\{min-width:var\(--dokunma\);min-height:var\(--dokunma\)\}/);
});

/* igCiz gerçek kodu */
function igKur(ig, igAcik, en = false) {
  const D = sahteDom();
  const R = { igKap: D.h("div", { class: "cb-ig" }), igRozet: { hidden: true } };
  const S = { tas: { ig }, igAcik };
  const anahtar = (et) => ({ tag: "anahtar", textContent: et });
  const ciz = new Function("R", "S", "h", "bosalt", "ikon", "dugme", "anahtar", "T", "f", "bagDugme", "dmIzniDugme", "igDegistir", "botYukle",
    `${fonk("igCiz")}; return igCiz;`)(R, S, D.h, D.bosalt, (ad) => ({ ikon: ad, textContent: "", setAttribute() {} }), D.dugme, anahtar, Tf(en), fF,
    (t) => ({ tag: "button", textContent: t }), () => ({ tag: "button", textContent: "DM" }), () => {}, () => {});
  ciz();
  const ipucu = D.bul(R.igKap, e => e.at && /\bipucu\b/.test(e.at.class || "")).map(e => e.at.text);
  const ikonlar = D.bul(R.igKap, e => e.ikon).map(e => e.ikon);
  return { R, ipucu, ikonlar };
}

test("A-26/1: Instagram 'yakında' nötr ck-rozet (ikon yok); 24 saat ve buton ipuçları yalnız hazır/aktif durumda", () => {
  const ig = fonk("kanallarCiz");
  assert.match(ig, /R\.igRozet=h\('span',\{class:'ck-rozet cb-ig-rozet',text:T\('Yakında','Coming soon'\),hidden:true\}\);\n\s*ig\.querySelector\('h2'\)\.appendChild\(R\.igRozet\);/);
  assert.doesNotMatch(ig, /T\('Instagram, yalnız son mesajdan|T\('Bağlantı butonları/, "ipuçları kart düzeyinde değil");
  const y = igKur({ durum: "yakinda" }, false);
  assert.equal(y.R.igRozet.hidden, false);
  assert.deepEqual(y.ikonlar, [], "yakında: uyarı/bilgi ikonu yok");
  assert.deepEqual(y.ipucu, ["Meta onayı bekleniyor. Açılınca Instagram hesabını buradan bağlarsın."]);
  assert.deepEqual(igKur({ durum: "yakinda" }, false, true).ipucu, ["Waiting for Meta approval. Once it’s available, you’ll connect your Instagram account here."]);
  const KURALLAR = ["Instagram, yalnız son mesajdan sonraki 24 saat içinde cevap vermeye izin verir.", "Bağlantı butonları Instagram'da görünmez."];
  for (const [d, acik] of [["hazir", true], ["aktif", true]]) {
    const x = igKur({ durum: d, hesap: "ornekmagaza", aktif: d === "aktif" }, acik);
    assert.equal(x.R.igRozet.hidden, true, d);
    assert.deepEqual(x.ipucu, KURALLAR, d);
  }
  for (const [d, acik] of [["bagli_degil", true], ["izin_yok", true], ["baska_botta", true], ["yakinda", false]]) {
    const x = igKur({ durum: d, baska_bot: { id: 2, ad: "B" } }, acik);
    assert.ok(!x.ipucu.some(t => /24 saat|Bağlantı butonları/.test(t)), d + " ipucu yok");
    assert.equal(x.R.igRozet.hidden, d !== "yakinda", d + " rozet");
  }
  // gerçek sorun (izin yok) uyarı şeklini korur
  assert.deepEqual(igKur({ durum: "izin_yok" }, true).ikonlar, ["uyari"]);
  assert.match(KURAL, /\.cb-ig-rozet\{margin-inline-start:var\(--s2\);vertical-align:middle\}/);
  assert.doesNotMatch(JS, /Instagram DM yakında: Meta onayı bekleniyor\.','Instagram DMs are coming soon: waiting for Meta approval\.'\)\}\)\)\)/, "eski ikonlu not kalktı");
});

/* kurSonYukle + kurSonYaz + onceYaz gerçek kodu */
function sonKur(yanit, en = false) {
  const D = sahteDom(), cagri = [];
  const R = { kurSon: D.h("p", { class: "cb-kur-son", hidden: true }) };
  const S = { bot: { id: 7 } };
  const istek = (yol, y) => { cagri.push(yol + " " + y); return Promise.resolve(yanit); };
  const kaynak = fonk("utc") + fonk("goreli") + fonk("kurSonYukle") + fonk("kurSonZaman") + fonk("kurSonYaz") + fonk("onceYaz");
  const o = new Function("R", "S", "h", "bosalt", "ikon", "T", "f", "istek", "zaman", "LOC",
    `${kaynak}; return {kurSonYukle, onceYaz};`)(R, S, D.h, D.bosalt, D.ikon, Tf(en), fF, istek, () => "tam", en ? "en-US" : "tr-TR");
  return { ...o, R, S, cagri };
}
const sqlZaman = (dkOnce) => new Date(Date.now() - dkOnce * 60000).toISOString().slice(0, 19).replace("T", " ");

test("A-21/7: son ziyaretçi konuşması — Gelen liste ucu kanal=web, ilk kayıt; yoksa 'henüz konuşma yok'; hata gizli; 60 sn önbellek", async () => {
  const a = sonKur({ ok: true, konusmalar: [{ id: 31, son_rol: "bot", created_at: sqlZaman(50), updated_at: sqlZaman(10) }, { id: 29, son_rol: "kullanici", created_at: sqlZaman(3000), updated_at: sqlZaman(2000) }] });
  a.kurSonYukle(); await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(a.cagri, ["/gen/bot/7/konusmalar?kanal=web GET"]);
  assert.equal(a.R.kurSon.hidden, false);
  assert.equal(a.R.kurSon.textContent, "Sitendeki son ziyaretçi konuşması: 10 dk önce");
  assert.equal(a.R.kurSon.title, "tam");
  a.kurSonYukle(); await new Promise(r => setTimeout(r, 0));
  assert.equal(a.cagri.length, 1, "60 sn içinde ikinci istek yok");
  assert.equal(a.S.kurSon.bot, 7);

  const b = sonKur({ ok: true, konusmalar: [] }, true);
  b.kurSonYukle(); await new Promise(r => setTimeout(r, 0));
  assert.equal(b.R.kurSon.textContent, "No conversations on your site yet");
  const c = sonKur({ ok: true, konusmalar: [] });
  c.kurSonYukle(); await new Promise(r => setTimeout(r, 0));
  assert.equal(c.R.kurSon.textContent, "Sitende henüz konuşma yok");

  // inceleme #2: ekip cevabı / devir updated_at'i günceller — son sözü ekipte olanın updated_at'i sayılmaz, created_at sayılır;
  // son_rol bilinmiyorsa (0034 öncesi) yalnız created_at
  const e = sonKur({ ok: true, konusmalar: [{ id: 40, son_rol: "insan", created_at: sqlZaman(3000), updated_at: sqlZaman(1) },
    { id: 38, son_rol: "kullanici", created_at: sqlZaman(500), updated_at: sqlZaman(180) }, { id: 37, son_rol: null, created_at: sqlZaman(400), updated_at: sqlZaman(2) }] });
  e.kurSonYukle(); await new Promise(r => setTimeout(r, 0));
  assert.equal(e.R.kurSon.textContent, "Sitendeki son ziyaretçi konuşması: 3 sa önce");
  const g = sonKur({ ok: true, konusmalar: [{ id: 41, son_rol: "insan", created_at: sqlZaman(30), updated_at: sqlZaman(1) }] });
  g.kurSonYukle(); await new Promise(r => setTimeout(r, 0));
  assert.equal(g.R.kurSon.textContent, "Sitendeki son ziyaretçi konuşması: 30 dk önce", "ekip cevabı değil, konuşmanın açılışı");

  const d = sonKur({ ok: false, error: "not_ready", _s: 503 });
  d.kurSonYukle(); await new Promise(r => setTimeout(r, 0));
  assert.equal(d.R.kurSon.hidden, true, "hatada satır gizli");

  assert.equal(a.onceYaz(sqlZaman(0)), "az önce");
  assert.equal(a.onceYaz(sqlZaman(5)), "5 dk önce");
  assert.equal(a.onceYaz(sqlZaman(180)), "3 sa önce");
  assert.equal(sonKur({}, true).onceYaz(sqlZaman(180)), "3 h ago");
  assert.doesNotMatch(fonk("kurSonYaz"), /görüldü|seen/i, "metin 'konuşma' der");
  assert.match(KURAL, /\.cb-kart-bas>\.cb-kur-son\{flex:0 0 100%\}/);
  // inceleme #6: iki satıra kırılınca ikon ilk satırda
  assert.match(KURAL, /\.cb-kur-son\{display:flex;align-items:flex-start;/);
  assert.match(KURAL, /\.cb-kur-son \.cb-ikon\{flex:none;color:var\(--ink3\);margin-block-start:var\(--s0\)\}/);
});

/* kurOnYaz gerçek kodu (inceleme #1) */
function onKur(web, en = false) {
  const D = sahteDom();
  const R = { kurOn: D.h("div", { class: "cb-kur-on" }), webAkt: { odak: 0, kay: 0, focus() { this.odak++; }, scrollIntoView() { this.kay++; } },
    alanGiris: { odak: 0, kay: 0, focus() { this.odak++; }, scrollIntoView() { this.kay++; } } };
  const S = { tas: { web } };
  const ikon = (ad) => ({ ikon: ad, textContent: "", setAttribute() {} });
  const yaz = new Function("R", "S", "h", "bosalt", "ikon", "dugme", "T", `${fonk("kurOnYaz")}; return kurOnYaz;`)(R, S, D.h, D.bosalt, ikon, D.dugme, Tf(en));
  yaz();
  return { R, S, D, yaz };
}

test("inceleme #1: web kapalı ya da alan adı yokken kart balonun neden çıkmayacağını söyler ve tek düğmeyle ayara götürür", () => {
  const a = onKur({ aktif: false, alanlar: [] });
  const not = a.D.bul(a.R.kurOn, x => x.at && x.at.class === "cb-not");
  assert.equal(not.length, 1);
  assert.match(a.R.kurOn.textContent, /“Web sitemde göster”i aç ve siteni izinli alan adlarına ekle/);
  const b1 = a.D.bul(a.R.kurOn, x => x.tag === "button");
  assert.equal(b1.length, 1); assert.equal(b1[0].metin, "Ayarı aç"); assert.match(b1[0].cls, /^btn-metin btn-kucuk/);
  b1[0].fn(); assert.equal(a.R.webAkt.odak, 1); assert.equal(a.R.webAkt.kay, 1); assert.equal(a.R.alanGiris.odak, 0);

  // alan adı zaten varsa yalnız anahtarı söyler
  const a2 = onKur({ aktif: false, alanlar: ["ornek.com"] });
  assert.equal(a2.R.kurOn.textContent, "Balonun sitende görünmesi için aşağıda “Web sitemde göster”i aç.Ayarı aç");

  const b = onKur({ aktif: true, alanlar: [] }, true);
  assert.match(b.R.kurOn.textContent, /add your site to the allowed domains below/);
  const b2 = b.D.bul(b.R.kurOn, x => x.tag === "button");
  assert.equal(b2[0].metin, "Add domain"); b2[0].fn(); assert.equal(b.R.alanGiris.odak, 1);

  const c = onKur({ aktif: true, alanlar: ["ornek.com"] });
  assert.equal(c.D.bul(c.R.kurOn, x => x.tag === "button" || (x.at && x.at.class === "cb-not")).length, 0, "hazırsa uyarı ve düğme yok");
  assert.match(c.R.kurOn.textContent, /^Bot yalnız izinli alan adlarında çalışır/);
  // durum değişince yeniden yazılır
  c.S.tas.web.aktif = false; c.yaz();
  assert.equal(c.D.bul(c.R.kurOn, x => x.tag === "button").length, 1);

  const kc = fonk("kanallarCiz");
  assert.match(kc, /function\(v\)\{S\.tas\.web\.aktif=v;degisti\(\);onIzleKanal\(\);kurOnYaz\(\)\}\);\n\s*R\.webAkt=akt\.girdi;/);
  assert.match(kc, /yaz:function\(l\)\{S\.tas\.web\.alanlar=l;degisti\(\);kurOnYaz\(\)\}/);
  assert.match(kc, /R\.alanGiris=alanC\.inp;/);
  assert.match(fonk("kurCiz"), /kurRehberCiz\(sel\.value\);\n\s*kurOnYaz\(\);/);
});

test("paket: WordPress adımı konumsuz ('yukarıdaki' yok), GTM adımı paneldeki tek 'Kodu kopyala'yı anar; test 9 kuralları geçer", () => {
  for (const dil of ["tr", "en"]) {
    const l = PK.platformlar(dil);
    const wp = l.find(p => /WordPress/.test(p.ad)), gtm = l.find(p => p.kod === "gtm");
    assert.doesNotMatch(wp.adimlar[0], /yukarıdaki|button above/);
    // inceleme #4: iki yol tek listede sırayla yapılmasın (betik iki kez yüklenir): eklentiyle kurulunca 2–4 atlanır, 2. adım 1'in yerine
    assert.ok(wp.adimlar[0].includes(dil === "en" ? "skip steps 2–4" : "2–4. adımları atla"));
    assert.ok(wp.adimlar[1].includes(dil === "en" ? "instead of step 1" : "1. adım yerine"));
    assert.ok(wp.adimlar[0].includes(dil === "en" ? '"Download WordPress plugin"' : '"WordPress eklentisini indir"'));
    assert.ok(gtm.adimlar[1].includes(dil === "en" ? '"Copy code"' : '"Kodu kopyala"'));
    assert.doesNotMatch(gtm.adimlar.join(" ") + gtm.not, /GTM kodunu kopyala|Copy GTM code|yukarıdaki|code above/);
    assert.equal(l.length, 8);
    for (const p of l) assert.ok(!/<script/i.test(p.adimlar.join(" ")));
  }
  assert.ok(JS.includes("T('WordPress eklentisini indir','Download WordPress plugin')"));
});

test("değişmeyenler: gömme kodu biçimi, data-api yok, CSP metni ve alan adı (K3), WordPress eklentisi, kayıt alanları", () => {
  assert.match(fonk("kodSatir"), /return '<!-- Social Media Corner sohbet -->\\n<script src="https:\/\/app\.socialmediacorner\.co\/w\/sohbet\.js\?v=1" data-bot="'\+a\+'" async><\/script>'/);
  assert.doesNotMatch(fonk("kodSatir") + fonk("gtmKod") + fonk("wpZip"), /data-api/);
  assert.equal((JS.match(/script-src https:\/\/app\.socialmediacorner\.co; connect-src https:\/\/corner-forms\.berkay-999\.workers\.dev/g) || []).length, 3, "CSP kutusu + iki dilde e-posta");
  assert.match(fonk("wpZip"), /data-bot=\\""\+anahtar\+"\\" async><\/script>/);
  /* C17 B-6/2: renk alanı renkAlan'a taşındı; kayıt alanı aynı yol (web.gorunum.renk), girdi artık metin kutusu */
  const kc = fonk("kanallarCiz") + fonk("renkAlan");
  for (const a of ["kaydetAlan('web',akt.girdi,hataAkt);kaydetAlan('web.aktif',akt.girdi,hataAkt);", "alan:'web.alanlar'", "kaydetAlan('web.gorunum.renk',mt,hata);", "alan:'web.gorunum.baslik'"]) assert.ok(kc.includes(a), a);
  assert.ok(JS.includes("eylem:{ad:T('Kodu sitene ekle','Add the code to your site'),ik:'web',fn:function(){sekmeSec('kanallar',true)}}"), "Gelen'den Kanallar'a yol aynı");
});

test("?v: chatbot.css f46, chatbot.js f49, chatbot-paket.js p7 — TR + EN, eski yok", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f50"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f53" defer'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7" defer'));
    for (const [d, l] of [["chatbot.css", ["f44", "f45"]], ["chatbot.js", ["f47", "f48"]], ["chatbot-paket.js", ["p5", "p6"]]]) for (const v of l) assert.ok(!h.includes(d + "?v=" + v), d + " " + v);
    assert.ok(h.indexOf("chatbot-paket.js?v=p7") < h.indexOf("chatbot.js?v=f53"), "paket önce yüklenir");
  }
});
