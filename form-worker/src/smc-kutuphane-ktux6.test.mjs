// node --test src/smc-kutuphane-ktux6.test.mjs — Kütüphane ktux6 (28.12): yükleme kuyruğu. Yalnız istemci (varlik-sayfa.js f29 +
// varlik.css f24 + VCSS eşi aivideo-klip-arayuz.js f23 — f27/f22/f21 ilk sürüm, f28/f23/f22 inceleme düzeltmeleri, son ?v artışı; kutuphane.html / en/library.html / ai-video TR+EN yalnız ?v); sunucu, varlik.js,
// kabuk ve sayaç davranışı değişmez [hak/ödeme]: Yeniden dene yeni bir POST'tur, günlük sayaçtan bugünkü gibi bir hak düşer (K4).
// 1 bitiş: tek toast (TR/EN), yeni kart 2 sn çerçeve, biten satırda çubuk yok + ✓/! ikonu, çalışırken yüzde, "Bitenleri temizle"
// 2 VE-15: yüklenen dosya listede yoksa not + "Süzgeci temizle" · 3 HI-9a: Yeniden dene yalnız ağ/5xx/zaman aşımı, aynı File
// 4 YENİ-2: kuyruk sürerken beforeunload · 5 VE-8: süren yükleme "Yükleniyor…" (menü/seçim yok), eski "Yarım kaldı" + 24 saat notu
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
const Lf = (en) => (tr, e) => (en ? e : tr);
const bekle = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

/* sahte öğe (değişken sayıda sınıf, removeChild, hidden) */
function oge(ad) {
  const o = { ad, hidden: false, ozn: {}, cocuk: [], sinif: new Set(), odak: 0, dinle: {}, ust: null, _t: "", belge: null,
    classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
    appendChild(x) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; o.cocuk.push(x); return x; },
    insertBefore(x, ref) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; },
    removeChild(x) { o.cocuk = o.cocuk.filter((c) => c !== x); x.ust = null; return x; },
    get parentNode() { return o.ust; }, get firstChild() { return o.cocuk[0] || null; },
    addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); }, ates(t) { (o.dinle[t] || []).forEach((f) => f({ preventDefault() {} })); },
    focus() { o.odak++; if (o.belge) o.belge.activeElement = o; } };
  Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
  Object.defineProperty(o, "textContent", { get() { return o._t; }, set(v) { o._t = String(v); } });
  return o;
}
const el = (belge) => (tag, cls, txt, ozn) => { const o = oge(tag); o.belge = belge; if (cls) o.className = cls; if (txt != null) o.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) o.setAttribute(k, ozn[k]); return o; };

/* ---------- kuyruk düzeneği: gerçek sirayiIsle + satır/toast/çıkış işlevleri ---------- */
const KUYRUK_KOD = ["function partiSonu(", "function sirayiIsle(", "function yuzde(", "function tekrarMi(", "function satirBitti(", "function yenidenDene(", "function temizleGuncelle(",
  "function cikisUyari(", "function cikisKoru(", "function bitisMetni(", "function yeniIsaretle(", "function bitisBildir("].map((b) => kes(KOD, b)).join("\n");
function kuyrukKur({ en = false, sonuc = {}, gorunenIds = null, gorunum = "ana", tur = "", listeSonuc = true } = {}) {
  const belge = { activeElement: null }, E = el(belge), cagri = [], toastlar = [], ozetler = [], dinleyici = [];
  const kuyrukL = oge("kuyrukL"), kuyrukTem = oge("kuyrukTem"), izgara = oge("izgara");
  const S = { kuyruk: [], calisiyor: false, ogeler: [], gorunum, tur, ara: "", araHam: "", sirala: "yeni" };
  const yuklemeler = [];
  const V = {
    yukle(f, opts, ilerle) { yuklemeler.push({ f, opts }); ilerle("dosya", 0.45); const r = (sonuc[f.name] || []).shift() || { ok: true, id: "y-" + f.name }; return Promise.resolve(r); },
    hataMesaj: (j) => "hata:" + j._s, metin: (k) => "metin:" + k };
  const ctx = vm.createContext({
    S, L: Lf(en), EN: en, DIL: en ? "en" : "tr", d: belge, V, el: E, ikon: (ad) => { const o = oge("svg"); o.ikon = ad; return o; }, str: (x) => (x == null ? "" : String(x)),
    a: { genelHata: () => cagri.push("genelHata"), bildir: (m, t) => cagri.push("bildir:" + t + ":" + m) },
    proMu: (j) => !!j && j._s === 403 && j.error === "plan_required", kilitGoster: () => { cagri.push("kilit"); S.kilit = true; },
    yukDurumYaz: () => {}, secimSifirla: () => cagri.push("secimSifirla"), yukleListe: (devam, sessiz) => { cagri.push(["liste", devam, sessiz]); return typeof listeSonuc === "function" ? listeSonuc() : Promise.resolve(listeSonuc); },
    /* kt2ux3: hatalı parti toast yerine kuyruğun başındaki özete yazar; null = özet silindi */
    ozetYaz: (m, ids) => ozetler.push({ m, ids }), ozetSil: () => ozetler.push(null), logoMu: () => false, kitLogoYok: () => false,
    kuyrukL, kuyrukTem, izgara, setTimeout, clearTimeout,
    $: (s, k) => (s === ".vk-is--bitti" ? (k || kuyrukL).cocuk.find((x) => x.sinif.has("vk-is--bitti")) || null : null),
    $$: (s) => (s === ".vk-kart" ? izgara.cocuk.slice() : s === ".vk-kart--yeni" ? izgara.cocuk.filter((x) => x.sinif.has("vk-kart--yeni")) : []),
    window: { addEventListener: (t, f) => dinleyici.push(["ekle", t, f]), removeEventListener: (t, f) => dinleyici.push(["kaldir", t, f]) },
    CK: { toast: (o) => { const t = { o, kapandi: 0, kapat() { t.kapandi++; } }; toastlar.push(t); return t; } },
    gorunen: () => (gorunenIds || yuklemeler.map((y) => "y-" + y.f.name)).map((id) => ({ id })), suzgecTemizle: (ids) => cagri.push("suzgecTemizle:" + ids.join(",")),
  });
  vm.runInContext(KUYRUK_KOD + "\nfunction yukSonuTazele(p){return yukleListe(false,!!p)} /* ktux11: başa ekleme yolu smc-kutuphane-ktux11 testinde; burada eski tazeleme yolu */\nvar cikisDinle=false;var yeniZ=0,bitisT=null,partiNo=0;var dusen=new Set();this.dusen=dusen;this.f=sirayiIsle;this.bitisBildir=bitisBildir;this.yuzde=yuzde;this.tekrarMi=tekrarMi;this.bitisMetni=bitisMetni;", ctx);
  let no = 0;
  const ekleDosya = (ad, { logo = false, etiket = "" } = {}) => {
    const n = ++no, li = E("li", "vk-is"), f = { name: ad };
    const adP = E("p", "vk-is__ad", ad, { id: "vk-is-a-" + n }), cub = E("progress", "ck-ilerleme", null, { value: "0" }), dm = E("p", "vk-is__durum ince", "Sırada", { id: "vk-is-d-" + n });
    li.appendChild(adP); li.appendChild(cub); li.appendChild(dm); kuyrukL.appendChild(li);
    const is = { f, li, cub, dm, logo, etiket, adId: "vk-is-a-" + n, dmId: "vk-is-d-" + n };
    S.kuyruk.push(is); return is;
  };
  return { ctx, S, cagri, toastlar, ozetler, ozet: () => ozetler.filter(Boolean), dinleyici, yuklemeler, ekleDosya, kuyrukL, kuyrukTem, izgara, belge, E };
}
const dugme = (li) => li.cocuk.find((x) => x.sinif.has("vk-is__tekrar") && !x.hidden) || null;

