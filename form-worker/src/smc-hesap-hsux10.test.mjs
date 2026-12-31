// node --test src/smc-hesap-hsux10.test.mjs — hsux10: Bağlantılar 2 (hesap/baglantilar + en/hesap/connections), yalnız istemci.
// Gerçek fonksiyonlar (smc-hesap.js dilimleri) vm'de, sahte DOM; ağ yok, gerçek OAuth yok.
// 1) Kart bilgi sırası (UX-21): başlık satırının hemen altında tek satır hesap adı · Bağlanma tarihi; bag-neden yalnız hesabı olmayan kartta
//    görünür, hesaplı kartta ck-gizli (aria-describedby yerinde) — "paylaşılır" ile "izin ver" alt alta çıkmaz (VE-4 c).
// 2) Sorunlu kart üstte (UX-21): koptu / account_changed / taken / yenile → bağlanabilir → bağlı → Yakında; yalnız görünüm (bagP aynı),
//    yönlendirilen kart önceki durumunun yerinde. İskeletle uyum: liste gelene dek izinler açılırı görünmez (CLS 0).
// 3) Tazelik (VE-15): bağlı kartta "Son eşitleme: {göreli}", koptu kartında "Koptu: {göreli}" (<time> title tam tarih); ön koşul oauth.js'te
//    updated_at eşitlemede ve kopmada yazılır.
// 4) Bağlantı tonu (UX-25): giriş cümlesi ve kart içi bağlantılar --ink2; inceleme 1 (WCAG 1.4.1): ince kalıcı nötr alt çizgi,
//    işaretçi/odakta metin rengine döner (SH; SC değişmez).
// İnceleme: 2) bekliyor kartı hesap satırını/tazeliği korur; 3) tarih bütün (inline-block); 5) EN "Connection lost: {t}"; 6) ÖRNEK es.
// 5) hsux6 sonraki iş B8: hesabı olan kartın isteği "disabled"/hazır değil dönünce durum korunur.
// ?v: smc-hesap.js f103 (33 HTML), smc-hesap.css f72 (12 HTML) — hsux11 f98/f71 üstüne.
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
const TARIH = kes("function LOC(){", "\n") + kes("function tarihNesne(s){", "function yol(k){");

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
  const ctx = { d: S.document, dil, ORNEK: false, Object, String, Array, Intl, Date, Promise, URL, isNaN, Math, console, window: {}, ON: { bag: null },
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
    ${TARIH}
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


const hesapli = (k) => k.cocuk.filter((x) => !(x.classList.contains("ck-gizli")));
const gorunurMetin = (k) => hesapli(k).map(metin).join(" | ");
const SAAT = 36e5;
const iso = (ms) => new Date(Date.now() - ms).toISOString();
const sq = (ms) => iso(ms).slice(0, 19).replace("T", " ");

/* ================= 1) Kart bilgi sırası ================= */
for (const [dil, TAR, NEDEN] of [["tr", "Bağlanma tarihi: ", "Planlanan taslaklar bu hesaba otomatik paylaşılır."], ["en", "Connected on: ", "Scheduled drafts are shared to this account automatically."]]) {
  test(`1a) ${dil}: bağlı kartta başlıktan sonraki ilk satır hesap adı · ${TAR.trim()} (tek satır); bag-neden ck-gizli ama aria-describedby'de`, () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram"] });
    ciz(S, { linkedin: { s: "bagli", kul: "Deniz Kaya", tarih: "2026-12-01", es: iso(2 * SAAT), izin: { yayin: { acik: true, verildi: false } } }, instagram: { s: "izin" } });
    const k = kart(S, "linkedin"), g = hesapli(k);
    assert.equal(g[0].className, "bag-bas");
    assert.equal(g[1].className, "bag-kim-sira", "başlıktan sonraki ilk satır");
    assert.deepEqual(g[1].cocuk.map((x) => x.className), ["bag-kim kullanici", "bag-tarih"]);
    assert.equal(metin(g[1].cocuk[0]), "Deniz Kaya");
    assert.ok(metin(g[1].cocuk[1]).startsWith(TAR));
    const n = k.querySelector(".bag-neden");
    assert.equal(n.className, "bag-neden ck-gizli"); assert.equal(n.getAttribute("id"), "bn-linkedin"); assert.equal(metin(n), NEDEN);
    assert.equal(k.getAttribute("aria-describedby"), "bn-linkedin");
    assert.equal(g.filter((x) => x.classList.contains("bag-neden")).length, 0, "görünür bag-neden 0");
    assert.ok(!gorunurMetin(k).includes(NEDEN), "VE-4 c: görünür metinde 'paylaşılır' cümlesi yalnız izin ipucunda");
  });
  test(`1b) ${dil}: hesabı olmayan kartlarda (bağlanabilir, taken, Yakında) bag-neden görünür ve yeri başlığın hemen altında`, () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram", "youtube"] });
    ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: { s: "taken" } });
    for (const p of ["linkedin", "instagram", "youtube"]) {
      const g = hesapli(kart(S, p));
      assert.equal(g[1].className, "bag-neden", p);
      assert.equal(kart(S, p).querySelector(".bag-kim-sira"), null, p);
    }
  });
}
test("1c) koptu ve eski 'yenile' kartında da hesap satırı başta, neden cümlesi gizli; adı ya da tarihi olmayan kartta boş satır yok", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "tiktok"] });
  ciz(S, { linkedin: { s: "yenile", kul: "Örnek", tarih: "2026-12-01", neden: null }, instagram: { s: "izin" }, tiktok: { s: "yenile", kul: "@t", tarih: "2026-11-20", es: iso(72 * SAAT), neden: "reauth", kod: "reauth_required" } });
  for (const p of ["linkedin", "tiktok"]) {
    const g = hesapli(kart(S, p));
    assert.equal(g[1].className, "bag-kim-sira", p);
    assert.equal(kart(S, p).querySelector(".bag-neden").className, "bag-neden ck-gizli", p);
  }
  ciz(S, { linkedin: { s: "bagli", kul: "", tarih: "" }, instagram: { s: "izin" } });
  assert.equal(kart(S, "linkedin").querySelector(".bag-kim-sira"), null);
  ciz(S, { linkedin: { s: "bagli", kul: "", tarih: "2026-12-01" }, instagram: { s: "izin" } });
  assert.deepEqual(kart(S, "linkedin").querySelector(".bag-kim-sira").cocuk.map((x) => x.className), ["bag-tarih"], "ad yoksa ayraçsız tarih");
});
test("1d) sync (esit) kartı: hesap satırı başta, soluk 'Son eşitleme olmadı…' satırı kalır, tazelik satırı yok (updated_at başarısız denemenin anı)", () => {
  const S = kur("tr", { bagP: ["linkedin", "youtube"] });
  const B = S.ctx.bagDurum("youtube", { platform: "youtube", status: "error", handle: "@k", reason: "sync", connected_at: "2026-12-11 09:30:00", updated_at: sq(SAAT) });
  ciz(S, { linkedin: { s: "yok" }, youtube: B });
  const g = hesapli(kart(S, "youtube"));
  assert.deepEqual(g.slice(1, 3).map((x) => x.className), ["bag-kim-sira", "ince bag-esit"]);
  assert.equal(kart(S, "youtube").querySelector(".bag-taze"), null);
});

