// node --test src/smc-kutuphane-ktux5.test.mjs — Kütüphane ktux5 (28.12): boş durum ve Yükle paneli. Yalnız istemci (varlik-sayfa.js f26 +
// varlik.css f21 + VCSS eşi aivideo-klip-arayuz.js f20; f25/f20/f19 = ilk sürüm, f26/f21/f20 = inceleme + son ?v artışı;
// kutuphane.html / en/library.html yalnız ?v); sunucu, varlik.js, varlik-kit.js,
// kabuk ve kota metni değişmez. Sınır sayıları/birimleri [hak/ödeme] bayt bayt aynı; biçim notu yalnız iki satıra bölünür.
// 1 Ç1 boş durum tek ck-durum kartı (K12 metinleri, birincil "Dosya seç", ikincil "Marka kitini kur", araç satırı gizli, çöp bağlantısı
// yalnız çöpte dosya varken, kart bırakma hedefi; arama/süzgeç boşu da ck-durum) · 2 Ç2 Yükle paneli (açıkken "Dosya seç" birincil,
// dokunmatikte bırakma metni yok, biçim notu iki satır, logo onay kutusu + K12 açıklaması) · 3 inceleme (logo seçeneği ilk kartta
// "Dosya seç"le birlikte, panel açıkken tek "Dosya seç", odak BODY'ye düşmez, kit kararı beklenirken yer tutulur)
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
const arasi = (bas, son) => { const i = KOD.indexOf(bas), j = KOD.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return KOD.slice(i, j); };

/* sahte öğe: yalnız testlerin dokunduğu alanlar */
function oge(ad) {
  const o = { ad, hidden: false, ozn: {}, cocuk: [], sinif: new Set(), odak: 0, tik: 0, dinle: {}, ust: null, _t: "",
    classList: { toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); }, add(k) { o.sinif.add(k); }, remove(k) { o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
    appendChild(x) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; o.cocuk.push(x); return x; },
    insertBefore(x, ref) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; },
    get parentNode() { return o.ust; }, get firstChild() { return o.cocuk[0] || null; },
    contains(x) { for (let y = x; y; y = y.ust) if (y === o) return true; return false; },
    addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); }, ates(t, e = {}) { (o.dinle[t] || []).forEach((f) => f({ preventDefault() { e.onlendi = true; }, ...e })); return e; },
    focus() { o.odak++; if (o.belge) o.belge.activeElement = o; }, click() { o.tik++; o.ates("click"); } };
  Object.defineProperty(o, "textContent", { get() { return o._t; }, set(v) { o._t = String(v); if (v === "") o.cocuk = []; } });
  return o;
}