/* ---------- 1 bitiş geri bildirimi ---------- */
test("1 OZ-3b: 3 dosyada biri 500 → toast yok, kuyruğun başında tek özet '2 dosya yüklendi, 1 dosya yüklenemedi.' (kt2ux3); hatasızda tek toast, liste tazelemesi sessiz; EN eşi", async () => {
  for (const en of [false, true]) {
    const t = kuyrukKur({ en, sonuc: { "c.png": [{ ok: false, hata: { _s: 500, error: "server" }, kaldirildi: true }] }, gorunenIds: ["y-a.png", "y-b.png"] });
    t.ekleDosya("a.png"); t.ekleDosya("b.png"); t.ekleDosya("c.png");
    t.ctx.f(); await bekle(30);
    assert.equal(t.toastlar.length, 0, "hatalı partide toast yok (hata satırlarını örtmesin)"); assert.equal(t.ozet().length, 1, "parti başına tek özet");
    assert.equal(t.ozet()[0].m, en ? "2 files uploaded, 1 file couldn’t be uploaded." : "2 dosya yüklendi, 1 dosya yüklenemedi.");
    assert.equal(t.ozet()[0].ids, null, "hepsi görünürken 'Süzgeci temizle' yok");
    assert.deepEqual(t.cagri.filter((c) => Array.isArray(c)), [["liste", false, true]], "liste bir kez, durum satırına yazmadan (sessiz)");
    assert.equal(t.S.yukParti, null);
  }
  const t = kuyrukKur(); t.ekleDosya("a.png"); t.ekleDosya("b.png"); t.ekleDosya("c.png"); t.ctx.f(); await bekle(30);
  assert.equal(t.toastlar.length, 1); assert.equal(t.ozet().length, 0); assert.equal(t.toastlar[0].o.metin, "3 dosya yüklendi."); assert.equal(t.toastlar[0].o.tur, "basari");
  assert.equal(t.ctx.bitisMetni(0, 1), "1 dosya yüklenemedi."); assert.equal(t.ctx.bitisMetni(1, 0), "1 dosya yüklendi.");
  const e = kuyrukKur({ en: true });
  assert.equal(e.ctx.bitisMetni(1, 0), "1 file uploaded."); assert.equal(e.ctx.bitisMetni(3, 0), "3 files uploaded."); assert.equal(e.ctx.bitisMetni(0, 2), "2 files couldn’t be uploaded.");
  assert.ok(KOD.includes("if(S.gorunum==='ana'&&!sessiz)durum.textContent=sonucMetni(gorunen().length);"), "durum satırı kuyruk sonunda ayrıca duyurmaz");
  assert.ok(KOD.includes("function partiSonu(p,ok){if(S.yukBekle===p){S.yukBekle=null;yukDurumYaz()}if(p&&!S.kilit)bitisBildir(p,ok===true)}") && KOD.includes("if(!S.kilit)yukSonuTazele(p).then(function(ok){partiSonu(p,ok)},function(){partiSonu(p)});return}") /* ktux11: başa ekleme ya da yeniden liste */);
});
test("1 UX-17: biten satırda çubuk yok, başta ✓ (ok) / ! (hata) ikonu, metin aynı; çalışırken yüzde (TR %45, EN 45%)", async () => {
  const t = kuyrukKur({ sonuc: { "b.png": [{ ok: false, hata: { _s: 500 } }] } });
  const a = t.ekleDosya("a.png"), b = t.ekleDosya("b.png");
  const yuzdeler = [];
  const yuk = t.ctx.V.yukle; t.ctx.V.yukle = (f, o, il) => yuk(f, o, (as, or) => { il(as, or); yuzdeler.push(f.name === "a.png" ? a.dm.textContent : b.dm.textContent); });
  t.ctx.f(); await bekle(30);
  assert.deepEqual(yuzdeler, ["Yükleniyor… %45", "Yükleniyor… %45"]);
  assert.equal(kuyrukKur({ en: true }).ctx.yuzde(45), "45%");
  assert.ok(a.li.sinif.has("vk-is--bitti") && a.li.sinif.has("vk-is--ok") && b.li.sinif.has("vk-is--hata"));
  assert.equal(a.li.cocuk[0].className, "vk-is__ikon vk-is__ikon--ok"); assert.equal(a.li.cocuk[0].cocuk[0].ikon, "tamam"); assert.equal(a.li.cocuk[0].getAttribute("aria-hidden"), "true");
  assert.equal(b.li.cocuk[0].className, "vk-is__ikon vk-is__ikon--hata"); assert.equal(b.li.cocuk[0].cocuk[0].ikon, "unlem");
  assert.equal(a.dm.textContent, "Yüklendi"); assert.equal(b.dm.textContent, "hata:500", "hata metni V.hataMesaj, aynen");
  assert.ok(/\n\.vk-is--bitti>\.ck-ilerleme\{display:none\}/.test(CSS), "çubuk gizli");
  assert.ok(CSS.includes(".vk-is.vk-is--bitti{grid-template-columns:auto minmax(0,1fr)}") && CSS.includes(".vk-is--bitti>:not(.vk-is__ikon){grid-column:2}"));
  assert.ok(CSS.includes(".vk-is__ikon--ok{color:var(--ok)}") && CSS.includes(".vk-is__ikon--hata{color:var(--danger)}"));
  assert.ok(/@media \(forced-colors:active\)\{[^@]*\.vk-is__ikon\{color:CanvasText\}/.test(CSS));
  assert.ok(KOD.includes("tamam:['M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0z','M8 12.5l2.5 2.5 5.5-6']") && KOD.includes("unlem:['M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0z','M12 7.5v5.5','M12 16.5h.01']"));
});
test("1 OZ-3b: yeni kartlar 2 sn çerçeve (sınıf 2 sn sonra kalkar); CSS --sel-mark outline, azaltılmış harekette animasyon yok, forced Highlight", async () => {
  const t = kuyrukKur({ gorunenIds: ["7"] });
  for (const id of ["7", "8"]) { const k = oge("kart"); k.setAttribute("data-id", id); t.izgara.appendChild(k); }
  const zam = []; t.ctx.setTimeout = (f, ms) => { zam.push(ms); f(); return 1; };
  t.ctx.bitisBildir({ no: 0, ok: ["7"], hata: 0, durdu: false }, true);
  assert.deepEqual(zam, [2000]);
  assert.equal(t.izgara.cocuk.filter((k) => k.sinif.has("vk-kart--yeni")).length, 0, "2 sn sonra kalkar");
  const u = kuyrukKur({ gorunenIds: ["7"] }); const k = oge("kart"); k.setAttribute("data-id", "7"); u.izgara.appendChild(k);
  u.ctx.setTimeout = () => 1; u.ctx.bitisBildir({ no: 0, ok: ["7"], hata: 0, durdu: false }, true);
  assert.ok(k.sinif.has("vk-kart--yeni"));
  assert.ok(CSS.includes(".vk-kart--yeni{outline:2px solid var(--sel-mark);outline-offset:2px;animation:vk-yeni var(--sure-2000) linear forwards}"));
  assert.ok(/@media \(prefers-reduced-motion:reduce\)\{[^}]*\}?[^@]*\.vk-kart--yeni\{animation:none\}/.test(CSS), "azaltılmış harekette animasyon yok");
  assert.ok(/@media \(forced-colors:active\)\{[^@]*\.vk-kart--yeni\{outline:3px solid Highlight;animation:none\}/.test(CSS));
  assert.ok(!/\.vk-kart--yeni\{[^}]*--accent/.test(CSS), "amber yok");
});
test("1 'Bitenleri temizle': yalnız biten satır varken görünür; biten satırları kaldırır, süreni bırakır, boşsa kuyruk gizli, odak 'Dosya seç'", async () => {
  const t = kuyrukKur(); t.ekleDosya("a.png"); assert.equal(t.kuyrukTem.hidden, false, "başlangıç değeri testte false");
  t.kuyrukTem.hidden = true; t.ctx.f(); await bekle(30);
  assert.equal(t.kuyrukTem.hidden, false, "biten satır var → görünür");
  const belge = { activeElement: null }, kuyrukL = oge("kuyrukL"), kuyrukTem = oge("kuyrukTem"), sec = oge("sec"); sec.belge = belge;
  const biten = oge("li"), suren = oge("li"); biten.sinif.add("vk-is--bitti"); kuyrukL.appendChild(biten); kuyrukL.appendChild(suren);
  let ozetSilindi = 0;
  const kod = KOD.slice(KOD.indexOf("  kuyrukTem.addEventListener('click',"), KOD.indexOf("  var cikisDinle=false;"));
  vm.runInContext(kod, vm.createContext({ kuyrukTem, kuyrukL, sec, ozetSil() { ozetSilindi++; }, kuyrukKip() {}, $$: (s, k) => k.cocuk.filter((x) => x.sinif.has("vk-is--bitti")) }));
  kuyrukTem.ates("click");
  assert.deepEqual(kuyrukL.cocuk, [suren]); assert.equal(kuyrukL.hidden, false); assert.equal(kuyrukTem.hidden, true); assert.equal(sec.odak, 1); assert.equal(ozetSilindi, 1, "satırlarla birlikte özet de gider");
  suren.sinif.add("vk-is--bitti"); kuyrukTem.ates("click"); assert.equal(kuyrukL.hidden, true, "boşalınca kuyruk gizli");
  assert.ok(KOD.includes("var kuyrukTem=el('button','btn btn-cizgi btn-kucuk vk-kuyruk-temizle',L('Bitenleri temizle','Clear finished'),{type:'button',id:'vk-kuyruk-temizle'});kuyrukTem.hidden=true;"));
  assert.ok(CSS.includes(".vk-kuyruk-temizle[hidden],.vk-is__tekrar[hidden]{display:none}"));
});

/* ---------- 2 VE-15 ---------- */
test("2 VE-15: yüklenen dosya süzgeç yüzünden listede yoksa toast'a not + 'Süzgeci temizle' (TR/EN); hepsi görünürse yok", () => {
  for (const en of [false, true]) {
    const t = kuyrukKur({ en, gorunenIds: ["5"], tur: "video" });
    t.ctx.bitisBildir({ no: 0, ok: ["5", "6"], hata: 0, durdu: false }, true);
    const o = t.toastlar[0].o;
    assert.equal(o.metin, en ? "2 files uploaded. Some are hidden by your filter." : "2 dosya yüklendi. Süzgeç yüzünden bazıları görünmüyor.");
    assert.equal(o.eylem, en ? "Clear filter" : "Süzgeci temizle");
    o.eylemFn(); assert.ok(t.cagri.includes("suzgecTemizle:5,6"));
  }
  const g = kuyrukKur({ gorunenIds: ["5"], gorunum: "cop", tur: "video" }); g.ctx.bitisBildir({ no: 0, ok: ["5", "6"], hata: 0, durdu: false }, true);
  assert.equal(g.toastlar[0].o.eylem, undefined, "çöp görünümünde not yok");
  const s = kuyrukKur({ gorunenIds: [], tur: "video" }); s.ctx.bitisBildir({ no: 0, ok: ["5"], hata: 0, durdu: false }, false);
  assert.equal(s.toastlar[0].o.eylem, undefined, "liste çizilmediyse (yerine yeni istek geçti) görünürlük bilinmez, not yok");
  const d = kuyrukKur(); d.ctx.bitisBildir({ no: 0, ok: ["5"], hata: 1, durdu: true }, true); assert.equal(d.toastlar.length, 0, "plan/oturum durdurdu → toast yok");
});
test("2 VE-15: 'Süzgeci temizle' tür Tümü, arama boş, sıra En yeni; liste gelince yeni kart çerçeveli ve odakta", async () => {
  const radyo = (dg, sec) => { const r = oge("r"); r.setAttribute("data-deger", dg); r.setAttribute("aria-checked", sec ? "true" : "false"); r.tabIndex = sec ? 0 : -1; return r; };
  const turG = oge("turG"), rs = [radyo("tumu", false), radyo("video", true)]; rs.forEach((r) => turG.appendChild(r));
  const araI = { value: "kapak" }, S = { tur: "video", ara: "kapak", araHam: "kapak", sirala: "ad", gorunum: "ana" }, cagri = [];
  const kart = oge("kart"), bir = oge("btn"); kart.sinif.add("vk-kart--yeni");
  const ctx = vm.createContext({ S, araI, turG, araZ: 0, araSayfa: 3, clearTimeout, izgara: oge("izgara"),
    $$: (s, k) => k.cocuk.slice(), $: (s, k) => (s === ".vk-kart--yeni" ? kart : s === ".vk-birincil" ? bir : null),
    siraGuncelle: () => cagri.push("sira"), urlYaz: (it) => cagri.push("url:" + it), gorunumAyarla: () => cagri.push("gorunum"),
    yukleListe: (dv) => { cagri.push("liste:" + dv); return Promise.resolve(true); }, yeniIsaretle: (ids) => cagri.push("isaret:" + ids.join(",")) });
  ctx.dar = () => false; /* ktux7: odak hedefi birincil() (genişte .vk-birincil) */
  vm.runInContext(kes(KOD, "function birincil(") + "\n" + kes(KOD, "function suzgecTemizle(") + ";this.f=suzgecTemizle", ctx);
  await ctx.f(["9"]);
  assert.equal(araI.value, ""); assert.equal(S.tur, ""); assert.equal(S.ara, ""); assert.equal(S.araHam, ""); assert.equal(S.sirala, "yeni"); assert.equal(ctx.araSayfa, 0);
  assert.deepEqual(rs.map((r) => [r.getAttribute("aria-checked"), r.tabIndex]), [["true", 0], ["false", -1]]);
  assert.deepEqual(cagri, ["sira", "url:false", "liste:false", "isaret:9"]); assert.equal(bir.odak, 1);
  S.gorunum = "cop"; cagri.length = 0; await ctx.f(["9"]);
  assert.equal(S.gorunum, "ana"); assert.deepEqual(cagri.slice(0, 2), ["url:true", "gorunum"], "çöpteyse ana listeye döner");
});

/* ---------- 3 HI-9a ---------- */
test("3 HI-9a: Yeniden dene yalnız ağ (_s 0), 5xx ve zaman aşımında; 413/415/429/400/403 ve bilinmeyen hatada yok", () => {
  const t = kuyrukKur();
  for (const s of [0, 500, 502, 503]) assert.equal(t.ctx.tekrarMi({ _s: s }), true, String(s));
  for (const s of [413, 415, 429, 400, 403, 404, 409, undefined]) assert.equal(t.ctx.tekrarMi({ _s: s }), false, String(s));
  assert.equal(t.ctx.tekrarMi(null), false);
});
test("3 HI-9a: hatalı satırda 'Yeniden dene' aynı File ve aynı seçimlerle yeni yükleme (1 POST) → satır ✓; 413/429 satırında düğme yok [hak/ödeme]", async () => {
  const t = kuyrukKur({ sonuc: { "c.png": [{ ok: false, hata: { _s: 0, error: "network" }, kaldirildi: true }], "d.png": [{ ok: false, hata: { _s: 413, error: "size" } }] } });
  t.ekleDosya("a.png"); const c = t.ekleDosya("c.png", { logo: true, etiket: "kampanya" }); const d = t.ekleDosya("d.png");
  t.ctx.f(); await bekle(30);
  const b = dugme(c.li);
  assert.ok(b, "ağ hatasında düğme var"); assert.equal(b.textContent, "Yeniden dene"); assert.equal(b.getAttribute("aria-describedby"), c.adId + " " + c.dmId);
  assert.equal(dugme(d.li), null, "413'te düğme yok");
  assert.equal(c.dm.textContent, "hata:0 metin:yarim", "hata metni ve yarım notu aynen");
  const once = t.yuklemeler.length;
  t.belge.activeElement = b; b.ates("click");
  assert.equal(b.hidden, true, "düğme önce gizlenir (tıklama sürerken DOM'dan çıkmaz: panel kapanmasın)");
  assert.equal(c.li.getAttribute("tabindex"), "-1"); assert.equal(t.belge.activeElement, c.li, "odak satıra");
  await bekle(30); await new Promise((r) => setTimeout(r, 10));
  assert.equal(t.yuklemeler.length - once, 1, "tek yeni yükleme (yeni POST)");
  const son = t.yuklemeler.at(-1); assert.equal(son.f, c.f, "aynı File nesnesi"); assert.deepEqual({ ...son.opts }, { logo: true, etiket: "kampanya" });
  assert.ok(c.li.sinif.has("vk-is--ok") && !c.li.sinif.has("vk-is--hata")); assert.equal(c.dm.textContent, "Yüklendi");
  assert.equal(c.li.cocuk.filter((x) => x.sinif.has("vk-is__tekrar")).length, 0, "gizli düğme olay bitince çıkar");
  assert.equal(c.li.cocuk.filter((x) => x.sinif.has("vk-is__ikon")).length, 1, "tek ikon (eskisi kalktı)");
  assert.equal(t.ozet().length, 1); assert.equal(t.ozetler.at(-1), null, "eski özet yeni parti başlarken silinir"); assert.equal(t.toastlar.length, 1);
  assert.equal(t.toastlar[0].o.metin, "1 dosya yüklendi.");
  const r = kuyrukKur({ sonuc: { "a.png": [{ ok: false, hata: { _s: 429, limit: 60 } }] } });
  const ra = r.ekleDosya("a.png"), rb = r.ekleDosya("b.png"); r.ctx.f(); await bekle(30);
  assert.equal(dugme(ra.li), null); assert.equal(dugme(rb.li), null, "429 kalan satırları da düğmesiz");
  assert.equal(r.ozet()[0].m, "2 dosya yüklenemedi."); assert.equal(r.toastlar.length, 0);
  assert.ok(SAYFA.includes("[hak/ödeme] Yeniden dene aynı File ve aynı seçimlerle kuyruğa döner; yeni bir POST’tur, günlük sayaçtan bugünkü gibi bir hak düşer (K4)."));
});

/* ---------- 4 YENİ-2 ---------- */
test("4 YENİ-2: kuyruk sürerken beforeunload kayıtlı, bitince kalkar; plan düşmesinde de kalkar ve toast yok", async () => {
  const t = kuyrukKur(); t.ekleDosya("a.png"); t.ekleDosya("b.png");
  let ara = null; const yuk = t.ctx.V.yukle; t.ctx.V.yukle = (...x) => { ara = ara || t.dinleyici.map((d) => d[0]).join(","); return yuk(...x); };
  t.ctx.f(); await bekle(30);
  assert.equal(ara, "ekle", "yükleme sürerken kayıtlı");
  assert.deepEqual(t.dinleyici.map((d) => d[0] + ":" + d[1]), ["ekle:beforeunload", "kaldir:beforeunload"]);
  assert.equal(t.dinleyici[0][2], t.dinleyici[1][2], "aynı dinleyici kalkar");
  const e = { preventDefault() { e.p = 1; } }; t.dinleyici[0][2](e); assert.equal(e.p, 1); assert.equal(e.returnValue, "");
  const p = kuyrukKur({ sonuc: { "a.png": [{ ok: false, hata: { _s: 403, error: "plan_required" } }] } });
  p.ekleDosya("a.png"); const pb = p.ekleDosya("b.png"); p.ctx.f(); await bekle(30);
  assert.deepEqual(p.dinleyici.map((d) => d[0]), ["ekle", "kaldir"]); assert.equal(p.toastlar.length, 0);
  assert.equal(pb.dm.textContent, "Durduruldu"); assert.ok(pb.li.sinif.has("vk-is--bitti"));
  assert.equal(p.cagri.filter((c) => Array.isArray(c)).length, 0, "kilitteyken liste istenmez");
});

/* ---------- 5 VE-8 ---------- */
/* ktux11: kartSec (Seç kipi yerinde) için basit seçici ($: "etiket.sınıf" ya da [data-vk="x"]) */
const secEs = (x, s) => { const m = /^\[data-vk="([^"]+)"\]$/.exec(s); if (m) return !!x.ozn && x.ozn["data-vk"] === m[1];
  const [t, ...c] = s.split("."); return (!t || String(x.tagName || x.ad || "").toLowerCase() === t) && c.every((k) => x.sinif && x.sinif.has(k)); };
