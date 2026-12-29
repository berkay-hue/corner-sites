// node --test src/smc-kutuphane-ktux1.test.mjs — Kütüphane ktux1 (28.12): kesin hatalar ve kit kuralı ihlalleri. Yalnız istemci
// (varlik-sayfa.js f22 + varlik.css f17 + VCSS eşi aivideo-klip-arayuz.js f16 — ktux4'te f24/f19/f18; f21/f16/f15 = inceleme düzeltmeleri, f22/f17/f16 = son ?v artışı); sunucu, varlik.js, varlik-cop.js, varlik-kit.js,
// kutuphane-secici.js ve kabuk değişmez. Hak/kota/kilit metinleri bayt bayt aynı.
// 1 HI-1 Sırala paneli sola açılır · 2 HI-3 Düzenle sonrası odak ⋯ · 3 HI-4 son "Daha fazla" sonrası odak + duyuru · 4 HI-11 satır yer tutar
// 5 HI-13 forced'ta bırakma alanı · 6 UX-11 seçimde amber yok · 7 UX-6 nötr rozetler · 8 VE-9 yükleme seçimleri · 9 küçük metinler
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");
const KIT = readFileSync(new URL("../../kit/panel/bilesenler.css", import.meta.url), "utf8");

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
const medya = (css, sorgu) => { const i = css.indexOf("@media " + sorgu + "{"); assert.ok(i >= 0, sorgu); return kes(css, "@media " + sorgu + "{").slice(0); };
const Lf = (en) => (tr, e) => (en ? e : tr);

/* sahte öğe: yalnız testlerin dokunduğu alanlar */
function oge(ad) {
  const o = { ad, odak: 0, odakSec: null, hidden: false, textContent: "", ozn: {}, cocuk: [], q: {},
    focus(s) { o.odak++; o.odakSec = s || null; },
    closest() { return null; },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null },
    insertBefore(x, ref) { const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); },
    appendChild(x) { o.cocuk.push(x); return x; } };
  return o;
}

