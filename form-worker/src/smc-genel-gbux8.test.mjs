// node --test src/smc-genel-gbux8.test.mjs — gbux8 Genel bakış "Bekleyenler" kartı (gbux/YOL.md §1 gbux8) + gbux7 inceleme B4. Ağ yok.
// 1) Kart (gerçek gbBekleYukle/gbBekleCiz vm'de): GET /publish/jobs?ozet=1 + GET /gen/bot/konusmalar?ozet=yalniz açılışın ilk dalgasında;
//    satır adları Yayın kuyruğu / Chatbot'taki durum adları, sayı sağda, satırın tamamı ilgili sayfaya; sıfır satır yok, hepsi sıfırsa kart yok.
//    plan_required (Basic/deneme, Y1) iken kuyruk satırı hiç yok; bot yoksa chatbot satırı yok; 404/not_ready sessiz; başka hata kart içi uyarı
//    (hangi kaynak gelmediyse o cümle) + Yeniden dene; 401 oturum. Hak sayısı karta konmaz.
// 2) Sıradaki adım: başarısız/kontrol > 0 ise 2. sıra (hak yok > yayın > yetki), eylem yalnız kuyruğa götürür; kuyruk yanıtı beklenir.
// 3) B4: birden çok taslak bugün siliniyorsa "{n} taslak bugün silinecek" → Silinecekleri göster (igux9: süzülmüş Geçmiş); tekse adıyla.
// 4) İpucu: smc-gb-n 8. alan (satır sayısı) → gb-iskelet.js data-gb-k (yalnız aynı sahip, 1–3); CSS ilk boyamada kart yok / ipucuyla yerinde.
// 5) HTML TR + EN, CSS (yer, tabular-nums, nötr renk), EN sözlük, ?v.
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
      focus() { D.odak = this; },
      /* görünürlük: kendisi ya da atası hidden, ya da Başlarken kipinde (kökte data-gb-basla="1") boş kart [data-gb-bos] ise kutu yok (CSS display:none) */
      getClientRects() { for (let x = this; x; x = x.parentNode) if (x.hidden || ("data-gb-bos" in x.ozn && D.basla1 && D.basla1())) return []; return [{}]; } };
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
  D.h1 = ana.appendChild(yeni("h1")); D.h1.setAttribute("id", "h-genel");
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
  D.bekle = D.izgara.appendChild(yeni("section", "ck-kart gb-kart gb-bekle")); D.bekle.setAttribute("data-gb-ilk", "");
  { const kb3 = D.bekle.appendChild(yeni("div", "ck-kart__bas")); const h3 = kb3.appendChild(yeni("h2", "ck-kart__baslik")); h3.setAttribute("id", "gb-h-bekle");
    const g3 = D.bekle.appendChild(yeni("div", "ck-kart__govde")); g3.setAttribute("id", "gb-bekle"); g3.setAttribute("aria-busy", "true"); }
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

function kur({ kok: kok0 = {}, gbn = "", bayrak = null, taslak = [], bag = BAG_YOK, ses = SES_YOK, radar = RADAR_BOS, kullanici = {}, sahip = "42", dil = "tr", kuyruk = { _s: 404 }, bot = { _s: 404 }, silinecek = [], pro = { _s: 404 }, avp = null, bil = null } = {}) {
  const { D, yeni, $, $$ } = sahteDom();
  const depoV = {}; if (gbn) depoV["smc-gb-n"] = gbn; if (bayrak) depoV["smc-gb-basla"] = bayrak; if (avp) depoV["smc-avpro-is"] = avp; if (bil) depoV["smc-avpro-bil"] = bil;
  const depoL = { getItem: (k) => (k in depoV ? depoV[k] : null), setItem: (k, v) => { depoV[k] = String(v); }, removeItem: (k) => { delete depoV[k]; } };
  const kok = { ozn: { ...kok0 }, setAttribute(k, v) { this.ozn[k] = String(v); }, removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; }, getAttribute(k) { return this.ozn[k] ?? null; } };
  D.basla1 = () => kok.getAttribute("data-gb-basla") === "1";
  const belge = { documentElement: kok, get activeElement() { return D.odak || D.govde; }, addEventListener: () => {} };
  let bekleyen = [], hakCb = [], sayac = [], sayac3 = [];
  const istekler = [], tostlar = [], govdeler = {}, betikler = [];
  const sozVer = (j) => new Promise((ok) => bekleyen.push(() => ok(typeof j === "function" ? j() : { ...j })));
  const ctx = {
    window: { ck: { toast: (o) => { tostlar.push(o); return { kapat() {}, el: null }; } } },
    dil, ORNEK: false, MOCKHOST: false, SAYFA: "genel", KULLANICI: kullanici, SAHIP_ID: sahip, liste: [], bag: {}, bagP: ["linkedin", "instagram"], BAGAD: { linkedin: "LinkedIn", instagram: "Instagram" },
    ROZET, PIKON: { linkedin: [], instagram: [] }, $, $$, setTimeout, document: belge,
    zaman: (f, ms) => { if (ms === 800) sayac.push(f); else if (ms === 3000) sayac3.push(f); else setTimeout(f, ms); },
    el: (tag, cls, txt, ozn) => { const e = yeni(tag, cls); if (txt != null) e.textContent = txt; for (const k in ozn || {}) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => { const m = dil === "en" ? EN[s] || s : s; return p ? m.replace(/\{(\w+)\}/g, (x, k) => p[k]) : m; }, ikonYap: () => yeni("svg", "ikon"),
    yol: (k) => "/" + k, studyoHref: () => "", padAd: () => "Video", tarih: () => "21 Aralık 2026", goreTarih: () => ({ metin: "Bugün 14:20", tam: "24 Aralık 2026 14:20", iso: "2026-12-24T11:20:00.000Z" }),  kalanGun: (s) => (silinecek.includes(s) ? ctx.t("Bugün {s} silinir", { s: dil === "en" ? "22:51" : "22:51’de" }) : "Silinmesine 2 gün"), bugunSilinir: (s) => silinecek.includes(s), silinmeBilgi: (s) => ({ metin: ctx.kalanGun(s), tam: "25 Aralık 2026 22:51", iso: "2026-12-25T19:51:00.000Z", bugun: silinecek.includes(s) }),
    kotaAl: (cb) => hakCb.push(cb),
    bosMu: (b) => b.getAttribute("aria-busy") === "true", mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    ekran: () => {}, oturumBitti: () => { ctx.oturum = true; }, hataGoster: () => {}, depo: () => depoL, SON_HATA: null,
    ornekListe: () => [], ornekBag: () => {}, radarOrnek: () => ({}),
    taslakGetir: () => sozVer({ _s: 200, drafts: taslak }).then((j) => { ctx.liste = j.drafts || []; return j; }),
    baglarGetir: () => sozVer({ _s: 200 }).then((j) => { ctx.bag = { ...bag }; return j; }),
    d: { createElement: (tag) => ({ tagName: tag.toUpperCase() }), head: { appendChild: (x) => { betikler.push(x); return x; } } },
    istek: (yol, yontem, govde) => { istekler.push(yol); if (govde !== undefined) govdeler[yol] = [yontem, govde]; if (yol === "/gen/aivideo/pro/liste") return sozVer(typeof pro === "function" ? pro : () => ({ ...pro })); return sozVer(yol === "/app/voice" ? ses : yol === "/app/radar?ozet=1" ? radar : yol === "/publish/jobs?ozet=1" ? (typeof kuyruk === "function" ? kuyruk : () => ({ ...kuyruk })) : yol === "/gen/bot/konusmalar?ozet=yalniz" ? (typeof bot === "function" ? bot : () => ({ ...bot })) : { _s: 404 }); },
  };
  vm.runInNewContext(BOLUM + "\n" + KOD + "\n" + GENEL + "\nthis.genelYukle=genelYukle;this.gbNYaz=gbNYaz;this.gbAdimCiz=gbAdimCiz;this.gbBekleCanli=gbBekleCanli;this.avpBildirim=avpBildirim;this.avpSonra=avpSonra;", ctx);
  const coz = async () => { while (bekleyen.length) { const b = bekleyen; bekleyen = []; b.forEach((f) => f()); await new Promise((r) => setTimeout(r, 5)); } };
  const hak = (r, veri, ust) => { D.hapYaz(veri, ust); hakCb.splice(0).forEach((f) => f(r)); };
  const durum = () => Object.fromEntries(Object.entries(D.satir).filter(([, li]) => !li.hidden && li.getAttribute("data-durum")).map(([ad, li]) => [ad, li.getAttribute("data-durum")]));
  const birincil = () => { const l = []; const gez = (e) => { if (e.hasAttribute && e.hasAttribute("data-birincil")) l.push(e); e.cocuk.forEach(gez); }; gez(D.govde); return l; };
  const acik = () => kok.getAttribute("data-gb-basla") === "1";
  const ipucu = () => (depoV["smc-gb-n"] || "").split(",")[6] || "";
  const ipucu8 = () => (depoV["smc-gb-n"] || "").split(",")[7] || "";
  return { ctx, D, $, $$, coz, hak, durum, birincil, acik, ipucu, ipucu8, depoV, kok, istekler, tostlar, govdeler, betikler, sure3: () => sayac3.splice(0).forEach((f) => f()) };
}

