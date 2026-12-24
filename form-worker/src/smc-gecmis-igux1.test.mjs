// node --test src/smc-gecmis-igux1.test.mjs — İçerik geçmişi igux1: doğruluk ve kopuk yollar (YOL igux1, madde 1–9).
// 1) AI Video saklama cümlesi dürüst (bu tarayıcı, çıkış/oturum sonu, en geç 30 gün); Geçmiş = AI Video sayfası (ATL M.sakla); kit bilgi kutusu.
// 2) Başlıkta "n / 10 proje" rozeti (8+ --uyari); 10/10'da tek uyarı kutusu (M.dolu), canlı bölge yok.
// 3) LinkedIn taslağı Stüdyo'da açılır (/?taslak=, EN /en/?taslak=); Genel bakış ve gbux8 aynı studyoHref'i kullanır.
// 4) Liste yenilenince bekleyen silme gönderilir ve bildirimdeki ölü Geri al/Kapat kalkar.
// 5) "Daha eski" yalnız sunucu next verirse (tam 50 + next:null → yok).
// 6) Arama yarışı: geç gelen eski yanıt yeni listeyi ezmez.
// 7) Planla: LinkedIn, Instagram, video, karusel; yalnız Pro/Enterprise (plan bilinene kadar gizli); blogda yok.
// 8) "Yeni AI Video" / "AI Video oluştur" raydaki AI Video bağlantısını izler; projeleri açma/silme açık kalır.
// 9) Türev proje etiketi (aivideo-projeler.js etiket) meta satırında.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const TL = req("../../sites/app.socialmediacorner.co/assets/aivideo-taslak-liste.js");
const TY = req("../../sites/app.socialmediacorner.co/assets/aivideo-taslak-yaz.js");
const AP = req("../../sites/app.socialmediacorner.co/assets/aivideo-projeler.js");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css"), ATL = oku("assets/aivideo-taslak-liste.js");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };
const EN = JSON.parse(kesVar("var EN="));

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    /* yorumlar atlanır: içlerindeki düz kesme işareti ya da süslü ayraç sayımı bozmasın (kaçışlı "\/\/" düzenli ifade sonu yorum değildir) */
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
function kesVar(bas) { return kes(HESAP, bas).slice(bas.length); }
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.dinle = {}; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; this.parentNode = null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  focus() { E.odak = this; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
const AV_ON = "var SVGNS='http://www.w3.org/2000/svg',AV_ID=/^[A-Za-z0-9_-]{8,64}$/,AV_HEX=/^#[0-9a-f]{6}$/,AV_ORAN=/^\\d{1,2}:\\d{1,2}$/,AV_SINIR=10;\n";
const SEC = ["#av-projeler", "#avp-liste", "#avp-bos", "#avp-yeni", "#avp-olustur", "#kayitlar", "#sonuc-say", "#bulunamadi", "#daha", "#f-suzgec", "#gecmis-bos", ".saklama", "#avp-sayac", "#avp-not", "#avp-dolu", "#h-avp", "#h-gecmis"];
/* avCiz: ray = null (bağlantı yok) | {hidden}; M = SmcAvProjeler sahtesi */
function avCalistir({ dil = "tr", plat = "hepsi", liste, ray = { hidden: false }, M = {}, silinebilir = false, api = null }) {
  const S = {}; for (const k of SEC) S[k] = new E("div");
  S["#avp-not"].className = "ck-uyari avp-not"; S["#avp-dolu"].hidden = true; S["#avp-sayac"].hidden = true;
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t), querySelector: (s) => (s === ".st-rail a.st-link[data-aivideo]" ? ray : null) };
  const $ = (s) => S[s];
  const window = { SmcAvProjeler: Object.assign({ liste() {}, silinebilir: () => silinebilir }, M), indexedDB: {}, SmcAvTaslakYaz: TY, ck: silinebilir ? { toast() { return {}; } } : undefined };
  const f = new Function("d", "$", "EN", "dil", "plat", "q", "avListe", "sonSay", "sunucuBos", "ORNEK", "MOCKHOST", "yol", "window",
    AV_ON + F("el", "t", "LOC", "avModul", "avHref", "avSayi", "avTarih", "avCiz", "avYeniAcik", "avYeniYaz", "avSayacCiz", "avSilinir", "bulYaz", "ikonYap", "digerOge", "digerKur", "digerBagla") + "\navCiz();return {avYeniYaz:avYeniYaz};");
  const r = f(d, $, EN, dil, plat, "", liste, "", false, false, false, (a) => (a === "aivideo" ? (dil === "en" ? "/en/ai-video" : "/ai-video") : "/"), window);
  if (api) Object.assign(api, r);
  return S;
}
const proje = (i, ek = {}) => ({ id: "avtest" + String(i).padStart(4, "0"), baslik: "Proje " + i, sahne: 3, oran: "9:16", sure: 30, tarih: 1766400000000 - i * 1000, renkler: ["#15120e"], ...ek });
const projeler = (n) => Array.from({ length: n }, (_, i) => proje(i + 1));

