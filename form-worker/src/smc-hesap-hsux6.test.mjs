// node --test src/smc-hesap-hsux6.test.mjs — hsux6: Bağlantılar 1 (hesap/baglantilar + en/hesap/connections), yalnız istemci.
// Gerçek fonksiyonlar (smc-hesap.js dilimleri) vm'de, sahte DOM; ağ yok, gerçek OAuth yok.
// 1) Birincil (UX-20, OZ-9, H-4, K7): Meta dışı ilk kopmuş kartın "Yeniden bağla"sı > Meta dışı ilk bağlanabilir kartın "Bağla"sı > yok.
//    "Planları gör" hiç data-birincil almaz. Instagram (Meta) düğmeleri .btn-ink. Kopmuş hesap varken (Instagram dahil) "Bağla" amber olmaz (B8).
// 2) Durum dili (VE-3, UX-24; Ç2): sync → "Bağlı" + soluk tek satır; account_changed → koptu kalıbı (kod Ayrıntılar'da); nedensiz eski metin.
// 3) Rozet tonları (UX-22): Yakında nötr, taken hata; "Yakında" kartında düğme yok, kart aria-describedby açıklamaya bağlı.
// 4) Görünüm sırası (OZ-9): "Yakında" kartları en sonda; bagP (Genel bakış sırası) değişmez.
// 5) Açılır oklar (UX-23): SH'de summary::after oku, açılınca döner; taken kartında "Bağlantıyı nasıl kaldırırım?" açık gelir.
// 6) Odak (HI-5): kaldırınca kartlar liste döndükten sonra bir kez çizilir, odak kart başlığında; OAuth dönüşlerinin hepsinde odak kartta.
// 7) Dönüş dili ve sağlayıcı hatası (VE-7, VE-16): /app/connect gövdesinde lang (sayfa dili); result=error → "{p} şu an yanıt vermedi…".
// ?v: smc-hesap.js f103 (33 HTML; hsux7), smc-hesap.css f72 (12 HTML).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), "utf8");
const J = oku("assets/smc-hesap.js"), SH = oku("assets/smc-hesap.css");
const kes = (bas, son) => { const i = J.indexOf(bas), j = J.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return J.slice(i, j); };
const EN_SRC = kes("var EN={", "\"};\n") + "\"};";
const BAG = kes("/* hsux6 (UX-22): \"Yakında\"", "/* hsux6 (HI-5): kart çizimde yoksa");
const BAG2 = kes("/* hsux6 (HI-5): kart çizimde yoksa", "/* OAuth dönüşü (?oauth=");
const YUK = kes("var DONUS;", "\n/* ---- geçmiş ---- */");
const YARDIM = kes("function bagKoptu(B){", "function gbBagCiz(){");

function sahteDom() {
  const S = { odak: null };
  const yeni = (tag) => {
    const e = { tagName: String(tag).toUpperCase(), cocuk: [], parentNode: null, ozn: {}, _metin: "", olay: {}, open: false,
      classList: { s: new Set(), contains(c) { return this.s.has(c); }, add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); } },
      get className() { return [...this.classList.s].join(" "); }, set className(v) { this.classList.s = new Set(String(v).split(" ").filter(Boolean)); },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.ozn[k] = String(v); if (k === "open") this.open = true; },
      getAttribute(k) { return k === "class" ? this.className : (this.ozn[k] ?? null); },
      hasAttribute(k) { return k in this.ozn; }, removeAttribute(k) { delete this.ozn[k]; },
      appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; },
      get textContent() { return this._metin + this.cocuk.map((c) => c.textContent).join(""); },
      set textContent(v) { for (const c of this.cocuk) c.parentNode = null; this.cocuk = []; this._metin = v == null ? "" : String(v); },
      addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
      click() { for (const f of this.olay.click || []) f.call(this, {}); },
      focus() { S.odak = this; }, close() { this.open = false; },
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
  const govde = yeni("body");
  const ekle = (tag, id) => { const e = govde.appendChild(yeni(tag)); e.setAttribute("id", id); return e; };
  const h1 = ekle("h1", "h-bag"), baglar = ekle("div", "baglar"), dlg = ekle("dialog", "dlg-kopar");
  ekle("h2", "dlg-kopar-b"); ekle("p", "dlg-kopar-a"); const evet = ekle("button", "kopar-evet");
  const document = { createElement: yeni, createElementNS: (_, t) => yeni(t), querySelector: (s) => govde.querySelector(s) };
  const bagli = (e) => { for (let x = e; x; x = x.parentNode) if (x === govde) return true; return false; };
  return Object.assign(S, { document, govde, baglar, h1, dlg, evet, hepsi, bagli });
}

