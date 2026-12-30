// node --test src/studyo-l12.test.mjs — 23.12 Stüdyo L12 [ortak] duvarlar: tek birincil ve tekrar yok (liux YOL §1 L12).
// A6-1 / B9-1: duvar görünürken #uret aria-disabled (nötr), duvarın eylemi ayrı düğme: giriş → "Ücretsiz kayıt ol" birincil + "Giriş yap"
// ikincil; plan/demo/deneme → "Planları karşılaştır" birincil; döküm hücresindeki bağlantılar kalktı. B9-2: plan duvarında "Yenilenme" somut
// tarih (hak-cip.js ayYenile), "Sınır" hücreleri kalktı, form altı satırı duvar görünürken gizli. A6-2: başlığı tekrarlayan ilk cümle yazılmaz
// (yeni vaat yok). A6-3: giriş/yakında simgesi nötr. #1033: yönetici hesabında duvar çıkmaz. L10 notu: çerez bandı kapanınca sabitGozle
// yeniden ölçer. Kabuk fonksiyonları kaynaktan kesilip küçük sahte DOM'da çalıştırılır.
// İnceleme düzeltmeleri: kilitli üret'e dokununca duvar başlığı (#1), hak geri gelince duvar kapanır (#2), ayrı zamanlayıcılar (#3),
// zorunlu renklerde kilitli üret GrayText (#4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const HAK = oku("assets/hak-cip.js");

