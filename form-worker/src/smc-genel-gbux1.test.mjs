// node --test src/smc-genel-gbux1.test.mjs — gbux1 Genel bakış temel durumları (gbux/YOL.md §1 gbux1). Ağ yok.
// 1) Yükleniyor görünür: ana bölüm HTML'de hidden değil; kart içi gizli "Yükleniyor…" metinleri tek role=status (#gb-durum) öğesine indi;
//    iskelet nihai satır boyunda, smc-hesap.css body[data-sayfa="genel"] kapsamında. İnceleme düzeltmesi: satır sayısı son ziyaretten
//    (smc-gb-n → gb-iskelet.js eşzamanlı, ızgaradan önce; ilk ziyarette taslak 2, bağlantı 3), taslak satırı kart genişliğine göre
//    iki sabit kalıptan biri (başlık tek satırda kısalır), taslak/bağlantı gövdesi en az 2 satır boyunda.
// 2) Kartlar bağımsız dolar: smc-hesap.js'ten çıkarılan gerçek Genel bakış fonksiyonları vm'de küçük sahte DOM'la çalışır —
//    üç istek aynı dalgada başlar, her yanıt kendi kartını çizer; tam sayfa geçişler yalnız taslak ucunda (401, 404, origin, sınır kodu).
// 3) Kısmi hata sözleşmesi: kart içi ck-uyari--uyari (role=status) + var olan cümle + ck-durum__kod + o kartı yineleyen btn-cizgi
//    "Yeniden dene"; ağda "Bağlantını kontrol edip yeniden dene."; tek duyuru #gb-durum; ölü radar red dalı yok.
// 4) Ağ hatasında tek cümle: hataSun ağda kartın "sunucu yanıt vermedi" cümlesini gizler (beş sayfada ortak).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const HESAP = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css");
const SAYFA = [["genel-bakis.html", "tr", "Yükleniyor…"], ["en/overview.html", "en", "Loading…"]];
const bolum = (h, ad) => { const m = h.match(new RegExp(`<section data-ekran="${ad}"[\\s\\S]*?\\n  </section>`)); assert.ok(m, ad + " bölümü yok"); return m[0]; };

/* ---------- 1) HTML + CSS ---------- */
for (const [p, dil, yuk] of SAYFA) {
  test(`gbux1 HTML ${dil}: ana bölüm ilk karede görünür, tek role=status, iskelet nihai boyutta, güncel ?v`, () => {
    const h = oku(p), s = bolum(h, "ana");
    assert.match(s, /^<section data-ekran="ana" aria-labelledby="h-genel">/, "ana bölümde hidden yok");
    for (const ad of ["kapali", "yakinda", "hata"]) assert.match(bolum(h, ad), new RegExp(`^<section data-ekran="${ad}" aria-labelledby="h-${ad}" hidden>`), ad + " gizli başlar");
    /* tek gizli durum öğesi (BL §14), kart gövdelerinde ayrı gizli metin yok; gbux2: ikinci role=status boş Sıradaki adım şeridi kabı (#gb-adim) */
    assert.equal((s.match(/role="status"/g) || []).length, 2);
    assert.equal((s.match(/<div class="gb-adim" id="gb-adim" role="status"><\/div>/g) || []).length, 1);
    /* gbux6: şerit kabı ve iskelet betiği başlık bloğunun (.ekran-bas) içinde, başlık düğmesinden sonra; Başlarken başlık bloğunun hemen altında */
    assert.ok(s.includes(`<span>${dil === "tr" ? "Yeni içerik oluştur" : "Create new content"}</span></a>\n        <script src="/assets/gb-iskelet.js?v=f9"></script>\n        <div class="gb-adim" id="gb-adim" role="status"></div>\n      </div>\n      <p class="ck-gizli" id="gb-durum" role="status">${yuk}</p>\n      <section class="ck-kart gb-basla" id="gb-basla" aria-labelledby="gb-h-basla">`),
      "gb-iskelet.js eşzamanlı (defer/async yok) ve şeritten hemen önce; gbux5: şeridin altında Başlarken");
    /* gbux4: Oluştur ızgarası şeritle kartlar arasında (smc-genel-gbux4) */
    assert.ok(s.includes('      </section>\n      <div class="ck-izgara ck-izgara--2 gb-izgara">'));
    assert.equal((s.match(/class="ck-gizli"(?! data-gb-pro)/g) || []).length, 1, "gbux4: Editör kutusundaki gizli ' · Pro’da var' eki ayrıca");
    const govde = (id) => { const m = s.match(new RegExp(`<div class="ck-kart__govde" id="${id}" aria-busy="true">([^\\n]*?)</div>\\n`)); assert.ok(m, id); return m[1]; };
    const say = (g, re) => (g.match(re) || []).length;
    assert.equal(say(govde("gb-taslak"), /ck-iskelet--satir/g), 5, "en çok 5 taslak; fazlası CSS'le gizlenir");
    assert.equal(say(govde("gb-bag"), /ck-iskelet--satir/g), 4, "en çok 4 bağlantı (LinkedIn, Instagram, TikTok, YouTube)");
    assert.equal(say(govde("gb-radar"), /ck-iskelet--satir/g), 2);
    assert.equal(say(govde("gb-radar"), /ck-iskelet--metin/g), 1);
    for (const id of ["gb-taslak", "gb-bag", "gb-radar"]) assert.doesNotMatch(govde(id), /ck-gizli|Yükleniyor|Loading/, id);
    /* tek amber: başlıktaki Yeni içerik oluştur */
    assert.equal((s.match(/data-birincil/g) || []).length, 1);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f75">'));
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f117" defer></script>'));
    assert.ok(h.includes('<main class="st-icerik" id="icerik" tabindex="-1" aria-busy="true" aria-labelledby="h-genel">'), "#icerik aria-busy ekran('ana') ile kalkar");
  });
}