function kur(dil = "tr", { bagP = ["linkedin", "instagram"], istek } = {}) {
  const S = sahteDom(), olay = { bildir: [], istek: [], genelHata: [], ekran: [] };
  const ctx = { d: S.document, dil, ORNEK: false, Object, String, Array, Intl, Date, Promise, URL, isNaN, console, window: {}, ON: { bag: null },
    olay, location: { assign() {}, search: "", hash: "" },
    istek: (u, m, g) => { olay.istek.push([u, m || "GET", g ? JSON.parse(JSON.stringify(g)) : null]); return istek ? istek(u, m, g) : Promise.resolve({ _s: 200, connections: [] }); },
    bildir: (m, tur, p) => olay.bildir.push([m, tur || null, p ? { ...p } : null, S.odak ? S.odak.getAttribute("id") : null]),
    genelHata: (j) => olay.genelHata.push(j), ekran: (e) => olay.ekran.push(e), mesgul: () => () => {}, mesgulDuyur: () => {}, bosMu: () => false,
    dlgAc: (x) => { x.open = true; }, zaman: () => 0, bolumYok: () => false, oturumBitti: () => {}, hataGoster: () => {}, adresTemizle: () => {}, TEKRAR: null };
  vm.createContext(ctx);
  vm.runInContext(`${EN_SRC}
    function t(s,p){var r=(dil==='en'&&Object.prototype.hasOwnProperty.call(EN,s))?EN[s]:s;if(p)r=r.replace(/\\{(\\w+)\\}/g,function(m,k){return p[k]!=null?String(p[k]):m});return r}
    function $(s,k){return (k||d).querySelector(s)}
    function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
    function tarih(s){return s?'11 Aralık 2026':''}
    function btn(cls,tr,p,f){var b=el('button','btn '+cls,t(tr,p),{type:'button'});if(f)b.addEventListener('click',function(){f(b)});return b}
    ${BAG}
    ${BAG2}
    ${YUK}
    ${YARDIM}
    baglarKur();`, ctx);
  ctx.bagP = bagP;
  return Object.assign(S, { ctx, olay });
}
const metin = (e) => e ? e.textContent.replace(/\s+/g, " ").trim() : null;
const kartlar = (S) => S.baglar.cocuk.filter((x) => x.tagName === "ARTICLE");
const kart = (S, p) => kartlar(S).find((x) => x.ozn["aria-labelledby"] === "bk-" + p);
const birincil = (S) => S.hepsi(S.baglar).filter((x) => x.hasAttribute("data-birincil"));
const ciz = (S, bag) => { Object.keys(S.ctx.bag).forEach((k) => delete S.ctx.bag[k]); Object.assign(S.ctx.bag, bag); S.ctx.bagCiz(); };
const tik = () => new Promise((r) => setImmediate(r));

