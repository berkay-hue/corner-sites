// node --test src/smc-hesap-hsux4.test.mjs — hsux4: menülü hesap sayfalarında (Kurulum, Ayarlar, Bağlantılar; TR + EN) yükleniyor, yalnız istemci.
// 1) İskelet (HI-4, UX-1, OZ-16, H-2; Ç7): ana bölüm HTML'de görünür; tek gizli role=status "Yükleniyor…" (#hs-durum), main aria-busy kalır
//    (ekran() kaldırır, perde onu bekler). Kurulum: paneller fieldset disabled + aria-busy, Devam meşgul; /app/voice gelince sesDoldur + kurulumCiz,
//    sonra kilit açılır. Bağlantılar: #baglar aria-busy + LinkedIn/Instagram iki iskelet kart (bagCiz kaldırır). Ayarlar: Ad/E-posta satır
//    iskeleti; kullanıcıya bağlı bölümler (Hesap, AI etiketi, Oturum, Verilerin, Hesabı sil) aria-busy + inert, oturumKur açar.
// 2) Paralel istek (HI-3): korumaliBasla jeton varken sayfa isteğini /auth/me ile aynı anda başlatır (onBasla); oturum yoksa söz atılır.
//    Bağlantılar: bilet varsa finish → connections (finish bir kez; ağ hatasında yeniden), yoksa yalnız connections.
// 3) Yerinde Yeniden dene (HI-7): kurulum C.tekrar(kurulumYukle), bağlantılar TEKRAR=baglarYukle; düğme yanıt gelene dek meşgul (son).
// 4) Menülü "kapalı" metni (OZ-14 ilk yarı, VE-2): "Bu bölüm şu an kapalı. Açıldığında bu sayfa çalışacak." + ikincil "Yeniden dene" (kapali-tekrar,
//    btn-cizgi; hataTekrarKur'un gbux6 bağı); "Stüdyo’yu aç" gbux K1 kararına kadar kalır.
// 5) Asılı API'de ≤ 13 sn (hsux3 sonraki iş): yokla /auth/me 4 sn'de yanıt vermezse kökü arkada yoklar; 8 sn'de sonuç hazır (önce 8 + 4).
// 6) Ayarlar AI etiketi: modül /auth/me'den önce kurulduysa kullanıcı gelince tercih yeniden çizilir (hesap-ayar.js aiGoster; önce "Henüz seçilmedi" kalıyordu).
// 7) İnceleme düzeltmeleri: 320–390 px CLS (Profil satırları dar ekranda yığılır, Bağlantılar iskeleti plan satırı/dokunmatik düğme/dar kap
//    satır sayısıyla eş, ton çipleri kalın genişliği data-genis ile baştan ayırır), kilitli Kurulum alanları soluk, zorunlu renklerde AI etiketi yeri.
// ?v: smc-hesap.js f103 (33 HTML; hsux7 artırdı), smc-hesap.css f72 (12 HTML); MV hesap-kurulum f7, hesap-ayar f14 (hsux7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JK = oku("assets/hesap-kurulum.js"), SH = oku("assets/smc-hesap.css");
function dilim(src, bas, son) { const i = src.indexOf(bas); assert.ok(i >= 0, bas); const j = src.indexOf(son, i); assert.ok(j > i, son); return src.slice(i, j + son.length); }
// ana bölüm iç içe section taşır: sonraki ekran bölümüne dek; öbürleri ilk </section>'a dek
const bolum = (x, ad) => (ad === "ana" ? dilim(x, '<section data-ekran="ana"', '<section data-ekran="kapali"') : dilim(x, `<section data-ekran="${ad}"`, "</section>"));

const SAYFA = {
  kurulum: [["hesap/kurulum.html", "tr"], ["en/hesap/setup.html", "en"]],
  baglantilar: [["hesap/baglantilar.html", "tr"], ["en/hesap/connections.html", "en"]],
  ayarlar: [["hesap/ayarlar.html", "tr"], ["en/hesap/settings.html", "en"]],
};
const H1 = { kurulum: "h-kurulum", baglantilar: "h-bag", ayarlar: "h-ayarlar" };
const YUK = { tr: "Yükleniyor…", en: "Loading…" };

/* ================= 1) HTML: ilk karede iskelet ================= */
test("1a) altı sayfa: ana bölüm görünür, main aria-busy kalır, tek gizli 'Yükleniyor…' (TR/EN); öbür ekranlar gizli", () => {
  for (const [ad, l] of Object.entries(SAYFA)) for (const [p, dil] of l) {
    const x = oku(p);
    assert.ok(x.includes(`<main class="st-icerik" id="icerik" tabindex="-1" aria-busy="true" aria-labelledby="${H1[ad]}">`), p + ": main meşgul (perde ve ekran() sözleşmesi)");
    assert.ok(x.includes(`<section data-ekran="ana" aria-labelledby="${H1[ad]}">`), p + ": ana görünür");
    for (const e of ["kapali", "yakinda", "hata"]) assert.match(x, new RegExp(`<section data-ekran="${e}" aria-labelledby="h-${e}" hidden>`), p + ": " + e);
    const a = bolum(x, "ana");
    assert.equal((a.match(/role="status"/g) || []).filter(Boolean).length >= 1, true);
    assert.equal((x.match(/id="hs-durum"/g) || []).length, 1, p);
    assert.ok(a.includes(`<p class="ck-gizli" id="hs-durum" role="status">${YUK[dil]}</p>`), p + ": gizli durum ana bölümde");
    assert.ok(!/style=/.test(a), p + ": satır içi stil yok");
  }
});

