// node --test src/smc-genel-gbux2.test.mjs — gbux2 Genel bakış hesap durumu (gbux/YOL.md §1 gbux2). Ağ yok.
// 1) Sıradaki adım şeridi: başlığın altında boş #gb-adim kabı (role=status); öncelik yalnız eldeki veriyle — hak yok (hap metni aynen,
//    "Planları gör") > bağlantı yetkisi ("{Platform}: Yetki yenilenmeli", "Yeniden yetkilendir") > bugün silinecek taslak (taslağı açar);
//    hiçbiri yoksa şerit yok, başlıktaki "Yeni içerik oluştur" birincil kalır, şerit varken .btn-cizgi'ye iner (tek amber).
//    Hak metni yazılmaz: hap sayı taşıyorsa hapın sayısız var olan metni ("Bu ay doldu" / "Deneme hakkı doldu").
// 2) CLS: şerit taslak + bağlantı yanıtından sonra, hak en çok 800 ms beklenir; geç hak yeniden hesaplar; ipucu smc-gb-n 3. alanı →
//    gb-iskelet.js html[data-gb-adim] → smc-hesap.css boş kapta şerit boyunda yer.
// İnceleme: bayat ipucu hak kesinleşince (yanıt ya da 3 sn) kökten kalkar; ipucu "2" konu satırlı şerit; ipucu varken düğme ilk boyamada çizgi;
//    sayılı hak dalında da tür eki; yetki yalnız yenile (taken değil); yeniden çizimde odak yeni birincile.
// 3) .mod--ana kalktı (taslak kartı üst çizgisi). 4) Bağlantı satırı: bağlı değilken rozet yok yalnız "Bağla"; yenile'de "Yeniden yetkilendir".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css"), HC = oku("assets/hak-cip.js");
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i > 0 && j > i, bas); return HESAP.slice(i, j); };
const GENEL = kes("function kartBitir(k)", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const KOD = kes("var SON_HATA=null", "function hataSun(");
const BOLUM = kes("function bolumYok(j)", "\n");

/* ---------- 1) HTML + CSS + gb-iskelet.js ---------- */
for (const [p, dil] of [["genel-bakis.html", "tr"], ["en/overview.html", "en"]]) {
  test(`gbux2 HTML ${dil}: boş #gb-adim kabı (role=status) iskelet betiğinden sonra, ızgaradan önce; başlıkta tek birincil; güncel ?v`, () => {
    const h = oku(p);
    /* gbux6: kap ve betik başlık bloğunun (.ekran-bas) içinde, başlık düğmesinden sonra — betik .gb-yeni'yi ve kabı ilk boyamadan önce görür */
    assert.ok(h.includes('<script src="/assets/gb-iskelet.js?v=f9"></script>\n        <div class="gb-adim" id="gb-adim" role="status"></div>\n      </div>\n'),
      "ayrılan yer ilk boyamada hazır olsun diye kap eşzamanlı ipucu betiğinden sonra");
    assert.ok(h.indexOf('class="btn btn-ana gb-yeni"') < h.indexOf('gb-iskelet.js') && h.indexOf('id="gb-adim"') < h.indexOf('id="gb-basla"'));
    /* gbux4: Oluştur ızgarası şeritle kartlar arasında (smc-genel-gbux4) */
    assert.ok(h.includes('      </section>\n      <div class="ck-izgara ck-izgara--2 gb-izgara">'));
    assert.equal((h.match(/id="gb-adim"/g) || []).length, 1);
    assert.equal((h.match(/data-birincil/g) || []).length, 2, "başlıktaki Yeni içerik oluştur + hata ekranındaki data-birincil-yedek");
    assert.match(h, /<a class="btn btn-ana gb-yeni" data-birincil href="\/(en\/)?">/);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f72">'));
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f112" defer></script>'));
    assert.doesNotMatch(h, /mod--ana/);
  });
}

test("gbux2 CSS: şerit kuralları yalnız Genel bakış kapsamında; yer ayırma yalnız ipucuyla ve boş kapta; studyo.css .mod--ana öteki sayfalar için kalır", () => {
  for (const k of [
    'body[data-sayfa="genel"] #gb-adim>.ck-uyari{flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s3)}',
    'body[data-sayfa="genel"] #gb-adim .ck-uyari__govde{flex:1 1 12rem;gap:var(--s0)}',
    'body[data-sayfa="genel"] #gb-adim .ck-uyari__metin{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--ink2)}',
    'body[data-sayfa="genel"] #gb-adim .ck-uyari__eylem{flex:none;margin-top:0}',
    'html[data-gb-adim="1"] body[data-sayfa="genel"] #gb-adim:empty{min-height:calc(var(--kontrol) + 2 * var(--ck-s12) + 2px)}',
    'html[data-gb-adim="2"] body[data-sayfa="genel"] #gb-adim:empty{min-height:calc(max(var(--kontrol), 2 * var(--s5) + var(--s0)) + 2 * var(--ck-s12) + 2px)}',
    '  body[data-sayfa="genel"] #gb-adim .ck-uyari__eylem{flex:1 1 100%;margin-inline-start:calc(var(--ikon-m) + var(--s3))}',
    '  html[data-gb-adim="1"] body[data-sayfa="genel"] #gb-adim:empty{min-height:calc(var(--kontrol) + 2 * var(--ck-s12) + 2px + var(--s2) + var(--s5))}',
    '  html[data-gb-adim="2"] body[data-sayfa="genel"] #gb-adim:empty{min-height:calc(var(--kontrol) + 2 * var(--ck-s12) + 2px + var(--s2) + 2 * var(--s5) + var(--s0))}',
  ]) assert.ok(SH.includes(k), k);
  /* her gb-adim kuralı sayfa kapsamında */
  for (const satir of SH.split("\n").filter((x) => x.includes("#gb-adim") && x.includes("{") && !x.trim().startsWith("/*"))) assert.match(satir, /body\[data-sayfa="genel"\] #gb-adim/, satir);
  assert.doesNotMatch(SH, /#gb-adim[^{]*\{[^}]*(background|color):\s*(#|rgb)/, "renk kit belirteçlerinden");
  assert.ok(oku("assets/studyo.css").includes(".mod--ana{box-shadow:inset 0 2px 0 var(--sel-mark)}"));
});

test("gbux2 gb-iskelet.js: smc-gb-n üçüncü alanı '1' / '2' ise kökte data-gb-adim ve başlık düğmesi ilk boyamada çizgi; değilse yazılmaz", () => {
  const GI = oku("assets/gb-iskelet.js");
  const calis = (deger, dugme) => { const oz = {}; const ctx = { window: { localStorage: { getItem: (k) => (k === "smc-gb-n" ? deger : null) } },
    document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; } }, querySelector: (q) => (q === ".gb-yeni" ? dugme || null : null) }, String, parseInt, isNaN, Math };
    vm.runInNewContext(GI, ctx); return oz; };
  assert.deepEqual(calis("3,2,1"), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-adim": "1" });
  assert.deepEqual(calis("3,2,2"), { "data-gb-t": "3", "data-gb-b": "2", "data-gb-adim": "2" }, "konu satırlı şerit");
  assert.deepEqual(calis("3,2"), { "data-gb-t": "3", "data-gb-b": "2" });
  assert.deepEqual(calis(",,1"), { "data-gb-adim": "1" });
  assert.deepEqual(calis("3,2,x"), { "data-gb-t": "3", "data-gb-b": "2" }, "yalnız bayrak; başka değer yok sayılır");
  const dugme = () => { const s = new Set(["btn", "btn-ana", "gb-yeni"]), o = { "data-birincil": "" };
    return { s, o, classList: { add: (c) => s.add(c), remove: (c) => s.delete(c) }, removeAttribute: (k) => { delete o[k]; } }; };
  const d1 = dugme(); calis("3,2,1", d1);
  assert.deepEqual([...d1.s].sort(), ["btn", "btn-cizgi", "gb-yeni"]); assert.equal("data-birincil" in d1.o, false, "şerit gelince amberden çizgiye dönüş görünmez");
  const d0 = dugme(); calis("3,2", d0);
  assert.deepEqual([...d0.s].sort(), ["btn", "btn-ana", "gb-yeni"]); assert.equal("data-birincil" in d0.o, true, "ipucu yoksa düğmeye dokunulmaz");
});

/* ---------- 2) smc-hesap.js: gerçek fonksiyonlar vm'de ---------- */
const EN = { "Planları gör": "See plans", "Bu ay doldu": "Used up this month", "Deneme hakkı doldu": "Trial allowance used", "Yeniden yetkilendir": "Re-authorise",
  "Yetki yenilenmeli": "Needs re-authorisation", "Bağlanamadı": "Couldn’t connect", "Bugün {s} silinir": "Expires today at {s}", "Stüdyo’da aç": "Open in Studio",
  "Stüdyo’da aç: {k}": "Open in Studio: {k}", "İçerik geçmişi": "Content history", "Silinecekleri göster": "Show expiring drafts", "Geçmiş’te göster": "Show in History", "Bağla": "Connect", "{p} bağla": "Connect {p}", "Bağlı": "Connected", "Başlıksız taslak": "Untitled draft", "{n} taslak bugün silinecek": "{n} drafts expire today" };

function sahteDom() {
  const D = {};
  const yeni = (tag, cls) => {
    const e = { tagName: tag.toUpperCase(), cocuk: [], parentNode: null, hidden: false, ozn: {}, _metin: "", olay: {},
      classList: { s: new Set((cls || "").split(" ").filter(Boolean)), contains(c) { return this.s.has(c); }, add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); },
        toggle(c, v) { if (v === undefined ? !this.s.has(c) : v) this.s.add(c); else this.s.delete(c); } },
      get className() { return [...this.classList.s].join(" "); }, set className(v) { this.classList.s = new Set(String(v).split(" ").filter(Boolean)); },
      get id() { return this.ozn.id || ""; },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? this.className : (this.ozn[k] ?? null); },
      removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      get textContent() { return this._metin + this.cocuk.map((c) => c.textContent).join(""); },
      set textContent(v) { for (const c of this.cocuk) c.parentNode = null; this.cocuk = []; this._metin = v == null ? "" : String(v); },
      closest(sec) { for (let x = this; x; x = x.parentNode) if (uy(x, sec)) return x; return null; },
      querySelector(sec) { return bul(sec, this); },
      addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
      contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; },
      focus() { D.odak = this; } };
    return e;
  };
  const basit = (e, s) => { const m = s.match(/^([a-z0-9]*)((?:[#.][\w-]+)*)$/i); if (!m) throw new Error("seçici: " + s);
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    for (const p of m[2].match(/[#.][\w-]+/g) || []) if (p[0] === "#" ? e.id !== p.slice(1) : !e.classList.contains(p.slice(1))) return false;
    return true; };
  const uy = (e, sec) => { const p = sec.trim().split(/\s+/); if (!basit(e, p.pop())) return false;
    let x = e.parentNode; while (p.length && x) { if (basit(x, p[p.length - 1])) p.pop(); x = x.parentNode; } return !p.length; };
  const hepsi = (k) => k.cocuk.flatMap((c) => [c, ...hepsi(c)]);
  const bul = (sec, k) => hepsi(k || D.govde).find((x) => uy(x, sec)) || null;
  D.govde = yeni("body");
  /* üst çubuk hak hapı (hak-cip.js yazar): #hak[data-hak] + #hak-yazi (ilk metin düğümü + tür eki) */
  D.hak = D.govde.appendChild(yeni("button", "st-hak")); D.hak.setAttribute("id", "hak"); D.hak.setAttribute("data-hak", "?");
  D.hakYazi = D.hak.appendChild(yeni("span")); D.hakYazi.setAttribute("id", "hak-yazi");
  const ana = D.govde.appendChild(yeni("section"));
  const bas = ana.appendChild(yeni("div", "ekran-bas")); D.yeniBtn = bas.appendChild(yeni("a", "btn btn-ana gb-yeni")); D.yeniBtn.setAttribute("data-birincil", "");
  D.durum = ana.appendChild(yeni("p", "ck-gizli")); D.durum.setAttribute("id", "gb-durum");
  D.adim = ana.appendChild(yeni("div", "gb-adim")); D.adim.setAttribute("id", "gb-adim"); D.adim.setAttribute("role", "status");
  for (const [id, h] of [["gb-taslak", "gb-h-taslak"], ["gb-bag", "gb-h-bag"], ["gb-radar", "gb-radar-b"]]) {
    const kart = ana.appendChild(yeni("section", "ck-kart gb-kart"));
    const kb = kart.appendChild(yeni("div", "ck-kart__bas")); const hh = kb.appendChild(yeni("h2", "ck-kart__baslik")); hh.setAttribute("id", h); kb.appendChild(yeni("a", "bag"));
    const g = kart.appendChild(yeni("div", "ck-kart__govde")); g.setAttribute("id", id); g.setAttribute("aria-busy", "true");
  }
  /* hapı hak-cip.js yaz() gibi doldurur: y.textContent=ust; tür eki span.hak-tur > .hak-tur-uzun/.hak-tur-kisa/.hak-tur-acik */
  D.hapYaz = (veri, ust, tur) => {
    D.hak.setAttribute("data-hak", veri); D.hakYazi.textContent = ""; D.hakYazi._metin = ust;
    Object.defineProperty(D.hakYazi, "firstChild", { configurable: true, get: () => ({ nodeType: 3, nodeValue: ust }) });
    if (tur) { const s = D.hakYazi.appendChild(yeni("span", "hak-tur")); const u = s.appendChild(yeni("span", "hak-tur-uzun")); u.textContent = " · " + tur;
      const k = s.appendChild(yeni("span", "hak-tur-kisa")); k.textContent = " · LI+Blog"; const a = s.appendChild(yeni("span", "hak-tur-acik")); a.textContent = " (" + tur + ")"; }
  };
  return { D, yeni, $: (sec, k) => bul(sec, k) };
}

const ROZET = { bagli: ["rozet rozet-ok", "Bağlı"], yok: ["rozet rozet-notr", "Bağlı değil"], yenile: ["rozet rozet-uyari", "Yetki yenilenmeli"], hazir: ["rozet rozet-uyari", "Yakında"],
  izin: ["rozet rozet-uyari", "Yakında"], kapali: ["rozet rozet-notr", "Yakında"], taken: ["rozet rozet-uyari", "Bağlanamadı"], bekliyor: ["rozet rozet-bilgi", "Bağlanıyor"] };

function kur({ dil = "tr", yanit, silinecek = [], ipucu = "" }) {
  const { D, yeni, $ } = sahteDom();
  const log = { istek: [], ekran: [] };
  const depoV = {}, depoS = { getItem: (k) => (k in depoV ? depoV[k] : null), setItem: (k, v) => { depoV[k] = String(v); } };
  let bekleyen = [], hakCb = [], sayac = [], sayac3 = [];
  /* kök (document.documentElement): gb-iskelet.js'in yazdığı data-gb-adim ipucu */
  const kok = { ozn: {}, setAttribute(k, v) { this.ozn[k] = String(v); }, removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; } };
  if (ipucu) kok.ozn["data-gb-adim"] = ipucu;
  const belge = { documentElement: kok, get activeElement() { return D.odak || D.govde; } };
  const sozVer = (j) => new Promise((ok) => bekleyen.push(() => ok({ ...j })));
  const ctx = {
    dil, ORNEK: false, MOCKHOST: false, liste: [], bag: {}, bagP: ["linkedin", "instagram"], BAGAD: { linkedin: "LinkedIn", instagram: "Instagram", tiktok: "TikTok" },
    ROZET, PIKON: { linkedin: [], instagram: [], tiktok: [] }, $, setTimeout, document: belge,
    zaman: (f, ms) => { if (ms === 800) sayac.push(f); else if (ms === 3000) sayac3.push(f); else setTimeout(f, ms); },
    el: (tag, cls, txt, ozn) => { const e = yeni(tag, cls); if (txt != null) e.textContent = txt; for (const k in ozn || {}) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => { let r = dil === "en" && EN[s] ? EN[s] : s; if (p) r = r.replace(/\{(\w+)\}/g, (m, k) => p[k]); return r; },
    ikonYap: () => yeni("svg", "ikon"),
    yol: (k) => "/" + k, studyoHref: (x) => (x.p === "linkedin" ? "" : "/video?taslak=" + x.id), padAd: () => "Video", tarih: () => "21 Aralık 2026", goreTarih: () => ({ metin: "Bugün 14:20", tam: "24 Aralık 2026 14:20", iso: "2026-12-24T11:20:00.000Z" }),
    kalanGun: (s) => (silinecek.includes(s) ? ctx.t("Bugün {s} silinir", { s: dil === "en" ? "22:51" : "22:51’de" }) : "Silinmesine 2 gün"), bugunSilinir: (s) => silinecek.includes(s), silinmeBilgi: (s) => ({ metin: ctx.kalanGun(s), tam: "25 Aralık 2026 22:51", iso: "2026-12-25T19:51:00.000Z", bugun: silinecek.includes(s) }),
    kotaAl: (cb) => hakCb.push(cb),
    bosMu: (b) => b.getAttribute("aria-busy") === "true", mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    ekran: (ad) => log.ekran.push(ad), oturumBitti: () => {}, hataGoster: () => {}, depo: (t) => (t === "l" ? depoS : null), SON_HATA: null, SAHIP_ID: null,
    ornekListe: () => [], ornekBag: () => {}, radarOrnek: () => ({}),
    taslakGetir: () => { log.istek.push("drafts"); return sozVer(yanit.drafts()).then((j) => { if (j._s === 200) ctx.liste = j.drafts || []; return j; }); },
    baglarGetir: () => { log.istek.push("connections"); return sozVer(yanit.connections()).then((j) => { if (j._s === 200) { ctx.bag = j.bag || {}; if (j.bagP) ctx.bagP = j.bagP; } return j; }); },
    istek: (y) => { log.istek.push(y); return sozVer({ _s: 404 }); },
  };
  vm.runInNewContext(BOLUM + "\n" + KOD + "\n" + GENEL + "\nthis.genelYukle=genelYukle;", ctx);
  const coz = async () => { while (bekleyen.length) { const b = bekleyen; bekleyen = []; b.forEach((f) => f()); await new Promise((r) => setTimeout(r, 5)); } };
  /* hak yanıtı: hak-cip.js bitir() önce hapı yazar, sonra smcHakCb kuyruğunu çağırır */
  const hak = (r, veri, ust, tur) => { D.hapYaz(veri, ust, tur); hakCb.splice(0).forEach((f) => f(r)); };
  const sure = () => sayac.splice(0).forEach((f) => f());
  const sure3 = () => sayac3.splice(0).forEach((f) => f());
  const serit = () => { const u = $("#gb-adim .ck-uyari"); if (!u) return null; const l = $("#gb-adim a.btn", u);
    return { sinif: u.className, baslik: $(".ck-uyari__baslik", u).textContent, metin: ($(".ck-uyari__metin", u) || {}).textContent, eylem: l.textContent, href: l.getAttribute("href"),
      birincil: l.hasAttribute("data-birincil"), btn: l.className, aria: l.getAttribute("aria-label"), dugum: u }; };
  return { ctx, D, $, log, coz, hak, sure, sure3, serit, depoV, kok };
}
const T1 = { id: 11, konu: "Yıl sonu", p: "linkedin", tarih: "a" }, T2 = { id: 12, konu: "Ürün videosu", p: "video", tarih: "b" }, T3 = { id: 13, konu: "", p: "linkedin", tarih: "c" };
const OK = { drafts: () => ({ _s: 200, drafts: [T1, T2] }), connections: () => ({ _s: 200, bag: { linkedin: { s: "bagli" }, instagram: { s: "yok" } } }) };
const DENEME_BITTI = { plan: "demo", left: 0, trial_ended: true, month: { linkedin_blog: { used: 4, limit: 4 } } };
const tek = (S) => S.ctx.genelYukle();

test("gbux2 hak yok (trial_ended): başlık haptaki metin aynen, tek birincil 'Planları gör' /fiyatlar; Yeni içerik oluştur .btn-cizgi'ye iner (TR + EN)", async () => {
  for (const [dil, ust, eylem, href] of [["tr", "Deneme bitti", "Planları gör", "/fiyatlar"], ["en", "Trial ended", "See plans", "/en/pricing"]]) {
    const S = kur({ dil, yanit: OK }); tek(S); await S.coz();
    assert.equal(S.serit(), null, "hak gelmeden ve 800 ms dolmadan şerit yok");
    S.hak(DENEME_BITTI, "0", ust);
    const s = S.serit();
    assert.equal(s.sinif, "ck-uyari ck-uyari--uyari gb-adim-k");
    assert.equal(s.baslik, ust, "hap metniyle birebir");
    assert.equal(s.metin, undefined, "yeni hak metni yazılmaz");
    assert.deepEqual([s.eylem, s.href, s.birincil, s.btn], [eylem, href, true, "btn btn-ana"]);
    assert.equal(S.D.yeniBtn.className, "btn gb-yeni btn-cizgi"); assert.equal(S.D.yeniBtn.hasAttribute("data-birincil"), false);
    assert.doesNotMatch(S.D.adim.textContent, /\d/, "hak sayısı sayfada ikinci kez yazılmaz");
    assert.equal(S.depoV["smc-gb-n"], "2,2,1", "şerit ipucu");
  }
});

test("gbux2 ay / deneme hakkı bitti: hap sayı taşıyor → hapın sayısız var olan metni; plana dahil değil → hap metni + tür; günlük sınır ve giriş istemi şerit açmaz", async () => {
  const dur = async (dil, r, veri, ust, tur) => { const S = kur({ dil, yanit: OK }); tek(S); await S.coz(); S.hak(r, veri, ust, tur); return S; };
  const ay = { plan: "basic", left: 0, month: { linkedin_blog: { used: 8, limit: 8 } } }, demo = { plan: "demo", left: 0, month: { linkedin_blog: { used: 4, limit: 4 } } };
  /* inceleme: haptaki tür eki sayılı dalda da kalır — öteki türde (Video+Görsel) hak sürerken her şey bitti sanılmaz */
  assert.equal((await dur("tr", ay, "0", "Bu ay 0/8 kaldı", "LinkedIn+Blog")).serit().baslik, "Bu ay doldu · LinkedIn+Blog");
  assert.equal((await dur("en", ay, "0", "0/8 left this month", "LinkedIn+Blog")).serit().baslik, "Used up this month · LinkedIn+Blog");
  assert.equal((await dur("tr", demo, "0", "Deneme: 0/4 kaldı", "LinkedIn+Blog")).serit().baslik, "Deneme hakkı doldu · LinkedIn+Blog");
  assert.equal((await dur("en", demo, "0", "Trial: 0/4 left", "LinkedIn+Blog")).serit().baslik, "Trial allowance used · LinkedIn+Blog");
  assert.equal((await dur("tr", ay, "0", "Bu ay 0/8 kaldı")).serit().baslik, "Bu ay doldu", "tür eki yoksa yalnız sayısız eş");
  assert.doesNotMatch((await dur("tr", ay, "0", "Bu ay 0/8 kaldı", "LinkedIn+Blog")).D.adim.textContent, /\d/, "hak sayısı ikinci kez yazılmaz");
  /* ek hakla birlikte biten ay: ek hak varsa şerit yok */
  assert.equal((await dur("tr", { plan: "basic", left: 3, month: { linkedin_blog: { used: 8, limit: 8, ek: 3 } } }, "2", "Bu ay 0/8 · +3 ek", "LinkedIn+Blog")).serit(), null);
  const dahil = await dur("tr", { plan: "basic", left: 0, month: { linkedin_blog: { used: 0, limit: 0 } } }, "0", "Planınıza dahil değil", "LinkedIn+Blog");
  assert.equal(dahil.serit().baslik, "Planınıza dahil değil · LinkedIn+Blog", "kısa ve parantezli tür eki alınmaz");
  /* yalnız günlük sınır (ay hakkı duruyor): hap veri=0 ama "Planları gör" çözüm değil */
  const gun = await dur("tr", { plan: "basic", left: 0, month: { linkedin_blog: { used: 2, limit: 8 } } }, "0", "Bu ay 6/8 kaldı", "LinkedIn+Blog");
  assert.equal(gun.serit(), null); assert.equal(gun.D.yeniBtn.className, "btn btn-ana gb-yeni");
  assert.equal((await dur("tr", { login_required: true, left: 0 }, "0", "Giriş yap · 14 gün ücretsiz dene")).serit(), null);
  assert.equal((await dur("tr", null, "?", "Hak bilgin yükleniyor")).serit(), null, "hak alınamadı: şerit yok");
  assert.equal((await dur("tr", { plan: "pro", left: 56, month: { linkedin_blog: { used: 4, limit: 60 } } }, "2", "Bu ay 56/60 kaldı", "LinkedIn+Blog")).serit(), null);
  /* hak-cip.js'teki var olan eşler (yeni hak metni yok) */
  for (const [tr, en] of [["Bu ay doldu", "Used up this month"], ["Deneme hakkı doldu", "Trial allowance used"], ["Deneme bitti", "Trial ended"], ["Planınıza dahil değil", "Not included in your plan"]]) {
    assert.ok(HC.includes(`T('${tr}','${en}')`), "hak-cip.js: " + tr);
    assert.ok(HESAP.includes(`"${tr}":"${en}"`), "smc-hesap.js EN: " + tr);
  }
});

test("gbux2 öncelik: hak yok > bağlantı yetkisi > bugün silinecek; yetki başlığı '{Platform}: rozet metni', eylem 'Yeniden yetkilendir' → Bağlı hesaplar", async () => {
  const YENILE = { _s: 200, bag: { linkedin: { s: "yenile" }, instagram: { s: "yenile" } } };
  const S = kur({ yanit: { ...OK, connections: () => YENILE }, silinecek: ["b"] }); tek(S); await S.coz();
  S.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(S.serit().baslik, "Deneme bitti", "hak önce");
  const Y = kur({ yanit: { ...OK, connections: () => YENILE }, silinecek: ["b"] }); tek(Y); await Y.coz();
  Y.hak({ plan: "pro", left: 50, month: { linkedin_blog: { used: 1, limit: 60 } } }, "2", "Bu ay 59/60 kaldı", "LinkedIn+Blog");
  let s = Y.serit();
  assert.deepEqual([s.baslik, s.eylem, s.href, s.birincil], ["LinkedIn, Instagram: Yetki yenilenmeli", "Yeniden yetkilendir", "/baglantilar", true]);
  const E = kur({ dil: "en", yanit: { ...OK, connections: () => ({ _s: 200, bag: { linkedin: { s: "bagli" }, instagram: { s: "yenile" } } }) } }); tek(E); await E.coz(); E.sure();
  s = E.serit(); assert.deepEqual([s.baslik, s.eylem], ["Instagram: Needs re-authorisation", "Re-authorise"]);
  /* inceleme: taken (yalnız Bağlı hesaplar'daki OAuth dönüşünde) yetki adımı açmaz — fiili "Yeniden yetkilendir" değil */
  const K = kur({ yanit: { ...OK, connections: () => ({ _s: 200, bag: { linkedin: { s: "bagli" }, instagram: { s: "taken" } } }) } }); tek(K); await K.coz(); K.sure();
  assert.equal(K.serit(), null);
});

test("gbux2 bugün silinecek: başlık kesin an ('Bugün 22:51’de silinir'; igux9), metin konu, eylem taslağı açar (Stüdyo’da aç; açılamayan taslakta Geçmiş’te göster) — en eski taslak", async () => {
  const S = kur({ yanit: { ...OK, drafts: () => ({ _s: 200, drafts: [T1, T2] }) }, silinecek: ["b"] }); tek(S); await S.coz(); S.sure();
  let s = S.serit();
  assert.deepEqual([s.baslik, s.metin, s.eylem, s.href, s.aria], ["Bugün 22:51’de silinir", "Ürün videosu", "Stüdyo’da aç", "/video?taslak=12", "Stüdyo’da aç: Ürün videosu"]);
  assert.equal(S.$("#gb-adim .ck-uyari__metin").getAttribute("title"), "Ürün videosu", "tek satırda kısalan konu title'da");
  const L = kur({ dil: "en", yanit: { ...OK, drafts: () => ({ _s: 200, drafts: [T2, T3] }) }, silinecek: ["b", "c"] }); tek(L); await L.coz(); L.sure();
  s = L.serit();
  /* gbux8 (gbux7 inceleme B4): iki taslak bugün siliniyorsa şerit birini seçmez — sayılı başlık; igux9 inceleme B9: eylem "Silinecekleri göster" (süzülmüş Geçmiş) */
  assert.deepEqual([s.baslik, s.metin, s.eylem, s.href, s.aria], ["2 drafts expire today", undefined, "Show expiring drafts", "/gecmis?expiring=1", null], "birden çok: sayılı başlık, Geçmiş (igux9: süzgece derin bağlantı)");
});

test("gbux2 hiçbir koşul yok: şerit çizilmez, kap boş, Yeni içerik oluştur birincil kalır, ipucu yazılmaz", async () => {
  const S = kur({ yanit: OK }); tek(S); await S.coz();
  S.hak({ plan: "pro", left: 56, month: { linkedin_blog: { used: 4, limit: 60 } } }, "2", "Bu ay 56/60 kaldı", "LinkedIn+Blog");
  assert.equal(S.D.adim.cocuk.length, 0); assert.equal(S.D.adim.textContent, "");
  assert.equal(S.D.yeniBtn.className, "btn btn-ana gb-yeni"); assert.equal(S.D.yeniBtn.hasAttribute("data-birincil"), true);
  assert.equal(S.depoV["smc-gb-n"], "2,2");
});

test("gbux2 zamanlama: şerit taslak + bağlantı yanıtından sonra; hak en çok 800 ms beklenir, geç hak şeridi yeniden hesaplar; aynı şerit yeniden yazılmaz", async () => {
  const S = kur({ yanit: { ...OK, connections: () => ({ _s: 200, bag: { linkedin: { s: "yenile" } } }) } }); tek(S);
  S.sure(); assert.equal(S.serit(), null, "kartlar gelmeden şerit yok (800 ms dolsa da)");
  await S.coz();
  const s1 = S.serit(); assert.equal(s1.baslik, "LinkedIn: Yetki yenilenmeli", "800 ms doldu, hak yok: eldeki veriyle");
  /* aynı veriyle yeniden hesap: düğüm korunur (role=status yeniden okumaz) */
  vm.runInContext("gbAdim()", S.ctx); assert.equal(S.serit().dugum, s1.dugum);
  /* hak geç geldi ve bitti: şerit hak adımına geçer */
  S.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(S.serit().baslik, "Deneme bitti");
  /* hak 800 ms içinde gelirse beklemeden çizilir */
  const H = kur({ yanit: OK }); tek(H); H.hak(DENEME_BITTI, "0", "Deneme bitti"); assert.equal(H.serit(), null);
  await H.coz(); assert.equal(H.serit().baslik, "Deneme bitti");
});

test("gbux2 kart hatası: taslak düşerse silinecek adımı yok, bağlantı düşerse yetki adımı yok; Yeniden dene başarısında şerit yeniden hesaplanır; şerit kalkınca birincil geri döner", async () => {
  let bagS = 500;
  const S = kur({ yanit: { drafts: () => ({ _s: 500, error: "server" }), connections: () => (bagS === 200 ? { _s: 200, bag: { linkedin: { s: "yenile" } } } : { _s: 500, error: "server" }) }, silinecek: ["b"] });
  tek(S); await S.coz(); S.sure();
  assert.equal(S.serit(), null, "iki kart da hatada: eldeki veri yok");
  S.hak(DENEME_BITTI, "0", "Deneme bitti"); assert.equal(S.serit().baslik, "Deneme bitti", "hak adımı kart hatasından bağımsız");
  const Y = kur({ yanit: { drafts: () => ({ _s: 500, error: "server" }), connections: () => (bagS === 200 ? { _s: 200, bag: { linkedin: { s: "yenile" } } } : { _s: 500, error: "server" }) } });
  tek(Y); await Y.coz(); Y.sure(); assert.equal(Y.serit(), null);
  bagS = 200; Y.$("#gb-bag .ck-uyari button").olay.click[0]({ detail: 1 }); await Y.coz();
  assert.equal(Y.serit().baslik, "LinkedIn: Yetki yenilenmeli", "Yeniden dene sonrası yetki adımı");
  assert.equal(Y.depoV["smc-gb-n"], ",2,1");
  /* koşul kalkınca (ör. yeniden bağlandı) şerit silinir, başlık düğmesi birincile döner, ipucu silinir */
  Y.ctx.bag = { linkedin: { s: "bagli" } }; vm.runInContext("gbAdim()", Y.ctx);
  assert.equal(Y.serit(), null); assert.equal(Y.D.adim.cocuk.length, 0);
  assert.deepEqual([...Y.D.yeniBtn.classList.s].sort(), ["btn", "btn-ana", "gb-yeni"]); assert.equal(Y.D.yeniBtn.hasAttribute("data-birincil"), true);
  assert.equal(Y.depoV["smc-gb-n"], ",2");
});

test("gbux2 inceleme: bayat ipucu — koşul kalkınca hak kesinleşince kökteki data-gb-adim kalkar (yanıt ya da 3 sn); beklerken düğme ve ayrılan yer durur", async () => {
  /* önceki açılışta şerit vardı, şimdi koşul yok: 800 ms dolsa da hak gelene kadar yer ve çizgi düğme durur, hak gelince ikisi de geri döner */
  const S = kur({ yanit: OK, ipucu: "1" }); S.D.yeniBtn.className = "btn gb-yeni btn-cizgi"; S.D.yeniBtn.removeAttribute("data-birincil"); tek(S); await S.coz(); S.sure();
  assert.equal(S.kok.ozn["data-gb-adim"], "1", "hak kesin değil: ayrılan yer durur");
  assert.equal(S.D.yeniBtn.hasAttribute("data-birincil"), false, "beklerken amber↔çizgi yanıp sönmez");
  S.hak({ plan: "pro", left: 56, month: { linkedin_blog: { used: 4, limit: 60 } } }, "2", "Bu ay 56/60 kaldı", "LinkedIn+Blog");
  assert.equal(S.kok.hasAttribute("data-gb-adim"), false, "koşul yok: kalıcı boşluk kalmaz");
  assert.deepEqual([...S.D.yeniBtn.classList.s].sort(), ["btn", "btn-ana", "gb-yeni"]); assert.equal(S.D.yeniBtn.hasAttribute("data-birincil"), true);
  assert.equal(S.D.adim.cocuk.length, 0); assert.equal(S.depoV["smc-gb-n"], "2,2");
  /* hak hiç gelmez: 3 sn sonra kesin sayılır */
  const Z = kur({ yanit: OK, ipucu: "2" }); tek(Z); await Z.coz(); Z.sure();
  assert.equal(Z.kok.ozn["data-gb-adim"], "2"); Z.sure3();
  assert.equal(Z.kok.hasAttribute("data-gb-adim"), false); assert.equal(Z.D.yeniBtn.hasAttribute("data-birincil"), true);
  /* ipucu doğru çıktı (geç hak yok): ayrılan yere şerit oturur */
  const H = kur({ yanit: OK, ipucu: "1" }); tek(H); await H.coz(); H.sure();
  assert.equal(H.serit(), null); H.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(H.serit().baslik, "Deneme bitti"); assert.equal(H.D.yeniBtn.hasAttribute("data-birincil"), false);
});

test("gbux2 inceleme: ipucu türü — tek satırlık şerit '1', konu satırlı (bugün silinecek, kesin an) '2'", async () => {
  const S = kur({ yanit: OK, silinecek: ["b"] }); tek(S); await S.coz(); S.sure();
  assert.equal(S.serit().baslik, "Bugün 22:51’de silinir"); assert.equal(S.depoV["smc-gb-n"], "2,2,2");
  const Y = kur({ yanit: { ...OK, connections: () => ({ _s: 200, bag: { linkedin: { s: "yenile" } } }) } }); tek(Y); await Y.coz(); Y.sure();
  assert.equal(Y.depoV["smc-gb-n"], "2,2,1");
});

test("gbux2 inceleme: şerit yeniden çizilince odak şeritteyse yeni birincile geçer; şerit kalkarsa başlık düğmesine; dışarıdaysa dokunulmaz", async () => {
  const S = kur({ yanit: { ...OK, connections: () => ({ _s: 200, bag: { linkedin: { s: "yenile" } } }) } }); tek(S); await S.coz(); S.sure();
  S.$("#gb-adim a.btn").focus();
  S.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(S.D.odak, S.$("#gb-adim a.btn")); assert.equal(S.D.odak.textContent, "Planları gör");
  const O = kur({ yanit: { ...OK, connections: () => ({ _s: 200, bag: { linkedin: { s: "yenile" } } }) } }); tek(O); await O.coz(); O.sure();
  O.$("#gb-adim a.btn").focus(); O.ctx.bag = { linkedin: { s: "bagli" } }; vm.runInContext("gbAdim()", O.ctx);
  assert.equal(O.serit(), null); assert.equal(O.D.odak, O.D.yeniBtn, "odak kaybolmaz");
  const D = kur({ yanit: { ...OK, connections: () => ({ _s: 200, bag: { linkedin: { s: "yenile" } } }) } }); tek(D); await D.coz(); D.sure();
  D.D.yeniBtn.focus(); D.hak(DENEME_BITTI, "0", "Deneme bitti");
  assert.equal(D.D.odak, D.D.yeniBtn, "odak şerit dışındaysa yerinde kalır");
});

/* ---------- 3–4) .mod--ana ve bağlantı satırı fiilleri ---------- */
test("gbux2 .mod--ana kalktı; bağlantı satırı: bağlı değilken rozet yok yalnız 'Bağla', yenile'de rozet + 'Yeniden yetkilendir' (TR + EN)", async () => {
  assert.doesNotMatch(GENEL, /mod--ana'\)/, "taslak kartına üst çizgi eklenmez");
  for (const [dil, bagla, yy, rozet] of [["tr", "Bağla", "Yeniden yetkilendir", "Yetki yenilenmeli"], ["en", "Connect", "Re-authorise", "Needs re-authorisation"]]) {
    const S = kur({ dil, yanit: { ...OK, connections: () => ({ _s: 200, bagP: ["linkedin", "instagram", "tiktok"], bag: { linkedin: { s: "bagli" }, instagram: { s: "yok" }, tiktok: { s: "yenile" } } }) } });
    tek(S); await S.coz();
    assert.equal(S.$("#gb-taslak").closest(".gb-kart").classList.contains("mod--ana"), false);
    const li = S.$("#gb-bag ul").cocuk;
    /* gbux7: satır ailesi — [.rw-i ikon, .rw-t ad, .rw-x sağ uç] */
    assert.deepEqual(li[0].cocuk.map((x) => x.className), ["ikon rw-i", "rw-t", "rw-x"]);
    const alt = (i) => li[i].cocuk[2].cocuk.map((x) => [x.tagName, x.className, x.textContent, x.getAttribute("aria-label")]);
    assert.deepEqual(alt(0), [["SPAN", "rozet rozet-ok", dil === "tr" ? "Bağlı" : "Connected", null]]);
    assert.deepEqual(alt(1), [["A", "bag", bagla, dil === "tr" ? "Instagram bağla" : "Connect Instagram"]], "rozet yok, yalnız Bağla");
    assert.deepEqual(alt(2), [["SPAN", "rozet rozet-uyari", rozet, null], ["A", "bag", yy, "TikTok: " + yy]]);
    assert.equal(li[2].cocuk[2].cocuk[1].getAttribute("href"), "/baglantilar");
  }
});