/* ---------- 1 Ç1: boş durum kartı ---------- */
function bosKur({ en = false, kitGizli = false, copN = 0, destek = true, acik = false, S: s0 = {} } = {}) {
  const e = {}, belge = { activeElement: null };
  for (const k of ["bos", "bosIkon", "bosBas", "bosMetin", "bosSec", "bosKit", "bosT", "bosSuzT", "bosCop", "ana", "arac", "aracSag", "copB", "copRozet", "kitAc",
    "bosEylem", "logoK", "logoI", "yukBolum", "birak", "secenek", "etK", "yukB", "sec", "hKut"]) { e[k] = oge(k); e[k].belge = belge; }
  e.aracSag.appendChild(e.copB); e.kitAc.hidden = kitGizli; e.bosCop.hidden = true;
  for (const k of ["bosSec", "bosKit", "bosT", "bosSuzT"]) e.bosEylem.appendChild(e[k]);
  for (const k of ["bosIkon", "bosBas", "bosMetin", "bosEylem"]) e.bos.appendChild(e[k]);
  e.logoK.appendChild(e.logoI); for (const k of ["logoK", "birak", "secenek"]) e.yukBolum.appendChild(e[k]); e.secenek.appendChild(e.etK);
  e.yukB.setAttribute("aria-expanded", acik ? "true" : "false");
  e.bosMetin.textContent = en ? "Upload your logo and product images once; pick them from here in the tools." : "Logonu ve ürün görsellerini bir kez yükle; araçlarda buradan seçersin.";
  const VC = { destek: () => destek, adet: () => copN };
  const ctx = vm.createContext({ ...e, L: Lf(en), S: { ara: "", tur: "", sonraki: null, ...s0 }, VC, a: {}, ornekCopSay: 0, d: belge,
    ikon: (ad) => ({ ikon: ad }), sunucuSuzdu: () => true, bosDuyuru: "", bosKip: "", kitBekle: false, kitK: null, digerEsle() {}, baslikAyarla() {}, $: (s) => (s === "#h-kutuphane" ? e.hKut : null) });
  vm.runInContext(kes(KOD, "function bosCiz(") + kes(KOD, "function bosKitGuncelle(") + kes(KOD, "function logoYer(") + kes(KOD, "function odakYedek(")
    + kes(KOD, "function copSayac(") + kes(KOD, "function aracBos(")
    + ";this.bosCiz=bosCiz;this.copSayac=copSayac;this.logoYer=logoYer;this.odakYedek=odakYedek;this.durum=function(){return {kip:bosKip,duyuru:bosDuyuru}}", ctx);
  return { ...e, ctx, belge };
}
test("1 Ç1: ilk kullanım — tek ck-durum kartı, K12 başlık + cümle (TR/EN), birincil 'Dosya seç' (data-birincil), ikincil 'Marka kitini kur', araç satırı gizli", () => {
  for (const en of [false, true]) {
    const t = bosKur({ en });
    t.ctx.bosCiz("ilk");
    assert.equal(t.bos.hidden, false); assert.ok(t.bos.sinif.has("vk-bos--ilk"));
    assert.equal(t.bosBas.textContent, en ? "Your library is empty" : "Kütüphanen boş");
    assert.equal(t.bosMetin.hidden, false);
    assert.equal(t.bosSec.hidden, false); assert.equal(t.bosKit.hidden, false); assert.equal(t.bosT.hidden, true); assert.equal(t.bosSuzT.hidden, true);
    assert.deepEqual(t.bosIkon.cocuk.map((c) => c.ikon), ["yukari"]);
    assert.equal(t.arac.hidden, true, "tür, arama, Sırala, Seç görünmez");
    assert.equal(t.ctx.durum().duyuru, en ? "Your library is empty. Upload your logo and product images once; pick them from here in the tools."
      : "Kütüphanen boş. Logonu ve ürün görsellerini bir kez yükle; araçlarda buradan seçersin.", "durum satırı başlık + cümle (düğme adları yok)");
  }
  /* metinler K12'deki önerilenle birebir */
  assert.ok(KOD.includes("L('Kütüphanen boş','Your library is empty')"));
  assert.ok(KOD.includes("L('Logonu ve ürün görsellerini bir kez yükle; araçlarda buradan seçersin.','Upload your logo and product images once; pick them from here in the tools.')"));
  assert.ok(KOD.includes("var bos=el('div','sheet ck-durum vk-bos',null,{id:'vk-bos'});"), "kit ck-durum (BL §14)");
  assert.ok(KOD.includes("var bosSec=el('button','btn btn-ana',L('Dosya seç','Choose files'),{type:'button',id:'vk-bos-sec','data-birincil':''});"), "kabuk tek amberi karta verir (PJ sırası: [data-birincil] .btn-ana'dan önce)");
  assert.ok(KOD.includes("var bosKit=el('button','btn btn-cizgi',L('Marka kitini kur','Set up your brand kit'),{type:'button',id:'vk-bos-kit'});"));
  assert.ok(!KOD.includes("el('p','vk-bos giris-p')") && !KOD.includes("Yükle düğmesiyle ilk logonu"), "eski düz paragraf yok");
  assert.ok(!KOD.includes("vk-ana--bos") && !CSS.includes("vk-ana--bos"), "inceleme #7: karşılığı olmayan sınıf kalktı");
});
test("1 Ç1: çöpte dosya varsa yalnız 'Çöp kutusu (n)' kalır (kartın altında, CLS yok); çöp boşken bağlantı yok; dosya gelince araç satırına döner", () => {
  const t = bosKur({ copN: 3 });
  t.ctx.bosCiz("ilk");
  assert.equal(t.copB.ust, t.bosCop, "kart altındaki satırda"); assert.equal(t.copB.hidden, false); assert.equal(t.bosCop.hidden, false);
  assert.equal(t.copB.getAttribute("aria-label"), "Çöp kutusu (3)"); assert.equal(t.arac.hidden, true);
  const b = bosKur({ copN: 0 });
  b.ctx.bosCiz("ilk");
  assert.equal(b.copB.hidden, true); assert.equal(b.bosCop.hidden, true, "çöp 0 → satır yer tutmaz");
  /* destek bilinmezken (durumAl yolda) bağlantı yok; gelince görünür — kartın altında açılır, üstteki içerik kaymaz */
  const g = bosKur({ copN: 2, destek: null });
  g.ctx.bosCiz("ilk"); assert.equal(g.bosCop.hidden, true);
  g.ctx.VC.destek = () => true; g.ctx.copSayac(); assert.equal(g.bosCop.hidden, false); assert.equal(g.copB.hidden, false);
  /* ilk dosya → kart gizli, araç satırı ve çöp bağlantısı eski yerinde (boşken de çöp 0 olsa bile görünür kural aynen) */
  t.ctx.bosCiz("");
  assert.equal(t.bos.hidden, true); assert.equal(t.arac.hidden, false);
  assert.equal(t.copB.ust, t.aracSag); assert.equal(t.bosCop.hidden, true);
  b.ctx.bosCiz(""); assert.equal(b.copB.hidden, false, "dosyalar varken çöp bağlantısı eski kuralla");
});
test("1 Ç1: kit modülü yok / kit kapalı → 'Marka kitini kur' görünmez (kit kapandığında da güncellenir)", () => {
  const t = bosKur({ kitGizli: true });
  t.ctx.bosCiz("ilk"); assert.equal(t.bosKit.hidden, true);
  assert.ok(KOD.includes("kitBekle=true;window.smcKit.yukle(false).then(function(r){kitBekle=false;if(!r||r.durum!=='acik')kitAc.hidden=true;kitBekleBitir();bosKitGuncelle()},function(){kitBekle=false;kitBekleBitir();bosKitGuncelle()})"));
});
test("3 inceleme #6: kit kararı beklenirken 'Marka kitini kur' yerini tutar (görünmez, odaklanamaz) — kit açıkken sonradan belirip 'Dosya seç'i kaydırmaz", () => {
  const t = bosKur(); t.ctx.kitBekle = true;
  t.ctx.bosCiz("ilk");
  assert.equal(t.bosKit.hidden, false); assert.ok(t.bosKit.sinif.has("vk-bos-kit--bekle"));
  t.ctx.kitBekle = false; t.ctx.bosCiz("ilk");
  assert.ok(!t.bosKit.sinif.has("vk-bos-kit--bekle"));
  assert.ok(CSS.includes(".vk-bos-kit--bekle{visibility:hidden}"));
});
test("1 Ç1: arama ve süzgeç boşu da ck-durum — metin aynı, 'Aramayı temizle' / 'Süzgeci temizle' ikincil, birincil kart düğmesi yok", () => {
  for (const en of [false, true]) {
    const a = bosKur({ en, S: { ara: "zz", tur: "pdf" } });
    a.ctx.bosCiz("suz");
    assert.equal(a.bosBas.textContent, en ? "No files match your search." : "Aramaya uyan dosya yok.");
    assert.equal(a.bosT.hidden, false); assert.equal(a.bosSuzT.hidden, true, "arama varken tek temizleme düğmesi");
    assert.equal(a.bosSec.hidden, true); assert.equal(a.bosKit.hidden, true); assert.equal(a.bosMetin.hidden, true);
    assert.equal(a.arac.hidden, false, "arama/süzgeç görünür kalır"); assert.equal(a.bosEylem.hidden, false); assert.equal(a.logoK.ust, a.yukBolum, "logo seçeneği panelde");
    assert.deepEqual(a.bosIkon.cocuk.map((c) => c.ikon), ["ara"]);
    assert.equal(a.ctx.durum().duyuru, a.bosBas.textContent);
    const s = bosKur({ en, S: { tur: "pdf" } });
    s.ctx.bosCiz("suz");
    assert.equal(s.bosBas.textContent, en ? "No files match this filter." : "Bu süzgece uyan dosya yok.");
    assert.equal(s.bosSuzT.hidden, false); assert.equal(s.bosT.hidden, true);
    const y = bosKur({ en, S: { ara: "zz", sonraki: "x" } }); y.ctx.sunucuSuzdu = () => false;
    y.ctx.bosCiz("suz");
    assert.equal(y.bosBas.textContent, en ? "No match among the loaded files. Use Show more to search further." : "Yüklenen dosyalar arasında eşleşme yok. Devamında aramak için Daha fazla göster.");
  }
  assert.ok(KOD.includes("bosCiz(gor.length||kalan<S.ogeler.length?'':!kalan&&!filtre?'ilk':'suz');"), "koşul: görünen dosya 0 (kt2ux2: silinmekte olan sayılmaz) && !S.tur && !S.ara");
  assert.ok(KOD.includes("var bosSuzT=el('button','btn btn-cizgi btn-kucuk vk-bos-temizle',L('Süzgeci temizle','Clear filter'),{type:'button',id:'vk-bos-suz'});"));
  assert.ok(KOD.includes("bosT.addEventListener('click',araTemizle);"), "Aramayı temizle aynen");
});

