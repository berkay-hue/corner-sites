// node --test src/smc-hesap-hsux11.test.mjs — hsux11: Ayarlar › Plan ve kullanım (TR /hesap/ayarlar?sekme=plan, EN /en/hesap/settings), yalnız istemci.
// 1) Plan adı (OZ-7, K10): abonelik dökümü (#ay-abone) yokken (demo, yönetimden verilen plan, enterprise) tek satır "Plan  {ad}"; ad ust-hesap.js
//    PLAN_AD ile aynı (J'deki kopya burada UH ile karşılaştırılır). Geçerli abonelik varsa satır çıkmaz (hesap-ayar.js aboneCiz de gizler);
//    bitmiş abonelikte (Sona erdi) şu anki plan bu satırda kalır (inceleme bulgu 1).
// 2) Deneme bitişi (VE-5): demo'da plan adının altında hak-cip.js'teki "deneme {tarih} tarihinde biter" kalıbı (Europe/Istanbul).
// 3) Hak yenilenme günü (VE-6 a): kota listesinin altında sönük tek satır. Demo: HC'deki "Her üretim 1 hak kullanır; deneme hakkı yenilenmez."
//    Öbür planlarda sayılı hak varsa HC'deki "Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir." (inceleme bulgu 3: öznesiz tarih cümlesi
//    yerine). Pro'daki "Sonraki yenileme" (abonelik dönemi) ayrı satır.
// 4) Sınırsız (K10): limit ≥ 1e6 → HC'deki "Sınırsız", çubuk yok (eşik HC sinirsiz() ile aynı); sayılar sayi() ile. Hap ve sekme aynı sayı/kelime.
// 5) Tek yükleme (hsux7 notu: Plan CLS 0,12): bölüm hak yanıtı + abonelik özeti gelene dek yalnız iskelet; #ay-kota yeni düğümle değişir.
//    12 sn yedek süre ayarSekmeKur'da başlar; dolunca bölüm açılır, iskelet yerine var olan hata cümlesi, birincil yeniden seçilir (bulgu 2).
// 6) 561–768 px "Sonraki yenileme" kırılması (hsux7 notu): 88 px döküm sütunu kalktı.
// Yeni hak/plan/ödeme dizesi yok: J'ye eklenen EN çiftlerinin hepsi HC'de T(…) olarak var (test 4c).
// ?v: smc-hesap.js f103 (33 HTML), smc-hesap.css f72 (12 HTML); MV hesap-ayar f14.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JA = oku("assets/hesap-ayar.js"), SH = oku("assets/smc-hesap.css");
const HC = oku("assets/hak-cip.js"), UH = oku("assets/ust-hesap.js");
const SAYFA = { tr: oku("hesap/ayarlar.html"), en: oku("en/hesap/settings.html") };
function dilim(src, bas, son) { const i = src.indexOf(bas); assert.ok(i >= 0, bas); const j = src.indexOf(son, i); assert.ok(j > i, son); return src.slice(i, j + son.length); }
const yorumsuz = (x) => x.replace(/\/\*[\s\S]*?\*\//g, "");
const SOZLUK = dilim(J, "var EN={", "};\n"); // J'nin EN sözlüğü (bu faz dokunmadı)
const PLAN_KOD = dilim(J, "/* Ayarlar > Plan ve kullanım (#ay-kota, T9)", "/* T9: Ayarlar sekmeleri");

/* ================= HTML ================= */
test("1a) HTML: Plan bölümü data-ay-bekle ile başlar; #ay-plan (Plan + #ay-plan-ad) ve #ay-plan-not gizli, başlığın hemen altında (TR + EN)", () => {
  for (const [dil, h] of Object.entries(SAYFA)) {
    const pl = dilim(h, '<div class="ck-sekme-panel" role="tabpanel" id="p-plan"', '<div class="ck-sekme-panel" role="tabpanel" id="p-gorunum"');
    assert.match(pl, /<section class="sheet" aria-labelledby="h-ay-plan" data-ay-bekle>\n {10}<h2 id="h-ay-plan">[^<]+<\/h2>\n {10}<dl class="dokum" id="ay-plan" hidden>\n {12}<div><dt>Plan<\/dt><dd id="ay-plan-ad"><\/dd><\/div>\n {10}<\/dl>\n {10}<p class="ay-plan-not" id="ay-plan-not" hidden><\/p>\n {10}<dl class="dokum" id="ay-abone" hidden>/, dil);
    // B5: sıra aynı — abonelik dökümü, iptal satırı, Viral ek, kota, en sonda "Planları gör" (btn-cizgi; amber J'nin data-birincil işaretinden)
    const sira = ["ay-plan", "ay-abone", "ab-iptal-sira", "ay-viral-ek", "ve-iptal-sira", "ay-kota"].map((id) => pl.indexOf(`id="${id}"`));
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, dil);
    assert.match(pl, /<div class="alt-sira"><a class="btn btn-cizgi" href="\/(en\/pricing|fiyatlar)">[^<]+<\/a><\/div>\n {8}<\/section>/, dil);
    assert.ok(pl.includes('<div class="ay-kota" id="ay-kota" aria-busy="true">'), dil + ": iskelet aynı");
    assert.equal((pl.match(/<dt>Plan<\/dt>/g) || []).length, 2, dil + ": yeni görünür metin yok ('Plan' abonelik dökümündeki etiketin aynısı)");
    assert.ok(!/style=|onclick=/.test(pl), dil);
    assert.equal((h.match(/data-ay-bekle/g) || []).length, 1, dil);
  }
});

