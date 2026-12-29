// node --test src/smc-kutuphane-ktux4.test.mjs — Kütüphane ktux4 (28.12): durum ekranları. Yalnız istemci (varlik-sayfa.js f24 +
// varlik.css f19 + VCSS eşi aivideo-klip-arayuz.js f18; f23/f18/f17 = ilk sürüm, f24/f19/f18 = inceleme + son ?v artışı; kutuphane.html / en/library.html metinleri); sunucu, varlik.js, hak-cip.js,
// smc-hesap.js ve kabuk değişmez. Kilit metni, "Pro’da var" rozeti, "Planını yükselt" ve hak/kota metinleri bayt bayt aynı.
// 1 UX-4 hak bilinmezken iskelet + "Kütüphane hazırlanıyor…" (Yükle gizli, liste isteği karar sonrası) · 2 UX-5 üç kart kit ck-durum
// (kapalıda "Genel bakış", hatada kod ayrı satırda) · 3 VE-13 kuyrukta plan_required → kilit kartı + "Durduruldu" · 4 sayfa metinleri (K12)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");
const H = { tr: oku("kutuphane.html"), en: oku("en/library.html") };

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

/* sahte öğe: yalnız testlerin dokunduğu alanlar */
function oge(ad) {
  const o = { ad, hidden: false, textContent: "", ozn: {}, cocuk: [], sinif: new Set(), odak: 0,
    classList: { toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null }, removeAttribute(k) { delete o.ozn[k]; },
    appendChild(x) { o.cocuk.push(x); return x; }, contains: () => false, focus() { o.odak++; } };
  Object.defineProperty(o, "textContent", { get() { return o._t || ""; }, set(v) { o._t = String(v); if (v === "") o.cocuk = []; } });
  return o;
}
function elf(tag, cls, txt, ozn) { const e = oge(tag); e.className = cls || ""; if (txt != null) e.textContent = txt; if (ozn) Object.assign(e.ozn, ozn); return e; }
function eklef(ust, ...c) { c.forEach((x) => x && ust.appendChild(x)); return ust; }

