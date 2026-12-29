// node --test src/smc-kutuphane-kt2ux3.test.mjs — Kütüphane kt2ux3 (29.12): yükleme akışı. Yalnız istemci (varlik-sayfa.js f48, varlik.css f39 +
// VCSS eşi aivideo-klip-arayuz.js f38). 1 UX-7/H-5: kuyruk bırakma alanının üstünde, doluyken alan küçülür, ilk satır görünür · 2 Ç1: hatalı parti
// toast yerine kuyruğun başında tek özet · 3 OZ-3b: logo seçeneği "Dosya seç"ten önce · yarışlar: sürerken ekleme, karışık, tümü hatalı, panel kapalı, süzgeç
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
function medya(css, kosul) { let c = ""; for (let i = css.indexOf("@media " + kosul); i >= 0; i = css.indexOf("@media " + kosul, i + 1)) c += kes(css.slice(i), "@media "); return c; }
const bekle = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

/* sahte öğe: textContent alt öğelerin metnini de toplar */
function oge(ad, belge = null) {
  const o = { ad, hidden: false, ozn: {}, cocuk: [], sinif: new Set(), odak: 0, tik: 0, kaydir: [], dinle: {}, ust: null, _t: "", belge,
    classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
    appendChild(x) { return o.insertBefore(x, null); },
    insertBefore(x, ref) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; },
    removeChild(x) { o.cocuk = o.cocuk.filter((c) => c !== x); x.ust = null; return x; },
    contains(x) { for (let y = x; y; y = y.ust) if (y === o) return true; return false; },
    get parentNode() { return o.ust; }, get firstChild() { return o.cocuk[0] || null; }, get lastChild() { return o.cocuk.at(-1) || null; },
    addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); }, ates(t) { (o.dinle[t] || []).forEach((f) => f({ preventDefault() {} })); },
    click() { o.tik++; o.ates("click"); }, scrollIntoView(s) { o.kaydir.push({ ...s }); }, kutu: [100, 700], getBoundingClientRect() { return { top: o.kutu[0], bottom: o.kutu[1], height: o.kutu[1] - o.kutu[0] }; },
    focus() { o.odak++; if (o.belge) o.belge.activeElement = o; } };
  Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
  Object.defineProperty(o, "textContent", { get() { return o.cocuk.length ? o.cocuk.map((c) => c.textContent).join("") : o._t; }, set(v) { o._t = String(v); o.cocuk = []; } });
  return o;
}
const ISLEV = ["partiSonu", "sirayiIsle", "yuzde", "tekrarMi", "satirBitti", "yenidenDene", "temizleGuncelle", "cikisUyari", "cikisKoru", "bitisMetni", "yeniIsaretle", "bitisBildir",
  "yukDurumYaz", "kuyrugaEkle", "kuyrukKip", "gorunurYap", "ozetKoy", "gorusteMi", "uzakBitir", "ozetGoster", "ozetYaz", "basOzetSil", "ozetSil", "ozetSuz", "logoMu", "kitLogoYok", "panelBirincil", "logoYer"].map((f) => kes(KOD, "function " + f + "(")).join("\n");