test("gbux1 CSS: iskelet satırı .gb-satir boyunda (44 px + 2 × 4 px dolgu + 1 px çizgi), yalnız Genel bakış kapsamında", () => {
  /* gbux6: gövde üst boşluğu --s2 — iskelet satırı yine ilk satırın içeriğiyle aynı yerde başlar */
  assert.ok(SH.includes('body[data-sayfa="genel"] .gb-kart>.ck-kart__govde[aria-busy="true"]{gap:calc(var(--s2) + 1px);padding-block:calc(var(--s2) + var(--s1)) calc(var(--ck-s16) + var(--s1))}'));
  assert.ok(SH.includes('body[data-sayfa="genel"] .gb-kart>.ck-kart__govde[aria-busy="true"]>.ck-iskelet--satir{height:var(--gb-sh,var(--dokunma))}'));
  /* satır sayısı kökteki data-gb-t / data-gb-b'den; öznitelik yoksa taslak 2, bağlantı 3 */
  for (const k of ['html:not([data-gb-t="3"]):not([data-gb-t="4"]):not([data-gb-t="5"]) body[data-sayfa="genel"] #gb-taslak>.ck-iskelet--satir:nth-child(n+3),',
    'html[data-gb-t="3"] body[data-sayfa="genel"] #gb-taslak>.ck-iskelet--satir:nth-child(n+4),', 'html[data-gb-t="4"] body[data-sayfa="genel"] #gb-taslak>.ck-iskelet--satir:nth-child(n+5),',
    'html:not([data-gb-b="2"]):not([data-gb-b="4"]) body[data-sayfa="genel"] #gb-bag>.ck-iskelet--satir:nth-child(n+4),',
    'html[data-gb-b="2"] body[data-sayfa="genel"] #gb-bag>.ck-iskelet--satir:nth-child(n+3){display:none}',
    /* 0/1 taslak, boş durum ve kart içi uyarı iskeletin en küçük boyuna sığar */
    'body[data-sayfa="genel"] .gb-kart>:is(#gb-taslak,#gb-bag){min-height:calc(2 * var(--gb-sh,var(--dokunma)) + 4 * var(--s1) + 1px + var(--s2) + var(--ck-s16))}',
    /* gbux7: taslak satırı her genişlikte aynı kalıp (başlık + altında meta); iskelet satırı onun boyunda (smc-genel-gbux7.test.mjs) */
    'html:not([data-gb-t="0"]) body[data-sayfa="genel"] .gb-kart>#gb-taslak[aria-busy="true"]>.ck-iskelet--satir{height:calc(var(--ck-lh-14) + var(--s0) + var(--ck-lh-13))}']) assert.ok(SH.includes(k), k);
  assert.doesNotMatch(SH, /@container gb-taslak/);
  /* studyo.css gb-* kuralları korunur (Ayarlar kotaCiz kullanıyor) */
  const SC = oku("assets/studyo.css");
  for (const k of [".gb-satir{", ".gb-liste{", ".gb-kota{", ".gb-alt{"]) assert.ok(SC.includes(k), k);
});