/* ================= 1) Birincil ================= */
for (const [dil, BAGLA, PLAN, YB] of [["tr", "Bağla", "Planları gör", "Yeniden bağla"], ["en", "Connect", "See plans", "Reconnect"]]) {
  test(`1a) ${dil}: boş durumda tek birincil LinkedIn "${BAGLA}" (.btn-ana + data-birincil); "${PLAN}" işaretsiz; hepsi bağlıyken birincil 0`, () => {
    const S = kur(dil);
    ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" } });
    const b = birincil(S);
    assert.equal(b.length, 1);
    assert.equal(metin(b[0]), BAGLA);
    assert.equal(b[0].className, "btn btn-ana btn-kucuk");
    assert.equal(b[0].closest("article"), kart(S, "linkedin"));
    const plan = S.hepsi(S.baglar).filter((x) => x.tagName === "A" && metin(x) === PLAN);
    assert.equal(plan.length, 2, "Planları gör metni ve yeri aynı (her kartta)");
    assert.ok(plan.every((a) => !a.hasAttribute("data-birincil")));
    ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, instagram: { s: "bagli", kul: "@ornek" } });
    assert.equal(birincil(S).length, 0, "hepsi bağlıyken birincil yok");
    assert.equal(S.hepsi(S.baglar).filter((x) => x.classList && x.classList.contains("btn-ana")).length, 0);
  });
  test(`1b) ${dil}: kopmuş Meta dışı kart varsa onun "${YB}"sı birincil; bağlanabilir kart "${BAGLA}" .btn-ink kalır`, () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram", "youtube"] });
    ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: { s: "yenile", neden: "reauth", kod: "reauth_required" } });
    const b = birincil(S);
    assert.equal(b.length, 1);
    assert.equal(metin(b[0]), YB);
    assert.equal(b[0].closest("article"), kart(S, "youtube"));
    assert.equal(kart(S, "linkedin").querySelector("button").className, "btn btn-ink btn-kucuk");
  });
}

test("1c) Instagram (Meta): bağlanabilirken 'Bağla' .btn-ink ve birincil değil; yalnız Instagram kopmuşken 'Bağla' amber olmaz (B8)", () => {
  const S = kur("tr");
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, instagram: { s: "yok" } });
  assert.equal(birincil(S).length, 0);
  assert.equal(kart(S, "instagram").querySelector("button").className, "btn btn-ink btn-kucuk");
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "yenile", neden: "reauth", kod: "reauth_required" } });
  assert.equal(birincil(S).length, 0, "kopmuş Instagram varken LinkedIn Bağla amber değil");
  assert.equal(kart(S, "linkedin").querySelector("button").className, "btn btn-ink btn-kucuk");
  assert.equal(metin(kart(S, "instagram").querySelector("button")), "Yeniden bağla");
  assert.equal(kart(S, "instagram").querySelector("button").className, "btn btn-ink btn-kucuk");
});

test("1d) yönlendirilirken (bekliyor) birincil aynı kartta kalır; ilk bağlanabilir kart sıradaki kart olur", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "youtube"] });
  ciz(S, { linkedin: { s: "bekliyor", o: "yok" }, instagram: { s: "izin" }, youtube: { s: "yok" } });
  const b = birincil(S);
  assert.equal(b.length, 1);
  assert.equal(b[0].closest("article"), kart(S, "linkedin"));
  assert.equal(b[0].getAttribute("aria-busy"), "true");
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, instagram: { s: "izin" }, youtube: { s: "yok" } });
  assert.equal(birincil(S)[0].closest("article"), kart(S, "youtube"));
});
test("1e) inceleme B7: bağlı karttan 'Paylaşım izni ver' ile yönlendirilirken kart amber olmaz; amber önceki gibi ilk 'Bağla'da kalır", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "youtube"] });
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: { s: "bagli", kul: "@y", izin: { yayin: { acik: true, verildi: false } } } });
  assert.equal(birincil(S)[0].closest("article"), kart(S, "linkedin"));
  kart(S, "youtube").querySelectorAll("button").find((x) => metin(x) === "Paylaşım izni ver").click();
  assert.equal(S.ctx.bag.youtube.s, "bekliyor"); assert.equal(S.ctx.bag.youtube.o, "bagli");
  const yb = kart(S, "youtube").querySelector("button");
  assert.equal(yb.className, "btn btn-ink btn-kucuk"); assert.equal(yb.getAttribute("aria-busy"), "true");
  assert.equal(birincil(S).length, 1); assert.equal(birincil(S)[0].closest("article"), kart(S, "linkedin"));
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, instagram: { s: "izin" }, youtube: { s: "bekliyor", o: "bagli" } });
  assert.equal(birincil(S).length, 0, "bağlı karttan gelen bekleyen kart birincil olmaz");
});

