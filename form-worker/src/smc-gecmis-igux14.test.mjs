// node --test src/smc-gecmis-igux14.test.mjs — İçerik geçmişi igux14: seçim kipi ve toplu silme (YOL igux14; yeniden 7.1; Karar L). Ağ yok.
// 1) Başlıkta btn-hafif "Seç" (aria-pressed; taslak satırı yokken yeri ayrılı ve görünmez). Açıkken satırlarda kit ck-onay (satırın tamamı etiket:
//    tıklama seçer, açmaz; Space kutuyu değiştirir), Kopyala/Diğer yok. Liste altında yapışkan çubuk (Kütüphane vk-secbar kalıbı) "{n} seçili ·
//    Sil · Vazgeç"; sayı kitin ortak duyurusuyla ("{n} seçili"). Esc (ckOdak.aciklik) ve Vazgeç kipten çıkar, odak "Seç"e. Görünmeyen seçim düşer.
// 2) Toplu silme igux5 silmesi: iyimser kaldırma + tek "Geri al" toast'u (açık toast'a birikir); Geri al hepsini eski yerlerine koyar, istek yok.
// 3) Sunucu: toplu uç yok (Karar L) — mevcut tekil POST /app/drafts/:id/delete istekleri SIRALI (aynı anda en çok 1); toplu silmeler zincirde.
//    Yarıda hata: kalanlar gönderilmez, hatalıyla listeye döner; silinenler toast'ta sayılır. Sıra sürerken liste yenilemesi gidenleri süzer.
//    Sayfadan çıkışta sırada kalanlar keepalive ile gider, sıra onları atlar.
// + HTML (TR + EN), CSS (yapışkan çubuk alt güvenli alan + alt sekme + toast payı, 44 px, forced-colors), EN, kapsam, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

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

/* sahte öğe: sınıf listesi, öznitelik, olay, odak */
class E {
  constructor(tag = "div", id = "") { this.tagName = tag.toUpperCase(); this.id = id; this.attrs = {}; this.hidden = false; this.isConnected = true; this.dinle = {}; this.cls = new Set(); this.textContent = "";
    const s = this.cls; this.classList = { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c), toggle: (c, on) => { const v = on === undefined ? !s.has(c) : !!on; if (v) s.add(c); else s.delete(c); return v; } }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  get disabled() { return this.hasAttribute("disabled"); }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  yay(t, e) { (this.dinle[t] || []).forEach((f) => f(e || { target: this })); }
  click() { this.yay("click", { target: this }); }
  focus() { E.odak = this; }
  matches(s) { return s === "input[data-sec]" && this.tagName === "INPUT" && this.hasAttribute("data-sec"); }
  closest(s) { return s === ".kayit" ? this.li || null : null; }
}

/* sahte kit toast'u + MutationObserver (igux5 testiyle aynı): kapat() data-cikis koyar, gözlemcileri tetikler; eylem = eylemFn + kapat */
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

const tasl = (n, bas = 9100) => Array.from({ length: n }, (_, i) => ({ id: String(bas + n - i), p: i % 2 ? "blog" : "linkedin", tur: i % 2 ? "blog" : "li", konu: "Taslak " + (bas + n - i), metin: "Gövde " + i }));
/* seçim + silme akışı sahte DOM'da. gecmisCiz: satır başına "Diğer" tetiği (data-diger) ve seçim kipinde kutu (input[data-sec]) kurar,
   gerçek sırayla (secAyikla → satırlar → secDurum). yanit(u) istek yanıtı (Promise olabilir). */