/* ---------- 2–3) smc-hesap.js Genel bakış: gerçek fonksiyonlar vm'de ---------- */
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i > 0 && j > i, bas); return HESAP.slice(i, j); };
const GENEL = kes("function kartBitir(k)", "/* Ayarlar > Plan ve kullanım (#ay-kota");
const KOD = kes("var SON_HATA=null", "function hataSun(");
const BOLUM = kes("function bolumYok(j)", "\n");
const EN = { "Taslaklar alınamadı.": "Couldn’t load drafts.", "Bağlantı durumu alınamadı.": "Couldn’t load connection status.", "Rakip durumu alınamadı.": "Couldn’t load competitor status.",
  "Bağlantını kontrol edip yeniden dene.": "Check your connection and try again.", "Yeniden dene": "Try again", "Kod: {k}": "Code: {k}" };

/* küçük sahte DOM: basit seçiciler (etiket, #id, .sınıf bileşimleri) + torun birleştiricisi */
function sahteDom() {
  let odak = null;
  const D = {};
  const yeni = (tag, cls) => {
    const e = { tagName: tag.toUpperCase(), cocuk: [], parentNode: null, hidden: false, ozn: {}, _metin: "", olay: {},
      classList: { s: new Set((cls || "").split(" ").filter(Boolean)), contains(c) { return this.s.has(c); }, add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); } },
      get className() { return [...this.classList.s].join(" "); }, set className(v) { this.classList.s = new Set(String(v).split(" ").filter(Boolean)); },
      get id() { return this.ozn.id || ""; },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? this.className : (this.ozn[k] ?? null); },
      removeAttribute(k) { delete this.ozn[k]; }, hasAttribute(k) { return k in this.ozn; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      get textContent() { return this._metin + this.cocuk.map((c) => c.textContent).join(""); },
      set textContent(v) { for (const c of this.cocuk) c.parentNode = null; this.cocuk = []; this._metin = v == null ? "" : String(v); },
      get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === D.govde; },
      closest(sec) { for (let x = this; x; x = x.parentNode) if (uy(x, sec)) return x; return null; },
      querySelector(sec) { return bul(sec, this); },
      addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
      click(detail = 1) { (this.olay.click || []).forEach((f) => f({ preventDefault() {}, detail })); },
      focus(o) { odak = this; this.fv = !!(o && o.focusVisible); } };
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
  const ana = D.govde.appendChild(yeni("section"));
  const bas = ana.appendChild(yeni("div", "ekran-bas")); D.yeniBtn = bas.appendChild(yeni("a", "btn btn-ana gb-yeni"));
  D.durum = ana.appendChild(yeni("p", "ck-gizli")); D.durum.setAttribute("id", "gb-durum"); D.durum.textContent = "Yükleniyor…";
  for (const [id, h] of [["gb-taslak", "gb-h-taslak"], ["gb-bag", "gb-h-bag"], ["gb-radar", "gb-radar-b"]]) {
    const kart = ana.appendChild(yeni("section", "ck-kart gb-kart" + (id === "gb-radar" ? " gb-radar" : "")));
    const kb = kart.appendChild(yeni("div", "ck-kart__bas")); const hh = kb.appendChild(yeni("h2", "ck-kart__baslik")); hh.setAttribute("id", h); kb.appendChild(yeni("a", "bag"));
    const g = kart.appendChild(yeni("div", "ck-kart__govde")); g.setAttribute("id", id); g.setAttribute("aria-busy", "true"); g.appendChild(yeni("span", "ck-iskelet ck-iskelet--satir"));
  }
  return { D, yeni, $: (sec, k) => bul(sec, k), odak: () => odak };
}

