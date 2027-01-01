// node --test src/smc-gecmis-igux2.test.mjs — İçerik geçmişi igux2: yükleniyor ve hata durumları (YOL igux2, madde 1–5).
// 1) Yükleniyor: ana ekran yanıt beklenmeden açılır (h1, saklama, süzgeç aria-disabled), #kayitlar'da 5 iskelet satırı + aria-busy + gizli role=status.
// 2) Tam sayfa hata kartı ck-durum--hata (Genel bakış kalıbı): sayfa başlığı görünür, "Yeniden dene" + "Stüdyo'yu aç", kod satırı; "Ana siteye dön" yok.
// 3) Kısmi hata: taslak 5xx/ağ hatasında ana ekran açık, #kayitlar yerine kart içi uyarı (kod + yenilemesiz Yeniden dene); AI bölümü kalır.
//    Tam sayfa yalnız 401, 404/not_ready, 403 origin ve sınır kodlarında.
// 4) Arama/süzgeç hatası yerinde: eski liste ve sayı temizlenir, sayaç "Sonuçlar alınamadı"; "Daha eski" hatası düğmenin üstünde.
// 5) Süzgeç meşgul: istek sürerken #kayitlar[aria-busy] + soluk satırlar; tür seçiminde gecikme 0, yazarken 300 ms.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const EN = JSON.parse(kes(HESAP, "var EN=").slice("var EN=".length));
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");
const bolum = (h, ad) => { const i = h.indexOf(`<section data-ekran="${ad}"`); assert.ok(i >= 0, ad); return h.slice(i, h.indexOf("</section>", i) + 10); };

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.dinle = {}; this.parentNode = null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); const i = this.children.indexOf(ref); this.children.splice(i < 0 ? this.children.length : i, 0, c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tikla() { (this.dinle.click || []).forEach((f) => f({ detail: 1 })); }
  focus() { E.odak = this; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
  bul(f) { return this.hepsi().find(f) || null; }
}
const el = (tag, cls, txt, ozn) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) e.setAttribute(k, ozn[k]); return e; };
const sinif = (c) => (x) => (" " + x.className + " ").includes(" " + c + " ");

