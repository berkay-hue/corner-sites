// node --test src/smc-genel-gbux7.test.mjs — gbux7 Genel bakış satır ailesi ve dürüst tarih (gbux/YOL.md §1 gbux7 + gbux6 "Sonraki iş" EK). Ağ yok.
// 1) goreTarih (gerçek fonksiyon vm'de, sabit saat): "Bugün 14:20", "Dün", "2 gün önce" (TR "evvelsi gün" değil), 7+ gün kısa tarih, başka yıl
//    yıl eki, gelecek bugün sayılır, geçersizde null; tam tarih ve ISO ayrı (TR + EN). tarih() değişmedi.
// 2) Satırlar (gerçek gbTaslakCiz / gbBagCiz / radarKart vm'de): .rows > .rw; taslakta .rw-t başlık + .rw-m meta (tür · <time> · silinme
//    süresi), nötr tür rozeti yok, yalnız "Bugün silinecek" data-gb-bugun; meta bağlantının açıklaması; liste altında Geçmiş sayfasındaki
//    saklama cümlesi (TR + EN, yeni dize yok); hesap .rw-i/.rw-t/.rw-x; radar .rw-t/.rw-x.
// 3) CSS: satır ailesi Genel bakış kapsamında; meta 13 px --ink3; yalnız bugün silinecek --warn; başlık en çok 2 satır; iskelet satırı yeni boyda;
//    studyo.css .rows/.rw değişmedi.
// 4) EK: deneme bu açılışta bittiyse Oluştur ızgarası kalkmaz (ipucu "0" yazılır, sonraki açılışta ilk boyamadan gizli); data-gb-alt yok.
// 5) EN silinme süresi eşli: "Expires in {n} days" / "Expires in 1 day" / "Expires today" (inceleme B3); ?v; kapsam dışı dosyalar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css"), SC = oku("assets/studyo.css");
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i > 0 && j > i, bas); return HESAP.slice(i, j); };
const GENEL = kes("function kartBitir(k)", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const KOD = kes("var SON_HATA=null", "function hataSun(");
const BOLUM = kes("function bolumYok(j)", "\n");
const EN = vm.runInNewContext("(" + HESAP.match(/var EN=(\{[\s\S]*?\});\n/)[1] + ")");

/* ---------- 1) goreTarih ---------- */
const TARIH = kes("function tarihNesne(s){", "function yol(k)");
function gore(dil, simdi) {
  const S = simdi.getTime();
  class SabitTarih extends Date { constructor(...a) { if (a.length) super(...a); else super(S); } static now() { return S; } }
  const ctx = { dil, Date: SabitTarih, LOC: () => (dil === "en" ? "en-GB" : "tr-TR") };
  vm.runInNewContext(TARIH + "\nthis.goreTarih=goreTarih;this.tarih=tarih;", ctx);
  return ctx;
}
const SIMDI = new Date(2026, 11, 24, 14, 20);
const yerel = (...a) => new Date(...a).getTime();

test("gbux7 goreTarih TR: Bugün saat, Dün, 2 gün önce (evvelsi gün değil), 6 gün önce, 7+ gün kısa tarih, başka yıl yıllı; gelecek bugün; geçersiz null", () => {
  const G = gore("tr", SIMDI);
  const m = (ms) => G.goreTarih(ms).metin;
  assert.equal(m(yerel(2026, 11, 24, 11, 5)), "Bugün 11:05");
  assert.equal(m(yerel(2026, 11, 24, 0, 1)), "Bugün 00:01");
  assert.equal(m(yerel(2026, 11, 23, 23, 59)), "Dün", "takvim günü: 14 saat önce ama dün");
  assert.equal(m(yerel(2026, 11, 22, 18, 0)), "2 gün önce");
  assert.doesNotMatch(m(yerel(2026, 11, 22, 18, 0)), /evvelsi/i);
  assert.equal(m(yerel(2026, 11, 18, 9, 0)), "6 gün önce");
  assert.equal(m(yerel(2026, 11, 17, 9, 0)), "17 Ara");
  assert.equal(m(yerel(2025, 11, 24, 9, 0)), "24 Ara 2025");
  assert.match(m(yerel(2026, 11, 24, 15, 30)), /^Bugün 15:30$/, "saat kayması: gelecek bugün sayılır");
  assert.equal(G.goreTarih("bozuk"), null);
  const x = G.goreTarih(yerel(2026, 11, 24, 11, 5));
  assert.equal(x.tam, "24 Aralık 2026 11:05");
  assert.equal(x.iso, new Date(yerel(2026, 11, 24, 11, 5)).toISOString());
  /* sunucu biçimi (UTC "YYYY-MM-DD HH:MM:SS") tarihNesne ile okunur */
  assert.equal(G.goreTarih("2026-12-24 08:05:00").iso, "2026-12-24T08:05:00.000Z");
  /* tarih() (öteki sayfalar) olduğu gibi */
  assert.equal(G.tarih(yerel(2026, 11, 21, 9, 0)), "21 Aralık 2026");
});

test("gbux7 goreTarih EN: Today time, Yesterday, 2 days ago, short date; full date only in title (no '24 December 2026' in text)", () => {
  const G = gore("en", SIMDI);
  const m = (ms) => G.goreTarih(ms).metin;
  assert.equal(m(yerel(2026, 11, 24, 11, 5)), "Today 11:05");
  assert.equal(m(yerel(2026, 11, 23, 8, 0)), "Yesterday");
  assert.equal(m(yerel(2026, 11, 22, 8, 0)), "2 days ago");
  assert.equal(m(yerel(2026, 11, 17, 8, 0)), "17 Dec");
  for (const ms of [yerel(2026, 11, 24, 11, 5), yerel(2026, 11, 21, 9, 0)]) assert.doesNotMatch(m(ms), /December|2026/);
  assert.match(G.goreTarih(yerel(2026, 11, 24, 11, 5)).tam, /^24 December 2026 11:05$/);
});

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

const OK7 = [{ id: 11, konu: "Yıl sonu", p: "linkedin", tarih: "a" }];

const RADAR_IKI = { _s: 200, ok: true, limits: { max: 5, used: 2 }, ozet: { firma: 2, yeni7: 3, firmalar: [{ id: 1, ad: "Örnek Ajans", yeni7: 3, son_tarama: 1766575200000 }, { id: 2, ad: "Kuzey", yeni7: 0, son_tarama: 1766575200000, son_hata: "bos" }] } };
const TASLAK5 = [
  { id: 5, konu: "Yıl sonu", p: "linkedin", tarih: "t0" }, { id: 4, konu: "", p: "video", tur: "carousel", tarih: "t1" },
  { id: 3, konu: "KPI", p: "blog", tarih: "t2" }, { id: 2, konu: "Reels", p: "instagram", tur: "reels", tarih: "t3" }, { id: 1, konu: "Video", p: "video", tarih: "t4" }];
const GT = { t0: "Bugün 14:20", t1: "Bugün 06:30", t2: "Dün", t3: "2 gün önce", t4: "3 gün önce" };
/* igux9: silinme süresi silinmeBilgi ile (kesin an; "Silinmesine 1 gün" artık üretilmez) — [TR, EN] */
const KG = { t0: ["Silinmesine 3 gün", "Expires in 3 days"], t1: ["Silinmesine 3 gün", "Expires in 3 days"], t2: ["Silinmesine 2 gün", "Expires in 2 days"],
  t3: ["Yarın 09:00’da silinir", "Expires tomorrow at 09:00"], t4: ["Bugün 14:20’de silinir", "Expires today at 14:20"] };
function hazirla(S, dil = "tr") {
  S.ctx.goreTarih = (s) => ({ metin: GT[s], tam: "tam:" + s, iso: "iso:" + s });
  S.ctx.silinmeBilgi = (s) => (KG[s] ? { metin: KG[s][dil === "en" ? 1 : 0], tam: "tamsil:" + s, iso: "isosil:" + s, bugun: s === "t4" } : null);
  S.ctx.kalanGun = (s) => (KG[s] ? KG[s][dil === "en" ? 1 : 0] : ""); S.ctx.bugunSilinir = (s) => s === "t4";
  S.ctx.padAd = (x) => ({ linkedin: "LinkedIn", video: x.tur === "carousel" ? "Karusel" : "Video", blog: "Blog", instagram: "Reels" })[x.p];
  S.ctx.studyoHref = (x) => (x.p === "linkedin" ? "" : "/st?t=" + x.id);
  return S;
}

for (const dil of ["tr", "en"]) {
  test(`gbux7 taslak satırları ${dil}: .rows > .rw, başlık + meta (tür · <time> · silinme), nötr rozet yok, yalnız bugün silinecek işaretli, saklama cümlesi`, async () => {
    const S = hazirla(kur({ taslak: TASLAK5, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_IKI, dil }), dil); S.ctx.genelYukle(); await S.coz();
    const ul = S.$("#gb-taslak ul"); assert.ok(ul); assert.equal(ul.className, "rows gb-rows");
    assert.equal(S.$("#gb-taslak .gb-satir"), null); assert.equal(S.$("#gb-taslak .gb-liste"), null);
    assert.equal(S.$("#gb-taslak .rozet"), null, "tür artık rozet değil");
    assert.equal(ul.cocuk.length, 5);
    ul.cocuk.forEach((li, i) => {
      assert.equal(li.tagName, "LI"); assert.equal(li.className, "rw");
      assert.equal(li.cocuk.length, 1); const gv = li.cocuk[0]; assert.equal(gv.className, "rw-b");
      const [a, m] = gv.cocuk; assert.equal(a.tagName, "A"); assert.deepEqual([...a.classList.s].sort(), ["gb-konu", "rw-t"]);
      assert.equal(m.className, "rw-m"); assert.equal(m.getAttribute("id"), "gb-tm-" + i); assert.equal(a.getAttribute("aria-describedby"), "gb-tm-" + i);
      const x = TASLAK5[i];
      assert.equal(a.getAttribute("href"), x.p === "linkedin" ? "/gecmis" : "/st?t=" + x.id);
      assert.equal(a.getAttribute("title"), x.konu || null, "tam başlık title'da (boşsa yok)");
      assert.equal(m.cocuk.length, 3);
      const [tur, tm, sil] = m.cocuk;
      assert.equal(tur.tagName, "SPAN"); assert.equal(tm.tagName, "TIME"); assert.equal(sil.className, "gb-sil");
      /* igux9 inceleme B8: silinme süresi de <time> — tam an title'da, makine biçimi datetime (Geçmiş ile aynı) */
      assert.deepEqual([sil.tagName, sil.getAttribute("datetime"), sil.getAttribute("title")], ["TIME", "isosil:" + x.tarih, "tamsil:" + x.tarih]);
      assert.equal(tm.textContent, GT[x.tarih]); assert.equal(tm.getAttribute("datetime"), "iso:" + x.tarih); assert.equal(tm.getAttribute("title"), "tam:" + x.tarih);
      const bugun = x.tarih === "t4";
      assert.equal(sil.textContent, KG[x.tarih][dil === "en" ? 1 : 0]);
      assert.equal(sil.hasAttribute("data-gb-bugun"), bugun, "yalnız Bugün silinecek işaretli");
    });
    assert.equal(ul.cocuk[1].cocuk[0].cocuk[0].textContent, dil === "en" ? "Untitled draft" : "Başlıksız taslak");
    assert.deepEqual(ul.cocuk.map((li) => li.cocuk[0].cocuk[1].cocuk[0].textContent), ["LinkedIn", "Karusel", "Blog", "Reels", "Video"]);
    const p = S.$("#gb-taslak > p.gb-sakla"); assert.ok(p); assert.deepEqual([...p.classList.s].sort(), ["gb-sakla", "ince"]);
    assert.equal(p.textContent, dil === "en" ? "Studio drafts are kept for 3 days, then deleted." : "Stüdyo taslakları 3 gün saklanır, sonra silinir.");
    assert.equal(S.$("#gb-taslak").cocuk[1], p, "liste altında");
  });
}

test("gbux7 taslak: tarih okunamazsa <time> çizilmez, süre geçmişse silinme yazılmaz; boş listede saklama cümlesi yok (boş durum zaten söylüyor); ÖRNEK'te süre yok", async () => {
  const S = hazirla(kur({ taslak: [{ id: 9, konu: "A", p: "linkedin", tarih: "x" }], bag: BAG_VAR, ses: SES_VAR, radar: RADAR_IKI }));
  S.ctx.goreTarih = () => null; S.ctx.silinmeBilgi = () => null; S.ctx.genelYukle(); await S.coz();
  const m = S.$("#gb-taslak .rw-m"); assert.equal(m.cocuk.length, 1); assert.equal(m.cocuk[0].textContent, "LinkedIn");
  const B = hazirla(kur({ taslak: [], bag: BAG_VAR, ses: SES_VAR, radar: RADAR_IKI })); B.ctx.genelYukle(); await B.coz();
  assert.equal(B.$("#gb-taslak .gb-sakla"), null); assert.ok(B.$("#gb-taslak .gb-bos"));
  assert.ok(GENEL.includes("kg=ORNEK?null:silinmeBilgi(x.tarih)"), "örnek veride (eski tarihler) silinme süresi yazılmaz");
});

test("gbux7 hesap ve radar satırları: .rows > .rw — hesapta .rw-i ikon + .rw-t ad + .rw-x (rozet/fiil); radarda .rw-t firma + .rw-x", async () => {
  const S = hazirla(kur({ taslak: TASLAK5, bag: { linkedin: { s: "bagli" }, instagram: { s: "yenile" } }, ses: SES_VAR, radar: RADAR_IKI })); S.ctx.genelYukle(); await S.coz();
  const bu = S.$("#gb-bag ul"); assert.equal(bu.className, "rows gb-rows");
  for (const li of bu.cocuk) { assert.deepEqual([...li.classList.s], ["rw", "gb-bag"]); assert.deepEqual(li.cocuk.map((x) => x.className), ["ikon rw-i", "rw-t", "rw-x"]); }
  assert.deepEqual(bu.cocuk.map((li) => li.cocuk[1].textContent), ["LinkedIn", "Instagram"]);
  assert.deepEqual(bu.cocuk[1].cocuk[2].cocuk.map((x) => x.textContent), ["Yetki yenilenmeli", "Yeniden yetkilendir"]);
  const ru = S.$("#gb-radar ul"); assert.equal(ru.className, "rows gb-rows"); assert.equal(ru.cocuk.length, 2);
  /* gbux9: satır .rw-b (firma .rw-t + meta) + .rw-x düz metin; içerik smc-genel-gbux9.test.mjs'te */
  for (const li of ru.cocuk) { assert.equal(li.className, "rw"); assert.deepEqual(li.cocuk.map((x) => x.className), ["rw-b", "rw-x"]); }
  assert.deepEqual(ru.cocuk.map((li) => li.cocuk[1].textContent), ["Rakiplerinden 3 yeni", "Yeni içerik yok"]);
  /* inceleme B6: firma adı 2 satırda kesilebilir; tam ad title'da */
  assert.deepEqual(ru.cocuk.map((li) => li.cocuk[0].cocuk[0].getAttribute("title")), ["Örnek Ajans", "Kuzey"]);
  assert.equal(S.$("#gb-bag .gb-satir") || S.$("#gb-radar .gb-satir") || S.$("#gb-bag .gb-alt") || S.$("#gb-radar .gb-alt"), null);
});

/* ---------- 3) CSS ---------- */
test("gbux7 CSS: satır ailesi Genel bakış kapsamında; meta 13 px --ink3; yalnız bugün silinecek --warn; başlık en çok 2 satır; sağ uç kırılır; iskelet yeni boyda", () => {
  for (const k of ['body[data-sayfa="genel"] .gb-kart .gb-rows>.rw{min-height:calc(var(--dokunma) + 2 * var(--s1));padding-block:var(--s1)}',
    'body[data-sayfa="genel"] #gb-taslak .gb-rows>.rw{padding-block:var(--s2)}',
    'body[data-sayfa="genel"] .gb-kart .gb-rows .rw-t{display:-webkit-box;flex:none;min-height:0;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2}',
    'body[data-sayfa="genel"] .gb-kart .gb-rows .rw-m{display:flex;flex-wrap:wrap;column-gap:var(--s1);color:var(--ink3);font:var(--t-13)}',
    'body[data-sayfa="genel"] .gb-kart .gb-rows .rw-m>*+*::before{content:"·";content:"·" / "";margin-inline-end:var(--s1);color:var(--ink3);font:var(--t-13)}',
    'body[data-sayfa="genel"] .gb-kart .gb-rows .rw-m>[data-gb-bugun]{color:var(--warn);font:var(--t-13-o)}',
    'body[data-sayfa="genel"] .gb-kart .gb-rows .rw-x{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:var(--s1) var(--s2);white-space:normal}',
    'body[data-sayfa="genel"] #gb-bag .gb-rows>.rw{grid-template-columns:auto auto minmax(0,1fr)}',
    'body[data-sayfa="genel"] #gb-taslak>.gb-sakla{margin:var(--s2) 0 0;color:var(--ink3);font:var(--t-12)}',
    'html:not([data-gb-t="0"]) body[data-sayfa="genel"] .gb-kart>#gb-taslak[aria-busy="true"]{gap:calc(var(--ck-s16) + 1px);padding-block:var(--ck-s16) calc(var(--ck-s16) + var(--ck-s16) + var(--ck-lh-12))}',
    'html:not([data-gb-t="0"]) body[data-sayfa="genel"] .gb-kart>#gb-taslak[aria-busy="true"]>.ck-iskelet--satir{height:calc(var(--ck-lh-14) + var(--s0) + var(--ck-lh-13))}',
    '@media (forced-colors:active){body[data-sayfa="genel"] .gb-kart .gb-rows .rw-m>[data-gb-bugun]{color:CanvasText}}',
    'body[data-sayfa="genel"] .gb-kart .gb-rows>.rw:has(.gb-konu){position:relative}',
    '#gb-bag .rw-x>a.bag{justify-content:flex-end;']) assert.ok(SH.includes(k), k);
  /* --warn yalnız bugün silinecek satırında; satır ailesi kuralları Başlarken'e (.gb-basla, .gb-kart değil) sızmaz */
  const blok = SH.slice(SH.indexOf("/* gbux7 (24.12)"), SH.indexOf("@media (forced-colors:active){body[data-sayfa=\"genel\"] .gb-kart .gb-rows .rw-m"));
  const kur7 = blok.split("\n").filter((x) => x.includes("{") && !x.trim().startsWith("/*"));
  assert.deepEqual(kur7.filter((x) => x.includes("--warn")).map((x) => x.slice(0, x.indexOf("{"))), ['body[data-sayfa="genel"] .gb-kart .gb-rows .rw-m>[data-gb-bugun]']);
  for (const sat of kur7) assert.match(sat, /body\[data-sayfa="genel"\] (\.gb-kart|#gb-taslak|#gb-bag)/, sat);
  assert.doesNotMatch(SH, /@container gb-taslak|#gb-taslak \.gb-konu\{|\.gb-satir|\.gb-alt>|\.gb-radar \.gb-liste/);
  /* studyo.css paylaşılan satır ailesi ve Ayarlar'ın gb-* kuralları değişmedi */
  for (const k of [".rows{display:flex;flex-direction:column;gap:0;margin:0;padding:0;list-style:none}", ".rw{display:grid;grid-template-columns:auto minmax(0,1fr) auto;", ".rw-m{font:var(--t-12);color:var(--ink-3)}", ".gb-satir{", ".gb-liste{", ".gb-kota{"]) assert.ok(SC.includes(k), k);
});

/* ---------- 4) EK: deneme bu açılışta bittiyse ızgara kalır ---------- */
test("gbux7 EK: deneme bu açılışta bittiyse Oluştur ızgarası kalkmaz, ipucu '0' yazılır; ipucuyla gelen açılışta gizli; plan yükselince geri gelir; data-gb-alt yok", async () => {
  const A = kur({ taslak: OK7, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_IKI }); A.ctx.genelYukle(); await A.coz();
  A.hak(BITTI, "0", "Deneme bitti");
  assert.equal(A.D.olustur.hidden, false, "ilk boyamada görünen ızgara yerinde");
  assert.ok(A.$("#gb-adim a[data-birincil]"), "tek yol şeritte"); assert.equal(A.birincil().length, 1);
  assert.equal((A.depoV["smc-gb-n"] || "").split(",")[3], "0", "sonraki açılış için ipucu");
  assert.equal(A.D.adim.hasAttribute("data-gb-alt"), false);
  /* yeniden çizimde de kalır (ızgara açılış boyunca yer değiştirmez) */
  A.ctx.gbAdimCiz({ tur: "hak", baslik: "Deneme bitti", eylem: "Planları gör", href: "/fiyatlar" });
  assert.equal(A.D.olustur.hidden, false);
  const B = kur({ kok: { "data-gb-olustur": "0" }, gbn: "1,2,1,0", taslak: OK7, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_IKI }); B.ctx.genelYukle(); await B.coz();
  B.hak(BITTI, "0", "Deneme bitti");
  assert.equal(B.D.olustur.hidden, true); assert.equal(B.kok.hasAttribute("data-gb-olustur"), false);
  const C = kur({ kok: { "data-gb-olustur": "0" }, gbn: "1,2,1,0", taslak: OK7, bag: BAG_VAR, ses: SES_VAR, radar: RADAR_IKI }); C.ctx.genelYukle(); await C.coz();
  C.hak({ plan: "pro", left: 56, month: { linkedin_blog: { used: 4, limit: 60 } } }, "2", "Bu ay 56/60 kaldı");
  assert.equal(C.D.olustur.hidden, false);
  assert.doesNotMatch(HESAP, /data-gb-alt'/); assert.doesNotMatch(SH, /data-gb-alt\]/);
});


/* ---------- 5) sözlük, ?v, kapsam ---------- */
test("gbux7 sözlük: EN silinme süresi eşli ('Expires in {n} days'; igux9: 'Expires today at {s}' / 'Expires tomorrow at {s}', eski 'Expires in 1 day' / 'Expires today' kalktı); saklama cümlesi EN eşli (igux3'ten beri Geçmiş süzgeç satırında kısa cümle); başka yeni anahtar yok", () => {
  assert.equal(EN["Silinmesine {n} gün"], "Expires in {n} days"); assert.equal(EN["Bugün {s} silinir"], "Expires today at {s}"); assert.equal(EN["Yarın {s} silinir"], "Expires tomorrow at {s}");
  /* igux9 inceleme B7: artık üretilmeyen dizeler sözlükte yok */
  assert.equal(EN["Bugün silinecek"], undefined); assert.equal(EN["Silinmesine 1 gün"], undefined);
  /* igux3 (saklama 1.3): Geçmiş'te cümle süzgecin altındaki sonuç satırına indi ve kısaldı ("Stüdyo taslakları 3 gün saklanır."; igux3 inceleme 2: AI projelerine ait okunmasın); Genel bakış listesinin altındaki tam cümle ve EN eşi aynı */
  assert.equal(EN["Stüdyo taslakları 3 gün saklanır, sonra silinir."], "Studio drafts are kept for 3 days, then deleted.");
  assert.ok(oku("hesap/gecmis.html").includes('<span class="saklama" id="gc-saklama">Stüdyo taslakları 3 gün saklanır.</span>'));
  assert.ok(oku("en/hesap/history.html").includes('<span class="saklama" id="gc-saklama">Studio drafts are kept for 3 days.</span>'));
  assert.ok(GENEL.includes("t('Stüdyo taslakları 3 gün saklanır, sonra silinir.')"));
});

for (const p of ["genel-bakis.html", "en/overview.html"]) test(`gbux7 ?v ${p}: smc-hesap.js f56, smc-hesap.css f37, gb-iskelet.js f9 (gbux9 artırdı)`, () => {
  const h = oku(p);
  assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f75">'));
  assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f120" defer></script>'));
  assert.ok(h.includes('<script src="/assets/gb-iskelet.js?v=f9"></script>'));
  assert.doesNotMatch(h, /smc-hesap\.css\?v=f3[01]"|smc-hesap\.js\?v=f(49|50)"/);
});

test("gbux7 kaynak: Viral bayrağı, kilitliMi, fiyat/ödeme ve hak metni bu fazın bloklarında yok; hak-cip.js'e dokunulmaz", () => {
  const js = [kes("/* gbux7 (UX-1.7", "function yol(k)"), kes("/* gbux7 (UX-1.2, UX-7.1/7.2)", "/* gbux2: taslak kartı artık"), kes("function gbOlustur(gizli,r)", "function genelYukle(")].join("\n");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|odeme|ödeme/i);
  assert.doesNotMatch(SH.slice(SH.indexOf("/* gbux7 (24.12)"), SH.indexOf("/* gbux2 (24.12)")), /viral|kilitli|fiyat|odeme|hak-cip/i);
});