test("1b) Kurulum: üç panel fieldset disabled + aria-busy (ad h2'den), Devam meşgul, Geri adım 1'de gizli; başlık, giriş ve adım listesi hemen", () => {
  for (const [p] of SAYFA.kurulum) {
    const a = bolum(oku(p), "ana");
    for (const n of [1, 2, 3]) assert.ok(a.includes(`<fieldset class="form" data-panel="${n}" aria-labelledby="h-panel-${n}" disabled aria-busy="true"${n > 1 ? " hidden" : ""}>`), p + ": panel " + n);
    assert.equal((a.match(/<div class="form" data-panel=/g) || []).length, 0, p + ": eski div panel yok");
    // panel fieldset'leri kapanır (ton seçimi fieldset'i dahil 4)
    assert.equal((a.match(/<fieldset\b/g) || []).length, (a.match(/<\/fieldset>/g) || []).length, p);
    assert.ok(a.includes('<button type="submit" class="btn btn-ana" id="k-devam" data-birincil aria-busy="true" aria-disabled="true">'), p + ": Devam meşgul");
    assert.match(a, /<button type="button" class="btn btn-cizgi" id="k-geri" hidden>/, p);
    // hsux9 (UX-10): adım rozeti kalktı, adım listesi tek gösterge
    assert.ok(!a.includes('id="k-adim"'), p + ": adım rozeti yok");
    assert.ok(a.includes('<li data-adim="1" aria-current="step">'), p + ": adım 1 ilk karede güncel (kalın yazı sonradan kaydırmaz)");
    assert.match(a, /<h1 id="h-kurulum" tabindex="-1">/); assert.match(a, /<ol class="adimlar"/); assert.match(a, /class="giris-p"/);
    // Kurulumu sonra tamamla bağlantısı kilitli değil (yükleme beklenmeden çıkılabilir)
    assert.ok(a.indexOf('id="k-atla"') > a.lastIndexOf("</fieldset>"), p);
  }
});

test("1c) Bağlantılar: #baglar aria-busy + üç iskelet kart (gerçek kart kalıbında, aria-hidden); izinler açılırı hemen görünür", () => {
  const G = "        ", ISK = (ek, uzun) => `${G}<div class="sheet bag-kart bag-iskelet${uzun ? " bag-iskelet-uzun" : ""}" aria-hidden="true">\n${G}  <div class="bag-bas"><span class="bag-simge"></span><span class="ck-iskelet ck-iskelet--metin bag-iskelet-ad"></span></div>\n` +
    `${G}  <span class="ck-iskelet ck-iskelet--metin ck-iskelet--w80 bag-iskelet-neden"></span>\n${G}  <span class="ck-iskelet ck-iskelet--metin ck-iskelet--w40 bag-iskelet-plan"></span>\n` +
    `${ek ? "" : `${G}  <div class="eylemler"><span class="ck-iskelet bag-iskelet-dugme"></span></div>\n`}${ek ? `${G}  ${ek}\n` : ""}${G}</div>\n`;
  for (const [p] of SAYFA.baglantilar) {
    const a = bolum(oku(p), "ana");
    // inceleme B9: iskelet kartlar okunur satırlarda; ikinci (Instagram) kart inceleme açıklamasının yerini ayırır
    // hsux6 (UX-22): "Yakında" kartında düğme yok ve kart en sonda — iki bağlanabilir kart (LinkedIn, YouTube) + düğmesiz Yakında (Instagram)
    assert.ok(a.includes(`<div class="baglar" id="baglar" aria-busy="true">\n${ISK("")}${ISK("", true)}${ISK('<span class="ck-iskelet ck-iskelet--w80 bag-iskelet-acik"></span>')}      </div>`), p);
    assert.match(a, /<details class="acilir izinler">/, p);
    assert.match(a, /<h1 id="h-bag" tabindex="-1">/, p);
  }
});