/* ---------- 1 UX-4: bekleme kipi ---------- */
function baslatKur({ en = false, karar = "bilinmiyor", ornek = false } = {}) {
  const els = { ana: oge("ana"), yukA: oge("yukA"), arac: oge("arac"), kitAc: oge("kitAc"), izgara: oge("izgara"), durum: oge("durum"), bos: oge("bos"), bosT: oge("bosT"), kilitK: oge("kilitK"), siraA: oge("siraA") };
  els.atlaA = oge("atlaA"); els.kilitK.hidden = true;
  const cagri = [], dinle = {}, zaman = [];
  const ctx = vm.createContext({ ...els, L: Lf(en), el: elf, ekle: eklef, a: { ORNEK: ornek }, S: { ogeler: [], gorunum: "ana" }, VC: { destek: () => true }, window: {},
    kuKarar: () => karar, urlOku: () => cagri.push("urlOku"), gorunumAyarla: () => cagri.push("gorunum"), yukleListe: (x) => cagri.push("liste:" + x),
    kilitGoster: () => { cagri.push("kilit"); ctx.bekleKip(false); }, ciz: () => cagri.push("ciz"),
    setTimeout: (f, ms) => { zaman.push(ms); return zaman.length; }, clearTimeout: (z) => cagri.push("temizle:" + z),
    d: { addEventListener: (t, f) => { dinle[t] = f; } } });
  const blok = KOD.slice(KOD.indexOf("  var basladi=false,bekZ=0;"), KOD.indexOf("  seciliGuncelle();\n};"));
  vm.runInContext(kes(KOD, "function iskeletCiz(") + "\n" + blok + ";this.bekleKip=bekleKip", ctx);
  return { ...els, cagri, dinle, zaman, ctx };
}
test("1 UX-4: hak bilinmezken iskelet + 'Kütüphane hazırlanıyor…' (TR/EN); Yükle, araç satırı ve kit inert; liste isteği yok", () => {
  for (const en of [false, true]) {
    const t = baslatKur({ en });
    assert.equal(t.ana.hidden, false, "ana alan boş kalmaz (eskiden ana.hidden=true)");
    assert.ok(t.ana.sinif.has("vk-ana--bekle"));
    for (const x of [t.yukA, t.arac, t.kitAc]) assert.equal(x.getAttribute("inert"), "", x.ad + " inert");
    assert.equal(t.izgara.cocuk.length, 8, "8 iskelet kart");
    assert.ok(t.izgara.cocuk.every((k) => k.className === "vk-kart vk-kart--iskelet" && k.ozn["aria-hidden"] === "true"));
    assert.equal(t.izgara.getAttribute("aria-busy"), "true");
    assert.equal(t.siraA.hidden, true, "boş Sırala düğmesi görünmez (siraGuncelle karar sonrası)");
    assert.equal(t.durum.textContent, en ? "Preparing your library…" : "Kütüphane hazırlanıyor…");
    assert.deepEqual(t.cagri, [], "karar gelmeden liste isteği yok (K1 yapılmadı)");
    assert.deepEqual(t.zaman, [15000], "15 sn yedek (hak-cip hiç yüklenmezse)");
  }
});
test("1 UX-4: karar gelince bekleme biter — açık → liste; kilit → kilit kartı (liste yok); hak-cip hatası (acik:null) → sunucu karar verir", () => {
  const a = baslatKur();
  a.dinle["smc:kutuphane"]({ detail: { acik: true, kilit: false } });
  assert.ok(!a.ana.sinif.has("vk-ana--bekle"));
  for (const x of [a.yukA, a.arac, a.kitAc]) assert.equal(x.getAttribute("inert"), null, x.ad + " artık etkin");
  assert.deepEqual(a.cagri.filter((c) => c.startsWith("liste")), ["liste:false"]);
  const k = baslatKur();
  k.dinle["smc:kutuphane"]({ detail: { acik: false, kilit: true } });
  assert.ok(k.cagri.includes("kilit") && !k.cagri.some((c) => c.startsWith("liste")), "kilitte liste isteği yok");
  assert.ok(!k.ana.sinif.has("vk-ana--bekle") && k.arac.getAttribute("inert") === null);
  const h = baslatKur();
  h.dinle["smc:kutuphane"]({ detail: { acik: null, kilit: false } });
  assert.deepEqual(h.cagri.filter((c) => c.startsWith("liste")), ["liste:false"], "≈10 sn'de hak-cip keser, olay yollar, liste başlar");
});
test("1 UX-4: kilit önbellekte ('k') → bekleme yok, doğrudan kilit, istek yok; açık/kapalı önbellekte → doğrudan liste", () => {
  const k = baslatKur({ karar: "kilit" });
  assert.equal(k.ana.hidden, true); assert.deepEqual(k.cagri, ["kilit"]); assert.equal(k.izgara.cocuk.length, 0); assert.deepEqual(k.zaman, []);
  for (const karar of ["acik", "kapali"]) {
    const t = baslatKur({ karar });
    assert.ok(!t.ana.sinif.has("vk-ana--bekle")); assert.ok(t.cagri.includes("liste:false"));
  }
  const o = baslatKur({ karar: "bilinmiyor", ornek: true });
  assert.ok(o.cagri.includes("liste:false"), "ÖRNEK kip beklemez");
});
test("1 UX-4: bekleme CSS'i — Yükle yerini tutarak gizli (visibility; CLS yok); '/' kısayolu inert kutuya gitmez", () => {
  /* inceleme #3: Yükle yerini tutar (içi visibility:hidden), yerinde aynı boyda iskelet zemini */
  assert.ok(CSS.includes("\n.vk-ana--bekle .vk-yukle{border-radius:var(--r-dugme);background:var(--ck-skeleton)}\n.vk-ana--bekle .vk-yukle>*{visibility:hidden}"));
  assert.ok(KOD.includes("hazir=!araI.disabled&&araI.getClientRects().length>0&&!araI.closest('[inert]');"));
  assert.ok(KOD.includes("function baslat(acik){if(basladi)return;basladi=true;clearTimeout(bekZ);bekleKip(false);"));
  assert.ok(KOD.includes("S.kilit=true;bekleKip(false);"), "kilit kartı bekleme kipini kapatır");
});

