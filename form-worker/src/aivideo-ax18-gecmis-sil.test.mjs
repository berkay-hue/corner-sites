// node --test src/aivideo-ax18-gecmis-sil.test.mjs — AI Video UX AX18 (A 12.1): İçerik geçmişi › AI Video projelerinde "Sil" + "Geri al".
// 1) aivideo-projeler.js sil/geriYaz sahte IndexedDB üzerinde: yalnız kendi görünen projesi silinir, ham kayıt (logo dahil) aynen geri yazılır,
//    daha yeni sürüm ezilmez, 10/10 doluysa bellekte bekler ve sonraki silmede yazılır; SmcAvTaslakYaz yoksa silinemez; ağ yok.
// 2) smc-hesap.js avCiz/avSil/avBildir/avGeriYaz sahte DOM'da: igux4'ten beri Sil "Diğer" (⋯, ad "Diğer işlemler: {başlık}") menüsünde, tehlike
//    renginde kit menü öğesi (Aç ipucundan sonra, bağlantının dışında); toast "Proje silindi" + "Geri al" → kayıt geri gelir; odak sonraki projenin
//    Diğer tetiğine, geri alınca geri gelen projenin Diğer'ine; art arda silmeler tek bildirimde birikir; başka sekmede silinmiş kayıt listeden kalkar;
//    odak son çizimden sonra; TR + EN.
// 3) CSS (igux4): Diğer ::after'ın üstünde (kit ck-acilir konumlu, yığın sayısı yok), dokunmatikte 44 px; ≤480 "Aç" gizleme kuralı kalktı; dosya sonunda.
// 4) Sayfa: taslak-yaz → projeler → smc-hesap sırası (TR + EN); süzgeç radyoları (ok tuşu) değişmedi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const P_SRC = oku("assets/aivideo-projeler.js");
const TY_SRC = oku("assets/aivideo-taslak-yaz.js");
const HESAP = oku("assets/smc-hesap.js");
const CSS = oku("assets/smc-hesap.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}

/* ---------- 1) sahte IndexedDB + modüller ---------- */
function sahteDb(ilk = []) {
  const veri = new Map(ilk.map((x) => [x.id, structuredClone(x)]));
  return {
    veri, onversionchange: null,
    transaction(ad, mod) {
      assert.equal(ad, "taslak");
      const tx = { oncomplete: null, onerror: null, onabort: null, bekleyen: 0, bitti: false, abort() { this.bitti = true; setTimeout(() => tx.onabort && tx.onabort()); } };
      const kontrol = () => setTimeout(() => { if (!tx.bitti && tx.bekleyen === 0) { tx.bitti = true; tx.oncomplete && tx.oncomplete(); } });
      const iste = (fn) => { const rq = { result: undefined, onsuccess: null }; tx.bekleyen++; setTimeout(() => { rq.result = fn(); tx.bekleyen--; if (rq.onsuccess) rq.onsuccess(); kontrol(); }); return rq; };
      const yaz = () => { if (mod !== "readwrite") throw new Error("ReadOnlyError"); };
      const st = {
        getAll: () => iste(() => [...veri.values()].map((x) => structuredClone(x))),
        get: (id) => iste(() => (veri.has(id) ? structuredClone(veri.get(id)) : undefined)),
        put: (k) => { yaz(); const c = structuredClone(k); return iste(() => { veri.set(c.id, c); return c.id; }); },
        delete: (id) => { yaz(); return iste(() => { veri.delete(id); }); },
      };
      tx.objectStore = () => st; kontrol(); return tx;
    },
  };
}
function ortam(ilk, { ty = true, sahip = "7777" } = {}) {
  const db = sahteDb(ilk), istekler = [];
  const k = {
    localStorage: { getItem: (a) => (a === "smc-yerel-sahip" ? sahip : null) },
    indexedDB: { open(ad, s) { assert.equal(ad, "smc-aivideo-taslak"); assert.equal(s, 1); const r = {}; setTimeout(() => { r.result = db; r.onsuccess && r.onsuccess(); }); return r; } },
    fetch: (...a) => { istekler.push(a); throw new Error("ağ yok"); },
    addEventListener() {}, removeEventListener() {},
  };
  if (ty) { const m = { exports: {} }; new Function("window", "module", TY_SRC)(k, m); k.SmcAvTaslakYaz = m.exports; }
  const pm = { exports: {} };
  new Function("module", "globalThis", P_SRC)(pm, k);
  return { P: pm.exports, db, k, istekler };
}
const proje = (n, ek = {}) => ({ id: "ax18proje" + n + "abc", sahip: "7777", ad: "P" + n, oran: "9:16", sure: 30, tarih: 1000 + n,
  logo: { tur: "image/png", veri: [1, 2, 3] }, film: { baslik: "Proje " + n, dil: "tr", palet: "gece", sahneler: [{}, {}] }, ...ek });

test("AX18 projeler: SmcAvTaslakYaz ya da IndexedDB yoksa silinemez (Sil çizilmez)", async () => {
  assert.equal(ortam([], { ty: false }).P.silinebilir(), false);
  const o = ortam([]);
  assert.equal(o.P.silinebilir(), true);
  delete o.k.indexedDB; assert.equal(o.P.silinebilir(), false);
  await assert.rejects(ortam([proje(1)], { ty: false }).P.sil(proje(1).id));
});

test("AX18 projeler: sil kendi projesini siler, ham kaydı (logo dahil) döndürür; Geri al aynen geri yazar", async () => {
  const a = proje(1), b = proje(2);
  const { P, db, istekler } = ortam([a, b]);
  const r = await P.sil(a.id);
  assert.deepEqual(r.ham, a, "ham kayıt birebir (logo, tarih, sahip)");
  assert.equal(r.yazilan, 0);
  assert.deepEqual([...db.veri.keys()], [b.id]);
  assert.deepEqual((await P.liste()).map((x) => x.id), [b.id], "liste güncel");
  assert.equal(await P.geriYaz(r.ham), true);
  assert.deepEqual(db.veri.get(a.id), a, "geri gelen kayıt silinenle aynı");
  assert.deepEqual((await P.liste()).map((x) => x.id), [b.id, a.id]);
  assert.equal(istekler.length, 0, "sunucuya istek yok");
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(P_SRC), "modülde ağ çağrısı yok");
});