/* ================= 2) Durum dili ================= */
for (const [dil, M] of [["tr", { rz: "Bağlantı koptu", yb: "Yeniden bağla", kod: "Kod: account_changed", eski: "Yetki yenilenmeli", ey: "Yeniden yetkilendir" }],
  ["en", { rz: "Connection lost", yb: "Reconnect", kod: "Code: account_changed", eski: null, ey: null }]]) {
  test(`2a) ${dil}: account_changed koptu kalıbında — rozet, uyarı, amber "${M.yb}", kod yalnız Ayrıntılar'da`, () => {
    const S = kur(dil);
    ciz(S, { linkedin: S.ctx.bagDurum("linkedin", { platform: "linkedin", status: "error", handle: "Örnek", reason: "account_changed" }), instagram: { s: "izin" } });
    const k = kart(S, "linkedin");
    assert.equal(metin(k.querySelector(".bag-bas").cocuk.at(-1)), M.rz);
    assert.equal(k.querySelector(".bildirim").className, "bildirim bildirim-uyari");
    assert.doesNotMatch(metin(k.querySelector(".bildirim")), /account_changed/);
    const b = birincil(S);
    assert.equal(b.length, 1); assert.equal(metin(b[0]), M.yb); assert.equal(b[0].className, "btn btn-ana btn-kucuk");
    assert.equal(metin(k.querySelector("details").querySelector(".kod")), M.kod);
  });
}
test("2b) nedensiz eski hata kaydı bugünkü 'Yetki yenilenmeli' + 'Yeniden yetkilendir' (.btn-ink, birincil değil); EN sözlüğünde yeni satır", () => {
  const S = kur("tr");
  ciz(S, { linkedin: S.ctx.bagDurum("linkedin", { platform: "linkedin", status: "error", handle: "Örnek" }), instagram: { s: "izin" } });
  const k = kart(S, "linkedin");
  assert.equal(metin(k.querySelector(".bag-bas").cocuk.at(-1)), "Yetki yenilenmeli");
  assert.deepEqual(k.querySelectorAll("button").map(metin), ["Yeniden yetkilendir", "Bağlantıyı kaldır"]);
  assert.equal(k.querySelector("button").className, "btn btn-ink btn-kucuk");
  assert.equal(birincil(S).length, 0);
  assert.equal(S.ctx.EN["Son eşitleme olmadı; kendiliğinden yeniden deneniyor."], "The last sync didn’t go through; it’s retrying on its own.");
});
test("2c) sync: Genel bakış da bağlı sayar (gbBagVar), yenile sayımına girmez; esit satırı yalnız bu kartta; izinler bağlı karttaki gibi (inceleme B1)", () => {
  const S = kur("tr", { bagP: ["linkedin", "youtube"] });
  const B = S.ctx.bagDurum("youtube", { platform: "youtube", status: "error", handle: "@k", reason: "sync", izin: { yayin: { acik: true, verildi: false } } });
  assert.equal(B.s, "bagli"); assert.equal(B.esit, true); assert.deepEqual({ ...B.izin }, { yayin: { acik: true, verildi: false } }, "izin korunur");
  assert.equal(S.ctx.rozetOf(B)[1], "Bağlı");
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, youtube: B });
  assert.equal(S.hepsi(S.baglar).filter((x) => x.classList && x.classList.contains("bag-esit")).length, 1);
  assert.deepEqual(kart(S, "youtube").querySelectorAll("button").map(metin), ["Paylaşım izni ver", "Bağlantıyı kaldır"], "düzeltme eylemi yok; bağlı karttaki düğmeler aynı");
  assert.equal(kart(S, "youtube").querySelector(".bildirim"), null, "uyarı kutusu yok");
  assert.equal(birincil(S).length, 0);
  const V = S.ctx.bagDurum("youtube", { platform: "youtube", status: "error", handle: "@k", reason: "sync", izin: { yayin: { acik: true, verildi: true } } });
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, youtube: V });
  assert.ok(kart(S, "youtube").querySelectorAll("p").some((x) => metin(x) === "Otomatik paylaşım izni verildi."), "verilmiş izin satırı kaybolmaz");
  assert.deepEqual(kart(S, "youtube").querySelectorAll("button").map(metin), ["Bağlantıyı kaldır"]);
});

