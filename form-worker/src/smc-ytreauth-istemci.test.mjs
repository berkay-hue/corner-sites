// node --test src/smc-ytreauth-istemci.test.mjs — ytreauth (26.12) istemci: kalıcı yetki hatası (sunucu reason: reauth_required) Bağlı hesaplar
// kartında ve Genel bakış satırında "Bağlantı koptu" / "Yeniden bağla". Gerçek fonksiyonlar (smc-hesap.js dilimleri) vm'de, sahte DOM; ağ yok.
// 1) bagDurum: reason reauth_required → {s:'yenile', neden:'reauth'}; hsux6 (Ç2): account_changed da koptu kalıbı (kod ayrı), sync bağlı
//    (esit: tek soluk satır), nedensiz eski 'yenile'.
// 2) bagCiz: kopmuş kartta rozet, uyarı (ne oldu + ne olur), "Yeniden bağla" (Meta dışıysa sayfanın tek birincili: .btn-ana + data-birincil,
//    Planları gör işaretsiz; Instagram'da .btn-ink, Faz 8, ve kopmuş hesap varken Planları gör birincil olmaz), Bağlantıyı kaldır, kod yalnız Ayrıntılar'da; tık mevcut bağlan akışına (izinsiz:
//    sunucu önceden verilmiş paylaşım iznini kendisi yine ister). hsux6: sync kartı "Bağlı" + soluk satır, uyarı/eylem/birincil yok. TR + EN.
// 3) Genel bakış: satır rozeti + "Yeniden bağla"; Sıradaki adım kopmuş hesap varsa yalnız onları "Bağlantı koptu" / "Yeniden bağla" ile anar.
// 4) ?v: smc-hesap.js f80 yükleyen 33 sayfada (TR + EN), eski f79 yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), "utf8");
const HESAP = oku("assets/smc-hesap.js");
const kes = (bas, son) => { const i = HESAP.indexOf(bas), j = HESAP.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return HESAP.slice(i, j); };
const EN_SRC = kes("var EN={", "\"};\n") + "\"};";
const BAG = kes("var ROZET={bagli", "function odakKart(p)");
const YARDIM = kes("/* ytreauth (26.12; Bağlı hesaplar bagCiz de kullanır)", "function gbBagCiz(){");
const GBSATIR = kes("function gbBagCiz(){", "/* vpux38 (25.12)");
const ADIM = kes("  /* ytreauth: kopmuş (reauth_required) hesap varsa", "  /* gbux8 (gbux7 inceleme B4)");