/* ---- kaynaktan kesme: sütun 0'daki "function ad(" ya da "var ..." bildiriminden sonraki sütun 0 bildirimine kadar ---- */
function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- küçük sahte DOM ---- */
function oge(tag, id) {
  const o = {
    tagName: (tag || "div").toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, href: "",
    classList: {
      _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); },
      toggle(c, on) { if (on ?? !this._s.has(c)) this._s.add(c); else this._s.delete(c); },
    },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, hasAttribute(k) { return k in this.attrs; },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); },
    set textContent(v) { this._t = String(v); this.children = []; },
  };
  return o;
}
/* duvar yüzeyi: simge, başlık, metin, döküm, taslak notu (sayfalardaki #d-duvar ile aynı sıra) */
function sahne({ en = false, yol = "/", hak = null } = {}) {
  const duvar = oge("div", "d-duvar"), simge = oge("span"), baslik = oge("h2", "duvar-baslik"), metin = oge("p", "duvar-metin"),
    dokum = oge("dl", "duvar-dokum"), taslak = oge("p", "duvar-taslak"), uret = oge("button", "uret");
  simge.className = "st-simge";
  [simge, baslik, metin, dokum, taslak].forEach((x) => duvar.appendChild(x));
  const idler = () => { const m = {}; const gez = (x) => { if (x.id) m[x.id] = x; x.children.forEach(gez); }; gez(duvar); m.uret = uret; return m; };
  const $ = (s) => (s === "#d-duvar .st-simge" ? simge : idler()[s.replace(/^#/, "")] || null);
  const document = { createElement: (t) => oge(t) };
  const D = { view: "bos", scope: "", kartVar: false, mesgul: false, left: 5, dSon: "" };
  const ctx = {
    d: document, document, EN: en, D, uretB: uret, location: { pathname: yol }, window: { smcHak: hak }, Date, Math, Intl, isFinite,
    T: (tr, e) => (en ? e : tr), $, el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    koruK: (k, f) => f(), goster: (v) => { D.view = v; }, durum() {}, durdur() {}, uretMesgul() {},
  };
  const kod = [kes(KABUK, "var YEN="), kes(KABUK, "var DUVAR="), kes(KABUK, "var DONUS_RE="), kes(KABUK, "function hesapYol("), kes(KABUK, "function tarihMetin("),
    kes(KABUK, "function yenMetin("), kes(KABUK, "function ayYenMetin("), kes(KABUK, "function duvarHucre("), kes(KABUK, "function duvarEylem("),
    kes(KABUK, "function duvarHazirla("), kes(KABUK, "function duvarGoster(")].join("\n");
  vm.runInNewContext(kod + "\nthis.DUVAR=DUVAR;this.duvarGoster=duvarGoster;this.duvarHazirla=duvarHazirla;", ctx);
  const eylemler = () => { const s = idler()["duvar-eylem"]; return s && !s.hidden ? s.children.map((a) => ({ metin: a.textContent, href: a.href, sinif: a.className, birincil: a.hasAttribute("data-birincil") })) : []; };
  const hucreler = () => (dokum.hidden ? [] : dokum.children.map((w) => w.children.map((c) => c.textContent)));
  return { ctx, D, duvar, simge, metin, dokum, uret, eylemler, hucreler, idler };
}
const AY_YENI = "2026-12-31T22:00:00.000Z"; // 1 Ocak 2027 01:00 İstanbul (hak-cip.js ayYenile biçimi)

test("A6-1: giriş duvarı — 'Ücretsiz kayıt ol' birincil (btn-ana + data-birincil), 'Giriş yap' ikincil (btn-cizgi), ?r= dönüşü; döküm boş; üret kilitli", () => {
  const s = sahne({ yol: "/" });
  s.ctx.duvarGoster("giris", false);
  assert.deepEqual(s.eylemler(), [
    { metin: "Ücretsiz kayıt ol", href: "/hesap/kayit?r=%2F", sinif: "btn btn-ana", birincil: true },
    { metin: "Giriş yap", href: "/hesap/giris?r=%2F", sinif: "btn btn-cizgi", birincil: false },
  ]);
  assert.equal(s.dokum.hidden, true, "döküm hücresi bağlantıları kalktı");
  assert.equal(s.uret.getAttribute("aria-disabled"), "true");
  assert.equal(s.D.duvarKilit, true);
  // eylem satırı dökümün hemen ardında
  assert.equal(s.dokum.nextSibling, s.idler()["duvar-eylem"]);
  const en = sahne({ en: true, yol: "/en/blog" });
  en.ctx.duvarGoster("giris", false);
  assert.deepEqual(en.eylemler().map((x) => [x.metin, x.href, x.birincil]), [["Sign up free", "/en/hesap/register?r=%2Fen%2Fblog", true], ["Sign in", "/en/hesap/login?r=%2Fen%2Fblog", false]]);
});

test("A6-2: başlığı tekrarlayan ilk cümle yazılmaz (giriş, çok yakında, kapasite, genel); yeni vaat eklenmez, öteki duvarlarda metin aynen", () => {
  const s = sahne();
  const D = s.ctx.DUVAR;
  for (const sc of ["giris", "yakinda", "kapasite", "global"]) {
    s.ctx.duvarGoster(sc, false);
    assert.equal(s.metin.textContent, D[sc].m, sc);
    assert.ok(!s.metin.textContent.includes(D[sc].b), sc + ": tekrar cümlesi yok");
  }
  for (const sc of ["plan", "user", "deneme", "demo"]) {
    s.ctx.duvarGoster(sc, false);
    assert.equal(s.metin.textContent, D[sc].b + " " + D[sc].m, sc);
  }
  // giriş gövdesi yalnız mevcut deneme cümlesi (vaat metni değişmedi, yeni cümle yok)
  assert.equal(D.giris.m, "Kayıtla 14 gün ücretsiz deneme başlar: 4 LinkedIn ve blog taslağı, 1 video ve görsel taslağı, 1 marka sesi. Girişten sonra bu sayfaya dönersin.");
  assert.equal(D.yakinda.m, "Araç henüz açılmadı. Açılınca haber verelim mi?");
});

test("A6-3: giriş ve çok yakında simgesi nötr; hak/kapasite/deneme duvarlarında uyarı tonu kalır", () => {
  const s = sahne();
  for (const [sc, uyari] of [["giris", false], ["yakinda", false], ["plan", true], ["demo", true], ["deneme", true], ["user", true], ["global", true], ["kapasite", true]]) {
    s.ctx.duvarGoster(sc, false);
    assert.equal(s.simge.classList.contains("st-simge-uyari"), uyari, sc);
  }
});

test("B9-1 + B9-2: plan duvarı — tek 'Yenilenme' hücresi somut tarih (smcHak.ayYenile), 'Sınır' yok, 'Planları karşılaştır' ayrı birincil düğme", () => {
  const s = sahne({ hak: { ayYenile: () => AY_YENI } });
  s.ctx.duvarGoster("plan", false);
  assert.deepEqual(s.hucreler(), [["Yenilenme", "1 Ocak 2027"]]);
  assert.deepEqual(s.eylemler(), [{ metin: "Planları karşılaştır", href: "/fiyatlar", sinif: "btn btn-ana", birincil: true }]);
  assert.equal(s.uret.getAttribute("aria-disabled"), "true");
  const en = sahne({ en: true, hak: { ayYenile: () => AY_YENI } });
  en.ctx.duvarGoster("plan", false);
  assert.deepEqual(en.hucreler(), [["Renews", "1 January 2027"]]);
  assert.deepEqual(en.eylemler().map((x) => [x.metin, x.href, x.birincil]), [["Compare plans", "/en/pricing", true]]);
  // hak-cip yüklenmemişse eski genel ifade
  const y = sahne();
  y.ctx.duvarGoster("plan", false);
  assert.deepEqual(y.hucreler(), [["Yenilenme", "ayın ilk günü"]]);
});

test("B9-1: deneme ve demo duvarı — 'Planları karşılaştır' birincil, döküm yalnız deneme bilgisi; teklif bölümü HTML'de ikincil kalır", () => {
  const s = sahne();
  s.D.dSon = "2026-12-21T10:00:00.000Z";
  s.ctx.duvarGoster("deneme", false);
  assert.deepEqual(s.hucreler(), [["Deneme", "21 Aralık 2026 tarihinde bitti"]]);
  assert.deepEqual(s.eylemler().map((x) => [x.metin, x.birincil]), [["Planları karşılaştır", true]]);
  s.D.dSon = "2026-12-28T10:00:00.000Z";
  s.ctx.duvarGoster("demo", false);
  assert.deepEqual(s.hucreler(), [["Deneme", "4 LinkedIn+blog, 1 video+görsel"], ["Deneme bitişi", "28 Aralık 2026"]]);
  assert.deepEqual(s.eylemler().map((x) => [x.metin, x.birincil]), [["Planları karşılaştır", true]]);
  // "Teklif al" (data-teklif) her Stüdyo sayfasında btn-cizgi: duvarın eylemi varken amber almaz. gkux6: Görsel'de kabuk yalnız kapasite
  // duvarında data-birincil-yedek verir (panel.js sırasında [data-birincil]'den sonra); HTML'de işaret yok
  for (const f of ["index.html", "en/index.html", "blog.html", "gorsel.html", "video.html", "instagram-aciklama-uretici.html", "reels-kanca-uretici.html"])
    assert.match(oku(f), /<button type="button" class="btn btn-cizgi" data-teklif="limit">/, f);
});

test("B9-2: 'Sınır' hücresi hiçbir duvarda yok; günlük duvarlarda Yenilenme + Senden istenen kalır; eylemsiz duvarda satır gizli", () => {
  const s = sahne();
  for (const v of Object.values(s.ctx.DUVAR)) for (const x of v.d) assert.ok(!/^(Sınır|Limit)$/.test(x[0]), x[0]);
  for (const sc of ["user", "global"]) {
    s.ctx.duvarGoster(sc, false);
    assert.deepEqual(s.hucreler().map((x) => x[0]), ["Yenilenme", "Senden istenen"], sc);
    assert.deepEqual(s.eylemler(), [], sc);
  }
  s.ctx.duvarGoster("yakinda", false);
  assert.deepEqual(s.eylemler(), []);
  assert.equal(s.dokum.hidden, true);
});

test("DUVAR başlıkları ve fiyat/plan metinleri değişmedi (TR + EN)", () => {
  const s = sahne(), e = sahne({ en: true });
  const H = (D) => Object.fromEntries(Object.entries(D).map(([k, v]) => [k, v.h]));
  assert.deepEqual(H(s.ctx.DUVAR), { global: "Bugünkü kapasite doldu", kapasite: "Kapasite doldu", plan: "Bu ayki hakkın doldu", user: "Bugünlük bu kadar", yakinda: "Çok yakında",
    giris: "Üretmek için giriş yap", deneme: "Deneme bitti — plan için iletişime geç", demo: "Deneme hakkın doldu" });
  assert.deepEqual(H(e.ctx.DUVAR), { global: "Today’s capacity is full", kapasite: "Capacity is full", plan: "This month’s allowance is used up", user: "That’s it for today", yakinda: "Coming soon",
    giris: "Sign in to generate", deneme: "Your trial has ended — contact us for a plan", demo: "Your trial allowance is used up" });
  assert.doesNotMatch(KABUK, /'Planları gör'/, "fiyatsız 'Planları gör' kabukta yok (studyo-fiyat-uyum)");
});

test("üret kilidi: duvardan çıkınca goster() geri açar; çok yakında ve kapasite kilidi kalır; meşgulken dokunmaz; quotaSor duvar görünürken açmaz", () => {
  const g = kes(KABUK, "function goster(");
  // L13 A2-1: plan bilgisi alınamadıysa (D.hakHata) kilit duvardan çıkınca da kalır (studyo-l13.test.mjs)
  assert.ok(g.includes("if(v!=='duvar'&&D.duvarKilit){D.duvarKilit=false;if(uretB&&!D.mesgul&&!D.hakHata&&!/^(yakinda|kapasite)$/.test(D.scope))uretB.removeAttribute('aria-disabled')}"));
  assert.ok(g.includes("uretEsitle();hakYaz();kipYaz();"), "görünüm değişince describedby eşitlenir");
  // davranış: goster'ın kilit satırı sahte ortamda
  const satir = g.split("\n").find((x) => x.includes("D.duvarKilit"));
  const kos = (scope, mesgul) => {
    const u = oge("button", "uret"); u.setAttribute("aria-disabled", "true");
    const D = { duvarKilit: true, scope, mesgul };
    vm.runInNewContext("var v='bos';" + satir, { D, uretB: u });
    return [u.getAttribute("aria-disabled"), D.duvarKilit];
  };
  assert.deepEqual(kos("plan", false), [null, false]);
  assert.deepEqual(kos("giris", false), [null, false]);
  assert.deepEqual(kos("yakinda", false), ["true", false]);
  assert.deepEqual(kos("kapasite", false), ["true", false]);
  assert.deepEqual(kos("plan", true), ["true", false]);
  {
    const u = oge("button", "uret"); u.setAttribute("aria-disabled", "true");
    vm.runInNewContext("var v='bos';" + satir, { D: { duvarKilit: true, scope: "plan", mesgul: false, hakHata: "genel" }, uretB: u });
    assert.equal(u.getAttribute("aria-disabled"), "true", "L13: kota hatasında kilit kalır");
  }
  const q = kes(KABUK, "function quotaSor(");
  assert.ok(q.includes("if(uretB&&D.scope!=='kapasite'&&D.view!=='duvar'&&!D.mesgul)uretB.removeAttribute('aria-disabled');"));
  assert.ok(q.indexOf("goster(D.kartVar?'sonuc':'bos',false)") < q.indexOf("uretB.removeAttribute('aria-disabled')"), "çok yakından çıkış önce, kilit açma sonra");
  // duvarGoster yalnız duvarHazirla üzerinden kilitler (eski yakinda/kapasite özel satırı kalktı)
  assert.equal(kes(KABUK, "function duvarGoster(").trim(), "function duvarGoster(sc,odak){durdur();uretMesgul(false);duvarHazirla(sc);goster('duvar',odak);durum(DUVAR[sc]?DUVAR[sc].h:'')}");
});

test("üret açıklaması: kilitliyken duvar görünürse #duvar-baslik, değilse #st-form-alt; öteki describedby kimlikleri korunur", () => {
  const f = kes(KABUK, "function uretAciklama(");
  const b = oge("button", "uret"); b.setAttribute("aria-describedby", "konu-not st-form-alt");
  const D = { view: "duvar" };
  const ctx = { D, $: (s) => (s === "#duvar-baslik" ? {} : null), window: {}, uretEsitle: null };
  vm.runInNewContext(f + "\nuretAciklama(b);this.es=uretEsitle;", Object.assign(ctx, { b }));
  b.setAttribute("aria-disabled", "true"); ctx.es();
  assert.equal(b.getAttribute("aria-describedby"), "konu-not duvar-baslik");
  D.view = "bos"; ctx.es();
  assert.equal(b.getAttribute("aria-describedby"), "konu-not st-form-alt");
  b.removeAttribute("aria-disabled"); ctx.es();
  assert.equal(b.getAttribute("aria-describedby"), "konu-not");
});

/* ---- hak-cip.js: form altı duvar görünürken gizli + ayYenile okuma API'si ---- */
function hakCip(lang) {
  const ogeler = { "hak-k": oge("div", "hak-k"), hak: oge("button", "hak"), "hak-yazi": oge("span", "hak-yazi"), "hak-balon": oge("div", "hak-balon"), "st-form-alt": oge("p", "st-form-alt") };
  ogeler["hak-k"].contains = (x) => x === ogeler["hak-k"];
  ogeler["st-form-alt"].contains = () => false; ogeler["st-form-alt"].isConnected = true;
  const document = {
    documentElement: { lang }, body: {}, activeElement: null, getElementById: (id) => ogeler[id] || null,
    querySelector: (s) => (s.includes("studyo-kabuk.js") ? {} : null), querySelectorAll: () => [],
    createElement: (t) => oge(t), createTextNode: (data) => ({ nodeType: 3, data, get textContent() { return data; } }), addEventListener() {}, dispatchEvent() {},
  };
  ogeler.hak.addEventListener = () => {}; ogeler["hak-k"].addEventListener = () => {};
  const window = { document, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } } };
  const ctx = { window, document, location: { hostname: "app.socialmediacorner.co", hash: "" }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: () => null }, setTimeout, Date, Math, JSON, CustomEvent: window.CustomEvent, Intl };
  vm.runInNewContext(HAK, ctx);
  return { H: window.smcHak, o: ogeler };
}
const AYP = { linkedin_blog: { used: 60, limit: 60 }, video_gorsel: { used: 3, limit: 30 } };