test("1d) Ayarlar: Ad/E-posta satır iskeleti; Hesap, AI etiketi, Oturum, Verilerin, Hesabı sil aria-busy + inert + data-hs-bekle; sekme şeridi ve Plan iskeleti değişmez", () => {
  for (const [p] of SAYFA.ayarlar) {
    const a = bolum(oku(p), "ana");
    assert.ok(a.includes('<dd id="a-ad"><span class="ck-iskelet ck-iskelet--metin ck-iskelet--w40"></span></dd>'), p);
    assert.ok(a.includes('<dd id="a-eposta"><span class="ck-iskelet ck-iskelet--metin ck-iskelet--w60"></span></dd>'), p);
    for (const h of ["h-ay-hesap", "h-ay-ai", "h-ay-oturum", "h-ay-veri"]) assert.ok(a.includes(`<section class="sheet" aria-labelledby="${h}" aria-busy="true" inert data-hs-bekle>`), p + ": " + h);
    // inceleme B2: oturum bilinmeden çıkış / indirme / silme olmaz (önce iskelette tıklanıp kapalı ekranın üstünde diyalog açık kalıyordu)
    assert.ok(a.includes('<section class="sheet sheet-hata" aria-labelledby="sil" aria-busy="true" inert data-hs-bekle>'), p + ": Hesabı sil");
    assert.equal((a.match(/data-hs-bekle/g) || []).length, 5, p + ": kullanıcıya bağlı beş bölüm");
    assert.ok(!/aria-labelledby="h-ay-(plan|tema|yogunluk)"[^>]*data-hs-bekle/.test(a), p + ": Plan ve Görünüm bekletilmez");
    assert.ok(a.includes('<div class="ay-kota" id="ay-kota" aria-busy="true">'), p + ": Plan iskeleti (artık görünür)");
    assert.match(a, /role="tablist"/, p);
  }
});

test("1e) kapalı ekranı: yeni paragraf (TR/EN), ikincil 'Yeniden dene' (kapali-tekrar, btn-cizgi); 'Stüdyo’yu aç' ve başlık aynı; hata ekranı değişmez", () => {
  const M = { tr: ["Bu bölüm şu an kapalı. Açıldığında bu sayfa çalışacak.", '<a class="btn btn-ana" href="/">Stüdyo’yu aç</a>', "Yeniden dene", "Şu an ulaşılamıyor. Biraz sonra yeniden dene."],
    en: ["This section is closed right now. This page will work once it opens.", '<a class="btn btn-ana" href="/en/">Open Studio</a>', "Try again", "Unavailable right now. Please try again shortly."] };
  for (const l of Object.values(SAYFA)) for (const [p, dil] of l) {
    const x = oku(p), k = bolum(x, "kapali"), [m, ac, tk, bas] = M[dil];
    assert.ok(k.includes(`<h2 id="h-kapali" tabindex="-1">${bas}</h2>`), p);
    assert.ok(k.includes(`<p>${m}</p>`), p);
    assert.ok(k.includes(`${ac}\n        <button type="button" class="btn btn-cizgi" id="kapali-tekrar">${tk}</button>`), p);
    assert.ok(!/Giriş, kayıt ve bağlantılar|Sign-in, registration and connections/.test(k), p + ": eski cümle yok");
    assert.equal((x.match(/id="kapali-tekrar"/g) || []).length, 1, p);
    assert.match(bolum(x, "hata"), /<button type="button" class="btn btn-ana" id="hata-tekrar">/, p);
  }
  // kapalı Yeniden dene gbux6 bağıyla (hataTekrarKur) çalışır: sayfa yeniden yüklenir
  assert.ok(dilim(J, "function hataTekrarKur(){", "location.reload()})}}").includes("var k=$('#kapali-tekrar');"));
});