/* olay bağları: boş kart düğmeleri, girdi, panel birincili, bırakma */
function olayKur({ acik = false, ornek = false } = {}) {
  const e = {};
  for (const k of ["bosSec", "girdi", "yukB", "sec", "bosKit", "kitAc", "ozet", "bosSuzT", "turG", "tumu", "bos", "yukDurum", "kuyrukD", "kuyrukL"]) e[k] = oge(k);
  e.kuyrukL.hidden = true;
  e.yukB.setAttribute("aria-expanded", acik ? "true" : "false");
  e.yukB.click = () => { e.yukB.tik++; e.yukB.setAttribute("aria-expanded", e.yukB.getAttribute("aria-expanded") === "true" ? "false" : "true"); };
  e.girdi.files = []; e.girdi.value = "";
  const kuyruk = [], birincil = [], gozcu = [];
  const ctx = vm.createContext({ ...e, a: { ORNEK: ornek }, S: { kuyruk: [], calisiyor: false }, L: Lf(false), bosKip: "ilk", kotaDolu: () => false, kitOnde: () => false, basOzetSil() {}, logoYer: () => { e.yukB.logoYer = (e.yukB.logoYer || 0) + 1; },
    kuyrugaEkle: (f) => kuyruk.push(f), window: { smcBirincil: () => birincil.push(e.sec.hasAttribute("data-birincil")) },
    MutationObserver: function (f) { this.observe = (h, o) => gozcu.push({ h, o, f }); },
    $: (s, k) => (s === ".vk-kit-ac__ozet" && k === e.kitAc ? e.ozet : s === '[data-deger="tumu"]' && k === e.turG ? e.tumu : null),
    dosyaSurukleme: (ev) => !!ev.dosya });
  vm.runInContext(kes(KOD, "function yukDurumYaz(") + arasi("  bosSec.addEventListener('click',", "  ['dragenter','dragover'].forEach(function(t){birak.") + ";this.panelBirincil=panelBirincil", ctx);
  return { ...e, ctx, kuyruk, birincil, gozcu };
}
test("1 Ç1: 'Dosya seç' tek dokunuşta gizli girdiyi açar; seçilen dosyalar kuyruğa girer ve kuyruk görünsün diye panel açılır", () => {
  const t = olayKur();
  t.bosSec.click();
  assert.equal(t.girdi.tik, 1, "girdi click tek dokunuşta");
  t.girdi.files = [{ name: "logo.png" }]; t.girdi.ates("change");
  assert.equal(t.yukB.tik, 1, "panel açıldı (sayfa geneli bırakmayla aynı)"); assert.equal(t.kuyruk.length, 1); assert.equal(t.girdi.value, "");
  /* panel zaten açıksa yeniden tıklanmaz (kapanmaz); dosya yoksa (iptal) panel açılmaz */
  const p = olayKur({ acik: true }); p.girdi.files = [{ name: "a.png" }]; p.girdi.ates("change"); assert.equal(p.yukB.tik, 0);
  const i = olayKur(); i.girdi.files = []; i.girdi.ates("change"); assert.equal(i.yukB.tik, 0);
  const o = olayKur({ ornek: true }); o.girdi.files = [{ name: "a.png" }]; o.girdi.ates("change"); assert.equal(o.yukB.tik, 0, "ÖRNEK kipte panel açılmaz (ornekMi bildirir)");
});
test("2 Ç2: panel açıkken paneldeki 'Dosya seç' birincil (data-birincil), Yükle nötr; kapanınca geri — kabuk işareti aynı karede; baş satırı özeti panel açıkken gizli", () => {
  const t = olayKur();
  assert.equal(t.gozcu.length, 1); assert.equal(t.gozcu[0].h, t.yukB); assert.deepEqual([...t.gozcu[0].o.attributeFilter], ["aria-expanded"]);
  t.ctx.S.calisiyor = true;
  t.yukB.setAttribute("aria-expanded", "true"); t.ctx.panelBirincil();
  assert.ok(t.sec.hasAttribute("data-birincil")); assert.deepEqual(t.birincil, [true], "smcBirincil hemen (PJ aday kuralı aynen)");
  assert.equal(t.yukB.logoYer, 1, "panel açılınca logo seçeneği/kart eylem satırı yeniden yerleşir");
  assert.equal(t.yukDurum.hidden, true, "ilerleme paneldeki kuyrukta");
  t.ctx.panelBirincil(); assert.equal(t.birincil.length, 1, "değişiklik yoksa yeniden hesap yok");
  t.yukB.setAttribute("aria-expanded", "false"); t.ctx.panelBirincil();
  assert.ok(!t.sec.hasAttribute("data-birincil")); assert.deepEqual(t.birincil, [true, false]);
  assert.equal(t.yukDurum.hidden, false); assert.equal(t.yukDurum.textContent, "Yükleniyor… (1 dosya)");
  assert.ok(!KOD.includes("data-ck-birincil"), "J kabuk işaretini kendisi yazmaz; panel.js (smcBirincil) yazar");
  assert.ok(KOD.includes("var sec=el('button','btn btn-ana',L('Dosya seç','Choose files'),{type:'button',id:'vk-sec'});"), "paneldeki düğme aynen");
});
test("1 Ç1: 'Marka kitini kur' kit satırını açar, odak özetine; 'Süzgeci temizle' Tümü'ne döner", () => {
  const t = olayKur();
  t.bosKit.click(); assert.equal(t.kitAc.open, true); assert.equal(t.ozet.odak, 1);
  const g = olayKur(); g.kitAc.hidden = true; g.bosKit.click(); assert.notEqual(g.kitAc.open, true);
  t.bosSuzT.click(); assert.equal(t.tumu.tik, 1); assert.equal(t.tumu.odak, 1);
});
test("1 Ç1: kart bırakma hedefi — dosya sürüklenince vk-birak--uzerinde; ayrılınca/bırakınca kalkar; kuyruğa alma sayfa genelinde (çift değil)", () => {
  const t = olayKur();
  const e1 = t.bos.ates("dragover", { dosya: true }); assert.ok(t.bos.sinif.has("vk-birak--uzerinde")); assert.ok(e1.onlendi);
  t.bos.ates("dragleave", { relatedTarget: null }); assert.ok(!t.bos.sinif.has("vk-birak--uzerinde"));
  t.bos.ates("dragenter", { dosya: true }); t.bos.ates("drop", {}); assert.ok(!t.bos.sinif.has("vk-birak--uzerinde"));
  assert.equal(t.kuyruk.length, 0, "kart kendi kuyruğa almaz");
  t.bos.ates("dragover", { dosya: false }); assert.ok(!t.bos.sinif.has("vk-birak--uzerinde"), "metin sürüklemesi değil");
  t.ctx.bosKip = "suz"; t.bos.ates("dragover", { dosya: true }); assert.ok(!t.bos.sinif.has("vk-birak--uzerinde"), "yalnız ilk kullanım kartı");
  assert.ok(KOD.includes("d.addEventListener('drop',function(e){\n    if(birak.contains(e.target)||"), "sayfa geneli bırakma aynen (panel açılır + kuyruk)");
});