test("B9-2 hak-cip.js: duvar görünürken (sc dolu) form altı satırı gizli; duvar yokken bitti satırı tarih + Planları gör ile kalır", () => {
  const { H, o } = hakCip("tr");
  const fa = o["st-form-alt"];
  for (const sc of ["plan", "demo", "deneme", "user", "global", "yakinda", "kapasite", "giris"]) {
    H.yaz({ sc, left: 0, cap: 60, plan: sc === "demo" ? "demo" : "pro", ay: AYP, tur: "linkedin_blog" });
    assert.equal(fa.hidden, true, sc);
    assert.equal(fa.textContent, "", sc);
  }
  H.yaz({ sc: "", left: 0, cap: 60, plan: "pro", ay: AYP, tur: "linkedin_blog" });
  assert.equal(fa.hidden, false);
  assert.match(fa.textContent, /^Bu ay hakkınız bitti\. \d+ \S+ \d{4} tarihinde yenilenir\. Planları gör$/);
  H.yaz({ sc: "", left: 0, plan: "demo", dBitti: true, ay: AYP, tur: "linkedin_blog" });
  assert.equal(fa.textContent, "14 günlük ücretsiz denemen sona erdi. Planları gör", "duvar dışı deneme satırı aynen");
});

test("hak-cip.js smcHak.ayYenile: sonraki ayın ilki (İstanbul) — form altı ile duvar hücresi aynı tarihi yazar", () => {
  const { H } = hakCip("tr");
  assert.equal(typeof H.ayYenile, "function");
  const t = new Date(H.ayYenile());
  const ist = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
  const n = new Date(Date.now() + 3 * 36e5), b = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1));
  assert.equal(ist, b.toISOString().slice(0, 10));
});