const PRO3 = { _s: 200, ok: true, plan_required: null, ozet: { onay_bekliyor: 2, basarisiz: 1, kontrol: 0, planlandi: 4 } };
const PRO0 = { _s: 200, ok: true, plan_required: null, ozet: { onay_bekliyor: 0, basarisiz: 0, kontrol: 0, planlandi: 3 } };
const KILIT = { _s: 200, ok: true, plan_required: "pro", ozet: null };
const botO = (n, botlar = [{ bot_id: 1, ad: "Site", bekleyen: n, okunmamis: n }]) => ({ _s: 200, ok: true, konusmalar: [], devam: null, ozet: { bekleyen: n, okunmamis: n, botlar } });
const satirlar = (S) => S.$$("#gb-bekle li.rw").map((li) => { const a = S.$("a.rw-t", li); return { ad: a.textContent, href: a.getAttribute("href"), m: S.$(".rw-m", li).textContent, n: S.$(".rw-x", li).textContent }; });
const PRO_HAK = { plan: "pro", left: 56, month: { linkedin_blog: { used: 4, limit: 60 } } };

for (const dil of ["tr", "en"]) test(`gbux8 Pro: 2 onay + 1 başarısız + 3 konuşma → 3 satır (${dil}); ad + meta + sayı sağda, satırın tamamı bağlantı, erişilebilir adda sayı`, async () => {
  const S = kur({ dil, kuyruk: PRO3, bot: botO(3) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.D.bekle.hidden, false); assert.equal(S.D.bekle.hasAttribute("data-gb-ilk"), false, "ilk boyama işareti kalkar");
  assert.equal(S.$("#gb-bekle").hasAttribute("aria-busy"), false);
  assert.equal(S.$("#gb-bekle ul").className, "rows gb-rows");
  const L = satirlar(S);
  if (dil === "tr") assert.deepEqual(L, [
    { ad: "Onay bekliyor: 2", href: "/kuyruk", m: "Yayın kuyruğu", n: "2" }, { ad: "Başarısız: 1", href: "/kuyruk", m: "Yayın kuyruğu", n: "1" },
    { ad: "Cevap bekliyor: 3", href: "/chatbot", m: "Chatbot", n: "3" }]);
  else assert.deepEqual(L, [
    { ad: "Awaiting approval: 2", href: "/kuyruk", m: "Publishing queue", n: "2" }, { ad: "Failed: 1", href: "/kuyruk", m: "Publishing queue", n: "1" },
    { ad: "Awaiting reply: 3", href: "/chatbot", m: "Chatbot", n: "3" }]);
  for (const li of S.$$("#gb-bekle li.rw")) {
    const a = S.$("a.rw-t", li), m = S.$(".rw-m", li), x = S.$(".rw-x", li);
    assert.ok(a.classList.contains("gb-konu"), "satırın tamamı tıklanır (gbux6 ::after kalıbı)");
    assert.equal(a.getAttribute("aria-describedby"), m.getAttribute("id"), "meta bağlantının açıklaması");
    assert.ok(S.$(".ck-gizli", a), "sayı erişilebilir adda (görünen sayı aria-hidden)");
    assert.equal(x.getAttribute("aria-hidden"), "true"); assert.ok(x.classList.contains("gb-say"));
    assert.ok(S.$("svg.rw-i", li), "satırda platform ikonu");
  }
  assert.equal(S.ipucu8(), "3", "8. alan: satır sayısı (sonraki açılışta yer ayrılır)");
  assert.doesNotMatch(S.D.bekle.textContent, /kaldı|left|hak|allowance/i, "hak sayısı bu karta konmaz (VR-E8-2)");
  assert.equal(S.$("#gb-bekle .btn"), null, "kartta düğme yok (amber yalnız sayfanın tek birincilinde)");
});

test("gbux8 açılış: iki yeni istek öteki kartlarla aynı dalgada (şelale yok); kart iki yanıtı bekleyip tek kez çizilir", async () => {
  const S = kur({ kuyruk: PRO3, bot: botO(3) }); S.ctx.genelYukle();
  for (const y of ["/app/radar?ozet=1", "/app/voice", "/publish/jobs?ozet=1", "/gen/bot/konusmalar?ozet=yalniz"]) assert.ok(S.istekler.includes(y), y);
  assert.equal(S.istekler.filter((y) => /publish|konusmalar/.test(y)).length, 2);
  assert.equal(S.$$("#gb-bekle li").length, 0, "yanıtlar gelmeden satır yok");
  await S.coz(); assert.equal(S.$$("#gb-bekle li").length, 3);
});

test("gbux8 Basic/deneme (plan_required): kuyruk satırı 0 — kilitli araç boş ya da dolu gibi gösterilmez; yalnız chatbot satırı ya da kart yok", async () => {
  const S = kur({ kuyruk: KILIT, bot: botO(1) }); S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(satirlar(S).map((x) => x.href), ["/chatbot"]);
  assert.doesNotMatch(S.D.bekle.textContent, /Yayın kuyruğu|Onay|Başarısız|Pro/);
  assert.equal(S.$("#gb-bekle .ck-uyari"), null, "kilit hata sayılmaz");
  const K = kur({ kuyruk: KILIT, bot: botO(0, []) }); K.ctx.genelYukle(); await K.coz();
  assert.equal(K.D.bekle.hidden, true, "kuyruk kilitli, bot yok: kart yok"); assert.equal(K.$("#gb-bekle").cocuk.length, 0);
});

test("gbux8 bot yokken (botlar boş) chatbot satırı 0; konuşma 0 iken satır yok", async () => {
  const S = kur({ kuyruk: { ...PRO0, ozet: { ...PRO0.ozet, onay_bekliyor: 1 } }, bot: botO(4, []) }); S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(satirlar(S).map((x) => x.m), ["Yayın kuyruğu"], "botlar[] boşsa bekleyen sayısı yok sayılır");
  const Z = kur({ kuyruk: { ...PRO0, ozet: { ...PRO0.ozet, onay_bekliyor: 1 } }, bot: botO(0) }); Z.ctx.genelYukle(); await Z.coz();
  assert.equal(Z.$$("#gb-bekle li").length, 1);
});

test("gbux8 hepsi 0: kart hiç çizilmez ('Bekleyen işin yok.' yok), 8. alan boş; 404/not_ready sessiz", async () => {
  for (const [kuyruk, bot] of [[PRO0, botO(0)], [{ _s: 404 }, { _s: 404 }], [{ _s: 503, error: "not_ready" }, { _s: 503, error: "not_ready" }], [PRO0, { _s: 200, ok: true, konusmalar: [] }]]) {
    const S = kur({ kuyruk, bot, gbn: "2,2,,,,42,,2" }); S.ctx.genelYukle(); await S.coz();
    assert.equal(S.D.bekle.hidden, true, JSON.stringify(kuyruk)); assert.equal(S.D.bekle.hasAttribute("data-gb-ilk"), false);
    assert.doesNotMatch(S.D.bekle.textContent, /Bekleyen işin yok|Yok/); assert.equal(S.ipucu8(), "");
    assert.equal(S.$("#gb-bekle .ck-uyari"), null);
  }
});

test("gbux8 kısmi hata: gelen satır kalır, altında gbux1 uyarısı (ck-uyari--uyari, role=status, kod, Yeniden dene); cümle gelmeyen kaynağı söyler", async () => {
  const S = kur({ kuyruk: { _s: 500, error: "server" }, bot: botO(2) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.D.bekle.hidden, false); assert.deepEqual(satirlar(S).map((x) => x.n), ["2"]);
  const u = S.$("#gb-bekle .ck-uyari"); assert.equal(u.className, "ck-uyari ck-uyari--uyari gb-uyari"); assert.equal(u.getAttribute("role"), "status");
  assert.equal(S.$(".ck-uyari__baslik", u).textContent, "Yayın kuyruğu durumu alınamadı.");
  assert.ok(S.$(".ck-durum__kod", u), "kod satırı");
  const yb = S.$("button.btn-cizgi", u); assert.equal(yb.textContent, "Yeniden dene");
  assert.equal(S.D.durum.textContent, "", "duyuru gecikmeli (zaman 60 ms)");
  const B = kur({ kuyruk: PRO0, bot: { _s: 500, error: "server" } }); B.ctx.genelYukle(); await B.coz();
  assert.equal(B.D.bekle.hidden, false, "sayı bilinmiyor: kart uyarıyla görünür");
  assert.equal(B.$("#gb-bekle .ck-uyari__baslik").textContent, "Chatbot durumu alınamadı.");
  const I = kur({ kuyruk: { _s: 0, error: "network" }, bot: { _s: 0, error: "network" }, dil: "en" }); I.ctx.genelYukle(); await I.coz();
  assert.equal(I.$("#gb-bekle .ck-uyari__baslik").textContent, "Couldn’t load what’s waiting on you.");
  assert.equal(I.$("#gb-bekle .ck-uyari__metin").textContent, "Check your connection and try again.", "ağda tek cümle");
});

test("gbux8 Yeniden dene iki ucu yineler; hepsi 0 gelirse kart kalkar ve odak Son taslaklar başlığına geçer (BODY'ye düşmez)", async () => {
  let n = 0; const kuyruk = () => (n++ ? { ...PRO0 } : { _s: 500, error: "server" });
  const S = kur({ kuyruk, bot: botO(0), pro: PRO_OZ(0, 0) }); S.ctx.genelYukle(); await S.coz();
  const once = S.istekler.length; S.$("#gb-bekle button").tikla(); await S.coz();
  assert.deepEqual(S.istekler.slice(once), ["/publish/jobs?ozet=1", "/gen/bot/konusmalar?ozet=yalniz", "/gen/aivideo/pro/liste"], "vpux38: üç kaynak birlikte yinelenir");
  assert.equal(S.D.bekle.hidden, true); assert.equal(S.D.odak && S.D.odak.getAttribute("id"), "gb-h-taslak");
  let m = 0; const R = kur({ kuyruk: () => (m++ ? { ...PRO3 } : { _s: 500, error: "server" }), bot: botO(0) }); R.ctx.genelYukle(); await R.coz();
  R.$("#gb-bekle button").tikla(); await R.coz();
  assert.equal(R.$$("#gb-bekle li").length, 2); assert.equal(R.$("#gb-bekle .ck-uyari"), null);
  assert.equal(R.D.odak && R.D.odak.getAttribute("id"), "gb-h-bekle", "başarıda odak kart başlığında (gbux1 kalıbı)");
});

test("gbux8 inceleme B1: Başlarken kipinde taslak kartı boşken Yeniden dene → hepsi 0: odak görünen ilk başlığa (gizli Son taslaklar'a ve BODY'ye düşmez)", async () => {
  let n = 0; const kuyruk = () => (n++ ? { ...PRO0 } : { _s: 500, error: "server" });
  const S = kur({ kok: { "data-gb-basla": "1" }, kuyruk, bot: botO(0), radar: RADAR_DOLU }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.acik(), true, "Başlarken açık"); assert.equal(S.D.kart.taslak.hasAttribute("data-gb-bos"), true, "taslak kartı boş");
  S.$("#gb-bekle button").tikla(); await S.coz();
  assert.equal(S.D.bekle.hidden, true);
  const id = S.D.odak && S.D.odak.getAttribute("id");
  assert.notEqual(id, "gb-h-taslak"); assert.ok(S.D.odak.getClientRects().length, "odak görünür bir başlıkta: " + id);
  assert.equal(id, "gb-radar-b", "takip edilen firma var: radar başlığı ilk görünen");
  /* hiçbir kart görünmüyorsa sayfa başlığı */
  let m = 0; const H = kur({ kok: { "data-gb-basla": "1" }, kuyruk: () => (m++ ? { ...PRO0 } : { _s: 500, error: "server" }), bot: botO(0) }); H.ctx.genelYukle(); await H.coz();
  H.$("#gb-bekle button").tikla(); await H.coz();
  assert.equal(H.D.odak && H.D.odak.getAttribute("id"), "h-genel");
});

test("gbux8 inceleme B2: yalnız uyarıyla çizilen kart 8. alana 1 yazar (hata sürerse sonraki açılışta bir iskelet satırı yer ayırır)", async () => {
  const S = kur({ kuyruk: { _s: 500, error: "server" }, bot: botO(0) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.$$("#gb-bekle li").length, 0); assert.ok(S.$("#gb-bekle .ck-uyari")); assert.equal(S.ipucu8(), "1");
});

test("gbux8 inceleme B3: kuyruk ucu ozet'siz 200 dönerse sessiz (Chatbot kolu gibi); uyarı ya da satır yok", async () => {
  const S = kur({ kuyruk: { _s: 200, ok: true, jobs: [] }, bot: botO(0) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.D.bekle.hidden, true); assert.equal(S.$("#gb-bekle .ck-uyari"), null);
  const B = kur({ kuyruk: { _s: 200, ok: true, jobs: [] }, bot: botO(2) }); B.ctx.genelYukle(); await B.coz();
  assert.deepEqual(satirlar(B).map((x) => x.ad), ["Cevap bekliyor: 2"]); assert.equal(B.$("#gb-bekle .ck-uyari"), null);
});

test("gbux8 inceleme B4: Chatbot ucu geç kalsa da şerit kuyruk yanıtıyla hemen çizilir (3 sn sonunu beklemez, bir kez değişir); kart iki yanıtı bekler", async () => {
  let ac; const bekle = new Promise((r) => { ac = r; });
  const YEN = { linkedin: { s: "yenile" }, instagram: { s: "yok" } };
  const S = kur({ bag: YEN, kuyruk: PRO3, bot: botO(2) });
  const asil = S.ctx.istek; S.ctx.istek = (y, m) => (y === "/gen/bot/konusmalar?ozet=yalniz" ? bekle.then(() => botO(2)) : asil(y, m));
  S.ctx.genelYukle(); await S.coz(); S.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı");
  assert.equal(S.$("#gb-adim .ck-uyari__baslik").textContent, "1 yayın başarısız", "kuyruk geldi: şerit hemen");
  assert.equal(S.D.bekle.hasAttribute("data-gb-ilk"), true, "kart henüz çizilmedi");
  const ilk = S.$("#gb-adim .ck-uyari");
  S.sure3(); ac(); await S.coz(); await new Promise((r) => setTimeout(r, 5));
  assert.equal(S.$("#gb-adim .ck-uyari"), ilk, "şerit yeniden yazılmadı");
  assert.deepEqual(satirlar(S).map((x) => x.ad), ["Onay bekliyor: 2", "Başarısız: 1", "Cevap bekliyor: 2"]);
});

test("gbux8 401 (iki uçtan biri) oturumu bitirir", async () => {
  const S = kur({ kuyruk: { _s: 401, error: "auth" }, bot: botO(1) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.ctx.oturum, true);
});

test("gbux8 kontrol başarısız satırına eklenir (YOL; kart en çok 3 satır): içinde kontrol varsa 'İlgini bekliyor' (Başarısız demez), yalnız başarısızsa 'Başarısız'; şerit kuyruktaki notun cümlesiyle", async () => {
  const S = kur({ kuyruk: { ...PRO0, ozet: { onay_bekliyor: 0, basarisiz: 1, kontrol: 1, planlandi: 0 } }, bot: botO(0) }); S.ctx.genelYukle(); await S.coz();
  S.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı");
  assert.deepEqual(satirlar(S), [{ ad: "İlgini bekliyor: 2", href: "/kuyruk", m: "Yayın kuyruğu", n: "2" }]);
  assert.equal(S.$("#gb-adim .ck-uyari__baslik").textContent, "2 gönderi ilgini bekliyor");
  const E = kur({ dil: "en", kuyruk: { ...PRO0, ozet: { onay_bekliyor: 0, basarisiz: 0, kontrol: 1, planlandi: 0 } }, bot: botO(0) }); E.ctx.genelYukle(); await E.coz();
  E.hak(PRO_HAK, "2", "56/60 left");
  assert.deepEqual(satirlar(E).map((x) => x.ad), ["Needs your attention: 1"]);
  assert.equal(E.$("#gb-adim .ck-uyari__baslik").textContent, "1 post needs your attention");
  const F = kur({ kuyruk: { ...PRO0, ozet: { onay_bekliyor: 0, basarisiz: 2, kontrol: 0, planlandi: 0 } }, bot: botO(0) }); F.ctx.genelYukle(); await F.coz();
  assert.deepEqual(satirlar(F).map((x) => x.ad), ["Başarısız: 2"]);
});

test("gbux8 her durum doluyken kart 3 satırı aşmaz (onay + başarısız/kontrol + cevap); 8. alan 3 — iskelet ipucu (1–3) her zaman karşılanır", async () => {
  const S = kur({ kuyruk: { ...PRO0, ozet: { onay_bekliyor: 4, basarisiz: 2, kontrol: 1, planlandi: 9 } }, bot: botO(5) }); S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(satirlar(S).map((x) => x.ad), ["Onay bekliyor: 4", "İlgini bekliyor: 3", "Cevap bekliyor: 5"]);
  assert.equal(S.ipucu8(), "3");
  assert.doesNotMatch(S.D.bekle.textContent, /Kontrol et/);
});

test("gbux8 Sıradaki adım 2. sıra: başarısız yayın yetkiden önce, hak yokluğundan sonra; eylem 'Yayın kuyruğuna git' (sıfırlama vaadi yok), tek amber", async () => {
  const YEN = { linkedin: { s: "yenile" }, instagram: { s: "yok" } };
  const S = kur({ bag: YEN, kuyruk: PRO3, bot: botO(0) }); S.ctx.genelYukle(); await S.coz(); S.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı");
  const u = S.$("#gb-adim .ck-uyari"), a = S.$("a.btn", u);
  assert.equal(S.$(".ck-uyari__baslik", u).textContent, "1 yayın başarısız");
  assert.equal(S.$(".ck-uyari__metin", u), null);
  assert.deepEqual([a.textContent, a.getAttribute("href"), a.className], ["Yayın kuyruğuna git", "/kuyruk", "btn btn-ana"]);
  assert.doesNotMatch(u.textContent, /kapat|gizle|sil|çöz|düzelt|sıfırla/i, "Berkay kararı: metin sıfırlanamaz bir şey vaat etmez");
  assert.equal(S.birincil().length, 1);
  assert.equal((S.depoV["smc-gb-n"] || "").split(",")[2], "1", "şerit ipucu tek satır");
  const E = kur({ dil: "en", kuyruk: { ...PRO3, ozet: { ...PRO3.ozet, basarisiz: 3 } }, bot: botO(0) }); E.ctx.genelYukle(); await E.coz(); E.hak(PRO_HAK, "2", "56/60 left");
  assert.equal(E.$("#gb-adim .ck-uyari__baslik").textContent, "3 posts failed to publish");
  assert.equal(E.$("#gb-adim a.btn").textContent, "Open publishing queue");
  /* hak yok önce gelir */
  const H = kur({ kuyruk: PRO3, bot: botO(0) }); H.ctx.genelYukle(); await H.coz();
  H.hak({ plan: "pro", left: 0, month: { linkedin_blog: { used: 60, limit: 60 } } }, "0", "Bu ay 0/60 kaldı");
  assert.equal(H.$("#gb-adim a.btn").textContent, "Planları gör");
  /* plan_required iken 2. sıra yok: yetki şeridi */
  const K = kur({ bag: YEN, kuyruk: KILIT, bot: botO(0) }); K.ctx.genelYukle(); await K.coz(); K.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı");
  assert.equal(K.$("#gb-adim a.btn").textContent, "Yeniden yetkilendir");
});

test("gbux8 şerit kuyruk yanıtını bekler (iki kez değişmez); yanıt gelmezse 3 sn sonra eldeki veriyle", async () => {
  let ac; const bekle = new Promise((r) => { ac = r; });
  const YEN = { linkedin: { s: "yenile" }, instagram: { s: "yok" } };
  const S = kur({ bag: YEN, kuyruk: PRO3, bot: botO(0) });
  const asil = S.ctx.istek; S.ctx.istek = (y, m) => (y === "/publish/jobs?ozet=1" ? bekle.then(() => ({ ...PRO3 })) : asil(y, m));
  S.ctx.genelYukle(); await S.coz(); S.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı");
  assert.equal(S.$("#gb-adim .ck-uyari"), null, "kuyruk gelmeden şerit yok");
  ac(); await S.coz(); await new Promise((r) => setTimeout(r, 5));
  assert.equal(S.$("#gb-adim .ck-uyari__baslik").textContent, "1 yayın başarısız");
  const T = kur({ bag: YEN, kuyruk: PRO3, bot: botO(0) });
  const a2 = T.ctx.istek; T.ctx.istek = (y, m) => (y === "/publish/jobs?ozet=1" ? new Promise(() => {}) : a2(y, m));
  T.ctx.genelYukle(); await T.coz(); T.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı"); assert.equal(T.$("#gb-adim .ck-uyari"), null);
  T.sure3(); assert.equal(T.$("#gb-adim .ck-uyari__baslik").textContent, "LinkedIn: Yetki yenilenmeli");
});

test("gbux8 B4: birden çok taslak bugün siliniyorsa şerit birini seçmez — '{n} taslak bugün silinecek' → Silinecekleri göster; tekse adıyla", async () => {
  const T = [{ id: 3, konu: "Bir", p: "video", tarih: "a" }, { id: 2, konu: "İki", p: "video", tarih: "b" }, { id: 1, konu: "Üç", p: "video", tarih: "c" }];
  const S = kur({ taslak: T, silinecek: ["b", "c"], kuyruk: PRO0, bot: botO(0) }); S.ctx.genelYukle(); await S.coz(); S.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı");
  const u = S.$("#gb-adim .ck-uyari");
  assert.equal(S.$(".ck-uyari__baslik", u).textContent, "2 taslak bugün silinecek"); assert.equal(S.$(".ck-uyari__metin", u), null);
  assert.deepEqual([S.$("a.btn", u).textContent, S.$("a.btn", u).getAttribute("href")], ["Silinecekleri göster", "/gecmis?bitiyor=1"], "igux9: bugün silinecekler süzgecine derin bağlantı; inceleme B9: eylem varılan görünümü söyler");
  const E = kur({ dil: "en", taslak: T, silinecek: ["a", "b", "c"], kuyruk: PRO0, bot: botO(0) }); E.ctx.genelYukle(); await E.coz(); E.hak(PRO_HAK, "2", "56/60 left");
  assert.equal(E.$("#gb-adim .ck-uyari__baslik").textContent, "3 drafts expire today"); assert.equal(E.$("#gb-adim a.btn").textContent, "Show expiring drafts");
  const B = kur({ taslak: T, silinecek: ["c"], kuyruk: PRO0, bot: botO(0) }); B.ctx.genelYukle(); await B.coz(); B.hak(PRO_HAK, "2", "Bu ay 56/60 kaldı");
  assert.deepEqual([B.$("#gb-adim .ck-uyari__baslik").textContent, B.$("#gb-adim .ck-uyari__metin").textContent], ["Bugün 22:51’de silinir", "Üç"]);
  assert.deepEqual([B.$("#gb-adim a.btn").textContent, B.$("#gb-adim a.btn").getAttribute("href")], ["Geçmiş’te göster", "/gecmis?bitiyor=1"], "Stüdyo’da açılamayan tek taslak: süzgece, eylem adı ona göre");
});

test("gbux8 ÖRNEK: ağsız örnek satırlar (istek yok)", async () => {
  const S = kur({}); S.ctx.ORNEK = true; S.ctx.ornekListe = () => []; S.ctx.genelYukle(); await S.coz();
  assert.equal(S.istekler.filter((y) => /publish|konusmalar/.test(y)).length, 0);
  assert.equal(S.$$("#gb-bekle li").length, 2);
});

/* ---------- 4) ipucu: gb-iskelet.js ---------- */
const ISK = oku("assets/gb-iskelet.js");
function iskelet(gbn, sahip = "42") {
  const ozn = {}, ls = { "smc-gb-n": gbn, "smc-yerel-sahip": sahip };
  const document = { documentElement: { setAttribute: (k, v) => { ozn[k] = v; } }, querySelector: () => null };
  vm.runInNewContext(ISK, { window: { localStorage: { getItem: (k) => ls[k] ?? null }, sessionStorage: { getItem: () => null } }, document, Date });
  return ozn;
}
test("gbux8 gb-iskelet.js: 8. alan 1–3 ve aynı sahipse data-gb-k; başka sahip, boş, 0 ya da 4+ ise yok", () => {
  assert.equal(iskelet("2,2,,,,42,,3")["data-gb-k"], "3");
  assert.equal(iskelet("2,2,,,,42,,1")["data-gb-k"], "1");
  for (const v of ["2,2,,,,99,,3", "2,2,,,,42,,", "2,2,,,,42,,0", "2,2,,,,42,,4", "2,2", "2,2,,,,,,2"]) assert.equal(iskelet(v)["data-gb-k"], undefined, v);
});
test("gbux8 gbNYaz: 8 alan; sahip değişince 8. alan da silinir; sondaki boş alan yazılmaz", async () => {
  const S = kur({ gbn: "3,2,1,,,42,1,2" }); S.ctx.gbNYaz(7, ""); assert.equal(S.depoV["smc-gb-n"], "3,2,1,,,42,1");
  const B = kur({ gbn: "3,2,1,,,77,1,2", sahip: "42" }); B.ctx.gbNYaz(7, 1); assert.equal(B.depoV["smc-gb-n"], ",,,,,42,,1");
});

/* ---------- 5) HTML / CSS / sözlük / ?v ---------- */
for (const [p, bas] of [["genel-bakis.html", "Bekleyenler"], ["en/overview.html", "Waiting on you"]]) test(`gbux8 HTML ${p}: kart ızgaranın ilk çocuğu (dar alanda taslaklardan önce), ilk boyamada gizli (data-gb-ilk), 3 iskelet satırı; ?v`, () => {
  const h = oku(p), iz = h.indexOf('<div class="ck-izgara ck-izgara--2 gb-izgara">');
  const k = h.indexOf('<section class="ck-kart gb-kart gb-bekle" aria-labelledby="gb-h-bekle" data-gb-ilk>'), t = h.indexOf('<section class="ck-kart gb-kart gb-taslak-k" aria-labelledby="gb-h-taslak">');
  assert.ok(iz > 0 && k > iz && t > k && h.slice(iz, k).trim().endsWith(">"), "sıra: ızgara > Bekleyenler > Son taslaklar");
  assert.ok(h.includes(`<h2 class="ck-kart__baslik" id="gb-h-bekle">${bas}</h2></div>`), "başlık; kart başlığında bağlantı yok");
  const g = h.slice(h.indexOf('id="gb-bekle"'), h.indexOf("</section>", k));
  assert.equal((g.match(/ck-iskelet--satir/g) || []).length, 3); assert.ok(g.includes('aria-busy="true"'));
  assert.doesNotMatch(h.slice(k, t), /style=|btn-ana|data-birincil/);
  assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f75">'));
  assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f121" defer></script>'));
  assert.ok(h.includes('<script src="/assets/gb-iskelet.js?v=f9"></script>'));
  assert.doesNotMatch(h, /smc-hesap\.js\?v=f5[12]"|smc-hesap\.css\?v=f3[23]"|gb-iskelet\.js\?v=f[78]"/);
});

test("gbux8 CSS: ilk boyamada kart yok, ipucuyla yerinde (iskelet sayısı); iki sütunda sağ yığının üstü; sayı tabular-nums; nötr renk", () => {
  const i = SH.indexOf("gbux8 (24.12)"), b = SH.slice(i, SH.indexOf("/* araç çubuğu", i));
  assert.ok(i > 0);
  assert.ok(b.includes('body[data-sayfa="genel"] .gb-bekle[data-gb-ilk]{display:none}'));
  assert.ok(b.includes('html[data-gb-k] body[data-sayfa="genel"] .gb-bekle[data-gb-ilk]{display:flex}'));
  assert.ok(b.includes('html:not([data-gb-k="2"]):not([data-gb-k="3"]) body[data-sayfa="genel"] #gb-bekle>.ck-iskelet--satir:nth-child(n+2)'));
  assert.ok(b.includes('html[data-gb-k="2"] body[data-sayfa="genel"] #gb-bekle>.ck-iskelet--satir:nth-child(n+3){display:none}'));
  assert.match(b, /@container gb-kol \(min-width:616px\)\{/);
  assert.match(b, />\.gb-bekle\{grid-column:2;grid-row:1\}/); assert.match(b, />\.gb-taslak-k\{grid-column:1;grid-row:1\/span 2\}/);
  assert.match(b, />\.gb-yigin\{grid-column:2;grid-row:2\}/); assert.match(b, /\{grid-template-rows:auto 1fr\}/);
  assert.match(b, /#gb-bekle \.gb-say\{[^}]*font:var\(--t-14-o\);font-variant-numeric:tabular-nums\}/, "font kısayolundan sonra tabular-nums");
  assert.doesNotMatch(b.slice(b.indexOf("*/") + 2).replace(/\/\*[\s\S]*?\*\//g, ""), /--accent|--marka|amber|--danger|--warn|!important/);
});

test("gbux8 EN sözlük: yeni dizeler eşli; var olan durum adları (Yayın kuyruğu / Chatbot) ile aynı", () => {
  const E = { "Bekleyenler": "Waiting on you", "Onay bekliyor": "Awaiting approval", "Başarısız": "Failed", "İlgini bekliyor": "Needs your attention", "Cevap bekliyor": "Awaiting reply",
    "Yayın kuyruğu": "Publishing queue", "1 yayın başarısız": "1 post failed to publish", "{n} yayın başarısız": "{n} posts failed to publish",
    "1 gönderi ilgini bekliyor": "1 post needs your attention", "{n} gönderi ilgini bekliyor": "{n} posts need your attention", "Yayın kuyruğuna git": "Open publishing queue",
    "Yayın kuyruğu durumu alınamadı.": "Couldn’t load the publishing queue status.", "Chatbot durumu alınamadı.": "Couldn’t load the chatbot status.", "{n} taslak bugün silinecek": "{n} drafts expire today" };
  for (const [tr, en] of Object.entries(E)) assert.equal(EN[tr], en, tr);
  const KQ = oku("assets/studyo-kuyruk.js"), CB = oku("assets/chatbot.js");
  // ykux4: kuyruktaki dikkat notu "İlgini bekleyenler" grubuna dönüştü; Genel bakış'ın "İlgini bekliyor" EN karşılığıyla aynı ad
  for (const s of ["L('Onay bekliyor', 'Awaiting approval')", "L('Başarısız', 'Failed')", "L('İlgini bekleyenler', 'Needs your attention')"]) assert.ok(KQ.includes(s), s);
  assert.equal(EN["İlgini bekliyor"], "Needs your attention");
  assert.ok(CB.includes("T('Cevap bekliyor','Awaiting reply')"));
});

/* ---------- vpux38: üçüncü kaynak Viral Pro + kabuk bildirimi yükleyicisi ---------- */
const PRO_OZ = (suruyor, hazir, hazir_son = hazir ? 1767000000000 : null) => ({ _s: 200, ok: true, suruyor, hazir, hazir_son });
const DEPO_AVP = (zaman = Date.now() - 60000) => JSON.stringify([{ is_id: "a".repeat(32), zaman }]);

for (const dil of ["tr", "en"]) test(`vpux38 Bekleyenler (${dil}): Viral Pro satırları kuyruk ve Chatbot'un ardından — izlenmeye hazır + hazırlanıyor; Viral Pro sekmesine götürür; hak yok`, async () => {
  const S = kur({ dil, kuyruk: PRO3, bot: botO(3), pro: PRO_OZ(1, 2) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(JSON.stringify(S.govdeler["/gen/aivideo/pro/liste"]), '["POST",{"ozet":1}]', "yalnız özet ister");
  const L = satirlar(S);
  assert.equal(L.length, 5);
  const tab = dil === "en" ? "/aivideo?tab=viral-pro" : "/aivideo?sekme=viral-pro";
  assert.deepEqual(L.slice(3), dil === "en"
    ? [{ ad: "Ready to watch: 2", href: tab, m: "Viral Pro", n: "2" }, { ad: "Preparing: 1", href: tab, m: "Viral Pro", n: "1" }]
    : [{ ad: "İzlenmeye hazır: 2", href: tab, m: "Viral Pro", n: "2" }, { ad: "Hazırlanıyor: 1", href: tab, m: "Viral Pro", n: "1" }]);
  assert.deepEqual(L.slice(0, 3).map((x) => x.m), dil === "en" ? ["Publishing queue", "Publishing queue", "Chatbot"] : ["Yayın kuyruğu", "Yayın kuyruğu", "Chatbot"], "var olan sıra değişmez");
  for (const li of S.$$("#gb-bekle li.rw").slice(3)) assert.ok(S.$("svg.rw-i", li), "video ikonu");
  assert.equal(S.ipucu8(), "3", "iskelet ipucu gb-iskelet.js'in okuduğu 1–3 aralığında kalır (HTML'de 3 iskelet satırı)");
  assert.doesNotMatch(S.D.bekle.textContent, /kaldı|left|hak|allowance|kredi|credit/i, "hak sayısı karta konmaz");
  assert.equal(S.$("#gb-bekle .btn"), null);
});

test("vpux38 Bekleyenler: yalnız Viral Pro varsa kart yalnız onunla açılır; sıfır olan Pro satırı çizilmez; hepsi 0 ise kart yok", async () => {
  const S = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(0, 1) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.D.bekle.hidden, false); assert.deepEqual(satirlar(S).map((x) => x.ad), ["İzlenmeye hazır: 1"]); assert.equal(S.ipucu8(), "1");
  const H = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(2, 0) }); H.ctx.genelYukle(); await H.coz();
  assert.deepEqual(satirlar(H).map((x) => x.ad), ["Hazırlanıyor: 2"]);
  const Z = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(0, 0), gbn: "2,2,,,,42,,1" }); Z.ctx.genelYukle(); await Z.coz();
  assert.equal(Z.D.bekle.hidden, true); assert.equal(Z.ipucu8(), "");
});

test("vpux38 Bekleyenler: Pro kapalı (404), not_ready ve özetsiz 200 (vpux38 öncesi worker tam liste döner) sessiz; 5xx/ağ kart içi uyarı, cümle kaynağı söyler", async () => {
  for (const pro of [{ _s: 404, error: "not_found" }, { _s: 503, error: "not_ready" }, { _s: 200, ok: true, isler: [], imlec: null }]) {
    const S = kur({ kuyruk: PRO3, bot: botO(0), pro }); S.ctx.genelYukle(); await S.coz();
    assert.deepEqual(satirlar(S).map((x) => x.m), ["Yayın kuyruğu", "Yayın kuyruğu"], JSON.stringify(pro)); assert.equal(S.$("#gb-bekle .ck-uyari"), null);
    const B = kur({ kuyruk: PRO0, bot: botO(0), pro }); B.ctx.genelYukle(); await B.coz();
    assert.equal(B.D.bekle.hidden, true, "Pro kapalı ve başka bekleyen yok: kart yok");
  }
  const H = kur({ kuyruk: PRO3, bot: botO(0), pro: { _s: 500, error: "server" } }); H.ctx.genelYukle(); await H.coz();
  assert.equal(satirlar(H).length, 2); assert.equal(H.$("#gb-bekle .ck-uyari__baslik").textContent, "Viral Pro durumu alınamadı.");
  const E = kur({ dil: "en", kuyruk: PRO0, bot: botO(0), pro: { _s: 0, error: "network" } }); E.ctx.genelYukle(); await E.coz();
  assert.equal(E.$("#gb-bekle .ck-uyari__baslik").textContent, "Couldn’t load the Viral Pro status.");
  assert.equal(E.$("#gb-bekle .ck-uyari__metin").textContent, "Check your connection and try again.");
  const C = kur({ kuyruk: PRO0, bot: { _s: 500, error: "server" }, pro: { _s: 500, error: "server" } }); C.ctx.genelYukle(); await C.coz();
  assert.equal(C.$("#gb-bekle .ck-uyari__baslik").textContent, "Bekleyen işler alınamadı.", "iki kaynak gelmedi, satır yok: genel cümle (satırlı eşi inceleme B1 testinde)");
  /* Yeniden dene üç ucu yineler; Pro gelince satırlar ve uyarı kalkar */
  let n = 0; const R = kur({ kuyruk: PRO0, bot: botO(0), pro: () => (n++ ? PRO_OZ(1, 0) : { _s: 500, error: "server" }) }); R.ctx.genelYukle(); await R.coz();
  R.$("#gb-bekle button").tikla(); await R.coz();
  assert.deepEqual(satirlar(R).map((x) => x.ad), ["Hazırlanıyor: 1"]); assert.equal(R.$("#gb-bekle .ck-uyari"), null);
  assert.equal(R.D.odak && R.D.odak.getAttribute("id"), "gb-h-bekle");
});

test("vpux38 yükleyici: süren iş kaydı yoksa bildirim dosyası yüklenmez ve ek istek yok; kayıt varsa kart yanıtından sonra bir kez, ilk özetle", async () => {
  const S = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(1, 0) }); S.ctx.genelYukle(); await S.coz();
  assert.equal(S.betikler.length, 0, "kayıt yok: dosya yok");
  assert.equal(S.istekler.filter((y) => y === "/gen/aivideo/pro/liste").length, 1, "yalnız kartın kendi özeti");
  const zaman = Date.now() - 60000, P = PRO_OZ(1, 0);
  const K = kur({ kuyruk: PRO0, bot: botO(0), pro: P, avp: DEPO_AVP(zaman) }); K.ctx.genelYukle(); await K.coz();
  assert.equal(K.betikler.length, 1); assert.equal(K.betikler[0].src, "/assets/aivideo-pro-bildirim.js?v=f2"); assert.equal(K.betikler[0].async, true);
  let o = null; K.ctx.window.SmcAvProBildirim = { kur: (x) => { o = x; } }; K.betikler[0].onload();
  assert.equal(o.imza, String(zaman)); assert.deepEqual({ ...o.ilk }, { ...P }, "kartın özeti ilk yanıt (ikinci istek yok)");
  assert.equal(o.href, "/aivideo?sekme=viral-pro"); assert.equal(o.dil, "tr"); assert.equal(o.istek, K.ctx.istek); assert.equal(o.degisti, K.ctx.gbBekleCanli);
  assert.equal(K.istekler.filter((y) => y === "/gen/aivideo/pro/liste").length, 1);
  /* Yeniden dene dosyayı ikinci kez yüklemez */
  K.ctx.avpBildirim(null, null); assert.equal(K.betikler.length, 1);
  /* sakin işaret aynı kayıtla: yüklenmez; yeni iş başlayınca (kayıt değişti) yüklenir */
  const Q = kur({ kuyruk: PRO0, bot: botO(0), pro: P, avp: DEPO_AVP(zaman), bil: JSON.stringify({ i: String(zaman), s: 0 }) }); Q.ctx.genelYukle(); await Q.coz();
  assert.equal(Q.betikler.length, 0);
  const Y = kur({ kuyruk: PRO0, bot: botO(0), pro: P, avp: DEPO_AVP(zaman + 5000), bil: JSON.stringify({ i: String(zaman), s: 0 }) }); Y.ctx.genelYukle(); await Y.coz();
  assert.equal(Y.betikler.length, 1);
  /* 24 saati geçmiş, bozuk ya da boş kayıt: yok; eski tek nesne biçimi: var */
  for (const v of [DEPO_AVP(Date.now() - 864e5 - 1000), "{bozuk", "[]", JSON.stringify([{ zaman: Date.now() }])]) {
    const X = kur({ kuyruk: PRO0, bot: botO(0), pro: P, avp: v }); X.ctx.genelYukle(); await X.coz(); assert.equal(X.betikler.length, 0, v);
  }
  const T = kur({ kuyruk: PRO0, bot: botO(0), pro: P, avp: JSON.stringify({ is_id: "b".repeat(32), zaman }) }); T.ctx.genelYukle(); await T.coz();
  assert.equal(T.betikler.length, 1);
  /* ÖRNEK kipinde yok; Genel bakışta avpSonra çalışmaz (kart yükler) */
  const O = kur({ avp: DEPO_AVP() }); O.ctx.ORNEK = true; O.ctx.ornekListe = () => []; O.ctx.genelYukle(); await O.coz(); O.ctx.avpSonra(); assert.equal(O.betikler.length, 0);
  const G = kur({ avp: DEPO_AVP() }); G.ctx.avpSonra(); assert.equal(G.betikler.length, 0);
});

test("vpux38 canlı güncelleme: satır sayısı aynıysa kart yerinde değişir (Hazırlanıyor → İzlenmeye hazır, kayma yok); sayı değişirse, uyarı varken ya da odak karttayken dokunulmaz", async () => {
  const S = kur({ kuyruk: PRO0, bot: botO(2), pro: PRO_OZ(1, 0) }); S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(satirlar(S).map((x) => x.ad), ["Cevap bekliyor: 2", "Hazırlanıyor: 1"]);
  S.ctx.gbBekleCanli(PRO_OZ(0, 1)); assert.deepEqual(satirlar(S).map((x) => x.ad), ["Cevap bekliyor: 2", "İzlenmeye hazır: 1"]);
  S.ctx.gbBekleCanli(PRO_OZ(1, 1)); assert.equal(satirlar(S).length, 2, "satır sayısı artacaktı: kart açılıştaki hâlinde (CLS 0)");
  S.ctx.gbBekleCanli(PRO_OZ(0, 0)); assert.equal(S.D.bekle.hidden, false, "kart kalkacaktı: dokunulmaz");
  S.ctx.gbBekleCanli({ _s: 500 }); assert.deepEqual(satirlar(S).map((x) => x.ad), ["Cevap bekliyor: 2", "İzlenmeye hazır: 1"], "hata yanıtı çizilmez");
  const F = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(1, 0) }); F.ctx.genelYukle(); await F.coz();
  F.D.odak = F.$("#gb-bekle a.rw-t"); F.ctx.gbBekleCanli(PRO_OZ(0, 1)); assert.deepEqual(satirlar(F).map((x) => x.ad), ["Hazırlanıyor: 1"], "odak satırdayken satır yerinden sökülmez");
  const H = kur({ kuyruk: { _s: 500, error: "server" }, bot: botO(0), pro: PRO_OZ(1, 0) }); H.ctx.genelYukle(); await H.coz();
  H.ctx.gbBekleCanli(PRO_OZ(0, 1)); assert.deepEqual(satirlar(H).map((x) => x.ad), ["Hazırlanıyor: 1"], "uyarılı kart yeniden çizilmez");
  const Y = kur({ kuyruk: PRO0, bot: botO(0), pro: { _s: 404 } }); Y.ctx.genelYukle(); await Y.coz();
  Y.ctx.gbBekleCanli(PRO_OZ(0, 1)); assert.equal(Y.D.bekle.hidden, true, "gizli kart açılmaz (yeni kart kayma yaratır; toast söyler)");
});

test("vpux38 EN sözlük + kaynak: Pro satır ve uyarı dizeleri eşli; yükleyici smc-hesap.js'te küçük, Web Notification API yok, ?v pin", () => {
  for (const [tr, en] of Object.entries({ "İzlenmeye hazır": "Ready to watch", "Hazırlanıyor": "Preparing", "Viral Pro durumu alınamadı.": "Couldn’t load the Viral Pro status." })) assert.equal(EN[tr], en, tr);
  assert.ok(HESAP.includes("var AVP_V='f2',AVP_D='smc-avpro-is',AVP_I='smc-avpro-bil'"));
  assert.ok(HESAP.includes("oturumKur(r.user);yukle();avpSonra();"), "korumalı sayfa oturum doğrulanınca");
  const blok = kes("var AVP_V=", "function avpSonra(");
  assert.doesNotMatch(blok + oku("assets/aivideo-pro-bildirim.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bNotification\b|requestPermission|serviceWorker/);
  assert.ok(blok.length < 1600, "yükleyici küçük: " + blok.length);
});

/* ---------- vpux38 inceleme düzeltmeleri (B1, B2, B3, B5, B7) ---------- */
test("vpux38 inceleme B1: genel cümle yalnız hiç satır gelmediğinde; iki kaynak gelmediyse satırlar dururken ikisi adıyla (TR + EN)", async () => {
  const E500 = { _s: 500, error: "server" };
  for (const [o, cumle, n] of [
    [{ kuyruk: PRO3, bot: E500, pro: E500 }, "Chatbot ve Viral Pro durumu alınamadı.", 2],
    [{ kuyruk: E500, bot: E500, pro: PRO_OZ(1, 0) }, "Yayın kuyruğu ve Chatbot durumu alınamadı.", 1],
    [{ kuyruk: E500, bot: botO(2), pro: E500 }, "Yayın kuyruğu ve Viral Pro durumu alınamadı.", 1],
    [{ kuyruk: E500, bot: E500, pro: E500 }, "Bekleyen işler alınamadı.", 0],
    [{ kuyruk: E500, bot: E500, pro: PRO_OZ(0, 0) }, "Bekleyen işler alınamadı.", 0],
    [{ kuyruk: E500, bot: E500, pro: { _s: 404 } }, "Bekleyen işler alınamadı.", 0],
  ]) {
    const S = kur(o); S.ctx.genelYukle(); await S.coz();
    assert.equal(satirlar(S).length, n, cumle); assert.equal(S.$("#gb-bekle .ck-uyari__baslik").textContent, cumle);
    assert.equal(S.$$("#gb-bekle .ck-uyari").length, 1, "tek uyarı");
  }
  const E = kur({ dil: "en", kuyruk: PRO3, bot: E500, pro: E500 }); E.ctx.genelYukle(); await E.coz();
  assert.equal(E.$("#gb-bekle .ck-uyari__baslik").textContent, "Couldn’t load the chatbot and Viral Pro status.");
  for (const [tr, en] of Object.entries({ "Yayın kuyruğu ve Chatbot durumu alınamadı.": "Couldn’t load the publishing queue and chatbot status.",
    "Yayın kuyruğu ve Viral Pro durumu alınamadı.": "Couldn’t load the publishing queue and Viral Pro status.", "Chatbot ve Viral Pro durumu alınamadı.": "Couldn’t load the chatbot and Viral Pro status." })) assert.equal(EN[tr], en, tr);
});

test("vpux38 inceleme B2: canlı güncelleme sessiz — #gb-durum yeniden yazılmaz (öteki kartın uyarısı ikinci kez okunmaz)", async () => {
  const S = kur({ kuyruk: PRO0, bot: botO(2), pro: PRO_OZ(1, 0) }); S.ctx.genelYukle(); await S.coz();
  S.D.durum.textContent = "Önceki duyuru";
  S.ctx.gbBekleCanli(PRO_OZ(0, 1));
  assert.deepEqual(satirlar(S).map((x) => x.ad), ["Cevap bekliyor: 2", "İzlenmeye hazır: 1"]);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(S.D.durum.textContent, "Önceki duyuru", "duyuru bölgesine dokunulmaz (toast duyurur)");
});

test("vpux38 inceleme B3: Pro ucu 403 (e-posta doğrulanmamış) kartta sessiz — kalıcı uyarı yok", async () => {
  const S = kur({ kuyruk: PRO3, bot: botO(0), pro: { _s: 403, error: "email_unverified" } }); S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(satirlar(S).map((x) => x.m), ["Yayın kuyruğu", "Yayın kuyruğu"]); assert.equal(S.$("#gb-bekle .ck-uyari"), null);
  const B = kur({ kuyruk: PRO0, bot: botO(0), pro: { _s: 403, error: "email_unverified" } }); B.ctx.genelYukle(); await B.coz();
  assert.equal(B.D.bekle.hidden, true);
});

test("vpux38 inceleme B5: bu sekmede Pro kapalı (404) öğrenildiyse uç yeniden sorulmaz; başka hesap ya da sonradan başlayan Pro işi yine sorar", async () => {
  const say = (S) => S.istekler.filter((y) => y === "/gen/aivideo/pro/liste").length;
  const S = kur({ kuyruk: { _s: 500, error: "server" }, bot: botO(0), pro: { _s: 404, error: "not_found" } }); S.ctx.genelYukle(); await S.coz();
  assert.equal(say(S), 1); assert.match(S.depoV["smc-avpro-yok"] || "", /^42:\d+$/);
  S.$("#gb-bekle button").tikla(); await S.coz();
  assert.equal(say(S), 1, "Yeniden dene Pro'yu yeniden sormaz"); assert.equal(S.istekler.filter((y) => y === "/publish/jobs?ozet=1").length, 2);
  const K = kur({ kuyruk: PRO3, bot: botO(0), pro: PRO_OZ(1, 0) }); K.depoV["smc-avpro-yok"] = "42:" + Date.now(); K.ctx.genelYukle(); await K.coz();
  assert.equal(say(K), 0, "sonraki açılış: istek yok"); assert.deepEqual(satirlar(K).map((x) => x.m), ["Yayın kuyruğu", "Yayın kuyruğu"]); assert.equal(K.$("#gb-bekle .ck-uyari"), null);
  const H = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(1, 0) }); H.depoV["smc-avpro-yok"] = "7:" + Date.now(); H.ctx.genelYukle(); await H.coz();
  assert.equal(say(H), 1, "başka hesabın işareti geçmez");
  const Y = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(1, 0), avp: DEPO_AVP(Date.now() - 60000) }); Y.depoV["smc-avpro-yok"] = "42:" + (Date.now() - 120000); Y.ctx.genelYukle(); await Y.coz();
  assert.equal(say(Y), 1, "işaretten sonra bu tarayıcıda Pro işi başladı: sorulur"); assert.deepEqual(satirlar(Y).map((x) => x.ad), ["Hazırlanıyor: 1"]);
  const O = kur({ kuyruk: PRO0, bot: botO(0), pro: PRO_OZ(1, 0) }); O.ctx.genelYukle(); await O.coz(); assert.equal(O.depoV["smc-avpro-yok"], undefined, "200: işaret yazılmaz");
});

test("vpux38 inceleme B7: bildirim dosyası ödeme sayfasında yüklenmez; öteki korumalı sayfada boşta yüklenir", () => {
  const A = kur({ avp: DEPO_AVP() }); A.ctx.SAYFA = "odeme"; A.ctx.window.requestIdleCallback = (f) => f(); A.ctx.avpSonra(); assert.equal(A.betikler.length, 0);
  const E = kur({ avp: DEPO_AVP() }); E.ctx.SAYFA = "editor"; E.ctx.window.requestIdleCallback = (f) => f(); E.ctx.avpSonra(); assert.equal(E.betikler.length, 1);
  assert.equal(E.betikler[0].src, "/assets/aivideo-pro-bildirim.js?v=f2");
});