/* ---------- 1) saklama cümlesi ---------- */
const BEKLENEN = {
  tr: "AI Video projelerin yalnız bu tarayıcıda durur (en çok 10). Çıkış yaptığında ya da oturumun sona erdiğinde (en geç 30 gün) silinir.",
  en: "Your AI Video projects live only in this browser (up to 10). They’re deleted when you log out or your session ends (30 days at most).",
};
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux1 #1 ${d}: AI Video saklama cümlesi dürüst, AI Video sayfasıyla birebir, kit bilgi kutusunda`, () => {
    assert.equal(TL.M[d].sakla, BEKLENEN[d], "aivideo-taslak-liste.js M." + d + ".sakla");
    const m = H.match(/<div class="ck-uyari avp-not" id="avp-not"><div class="ck-uyari__govde"><p class="ck-uyari__baslik" id="avp-dolu" hidden><\/p><p class="ck-uyari__metin">([^<]+)<\/p><\/div><\/div>/);
    assert.ok(m, "ck-uyari kutusu (bilgi tonu = kit varsayılanı)");
    assert.equal(m[1], BEKLENEN[d]);
    assert.ok(!/class="ince avp-not"/.test(H), "eski p.ince.avp-not kalktı");
    assert.ok(!/id="avp-not"[^>]*role=|id="avp-not"[^>]*aria-live/.test(H), "kutu canlı bölge değil (tek duyuru #sonuc-say)");
  });
}
test("igux1 #1 ölçüt: 'kendiliğinden silinmez' / 'never deleted automatically' H, EN ve ATL'de 0 kez", () => {
  for (const [ad, s] of [["H", SAYFA.tr], ["EN", SAYFA.en], ["ATL", ATL]]) {
    assert.equal((s.match(/kendiliğinden silinmez/g) || []).length, 0, ad);
    assert.equal((s.match(/never deleted automatically/g) || []).length, 0, ad);
  }
});

/* ---------- 2) n / 10 rozeti, 10/10 tek uyarı ---------- */
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux1 #2 ${d}: başlık rozeti statik iskeleti — aria-hidden, sayı h2 aria-describedby'da`, () => {
    const h2 = H.match(/<h2 id="h-avp"[^>]*>[\s\S]*?<\/h2>/)[0];
    assert.match(h2, /aria-describedby="avp-sayac"/);
    assert.match(h2, /<span class="ck-rozet avp-sayac" id="avp-sayac" aria-hidden="true" hidden><\/span>/);
    const bolum = H.slice(H.indexOf('<section class="av-projeler"'), H.indexOf('id="kayitlar"'));
    assert.equal((bolum.match(/class="ck-uyari[ "]/g) || []).length, 1, "bölümde tek uyarı kutusu");
    assert.ok(!/role="(status|alert)"|aria-live/.test(bolum), "bölümde canlı bölge yok");
  });
}
for (const dil of ["tr", "en"]) {
  test(`igux1 #2 ${dil}: rozet n / 10, 8+ uyarı tonu; 10/10'da kutu --uyari + M.dolu başlığı`, () => {
    const ad = dil === "en" ? " projects" : " proje";
    let S = avCalistir({ dil, liste: projeler(3) });
    assert.equal(S["#avp-sayac"].textContent, "3 / 10" + ad);
    assert.equal(S["#avp-sayac"].className, "ck-rozet avp-sayac", "nötr");
    assert.equal(S["#avp-sayac"].hidden, false);
    assert.equal(S["#avp-not"].className, "ck-uyari avp-not");
    assert.equal(S["#avp-dolu"].hidden, true);
    S = avCalistir({ dil, liste: projeler(8) });
    assert.equal(S["#avp-sayac"].className, "ck-rozet avp-sayac ck-rozet--uyari", "8 ve üstü uyarı tonu");
    assert.equal(S["#avp-not"].className, "ck-uyari avp-not", "9'a kadar kutu bilgi tonunda");
    S = avCalistir({ dil, liste: projeler(10) });
    assert.equal(S["#avp-sayac"].textContent, "10 / 10" + ad);
    assert.equal(S["#avp-sayac"].className, "ck-rozet avp-sayac ck-rozet--uyari");
    assert.equal(S["#avp-not"].className, "ck-uyari avp-not ck-uyari--uyari", "tek kutu uyarı tonuna döner");
    assert.equal(S["#avp-dolu"].hidden, false);
    assert.equal(S["#avp-dolu"].textContent, TY.M[dil].dolu, "mevcut dize: aivideo-taslak-yaz.js M.dolu");
    S = avCalistir({ dil, liste: [] , plat: "aivideo" });
    assert.equal(S["#avp-sayac"].hidden, true, "proje yokken rozet gizli");
    assert.equal(S["#avp-sayac"].textContent, "");
  });
}
test("igux1 #2: avSayacCiz canlı bölge kurmaz, HTML dizesi yok; EN sözlüğü", () => {
  const c = kes(HESAP, "function avSayacCiz(");
  assert.ok(!/role|aria-live|innerHTML|insertAdjacentHTML/.test(c));
  assert.ok(c.includes("TY.metin('dolu',dil==='en')"));
  assert.equal(EN["{n} / {m} proje"], "{n} / {m} projects");
  assert.ok(kes(HESAP, "function avCiz(").includes("avYeniYaz();"));
  assert.ok(kes(HESAP, "function avYeniYaz(").includes("avSayacCiz(n)"));
});