function sahteDom() {
  const yeni = (tag) => {
    const e = { tagName: String(tag).toUpperCase(), cocuk: [], parentNode: null, ozn: {}, _metin: "", olay: {},
      classList: { s: new Set(), contains(c) { return this.s.has(c); }, add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); } },
      get className() { return [...this.classList.s].join(" "); }, set className(v) { this.classList.s = new Set(String(v).split(" ").filter(Boolean)); },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? this.className : (this.ozn[k] ?? null); },
      hasAttribute(k) { return k in this.ozn; }, removeAttribute(k) { delete this.ozn[k]; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      get textContent() { return this._metin + this.cocuk.map((c) => c.textContent).join(""); },
      set textContent(v) { this.cocuk = []; this._metin = v == null ? "" : String(v); },
      addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
      click() { for (const f of this.olay.click || []) f({}); },
      closest(sec) { for (let x = this; x; x = x.parentNode) if (uy(x, sec)) return x; return null; },
      querySelector(sec) { return hepsi(this).find((x) => uy(x, sec)) || null; },
      querySelectorAll(sec) { return hepsi(this).filter((x) => uy(x, sec)); } };
    return e;
  };
  const uy = (e, sec) => sec.split(",").some((s) => { s = s.trim();
    const a = /^\[([\w-]+)\]$/.exec(s); if (a) return e.hasAttribute(a[1]);
    const m = /^([a-z0-9]*)((?:[#.][\w-]+)*)$/i.exec(s); if (!m) return false;
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    return (m[2].match(/[#.][\w-]+/g) || []).every((p) => p[0] === "#" ? e.ozn.id === p.slice(1) : e.classList.contains(p.slice(1))); });
  const hepsi = (k) => k.cocuk.flatMap((c) => [c, ...hepsi(c)]);
  const govde = yeni("body"); const baglar = govde.appendChild(yeni("div")); baglar.setAttribute("id", "baglar");
  const gb = govde.appendChild(yeni("div")); gb.setAttribute("id", "gb-bag");
  const document = { createElement: yeni, createElementNS: (_, t) => yeni(t), querySelector: (s) => govde.querySelector(s) };
  return { document, govde, baglar, gb, hepsi };
}

function kur(dil = "tr", bag = {}, bagP = ["linkedin", "instagram", "youtube"]) {
  const S = sahteDom(), baglanan = [];
  const ctx = { d: S.document, dil, bag, bagP, ORNEK: false, MOCKHOST: false, Object, String, Array, Intl, Date, isNaN, console,
    baglanan, kartBitir: (k) => k, gbNYaz: () => {}, gbBosIsaret: () => {}, gbBagVar: () => true, yol: (k) => "/" + k };
  vm.createContext(ctx);
  vm.runInContext(`${EN_SRC}
    function t(s,p){var r=(dil==='en'&&Object.prototype.hasOwnProperty.call(EN,s))?EN[s]:s;if(p)r=r.replace(/\\{(\\w+)\\}/g,function(m,k){return p[k]!=null?String(p[k]):m});return r}
    function $(s,k){return (k||d).querySelector(s)}
    function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
    function bosMu(){return false}
    function tarih(s){return s?'11 Aralık 2026':''}
    function btn(cls,tr,p,f){var b=el('button','btn '+cls,t(tr,p),{type:'button'});if(f)b.addEventListener('click',function(){f(b)});return b}
    function baglan(p,b,izin){baglanan.push([p,izin===undefined?null:izin])}
    function koparAc(){}
    ${BAG}
    ${YARDIM}
    ${GBSATIR}
    function adimYetki(){var sx='';var g={b:1};${ADIM}return null}`, ctx);
  /* dilimdeki var bag={} / bagP=[…] başlangıç değerlerini ezer: testin durumunu sonra koy */
  ctx.bagP = bagP; Object.assign(ctx.bag, bag);
  return { ...S, ctx };
}
const kart = (S, p) => S.hepsi(S.baglar).find((x) => x.tagName === "ARTICLE" && x.ozn["aria-labelledby"] === "bk-" + p);
const metin = (e) => e ? e.textContent.replace(/\s+/g, " ").trim() : null;
const satir = { platform: "youtube", status: "error", handle: "@ornekkanal", connected_at: "2026-12-11 09:30:00" };

test("ytreauth bagDurum: reauth_required ve (hsux6) account_changed → neden 'reauth' + kod; sync → bağlı (esit); nedensiz eski 'yenile'; bağlı satırda neden yok", () => {
  const { ctx } = kur();
  const B = (r) => JSON.parse(JSON.stringify(ctx.bagDurum("youtube", r)));
  assert.deepEqual(B({ ...satir, reason: "reauth_required" }), { s: "yenile", kul: "@ornekkanal", tarih: "2026-12-11 09:30:00", es: null, neden: "reauth", kod: "reauth_required" });
  assert.deepEqual(B({ ...satir, reason: "account_changed" }), { s: "yenile", kul: "@ornekkanal", tarih: "2026-12-11 09:30:00", es: null, neden: "reauth", kod: "account_changed" });
  assert.deepEqual(B({ ...satir, reason: "sync" }), { s: "bagli", kul: "@ornekkanal", tarih: "2026-12-11 09:30:00", es: null, izin: null, esit: true });
  for (const reason of [undefined, "bilinmeyen"]) assert.deepEqual(B({ ...satir, reason }), { s: "yenile", kul: "@ornekkanal", tarih: "2026-12-11 09:30:00", es: null, neden: null, kod: null }, String(reason));
  assert.equal(B({ ...satir, status: "connected", reason: "reauth_required" }).s, "bagli");
  assert.equal(ctx.bagKoptu({ s: "yenile", neden: "reauth" }), true);
  assert.equal(ctx.bagKoptu({ s: "yenile", neden: null }), false);
  assert.equal(ctx.bagKoptu({ s: "bagli", neden: "reauth" }), false);
});

for (const [dil, M] of [["tr", { rozet: "Bağlantı koptu", baslik: "YouTube bağlantın koptu.", govde: /^YouTube artık bu hesaba erişmemize izin vermiyor: izin kaldırılmış ya da süresi dolmuş\. Yeniden bağlayınca ölçümler kaldığı yerden sürer; o zamana kadar bu hesaba paylaşım yapılmaz\. Taslakların etkilenmez\.$/,
  yt: "Yaklaşık bir ay yeniden bağlamazsan YouTube kuralı gereği bu kanalın eski ölçümleri silinir.", dugme: "Yeniden bağla", aria: "YouTube hesabını yeniden bağla", kaldir: "Bağlantıyı kaldır", ozet: "Ayrıntılar", kod: "Kod: reauth_required", neden: /YouTube hesap ayarlarından/, plan: "Planları gör" }],
  ["en", { rozet: "Connection lost", baslik: "Your YouTube connection was lost.", govde: /^YouTube no longer lets us access this account: the permission was removed or has expired\. Reconnect and metrics pick up where they left off; until then nothing is posted to this account\. Your drafts are not affected\.$/,
  yt: "If you don’t reconnect within about a month, YouTube’s rules require us to delete this channel’s past metrics.", dugme: "Reconnect", aria: "Reconnect YouTube", kaldir: "Remove connection", ozet: "Details", kod: "Code: reauth_required", neden: /YouTube account settings/, plan: "See plans" }]]) {
  test(`ytreauth bagCiz ${dil}: kopmuş YouTube kartı — rozet, ne oldu + ne olur, Yeniden bağla tek birincil, kaldır, kod yalnız Ayrıntılar'da`, () => {
    const S = kur(dil);
    S.ctx.bag.linkedin = { s: "bagli", kul: "Örnek Ajans", tarih: "2026-11-12" };
    S.ctx.bag.instagram = { s: "izin" };
    S.ctx.bag.youtube = S.ctx.bagDurum("youtube", { ...satir, reason: "reauth_required" });
    S.ctx.bagCiz();
    const k = kart(S, "youtube");
    assert.ok(k, "kart");
    assert.equal(metin(k.querySelector(".bag-bas").cocuk.at(-1)), M.rozet);
    assert.equal(k.querySelector(".bag-bas").cocuk.at(-1).className, "rozet rozet-uyari");
    const u = k.querySelector(".bildirim");
    assert.equal(u.className, "bildirim bildirim-uyari");
    assert.equal(metin(u.querySelector("strong")), M.baslik);
    assert.match(metin(u.querySelector("p")), M.govde);
    /* inceleme B7: YouTube saklama notu ikinci paragrafta */
    assert.equal(metin(u.querySelectorAll("p")[1]), M.yt);
    assert.doesNotMatch(metin(u), /reauth_required|invalid_grant|Kod|Code/, "kod uyarıda yok");
    const dug = k.querySelectorAll("button");
    assert.deepEqual(dug.map(metin), [M.dugme, M.kaldir]);
    assert.equal(dug[0].className, "btn btn-ana btn-kucuk");
    assert.equal(dug[0].getAttribute("aria-label"), M.aria);
    assert.equal(dug[1].className, "btn btn-cizgi btn-kucuk");
    /* sayfada tek data-birincil: kopmuş kartın düğmesi; Planları gör bağlantıları işaretsiz */
    const bir = S.hepsi(S.baglar).filter((x) => x.hasAttribute("data-birincil"));
    assert.deepEqual(bir, [dug[0]]);
    assert.ok(S.hepsi(S.baglar).filter((x) => metin(x) === M.plan && x.tagName === "A").length >= 2);
    const det = k.querySelector("details");
    assert.equal(det.className, "acilir");
    assert.equal(metin(det.querySelector("summary")), M.ozet);
    assert.match(metin(det), M.neden);
    assert.equal(metin(det.querySelector(".kod")), M.kod);
    /* sıra: uyarı → eylemler → Ayrıntılar */
    const i = (e) => k.cocuk.indexOf(e);
    assert.ok(i(u) < i(k.querySelector(".eylemler")) && i(k.querySelector(".eylemler")) < i(det));
    /* kullanıcı adı ve bağlanma tarihi kalır */
    assert.equal(metin(k.querySelector(".bag-kim")), "@ornekkanal");
    /* tık: mevcut bağlan akışı, izin listesi verilmez (sunucu verilmiş izni yine ister) */
    dug[0].click();
    assert.deepEqual(JSON.parse(JSON.stringify(S.ctx.baglanan)), [["youtube", null]]);
    assert.equal(S.hepsi(S.baglar).filter((x) => x.getAttribute && x.getAttribute("style") != null).length, 0, "satır içi stil yok");
  });
}

test("ytreauth bagCiz: Instagram kopmuşsa düğme .btn-ink (Meta, Faz 8), sayfada birincil yok (Planları gör de değil, B8), saklama notu yok; hsux6: sync kartı Bağlı + soluk satır", () => {
  const S = kur("tr", {}, ["linkedin", "instagram"]);
  S.ctx.bag.linkedin = { s: "bagli", kul: "Örnek Ajans", tarih: "2026-11-12" };
  S.ctx.bag.instagram = S.ctx.bagDurum("instagram", { platform: "instagram", status: "error", handle: "@ornek", reason: "reauth_required" });
  S.ctx.bagCiz();
  const ig = kart(S, "instagram");
  const yb = ig.querySelectorAll("button")[0];
  assert.equal(metin(yb), "Yeniden bağla");
  assert.equal(yb.className, "btn btn-ink btn-kucuk");
  assert.equal(S.hepsi(S.baglar).filter((x) => x.hasAttribute("data-birincil")).length, 0);
  assert.equal(ig.querySelector(".bildirim").querySelectorAll("p").length, 1, "YouTube saklama notu yalnız YouTube'da");
  /* hsux6 (VE-3): geçici senkron hatası — rozet "Bağlı", altında tek soluk satır; uyarı kutusu, eylem (yalnız var olan kaldır), kod ve amber yok */
  for (const [dil, rz, sat, kal] of [["tr", "Bağlı", "Son eşitleme olmadı; kendiliğinden yeniden deneniyor.", "Bağlantıyı kaldır"], ["en", "Connected", "The last sync didn’t go through; it’s retrying on its own.", "Remove connection"]]) {
    const T = kur(dil);
    T.ctx.bag.linkedin = { s: "bagli", kul: "Örnek Ajans", tarih: "2026-11-12" };
    T.ctx.bag.instagram = { s: "izin" };
    T.ctx.bag.youtube = T.ctx.bagDurum("youtube", { ...satir, reason: "sync" });
    T.ctx.bagCiz();
    const yt = kart(T, "youtube");
    assert.equal(metin(yt.querySelector(".bag-bas").cocuk.at(-1)), rz, dil);
    assert.equal(yt.querySelector(".bag-bas").cocuk.at(-1).className, "rozet rozet-ok");
    assert.equal(yt.querySelector(".bildirim"), null, "uyarı kutusu yok");
    assert.equal(metin(yt.querySelector(".bag-esit")), sat);
    assert.equal(yt.querySelector(".bag-esit").className, "ince bag-esit");
    assert.deepEqual(yt.querySelectorAll("button").map(metin), [kal]);
    assert.equal(yt.querySelector("details"), null);
    assert.equal(T.hepsi(T.baglar).filter((x) => x.hasAttribute("data-birincil")).length, 0, "birincil yok");
  }
});

test("ytreauth Genel bakış: satır rozeti 'Bağlantı koptu' + 'Yeniden bağla' (TR + EN); Sıradaki adım kopmuşları satırla aynı adla anar", () => {
  for (const [dil, rz, fl] of [["tr", "Bağlantı koptu", "Yeniden bağla"], ["en", "Connection lost", "Reconnect"]]) {
    const S = kur(dil, {}, ["linkedin", "youtube"]);
    S.ctx.bag.linkedin = { s: "bagli" };
    S.ctx.bag.youtube = { s: "yenile", neden: "reauth" };
    S.ctx.gbBagCiz();
    const li = S.hepsi(S.gb).filter((x) => x.tagName === "LI")[1];
    assert.equal(metin(li.querySelector(".rozet")), rz, dil);
    const a = li.querySelector("a");
    assert.equal(metin(a), fl, dil);
    assert.equal(a.getAttribute("aria-label"), "YouTube: " + fl, dil);
    assert.equal(a.getAttribute("href"), "/baglantilar");
    const s = S.ctx.adimYetki();
    assert.deepEqual([s.baslik, s.eylem, s.href], ["YouTube: " + rz, fl, "/baglantilar"], dil);
  }
  /* karışık: biri kopmuş, biri geçici → şerit yalnız kopmuşu satırdaki adla anar (inceleme B6) */
  const K = kur("tr", {}, ["linkedin", "youtube"]);
  K.ctx.bag.linkedin = { s: "yenile", neden: null };
  K.ctx.bag.youtube = { s: "yenile", neden: "reauth" };
  const s = K.ctx.adimYetki();
  assert.deepEqual([s.baslik, s.eylem], ["YouTube: Bağlantı koptu", "Yeniden bağla"]);
  /* yalnız geçici: eski başlık ve fiil */
  K.ctx.bag.youtube = { s: "yenile", neden: null };
  const s2 = K.ctx.adimYetki();
  assert.deepEqual([s2.baslik, s2.eylem], ["LinkedIn, YouTube: Yetki yenilenmeli", "Yeniden yetkilendir"]);
  /* yalnız eski yenile: değişmedi */
  K.ctx.bag.youtube = { s: "yenile", neden: null };
  K.ctx.gbBagCiz();
  assert.ok(K.hepsi(K.gb).some((x) => metin(x) === "Yeniden yetkilendir"));
});

test("ytreauth EN sözlüğü: yeni dizelerin hepsi çevrili; HTML dizesi ve satır içi stil yok", () => {
  const { ctx } = kur("en");
  for (const k of ["Bağlantı koptu", "Yeniden bağla", "Ayrıntılar", "Kod: reauth_required", "{p} hesabını yeniden bağla", "{p} bağlantın koptu.", "Yaklaşık bir ay yeniden bağlamazsan YouTube kuralı gereği bu kanalın eski ölçümleri silinir."]) assert.ok(Object.prototype.hasOwnProperty.call(ctx.EN, k), k);
  const yeni = BAG.slice(BAG.indexOf("if(bagKoptu(B)){"), BAG.indexOf("if(s==='yenile'){var u="));
  assert.ok(yeni.length > 200);
  assert.doesNotMatch(yeni, /innerHTML|insertAdjacentHTML|style=|\.style\./);
  assert.doesNotMatch(YARDIM, /innerHTML|style/);
});

test("ytreauth ?v: smc-hesap.js f80 yükleyen 33 sayfada (TR + EN), eski f79 yok", () => {
  const sayfalar = [];
  const gez = (u, onek = "") => { for (const f of readdirSync(u)) { const s = statSync(new URL(f, u)); if (s.isDirectory()) { if (!["assets", "kit", "demo"].includes(f)) gez(new URL(f + "/", u), onek + f + "/"); } else if (f.endsWith(".html")) sayfalar.push(onek + f); } };
  gez(KOK);
  let n = 0;
  for (const p of sayfalar) { const h = oku(p); if (!h.includes("smc-hesap.js")) continue; n++;
    assert.ok(h.includes('<script src="/assets/smc-hesap.js?v=f102" defer></script>'), p); assert.ok(!h.includes("smc-hesap.js?v=f79"), p); }
  assert.equal(n, 33);
});