test("#1033 yönetici: hakAl sınırsız kalanı daraltmaz (duvar çıkmaz), hap 'Sınırsız · yönetici', form altı yönetici satırı; yönetici olmayan bitti → duvar", () => {
  const kod = [kes(KABUK, "var AY_TUR="), kes(KABUK, "function ayBilgi("), kes(KABUK, "function hakAl("), kes(KABUK, "function stokDenemeAl("), kes(KABUK, "function duvarSc(")].join("\n");
  const yap = () => { const ctx = { D: { left: null, cap: 3, hakScope: "user", hakBilinmez: true }, cfg: { yol: "/gen/linkedin" }, planlaGoster() {} /* L14 */ }; vm.runInNewContext(kod + "\nthis.hakAl=hakAl;this.duvarSc=duvarSc;", ctx); return ctx; };
  const y = yap();
  y.hakAl({ ok: true, plan: "pro", left: 1e6, cap: 1e6, scope: "plan", unlimited: true, yonetici: true, month: { linkedin_blog: { used: 75, limit: null, sinirsiz: true } } });
  assert.equal(y.D.yonetici, true);
  assert.equal(y.D.left, 1e6, "yönetici kalanı daraltılmaz");
  // quotaSor duvarı yalnız kalan ≤ 0 iken açar (kaux2: açılışta ve bfcache dönüşü tazelemesinde)
  assert.ok(kes(KABUK, "function quotaSor(").includes("if((ilk||donus&&D.view!=='duvar'&&!D.mesgul)&&D.left<=0&&D.view!=='sonuc'){duvarGoster(duvarSc(),false);return}"));
  assert.ok(!(y.D.left <= 0), "yönetici: duvar yok");
  const n = yap();
  n.hakAl({ ok: true, plan: "pro", left: 0, cap: 40, scope: "plan", month: { linkedin_blog: { used: 60, limit: 60 } } });
  assert.equal(n.D.left, 0);
  assert.equal(n.duvarSc(), "plan", "yönetici olmayan: yeni plan duvarı");
  // hak-cip: yönetici hapı ve form altı (duvar yok, sc boş)
  const { H, o } = hakCip("tr");
  H.yaz({ sc: "", left: 1e6, cap: 1e6, plan: "pro", yonetici: true, ay: { linkedin_blog: { used: 75, limit: null, sinirsiz: true } }, tur: "linkedin_blog" });
  assert.equal(o["hak-yazi"].textContent.split(" · LinkedIn")[0], "Sınırsız · yönetici");
  assert.equal(o["st-form-alt"].textContent, "Yönetici hesabı: sınırsız.");
  assert.equal(o["st-form-alt"].hidden, false);
});