/* ---------- 1 HI-1 ---------- */
test("1 HI-1: Sırala paneli kit --sol sınıfıyla açılır; çöp görünümüne aynı öğe taşınır", () => {
  assert.ok(KOD.includes("var siraP=el('div','ck-acilir__panel ck-acilir__panel--sol vk-sirala__panel',null,{id:'vk-sirala-panel'});"));
  assert.ok(KOD.includes("if(cop){ekle(copArac,araK,siraA);"), "çöp görünümü aynı siraA'yı (sınıfıyla) taşır");
  assert.match(KIT, /\.ck-acilir__panel--sol \{ inset-inline-end: auto; inset-inline-start: 0;/, "kit sınıfı var (bilesenler.css)");
  assert.ok(!/vk-sirala__panel\{[^}]*inset/.test(CSS), "konum kitten; yerel ezme yok");
});
/* inceleme 1: 600–960 px'te düğme sağ kenara yakın → sabit --sol sağdan taşıyordu. Açılınca yere göre kit sınıfı aç/kapat */
function yerKur(sol, sag, vw, { gizli = false } = {}) {
  const sinif = new Set(["ck-acilir__panel", "ck-acilir__panel--sol"]);
  const siraP = { hidden: gizli, offsetWidth: 240, classList: { toggle(c, v) { v ? sinif.add(c) : sinif.delete(c); }, contains: (c) => sinif.has(c) } };
  const siraA = { getBoundingClientRect: () => ({ left: sol, right: sag }) };
  const ctx = vm.createContext({ siraP, siraA, d: { documentElement: { clientWidth: vw } }, window: { innerWidth: vw } });
  vm.runInContext(kes(KOD, "function siraYerlestir(") + ";this.f=siraYerlestir", ctx);
  ctx.f();
  return sinif.has("ck-acilir__panel--sol");
}
test("1 HI-1 inceleme: Sırala paneli açılınca yere göre hizalanır (320/390/560 sola, 600–960 sağa; panel ekranda)", () => {
  /* [düğme sol, sağ, görünür genişlik, beklenen --sol] — inceleme ölçümünden: 768 ana düğme 644–752 (--sol 644–884, sağ hiza 512–752),
     600 çöp 380–488, 600 ana sağ hizada −116 (düğme sağı 124); 700/861/960 sol kenarları ölçülen, sağ kenar düğme genişliğiyle */
  for (const [l, r, vw, beklenen] of [[16, 180, 320, true], [16, 200, 390, true], [16, 200, 560, true], [16, 124, 600, true],
    [644, 752, 768, false], [581, 700 - 16, 700, false], [729, 845, 861, false], [769, 885, 960, false], [380, 488, 600, false], [700, 900, 1280, true]]) {
    const sol = yerKur(l, r, vw);
    assert.equal(sol, beklenen, `${l}-${r}/${vw}`);
    const x0 = sol ? l : r - 240;
    assert.ok(x0 >= 8 && x0 + 240 <= vw - 8, `panel ekranda ${l}-${r}/${vw}: ${x0}`);
  }
  assert.equal(yerKur(700, 900, 768, { gizli: true }), true, "kapalı panelde dokunulmaz");
  assert.ok(KOD.includes("siraA.addEventListener('click',siraYerlestir);"), "kit tıklamasından sonra (kabarcık, kapsayıcıda)");
  assert.ok(KOD.includes("window.addEventListener('resize',siraYerlestir);"));
});

/* ---------- 2 HI-3 ---------- */
test("2 HI-3: ⋯ kararlı id vk-mb-<id>; kayıttan sonra aynı kartın ⋯ düğmesine preventScroll ile odak", () => {
  assert.ok(KOD.includes("var mb=el('button','btn btn-cizgi btn-kucuk vk-menu',null,{type:'button',id:'vk-mb-'+id,'data-ck-acilir':'',"));
  const f = kes(KOD, "if(duzForm)duzForm.addEventListener('submit'");
  /* ktux11 (HI-8): close → tek kart replaceWith (ogeDegistir) → odak; "Ada göre"/aramada liste yeniden, odak gelince */
  assert.ok(f.includes("else{ogeDegistir(j.varlik);menuOdak(id)}") && f.includes("var id=duzId;dDuz.close();"), "close → kart → odak");
  const kod = kes(KOD, "function menuOdak(");
  const d = { el: {}, getElementById(x) { return this.el[x] || null; } };
  const m = oge("mb"); d.el["vk-mb-994"] = m;
  const gizli = oge("gizli"); gizli.closest = () => ({}); d.el["vk-mb-7"] = gizli;
  const ctx = vm.createContext({ d }); vm.runInContext(kod + ";this.menuOdak=menuOdak", ctx);
  ctx.menuOdak("994"); assert.equal(m.odak, 1); assert.deepEqual({ ...m.odakSec }, { preventScroll: true });
  ctx.menuOdak("7"); assert.equal(gizli.odak, 0, "gizli kartta odak yok");
  ctx.menuOdak("yok");
});

/* ---------- 3 HI-4 ---------- */
function dahaKur(en, kartSay, { dahaGizli = true, sec = false } = {}) {
  const kartlar = Array.from({ length: kartSay }, (_, i) => {
    const k = oge("k" + i);
    if (sec) k.q['[data-vk="sec"]'] = oge("sec" + i);
    else { k.q[".vk-birincil"] = oge("bir" + i); k.q[".vk-menu"] = oge("men" + i); }
    return k;
  });
  const izgara = {}, durum = { textContent: "önce" }, dahaB = oge("daha"); dahaB.hidden = dahaGizli;
  const ctx = vm.createContext({ L: Lf(en), S: { secKip: sec }, izgara, durum, dahaB, $$: () => kartlar, $: (s, k) => (k && k.q[s]) || null, dar: () => false });
  /* ktux7: kartın görünen birincil hedefi birincil() ile (genişte .vk-birincil) */
  vm.runInContext(kes(KOD, "function birincil(") + "\n" + kes(KOD, "function gorunurKartlar(") + "\n" + kes(KOD, "function dahaSonra(") + ";this.dahaSonra=dahaSonra", ctx);
  return { ctx, kartlar, durum, dahaB };
}
test("3 HI-4: son 'Daha fazla' — odak ilk yeni kartın birincil düğmesinde, durum '50 dosya daha gösteriliyor, toplam 100.' (TR+EN)", () => {
  for (const en of [false, true]) {
    const t = dahaKur(en, 100);
    t.ctx.dahaSonra(50);
    assert.equal(t.durum.textContent, en ? "Loaded 50 more files, 100 in total." : "50 dosya daha gösteriliyor, toplam 100.");
    assert.equal(t.kartlar[50].q[".vk-birincil"].odak, 1, "51. kartın birincil düğmesi");
    const b = dahaKur(en, 51); b.ctx.dahaSonra(50);
    assert.equal(b.durum.textContent, en ? "Loaded 1 more file, 51 in total." : "1 dosya daha gösteriliyor, toplam 51.");
  }
  const s = dahaKur(false, 60, { sec: true }); s.ctx.dahaSonra(50);
  assert.equal(s.kartlar[50].q['[data-vk="sec"]'].odak, 1, "Seç kipinde yeni kartın kutusu");
  const y = dahaKur(false, 50); y.ctx.dahaSonra(50);
  assert.equal(y.durum.textContent, "önce", "yeni kart yoksa duyuru değişmez");
  assert.equal(y.kartlar[49].q[".vk-birincil"].odak, 1, "düğme gizlendiyse odak son kartta (BODY değil)");
  const g = dahaKur(false, 50, { dahaGizli: false }); g.ctx.dahaSonra(50);
  assert.ok(g.kartlar.every((k) => k.q[".vk-birincil"].odak === 0), "düğme görünürse odak onda kalır");
  const tik = KOD.slice(KOD.indexOf("dahaB.addEventListener('click'"), KOD.indexOf("function dahaSonra("));
  assert.ok(tik.includes("var n0=gorunurKartlar().length") && tik.includes("yukleListe(true).then(function(ok){bit();if(ok===true)dahaSonra(n0)},bit)"), "sayım tıklamadan önce, odak yalnız çizildiyse");
});

/* ---------- 4 HI-11 ---------- */
test("4 HI-11: ≤560'ta Sırala/Seç/Çöp satırı --dokunma kadar yer tutar (liste gelince ızgara kaymaz)", () => {
  /* ktux8 (Ç3): Seç/Çöp ⋯ "Diğer" menüsüne, Sırala arama satırına taşındı; satır yüksekliğini baştan görünen arama kutusu (44) tutar,
     Sırala/⋯ sonradan açılınca yalnız kutu daralır (ızgara kaymaz). Ayrıntı smc-kutuphane-ktux8 */
  const m = medya(CSS, "(max-width:560px)");
  assert.ok(m.includes(".vk-arac__sag{display:none}"));
  assert.ok(m.includes(".vk-ara{flex:1 1 0;max-inline-size:none}"), "arama satırın kalanını doldurur, Sırala ve ⋯ yanında");
});

/* ---------- 5 HI-13 ---------- */
test("5 HI-13: forced-colors'ta bırakma alanı kesik, üzerindeyken 3 px düz Highlight (CanvasText kuralından sonra)", () => {
  const m = medya(CSS, "(forced-colors:active)");
  const a = m.indexOf(".vk-kart,.vk-birak,"), b = m.indexOf(".vk-birak{border-style:dashed}"), c = m.indexOf(".vk-birak--uzerinde{border:3px solid Highlight}");
  assert.ok(a >= 0 && b > a && c > b, "sıra: ortak kenar → kesik → üzerinde");
});

/* ---------- 6 UX-11 ---------- */
test("6 UX-11: seçili kart --sel-mark, basılı Seç nötr zemin + --ink kenar; amber yok; forced Highlight kalır", () => {
  const sec = CSS.match(/\n\.vk-kart--secili\{([^}]*)\}/), kip = CSS.match(/\n#vk-sec-kip\[aria-pressed="true"\]\{([^}]*)\}/);
  assert.equal(sec[1], "border-color:var(--sel-mark);box-shadow:inset 0 0 0 1px var(--sel-mark)");
  assert.equal(kip[1], "background:var(--yuzey-hover);border-color:var(--ink);color:var(--ink)");
  assert.ok(!/--accent/.test(sec[1] + kip[1]));
  assert.ok(medya(CSS, "(forced-colors:active)").includes('.vk-kart--secili,#vk-sec-kip[aria-pressed="true"]{border:2px solid Highlight}'));
  /* inceleme 5: sürüklerken bırakma alanı da amber değil (STD:189); düz kenar biçim farkı da verir */
  const uz = CSS.match(/\n\.vk-birak--uzerinde\{([^}]*)\}/);
  assert.equal(uz[1], "border-style:solid;border-color:var(--sel-mark);background:var(--yuzey-hover)");
  assert.ok(!/(^|[^-])--accent/.test(CSS.replace(/@media \(forced-colors:active\)\{[\s\S]*$/, "").match(/\.vk-birak[^{]*\{[^}]*\}/g).join("")), "bırakma alanında --accent yok");
  const tok = oku("assets/tokens.css");
  assert.ok(tok.includes("--sel-mark:var(--ink)") && tok.includes("--yuzey-hover:"), "belirteçler kabukta var");
});

/* ---------- 7 UX-6 ---------- */
test("7 UX-6: etiket ve çöp sayacı nötr rozet; mavi rozet yalnız kilit kartındaki 'Pro’da var'", () => {
  /* ktux11: Seç kipinde de aynı nötr düğme (kart yeniden kurulmaz) */
  assert.ok(KOD.includes("el('button','ck-rozet vk-etiket',t,{type:'button',tabindex:'-1','data-vk':'etiket','data-etiket':t})"));
  assert.ok(KOD.includes("var copRozet=el('span','ck-rozet vk-cop-ac__rozet',null,{'aria-hidden':'true'});"));
  assert.equal((KOD.match(/ck-rozet--bilgi/g) || []).length, 1);
  assert.ok(KOD.includes("el('span','ck-rozet ck-rozet--bilgi',L('Pro’da var','Available on Pro'))"));
});
test("7 UX-6: çöp boşken sayı yok, erişilebilir ad 'Çöp kutusu'; doluyken '(n)' (TR+EN)", () => {
  for (const en of [false, true]) {
    const copB = oge("copB"), copRozet = oge("rz");
    const VC = { n: 0, destek: () => true, adet() { return this.n; } };
    const ctx = vm.createContext({ L: Lf(en), copB, copRozet, VC, a: {}, ornekCopSay: 0, bosKip: "", aracBos() {}, digerEsle() {}, d: { activeElement: null }, odakYedek() {} });
    vm.runInContext(kes(KOD, "function copSayac(") + ";this.copSayac=copSayac", ctx);
    ctx.copSayac();
    assert.equal(copRozet.hidden, true); assert.equal(copRozet.textContent, "");
    assert.equal(copB.getAttribute("aria-label"), en ? "Trash" : "Çöp kutusu");
    VC.n = 3; ctx.copSayac();
    assert.equal(copRozet.hidden, false); assert.equal(copRozet.textContent, "3");
    assert.equal(copB.getAttribute("aria-label"), en ? "Trash (3)" : "Çöp kutusu (3)");
  }
});

/* ---------- 8 VE-9 ---------- */
function kuyrukKur(en) {
  const kuyrukL = oge("kuyruk"), logoI = { checked: true }, etI = { value: " kampanya , ürün " };
  const S = { kuyruk: [], calisiyor: false }, cagri = [];
  const el = (t, c, m) => { const o = oge(t); o.className = c; o.textContent = m || ""; return o; };
  const ekle = (p, ...c) => { c.forEach((x) => x && p.appendChild(x)); return p; };
  const V = { etiketAyir: (s) => ({ liste: s.split(",").map((x) => x.trim()).filter(Boolean) }),
    turBul: (m, ad, logo) => (/^image\//.test(m) ? { tur: logo ? "logo" : "gorsel" } : m === "application/pdf" ? { tur: "pdf" } : null), metin: () => "" };
  const ctx = vm.createContext({ L: Lf(en), kuyrukL, logoI, etI, S, el, ekle, V, str: String, a: { bildir() {} }, ornekMi: () => false, gidNo: 0,
    sirayiIsle: () => cagri.push("isle"), yukDurumYaz: () => {}, kuyrukKip: () => {}, gorunurYap: () => {}, yukleListe: (x) => cagri.push("liste:" + x) });
  vm.runInContext(kes(KOD, "function kuyrugaEkle(") + ";this.kuyrugaEkle=kuyrugaEkle", ctx);
  /* sirayiIsle ayrı bağlamda (kuyrugaEkle'nin çağırdığı saplama ezilmesin) */
  const ctx2 = vm.createContext({ L: Lf(en), logoI, etI, S, V, yukDurumYaz: () => {}, cikisKoru: () => {}, partiSonu: () => {}, yukleListe: (x) => (cagri.push("liste:" + x), Promise.resolve(true)) });
  vm.runInContext(kes(KOD, "function sirayiIsle(") + ";this.sirayiIsle=sirayiIsle", ctx2);
  ctx.sirayiIsle2 = ctx2.sirayiIsle;
  return { ctx, kuyrukL, logoI, etI, S, cagri };
}
test("8 VE-9: kuyruk satırında seçim meta satırı ('Logo olarak · etiket: …'; logo yalnız görselde) TR+EN", () => {
  for (const en of [false, true]) {
    const t = kuyrukKur(en);
    t.ctx.kuyrugaEkle([{ name: "a.png", type: "image/png" }, { name: "b.pdf", type: "application/pdf" }]);
    const [g, p] = t.kuyrukL.cocuk;
    const meta = (li) => li.cocuk.find((x) => x.className === "vk-is__meta ince");
    assert.equal(meta(g).textContent, en ? "As a logo · tags: kampanya, ürün" : "Logo olarak · etiket: kampanya, ürün");
    assert.equal(meta(p).textContent, en ? "tags: kampanya, ürün" : "etiket: kampanya, ürün", "PDF logo olmaz");
    assert.deepEqual(g.cocuk.map((x) => x.className), ["vk-is__ad", "ck-ilerleme", "vk-is__meta ince", "vk-is__durum ince"], "ad · ilerleme · seçim · durum");
    assert.equal(t.S.kuyruk[0].logo, true); assert.equal(t.S.kuyruk[0].etiket, " kampanya , ürün ");
  }
  const s = kuyrukKur(false); s.logoI.checked = false; s.etI.value = "";
  s.ctx.kuyrugaEkle([{ name: "a.png", type: "image/png" }]);
  assert.equal(s.kuyrukL.cocuk[0].cocuk.length, 3, "seçim yoksa meta satırı yok");
});
function bitisKur({ ok = true, logo = true, et = "kampanya", simdiLogo = logo, simdiEt = et, odak = null } = {}) {
  const logoI = { checked: simdiLogo }, etI = { value: simdiEt }, cagri = [];
  const S = { kuyruk: [], calisiyor: false, yukSecim: { logo, et }, yukOk: ok };
  const d = { activeElement: odak === "et" ? etI : odak === "logo" ? logoI : null };
  const ctx = vm.createContext({ L: Lf(false), logoI, etI, S, d, V: {}, yukDurumYaz: () => {}, cikisKoru: () => {}, partiSonu: () => {}, yukleListe: (x) => (cagri.push("liste:" + x), Promise.resolve(true)) });
  vm.runInContext(kes(KOD, "function secimSifirla(") + kes(KOD, "function sirayiIsle(") + "function yukSonuTazele(p){return yukleListe(false,!!p)} /* ktux11: başa ekleme yolu smc-kutuphane-ktux11 testinde; burada eski tazeleme yolu */;this.f=sirayiIsle", ctx);
  ctx.f();
  return { logoI, etI, S, cagri };
}
test("8 VE-9: kuyruk bitince logo kutusu ve etiket boşalır (sonraki yükleme seçimi taşımaz)", () => {
  const t = bitisKur();
  assert.equal(t.logoI.checked, false); assert.equal(t.etI.value, "");
  assert.deepEqual(t.cagri, ["liste:false"]);
  assert.equal(t.S.yukSecim, null); assert.equal(t.S.yukOk, false, "bir sonraki kuyruk temiz başlar");
  assert.ok(KOD.includes("S.yukSecim={logo:logo,et:et};") && KOD.includes("if(r.ok){S.yukOk=true;"), "seçim kuyruğa eklerken, başarı yüklemede yakalanır");
  const css = CSS.match(/\n\.vk-is__meta\{([^}]*)\}/);
  assert.ok(css && css[1].includes("grid-column:1/-1"), "meta satırı tam genişlik");
});
test("8 VE-9 inceleme: yükleme sırasında yazılan etiket ve değişen logo seçimi korunur; hepsi hata verirse seçim kalır", () => {
  const y = bitisKur({ simdiEt: "sonraki-parti" });
  assert.equal(y.etI.value, "sonraki-parti", "yükleme sürerken yazılan etiket silinmez"); assert.equal(y.logoI.checked, false, "logo dokunulmadı → boşalır");
  const o = bitisKur({ odak: "et" });
  assert.equal(o.etI.value, "kampanya", "odak etiket kutusundayken silinmez");
  const l = bitisKur({ logo: false, simdiLogo: true });
  assert.equal(l.logoI.checked, true, "yükleme sürerken işaretlenen logo kalır"); assert.equal(l.etI.value, "");
  const h = bitisKur({ ok: false });
  assert.equal(h.logoI.checked, true); assert.equal(h.etI.value, "kampanya", "hiç başarı yoksa (ör. kota 413) yeniden deneme için kalır");
  assert.deepEqual(h.cagri, ["liste:false"]); assert.equal(h.S.yukOk, false);
});

/* ---------- 9 küçük metinler ---------- */
test("9: EN 'Showing 1 file.'; boşta duyuru görünen boş metinle aynı; süzgeç 'PDF'; EN 'colors'", () => {
  const kod = kes(KOD, "function sonucMetni(");
  /* ktux5: ana görünümün boş duyurusu bosDuyuru dizesinde (kart artık düğmeli ck-durum; textContent düğme adlarını katardı) */
  const kur = (en, ara, bosM, gorunum = "ana", copM = "") => { const ctx = vm.createContext({ L: Lf(en), S: { ara, gorunum }, bosDuyuru: bosM, copBos: { textContent: copM }, copSonraki: null, sunucuSuzdu: () => true }); vm.runInContext(kod + ";this.f=sonucMetni", ctx); return ctx.f; };
  assert.equal(kur(true, "", "x")(1), "Showing 1 file.");
  assert.equal(kur(true, "", "x")(12), "Showing 12 files.");
  assert.equal(kur(false, "", "x")(1), "1 dosya gösteriliyor.");
  assert.equal(kur(true, "a", "x")(1), "1 file matches your search.");
  assert.equal(kur(true, "", "Your library is empty. Use Upload to add your first logo or image.")(0), "Your library is empty. Use Upload to add your first logo or image.");
  assert.equal(kur(false, "zz", "Aramaya uyan dosya yok.")(0), "Aramaya uyan dosya yok.");
  /* inceleme 2: çöpte 0 sonuç → çöpün görünen boş metni (ana görünümün gizli "Kütüphanen boş." / süzgeç metni değil) */
  assert.equal(kur(false, "zzzqqq", "Kütüphanen boş. Yükle düğmesiyle ilk logonu ya da görselini ekle.", "cop", "Aramaya uyan dosya yok.")(0), "Aramaya uyan dosya yok.");
  assert.equal(kur(true, "zzzqqq", "No files match this filter.", "cop", "No files match your search.")(0), "No files match your search.");
  assert.equal(kur(true, "a", "No files match this filter.", "cop", "")(2), "2 files match your search.");
  assert.ok(KOD.includes("['pdf',TUR_AD.pdf]") && !KOD.includes("L('Belge','Document')"));
  assert.ok(!/colours/.test(KOD), "EN colors");
});

/* ---------- değişmeyenler ---------- */
test("hak/kota/kilit metinleri bayt bayt aynı; yeni görünür dizeler yalnız plandakiler", () => {
  for (const s of [
    "L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',\n    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.')",
    "L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans')",
    "L('Logolarını, firma görsellerini, videolarını ve PDF’lerini tek yerde saklamak ve içeriklerinde kullanmak için planını yükselt.',\n      'Upgrade your plan to keep your logos, company images, videos and PDFs in one place and use them in your content.')",
    "el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':'','data-birincil-yedek':''})",
    "L('Kota dolu: geri yüklemek için önce kütüphaneden dosya silerek yer aç.','Storage is full: delete files from the library first to make room.')",
    "kotaMetin.textContent=V.kotaYaz(k,DIL);",
  ]) assert.ok(SAYFA.includes(s), s.slice(0, 60));
  for (const s of ["' dosya daha gösteriliyor, toplam '", "'Loaded '", "' in total.'", "L('Logo olarak','As a logo')", "L('etiket: ','tags: ')", "'Showing 1 file.'"]) assert.ok(KOD.includes(s), s);
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
});

test("?v: varlik-sayfa.js + varlik.css güncel sürüm (TR+EN), VCSS eşi aivideo-klip-arayuz.js güncel sürüm (ai-video TR+EN) — ktux5 sonrası", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f43">') && h.includes('<script src="/assets/varlik-sayfa.js?v=f52" defer></script>'), p);
    for (const e of ["varlik.css?v=f14", "varlik.css?v=f15", "varlik.css?v=f16", "varlik.css?v=f17", "varlik.css?v=f18", "varlik-sayfa.js?v=f19", "varlik-sayfa.js?v=f20", "varlik-sayfa.js?v=f21", "varlik-sayfa.js?v=f22", "varlik-sayfa.js?v=f23"]) assert.ok(!h.includes(e), p + " eski " + e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) { const h = oku(p); assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f42" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f14") && !h.includes("aivideo-klip-arayuz.js?v=f15") && !h.includes("aivideo-klip-arayuz.js?v=f16") && !h.includes("aivideo-klip-arayuz.js?v=f17"), p); }
  assert.match(oku("assets/aivideo-klip-arayuz.js"), /VCSS = '\/assets\/varlik\.css\?v=f43'/);
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f52 ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f43 "));
});