test("AX18 projeler: başka hesabın ya da geçersiz id'li kaydı silinmez", async () => {
  const yabanci = proje(3, { sahip: "baska" });
  const { P, db } = ortam([proje(1), yabanci]);
  assert.deepEqual(await P.sil(yabanci.id), { ham: null, yazilan: 0 }, "listede görünmeyen (başka sahip) kayıt: dokunulmaz, geri alınacak bir şey yok");
  assert.ok(db.veri.has(yabanci.id));
  for (const id of ["kisa", "<img src=x>", 12345678, null]) await assert.rejects(P.sil(id), String(id));
  assert.deepEqual(await P.sil("ax18yokabc123"), { ham: null, yazilan: 0 }, "olmayan id (başka sekmede silinmiş): hata değil, çağıran listeyi yeniler");
  assert.equal(db.veri.size, 2, "hiçbir kayıt silinmedi");
  await assert.rejects(P.geriYaz(null)); await assert.rejects(P.geriYaz({ id: "ax18proje1abc" }), "filmsiz ham kayıt yazılmaz");
});

test("AX18 projeler: depo açılamazsa sil reddedilir ('silindi' sanılmaz)", async () => {
  const o = ortam([proje(1)]);
  o.k.indexedDB = { open() { const r = {}; setTimeout(() => r.onerror && r.onerror()); return r; } };
  await assert.rejects(o.P.sil(proje(1).id));
});