test("inceleme #1: önbellekte eski 'k' → kilit kartı; sonra hak açık gelirse baslat S.kilit'i sıfırlar (yükleme sonrası liste tazelenir)", () => {
  const k = baslatKur({ karar: "kilit" });
  k.ctx.S.kilit = true; /* gerçek kilitGoster bayrağı kurar */
  k.dinle["smc:kutuphane"]({ detail: { acik: true, kilit: false } });
  assert.equal(k.ctx.S.kilit, false, "açık karar kilit bayrağını kaldırır");
  assert.deepEqual(k.cagri.filter((c) => c.startsWith("liste")), ["liste:false"]);
  /* ktux6: kuyruk sonu aynı bayrakla tazeler; ek olarak çıkış uyarısını kaldırır ve parti toast'unu liste gelince verir */
  assert.ok(KOD.includes("if(!is){S.calisiyor=false;var p=S.yukParti;S.yukParti=null;S.yukBekle=p&&!p.durdu&&!S.kilit?p:null;yukDurumYaz();secimSifirla();cikisKoru();\n      if(!S.kilit)yukSonuTazele(p).then(") && kes(KOD, "function yukSonuTazele(").includes("if(!basa)return yukleListe(false,!!p);"), "kuyruk sonu listeyi bayrağa göre tazeler (ktux11: başa ekleme ya da yeniden liste)");
});
test("inceleme #3/#4: bekleme kipinde inert denetimler devre dışı görünür (kesik kenar, --ink2, forced GrayText); kilit kartı eylem boşluğu kit ritminde", () => {
  assert.ok(CSS.includes(".vk-ana--bekle :is(#vk-ara,.vk-kit-ac__ozet){background:var(--disabled-alan,var(--sunken));border-style:dashed;color:var(--ink2);cursor:default}"));
  assert.ok(CSS.includes(".vk-ana--bekle .vk-tur{background:var(--disabled-alan,var(--sunken));outline:1px dashed var(--line);outline-offset:-1px}"));
  assert.ok(/@media \(forced-colors:active\)\{[^@]*\.vk-ana--bekle[^}]*color:GrayText/.test(CSS), "forced-colors GrayText");
  assert.ok(CSS.includes(".vk-durum>.ck-yukselt{margin-block:var(--ck-s8) 0}"));
  assert.ok(!/\.vk-ana--bekle[^{]*\{[^}]*opacity/.test(CSS), "soluk (opacity) değil");
});

/* ---------- 2 UX-5: kit ck-durum kartları ---------- */
function kartKur(en) {
  const ctx = vm.createContext({ d: { createElement: () => null, createElementNS: () => ({ setAttribute() {}, appendChild() {} }) }, EN: en, L: Lf(en) });
  const ikonKod = kes(SAYFA, "function ikon(ad)");
  const IK = SAYFA.slice(SAYFA.indexOf("var IKON={"), SAYFA.indexOf("};", SAYFA.indexOf("var IKON={")) + 2);
  const i = KOD.indexOf("  function durumIkon(ad)"), j = KOD.indexOf("  var hataNe='ana';");
  vm.runInContext("var SVG='x';" + IK + ikonKod + ";var el=" + elf.toString() + ";var oge=" + oge.toString() + ";var ekle=" + eklef.toString() + ";" + KOD.slice(i, j) + ";this.k={kapaliK,kilitK,kilitBas,hataK,hataBas,hataM,hataT,hataKod};", ctx);
  return ctx.k;
}
const sinifAgaci = (o, d = []) => { (o.cocuk || []).forEach((c) => { d.push(c.className); sinifAgaci(c, d); }); return d; };
test("2 UX-5: üç kart da kit ck-durum iskeletinde (ikon · başlık · metin · eylem); kapalı ikincil 'Genel bakış', hata kodu ayrı satır", () => {
  for (const en of [false, true]) {
    const k = kartKur(en);
    assert.equal(k.kapaliK.className, "sheet ck-durum vk-durum");
    assert.equal(k.kilitK.className, "sheet ck-kilit-kart ck-durum ck-durum--kilit vk-durum");
    assert.equal(k.hataK.className, "sheet ck-durum ck-durum--hata vk-durum");
    for (const c of [k.kapaliK, k.kilitK, k.hataK]) {
      assert.equal(c.hidden, true);
      assert.equal(c.cocuk[0].className, "ck-durum__ikon"); assert.equal(c.cocuk[0].ozn["aria-hidden"], "true");
      assert.equal(c.cocuk[1].className, "ck-durum__baslik");
      assert.equal(c.getAttribute("role"), null, "kart canlı bölge değil (tek duyuru #vk-durum)"); assert.equal(c.getAttribute("aria-live"), null);
    }
    /* kapalı: çıkmaz değil — ikincil btn-cizgi, ray adı, amber değil (data-birincil-yedek yok) */
    const ey = k.kapaliK.cocuk.find((c) => c.className === "ck-durum__eylem"), b = ey.cocuk[0];
    assert.equal(b.className, "btn btn-cizgi"); assert.equal(b.textContent, en ? "Overview" : "Genel bakış");
    assert.equal(b.getAttribute("href"), en ? "/en/overview" : "/genel-bakis"); assert.equal(b.getAttribute("data-birincil-yedek"), null);
    assert.ok(sinifAgaci(k.kapaliK).includes("ck-durum__metin"));
    /* hata: tek btn-ana (Yeniden dene), kod satırı başta gizli */
    assert.deepEqual(sinifAgaci(k.hataK).filter(Boolean), ["ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin", "ck-durum__eylem", "btn btn-ana", "ck-durum__kod"]);
    assert.equal(k.hataKod.hidden, true); assert.equal(k.hataT.textContent, en ? "Try again" : "Yeniden dene");
    /* kilit: rozet + metin + Planını yükselt aynen */
    const kl = sinifAgaci(k.kilitK);
    assert.ok(kl.includes("ck-rozet ck-rozet--bilgi") && kl.includes("ck-durum__metin") && kl.includes("ck-yukselt ck-durum__eylem") && kl.includes("ck-yukselt__bag"));
    assert.equal(k.kilitBas.getAttribute("id"), "vk-kilit-b"); assert.equal(k.kilitBas.getAttribute("tabindex"), "-1");
  }
});
test("2 UX-5: liste hatası — metin V.hataMesaj (\"(Kod: n)\" eki yok), kod ayrı ck-durum__kod satırında; kodsuz (ağ) hatada satır gizli", () => {
  for (const en of [false, true]) {
    const els = { hataM: oge("m"), hataKod: oge("kod"), hataK: oge("k"), kapaliK: oge("ka"), kilitK: oge("ki"), ana: oge("ana"), copK: oge("cop"), durum: oge("d"), hataBas: oge("b") };
    const ckHata = { kod: (x) => (typeof x === "number" && x > 0 ? x : 0) };
    const ctx = vm.createContext({ ...els, L: Lf(en), DIL: en ? "en" : "tr", d: { activeElement: null, body: {} }, window: { ckHata }, hataNe: "", baslikAyarla() {}, V: { hataMesaj: () => (en ? "Something went wrong. Try again in a moment." : "Bir sorun oluştu. Biraz sonra yeniden deneyin.") } });
    vm.runInContext(kes(KOD, "function listeHata(") + ";this.f=listeHata", ctx);
    ctx.f({ _s: 500, error: "server" }, "ana");
    assert.equal(els.hataM.textContent, en ? "Something went wrong. Try again in a moment." : "Bir sorun oluştu. Biraz sonra yeniden deneyin.");
    assert.doesNotMatch(els.hataM.textContent, /Kod|Code/);
    assert.equal(els.hataKod.textContent, en ? "Code: 500" : "Kod: 500"); assert.equal(els.hataKod.hidden, false);
    assert.equal(els.hataK.hidden, false); assert.equal(els.ana.hidden, true);
    assert.equal(els.durum.textContent, en ? "Couldn’t load your files." : "Dosyalar yüklenemedi.");
    assert.equal(els.hataBas.odak, 1, "odak kart başlığına (aynen)");
    ctx.f({ _s: 0, error: "network" }, "ana");
    assert.equal(els.hataKod.hidden, true); assert.equal(els.hataKod.textContent, "");
  }
  assert.ok(KOD.includes("hataT.addEventListener('click',function(){"), "Yeniden dene akışı aynen");
});
test("2 UX-5: CSS — .vk-durum[hidden] gizler (kit ck-durum display:flex'i ezer), eski .vk-kapali grid kuralı yok", () => {
  assert.ok(/(^|,|\n)\.vk-durum\[hidden\],/.test(CSS) || CSS.includes(",.vk-durum[hidden],"));
  assert.ok(!CSS.includes(".vk-kapali") && !KOD.includes("vk-kapali sheet"));
  assert.ok(CSS.includes("\n.vk-durum>p:not([class]){margin:0}"));
  assert.ok(KOD.includes("if(j&&j._s===404){durum.textContent=L('Kütüphane henüz açık değil.','The library is not open yet.');kapaliK.hidden=false;"), "404 akışı aynen");
});

/* ---------- 3 VE-13: kuyrukta plan düşmesi ---------- */
async function kuyrukKos(hata) {
  const cagri = [], S = { kuyruk: [], calisiyor: false, yukSecim: null, yukOk: false };
  const satir = (ad) => ({ ad, li: { classList: { add() {} } }, cub: { setAttribute() {} }, dm: { textContent: "Sırada" }, f: { name: ad }, logo: false, etiket: "" });
  S.kuyruk.push(satir("a.png"), satir("b.png"), satir("c.png"));
  const ctx = vm.createContext({ S, L: Lf(false), DIL: "tr", d: {}, logoI: {}, etI: {},
    V: { yukle: () => Promise.resolve({ ok: false, hata }), hataMesaj: () => "Bir sorun oluştu.", metin: () => "" },
    a: { genelHata: () => cagri.push("genelHata") }, yukDurumYaz: () => {}, yukleListe: (x) => (cagri.push("liste:" + x), Promise.resolve(true)),
    str: String, cikisKoru: () => {}, satirBitti: () => {}, tekrarMi: () => false, ozetSil: () => {}, bitisT: null, partiNo: 0, dusen: new Set(), bitisBildir: (p) => { if (!p.durdu) cagri.push("toast"); },
    proMu: (j) => !!j && j._s === 403 && j.error === "plan_required", kilitGoster: () => { cagri.push("kilit"); S.kilit = true; } });
  const satirlar = S.kuyruk.slice();
  vm.runInContext(kes(KOD, "function secimSifirla(") + kes(KOD, "function partiSonu(") + kes(KOD, "function sirayiIsle(") + "function yukSonuTazele(p){return yukleListe(false,!!p)} /* ktux11: başa ekleme yolu smc-kutuphane-ktux11 testinde; burada eski tazeleme yolu */;this.f=sirayiIsle", ctx);
  ctx.f();
  for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r));
  return { cagri, satirlar, S };
}
test("3 VE-13: kuyrukta 403 plan_required → kilit kartı (genel hata değil), kalan satırlar 'Durduruldu', liste yeniden istenmez", async () => {
  const t = await kuyrukKos({ _s: 403, error: "plan_required" });
  assert.deepEqual(t.cagri, ["kilit"], "genelHata yok, liste isteği yok");
  assert.deepEqual(t.satirlar.slice(1).map((s) => s.dm.textContent), ["Durduruldu", "Durduruldu"]);
  assert.equal(t.S.kuyruk.length, 0);
  /* başka 403 (oturum) eski yol: genel hata + Durduruldu + liste */
  const o = await kuyrukKos({ _s: 403, error: "forbidden" });
  assert.deepEqual(o.cagri, ["genelHata", "liste:false"]);
  assert.deepEqual(o.satirlar.slice(1).map((s) => s.dm.textContent), ["Durduruldu", "Durduruldu"]);
  assert.ok(KOD.includes("k.dm.textContent=L('Durduruldu','Stopped')"));
});