/* ---------- 3) LinkedIn derin bağlantı ---------- */
function studyo(dil) {
  return new Function("dil", "ORNEK", "MOCKHOST", "var KIMLIK=/^[1-9]\\d{0,14}$/;var STUDYO=" + kesVar("var STUDYO=").replace(/,SERIT_EN=6;?$/, "") + ";\n" + F("studyoHref") + "\nreturn studyoHref;")(dil, false, false);
}
test("igux1 #3: LinkedIn taslağı Stüdyo'da açılır (TR /?taslak=, EN /en/?taslak=); öteki türler değişmedi", () => {
  const tr = studyo("tr"), en = studyo("en");
  assert.equal(tr({ p: "linkedin", tur: "li", id: "9108" }), "/?taslak=9108");
  assert.equal(tr({ p: "linkedin", tur: "", id: "9102" }), "/?taslak=9102", "kind'ı olmayan eski LinkedIn satırı da");
  assert.equal(en({ p: "linkedin", tur: "li", id: "9108" }), "/en/?taslak=9108");
  assert.equal(tr({ p: "instagram", tur: "caption", id: "7" }), "/instagram-aciklama-uretici?taslak=7");
  assert.equal(tr({ p: "instagram", tur: "reels", id: "7" }), "/reels-kanca-uretici?taslak=7");
  assert.equal(tr({ p: "blog", id: "7" }), "/blog?taslak=7");
  assert.equal(tr({ p: "video", tur: "video", id: "7" }), "/video?taslak=7");
  assert.equal(en({ p: "video", tur: "carousel", id: "7" }), "/en/visual?taslak=7");
  assert.equal(tr({ p: "linkedin", id: "x1" }), "", "geçersiz kimlik bağlantı üretmez");
});
test("igux1 #3: Genel bakış satırı ve gbux8 şeridi aynı studyoHref'ten (LinkedIn artık Geçmiş'e değil Stüdyo'ya)", () => {
  assert.ok(HESAP.includes("{href:studyoHref(x)||yol('gecmis'),'aria-describedby':mid}"), "Genel bakış son taslaklar");
  assert.ok(HESAP.includes("var hr=studyoHref(x),konu=x.konu||t('Başlıksız taslak');"), "gbux8 Bekleyenler şeridi");
  assert.equal((HESAP.match(/function studyoHref\(/g) || []).length, 1);
});

/* ---------- 4) ölü Geri al ---------- */
function silKur({ ornek = true, odakGeride = false } = {}) {
  const not = new E("div"), p = new E("p"), g = new E("button"), k = new E("button"), h = new E("h1");
  p.appendChild(Object.assign(new E("span"), { _t: "Taslak silindi." })); g.setAttribute("data-geri-al", ""); g._t = "Geri al"; k._t = "Kapat"; p.appendChild(g); p.appendChild(k); not.appendChild(p);
  const kayit = { odak: [], istek: [], fetch: 0 };
  const d = { createElement: (t) => new E(t), body: new E("body"), activeElement: odakGeride ? g : null };
  const $ = (s) => (s === "#not" ? not : s === "#h-gecmis" ? h : null);
  const $$ = (s) => { assert.equal(s, "#not [data-geri-al]"); return not.hepsi().filter((x) => x.hasAttribute("data-geri-al")); };
  const f = new Function("d", "$", "$$", "EN", "dil", "ORNEK", "API", "istek", "tokenAl", "fetch", "odakVer", "koru", "gecmisCiz", "genelHata", "kodluBildir", "kodTemiz", "liste",
    "var bekleyen={x:{id:'9'},i:0};\n" + F("el", "t", "bildir", "geriAlKaldir", "silGonder") + "\nreturn {silGonder:silGonder,bekleyen:function(){return bekleyen}};");
  const api = f(d, $, $$, EN, "tr", ornek, "https://api.x", (u, y) => { kayit.istek.push(u); return Promise.resolve({ _s: 200 }); }, () => null,
    () => { kayit.fetch++; return Promise.resolve(); }, (l) => { kayit.odak.push(l); }, () => {}, () => {}, () => {}, () => {}, () => "", []);
  return { api, not, kayit, g, d };
}
test("igux1 #4: bekleyen silme gönderilince bildirimdeki Geri al/Kapat kalkar, bildirim boşalır (ölü düğme yok)", async () => {
  for (const ornek of [true, false]) {
    const { api, not, kayit } = silKur({ ornek });
    assert.equal(not.hepsi().filter((x) => x.tagName === "BUTTON").length, 2);
    const ok = await api.silGonder(false);
    assert.equal(ok, true);
    assert.equal(api.bekleyen(), null);
    assert.equal(not.hepsi().filter((x) => x.tagName === "BUTTON").length, 0, "Geri al/Kapat kalmadı");
    assert.equal(not.textContent, "", "bayat 'Taslak silindi.' satırı da gitti");
    assert.deepEqual(kayit.odak, [], "odak bildirimde değilken odak taşınmaz");
    if (!ornek) assert.deepEqual(kayit.istek, ["/app/drafts/9/delete"], "silme isteği gitti");
  }
});
test("igux1 #4: odak Geri al'daysa sayfa başlığına geçer; pagehide (kalıcı) yolu DOM'a dokunmaz", async () => {
  const a = silKur({ ornek: false, odakGeride: true });
  await a.api.silGonder(false);
  assert.deepEqual(a.kayit.odak, [["#h-gecmis"]]);
  const b = silKur({ ornek: false });
  b.api.silGonder(true);
  assert.equal(b.kayit.fetch, 1, "keepalive isteği");
  assert.equal(b.not.hepsi().filter((x) => x.tagName === "BUTTON").length, 2, "sayfadan çıkarken bildirim olduğu gibi");
});
test("igux1 #4: liste yenilemeleri (arama/süzgeç, Daha eski, yeni silme) önce silGonder(false) çağırır; Geri al düğmesi işaretli", () => {
  assert.match(kes(HESAP, "function yenile("), /^function yenile\(ms\)\{\n(?:\s*\/\*[^*]*\*\/\n)?\s*silGonder\(false\);/, "igux2: yenile(ms) — gecikme parametresi, ilk iş silGonder(false)");
  assert.ok(kes(HESAP, "function gecmisKur(").includes("if(bosMu(b))return;silGonder(false);"));
  assert.ok(kes(HESAP, "function silAc(").includes("silGonder(false);"));
  assert.ok(kes(HESAP, "function geriAlKur(").includes("{type:'button','data-geri-al':''}"));
  assert.ok(kes(HESAP, "function silGonder(").includes("bekleyen=null;if(!kalici)geriAlKaldir();"));
});

/* ---------- 5 + 6) Daha eski ve arama yarışı ---------- */
function getirKur() {
  const bek = [];
  const f = new Function("istek", "taslakCevir",
    "var q='',plat='hepsi',liste=[],dahaVar=false,gecmisIstek=0;\n" + F("taslakGetir") +
    "\nreturn {getir:taslakGetir,q:function(v){q=v},liste:function(){return liste},daha:function(){return dahaVar}};");
  const api = f((u) => new Promise((ok) => bek.push({ u, ok })), (x) => ({ id: String(x.id), konu: x.topic || "" }));
  return { api, bek };
}
const taslak = (n, on = 9000) => Array.from({ length: n }, (_, i) => ({ id: on - i, topic: "T" + i }));
test("igux1 #5: tam 50 taslak + next:null → 'Daha eski' yok; next varsa var", async () => {
  for (const [n, next, beklenen] of [[50, null, false], [50, 8950, true], [12, null, false]]) {
    const { api, bek } = getirKur();
    const p = api.getir(false); bek[0].ok({ _s: 200, drafts: taslak(n), next });
    await p;
    assert.equal(api.daha(), beklenen, `${n} taslak, next=${next}`);
    assert.equal(api.liste().length, n);
  }
  assert.ok(kes(HESAP, "function taslakGetir(").includes("dahaVar=!!j.next;"));
  assert.ok(!kes(HESAP, "function taslakGetir(").includes("gelen.length>=50"));
});
test("igux1 #6: geç gelen 'kı' yanıtı 'kış' listesini ezmez; eski yanıt {_eski:true} döner", async () => {
  const { api, bek } = getirKur();
  api.q("kı"); const p1 = api.getir(false);
  api.q("kış"); const p2 = api.getir(false);
  assert.match(bek[0].u, /q=k%C4%B1$/); assert.match(bek[1].u, /q=k%C4%B1%C5%9F$/);
  bek[1].ok({ _s: 200, drafts: [{ id: 2, topic: "Kış kampanyası" }], next: null });
  assert.equal((await p2)._s, 200);
  bek[0].ok({ _s: 200, drafts: [{ id: 1, topic: "ESKİ" }], next: null });
  assert.deepEqual(await p1, { _eski: true });
  assert.deepEqual(api.liste().map((x) => x.konu), ["Kış kampanyası"], "liste son aramanın");
  /* eski yanıt hata olsa da gösterilmez */
  const b = getirKur(); b.api.q("a"); const r1 = b.api.getir(false); b.api.q("ab"); const r2 = b.api.getir(false);
  b.bek[0].ok({ _s: 500 }); b.bek[1].ok({ _s: 200, drafts: [], next: null });
  assert.deepEqual(await r1, { _eski: true }); await r2;
});
test("igux1 #6: çağıranlar eski yanıtı yok sayar (yenile, Daha eski, ilk yükleme)", () => {
  /* igux2: yanıt gecmisSonuc'a gider (200 → çizim, hata → listenin yerinde kart içi uyarı) */
  assert.ok(kes(HESAP, "function yenile(").includes("taslakGetir(false).then(function(j){if(j._eski)return;gecmisSonuc(j,1)})"));
  assert.ok(kes(HESAP, "function gecmisKur(").includes("taslakGetir(true).then(function(j){bitir();if(j._eski)return;"));
  assert.ok(kes(HESAP, "function gecmisYukle(").includes("if(j._eski)return;"));
});

/* ---------- 7) Planla ---------- */
function planlaCiz(plan, { sonraPlan, geldi = true, sahip = null, depo = {} } = {}) {
  const S = {}; for (const k of ["#kayitlar", "#f-suzgec", "#gecmis-bos", ".saklama", "#sonuc-say", "#bulunamadi", "#daha"]) S[k] = new E("div");
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t), querySelector: () => null };
  const $ = (s) => S[s];
  const $$ = (s) => { assert.equal(s, "#kayitlar [data-planla]"); return S["#kayitlar"].hepsi().filter((x) => x.hasAttribute("data-planla")); };
  const liste = [
    { id: "8", p: "linkedin", tur: "li" }, { id: "7", p: "instagram", tur: "caption" }, { id: "6", p: "instagram", tur: "reels" }, { id: "5", p: "blog", tur: "blog" },
    { id: "4", p: "video", tur: "video" }, { id: "3", p: "video", tur: "carousel" }, { id: "2", p: "linkedin", tur: "" },
  ].map((x) => ({ ...x, tarih: "2026-12-24 10:00:00", ton: "", konu: "Konu " + x.id, metin: "Metin", medya: null }));
  const f = new Function("d", "$", "$$", "EN", "dil", "ORNEK", "MOCKHOST", "window", "liste", "gecmisPlan", "planGeldi", "SAHIP_ID", "sessionStorage",
    "var SVGNS='http://www.w3.org/2000/svg',PLAN_K='smc-gecmis-plan',q='',plat='hepsi',sonSay='',sunucuBos=false,dahaVar=false,KIMLIK=/^[1-9]\\d{0,14}$/,PAD=" + kesVar("var PAD=").replace(/;$/, "") + ",KUYRUK_PLAN=/^(pro|enterprise)$/;var STUDYO=" + kesVar("var STUDYO=").replace(/,SERIT_EN=6;?$/, "") + ";\n" +
    "function btn(c,tr){return el('button','btn '+c,t(tr),{type:'button'})}function tonAd(k){return k}function tarih(){return ''}function kalanGun(){return ''}function sayi(n){return String(n)}function kisaOlc(){}function avCiz(){}function seritCiz(){}function kopyala(){}function silAc(){}function yol(k){return k==='kuyruk'?'/yayin-kuyrugu':k==='aivideo'?'/ai-video':'/'}\n" +
    F("el", "t", "LOC", "padAd", "studyoHref", "planlaTur", "planOnbellek", "planlaAcik", "planlaYaz", "platUyar", "suzulmus", "gecmisCiz",
      /* igux4: Planla artık satırın Diğer menüsünde (li[data-planla]) */
      "ikonYap", "aciklama", "benzerHref", "digerOge", "digerKur", "digerMenu", "digerBagla") + "\ngecmisCiz();return {planlaYaz:planlaYaz};");
  const ss = { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); } };
  const api = f(d, $, $$, EN, "tr", false, false, { smcHak: { avpt: () => true } }, liste, plan, geldi, sahip, ss);
  if (sonraPlan !== undefined) api.planlaYaz(sonraPlan);
  const satir = S["#kayitlar"].children.map((a) => ({ id: a.getAttribute("aria-labelledby"), planla: a.hepsi().filter((x) => x.hasAttribute("data-planla")) }));
  return { satir, gorunur: satir.filter((s) => s.planla.some((x) => !x.hidden)).map((s) => s.id.replace("kt-", "")) };
}
test("igux1 #7: Ücretsiz, Basic ve plan bilinmezken Planla 0; Pro/Enterprise'da LinkedIn, Instagram, video ve karusel satırında 1, blogda yok", () => {
  for (const plan of ["free", "basic", "demo", "anon", null]) assert.deepEqual(planlaCiz(plan).gorunur, [], "plan " + plan);
  for (const plan of ["pro", "enterprise"]) {
    const { satir, gorunur } = planlaCiz(plan);
    assert.deepEqual(gorunur, ["8", "7", "6", "4", "3", "2"], "plan " + plan);
    for (const s of satir) assert.ok(s.planla.length <= 1, "satırda en çok 1 Planla");
    assert.equal(satir.find((s) => s.id === "kt-5").planla.length, 0, "blogda Planla yok (kuyruk kabul etmez)");
  }
});
test("igux1 #7: plan sonradan gelince (kotaAl) Planla açılır; bağlantı ve ad değişmedi", () => {
  assert.deepEqual(planlaCiz(null, { sonraPlan: { plan: "pro" } }).gorunur, ["8", "7", "6", "4", "3", "2"]);
  assert.deepEqual(planlaCiz("pro", { sonraPlan: { plan: "basic" } }).gorunur, []);
  assert.deepEqual(planlaCiz(null, { sonraPlan: null }).gorunur, [], "hak alınamadıysa gizli kalır");
  /* igux4: Planla Diğer menüsünde "Yayın kuyruğunda planla"; bağlantı ve kural aynı, gizleme li düzeyinde */
  const c = kes(HESAP, "function digerMenu(");
  assert.ok(c.includes("href:yol('kuyruk')+(dil==='en'?'?draft=':'?taslak=')+x.id"));
  assert.ok(c.includes("li=digerOge(ul,'a','Yayın kuyruğunda planla',{href:") && c.includes("li.setAttribute('data-planla','');li.hidden=!planlaAcik()"));
  assert.ok(kes(HESAP, "function gecmisKur(").includes("kotaAl(planlaYaz);"));
  assert.ok(HESAP.includes("var KUYRUK_PLAN=/^(pro|enterprise)$/;"), "studyo-kabuk.js KUYRUK_PLAN ile aynı kural");
  assert.ok(oku("assets/studyo-kabuk.js").includes("var KUYRUK_PLAN=/^(pro|enterprise)$/;"));
});