/* ================= tek kaynak ================= */
test("1b) PLAN_AD: J'deki kopya ust-hesap.js ile bayt bayt aynı; HC sınırsız eşiği ile J eşiği aynı (≥ 1e6)", () => {
  const ad = (src) => /var PLAN_AD=(\{[^}]+\});/.exec(src)[1];
  assert.equal(ad(J), ad(UH));
  assert.ok(HC.includes("function sinirsiz(n){return typeof n==='number'&&n>=1e6}"));
  assert.ok(J.includes("function hakSinirsiz(n){return typeof n==='number'&&n>=1e6}"));
  // HC ve UH değişmedi (bu faz dokunmaz): kalıplar yerinde
  assert.ok(HC.includes("T('; deneme '+bt+' tarihinde biter.','; the trial ends on '+bt+'.')"));
  assert.ok(HC.includes("T(t1+' tarihinde yenilenir.','Renews on '+t1+'.')"));
  assert.ok(HC.includes("T('Her üretim 1 hak kullanır; deneme hakkı yenilenmez.','Each generation uses 1 credit; trial credits don’t renew.')"));
  assert.ok(HC.includes("T('Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.','Each generation uses 1 credit; credits renew on the 1st of the month.')"));
  assert.ok(HC.includes("ust=T('Sınırsız','Unlimited')"));
});

