// node --test src/studyo-byux12b.test.mjs — 27.12 Blog yazısı byux12b (byux YOL "Koşullu fazlar" byux12b, §4 B7 onayı 27.12): kompakt kipin sayfa
// tarafı. Yalnız istemci: studyo-blog.js, studyo-blog.css, blog.html + en/blog.html; kabuk (studyo-kabuk.js) DEĞİŞMEZ; sunucu, istem, kredi,
// hak/fiyat/yasal metinleri değişmez.
// B1  Özet şeridinin çipleri (cfg.brifCip): uzunluk ("800–1050 kelime"), görsel ("Görselli/Görselsiz"), ton ("Profesyonel ton"), varsa anahtar
//     sözcük ("“müşteri kaybı”"); adlar formdaki seçeneklerden, ekran okuyucu "Uzunluk: Orta, 800–1050 kelime" duyar. Yüklenirken isteğin
//     değerleri, sonuçta ekrandaki taslağınkiler; bilinmeyen değer çip olmaz (O12).
// B2  (byux12a inceleme #6) "Ayarları değiştirdin" ton, anahtar sözcük ve görsel seçimini de izler: kabuğun uyarısı çiplerden sonra yazılır,
//     kontrol mikro görevde çalışır ve yalnız gizli uyarıyı açar. Görsel: plan bekleniyorken, eklenirken ya da seçim kilitliyken karşılaştırılmaz.
//     Taslağın görsel seçimi ve anahtar sözcüğü medya kaydında (blog.gi, blog.kw); yenilemede form taslağa eşlenir (uyarı yanlış çıkmaz).
// B3  Adım şeridi "Oku ve düzenle · SEO · Yayınla" (A4-4): sonuç başlığının altında, kâğıdın üstünde; aynı sayfa çapaları (#bl-okur, #bl-seo,
//     #bl-yayin); tıklayınca bölüm yapışkan özetin altına kaydırılır, odak bölüme geçer; Yayınla kartı yoksa adım gizli. Amber yok (O1).
// C   CSS (studyo-blog.css): kurallar .bl-sayfa altında; .bo-* yok; !important yok; dar ekranda çipler sarar; basılı sayfada şerit yok.
// İnceleme (27.12): #1 861–1100 konu kaybolmaz (≥769 bilgi sarar, konu en az ~24ch); #2 görsel gelmeyen taslakta Görselsiz uyarı açmaz;
//     #3 ≤479 çipler tek satır, anahtar sözcük çipi yalnız ekran okuyucuda; #4 anahtar sözcük çipi sözcük sınırında kısalır (kwKisa).
// ?v  studyo-blog.js f36 (TR + EN), studyo-blog.css f44 (Blog + Otomatik blog TR + EN); eski sürüm yok. Kabuk f62 aynen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const K = oku("assets/studyo-kabuk.js"), BJ = oku("assets/studyo-blog.js"), SB = oku("assets/studyo-blog.css"), YJ = oku("assets/studyo-blog-yayin.js");
const TR = oku("blog.html"), EN = oku("en/blog.html");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}
const FN = ["function secili(", "function radyo(", "function secenekAd(", "function kwKisa(", "function gorselHal(", "function brifCip(", "function blogDegisti(", "function degistiPlanla(", "function formEsle("]
  .map((b) => kes(BJ, b)).join("\n");