function kur({ dil = "tr", yanit }) {
  const { D, yeni, $, odak } = sahteDom();
  const log = { istek: [], ekran: [], oturum: 0, hata: [], odak: [] };
  const depoV = {}, depoS = { getItem: (k) => (k in depoV ? depoV[k] : null), setItem: (k, v) => { depoV[k] = String(v); } };
  let bekleyen = [];
  const sozVer = (ad, j) => new Promise((ok) => bekleyen.push(() => ok({ ...j })));
  const ctx = {
    dil, ORNEK: false, MOCKHOST: false, liste: [], bag: {}, bagP: ["linkedin", "instagram"], BAGAD: { linkedin: "LinkedIn", instagram: "Instagram" },
    ROZET: { bagli: ["rozet rozet-ok", "Bağlı"], hazir: ["rozet rozet-notr", "Bağlı değil"] }, PIKON: { linkedin: [], instagram: [] },
    $, setTimeout, zaman: (f, ms) => setTimeout(f, ms),
    el: (tag, cls, txt, ozn) => { const e = yeni(tag, cls); if (txt != null) e.textContent = txt; for (const k in ozn || {}) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => { let r = dil === "en" && EN[s] ? EN[s] : s; if (p) r = r.replace(/\{(\w+)\}/g, (m, k) => p[k]); return r; },
    ikonYap: () => yeni("svg", "ikon"),
    yol: (k) => "/" + k, studyoHref: () => "/", padAd: () => "LinkedIn", tarih: () => "24 Aralık 2026", goreTarih: () => ({ metin: "Bugün 14:20", tam: "24 Aralık 2026 14:20", iso: "2026-12-24T11:20:00.000Z" }), kalanGun: () => "Silinmesine 2 gün", bugunSilinir: () => false, silinmeBilgi: () => ({ metin: "Silinmesine 2 gün", tam: "27 Aralık 2026 14:20", iso: "2026-12-27T11:20:00.000Z", bugun: false }),
    bosMu: (b) => b.getAttribute("aria-busy") === "true",
    mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    ekran: (ad, o) => { log.ekran.push(ad); log.odak.push(o ? 1 : 0); }, oturumBitti: () => { log.oturum++; }, hataGoster: (k, o, s) => { log.hata.push([k, s]); log.odak.push(o ? 1 : 0); },
    depo: (t) => (t === "l" ? depoS : null), SON_HATA: null, SAHIP_ID: null, kotaAl: () => {} /* gbux2: hak bekleme; bu dosyada şerit kabı yok */,
    ornekListe: () => [], ornekBag: () => {}, radarOrnek: () => ({}),
    taslakGetir: () => { log.istek.push("drafts"); return sozVer("drafts", yanit.drafts()).then((j) => { if (j._s === 200) ctx.liste = j.drafts || []; return j; }); },
    baglarGetir: () => { log.istek.push("connections"); return sozVer("connections", yanit.connections()); },
    istek: (y) => { log.istek.push(y); return sozVer(y, yanit.radar()); },
  };
  vm.runInNewContext(BOLUM + "\n" + KOD + "\n" + GENEL + "\nthis.genelYukle=genelYukle;", ctx);
  const coz = async () => { while (bekleyen.length) { const b = bekleyen; bekleyen = []; b.forEach((f) => f()); await new Promise((r) => setTimeout(r, 120)); } };
  return { ctx, D, $, log, coz, odak, depoV, bekleyenSay: () => bekleyen.length };
}
const OK = { drafts: () => ({ _s: 200, drafts: [{ id: 1, konu: "A", p: "linkedin" }] }), connections: () => ({ _s: 200 }), radar: () => ({ _s: 200, ozet: { firma: 1, yeni7: 2, firmalar: [{ id: 1, ad: "X", yeni7: 2 }] } }) };
const uyari = ($, id) => { const u = $(`#${id} .ck-uyari`); if (!u) return null;
  return { sinif: u.className, rol: u.getAttribute("role"), p: u.cocuk[1].cocuk.filter((x) => x.tagName === "P").map((x) => [x.className, x.textContent]),
    dugme: $(`#${id} .ck-uyari button`), ikon: u.cocuk[0].getAttribute("class") }; };

test("gbux1 istek dalgası: taslak, bağlantı ve radar aynı anda başlar (Promise.all / şelale yok); ana bölüm hemen açılır", async () => {
  const S = kur({ yanit: OK });
  S.ctx.genelYukle();
  assert.deepEqual(S.log.istek, ["drafts", "connections", "/app/radar?ozet=1"], "üç istek de ilk yanıttan önce gitti");
  assert.equal(S.bekleyenSay(), 3);
  assert.deepEqual(S.log.ekran, ["ana"], "ekran('ana') istekleri beklemez (#icerik aria-busy ilk çizimde kalkar)");
  assert.equal(S.D.durum.textContent, "Yükleniyor…");
  await S.coz();
  for (const id of ["gb-taslak", "gb-bag", "gb-radar"]) assert.equal(S.$("#" + id).getAttribute("aria-busy"), null, id);
  assert.equal(S.$("#gb-taslak li.rw").textContent.startsWith("A"), true);
  assert.equal(S.D.durum.textContent, "", "hepsi geldiyse duyuru boşalır");
  assert.equal(S.log.hata.length + S.log.oturum, 0);
  /* statik: eski bekleme ve sonradan başlayan radar yok */
  assert.doesNotMatch(HESAP, /Promise\.all\(\[taslakGetir\(false\),baglarGetir\(\)\]\)/);
  assert.doesNotMatch(HESAP, /zaman\(radarKart,0\)/);
  assert.ok(HESAP.includes("ekran('ana');gbTaslakYukle();gbBagYukle();radarKart();"));
});

test("gbux1 kartlar bağımsız: taslak 500 yalnız taslak kartında uyarı; bağlantı ve radar dolu; tam sayfa hata yok", async () => {
  const S = kur({ yanit: { ...OK, drafts: () => ({ _s: 500, error: "server" }) } });
  S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(S.log.ekran, ["ana"]); assert.equal(S.log.hata.length, 0);
  const u = uyari(S.$, "gb-taslak");
  assert.equal(u.sinif, "ck-uyari ck-uyari--uyari gb-uyari");
  assert.equal(u.rol, "status", "kısmi uyarı alert değil");
  assert.equal(u.ikon, "ikon ck-ikon");
  assert.deepEqual(u.p, [["ck-uyari__baslik", "Taslaklar alınamadı."], ["ck-durum__kod", "Kod: 500 · server"]]);
  assert.equal(u.dugme.className, "btn btn-cizgi"); assert.equal(u.dugme.textContent, "Yeniden dene"); assert.equal(u.dugme.getAttribute("type"), "button");
  assert.ok(S.$("#gb-bag ul.gb-rows") && S.$("#gb-radar ul.gb-rows"), "öteki kartlar dolu");
  assert.equal(S.D.durum.textContent, "Taslaklar alınamadı.", "tek duyuru");
  /* tek amber: kart uyarısında btn-ana yok */
  assert.equal(S.$("#gb-taslak .btn-ana"), null);
});

test("gbux1 ağ hatası kartta: tek ek cümle 'Bağlantını kontrol edip yeniden dene.' + Kod: network; iki kart düşerse tek duyuru (TR + EN)", async () => {
  const S = kur({ yanit: { ...OK, connections: () => ({ _s: 0, error: "network" }), radar: () => ({ _s: 503, error: "internal" }) } });
  S.ctx.genelYukle(); await S.coz();
  assert.deepEqual(uyari(S.$, "gb-bag").p, [["ck-uyari__baslik", "Bağlantı durumu alınamadı."], ["ck-uyari__metin", "Bağlantını kontrol edip yeniden dene."], ["ck-durum__kod", "Kod: network"]]);
  assert.deepEqual(uyari(S.$, "gb-radar").p, [["ck-uyari__baslik", "Rakip durumu alınamadı."], ["ck-durum__kod", "Kod: 503 · internal"]]);
  assert.ok(S.$("#gb-taslak ul.gb-rows"));
  assert.equal(S.D.durum.textContent, "Bağlantı durumu alınamadı. Rakip durumu alınamadı.");
  const E = kur({ dil: "en", yanit: { ...OK, drafts: () => ({ _s: 0, error: "network" }) } });
  E.ctx.genelYukle(); await E.coz();
  const u = uyari(E.$, "gb-taslak");
  assert.deepEqual(u.p, [["ck-uyari__baslik", "Couldn’t load drafts."], ["ck-uyari__metin", "Check your connection and try again."], ["ck-durum__kod", "Code: network"]]);
  assert.equal(u.dugme.textContent, "Try again");
  /* radar 200 ama özet yok: kod satırı yok (2xx kod gösterilmez) */
  const R = kur({ yanit: { ...OK, radar: () => ({ _s: 200 }) } });
  R.ctx.genelYukle(); await R.coz();
  assert.deepEqual(uyari(R.$, "gb-radar").p, [["ck-uyari__baslik", "Rakip durumu alınamadı."]]);
});

test("gbux1 Yeniden dene: yalnız o kartın ucu bir kez istenir; başarıda odak kart başlığına, yine hatada yeni düğmeye", async () => {
  let bagS = 500;
  const S = kur({ yanit: { ...OK, connections: () => (bagS === 200 ? { _s: 200 } : { _s: bagS, error: "server" }), radar: () => ({ _s: 500, error: "server" }) } });
  S.ctx.genelYukle(); await S.coz();
  const once = S.log.istek.length;
  let b = uyari(S.$, "gb-bag").dugme; b.focus(); b.click();
  assert.equal(b.getAttribute("aria-busy"), "true", "istek sürerken düğme meşgul, odak düğmede");
  assert.equal(S.odak(), b);
  b.click(); /* meşgulken ikinci tık yeni istek açmaz */
  assert.deepEqual(S.log.istek.slice(once), ["connections"]);
  await S.coz();
  const yeniB = uyari(S.$, "gb-bag").dugme;
  assert.notEqual(yeniB, b); assert.equal(S.odak(), yeniB, "yine hata: odak yeni Yeniden dene düğmesinde");
  assert.equal(S.D.durum.textContent, "Bağlantı durumu alınamadı.");
  bagS = 200; const once2 = S.log.istek.length;
  yeniB.click(); await S.coz();
  assert.deepEqual(S.log.istek.slice(once2), ["connections"], "taslak ve radar yeniden istenmez");
  assert.equal(uyari(S.$, "gb-bag"), null); assert.ok(S.$("#gb-bag ul.gb-rows"));
  const h = S.$("#gb-h-bag"); assert.equal(S.odak(), h); assert.equal(h.getAttribute("tabindex"), "-1");
  assert.equal(S.D.durum.textContent, "");
  assert.ok(uyari(S.$, "gb-radar"), "radar uyarısı yerinde kalır");
  /* radar kartının düğmesi yalnız radar ucunu yineler */
  const once3 = S.log.istek.length; uyari(S.$, "gb-radar").dugme.click(); await S.coz();
  assert.deepEqual(S.log.istek.slice(once3), ["/app/radar?ozet=1"]);
});

test("gbux1 tam sayfa geçişler yalnız taslak ucunda: 401 oturum, 404/not_ready yakında, origin kapalı, sınır kodu kilit kartı", async () => {
  const dur = async (drafts, bekle) => { const S = kur({ yanit: { ...OK, drafts: () => drafts } }); S.ctx.genelYukle(); await S.coz(); bekle(S); };
  await dur({ _s: 401, error: "auth" }, (S) => assert.equal(S.log.oturum, 1));
  await dur({ _s: 404, error: "not_found" }, (S) => assert.deepEqual(S.log.ekran, ["ana", "yakinda"]));
  await dur({ _s: 503, error: "not_ready" }, (S) => assert.deepEqual(S.log.ekran, ["ana", "yakinda"]));
  await dur({ _s: 403, error: "origin" }, (S) => assert.deepEqual(S.log.ekran, ["ana", "kapali"]));
  for (const k of ["trial_ended", "plan_required", "limit"]) await dur({ _s: 403, error: k }, (S) => { assert.deepEqual(S.log.hata, [[k, 403]]); assert.equal(uyari(S.$, "gb-taslak"), null); });
  /* bağlantı / radar 401 → oturum; radar bölüm yok → kart gizli, uyarı yok */
  const B = kur({ yanit: { ...OK, connections: () => ({ _s: 401 }) } }); B.ctx.genelYukle(); await B.coz(); assert.equal(B.log.oturum, 1);
  const R = kur({ yanit: { ...OK, radar: () => ({ _s: 404 }) } }); R.ctx.genelYukle(); await R.coz();
  assert.equal(S_gizli(R), true); assert.equal(uyari(R.$, "gb-radar"), null); assert.equal(R.D.durum.textContent, "");
});
const S_gizli = (S) => S.$("#gb-radar").closest(".gb-kart").hidden;

test("gbux1 kaynak: eski p.ince hata satırları ve ölü radar red dalı yok; yeni EN anahtarı var", () => {
  assert.doesNotMatch(HESAP, /el\('p','ince',t\('(Bağlantı|Rakip) durumu alınamadı\.'\)\)/);
  assert.doesNotMatch(HESAP, /\},function\(\)\{var k2=\$\('#gb-radar'\)/);
  assert.ok(HESAP.includes('"Taslaklar alınamadı.":"Couldn’t load drafts."'));
  /* hak/fiyat/Viral dokunulmaz: kart uyarısı Planları gör ya da hak metni yazmaz (gbux2: "Planları gör" yalnız Sıradaki adım şeridinde, smc-genel-gbux2) */
  assert.doesNotMatch(kes("function gbKartHata(", "function genelYukle("), /Planları gör|fiyatlar|viral/i);
  /* vpux38: Bekleyenler kartının üçüncü kaynağı Viral Pro (ayrı ürün; adı ve sekme adresi) — Viral bayrağı/hak kodu yine yok */
  assert.doesNotMatch(GENEL.replace(/viral[ -]pro/gi, ""), /viral/i);
});

/* ---------- 4) hataSun: ağda tek cümle ---------- */
test("gbux1 hataSun: ağ hatasında kartın 'sunucu yanıt vermedi' cümlesi gizli, yalnız 'Bağlantını kontrol edip yeniden dene.'; kod değişince geri gelir", () => {
  assert.ok(HESAP.includes("if(b)b.hidden=sn;if(m)m.hidden=sn||ag;"));
  const { D, yeni, $ } = sahteDom();
  const kart = D.govde.appendChild(yeni("div", "sheet ck-durum ck-durum--hata"));
  const m = kart.appendChild(yeni("p", "ck-durum__metin")); m.textContent = "Sunucu yanıt vermedi.";
  const ey = kart.appendChild(yeni("div", "ck-durum__eylem")); const tb = ey.appendChild(yeni("button", "btn btn-ana")); tb.setAttribute("id", "hata-tekrar");
  const hk = kart.appendChild(yeni("p", "ck-durum__kod")); hk.setAttribute("id", "hata-kod");
  /* insertBefore + classList.toggle sahte DOM'a eklenir */
  for (const e of [kart, ey]) e.insertBefore = function (c, ref) { c.parentNode = this; const i = ref ? this.cocuk.indexOf(ref) : -1; if (i < 0) this.cocuk.push(c); else this.cocuk.splice(i, 0, c); return c; };
  kart.classList.toggle = function (c, v) { if (v) this.s.add(c); else this.s.delete(c); };
  Object.defineProperty(m, "nextSibling", { get() { return kart.cocuk[kart.cocuk.indexOf(m) + 1] || null; } });
  hk.remove = function () {};
  const ctx = { dil: "tr", $: (s, k) => $(s.replace(":not(.hata-ag)", ""), k), t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (x, k) => p[k]) : s),
    el: (tag, cls, txt) => { const e = yeni(tag, cls); e.textContent = txt; e.remove = function () { const p = this.parentNode; p.cocuk.splice(p.cocuk.indexOf(this), 1); this.parentNode = null; }; return e; } };
  vm.runInNewContext(KOD + "\n" + kes("function hataSun(", "function hataGoster(") + "\nthis.hataSun=hataSun;", ctx);
  ctx.hataSun("network", 0);
  assert.equal(m.hidden, true, "ağda gövde cümlesi gizli");
  const ag = kart.cocuk.filter((x) => x.classList.contains("hata-ag"));
  assert.equal(ag.length, 1); assert.equal(ag[0].textContent, "Bağlantını kontrol edip yeniden dene.");
  assert.equal(kart.cocuk.filter((x) => x.classList.contains("ck-durum__metin") && !x.hidden).length, 1, "tek görünür cümle");
  assert.equal(tb.hidden, false, "Yeniden dene ağda kalır");
  ctx.hataSun("internal", 500);
  assert.equal(m.hidden, false); assert.equal(kart.cocuk.filter((x) => x.classList.contains("hata-ag")).length, 0);
});