/* ================= yeni dize 0 ================= */
test("4c) i18n: hsux11 kodundaki her t('…') dizesi ya J sözlüğünde zaten vardı ya da HC'den taşındı; taşınanlar HC'deki TR/EN çiftiyle aynı", () => {
  const ek = JSON.parse(/\(function\(o\)\{for\(var k in o\)if\(!Object\.prototype\.hasOwnProperty\.call\(EN,k\)\)EN\[k\]=o\[k\]\}\)\((\{[\s\S]*?\})\);/.exec(PLAN_KOD)[1]);
  assert.deepEqual(Object.keys(ek).sort(), ["Deneme {t} tarihinde biter.", "Her üretim 1 hak kullanır; deneme hakkı yenilenmez.", "Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.", "Sınırsız"].sort());
  // HC'deki karşılıklar ({t} = tarih değişkeni; cümle başı büyük harf)
  const HC_CIFT = {
    "Sınırsız": ["'Sınırsız'", "'Unlimited'"],
    "Her üretim 1 hak kullanır; deneme hakkı yenilenmez.": ["'Her üretim 1 hak kullanır; deneme hakkı yenilenmez.'", "'Each generation uses 1 credit; trial credits don’t renew.'"],
    "Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.": ["'Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.'", "'Each generation uses 1 credit; credits renew on the 1st of the month.'"],
    "Deneme {t} tarihinde biter.": ["'; deneme '+bt+' tarihinde biter.'", "'; the trial ends on '+bt+'.'"],
  };
  for (const [tr, [h1, h2]] of Object.entries(HC_CIFT)) { assert.ok(HC.includes(h1), h1); assert.ok(HC.includes(h2), h2); }
  assert.equal(ek["Sınırsız"], "Unlimited");
  assert.equal(ek["Her üretim 1 hak kullanır; deneme hakkı yenilenmez."], "Each generation uses 1 credit; trial credits don’t renew.");
  assert.equal(ek["Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir."], "Each generation uses 1 credit; credits renew on the 1st of the month.");
  assert.ok(!("{t} tarihinde yenilenir." in ek) && !PLAN_KOD.includes("ayYenile"), "öznesiz tarih cümlesi kalktı");
  assert.equal(ek["Deneme {t} tarihinde biter."], "The trial ends on {t}.");
  // hsux11 kodundaki bütün t('…') dizeleri: eski sözlükte (J satır 8) ya da taşınan dörtte
  const kod = dilim(PLAN_KOD, "function planSatir(r){", "\nfunction ayZamanAsimi(){");
  const dizeler = [...new Set([...kod.matchAll(/\bt\('([^']+)'/g)].map((x) => x[1]))];
  assert.ok(dizeler.length >= 10, String(dizeler.length));
  for (const s of dizeler) assert.ok(s in ek || SOZLUK.includes(JSON.stringify(s) + ":"), "yeni dize: " + s);
  // kod yalnız ck-durum__kod/Ayrıntılar'da; burada kod yok, HTML dizesi yok
  assert.ok(!/innerHTML|insertAdjacentHTML|style\./.test(yorumsuz(PLAN_KOD)));
});

/* ================= J vm ================= */
function jKur({ dil = "tr", u = null, abone = false, gecerli = true, simdi = Date.UTC(2026, 11, 28, 9) } = {}) {
  class E {
    constructor(tag, id) { this.tagName = tag; this.id = id || ""; this.attrs = {}; this.children = []; this.hidden = false; this._t = ""; this.className = ""; this.parentNode = null; this.value = 0; }
    set textContent(v) { this._t = String(v); this.children = []; }
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    get firstChild() { return this.children[0] || null; }
    replaceChild(n, o) { const i = this.children.indexOf(o); this.children[i] = n; n.parentNode = this; o.parentNode = null; return o; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; }
    cloneNode() { const n = new E(this.tagName, this.id); n.className = this.className; n.attrs = { ...this.attrs }; return n; }
    closest(s) { const a = /^\[([a-z-]+)\]$/.exec(s); for (let n = this; n; n = n.parentNode) if (a && n.hasAttribute(a[1])) return n; return null; }
  }
  const byId = {};
  const sec = new E("section"); sec.setAttribute("data-ay-bekle", "");
  for (const id of ["ay-plan", "ay-plan-ad", "ay-plan-not", "ay-abone", "ay-kota"]) byId[id] = new E(id === "ay-kota" ? "div" : "x", id);
  for (const id of ["ay-plan", "ay-plan-not", "ay-abone"]) byId[id].hidden = true;
  byId["ay-abone"].hidden = !abone; if (abone && gecerli) byId["ay-abone"].setAttribute("data-ab-gecerli", "");
  byId["ay-plan"].appendChild(byId["ay-plan-ad"]);
  for (const id of ["ay-plan", "ay-plan-not", "ay-abone", "ay-kota"]) sec.appendChild(byId[id]);
  byId["ay-kota"].className = "ay-kota"; byId["ay-kota"].setAttribute("aria-busy", "true"); byId["ay-kota"].appendChild(new E("span"));
  const zaman = [], birincil = [];
  const ctx = {
    window: { smcBirincil: () => birincil.push(sec.hasAttribute("data-ay-bekle")) }, Date: class extends Date { static now() { return simdi; } }, Object, JSON, Math, Number, String, isFinite,
    setTimeout: (f, ms) => { zaman.push([f, ms]); return zaman.length; },
    d: { createElement: (t) => new E(t), createTextNode: (x) => ({ textContent: x }) },
    $: (s) => { if (s === "#p-plan [data-ay-bekle]") return sec.hasAttribute("data-ay-bekle") ? sec : null; if (s[0] === "#") { const id = s.slice(1); return sec.children.find((c) => c.id === id) || byId[id] || null; } return null; },
    dil, KULLANICI: u,
  };
  const yard = SOZLUK + "\n" + ["function el(", "function t(s,p){", "function LOC(){", "function sayi(n){", "function kartBitir(k){"].map((b) => dilim(J, b, "\n")).join("");
  vm.runInNewContext(yard + PLAN_KOD.slice(0, PLAN_KOD.lastIndexOf("/* T9:")) + "\nthis.f={kotaCiz,planSatir,ayUstHazir,ayPlanCiz,ayZamanAsimi,kotaAl,AY:function(r){AY_K={r:r};ayPlanCiz()}};", ctx);
  const kota = () => sec.children.find((c) => c.id === "ay-kota");
  const satirlar = () => kota().children.filter((c) => c.tagName === "ul").flatMap((u) => u.children).map((li) => li.textContent + (li.children.some((c) => c.tagName === "progress") ? " [çubuk]" : ""));
  const notlar = () => kota().children.filter((c) => c.tagName === "p").map((p) => p.className + ": " + p.textContent);
  return { f: ctx.f, byId, sec, kota, satirlar, notlar, zaman, birincil, ctx };
}
const Q = {
  demo: { ok: true, left: 3, cap: 40, plan: "demo", trial_ends_at: "2027-01-07T09:00:00.000Z", month: { linkedin_blog: { used: 1, limit: 4 }, video_gorsel: { used: 0, limit: 1 } }, seslendirme: { limit: 0, used: 0, ek: 0, kalan: 0 } },
  pro: { ok: true, left: 56, cap: 60, plan: "pro", month: { linkedin_blog: { used: 4, limit: 60 }, video_gorsel: { used: 3, limit: 30 } }, seslendirme: { limit: 6, used: 1, ek: 0, kalan: 5 } },
  ent: { ok: true, left: 35, cap: 40, plan: "enterprise", month: { linkedin_blog: { used: 5, limit: 1000000 }, video_gorsel: { used: 2, limit: 1000000 } }, seslendirme: { limit: 1000000, used: 3, ek: 0, kalan: 999997 } },
  buyuk: { ok: true, left: 40, cap: 40, plan: "enterprise", month: { linkedin_blog: { used: 500, limit: 2500, ek: 1200 }, video_gorsel: { used: 0, limit: 0 } } },
  yon: { ok: true, plan: "pro", yonetici: true, unlimited: true, month: { linkedin_blog: { used: 9, limit: null, ek: 0, sinirsiz: true }, video_gorsel: { used: 1, limit: null, ek: 0, sinirsiz: true } }, seslendirme: { limit: null, used: 0, sinirsiz: true } },
};

test("4a) kotaCiz: limit ≥ 1e6 'Sınırsız', çubuk yok, yenilenme satırı yok (sayılı hak kalmadı); EN 'Unlimited'", () => {
  for (const [dil, s, ad, ay] of [["tr", "Sınırsız", ["LinkedIn+Blog", "Video+Görsel", "Seslendirme hakkı"], "Bu ay"], ["en", "Unlimited", ["LinkedIn+Blog", "Video+Visual", "Voiceover credits"], "This month"]]) {
    const k = jKur({ dil, u: { plan: "enterprise" } });
    k.f.kotaCiz(Q.ent, k.kota());
    assert.deepEqual(k.satirlar(), ad.map((x) => x + s), dil);
    assert.deepEqual(k.notlar(), ["ince: " + ay], dil);
  }
});

test("4b) kotaCiz: sayılar sayi() ile (TR 2.000/2.500, EN 2,000/2,500; ek 1.200); limit 0 'Planınıza dahil değil' aynı; yönetici aynı", () => {
  const tr = jKur(); tr.f.kotaCiz(Q.buyuk, tr.kota());
  assert.deepEqual(tr.satirlar(), ["LinkedIn+Blog2.000/2.500 kaldı+1.200 ek hak [çubuk]", "Video+GörselPlanınıza dahil değil"]);
  const en = jKur({ dil: "en" }); en.f.kotaCiz(Q.buyuk, en.kota());
  assert.equal(en.satirlar()[0], "LinkedIn+Blog2,000/2,500 left+1,200 extra [çubuk]");
  const y = jKur(); y.f.kotaCiz(Q.yon, y.kota());
  assert.deepEqual(y.satirlar(), ["LinkedIn+BlogSınırsız · yönetici", "Video+GörselSınırsız · yönetici", "Seslendirme hakkıSınırsız · yönetici"]);
  assert.deepEqual(y.notlar(), ["ince: Bu ay"], "yöneticide yenilenme satırı yok");
});

test("3) kotaCiz: listenin altında yenilenme satırı — demo 'deneme hakkı yenilenmez', Pro/Basic ayın ilk günü (TR + EN); hata ve deneme bitti aynı", () => {
  const d = jKur(); d.f.kotaCiz(Q.demo, d.kota());
  assert.deepEqual(d.satirlar(), ["LinkedIn+Blog3/4 kaldı [çubuk]", "Video+Görsel1/1 kaldı [çubuk]", "Seslendirme hakkıPlanınıza dahil değil"]);
  assert.deepEqual(d.notlar(), ["ince: Deneme hakkı", "ay-kota-not: Her üretim 1 hak kullanır; deneme hakkı yenilenmez."]);
  const de = jKur({ dil: "en" }); de.f.kotaCiz(Q.demo, de.kota());
  assert.equal(de.notlar()[1], "ay-kota-not: Each generation uses 1 credit; trial credits don’t renew.");
  const p = jKur(); p.f.kotaCiz(Q.pro, p.kota());
  assert.deepEqual(p.satirlar(), ["LinkedIn+Blog56/60 kaldı [çubuk]", "Video+Görsel27/30 kaldı [çubuk]", "Seslendirme hakkı5/6 kaldı [çubuk]"]);
  assert.deepEqual(p.notlar(), ["ince: Bu ay", "ay-kota-not: Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir."]);
  const pe = jKur({ dil: "en" }); pe.f.kotaCiz(Q.pro, pe.kota());
  assert.equal(pe.notlar()[1], "ay-kota-not: Each generation uses 1 credit; credits renew on the 1st of the month.");
  // ek hak yanında da özne açık (bulgu 3): "+1.200 ek hak" satırının altındaki cümle hakkın kendisini söyler, tarih yok
  const bk = jKur(); bk.f.kotaCiz(Q.buyuk, bk.kota());
  assert.deepEqual(bk.notlar(), ["ince: Bu ay", "ay-kota-not: Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir."]);
  const h = jKur(); h.f.kotaCiz(null, h.kota()); assert.deepEqual(h.notlar(), ["ince: Hak bilgisi şu an alınamadı."]);
  const b = jKur(); b.f.kotaCiz({ ...Q.demo, trial_ended: true }, b.kota()); assert.equal(b.kota().textContent, "Deneme bitti");
  // yenilenme günü abonelik döneminden ayrı satır: kota bölümünde "Sonraki yenileme" yazılmaz (o JA dökümünde)
  assert.ok(!yorumsuz(dilim(PLAN_KOD, "function kotaCiz(r,k){", "\n}\n")).includes("Sonraki yenileme"));
});

test("1c/2) planSatir: abonelik yokken 'Plan {ad}' (demo/basic/enterprise; /auth/me planı önce), demo'da deneme bitişi; abonelikte gizli", () => {
  const d = jKur({ u: { plan: "demo", trial_ends_at: "2027-01-07T09:00:00.000Z", trial_ended: false } });
  d.f.planSatir(Q.demo);
  assert.equal(d.byId["ay-plan"].hidden, false); assert.equal(d.byId["ay-plan-ad"].textContent, "Demo");
  assert.equal(d.byId["ay-plan-not"].hidden, false); assert.equal(d.byId["ay-plan-not"].textContent, "Deneme 7 Ocak 2027 tarihinde biter.");
  const de = jKur({ dil: "en", u: { plan: "demo", trial_ends_at: "2027-01-07T22:30:00.000Z" } });
  de.f.planSatir(Q.demo);
  assert.equal(de.byId["ay-plan-not"].textContent, "The trial ends on 8 January 2027.", "İstanbul saatiyle gün (UTC 22:30 → 8 Ocak)");
  for (const [pl, ad] of [["basic", "Basic"], ["pro", "Pro"], ["enterprise", "Enterprise"]]) {
    const k = jKur({ u: { plan: pl } }); k.f.planSatir(Q.pro);
    assert.equal(k.byId["ay-plan-ad"].textContent, ad); assert.equal(k.byId["ay-plan"].hidden, false); assert.equal(k.byId["ay-plan-not"].hidden, true, pl);
  }
  // kullanıcı yokken (modül yüklenemedi) hak yanıtındaki plan
  const r = jKur(); r.f.planSatir(Q.ent); assert.equal(r.byId["ay-plan-ad"].textContent, "Enterprise");
  // deneme bittiyse bitiş satırı yok (geçmiş tarih "biter" demez)
  const b = jKur({ u: { plan: "demo", trial_ends_at: "2026-12-20T09:00:00.000Z", trial_ended: true } }); b.f.planSatir(Q.demo);
  assert.equal(b.byId["ay-plan-not"].hidden, true); assert.equal(b.byId["ay-plan-ad"].textContent, "Demo");
  // geçerli abonelik dökümü görünürken plan satırı ikinci kez çıkmaz
  const a = jKur({ u: { plan: "pro" }, abone: true }); a.f.planSatir(Q.pro);
  assert.equal(a.byId["ay-plan"].hidden, true); assert.equal(a.byId["ay-plan-not"].hidden, true);
  // bulgu 1: abonelik bitti (döküm "Sona erdi"), yönetimden Basic verildi → şu anki plan satırda (menü ve hapla aynı kelime)
  const bt = jKur({ u: { plan: "basic" }, abone: true, gecerli: false }); bt.f.planSatir(Q.pro);
  assert.equal(bt.byId["ay-plan"].hidden, false); assert.equal(bt.byId["ay-plan-ad"].textContent, "Basic");
});

test("5a) tek yükleme: hak yanıtı ve abonelik özeti ikisi gelmeden çizim yok; gelince #ay-kota yeni düğüm, data-ay-bekle kalkar, bir kez çizilir", () => {
  for (const sira of [["kota", "ust"], ["ust", "kota"]]) {
    const k = jKur({ u: { plan: "pro" } }), eski = k.kota();
    for (const x of sira) { assert.equal(k.sec.hasAttribute("data-ay-bekle"), true, sira + ": " + x + " öncesi"); if (x === "kota") k.f.AY(Q.pro); else k.f.ayUstHazir(); }
    assert.equal(k.sec.hasAttribute("data-ay-bekle"), false, String(sira));
    const yeni = k.kota();
    assert.notEqual(yeni, eski, "iskelet düğümü yerinde kaymaz, yenisiyle değişir");
    assert.equal(eski.parentNode, null);
    assert.equal(yeni.id, "ay-kota"); assert.equal(yeni.className, "ay-kota"); assert.equal(yeni.hasAttribute("aria-busy"), false);
    assert.equal(k.satirlar().length, 3);
    k.f.ayUstHazir(); assert.equal(k.kota(), yeni, "ikinci çağrı yeniden çizmez");
  }
});

test("5b) 12 sn yedek: hak yanıtı gelmezse bölüm açılır, iskelet yerine var olan hata cümlesi + plan adı, birincil yeniden seçilir; yanıt sonra gelince çizilir", () => {
  // hak yanıtı da abonelik özeti de gelmedi (hesap-ayar.js isteği asılı + hak-cip.js yok)
  const k = jKur({ u: { plan: "pro" } }), eski = k.kota();
  k.f.ayZamanAsimi();
  assert.equal(k.sec.hasAttribute("data-ay-bekle"), false, "bölüm açık (abonelik ve iptal erişilir)");
  assert.notEqual(k.kota(), eski); assert.equal(k.kota().hasAttribute("aria-busy"), false, "takılı iskelet yok");
  assert.deepEqual(k.notlar(), ["ince: Hak bilgisi şu an alınamadı."]);
  assert.equal(k.byId["ay-plan"].hidden, false); assert.equal(k.byId["ay-plan-ad"].textContent, "Pro");
  assert.deepEqual(k.birincil, [false], "data-ay-bekle kalktıktan sonra smcBirincil bir kez");
  k.f.AY(Q.pro); assert.equal(k.satirlar().length, 3, "yanıt sonradan gelince yine çizilir");
  // hak yanıtı geldi ama abonelik özeti gelmedi (modül asılı): süre dolunca hak çizilir
  const m = jKur({ u: { plan: "pro" } }); m.f.AY(Q.pro);
  assert.equal(m.sec.hasAttribute("data-ay-bekle"), true, "özet beklenir");
  m.f.ayZamanAsimi();
  assert.equal(m.sec.hasAttribute("data-ay-bekle"), false); assert.equal(m.satirlar().length, 3); assert.deepEqual(m.birincil, [false]);
  // ikisi de zamanında geldiyse süre dolunca hiçbir şey değişmez
  const n = jKur({ u: { plan: "pro" } }); n.f.AY(Q.pro); n.f.ayUstHazir(); const y = n.kota();
  assert.deepEqual(n.birincil, [false], "normal yolda da açılınca birincil seçilir");
  n.f.ayZamanAsimi(); assert.equal(n.kota(), y); assert.deepEqual(n.birincil, [false]);
  // süre modül hazır olmayı beklemez: ayarSekmeKur'da kotaAl ile birlikte kurulur; ayUstHazir süre kurmaz
  assert.ok(!dilim(PLAN_KOD, "function ayUstHazir(){", "}").includes("setTimeout"));
});

test("5c) bağlantılar: modül hazır (MOD_HAZIR), ayarDogrula ve modül yüklenemedi dalı ayUstHazir çağırır; ayarSekmeKur kotaAl ile AY_K kurar", () => {
  assert.ok(J.includes("'hesap-ayar.js':function(m){if(KULLANICI){m.dogrulaDurum();dogrulaOdak();ayUstHazir()}}};")); /* kaux7: dogrulaOdak araya girdi */
  assert.ok(J.includes("m.dogrulaDurum();\n  if(kOdak&&k.hidden){var y=$('#eposta-degis-ac');if(y)y.focus()}dogrulaOdak();ayUstHazir()}}")); /* kaux7 inceleme #1 */
  assert.ok(J.includes("else if(ad==='hesap-ayar.js'){modHata(ad,$('.ayar .ekran-bas')||$('#icerik'));ayUstHazir()}"));
  const a = dilim(J, "function ayarSekmeKur(){", "\n}\n");
  assert.ok(a.includes("if(!$('#ay-kota'))return;\n  kotaAl(function(r){AY_K={r:r};ayPlanCiz()});setTimeout(ayZamanAsimi,12000);"));
  assert.ok(!/kotaCiz\(r,ak\)/.test(a));
});

/* ================= hap = sekme ================= */
function hapYaz(r, dil = "tr") {
  class E {
    constructor(tag, id) { this.tagName = tag; this.id = id || ""; this.attrs = {}; this.children = []; this._t = ""; this.className = ""; }
    set textContent(v) { this._t = String(v); this.children = []; } get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
    appendChild(c) { this.children.push(c); return c; } setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener() {}
  }
  const byId = { hak: new E("button", "hak"), "hak-yazi": new E("span", "hak-yazi"), "hak-balon": new E("span", "hak-balon") };
  const doc = { documentElement: { lang: dil }, getElementById: (i) => byId[i] || null, querySelector: (s) => (/studyo-kabuk/.test(s) ? {} : null), querySelectorAll: () => [],
    createElement: (t) => new E(t), createTextNode: (x) => ({ textContent: x }), addEventListener() {} };
  const ctx = { window: {}, document: doc, location: { hostname: "app.socialmediacorner.co", hash: "" }, Date, Intl, Math, isFinite };
  vm.runInNewContext(HC, ctx);
  const st = { left: r.left, cap: r.cap, plan: r.plan, ay: r.month, tur: "linkedin_blog", dSon: r.trial_ends_at || "", reset: "" };
  ctx.window.smcHak.yaz(st);
  return byId["hak-yazi"]._t;
}
test("4d) hap ve Plan sekmesi aynı sayıyı/kelimeyi yazar: demo 3/4, Pro 56/60, enterprise 'Sınırsız' (TR + EN)", () => {
  for (const dil of ["tr", "en"]) {
    const M = { demo: dil === "tr" ? ["Deneme: 3/4 kaldı", "3/4"] : ["Trial: 3/4 left", "3/4"], pro: dil === "tr" ? ["Bu ay 56/60 kaldı", "56/60"] : ["56/60 left this month", "56/60"], ent: dil === "tr" ? ["Sınırsız", "Sınırsız"] : ["Unlimited", "Unlimited"] };
    for (const [ad, [hap, deger]] of Object.entries(M)) {
      assert.equal(hapYaz(Q[ad], dil), hap, dil + " " + ad);
      const k = jKur({ dil }); k.f.kotaCiz(Q[ad], k.kota());
      const lb = k.kota().children.find((c) => c.tagName === "ul").children[0].children[0].children[1].textContent;
      assert.ok(lb.startsWith(deger), `${dil} ${ad}: sekme "${lb}" hap "${hap}"`);
      assert.ok(hap.includes(deger));
    }
  }
});

/* ================= hesap-ayar.js ================= */
function jaKur(abonelik, planAd = "Basic", not = "") {
  class E {
    constructor(tag, id) { this.tagName = tag; this.id = id || ""; this.attrs = {}; this.children = []; this.hidden = false; this._t = ""; this.ev = {}; this.className = ""; this.parentNode = null; }
    set textContent(v) { this._t = String(v); this.children = []; } get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; } setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; } addEventListener(t, f) { (this.ev[t] = this.ev[t] || []).push(f); } closest() { return null; } focus() {}
  }
  const byId = {};
  for (const id of ["ay-abone", "ab-plan", "ab-donem", "ab-durum", "ab-tarih-ad", "ab-tarih", "ab-iptal-sira", "ab-onay", "ab-onay-metin", "ab-sonuc", "ay-viral-ek", "ay-plan", "ay-plan-ad", "ay-plan-not"]) byId[id] = new E("div", id);
  new E("div").appendChild(byId["ab-tarih"]);
  for (const id of ["ay-abone", "ab-iptal-sira", "ab-onay", "ay-viral-ek"]) byId[id].hidden = true;
  byId["ay-plan"].hidden = false; byId["ay-plan-not"].hidden = false; // J önce çizdi (zaman aşımı yolu)
  byId["ay-plan-ad"].textContent = planAd; byId["ay-plan-not"].textContent = not;
  const U = { email: "a@b.co", ...(abonelik && { abonelik }) };
  const C = { $: (s) => (s[0] === "#" ? byId[s.slice(1)] || null : null), $$: () => [], el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; },
    t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m)) : s), dil: "tr", ORNEK: false, perf() {}, hataYaz() {}, epostaBak() {}, ilkHata() {}, bildir() {},
    bosMu: () => false, mesgul: () => () => {}, zaman: setTimeout, notBirak() {}, gitYol() {}, yol: (x) => x, tokenSil() {}, dlgAc() {}, yerelTemizle() {}, depo() {},
    istek: () => Promise.resolve({ _s: 0 }), genelHata() {}, oturumBitti() {}, koru: (k, f) => f(), kullanici: () => U, indirKur() {}, en() {} };
  const ctx = { window: {}, document: { activeElement: null }, Intl, Date, location: { search: "", pathname: "/hesap/ayarlar", hash: "" }, history: { replaceState() {} } };
  vm.runInNewContext(JA, ctx);
  ctx.window.ckModul["hesap-ayar"].kur(C).dogrulaDurum();
  return byId;
}
test("1d) hesap-ayar.js aboneCiz: geçerli abonelikte #ay-plan ve #ay-plan-not gizlenir; bitmiş abonelikte şu anki plan kalır; yokken dokunulmaz", () => {
  const a = jaKur({ plan: "pro", donem: "aylik", para: "try", durum: "aktif", donem_bitis: "2099-01-20 10:00:00" });
  assert.equal(a["ay-abone"].hidden, false); assert.equal(a["ay-plan"].hidden, true); assert.equal(a["ay-plan-not"].hidden, true);
  assert.equal(a["ay-abone"].hasAttribute("data-ab-gecerli"), true);
  assert.equal(a["ab-plan"].textContent, "Pro"); assert.equal(a["ab-tarih-ad"].textContent, "Sonraki yenileme");
  // ödeme alınamadı ve iptal edildi ama dönem sürüyor: abonelik hâlâ geçerli, satır gizli
  for (const durum of ["odenmedi", "iptal"]) {
    const g = jaKur({ plan: "pro", donem: "aylik", para: "try", durum, donem_bitis: "2099-01-20 10:00:00" });
    assert.equal(g["ay-plan"].hidden, true, durum); assert.equal(g["ay-abone"].hasAttribute("data-ab-gecerli"), true, durum);
  }
  // bulgu 1: abonelik bitti + yönetimden Basic → döküm "Sona erdi", şu anki plan J satırında (menü ve hapla aynı)
  const b = jaKur({ plan: "pro", donem: "aylik", para: "try", durum: "bitti", donem_bitis: "2026-11-20 10:00:00" });
  assert.equal(b["ay-abone"].hidden, false); assert.equal(b["ay-abone"].hasAttribute("data-ab-gecerli"), false);
  assert.equal(b["ay-plan"].hidden, false); assert.equal(b["ay-plan-ad"].textContent, "Basic"); assert.equal(b["ay-plan-not"].hidden, true, "boş not gizli");
  assert.equal(b["ab-durum"].textContent, "Sona erdi"); assert.equal(b["ab-tarih-ad"].textContent, "Bitiş tarihi");
  // iptal edilmiş ve dönemi geçmiş: geçerli değil, şu anki plan (deneme notu dahil) görünür
  const ip = jaKur({ plan: "pro", donem: "aylik", para: "try", durum: "iptal", donem_bitis: "2026-11-20 10:00:00" }, "Demo", "Deneme 7 Ocak 2027 tarihinde biter.");
  assert.equal(ip["ay-plan"].hidden, false); assert.equal(ip["ay-plan-not"].hidden, false);
  // J henüz çizmediyse (ad boş) boş satır açılmaz; J planSatir sonra data-ab-gecerli'ye bakar
  const bos = jaKur({ plan: "pro", donem: "aylik", para: "try", durum: "bitti", donem_bitis: "2026-11-20 10:00:00" }, "");
  assert.equal(bos["ay-plan"].hidden, true); assert.equal(bos["ay-plan-not"].hidden, true);
  const y = jaKur(null);
  assert.equal(y["ay-abone"].hidden, true); assert.equal(y["ay-plan"].hidden, false, "abonelik yokken J'nin satırı kalır");
  // iptal akışı ve ödeme dönüşü dizeleri yerinde (bu faz dokunmaz)
  for (const s of ["'Emin misin? Planın {t} tarihine kadar sürer.'", "'Aboneliğin iptal edildi. Planın {t} tarihine kadar açık; sonra yenilenmez.'", "'Ödemen alındı, planın açıldı.'", "abOnay(acik);if(acik)ev.focus()"]) assert.ok(JA.includes(s), s);
});