test("L10 notu: sabitGozle çerez bandı açılıp kapanınca (kökte class/style) pay değiştiyse gözlemciyi yeniden kurar", () => {
  const f = kes(KABUK, "function sabitGozle(");
  assert.ok(f.includes("function altOlc(){var alt=0;l.forEach(function(g){var cs=getComputedStyle(g);if(cs.position==='sticky')alt=Math.max(alt,parseFloat(cs.bottom)||0)});return alt}"));
  assert.ok(f.includes("var alt=sonAlt=altOlc();"));
  assert.ok(f.includes("if(window.MutationObserver)new MutationObserver(function(){clearTimeout(bekleK);bekleK=setTimeout(function(){if(altOlc()!==sonAlt)kur()},150)})"));
  assert.ok(f.includes(".observe(root,{attributes:true,attributeFilter:['class','style']});"));
  assert.ok(f.includes("window.addEventListener('resize',function(){clearTimeout(bekleR);bekleR=setTimeout(kur,150)},{passive:true});"), "yeniden boyutlandırma yolu kalır");
  // inceleme #3: iki tetikleyici ayrı zamanlayıcı; kök değişikliği yeniden boyutlandırmanın koşulsuz kurulumunu iptal etmez
  assert.ok(!/clearTimeout\(bekle\)/.test(f));
});