/* ================= 1) J: ekran(), oturumKur, bagCiz ================= */
class E {
  constructor(ad) { this.ad = ad; this.attrs = {}; this.hidden = false; this._t = ""; this.odak = 0; this.ust = null; this.disabled = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  get textContent() { return this._t; } set textContent(v) { this._t = String(v); }
  closest(q) { let x = this; while (x) { if (q === "[data-ekran]" && x.hasAttribute("data-ekran")) return x; x = x.ust; } return null; }
  focus() { this.odak++; }
}
function ekranKur() {
  const ana = new E("ana"), hata = new E("hata"), ic = new E("icerik"), yd = new E("hs-durum"), dugme = new E("hata-tekrar"), h1 = new E("h1");
  ana.setAttribute("data-ekran", "ana"); hata.setAttribute("data-ekran", "hata"); ic.setAttribute("aria-busy", "true"); yd.textContent = "Yükleniyor…";
  ana.hidden = true; dugme.ust = hata; h1.ust = ana;
  const d = { body: new E("body"), activeElement: null };
  const ctx = { d, $$: (q) => (q === "[data-ekran]" ? [ana, hata] : []), $: (q, k) => (q === "#icerik" ? ic : q === "#hs-durum" ? yd : q === '[data-ekran="ana"]' ? ana : q === '[data-ekran="hata"]' ? hata : q === "h1" && k === ana ? h1 : null),
    bootBitir() {}, durumH1() {} };
  vm.runInNewContext(dilim(J, "function ekran(ad,odak){", "\n}\n"), ctx);
  return { ctx, ana, hata, ic, yd, dugme, h1, d };
}
test("1f) J ekran(): main aria-busy kalkar, gizli 'Yükleniyor…' boşalır; odak gizlenen ekrandaysa (yerinde Yeniden dene) yeni başlığa geçer", () => {
  const A = ekranKur(); A.hata.hidden = false; A.d.activeElement = A.dugme;
  A.ctx.ekran("ana");
  assert.equal(A.ic.hasAttribute("aria-busy"), false); assert.equal(A.yd.textContent, ""); assert.equal(A.ana.hidden, false); assert.equal(A.hata.hidden, true);
  assert.equal(A.h1.odak, 1, "odak Yeniden dene ile gizlendi → başlık");
  // açılışta odak body'de: taşınmaz (Faz 6)
  const B = ekranKur(); B.d.activeElement = B.d.body; B.ctx.ekran("ana"); assert.equal(B.h1.odak, 0);
  // odak görünür kalan ekrandaysa taşınmaz
  const C = ekranKur(); C.ana.hidden = false; const alan = new E("alan"); alan.ust = C.ana; C.d.activeElement = alan; C.ctx.ekran("ana"); assert.equal(C.h1.odak, 0);
});

test("1g) J oturumKur Ayarlar'da data-hs-bekle bölümlerini açar (aria-busy, inert, işaret kalkar); bagCiz #baglar aria-busy'yi kaldırır", () => {
  const f = dilim(J, "function oturumKur(u){", "\n}\n");
  assert.ok(f.includes("$$('[data-hs-bekle]').forEach(function(x){x.removeAttribute('data-hs-bekle');x.removeAttribute('aria-busy');x.removeAttribute('inert')});"));
  assert.ok(f.indexOf("[data-hs-bekle]") > f.indexOf("if(e)e.textContent=KULLANICI.email||''"), "ad/e-posta yazıldıktan sonra (iskelet textContent ile gider)");
  assert.ok(f.indexOf("[data-hs-bekle]") < f.indexOf("ayarDogrula();"), "doğrulama durumu açılmış bölüme çizilir");
  assert.ok(dilim(J, "function bagCiz(){", "\n  sira.forEach").includes("var kap=$('#baglar');kap.textContent='';kap.removeAttribute('aria-busy');"));
});

/* ================= 2) paralel istek ================= */
function korumaliKur({ sayfa = "kurulum", yokla, tok = true, search = "", don = null } = {}) {
  const L = [], ON = { voice: null, bag: null };
  const ctx = { L, ON, ORNEK: false, SAYFA: sayfa, location: { search }, TEKRAR: null,
    tokenAl: () => (tok ? "x" : null), girisYolu: () => "/hesap/giris", oturumBitti: () => L.push("oturumBitti"), ekran: (a) => L.push("ekran:" + a),
    hataGoster: (k) => L.push("hata:" + k), oturumKur: () => L.push("oturumKur"), yukle: () => L.push("yukle:" + (ON.voice ? "voice" : "") + (ON.bag ? "bag" : "")), avpSonra() {},
    cmsBiletAl() {}, donusOku: () => don, Promise, menuYerTut() {}, agDenemeKur() {}, menuAc() {}, AG_DENE: null, /* kaux3 */
    istek: (y, m, g) => { L.push("istek:" + (m || "GET") + " " + y); return Promise.resolve({ _s: 200 }); },
    yokla: () => { L.push("yokla"); return yokla(); } };
  ctx.location.replace = (u) => L.push("replace:" + u);
  vm.runInNewContext(dilim(J, "var FIN=null;", "\n") + dilim(J, "function finAl(){", "return FIN}") + "\n" + dilim(J, "function bagSoz(){", "\n") +
    dilim(J, "function onBasla(){", "\n") + dilim(J, "function onSil(){", "\n") + dilim(J, "function korumaliBasla(){", "\n}\n"), ctx);
  return ctx;
}
const tik = () => new Promise((r) => setTimeout(r, 0));
test("2a) Kurulum: /app/voice /auth/me ile aynı anda başlar (yokla'dan önce); oturumda söz modüle kalır", async () => {
  const A = korumaliKur({ yokla: () => Promise.resolve({ d: "oturum", user: {} }) });
  A.korumaliBasla(); await tik();
  assert.deepEqual(A.L.slice(0, 2), ["istek:GET /app/voice", "yokla"]);
  assert.ok(A.L.includes("yukle:voice"), "söz modüle (C.on.voice) bırakılır");
});
test("2b) /auth/me 401 / kapalı / hata: söz atılır; 401 → oturumBitti; hata → TEKRAR yeniden başlatır (yine paralel)", async () => {
  const A = korumaliKur({ yokla: () => Promise.resolve({ d: "acik" }) }); A.korumaliBasla(); await tik();
  assert.equal(A.ON.voice, null); assert.ok(A.L.includes("oturumBitti")); assert.ok(!A.L.some((x) => x.startsWith("yukle")));
  const K = korumaliKur({ yokla: () => Promise.resolve({ d: "kapali" }) }); K.korumaliBasla(); await tik();
  assert.equal(K.ON.voice, null); assert.ok(K.L.includes("ekran:kapali"));
  let n = 0; const H = korumaliKur({ yokla: () => Promise.resolve(++n === 1 ? { d: "hata", kod: "timeout" } : { d: "oturum", user: {} }) });
  H.korumaliBasla(); await tik();
  assert.equal(H.ON.voice, null); assert.ok(H.L.includes("hata:timeout")); assert.equal(typeof H.TEKRAR, "function");
  let bitti = 0; H.TEKRAR(() => bitti++); await tik();
  assert.equal(bitti, 1, "düğme yanıt gelince bırakılır");
  assert.equal(H.L.filter((x) => x === "istek:GET /app/voice").length, 2, "yeniden denemede istek yine /auth/me ile aynı anda");
  assert.ok(H.L.includes("yukle:voice"));
});
test("2c) jeton yoksa hiçbir istek başlamaz (kapıya gider); ÖRNEK'te onBasla iş yapmaz", async () => {
  const A = korumaliKur({ tok: false, yokla: () => Promise.resolve({ d: "acik" }) }); A.korumaliBasla(); await tik();
  assert.deepEqual(A.L, ["replace:/hesap/giris"]);
  assert.ok(dilim(J, "function onBasla(){", "\n").startsWith("function onBasla(){if(ORNEK)return;"));
});
test("2d) Bağlantılar biletsiz: connections /auth/me ile aynı turda; ?cms= adresinde liste istenmez", async () => {
  const A = korumaliKur({ sayfa: "baglantilar", yokla: () => Promise.resolve({ d: "oturum", user: {} }) }); A.korumaliBasla(); await tik(); await tik();
  assert.ok(A.L.includes("yokla"));
  assert.ok(A.L.indexOf("istek:GET /app/connections") >= 0 && A.L.indexOf("istek:GET /app/connections") < A.L.indexOf("oturumKur"), A.L.join(" | "));
  assert.ok(!A.L.some((x) => /finish/.test(x)));
  const C = korumaliKur({ sayfa: "baglantilar", search: "?cms=1", yokla: () => Promise.resolve({ d: "oturum", user: {} }) }); C.korumaliBasla(); await tik(); await tik();
  assert.ok(!C.L.some((x) => /connections/.test(x)), C.L.join(" | "));
});
test("2e) Bağlantılar biletli: finish → connections (sıra), /auth/me'yi beklemez; finish bir kez gider, yalnız ağ hatasında yeniden", async () => {
  const don = { p: "linkedin", r: "pending", bilet: "b".repeat(43) };
  let me; const A = korumaliKur({ sayfa: "baglantilar", don, yokla: () => new Promise((r) => { me = r; }) });
  A.korumaliBasla(); await tik(); await tik();
  assert.deepEqual(A.L, ["istek:POST /app/connect/finish", "yokla", "istek:GET /app/connections"], "liste /auth/me yanıtından önce, finish'ten sonra");
  me({ d: "oturum", user: {} }); await tik();
  // ikinci söz: finish yinelenmez
  await A.bagSoz(); assert.equal(A.L.filter((x) => /finish/.test(x)).length, 1);
  // ağ hatası: bir sonraki çağrıda yeniden gönderilir
  const B = korumaliKur({ sayfa: "baglantilar", don, yokla: () => Promise.resolve({ d: "oturum", user: {} }) });
  let n = 0; B.istek = (y, m) => { B.L.push("istek:" + (m || "GET") + " " + y); return Promise.resolve(/finish/.test(y) && ++n === 1 ? { error: "network", _s: 0 } : { _s: 200 }); };
  await B.bagSoz(); await B.bagSoz(); await B.bagSoz();
  assert.equal(B.L.filter((x) => /finish/.test(x)).length, 2, "ağ hatasında bir kez daha, sonra bellekten");
});

/* ================= 3) yerinde Yeniden dene ================= */
test("3a) baglarYukle: önden başlayan sözü bir kez tüketir; liste hatasında TEKRAR=baglarYukle, düğme yanıtla bırakılır; başarıda bağlantı bildirimi aynı", async () => {
  const f = dilim(J, "function baglarYukle(son){", "\n  });\n}\n");
  const L = [];
  const ctx = { L, ON: { bag: null }, ORNEK: false, TEKRAR: null, BAGAD: { linkedin: "LinkedIn" }, Promise,
    donusOku: () => null, bagSoz: () => { L.push("bagSoz"); return Promise.resolve({ f: null, j: { _s: ctx.kod } }); }, kod: 500,
    baglarGetir: (s) => s, bolumYok: (j) => j._s === 404, oturumBitti: () => L.push("oturumBitti"), hataGoster: (k) => L.push("hata:" + k), ekran: (a) => L.push("ekran:" + a), cmsBasla: () => L.push("cms"),
    bildir: () => L.push("bildir") };
  vm.runInNewContext(f, ctx);
  ctx.ON.bag = Promise.resolve({ f: null, j: { _s: 500, error: "server" } });
  let son = 0; ctx.baglarYukle(() => son++); await tik(); await tik();
  assert.equal(ctx.ON.bag, null); assert.equal(L.includes("bagSoz"), false, "önden başlayan söz kullanıldı");
  assert.ok(L.includes("hata:server")); assert.equal(ctx.TEKRAR, ctx.baglarYukle); assert.equal(son, 1);
  ctx.kod = 200; const t = ctx.TEKRAR; ctx.TEKRAR = null; let son2 = 0; t(() => son2++); await tik(); await tik();
  assert.ok(L.includes("bagSoz") && L.includes("ekran:ana") && L.includes("cms")); assert.equal(son2, 1); assert.equal(ctx.TEKRAR, null);
  // hsux6 (HI-5): odak her dönüşte bildirimden önce kart başlığına (odakKart(don.p) tek yerde); başarı bildirimi aynı
  assert.ok(f.includes("odakKart(don.p);") && f.includes("if(f._s===200){bildir('{p} bağlandı.','ok',{p:ad});return}"), "dönüş bildirimleri aynı");
  assert.ok(!/location\.reload/.test(f));
});
test("3b) JK kurulumYukle: C.on.voice bir kez; 200'de sesDoldur → kurulumCiz → kilit açılır → ekran('ana'); hata → C.tekrar(kurulumYukle) + son", async () => {
  const L = [];
  const panel = [1, 2, 3].map((n) => ({ n, disabled: true, a: { "aria-busy": "true" }, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } }));
  const devam = { a: { "aria-busy": "true", "aria-disabled": "true" }, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } };
  const C = { on: { voice: null }, tekrar: (f) => { L.push("tekrar"); C._t = f; } };
  let kod = 200;
  const ctx = { L, C, ORNEK: false, Promise, $$: (q) => (q === "#f-kurulum>[data-panel]" ? panel : []), $: (q) => (q === "#k-devam" ? devam : null),
    istek: (y) => { L.push("istek " + y); return Promise.resolve({ _s: kod, voice: { sector: "tech" } }); },
    sesDoldur: () => { L.push("sesDoldur:" + panel[0].disabled); return true; }, kurulumCiz: () => L.push("kurulumCiz"), ekran: (a) => L.push("ekran:" + a + ":" + panel[0].disabled),
    bolumYok: (j) => j._s === 404, oturumBitti: () => L.push("oturumBitti"), hataGoster: (k) => L.push("hata:" + k), ilkKurulum: true };
  vm.runInNewContext(dilim(JK, "function kilit(on){", "\n}\n") + dilim(JK, "function kurulumYukle(son){", "\n  });\n}"), ctx);
  ctx.C.on.voice = Promise.resolve({ _s: 200, voice: { sector: "tech" } });
  ctx.kurulumYukle(); await tik();
  assert.equal(ctx.C.on.voice, null); assert.ok(!L.some((x) => x.startsWith("istek")), "önden başlayan söz kullanıldı");
  assert.deepEqual(L, ["sesDoldur:true", "kurulumCiz", "ekran:ana:false"], "değer kilitliyken yazılır, kilit ekran açılmadan kalkar");
  assert.ok(panel.every((p) => !p.disabled && !("aria-busy" in p.a))); assert.deepEqual(devam.a, {});
  L.length = 0; kod = 500; let son = 0; ctx.kurulumYukle(() => son++); await tik();
  assert.deepEqual(L, ["istek /app/voice", "tekrar", "hata:500"]); assert.equal(son, 1);
  assert.ok(panel.every((p) => p.disabled && p.a["aria-busy"] === "true"), "yeniden denemede yine kilitli"); assert.equal(devam.a["aria-busy"], "true");
  assert.equal(ctx.C._t, ctx.kurulumYukle);
  // C.on olmayan eski J ile de çalışır
  assert.ok(JK.includes("var on=C.on,s=on&&on.voice;if(s)on.voice=null;"));
  assert.ok(!/location\.reload/.test(JK));
});