/* ================= CSS ================= */
test("6/5) CSS: 88 px döküm sütunu kalktı (561–768 px 112 px); bekleme kuralı; sönük not satırları --ck-mute + t-13; ham renk/px yok", () => {
  assert.ok(!SH.includes("grid-template-columns:var(--s-px88) minmax(0,1fr)"));
  assert.ok(SH.includes('body[data-sayfa="ayarlar"] .st-icerik .dokum>div{display:grid;grid-template-columns:var(--dokum-sutun) minmax(0,1fr);'));
  const b = SH.slice(SH.indexOf("/* ===== hsux11"));
  assert.ok(b.includes('body[data-sayfa="ayarlar"] .st-icerik [data-ay-bekle]>:not(h2):not(.ay-kota){display:none}'));
  // bulgu 4: deneme bitişi .sheet>p (--ink2) kuralından daha özgül; iki not satırı aynı --ck-mute
  assert.ok(b.includes('body[data-sayfa="ayarlar"] .st-icerik .kol.ayar .ck-sekme-panel>.sheet>.ay-plan-not,\nbody[data-sayfa="ayarlar"] .st-icerik .ay-kota-not{margin:0;color:var(--ck-mute);font:var(--t-13)}'));
  assert.ok(SH.includes('body[data-sayfa="ayarlar"] .st-icerik .kol.ayar .ck-sekme-panel>.sheet>p{'), "ezilen kural (605) yerinde");
  const k = yorumsuz(b);
  for (const s of k.split("\n").map((x) => x.trim()).filter((x) => x.startsWith("body"))) assert.match(s, /^body\[data-sayfa="ayarlar"\]/, s);
  assert.ok(!/#[0-9a-f]{3,6}\b|\d+px|!important/.test(k));
  // ≤560 px etiket üstte kuralı (hsux7) yerinde
  assert.ok(SH.includes('@media (max-width:560px){\n  body[data-sayfa="ayarlar"] .st-icerik .dokum>div{grid-template-columns:minmax(0,1fr);gap:var(--s1)}\n}'));
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33), smc-hesap.css f72 (12) TR + EN; eski f96–f97 / f69–f70 hiçbir HTML'de yok; MV hesap-ayar f14; V tablolarında f103 başta", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, sh: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.sh += (h.match(/<link rel="stylesheet" href="\/assets\/smc-hesap\.css\?v=f75">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f9[67]"|smc-hesap\.css\?v=f(69|70)"/.test(h), p);
  }
  assert.deepEqual(say, { j: 35, sh: 12 });
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
  for (const f of ["hak-yonetici-istemci.test.mjs", "smc-aivideo-ax19.test.mjs"])
    assert.ok(readFileSync(new URL("./" + f, import.meta.url), "utf8").includes('"smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f98", "f97", "f96", "f95",'), f);
});