/* ---- sahte form: radyolar + etiketler (blog.html'deki adlarla) ---- */
const AD = {
  tr: { length: { short: ["Kısa", "450–600"], medium: ["Orta", "800–1050"], long: ["Uzun", "1250–1600"] }, gorsel: { yok: ["Görselsiz", "yalnız metin", 1], stok: ["Görselli", "kapak + bölümler · Pexels", 1] },
    tone: { samimi: ["Samimi"], profesyonel: ["Profesyonel"], ogretici: ["Öğretici"], cesur: ["Cesur"] }, sector: { Genel: ["Genel"], "Yazılım": ["Yazılım"] } },
  en: { length: { short: ["Short", "450–600"], medium: ["Medium", "800–1,050"], long: ["Long", "1,250–1,600"] }, gorsel: { yok: ["No images", "text only", 1], stok: ["With images", "cover + sections · Pexels", 1] },
    tone: { samimi: ["Friendly"], profesyonel: ["Professional"], ogretici: ["Educational"], cesur: ["Bold"] }, sector: { Genel: ["General"], "Yazılım": ["Software"] } },
};
function ortam({ en = false, secim = {}, st = {}, g = {}, ist = false, yerSay = 0, anahtar = "", fs = {}, kilit = {} } = {}) {
  const dil = en ? "en" : "tr", girdi = [], etiket = {}, el = {};
  for (const [ad, l] of Object.entries(AD[dil])) for (const [v, [a, alt, gor]] of Object.entries(l)) {
    const id = ad + "-" + v, k = kilit[ad + ":" + v];
    // radyo grubu: birini seçmek öbürünü bırakır (tarayıcıdaki gibi)
    girdi.push({ name: ad, value: v, id, _c: (secim[ad] ?? { length: "medium", gorsel: "yok", tone: "samimi", sector: "Genel" }[ad]) === v, disabled: k === "disabled", attrs: k === "aria" ? { "aria-disabled": "true" } : {}, getAttribute(x) { return x in this.attrs ? this.attrs[x] : null; },
      get checked() { return this._c; }, set checked(x) { if (x) girdi.forEach((o) => { if (o.name === this.name) o._c = false; }); this._c = !!x; } });
    etiket[id] = { firstChild: gor ? { nodeType: 1, textContent: "" } : { nodeType: 3, textContent: a }, _ad: gor ? { textContent: a } : null, _alt: alt ? { textContent: alt } : null };
  }
  const fsEl = { attrs: { "data-durum": fs.durum || "acik", ...(fs.busy ? { "aria-busy": "true" } : {}) }, getAttribute(x) { return x in this.attrs ? this.attrs[x] : null; } };
  const degisti = { hidden: true }, anahtarEl = { value: anahtar }, formEl = { olay: [], dispatchEvent(e) { this.olay.push(e.type); return true; } };
  Object.assign(el, { "#anahtar": anahtarEl, "#gorsel-secim": fsEl, "#brif-degisti": degisti, "#form": formEl });
  const d = {
    querySelector(s) { let m; if ((m = /^#form input\[name="(\w+)"\]:checked$/.exec(s))) return girdi.find((i) => i.name === m[1] && i.checked) || null;
      if ((m = /^label\[for="(.+)"\]$/.exec(s))) return etiket[m[1]] || null; return null; },
    querySelectorAll(s) { const m = /^#form input\[name="(\w+)"\]$/.exec(s); return m ? girdi.filter((i) => i.name === m[1]) : []; },
  };
  const $ = (s, k) => { if (k) return s === ".st-gorsel-ad" ? k._ad : s === "small" ? k._alt : null; return el[s] || null; };
  const mg = [];
  const ctx = {
    d, $, T: (tr, e) => (en ? e : tr), st: { md: "x", kw: "", kwVar: false, gi: "", ...st }, g: { ist: false, ...g }, istGorsel: ist, gSay: () => yerSay,
    kwSade: (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim(), GI_RE: /^(stok|yok)$/, KW_CIP: 24, degP: false, Event: class { constructor(t) { this.type = t; } },
    S: { D: { view: "sonuc", son: null } }, queueMicrotask: (f) => mg.push(f), Promise,
  };
  ctx.TON0 = "samimi"; /* tas2-blog: formun varsayılan tonu; ton yalnız ondan farklıysa yazılır */
  vm.createContext(ctx);
  vm.runInContext(FN, ctx);
  ctx.mg = mg; ctx.el = el; ctx.girdi = girdi;
  ctx.mikro = () => { while (mg.length) mg.shift()(); };
  return ctx;
}
const Q = { topic: "B2B SaaS rehberi", length: "medium", tone: "profesyonel", sector: "Genel" };

/* ---------- B1: çipler ---------- */
test("B1 sonuç (TR): uzunluk kelime aralığıyla, görsel, ton, anahtar sözcük; ekran okuyucu adı ve değeri birlikte duyar", () => {
  const c = ortam({ st: { kwVar: true, kw: "müşteri kaybı", gi: "yok" } });
  assert.deepEqual(JSON.parse(JSON.stringify(c.brifCip(Q, false))), [
    ["Uzunluk", ["800–1050 kelime", "Orta, 800–1050 kelime"]], ["Görsel", "Görselsiz"], ["Ton", ["Profesyonel ton", "Profesyonel"]], ["Anahtar sözcük", ["“müşteri kaybı”", "müşteri kaybı"]]]);
});
test("B1 tas2-blog: varsayılan ton (samimi) çip olmaz, seçilen başka ton olur; kaynakta aynı sabit", () => {
  assert.ok(BJ.includes("TON0='samimi'"));
  for (const en of [false, true]) {
    const ton = (tone) => JSON.parse(JSON.stringify(ortam({ en }).brifCip({ ...Q, tone }, false))).filter((x) => x[0] === (en ? "Tone" : "Ton")).length;
    assert.deepEqual(["samimi", "profesyonel", "ogretici", "cesur"].map(ton), [0, 1, 1, 1]);
  }
  for (const [h, tonlu] of [[TR, "sector,tone"], [EN, "sector,tone"]]) assert.ok(!h.includes('data-ozet="' + tonlu + '"'), "ayar özetinde de ton baştan yazılmaz");
});

test("B1 EN: adlar EN formdan (Medium, 800–1,050 words; No images; Professional tone; Keyword)", () => {
  const c = ortam({ en: true, st: { kwVar: true, kw: "customer churn" } });
  assert.deepEqual(JSON.parse(JSON.stringify(c.brifCip(Q, false))), [
    ["Length", ["800–1,050 words", "Medium, 800–1,050 words"]], ["Images", "No images"], ["Tone", ["Professional tone", "Professional"]], ["Keyword", ["“customer churn”", "customer churn"]]]);
});
test("B1 yüklenirken isteğin değerleri: görsel o an istenen (istGorsel), anahtar sözcük istekten; uyarı kontrolü planlanmaz", () => {
  const c = ortam({ ist: true, st: { md: "", kwVar: false } });
  const l = JSON.parse(JSON.stringify(c.brifCip({ ...Q, length: "long", tone: "cesur", keyword: "  e-posta   bülteni " }, true)));
  assert.deepEqual(l, [["Uzunluk", ["1250–1600 kelime", "Uzun, 1250–1600 kelime"]], ["Görsel", "Görselli"], ["Ton", ["Cesur ton", "Cesur"]], ["Anahtar sözcük", ["“e-posta bülteni”", "e-posta bülteni"]]]);
  assert.equal(c.mg.length, 0, "yükleme sürerken uyarı kontrolü yok (kabuk da yüklemede uyarmaz)");
  const c2 = ortam({ ist: false });
  assert.deepEqual(JSON.parse(JSON.stringify(c2.brifCip({ ...Q }, true)))[1], ["Görsel", "Görselsiz"], "yazılırken Görselsiz'e dönülünce çip de döner (byux12a)");
});
test("B1 sonuçta görsel çipi ekrandaki taslağı anlatır: yerleşmiş ya da aranan görsel varsa Görselli; bilinmeyen değerler çip olmaz (O12)", () => {
  assert.equal(ortam({ yerSay: 3 }).brifCip(Q, false)[1][1], "Görselli");
  assert.equal(ortam({ g: { ist: true } }).brifCip(Q, false)[1][1], "Görselli");
  assert.equal(ortam({ secim: { gorsel: "stok" } }).brifCip(Q, false)[1][1], "Görselsiz", "formdaki seçim değil, taslak");
  // uzunluk/ton yok (eski Geçmiş kaydı), anahtar sözcük bilinmiyor → yalnız görsel
  assert.deepEqual(JSON.parse(JSON.stringify(ortam({ st: { kwVar: false, kw: "eski" } }).brifCip({ topic: "x" }, false))), [["Görsel", "Görselsiz"]]);
  // formda eşi olmayan ton ya da uzunluk atlanır; anahtar sözcüksüz üretilen taslakta çip yok
  assert.deepEqual(JSON.parse(JSON.stringify(ortam({ st: { kwVar: true, kw: "" } }).brifCip({ length: "x", tone: "bilinmez" }, false))), [["Görsel", "Görselsiz"]]);
  // taslak yokken (sonuç temizlendi) görsel çipi de yok
  assert.deepEqual(JSON.parse(JSON.stringify(ortam({ st: { md: "" } }).brifCip({}, false))), []);
});
test("B1 uzun anahtar sözcük çipte 24 karakterde kısalır (…); ekran okuyucu tamamını duyar", () => {
  const kw = "küçük işletmeler için e-posta pazarlaması rehberi";
  const c = ortam({ st: { kwVar: true, kw } });
  const k = c.brifCip(Q, false)[3][1];
  assert.equal(k[1], kw);
  assert.ok(k[0].startsWith("“") && k[0].endsWith("…”"));
  assert.ok(Array.from(k[0]).length <= 26, k[0]);
  assert.equal(k[0], "“küçük işletmeler için…”", "inceleme #4: sözcük ortasından kesilmez");
});
test("B1 inceleme #4 kwKisa: sözcük sınırında kısalır; sınır yarıdan gerideyse ya da boşluk yoksa 23 karakterde; kısa sözcük aynen", () => {
  const c = ortam();
  assert.equal(c.kwKisa("müşteri kaybı"), "müşteri kaybı");
  assert.equal(c.kwKisa("abcdefghijklmnopqrstuvwx"), "abcdefghijklmnopqrstuvwx", "24 karakter sığar");
  assert.equal(c.kwKisa("abcdefghijklmnopqrstuvwxyz0123"), "abcdefghijklmnopqrstuvw…");
  assert.equal(c.kwKisa("ab cdefghijklmnopqrstuvwxyz"), "ab cdefghijklmnopqrstuv…", "boşluk çok gerideyse olduğu yerde");
  assert.equal(c.kwKisa("b2b satış, e-posta otomasyonu"), "b2b satış, e-posta…", "sondaki virgül ve boşluk atılır");
});
test("B1 kabuk bağlantısı: cfg.brifCip veriliyor; kabuk çipleri (dizi değerde [görünen, ekran okuyucu]) çizer ve Blog'a kendi çipini koymaz", () => {
  assert.ok(BJ.includes("  brifCip:brifCip,"));
  const k = kes(K, "function brifYaz0(");
  assert.ok(k.includes("cfg&&typeof cfg.brifCip==='function'?brifCipAl(q,yuk):VB?[]:"), "kabuk aynen (byux12a kancası)");
  assert.ok(k.includes("if(Array.isArray(c[1])){li.appendChild(el('span','sr',c[0]+': '+c[1][1]))"));
});

/* ---------- B2: Ayarları değiştirdin ---------- */
test("B2 ton: taslağın tonundan farklı ton seçilince uyarı açılır; aynı tona dönünce açmaz", () => {
  const c = ortam({ secim: { tone: "cesur" }, st: { gi: "yok", kwVar: true, kw: "" } });
  assert.equal(c.blogDegisti(Q), true);
  assert.equal(ortam({ secim: { tone: "profesyonel" }, st: { gi: "yok", kwVar: true } }).blogDegisti(Q), false);
  assert.equal(ortam({ secim: { tone: "cesur" } }).blogDegisti({ topic: "x" }), false, "taslağın tonu bilinmiyorsa karşılaştırılmaz");
});
test("B2 anahtar sözcük: alan taslağınkinden farklıysa (boşaltma dahil) uyarı; bilinmiyorsa (eski kayıt) karşılaştırılmaz", () => {
  const st = { kwVar: true, kw: "müşteri kaybı", gi: "yok" };
  assert.equal(ortam({ secim: { tone: "profesyonel" }, st, anahtar: "müşteri kayıp oranı" }).blogDegisti(Q), true);
  assert.equal(ortam({ secim: { tone: "profesyonel" }, st, anahtar: " müşteri  kaybı " }).blogDegisti(Q), false, "aynı sözcük (boşluklar sadeleşir)");
  assert.equal(ortam({ secim: { tone: "profesyonel" }, st, anahtar: "" }).blogDegisti(Q), true, "silmek de değişiklik");
  assert.equal(ortam({ secim: { tone: "profesyonel" }, st: { ...st, kwVar: false }, anahtar: "başka" }).blogDegisti(Q), false);
});
test("B2 görsel: taslağın seçiminden farklıysa uyarı; plan bekleniyorken, eklenirken ya da taslağın seçimi kilitliyken (deneme bitti) yok", () => {
  const b = { secim: { tone: "profesyonel" } };
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "stok" }, st: { gi: "yok" } }).blogDegisti(Q), true);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "yok" }, st: { gi: "stok" }, yerSay: 2 }).blogDegisti(Q), true);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "yok" }, st: { gi: "stok" }, g: { ist: true } }).blogDegisti(Q), true, "görsel aranıyor");
  // inceleme #2: Görselli istendi ama görsel gelmedi (stok boş, kilit): taslak zaten görselsiz, Görselsiz seçmek yeniden üretim istemez
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "yok" }, st: { gi: "stok" } }).blogDegisti(Q), false);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "stok" }, st: { gi: "stok" } }).blogDegisti(Q), false);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "stok" }, st: { gi: "" } }).blogDegisti(Q), false, "bilinmeyen seçim karşılaştırılmaz");
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "stok" }, st: { gi: "yok" }, fs: { durum: "bekle" } }).blogDegisti(Q), false);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "stok" }, st: { gi: "yok" }, fs: { busy: true } }).blogDegisti(Q), false);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "yok" }, st: { gi: "stok" }, kilit: { "gorsel:stok": "disabled" } }).blogDegisti(Q), false);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "yok" }, st: { gi: "stok" }, kilit: { "gorsel:stok": "aria" } }).blogDegisti(Q), false);
  assert.equal(ortam({ ...b, secim: { ...b.secim, gorsel: "stok" }, st: { gi: "yok", md: "" } }).blogDegisti(Q), false, "taslak yoksa uyarı yok");
});
test("B2 mikro görev: kabuğun gizlediği uyarıyı açar, açık uyarıyı kapatmaz; yüklemede ve taslak yokken dokunmaz; tek görevde bir kez", () => {
  const c = ortam({ secim: { tone: "cesur" }, st: { gi: "yok" } });
  c.S.D.son = { q: Q };
  c.brifCip(Q, false); c.brifCip(Q, false);
  assert.equal(c.mg.length, 1, "aynı görevde tek kontrol");
  assert.equal(c.el["#brif-degisti"].hidden, true, "çipler istenirken uyarı henüz yazılmadı (kabuk sonra yazar)");
  c.mikro();
  assert.equal(c.el["#brif-degisti"].hidden, false);
  const c2 = ortam({ secim: { tone: "profesyonel" }, st: { gi: "yok" } });
  c2.S.D.son = { q: { ...Q, topic: "farklı" } }; c2.el["#brif-degisti"].hidden = false; // kabuk konu farkı için açtı
  c2.brifCip(Q, false); c2.mikro();
  assert.equal(c2.el["#brif-degisti"].hidden, false, "kabuğun kararı geri alınmaz");
  const c3 = ortam({ secim: { tone: "cesur" } });
  c3.S.D.son = { q: Q }; c3.S.D.view = "yuk";
  c3.brifCip(Q, false); c3.mikro();
  assert.equal(c3.el["#brif-degisti"].hidden, true, "yükleme sürerken uyarı yok");
});
test("B2 kabuk sırası (kabuk dosyası değişmez): brifYaz0 çipleri uyarıdan önce ister; uyarıyı yalnız brifYaz0 yazar", () => {
  const k = kes(K, "function brifYaz0(");
  assert.ok(k.indexOf("brifCipAl(q,yuk)") > 0 && k.indexOf("brifCipAl(q,yuk)") < k.indexOf("$('#brif-degisti')"));
  assert.equal((K.match(/\$\('#brif-degisti'\)/g) || []).length, 1, "uyarıyı yalnız brifYaz0 yazar");
  assert.equal((K.match(/dg\.hidden=/g) || []).length, 2, "kur (gizli başlar) + brifYaz0");
  assert.ok(k.includes("if(dg)dg.hidden=!(q&&!yuk&&("), "kabuk: yükleme sürerken uyarı yok");
  assert.ok(K.includes("hakYaz:hakYaz,brif:brifYaz,brifYaz:brifYaz,"), "sayfa S.brif ile özeti yeniler");
});
test("B2 anahtar sözcük yazılırken ve görsel seçimi/görseller değişince özet yenilenir (S.brif)", () => {
  assert.ok(BJ.includes("ka.addEventListener('input',brifTazele);"));
  /* byux13: Geçmiş'e giden kopya sonAl({sunucu:true}) (yerel kaydın gövde işareti gd sunucuya gitmez) */
  assert.ok(BJ.includes("function kaydet(){S.sonGuncelle();if(st.id!=null)S.medyaKaydet(st.id,sonAl({sunucu:true}));brifTazele()}"));
  assert.ok(BJ.includes("istGorsel=true;bekleyenGorselsiz(true);brifTazele()}"));
  assert.ok(BJ.includes("istGorsel=false;bekleyenGorselsiz();brifTazele();"));
  assert.ok(kes(BJ, "function brifTazele(").includes("if(typeof S.brif==='function')try{S.brif()}catch(e){}"));
});
test("B2 taslağın görsel seçimi ve anahtar sözcüğü: yeni üretimde istekten, kayıtta blog.gi/blog.kw; görsel araması durdurulunca Görselsiz; temizlikte sıfır", () => {
  assert.ok(BJ.includes("st.kwVar=!(o&&o.geri);st.gi=o&&o.geri?'':istGorsel?'stok':'yok';"));
  assert.ok(BJ.includes("if(st.gi)bl.gi=st.gi;"), "medya kaydı (sunucu medya anahtarı serbest; boyut sınırı aynı)");
  assert.ok(BJ.includes("if(kw!=null&&st.md){st.kw=kw;st.kwVar=true;"));
  assert.ok(BJ.includes("if(st.md)st.gi=b&&typeof b==='object'&&GI_RE.test(b.gi)?b.gi:b&&typeof b==='object'&&(b.harcandi||b.ist)?'stok':devamGorsel?'stok':st.gi;"));
  assert.ok(BJ.includes("g.ist=false;if(!gSay())st.gi='yok';S.mesgulAyar('gorsel',false);kaydet();"));
  assert.ok(BJ.includes("st.kw='';st.kwVar=false;st.gi='';st.surum++;"));
  // sonVer'de gi, devamGorsel sıfırlanmadan önce okunur
  const sv = kes(BJ, "function sonVer(");
  assert.ok(sv.indexOf("GI_RE.test(b.gi)") < sv.indexOf("devamGorsel=false"));
});
test("B2 yenilemede form taslağa eşlenir (uzunluk, sektör, ton; kilitli/eşsiz atlanır; tek change olayı); görsel tercihi eşlenmez", () => {
  const c = ortam({ secim: { tone: "samimi", length: "short" }, kilit: { "sector:Yazılım": "aria" } });
  c.formEsle({ length: "medium", tone: "profesyonel", sector: "Yazılım", gorsel: "stok" });
  const sec = (a) => c.girdi.find((i) => i.name === a && i.checked).value;
  assert.equal(sec("length"), "medium"); assert.equal(sec("tone"), "profesyonel"); assert.equal(sec("sector"), "Genel"); assert.equal(sec("gorsel"), "yok");
  assert.deepEqual(c.el["#form"].olay, ["change"]);
  const c2 = ortam({ secim: { tone: "profesyonel" } });
  c2.formEsle({ length: "medium", tone: "profesyonel" });
  assert.deepEqual(c2.el["#form"].olay, [], "değişiklik yoksa olay yok");
  assert.ok(kes(BJ, "function sonVer(").includes("if(st.md)formEsle(S.D&&S.D.son&&S.D.son.q);"));
});