/* ---- inceleme düzeltmeleri ---- */
test("inceleme #1: duvar görünürken kilitli üret'e dokunmak (kit tıklamayı durdursa da) duvar başlığına götürür; window yakalaması, yalnız duvarda", () => {
  const f = kes(KABUK, "function formKur(");
  const satir = f.split("\n").find((x) => x.includes("window.addEventListener('click'"));
  assert.ok(satir, "window yakalama dinleyicisi formKur'da");
  assert.ok(satir.trim().endsWith(",true);"), "yakalama aşaması (kit'in document dinleyicisinden önce)");
  assert.ok(f.includes("if(D.view==='duvar')goster('duvar',true);else if(D.hakHata)kotaOdak();return}uret()"), "requestSubmit yolu da goster ile (≤1023 kaydırır); L13 kota uyarısı");
  const kos = ({ view = "duvar", kilit = true, mesgul = false, hedef = "uret" } = {}) => {
    const uretB = oge("button", "uret"); if (kilit) uretB.setAttribute("aria-disabled", "true");
    const cagri = []; let dinle = null;
    // byux10 inceleme #1: duvarda form inert, tık #uret'e ulaşmaz; kilitli alana düşen tık (duvarTikMi) da duvar başlığına götürür
    const ctx = { D: { view, mesgul }, uretB, goster: (v, o) => cagri.push([v, o]), pasif: (b) => b.getAttribute("aria-disabled") === "true", duvarTikMi: (e) => !!e.kilitAlan,
      window: { addEventListener: (t, fn, yak) => { assert.equal(t, "click"); assert.equal(yak, true); dinle = fn; } } };
    vm.runInNewContext(satir, ctx);
    const ic = { closest: (s) => (s === "#uret" ? (hedef === "uret" ? uretB : null) : null) };
    dinle({ target: hedef === "uret" ? ic : { closest: () => null }, kilitAlan: hedef === "kilitAlan" });
    return cagri;
  };
  assert.deepEqual(kos(), [["duvar", true]], "kilitli üret + duvar → başlığa odak");
  assert.deepEqual(kos({ view: "bos" }), [], "duvar yokken (çok yakında/kapasite kilidi değil) dokunmaz");
  assert.deepEqual(kos({ kilit: false }), [], "açık düğmede normal gönderim");
  assert.deepEqual(kos({ mesgul: true }), [], "üretim sürerken dokunmaz");
  assert.deepEqual(kos({ hedef: "baska" }), [], "başka hedef");
  assert.deepEqual(kos({ hedef: "kilitAlan" }), [["duvar", true]], "byux10: inert forma düşen tık");
  assert.deepEqual(kos({ hedef: "kilitAlan", mesgul: true }), [], "byux10: üretim sürerken dokunmaz");
});

