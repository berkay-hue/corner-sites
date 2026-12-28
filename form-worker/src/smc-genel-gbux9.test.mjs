// node --test src/smc-genel-gbux9.test.mjs — gbux9 Genel bakış Rakip Radarı kartının netliği (gbux/YOL.md §1 gbux9). Ağ yok.
// Gerçek radarKart vm'de (gbux7 sahte DOM'u): başlık yalnız "Rakip Radarı"; toplam tekil ck-kpi (--ana yok, amber yok) "Son 7 günde yeni içerik";
// satır firma + "{n} rakip" (sunucunun rakip alanı), sağda düz metin "Rakiplerinden {n} yeni" / "Yeni içerik yok" (0 rozeti yok); tek durum rozeti
// "Kaynak bulunamadı" ("Tarama hatası" yok); satırlar bağlantı değil (tek bağlantı başlıkta "Radara git"); 3'ten çok firmada "+{n} firma daha";
// tazelik "Son tarama {göreli}" (en yeni son_tarama; hiç taranmadıysa "Henüz taranmadı"); iskelet metin w60 + kpi w40 + 2 satır; .rw iki sütun;
// EN eşli; kart LinkedIn/Instagram otomatik taramasından söz etmez (RADAR_LI kapalı olabilir); ?v f55 / f36.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css");
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i > 0 && j > i, bas); return HESAP.slice(i, j); };
const GENEL = kes("function kartBitir(k)", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const KOD = kes("var SON_HATA=null", "function hataSun(");
const BOLUM = kes("function bolumYok(j)", "\n");
const RADAR_KOD = kes("/* Faz 13/14: GET /app/radar?ozet=1", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const EN = vm.runInNewContext("(" + HESAP.match(/var EN=(\{[\s\S]*?\});\n/)[1] + ")");

/* ---------- 2) satırlar ---------- */
function sahteDom() {
  const D = {};
  const yeni = (tag, cls) => {
    const e = { tagName: tag.toUpperCase(), cocuk: [], parentNode: null, ozn: {}, _metin: "", olay: {},
      get hidden() { return "hidden" in this.ozn; }, set hidden(v) { if (v) this.ozn.hidden = ""; else delete this.ozn.hidden; },
      classList: { s: new Set((cls || "").split(" ").filter(Boolean)), contains(c) { return this.s.has(c); }, add(...c) { c.forEach((x) => this.s.add(x)); }, remove(...c) { c.forEach((x) => this.s.delete(x)); },
        toggle(c, v) { if (v === undefined ? !this.s.has(c) : v) this.s.add(c); else this.s.delete(c); } },
      get className() { return [...this.classList.s].join(" "); }, set className(v) { this.classList.s = new Set(String(v).split(" ").filter(Boolean)); },
      get id() { return this.ozn.id || ""; },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? this.className : (this.ozn[k] ?? null); },
      removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      get firstChild() { return this.cocuk[0] || null; },
      get textContent() { return this._metin + this.cocuk.map((c) => c.textContent).join(""); },
      set textContent(v) { for (const c of this.cocuk) c.parentNode = null; this.cocuk = []; this._metin = v == null ? "" : String(v); },
      closest(sec) { for (let x = this; x; x = x.parentNode) if (uy(x, sec)) return x; return null; },
      querySelector(sec) { return bul(sec, this); },
      addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
      tikla() { (this.olay.click || []).forEach((f) => f({ detail: 1 })); },
      contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; },
      focus() { D.odak = this; } };
    return e;
  };
  /* seçici: etiket + #id / .sınıf / [öznitelik] / [öznitelik="değer"], boşlukla soy, ">" çocuk */
  const basit = (e, s) => { const m = s.match(/^([a-z0-9]*)((?:[#.][\w-]+|\[[\w-]+(?:="[^"]*")?\])*)$/i); if (!m) throw new Error("seçici: " + s);
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    for (const p of m[2].match(/[#.][\w-]+|\[[\w-]+(?:="[^"]*")?\]/g) || []) {
      if (p[0] === "#") { if (e.id !== p.slice(1)) return false; continue; }
      if (p[0] === ".") { if (!e.classList.contains(p.slice(1))) return false; continue; }
      const q = p.slice(1, -1).match(/^([\w-]+)(?:="([^"]*)")?$/); if (!(q[1] in e.ozn)) return false; if (q[2] !== undefined && e.ozn[q[1]] !== q[2]) return false; }
    return true; };
  const uy = (e, sec) => { if (!e.tagName) return false; const p = sec.trim().replace(/\s*>\s*/g, " > ").split(/\s+/); if (!basit(e, p.pop())) return false;
    let x = e.parentNode, cocuk = false; while (p.length && x) { if (p[p.length - 1] === ">") { p.pop(); cocuk = true; continue; }
      if (basit(x, p[p.length - 1])) { p.pop(); cocuk = false; } else if (cocuk) return false; x = x.parentNode; } return !p.length; };
  const hepsi = (k) => k.cocuk.flatMap((c) => [c, ...hepsi(c)]);
  const bul = (sec, k) => hepsi(k || D.govde).find((x) => uy(x, sec)) || null;
  const bulHepsi = (sec, k) => hepsi(k || D.govde).filter((x) => uy(x, sec));
  D.govde = yeni("body");
  D.hak = D.govde.appendChild(yeni("button", "st-hak")); D.hak.setAttribute("id", "hak"); D.hak.setAttribute("data-hak", "?");
  D.hakYazi = D.hak.appendChild(yeni("span")); D.hakYazi.setAttribute("id", "hak-yazi");
  const ana = D.govde.appendChild(yeni("section"));
  const bas = ana.appendChild(yeni("div", "ekran-bas")); D.yeniBtn = bas.appendChild(yeni("a", "btn btn-ana gb-yeni")); D.yeniBtn.setAttribute("data-birincil", "");
  D.adim = bas.appendChild(yeni("div", "gb-adim")); D.adim.setAttribute("id", "gb-adim");
  D.durum = ana.appendChild(yeni("p", "ck-gizli")); D.durum.setAttribute("id", "gb-durum");
  /* statik Başlarken (HTML ile aynı yapı) */
  D.basla = ana.appendChild(yeni("section", "ck-kart gb-basla")); D.basla.setAttribute("id", "gb-basla");
  const kb = D.basla.appendChild(yeni("div", "ck-kart__bas")); D.gizle = kb.appendChild(yeni("button", "btn btn-metin btn-kucuk")); D.gizle.setAttribute("id", "gb-basla-gizle");
  const gv = D.basla.appendChild(yeni("div", "ck-kart__govde")); const il = gv.appendChild(yeni("div", "gb-basla-ilerleme"));
  D.say = il.appendChild(yeni("span", "ck-ilerleme-metin")); D.say.setAttribute("id", "gb-basla-say");
  D.cubuk = il.appendChild(yeni("progress", "ck-ilerleme")); D.cubuk.setAttribute("id", "gb-basla-cubuk");
  const ol = gv.appendChild(yeni("ol", "rows gb-basla-adimlar")); D.satir = {};
  for (const ad of ["ses", "bag", "icerik", "radar"]) { const li = ol.appendChild(yeni("li", "rw gb-basla-adim")); li.setAttribute("data-adim", ad); D.satir[ad] = li;
    li.ad = li.appendChild(yeni("span", "rw-t gb-basla-ad")); const sg = li.appendChild(yeni("span", "rw-x gb-basla-sag")); sg.appendChild(yeni("span", "ck-rozet ck-rozet--ok")); li.git = sg.appendChild(yeni("a", "gb-basla-git")); }
  D.olustur = ana.appendChild(yeni("section", "gb-olustur")); D.olustur.setAttribute("id", "olustur");
  D.izgara = ana.appendChild(yeni("div", "ck-izgara ck-izgara--2 gb-izgara")); D.kart = {};
  D.yigin = D.izgara.appendChild(yeni("div", "gb-yigin"));
  for (const [id, h, ad] of [["gb-taslak", "gb-h-taslak", "taslak"], ["gb-bag", "gb-h-bag", "bag"], ["gb-radar", "gb-radar-b", "radar"]]) {
    const kart = (ad === "taslak" ? D.izgara : D.yigin).appendChild(yeni("section", "ck-kart gb-kart")); D.kart[ad] = kart;
    const kb2 = kart.appendChild(yeni("div", "ck-kart__bas")); const hh = kb2.appendChild(yeni("h2", "ck-kart__baslik")); hh.setAttribute("id", h); kart.bag = kb2.appendChild(yeni("a", "btn btn-metin btn-kucuk gb-git"));
    const g = kart.appendChild(yeni("div", "ck-kart__govde")); g.setAttribute("id", id); g.setAttribute("aria-busy", "true");
  }
  D.hapYaz = (veri, ust) => { D.hak.setAttribute("data-hak", veri); D.hakYazi.textContent = ust;
    Object.defineProperty(D.hakYazi, "firstChild", { configurable: true, get: () => ({ nodeType: 3, nodeValue: ust }) }); };
  return { D, yeni, $: (sec, k) => bul(sec, k), $$: (sec, k) => bulHepsi(sec, k) };
}
const ROZET = { bagli: ["rozet rozet-ok", "Bağlı"], yok: ["rozet rozet-notr", "Bağlı değil"], yenile: ["rozet rozet-uyari", "Yetki yenilenmeli"], hazir: ["rozet rozet-uyari", "Yakında"] };
const BAG_YOK = { linkedin: { s: "yok" }, instagram: { s: "yok" } }, BAG_VAR = { linkedin: { s: "bagli" }, instagram: { s: "yok" } };
const SES_VAR = { _s: 200, ok: true, voice: { sector: "agency", tones: ["samimi"], samples: [], banned: [] } }, SES_YOK = { _s: 200, ok: true, voice: null };
const RADAR_BOS = { _s: 200, ok: true, limits: { max: 3, used: 0 }, ozet: { firma: 0, yeni7: 0, firmalar: [] } };
const RADAR_DOLU = { _s: 200, ok: true, limits: { max: 5, used: 1 }, ozet: { firma: 1, yeni7: 2, firmalar: [{ id: 1, ad: "Örnek", yeni7: 2 }] } };
const DEMO = { plan: "demo", left: 4, month: { linkedin_blog: { used: 0, limit: 4 }, video_gorsel: { used: 0, limit: 1 } } };
const DEMO_KUL = { plan: "demo", left: 3, month: { linkedin_blog: { used: 1, limit: 4 }, video_gorsel: { used: 0, limit: 1 } } };
const BITTI = { plan: "demo", left: 0, trial_ended: true, month: { linkedin_blog: { used: 4, limit: 4 } } };

function kur({ kok: kok0 = {}, gbn = "", bayrak = null, taslak = [], bag = BAG_YOK, ses = SES_YOK, radar = RADAR_BOS, kullanici = {}, sahip = "42", dil = "tr" } = {}) {
  const { D, yeni, $, $$ } = sahteDom();
  const depoV = {}; if (gbn) depoV["smc-gb-n"] = gbn; if (bayrak) depoV["smc-gb-basla"] = bayrak;
  const depoL = { getItem: (k) => (k in depoV ? depoV[k] : null), setItem: (k, v) => { depoV[k] = String(v); }, removeItem: (k) => { delete depoV[k]; } };
  const kok = { ozn: { ...kok0 }, setAttribute(k, v) { this.ozn[k] = String(v); }, removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; }, getAttribute(k) { return this.ozn[k] ?? null; } };
  const belge = { documentElement: kok, get activeElement() { return D.odak || D.govde; }, addEventListener: () => {} };
  let bekleyen = [], hakCb = [], sayac = [], sayac3 = [];
  const istekler = [], tostlar = [];
  const sozVer = (j) => new Promise((ok) => bekleyen.push(() => ok(typeof j === "function" ? j() : { ...j })));
  const ctx = {
    window: { ck: { toast: (o) => { tostlar.push(o); return { kapat() {}, el: null }; } } },
    dil, ORNEK: false, MOCKHOST: false, SAYFA: "genel", KULLANICI: kullanici, SAHIP_ID: sahip, liste: [], bag: {}, bagP: ["linkedin", "instagram"], BAGAD: { linkedin: "LinkedIn", instagram: "Instagram" },
    ROZET, PIKON: { linkedin: [], instagram: [] }, $, $$, setTimeout, document: belge,
    zaman: (f, ms) => { if (ms === 800) sayac.push(f); else if (ms === 3000) sayac3.push(f); else setTimeout(f, ms); },
    el: (tag, cls, txt, ozn) => { const e = yeni(tag, cls); if (txt != null) e.textContent = txt; for (const k in ozn || {}) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => { const m = dil === "en" ? EN[s] || s : s; return p ? m.replace(/\{(\w+)\}/g, (x, k) => p[k]) : m; }, ikonYap: () => yeni("svg", "ikon"),
    yol: (k) => "/" + k, studyoHref: () => "", padAd: () => "Video", tarih: () => "21 Aralık 2026", goreTarih: () => ({ metin: "Bugün 14:20", tam: "24 Aralık 2026 14:20", iso: "2026-12-24T11:20:00.000Z" }),  kalanGun: () => "Silinmesine 2 gün", bugunSilinir: () => false, silinmeBilgi: () => ({ metin: "Silinmesine 2 gün", tam: "27 Aralık 2026 14:20", iso: "2026-12-27T11:20:00.000Z", bugun: false }),
    kotaAl: (cb) => hakCb.push(cb),
    bosMu: (b) => b.getAttribute("aria-busy") === "true", mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    ekran: () => {}, oturumBitti: () => { ctx.oturum = true; }, hataGoster: () => {}, depo: () => depoL, SON_HATA: null,
    ornekListe: () => [], ornekBag: () => {}, radarOrnek: () => ({}),
    taslakGetir: () => sozVer({ _s: 200, drafts: taslak }).then((j) => { ctx.liste = j.drafts || []; return j; }),
    baglarGetir: () => sozVer({ _s: 200 }).then((j) => { ctx.bag = { ...bag }; return j; }),
    istek: (yol) => { istekler.push(yol); return sozVer(yol === "/app/voice" ? ses : yol === "/app/radar?ozet=1" ? radar : { _s: 404 }); },
  };
  vm.runInNewContext(BOLUM + "\n" + KOD + "\n" + GENEL + "\nthis.genelYukle=genelYukle;this.gbNYaz=gbNYaz;this.gbAdimCiz=gbAdimCiz;", ctx);
  const coz = async () => { while (bekleyen.length) { const b = bekleyen; bekleyen = []; b.forEach((f) => f()); await new Promise((r) => setTimeout(r, 5)); } };
  const hak = (r, veri, ust) => { D.hapYaz(veri, ust); hakCb.splice(0).forEach((f) => f(r)); };
  const durum = () => Object.fromEntries(Object.entries(D.satir).filter(([, li]) => !li.hidden && li.getAttribute("data-durum")).map(([ad, li]) => [ad, li.getAttribute("data-durum")]));
  const birincil = () => { const l = []; const gez = (e) => { if (e.hasAttribute && e.hasAttribute("data-birincil")) l.push(e); e.cocuk.forEach(gez); }; gez(D.govde); return l; };
  const acik = () => kok.getAttribute("data-gb-basla") === "1";
  const ipucu = () => (depoV["smc-gb-n"] || "").split(",")[6] || "";
  return { ctx, D, $, coz, hak, durum, birincil, acik, ipucu, depoV, kok, istekler, tostlar, sure3: () => sayac3.splice(0).forEach((f) => f()) };
}


const SAAT = 1766575200000; // sabit an (göreli tarih saplanır)
const F = (o) => ({ son_tarama: SAAT, son_hata: "", ...o });
const RADAR = (firmalar, ek = {}) => ({ _s: 200, ok: true, limits: { max: 5, used: firmalar.length }, ozet: { firma: firmalar.length, rakip: firmalar.reduce((a, f) => a + (f.rakip | 0), 0), yeni7: firmalar.reduce((a, f) => a + (f.yeni7 | 0), 0), firmalar, ...ek } });
const IKI = RADAR([F({ id: 1, ad: "Örnek Ajans", rakip: 3, yeni7: 3, son_tarama: SAAT - 2 * 36e5 }), F({ id: 2, ad: "Kuzey Dijital", rakip: 2, yeni7: 0, son_tarama: SAAT - 5 * 36e5 })]);
const DORT = RADAR([F({ id: 1, ad: "Batı Yazılım", rakip: 1, yeni7: 0, son_tarama: SAAT - 30 * 36e5 }), F({ id: 2, ad: "Anadolu Kurumsal Danışmanlık", rakip: 6, yeni7: 19 }),
  F({ id: 3, ad: "Kuzey Dijital", rakip: 3, yeni7: 7, son_hata: "bos" }), F({ id: 4, ad: "Güney Medya", rakip: 1, yeni7: 1 })]);
function radarKur(radar, dil = "tr", loc) {
  const S = kur({ taslak: [{ id: 1, konu: "A", p: "linkedin", tarih: "x" }], bag: BAG_VAR, ses: SES_VAR, radar, dil });
  S.tarihler = [];
  S.ctx.goreTarih = (ms) => { if (typeof ms !== "number") return { metin: "Bugün 14:20", tam: "t", iso: "i" }; S.tarihler.push(ms); return { metin: dil === "en" ? "Today 14:20" : "Bugün 14:20", tam: "24 Aralık 2026 14:20", iso: new Date(ms).toISOString() }; };
  if (loc) S.ctx.LOC = () => loc;
  return S;
}
const metin = (e) => (e ? e.textContent : null);
const satirlar = (S) => { const ul = S.$("#gb-radar ul"); return ul ? ul.cocuk : []; };
const bagHepsi = (k) => { const l = []; const gez = (e) => { if (e.tagName === "A") l.push(e); e.cocuk.forEach(gez); }; gez(k); return l; };
const rozetler = (k) => { const l = []; const gez = (e) => { if (e.classList && (e.classList.contains("rozet") || e.classList.contains("ck-rozet"))) l.push(e); e.cocuk.forEach(gez); }; gez(k); return l; };

for (const [dil, B] of [["tr", { etiket: "Son 7 günde yeni içerik", y3: "Rakiplerinden 3 yeni", yok: "Yeni içerik yok", r3: "3 rakip", r2: "2 rakip", son: "Son tarama ", bugun: "bugün 14:20" }],
  ["en", { etiket: "New content in the last 7 days", y3: "3 new from competitors", yok: "No new content", r3: "3 competitors", r2: "2 competitors", son: "Last scan ", bugun: "today 14:20" }]]) {
  test(`gbux9 dolu ${dil}: tekil ck-kpi (--ana yok) + satır firma/rakip + sağda düz metin; 0 rozeti yok; satırlar bağlantı değil; Son tarama göreli`, async () => {
    const S = radarKur(IKI, dil); S.ctx.genelYukle(); await S.coz();
    const k = S.$("#gb-radar");
    assert.equal(k.getAttribute("aria-busy"), null);
    /* VR-E1-2: tekil KPI, eski tekrar eden .ince satırı yok */
    const kpi = S.$("#gb-radar > dl.ck-kpi"); assert.ok(kpi, "dl.ck-kpi");
    assert.equal(kpi.classList.contains("ck-kpi--ana"), false); assert.equal(S.$("#gb-radar .ck-kpi-grup"), null, "tekil, grup değil");
    assert.equal(metin(S.$(".ck-kpi__etiket", kpi)), B.etiket); assert.equal(S.$(".ck-kpi__etiket", kpi).tagName, "DT");
    assert.equal(metin(S.$(".ck-kpi__deger", kpi)), "3"); assert.equal(S.$(".ck-kpi__deger", kpi).tagName, "DD");
    assert.equal(S.$("#gb-radar .ince"), null, "tekrar eden 'Son 7 gün: …' satırı kalktı");
    assert.equal(k.cocuk[0], kpi, "KPI kartın ilk öğesi (başlıktan hemen sonra)");
    /* VR-E1-1: firma + rakip sayısı, sağda rakiplerden gelen yeni */
    const rs = satirlar(S); assert.equal(rs.length, 2);
    assert.deepEqual(rs.map((li) => li.cocuk.map((x) => x.className)), [["rw-b", "rw-x"], ["rw-b", "rw-x"]]);
    assert.deepEqual(rs.map((li) => metin(li.cocuk[0].cocuk[0])), ["Örnek Ajans", "Kuzey Dijital"]);
    assert.deepEqual(rs.map((li) => li.cocuk[0].cocuk[0].tagName), ["SPAN", "SPAN"], "VR-E1-5a: firma satırı bağlantı değil");
    assert.deepEqual(rs.map((li) => li.cocuk[0].cocuk[0].className), ["rw-t", "rw-t"], "gb-konu yok (tıklanır satır görünümü yok)");
    assert.deepEqual(rs.map((li) => metin(S.$(".rw-m", li))), [B.r3, B.r2]);
    assert.deepEqual(rs.map((li) => metin(li.cocuk[1])), [B.y3, B.yok]);
    assert.equal(rs[0].cocuk[1].hasAttribute("data-gb-sifir"), false); assert.equal(rs[1].cocuk[1].hasAttribute("data-gb-sifir"), true);
    /* VR-E1-4: sayı rozet değil; sıfır için rozet yok */
    assert.deepEqual(rozetler(k), [], "durum yokken kartta hiç rozet yok");
    assert.deepEqual(bagHepsi(k), [], "kart gövdesinde bağlantı yok; tek bağlantı başlıktaki Radara git");
    /* VR-E1-3: tazelik, en yeni son_tarama */
    const alt = S.$("#gb-radar > p.gb-radar-alt"); assert.ok(alt);
    assert.equal(metin(alt), B.son + B.bugun);
    const tm = S.$("time", alt); assert.equal(tm.getAttribute("datetime"), new Date(SAAT - 2 * 36e5).toISOString()); assert.equal(tm.getAttribute("title"), "24 Aralık 2026 14:20");
    assert.deepEqual(S.tarihler, [SAAT - 2 * 36e5], "en yeni tarama (en büyük son_tarama) okunur");
    assert.equal(k.cocuk[k.cocuk.length - 1], alt, "tazelik kartın en altında");
  });
}

test("gbux9 4 firma: sırayla en çok yeni olan 3 firma, '+1 firma daha'; tek durum rozeti 'Kaynak bulunamadı' (metada), 'Tarama hatası' yok; tekil '1 rakip'", async () => {
  const S = radarKur(DORT); S.ctx.genelYukle(); await S.coz();
  const rs = satirlar(S);
  assert.deepEqual(rs.map((li) => metin(li.cocuk[0].cocuk[0])), ["Anadolu Kurumsal Danışmanlık", "Kuzey Dijital", "Güney Medya"]);
  assert.deepEqual(rs.map((li) => metin(li.cocuk[1])), ["Rakiplerinden 19 yeni", "Rakiplerinden 7 yeni", "Rakiplerinden 1 yeni"]);
  assert.equal(metin(S.$(".ck-kpi__deger")), "27");
  const rz = rozetler(S.$("#gb-radar")); assert.equal(rz.length, 1);
  assert.equal(metin(rz[0]), "Kaynak bulunamadı"); assert.equal(rz[0].className, "rozet rozet-hata");
  assert.equal(rz[0].parentNode.className, "rw-m", "rozet sağ sütunda değil, firmanın altında");
  assert.equal(metin(S.$(".rw-m", rs[2])), "1 rakip");
  assert.equal(metin(S.$("#gb-radar > p.gb-radar-alt").cocuk[0]), "+1 firma daha");
  assert.doesNotMatch(S.$("#gb-radar").textContent, /Tarama hatası|\d+ yeni içerik/);
  /* EN */
  const E = radarKur(DORT, "en"); E.ctx.genelYukle(); await E.coz();
  assert.equal(metin(E.$("#gb-radar > p.gb-radar-alt").cocuk[0]), "+1 more company");
  assert.equal(metin(rozetler(E.$("#gb-radar"))[0]), "Source not found");
  assert.equal(metin(E.$(".rw-m", satirlar(E)[2])), "1 competitor");
  /* 5 firma → +2; 3 firma → ek satır yok */
  const bes = RADAR([...DORT.ozet.firmalar, F({ id: 5, ad: "Doğu", rakip: 2, yeni7: 0 })]);
  const C = radarKur(bes); C.ctx.genelYukle(); await C.coz();
  assert.equal(metin(C.$("#gb-radar > p.gb-radar-alt").cocuk[0]), "+2 firma daha");
  const uc = RADAR(DORT.ozet.firmalar.slice(1));
  const U = radarKur(uc); U.ctx.genelYukle(); await U.coz();
  assert.equal(U.$("#gb-radar > p.gb-radar-alt").cocuk.length, 1, "yalnız tazelik");
  /* sunucu firma sayısı listeden büyükse (o.firma) yine sayılır */
  const eksik = RADAR(DORT.ozet.firmalar.slice(0, 3), { firma: 6 });
  const X = radarKur(eksik); X.ctx.genelYukle(); await X.coz();
  assert.equal(metin(X.$("#gb-radar > p.gb-radar-alt").cocuk[0]), "+3 firma daha");
});

test("gbux9 hepsi sıfır (taranmış): KPI 0, her satır 'Yeni içerik yok' (rozet yok); rakip alanı yoksa meta yok", async () => {
  const S = radarKur(RADAR([F({ id: 1, ad: "A", rakip: 2, yeni7: 0 }), F({ id: 2, ad: "B", yeni7: 0 })]));
  S.ctx.genelYukle(); await S.coz();
  assert.equal(metin(S.$(".ck-kpi__deger")), "0");
  assert.deepEqual(satirlar(S).map((li) => metin(li.cocuk[1])), ["Yeni içerik yok", "Yeni içerik yok"]);
  assert.deepEqual(satirlar(S).map((li) => li.cocuk[1].hasAttribute("data-gb-sifir")), [true, true]);
  assert.deepEqual(rozetler(S.$("#gb-radar")), []);
  assert.equal(metin(S.$("#gb-radar > p.gb-radar-alt")), "Son tarama bugün 14:20");
  assert.equal(S.$(".rw-m", satirlar(S)[1]), null, "rakip sayısı bilinmiyorsa '0 rakip' yazılmaz");
});

test("gbux9 inceleme 1: hiç taranmamış firma satırında 'Henüz taranmadı' (sıfır görünümü); hiçbiri taranmadıysa KPI '0' çizilmez, alt satırda tekrar yok", async () => {
  const S = radarKur(RADAR([F({ id: 1, ad: "A", rakip: 2, yeni7: 0, son_tarama: 0 }), F({ id: 2, ad: "B", rakip: 0, yeni7: 0, son_tarama: 0 })]));
  S.ctx.genelYukle(); await S.coz();
  assert.equal(S.$("#gb-radar .ck-kpi"), null, "taranmamışken '0' toplamı yok");
  assert.deepEqual(satirlar(S).map((li) => metin(li.cocuk[1])), ["Henüz taranmadı", "Henüz taranmadı"]);
  assert.deepEqual(satirlar(S).map((li) => li.cocuk[1].hasAttribute("data-gb-sifir")), [true, true]);
  assert.equal(S.$("#gb-radar > p.gb-radar-alt"), null, "satırlar söylüyor; alt satır boşsa eklenmez"); assert.deepEqual(S.tarihler, []);
  assert.doesNotMatch(S.$("#gb-radar").textContent, /Yeni içerik yok/);
  /* karışık: biri taranmış, biri değil → satırlar ayrı ayrı doğru, alt satır en yeni taramayı söyler */
  const K = radarKur(RADAR([F({ id: 1, ad: "A", rakip: 2, yeni7: 0 }), F({ id: 2, ad: "B", rakip: 1, yeni7: 0, son_tarama: 0 })]));
  K.ctx.genelYukle(); await K.coz();
  assert.equal(metin(K.$(".ck-kpi__deger")), "0");
  assert.deepEqual(satirlar(K).map((li) => metin(li.cocuk[1])), ["Yeni içerik yok", "Henüz taranmadı"]);
  assert.equal(metin(K.$("#gb-radar > p.gb-radar-alt")), "Son tarama bugün 14:20");
  /* 4 firma hiç taranmamış: alt satırda yalnız '+1 firma daha' */
  const D4 = radarKur(RADAR(["A", "B", "C", "D"].map((ad, i) => F({ id: i + 1, ad, rakip: 1, yeni7: 0, son_tarama: 0 }))));
  D4.ctx.genelYukle(); await D4.coz();
  assert.equal(metin(D4.$("#gb-radar > p.gb-radar-alt")), "+1 firma daha");
  /* firma listesi boş ama firma sayısı var: alt satır yine 'Henüz taranmadı' */
  const L = radarKur(RADAR([], { firma: 2 })); L.ctx.genelYukle(); await L.coz();
  assert.equal(metin(L.$("#gb-radar > p.gb-radar-alt")), "Henüz taranmadı");
  /* EN */
  const E = radarKur(RADAR([F({ id: 1, ad: "A", rakip: 1, yeni7: 0, son_tarama: 0 })]), "en"); E.ctx.genelYukle(); await E.coz();
  assert.equal(metin(satirlar(E)[0].cocuk[1]), "Not scanned yet"); assert.equal(E.$("#gb-radar .ck-kpi"), null);
});

test("gbux9 inceleme 2: eşit yenide kaynağı bulunamayan firma önce; ilk 3'te hatalı yoksa 3. satırın yerini alır ('+n firma daha' aynı kalır)", async () => {
  const esit = RADAR([F({ id: 1, ad: "A", rakip: 1, yeni7: 0 }), F({ id: 2, ad: "B", rakip: 1, yeni7: 0, son_hata: "bos" })]);
  const S = radarKur(esit); S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(satirlar(S).map((li) => metin(li.cocuk[0].cocuk[0])), ["B", "A"]);
  const dort = RADAR([F({ id: 1, ad: "A", rakip: 1, yeni7: 9 }), F({ id: 2, ad: "B", rakip: 1, yeni7: 5 }), F({ id: 3, ad: "C", rakip: 1, yeni7: 2 }), F({ id: 4, ad: "D", rakip: 2, yeni7: 0, son_hata: "bos" })]);
  const D4 = radarKur(dort); D4.ctx.genelYukle(); await D4.coz();
  assert.deepEqual(satirlar(D4).map((li) => metin(li.cocuk[0].cocuk[0])), ["A", "B", "D"]);
  assert.equal(metin(rozetler(D4.$("#gb-radar"))[0]), "Kaynak bulunamadı");
  assert.equal(metin(D4.$("#gb-radar > p.gb-radar-alt").cocuk[0]), "+1 firma daha");
  assert.equal(metin(D4.$(".ck-kpi__deger")), "16", "KPI toplamı sunucudan; satır seçimi değiştirmez");
  /* hatalı zaten ilk 3'teyse sıra yalnız yeniye göre (DORT) */
  const N = radarKur(DORT); N.ctx.genelYukle(); await N.coz();
  assert.deepEqual(satirlar(N).map((li) => metin(li.cocuk[0].cocuk[0])), ["Anadolu Kurumsal Danışmanlık", "Kuzey Dijital", "Güney Medya"]);
});

test("gbux9 sayılar yerel biçimde (TR 1.204 / EN 1,204); LOC yoksa düz sayı", async () => {
  const buyuk = RADAR([F({ id: 1, ad: "A", rakip: 1200, yeni7: 1000 }), F({ id: 2, ad: "B", rakip: 3, yeni7: 204 })]);
  const T = radarKur(buyuk, "tr", "tr-TR"); T.ctx.genelYukle(); await T.coz();
  assert.equal(metin(T.$(".ck-kpi__deger")), "1.204"); assert.equal(metin(satirlar(T)[0].cocuk[1]), "Rakiplerinden 1.000 yeni"); assert.equal(metin(T.$(".rw-m", satirlar(T)[0])), "1.200 rakip");
  const E = radarKur(buyuk, "en", "en-GB"); E.ctx.genelYukle(); await E.coz();
  assert.equal(metin(E.$(".ck-kpi__deger")), "1,204"); assert.equal(metin(satirlar(E)[0].cocuk[1]), "1,000 new from competitors");
  const N = radarKur(buyuk); N.ctx.genelYukle(); await N.coz();
  assert.equal(metin(N.$(".ck-kpi__deger")), "1204");
});

test("gbux9 gbKucukBas: göreli tarihin ilk harfi cümle içinde küçülür (Bugün→bugün, Dün→dün, Today→today); sayıyla başlayan dokunulmaz", () => {
  const ctx = { dil: "tr", LOC: () => "tr-TR" }; vm.runInNewContext(kes("function gbKucukBas(m)", "function radarKart(") + "\nthis.f=gbKucukBas;", ctx);
  assert.equal(ctx.f("Bugün 14:20"), "bugün 14:20"); assert.equal(ctx.f("Dün"), "dün"); assert.equal(ctx.f("2 gün önce"), "2 gün önce"); assert.equal(ctx.f("17 Ara"), "17 Ara");
  assert.equal(ctx.f("İki"), "iki", "TR yerel küçük harf (İ→i)");
  const en = { dil: "en", LOC: () => "en-GB" }; vm.runInNewContext(kes("function gbKucukBas(m)", "function radarKart(") + "\nthis.f=gbKucukBas;", en);
  assert.equal(en.f("Today 14:20"), "today 14:20"); assert.equal(en.f("Yesterday"), "yesterday");
});

test("gbux9 boş, hata ve bölüm yok durumları değişmedi: boşta KPI/tazelik yok; hatada kart içi uyarı; 404'te kart gizli", async () => {
  const B = radarKur({ _s: 200, ok: true, limits: { max: 3, used: 0 }, ozet: { firma: 0, rakip: 0, yeni7: 0, firmalar: [] } }); B.ctx.genelYukle(); await B.coz();
  assert.ok(B.$("#gb-radar .gb-bos")); assert.equal(B.$("#gb-radar .ck-kpi"), null); assert.equal(B.$("#gb-radar .gb-radar-alt"), null);
  const H = radarKur({ _s: 500, error: "server" }); H.ctx.genelYukle(); await H.coz();
  assert.ok(H.$("#gb-radar .ck-uyari")); assert.equal(H.$("#gb-radar .ck-kpi"), null);
  const Y = radarKur({ _s: 404, error: "not_found" }); Y.ctx.genelYukle(); await Y.coz();
  assert.equal(Y.$("#gb-radar").closest(".gb-kart").hidden, true);
});

test("gbux9 ÖRNEK verisi rakip alanını taşır; satır biçimi gerçek yanıtla aynı", () => {
  const ctx = {}; vm.runInNewContext(kes("function radarOrnek()", "function gbSayi(") + "\nthis.o=radarOrnek();", ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.o.ozet.firmalar.map((f) => [f.rakip, f.yeni7, !!f.son_hata]))), [[3, 3, false], [2, 0, true]]);
  assert.equal(ctx.o.ozet.rakip, 5);
});

/* ---------- HTML, CSS, sözlük ---------- */
for (const [p, bas, git] of [["genel-bakis.html", "Rakip Radarı", "Radara git"], ["en/overview.html", "Competitor Radar", "Open radar"]]) test(`gbux9 HTML ${p}: başlık yalnız '${bas}', tek bağlantı '${git}'; iskelet metin w60 + kpi w40 + 2 satır; ?v f55 / f36`, () => {
  const h = oku(p);
  const kart = h.slice(h.indexOf('<section class="ck-kart gb-kart gb-radar"'), h.indexOf("</section>", h.indexOf('<section class="ck-kart gb-kart gb-radar"')));
  assert.ok(kart.includes(`<h2 class="ck-kart__baslik" id="gb-radar-b">${bas}</h2>`));
  assert.doesNotMatch(kart, /son 7 gün|last 7 days|·/i, "başlıkta dönem ve ayraç yok (KPI etiketi söylüyor)");
  assert.equal((kart.match(/<a /g) || []).length, 1); assert.ok(kart.includes(`>${git}</a>`));
  const g = kart.match(/<div class="ck-kart__govde" id="gb-radar" aria-busy="true">([\s\S]*?)<\/div>/)[1];
  assert.deepEqual([...g.matchAll(/class="([^"]+)"/g)].map((m) => m[1]),
    ["ck-iskelet ck-iskelet--metin ck-iskelet--w60", "ck-iskelet ck-iskelet--kpi ck-iskelet--w40", "ck-iskelet ck-iskelet--satir", "ck-iskelet ck-iskelet--satir ck-iskelet--w80"]);
  assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f72">'));
  assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f107" defer></script>'));
  assert.doesNotMatch(h, /smc-hesap\.js\?v=f5[34]"|smc-hesap\.css\?v=f3[45]"/);
});

test("gbux9 CSS: KPI'nın kendi kutusu kalkar; satır iki sütun (minmax(0,1fr) auto); sağ metin tabular-nums, sağa yaslı, dengeli kırılır; sıfır --ink3; alt satır --ck-mute; amber yok", () => {
  for (const k of ['body[data-sayfa="genel"] #gb-radar>.ck-kpi{gap:var(--s0);padding:0;border:0;border-radius:0;background:none}',
    'body[data-sayfa="genel"] #gb-radar .gb-rows>.rw{grid-template-columns:minmax(0,1fr) auto;padding-block:var(--s2)}',
    'body[data-sayfa="genel"] #gb-radar .gb-rows .rw-x{display:block;max-inline-size:12em;color:var(--ink);font:var(--t-14);text-align:end;text-wrap:balance;font-variant-numeric:tabular-nums}',
    'body[data-sayfa="genel"] #gb-radar .gb-rows .rw-x[data-gb-sifir]{color:var(--ink3)}',
    'body[data-sayfa="genel"] #gb-radar .gb-rows .rw-m>.rozet::before{content:none}',
    'body[data-sayfa="genel"] #gb-radar>.gb-radar-alt{display:flex;flex-wrap:wrap;column-gap:var(--s1);margin:0;color:var(--ck-mute);font:var(--t-12)}',
    'body[data-sayfa="genel"] #gb-radar>.gb-radar-alt>*+*::before{content:"·";content:"·" / "";margin-inline-end:var(--s1)}',
    '@media (max-width:480px){body[data-sayfa="genel"] #gb-radar .gb-rows .rw-x{max-inline-size:8em}}',
    /* inceleme 4: forced-colors'ta rozet kenarı (ayraç yok) */
    '@media (forced-colors:active){body[data-sayfa="genel"] #gb-radar .gb-rows .rw-m>.rozet{border:1px solid CanvasText}}',
    /* VR-E5-3: iskelet nihai boyda (2 satırlı kartla aynı yükseklik; ölçüm 277 = 277 px) */
    'body[data-sayfa="genel"] .gb-kart>#gb-radar[aria-busy="true"]{gap:1px;padding-block:var(--s2) calc(var(--ck-s16) + var(--ck-s12) + var(--ck-lh-12))}',
    'body[data-sayfa="genel"] .gb-kart>#gb-radar[aria-busy="true"]>.ck-iskelet--kpi{height:var(--ck-lh-24);margin-block-start:calc(var(--s0) - 1px)}',
    'body[data-sayfa="genel"] .gb-kart>#gb-radar[aria-busy="true"]>.ck-iskelet--satir{height:calc(var(--ck-lh-14) + var(--s0) + var(--ck-lh-13) + 2 * var(--s2))}']) assert.ok(SH.includes(k), k);
  const blok = SH.slice(SH.indexOf("/* gbux9 (24.12)"), SH.indexOf("@media (max-width:480px){body[data-sayfa=\"genel\"] #gb-radar"));
  assert.ok(blok.length > 200);
  assert.doesNotMatch(blok.replace(/\/\*[\s\S]*?\*\//g, ""), /--accent|--brand|--marka|amber|ck-kpi--ana/);
  for (const sat of blok.split("\n").filter((x) => x.includes("{") && /^[b@]/.test(x))) assert.match(sat, /^body\[data-sayfa="genel"\] (#gb-radar|\.gb-kart>#gb-radar)/, sat);
  /* gbux7'nin ortak satır ailesi ve Başlarken kipindeki --olcu daraltması korunur (B5: Bekleyenler ile aynı ölçü) */
  assert.ok(SH.includes('>.gb-radar .gb-rows{max-inline-size:var(--olcu)}'));
  assert.ok(SH.includes('>.gb-bekle .gb-rows{max-inline-size:var(--olcu)}'));
});

test("gbux9 sözlük: kartın her dizesi EN'de eşli; eski 'Son 7 gün', '{n} yeni içerik', '1 yeni içerik', 'Tarama hatası' anahtarları kalktı; terimler rakip-radar sayfasındakiyle aynı", () => {
  const anahtar = [...RADAR_KOD.matchAll(/(?<![\w$])t\('([^']+)'/g)].map((m) => m[1]);
  for (const k of ["Son 7 günde yeni içerik", "Rakiplerinden {n} yeni", "{n} rakip", "1 rakip", "Kaynak bulunamadı", "+{n} firma daha", "+1 firma daha", "Son tarama", "Henüz taranmadı", "Yeni içerik yok"]) assert.ok(anahtar.includes(k), k);
  for (const k of anahtar) assert.ok(EN[k], "EN: " + k);
  for (const k of ["Son 7 gün", "{n} yeni içerik", "1 yeni içerik", "Tarama hatası"]) { assert.equal(k in EN, false, k); assert.equal(anahtar.includes(k), false, k); }
  assert.equal(EN["{n} rakip"], "{n} competitors"); assert.equal(EN["1 rakip"], "1 competitor");
  /* rakip-radar sayfasıyla aynı terim (TR + EN) */
  const RR = oku("assets/rakip-radar.js");
  /* rrux13 (UX-4): radar rozeti yalnız terim ("Kaynak bulunamadı"), neden rozetin ardında düz metin — genel bakış kartıyla birebir aynı */
  assert.ok(RR.includes("L('Kaynak bulunamadı','Source not found')")); assert.equal(EN["Kaynak bulunamadı"], "Source not found");
  assert.ok(RR.includes("L('Son tarama ','Last scan ')")); assert.equal(EN["Son tarama"], "Last scan");
  assert.ok(RR.includes("L('Henüz taranmadı','Not scanned yet')")); assert.equal(EN["Henüz taranmadı"], "Not scanned yet");
});

test("gbux9 dürüstlük ve kapsam: kart LinkedIn/Instagram otomatik taramasından söz etmez (RADAR_LI kapalı olabilir); Viral, kilitliMi, fiyat/ödeme ve hak metni yok", () => {
  const enMetin = [...RADAR_KOD.matchAll(/(?<![\w$])t\('([^']+)'/g)].map((m) => EN[m[1]] || "").join(" ");
  assert.doesNotMatch(RADAR_KOD.replace(/\/\*[\s\S]*?\*\//g, "") + " " + enMetin, /linkedin|instagram|otomatik|automatic|RADAR_LI/i);
  assert.doesNotMatch(RADAR_KOD, /viral|kilitliMi|fiyat|odeme|ödeme|smcHak/i);
});