/* ---------- 1) Yükleniyor ---------- */
for (const [dil, yuk] of [["tr", "Yükleniyor…"], ["en", "Loading…"]]) test(`igux2 #1 ${dil}: #kayitlar'da 5 iskelet satırı, aria-busy + gizli role=status; eski boot satırı yok`, () => {
  const h = SAYFA[dil];
  const k = h.match(/<div class="kayitlar" id="kayitlar"[^>]*>([\s\S]*?)<\/div>\s*<p class="ince taslak-yok" id="taslak-yok" hidden>/);
  assert.ok(k, "kayitlar");
  assert.ok(h.includes(`<div class="kayitlar" id="kayitlar" aria-busy="true"><p class="ck-gizli" id="kayitlar-durum" role="status">${yuk}</p>`));
  /* inceleme 5: rolü olmayan div üzerindeki aria-describedby bir şey sağlamıyordu */
  assert.doesNotMatch(h, /aria-describedby="kayitlar-durum"/);
  const satir = h.match(/<div class="kayit-iskelet" aria-hidden="true">((?:<span class="ck-iskelet [^"]+"><\/span>){4})<\/div>/g) || [];
  assert.equal(satir.length, 5, "5 iskelet satırı");
  /* inceleme 2 → igux6: nihai boy satır ailesinin boyu — 32 px tür kutusu, başlık, meta ve sağda eylem (Kopyala + Diğer) */
  for (const s of satir) assert.equal(s, '<div class="kayit-iskelet" aria-hidden="true"><span class="ck-iskelet kayit-iskelet__i"></span><span class="ck-iskelet ck-iskelet--metin ck-iskelet--w60 kayit-iskelet__t"></span><span class="ck-iskelet ck-iskelet--metin ck-iskelet--w40 kayit-iskelet__m"></span><span class="ck-iskelet kayit-iskelet__a"></span></div>');
  assert.doesNotMatch(h, /data-boot|class="boot-m"/, "eski 'Yükleniyor…' satırı (boş sayfa) kalktı");
  /* iskelet .kayit değil: kisaOlc/sayımlar iskeleti taslak sanmaz */
  assert.doesNotMatch(k[1], /class="kayit[ "]/);
  assert.doesNotMatch(h, /\sstyle=/, "satır içi stil yok");
});
test("igux2 #1: gecmisYukle ekranı yanıt beklemeden açar (AI listesi okununca, en geç 150 ms), süzgeç kilitli; sonra taslak isteği", () => {
  const g = kes(HESAP, "function gecmisYukle(");
  assert.ok(g.includes("var av=avYukle();"));
  const i = g.indexOf("suzgecKilit(true);$('#daha').hidden=true;"), a = g.indexOf("var acik=new Promise(function(r){av.then(r,r);zaman(r,150)});acik.then(gecmisAc);"), r = g.indexOf("taslakGetir(false)");
  assert.ok(i > 0 && a > i && r > a, "kilit → açılış → istek sırası");
  assert.ok(g.includes("acik.then(function(){gecmisSonuc(j,0)});"), "yanıt tek yoldan (açılışta odak taşınmaz), açılış kapısından sonra");
  /* gecmisAc yalnız bir kez ekran('ana') çağırır; tam sayfa durum seçildiyse geç kalan açılış onu ezmez */
  const f = new Function("ekran", "var gcAcik=false;\n" + F("gecmisAc") + "\nreturn {ac:gecmisAc,kapat:function(){gcAcik=true}};");
  const ek = []; const a1 = f((x) => ek.push(x)); a1.ac(); a1.ac(); assert.deepEqual(ek, ["ana"]);
  const ek2 = []; const a2 = f((x) => ek2.push(x)); a2.kapat(); a2.ac(); assert.deepEqual(ek2, [], "yakında/kapalı/sınır sonrası ana açılmaz");
  assert.ok(kes(HESAP, "function tamSayfa(").split("gcAcik=true;").length - 1 === 3);
});
test("igux2 #1: suzgecKilit arama kutusunu salt okunur + aria-disabled yapar, Tür düğmesini (igux8) aria-disabled; açınca kalkar", () => {
  const ara = new E("input"), r1 = new E("input"), r2 = new E("input");
  const f = new Function("$", "$$", F("suzgecKilit") + "\nreturn suzgecKilit;");
  const k = f((s) => (s === "#ara" ? ara : null), (s) => { assert.equal(s, "#f-suzgec input, #gc-tur-ac"); return [ara, r1, r2]; });
  k(true);
  assert.equal(ara.readOnly, true);
  for (const x of [ara, r1, r2]) assert.equal(x.getAttribute("aria-disabled"), "true");
  k(false);
  assert.equal(ara.readOnly, false);
  for (const x of [ara, r1, r2]) assert.equal(x.hasAttribute("aria-disabled"), false);
  /* yükleme sürerken tür değişmez (igux8: seçim yok sayılır, istek yok; tetik açılmaz — turKilit) */
  assert.ok(kes(HESAP, "function gecmisKur(").includes("if(ilkYuk||v===plat)return;plat=v;if(v==='aivideo')bitiyor=false;turYaz();gcAdresYaz(true);yenile(0)"));
});
test("igux2 #1: ilk yanıt gelene dek sayaç boş (AI sayısı tek başına yazılmaz); yanıtta iskelet ve meşguliyet kalkar", () => {
  const c = kes(HESAP, "function avCiz(");
  assert.ok(c.includes("if(!$('#kayitlar-durum'))sy=[sonSay,ek].filter(Boolean).join(' · ');"), "sayaç metni bulYaz(sy) ile yazılır (igux3 inceleme 1)");
  const k = new E("div"); k.setAttribute("aria-busy", "true");
  const f = new Function("$", F("bitiyorKilit", "listeMesgul") + "\nreturn listeMesgul;");
  const m = f((s) => (s === "#kayitlar" ? k : null));
  m(false); assert.equal(k.hasAttribute("aria-busy"), false);
  m(true); assert.equal(k.getAttribute("aria-busy"), "true");
  assert.ok(kes(HESAP, "function gecmisSonuc(").startsWith("function gecmisSonuc(j,o){ilkYuk=false;suzgecKilit(false);listeMesgul(false);"));
});

test("igux2 inceleme ölçümü: taslak yanıtı AI listesinden önce gelirse liste AI okununca (ya da 150 ms) çizilir — AI bölümü taslakları itmez", async () => {
  const iz = []; let avBitir, zamanFn = null, taslakBitir;
  const f = new Function("avYukle", "suzgecKilit", "$", "zaman", "gecmisAc", "taslakGetir", "gecmisSonuc", "ornekListe", "listeMesgul", "ekran", "gecmisCiz",
    "var ORNEK=false,ilkYuk=true,gcAcik=false,liste=[];\n" + F("gecmisYukle") + "\nreturn gecmisYukle;");
  const kur = () => f(() => new Promise((r) => { avBitir = () => { iz.push("av"); r(); }; }), () => {}, () => ({}), (fn) => { zamanFn = fn; return 1; }, () => iz.push("ac"),
    () => new Promise((r) => { taslakBitir = (j) => { iz.push("taslak"); r(j); }; }), (j) => iz.push("ciz:" + j._s), null, () => {}, () => {}, () => {});
  const bekle = () => new Promise((r) => setTimeout(r, 0));
  kur()(); taslakBitir({ _s: 200 }); await bekle();
  assert.deepEqual(iz, ["taslak"], "AI okunmadan liste çizilmez");
  avBitir(); await bekle();
  assert.deepEqual(iz, ["taslak", "av", "ac", "ciz:200"]);
  /* AI okuması takılırsa 150 ms kapısı */
  iz.length = 0; kur()(); taslakBitir({ _s: 500 }); await bekle(); assert.deepEqual(iz, ["taslak"]);
  zamanFn(); await bekle(); assert.deepEqual(iz, ["taslak", "ac", "ciz:500"]);
});

/* ---------- 2) Tam sayfa hata kartı ---------- */
for (const [dil, ad, bas, ik, ikAd, tek] of [["tr", "İçerik geçmişi", "İçerik geçmişi şu an yüklenemedi", "/", "Stüdyo’yu aç", "Yeniden dene"], ["en", "Content history", "Content history couldn’t load right now", "/en/", "Open Studio", "Try again"]]) test(`igux2 #2 ${dil}: hata bölümü ck-durum--hata (Genel bakış kalıbı), sayfa başlığı görünür, eski kart parçaları yok`, () => {
  const h = SAYFA[dil], s = bolum(h, "hata");
  assert.ok(s.includes(`<div class="kol">\n      <div class="ekran-bas"><h2>${ad}</h2></div>`), "durumH1 bunu h1 yapar: h1 her durumda sayfa adı");
  assert.equal((h.match(/<h1\b/g) || []).length, 1, "kaynakta tek h1");
  assert.ok(s.includes('<div class="sheet ck-durum ck-durum--hata" role="alert">'));
  assert.ok(s.includes('<span class="ck-durum__ikon" aria-hidden="true"><svg class="ikon"'));
  assert.ok(s.includes(`<h2 class="ck-durum__baslik" id="h-hata" tabindex="-1">${bas}</h2>`));
  assert.ok(s.includes(`<button type="button" class="btn btn-ana" id="hata-tekrar">${tek}</button>`));
  assert.ok(s.includes(`<a class="btn btn-cizgi" href="${ik}" data-birincil-yedek>${ikAd}</a>`));
  assert.equal((s.match(/btn-ana/g) || []).length, 1, "tek amber");
  assert.ok(s.indexOf('<p class="ck-durum__kod" id="hata-kod"></p>') > s.indexOf("ck-durum__eylem"), "kod satırı eylemden sonra");
  assert.doesNotMatch(s, /ust-etiket|sheet-hata|class="kod"|Ana siteye dön|Back to the main site|socialmediacorner\.co\/|Hesabına şu an|reach your account/);
  assert.doesNotMatch(s, /style=|on[a-z]+=/);
});
test("igux2 #2: ağ hatasında kartta tek cümle (ck-durum kartında 'sunucu yanıt vermedi' gizlenir); sınır kodunda kilit tonu", () => {
  /* hataSun yalnız ck-durum kartında metni gizler (eski kartta if(!kart)return) — Geçmiş artık ck-durum kartında */
  const hs = kes(HESAP, "function hataSun(");
  assert.ok(hs.includes("if(m)m.hidden=sn||ag;"));
  assert.ok(hs.includes("kart=hk.closest('.ck-durum')"));
  for (const h of Object.values(SAYFA)) assert.ok(/<div class="sheet ck-durum ck-durum--hata" role="alert">[\s\S]*?<p class="ck-durum__kod" id="hata-kod"><\/p>/.test(bolum(h, "hata")), "hata-kod ck-durum kartının içinde");
});

/* ---------- 3) Kısmi hata ve tam sayfa dallanması ---------- */
function sonucKur() {
  const iz = [];
  const f = new Function("oturumBitti", "bolumYok", "ekran", "hataGoster", "gecmisAc", "gecmisCiz", "listeHata", "suzgecKilit", "listeMesgul", "dahaUyariKaldir",
    "var SINIR_KOD=/^(limit|trial_ended|plan_required)$/,ilkYuk=true,gcAcik=false,gcPopBekle=false,gcPop=null,gcBitOdak=false,secKip=false,secili={},secKayit=null,bitiyor=false,gcSonrakiOdak=null;\n" + F("tamSayfa", "gecmisSonuc") + "\nreturn {sonuc:gecmisSonuc,ilk:function(){return ilkYuk}};");
  const api = f(() => iz.push("oturum"), (j) => j._s === 404 || (j._s === 503 && j.error === "not_ready"), (a, o) => iz.push("ekran:" + a + ":" + (o ? 1 : 0)),
    (k, o, s) => iz.push("tam:" + k + ":" + s), () => iz.push("ac"), () => iz.push("ciz"), (j) => iz.push("kart-ici:" + j._s), (on) => iz.push("kilit:" + on), (on) => iz.push("mesgul:" + on), () => iz.push("daha-temiz"));
  return { api, iz };
}
test("igux2 #3: taslak 5xx ve ağ hatası ana ekranı açık tutar, listenin yerinde kart içi uyarı (sayfa yenilenmez)", () => {
  for (const j of [{ _s: 500, error: "internal" }, { _s: 0 }, { _s: 502 }, { _s: 429, error: "rate" }, { _s: 403, error: "email_unverified" }]) {
    const { api, iz } = sonucKur();
    assert.equal(api.sonuc(j, 0), false);
    assert.deepEqual(iz, ["kilit:false", "mesgul:false", "ac", "kart-ici:" + j._s], JSON.stringify(j));
    assert.equal(api.ilk(), false, "süzgeç açıldı");
  }
  const { api, iz } = sonucKur();
  assert.equal(api.sonuc({ _s: 200 }, 0), true);
  assert.deepEqual(iz, ["kilit:false", "mesgul:false", "ac", "daha-temiz", "ciz"]);
});
test("igux2 #3: tam sayfa yalnız 401, 404/not_ready, 403 origin ve sınır kodlarında (gbTaslakYukle ile aynı dallanma)", () => {
  const b = (j, o) => { const { api, iz } = sonucKur(); api.sonuc(j, o); return iz.slice(2); };
  assert.deepEqual(b({ _s: 401 }), ["oturum"]);
  assert.deepEqual(b({ _s: 404 }), ["ekran:yakinda:0"]);
  assert.deepEqual(b({ _s: 503, error: "not_ready" }, 1), ["ekran:yakinda:1"]);
  assert.deepEqual(b({ _s: 503, error: "busy" }), ["ac", "kart-ici:503"], "yalnız not_ready bölüm yok sayılır");
  assert.deepEqual(b({ _s: 403, error: "origin" }), ["ekran:kapali:0"]);
  for (const k of ["limit", "trial_ended", "plan_required"]) assert.deepEqual(b({ _s: 403, error: k }), ["tam:" + k + ":403"]);
});
function uyariKur(j, yinele) {
  const ik = new E("svg"); ik.setAttribute = function (k, v) { this.attrs[k] = v; };
  const f = new Function("el", "t", "ikonYap", "gbKod", "bosMu", "mesgul", "GB_UYARI_IKON",
    "var GC_UYARI_N=0,dil='tr',EN={};\n" + F("gcUyari") + "\nreturn gcUyari;");
  const ms = [];
  const g = f(el, (s) => s, () => ik, (jj) => (jj._s === 0 ? "Kod: network" : "Kod: " + jj._s + " · internal"), (b) => b.getAttribute("aria-busy") === "true",
    (b, tr) => { ms.push(tr); b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); }, []);
  return { u: g(j, yinele), ms };
}
test("igux2 #3: kart içi uyarı — kit ck-uyari--uyari, 'Taslaklar alınamadı.', kod, btn-cizgi 'Yeniden dene' (describedby); canlı bölge değil", () => {
  let cagri = 0;
  const { u, ms } = uyariKur({ _s: 500, error: "internal" }, (b, bitir) => { cagri++; assert.equal(typeof bitir, "function"); });
  assert.equal(u.className, "ck-uyari ck-uyari--uyari gc-uyari");
  assert.equal(u.getAttribute("role"), null, "§2-F: tek duyuru #sonuc-say");
  const bas = u.bul(sinif("ck-uyari__baslik")), kod = u.bul(sinif("ck-durum__kod")), b = u.bul((x) => x.tagName === "BUTTON");
  assert.equal(bas.textContent, "Taslaklar alınamadı.");
  assert.equal(kod.textContent, "Kod: 500 · internal");
  assert.equal(u.bul(sinif("ck-uyari__metin")), null, "5xx'te ağ satırı yok");
  assert.equal(b.className, "btn btn-cizgi", "amber değil");
  assert.equal(b.textContent, "Yeniden dene");
  assert.equal(b.getAttribute("aria-describedby"), bas.getAttribute("id") + " " + kod.getAttribute("id"));
  b.tikla(); b.tikla();
  assert.equal(cagri, 1, "meşgulken ikinci tık yok sayılır");
  assert.deepEqual(ms, ["Deneniyor…"]);
  /* ağ: tek açıklama satırı; Daha eski için düğmesiz */
  const n = uyariKur({ _s: 0 }, null).u;
  assert.equal(n.bul(sinif("ck-uyari__metin")).textContent, "Bağlantını kontrol edip yeniden dene.");
  assert.equal(n.bul((x) => x.tagName === "BUTTON"), null);
  assert.equal(n.gcDs, "gc-uyari-b1 gc-uyari-m1 gc-uyari-k1", "Daha eski düğmesi metin satırına da bağlanır");
  assert.equal(EN["Taslaklar alınamadı."], "Couldn’t load drafts.");
});
test("igux2 inceleme 4: 429'da kart 'biraz bekle' rehberliğini metin satırı olarak verir; Yeniden dene bu satıra da bağlı", () => {
  for (const j of [{ _s: 429, error: "rate_limited" }, { _s: 429 }, { _s: 503, error: "rate_limited" }]) {
    const { u } = uyariKur(j, () => {});
    const m = u.bul(sinif("ck-uyari__metin")), b = u.bul((x) => x.tagName === "BUTTON");
    assert.equal(m.textContent, "Çok fazla deneme. Biraz bekleyip yeniden dene.", JSON.stringify(j));
    assert.equal(b.getAttribute("aria-describedby"), "gc-uyari-b1 gc-uyari-m1 gc-uyari-k1");
    assert.equal(u.bul(sinif("ck-durum__kod")) !== null, true, "kod satırı da kalır");
  }
  /* 5xx'te açıklama satırı yok, describedby başlık + kod */
  assert.equal(uyariKur({ _s: 500 }, () => {}).u.gcDs, "gc-uyari-b1 gc-uyari-k1");
  assert.equal(EN["Çok fazla deneme. Biraz bekleyip yeniden dene."], "Too many attempts. Wait a little and try again.");
});
test("igux2 inceleme 3: 'Daha eski' son sayfayı getirince not görünür (#daha açılır), odak BODY'ye düşmez", () => {
  const k = kes(HESAP, "function gecmisKur(");
  assert.ok(k.includes("function son(tr){b.hidden=true;$('#daha').hidden=false;var n=$('#daha-not');n.textContent=t(tr);n.focus()}"));
  /* igux5: liste yenilemesi bekleyen silmeyi göndermez (silme toast kapanınca gider) */
  assert.ok(k.includes("function yenile(ms){\n    /* igux2 inceleme: yeni liste \"Daha eski\" düğmesini geri getirir, eski \"Başka taslak yok.\" notu kalmaz */\n    sonSay='';$('#daha-btn').hidden=false;$('#daha-not').textContent='';"));
});
test("igux2 #3: kart içi Yeniden dene yalnız taslak isteğini yineler (location.reload yok); çizilince odak ilk taslakta", async () => {
  const y = kes(HESAP, "function taslakYinele(");
  assert.ok(y.includes("listeMesgul(true);taslakGetir(false)"));
  assert.ok(y.includes("odakVer(['#kayitlar .kayit:first-child :is(.kayit-bag,.kayit-ad[tabindex])','#h-gecmis'])"), "igux4: odak ilk taslağın başlık bağlantısına (açılamayan türde başlığa)");
  assert.doesNotMatch(y + kes(HESAP, "function listeHata(") + kes(HESAP, "function gcUyari("), /location|reload|genelHata|innerHTML|insertAdjacentHTML/);
  const iz = [];
  const f = new Function("listeMesgul", "taslakGetir", "gecmisSonuc", "odakVer", "$", F("taslakYinele") + "\nreturn taslakYinele;");
  const yeni = new E("button");
  const ty = f((on) => iz.push("mesgul:" + on), (e) => { iz.push("getir:" + e); return Promise.resolve({ _s: 500 }); }, () => false, (l) => iz.push(l), (s) => (s === "#kayitlar .gc-uyari button" ? yeni : null));
  ty(null, () => iz.push("bitir")); await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(iz, ["mesgul:true", "getir:false", "bitir"]);
  assert.equal(E.odak, yeni, "yine hata: odak yeni Yeniden dene'de (body'ye düşmez)");
});