const secBul = (s, k) => { let r = null; (function g(x) { (x.cocuk || []).forEach((y) => { if (!r && secEs(y, s)) r = y; if (!r) g(y); }); })(k); return r; };
const kalkSar = (o) => { o.remove = () => { if (o.ust) { o.ust.cocuk = o.ust.cocuk.filter((c) => c !== o); o.ust = null; } };
  o.insertBefore = (x, ref) => { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; }; return o; };
function kartKur({ en = false, secKip = false } = {}) {
  const belge = { activeElement: null }, E0 = el(belge), E = (...x) => kalkSar(E0(...x));
  const ctx = vm.createContext({ L: Lf(en), S: { secKip, secili: new Set() }, a: { ORNEK: false }, IKON: { gorsel: 1, video: 1 }, ikon: (ad) => { const o = oge("svg"); o.ikon = ad; return o; },
    $: secBul, bul: () => null,
    gozcu: null, resimYukle: () => {}, kucukGozle: () => {}, DIL: en ? "en" : "tr", TUR_AD: { gorsel: en ? "Image" : "Görsel", video: "Video" }, V: { boyutYaz: () => "2 MB", etiketAyir: () => ({ liste: [] }) },
    el: E, ekle: (p, ...c) => { c.forEach((x) => x && p.appendChild(x)); return p; }, gidNo: 0, yayinDugme: () => null,
    oge: (m, vk) => { const li = kalkSar(oge("li")); const b = E("button", "ck-acilir__oge", m, { "data-vk": vk }); li.appendChild(b); return li; }, copVar: () => true, str: (x) => (x == null ? "" : String(x)), Date,
    EN: en, Intl, kucukErisim: () => {}, dar: () => false });
  /* ktux7: kart() meta/tarih yardımcılarını da çağırır */
  vm.runInContext(["var SUREN_MS=15*60000;var dusen=new Set();", kes(KOD, "function zamanMs("), kes(KOD, "function surenMi("), kes(KOD, "function surenK("), kes(KOD, "function secilir("),
    kes(KOD, "function sureYaz("), kes(KOD, "function metaYaz("), kes(KOD, "function goreTarih("), kes(KOD, "function kart("), kes(KOD, "function kartSec(")].join("\n") + ";this.kart=kart;this.surenMi=surenMi;this.zamanMs=zamanMs;this.dusen=dusen;this.secilir=secilir", ctx);
  return ctx;
}
const ara = (o, f) => { const r = []; (function g(x) { if (f(x)) r.push(x); (x.cocuk || []).forEach(g); })(o); return r; };
const sql = (msOnce) => new Date(Date.now() - msOnce).toISOString().slice(0, 19).replace("T", " ");
test("5 VE-8: hazır olmayan satır 5 dk önce → 'Yükleniyor…' (nötr rozet, ⋯ menü ve Çöpe taşı yok); 2 gün önce → 'Yarım kaldı' + 24 saat notu + menü (TR/EN)", () => {
  for (const en of [false, true]) {
    const c = kartKur({ en });
    const yeni = c.kart({ id: 1, tur: "gorsel", ad: "afis.jpg", durum: "yukleniyor", created_at: sql(5 * 60000) });
    const roz = ara(yeni, (x) => x.sinif && x.sinif.has("vk-yarim"))[0];
    assert.equal(roz.textContent, en ? "Uploading…" : "Yükleniyor…"); assert.equal(roz.className, "ck-rozet vk-yarim", "nötr rozet (uyarı değil)");
    assert.equal(ara(yeni, (x) => x.sinif && (x.sinif.has("vk-menu") || x.sinif.has("ck-acilir__oge"))).length, 0, "⋯ ve Çöpe taşı yok");
    assert.equal(ara(yeni, (x) => x.textContent === (en ? "Removed automatically within 24 hours" : "24 saat içinde kendiliğinden silinir")).length, 0);
    const eski = c.kart({ id: 2, tur: "video", ad: "reels.mp4", durum: "yukleniyor", created_at: sql(2 * 86400000) });
    const r2 = ara(eski, (x) => x.sinif && x.sinif.has("vk-yarim"))[0];
    assert.equal(r2.textContent, en ? "Incomplete" : "Yarım kaldı"); assert.equal(r2.className, "ck-rozet vk-yarim ck-rozet--uyari");
    assert.equal(ara(eski, (x) => x.sinif && x.sinif.has("vk-meta") && x.textContent === (en ? "Removed automatically within 24 hours" : "24 saat içinde kendiliğinden silinir")).length, 1);
    assert.deepEqual(ara(eski, (x) => x.sinif && x.sinif.has("ck-acilir__oge")).map((x) => x.textContent), [en ? "Move to trash" : "Çöp kutusuna taşı"]);
    const hazir = c.kart({ id: 3, tur: "gorsel", ad: "a.png", durum: "hazir", created_at: sql(0) });
    assert.equal(ara(hazir, (x) => x.sinif && x.sinif.has("vk-yarim")).length, 0);
  }
  const s = kartKur({ secKip: true });
  const yeni = s.kart({ id: 1, tur: "gorsel", ad: "afis.jpg", durum: "yukleniyor", created_at: sql(60000) });
  assert.equal(ara(yeni, (x) => x.ozn && x.ozn["data-vk"] === "sec").length, 0, "Seç kipinde süren yükleme seçilemez");
  const eski = s.kart({ id: 2, tur: "gorsel", ad: "b.jpg", durum: "yukleniyor", created_at: sql(86400000) });
  assert.equal(ara(eski, (x) => x.ozn && x.ozn["data-vk"] === "sec").length, 1);
  assert.ok(KOD.includes("var n=S.secili.size,gor=gorunen().filter(secilir),m=") && KOD.includes("var gor=gorunen().filter(secilir),hepsi=") && KOD.includes("function secilir(v){return !surenK(v)}"), "Tümünü seç süren yüklemeyi almaz");
});
test("5 VE-8: tarih çözümleme (SQLite UTC, ISO, ms) 15 dk sınırı; okunamazsa yarım sayılır; çöp 'önce' aynı yardımcıyla", () => {
  const c = kartKur(), simdi = Date.parse("2026-12-28T12:00:00Z");
  const v = (created_at) => ({ durum: "yukleniyor", created_at });
  assert.equal(c.surenMi(v("2026-12-28 11:50:00"), simdi), true, "10 dk");
  assert.equal(c.surenMi(v("2026-12-28 11:44:59"), simdi), false, "15 dk'dan eski");
  assert.equal(c.surenMi(v("2026-12-28T11:55:00Z"), simdi), true, "ISO");
  assert.equal(c.surenMi(v("2026-12-28T14:55:00+03:00"), simdi), true, "saat dilimli");
  assert.equal(c.surenMi(v(simdi - 60000), simdi), true, "ms sayı");
  assert.equal(c.surenMi(v("bozuk"), simdi), false); assert.equal(c.surenMi(v(null), simdi), false);
  assert.equal(c.surenMi({ durum: "hazir", created_at: "2026-12-28 11:59:00" }, simdi), false);
  assert.ok(KOD.includes("var t=zamanMs(v&&v.silindi_at);"), "çöp 'önce' satırı aynı çözümleyici (ktux13: copGecenGun/copKalanGun)");
});