/* ---------- 4 sayfa metinleri (K12) ---------- */
test("4 OZ-3a/VE-16.5/OZ-9.3: giriş cümlesi ve modül-yok metni K12'deki önerilen metin (TR+EN); bayrağı kapalı olabilecek araç adı yok", () => {
  const G = { tr: "Logonu, görsellerini ve videolarını bir kez yükle; görsel, video ve yayın araçlarında kütüphane seçicisinden kullan. PDF’lerini burada saklayıp indirebilirsin.",
    en: "Upload your logo, images and videos once, then pick them from the library in the image, video and publishing tools. Keep and download your PDFs here." };
  const M = { tr: "Sunucu yanıt vermedi. Dosyaların yerinde; birkaç dakika sonra yeniden dene.", en: "The server did not respond. Your files are safe; try again in a few minutes." };
  for (const dil of ["tr", "en"]) {
    const h = H[dil];
    assert.ok(h.includes(`<h1 id="h-kutuphane" tabindex="-1">${dil === "tr" ? "Kütüphane" : "Library"}</h1>\n        <p class="giris-p">${G[dil]}</p>`), dil + " giriş");
    assert.ok(h.includes(`<p class="ck-durum__metin">${M[dil]}</p>`), dil + " modül-yok");
    assert.doesNotMatch(G[dil], /AI Video|Editör|Editor/);
    assert.ok(!h.includes("Taslakların ve bağlantıların") && !h.includes("drafts and connections") && !h.includes("buradan seç.") && !h.includes("pick them from here"));
  }
});

