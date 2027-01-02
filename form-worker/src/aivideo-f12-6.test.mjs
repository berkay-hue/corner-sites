// node --test src/aivideo-f12-6.test.mjs — F12-6: aivideo.js bölünmesi (aivideo-brif.js, SmcAvBrif) + Ayrıntılar içinde kapalı
// "Brif ayrıntıları" formu (yalnız Yaratıcı kip, plan gövdesine brif_ek) + Geliştir paneli Şekil yönergesi istemci/sunucu uyumu.
// Gerçek ağ yok (sahte fetch); DOM küçük taklitle.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: "", id: "", _yazi: "", attrs: {}, dinle: {}, hidden: false, disabled: false, type: "", name: "", value: "", htmlFor: "", maxLength: -1, odak: 0 }); }
  appendChild(c) { this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter(x => x !== c); return c; }
  get firstChild() { return this.children[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  olay(t, e = {}) { (this.dinle[t] || []).forEach(f => f.call(this, e)); return e; }
  focus() { this.odak++; }
  get textContent() { return this._yazi + this.children.map(c => c.textContent).join(""); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach(c => { if (f(c)) o.push(c); if (c.hepsi) c.hepsi(f, o); }); return o; }
}
class Yazi { constructor(v) { this.textContent = String(v); this.children = []; } }
globalThis.document = { createElement: ad => new Dugum(ad), createTextNode: v => new Yazi(v) };

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/";
const BR = req(KOK + "assets/aivideo-brif.js");
const AK = req(KOK + "assets/aivideo-akis.js");
const oku = p => readFileSync(new URL(KOK + p, import.meta.url), "utf8");
const JS = oku("assets/aivideo.js"), CSS = oku("assets/aivideo.css");
const { BRIF_SINIR, brifEkTemizle } = await import("./aivideo.js");
const { SEKIL_DILI, FOTO_HISSI } = await import("./aivideo-gorsel-dil.js");
const { YONERGE } = await import("./aivideo-istem.js");

const sinif = (F, s) => F.kok.hepsi(x => (" " + x.className + " ").includes(" " + s + " "));
const ad = (F, n) => F.kok.hepsi(x => x.name === n)[0];
const grup = (F, k) => sinif(F, "av-brif-grup").find(g => g.hepsi(x => x.name === "brif_" + k).length);
const ekle = (F, k, v, yol = "tik") => {
  const g = grup(F, k), gi = g.hepsi(x => x.name === "brif_" + k)[0], b = g.hepsi(x => x.tagName === "BUTTON" && /Ekle|Add/.test(x.textContent)).pop();
  gi.value = v;
  if (yol === "enter") return gi.olay("keydown", { key: "Enter", preventDefault() { this.onlendi = true; } });
  b.olay("click");
};
const maddeler = (F, k) => grup(F, k).hepsi(x => x.className === "av-brif-madde");

test("F12-6 tablolar taşındı: KOD/HATA/GUNLUK/AI_HATA SmcAvBrif içinde, aivideo.js takma adları BR'den alır", () => {
  assert.ok(BR.KOD.kanca && BR.HATA.yaratici_kapasite && BR.GUNLUK.istem && BR.AI_HATA.includes("llm_busy"));
  assert.match(JS, /var BR=w\.SmcAvBrif\|\|\{\},KOD=BR\.KOD\|\|\{\},HATA=BR\.HATA\|\|\{\},GUNLUK=BR\.GUNLUK\|\|\{\},AI_HATA=BR\.AI_HATA\|\|\['llm_busy','llm_timeout','llm_fail','invalid_output','refused'\];/);
  // inceleme G2: dosya yüklenemezse ücret notu kodları satır içi yedekte aynı, bir kez konsol uyarısı
  assert.deepEqual(BR.AI_HATA, ['llm_busy', 'llm_timeout', 'llm_fail', 'invalid_output', 'refused']);
  assert.match(JS, /if\(!w\.SmcAvBrif&&w\.console&&w\.console\.warn\)w\.console\.warn\('\[aivideo\] aivideo-brif\.js yüklenemedi/);
  assert.match(JS, /aivideo-ozel\.js → studyo-kurgu-yayin\.js → aivideo-puan-etiket\.js → aivideo-puan\.js → aivideo-brif\.js/, "başlık yorumu gerçek yükleme sırası");
  assert.doesNotMatch(JS, /var KOD=\{/, "tablo aivideo.js içinde ikinci kez tanımlı olmamalı");
  const satir = JS.split("\n").length;
  assert.ok(satir <= 900, "aivideo.js ≤900 satır (şu an " + satir + ")");
});

test("F12-6 sınırlar ve enumlar sunucuyla aynı (BRIF_SINIR, SEKIL_DILI, FOTO_HISSI, YONERGE.sekil)", () => {
  for (const L of BR.LISTE) assert.deepEqual([L[1], L[2]], BRIF_SINIR[L[0]], L[0]);
  assert.deepEqual(BR.LISTE.map(L => L[0]).sort(), Object.keys(BRIF_SINIR).sort());
  assert.deepEqual(BR.SEKIL.map(x => x[0]), SEKIL_DILI);
  assert.deepEqual(BR.FOTO.map(x => x[0]), FOTO_HISSI);
  for (const s of AK.SEKIL_YONERGE) assert.ok(YONERGE.sekil.includes(s), s);
  assert.deepEqual([...AK.SEKIL_YONERGE, "ayni"].sort(), [...YONERGE.sekil].sort());
});

test("F12-6 form (UX bölüm 3 G4-4): açılırsız başlıklı grup, varsayılan gizli, boşken oku() null; goster aç/kapa", () => {
  const F = BR.form({ EN: false });
  assert.equal(F.kok.tagName, "DIV", "iç içe details yok");
  assert.equal(F.kok.className, "av-brif");
  assert.equal(F.kok.hepsi(x => x.tagName === "DETAILS" || x.tagName === "SUMMARY").length, 0);
  const b = F.kok.children[0];
  assert.equal(b.className, "av-brif-baslik"); assert.equal(b.textContent, "Yaratıcı mod için brif");
  assert.equal(F.kok.getAttribute("role"), "group"); assert.equal(F.kok.getAttribute("aria-labelledby"), b.id);
  assert.equal(sinif(F, "st-ozet").length, 0, "özet satırı yok; sayılar liste başlıklarında");
  assert.equal(F.kok.hidden, true);
  assert.equal(F.oku(), null);
  F.goster(true); assert.equal(F.kok.hidden, false);
  F.goster(false); assert.equal(F.kok.hidden, true);
  assert.equal(sinif(F, "av-brif-grup").length, 3);
  assert.equal(sinif(F, "av-brif-sayi")[0].textContent, "(0/3)");
});

test("F12-6 form: ekle (düğme + Enter), kırpma, tekilleştirme, sınır, sil", () => {
  const F = BR.form({ EN: false });
  ekle(F, "ana_mesajlar", "  Hızlı   kurulum  ");
  const e = ekle(F, "ana_mesajlar", "Uygun fiyat", "enter");
  assert.equal(e.onlendi, true, "Enter formu göndermez");
  ekle(F, "ana_mesajlar", "HIZLI KURULUM");            // büyük/küçük harf tekrarı
  ekle(F, "ana_mesajlar", "ab");                       // en az 3 karakter
  assert.deepEqual(F.oku().ana_mesajlar, ["Hızlı kurulum", "Uygun fiyat"]);
  ekle(F, "ana_mesajlar", "x".repeat(200));
  assert.equal(F.oku().ana_mesajlar[2].length, 80, "80 karaktere kırpılır");
  const g = grup(F, "ana_mesajlar"), ekB = g.hepsi(x => x.tagName === "BUTTON" && x.textContent === "Ekle")[0];
  assert.equal(ekB.disabled, false, "sınırda Ekle odakta kalır (inceleme A3)"); assert.equal(ekB.getAttribute("aria-disabled"), "true");
  assert.equal(g.hepsi(x => x.name === "brif_ana_mesajlar")[0].disabled, false, "giriş kutusu odak kaybetmesin diye açık kalır");
  ekle(F, "ana_mesajlar", "Dördüncü mesaj");
  assert.equal(F.oku().ana_mesajlar.length, 3);
  assert.equal(sinif(F, "av-brif-sayi")[0].textContent, "(3/3)");
  // sil
  const sil = maddeler(F, "ana_mesajlar")[0].hepsi(x => x.tagName === "BUTTON")[0];
  assert.equal(sil.getAttribute("aria-label"), "Sil: Hızlı kurulum");
  sil.olay("click");
  assert.deepEqual(F.oku().ana_mesajlar.slice(0, 1), ["Uygun fiyat"]);
  assert.equal(ekB.getAttribute("aria-disabled"), "false");
  // kendi eklenen madde "senin ifaden"
  const r = maddeler(F, "ana_mesajlar")[0].hepsi(x => x.className === "av-brif-rozet")[0];
  assert.equal(r.getAttribute("data-kaynak"), "sen"); assert.equal(r.textContent, "senin ifaden");
  // diğer sınırlar
  for (let i = 0; i < 7; i++) ekle(F, "zorunlu_ifadeler", "ifade " + i);
  for (let i = 0; i < 9; i++) ekle(F, "gorsel_oneriler", "görsel fikir " + i);
  assert.equal(F.oku().zorunlu_ifadeler.length, 4); assert.equal(F.oku().gorsel_oneriler.length, 5);
  assert.equal(grup(F, "zorunlu_ifadeler").hepsi(x => x.name === "brif_zorunlu_ifadeler")[0].maxLength, 96, "UTF-16 sınırı 2×; asıl kırpma kod noktasıyla (inceleme A5)");
});

test("F12-6 form: doldur (istem yanıtı) rozetler + sayı, anlik/geri tam durum, select'ler", () => {
  const F = BR.form({ EN: false });
  const n = F.doldur({ ana_mesajlar: ["Kurulum 5 dakikada", 7, "Ekip tek panelde"], zorunlu_ifadeler: ["10 yıl garanti"], gorsel_oneriler: [],
    sekil_dili: "organik", foto_hissi: "bilinmez" });
  assert.equal(n, 3, "ana + zorunlu + şekil dili");
  const y = F.oku();
  assert.deepEqual(y, { ana_mesajlar: ["Kurulum 5 dakikada", "Ekip tek panelde"], zorunlu_ifadeler: ["10 yıl garanti"], gorsel_oneriler: [], sekil_dili: "organik", foto_hissi: "yok" });
  assert.equal(maddeler(F, "zorunlu_ifadeler")[0].hepsi(x => x.className === "av-brif-rozet")[0].getAttribute("data-kaynak"), "sen");
  assert.equal(maddeler(F, "ana_mesajlar")[0].hepsi(x => x.className === "av-brif-rozet")[0].textContent, "öneri");
  assert.deepEqual(sinif(F, "av-brif-sayi").map(x => x.textContent), ["(2/3)", "(1/4)", "(0/5)"]);
  const a = F.anlik();
  assert.deepEqual(a.ana_mesajlar[0], { m: "Kurulum 5 dakikada", k: "oneri" });
  ad(F, "brif_foto_hissi").value = "his";
  ekle(F, "gorsel_oneriler", "Masada kahve");
  F.geri(a);
  assert.deepEqual(F.anlik(), a, "Geri al tam durumu döndürür");
  assert.equal(ad(F, "brif_foto_hissi").value, "yok");
  F.geri(null);
  assert.equal(F.oku(), null);
  ad(F, "brif_sekil_dili").value = "keskin"; ad(F, "brif_sekil_dili").olay("change");
  assert.deepEqual(F.oku(), { ana_mesajlar: [], zorunlu_ifadeler: [], gorsel_oneriler: [], sekil_dili: "keskin", foto_hissi: "yok" });
});

test("F12-6 form EN etiketleri", () => {
  const F = BR.form({ EN: true });
  assert.equal(F.kok.children[0].textContent, "Brief for Creative mode");
  ekle(F, "ana_mesajlar", "Fast setup");
  const m = maddeler(F, "ana_mesajlar")[0];
  assert.equal(m.hepsi(x => x.className === "av-brif-rozet")[0].textContent, "your wording");
  assert.equal(m.hepsi(x => x.tagName === "BUTTON")[0].textContent, "Remove");
  assert.ok(F.kok.hepsi(x => x.tagName === "LEGEND").some(l => /^Exact phrases/.test(l.textContent)));
  assert.equal(sinif(F, "av-brif-sayi")[0].textContent, "(1/3)");
});

test("F12-6 oku() çıktısı sunucu brifEkTemizle'den geçer (400 yok); istemde olmayan zorunlu ifade düşer", () => {
  const F = BR.form({ EN: false });
  const konu = "Diş kliniği: implant tedavisi, 10 yıl garanti ve ücretsiz muayene";
  for (const v of ["İlk muayene ücretsiz", "Uzman hekim kadrosu", "Modern klinik"]) ekle(F, "ana_mesajlar", v);
  for (const v of ["10 yıl garanti", "uydurma ifade"]) ekle(F, "zorunlu_ifadeler", v);
  for (const v of ["Gülümseyen hasta", "Steril alet tepsisi", "Aydınlık bekleme salonu", "Diş modeli", "Beyaz önlük", "Fazladan"]) ekle(F, "gorsel_oneriler", v);
  ad(F, "brif_sekil_dili").value = "yumusak"; ad(F, "brif_foto_hissi").value = "his";
  const b = F.oku(), s = brifEkTemizle(b, konu);
  assert.notEqual(s, false);
  assert.deepEqual(s.ana_mesajlar, b.ana_mesajlar);
  assert.ok(s.zorunlu_ifadeler.includes("10 yıl garanti"));
  assert.ok(!s.zorunlu_ifadeler.includes("uydurma ifade"), "istemde geçmeyen ifade sunucuda düşer (rapor açık sorusu)");
  assert.equal(s.gorsel_oneriler.length, 5);
  assert.equal(s.sekil_dili, "yumusak"); assert.equal(s.foto_hissi, "his");
  assert.ok(new TextEncoder().encode(JSON.stringify(b)).length < 2048, "brif_ek 6144 bayt plan sınırında küçük kalır");
  // her enum değeri sunucudan geçer
  for (const x of BR.SEKIL) assert.notEqual(brifEkTemizle({ sekil_dili: x[0] }, konu), false, x[0]);
  for (const x of BR.FOTO) assert.notEqual(brifEkTemizle({ foto_hissi: x[0] }, konu), false, x[0]);
});

test("F12-6 aivideo.js kaynak pinleri: brif_ek yalnız yaratıcıda, istem kip, 6144, durum taşıma, sekil Geliştir'e", () => {
  assert.match(JS, /if\(yar&&br\)\{var be=br\.oku\(\);if\(be\)govde\.brif_ek=be\}/);
  assert.equal((JS.match(/brif_ek/g) || []).length, 1, "brif_ek tek yerde atanır");
  assert.match(JS, /var ig=\{mod:'istem',fikir:k,dil:o\.dil\.value\};if\(kipU\.yaratici\(\)\)ig\.kip='yaratici';istek\(ig,30000\)/);
  assert.match(JS, /govde\.kip==='yaratici'\?6144:4096/);
  assert.match(JS, /var br=BR\.form\?BR\.form\(\{EN:EN\}\):null;if\(br\)\{ic\.appendChild\(br\.kok\);br\.goster\(kipU\.yaratici\(\)\)\}/);
  assert.match(JS, /if\(br\)br\.goster\(y\);/);
  assert.match(JS, /brif:br\?br\.anlik\(\):null\}\}/);
  assert.match(JS, /if\(br\)\{if\(b\.brif\)br\.geri\(b\.brif\);else if\(sv&&Array\.isArray\(b\.ana_mesajlar\)\)br\.doldur\(b\)\}/);
  assert.match(JS, /gonder:function\(dz,t,ilerle,sk\)\{var g=AK\.gelistirGovde\(f,pid,dz,t,pp\.sure,sk\)/);
});

test("F12-6 sayfalar: brif f2 → klip-arayuz f2 (F14) → aivideo.js f31 (F18-3) art arda, ?v değerleri TR/EN aynı", () => {
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.match(h, /aivideo\.css\?v=f75"/, p);
    assert.match(h, /<script src="\/assets\/aivideo-brif\.js\?v=f14" defer><\/script>\n<script src="\/assets\/aivideo-klip-arayuz\.js\?v=f52" defer><\/script>\n<script src="\/assets\/aivideo-editore\.js\?v=f7" defer><\/script>\n<script src="\/assets\/aivideo-taslak-yaz\.js\?v=f5" defer><\/script>\n<script src="\/assets\/aivideo-taslak-db\.js\?v=f3" defer><\/script>\n<script src="\/assets\/aivideo-taslak-liste\.js\?v=f10" defer><\/script>\n<script src="\/assets\/aivideo-sahne-kart\.js\?v=f2" defer><\/script>\n<script src="\/assets\/aivideo-ayar-sekme\.js\?v=f2" defer><\/script>\n<script src="\/assets\/aivideo-asama\.js\?v=f4" defer><\/script>\n<script src="\/assets\/aivideo-paylas\.js\?v=f2" defer><\/script>\n<script src="\/assets\/aivideo\.js\?v=f105" defer><\/script>/, p);
    assert.match(h, /aivideo-arayuz\.js\?v=f33"/, p); assert.match(h, /aivideo-akis\.js\?v=f10"/, p);
    assert.equal((h.match(/aivideo-brif\.js/g) || []).length, 1, p);
  }
});

test("F12-6 CSS: .av-brif kuralları yalnız belirteç, z-index yok, zorla renk kipi var", () => {
  const b = CSS.split("\n").filter(s => /\.av-brif/.test(s)).join("\n");
  assert.ok(b.length > 200);
  assert.doesNotMatch(b, /z-index/);
  assert.doesNotMatch(b, /#[0-9a-f]{3,8}\b/i, "sabit renk yok");
  assert.doesNotMatch(b, /(gap|padding|margin):\s*[1-9][\d.]*(px|rem|em)/, "boşluklar belirteçle");
  assert.match(b, /forced-colors:active/);
  assert.match(b, /\.av-brif\[hidden\]/);
});

/* ---- inceleme düzeltmeleri (D4, A1–A5, A7) ---- */
const durum = (F, k) => grup(F, k).hepsi(x => (" " + x.className + " ").includes(" av-brif-durum "))[0];
const kutu = (F, k) => grup(F, k).hepsi(x => x.name === "brif_" + k)[0];

test("inceleme A1–A3/A5: ekle/sil duyurulur; tekrar, kısa ve dolu listede yazı kutuda kalır ve nedeni söylenir", () => {
  const F = BR.form({ EN: false }), dr = durum(F, "ana_mesajlar"), gi = kutu(F, "ana_mesajlar");
  assert.equal(dr.getAttribute("role"), "status"); assert.equal(dr.getAttribute("aria-live"), "polite");
  ekle(F, "ana_mesajlar", "Hızlı kurulum");
  assert.equal(dr.textContent, "Eklendi: Hızlı kurulum"); assert.equal(gi.value, "");
  ekle(F, "ana_mesajlar", "HIZLI kurulum");
  assert.equal(dr.textContent, "Bu madde zaten listede."); assert.equal(gi.value, "HIZLI kurulum", "tekrar: yazı silinmez");
  ekle(F, "ana_mesajlar", "ab");
  assert.equal(dr.textContent, "Madde en az 3 karakter olmalı."); assert.equal(gi.value, "ab");
  ekle(F, "ana_mesajlar", "İkinci"); ekle(F, "ana_mesajlar", "Üçüncü");
  ekle(F, "ana_mesajlar", "Dördüncü");
  assert.match(dr.textContent, /^Liste dolu \(3\/3\)\. Yeni madde için önce birini sil\.$/); assert.equal(gi.value, "Dördüncü");
  assert.ok(gi.getAttribute("aria-describedby").split(" ").includes(dr.id), "doluyken kutu durumu okur");
  maddeler(F, "ana_mesajlar")[0].hepsi(x => x.tagName === "BUTTON")[0].olay("click");
  assert.equal(dr.textContent, "Silindi: Hızlı kurulum");
  assert.ok(!gi.getAttribute("aria-describedby").includes(dr.id));
  assert.deepEqual(F.oku().ana_mesajlar, ["İkinci", "Üçüncü"]);
  // emoji 2 UTF-16 birimi: 48 emoji tarayıcıda kesilmez, madde() 48 kod noktası tutar
  const Z = BR.form({ EN: false });
  ekle(Z, "zorunlu_ifadeler", "😀".repeat(60));
  assert.equal(Array.from(Z.oku().zorunlu_ifadeler[0]).length, 48);
  // EN metinleri
  const E = BR.form({ EN: true });
  ekle(E, "ana_mesajlar", "Fast setup"); assert.equal(durum(E, "ana_mesajlar").textContent, "Added: Fast setup");
  ekle(E, "ana_mesajlar", "fast setup"); assert.equal(durum(E, "ana_mesajlar").textContent, "This item is already in the list.");
  ekle(E, "ana_mesajlar", "ab"); assert.equal(durum(E, "ana_mesajlar").textContent, "An item needs at least 3 characters.");
});

test("inceleme A4: IME onay Enter'ı (isComposing / 229) madde eklemez, form da gönderilmez", () => {
  const F = BR.form({ EN: false }), gi = kutu(F, "ana_mesajlar");
  gi.value = "変換中";
  const a = gi.olay("keydown", { key: "Enter", isComposing: true, preventDefault() { this.onlendi = true; } });
  const b = gi.olay("keydown", { key: "Enter", keyCode: 229, preventDefault() { this.onlendi = true; } });
  assert.equal(a.onlendi, true); assert.equal(b.onlendi, true);
  assert.equal(F.oku(), null); assert.equal(gi.value, "変換中");
  gi.olay("keydown", { key: "Enter", preventDefault() {} });
  assert.deepEqual(F.oku().ana_mesajlar, ["変換中"]);
});

test("inceleme A7: zorunlu ifade ipucu net (istemde aynen geçmeyen yok sayılır) TR/EN", () => {
  const L = BR.LISTE.find(x => x[0] === "zorunlu_ifadeler");
  assert.equal(L[7], "En çok 4. Yalnız istemde aynen geçen ifadeler kullanılır; istemde olmayan ifade yok sayılır.");
  assert.equal(L[8], "Up to 4. Only phrases that appear word for word in your prompt are used; others are ignored.");
});

test("inceleme D4: İstemi geliştir elle eklenen maddeleri ve elle seçilen şekil/foto'yu silmez; Geri al hepsini döndürür; silinen madde oku()'da yok", () => {
  const F = BR.form({ EN: false });
  ekle(F, "ana_mesajlar", "Benim mesajım");
  ekle(F, "gorsel_oneriler", "Benim görselim");
  ekle(F, "zorunlu_ifadeler", "10 yıl garanti");
  ad(F, "brif_foto_hissi").value = "his"; ad(F, "brif_foto_hissi").olay("change");
  const once = F.anlik();
  assert.deepEqual(once.ana_mesajlar, [{ m: "Benim mesajım", k: "sen", e: true }]);
  assert.deepEqual(once.elle, { sekil_dili: false, foto_hissi: true });
  const n = F.doldur({ ana_mesajlar: ["Model bir", "benim MESAJIM", "Model iki", "Model üç"], zorunlu_ifadeler: ["10 YIL garanti", "ücretsiz muayene"],
    gorsel_oneriler: ["Model görsel"], sekil_dili: "organik", foto_hissi: "yok" });
  const y = F.oku();
  assert.deepEqual(y.ana_mesajlar, ["Benim mesajım", "Model bir", "Model iki"], "elle önce, tekrar düşer, sınır 3");
  assert.deepEqual(y.zorunlu_ifadeler, ["10 yıl garanti", "ücretsiz muayene"]);
  assert.deepEqual(y.gorsel_oneriler, ["Benim görselim", "Model görsel"]);
  assert.equal(y.sekil_dili, "organik", "elle seçilmeyen şekil modelden");
  assert.equal(y.foto_hissi, "his", "elle seçilen foto korunur");
  assert.equal(n, 5);
  const rz = maddeler(F, "ana_mesajlar").map(m => m.hepsi(x => x.className === "av-brif-rozet")[0].getAttribute("data-kaynak"));
  assert.deepEqual(rz, ["sen", "oneri", "oneri"]);
  // ikinci doldur: elle olan yine kalır, eski model önerileri yenisiyle değişir
  F.doldur({ ana_mesajlar: ["Yeni öneri"], gorsel_oneriler: [], zorunlu_ifadeler: [] });
  assert.deepEqual(F.oku().ana_mesajlar, ["Benim mesajım", "Yeni öneri"]);
  assert.deepEqual(F.oku().gorsel_oneriler, ["Benim görselim"]);
  // Geri al: ilk durum birebir (elle bayrakları dahil)
  F.geri(once);
  assert.deepEqual(F.anlik(), once);
  // silinen elle madde sonraki doldur'da geri gelmez ve oku()'da yok
  maddeler(F, "ana_mesajlar")[0].hepsi(x => x.tagName === "BUTTON")[0].olay("click");
  F.doldur({ ana_mesajlar: ["Model bir"] });
  assert.deepEqual(F.oku().ana_mesajlar, ["Model bir"]);
  // elle şekil seçimi de korunur
  const G = BR.form({ EN: false });
  ad(G, "brif_sekil_dili").value = "keskin"; ad(G, "brif_sekil_dili").olay("change");
  G.doldur({ sekil_dili: "yumusak", foto_hissi: "his" });
  assert.equal(G.oku().sekil_dili, "keskin"); assert.equal(G.oku().foto_hissi, "his");
  // eski anlık (elle alanı yok) geri yüklenebilir: bayraklar kapalı
  G.geri({ ana_mesajlar: [{ m: "Eski", k: "oneri" }], sekil_dili: "oto" });
  assert.deepEqual(G.anlik().elle, { sekil_dili: false, foto_hissi: false });
  G.doldur({ sekil_dili: "yumusak" }); assert.equal(G.oku().sekil_dili, "yumusak");
});