/* gerçek yükleme akışı (kuyruğa ekleme → özet), sahte V.yukle. sonuc[ad]: sırayla dönen yanıtlar; yoksa ok */
function kur({ en = false, acik = true, sonuc = {}, gorunenIds = null, S: s0 = {}, azHareket = false, liste = () => Promise.resolve(true), yukle = null, odak = null } = {}) {
  const belge = { activeElement: null }, e = {}, toast = [], suz = [], yukl = [];
  for (const k of ["bos", "bosEylem", "yukBolum", "kuyrukBas", "kuyrukL", "kuyrukD", "kuyrukO", "kuyrukTem", "kuyrukSuz", "kuyrukKit", "basKit", "logoK", "logoI", "birak", "sec", "secenek", "etI", "yukB", "yukDurum", "basOzet", "basSuz", "izgara", "yukP", "bas"]) e[k] = oge(k, belge);
  for (const k of ["kuyrukBas", "kuyrukL", "logoK", "birak", "secenek"]) e.yukBolum.appendChild(e[k]);
  e.bos.appendChild(e.bosEylem); e.logoK.appendChild(e.logoI); e.logoI.checked = false; e.etI.value = "";
  for (const k of ["kuyrukBas", "kuyrukL", "kuyrukTem", "kuyrukSuz", "kuyrukKit", "basKit", "basSuz", "yukDurum"]) e[k].hidden = true;
  e.sec.className = "btn btn-ana"; if (acik) e.sec.setAttribute("data-birincil", "");
  const S = { kuyruk: [], calisiyor: false, ogeler: [], gorunum: "ana", tur: "", ara: "", araHam: "", sirala: "yeni", ...s0 };
  const el = (tag, cls, txt, ozn) => { const o = oge(tag, belge); if (cls) o.className = cls; if (txt != null) o.textContent = txt; for (const k of Object.keys(ozn || {})) o.setAttribute(k, ozn[k]); return o; };
  const bul = (o, s) => { for (const c of o.cocuk) { if (c.sinif.has(s)) return c; const a = bul(c, s); if (a) return a; } return null; };
  const ctx = vm.createContext({ ...e, S, EN: en, DIL: en ? "en" : "tr", L: (tr, x) => (en ? x : tr), d: belge, el, str: (x) => (x == null ? "" : String(x)),
    ekle: (p, ...c) => { c.forEach((x) => p.appendChild(x)); return p; }, ikon: (ad) => { const o = oge("svg"); o.ikon = ad; return o; },
    V: { etiketAyir: () => ({ liste: [] }), turBul: () => ({ tur: "gorsel" }), hataMesaj: (j) => "hata:" + j._s, metin: (k) => "metin:" + k,
      yukle(f, o, il) { yukl.push(f.name); il("dosya", 0.5); if (yukle) { const b = yukle(f, api); if (b) return b; } return Promise.resolve((sonuc[f.name] || []).shift() || { ok: true, id: "y-" + f.name }); } },
    a: { genelHata() {}, bildir() {} }, proMu: () => false, kilitGoster() {}, ornekMi: () => false, bosKip: "", kotaDolu: () => false, kitOnde: () => false, kitK: null, kitAc: { hidden: true }, secimSifirla() {},
    yukSonuTazele: () => liste(api), gorunen: () => (gorunenIds || yukl.map((x) => "y-" + x)).map((id) => ({ id })), suzgecTemizle: (ids) => suz.push([...ids]),
    CK: { toast: (o) => { toast.push(o); return { kapat() { o.kapandi = true; } }; } }, setTimeout, clearTimeout,
    window: { innerHeight: 844, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: azHareket }) },
    $: (s, k) => bul(k, s.slice(1)), $$: (s, k) => k.cocuk.filter((x) => x.sinif.has(s.slice(1))) });
  vm.runInContext("var cikisDinle=false,yeniZ=0,bitisT=null,partiNo=0,gidNo=0,ozetIds=null,ozetUzak=false,ozetLogo=null,dusen=new Set();" + ISLEV + ";this.kuyrugaEkle=kuyrugaEkle;this.panelBirincil=panelBirincil;this.ozetSuz=ozetSuz", ctx);
  const panel = (on) => { e.yukB.setAttribute("aria-expanded", on ? "true" : "false"); ctx.panelBirincil(); };
  e.yukB.setAttribute("aria-expanded", acik ? "true" : "false");
  e.yukB.click = () => panel(e.yukB.getAttribute("aria-expanded") !== "true");
  if (odak) e[odak].focus();
  const api = { ...e, S, ctx, belge, toast, suz, yukl, panel, at: (...ad) => ctx.kuyrugaEkle(ad.map((name) => ({ name, type: "image/png" }))), bul, satir: (ad) => e.kuyrukL.cocuk.find((l) => l.cocuk.some((c) => c.sinif.has("vk-is__ad") && c.textContent === ad)) };
  return api;
}
const H500 = () => ({ ok: false, hata: { _s: 500, error: "server" }, kaldirildi: true }), H415 = () => ({ ok: false, hata: { _s: 415, error: "mime" } });