/* ---------- değişmeyenler + yeni dizeler ---------- */
test("değişmeyen: hak/kota/kilit/biçim sınırı metinleri bayt bayt aynı; sayaç ve sunucu yok; yeni görünür dizeler yalnız plandakiler", () => {
  for (const s of [
    "L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',\n    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.')",
    "L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans')",
    "el('span','ck-rozet ck-rozet--bilgi',L('Pro’da var','Available on Pro'))",
    "el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':'','data-birincil-yedek':''})",
    "L('Görsel ve logo: PNG, JPEG, WebP, SVG · en çok 10 MB. SVG, logo olarak PNG biçiminde saklanır.','Images and logos: PNG, JPEG, WebP, SVG · up to 10 MB. SVGs are saved as logos in PNG format.')",
    "L('Video: MP4, MOV, WebM · 50 MB · PDF: 20 MB','Video: MP4, MOV, WebM · 50 MB · PDF: 20 MB')",
    "kotaMetin.textContent=V.kotaYaz(k,DIL);",
  ]) assert.ok(SAYFA.includes(s), s.slice(0, 60));
  for (const s of ["L('Bitenleri temizle','Clear finished')", "L('Süzgeç yüzünden bazıları görünmüyor.','Some are hidden by your filter.')", "L('Yükleniyor…','Uploading…')",
    "L('24 saat içinde kendiliğinden silinir','Removed automatically within 24 hours')", "L('Yeniden dene','Try again')", "L('Süzgeci temizle','Clear filter')",
    "L(n+' dosya yüklendi',n===1?'1 file uploaded':n+' files uploaded')", "L(h+' dosya yüklenemedi',h===1?'1 file couldn’t be uploaded':h+' files couldn’t be uploaded')"]) assert.ok(KOD.includes(s), s);
  assert.equal((KOD.match(/ck-rozet--bilgi/g) || []).length, 1);
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
  assert.doesNotMatch(oku("assets/varlik.js"), /beforeunload|yukParti/, "V değişmez");
});
test("?v: varlik-sayfa.js + varlik.css güncel sürüm (TR+EN), VCSS eşi aivideo-klip-arayuz.js güncel sürüm (ai-video TR+EN); eski sürüm yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f46">') && h.includes('<script src="/assets/varlik-sayfa.js?v=f55" defer></script>'), p);
    for (const e of ["varlik.css?v=f21", "varlik.css?v=f22", "varlik.css?v=f23", "varlik-sayfa.js?v=f26", "varlik-sayfa.js?v=f27", "varlik-sayfa.js?v=f28"]) assert.ok(!h.includes(e), p + " eski " + e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f45" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f20") && !h.includes("aivideo-klip-arayuz.js?v=f21") && !h.includes("aivideo-klip-arayuz.js?v=f22"), p);
  }
  assert.match(oku("assets/aivideo-klip-arayuz.js"), /VCSS = '\/assets\/varlik\.css\?v=f46'/);
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f55 ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f46 "));
});