/* ---------- 4) Liste hatası yerinde ---------- */
test("igux2 #4: listeHata eski listeyi ve sayıyı temizler, sayaç 'Sonuçlar alınamadı', AI bölümü yeniden çizilir", () => {
  const D = {}; for (const k of ["#kayitlar", "#f-suzgec", "#gecmis-bos", "#bulunamadi", "#daha", "#sonuc-say"]) D[k] = new E("div");
  D["#kayitlar"].appendChild(el("article", "sheet kayit", "Eski sonuç")); D["#sonuc-say"].textContent = "8 taslak"; D["#f-suzgec"].hidden = true;
  const iz = [];
  const f = new Function("$", "t", "gcUyari", "taslakYinele", "dahaUyariKaldir", "avCiz",
    "var liste=[1,2],dahaVar=true,listeBit=true,sunucuBos=true,sonSay='8 taslak',silNesil=0;function bitiyorYaz(){}function secDurum(){}\n" + F("listeHata") + "\nreturn {h:listeHata,d:function(){return [liste,dahaVar,sunucuBos,sonSay]}};");
  const api = f((s) => D[s], (s) => s, (j, y) => { iz.push("uyari:" + j._s + ":" + (typeof y)); return el("div", "gc-uyari", "U"); }, () => {}, () => iz.push("daha-temiz"), () => iz.push("av"));
  api.h({ _s: 500 });
  assert.deepEqual(api.d(), [[], false, false, "Sonuçlar alınamadı"]);
  assert.equal(D["#kayitlar"].children.length, 1);
  assert.equal(D["#kayitlar"].children[0].className, "gc-uyari", "eski satır ekranda kalmadı");
  assert.equal(D["#kayitlar"].getAttribute("data-durum"), "hata");
  assert.equal(D["#sonuc-say"].textContent, "Sonuçlar alınamadı");
  assert.equal(D["#f-suzgec"].hidden, false, "süzgeç çalışmaya devam eder");
  assert.equal(D["#daha"].hidden, true);
  assert.deepEqual(iz, ["daha-temiz", "uyari:500:function", "av"]);
  assert.equal(EN["Sonuçlar alınamadı"], "Couldn’t load results");
  /* gecmisCiz bir sonraki başarılı çizimde hata işaretini kaldırır */
  assert.ok(kes(HESAP, "function gecmisCiz(").includes("kap.textContent='';kap.removeAttribute('data-durum');"));
});
test("igux2 #4: arama/süzgeç ve Daha eski hataları sayfa tepesindeki bildirime gitmez (genelHata yok)", () => {
  const k = kes(HESAP, "function gecmisKur(");
  assert.doesNotMatch(k, /genelHata/);
  /* igux7: başarılı sayfa artık listeye eklenir (gecmisEkle); hata dalı aynı */
  assert.ok(k.includes("taslakGetir(true).then(function(j){bitir();if(j._eski)return;if(j._s!==200){if(!tamSayfa(j,1))dahaHata(j,b);return}dahaUyariKaldir();"));
  assert.ok(k.includes("var y=gecmisEkle(j._gelen);"));
  assert.doesNotMatch(kes(HESAP, "function gecmisYukle("), /genelHata|hataGoster\(j\.error\|\|String/);
});
test("igux2 #4: Daha eski hatası düğmenin hemen üstünde, düğme describedby ile bağlı, duyuru ckDuyur; yeniden denemede tek uyarı", () => {
  const daha = new E("div"), b = new E("button"); b.setAttribute("id", "daha-btn"); daha.appendChild(b);
  const duy = [];
  let n = 0;
  const gcUyari = (j, y) => { assert.equal(y, null, "kendi düğmesi yok: Daha eski düğmesi yeniden dener"); n++; const u = el("div", "ck-uyari ck-uyari--uyari gc-uyari"); u.appendChild(el("p", "ck-uyari__baslik", "Taslaklar alınamadı.", { id: "gc-uyari-b" + n })); u.appendChild(el("p", "ck-durum__kod", "Kod: 500", { id: "gc-uyari-k" + n })); u.gcDs = "gc-uyari-b" + n + " gc-uyari-k" + n; return u; };
  const $ = (s, kok) => { if (kok) return kok.bul(sinif(s.slice(1))); if (s === "#daha .gc-uyari") return daha.bul(sinif("gc-uyari")); if (s === "#daha-btn") return b; return null; };
  const f = new Function("$", "gcUyari", "mesgulDuyur", F("dahaUyariKaldir", "dahaHata") + "\nreturn {h:dahaHata,k:dahaUyariKaldir};");
  const api = f($, gcUyari, (m) => duy.push(m));
  api.h({ _s: 500 }, b); api.h({ _s: 500 }, b);
  assert.equal(daha.children.length, 2, "tek uyarı + düğme");
  assert.equal(daha.children[1], b, "uyarı düğmenin üstünde");
  assert.equal(b.getAttribute("aria-describedby"), "gc-uyari-b2 gc-uyari-k2");
  assert.deepEqual(duy, ["Taslaklar alınamadı.", "Taslaklar alınamadı."]);
  api.k();
  assert.equal(daha.children.length, 1); assert.equal(b.hasAttribute("aria-describedby"), false);
});

/* ---------- 5) Süzgeç meşgul ---------- */
test("igux2 #5: istek sürerken liste meşgul; tür seçimi ve temizle 0 ms, yazarken 300 ms; AI Video kipi meşguliyeti kaldırır", () => {
  const iz = []; let gecikme = null;
  const D = { "#daha": new E("div"), "#daha-btn": new E("button"), "#daha-not": new E("p") };
  D["#daha-btn"].hidden = true; D["#daha-not"].textContent = "Başka taslak yok.";
  const f = new Function("istek", "taslakCevir", "$", "zaman", "gecmisCiz", "avCiz", "silGonder", "listeMesgul", "gecmisSonuc", "taslakGetir",
    "var q='',plat='hepsi',bitiyor=false,listeBit=false,gcBitOdak=false,secKip=false,secili={},secKayit=null,liste=[],dahaVar=false,gecmisIstek=0,ORNEK=false,araZ=null,sonSay='';\n" + kes(HESAP, "function yenile(") + "\nreturn {yenile:yenile,plat:function(v){plat=v}};");
  const api = f(null, null, (s) => D[s], (fn, ms) => { gecikme = ms; return 1; }, () => iz.push("ciz"), () => iz.push("av"), () => iz.push("sil"), (on) => iz.push("mesgul:" + on), () => {}, () => Promise.resolve({ _eski: true }));
  api.yenile(0);
  assert.deepEqual(iz, ["mesgul:true", "av"], "meşgul işareti istekten önce; igux5: yenileme silmeyi göndermez");
  assert.equal(gecikme, 0);
  assert.equal(D["#daha-btn"].hidden, false, "inceleme 3: yeni liste Daha eski düğmesini geri getirir");
  assert.equal(D["#daha-not"].textContent, "", "eski 'Başka taslak yok.' notu kalmaz");
  api.yenile(300); assert.equal(gecikme, 300);
  iz.length = 0; api.plat("aivideo"); api.yenile(0);
  assert.deepEqual(iz, ["mesgul:false", "ciz"]);
  const k = kes(HESAP, "function gecmisKur(");
  assert.ok(k.includes("q=this.value.trim().slice(0,100);yenile(300)"));
  assert.ok(k.includes("plat=v;if(v==='aivideo')bitiyor=false;turYaz();gcAdresYaz(true);yenile(0)"));
  assert.ok(k.includes("q='';plat='hepsi';bitiyor=false;$('#ara').value='';turYaz();gcAdresYaz(true);yenile(0);"));
});
test("igux2 CSS: iskelet satırı, meşgul soluk satırlar, çerçevesiz kart içi hata, sayaç satırı ayrılı; renk/sabit yok", () => {
  const kur = (sec) => { const m = CSS.match(new RegExp(sec.replace(/[[\]().*+?^$|\\]/g, "\\$&") + "\\{([^}]*)\\}")); assert.ok(m, sec); return m[1]; };
  /* igux6: iskelet satır ailesinin ızgarasında ("i t a" / "i m a"; ≤480 "i t a" / "i m m") */
  assert.equal(kur('body[data-sayfa="gecmis"] .st-icerik .kayit-iskelet'), 'display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"i t a" "i m a";align-items:center;gap:var(--s0) var(--s3);padding:var(--s2) var(--s4)');
  assert.equal(kur('body[data-sayfa="gecmis"] .st-icerik .kayit-iskelet+.kayit-iskelet'), "border-top:1px solid var(--line)");
  /* igux7: tarih grubu başlıkları da soluk */
  assert.equal(kur('body[data-sayfa="gecmis"] .st-icerik .kayitlar[aria-busy="true"]>:is(.gc-rows,.gc-uyari,.gc-grup)'), "opacity:.6;transition:opacity var(--ck-t-3)");
  assert.equal(kur('body[data-sayfa="gecmis"] .st-icerik .kayitlar[aria-busy="true"]'), "cursor:progress");
  assert.equal(kur('body[data-sayfa="gecmis"] .st-icerik .kayitlar[data-durum="hata"]'), "overflow:visible;border:0;border-radius:0;background:transparent");
  assert.ok(kur('body[data-sayfa="gecmis"] .st-icerik .sonuc-satir>.sonuc-say').startsWith("min-height:var(--ck-lh-12);"));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .suzgec .gc-tur-ac[aria-disabled="true"]{color:var(--ink3);cursor:not-allowed}'));
  /* inceleme 2 → igux6: iskelet nihai boyda — 32 px kutu, iki metin satırı, iki kontrol boyunda eylem; ≤480 satır gibi */
  assert.equal(kur('body[data-sayfa="gecmis"] .st-icerik .kayit-iskelet>.kayit-iskelet__i'), "grid-area:i;width:var(--s7);height:var(--s7);border-radius:var(--ck-r)");
  assert.equal(kur('body[data-sayfa="gecmis"] .st-icerik .kayit-iskelet>.kayit-iskelet__a'), "grid-area:a;width:calc(var(--s9) + var(--s4) + var(--s1) + var(--kontrol-k));height:var(--kontrol-k)");
  assert.ok(CSS.includes('  body[data-sayfa="gecmis"] .st-icerik .kayit-iskelet{grid-template-areas:"i t a" "i m m";row-gap:0;padding:var(--s1) var(--s3) var(--s-px3)}'));
  assert.ok(!/kayit-iskelet__(rozet|ac|eylem)/.test(CSS), "eski iskelet parçaları kalktı");
  /* inceleme 7: forced-colors'ta kilitli tür seçimi GrayText */
  assert.ok(CSS.includes('@media (forced-colors:active){body[data-sayfa="gecmis"] .st-icerik .suzgec .gc-tur-ac[aria-disabled="true"]{color:GrayText}}'));
  const blok = CSS.slice(CSS.indexOf("/* igux2 (bul 6.1)"), CSS.indexOf("/* igux6 (bul 1.1/1.4")).replace(/@media \([^)]*\)/g, "");
  assert.doesNotMatch(blok, /#[0-9a-f]{3,6}\b|rgb|\d+px(?!\s+solid)/i);
});
test("igux2 ?v (igux11 artırdı): smc-hesap.js f80 ve smc-hesap.css f55 Geçmiş TR + EN'de; eski sürüm yok", () => {
  for (const h of Object.values(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f122" defer></script>'));
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f76">'));
    assert.doesNotMatch(h, /smc-hesap\.js\?v=f(5[789]|6[0-6])"|smc-hesap\.css\?v=f(3[89]|4[0-7])"/);
  }
});
test("igux2 kaynak: Viral bayrağı, kilitliMi, fiyat/ödeme metni ve hak-cip.js bu fazın fonksiyonlarında yok", () => {
  const js = F("gecmisAc", "listeMesgul", "suzgecKilit", "tamSayfa", "gecmisSonuc", "gcUyari", "listeHata", "taslakYinele", "dahaUyariKaldir", "dahaHata", "gecmisYukle");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|ödeme|iyzico|hak-cip|smcHak/i);
});