function kur({ dil = "tr", liste0 = tasl(4), yanit = () => ({ _s: 200, ok: true }), kit = true, odakKit = true } = {}) {
  const K = sahteKit(), kayit = { istek: [], fetch: [], genel: [], bildir: [], duyuru: [], aciklik: [], ciz: 0 };
  const satir = new Map(), kutu = new Map(), h1 = new E("h1", "h-gecmis"), kap = new E("div", "kayitlar");
  const D = { secAc: new E("button", "gc-sec-ac"), bar: new E("div", "gc-secbar"), sayi: new E("p", "gc-sec-sayi"), sil: new E("button", "gc-sec-sil"), vaz: new E("button", "gc-sec-vaz") };
  D.secAc.classList.add("gc-sec-ac--yok"); D.bar.hidden = true; D.sil.setAttribute("disabled", "");
  const id2 = { "#h-gecmis": h1, "#kayitlar": kap, "#gc-sec-ac": D.secAc, "#gc-secbar": D.bar, "#gc-sec-sayi": D.sayi, "#gc-sec-sil": D.sil, "#gc-sec-vaz": D.vaz };
  const $ = (s, kok) => { if (kok === kap && s === ".kayit") return satir.size ? [...satir.values()][0] : null; if (id2[s]) return id2[s];
    const m = s.match(/^#kayitlar \[data-diger="(.+)"\]$/); return m ? satir.get(m[1]) || null : null; };
  const window = { ck: kit ? K.ck : null, MutationObserver: K.MO, ckDuyur: (m) => kayit.duyuru.push(m),
    ckOdak: odakKit ? { aciklik: (t, p, o) => { const k = { t, p, o, acik: true }; kayit.aciklik.push(k); return () => { k.acik = false; }; } } : null };
  const sunucu = { drafts: [], next: null };
  const f = new Function("d", "$", "EN", "dil", "ORNEK", "API", "window", "CSS", "kayit", "satir", "kutu", "E", "kap", "yanit", "sunucu", "LISTE",
    "var liste=LISTE.map(function(x){return Object.assign({},x)}),q='',plat='hepsi',bitiyor=false,listeBit=false,gcBitOdak=false,dahaVar=false,bekleyen=[],gecmisIstek=0,PAD=" + kesVar("var PAD=") + "\n" +
    "function gecmisCiz(){kayit.ciz++;var f=suzulmus(),sn=secSay();if(secKip)secAyikla(f);satir.forEach(function(e){e.isConnected=false});satir.clear();kutu.clear();" +
    "f.forEach(function(x){var li=new E('li');var e=new E('button');e.setAttribute('data-diger',x.id);e.li=li;satir.set(x.id,e);" +
    "if(secKip){var c=new E('input');c.setAttribute('data-sec',x.id);c.checked=secili[x.id]===1;c.li=li;kutu.set(x.id,c)}});secDurum(secKip&&secSay()!==sn)}\n" +
    "function odakVer(l){for(var i=0;i<l.length;i++){var e=typeof l[i]==='string'?$(l[i]):l[i];if(e){e.focus();return e}}return null}\n" +
    "function avSessiz(){kayit.sessiz=(kayit.sessiz||0)+1}function koru(k,f){f()}function genelHata(j){kayit.genel.push(j)}function bildir(tr,tur,p){kayit.bildir.push([t(tr,p),tur])}function tokenAl(){return 'tok'}function mesgulDuyur(m){kayit.duyuru.push('yedek:'+m)}\n" +
    "function fetch(u,o){kayit.fetch.push([u,o]);return Promise.resolve()}function istek(u,y,g){kayit.istek.push([u,y]);return Promise.resolve(u.indexOf('/app/drafts?')===0||u==='/app/drafts'?Object.assign({_s:200},sunucu):yanit(u))}\n" +
    "function taslakCevir(x){return {id:String(x.id),p:x.platform,tur:x.kind||'',konu:x.topic||'',metin:x.body||''}}\n" +
    "var silT=null,silNesil=0,gidenler=[],silSira=Promise.resolve(),secKip=false,secili={},secKayit=null;\n" +
    F("t", "LOC", "padAnahtar", "platUyar", "gcUyar", "bugunSilinir", "silinmeBilgi", "saatEk", "suzulmus", "digerSec", "bekleyenMi", "silAcik", "silAc", "secSil", "silBildir", "silBitir", "silCikis",
      "geriYok", "geriAl", "geriKoy", "silYol", "gidenCikar", "silGonder", "silSirali", "taslakGetir", "sunucuBitiyor", "secB", "secSay", "secDuyur", "secAyikla", "secKapat", "secAyarla", "secDurum", "secKur") +
    "\nsecKur();gecmisCiz();" +
    "return {ciz:gecmisCiz,silAc:silAc,secSil:secSil,silCikis:silCikis,getir:taslakGetir,secAyarla:secAyarla,liste:function(){return liste},bekleyen:function(){return bekleyen},gidenler:function(){return gidenler}," +
    "secKip:function(){return secKip},secili:function(){return Object.keys(secili)},q:function(v){q=v},plat:function(v){plat=v},bul:function(id){return liste.filter(function(x){return x.id===id})[0]}};");
  const api = f({ activeElement: null }, $, EN, dil, false, "https://api.x", window, { escape: (x) => x }, kayit, satir, kutu, E, kap, yanit, sunucu, liste0);
  /* kullanıcı: satır tıklaması (etiket kaplaması) ya da Space = kutu değişir + change olayı kapta */
  const isaretle = (...ids) => ids.forEach((id) => { const c = kutu.get(id); assert.ok(c, "kutu yok: " + id); c.checked = !c.checked; kap.yay("change", { target: c }); });
  return { api, K, kayit, satir, kutu, h1, kap, D, sunucu, isaretle };
}
const silYolu = (id) => "/app/drafts/" + id + "/delete";
const ids = (l) => l.map((x) => x.id);

/* ---------- 1) seçim kipi ---------- */
for (const dil of ["tr", "en"]) {
  const L = dil === "en" ? { ac: "Selection is on. Tick the drafts you want to delete.", s0: "0 selected", s2: "2 selected" } : { ac: "Seçim açık. Silmek istediğin taslakları işaretle.", s0: "0 seçili", s2: "2 seçili" };
  test(`igux14 #1 ${dil}: "Seç" kipi açar — aria-pressed, çubuk görünür, "${L.s0}", Sil kapalı, Esc zincirine kayıt, duyuru; kutu değişince "${L.s2}" duyurulur`, () => {
    const r = kur({ dil });
    assert.equal(r.D.secAc.classList.contains("gc-sec-ac--yok"), false, "taslak varken Seç görünür");
    assert.equal(r.D.secAc.getAttribute("aria-pressed"), "false"); assert.equal(r.D.bar.hidden, true);
    r.D.secAc.click();
    assert.equal(r.api.secKip(), true); assert.equal(r.D.secAc.getAttribute("aria-pressed"), "true");
    assert.equal(r.D.bar.hidden, false); assert.equal(r.D.sayi.textContent, L.s0); assert.equal(r.D.sil.disabled, true, "seçim yokken Sil kapalı");
    assert.equal(r.kutu.size, 4, "her satırda kutu"); assert.deepEqual(r.kayit.duyuru, [L.ac]);
    assert.equal(r.kayit.aciklik.length, 1); assert.equal(r.kayit.aciklik[0].t, r.D.secAc, "Esc sonrası odak tetiğe (Seç)"); assert.equal(r.kayit.aciklik[0].p, r.D.bar);
    assert.equal(r.kayit.aciklik[0].o.acikMi(), true);
    r.isaretle("9104", "9102");
    assert.deepEqual(r.api.secili().sort(), ["9102", "9104"]); assert.equal(r.D.sayi.textContent, L.s2); assert.equal(r.D.sil.disabled, false);
    assert.equal(r.kayit.duyuru[r.kayit.duyuru.length - 1], L.s2, "ortak duyuru bölgesi (liste içinde role=status yok)");
    assert.equal(r.kutu.get("9104").li.classList.contains("kayit--secili"), true);
    r.isaretle("9104");
    assert.deepEqual(r.api.secili(), ["9102"]); assert.equal(r.kutu.get("9104").li.classList.contains("kayit--secili"), false);
    assert.deepEqual(r.kayit.istek, [], "seçmek istek atmaz");
  });
}
test("igux14 #1: Esc (aciklik kapat) ve Vazgeç kipten çıkar — seçim sıfırlanır, çubuk gizli, kayıt silinir, odak Seç'te; Seç'e yeniden basmak da kapatır", () => {
  let r = kur(); r.D.secAc.click(); r.isaretle("9103");
  r.kayit.aciklik[0].o.kapat();
  assert.equal(r.api.secKip(), false); assert.deepEqual(r.api.secili(), []); assert.equal(r.D.bar.hidden, true);
  assert.equal(r.D.secAc.getAttribute("aria-pressed"), "false"); assert.equal(r.kayit.aciklik[0].acik, false, "Esc zincirinden çıktı");
  assert.equal(E.odak, r.D.secAc); assert.equal(r.kutu.size, 0, "satırlar normal çizildi (kutu yok)");
  r = kur(); r.D.secAc.click(); r.isaretle("9101"); E.odak = null;
  r.D.vaz.click();
  assert.equal(r.api.secKip(), false); assert.equal(E.odak, r.D.secAc, "Vazgeç → odak Seç");
  r.D.secAc.click(); assert.equal(r.api.secKip(), true); r.D.secAc.click(); assert.equal(r.api.secKip(), false, "Seç aç/kapa düğmesi");
  /* kitsiz (ckOdak yok): kip yine açılır, Vazgeç kapatır */
  r = kur({ odakKit: false }); r.D.secAc.click(); assert.equal(r.api.secKip(), true); r.D.vaz.click(); assert.equal(r.api.secKip(), false);
});
test("igux14 #1: seçim yalnız görünen satırlarda — arama/süzgeç yeniden çizince görünmeyen seçim düşer (görünmeyen taslak silinmez); taslak kalmazsa Seç gizlenir, kip kapanır", async () => {
  const r = kur(); r.D.secAc.click(); r.isaretle("9104", "9101");
  r.api.plat("linkedin"); r.api.ciz();
  assert.deepEqual([...r.kutu.keys()], ["9104", "9102"], "süzgeç yalnız LinkedIn taslaklarını gösteriyor");
  assert.deepEqual(r.api.secili(), ["9104"], "görünmeyen 9101 seçimden düştü");
  assert.equal(r.D.sayi.textContent, "1 seçili", "sayı görünen seçimle aynı");
  assert.equal(r.kayit.duyuru[r.kayit.duyuru.length - 1], "1 seçili", "inceleme 3: düşen seçim duyuruldu");
  const dn = r.kayit.duyuru.length; r.api.ciz(); assert.equal(r.kayit.duyuru.length, dn, "sayı aynıysa yeniden çizim susar");
  r.D.sil.click();
  assert.equal(r.K.toastlar[0].o.metin, "Taslak silindi.", "tek taslakta igux5 cümlesi");
  r.api.plat("hepsi"); r.api.ciz();
  assert.deepEqual(ids(r.api.liste()), ["9103", "9102", "9101"], "görünmeyen taslak silinmedi");
  r.api.secAyarla(true); r.api.secAyarla(true); assert.equal(r.kayit.aciklik.filter((k) => k.acik).length, 1, "açıkken yeniden açmak ikinci kayıt kurmaz");
  const sb = kes(HESAP, "function gecmisCiz(");
  assert.ok(sb.includes("var sn=secSay();if(secKip)secAyikla(f);gcGun=gunAnahtar();satirEkle(kap,f);"), "her çizimde görünmeyen seçim düşer");
  assert.ok(sb.includes("digerBagla(kap);bitiyorYaz(f);secDurum(secKip&&secSay()!==sn);"), "inceleme 3: düşen seçim duyurulur");
  /* boş liste: Seç görünmez (yer ayrılı), kip kapanır */
  const b = kur({ liste0: [] });
  assert.equal(b.D.secAc.classList.contains("gc-sec-ac--yok"), true);
  b.D.secAc.click(); assert.equal(b.D.bar.hidden, true, "taslak yokken çubuk açılmaz (kip secDurum'da kapanır)"); assert.equal(b.api.secKip(), false);
  assert.ok(kes(HESAP, "function listeHata(").includes("bitiyorYaz();secDurum();"), "liste hatasında Seç gizli, kip kapalı");
  assert.ok(kes(HESAP, "function gecmisEkle(").includes("bitiyorYaz();secDurum();"), "Daha eski eklemesinde çubuk sayısı güncel");
});
test("igux14 inceleme 2: arama/süzgeç listeyi boşaltınca kip açık kalır (0 seçili, Seç görünür); temizlenince kutular geri gelir. Gerçek boşta ve hatada kapanır", () => {
  const r = kur(); r.D.secAc.click(); r.isaretle("9104", "9103");
  r.api.plat("instagram"); r.api.ciz();
  assert.equal(r.kutu.size, 0); assert.equal(r.api.secKip(), true, "eşleşmesiz süzgeç kipi kapatmaz");
  assert.equal(r.D.secAc.getAttribute("aria-pressed"), "true"); assert.equal(r.D.secAc.classList.contains("gc-sec-ac--yok"), false, "Seç görünür (kipten çıkılabilir)");
  assert.equal(r.D.bar.hidden, false); assert.equal(r.D.sayi.textContent, "0 seçili"); assert.equal(r.D.sil.disabled, true);
  assert.equal(r.kayit.duyuru[r.kayit.duyuru.length - 1], "0 seçili", "düşen seçim duyuruldu");
  r.api.plat("hepsi"); r.api.ciz();
  assert.equal(r.api.secKip(), true); assert.equal(r.kutu.size, 4, "süzgeç temizlenince kutular geri");
  /* canlı arama: sunucu eşleşmesiz liste döndürür (q dolu) */
  const bos = r.api.liste().splice(0); r.api.q("zzzzqq"); r.api.ciz(); assert.equal(r.api.secKip(), true, "eşleşmesiz ara sonuç kipi kapatmaz");
  r.api.q(""); r.api.liste().push(...bos); r.api.plat("instagram"); r.api.ciz();
  r.D.vaz.click(); assert.equal(r.api.secKip(), false); assert.equal(r.D.secAc.classList.contains("gc-sec-ac--yok"), true, "kip kapanınca boş süzgeçte Seç gizli");
  const g = kur({ liste0: tasl(1) }); g.D.secAc.click(); g.isaretle("9101"); g.D.sil.click();
  assert.equal(g.api.secKip(), false, "gerçek boşta kip kapalı");
  const sd = kes(HESAP, "function secDurum(");
  assert.ok(sd.includes("suzBos=ciz&&!var_&&(!!q||plat!=='hepsi'||bitiyor);if(!var_&&!suzBos&&secKip)secKapat();"), "hata (data-durum) ve gerçek boş kipi kapatır");
});
test("igux14 inceleme 1: kip açılınca ilk taslak satırı görüşe gelir (nearest; üstteki AI Video bölümü dar ekranda itebilir), odak Seç'te kalır", () => {
  const sa = kes(HESAP, "function secAyarla(");
  assert.ok(sa.includes("var r0=$('#kayitlar .kayit');if(r0&&typeof r0.scrollIntoView==='function')r0.scrollIntoView({block:'nearest'})"));
  assert.ok(sa.indexOf("gecmisCiz();secDuyur(") < sa.indexOf("scrollIntoView"), "çizimden (çubuk görünür, scroll-padding geçerli) sonra");
  assert.ok(!/smooth|\.focus\(/.test(sa.slice(sa.indexOf("secKip=true"))), "anlık kaydırma; odak taşınmaz");
});

/* ---------- 2) toplu silme = igux5 silmesi ---------- */
for (const dil of ["tr", "en"]) {
  const L = dil === "en" ? { uc: "3 drafts deleted.", geri: "Undo", alindi: "3 drafts restored.", dort: "4 drafts deleted." } : { uc: "3 taslak silindi.", geri: "Geri al", alindi: "3 taslak geri alındı.", dort: "4 taslak silindi." };
  test(`igux14 #2 ${dil}: Sil → seçilenler kalkar, tek toast "${L.uc}" + ${L.geri}; istek yok; kip kapanır, odak Seç; Geri al hepsini eski yerlerine koyar`, () => {
    const r = kur({ dil, liste0: tasl(6) });
    r.D.secAc.click(); r.isaretle("9105", "9103", "9101");
    r.D.sil.click();
    assert.deepEqual(ids(r.api.liste()), ["9106", "9104", "9102"]);
    assert.equal(r.K.toastlar.length, 1); const o = r.K.toastlar[0].o;
    assert.equal(o.metin, L.uc); assert.equal(o.tur, "basari"); assert.equal(o.eylem, L.geri); assert.equal(o.sure, undefined, "eylemli toast kendiliğinden kapanmaz");
    assert.deepEqual(r.kayit.istek, [], "toast açıkken istek yok (igux5)");
    assert.equal(r.api.secKip(), false); assert.equal(r.D.bar.hidden, true); assert.equal(r.kayit.aciklik[0].acik, false);
    assert.equal(E.odak, r.D.secAc, "odak Seç düğmesinde"); assert.equal(o.odakGeri, r.D.secAc, "× ile kapanınca da Seç");
    assert.equal(r.kayit.sessiz, 1, "sayaç sessiz (tek duyuru toast'un)");
    r.K.acik()[0].eylem();
    assert.deepEqual(ids(r.api.liste()), ["9106", "9105", "9104", "9103", "9102", "9101"], "eski sıra");
    assert.deepEqual(r.api.bekleyen(), []); assert.deepEqual(r.kayit.istek, []);
    assert.equal(r.K.toastlar[1].o.metin, L.alindi);
    assert.equal(E.odak, r.satir.get("9105"), "odak ilk silinenin Diğer'inde");
  });
  test(`igux14 #2 ${dil}: açık tekil silme toast'una birikir ("${L.dort}"), tek toast; Geri al dördünü getirir`, () => {
    const r = kur({ dil, liste0: tasl(6) });
    r.api.silAc(r.api.bul("9106"));
    r.D.secAc.click(); r.isaretle("9104", "9102", "9101"); r.D.sil.click();
    assert.equal(r.K.acik().length, 1); assert.equal(r.K.acik()[0].o.metin, L.dort);
    assert.deepEqual(r.kayit.istek, [], "eski toast'un kapanması silmeyi göndermez");
    r.K.acik()[0].eylem();
    assert.deepEqual(ids(r.api.liste()), ["9106", "9105", "9104", "9103", "9102", "9101"]);
  });
}
test("igux14 #2: 20 seçili → tek toast; Geri al 20'sini geri koyar (istek 0); seçim yokken Sil bir şey yapmaz", () => {
  const r = kur({ liste0: tasl(25) });
  r.D.secAc.click(); const s = ids(r.api.liste()).slice(2, 22); r.isaretle(...s);
  assert.equal(r.D.sayi.textContent, "20 seçili");
  r.D.sil.click();
  assert.equal(r.K.toastlar.length, 1); assert.equal(r.K.toastlar[0].o.metin, "20 taslak silindi.");
  assert.equal(r.api.liste().length, 5);
  r.K.acik()[0].eylem();
  assert.deepEqual(ids(r.api.liste()), ids(tasl(25))); assert.deepEqual(r.kayit.istek, []);
  const b = kur(); b.D.secAc.click(); b.api.secSil(); assert.equal(b.K.toastlar.length, 0); assert.equal(b.api.liste().length, 4);
});

/* ---------- 3) sıralı istekler, yarıda hata ---------- */
test("igux14 #3: toast kapanınca 20 istek SIRALI — aynı anda en çok 1, liste sırasıyla; sözleşme aynı (POST /app/drafts/:id/delete)", async () => {
  const cozucu = []; let ucus = 0, enCok = 0;
  const r = kur({ liste0: tasl(20), yanit: () => { ucus++; enCok = Math.max(enCok, ucus); return new Promise((y) => cozucu.push(() => { ucus--; y({ _s: 200 }); })); } });
  r.D.secAc.click(); r.isaretle(...ids(r.api.liste())); r.D.sil.click();
  r.K.acik()[0].kapat(true); await bekle();
  assert.equal(r.kayit.istek.length, 1, "ilk istek yanıtlanmadan ikincisi gitmez");
  assert.equal(r.api.gidenler().length, 20);
  for (let i = 0; i < 20; i++) { cozucu[i](); await bekle(); }
  assert.equal(enCok, 1);
  assert.deepEqual(r.kayit.istek, ids(tasl(20)).map((id) => [silYolu(id), "POST"]));
  assert.deepEqual(r.api.gidenler(), []); assert.deepEqual(r.api.liste(), []);
  assert.equal(r.K.toastlar.filter((x) => x.o.tur === "hata").length, 0);
});
for (const dil of ["tr", "en"]) {
  const L = dil === "en"
    ? { k: "5 drafts deleted. 15 drafts couldn’t be deleted and are back in the list. Try again in a moment.", ag: "1 draft deleted. 2 drafts couldn’t be deleted and are back in the list. Check your connection and try again." }
    : { k: "5 taslak silindi. 15 taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.", ag: "1 taslak silindi. 2 taslak silinemedi, listeye geri eklendi. Bağlantını kontrol edip yeniden dene." };
  test(`igux14 #3 ${dil}: yarıda hata — 6. istek 500: kalanlar gönderilmez, 15'i eski sırasıyla geri gelir, silinen 5 toast'ta sayılır (kod yok)`, async () => {
    let n = 0;
    const r = kur({ dil, liste0: tasl(20), yanit: () => (++n === 6 ? { _s: 500, error: "internal" } : { _s: 200 }) });
    r.D.secAc.click(); r.isaretle(...ids(r.api.liste())); r.D.sil.click();
    r.K.acik()[0].kapat(true); for (let i = 0; i < 4; i++) await bekle();
    assert.equal(r.kayit.istek.length, 6, "6. hatada durdu");
    assert.deepEqual(ids(r.api.liste()), ids(tasl(20)).slice(5), "hatalı + gönderilmeyenler listede, sıra korunur");
    assert.deepEqual(r.api.gidenler(), []);
    const son = r.K.toastlar[r.K.toastlar.length - 1].o;
    assert.equal(son.tur, "hata"); assert.equal(son.metin, L.k); assert.equal(son.eylem, undefined, "hata toast'unda Geri al yok");
    assert.doesNotMatch(son.metin, /Kod|internal|500/);
    assert.equal(r.kayit.sessiz >= 2, true, "hata yolunda da sayaç sessiz");
    /* ağ hatası: bağlantı cümlesi; tek silinen "1 taslak silindi." */
    let m = 0;
    const a = kur({ dil, yanit: () => (++m === 2 ? { _s: 0 } : { _s: 200 }) });
    a.D.secAc.click(); a.isaretle("9104", "9103", "9102"); a.D.sil.click(); a.K.acik()[0].kapat(true); for (let i = 0; i < 4; i++) await bekle();
    assert.equal(a.kayit.istek.length, 2); assert.deepEqual(ids(a.api.liste()), ["9103", "9102", "9101"]);
    assert.equal(a.K.toastlar[a.K.toastlar.length - 1].o.metin, L.ag);
  });
}
test("igux14 #3: oturum/izin hatası (401/403) sayfa düzeyinde (genelHata); kalanlar listeye döner, hata toast'u yok; 404 = zaten silinmiş = başarı", async () => {
  let n = 0;
  const r = kur({ yanit: () => (++n === 1 ? { _s: 404 } : { _s: 401, error: "auth" }) });
  r.D.secAc.click(); r.isaretle("9104", "9103", "9102"); r.D.sil.click(); r.K.acik()[0].kapat(true); for (let i = 0; i < 4; i++) await bekle();
  assert.equal(r.kayit.istek.length, 2); assert.equal(r.kayit.genel.length, 1);
  assert.deepEqual(ids(r.api.liste()), ["9103", "9102", "9101"], "404 gitti, 401 ve kalan geri geldi");
  assert.equal(r.K.toastlar.filter((x) => x.o.tur === "hata").length, 0);
});
test("igux14 #3: sıra sürerken liste yenilemesi gidenleri süzer (silinen satır geri görünmez); iki toplu silme zincirde (ikincisi birincisi bitince başlar)", async () => {
  const cozucu = [];
  const r = kur({ liste0: tasl(6), yanit: () => new Promise((y) => cozucu.push(() => y({ _s: 200 }))) });
  r.D.secAc.click(); r.isaretle("9106", "9105"); r.D.sil.click(); r.K.acik()[0].kapat(true); await bekle();
  r.sunucu.drafts = tasl(6).map((x) => ({ id: +x.id, platform: x.p, kind: x.tur, topic: x.konu, body: x.metin }));
  await r.api.getir(false);
  assert.deepEqual(ids(r.api.liste()), ["9104", "9103", "9102", "9101"], "gidenler (9106 uçuşta, 9105 sırada) süzüldü");
  /* ikinci toplu silme: istekleri birincinin sırası bitmeden gitmez */
  r.D.secAc.click(); r.isaretle("9102"); r.D.sil.click(); r.K.acik()[0].kapat(true); await bekle();
  assert.deepEqual(r.kayit.istek.filter((x) => /delete/.test(x[0])).map((x) => x[0]), [silYolu("9106")]);
  cozucu[0](); await bekle(); cozucu[1](); await bekle(); await bekle();
  assert.deepEqual(r.kayit.istek.filter((x) => /delete/.test(x[0])).map((x) => x[0]), [silYolu("9106"), silYolu("9105"), silYolu("9102")]);
  cozucu[2](); await bekle(); await bekle();
  assert.deepEqual(r.api.gidenler(), []);
});
test("igux14 inceleme 4: ilk partide hata → sırada bekleyen sonraki toplu silme de gönderilmez; hepsi listeye döner, tek hata toast'u", async () => {
  const cozucu = [];
  const r = kur({ liste0: tasl(6), yanit: () => new Promise((y) => cozucu.push(y)) });
  r.D.secAc.click(); r.isaretle("9106", "9105", "9104"); r.D.sil.click(); r.K.acik()[0].kapat(true); await bekle();
  r.D.secAc.click(); r.isaretle("9102", "9101"); r.D.sil.click(); r.K.acik()[0].kapat(true); await bekle();
  assert.deepEqual(r.api.liste().map((x) => x.id), ["9103"]);
  cozucu[0]({ _s: 200 }); await bekle(); await bekle();
  cozucu[1]({ _s: 500 }); for (let i = 0; i < 6; i++) await bekle();
  assert.deepEqual(r.kayit.istek.filter((x) => /delete/.test(x[0])).map((x) => x[0]), [silYolu("9106"), silYolu("9105")], "ikinci parti gönderilmedi");
  assert.deepEqual(ids(r.api.liste()), ["9105", "9104", "9103", "9102", "9101"], "hatalı + kalanlar + sonraki parti listede, sıra korunur");
  assert.deepEqual(r.api.gidenler(), []);
  const h = r.K.toastlar.filter((x) => x.o.tur === "hata");
  assert.equal(h.length, 1, "tek hata toast'u"); assert.equal(h[0].o.metin, "1 taslak silindi. 4 taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.");
});
test("igux14 #3: sayfadan çıkış (pagehide) sıra sürerken — bekleyenler ve sırada kalan gidenler keepalive ile gider; sıra onları ikinci kez göndermez", async () => {
  const cozucu = [];
  const r = kur({ liste0: tasl(5), yanit: () => new Promise((y) => cozucu.push(() => y({ _s: 200 }))) });
  r.D.secAc.click(); r.isaretle("9105", "9104", "9103"); r.D.sil.click(); r.K.acik()[0].kapat(true); await bekle();
  r.api.silAc(r.api.bul("9101"));
  r.api.silCikis();
  assert.deepEqual(r.kayit.fetch.map((x) => x[0]).sort(), ["9101", "9103", "9104", "9105"].map((id) => "https://api.x" + silYolu(id)), "uçuştaki dahil (404 = başarı)");
  for (const [, o] of r.kayit.fetch) { assert.equal(o.keepalive, true); assert.equal(o.method, "POST"); }
  assert.deepEqual(r.api.gidenler(), []);
  cozucu[0](); await bekle(); await bekle();
  assert.equal(r.kayit.istek.filter((x) => /delete/.test(x[0])).length, 1, "sıra keepalive ile gidenleri atladı");
  assert.equal(r.K.toastlar.filter((x) => x.o.tur === "hata").length, 0);
});
test("igux14 #3: silGonder kaynağı — Promise.all yok (paralel değil), zincir silSira; toplu uç yok (Karar L)", () => {
  const sg = F("silGonder", "silSirali");
  assert.ok(!/Promise\.all/.test(sg), "paralel istek yok");
  assert.ok(sg.includes("var s=silSira.then(function(){return silSirali(l)});silSira=s.then(null,function(){});return s"));
  assert.ok(sg.includes("return istek(silYol(p),'POST',{}).then("));
  assert.ok(!/drafts\/(bulk|toplu)|drafts\/delete/.test(HESAP), "toplu silme ucu çağrılmaz");
  assert.ok(kes(HESAP, "function bekleyenMi(").includes("return bekleyen.some(f)||gidenler.some(f)"));
});

/* ---------- satır (seçim kipi) ---------- */
test("igux14 satır: seçim kipinde başlık bağlantı değil (açmaz), eylem sütununda yalnız kit ck-onay (ad başlık, açıklama meta); Kopyala/Diğer/Önizle yok", () => {
  const sk = kes(HESAP, "function satirKur(");
  assert.ok(sk.includes("sh=secKip?'':studyoHref(x)"), "seçimde Stüdyo bağlantısı ve E1 işareti yok");
  assert.ok(sk.includes("lb=el('label','ck-onay gc-sec')"));
  assert.ok(sk.includes("el('input',null,null,{type:'checkbox',id:'ks-'+tid,'data-sec':String(x.id),'aria-labelledby':'kt-'+tid,'aria-describedby':mid})"));
  assert.ok(sk.includes("cb.checked=se;if(se)li.classList.add('kayit--secili')"));
  const i = sk.indexOf("if(secKip){"), j = sk.indexOf("return li}", i), k = sk.indexOf("kayit-kopyala");
  assert.ok(i > 0 && j > i && k > j, "seçim dalı Kopyala/Diğer kurulmadan döner");
  assert.ok(sk.includes("li.classList.add('kayit--sec')"));
  assert.ok(sk.includes("else{h.textContent=konu;if(!secKip){h.setAttribute('tabindex','-1');h.setAttribute('aria-describedby',mid)}}"), "kutu başlığı adlandırır; başlık odak hedefi değil");
  assert.ok(!/role:'status'|aria-live/.test(sk), "liste içinde canlı bölge yok");
});

/* ---------- HTML ---------- */
for (const [d, H] of Object.entries(SAYFA)) {
  const L = d === "en" ? { sec: "Select", grup: "Selected drafts", say: "0 selected", sil: "Delete", vaz: "Cancel" } : { sec: "Seç", grup: "Seçilen taslaklar", say: "0 seçili", sil: "Sil", vaz: "Vazgeç" };
  test(`igux14 HTML ${d}: başlıkta btn-hafif "${L.sec}" (aria-pressed, yeri ayrılı); liste altında çubuk "${L.say} · ${L.sil} · ${L.vaz}" (role=group, canlı bölge yok)`, () => {
    const bas = H.slice(H.indexOf('<div class="ekran-bas">'), H.indexOf("</div>", H.indexOf('<div class="ekran-bas">')));
    assert.ok(bas.includes(`<button type="button" class="btn btn-hafif btn-kucuk gc-sec-ac gc-sec-ac--yok" id="gc-sec-ac" aria-pressed="false" aria-describedby="h-taslak">${L.sec}</button>`));
    assert.ok(!/data-birincil|btn-ana/.test(bas), "Seç birincil değil (amber yok)");
    const bar = `      <div class="gc-secbar" id="gc-secbar" role="group" aria-label="${L.grup}" hidden>\n        <p class="gc-secbar__sayi" id="gc-sec-sayi">${L.say}</p>\n` +
      `        <div class="gc-secbar__eylem"><button type="button" class="btn btn-tehlike btn-kucuk" id="gc-sec-sil" aria-describedby="gc-sec-sayi" disabled>${L.sil}</button><button type="button" class="btn btn-cizgi btn-kucuk" id="gc-sec-vaz">${L.vaz}</button></div>\n      </div>\n      <div class="daha" id="daha">`;
    assert.ok(H.includes(bar), "çubuk #daha'dan hemen önce, listenin altında");
    assert.ok(H.indexOf('id="gc-secbar"') > H.indexOf('id="kayitlar"') && H.indexOf('id="gc-secbar"') > H.indexOf('id="gecmis-bos"'));
    const b = H.slice(H.indexOf('id="gc-secbar"'), H.indexOf('<div class="daha"'));
    assert.ok(!/role="status"|aria-live|style=/.test(b));
    assert.equal((H.match(/data-ck-birincil/g) || []).length <= 1, true);
  });
}
test("igux14 EN: yeni dizeler sözlükte; TR samimi 'sen'", () => {
  assert.equal(EN["{n} seçili"], "{n} selected");
  assert.equal(EN["1 taslak silindi."], "1 draft deleted.");
  assert.equal(EN["Seçim açık. Silmek istediğin taslakları işaretle."], "Selection is on. Tick the drafts you want to delete.");
  assert.equal(EN["{n} taslak silindi."], "{n} drafts deleted.");
});

/* ---------- CSS ---------- */
test("igux14 CSS: Seç başlıkta (yeri ayrılı, ≤768 h1 satırında, 44 px satırı büyütmez); satır kaplaması etikette; çubuk yapışkan, alt sekme + güvenli alan + çerez + toast payı üstünde; 44 px; forced-colors", () => {
  // hsux4 kendi bölümünü (kurulum/bağlantılar/ayarlar kapsamlı) arkasına ekledi: igux14 bölümü oraya dek
  const b = CSS.slice(CSS.indexOf("/* igux14 (yeniden 7.1; YOL igux14)")).split("/* ===== hsux4 ")[0];
  assert.ok(b.length > 500, "igux14 bölümü");
  assert.ok(!/z-index/.test(b), "yığın sayısı yok (AX18/AV14 kuralı)");
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .ekran-bas>.gc-sec-ac{grid-column:2;grid-row:1/span 2;align-self:center;justify-self:end}'));
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .ekran-bas>.gc-sec-ac--yok{visibility:hidden}'));
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .ekran-bas>.gc-sec-ac{grid-row:1;margin-block:calc(0px - var(--s2))}'));
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.kayit--sec>.rw-a{position:static}'));
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .gc-sec::after{content:"";position:absolute;inset:0;cursor:pointer}'), "satır tıklaması kutuyu değiştirir");
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .kayitlar .gc-rows>.rw.kayit--secili{background:var(--yuzey-hover)}'));
  assert.match(b, /\.gc-secbar\{position:sticky;inset-block-end:calc\(var\(--ck-toast-pay,0px\) \+ clamp\(0px,var\(--ck-toast-pay,0px\) \* 1000,var\(--s6\)\)\);display:flex/);
  assert.ok(b.includes("@media (max-width:860px){\n  body[data-sayfa=\"gecmis\"] .st-icerik .gc-secbar{inset-block-end:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--s2) + var(--ck-toast-pay,0px) + clamp(0px,var(--ck-toast-pay,0px) * 1000,var(--s4)))}"),
    "390: alt sekme çubuğu + güvenli alan + çerez bandı + bildirim payı");
  assert.ok(b.includes("html:has(#gc-secbar:not([hidden])){scroll-padding-bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--dokunma) + var(--s3) * 2 + var(--s2) * 2)}"), "WCAG 2.4.11");
  assert.ok(b.includes('@media (pointer:coarse),(max-width:560px){\n  body[data-sayfa="gecmis"] .st-icerik :is(.gc-secbar .btn,.gc-sec-ac){min-height:var(--dokunma)}\n  body[data-sayfa="gecmis"] .st-icerik .gc-sec{min-width:var(--dokunma);min-height:var(--dokunma)}'));
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.kayit--secili{outline:2px solid Highlight;outline-offset:-2px}'));
  assert.ok(!/\.gc-secbar \.btn-tehlike\{/.test(b), "ktux15: Sil'in zorunlu renkleri kabuktan (studyo.css); özgül kural devre dışı GrayText'i ezmesin");
  for (const l of b.split("\n").filter((x) => /^[a-z]|^\s+[a-z]/i.test(x) && /\{/.test(x) && !/^@media|^\}|^html[.:][^{]*#gc-secbar/.test(x.trim()))) assert.ok(/body\[data-sayfa="gecmis"\]/.test(l), "sayfa kapsamlı: " + l);
  assert.ok(!/#[0-9a-f]{3,6}\b|amber|--accent/.test(b.replace(/\/\*[\s\S]*?\*\//g, "")), "sabit renk ya da amber yok");
});

/* ---------- kapsam, ?v ---------- */
test("igux14: yeni fonksiyonlarda Viral bayrağı, kilitliMi, fiyat/ödeme, satır içi stil ya da HTML dizesi yok; hak-cip.js'e dokunulmaz", () => {
  const js = F("secSil", "gidenCikar", "silGonder", "silSirali", "secB", "secSay", "secDuyur", "secAyikla", "secKapat", "secAyarla", "secDurum", "secKur");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|ödeme|iyzico|smcHak|innerHTML|insertAdjacentHTML|\.style\b/i);
});
test("igux14 ?v (rrux1 artırdı): smc-hesap.js f83 yükleyen 33 sayfada, smc-hesap.css f61 yükleyen 12 sayfada (TR + EN); eski f82 / f60 yok", () => {
  const sayfalar = [];
  const gez = (u, onek = "") => { for (const f of readdirSync(u)) { const s = statSync(new URL(f, u)); if (s.isDirectory()) { if (!["assets", "kit", "demo"].includes(f)) gez(new URL(f + "/", u), onek + f + "/"); } else if (f.endsWith(".html")) sayfalar.push(onek + f); } };
  gez(S);
  let js = 0, css = 0;
  for (const p of sayfalar) { const h = oku(p);
    if (h.includes("smc-hesap.js")) { js++; assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f122" defer></script>'), p); assert.ok(!h.includes("smc-hesap.js?v=f82"), p); }
    if (h.includes("smc-hesap.css")) { css++; assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f76">'), p); assert.ok(!h.includes("smc-hesap.css?v=f60"), p); } }
  assert.equal(js, 35); assert.equal(css, 12);
});