/* ================= 3) Rozet tonları + Yakında kartı ================= */
test("3a) ROZET: izin/hazir/kapali nötr 'Yakında', taken hata, koptu/yenile uyarı", () => {
  const { ctx } = kur("tr");
  for (const s of ["izin", "hazir", "kapali"]) assert.deepEqual([...ctx.ROZET[s]], ["rozet rozet-notr", "Yakında"], s);
  assert.deepEqual([...ctx.ROZET.taken], ["rozet rozet-hata", "Bağlanamadı"]);
  assert.equal(ctx.ROZET.koptu[0], "rozet rozet-uyari"); assert.equal(ctx.ROZET.yenile[0], "rozet rozet-uyari");
});
for (const [dil, yk] of [["tr", "Yakında"], ["en", "Coming soon"]]) {
  test(`3b) ${dil}: "Yakında" kartında düğme yok (sekme durağı yalnız B4'teki Planları gör), açıklama satırı kalır ve kart ona bağlı`, () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram", "youtube"] });
    ciz(S, { linkedin: { s: "kapali" }, instagram: { s: "izin" }, youtube: { s: "hazir" } });
    for (const p of ["linkedin", "instagram", "youtube"]) {
      const k = kart(S, p);
      assert.equal(k.querySelectorAll("button").length, 0, p + ": pasif düğme yok");
      assert.equal(k.querySelector(".eylemler"), null, p);
      assert.equal(metin(k.querySelector(".bag-bas").cocuk.at(-1)), yk);
      assert.equal(k.querySelector(".bag-bas").cocuk.at(-1).className, "rozet rozet-notr");
      assert.equal(k.getAttribute("aria-describedby"), `bn-${p} izin-${p}`);
      const a = k.querySelector(".bag-acik");
      assert.equal(a.getAttribute("id"), "izin-" + p);
      assert.ok(metin(a).length > 20);
      assert.deepEqual(k.querySelectorAll("a").map((x) => x.getAttribute("href")), [dil === "en" ? "/en/pricing" : "/fiyatlar"]);
    }
    assert.equal(birincil(S).length, 0);
  });
}

/* ================= 4) Görünüm sırası ================= */
test("4) 'Yakında' kartları en sonda; sorunlu ve bağlanabilir kartlar önce; bagP değişmez (hsux10: sorunlu → bağlanabilir → bağlı → Yakında)", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "tiktok", "youtube"] });
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, instagram: { s: "izin" }, tiktok: { s: "taken" }, youtube: { s: "yok" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-tiktok", "bk-youtube", "bk-linkedin", "bk-instagram"]);
  assert.deepEqual([...S.ctx.bagP], ["linkedin", "instagram", "tiktok", "youtube"]);
  assert.equal(metin(birincil(S)[0]), "Bağla"); assert.equal(birincil(S)[0].closest("article"), kart(S, "youtube"));
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "yok" }, tiktok: { s: "bagli", kul: "@t" }, youtube: { s: "bagli", kul: "@y" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-linkedin", "bk-instagram", "bk-tiktok", "bk-youtube"], "Yakında yokken sıra aynı");
});