/* ---------- B3: adım şeridi ---------- */
const ADIM = { tr: ["Taslak adımları", "Oku ve düzenle", "SEO", "Yayınla"], en: ["Draft steps", "Read &amp; edit", "SEO", "Publish"] };
test("B3 HTML (TR + EN): sonuç başlığının altında, SEO ve Yayınla'nın üstünde (tas2-blog: kâğıdın yanındaki panelde); üç çapa, numaralar ekran okuyucudan gizli, hayalet bağlantı (amber yok)", () => {
  for (const [h, dil] of [[TR, "tr"], [EN, "en"]]) {
    const [ad, a1, a2, a3] = ADIM[dil];
    const nav = `<nav class="bl-adim" id="bl-adim" aria-label="${ad}"><ol class="bl-adim-liste">`
      + `<li><a class="btn btn-hafif btn-kucuk bl-adim-a" href="#bl-okur" data-adim="okur"><span class="bl-adim-no" aria-hidden="true">1</span><span>${a1}</span></a></li>`
      + `<li><a class="btn btn-hafif btn-kucuk bl-adim-a" href="#bl-seo" data-adim="seo"><span class="bl-adim-no" aria-hidden="true">2</span><span>${a2}</span></a></li>`
      + `<li><a class="btn btn-hafif btn-kucuk bl-adim-a" href="#bl-yayin" data-adim="yayin"><span class="bl-adim-no" aria-hidden="true">3</span><span>${a3}</span></a></li></ol></nav>`;
    assert.equal(h.split(nav).length, 2, dil);
    const s = h.indexOf('<div class="st-sonuc" id="d-sonuc" hidden>'), u = h.indexOf('<div class="st-sonuc-ust">', s), n = h.indexOf(nav), dz = h.indexOf('<div class="bl-duzen">', s);
    const kg = h.indexOf('id="bl-kagit"', s), se = h.indexOf('id="bl-seo"', s);
    assert.ok(s > 0 && s < dz && dz < kg && kg < u && u < n && n < se, "sıra: kâğıt › sonuç başı › şerit › SEO");
    assert.ok(h.includes('<article class="bl-okur" id="bl-okur" data-sabit>'));
    assert.ok(h.includes('<aside class="bl-yan" id="bl-seo" aria-labelledby="bl-snip-ad">'));
    assert.equal((h.match(/id="bl-okur"/g) || []).length, 1); assert.equal((h.match(/id="bl-seo"/g) || []).length, 1);
    assert.ok(!/btn-ana|data-ck-birincil|style=/.test(nav));
  }
  assert.ok(YJ.includes("var kart=el('section','bl-yayin');kart.id='bl-yayin';"), "Yayınla kartı #bl-yayin (yayin.js)");
  assert.ok(YJ.includes("var h=el('h3','bl-yy-baslik',T('Yayınla / Paylaş','Publish / Share'));h.id=on+'h';h.tabIndex=-1;"), "kart başlığı odaklanabilir #bl-yy-h");
});