/* ================= 2) Sorunlu kart üstte ================= */
test("2a) görünüm sırası: koptu / account_changed / taken / yenile → bağlanabilir → bağlı → Yakında; grup içinde bagP sırası; bagP değişmez", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "tiktok", "youtube"] });
  ciz(S, { linkedin: { s: "bagli", kul: "Ö" }, instagram: { s: "izin" }, tiktok: { s: "yenile", kul: "@t", neden: "reauth", kod: "reauth_required" }, youtube: { s: "bagli", kul: "@y" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-tiktok", "bk-linkedin", "bk-youtube", "bk-instagram"]);
  assert.deepEqual([...S.ctx.bagP], ["linkedin", "instagram", "tiktok", "youtube"]);
  assert.equal(birincil(S)[0].closest("article"), kartlar(S)[0], "amber 'Yeniden bağla' ilk kartta");
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, tiktok: { s: "bagli", kul: "@t" }, youtube: { s: "yenile", kul: "@y", neden: "reauth", kod: "account_changed" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-youtube", "bk-linkedin", "bk-tiktok", "bk-instagram"]);
  ciz(S, { linkedin: { s: "bagli", kul: "Ö" }, instagram: { s: "izin" }, tiktok: { s: "yok" }, youtube: { s: "taken" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-youtube", "bk-tiktok", "bk-linkedin", "bk-instagram"]);
  ciz(S, { linkedin: { s: "yenile", kul: "Ö", neden: null }, instagram: { s: "yenile", kul: "@i", neden: "reauth" }, tiktok: { s: "taken" }, youtube: { s: "yok" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-linkedin", "bk-instagram", "bk-tiktok", "bk-youtube"], "sorunlular aynı grupta, bagP sırası");
});
test("2b) yönlendirilen kart (bekliyor) önceki durumunun yerinde kalır: bağlı karttan izin isteği yer değiştirmez; Bağla'dan gelen bağlanabilir yerinde", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "youtube"] });
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: { s: "bagli", kul: "@y", izin: { yayin: { acik: true, verildi: false } } } });
  const once = kartlar(S).map((k) => k.ozn["aria-labelledby"]);
  assert.deepEqual(once, ["bk-linkedin", "bk-youtube", "bk-instagram"]);
  kart(S, "youtube").querySelectorAll("button").find((x) => metin(x) === "Paylaşım izni ver").click();
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), once);
  ciz(S, { linkedin: { s: "bagli", kul: "Ö" }, instagram: { s: "izin" }, youtube: { s: "bekliyor", o: "yok" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-youtube", "bk-linkedin", "bk-instagram"]);
  ciz(S, { linkedin: { s: "bagli", kul: "Ö" }, instagram: { s: "izin" }, youtube: { s: "bekliyor" } });
  assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-youtube", "bk-linkedin", "bk-instagram"], "önceki durum bilinmiyorsa bağlanabilir grubunda");
});

test("2c) iskeletle uyum: liste gelene dek 'Hangi izinleri istiyoruz?' görünmez (yeri durur), kartlar gelince kayan görünür öğe yok; iskelet HTML'i aynı", () => {
  assert.ok(SH.includes('body[data-sayfa="baglantilar"] .st-icerik .baglar[aria-busy="true"]~.izinler{visibility:hidden}'));
  for (const p of ["hesap/baglantilar.html", "en/hesap/connections.html"]) {
    const h = oku(p), b = h.indexOf('<div class="baglar" id="baglar" aria-busy="true">'), i = h.indexOf('<details class="acilir izinler">');
    assert.ok(b > 0 && i > b, p);
    assert.equal((h.slice(b, i).match(/class="sheet bag-kart bag-iskelet/g) || []).length, 3, p);
  }
  const C = kes("function bagCiz(){", "/* hsux6 (OZ-9)"); assert.ok(C.includes("kap.removeAttribute('aria-busy')"), "çizimde aria-busy kalkar, izinler görünür olur");
});

/* ================= 3) Tazelik ================= */
for (const [dil, SON, KOP] of [["tr", "Son eşitleme: ", "Koptu: "], ["en", "Last sync: ", "Connection lost: "]]) {
  test(`3a) ${dil}: bağlı kartta "${SON}{göreli}", koptu kartında "${KOP}{göreli}"; <time datetime> + tam tarih title'da; satır hesap satırının hemen altında`, () => {
    const S = kur(dil, { bagP: ["linkedin", "instagram", "tiktok"] });
    const B = S.ctx.bagDurum("linkedin", { platform: "linkedin", status: "connected", handle: "Ö", connected_at: "2026-12-01 10:00:00", updated_at: sq(2 * SAAT) });
    const K = S.ctx.bagDurum("tiktok", { platform: "tiktok", status: "error", reason: "reauth_required", handle: "@t", connected_at: "2026-11-20 10:00:00", updated_at: sq(3 * 24 * SAAT) });
    assert.equal(B.es, sq(2 * SAAT)); assert.equal(K.es, sq(3 * 24 * SAAT));
    ciz(S, { linkedin: B, instagram: { s: "izin" }, tiktok: K });
    for (const [p, on, g] of [["linkedin", SON, S.ctx.goreTarih(B.es)], ["tiktok", KOP, S.ctx.goreTarih(K.es)]]) {
      const k = kart(S, p), gz = hesapli(k);
      assert.equal(gz[2].className, "ince bag-taze", p);
      const tm = gz[2].querySelector("time");
      assert.equal(metin(tm), on + g.metin, p);
      assert.equal(tm.getAttribute("datetime"), g.iso); assert.equal(tm.getAttribute("title"), g.tam);
    }
    assert.equal(metin(kart(S, "tiktok").querySelector("time")), KOP + (dil === "en" ? "3 days ago" : "3 gün önce"));
  });
}
test("3b) tazelik yok: updated_at yoksa, eski nedensiz 'yenile' kartında, bağlanabilir/Yakında/taken kartında", () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "tiktok", "youtube"] });
  ciz(S, { linkedin: S.ctx.bagDurum("linkedin", { platform: "linkedin", status: "connected", handle: "Ö" }), instagram: { s: "izin" },
    tiktok: S.ctx.bagDurum("tiktok", { platform: "tiktok", status: "error", handle: "@t", updated_at: sq(SAAT) }), youtube: { s: "taken" } });
  assert.equal(S.hepsi(S.baglar).filter((x) => x.classList && x.classList.contains("bag-taze")).length, 0);
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" } });
  assert.equal(S.hepsi(S.baglar).filter((x) => x.classList && x.classList.contains("bag-taze")).length, 0);
});
test("3c) ön koşul (WO): updated_at eşitlemede (isaretDeyim, mark) ve kopmada (koptu, uyuşmazlık) yazılır; liste updated_at döner — sunucu değişmez", () => {
  const W = readFileSync(new URL("./oauth.js", import.meta.url), "utf8");
  const isaret = W.slice(W.indexOf("const isaretDeyim ="), W.indexOf("const sqlSaat"));
  assert.match(isaret, /UPDATE social_accounts SET error = NULL, [^`]*updated_at = datetime\('now'\)/);
  const koptu = W.slice(W.indexOf("const koptu = () =>"), W.indexOf("let yenileme = false;"));
  assert.match(koptu, /SET status = 'error', error = \?, updated_at = datetime\('now'\)/);
  assert.match(W, /updated_at: r\?\.updated_at \?\? null/);
});
test("3d) ÖRNEK: bağlı örnek kartlarında tazelik değeri var (son eşitleme birkaç saat önce); inceleme 6: ÖRNEK izin/bağlama sonrası da es yazılır", () => {
  const S = kur("tr");
  S.ctx.ornekBag();
  for (const p of ["linkedin", "tiktok", "youtube"]) { const e = Date.parse(S.ctx.bag[p].es); assert.ok(Date.now() - e > SAAT && Date.now() - e < 6 * SAAT, p); }
  assert.match(BAG2, /tarih:new Date\(\)\.toISOString\(\),es:new Date\(\)\.toISOString\(\),izin:iz\}/);
});
test("2d) inceleme 2: bağlı karttan izin isteği / koptu kartından Yeniden bağla — bekliyor kartı hesap satırını ve tazeliği korur, bag-neden gizli kalır", () => {
  for (const [B, dugme, on] of [[{ s: "bagli", kul: "@y", tarih: "2026-12-01", es: iso(2 * SAAT), izin: { yayin: { acik: true, verildi: false } } }, "Paylaşım izni ver", "Son eşitleme: "],
    [{ s: "yenile", kul: "@y", tarih: "2026-12-01", es: iso(72 * SAAT), neden: "reauth", kod: "reauth_required" }, "Yeniden bağla", "Koptu: "]]) {
    const S = kur("tr", { bagP: ["linkedin", "instagram", "youtube"], istek: () => new Promise(() => {}) });
    ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: B });
    const once = hesapli(kart(S, "youtube")).slice(1, 3).map((x) => x.className);
    kart(S, "youtube").querySelectorAll("button").find((x) => metin(x) === dugme).click();
    assert.equal(S.ctx.bag.youtube.s, "bekliyor");
    const k = kart(S, "youtube"), g = hesapli(k);
    assert.deepEqual(g.slice(1, 3).map((x) => x.className), once, dugme);
    assert.deepEqual(g[1].cocuk.map((x) => x.className), ["bag-kim kullanici", "bag-tarih"]);
    assert.ok(metin(g[2].querySelector("time")).startsWith(on), dugme);
    assert.ok(k.querySelector(".bag-neden").classList.contains("ck-gizli"));
  }
  const S = kur("tr", { bagP: ["linkedin", "instagram"], istek: () => new Promise(() => {}) });
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" } });
  kart(S, "linkedin").querySelector("button").click();
  assert.deepEqual(Object.keys(S.ctx.bag.linkedin).sort(), ["o", "s"], "hesapsız kartta alan taşınmaz");
  assert.ok(!kart(S, "linkedin").querySelector(".bag-neden").classList.contains("ck-gizli"));
});

/* ================= 4) Bağlantı tonu ================= */
test("4) SH: giriş cümlesi ve kart içi bağlantılar --ink2 + orta kalınlık, ince kalıcı nötr alt çizgi (1.4.1), :hover/:focus-visible'da metin rengi; zorunlu renklerde alt çizgi; SC/SHC değişmez", () => {
  const K = 'body[data-sayfa="baglantilar"] .st-icerik :is(.ekran-bas>.giris-p,.bag-kart) a';
  assert.ok(SH.includes(`${K}{color:var(--ink2);font-weight:var(--ck-fw-orta);text-decoration:underline;text-decoration-thickness:1px;text-decoration-color:var(--edge);text-underline-offset:.2em}`));
  assert.ok(SH.includes(`${K}:is(:hover,:focus-visible){color:var(--ink);text-decoration-color:currentColor}`));
  assert.doesNotMatch(SH.slice(SH.indexOf("hsux10 (UX-25)"), SH.indexOf(".st-icerik .acilir ol,")), /text-decoration:none/, "alt çizgi kalıcı");
  const fc = SH.slice(SH.indexOf("hsux10 (UX-25)"), SH.indexOf(".st-icerik .acilir ol,"));
  assert.match(fc, /@media \(forced-colors:active\)\{\n  body\[data-sayfa="baglantilar"\] \.st-icerik :is\(\.ekran-bas>\.giris-p,\.bag-kart\) a\{text-decoration:underline\}/);
  assert.doesNotMatch(fc, /accent/);
  const SC = oku("assets/studyo.css");
  assert.ok(SC.includes("a{color:var(--accent-strong);text-underline-offset:.18em}"), "SC:19 değişmez");
  for (const p of ["hesap/baglantilar.html", "en/hesap/connections.html"]) {
    const h = oku(p);
    assert.match(h, /<p class="giris-p">[^<]*<a class="bag" href="\/(en\/)?(yayin-kuyrugu|publish-queue)">/, p);
  }
  assert.ok(SH.includes('body[data-sayfa="baglantilar"] .st-icerik .bag-kart>:is(.bag-esit,.bag-taze){color:var(--ck-mute)}'));
  assert.ok(SH.includes('body[data-sayfa="baglantilar"] .st-icerik .bag-kim:not(:last-child)::after{content:"\\00a0· ";content:"\\00a0· " / "";'), "ayraç ada yapışık, kırılma yeri ayraçtan sonra");
  assert.ok(!SH.includes(".bag-kim+.bag-tarih::before"), "tarih inline-block: boşluk ayraçta");
  assert.ok(SH.includes('body[data-sayfa="baglantilar"] .st-icerik .bag-tarih{display:inline-block;max-width:100%;color:var(--ink3)}'), "inceleme 3: tarih bütün");
  assert.ok(SH.includes('body[data-sayfa="baglantilar"] .st-icerik .bag-kim-sira{font:var(--t-13);overflow-wrap:anywhere}'), "uzun ad kart içinde kırılır");
});

/* ================= 5) hsux6 sonraki iş ================= */
for (const err of ["disabled", "not_configured", "review"]) {
  test(`5a) B8: bağlı karttan izin isteği '${err}' dönünce kart bağlı kalır (Yakında olmaz, en sona atlamaz, Bağlantıyı kaldır durur); yalnız bildirim`, async () => {
    const S = kur("tr", { bagP: ["linkedin", "instagram"], istek: () => Promise.resolve({ _s: 503, error: err }) });
    ciz(S, { linkedin: { s: "bagli", kul: "Ö", izin: { yayin: { acik: true, verildi: false } } }, instagram: { s: "izin" } });
    kart(S, "linkedin").querySelectorAll("button").find((x) => metin(x) === "Paylaşım izni ver").click();
    await tik(); await tik();
    assert.equal(S.ctx.bag.linkedin.s, "bagli");
    assert.deepEqual(kartlar(S).map((k) => k.ozn["aria-labelledby"]), ["bk-linkedin", "bk-instagram"]);
    assert.deepEqual(kart(S, "linkedin").querySelectorAll("button").map(metin), ["Paylaşım izni ver", "Bağlantıyı kaldır"]);
    assert.deepEqual(S.olay.bildir.at(-1).slice(0, 2), ["{p} bağlantısı şu an başlatılamadı.", "uyari"]);
  });
}
test("5b) B8: koptu kartından Yeniden bağla 'disabled' dönünce koptu kalır; bağlanabilir kart 'disabled'da bugünkü gibi Yakında olur", async () => {
  const S = kur("tr", { bagP: ["linkedin", "instagram", "youtube"], istek: () => Promise.resolve({ _s: 503, error: "disabled" }) });
  ciz(S, { linkedin: { s: "yok" }, instagram: { s: "izin" }, youtube: { s: "yenile", kul: "@y", neden: "reauth", kod: "reauth_required" } });
  kart(S, "youtube").querySelectorAll("button").find((x) => metin(x) === "Yeniden bağla").click();
  await tik(); await tik();
  assert.equal(S.ctx.bag.youtube.s, "yenile"); assert.equal(S.ctx.bagKoptu(S.ctx.bag.youtube), true);
  kart(S, "linkedin").querySelector("button").click();
  await tik(); await tik();
  assert.equal(S.ctx.bag.linkedin.s, "kapali");
});
/* ================= Kurallar, sözlük, ?v ================= */
test("Kurallar: yeni dilimlerde HTML dizesi ve satır içi stil yok; EN sözlüğünde yeni iki satır; plan/Pro metinleri aynı", () => {
  for (const s of [BAG, BAG2, YUK]) { assert.doesNotMatch(s, /innerHTML|insertAdjacentHTML|\.style\.|style=/); }
  const { ctx } = kur("en");
  assert.equal(ctx.EN["Son eşitleme: {t}"], "Last sync: {t}");
  assert.equal(ctx.EN["Koptu: {t}"], "Connection lost: {t}");
  assert.ok(BAG.includes("t('Otomatik paylaşım Pro planda.')+' '") && BAG.includes("t('Planları gör')"));
  assert.ok(BAG.includes("adK.appendChild(el('span','rozet rozet-bilgi pl-et pl-et-pro','Pro'))"), "Pro rozeti aynı (B4)");
});
test("?v: smc-hesap.js f103 (33 HTML), smc-hesap.css f72 (12 HTML) TR + EN; eski f90–f98 / f63–f71 hiçbir HTML'de yok; V tablolarında f103 başta", () => {
  const sayfalar = [];
  const gez = (u, onek = "") => { for (const f of readdirSync(u)) { const s = statSync(new URL(f, u)); if (s.isDirectory()) { if (!["assets", "kit", "demo"].includes(f)) gez(new URL(f + "/", u), onek + f + "/"); } else if (f.endsWith(".html")) sayfalar.push(onek + f); } };
  gez(KOK);
  const say = { j: 0, sh: 0 };
  for (const p of sayfalar) { const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.sh += (h.match(/<link rel="stylesheet" href="\/assets\/smc-hesap\.css\?v=f75">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f9[0-8]"|smc-hesap\.css\?v=f(6[3-9]|7[01])"/.test(h), p); }
  assert.deepEqual(say, { j: 35, sh: 12 });
  for (const f of ["hak-yonetici-istemci.test.mjs", "smc-aivideo-ax19.test.mjs"])
    assert.ok(readFileSync(new URL("./" + f, import.meta.url), "utf8").includes('"smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f98", "f97", "f96",'), f);
});