/* ---------- değişmeyenler ---------- */
test("değişmeyen: kilit metni, 'Pro’da var', 'Planını yükselt', kota metni bayt bayt aynı; yeni görünür dizeler yalnız plandakiler", () => {
  for (const s of [
    "L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans')",
    "L('Kütüphane Pro ve Enterprise planlarında.','The library is on the Pro and Enterprise plans.')",
    "el('span','ck-rozet ck-rozet--bilgi',L('Pro’da var','Available on Pro'))",
    "L('Logolarını, firma görsellerini, videolarını ve PDF’lerini tek yerde saklamak ve içeriklerinde kullanmak için planını yükselt.',\n      'Upgrade your plan to keep your logos, company images, videos and PDFs in one place and use them in your content.')",
    "el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':'','data-birincil-yedek':''})",
    "L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',\n    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.')",
    "L('Kütüphane henüz açık değil','The library is not open yet')",
    "L('Bu özellik hesabında kademeli olarak açılıyor. Açıldığında logolarını, görsellerini, videolarını ve PDF’lerini burada saklayabileceksin.',\n      'This feature is rolling out gradually. Once it is on, you can keep your logos, images, videos and PDFs here.')",
    "L('Dosyalar yüklenemedi','Couldn’t load your files')",
  ]) assert.ok(SAYFA.includes(s), s.slice(0, 60));
  assert.equal((KOD.match(/ck-rozet--bilgi/g) || []).length, 1);
  for (const s of ["L('Kütüphane hazırlanıyor…','Preparing your library…')", "L('Genel bakış','Overview')", "L('Kod: ','Code: ')"]) assert.ok(KOD.includes(s), s);
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
});
test("?v: varlik-sayfa.js + varlik.css güncel sürüm (TR+EN), VCSS eşi aivideo-klip-arayuz.js güncel sürüm (ktux5 sonrası); eski sürüm yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.equal((h.match(/varlik-sayfa\.js\?v=/g) || []).length, 1); assert.equal((h.match(/varlik\.css\?v=/g) || []).length, 1);
    assert.ok(h.includes('href="/assets/varlik.css?v=f44"') && h.includes('src="/assets/varlik-sayfa.js?v=f53"'), p);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) assert.ok(oku(p).includes('<script src="/assets/aivideo-klip-arayuz.js?v=f43" defer></script>') && !oku(p).includes("aivideo-klip-arayuz.js?v=f16") && !oku(p).includes("aivideo-klip-arayuz.js?v=f17"), p);
  assert.match(oku("assets/aivideo-klip-arayuz.js"), /VCSS = '\/assets\/varlik\.css\?v=f44'/);
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f53 ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f44 "));
});