/* ---------- inceleme düzeltmeleri ---------- */
test("gbux1 inceleme: iskelet satır sayısı — çizimde smc-gb-n yazılır, gb-iskelet.js kökte data-gb-t/data-gb-b yazar (2–5 / 2–4)", async () => {
  const S = kur({ yanit: { ...OK, drafts: () => ({ _s: 200, drafts: [{ id: 1, konu: "A" }, { id: 2, konu: "B" }, { id: 3, konu: "C" }] }) } });
  S.ctx.genelYukle(); await S.coz();
  assert.equal(S.depoV["smc-gb-n"], "3,2", "taslak 3, bağlantı 2 (bagP uzunluğu)");
  const H = kur({ yanit: { ...OK, drafts: () => ({ _s: 500, error: "server" }) } });
  H.ctx.genelYukle(); await H.coz();
  assert.equal(H.depoV["smc-gb-n"], ",2", "hata sayıyı yazmaz");
  /* uzun başlık: tam metin title'da */
  assert.equal(S.$("#gb-taslak a.gb-konu").getAttribute("title"), "A");
  const GI = oku("assets/gb-iskelet.js");
  assert.doesNotMatch(GI, /createElement|innerHTML|style\./);
  const calis = (deger) => { const oz = {}; const ctx = { window: { localStorage: { getItem: (k) => (k === "smc-gb-n" ? deger : null) } },
    document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; } } }, String, parseInt, isNaN, Math };
    vm.runInNewContext(GI, ctx); return oz; };
  assert.deepEqual(calis(null), {}, "ilk ziyaret: öznitelik yok (taslak 2, bağlantı 3)");
  assert.deepEqual(calis("5,3"), { "data-gb-t": "5", "data-gb-b": "3" });
  assert.deepEqual(calis("0,9"), { "data-gb-t": "0", "data-gb-b": "4" }, "sınırlar: bağlantı en çok 4; gbux5: taslak 0 kendi değeri (kompakt boş durum)");
  assert.deepEqual(calis("1,9"), { "data-gb-t": "2", "data-gb-b": "4" }, "taslak 1 → en az 2");
  assert.deepEqual(calis(",2"), { "data-gb-b": "2" });
  assert.deepEqual(calis("x<y,z"), {}, "sayı olmayan değer yok sayılır");
  const tut = (() => { const ctx = { window: { get localStorage() { throw new Error("engelli"); } }, document: {}, String, parseInt, isNaN, Math }; vm.runInNewContext(GI, ctx); return true; })();
  assert.equal(tut, true, "depolama kapalıysa sessizce geçer");
});