function adimOrtam({ yayin = "var", az = false } = {}) {
  const ol = (id, ek = {}) => ({ id, attrs: {}, dinle: {}, odak: [], kay: [], hidden: false, ...ek,
    hasAttribute(k) { return k in this.attrs; }, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, focus(o) { this.odak.push(o); }, scrollIntoView(o) { this.kay.push(o); } });
  const el = { "#bl-okur": ol("bl-okur"), "#bl-seo": ol("bl-seo"), "#bl-yayin": yayin === "yok" ? null : ol("bl-yayin", { hidden: yayin === "gizli" }), "#bl-yy-h": ol("bl-yy-h", { attrs: { tabindex: "-1" } }), "#bl-adim": ol("bl-adim") };
  const li = { hidden: false }, aY = { parentNode: li, getAttribute: () => "yayin" };
  el['#bl-adim a[data-adim="yayin"]'] = aY;
  /* byux13: adimGit "okur"da seçili sekmeyi (Önizleme | Markdown) odaklar; sekme yoksa bölümün kendisi */
  const ctx = { $: (s) => (s in el ? el[s] : null), S: { azHareket: () => az }, secSekme: () => null };
  vm.createContext(ctx);
  vm.runInContext(["function adimHedef(", "function adimYaz(", "function adimGit(", "function adimKur("].map((b) => kes(BJ, b)).join("\n"), ctx);
  ctx.el = el; ctx.li = li;
  ctx.tik = (ad, ek = {}) => { let dur = false; const a = { getAttribute: () => ad }; const e = { target: { closest: () => a }, defaultPrevented: false, button: 0, ...ek, preventDefault() { dur = true; } };
    el["#bl-adim"].dinle.click.forEach((f) => f(e)); return dur; };
  return ctx;
}
test("B3 tık: bölüm başı görünür alana (yapışkan özet payı html scroll-padding'de), odak bölüme (geçici tabindex), adres değişmez", () => {
  const c = adimOrtam();
  c.adimKur();
  assert.equal(c.tik("seo"), true, "varsayılan çapa davranışı (hash) yerine kaydırma + odak");
  const s = c.el["#bl-seo"];
  assert.deepEqual(JSON.parse(JSON.stringify(s.kay)), [{ block: "start", behavior: "smooth" }]);
  assert.deepEqual(JSON.parse(JSON.stringify(s.odak)), [{ preventScroll: true }]);
  assert.equal(s.attrs.tabindex, "-1"); s.dinle.blur[0](); assert.ok(!("tabindex" in s.attrs), "odak gidince tabindex kalkar");
  assert.equal(c.tik("okur"), true); assert.equal(c.el["#bl-okur"].odak.length, 1);
  assert.equal(c.tik("yayin"), true);
  assert.equal(c.el["#bl-yayin"].kay.length, 1, "kart kaydırılır"); assert.equal(c.el["#bl-yy-h"].odak.length, 1, "odak kart başlığına");
  assert.ok(!c.el["#bl-yy-h"].dinle.blur, "başlığın kendi tabindex'i kalır");
  const az = adimOrtam({ az: true }); az.adimKur(); az.tik("seo");
  assert.equal(az.el["#bl-seo"].kay[0].behavior, "auto", "azaltılmış harekette anında");
  const m = adimOrtam(); m.adimKur();
  assert.equal(m.tik("seo", { metaKey: true }), false, "yeni sekmede açma ve öbür tuşlar tarayıcıda");
  assert.equal(m.tik("seo", { button: 1 }), false);
});
test("B3 Yayınla kartı yoksa ya da gizliyse Yayınla adımı gizli ve tık yutulmaz; kart görününce adım geri gelir (kopruYenile)", () => {
  for (const y of ["yok", "gizli"]) { const c = adimOrtam({ yayin: y }); c.adimKur(); assert.equal(c.li.hidden, true, y); assert.equal(c.tik("yayin"), false); }
  const c = adimOrtam(); c.adimKur(); assert.equal(c.li.hidden, false);
  assert.ok(BJ.includes("function kopruYenile(){if(S.blogKopru&&S.blogKopru.yenile)try{S.blogKopru.yenile()}catch(e){}adimYaz()}"));
  assert.ok(kes(BJ, "function kur(").includes("  adimKur();\n"));
  const yeni = ["function adimHedef(", "function adimYaz(", "function adimGit(", "function adimKur(", "function brifCip(", "function blogDegisti(", "function degistiPlanla(", "function formEsle(", "function secenekAd("].map((b) => kes(BJ, b)).join("");
  assert.ok(!/innerHTML|\.style\.|style=|location\.hash|history\./.test(yeni), "satır içi stil, HTML dizesi ve adres değişikliği yok");
});