/* ================= 5) asılı API: kök erken yoklanır ================= */
function yoklaKur({ yanit, kok = "ok" }) {
  const cagri = [], zam = [], fetchler = [], temiz = [];
  class AC { constructor() { this.signal = {}; } abort() {} }
  let me; const w = { API: "https://api.x", cagri, zam, fetchler, AbortController: AC,
    zaman: (f, ms) => { const z = { f, ms }; zam.push(z); return z; }, clearTimeout: (z) => { if (z) temiz.push(z); },
    istek: (...a) => { cagri.push(a); return new Promise((r) => { me = r; }); }, sahipBak() {},
    fetch: (u, o) => { fetchler.push([u, o]); return kok === "ok" ? Promise.resolve({}) : Promise.reject(new Error("x")); } };
  vm.runInNewContext(dilim(J, "function ulasilir(){", "return v})}") + "\n" + dilim(J, "function yokla(ilk){", "\n  });\n}") + "\nthis.yokla=yokla;", w);
  w.coz = (j) => me(j); w.temiz = temiz;
  return w;
}
test("5) yokla: /auth/me 4 sn'de yanıtsızsa kök o an yoklanır; 8 sn'de _s 0 gelince aynı sonuç kullanılır (ikinci kök isteği yok); hızlı yanıtta kök yok", async () => {
  const A = yoklaKur({ yanit: null });
  const p = A.yokla();
  assert.equal(A.zam[0].ms, 4000); assert.equal(A.fetchler.length, 0, "ilk 4 sn kök yok");
  A.zam[0].f(); assert.equal(A.fetchler.length, 1, "4. sn: kök arkada");
  A.coz({ _s: 0, error: "network" });
  assert.deepEqual(JSON.parse(JSON.stringify(await p)), { d: "hata", kod: "timeout" });
  assert.equal(A.fetchler.length, 1, "kök bir kez");
  const B = yoklaKur({ yanit: null, kok: "hata" }); const q = B.yokla(); B.zam[0].f(); B.coz({ _s: 0 });
  assert.deepEqual(JSON.parse(JSON.stringify(await q)), { d: "hata", kod: "network" });
  // hızlı yanıt: zamanlayıcı temizlenir, kök istenmez
  const C = yoklaKur({ yanit: null }); const r = C.yokla(); C.coz({ _s: 401 });
  assert.deepEqual(JSON.parse(JSON.stringify(await r)), { d: "acik" });
  assert.ok(C.temiz.includes(C.zam[0])); assert.equal(C.fetchler.length, 0);
  // CORS/ağ hatası hemen: kök o an yoklanır
  const D = yoklaKur({ yanit: null }); const s = D.yokla(); D.coz({ _s: 0 }); await s; assert.equal(D.fetchler.length, 1);
});