test("AX18 projeler: Geri al daha yeni sürümü ezmez; 10/10 doluysa bellekte bekler, sonraki silmede yazılır", async () => {
  const a = proje(1);
  const o1 = ortam([a]);
  const r = await o1.P.sil(a.id);
  o1.db.veri.set(a.id, { ...a, tarih: 9999, film: { ...a.film, baslik: "Yeni sürüm" } });
  assert.equal(await o1.P.geriYaz(r.ham), false);
  assert.equal(o1.db.veri.get(a.id).film.baslik, "Yeni sürüm", "yeni sürüm korundu");

  const on = Array.from({ length: 10 }, (_, i) => proje(i + 1));
  const o2 = ortam(on);
  const s = await o2.P.sil(on[0].id);
  o2.db.veri.set("ax18baskasekme1", proje(99, { id: "ax18baskasekme1" })); /* arada başka sekme yeni proje yazdı */
  assert.equal(await o2.P.geriYaz(s.ham), "dolu");
  assert.equal(o2.k.SmcAvTaslakYaz.bekleyenler().length, 1, "kayıp yok: bellekte bekliyor");
  assert.ok(!o2.db.veri.has(on[0].id));
  const s2 = await o2.P.sil(on[1].id);
  assert.equal(s2.yazilan, 1, "boşalan yere bekleyen yazıldı");
  assert.deepEqual(o2.db.veri.get(on[0].id), on[0]);
  assert.equal(o2.k.SmcAvTaslakYaz.bekleyenler().length, 0);
});