test("inceleme #2: hak duvarı görünürken /gen/quota hak geri verirse duvar kapanır (plan/user/global/demo); giriş, deneme, çok yakında, kapasite kalır", () => {
  const q = kes(KABUK, "function quotaSor(");
  const kos = (scope, left, kartVar = false) => {
    const cagri = [];
    const D = { view: "duvar", scope, left: 0, kartVar, mesgul: false };
    const ctx = { API: "x", D, d: { dispatchEvent() {} }, CustomEvent: class {}, uretB: oge("button", "uret"),
      hakSor: () => ({ then: (ok) => ok({ ok: true, left }) }), anonAl: () => "a", depo() {}, avBildir() {}, tsYukle() {}, hakTekrarDuyur() {}, hakYaz() {},
      hakAl: (r) => { D.left = r.left; }, kotaUyariYaz() {}, goster: (v, o) => { cagri.push([v, o]); D.view = v; }, duvarGoster: (sc) => cagri.push(["duvarGoster", sc]), duvarSc: () => scope, hakKapali() {} };
    vm.runInNewContext(q + "\nquotaSor(false);", ctx);
    return cagri;
  };
  for (const sc of ["plan", "user", "global", "demo"]) assert.deepEqual(kos(sc, 3), [["bos", false]], sc);
  assert.deepEqual(kos("plan", 3, true), [["sonuc", false]], "taslak varsa son taslağa döner");
  for (const sc of ["giris", "deneme", "yakinda", "kapasite"]) assert.deepEqual(kos(sc, 3), [], sc);
  assert.deepEqual(kos("plan", 0), [], "hak yoksa duvar kalır");
});

test("inceleme #4: zorunlu renklerde kilitli üret metni ve kenarı GrayText (studyo.css son forced-colors bloğu)", () => {
  const css = oku("assets/studyo.css");
  const son = css.lastIndexOf("@media (forced-colors:active){");
  assert.ok(son > 0);
  assert.ok(css.slice(son).includes('.st-uret:disabled,.st-uret[aria-disabled="true"]:not([aria-busy="true"]){color:GrayText;border-color:GrayText}'));
});

test("?v: studyo-kabuk.js f46 ve hak-cip.js f25 her HTML'de (TR + en/) tek sürüm; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { kabuk: 0, hak: 0 };
  for (const p of html) {
    const h = oku(p);
    const k = h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || [], c = h.match(/\/assets\/hak-cip\.js\?v=[A-Za-z0-9]+/g) || [];
    for (const x of k) assert.equal(x, "/assets/studyo-kabuk.js?v=f73", p);
    for (const x of c) assert.equal(x, "/assets/hak-cip.js?v=f43", p);
    say.kabuk += k.length; say.hak += c.length;
  }
  assert.ok(say.kabuk >= 20 && say.hak >= 40, JSON.stringify(say));
});