/* ---------- inceleme düzeltmeleri ---------- */
test("inceleme #1: yüklemesi düşüp yarım satırı silinemeyen id bu sekmede süren sayılmaz → 'Yarım kaldı' + Çöpe taşı + seçilebilir", async () => {
  const t = kuyrukKur({ sonuc: {
    "c.png": [{ ok: false, hata: { _s: 0, error: "network" }, id: "h1", kaldirildi: false }],
    "d.png": [{ ok: false, hata: { _s: 500 }, id: "h2", kaldirildi: true }],
    "e.svg": [{ ok: false, hata: { _s: 415, error: "mime" } }] } });
  t.ekleDosya("c.png"); t.ekleDosya("d.png"); t.ekleDosya("e.svg"); t.ctx.f(); await bekle(30);
  assert.deepEqual([...t.ctx.dusen], ["h1"], "yalnız id'si olan ve silinemeyen");
  for (const en of [false, true]) {
    const c = kartKur({ en }); c.dusen.add("h1");
    const v = { id: "h1", tur: "gorsel", ad: "c.png", durum: "yukleniyor", created_at: sql(60000) };
    const k = c.kart(v);
    const roz = ara(k, (x) => x.sinif && x.sinif.has("vk-yarim"))[0];
    assert.equal(roz.textContent, en ? "Incomplete" : "Yarım kaldı"); assert.equal(roz.className, "ck-rozet vk-yarim ck-rozet--uyari");
    assert.deepEqual(ara(k, (x) => x.sinif && x.sinif.has("ck-acilir__oge")).map((x) => x.textContent), [en ? "Move to trash" : "Çöp kutusuna taşı"]);
    assert.ok(!k.sinif.has("vk-kart--suren")); assert.equal(c.secilir(v), true);
    const s = c.kart({ ...v, id: "h9" });
    assert.ok(s.sinif.has("vk-kart--suren"), "başka sekmenin süren yüklemesi süren kalır"); assert.equal(c.secilir({ ...v, id: "h9" }), false);
  }
});
test("inceleme #2: liste beklerken Yeniden dene aynı partiye katılır (kt2ux3): hata özeti hiç açılmaz, tek toast bütün partiyi sayar", async () => {
  for (const sira of [[0, 1], [1, 0]]) {
    const bekleyen = [];
    const t = kuyrukKur({ sonuc: { "c.png": [{ ok: false, hata: { _s: 500 }, kaldirildi: true }] }, listeSonuc: () => new Promise((r) => bekleyen.push(r)) });
    t.ekleDosya("a.png"); const c = t.ekleDosya("c.png"); t.ctx.f(); await bekle(30);
    assert.equal(bekleyen.length, 1, "ilk partinin liste isteği bekliyor"); assert.equal(t.toastlar.length, 0);
    dugme(c.li).ates("click"); await bekle(30); await new Promise((r) => setTimeout(r, 10));
    assert.equal(bekleyen.length, 2, "ikinci partinin liste isteği");
    for (const i of sira) { bekleyen[i](i === 0 ? false : true); await bekle(10); }
    assert.equal(t.toastlar.length, 1, "tek toast"); assert.equal(t.ozet().length, 0, "çözülmüş hatanın özeti açılmaz");
    assert.equal(t.toastlar[0].o.metin, "2 dosya yüklendi."); assert.equal(t.toastlar[0].o.tur, "basari");
  }
});
test("inceleme #3: liste tazelemesi hata dönerse (undefined) özet yine gelir, çerçevesiz ve notsuz; kilit kartı açıldıysa toast yok", async () => {
  const t = kuyrukKur({ listeSonuc: () => Promise.resolve(undefined), gorunenIds: [], tur: "video" }); t.ekleDosya("a.png"); t.ctx.f(); await bekle(30);
  assert.equal(t.toastlar.length, 1); assert.equal(t.toastlar[0].o.metin, "1 dosya yüklendi."); assert.equal(t.toastlar[0].o.eylem, undefined);
  const r = kuyrukKur({ listeSonuc: () => Promise.reject(new Error("x")) }); r.ekleDosya("a.png"); r.ctx.f(); await bekle(30);
  assert.equal(r.toastlar.length, 1, "liste reddedilse de özet");
  const k = kuyrukKur({ listeSonuc: () => { k.S.kilit = true; return Promise.resolve(undefined); } }); k.ekleDosya("a.png"); k.ctx.f(); await bekle(30);
  assert.equal(k.toastlar.length, 0, "kilit kartı konuşur");
});
test("inceleme #5: süzgeç varsayılandayken (tür Tümü, arama boş, sıra En yeni) ilk sayfa dışı dosya için not yok; kart çerçevesi sürer", () => {
  const t = kuyrukKur({ gorunenIds: ["5"] }); const k = oge("kart"); k.setAttribute("data-id", "5"); t.izgara.appendChild(k); t.ctx.setTimeout = () => 1;
  t.ctx.bitisBildir({ no: 0, ok: ["5", "6"], hata: 0, durdu: false }, true);
  assert.equal(t.toastlar[0].o.metin, "2 dosya yüklendi."); assert.equal(t.toastlar[0].o.eylem, undefined); assert.ok(k.sinif.has("vk-kart--yeni"));
  for (const [a, v] of [["araHam", "kapak"], ["sirala", "ad"], ["tur", "logo"]]) {
    const u = kuyrukKur({ gorunenIds: ["5"] }); u.S[a] = v; u.ctx.bitisBildir({ no: 0, ok: ["5", "6"], hata: 0, durdu: false }, true);
    assert.equal(u.toastlar[0].o.eylem, "Süzgeci temizle", a);
  }
});
test("inceleme #4 + #6: süren kartta imleç default (Seç kipini geçer); odaktaki kuyruk satırının halkası içe", () => {
  /* ktux11b: Seç kipinde el imleci kartı örten katmanda (::before); süren kartta katman yok, küçük resmi de el almaz */
  const j = CSS.indexOf(".vk-izgara .vk-kart--suren,.vk-kart--suren .vk-kucuk{cursor:default}");
  assert.ok(j >= 0 && CSS.includes(".vk-izgara--sec .vk-kart:not(.vk-kart--suren,.vk-kart--iskelet)::before{visibility:visible}")
    && CSS.includes("div.vk-kucuk{pointer-events:none}") && !CSS.includes("div.vk-kucuk{cursor:pointer}"), "süren kart Seç kipinin el imlecini almaz (ktux11b inceleme: div küçük resim tıklanmaz, imleç altındakinin)");
  assert.ok(CSS.includes(".vk-is:focus-visible{outline-offset:calc(-1 * var(--odak-kalin))}"));
  const c = kartKur({ secKip: true });
  assert.ok(c.kart({ id: 1, tur: "gorsel", ad: "a", durum: "yukleniyor", created_at: sql(60000) }).sinif.has("vk-kart--suren"));
  assert.ok(!c.kart({ id: 2, tur: "gorsel", ad: "b", durum: "yukleniyor", created_at: sql(86400000) }).sinif.has("vk-kart--suren"));
});
