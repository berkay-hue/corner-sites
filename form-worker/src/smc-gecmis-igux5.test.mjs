// node --test src/smc-gecmis-igux5.test.mjs — İçerik geçmişi igux5: tek geri bildirim kalıbı — silme ve kopyalama kit toast'unda (YOL igux5).
// 1) Taslak silme ck.toast ile: {metin:'Taslak silindi.', tur:'basari', eylem:'Geri al', eylemFn, odakGeri}; #not'ta Geri al/Kapat yok (kayma 0).
//    Sunucu isteği (sözleşme aynı: POST /app/drafts/:id/delete) toast kapanınca, toast yokken yeni silmede ya da pagehide'da (keepalive) gider.
//    Liste yenilemesi (arama, süzgeç, Daha eski) silmeyi göndermez; bekleyen taslak gelen sayfadan süzülür. Art arda silmeler tek toast'ta
//    birikir ("{n} taslak silindi."); Geri al hepsini getirir. Sil → arama → Geri al taslağı geri getirir. Hata: satır geri gelir + hata toast'u.
// 2) Kopyalama: kart içi p.kart-durum[role=status] kalktı; başarıda ck.toast basari, hatada ck.toast hata + önizleme açılır ve metin Range ile
//    seçili gelir ("Kopyalanamadı; metin seçildi, Ctrl/⌘+C ile kopyala."). Tek kopyalama bildirimi (yenisi öncekini kapatır).
// + CSS (.kart-durum kalktı, Diğer sağda), EN dizeleri, kapsam, ?v.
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
const kesVar = (bas) => kes(HESAP, bas).slice(bas.length);
const EN = JSON.parse(kesVar("var EN="));
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");
const bekle = () => new Promise((r) => setTimeout(r, 0));

/* sahte öğe */
class E {
  constructor(tag = "div") { this.tagName = tag.toUpperCase(); this.attrs = {}; this.hidden = false; this.isConnected = true; this.dinle = {}; this.children = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f({})); }
  focus() { E.odak = this; }
}

/* sahte kit toast'u + MutationObserver: kapat() data-cikis koyar, gözlemcileri tetikler (kit 1.3.1 kapanış sırası); eylem = eylemFn + kapat,
   kapanınca odak o.odakGeri'ye (kit: odak toast içindeyken). */
function sahteKit() {
  const toastlar = [], gozler = [];
  class MO { constructor(cb) { this.cb = cb; this.h = []; gozler.push(this); } observe(t) { this.h.push(t); } disconnect() { this.kapali = true; } }
  const tetik = (el) => gozler.filter((g) => !g.kapali && g.h.some((x) => x === el || x === el.parentNode)).forEach((g) => g.cb([]));
  const bolge = new E("div");
  const ck = { toast(o) {
    const el = new E("div"); el.parentNode = bolge;
    const api = { el, o, kapandi: false, kapat(odak) { if (api.kapandi) return; api.kapandi = true; el.setAttribute("data-cikis", ""); if (odak) { const h = o.odakGeri; if (h) h.focus(); } tetik(el); el.isConnected = false; tetik(el); } };
    api.eylem = () => { o.eylemFn(); api.kapat(true); };
    toastlar.push(api); return api;
  } };
  return { ck, MO, toastlar, acik: () => toastlar.filter((x) => !x.kapandi) };
}