/* ================= 5) Açılır oklar + taken ================= */
test("5a) SH: Bağlantılar açılırlarında summary::after oku (metin rengi), açılınca döner; yerleşik işaret gizli", () => {
  const K = 'body[data-sayfa="baglantilar"] .st-icerik .acilir';
  assert.ok(SH.includes(`${K} summary{gap:var(--s2);list-style:none}`));
  assert.ok(SH.includes(`${K} summary::-webkit-details-marker{display:none}`));
  const ok = SH.slice(SH.indexOf(`${K} summary::after{`)); assert.ok(SH.includes(`${K} summary::after{`));
  const kural = ok.slice(0, ok.indexOf("}"));
  assert.match(kural, /content:""/); assert.match(kural, /border:solid currentColor/); assert.match(kural, /transform:rotate\(-45deg\)/);
  assert.match(kural, /transition:transform var\(--sure-hizli\)/);
  assert.ok(SH.includes(`${K}[open]>summary::after{transform:rotate(45deg)}`));
  assert.ok(SH.includes('body[data-sayfa="baglantilar"] .st-icerik .bag-kart>:is(.bag-esit,.bag-taze){color:var(--ck-mute)}'));
  const U = 'body[data-sayfa="baglantilar"] .st-icerik .bag-iskelet.bag-iskelet-uzun>.bag-iskelet-neden{height:calc(var(--ck-lh-13) * ';
  assert.ok(SH.includes(U + "2)}"), "inceleme B3: YouTube iskeleti bir satır uzun");
  assert.equal(SH.split(U + "3)}").length - 1, 1, "dar kapta üç satır");
  assert.ok(SH.includes('body[data-sayfa="baglantilar"]:lang(en) .st-icerik .bag-iskelet.bag-iskelet-uzun>.bag-iskelet-neden{height:calc(var(--ck-lh-13) * 3)}'));
});
test("5b) taken kartı: rozet hata, 'Bağlantıyı nasıl kaldırırım?' açık gelir (open), kod uyarıda", () => {
  const S = kur("tr");
  ciz(S, { linkedin: { s: "taken" }, instagram: { s: "izin" } });
  const k = kart(S, "linkedin");
  assert.equal(k.querySelector(".bag-bas").cocuk.at(-1).className, "rozet rozet-hata");
  const det = k.querySelector("details");
  assert.equal(det.hasAttribute("open"), true);
  assert.equal(metin(det.querySelector("summary")), "Bağlantıyı nasıl kaldırırım?");
  assert.equal(metin(k.querySelector(".bildirim").querySelector(".kod")), "Kod: taken");
  const sira = k.cocuk.map((x) => x.tagName === "DETAILS" ? "adim" : x.classList.contains("eylemler") ? "dugme" : null).filter(Boolean);
  assert.deepEqual(sira, ["adim", "dugme"], "inceleme B6: adımlar Yeniden dene düğmesinden önce");
});

