// node --test src/chatbot-ux-c7.test.mjs — Chatbot UX C7 durum sözleşmesi (cbux YOL §1 C7, §2.2–2.3): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: tek durumCiz (kit ck-durum + ck-durum__kod "Kod: 500 · internal" + tek "Yeniden dene"), dört bölüm hatası yerinde
// (liste — sağ bölme gizli —, ayrıntı, lead'ler, istatistik) ve #not'a ikinci duyuru yok, 401/origin/doğrulama genel yolda; son boyutlu
// iskeletler + tek gizli role=status (bot — HTML ilk çizimi aynı —, ayrıntı, istatistik, lead'ler); boş durumlar (Gelen ilk kullanım,
// lead'ler, istatistikte konusma===0); A-12/2 e-posta doğrulama ekranı; C4 notu (bot GET hatası yerinde); "Test et" çekmecesi; ?v.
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
const HESAP_AYAR = oku("assets/hesap-ayar.js");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
// chatbot.js içinden tek fonksiyon (2 boşluk girintili, sonraki "\n  function " / "\n  /*" / "\n  var "a kadar) — c1…c6 deseni
const fonk = (ad) => {
  const m = JS.match(new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

/* ---------- küçük sahte DOM: h / dugme / durumCiz gerçek kaynaktan çalışır ---------- */
class El {
  constructor(tag) { this.tagName = tag; this.attrs = new Map(); this.children = []; this.l = {}; this._text = ""; this.className = ""; this.nodeType = 1; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  appendChild(c) { this.children.push(c); c.parent = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); return c; }
  get firstChild() { return this.children[0] || null; }
  addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
  set textContent(v) { this.children = []; this._text = String(v); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  get classList() { const e = this; return { add(x) { e.className = (e.className + " " + x).trim(); }, contains(x) { return e.className.split(" ").includes(x); } }; }
  tik() { (this.l.click || []).forEach((fn) => fn({})); }
  hepsi(f, out = []) { for (const c of this.children) if (c instanceof El) { if (f(c)) out.push(c); c.hepsi(f, out); } return out; }
  sinif(x) { return this.hepsi((c) => c.className.split(" ").includes(x)); }
}
class Metin { constructor(t) { this.textContent = String(t); } }
const doc = { createElement: (t) => new El(t), createTextNode: (t) => new Metin(t) };
// HTML'e benzer yazım (öznitelik sırası: class, sonra eklenme sırası) — iskeletin chatbot.html ile karşılaştırılması için
const yazim = (e) => e instanceof Metin ? e.textContent : `<${e.tagName}${e.className ? ` class="${e.className}"` : ""}${[...e.attrs].map(([k, v]) => ` ${k}="${v}"`).join("")}>${e._text}${e.children.map(yazim).join("")}</${e.tagName}>`;

function kur(EN = false, ek = {}) {
  const T = (tr, en) => (EN ? en : tr);
  const govde = [
    "function f(s,p){return String(s).replace(/\\{(\\w+)\\}/g,function(m,k){return p&&p[k]!=null?String(p[k]):m})}",
    fonk("h"), fonk("ekle"), fonk("dugme"), fonk("hataTemel"),
    fonk("durumKod"), fonk("bolumHataMetni"), fonk("genelYol"), fonk("durumDugme"), fonk("durumCiz"), fonk("yuklemeHatasi"),
    fonk("iskelet"), fonk("iskeletKap"), fonk("botIskelet"),
    "return {h,dugme,durumKod,bolumHataMetni,genelYol,durumCiz,yuklemeHatasi,iskelet,iskeletKap,botIskelet};"].join("\n");
  const ikon = (ad) => { const s = new El("svg"); s.setAttribute("data-ikon", ad); return s; };
  const bosalt = (e) => { e.children = []; e._text = ""; return e; };
  return new Function("d", "T", "ikon", "bosalt", "api", "S", "DOGRULA", govde)(doc, T, ikon, bosalt, { bosMu: () => false }, ek.S || { kota: null }, "DOGRULA");
}

/* ---------- durumCiz sözleşmesi ---------- */
test("durumKod: 'Kod: {HTTP} · {iç kod}' — TR/EN, ağda yalnız ad, güvensiz iç kod yazılmaz", () => {
  const tr = kur(false), en = kur(true);
  assert.equal(tr.durumKod({ _s: 500, error: "internal" }), "Kod: 500 · internal");
  assert.equal(en.durumKod({ _s: 500, error: "internal" }), "Code: 500 · internal");
  assert.equal(tr.durumKod({ _s: 0, error: "network" }), "Kod: network");
  assert.equal(tr.durumKod({ _s: 502, error: "<b>x</b>" }), "Kod: 502", "ham metin koda girmez");
  assert.equal(tr.durumKod({ _s: 503 }), "Kod: 503");
  assert.equal(tr.durumKod(null), "");
});

test("bolumHataMetni: tanınan kodun cümlesi, yoksa ağ / sunucu cümlesi — metinde kod yok", () => {
  const tr = kur(false), en = kur(true);
  assert.equal(tr.bolumHataMetni({ _s: 429, error: "hiz", retry_after: 7 }), "Biraz yavaşla, 7 sn sonra dene.");
  assert.equal(tr.bolumHataMetni({ _s: 500, error: "internal" }), "Bizim tarafta geçici bir sorun var. Verilerin yerinde.");
  assert.equal(tr.bolumHataMetni({ _s: 0, error: "network" }), "İnternet bağlantın kesilmiş olabilir. Bağlantını kontrol et.");
  assert.equal(en.bolumHataMetni({ _s: 500, error: "internal" }), "There's a temporary problem on our side. Your data is safe.");
  for (const j of [{ _s: 500, error: "internal" }, { _s: 409, error: "cakisma" }, { _s: 0 }]) assert.doesNotMatch(tr.bolumHataMetni(j), /Kod|\(\d{3}\)/);
});

test("genelYol: yalnız 401, 403 origin ve e-posta doğrulaması genel yola (C0-4); öteki hatalar yerinde", () => {
  const { genelYol } = kur();
  for (const j of [{ _s: 401 }, { _s: 403, error: "origin" }, { _s: 403, error: "email_unverified" }]) assert.equal(genelYol(j), true, JSON.stringify(j));
  for (const j of [{ _s: 500, error: "internal" }, { _s: 0, error: "network" }, { _s: 403, error: "forbidden" }, { _s: 429, error: "hiz" }]) assert.equal(genelYol(j), false, JSON.stringify(j));
});

test("yuklemeHatasi: kit ck-durum--hata role=alert — ikon, başlık, metin, tek 'Yeniden dene', en altta ck-durum__kod; kap meşgul değil", () => {
  const { yuklemeHatasi } = kur();
  const kap = new El("div"); kap.setAttribute("aria-busy", "true"); kap.appendChild(new El("p"));
  let tekrar = 0;
  const e = yuklemeHatasi(kap, "Konuşmalar yüklenemedi", { _s: 500, error: "internal" }, () => { tekrar++; });
  assert.equal(kap.children.length, 1, "kap boşaltılıp tek durum yazıldı");
  assert.equal(kap.children[0], e);
  assert.equal(kap.getAttribute("aria-busy"), null);
  assert.equal(e.className, "ck-durum cb-durum-k ck-durum--hata");
  assert.equal(e.getAttribute("role"), "alert", "bölgenin tek duyurusu");
  assert.deepEqual(e.children.map((c) => c.className), ["ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin", "ck-durum__eylem", "ck-durum__kod"]);
  assert.equal(e.children[0].getAttribute("aria-hidden"), "true");
  assert.equal(e.children[1].tagName, "h3");
  assert.equal(e.children[1].textContent, "Konuşmalar yüklenemedi");
  assert.equal(e.children[4].textContent, "Kod: 500 · internal");
  const d = e.children[3].children;
  assert.equal(d.length, 1, "tek eylem");
  assert.equal(d[0].tagName, "button");
  assert.equal(d[0].className, "btn btn-cizgi btn-kucuk", "hayalet düğme; amber yalnız sayfanın birincili");
  assert.equal(d[0].getAttribute("data-birincil"), null);
  assert.equal(d[0].textContent, "Yeniden dene");
  d[0].tik();
  assert.equal(tekrar, 1);
  const en = kur(true).yuklemeHatasi(null, "Couldn't load leads", { _s: 500, error: "internal" }, () => {}, "h2");
  assert.equal(en.children[1].tagName, "h2");
  assert.equal(en.children[3].children[0].textContent, "Try again");
  assert.equal(en.children[4].textContent, "Code: 500 · internal");
});

test("durumCiz (boş/bilgi): rol yok; birincil = btn-ana + data-birincil, ikincil = btn-metin, bağlantı ikincil <a>", () => {
  const { durumCiz } = kur();
  const e = durumCiz(null, { ikon: "posta", baslik: "B", metin: "M", eylem: { ad: "Gönder", birincil: true, fn() {} }, ikincil: { ad: "Hesap", href: "/hesap/ayarlar" } });
  assert.equal(e.className, "ck-durum cb-durum-k");
  assert.equal(e.getAttribute("role"), null);
  const [b, a] = e.sinif("ck-durum__eylem")[0].children;
  assert.equal(b.className, "btn btn-ana");
  assert.equal(b.getAttribute("data-birincil"), "");
  assert.equal(a.tagName, "a");
  assert.equal(a.className, "btn btn-metin btn-kucuk");
  assert.equal(a.getAttribute("href"), "/hesap/ayarlar");
  const e2 = durumCiz(null, { baslik: "B", eylem: { ad: "Kodu sitene ekle", fn() {} }, ikincil: { ad: "Test et", fn() {} } });
  assert.deepEqual(e2.sinif("ck-durum__eylem")[0].children.map((x) => x.className), ["btn btn-cizgi btn-kucuk", "btn btn-metin btn-kucuk"]);
  assert.equal(e2.sinif("ck-durum__kod").length, 0, "kod verilmezse satır yok");
});

test("§2.2: kod yalnız ck-durum__kod'da, fiil her yerde 'Yeniden dene'; eski bildirim-hata / Tekrar dene / kesikli yükleniyor kutusu kalmadı", () => {
  assert.doesNotMatch(JS, /Tekrar dene/);
  assert.doesNotMatch(JS, /bildirim bildirim-hata/);
  assert.doesNotMatch(JS + TR + EN + KURAL, /cb-yukleniyor/);
  assert.doesNotMatch(JS, /İstatistik şu an alınamadı/);
  // bölüm hatası metninde hataMetni ("… (Kod: 500)") kullanılmaz
  for (const ad of ["listeHataCiz", "detayHataCiz", "yuklemeHatasi"]) assert.doesNotMatch(fonk(ad), /hataMetni\(/, ad);
});

/* ---------- dört bölüm hatası yerinde, çift duyuru yok ---------- */
test("C0-4 liste: yerinde kodlu hata, gösterilecek liste yokken hata sahnede tek kart (gün özeti gizli); 401/origin/doğrulama genel yolda; yeniden denemede iskelet", () => {
  const l = fonk("listeHataCiz");
  assert.match(l, /yuklemeHatasi\(R\.konHata,T\('Konuşmalar yüklenemedi','Couldn\\'t load conversations'\),j,function\(\)\{/);
  // tas2-chatbot: "Bir konuşma seç" kutusunun yerini gün özeti aldı; liste boşken hata onun yerine sahneye geçer, doluyken listenin başında kalır
  assert.match(l, /var bosL=!S\.gelen\.liste\.length,yer=bosL&&S\.gelen\.secili==null&&R\.detayPane\?R\.detayPane:R\.konKaydir;/);
  assert.match(l, /R\.iki\.classList\.toggle\('cb-gelen-hatali',bosL\)/);
  assert.match(l, /if\(!S\.gelen\.liste\.length\)iskeletCiz\(\);konusmaListeYukle\(devam\)/);
  assert.match(l, /yuklemeHatasi\(R\.konHata,[^\n]*function\(\)\{tekrarOdak='liste';/, "yeniden deneme odak bayrağı");
  assert.doesNotMatch(l, /hataBildir|bildir\(/);
  const y = fonk("konusmaListeYukle");
  // C5: arama isteği düşerse (liste doluyken) yerel yedek; diğer her hata yerinde
  assert.match(y, /if\(genelYol\(j\)\)\{R\.konListe\.removeAttribute\('aria-busy'\);hataBildir\(j\);return\}\n[^\n]*(\n[^\n]*)*?\n\s*if\(!devam&&S\.gelen\.araYol&&S\.gelen\.araYol!==anah\)\{S\.gelen\.liste=\[\];S\.gelen\.devam=false;S\.gelen\.araYol=null;S\.gelen\.yol=null\}\n[^\n]*\n\s*else if\(!devam&&araNorm\(S\.gelen\.ara\)&&S\.gelen\.liste\.length\)\{[^\n]*konusmaListeCiz\(\);return\}\n\s*listeHataCiz\(j,devam\);return\}/);
  assert.match(y, /R\.konHata\.hidden=true;bosalt\(R\.konHata\);if\(R\.iki\)R\.iki\.classList\.remove\('cb-gelen-hatali'\);/, "başarıda hata ve gizleme kalkar");
  assert.match(fonk("listeBastan"), /R\.iki\.classList\.remove\('cb-gelen-hatali','cb-gelen-ilk'\);if\(R\.ilk\)bosalt\(R\.ilk\);/);
  assert.match(KURAL, /\.cb-gelen-hatali \.cb-gun-ozet\{display:none\}/);
});

test("C0-4 ayrıntı: yerinde kodlu hata (düğme içerik genişliğinde), yeniden denemede baş + 3 balon iskeleti", () => {
  assert.match(fonk("detayHataCiz"), /yuklemeHatasi\(R\.detayIc,T\('Mesajlar yüklenemedi','Couldn\\'t load messages'\),j,function\(\)\{tekrarOdak='detay';detayIskelet\(\);konusmaAc\(kid,false\)\}\);\n\s*tekrarOdakVer\('detay',durumDugmesi\(R\.detayIc\)\);/);
  assert.match(fonk("konusmaAc"), /if\(genelYol\(j\)\|\|S\.gelen\.detay\)\{hataBildir\(j\);return\}\n\s*detayHataCiz\(kid,j\);return\}/);
  assert.match(KURAL, /\.cb-detay-ic>\.ck-durum\{flex:1 1 auto;justify-content:center\}/);
  // kit .ck-durum__eylem flex + center: düğme bölmeyi kaplamaz (C15'teki tam genişlik "Tekrar dene" kalktı)
  assert.doesNotMatch(KURAL, /cb-geri-dene/);
});

test("C0-4 lead'ler: yerinde kodlu hata (daha fazla göster hatası listenin altında), #not'a gitmez", () => {
  const y = fonk("leadYukle");
  assert.match(y, /if\(!j\.ok\)\{if\(genelYol\(j\)\)\{hataBildir\(j\);return\}/);
  assert.match(y, /var kap=devam&&S\.gelen\.leadler\.length\?R\.leadDaha:R\.leadKap;/);
  assert.match(y, /yuklemeHatasi\(kap,T\('Lead\\'ler yüklenemedi','Couldn\\'t load leads'\),j,function\(b\)\{tekrarOdak='lead';\n\s*if\(kap===R\.leadDaha\)api\.mesgul\(b,T\('Yükleniyor…','Loading…'\)\);else\{bosalt\(R\.leadDaha\);leadIskelet\(\)\}leadYukle\(devam\)\}\);/);
});

test("C0-4 istatistik: yerinde kodlu hata, sayfa tepesine ikinci duyuru yok (C21'de iki duyuru vardı)", () => {
  const y = fonk("istYukle");
  assert.match(y, /if\(!j\.ok\)\{if\(genelYol\(j\)\)\{hataBildir\(j\);return\}\n\s*yuklemeHatasi\(R\.ist,T\('İstatistikler yüklenemedi','Couldn\\'t load stats'\),j,function\(\)\{tekrarOdak='ist';istIskelet\(\);istYukle\(\)\},'h2'\);\n\s*tekrarOdakVer\('ist',durumDugmesi\(R\.ist\)\);return\}/);
  assert.equal((y.match(/hataBildir\(/g) || []).length, 1, "yalnız genel yol");
});

test("Ölçüt: 4 bölüm hatası (liste, ayrıntı, lead'ler, istatistik) + bot yerinde; hataBildir yalnız genelYol arkasında", () => {
  const basliklar = [...JS.matchAll(/yuklemeHatasi\([^,]+,T\('([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(basliklar.sort(), ["Bot yüklenemedi", "Konuşmalar yüklenemedi", "Lead\\", "Mesajlar yüklenemedi", "İstatistikler yüklenemedi"].sort());
  for (const ad of ["konusmaListeYukle", "leadYukle", "istYukle"]) {
    const g = fonk(ad);
    for (const m of g.matchAll(/hataBildir\(j\)/g)) assert.match(g.slice(Math.max(0, m.index - 80), m.index), /genelYol\(j\)/, ad + " hataBildir genelYol dışında");
  }
});

/* ---------- C4 notu: bot GET hatası yerinde ---------- */
test("C4 notu: bot açılamazsa sayfa hata ekranına dönmez — h1 ve menü yerinde, bölümde kodlu 'Yeniden dene' (aynı bot, aynı sonra)", () => {
  const b = fonk("botYukle");
  assert.doesNotMatch(b, /hataEkrani\(/);
  assert.match(b, /yuklemeHatasi\(kok,T\('Bot yüklenemedi','Couldn\\'t load the bot'\),j,function\(\)\{tekrarOdak='bot';botYukle\(id,sonra\)\},'h2',/);
  // inceleme 6: başka botu varsa ikincil "Başka bir bot aç" — kalıcı hata veren bot kilitlemez
  assert.match(b, /var dig=S\.botlar\.filter\(function\(b\)\{return b\.id!==id\}\)\[0\];/);
  assert.match(b, /dig\?\{ad:T\('Başka bir bot aç','Open another bot'\),fn:function\(\)\{tekrarOdak='bot';botYukle\(dig\.id\)\}\}:null\);\n\s*tekrarOdakVer\('bot',durumDugmesi\(kok\)\);return;/);
  // panel açılışı (GET /gen/bot) sayfa düzeyi kalır: C19'un işi
  assert.match(fonk("basla"), /hataEkrani\(j\.error\|\|j\._s\);return;/);
  assert.match(KURAL, /\.cb-kok>\.ck-durum,\.cb-ist>\.ck-durum,\.cb-lead-kap>\.ck-durum\{border:1px solid var\(--line\);border-radius:var\(--ck-r-lg\);background:var\(--surface\)\}/);
  // inceleme 4: lead kabında durum kutusu varsa (boş, süzgeç boş, hata) kabın çerçevesi kalkar — tek çerçeve, sınıf yarışı yok
  assert.match(KURAL, /\.cb-lead-kap:has\(>\.ck-durum\)\{border:0;background:transparent;overflow:visible\}/);
  assert.doesNotMatch(JS + KURAL, /cb-lead-bos/);
});

/* ---------- yükleniyor: son boyutlu iskelet + tek gizli role=status ---------- */
test("§2.3 iskeletKap: meşgul kap iskeletin kendi kabı (aria-busy kendiliğinden gider), tek gizli role=status, iskelet aria-hidden", () => {
  const { iskeletKap, iskelet } = kur();
  const kap = new El("div"); kap.appendChild(new El("p"));
  iskeletKap(kap, "Lead'ler yükleniyor…", [iskelet("ck-iskelet--metin"), iskelet("ck-iskelet--metin", "ck-iskelet--w40")]);
  assert.equal(kap.children.length, 1);
  const w = kap.children[0];
  assert.equal(w.className, "cb-isk-kap");
  assert.equal(w.getAttribute("aria-busy"), "true");
  assert.equal(kap.getAttribute("aria-busy"), null, "dış kapta kalıcı aria-busy yok");
  const st = w.hepsi((c) => c.getAttribute("role") === "status");
  assert.equal(st.length, 1);
  assert.equal(st[0].className, "sr");
  assert.equal(st[0].textContent, "Lead'ler yükleniyor…");
  assert.equal(w.children[1].getAttribute("aria-hidden"), "true");
  assert.deepEqual(w.children[1].children.map((c) => c.className), ["ck-iskelet ck-iskelet--metin", "ck-iskelet ck-iskelet--metin ck-iskelet--w40"]);
});

test("A-01/1 bot: üst kart + sekmeler + test sahnesi + şerit; HTML ilk çizimi JS iskeletiyle birebir (TR + EN)", () => {
  const { botIskelet, iskeletKap } = kur();
  const ana = botIskelet();
  assert.equal(ana.className, "cb-duzen cb-isk-bot");
  // tas2-chatbot: sahne .cb-ana içinde, sekmelerden sonra (odak sırası = görsel sıra); ≥1024 solda sahne, sağda panel
  const [sol] = ana.children;
  assert.equal(ana.children.length, 1);
  assert.deepEqual(sol.children.map((c) => c.className), ["cb-ust sheet cb-isk-ust", "cb-isk-sekme", "cb-test-yan", "cb-isk-serit"]);
  const yan = sol.children[2];
  assert.equal(yan.children[0].className, "cb-test cb-isk-test");
  assert.match(fonk("yukleniyor"), /iskeletKap\(kok,m\|\|T\('Yükleniyor…','Loading…'\),botIskelet\(\)\)/);
  for (const [h, m] of [[TR, "Chatbot paneli yükleniyor…"], [EN, "Loading the chatbot panel…"]]) {
    const kap = new El("div");
    iskeletKap(kap, m, botIskelet());
    assert.ok(h.includes(`<div class="cb-kok" id="cb-kok">\n        ${yazim(kap.children[0])}\n      </div>`), "chatbot.html iskeleti JS ile aynı: " + m);
  }
  // son boyut (ölçüm 390/1280): üst kart 118/122 (C11: ≤768 iki satır), şerit ≤768 tek satırlık özet 46 / ≥769 kota kutusu 113, sekme 45/37
  assert.match(KURAL, /\.cb-isk-ust\{align-content:start;min-height:122px\}/);
  assert.match(KURAL, /\.cb-isk-serit>\.ck-iskelet:last-child\{height:113px;/);
  assert.match(KURAL, /\.cb-isk-sekme\{display:flex;align-items:center;min-height:37px;/);
  assert.match(KURAL, /@media \(max-width:768px\)\{\.cb-isk-ust\{min-height:118px\}\.cb-isk-sekme\{min-height:45px\}\.cb-isk-serit>\.ck-iskelet:first-child\{width:100%;height:46px;border-radius:var\(--ck-r-md\)\}\.cb-isk-serit>\.ck-iskelet:last-child\{display:none\}\}/);
});

function iskeletKur(ad, R) {
  const k = kur();
  const govde = ["return function(R){", fonk(ad), "return " + ad + ";}"].join("\n");
  return new Function("iskeletKap", "iskelet", "h", "T", "sayi", govde)(k.iskeletKap, k.iskelet, k.h, (tr) => tr, String)(R);
}
test("C0-5 ayrıntı: baş (avatar + 2 satır) + 3 balon (ziyaretçi sağda, bot solda); tek role=status", () => {
  const R = { detayIc: new El("div") };
  iskeletKur("detayIskelet", R)();
  const w = R.detayIc.children[0];
  assert.equal(w.getAttribute("aria-busy"), "true");
  assert.equal(w.children[0].textContent, "Konuşma yükleniyor…");
  assert.equal(w.sinif("cb-isk-bas").length, 1);
  assert.equal(w.sinif("cb-isk-avatar").length, 1);
  const b = w.sinif("cb-isk-balon");
  assert.equal(b.length, 3);
  assert.deepEqual(b.map((x) => x.className.includes("--kul")), [true, false, true]);
  assert.match(fonk("detayPaneCiz"), /R\.detayIc=h\('div',\{class:'cb-detay-ic'\}\);detayIskelet\(\);/);
  assert.match(KURAL, /\.cb-isk-bas\{[^}]*min-height:53px/);
  assert.match(KURAL, /\.cb-isk-balon--kul\{justify-self:end\}/);
});

test("C0-5 → C18 istatistik: son düzenin iskeleti — 4 KPI (ck-kpi-grup) + ikincil satır, iki kart, 160 px grafik kartı; kesikli kutu yok", () => {
  const R = { ist: new El("div") };
  iskeletKur("istIskelet", R)();
  const w = R.ist.children[0];
  assert.equal(w.children[0].textContent, "İstatistikler yükleniyor…");
  assert.equal(w.sinif("ck-kpi-grup").length, 1);
  assert.equal(w.sinif("ck-kpi").length, 4);
  assert.equal(w.sinif("cb-ist-iki").length, 1);
  assert.equal(w.sinif("cb-isk-160").length, 1);
  assert.equal(w.sinif("cb-isk-grafik").length, 3);
  assert.equal(w.sinif("cb-isk-grafik")[2].className, "sheet cb-kart cb-isk-grafik");
  assert.match(KURAL, /\.cb-isk-160\{height:160px;/);
  assert.match(fonk("istatistikCiz"), /if\(S\.ist\.veri&&S\.ist\.veri\.gun===S\.ist\.gun\)istCiz\(S\.ist\.veri\);else istIskelet\(\);/);
});

test("C0-5 lead'ler: 5 satır (C18: tablo satırı 53 px; kart (kap ≤759) 140 px), boş alan yalnız aria-busy değil", () => {
  const R = { leadKap: new El("div") };
  iskeletKur("leadIskelet", R)();
  const w = R.leadKap.children[0];
  assert.equal(w.children[0].textContent, "Lead'ler yükleniyor…");
  assert.equal(w.sinif("cb-isk-lead").length, 5);
  assert.match(fonk("leadlerCiz"), /if\(S\.gelen\.leadler\.length\)leadTabloCiz\(\);else leadIskelet\(\);/);
  assert.match(KURAL, /\.cb-isk-lead\{[^}]*min-height:53px/);
  assert.match(KURAL, /@container \(max-width:759px\)\{\s*\.cb-lead-kap \.cb-isk\{gap:var\(--s2\)\}\s*\.cb-isk-lead\{[^}]*min-height:140px/);
});

/* ---------- boş durumlar ---------- */
test("C1-6 Gelen ilk kullanım: tek ck-durum + 'Kodu sitene ekle' (Kanallar) + ikincil 'Test et'; süzgeç/arama ve sağ bölme gizli", () => {
  const ilk0 = new Function("S", "araNorm", "tumMu", "listeYol", fonk("ilkKullanim") + " return ilkKullanim;");
  const ilk = (S, an, tm) => ilk0(S, an, tm, () => "Y");
  const S = (g, tb) => ({ gelen: { liste: [], devam: false, durum: "", kanal: "", ara: "", yol: "Y", ...g }, tum: { bot: tb || "" } });
  const an = (s) => String(s || "").trim();
  assert.equal(ilk(S({}), an, () => false)(), true);
  assert.equal(ilk(S({ durum: "bekleyen" }), an, () => false)(), false, "süzgeçli boşluk ilk kullanım değil");
  assert.equal(ilk(S({ kanal: "web" }), an, () => false)(), false);
  assert.equal(ilk(S({ ara: "kargo" }), an, () => false)(), false);
  assert.equal(ilk(S({ yol: "Y?ara=zzzz" }), an, () => false)(), false, "C5 inceleme B1: arama temizlenirken eski sunucu sonucu (boş) ilk kullanım değil");
  assert.equal(ilk(S({ yol: null }), an, () => false)(), false, "yüklü liste yok (istek düştü / bekleniyor)");
  assert.equal(ilk(S({ liste: [{ id: 1 }] }), an, () => false)(), false);
  assert.equal(ilk(S({}, "2"), an, () => true)(), false, "tüm konuşmalarda bot süzgeci");
  const d = fonk("ilkDurum");
  assert.match(d, /eylem:\{ad:T\('Kodu sitene ekle','Add the code to your site'\),ik:'web',fn:function\(\)\{sekmeSec\('kanallar',true\)\}\}/);
  assert.match(d, /ikincil:\{ad:T\('Test et','Test'\),fn:function\(b\)\{testCekmeceAc\(b\)\}\}/);
  assert.match(fonk("bosDurum"), /else return h\('li',\{class:'cb-kon-ilk'\}\);/);
  const c = fonk("konusmaListeCiz");
  assert.match(c, /var ilk=ilkKullanim\(\)&&S\.gelen\.secili==null,a=d\.activeElement;/);
  assert.match(c, /\n\s*if\(R\.iki\)R\.iki\.classList\.toggle\('cb-gelen-ilk',ilk\);/);
  // inceleme 3: odak gizlenecek bölmedeyse ilk kullanım kutusunun birincil eylemine geçer (body'ye düşmez)
  assert.match(c, /var odakGider=ilk&&!!R\.iki&&!!a&&a!==d\.body&&R\.iki\.contains\(a\)&&!\(R\.ilk&&R\.ilk\.contains\(a\)\);/);
  assert.match(c, /if\(odakGider\)\{var ib=durumDugmesi\(R\.ilk\);if\(ib\)ib\.focus\(\)\}/);
  assert.ok(c.indexOf("var odakGider=") < c.indexOf("classList.toggle('cb-gelen-ilk'"), "odak, bölme gizlenmeden önce okunur");
  assert.match(c, /if\(R\.ilk\)\{if\(!ilk\)bosalt\(R\.ilk\);else if\(!R\.ilk\.firstChild\)\{R\.ilk\.appendChild\(ilkSahne\(\)\);R\.ilk\.appendChild\(ilkDurum\(tum\)\)\}\}/, "yoklamada durum yeniden kurulmaz (odak korunur)");
  assert.match(fonk("gelenIcCiz"), /R\.ilk=h\('div',\{class:'cb-gelen-ilk-kap'\}\);\n\s*(?:\/\*[^\n]*\*\/\n\s*)?R\.iki=h\('div',\{class:'cb-gelen-iki'\},R\.detayPane,R\.listePane,R\.ilk\);/); // tas2-chatbot: sahne önde
  // bölmeler kaydırılmaz, gizlenir: var olan liste yer değiştirmez (ölçüm: C11-1280 CLS)
  assert.match(KURAL, /\.cb-gelen-ilk-kap\{display:none\}/);
  assert.match(KURAL, /\.cb-gelen-iki\.cb-gelen-ilk \.cb-gelen-ilk-kap\{display:block\}/);
  assert.match(KURAL, /\.cb-gelen \.cb-gelen-iki\.cb-gelen-ilk \.cb-gelen-liste,\.cb-gelen \.cb-gelen-iki\.cb-gelen-ilk \.cb-gelen-detay\{display:none\}/);
  // tas2-chatbot: iki bölme zaten tek sütun akar; ≥1024'te ilk kullanım kutusu örnek sahne + panel olarak iki sütunu kaplar
  assert.ok(TAS.includes(".cb-kok .cb-gelen-ilk .cb-gelen-ilk-kap{display:grid;grid-column:1/-1;grid-template:minmax(0,1fr)/minmax(0,1fr) var(--tm-panel);min-height:0}"));
  assert.doesNotMatch(KURAL, /\.cb-gelen-ilk \.cb-gelen-liste-ust/);
});

test("C3-5 lead'ler boş: ck-durum, metin aynı, eylem 'Test et'; süzgeçte boşsa 'Tümünü göster'", () => {
  const t = fonk("leadTabloCiz");
  assert.match(t, /baslik:T\('Henüz lead yok','No leads yet'\)/);
  assert.match(t, /Ziyaretçiler "Bilgilerimi bırak" ile iletişim bilgisi bırakınca burada görünür\./);
  assert.match(t, /eylem:\{ad:T\('Test et','Test'\),ik:'sohbet',fn:function\(b\)\{testCekmeceAc\(b\)\}\}/);
  assert.match(t, /if\(S\.gelen\.leadDurum\)durumCiz\(R\.leadKap,\{ikon:'kisi',baslik:T\('Bu süzgeçte lead yok','No leads for this filter'\),\n\s*eylem:\{ad:T\('Tümünü göster','Show all'\)/);
  assert.doesNotMatch(t, /class:'bos'/);
});

test("C4-2 istatistik: konusma===0 ise KPI ve grafik yerine tek ck-durum (aralık seçimi kalır); alan yoksa eski çizim", () => {
  const c = fonk("istCiz");
  assert.match(c, /if\(Number\(t\.konusma\)===0\)\{durumCiz\(R\.ist,\{ikon:'sohbet',seviye:'h2',baslik:T\('Bu aralıkta konuşma yok','No conversations in this range'\)/);
  assert.match(c, /eylem:\{ad:T\('Kodu sitene ekle','Add the code to your site'\),ik:'web',fn:function\(\)\{sekmeSec\('kanallar',true\)\}\},\n\s*ikincil:S\.ist\.gun<90\?\{ad:T\('Son 90 güne bak','Look at the last 90 days'\),fn:istDoksan\}:\{ad:T\('Test et','Test'\),ek:'cb-durum-test',fn:function\(b\)\{testCekmeceAc\(b\)\}\}\}\);return\}/);
  // inceleme 7: kısa aralıkta ikincil "Son 90 güne bak" — aralık seçimi 90'a geçer, odak oraya, iskelet + yükleme
  assert.match(fonk("istDoksan"), /S\.ist\.gun=90;var x=R\.panel&&R\.panel\.querySelector\('input\[name="cb-ist-gun"\]\[value="90"\]'\);if\(x\)\{x\.checked=true;x\.focus\(\)\}istIskelet\(\);istYukle\(\)/);
  // inceleme 5: alt çubuktaki "Test et" görünürken (<1024) kutudaki ikincil gizli — ekranda iki "Test et" yok
  assert.match(KURAL, /@media \(max-width:1023px\)\{\.cb-durum-test\{display:none\}\}/);
  // tas2-chatbot: çubuk ≥1024'te panelin altında kalır (Kaydet); içindeki "Test et" ve Gelen/İstatistik'teki çubuk gizli
  assert.match(TAS, /\.cb-kok \.cb-alt-d>\.cb-test-ac,[^{]*\{display:none\}/);
  assert.match(TAS, /\.cb-kok :is\(\.cb-duzen-gelen,\.cb-duzen-ist\) \.cb-alt-cubuk,[^{]*\{display:none\}/);
  assert.ok(c.indexOf("Number(t.konusma)===0") < c.indexOf("var kpi="), "KPI'lar çizilmeden önce");
  assert.ok(Number(undefined) !== 0 && Number("0") === 0 && Number(0) === 0, "toplam alanı yoksa durum çıkmaz");
});

test("'Test et' (boş durumlar): yan sütun görünmüyorsa (Gelen, İstatistik) geniş ekranda da çekmece; kapanınca önizleme yana, odak açan düğmeye", () => {
  const a = fonk("testCekmeceAc");
  assert.match(a, /if\(mqGenis\.matches&&gorunur\(R\.testYan\)\)\{R\.testGiris\.focus\(\);return\}/);
  assert.match(a, /cekmeceYerlestir\(\);R\.testDonus=tetik&&tetik\.nodeType===1\?tetik:null;/);
  const c = fonk("cekmeceYerlestir");
  assert.match(c, /if\(mqGenis\.matches&&R\.test\)\{R\.testYan\.appendChild\(R\.test\);R\.testKapat\.hidden=true\}/);
  assert.match(c, /if\(x&&gorunur\(x\)\)x\.focus\(\);else if\(R\.testAc&&R\.testAc\.isConnected\)R\.testAc\.focus\(\)/);
  assert.match(fonk("yerlestir"), /\}else cekmeceYerlestir\(\);/);
});

/* ---------- A-12/2 e-posta doğrulama ---------- */
test("A-12/2: e-posta doğrulama ekranı ck-durum (role=alert yok), birincil 'Doğrulama e-postasını yeniden gönder', Hesap ikincil", () => {
  const e = fonk("dogrulaEkrani");
  assert.doesNotMatch(e, /role:'alert'|bildirim-uyari/);
  assert.match(e, /durumCiz\(kok,\{ikon:'posta',seviye:'h2',baslik:T\('E-posta adresini doğrula','Verify your email address'\)/);
  assert.match(e, /eylem:\{ad:T\('Doğrulama e-postasını yeniden gönder','Resend verification email'\),birincil:true,fn:function\(b\)\{dogrulaGonder\(b,sonuc\)\}\}/);
  assert.match(e, /ikincil:\{ad:T\('Ayarlar sayfasına git','Go to Settings'\),href:HESAP\}/);
  assert.match(e, /var sonuc=h\('p',\{class:'ck-durum__metin cb-dogrula-sonuc',role:'status'\}\);/);
  // inceleme 2: boş sonuç satırı display:none değil — canlı bölge erişilebilirlik ağacında kalır; boşluk flex gap telafisiyle kapanır
  assert.match(KURAL, /\.cb-dogrula \.cb-dogrula-sonuc:empty\{margin-top:calc\(0px - var\(--ck-s8\)\)\}/);
  assert.doesNotMatch(KURAL, /cb-dogrula-sonuc[^{]*\{[^}]*display:none/);
});

test("A-12/2: yeniden gönderme hesap-ayar.js ile aynı istek (POST /auth/verify/resend {lang}); sonuç tek role=status satırında", async () => {
  // hesap-ayar.js ile aynı uç ve gövde
  assert.match(HESAP_AYAR, /istek\('\/auth\/verify\/resend','POST',\{lang:dil\}\)/);
  const g = fonk("dogrulaGonder");
  assert.match(g, /istek\('\/auth\/verify\/resend','POST',\{lang:EN\?'en':'tr'\}\)/);
  const calis = async (yanit, EN = false) => {
    const sonuc = { textContent: "" }, kod = { textContent: "", hidden: true }, cagri = { istek: [], basla: 0, genel: [] };
    const fn = new Function("ORNEK", "EN", "T", "f", "api", "istek", "R", "basla", "genelYol", "bolumHataMetni", "durumKod", g + " return dogrulaGonder;")(
      false, EN, (tr, en) => (EN ? en : tr), fF, { mesgul: () => () => {}, genelHata: (j) => cagri.genel.push(j) },
      (y, m, b) => { cagri.istek.push([y, m, b]); return Promise.resolve(yanit); }, { dogrulaKod: kod }, () => { cagri.basla++; },
      (j) => j._s === 401 || (j._s === 403 && j.error === "origin"), () => "Bizim tarafta geçici bir sorun var. Verilerin yerinde.", (j) => "Kod: " + j._s + " · " + j.error);
    fn({}, sonuc); await new Promise((r) => setTimeout(r, 0));
    return { sonuc: sonuc.textContent, kod, cagri };
  };
  let r = await calis({ _s: 200, ok: true });
  assert.deepEqual(r.cagri.istek, [["/auth/verify/resend", "POST", { lang: "tr" }]]);
  assert.equal(r.sonuc, "Doğrulama bağlantısını e-postana gönderdik. Bağlantı 24 saat geçerli.");
  r = await calis({ _s: 200, pending_email: "a@b.co" }, true);
  assert.deepEqual(r.cagri.istek[0][2], { lang: "en" });
  assert.equal(r.sonuc, "We sent the verification link to a@b.co. The link is valid for 24 hours.");
  r = await calis({ _s: 200, already: true });
  assert.equal(r.cagri.basla, 1, "zaten doğrulanmışsa panel yeniden açılır");
  r = await calis({ _s: 429 });
  assert.equal(r.sonuc, "Çok fazla doğrulama e-postası istendi. Biraz sonra yeniden dene.");
  r = await calis({ _s: 503, error: "mail" });
  assert.equal(r.sonuc, "Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.");
  r = await calis({ _s: 500, error: "internal" });
  assert.equal(r.sonuc, "Bizim tarafta geçici bir sorun var. Verilerin yerinde.");
  assert.equal(r.kod.textContent, "Kod: 500 · internal");
  assert.equal(r.kod.hidden, false, "kod ayrı ck-durum__kod satırında");
  r = await calis({ _s: 401 });
  assert.equal(r.cagri.genel.length, 1, "oturum düştüyse genel yol");
});

/* ---------- inceleme 1: "Yeniden dene" sonrası odak ---------- */
test("Yeniden dene sonrası odak body'ye düşmez: başarıda yüklenen bölgeye, yeni hatada yeni 'Yeniden dene'ye; ilk açılışta odak çalınmaz", () => {
  const g = fonk("tekrarOdakVer");
  assert.match(g, /if\(tekrarOdak!==bolge\)return;tekrarOdak='';/);
  assert.match(g, /if\(!x\|\|!odakKayip\(\)\)return;/);
  // sahte: bayrak yalnız bir kez, yalnız odak kayıpsa; odaklanamayan hedefe tabindex=-1
  const calis = (bayrak, kayip, hedef) => {
    const kap = { tekrarOdak: bayrak };
    const fn = new Function("odakKayip", "ODAKLANIR", "K", "var tekrarOdak=K.tekrarOdak;" + g + " return function(b,x){tekrarOdakVer(b,x);K.tekrarOdak=tekrarOdak};")(() => kayip, "button", kap);
    return (b) => { fn(b, hedef); return kap.tekrarOdak; };
  };
  const h3 = { a: {}, odak: 0, matches: () => false, hasAttribute(k) { return k in this.a; }, setAttribute(k, v) { this.a[k] = v; }, focus() { this.odak++; } };
  assert.equal(calis("detay", true, h3)("detay"), "");
  assert.equal(h3.odak, 1); assert.equal(h3.a.tabindex, "-1");
  const b = { odak: 0, matches: () => true, hasAttribute: () => false, focus() { this.odak++; } };
  calis("", true, b)("liste"); assert.equal(b.odak, 0, "yeniden deneme yoksa odak çalınmaz");
  calis("liste", false, b)("liste"); assert.equal(b.odak, 0, "kullanıcı başka yere geçtiyse dokunulmaz");
  assert.equal(calis("liste", true, b)("ist"), "liste", "başka bölgenin bayrağı korunur");
  // her bölüm: yeniden deneme bayrağı + başarıda hedef
  assert.match(fonk("botYukle"), /if\(sonra\)sonra\(\);\n\s*tekrarOdakVer\('bot',R\.panel\);/);
  assert.match(fonk("konusmaListeYukle"), /else\{konusmaListeCiz\(\);\n\s*tekrarOdakVer\('liste',\(R\.iki&&R\.iki\.classList\.contains\('cb-gelen-ilk'\)&&durumDugmesi\(R\.ilk\)\)\|\|R\.konListe\.querySelector\('\.cb-kon\[tabindex="0"\]'\)/);
  assert.match(fonk("konusmaAc"), /if\(!sessiz\)tekrarOdakVer\('detay',R\.detayIc&&R\.detayIc\.querySelector\('\.cb-detay-bas h3'\)\);/);
  assert.match(fonk("leadYukle"), /leadTabloCiz\(\);\n\s*tekrarOdakVer\('lead',/);
  assert.match(fonk("istYukle"), /S\.ist\.veri=j;istCiz\(j\);\n\s*tekrarOdakVer\('ist',R\.panel&&R\.panel\.querySelector\('input\[name="cb-ist-gun"\]:checked'\)\);/);
  assert.match(fonk("listeHataCiz"), /var x=durumDugmesi\(R\.konHata\);if\(tekrarOdak==='liste'\)tekrarOdak='';if\(x&&odakKayip\(\)\)x\.focus\(\);/);
  // yuklemeHatasi isteğe bağlı ikincil eylem taşır; durumDugme ek sınıf (ek) alır
  const { yuklemeHatasi } = kur();
  const e = yuklemeHatasi(null, "Bot yüklenemedi", { _s: 500, error: "internal" }, () => {}, "h2", { ad: "Başka bir bot aç", fn() {} });
  const d = e.sinif("btn");
  assert.deepEqual(d.map((x) => x.textContent), ["Yeniden dene", "Başka bir bot aç"]);
  assert.match(d[1].className, /btn-metin btn-kucuk/);
  const { durumCiz } = kur();
  const t = durumCiz(null, { baslik: "B", eylem: { ad: "Kodu sitene ekle", fn() {} }, ikincil: { ad: "Test et", ek: "cb-durum-test", fn() {} } });
  assert.match(t.sinif("btn")[1].className, /^btn btn-metin btn-kucuk cb-durum-test$/);
});

/* ---------- C6 korunur ---------- */
test("C6 korunur: geriBildir/toast ve Geri al değişmedi; eylem hataları toast'ta, #not yalnız genel yol", () => {
  assert.match(fonk("geriBildir"), /if\(!ck\|\|typeof ck\.toast!=='function'\)\{bildir\(m,tur\);return null\}/);
  assert.match(JS, /function eylemHata\(j\)\{hataBildir\(j,true\)\}/);
  assert.match(JS, /y\.t=geriBildir\(m\+'\.','ok',\{ad:T\('Geri al','Undo'\),odak:odak,fn:function\(\)\{niyetGeriAl\(y,tok\)\}\}\);/);
});

test("?v: chatbot.css f42, chatbot.js f45 ve paket p3 (C14 ile arttı), TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f68"'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7"'));
    assert.ok(!/chatbot\.css\?v=f(2[89]|3\d|4[01])"/.test(h) && !/chatbot\.js\?v=f(3\d|4[0-4])"/.test(h) && !/chatbot-paket\.js\?v=p[12]"/.test(h));
  }
});