/* ---------- 2) smc-hesap.js sahte DOM ---------- */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.dinle = {}; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tikla() { (this.dinle.click || []).forEach((f) => f({})); }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
const bekle = () => new Promise((r) => setTimeout(r, 5));
function kur({ dil = "tr", liste, plat = "aivideo", sunucuBos = false, silSonuc = null, toastAcik = false }) {
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t) }, S = {};
  for (const k of ["#av-projeler", "#avp-liste", "#avp-bos", "#avp-yeni", "#avp-olustur", "#kayitlar", "#sonuc-say", "#bulunamadi", "#daha", "#f-suzgec", "#gecmis-bos", ".saklama", "#h-avp", "#h-gecmis"]) S[k] = new E("div");
  const silBtn = () => S["#avp-liste"].hepsi().filter((e) => /\bavp-sil\b/.test(e.className));
  /* igux4: odak hedefi satırın Diğer tetiği (Sil gizli menü panelinde) */
  const digerBtn = () => S["#avp-liste"].hepsi().filter((e) => /\bavp-diger-ac\b/.test(e.className));
  const $ = (s) => { const m = s.match(/^#avp-liste \[data-avp-diger="(.+)"\]$/); return m ? digerBtn().find((e) => e.getAttribute("data-avp-diger") === m[1]) || null : S[s]; };
  const $$ = (s) => { assert.equal(s, "#avp-liste .avp-diger-ac"); return digerBtn(); };
  const kayit = { odak: [], toast: [], sil: [], geri: [], kapat: 0, yukle: 0, tutamac: [] };
  const depo = { l: liste.slice() };
  const M = {
    liste: () => { kayit.yukle++; return Promise.resolve(depo.l.slice()); }, silinebilir: () => true,
    sil: (id) => { kayit.sil.push(id); const x = depo.l.find((z) => z.id === id); depo.l = depo.l.filter((z) => z.id !== id); return silSonuc ? silSonuc(id, depo) : Promise.resolve({ ham: { id, ham: true, x }, yazilan: 0 }); },
    geriYaz: (h) => { kayit.geri.push(h.id); depo.l = depo.l.concat([h.x]); return Promise.resolve(true); },
  };
  /* toastAcik: kit tutamacı {kapat, el} (el bağlı ve çıkışta değil = bildirim açık) */
  const window = { SmcAvProjeler: M, indexedDB: {}, ck: { toast: (o) => { kayit.toast.push(o); if (!toastAcik) return {};
    const el = { isConnected: true, hasAttribute: () => false }, h = { el, kapat() { kayit.kapat++; el.isConnected = false; } }; kayit.tutamac.push(h); return h; } } };
  const odakVer = (l) => { kayit.odak.push(l); const x = l.find((v) => v && typeof v !== "string"); return x || S[l.find((v) => typeof v === "string")]; };
  const EN = JSON.parse(kes(HESAP, "var EN=").slice("var EN=".length));
  const ad = ["function el(", "function t(", "function LOC(", "function avModul(", "function avHref(", "function avSayi(", "function tarihNesne(", "function goreTarih(", "var TIKON=", "function avYukle(", "function avCiz(", "function suzgecGoster(", "function avYeniAcik(", "function avYeniYaz(", "function avSayacCiz(",
    "function avSilinir(", "function bulYaz(", "function avDigerSec(", "function ikonYap(", "function digerOge(", "function digerKur(", "function digerBagla(", "function avSessiz(", "function avSil(", "function avBildir(", "function avGeriYaz(", "function avEdDurum(", "function avEdOge("];
  const f = new Function("d", "$", "$$", "EN", "dil", "plat", "q", "avListe", "sonSay", "sunucuBos", "ORNEK", "MOCKHOST", "yol", "window", "odakVer", "CSS",
    "var SVGNS='http://www.w3.org/2000/svg',AV_ID=/^[A-Za-z0-9_-]{8,64}$/,AV_HEX=/^#[0-9a-f]{6}$/,AV_ORAN=/^\\d{1,2}:\\d{1,2}$/,avMesgul=false,avGeri=null,AV_SINIR=10,bitiyor=false;\n" + ad.map((a) => kes(HESAP, a)).join("\n") +
    "\nreturn {avCiz:avCiz,liste:function(){return avListe}};");
  const api = f(d, $, $$, EN, dil, plat, "", liste.slice(), "", sunucuBos, false, false, (a) => (a === "aivideo" ? (dil === "en" ? "/en/ai-video" : "/ai-video") : "/"), window, odakVer, { escape: (x) => x });
  api.avCiz();
  return { S, kayit, silBtn, digerBtn, api };
}
const LISTE = [
  { id: "avtest0001", baslik: "Haftalık rapor tek ekranda", sahne: 7, oran: "9:16", sure: 30, tarih: 1766400000000, renkler: ["#15120e", "#ffb71b", "#fbf6ee"] },
  { id: "avtest0002", baslik: "Kampanya", sahne: 1, oran: "1:1", sure: 15, tarih: 1766300000000, renkler: ["#062a33"] },
];
const ETK = new Set(["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"]);

for (const dil of ["tr", "en"]) {
  const EN = dil === "en";
  test(`AX18 → igux4 satır ${dil}: Aç ipucu + Diğer (⋯); Sil menüde tehlike öğesi, bağlantının dışında; birincil değil`, () => {
    const { S } = kur({ dil, liste: LISTE });
    const ul = S["#avp-liste"]; assert.equal(ul.children.length, 2);
    ul.children.forEach((li, i) => {
      const x = LISTE[i], tum = li.hepsi();
      /* igux11: Editör kapalıyken "Editör’de düzenle" öğeleri gizli li'de (bayrak gelince açılır); etkileşimli sayılmaz */
      const etk = tum.filter((e) => ETK.has(e.tagName) && !(e.parentNode && e.parentNode.tagName === "LI" && e.parentNode.hidden));
      assert.deepEqual(etk.map((e) => e.tagName), ["A", "BUTTON", "BUTTON"], "başlık bağlantısı + Diğer tetiği + (gizli panelde) Sil");
      const [a, dg, b] = etk;
      assert.ok(!a.hepsi().includes(dg) && !a.hepsi().includes(b), "iç içe etkileşim yok");
      /* Diğer: kit ck-acilir tetiği (değersiz data-ck-acilir + -liste), ikon düğmesi, ad başlığı söyler (VPP digerAd kalıbı) */
      assert.equal(dg.className, "btn btn-hafif btn-kucuk avp-diger-ac");
      assert.equal(dg.getAttribute("data-ck-acilir"), ""); assert.equal(dg.getAttribute("data-ck-acilir-liste"), "");
      assert.equal(dg.getAttribute("aria-label"), (EN ? "More actions: " : "Diğer işlemler: ") + x.baslik);
      assert.equal(dg.getAttribute("aria-expanded"), "false");
      assert.equal(dg.getAttribute("data-avp-diger"), x.id);
      assert.equal(dg.textContent, "", "yalnız ikon (ad aria-label'da)");
      const p = tum.find((e) => e.className === "ck-acilir__panel");
      assert.equal(dg.getAttribute("aria-controls"), p.getAttribute("id")); assert.equal(p.hidden, true);
      assert.equal(b.textContent, EN ? "Delete" : "Sil");
      assert.equal(b.className, "ck-acilir__oge ck-acilir__oge--tehlike avp-sil", "kit menü öğesi, tehlike renginde");
      assert.equal(b.getAttribute("type"), "button");
      assert.equal(b.getAttribute("data-avp-sil"), x.id);
      assert.ok(p.hepsi().includes(b), "Sil panelin içinde");
      assert.ok(!tum.some((e) => e.getAttribute("data-birincil") != null || e.getAttribute("data-ck-birincil") != null || /btn-ana/.test(e.className)), "amber/birincil yok");
      const ey = li.children[li.children.length - 1];
      assert.equal(ey.className, "rw-a avp-eylem", "igux6: satır ailesinin eylem kutusu");
      assert.deepEqual(ey.children.map((e) => e.className), ["btn btn-cizgi btn-kucuk avp-ac", "ck-acilir avp-diger"], "önce Aç ipucu, sonra Diğer");
      assert.equal(ey.children[0].getAttribute("aria-hidden"), "true");
      assert.equal(a.getAttribute("aria-label"), (EN ? "Open: " : "Aç: ") + x.baslik, "satır bağlantısı aynen");
    });
  });

  test(`AX18 akış ${dil}: Sil → toast "Proje silindi · Geri al" → kayıt geri gelir; odak sonraki Diğer'e, sonra geri gelen Diğer'e (igux4)`, async () => {
    const { S, kayit, silBtn, digerBtn, api } = kur({ dil, liste: LISTE });
    silBtn()[0].tikla();
    silBtn()[0].tikla(); /* çift tık: ikinci istek gitmez */
    await bekle();
    assert.deepEqual(kayit.sil, ["avtest0001"]);
    assert.equal(S["#avp-liste"].children.length, 1);
    assert.deepEqual(api.liste().map((x) => x.id), ["avtest0002"]);
    const o1 = kayit.odak[0];
    assert.equal(o1[0], digerBtn()[0], "odak sonraki projenin Diğer tetiğine (Sil gizli panelde)");
    assert.deepEqual(o1.slice(1), ["#h-avp", "#h-gecmis"], "yoksa bölüm, sonra sayfa başlığı (body'ye asla)");
    assert.equal(kayit.toast.length, 1);
    const ts = kayit.toast[0];
    assert.equal(ts.metin, EN ? "Project deleted" : "Proje silindi", "kit nokta + eylemi kendisi ekler");
    assert.equal(ts.eylem, EN ? "Undo" : "Geri al");
    assert.equal(ts.tur, "basari");
    assert.equal(ts.sure, undefined, "eylemli toast kendiliğinden kapanmaz (WCAG 2.2.1)");
    assert.equal(ts.odakGeri, digerBtn()[0]);
    ts.eylemFn(); await bekle();
    assert.deepEqual(kayit.geri, ["avtest0001"]);
    assert.equal(S["#avp-liste"].children.length, 2, "kayıt geri geldi");
    assert.equal(kayit.odak[1][0], digerBtn().find((b) => b.getAttribute("data-avp-diger") === "avtest0001"), "odak geri gelen projenin Diğer'ine");
    assert.equal(kayit.toast[1].metin, EN ? "Project restored." : "Proje geri alındı.");
  });
}

test("AX18 akış: geri yazma sonuçları ve hatalar insan dilinde (TR + EN sözlük)", () => {
  const g = kes(HESAP, "function avGeriYaz(") + kes(HESAP, "function avSil(");
  const EN = JSON.parse(kes(HESAP, "var EN=").slice("var EN=".length));
  const g2 = g + kes(HESAP, "function avBildir(") + kes(HESAP, "function avCiz(") + kes(HESAP, "function digerKur(");
  for (const k of ["Diğer işlemler: {k}", "Proje silindi", "Proje silindi.", "{n} proje silindi", "Kaydedilmemiş proje kaydedildi", "Proje silinemedi; sayfayı yenileyip yeniden dene.", "Proje geri alındı.",
    "{n} proje geri alındı.", "Proje geri alınamadı.", "Bu projenin daha yeni bir sürümü kayıtlı; o korundu.",
    "Proje geri alındı ama cihazda 10/10 proje var; bir projeyi silince kaydedilir, silmeden bu sayfadan çıkarsan kaybolur."]) {
    assert.ok(g2.includes("'" + k + "'"), "kullanılıyor: " + k);
    assert.ok(EN[k] && EN[k] !== k, "EN: " + k);
  }
  assert.equal(EN["Proje silindi"], "Project deleted");
  assert.equal(EN["Geri al"], "Undo");
  assert.ok(g.includes("say('dolu')") && g.includes("sure:0"), "10/10 bilgisi kalıcı (kapatılana dek)");
  assert.ok(!("Projeyi sil: {k}" in EN), "eski erişilebilir ad kalktı");
  assert.match(EN["Proje geri alındı ama cihazda 10/10 proje var; bir projeyi silince kaydedilir, silmeden bu sayfadan çıkarsan kaybolur."], /leave this page/, "EN: sayfadan çıkınca kaybolur");
  assert.ok(!/innerHTML|insertAdjacentHTML|fetch\(|istek\(|onayla\(/.test(g), "DOM API, ağ yok, onay penceresi yok (geri alınabilir iş)");
});

const L3 = LISTE.concat([{ id: "avtest0003", baslik: "Üçüncü", sahne: 2, oran: "4:5", sure: 45, tarih: 1766200000000, renkler: ["#0b1020"] }]);
for (const dil of ["tr", "en"]) {
  const EN = dil === "en";
  test(`AX18 inceleme #4 ${dil}: art arda silmeler tek bildirimde birikir, Geri al hepsini geri yazar; kapatılan bildirim birikimi sıfırlar`, async () => {
    const { S, kayit, silBtn } = kur({ dil, liste: L3, toastAcik: true });
    silBtn()[0].tikla(); await bekle();
    silBtn()[0].tikla(); await bekle();
    assert.equal(kayit.toast.length, 2);
    assert.equal(kayit.kapat, 1, "önceki bildirim kapandı (üst üste aynı bildirim yok)");
    assert.equal(kayit.toast[1].metin, EN ? "2 projects deleted" : "2 proje silindi");
    kayit.toast[1].eylemFn(); await bekle(); await bekle();
    assert.deepEqual(kayit.geri, ["avtest0001", "avtest0002"], "iki proje de geri yazıldı");
    assert.equal(S["#avp-liste"].children.length, 3);
    assert.equal(kayit.toast[2].metin, EN ? "2 projects restored." : "2 proje geri alındı.");
    /* kullanıcı bildirimi kapattıysa (el bağlı değil) yeni silme yeni birikim başlatır */
    const { kayit: k2, silBtn: s2 } = kur({ dil, liste: L3, toastAcik: true });
    s2()[0].tikla(); await bekle();
    k2.tutamac[0].el.isConnected = false; /* kullanıcı "Bildirimi kapat" ya da Esc */
    s2()[0].tikla(); await bekle();
    assert.equal(k2.toast[1].metin, EN ? "Project deleted" : "Proje silindi", "kapatılan bildirimin projesi birikime girmez");
    assert.equal(k2.kapat, 0);
    k2.toast[1].eylemFn(); await bekle(); await bekle();
    assert.deepEqual(k2.geri, ["avtest0002"], "yalnız açık bildirimin projesi geri gelir");
  });

  test(`AX18 inceleme #3 ${dil}: kayıt başka sekmede silinmişse satır listeden kalkar (liste yeniden okunur), Geri alsız bilgi`, async () => {
    const { S, kayit, silBtn, digerBtn } = kur({ dil, liste: LISTE, silSonuc: () => Promise.resolve({ ham: null, yazilan: 0 }) });
    const y0 = kayit.yukle;
    silBtn()[0].tikla(); await bekle();
    assert.equal(kayit.yukle, y0 + 1, "liste cihazdan yeniden okundu");
    assert.equal(S["#avp-liste"].children.length, 1);
    assert.equal(kayit.toast.length, 1);
    assert.equal(kayit.toast[0].metin, EN ? "Project deleted." : "Proje silindi.");
    assert.equal(kayit.toast[0].eylem, undefined, "geri alınacak kayıt yok");
    assert.equal(kayit.odak[0][0], digerBtn()[0], "odak son çizimdeki sonraki Diğer'e");
  });

  test(`AX18 inceleme #2 ${dil}: bekleyen proje yazıldıysa odak yeniden çizimden SONRA verilir (body'ye düşmez)`, async () => {
    const bek = { id: "avtest0009", baslik: "Bekleyen", sahne: 1, oran: "9:16", sure: 30, tarih: 1766500000000, renkler: ["#0b1020"] };
    const { kayit, silBtn, digerBtn } = kur({ dil, liste: LISTE, silSonuc: (id, depo) => { depo.l = depo.l.concat([bek]); return Promise.resolve({ ham: { id, ham: true }, yazilan: 1 }); } });
    silBtn()[0].tikla(); await bekle();
    assert.equal(kayit.odak.length, 1, "odak bir kez, son çizimden sonra");
    assert.ok(digerBtn().includes(kayit.odak[0][0]), "odak verilen düğme güncel listede (DOM'dan kopuk değil)");
    assert.equal(kayit.toast[0].odakGeri, kayit.odak[0][0]);
    assert.equal(kayit.toast[0].metin, EN ? "Project deleted. The unsaved project was saved" : "Proje silindi. Kaydedilmemiş proje kaydedildi");
  });

  test(`AX18 ${dil}: silme hatası listeyi yeniler, sonraki adımı söyler`, async () => {
    const { kayit, silBtn } = kur({ dil, liste: LISTE, silSonuc: () => Promise.reject(0) });
    const y0 = kayit.yukle;
    silBtn()[0].tikla(); await bekle();
    assert.equal(kayit.yukle, y0 + 1);
    assert.equal(kayit.toast[0].tur, "hata");
    assert.equal(kayit.toast[0].metin, EN ? "Couldn’t delete the project; refresh the page and try again." : "Proje silinemedi; sayfayı yenileyip yeniden dene.");
  });
}

test("AX18 boş durum: son proje silinince (sunucu listesi de boş) tek boş durum geri gelir, süzgeç gizlenir", async () => {
  const { S, silBtn } = kur({ plat: "hepsi", sunucuBos: true, liste: [LISTE[0]] });
  assert.equal(S["#av-projeler"].hidden, false); assert.equal(S["#gecmis-bos"].hidden, true); assert.equal(S["#f-suzgec"].hidden, false);
  silBtn()[0].tikla(); await bekle();
  assert.equal(S["#av-projeler"].hidden, true);
  assert.equal(S["#gecmis-bos"].hidden, false, "Henüz taslak yok durumu geri gelir");
  assert.equal(S["#f-suzgec"].hidden, true);
  assert.equal(S[".saklama"].hidden, false, ".saklama yalnız gecmisCiz'de yönetilir");
});

test("AX18: kit toast yoksa Sil çizilmez (onaysız silme yalnız Geri al ile)", () => {
  assert.ok(kes(HESAP, "function avSilinir(").includes("typeof C.toast==='function'"));
  assert.ok(kes(HESAP, "function avCiz(").includes("sil=avSilinir(M)") && kes(HESAP, "function avCiz(").includes("if(sil){"));
});

/* ---------- 3) CSS ---------- */
test("AX18 → igux4 CSS: Diğer ::after katmanının üstünde (kit ck-acilir konumlu), dokunmatikte 44 px; ≤480 Aç gizleme kuralı kalktı; dosya sonunda", () => {
  const i = CSS.indexOf("AX18 → igux4 — Geçmiş › satır eylem modeli");
  assert.ok(i > CSS.indexOf("AV 14 — Geçmiş › AI Video projeleri"), "AV 14 bölümünden sonra, dosya sonunda");
  const b = CSS.slice(i);
  assert.ok(!/z-index/.test(b), "yığın sayısı yok (kit lint z-sabit); konumlu + DOM'da sonra gelir");
  assert.ok(!/max-width:480px/.test(b) && !/\.avp-eylem:has\(\.avp-sil\)>\.avp-ac\{display:none\}/.test(CSS), "AX18 #5 gizleme kuralı kalktı: 390'da da Aç + Diğer");
  assert.ok(!/\.avp-sil[{:]/.test(CSS), "eski hayalet Sil düğme kuralları kalktı (Sil artık kit menü öğesi)");
  assert.match(b, /\.avp-eylem\{display:flex;flex-wrap:nowrap;align-items:center;gap:var\(--s1b\)\}/);
  assert.match(b, /\.gc-rows>\.rw:has\(:is\(\.rw-a,\.kayit-onizle\):hover\)\{background:transparent\}/, "Diğer üstündeyken satır 'Aç' gibi görünmez (igux6: satır ailesi, .rw-a)");
  assert.match(b, /@media \(pointer:coarse\)\{\n[^\n]*:is\(\.kayit-diger-ac,\.avp-diger-ac\)\{width:var\(--dokunma\);min-width:var\(--dokunma\);min-height:var\(--dokunma\)\}/);
  assert.match(b, /:is\(\.kayit-diger,\.avp-diger\) \.ck-acilir__oge--tehlike\{color:var\(--danger\)\}/);
  for (const l of b.split("\n").filter((x) => /\.avp/.test(x))) assert.ok(l.startsWith('body[data-sayfa="gecmis"] .st-icerik '), l);
  /* satırın tamamı hâlâ bağlantı (AV 14) */
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .avp-bag::after{content:"";position:absolute;inset:0;cursor:pointer}'));
});

/* ---------- 4) sayfa ---------- */
for (const [d, H] of Object.entries(SAYFA)) {
  test(`AX18 sayfa ${d}: taslak-yaz → projeler → smc-hesap sırası, güncel ?v; süzgeç tek Tür listesi (igux8)`, () => {
    const a = H.indexOf('<script src="/assets/aivideo-taslak-yaz.js?v=f5" defer></script>'), b = H.indexOf('<script src="/assets/aivideo-projeler.js?v=f5" defer></script>'), c = H.indexOf('<script src="/assets/smc-hesap.js?v=f101" defer></script>');
    assert.ok(a > 0 && b > a && c > b);
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f72">'));
    assert.ok(!/\/assets\/aivideo\.js|aivideo-taslak-db/.test(H), "motor ve taslak deposu modülü yüklenmez");
    /* igux8: 7 radyo yerine kit ck-acilir liste kipi (oklar kitte); öğeler betikle kurulur */
    assert.ok(H.includes('<div class="ck-acilir__panel gc-tur-p" id="gc-tur-p" hidden></div>'));
    assert.equal((H.match(/name="plat"/g) || []).length, 0);
  });
}