/* ================= 6) Odak ================= */
test("6a) kaldırma: liste gelene dek diyalog 'Kaldırılıyor…' meşgul (inceleme B2); sonra kapanır + bildirim, kartlar bir kez çizilir, odak kartın başlığında", async () => {
  let listeBitir;
  const S = kur("tr", { istek: (u) => u === "/app/connections" ? new Promise((r) => { listeBitir = r; }) : Promise.resolve({ _s: 200 }) });
  const mes = []; S.ctx.mesgul = (b, m) => { mes.push(["bas", b.getAttribute("id"), m]); return () => mes.push(["bit"]); };
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, instagram: { s: "izin" } });
  S.ctx.koparAc("linkedin", null);
  assert.equal(S.dlg.open, true);
  const once = kart(S, "linkedin");
  S.evet.click();
  await tik();
  assert.equal(S.dlg.open, true, "liste gelene dek diyalog açık");
  assert.deepEqual(mes, [["bas", "kopar-evet", "Kaldırılıyor…"]], "düğme meşgul kalır");
  assert.equal(S.olay.bildir.length, 0, "bildirim liste gelince");
  assert.equal(kart(S, "linkedin"), once, "liste gelene dek yeniden çizim yok");
  assert.equal(S.odak, null);
  listeBitir({ _s: 200, connections: [{ platform: "linkedin", status: "available" }, { platform: "instagram", status: "review" }] });
  await tik(); await tik();
  assert.equal(S.dlg.open, false, "diyalog kapandı");
  assert.deepEqual(mes.at(-1), ["bit"]);
  assert.deepEqual(S.olay.bildir.at(-1).slice(0, 3), ["{p} bağlantısı kaldırıldı.", "ok", { p: "LinkedIn" }]);
  assert.equal(S.olay.bildir.at(-1)[3], null, "bildirim anında eski düğme odakta değil (diyalog kapanmadan önce kartlar çizildi)");
  const h = kart(S, "linkedin").querySelector("h2");
  assert.equal(S.odak, h, "odak yeni kartın başlığında");
  assert.ok(S.bagli(S.odak), "odaktaki öğe sayfada");
  assert.equal(metin(birincil(S)[0]), "Bağla");
  assert.deepEqual(S.olay.istek.map((x) => x[0]), ["/app/disconnect", "/app/connections"]);
});
test("6b) kaldırma: liste alınamazsa yerel durumla çizilir, odak kartta; kart listeden düştüyse odak sayfa başlığına", async () => {
  const S = kur("tr", { istek: (u) => Promise.resolve(u === "/app/connections" ? { _s: 500 } : { _s: 200 }) });
  ciz(S, { linkedin: { s: "bagli", kul: "Örnek" }, instagram: { s: "izin" } });
  S.ctx.koparAc("linkedin", null); S.evet.click();
  await tik(); await tik(); await tik();
  assert.equal(S.dlg.open, false);
  assert.equal(metin(kart(S, "linkedin").querySelector(".bag-bas").cocuk.at(-1)), "Bağlı değil");
  assert.equal(S.odak, kart(S, "linkedin").querySelector("h2"));
  S.ctx.odakKart("tiktok");
  assert.equal(S.odak, S.h1);
});
const donus = async (dil, don, fin) => {
  const S = kur(dil, { istek: (u) => Promise.resolve(u === "/app/connect/finish" ? fin : { _s: 200, connections: [{ platform: "linkedin", status: "available" }, { platform: "instagram", status: "review" }] }) });
  S.ctx.DONUS = don;
  S.ctx.baglarYukle();
  for (let i = 0; i < 6; i++) await tik();
  return S;
};
for (const [ad, don, fin, M, tur] of [
  ["denied", { p: "linkedin", r: "denied", bilet: "" }, null, "{p} bağlantısını onaylamadın. İstediğin zaman yeniden deneyebilirsin.", "uyari"],
  ["error (VE-16)", { p: "linkedin", r: "error", bilet: "" }, null, "{p} şu an yanıt vermedi. Biraz sonra yeniden dene.", "hata"],
  ["bilinmeyen sonuç", { p: "linkedin", r: "xyz", bilet: "" }, null, "{p} bağlantısı tamamlanamadı. Yeniden bağlanmayı dene.", "uyari"],
  ["süre doldu", { p: "linkedin", r: "pending", bilet: "b".repeat(43) }, { _s: 400, error: "ticket" }, "Bağlantının süresi doldu. Yeniden bağlanmayı dene.", "uyari"],
  ["başka oturum", { p: "linkedin", r: "pending", bilet: "b".repeat(43) }, { _s: 403, error: "ticket_owner" }, "Bu bağlantı başka bir oturumda başlatıldı. Buradan yeniden bağlanmayı dene.", "uyari"],
  ["sağlayıcı 502", { p: "linkedin", r: "pending", bilet: "b".repeat(43) }, { _s: 502, error: "provider" }, "{p} şu an yanıt vermedi. Biraz sonra yeniden dene.", "hata"],
  ["bağlandı", { p: "linkedin", r: "pending", bilet: "b".repeat(43) }, { _s: 200, ok: true }, "{p} bağlandı.", "ok"]]) {
  test(`6c) OAuth dönüşü ${ad}: doğru bildirim ve odak kart başlığında (bildirimden önce)`, async () => {
    const S = await donus("tr", don, fin);
    assert.deepEqual(S.olay.ekran, ["ana"]);
    const b = S.olay.bildir.at(-1);
    assert.equal(b[0], M); assert.equal(b[1], tur);
    assert.equal(b[3], "bk-linkedin", "bildirim anında odak kartta");
    assert.equal(S.odak, kart(S, "linkedin").querySelector("h2"));
  });
}
test("6d) OAuth dönüşü taken: kart 'Bağlanamadı' (hata tonu) + açık çözüm adımları, odak kartta; EN error metni", async () => {
  const S = await donus("tr", { p: "linkedin", r: "pending", bilet: "b".repeat(43) }, { _s: 409, error: "taken" });
  const k = kart(S, "linkedin");
  assert.equal(metin(k.querySelector(".bag-bas").cocuk.at(-1)), "Bağlanamadı");
  assert.equal(k.querySelector("details").hasAttribute("open"), true);
  assert.equal(S.odak, k.querySelector("h2"));
  const E = await donus("en", { p: "linkedin", r: "error", bilet: "" }, null);
  assert.equal(E.ctx.t(E.olay.bildir.at(-1)[0], E.olay.bildir.at(-1)[2]), "LinkedIn didn’t respond just now. Try again in a little while.");
  assert.equal(E.odak, kart(E, "linkedin").querySelector("h2"));
});