test("gbux1 inceleme: kod satırı yalnız bu yanıttan — gövdesiz 502'de başka isteğin iç kodu (SON_HATA) yazılmaz", async () => {
  const S = kur({ yanit: { ...OK, drafts: () => ({ _s: 502 }), connections: () => ({ _s: 502, error: "bad_gateway" }) } });
  S.ctx.genelYukle();
  vm.runInContext("SON_HATA={s:502,e:'bad_gateway'}", S.ctx);
  await S.coz();
  assert.deepEqual(uyari(S.$, "gb-taslak").p, [["ck-uyari__baslik", "Taslaklar alınamadı."], ["ck-durum__kod", "Kod: 502"]]);
  assert.deepEqual(uyari(S.$, "gb-bag").p, [["ck-uyari__baslik", "Bağlantı durumu alınamadı."], ["ck-durum__kod", "Kod: 502 · bad_gateway"]]);
});

test("gbux1 inceleme: Yeniden dene tam sayfa geçişe dönerse odak yeni ekrana taşınır; açılışta taşınmaz", async () => {
  for (const [son, ekr] of [[{ _s: 404, error: "not_found" }, "yakinda"], [{ _s: 403, error: "origin" }, "kapali"], [{ _s: 403, error: "trial_ended" }, null]]) {
    let ilk = true;
    const S = kur({ yanit: { ...OK, drafts: () => (ilk ? { _s: 500, error: "server" } : son) } });
    S.ctx.genelYukle(); await S.coz(); ilk = false;
    assert.deepEqual(S.log.odak, [0], "açılışta ekran('ana') odak taşımaz");
    uyari(S.$, "gb-taslak").dugme.click(); await S.coz();
    if (ekr) assert.deepEqual(S.log.ekran.slice(-1), [ekr]); else assert.deepEqual(S.log.hata, [["trial_ended", 403]]);
    assert.deepEqual(S.log.odak.slice(-1), [1], (ekr || "sınır") + ": odak yeni ekranın başlığına");
  }
  const A = kur({ yanit: { ...OK, drafts: () => ({ _s: 404, error: "not_found" }) } });
  A.ctx.genelYukle(); await A.coz(); assert.deepEqual(A.log.odak, [0, 0]);
});

test("gbux1 inceleme: klavyeyle başarılı Yeniden dene odak halkasını gösterir (focusVisible), fareyle göstermez", async () => {
  for (const [detail, fv] of [[0, true], [1, false]]) {
    let bagS = 500;
    const S = kur({ yanit: { ...OK, connections: () => (bagS === 200 ? { _s: 200 } : { _s: 500, error: "server" }) } });
    S.ctx.genelYukle(); await S.coz(); bagS = 200;
    uyari(S.$, "gb-bag").dugme.click(detail); await S.coz();
    const h = S.$("#gb-h-bag"); assert.equal(S.odak(), h); assert.equal(h.fv, fv, "detail=" + detail);
  }
});