/* ---------- C: CSS ---------- */
test("C studyo-blog.css: şerit ve çip kuralları .bl-sayfa altında; .bo-* ve !important yok; dar ekranda çipler sarar; basılı sayfada şerit yok", () => {
  const i = SB.indexOf("/* --- byux12b (A4-4)"), j = SB.lastIndexOf("/*", SB.indexOf("2) OTOMATİK BLOG"));
  assert.ok(i > 0 && j > i);
  const b = SB.slice(i, j);
  for (const r of b.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map((x) => x.trim()).filter((x) => x && !x.startsWith("@media")))
    { const sel = r.split("{").slice(-2)[0].trim(); if (sel) assert.ok(/\.bl-sayfa/.test(sel), sel); }
  assert.ok(!/\.bo-|!important/.test(b));
  // tas2-blog: numara rozeti ve ayraç çizgisi kalktı, adımlar düz altı çizili bağlantı; hedef boyu kuralı aynı
  assert.match(b, /\.bl-sayfa \.bl-adim-a\{min-height:var\(--kontrol\);[^}]*text-decoration:underline/);
  assert.match(oku("assets/tasarim-blog.css"), /@media \(max-width:1023px\)\{[\s\S]*\.bl-adim-a[^}]*min-height:44px/);
  assert.ok(b.includes(".bl-sayfa .bl-adim-no{display:none}"), "çizilmeyen numaranın forced-colors kenarı da yok");
  assert.ok(b.includes("@media print{.bl-sayfa .bl-adim{display:none}}"));
  assert.ok(!/accent|amber|#ffb/i.test(b.replace(/\/\*[\s\S]*?\*\//g, "")), "amber yok (O1)");
  // kompaktta z-index istisnası kalktı: kopyalama satırı artık yapışkan değil (tas2-blog), özetin üstüne binemez
  assert.ok(!/\.bl-dok\{[^}]*sticky/.test(SB.replace(/\/\*[\s\S]*?\*\//g, "")));
  assert.ok(!/li\+li::before/.test(b), "ayraç çizgisi yok (sarılan satırın başında da çizilmez)");
  assert.ok(SB.includes("  body[data-studyo=blog] .bl-sayfa .st-brif-cip{flex:1 1 100%;min-width:0}\n  body[data-studyo=blog] .bl-sayfa .st-brif-c{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}"));
  // inceleme #1: 861–1100 konu kaybolmaz (en az ~24ch, çipler alta iner); #3: ≤479 çipler tek satır, anahtar sözcük çipi yalnız ekran okuyucuda
  assert.match(SB, /@media \(min-width:769px\)\{\s*body\[data-studyo=blog\] \.bl-sayfa \.st-brif-bilgi\{flex-wrap:wrap\}\s*body\[data-studyo=blog\] \.bl-sayfa \.st-brif-konu\{flex:1 1 24ch;min-width:min\(16ch,100%\)\}/);
  assert.ok(SB.includes("@media (min-width:861px){body[data-studyo=blog] .bl-sayfa .st-brif-cip{flex:0 1 auto;min-width:0}}"));
  assert.match(SB, /@media \(max-width:479px\)\{\s*body\[data-studyo=blog\] \.bl-sayfa \.st-brif-cip\{flex-wrap:nowrap;overflow:hidden\}/);
  assert.match(SB, /@media \(max-width:479px\)\{[^@]*\.st-brif-c\{flex:none\}[^@]*\.st-brif-c:nth-child\(n\+4\)\{position:absolute;width:1px;height:1px;/);
  // kurallar 769 nowrap kuralından SONRA (aynı özgüllük, sonra gelen kazanır)
  assert.ok(SB.indexOf("@media (min-width:861px){body[data-studyo=blog] .bl-sayfa .st-brif-cip") > SB.indexOf("body[data-studyo=blog] .bl-sayfa .st-brif-bilgi{flex:1 1 auto;flex-wrap:nowrap}"));
});

/* ---------- ?v ---------- */
function htmlGez(dir, l = []) { for (const f of readdirSync(dir)) { const p = new URL(f, dir); if (statSync(p).isDirectory()) { if (!/^(assets|kit|fonts|img)$/.test(f)) htmlGez(new URL(f + "/", dir), l); } else if (f.endsWith(".html")) l.push([p.pathname, readFileSync(p, "utf8")]); } return l; }
test("?v: studyo-blog.js f38 (Blog TR + EN), studyo-blog.css f49 (Blog + Otomatik blog TR + EN); eski sürüm yok; kabuk f62 aynen", () => {
  const H = htmlGez(SITE);
  const say = (re) => H.filter(([, h]) => re.test(h)).length;
  assert.equal(say(/\/assets\/studyo-blog\.js\?v=f44"/), 2);
  assert.equal(say(/\/assets\/studyo-blog\.js\?v=(?!f44")/), 0);
  assert.equal(say(/\/assets\/studyo-blog\.css\?v=f57"/), 4);
  assert.equal(say(/\/assets\/studyo-blog\.css\?v=(?!f57")/), 0);
  assert.equal(say(/\/assets\/studyo-kabuk\.js\?v=f82"/), 20);
  for (const h of [TR, EN]) { assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f44" defer></script>')); assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f57">')); }
});