/* ================= 6) Ayarlar AI etiketi kullanıcı gelince ================= */
test("6) hesap-ayar.js: kullanıcı gelince (dogrulaDurum) AI etiketi tercihi yeniden çizilir; modül önce kurulmuşsa 'Henüz seçilmedi' kalmaz", () => {
  const JA = oku("assets/hesap-ayar.js");
  assert.ok(JA.includes("var sira=0;aiGoster=goster;"));
  assert.ok(JA.includes("return {dogrulaDurum:function(){dogrulaDurum();aboneDurum();if(aiGoster)aiGoster()}};"));
  // vm: kullanıcı yokken kur → "Henüz seçilmedi"; kullanıcı gelince dogrulaDurum → "etiket eklenir", "Açık" seçili
  let KU = null; const durum = { textContent: "" };
  const radyo = ["ac", "kapali"].map((v) => ({ v, a: { "data-deger": v }, getAttribute(k) { return this.a[k]; }, setAttribute(k, x) { this.a[k] = x; } }));
  const seg = { querySelectorAll: () => radyo, addEventListener() {}, ckSec(v) { radyo.forEach((r) => r.setAttribute("aria-checked", r.v === v ? "true" : "false")); } };
  const bos = { addEventListener() {}, setAttribute() {}, querySelector: () => null, hidden: false, textContent: "", closest: () => null, appendChild() {} };
  const C = { $: (q) => (q === "#ay-ai-etiket" ? seg : q === "#ay-ai-durum" ? durum : null), $$: () => [], el: () => bos, t: (x) => x, dil: "tr", ORNEK: false, perf() {}, kullanici: () => KU,
    koru: (k, f) => f(), indirKur() {}, bildir() {}, zaman() {}, istek: () => Promise.resolve({}) };
  const ctx = { window: {}, document: { querySelector: () => null }, location: { search: "", pathname: "/hesap/ayarlar", hash: "" }, history: { replaceState() {} }, Intl, Date };
  vm.runInNewContext(JA, ctx);
  const m = ctx.window.ckModul["hesap-ayar"].kur(C);
  assert.equal(durum.textContent, "Henüz seçilmedi; ilk AI paylaşımında sorulur.");
  KU = { profile: { ai_etiket: "ac" }, email_verified: true };
  m.dogrulaDurum();
  assert.equal(durum.textContent, "AI ile ürettiğin paylaşımlara etiket eklenir.");
  assert.equal(radyo[0].a["aria-checked"], "true");
});