/* ---------- 2 Ç2: Yükle paneli ---------- */
test("2 Ç2: biçim notu iki satır (TR/EN); sınır sayıları ve birimleri aynen; dokunmatikte bırakma metni yok", () => {
  assert.ok(KOD.includes("el('p','ince',L('Görsel ve logo: PNG, JPEG, WebP, SVG · en çok 10 MB. SVG, logo olarak PNG biçiminde saklanır.','Images and logos: PNG, JPEG, WebP, SVG · up to 10 MB. SVGs are saved as logos in PNG format.')),"),
    "inceleme #5: SVG her zaman logo olarak saklanır (varlik.js turBul) — metin bunu söyler");
  assert.ok(KOD.includes("el('p','ince',L('Video: MP4, MOV, WebM · 50 MB · PDF: 20 MB','Video: MP4, MOV, WebM · 50 MB · PDF: 20 MB'))"));
  const not = arasi("ekle(el('div','vk-birak__not'),", ",girdi);");
  /* [hak/ödeme]: eski notun sayı + birim kümesi (10/50/20 MB) ve biçimleri aynen; yeni sınır yok */
  for (const dil of [0, 1]) {
    const metin = [...not.matchAll(/L\('([^']*)','([^']*)'\)/g)].map((m) => m[1 + dil]).join(" ");
    assert.deepEqual(metin.match(/\d+ MB/g), ["10 MB", "50 MB", "20 MB"], "sınırlar aynen");
    for (const b of ["PNG", "JPEG", "WebP", "SVG", "MP4", "MOV", "WebM", "PDF"]) assert.ok(metin.includes(b), b);
  }
  assert.ok(!KOD.includes("SVG logo (10 MB)"), "belirsiz 'SVG logo' ifadesi kalktı");
  assert.match(CSS, /@media \(hover:none\)\{\.vk-birak__metin\{display:none\}\}/);
  assert.ok(CSS.includes(".vk-birak__not{display:grid;"), "iki satır alt alta");
});
test("2 Ç2: 'Görselleri logo olarak ekle' görünen kit onay kutusu (ck-onay) + K12 açıklaması (aria-describedby); eski görünmez .secim kalıbı yok", () => {
  assert.ok(KOD.includes("var logoI=el('input',null,null,{type:'checkbox',id:'vk-logo','aria-describedby':'vk-logo-ipucu'});"));
  assert.ok(KOD.includes("ekle(el('label','ck-onay vk-logo-onay'),logoI,el('span',null,L('Görselleri logo olarak ekle','Add images as logos')))"));
  assert.ok(KOD.includes("L('Logo olarak eklenen görseller marka kitinde ve logo seçicilerde çıkar. Tür sonradan değişmez.',\n      'Images added as logos appear in your brand kit and logo pickers. The type can’t be changed later.'),{id:'vk-logo-ipucu'})"));
  assert.ok(!KOD.includes("el('span','secim')"), "opacity:0 girdili hap (işaret görünmüyordu) kalktı");
  /* işaret görünür: opacity yok; rengi iki temada mürekkep (kit koyu temada amber verirdi — tek amber kuralı), forced'ta sistem rengi */
  assert.ok(CSS.includes(".vk-logo-onay>input{accent-color:var(--ink)}") && !/\.vk-logo[^{]*\{[^}]*opacity/.test(CSS));
  assert.ok(CSS.includes(".vk-secenek{display:grid;gap:var(--s3);min-width:0}"));
  /* yükleme seçimleri aynen (tür POST anında gider; ktux1 sıfırlama) */
  assert.ok(KOD.includes("var logo=logoI.checked,et=etI.value;") && KOD.includes("if(logoI.checked===y.logo&&d.activeElement!==logoI)logoI.checked=false;"));
});
test("CSS: boş kart kit dolgusunda, [hidden] satırlar yer tutmaz, bırakma üzerinde düz kenar, dokunmatikte 44 px", () => {
  assert.ok(!/\n\.vk-bos\{padding/.test(CSS), "eski düz paragraf dolgusu kit ck-durum'u ezmez");
  assert.ok(CSS.includes(".vk-arac[hidden],.vk-bos-cop[hidden],") && CSS.includes(".vk-bos[hidden]"));
  assert.ok(CSS.includes("@media (hover:hover) and (pointer:fine){.vk-bos--ilk{box-shadow:none}.vk-bos--ilk:not(.vk-birak--uzerinde){border-style:dashed}}"));
  assert.ok(CSS.includes(".vk-birak--uzerinde{border-style:solid;border-color:var(--sel-mark);background:var(--yuzey-hover)}"), "amber değil");
  assert.match(CSS, /@media \(pointer:coarse\),\(max-width:560px\)\{\n  [^}]*\.vk-bos \.btn,\.vk-bos-cop \.btn,/);
  /* ktux10 (UX-7): tek istisna açık diyalogdaki birincil (.btn-ana) dolgusu — Ayarlar kalıbı, YOL ktux10 madde 2 */
  assert.doesNotMatch(CSS.split("\n").filter((s) => !s.includes('dialog.dlg-k[open] .btn-ana{')).join("\n"), /--accent\b(?!-)/, "C'de amber yok (açık diyalog birincili dışında)");
  /* 390'da EN/forced'ta da kota + Yükle tek satır: boş kartın "Dosya seç"i ilk ekranda (ölçüm: üst ≤ 500) */
  assert.match(CSS, /@media \(max-width:560px\)\{[^@]*\.vk-bas__sol\{flex-basis:14rem\}/);
});

/* ---------- 3 inceleme: logo seçeneğinin yeri ve odak ---------- */
test("3 inceleme #1 (UX-3): ilk kullanımda logo seçeneği kartta 'Dosya seç'in ÜSTÜNDE (kt2ux3; panel kapalı); tek düğüm/id; panel açılınca ve dosya gelince paneldeki yerine döner", () => {
  for (const en of [false, true]) {
    const t = bosKur({ en });
    t.ctx.bosCiz("ilk");
    assert.equal(t.logoK.ust, t.bos, "kartta"); assert.equal(t.bos.cocuk.indexOf(t.logoK), t.bos.cocuk.indexOf(t.bosEylem) - 1, "eylem satırının hemen üstünde: seçenek dosya seçilmeden önce görülür");
    assert.ok(!t.yukBolum.contains(t.logoI), "tek düğüm: panelde kopya yok");
    t.yukB.setAttribute("aria-expanded", "true"); t.ctx.logoYer();
    assert.equal(t.logoK.ust, t.yukBolum); assert.deepEqual(t.yukBolum.cocuk, [t.logoK, t.birak, t.secenek], "panelde bırakma alanının (Dosya seç) hemen üstünde");
    t.yukB.setAttribute("aria-expanded", "false"); t.ctx.logoYer(); assert.equal(t.logoK.ust, t.bos);
    t.ctx.bosCiz(""); assert.equal(t.logoK.ust, t.yukBolum, "dosya varken panelde"); assert.equal(t.yukBolum.cocuk[0], t.logoK);
  }
  const s = bosKur({ S: { tur: "pdf" } }); s.ctx.bosCiz("suz"); assert.equal(s.logoK.ust, s.yukBolum, "süzgeç boşunda kart seçenek taşımaz");
  assert.ok(KOD.includes("var bosEylem=ekle(el('div','ck-durum__eylem'),bosSec,bosKit,bosT,bosSuzT);"));
  assert.ok(CSS.includes(".vk-bos>.vk-logo-sec{max-width:60ch;margin-block:var(--s2);text-align:start}"));
  /* tür yükleme anında gider: kuyruğa alırken kutunun o anki değeri (yeri ne olursa olsun) */
  assert.ok(KOD.includes("var logo=logoI.checked,et=etI.value;"));
});
test("3 inceleme #4: ilk kipte panel açıkken kartın eylem satırı gizli (iki 'Dosya seç' yok); kapanınca geri", () => {
  const t = bosKur();
  t.ctx.bosCiz("ilk"); assert.equal(t.bosEylem.hidden, false);
  t.yukB.setAttribute("aria-expanded", "true"); t.ctx.logoYer(); assert.equal(t.bosEylem.hidden, true);
  t.yukB.setAttribute("aria-expanded", "false"); t.ctx.logoYer(); assert.equal(t.bosEylem.hidden, false);
  const p = bosKur({ acik: true }); p.ctx.bosCiz("ilk"); assert.equal(p.bosEylem.hidden, true, "panel zaten açıkken boş kart çizilirse de");
  assert.ok(CSS.includes(".vk-bos>.ck-durum__eylem[hidden]{display:none}"), "kit display:flex [hidden]'ı ezmez");
});
test("3 inceleme #2: odak BODY'ye düşmez — kart gizlenirken odak kartta ise panel açıksa paneldeki 'Dosya seç', kapalıysa Yükle; logo kutusu taşınınca kendisi", () => {
  /* kart düğmesinde odak, dosya seçildi → panel açıldı (gözlemci): odak paneldeki "Dosya seç"e */
  const a = bosKur(); a.ctx.bosCiz("ilk"); a.bosSec.focus();
  a.yukB.setAttribute("aria-expanded", "true"); a.ctx.logoYer();
  assert.equal(a.belge.activeElement, a.sec);
  /* panel kapalıyken ilk dosya geldi, odak kartta → Yükle */
  const b = bosKur(); b.ctx.bosCiz("ilk"); b.bosKit.focus(); b.ctx.bosCiz("");
  assert.equal(b.belge.activeElement, b.yukB);
  /* panel açık, ilk dosya geldi, odak (kart dışı) değişmez */
  const c = bosKur({ acik: true }); c.ctx.bosCiz("ilk"); c.sec.focus(); const n = c.sec.odak; c.ctx.bosCiz("");
  assert.equal(c.belge.activeElement, c.sec); assert.equal(c.sec.odak, n);
  /* logo kutusunda odak: kart → panel (açık) taşınınca kutu yeniden odak alır; panel kapalıyken kart gizlenirse Yükle */
  const e = bosKur(); e.ctx.bosCiz("ilk"); e.logoI.focus(); const o = e.logoI.odak;
  e.yukB.setAttribute("aria-expanded", "true");
  /* gerçek tarayıcıda taşınan düğüm odağı kaybeder; sahte belgede kaybı canlandır */
  const ekleAsil = e.yukBolum.insertBefore; e.yukBolum.insertBefore = (x, r) => { const y = ekleAsil(x, r); e.belge.activeElement = null; return y; };
  e.ctx.logoYer(); assert.equal(e.logoI.odak, o + 1); assert.equal(e.belge.activeElement, e.logoI);
  const f = bosKur(); f.ctx.bosCiz("ilk"); f.logoI.focus(); f.ctx.bosCiz(""); assert.equal(f.belge.activeElement, f.yukB);
  /* kartta kalırken (ilk, panel kapalı) odağa dokunulmaz */
  const g = bosKur(); g.ctx.bosCiz("ilk"); g.bosSec.focus(); const m = g.bosSec.odak; g.ctx.bosCiz("ilk"); assert.equal(g.bosSec.odak, m); assert.equal(g.yukB.odak, 0);
});
test("3 inceleme #3: çöp bağlantısı gizlenirken/gizliyken odak 'Dosya seç'e (ilk kart) ya da sayfa başlığına; Kütüphaneye dön aynı yedeği kullanır", () => {
  /* boş kütüphane, çöp boşaltıldı: bağlantı odaktayken kaybolur → karttaki Dosya seç */
  let n = 2;
  const t = bosKur({ copN: 2 }); t.ctx.VC.adet = () => n;
  t.ctx.bosCiz("ilk"); t.copB.focus(); assert.equal(t.copB.hidden, false);
  n = 0; t.ctx.copSayac();
  assert.equal(t.copB.hidden, true); assert.equal(t.belge.activeElement, t.bosSec);
  /* kart yoksa (ör. eylem satırı gizli) sayfa başlığı */
  const h = bosKur({ acik: true }); h.ctx.bosCiz("ilk"); h.ctx.odakYedek(); assert.equal(h.hKut.odak, 1);
  /* ktux8: dönüş copOdak() ile — görünür copB, ≤560'ta ⋯ "Diğer", ikisi de yoksa aynı yedek (smc-kutuphane-ktux8) */
  assert.ok(KOD.includes("else if(odak)copOdak();") && KOD.includes("function copOdak(){var h=gorunurMu(copB)?copB:gorunurMu(digerB)?digerB:null;if(h)h.focus();else odakYedek()}"), "gorunumAyarla: gizli copB'ye odak verilmez");
});

/* ---------- değişmeyenler + ?v ---------- */
test("değişmeyen: kota satırı yerinde, kota/kilit metinleri aynen; Yükle panelinin sırası kt2ux3 (kuyruk ve logo bırakma alanının üstünde); satır içi stil/HTML dizesi yok", () => {
  assert.ok(KOD.includes("ekle(kotaSatir,kotaMetin,kotaCubuk);") && KOD.includes("var basSol=ekle(el('div','vk-bas__sol'),kotaSatir,yukDurum,basOzet,basSuz,basKit);"));
  assert.ok(KOD.includes("kotaMetin.textContent=V.kotaYaz(k,DIL);"));
  assert.ok(KOD.includes("L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',\n    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.')"));
  assert.ok(KOD.includes("L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans')"));
  /* ktux8: panelin başında (h2'den sonra) yalnız kota doluyken görünen kota metni; kt2ux3: kuyruk, logo, bırakma alanı, etiket */
  assert.ok(KOD.includes("var yukBolum=ekle(el('div','ck-acilir__bolum'),h2,yukKota,kuyrukBas,kuyrukL,logoK,birak,secenek);"));
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
  /* modül-yok ekranı (HTML): ölçümde amber "Yeniden dene"de, "Genel bakış" nötr — C19 ailesiyle aynı kalır */
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const s = oku(p).match(/<section data-ekran="hata"[\s\S]*?<\/section>/)[0];
    assert.equal((s.match(/btn-ana/g) || []).length, 1, p);
  }
});
test("?v: varlik-sayfa.js + varlik.css güncel sürüm (TR+EN), VCSS eşi aivideo-klip-arayuz.js güncel sürüm (ai-video TR+EN); eski sürüm yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f49">') && h.includes('<script src="/assets/varlik-sayfa.js?v=f58" defer></script>'), p);
    for (const e of ["varlik.css?v=f19", "varlik.css?v=f20", "varlik-sayfa.js?v=f24", "varlik-sayfa.js?v=f25"]) assert.ok(!h.includes(e), p + " eski " + e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f48" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f18") && !h.includes("aivideo-klip-arayuz.js?v=f19"), p);
  }
  assert.match(oku("assets/aivideo-klip-arayuz.js"), /VCSS = '\/assets\/varlik\.css\?v=f49'/);
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f58 ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f49 "));
});