/* ================= 7) Dönüş dili ================= */
for (const dil of ["tr", "en"]) {
  test(`7) ${dil}: Bağla → /app/connect gövdesinde lang:"${dil}" (platform ve izin aynı)`, async () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram", "youtube"], istek: () => Promise.resolve({ _s: 503, error: "disabled" }) });
    ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: { s: "bagli", kul: "@y", izin: { yayin: { acik: true, verildi: false } } } });
    kart(S, "linkedin").querySelector("button").click();
    await tik();
    assert.deepEqual(S.olay.istek[0], ["/app/connect", "POST", { platform: "linkedin", izin: [], lang: dil }]);
    S.ctx.baglan("youtube", null, ["yayin"]);
    assert.deepEqual(S.olay.istek[1][2], { platform: "youtube", izin: ["yayin"], lang: dil });
  });
}

test("Kurallar: yeni dilimlerde HTML dizesi ve satır içi stil yok; plan/Pro metinleri aynı", () => {
  for (const x of [BAG, BAG2, YUK]) assert.doesNotMatch(x, /innerHTML|insertAdjacentHTML|\.style\.|style=/);
  assert.ok(BAG.includes("t('Otomatik paylaşım Pro planda.')+' '"));
  assert.ok(BAG.includes("el('span','rozet rozet-bilgi pl-et pl-et-pro','Pro')"));
  assert.ok(!BAG.includes("plA.setAttribute('data-birincil'"));
});

test("HTML: Bağlantılar TR + EN iskeleti görünüm sırasında — iki bağlanabilir kart (düğme yeri) + en sonda düğmesiz Yakında kartı (inceleme B3); giriş cümlesi aynı", () => {
  for (const [p, g] of [["hesap/baglantilar.html", "Sosyal hesaplarını bağla;"], ["en/hesap/connections.html", "Connect your social accounts;"]]) {
    const h = oku(p);
    const i = h.indexOf('<div class="baglar" id="baglar" aria-busy="true">'), j = h.indexOf("</div>\n      <details", i);
    const isk = h.slice(i, j);
    const kartlar = isk.split(/<div class="sheet bag-kart bag-iskelet(?: bag-iskelet-uzun)?" aria-hidden="true">/).slice(1);
    assert.equal(kartlar.length, 3, p);
    assert.deepEqual([...isk.matchAll(/<div class="(sheet bag-kart bag-iskelet[^"]*)"/g)].map((m) => m[1]), ["sheet bag-kart bag-iskelet", "sheet bag-kart bag-iskelet bag-iskelet-uzun", "sheet bag-kart bag-iskelet"], p + ": YouTube iskeleti uzun neden");
    assert.deepEqual(kartlar.map((k) => [k.includes("bag-iskelet-dugme"), k.includes("bag-iskelet-acik")]), [[true, false], [true, false], [false, true]], p);
    assert.ok(h.includes(g), p);
  }
});

test("?v: smc-hesap.js f103 (33 HTML; hsux7), smc-hesap.css f72 (12 HTML) TR + EN; eski f93–f90 / f66–f63 yok", () => {
  const sayfalar = [];
  const gez = (u, onek = "") => { for (const f of readdirSync(u)) { const s = statSync(new URL(f, u)); if (s.isDirectory()) { if (!["assets", "kit", "demo"].includes(f)) gez(new URL(f + "/", u), onek + f + "/"); } else if (f.endsWith(".html")) sayfalar.push(onek + f); } };
  gez(KOK);
  const say = { j: 0, sh: 0 };
  for (const p of sayfalar) { const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f111" defer><\/script>/g) || []).length;
    say.sh += (h.match(/<link rel="stylesheet" href="\/assets\/smc-hesap\.css\?v=f72">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f9[0-3]"|smc-hesap\.css\?v=f6[3-6]"/.test(h), p); }
  assert.deepEqual(say, { j: 33, sh: 12 });
});