/* ================= CSS ================= */
test("CSS (smc-hesap.css, sayfa kapsamlı): fieldset sıfırlama, iskelet ölçüleri, bekleyen bölüm; SHC/PC/SC değil", () => {
  const b = SH.slice(SH.indexOf("/* ===== hsux4"));
  assert.ok(b.length > 100);
  for (const k of ['body[data-sayfa="kurulum"] .st-icerik #f-kurulum>fieldset.form{min-width:0;margin:0;border:0}',
    'body[data-sayfa="kurulum"] .st-icerik #f-kurulum>.form[aria-busy="true"] .secim-sira .secim input:disabled+label{border-style:solid;background:var(--surface);cursor:progress}',
    'body[data-sayfa="baglantilar"] .st-icerik .bag-iskelet>.eylemler>.bag-iskelet-dugme{width:var(--s-px88);height:var(--s-px36)}',
    'body[data-sayfa="ayarlar"] .st-icerik [data-hs-bekle] #ay-ai-durum{visibility:hidden}',
    'body[data-sayfa="baglantilar"] .st-icerik .bag-iskelet>.bag-iskelet-acik{height:calc(var(--ck-lh-12) * 2)}',
    'body[data-sayfa="ayarlar"] .st-icerik #ay-ai-durum{min-height:var(--ck-lh-13)}',
    'body[data-sayfa="ayarlar"] .st-icerik [data-hs-bekle] #ay-ai-etiket>*{visibility:hidden}']) assert.ok(b.includes(k), k);
  for (const satir of b.split("\n").filter((x) => x.startsWith("body"))) assert.match(satir, /^body\[data-sayfa="(kurulum|baglantilar|ayarlar)"\] \.st-icerik /, satir);
  // kırılım koşulları (@media/@container) ve 1 px zorunlu renk çerçevesi dışında ham px yok
  assert.ok(!/#[0-9a-f]{3,6}\b|\d+px/.test(b.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@(media|container)[^{]*\{/g, "").replace(/outline:1px solid GrayText;outline-offset:-1px/g, "")), "ham renk/px yok");
});

test("7) inceleme düzeltmeleri (CSS): dar Profil yığılır, Bağlantılar iskeleti nihai satırlarla eş, çip kalın genişliği ayrılı, kilitli alan soluk, zorunlu renk çerçevesi", () => {
  const b = SH.slice(SH.indexOf("/* ===== hsux4"));
  const blok = (bas) => { const i = b.indexOf(bas); assert.ok(i >= 0, bas); return b.slice(i, b.indexOf("\n}", i) + 2); };
  // B1: 320 px'te e-posta + Doğrulandı rozeti ikinci satıra düşüp alttaki bölümleri kaydırıyordu (CLS 0,046)
  // hsux7 (UX-19): kural ≤560 px'e ve bütün Ayarlar dökümlerine genişledi (Profil dahil; dar ekranda yığılma sürüyor)
  assert.ok(blok("@media (max-width:560px){").includes('body[data-sayfa="ayarlar"] .st-icerik .dokum>div{grid-template-columns:minmax(0,1fr);gap:var(--s1)}'));
  // B3: plan satırı 12 px, dokunmatik düğme 44 px; dar kapta neden 2 / açıklama 3 satır, EN neden daha erken kırılır
  assert.ok(b.includes('body[data-sayfa="baglantilar"] .st-icerik .bag-iskelet>.bag-iskelet-plan{height:var(--ck-lh-12)}'));
  const dug = b.indexOf('.bag-iskelet>.eylemler>.bag-iskelet-dugme{width:var(--s-px88);height:var(--s-px36)}'), koa = b.indexOf("@media (pointer:coarse){\n  body[data-sayfa=\"baglantilar\"] .st-icerik .bag-iskelet>.eylemler>.bag-iskelet-dugme{height:var(--hedef,var(--dokunma))}");
  assert.ok(dug > 0 && koa > dug, "dokunmatik düğme kuralı 36 px kuralından sonra (aynı özgüllük)");
  const k1 = blok("@container hs (max-width:316.98px){");
  assert.ok(k1.includes(".bag-iskelet>.bag-iskelet-neden{height:calc(var(--ck-lh-13) * 2)}") && k1.includes(".bag-iskelet>.bag-iskelet-acik{height:calc(var(--ck-lh-12) * 3)}"));
  assert.ok(blok("@container hs (max-width:374.98px){").includes('body[data-sayfa="baglantilar"]:lang(en) .st-icerik .bag-iskelet>.bag-iskelet-neden{height:calc(var(--ck-lh-13) * 2)}'));
  // B4: kilitli alanlar soluk; çip kalın genişliği (375 px CLS 0,038)
  assert.ok(b.includes('body[data-sayfa="kurulum"] .st-icerik #f-kurulum>.form[aria-busy="true"] :is(.kutu,.secim-sira .secim label){color:var(--ink3)}'));
  assert.ok(b.includes('body[data-sayfa="kurulum"] .st-icerik .secim-sira .secim label[data-genis]{flex-direction:column;justify-content:center;align-items:center}'));
  // hsux9: ayrılan genişlik "✓ Ad" (seçili çipin ✓'si; çip seçilince genişlemez)
  assert.ok(b.includes('label[data-genis]::after{content:"\\2713\\00a0" attr(data-genis);content:"\\2713\\00a0" attr(data-genis)/"";height:0;overflow:hidden;visibility:hidden;font-weight:var(--ck-fw-kalin)}'), "okuyucu için boş metin");
  // B5
  assert.ok(blok("@media (forced-colors:active){\n  body[data-sayfa=\"ayarlar\"]").includes("[data-hs-bekle] #ay-ai-etiket{outline:1px solid GrayText;outline-offset:-1px}"));
});

test("7b) ton çipleri: her etiketin data-genis'i kendi metni (TR + EN, 7 çip); başka öznitelik ve sıra değişmez", () => {
  for (const [p] of SAYFA.kurulum) {
    const x = oku(p), m = [...x.matchAll(/<label for="(ton-[a-z]+)"([^>]*)>([^<]+)<\/label>/g)];
    assert.equal(m.length, 7, p);
    for (const [, id, oz, ad] of m) assert.equal(oz, ` data-genis="${ad}"`, p + ": " + id);
  }
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33; hsux7), smc-hesap.css f72 (12) TR + EN; eski f87–f93, f61–f66 yok; MV hesap-kurulum f7, hesap-ayar f14", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, sh: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f120" defer><\/script>/g) || []).length;
    say.sh += (h.match(/<link rel="stylesheet" href="\/assets\/smc-hesap\.css\?v=f75">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f(8[789]|9[0-3])"|smc-hesap\.css\?v=f6[1-6]"/.test(h), p);
  }
  assert.deepEqual(say, { j: 33, sh: 12 });
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
});