const LISTE = [
  { id: "9108", p: "linkedin", tur: "li", konu: "Kış kampanyası", metin: "LinkedIn metni" },
  { id: "9107", p: "instagram", tur: "caption", konu: "Kurabiye", metin: "IG açıklaması" },
  { id: "9106", p: "instagram", tur: "reels", konu: "Barista", metin: "Kanca" },
  { id: "9105", p: "blog", tur: "blog", konu: "Kahve nasıl saklanır?", metin: "Gövde" },
];
/* silme akışı sahte DOM'da: gecmisCiz yalnız satırların "Diğer" tetiklerini (data-diger) kurar; istek(u) yanıtı yanit(u) */
function kur({ dil = "tr", ornek = false, yanit = () => ({ _s: 200, ok: true }), kit = true, dahaVar = false } = {}) {
  const K = sahteKit(), kayit = { istek: [], fetch: [], odak: [], genel: [], bildir: [], ciz: 0 };
  const satir = new Map(), h1 = new E("h1"), kap = new E("div");
  const $ = (s) => { if (s === "#h-gecmis") return h1; if (s === "#kayitlar") return kap; const m = s.match(/^#kayitlar \[data-diger="(.+)"\]$/); return m ? satir.get(m[1]) || null : null; };
  const window = { ck: kit ? K.ck : null, MutationObserver: K.MO };
  const sunucu = { drafts: [], next: null };
  const f = new Function("d", "$", "EN", "dil", "ORNEK", "API", "window", "CSS", "kayit", "satir", "E", "yanit", "sunucu", "LISTE", "DAHA",
    "var liste=LISTE.map(function(x){return Object.assign({},x)}),q='',plat='hepsi',bitiyor=false,listeBit=false,gcBitOdak=false,secKip=false,secili={},secKayit=null,dahaVar=DAHA,bekleyen=[],gecmisIstek=0,PAD=" + kesVar("var PAD=") + "\n" +
    "function gecmisCiz(){kayit.ciz++;satir.forEach(function(e){e.isConnected=false});satir.clear();suzulmus().forEach(function(x){var e=new E('button');e.setAttribute('data-diger',x.id);satir.set(x.id,e)})}\n" +
    "function odakVer(l){kayit.odak.push(l);for(var i=0;i<l.length;i++){var e=typeof l[i]==='string'?$(l[i]):l[i];if(e){e.focus();return e}}return null}\n" +
    "function avSessiz(){kayit.sessiz=(kayit.sessiz||0)+1}function koru(k,f){f()}function genelHata(j){kayit.genel.push(j)}function bildir(tr,tur,p){kayit.bildir.push([t(tr,p),tur])}function tokenAl(){return 'tok'}\n" +
    "function fetch(u,o){kayit.fetch.push([u,o]);return Promise.resolve()}function istek(u,y,g){kayit.istek.push([u,y]);return Promise.resolve(u.indexOf('/app/drafts?')===0||u==='/app/drafts'?Object.assign({_s:200},sunucu):yanit(u))}\n" +
    "function taslakCevir(x){return {id:String(x.id),p:x.platform,tur:x.kind||'',konu:x.topic||'',metin:x.body||''}}\n" +
    "var silT=null,silNesil=0,gidenler=[],silSira=Promise.resolve();\n" +
    F("t", "LOC", "padAnahtar", "platUyar", "gcUyar", "bitiyorYaz", "bitiyorOdak", "bugunSilinir", "silinmeBilgi", "saatEk", "suzulmus", "digerSec", "bekleyenMi", "silAcik", "silAc", "silBildir", "silBitir", "silCikis", "geriYok", "geriAl", "geriKoy", "silYol", "gidenCikar", "silGonder", "silSirali", "taslakGetir", "sunucuBitiyor") +
    "\nreturn {silAc:silAc,silGonder:silGonder,silCikis:silCikis,getir:taslakGetir,liste:function(){return liste},bekleyen:function(){return bekleyen},q:function(v){q=v},plat:function(v){plat=v},bul:function(id){return liste.filter(function(x){return x.id===id})[0]}};");
  const api = f({ activeElement: null }, $, EN, dil, ornek, "https://api.x", window, { escape: (x) => x }, kayit, satir, E, yanit, sunucu, LISTE, dahaVar);
  return { api, K, kayit, satir, h1, sunucu };
}
const silYolu = (id) => "/app/drafts/" + id + "/delete";

/* ---------- 1) silme toast'u ---------- */
for (const dil of ["tr", "en"]) {
  const L = dil === "en" ? { sil: "Draft deleted.", iki: "2 drafts deleted.", geri: "Undo", alindi: "Draft restored.", iki_alindi: "2 drafts restored." }
    : { sil: "Taslak silindi.", iki: "2 taslak silindi.", geri: "Geri al", alindi: "Taslak geri alındı.", iki_alindi: "2 taslak geri alındı." };
  test(`igux5 #1 ${dil}: Sil → satır kalkar, kit toast'u "${L.sil}" + ${L.geri} (basari); istek yok; odak sonraki taslağın Diğer'ine`, () => {
    const { api, K, kayit, satir } = kur({ dil });
    api.silAc(api.bul("9107"));
    assert.deepEqual(api.liste().map((x) => x.id), ["9108", "9106", "9105"]);
    assert.equal(K.toastlar.length, 1);
    const o = K.toastlar[0].o;
    assert.equal(o.metin, L.sil); assert.equal(o.tur, "basari"); assert.equal(o.eylem, L.geri); assert.equal(typeof o.eylemFn, "function");
    assert.equal(o.sure, undefined, "eylemli toast kendiliğinden kapanmaz (kit varsayılanı)");
    assert.equal(o.odakGeri, satir.get("9106"), "× ile kapanırsa odak o an çizili sonraki Diğer");
    assert.equal(E.odak, satir.get("9106"), "odak sonraki taslağın Diğer tetiğinde");
    assert.deepEqual(kayit.istek, [], "toast açıkken istek gitmez");
    assert.deepEqual(kayit.bildir, [], "#not'a yazılmaz (sayfanın tepesinde şerit yok)");
    assert.equal(kayit.sessiz, 1, "sayaç sessiz güncellenir (tek duyuru toast'un)");
  });
  test(`igux5 #1 ${dil}: art arda silmeler tek toast'ta birikir ("${L.iki}"); Geri al ikisini eski yerlerine getirir, istek gitmez`, () => {
    const { api, K, kayit, satir } = kur({ dil });
    api.silAc(api.bul("9108")); api.silAc(api.bul("9106"));
    assert.equal(K.acik().length, 1, "eski toast kapandı, tek toast açık");
    assert.equal(K.acik()[0].o.metin, L.iki);
    assert.deepEqual(kayit.istek, [], "eski toast'un kapanması silmeyi göndermez");
    K.acik()[0].eylem();
    assert.deepEqual(api.liste().map((x) => x.id), ["9108", "9107", "9106", "9105"], "eski sıra");
    assert.deepEqual(api.bekleyen(), []);
    assert.deepEqual(kayit.istek, [], "Geri al sonrası da istek yok");
    assert.equal(K.toastlar[K.toastlar.length - 1].o.metin, L.iki_alindi);
    assert.equal(E.odak, satir.get("9108"), "odak ilk silinen (geri gelen) taslağın Diğer'inde (kit odakGeri)");
  });
  test(`igux5 #1 ${dil}: tek silmede Geri al "${L.alindi}" der`, () => {
    const { api, K } = kur({ dil });
    api.silAc(api.bul("9105")); K.acik()[0].eylem();
    assert.equal(K.toastlar[1].o.metin, L.alindi); assert.equal(K.toastlar[1].o.tur, "basari");
    assert.deepEqual(api.liste().map((x) => x.id), ["9108", "9107", "9106", "9105"]);
  });
}
test("igux5 #1: toast kapanınca (×, Esc, kit sınırı) bekleyen her taslak için silme isteği gider; sözleşme aynı (POST /app/drafts/:id/delete)", async () => {
  const { api, K, kayit } = kur();
  api.silAc(api.bul("9108")); api.silAc(api.bul("9107"));
  K.acik()[0].kapat(true);
  await bekle();
  assert.deepEqual(kayit.istek, [[silYolu("9108"), "POST"], [silYolu("9107"), "POST"]]);
  assert.deepEqual(api.bekleyen(), []);
  assert.deepEqual(api.liste().map((x) => x.id), ["9106", "9105"]);
  /* kapanış iki kez gözlense de (data-cikis + DOM'dan çıkış) tek gönderim */
  assert.equal(kayit.istek.length, 2);
  /* kapandıktan sonraki yeni silme yeni toast açar, öncekiler zaten gitti */
  api.silAc(api.bul("9106"));
  assert.equal(K.acik().length, 1); assert.equal(K.acik()[0].o.metin, "Taslak silindi.", "sayaç sıfırlandı");
});
test("igux5 #1: Sil → arama → Geri al taslağı geri getirir; liste yenilemesi silmeyi göndermez, bekleyen taslak gelen sayfadan süzülür", async () => {
  const { api, K, kayit, sunucu } = kur();
  api.silAc(api.bul("9108"));
  api.q("kış"); sunucu.drafts = [{ id: 9108, platform: "linkedin", kind: "li", topic: "Kış kampanyası", body: "LinkedIn metni" }, { id: 9001, platform: "blog", kind: "blog", topic: "Kış içecekleri", body: "x" }];
  await api.getir(false);
  assert.deepEqual(api.liste().map((x) => x.id), ["9001"], "sunucu henüz silmedi; bekleyen taslak listeye karışmaz");
  assert.deepEqual(kayit.istek.filter((x) => /delete/.test(x[0])), [], "arama silmeyi göndermedi");
  assert.equal(K.acik().length, 1, "Geri al hâlâ açık");
  K.acik()[0].eylem();
  assert.deepEqual(api.liste().map((x) => x.id), ["9108", "9001"], "aramaya uyan taslak kimlik sırasıyla geri geldi");
  assert.deepEqual(kayit.istek.filter((x) => /delete/.test(x[0])), []);
  /* aramaya uymayan taslak geri alınır (sunucuda duruyor) ama o anki listeye girmez */
  const b = kur();
  b.api.silAc(b.api.bul("9107")); b.api.q("kış"); b.sunucu.drafts = [{ id: 9001, platform: "blog", topic: "Kış", body: "" }]; await b.api.getir(false);
  b.K.acik()[0].eylem();
  assert.deepEqual(b.api.liste().map((x) => x.id), ["9001"]);
  assert.equal(E.odak, b.h1, "geri gelen görünmüyorsa odak sayfa başlığına (body'ye değil)");
  /* tür süzgeci de aynı kural */
  const c = kur();
  c.api.silAc(c.api.bul("9105")); c.api.plat("linkedin"); c.sunucu.drafts = [{ id: 9108, platform: "linkedin", topic: "Kış kampanyası", body: "" }]; await c.api.getir(false);
  c.K.acik()[0].eylem();
  assert.deepEqual(c.api.liste().map((x) => x.id), ["9108"], "blog taslağı LinkedIn süzgecine girmez");
});
test("igux5 #1: Daha eski (ekle) liste nesli değiştirmez — Geri al eski yere koyar; yüklü aralığın dışındaki eski taslak 'Daha eski' ile gelir", async () => {
  const { api, K, sunucu } = kur();
  api.silAc(api.bul("9107"));
  sunucu.drafts = [{ id: 9000, platform: "blog", topic: "Eski", body: "" }, { id: 9107, platform: "instagram", topic: "Kurabiye", body: "" }];
  await api.getir(true);
  assert.deepEqual(api.liste().map((x) => x.id), ["9108", "9106", "9105", "9000"], "bekleyen eski sayfadan da süzülür");
  K.acik()[0].eylem();
  assert.deepEqual(api.liste().map((x) => x.id), ["9108", "9107", "9106", "9105", "9000"]);
  const b = kur({ dahaVar: true });
  b.api.silAc(b.api.bul("9105")); b.api.q("a"); b.sunucu.drafts = [{ id: 9108, platform: "linkedin", topic: "Kış kampanyası", body: "a" }]; b.sunucu.next = 9108; await b.api.getir(false);
  b.K.acik()[0].eylem();
  assert.deepEqual(b.api.liste().map((x) => x.id), ["9108"], "yüklü aralığın altında ve daha sayfa varken eklenmez (Daha eski getirir)");
});
test("igux5 #1: sayfadan çıkarken (pagehide) bekleyen her taslak keepalive ile gider, toast kapanır; ÖRNEK'te istek yok", () => {
  const { api, kayit, K } = kur();
  api.silAc(api.bul("9108")); api.silAc(api.bul("9105"));
  api.silCikis();
  assert.equal(K.acik().length, 0, "geri önbellekten dönüşte işe yaramayan Geri al kalmaz");
  assert.deepEqual(kayit.istek, [], "kapanış ikinci (keepalive'sız) istek üretmez");
  assert.deepEqual(kayit.fetch.map((x) => x[0]), ["https://api.x" + silYolu("9108"), "https://api.x" + silYolu("9105")]);
  for (const [, o] of kayit.fetch) { assert.equal(o.keepalive, true); assert.equal(o.method, "POST"); assert.equal(o.headers.Authorization, "Bearer tok"); assert.equal(o.body, "{}"); }
  assert.ok(kes(HESAP, "function gecmisKur(").includes("window.addEventListener('pagehide',silCikis);"));
  const o = kur({ ornek: true });
  o.api.silAc(o.api.bul("9108")); o.K.acik()[0].kapat(true); o.api.silGonder(true);
  assert.deepEqual(o.kayit.istek, []); assert.deepEqual(o.kayit.fetch, []);
});
test("igux5 #1: silme hatası — satır listeye döner, tek hata toast'u (kod yok); ağda bağlantı cümlesi; 404 başarı; 401/403 sayfa düzeyi", async () => {
  let r = kur({ yanit: (u) => (u.includes("9108") ? { _s: 500, error: "internal" } : { _s: 404 }) });
  r.api.silAc(r.api.bul("9107")); r.api.silAc(r.api.bul("9108")); r.K.acik()[0].kapat(true); await bekle(); await bekle();
  assert.deepEqual(r.api.liste().map((x) => x.id), ["9108", "9106", "9105"], "404 (zaten silinmiş) başarı sayıldı ve gitti, 500 dönen geri geldi");
  let son = r.K.toastlar[r.K.toastlar.length - 1].o;
  assert.equal(son.tur, "hata"); assert.equal(son.metin, "1 taslak silindi. Taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.", "igux14: silinen sayılır");
  /* igux14 (Karar L): ilk hata sırayı durdurur — 500'den sonraki taslak gönderilmez, listeye döner */
  r = kur({ yanit: (u) => (u.includes("9108") ? { _s: 500, error: "internal" } : { _s: 200 }) });
  r.api.silAc(r.api.bul("9108")); r.api.silAc(r.api.bul("9107")); r.K.acik()[0].kapat(true); await bekle(); await bekle();
  assert.deepEqual(r.kayit.istek, [[silYolu("9108"), "POST"]], "kalan (9107) gönderilmedi");
  assert.deepEqual(r.api.liste().map((x) => x.id), ["9108", "9107", "9106", "9105"]);
  son = r.K.toastlar[r.K.toastlar.length - 1].o;
  assert.equal(son.metin, "2 taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.");
  assert.doesNotMatch(son.metin, /Kod|internal/, "kod toast metninde yok");
  r = kur({ dil: "en", yanit: () => ({ _s: 0 }) });
  r.api.silAc(r.api.bul("9108")); r.api.silAc(r.api.bul("9107")); r.K.acik()[0].kapat(true); await bekle(); await bekle();
  son = r.K.toastlar[r.K.toastlar.length - 1].o;
  assert.equal(son.metin, "2 drafts couldn’t be deleted and are back in the list. Check your connection and try again.");
  assert.deepEqual(r.api.liste().map((x) => x.id), ["9108", "9107", "9106", "9105"]);
  r = kur({ yanit: () => ({ _s: 401, error: "auth" }) });
  r.api.silAc(r.api.bul("9106")); r.K.acik()[0].kapat(true); await bekle(); await bekle();
  assert.equal(r.kayit.genel.length, 1, "oturum/izin hatası genelHata'ya (sayfa düzeyi)");
  assert.equal(r.K.toastlar.filter((x) => x.o.tur === "hata").length, 0);
  assert.equal(EN["Taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene."], "The draft couldn’t be deleted and is back in the list. Try again in a moment.");
  assert.equal(EN["{n} taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene."], "{n} drafts couldn’t be deleted and are back in the list. Try again in a moment.");
  assert.equal(EN["Taslak silinemedi, listeye geri eklendi. Bağlantını kontrol edip yeniden dene."], "The draft couldn’t be deleted and is back in the list. Check your connection and try again.");
});
test("igux5 inceleme: silme isteği sürerken gelen liste aynı taslağı getirirse hata yolu çift satır kurmaz (kimlikle bakılır); sayaç sessiz", async () => {
  let coz; const r = kur({ yanit: () => new Promise((y) => { coz = y; }) });
  r.api.silAc(r.api.bul("9108")); r.K.acik()[0].kapat(true); await bekle();
  const once = r.kayit.sessiz;
  r.sunucu.drafts = [{ id: 9108, platform: "linkedin", kind: "li", topic: "Kış kampanyası", body: "LinkedIn metni" }, { id: 9101, platform: "blog", topic: "Kış", body: "" }];
  r.api.q("kış"); await r.api.getir(false);
  assert.deepEqual(r.api.liste().map((x) => x.id), ["9101"], "igux14: istek yanıtlanana dek giden taslak da süzülür (sıra uzarken silinen satır geri görünmez)");
  coz({ _s: 500, error: "internal" }); await bekle(); await bekle();
  assert.deepEqual(r.api.liste().map((x) => x.id), ["9108", "9101"], "aynı taslak ikinci kez eklenmedi");
  assert.equal(r.kayit.sessiz, once + 1, "hata yolunda da sayaç sessiz (tek duyuru hata toast'unun)");
  assert.equal(r.K.toastlar[r.K.toastlar.length - 1].o.metin, "Taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.");
});
for (const dil of ["tr", "en"]) {
  const L = dil === "en"
    ? { s1: "Draft restored; clear the filters to see it.", s2: "2 drafts restored; clear the filters to see them.", d1: "Draft restored; use “Show older drafts” to see it.",
        h1: "The draft couldn’t be deleted; clear the filters to see it in the list. Try again in a moment.", h2: "2 drafts couldn’t be deleted; clear the filters to see them in the list. Check your connection and try again.",
        hd: "The draft couldn’t be deleted; use “Show older drafts” to see it in the list. Try again in a moment." }
    : { s1: "Taslak geri alındı; süzgeçleri temizleyince görünür.", s2: "2 taslak geri alındı; süzgeçleri temizleyince görünür.", d1: "Taslak geri alındı; “Daha eski taslakları göster” ile görünür.",
        h1: "Taslak silinemedi; süzgeçleri temizleyince listede görünür. Birazdan yeniden dene.", h2: "2 taslak silinemedi; süzgeçleri temizleyince listede görünür. Bağlantını kontrol edip yeniden dene.",
        hd: "Taslak silinemedi; “Daha eski taslakları göster” ile listede görünür. Birazdan yeniden dene." };
  test(`igux5 inceleme ${dil}: listeye girmeyen taslakta toast nerede görüneceğini söyler (Geri al ve silme hatası; süzgeç / Daha eski)`, async () => {
    const son = (K) => K.toastlar[K.toastlar.length - 1].o.metin;
    let r = kur({ dil });
    r.api.silAc(r.api.bul("9107")); r.api.q("kış"); r.sunucu.drafts = [{ id: 9001, platform: "blog", topic: "Kış", body: "" }]; await r.api.getir(false);
    r.K.acik()[0].eylem(); assert.equal(son(r.K), L.s1);
    r = kur({ dil });
    r.api.silAc(r.api.bul("9107")); r.api.silAc(r.api.bul("9106")); r.api.q("kış"); r.sunucu.drafts = [{ id: 9001, platform: "blog", topic: "Kış", body: "" }]; await r.api.getir(false);
    r.K.acik()[0].eylem(); assert.equal(son(r.K), L.s2);
    r = kur({ dil, dahaVar: true });
    r.api.silAc(r.api.bul("9105")); r.api.q("a"); r.sunucu.drafts = [{ id: 9108, platform: "linkedin", topic: "Kış kampanyası", body: "a" }]; r.sunucu.next = 9108; await r.api.getir(false);
    r.K.acik()[0].eylem(); assert.equal(son(r.K), L.d1);
    /* hata yolu: istek sürerken uymayan arama */
    let coz; r = kur({ dil, yanit: () => new Promise((y) => { coz = y; }) });
    r.api.silAc(r.api.bul("9107")); r.K.acik()[0].kapat(true); await bekle();
    r.api.q("kurabiyesiz"); r.sunucu.drafts = []; await r.api.getir(false);
    coz({ _s: 500 }); await bekle(); await bekle();
    assert.deepEqual(r.api.liste().map((x) => x.id), []); assert.equal(son(r.K), L.h1);
    r = kur({ dil, yanit: () => ({ _s: 0 }) });
    r.api.silAc(r.api.bul("9107")); r.api.silAc(r.api.bul("9106")); r.api.q("zzz"); r.sunucu.drafts = []; await r.api.getir(false);
    r.K.acik()[0].kapat(true); await bekle(); await bekle();
    assert.equal(son(r.K), L.h2);
    r = kur({ dil, dahaVar: true, yanit: () => ({ _s: 500 }) });
    r.api.silAc(r.api.bul("9105")); r.api.q("a"); r.sunucu.drafts = [{ id: 9108, platform: "linkedin", topic: "Kış kampanyası", body: "a" }]; r.sunucu.next = 9108; await r.api.getir(false);
    r.K.acik()[0].kapat(true); await bekle(); await bekle();
    assert.equal(son(r.K), L.hd);
    /* görünürse eski dize aynen */
    r = kur({ dil });
    r.api.silAc(r.api.bul("9108")); r.K.acik()[0].eylem(); assert.equal(son(r.K), dil === "en" ? "Draft restored." : "Taslak geri alındı.");
  });
}
test("igux5 #1: kit yoksa silme hemen gider ve #not'a yazılır (Geri al vaadi yok)", async () => {
  const { api, kayit } = kur({ kit: false });
  api.silAc(api.bul("9108")); await bekle();
  assert.deepEqual(kayit.istek, [[silYolu("9108"), "POST"]]);
  assert.deepEqual(kayit.bildir, [["Taslak silindi.", "ok"]]);
});
test("igux5 #1: eski #not Geri al/Kapat yolu ve dizeleri kalktı; AI silme (avBildir) aynı kalıpta kaldı", () => {
  assert.ok(!/geriAlKur|geriAlKaldir|data-geri-al|'Kapat'/.test(HESAP));
  for (const k of ["Kapat", "Bildirimi kapat ve silmeyi onayla", "Taslak silinemedi, listeye geri eklendi. (Kod: {k})"]) assert.ok(!Object.prototype.hasOwnProperty.call(EN, k), k);
  assert.equal(EN["{n} taslak silindi."], "{n} drafts deleted."); assert.equal(EN["{n} taslak geri alındı."], "{n} drafts restored.");
  assert.ok(kes(HESAP, "function avBildir(").includes("eylem:t('Geri al')"), "AI Video silmesi de kit eylemli toast'u");
  const sb = kes(HESAP, "function silBildir(");
  assert.ok(sb.includes("tur:'basari',eylem:t('Geri al')"));
  assert.ok(sb.includes("g.mo.observe(te,{attributes:true,attributeFilter:['data-cikis']})"), "kapanış kit data-cikis işaretinden (VPP kalıbı)");
  assert.ok(!/sure:/.test(sb), "süre verilmez: eylemli toast kendiliğinden kapanmaz (WCAG 2.2.1)");
});

/* ---------- 2) kopyalama ---------- */
/* igux6: gövde satırda yok; kopyalama hatasında satırın "Önizle" alanı açılır (onizleAc) ve kopyalanacak blok seçilir:
   açıklama (Açıklamayı kopyala) .gc-aciklama, tam gövde (Kopyala) .gc-govde */
function kopyaKur({ dil = "tr", ok = true, onizleYok = false, aciklamaYok = false, secimYok = false } = {}) {
  const K = sahteKit(), kayit = { duyur: [], aralik: [], acilan: [] };
  const a = new E("li"), P = new E("div"), govde = new E("div"), ack = new E("div");
  const $ = (s, kok) => { assert.equal(kok, P); return s === ".gc-govde" ? govde : s === ".gc-aciklama" ? (aciklamaYok ? null : ack) : null; };
  const secim = { removeAllRanges() { kayit.aralik.length = 0; }, addRange(r) { kayit.aralik.push(r); } };
  const window = { ck: K.ck, getSelection: () => (secimYok ? null : secim) };
  const d = { createRange: () => ({ selectNodeContents(n) { this.tum = n; } }) };
  const navigator = { clipboard: { writeText: () => ({ then: (y, n) => (ok ? y() : n()) }) } };
  const f = new Function("d", "$", "EN", "dil", "window", "navigator", "kayit", "P", "onizleYok",
    "var kopyaT=null;function mesgulDuyur(tr){kayit.duyur.push(tr)}function onizleAc(li,ac){kayit.acilan.push([li,ac]);return onizleYok?null:P}\n" + F("t", "kopyaBildir", "metinSec", "kopyala") + "\nreturn kopyala;");
  return { kopyala: f(d, $, EN, dil, window, navigator, kayit, P, onizleYok), K, kayit, a, govde, ack };
}
test("igux5 #2: başarıda ck.toast basari ('Kopyalandı.' / 'Açıklama kopyalandı.'); önizleme açılmaz, seçim yok; yenisi öncekini kapatır", () => {
  const r = kopyaKur();
  r.kopyala("tam metin", r.a);
  assert.deepEqual(r.K.toastlar.map((x) => [x.o.metin, x.o.tur]), [["Kopyalandı.", "basari"]]);
  assert.equal(r.kayit.acilan.length, 0, "igux6: Önizle açılmaz"); assert.equal(r.kayit.aralik.length, 0);
  r.kopyala("Cumartesi gel.", r.a, "Açıklama kopyalandı.");
  assert.equal(r.K.toastlar[0].kapandi, true, "önceki kopyalama toast'u kapandı");
  assert.deepEqual(r.K.acik().map((x) => x.o.metin), ["Açıklama kopyalandı."]);
  const e = kopyaKur({ dil: "en" }); e.kopyala("x", e.a);
  assert.equal(e.K.toastlar[0].o.metin, "Copied.");
});
test("igux5 #2 (igux6): hatada ck.toast hata + satırın Önizle alanı açılır + kopyalanacak blok seçili (açıklama ayrı blokta)", () => {
  const r = kopyaKur({ ok: false });
  r.kopyala("Cumartesi gel.", r.a, "Açıklama kopyalandı.");
  assert.deepEqual(r.kayit.acilan, [[r.a, true]], "Önizle açıldı (kapalıysa açar, açıksa açık kalır)");
  assert.equal(r.kayit.aralik.length, 1);
  assert.equal(r.kayit.aralik[0].tum, r.ack, "yalnız açıklama bloğu seçili");
  assert.deepEqual(r.K.toastlar.map((x) => [x.o.metin, x.o.tur]), [["Kopyalanamadı; metin seçildi, Ctrl/⌘+C ile kopyala.", "hata"]]);
  /* tam gövde (Kopyala): gövde bloğu */
  const t2 = kopyaKur({ ok: false }); t2.kopyala("tam", t2.a);
  assert.equal(t2.kayit.aralik[0].tum, t2.govde);
  /* açıklama bloğu yoksa (beklenmez) gövde seçilir */
  const t3 = kopyaKur({ ok: false, aciklamaYok: true }); t3.kopyala("x", t3.a, "Açıklama kopyalandı.");
  assert.equal(t3.kayit.aralik[0].tum, t3.govde);
  /* seçim kurulamazsa ya da önizleme yoksa eski "elle kopyala" cümlesi (yanlış vaat yok) */
  const t4 = kopyaKur({ ok: false, secimYok: true }); t4.kopyala("x", t4.a);
  assert.equal(t4.K.toastlar[0].o.metin, "Kopyalanamadı. Metni seçip elle kopyala.");
  const t5 = kopyaKur({ ok: false, onizleYok: true }); t5.kopyala("x", t5.a);
  assert.equal(t5.K.toastlar[0].o.metin, "Kopyalanamadı. Metni seçip elle kopyala.");
  /* yeni hata toast'u eskisini kapatır (kalıcı toast'lar birikmez) */
  r.kopyala("Cumartesi gel.", r.a);
  assert.equal(r.K.acik().length, 1);
  const e = kopyaKur({ dil: "en", ok: false }); e.kopyala("x", e.a);
  assert.equal(e.K.toastlar[0].o.metin, "Couldn’t copy; the text is selected, press Ctrl/⌘+C to copy it.");
});
test("igux5 #2: kart içi p.kart-durum[role=status] kalktı (JS + CSS); Diğer dar ekranda da sağda; liste içinde role=status yok", () => {
  assert.ok(!/kart-durum/.test(HESAP), "J'de kart-durum yok");
  assert.ok(!/kart-durum/.test(CSS), "C'de kart-durum kuralı yok");
  /* igux6: Diğer satır ailesinin eylem kutusunda (.rw-a, sağ sütun) sonda; kutu tek satır */
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows .rw-a{flex-wrap:nowrap;gap:var(--s1);margin:0}'));
  /* igux7: satır satirKur’da kurulur (gecmisCiz ve "Daha eski" aynı yol) */
  const c = kes(HESAP, "function gecmisCiz(") + kes(HESAP, "function satirKur(");
  assert.ok(!/role:'status'/.test(c));
  assert.ok(c.includes("kopyala(x.metin,li)") && c.includes("digerMenu(x,konu,tid,sh,li)"));
  assert.ok(kes(HESAP, "function digerMenu(").includes("kopyala(ac,a,'Açıklama kopyalandı.')"));
  /* sayfa düzeyi #not yerinde (yalnız sayfa iletileri) */
  for (const H of Object.values(SAYFA)) assert.ok(H.includes('<div id="not" class="bildirim" role="status" aria-live="polite"></div>'));
});

/* ---------- kapsam, ?v ---------- */
test("igux5: yeni fonksiyonlarda Viral bayrağı, kilitliMi, fiyat/ödeme, satır içi stil ya da HTML dizesi yok; hak-cip.js'e dokunulmaz", () => {
  const js = F("kopyaBildir", "metinSec", "kopyala", "bekleyenMi", "silAcik", "silAc", "silBildir", "silBitir", "silCikis", "geriYok", "geriAl", "geriKoy", "silYol", "silGonder");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|ödeme|iyzico|smcHak|innerHTML|insertAdjacentHTML|\.style\b/i);
});
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux5 ?v ${d} (igux11 artırdı): smc-hesap.js f80, smc-hesap.css f55; eski sürüm yok`, () => {
    assert.ok(H.includes('<script src="/assets/smc-hesap.js?v=f116" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f75">'));
    assert.doesNotMatch(H, /smc-hesap\.js\?v=f6[4567]"|smc-hesap\.css\?v=f4[5678]"/);
  });
}