/* ---------- 1 kuyruk görünür alanda ---------- */
test("1 UX-7: panel sırası kuyruk başı → kuyruk → logo → bırakma alanı → etiket; doluyken alan küçülür, 'Dosya seç' btn-cizgi; temizlenince geri", async () => {
  assert.ok(KOD.includes("var yukBolum=ekle(el('div','ck-acilir__bolum'),h2,yukKota,kuyrukBas,kuyrukL,logoK,birak,secenek);"));
  const t = kur(); t.at("a.png", "b.png");
  assert.equal(t.kuyrukL.hidden, false); assert.equal(t.kuyrukBas.hidden, false);
  assert.ok(t.birak.sinif.has("vk-birak--dar")); assert.ok(t.sec.sinif.has("btn-cizgi") && !t.sec.sinif.has("btn-ana"));
  assert.ok(!t.sec.hasAttribute("data-birincil"), "amber başlıktaki Yükle'ye döner (sayfada tek)");
  await bekle();
  assert.ok(t.birak.sinif.has("vk-birak--dar"), "bitince de kuyruk durdukça küçük");
  /* gerçek "Bitenleri temizle" işleyicisi */
  const kod = KOD.slice(KOD.indexOf("  kuyrukTem.addEventListener('click',"), KOD.indexOf("  var cikisDinle=false;"));
  t.ctx.$$ = () => t.kuyrukL.cocuk.filter((x) => x.sinif.has("vk-is--bitti")); vm.runInContext(kod, t.ctx); t.kuyrukTem.click();
  assert.equal(t.kuyrukL.hidden, true); assert.equal(t.kuyrukBas.hidden, true); assert.ok(!t.birak.sinif.has("vk-birak--dar"));
  assert.ok(t.sec.sinif.has("btn-ana") && !t.sec.sinif.has("btn-cizgi") && t.sec.hasAttribute("data-birincil"));
  assert.ok(CSS.includes(".vk-birak--dar>.vk-birak__metin{display:none}"), "biçim notu ve düğme kalır, sürükleme cümlesi gider");
});
test("1 UX-7: seçilen partinin ilk satırı görünür alana gelir (nearest); hareket azaltılmışsa anında; ilk bakışta önceki satıra değil yeni satıra", async () => {
  const t = kur(); t.at("a.png", "b.png"); assert.deepEqual(t.satir("a.png").kaydir, [{ block: "nearest", behavior: "smooth" }]); assert.equal(t.satir("b.png").kaydir.length, 0);
  await bekle(); t.at("c.png"); assert.equal(t.satir("c.png").kaydir.length, 1); assert.equal(t.satir("a.png").kaydir.length, 1);
  const r = kur({ azHareket: true }); r.at("a.png"); assert.deepEqual(r.satir("a.png").kaydir, [{ block: "nearest", behavior: "auto" }]);
});
test("1 CLS: kuyruk başı ve durum satırı yer ayırır, 'Bitenleri temizle' gizliyken yeri durur; ≤560 çubuk satırın içinde; liste kendi içinde kayar", () => {
  assert.match(CSS, /\.vk-kuyruk-bas__metin\{[^}]*min-block-size:max\(2lh,var\(--dokunma\)\)/);
  assert.ok(!CSS.includes(".vk-kuyruk-temizle[hidden]{display:inline-flex"), "kitteki [hidden] !important bunu ezer; yer ızgarada ayrılır");
  assert.match(CSS, /\.vk-kuyruk\{[^}]*max-height:min\(20rem,48dvh\)/);
  assert.match(medya(CSS, "(max-width:560px)"), /\.vk-is>\.ck-ilerleme\{position:absolute;/);
  assert.match(medya(CSS, "(max-width:360px)"), /\.vk-kuyruk-bas\{grid-template-columns:minmax\(0,1fr\);grid-template-rows:auto minmax\(var\(--dokunma\),auto\)\}/, "320: Bitenleri temizle kendi satırında, yeri baştan ayrılır");
});

/* ---------- 2 bitiş bildirimi ---------- */
test("2 Ç1: hatasız parti tek toast, özet yok; karışık parti (geçerli + reddedilen) toast yok, kuyruğun başında tek özet, odak yerinde (TR/EN)", async () => {
  const o = kur(); o.at("a.png", "b.png"); await bekle();
  assert.deepEqual(o.toast.map((x) => [x.metin, x.tur]), [["2 dosya yüklendi.", "basari"]]); assert.equal(o.kuyrukO.textContent, "");
  for (const en of [false, true]) {
    const t = kur({ en, odak: "sec", sonuc: { "c.png": [H500()], "d.exe": [H415()] } }); t.at("a.png", "c.png", "b.png", "d.exe"); await bekle();
    assert.equal(t.toast.length, 0); assert.equal(t.kuyrukO.textContent, en ? "2 files uploaded, 2 files couldn’t be uploaded." : "2 dosya yüklendi, 2 dosya yüklenemedi.");
    assert.equal(t.kuyrukSuz.hidden, true); assert.equal(t.basOzet.textContent, "", "panel açıkken ikinci (duyurulan) kopya yok");
    assert.equal(t.belge.activeElement, t.sec, "odak taşınmaz"); assert.equal(t.kuyrukO.cocuk[0].getAttribute("aria-hidden"), "true"); assert.equal(t.kuyrukO.cocuk[0].cocuk[0].ikon, "unlem");
    assert.ok(t.satir("c.png").kaydir.length && t.kuyrukBas.kaydir.length, "ilk hatalı satır ve özet görünür alanda");
  }
  assert.ok(KOD.includes("{role:'status',id:'vk-kuyruk-ozet'}") && KOD.includes("{role:'status',id:'vk-yuk-ozet'}"));
});
test("2 yarış: yükleme sürerken eklenen dosyalar aynı partiye girer — tek özet hepsini sayar", async () => {
  let ek = false;
  const t = kur({ sonuc: { "b.png": [H500()], "e.png": [H500()] }, yukle: (f, k) => { if (f.name === "b.png" && !ek) { ek = true; k.at("d.png", "e.png"); } } });
  t.at("a.png", "b.png", "c.png"); await bekle(60);
  assert.deepEqual(t.yukl, ["a.png", "b.png", "c.png", "d.png", "e.png"]); assert.equal(t.toast.length, 0);
  assert.equal(t.kuyrukO.textContent, "3 dosya yüklendi, 2 dosya yüklenemedi.");
});
test("2 yarış: liste tazelenirken eklenen dosya aynı partiye girer; tek özet, ilk partinin sayısı kaybolmaz", async () => {
  const bek = []; const t = kur({ sonuc: { "a.png": [H500()] }, liste: () => new Promise((r) => bek.push(r)) });
  t.at("a.png", "b.png"); await bekle(); assert.equal(bek.length, 1); assert.equal(t.kuyrukO.textContent, "");
  t.at("c.png"); await bekle(); bek.forEach((r) => r(true)); await bekle();
  assert.equal(t.kuyrukO.textContent, "2 dosya yüklendi, 1 dosya yüklenemedi."); assert.equal(t.toast.length, 0);
});
test("2 yarış: partinin tümü hatalı → özet; Yeniden dene özeti siler, başka hatalı satır duruyorsa yeni özet onu da sayar; hata kalmayınca tek toast", async () => {
  const t = kur({ sonuc: { "a.png": [H500()], "b.png": [H500(), H500()] } }); t.at("a.png", "b.png"); await bekle();
  assert.equal(t.kuyrukO.textContent, "2 dosya yüklenemedi."); assert.equal(t.toast.length, 0);
  t.bul(t.satir("a.png"), "vk-is__tekrar").click(); assert.equal(t.kuyrukO.textContent, "", "eski özet hemen gider"); await bekle();
  assert.equal(t.kuyrukO.textContent, "1 dosya yüklendi, 1 dosya yüklenemedi.", "b.png hâlâ hatalı: özet durur"); assert.equal(t.toast.length, 0);
  t.bul(t.satir("b.png"), "vk-is__tekrar").click(); await bekle(); assert.equal(t.kuyrukO.textContent, "1 dosya yüklenemedi.");
  t.at("c.png"); assert.equal(t.kuyrukO.textContent, ""); await bekle(); assert.equal(t.kuyrukO.textContent, "1 dosya yüklendi, 1 dosya yüklenemedi.");
  t.bul(t.satir("b.png"), "vk-is__tekrar").click(); await bekle(); assert.equal(t.kuyrukO.textContent, ""); assert.deepEqual(t.toast.map((x) => x.metin), ["1 dosya yüklendi."]);
});
test("2 aynı partide yeniden deneme: başka dosya sürerken düzelen hata özetten düşer", async () => {
  let ac; const t = kur({ sonuc: { "a.png": [H500()] }, yukle: (f) => (f.name === "b.png" ? new Promise((r) => { ac = () => r({ ok: true, id: "y-b.png" }); }) : null) });
  t.at("a.png", "b.png"); await bekle(); t.bul(t.satir("a.png"), "vk-is__tekrar").click(); ac(); await bekle();
  assert.deepEqual(t.toast.map((x) => x.metin), ["2 dosya yüklendi."]); assert.equal(t.kuyrukO.textContent, "", "hata kalmadı");
});
test("2 yarış: yükleme sırasında panel kapanır → özet baş satırında; panel açılınca kuyruğun başındaki hazır, baş satırındaki gider; odak oynamaz", async () => {
  const t = kur({ odak: "etI", sonuc: { "b.png": [H500()] }, yukle: (f, k) => { if (f.name === "b.png") k.panel(false); } }); t.at("a.png", "b.png");
  await bekle();
  assert.equal(t.basOzet.textContent, "1 dosya yüklendi, 1 dosya yüklenemedi."); assert.equal(t.toast.length, 0); assert.equal(t.yukDurum.hidden, true, "ilerleme satırı yerini özete bırakır");
  assert.equal(t.belge.activeElement, t.etI); assert.equal(t.kuyrukBas.kaydir.length, 0, "kapalı panelde kaydırma yok");
  t.panel(true); assert.equal(t.basOzet.textContent, ""); assert.equal(t.kuyrukO.textContent, "1 dosya yüklendi, 1 dosya yüklenemedi.");
});
test("2 yarış: süzgeç açıkken hatalı bitiş → 'Süzgeci temizle' özetin içinde; basınca panel kapanır, not gider, sayı durur; hatasızda toast eylemi", async () => {
  for (const acik of [true, false]) {
    const t = kur({ acik, S: { tur: "video" }, gorunenIds: [], sonuc: { "b.png": [H500()] } }); t.at("a.png", "b.png"); await bekle();
    const o = acik ? t.kuyrukO : t.basOzet, d = acik ? t.kuyrukSuz : t.basSuz;
    assert.equal(o.textContent, "1 dosya yüklendi, 1 dosya yüklenemedi. Süzgeç yüzünden bazıları görünmüyor."); assert.equal(d.hidden, false); assert.equal(t.toast.length, 0);
    t.ctx.ozetSuz(); assert.deepEqual(t.suz, [["y-a.png"]]); assert.equal(t.kuyrukSuz.hidden, true); assert.equal(t.basSuz.hidden, true);
    assert.equal(t.kuyrukO.textContent, "1 dosya yüklendi, 1 dosya yüklenemedi."); assert.equal(t.yukB.getAttribute("aria-expanded"), "false");
    t.ctx.ozetSuz(); assert.equal(t.suz.length, 1, "ikinci basış iş yapmaz");
  }
  const h = kur({ S: { tur: "video" }, gorunenIds: [] }); h.at("a.png"); await bekle(); assert.equal(h.toast[0].eylem, "Süzgeci temizle");
});

test("2 inceleme: kullanıcı ızgaradayken hatalı bitiş sayfayı çekmez, odak yerinde; özet sessiz, tek 'Göster' toast'u; basınca kuyruğa gider (TR/EN, panel açık/kapalı)", async () => {
  for (const en of [false, true]) for (const acik of [true, false]) {
    const t = kur({ en, acik, odak: "sec", sonuc: { "b.png": [H500()] } }); t.yukP.kutu = [-3000, -2400]; t.bas.kutu = [-3100, -3040];
    t.at("a.png", "b.png"); await bekle();
    const m = en ? "1 file uploaded, 1 file couldn’t be uploaded." : "1 dosya yüklendi, 1 dosya yüklenemedi.";
    assert.equal(t.satir("b.png").kaydir.length + t.kuyrukBas.kaydir.length, 0, "kaydırma yok"); assert.equal(t.belge.activeElement, t.sec);
    assert.deepEqual(t.toast.map((x) => [x.metin, x.tur, x.eylem]), [[m, "hata", en ? "Show" : "Göster"]]);
    assert.equal(t.kuyrukO.textContent, m); assert.equal(t.kuyrukO.getAttribute("aria-live"), "off"); assert.equal(t.basOzet.getAttribute("aria-live"), "off", "ikinci duyuru yok");
    t.toast[0].eylemFn(); await new Promise((r) => setTimeout(r, 5));
    assert.equal(t.yukB.getAttribute("aria-expanded"), "true"); assert.equal(t.belge.activeElement, t.bul(t.satir("b.png"), "vk-is__tekrar"));
    assert.ok(t.satir("b.png").kaydir.length && t.kuyrukBas.kaydir.length);
    t.belge.activeElement.click(); assert.ok(t.toast[0].kapandi, "yeniden denenince eski toast kapanır"); assert.equal(t.kuyrukO.getAttribute("aria-live"), null, "bölge yeniden duyurur");
  }
  const y = kur({ sonuc: { "b.png": [H500()] } }); y.yukP.kutu = [500, 1300]; y.at("b.png"); await bekle(); assert.equal(y.toast.length, 0, "panelin çeyrek ekranı görünüyorsa yakındır"); assert.ok(y.kuyrukBas.kaydir.length);
});
test("2 inceleme: liste tazelenirken panelde ve (kapalıyken) baş satırında 'Liste yenileniyor…'; bitince gider", async () => {
  for (const en of [false, true]) for (const acik of [true, false]) {
    let ver; const t = kur({ en, acik, liste: () => new Promise((r) => { ver = r; }) }); t.at("a.png"); await bekle();
    assert.equal(t.kuyrukD.textContent, en ? "Refreshing the list…" : "Liste yenileniyor…"); assert.equal(t.yukDurum.hidden, acik);
    ver(true); await bekle(); assert.equal(t.kuyrukD.textContent, ""); assert.equal(t.yukDurum.hidden, true); assert.equal(t.toast.length, 1);
  }
});

/* ---------- 3 logo seçeneği ---------- */
test("3 OZ-3b: logo kutusu boş kartta ve panelde 'Dosya seç'ten önce; metin aynı, tek düğüm", () => {
  const t = kur({ acik: false }); t.ctx.bosKip = "ilk"; t.panel(false);
  assert.deepEqual(t.bos.cocuk, [t.logoK, t.bosEylem]);
  t.panel(true); assert.deepEqual(t.bos.cocuk, [t.bosEylem]); assert.deepEqual(t.yukBolum.cocuk, [t.kuyrukBas, t.kuyrukL, t.logoK, t.birak, t.secenek]);
  assert.ok(CSS.includes(".vk-bos>.vk-logo-sec{max-width:60ch;margin-block:var(--s2);text-align:start}"));
  assert.equal((KOD.match(/vk-logo-sec/g) || []).length, 1);
});

/* ---------- ?v ---------- */
test("?v: kutuphane TR/EN varlik-sayfa f48 + varlik.css f39; ai-video TR/EN klip-arayuz f38 (VCSS f39); eski sürüm yok; satır içi stil/HTML dizesi yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) { const h = oku(p);
    assert.ok(h.includes("/assets/varlik-sayfa.js?v=f57\"") && h.includes("/assets/varlik.css?v=f48\""), p); assert.ok(!/varlik-sayfa\.js\?v=f47|varlik\.css\?v=f38/.test(h), p); }
  for (const p of ["ai-video.html", "en/ai-video.html"]) { const h = oku(p); assert.ok(h.includes("/assets/aivideo-klip-arayuz.js?v=f47\"") && !h.includes("aivideo-klip-arayuz.js?v=f37"), p); }
  assert.match(oku("assets/aivideo-klip-arayuz.js"), /VCSS = '\/assets\/varlik\.css\?v=f48'/);
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f57 ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f48 "));
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
});