/* ---------- 8) Yeni AI Video görünürlüğü ---------- */
for (const dil of ["tr", "en"]) {
  test(`igux1 #8 ${dil}: "Yeni AI Video" ve "AI Video oluştur" raydaki AI Video bağlantısını izler; projeyi açma ve silme açık kalır`, () => {
    let S = avCalistir({ dil, liste: projeler(2), ray: { hidden: true }, silinebilir: true });
    assert.equal(S["#avp-yeni"].hidden, true, "bayrak kapalı: Yeni AI Video yok");
    assert.equal(S["#avp-olustur"].hidden, true);
    const li = S["#avp-liste"].children;
    assert.equal(li.length, 2, "var olan projeler listelenir");
    assert.ok(li.every((x) => x.hepsi().some((e) => e.className === "avp-bag" && /taslak=|draft=/.test(e.getAttribute("href")))), "açma bağlantısı");
    assert.ok(li.every((x) => x.hepsi().some((e) => /\bavp-sil\b/.test(e.className))), "Sil");
    S = avCalistir({ dil, liste: projeler(2), ray: null });
    assert.equal(S["#avp-yeni"].hidden, true, "ray bağlantısı yoksa da gizli");
    S = avCalistir({ dil, liste: projeler(2), ray: { hidden: false } });
    assert.equal(S["#avp-yeni"].hidden, false, "bayrak açık: görünür");
    assert.equal(S["#avp-olustur"].hidden, false);
    S = avCalistir({ dil, liste: [], plat: "aivideo", ray: { hidden: false } });
    assert.equal(S["#avp-yeni"].hidden, true, "proje yokken başlıktaki düğme gizli (boş durumdaki 'AI Video oluştur' yeter)");
    assert.equal(S["#avp-olustur"].hidden, false);
  });
}
test("igux1 #8: bayrak yalnız okunur (hak-cip.js avLink); bayrak olayı yalnız görünürlüğü günceller (liste yeniden çizilmez)", () => {
  assert.ok(kes(HESAP, "function avYeniAcik(").includes("d.querySelector('.st-rail a.st-link[data-aivideo]')"));
  assert.ok(!/sessionStorage|setItem|smc-aivideo'/.test(kes(HESAP, "function avYeniAcik(")));
  assert.ok(kes(HESAP, "function gecmisKur(").includes("d.addEventListener('smc:aivideo',function(){avYeniYaz()});"));
  assert.ok(!kes(HESAP, "function avYeniYaz(").includes("avCiz("), "avYeniYaz listeyi çizmez");
});

/* ---------- 9) türev etiketi ---------- */
for (const dil of ["tr", "en"]) {
  test(`igux1 #9 ${dil}: türev proje etiketi meta satırının başında (aivideo-projeler.js etiket)`, () => {
    const l = [proje(1, { tur: "gelistir", ebeveyn_id: "avtest0009", ebeveyn_ad: "Kış kampanyası" }), proje(2, { tur: "benzer", ebeveyn_id: "avtest0009", ebeveyn_ad: "" }), proje(3)];
    const S = avCalistir({ dil, liste: l, M: { etiket: AP.etiket } });
    const ust = S["#avp-liste"].children.map((li) => li.hepsi().find((e) => e.className === "avp-ust"));
    assert.equal(ust[0].children[0].className, "avp-etiket");
    assert.equal(ust[0].children[0].textContent, dil === "en" ? "Improved · Kış kampanyası" : "Geliştirilmiş · Kış kampanyası");
    assert.equal(ust[1].children[0].textContent, dil === "en" ? "Similar" : "Benzeri");
    assert.ok(!ust[2].children.some((e) => e.className === "avp-etiket"), "düz projede etiket yok");
    /* etiket meta satırında olduğu için bağlantının aria-describedby'ına girer */
    const a = S["#avp-liste"].children[0].hepsi().find((e) => e.className === "avp-bag");
    assert.equal(a.getAttribute("aria-describedby"), ust[0].getAttribute("id"));
  });
}

/* ---------- CSS ve ?v ---------- */
test("igux1 CSS: saklama kutusu ve rozet kit bileşeni; yalnız boyut/hizalama, renk ve sabit değer yok", () => {
  const not = CSS.match(/body\[data-sayfa="gecmis"\] \.st-icerik \.avp-not\{([^}]*)\}/)[1];
  assert.equal(not, "margin:0;font:var(--t-13)");
  const roz = CSS.match(/body\[data-sayfa="gecmis"\] \.st-icerik \.avp-sayac\{([^}]*)\}/)[1];
  assert.equal(roz, "margin-inline-start:var(--s2);vertical-align:middle");
  assert.ok(!/\.avp-not\{[^}]*color/.test(CSS), "eski gri 12 px not kuralı kalktı");
});
test("igux1 ?v (igux4 artırdı): smc-hesap.js f64 (33 sayfa), smc-hesap.css f45 (12 sayfa), aivideo-taslak-liste.js f6 (ai-video TR + EN); eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { js: 0, css: 0, atl: 0 };
  for (const p of html) {
    const h = oku(p);
    assert.ok(!/smc-hesap\.js\?v=f(5[4-9]|6[012])"|smc-hesap\.css\?v=f(3[5-9]|4[0-3])"|aivideo-taslak-liste\.js\?v=f[345]"/.test(h), p);
    say.js += (h.match(/\/assets\/smc-hesap\.js\?v=f64" defer/g) || []).length;
    say.css += (h.match(/\/assets\/smc-hesap\.css\?v=f45"/g) || []).length;
    say.atl += (h.match(/\/assets\/aivideo-taslak-liste\.js\?v=f6" defer/g) || []).length;
  }
  assert.deepEqual(say, { js: 33, css: 12, atl: 2 });
  assert.ok(ATL.startsWith("/* aivideo-taslak-liste.js?v=f6 "));
});

/* ---------- inceleme düzeltmeleri ---------- */
/* İnceleme 1 (ORTA): bekleyen arama varken "Daha eski" tıklanamaz; yenile yeni liste gelene dek düğmeyi gizler */
function yenileKur() {
  const bek = [], S = { "#daha": new E("div"), "#daha-btn": new E("button"), "#daha-not": new E("p") }, olay = { ciz: 0, hata: 0 };
  let zz = null;
  const f = new Function("istek", "taslakCevir", "$", "zaman", "gecmisCiz", "genelHata", "avCiz", "silGonder", "listeMesgul", "gecmisSonuc",
    "var q='',plat='hepsi',liste=[],dahaVar=false,gecmisIstek=0,ORNEK=false,araZ=null,sonSay='';\n" + F("taslakGetir") + "\n" + kes(HESAP, "function yenile(") +
    "\nreturn {yenile:yenile,getir:taslakGetir,q:function(v){q=v},plat:function(v){plat=v},liste:function(){return liste},daha:function(){return dahaVar}};");
  const api = f((u) => new Promise((ok) => bek.push({ u, ok })), (x) => ({ id: String(x.id), konu: x.topic || "" }), (s) => S[s],
    (fn) => { zz = fn; return 1; }, () => { olay.ciz++; S["#daha"].hidden = !api.daha(); }, () => { olay.hata++; }, () => {}, () => {},
    () => {}, (j) => { if (j._s === 200) { olay.ciz++; S["#daha"].hidden = !api.daha(); } else olay.hata++; });
  return { api, bek, S, olay, zamanla: () => { const z = zz; zz = null; if (z) z(); } };
}
test("igux1 inceleme 1: aramada 'Daha eski' yeni liste gelene dek gizli; geç gelen arama yanıtı listeyi kurar", async () => {
  const { api, bek, S, zamanla } = yenileKur();
  /* ilk sayfa: 50 taslak + next */
  const p0 = api.getir(false); bek[0].ok({ _s: 200, drafts: taslak(50), next: 8950 }); await p0; S["#daha"].hidden = !api.daha();
  assert.equal(S["#daha"].hidden, false, "ilk sayfada Daha eski var");
  api.q("kış"); api.yenile();
  assert.equal(S["#daha"].hidden, true, "arama yazılınca Daha eski hemen gizli (tıklanamaz)");
  assert.equal(api.daha(), false);
  zamanla(); assert.match(bek[1].u, /q=k%C4%B1%C5%9F$/);
  bek[1].ok({ _s: 200, drafts: [{ id: 3, topic: "Kış" }], next: null }); await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(api.liste().map((x) => x.konu), ["Kış"], "arama yanıtı atılmadı");
  assert.equal(S["#daha"].hidden, true);
  /* uçuştaki "Daha eski" yanıtı aramadan sonra gelirse bayat sayılır */
  const b = yenileKur(); const q0 = b.api.getir(false); b.bek[0].ok({ _s: 200, drafts: taslak(50), next: 8950 }); await q0;
  const dp = b.api.getir(true); b.api.q("kış"); b.api.yenile(); b.zamanla();
  b.bek[2].ok({ _s: 200, drafts: [{ id: 3, topic: "Kış" }], next: null }); b.bek[1].ok({ _s: 200, drafts: taslak(50, 8950), next: 8900 });
  assert.deepEqual(await dp, { _eski: true }); await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(b.api.liste().map((x) => x.konu), ["Kış"]);
});
/* İnceleme 9: AI Video süzgecine geçiş uçuştaki sunucu yanıtını bayat yapar */
test("igux1 inceleme 9: AI Video süzgecine geçişte istek sayacı artar; bekleyen yanıt listeyi değiştirmez", async () => {
  const { api, bek, olay } = yenileKur();
  api.q("ab"); api.yenile();
  const p = api.getir(false); api.plat("aivideo"); api.yenile();
  assert.equal(olay.ciz, 1, "AI Video kipi hemen çizilir");
  bek.at(-1).ok({ _s: 200, drafts: [{ id: 1, topic: "bayat" }], next: null });
  assert.deepEqual(await p, { _eski: true });
  assert.deepEqual(api.liste(), []);
});
/* İnceleme 2: bayrak olayı odaktaki Sil'i DOM'dan koparmaz */
test("igux1 inceleme 2: avYeniYaz listeyi yeniden çizmez, yalnız iki bağlantı ve sayacı günceller", () => {
  const ray = { hidden: true }, api = {};
  const S = avCalistir({ liste: projeler(3), ray, silinebilir: true, api });
  const once = S["#avp-liste"].children.slice(), say = S["#sonuc-say"].textContent;
  assert.equal(S["#avp-yeni"].hidden, true);
  ray.hidden = false; api.avYeniYaz();
  assert.deepEqual(S["#avp-liste"].children, once, "aynı satır düğümleri (odak kopmaz)");
  assert.equal(S["#sonuc-say"].textContent, say, "#sonuc-say yeniden yazılmadı");
  assert.equal(S["#avp-yeni"].hidden, false); assert.equal(S["#avp-olustur"].hidden, false);
});
/* İnceleme 5: yeni proje açamayan hesapta 10/10 başlığı yok, rozet uyarı tonunda */
for (const dil of ["tr", "en"]) {
  test(`igux1 inceleme 5 ${dil}: erişim yokken 10/10 başlığı çıkmaz; erişim gelince çıkar`, () => {
    const ray = { hidden: true }, api = {};
    const S = avCalistir({ dil, liste: projeler(10), ray, api });
    assert.equal(S["#avp-dolu"].hidden, true, "başlık yok");
    assert.equal(S["#avp-not"].className, "ck-uyari avp-not", "kutu bilgi tonunda");
    assert.match(S["#avp-sayac"].className, /ck-rozet--uyari/, "rozet uyarı tonunda");
    assert.equal(S["#avp-sayac"].textContent, dil === "en" ? "10 / 10 projects" : "10 / 10 proje");
    ray.hidden = false; api.avYeniYaz();
    assert.equal(S["#avp-dolu"].hidden, false);
    assert.equal(S["#avp-dolu"].textContent, TY.metin("dolu", dil === "en"));
    assert.equal(S["#avp-not"].className, "ck-uyari avp-not ck-uyari--uyari");
  });
}
/* İnceleme 3: Planla aynı hesabın sekmedeki son planıyla ilk çizimde yerini alır (CLS) */
test("igux1 inceleme 3: plan önbelleği yalnız aynı hesapta okunur; yanıt doğrular ya da gizler; hata önbelleği silmez", () => {
  const PRO = ["8", "7", "6", "4", "3", "2"];
  assert.deepEqual(planlaCiz(null, { geldi: false, sahip: "42", depo: { "smc-gecmis-plan": "42:pro" } }).gorunur, PRO, "aynı hesap: ilk çizimde var");
  assert.deepEqual(planlaCiz(null, { geldi: false, sahip: "43", depo: { "smc-gecmis-plan": "42:pro" } }).gorunur, [], "başka hesabın değeri okunmaz");
  assert.deepEqual(planlaCiz(null, { geldi: false, sahip: null, depo: { "smc-gecmis-plan": "42:pro" } }).gorunur, [], "sahip bilinmezken okunmaz");
  assert.deepEqual(planlaCiz(null, { geldi: false, sahip: "42", depo: { "smc-gecmis-plan": "42:basic" } }).gorunur, []);
  assert.deepEqual(planlaCiz(null, { geldi: false, sahip: "42", depo: { "smc-gecmis-plan": "42:pro" }, sonraPlan: { plan: "basic" } }).gorunur, [], "yanıt gizler");
  const depo = {};
  planlaCiz(null, { geldi: false, sahip: "42", depo, sonraPlan: { plan: "enterprise" } });
  assert.equal(depo["smc-gecmis-plan"], "42:enterprise", "yanıt önbelleğe yazılır");
  planlaCiz(null, { geldi: false, sahip: "42", depo, sonraPlan: null });
  assert.equal(depo["smc-gecmis-plan"], "42:enterprise", "hak yanıtı yoksa önbellek değişmez");
  assert.deepEqual(planlaCiz(null, { geldi: false, sahip: "42", depo: { "smc-gecmis-plan": "42:pro" }, sonraPlan: null }).gorunur, [], "hak alınamadıysa gizli");
  assert.ok(!/localStorage/.test(kes(HESAP, "function planOnbellek(") + kes(HESAP, "function planlaYaz(")), "yalnız sekme deposu");
});
/* İnceleme 6: türev etiketi kendi satırında, ayırıcı almaz */
test("igux1 inceleme 6: .avp-etiket tam satır; ayırıcı etiketten sonraki parçaya eklenmez", () => {
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .avp-ust>span:not(.avp-etiket)+span::before{content:"·";'));
  assert.ok(!CSS.includes('.avp-ust>span+span::before'));
  assert.match(CSS, /\.avp-etiket\{flex-basis:100%;min-width:0;overflow-wrap:anywhere\}/);
});
/* İnceleme 4 (kısmi): Geçmiş'in kendi boş durumu da "tarayıcı" der (M.dolu paralel hattın dosyası, sonraki iş) */
test("igux1 inceleme 4: AI boş durumu 'bu tarayıcıda' (TR/EN); 'cihaz' Geçmiş'in AI bölümünde yalnız M.dolu'dan gelir", () => {
  assert.ok(SAYFA.tr.includes("<p>Bu tarayıcıda henüz AI Video projesi yok.</p>"));
  assert.ok(SAYFA.en.includes("<p>No AI Video projects in this browser yet.</p>"));
  for (const H of Object.values(SAYFA)) {
    const bolum = H.slice(H.indexOf('id="av-projeler"'), H.indexOf("</section>", H.indexOf('id="av-projeler"')));
    assert.ok(!/cihaz|device/i.test(bolum), "AI bölümünde 'cihaz' yok");
  }
});
/* İnceleme 10: kes() yorumlardaki kesme işaretine dayanıklı */
test("igux1 inceleme 10: kes() yorumdaki düz kesme işareti ve ayraçla şaşmaz", () => {
  const src = "function a(){ // DOM'da {\n var x='}';/* AI'da } */ return /\\/\\//.test(x)}\nfunction b(){}";
  assert.equal(kes(src, "function a("), src.slice(0, src.indexOf("\nfunction b")));
});
