// node --test src/studyo-byux9.test.mjs — 27.12 Blog yazısı byux9 (byux YOL §1 byux9): Yayınla / Paylaş kartını sadeleştirme. Yalnız istemci
// (studyo-blog-yayin.js + studyo-blog.css yayın bölgesi). Sunucu değişikliği yok.
// a) Kanal sekmeleri (A6-3/G4-3): tek ck-sekmeler (role=tablist) "Web sitesi | LinkedIn | Instagram görseli"; "Otomatik" / "Hızlı paylaş" ara başlıkları
//    ve giriş paragrafı yok; her panelde tek satır açıklama; 503'te Web sitesi sekmesi listeden çıkar, LinkedIn seçilir.
// b) Web sitesi: özet satırı ("“Site” sitesine · taslak olarak · şimdi gider") + Değiştir (kit ck-acilir); Site 2'den çok sitede select, değilse segment;
//    "Sitede nasıl dursun?" Taslak | Yayında; "Ne zaman?" Şimdi | Planla; seçenek etiketi ≠ düğme etiketi (fiil yalnız düğmede, etiketYaz aynen).
//    Hata ya da site yokken özet, kip ve zaman alanları gizli. Ara ipucu (A6-6) kapağa göre.
// c) Hata sözleşmesi (G4-6, E4-7/E6-1): liste ve push hataları ck-durum: başlık + kısa neden + ayrı Kod: satırı + tek eylem
//    (Tekrar dene / Tekrar gönder / yol bağlantısı); kod metne gömülmez.
// d) LinkedIn (A6-4/G4-7): salt okunur önizleme; sonuçta tek kutu (durum + Tekrar kopyala + LinkedIn'i aç), adım listesi ve cikti tekrarı yok;
//    "LinkedIn gönderisine uyarla" → /?konu=<başlık — meta> (≤ 300, yeni sekme; üretim isteği yok).
// g) İnceleme: gün/saat hatasında panel açılır + odak; liste yeniden denemesinde odak; ck-durum eylemi düğme görünümü; 401'de tek duyuru;
//    gönderildikten sonra özet; tek sitede düz metin; Değiştir ok simgesi; kopyalama hatasında önizleme seçili.
// e) byux8 sonraki iş: boş başlık cümlesi "SEO kontrolündeki Başlık alanı". byux4 "Gönderildi" kalıcılığı ve byux7 fark notu bozulmaz.
// f) Kaynak + CSS + ?v: studyo-blog-yayin.js f14 (TR + EN), studyo-blog.css f44 (Blog + Otomatik blog TR + EN); eski yok; kurallar .bl-sayfa .bl-yayin altında;
//    innerHTML / satır içi stil yok; hak / plan metni bayt bayt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const Y = oku("assets/studyo-blog-yayin.js");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM: basit seçiciler (etiket, #id, .sınıf, [öz], [öz="d"]) + boşlukla soy ---------- */
function bilesik(s) {
  const m = { etiket: null, id: null, sinif: [], oz: [] };
  const re = /([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g;
  let x; while ((x = re.exec(s))) { if (x[1]) m.etiket = x[1].toUpperCase(); else if (x[2]) m.id = x[2]; else if (x[3]) m.sinif.push(x[3]); else m.oz.push([x[4], x[5]]); }
  return m;
}
function uyar(e, m) {
  if (e.tagName === "#TEXT") return false;
  if (m.etiket && e.tagName !== m.etiket) return false;
  if (m.id && e.id !== m.id) return false;
  for (const c of m.sinif) if (!e.sinifVar(c)) return false;
  for (const [k, v] of m.oz) { const a = e.getAttribute(k); if (a == null || (v != null && a !== v)) return false; }
  return true;
}
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; this.value = ""; this.checked = false; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (k) => { if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (k) => { e.className = e.className.split(/\s+/).filter((x) => x !== k).join(" "); }, toggle: (k, v) => { (v ?? !e.sinifVar(k)) ? e.classList.add(k) : e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return String(this.className).split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); }
  getAttribute(k) { if (k === "id") return this.id || null; if (k === "class") return this.className; return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { const o = { type: ev.type, target: this, preventDefault() {} }; (this.dinle[ev.type] || []).forEach((f) => f(o)); return true; }
  click() { this.dispatchEvent({ type: "click" }); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(sel) { const m = bilesik(sel); for (let x = this; x && x.tagName; x = x.parentNode) if (uyar(x, m)) return x; return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(sel) {
    const parca = sel.trim().split(/\s+/).map(bilesik);
    return this.hepsi().filter((e) => {
      if (!uyar(e, parca[parca.length - 1])) return false;
      let i = parca.length - 2;
      for (let x = e.parentNode; x && i >= 0 && x !== this.parentNode; x = x.parentNode) if (x.tagName && uyar(x, parca[i])) i--;
      return i < 0;
    });
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function belge(en) {
  const doc = { activeElement: null };
  doc.body = new E("body", doc);
  doc.documentElement = new E("html", doc); doc.documentElement.setAttribute("lang", en ? "en" : "tr");
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (_ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.querySelector("#" + id);
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);
  doc.addEventListener = () => {}; doc.removeEventListener = () => {};
  return doc;
}
const yap = (doc) => (tag, cls, metin) => { const e = new E(tag, doc); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; };
/* "etiket#id.sınıf" kısa yazımıyla ağaç */
function ekle(doc, ana, tanim, cocuklar = []) {
  const m = /^(\w+)(?:#([\w-]+))?((?:\.[\w-]+)*)$/.exec(tanim);
  const e = new E(m[1], doc); if (m[2]) e.id = m[2]; if (m[3]) e.className = m[3].slice(1).replace(/\./g, " ");
  ana.appendChild(e); cocuklar.forEach((c) => (typeof c === "string" ? ekle(doc, e, c) : ekle(doc, e, c[0], c[1]))); return e;
}

/* ---------- sahte depo ---------- */
function depoYap({ bozukYaz = false } = {}) {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (bozukYaz) throw new Error("QuotaExceeded"); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) };
}
const KAYIT = "studyo-blog-gonderim";
function yanit(status, data) { return Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(data) }); }
const SB = oku("assets/studyo-blog.css");

const SITE1 = (en) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey TR", base_url: "https://kuzey.com", state: "aktif", lang: en ? "en" : "tr" });
const SITE2 = (en) => ({ id: 2, platform: "webflow", provider: "webflow", label: "Kuzey EN", base_url: "https://kuzey.com/en", state: "aktif", lang: en ? "en" : "tr" });
const SITE3 = (en) => ({ id: 3, platform: "wordpress", provider: "wordpress", label: "Kuzey Destek", base_url: "https://destek.kuzey.com", state: "aktif", lang: en ? "en" : "tr" });
/* liste: GET /app/cms yanıtı (dizi: sıralı); push: sıralı push yanıtları ("ag" | [status, data]); kopya: false → pano hatası */
async function kurY({ en = false, liste, siteler, push = [], kopru = {}, kopya = true, ls, ck = true } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  const ana = ekle(doc, b, "div.bl-sayfa", [["div.bl-ana", ["div.bl-okur", "div.bl-dok"]]]).querySelector(".bl-ana");
  const k = { durum: [], istek: [], onay: [], pano: [], acilan: [] };
  const durum = { id: 5, baslik: "Başlık", meta: "Açıklama", govde: "Metin", kapak: null, ...kopru };
  const S = { T: (tr, e) => (en ? e : tr), el, oturumJeton: () => "t".repeat(43), durum: (m) => k.durum.push(m),
    kopyala: (t, ok, hata) => { if (kopya) { k.pano.push(t); ok(); } else hata(); },
    blogKopru: { hazir: () => true, baslik: () => durum.baslik, meta: () => durum.meta, md: () => "# " + durum.baslik + "\n\n" + durum.govde, govde: () => durum.govde, kapak: () => durum.kapak, taslakId: () => durum.id, isaret: () => 0, yenile: null } };
  const pq = push.slice(), lq = Array.isArray(liste) ? liste.slice() : null;
  const fetch = (u, o) => {
    k.istek.push({ u, o, govde: o.body ? JSON.parse(o.body) : null });
    if (o.method === "GET") {
      const r = lq && lq.length ? lq.shift() : [200, { ok: true, providers: [{ id: "wordpress", name: "WordPress" }, { id: "webflow", name: "Webflow" }], sites: siteler || [SITE1(en), SITE2(en)], posts: [] }];
      if (r === "ag") return Promise.reject(new TypeError("Failed to fetch"));
      return yanit(r[0], r[1]);
    }
    const r = pq.length ? pq.shift() : [200, { ok: true }];
    if (r === "ag") return Promise.reject(new TypeError("Failed to fetch"));
    return yanit(r[0], r[1]);
  };
  const ctx = { Studyo: S, document: doc, fetch, setTimeout, clearTimeout, Promise, Date, JSON, Array, Math, String, Number, Object, RegExp, URL, encodeURIComponent, Uint8Array, crypto: globalThis.crypto };
  ctx.window = ctx; ctx.open = (u) => { k.acilan.push(u); return null; }; ctx.HTMLDialogElement = class { showModal() {} };
  if (ls) ctx.localStorage = ls;
  if (ck) ctx.ck = { onayla(o) { k.onay.push(o.baslik); return Promise.resolve(true); } };
  vm.createContext(ctx); vm.runInContext(Y, ctx); await bekle(5);
  const kart = ana.querySelector("#bl-yayin");
  const $ = (s) => kart.querySelector(s);
  const radyo = (ad, deger) => kart.querySelectorAll("input").find((i) => i.name === "bl-yy-" + ad && i.value === String(deger));
  const sec = (i) => { kart.querySelectorAll("input").filter((x) => x.name === i.name).forEach((x) => { x.checked = false; }); i.checked = true; i.dispatchEvent({ type: "change" }); };
  const sekme = (ad) => $("#bl-yy-kanal-" + ad);
  const gb = () => $("button.bl-yy-gonder");
  const gonder = async () => { gb().click(); await bekle(50); };
  const post = () => k.istek.filter((x) => x.o.method === "POST");
  const yenile = async (o) => { Object.assign(durum, o); S.blogKopru.yenile(); await bekle(5); };
  return { k, kart, $, radyo, sec, sekme, gb, gonder, post, yenile, durum, S, cikti: () => $(".bl-yy-cikti"), ozet: () => $("#bl-yy-ozet").textContent };
}
const etiket = (y) => y.gb().querySelector("span").textContent;
const gorunur = (e) => { for (let x = e; x; x = x.parentNode) if (x.hidden) return false; return true; };

/* ---------- a) kanal sekmeleri ---------- */
test("a1) tek ck-sekmeler satırı: role=tablist + 3 sekme (aria-controls → tabpanel), Web sitesi seçili; ara başlıklar ve giriş paragrafı yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    const sk = y.$(".ck-sekmeler"), l = sk.querySelector(".ck-sekmeler__liste");
    assert.equal(l.getAttribute("role"), "tablist"); assert.equal(l.getAttribute("aria-label"), en ? "Where to?" : "Nereye?");
    const t = l.querySelectorAll("button");
    assert.deepEqual(t.map((x) => x.textContent), en ? ["Website", "LinkedIn", "Instagram visual"] : ["Web sitesi", "LinkedIn", "Instagram görseli"]);
    for (const x of t) {
      assert.equal(x.getAttribute("role"), "tab"); assert.equal(x.className, "ck-sekme"); assert.equal(x.type, "button");
      const p = y.$("#" + x.getAttribute("aria-controls")); assert.ok(p, x.id); assert.equal(p.getAttribute("role"), "tabpanel"); assert.equal(p.getAttribute("aria-labelledby"), x.id);
      assert.equal(p.querySelectorAll(".bl-yy-acik").length, 1, "panelde tek satır açıklama");
    }
    assert.deepEqual(t.map((x) => x.getAttribute("aria-selected")), ["true", "false", "false"]); assert.deepEqual(t.map((x) => x.tabIndex), [0, -1, -1]);
    assert.equal(y.kart.querySelectorAll("fieldset").filter((f) => f.sinifVar("bl-yy-kanal")).length, 0, "kanal fieldset'i yok");
    assert.equal(y.kart.querySelector(".bl-yy-grup"), null); assert.equal(y.kart.querySelector(".bl-yy-giris"), null);
    assert.ok(!/Otomatik|Automatic|Hızlı paylaş|Quick share/.test(y.kart.querySelectorAll("p,legend,span").filter((x) => !x.closest(".bl-yy-cikti")).map((x) => x.textContent).join("|").replace(/Otomatik blog/g, "")), "ara başlık yok");
    assert.deepEqual(y.kart.hepsi().filter((x) => /^H[1-6]$/.test(x.tagName)).map((x) => x.tagName), ["H3"], "tek başlık (h3)");
  }
});

test("a2) sekmeye tıklayınca yalnız onun paneli; düğmeler kanala göre (LinkedIn: gönder + uyarla; Instagram: görsel bağlantısı)", async () => {
  const y = await kurY();
  const pW = y.$("#bl-yy-p-web"), pL = y.$("#bl-yy-p-linkedin"), pI = y.$("#bl-yy-p-instagram");
  assert.deepEqual([pW.hidden, pL.hidden, pI.hidden], [false, true, true]);
  y.sekme("linkedin").click();
  assert.deepEqual([pW.hidden, pL.hidden, pI.hidden], [true, false, true]);
  assert.equal(y.sekme("linkedin").getAttribute("aria-selected"), "true"); assert.equal(y.sekme("web").getAttribute("aria-selected"), "false");
  assert.equal(etiket(y), "Kopyala ve LinkedIn’i aç"); assert.equal(y.$(".bl-yy-uyarla").hidden, false); assert.equal(y.$(".bl-yy-ig").hidden, true);
  y.sekme("instagram").click();
  assert.deepEqual([pW.hidden, pL.hidden, pI.hidden], [true, true, false]);
  assert.equal(y.gb().hidden, true); assert.equal(y.$(".bl-yy-ig").hidden, false); assert.equal(y.$(".bl-yy-uyarla").hidden, true);
  assert.equal(y.$(".bl-yy-ig").href, "/gorsel?konu=" + encodeURIComponent("Başlık"));
  /* kit ok tuşlarıyla seçim: ck-sekme olayı durumu yeniler */
  y.sekme("instagram").setAttribute("aria-selected", "false"); y.sekme("web").setAttribute("aria-selected", "true");
  y.$(".bl-yy-sekmeler").dispatchEvent({ type: "ck-sekme" }); assert.equal(y.gb().hidden, false); assert.equal(etiket(y), "Taslak olarak gönder");
});

test("a3) 503 (not_ready): Web sitesi sekmesi listeden çıkar, LinkedIn seçili; push 503'te nedeni kartta kalır", async () => {
  const y = await kurY({ liste: [[503, { ok: false, error: "not_ready" }]] });
  assert.equal(y.sekme("web"), null); assert.equal(y.$(".ck-sekmeler__liste").querySelectorAll("button").length, 2);
  assert.equal(y.sekme("linkedin").getAttribute("aria-selected"), "true"); assert.equal(y.$("#bl-yy-p-web").hidden, true); assert.equal(etiket(y), "Kopyala ve LinkedIn’i aç");
  const z = await kurY({ push: [[503, { ok: false, error: "not_ready" }]] });
  await z.gonder();
  assert.equal(z.sekme("web"), null); assert.equal(z.cikti().hidden, false); assert.equal(z.cikti().textContent, "Web sitesine gönderim henüz açık değil.");
});

/* ---------- b) özet satırı + Değiştir ---------- */
test("b1) özet satırı: '“Site” sitesine · taslak olarak · şimdi gider'; kip / zaman / site değişince güncellenir (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    assert.equal(y.ozet(), en ? "To “Kuzey TR” · as a draft · goes now" : "“Kuzey TR” sitesine · taslak olarak · şimdi gider");
    y.sec(y.radyo("bicim", "publish")); assert.equal(y.ozet(), en ? "To “Kuzey TR” · as a live post · goes now" : "“Kuzey TR” sitesine · yayınlanmak üzere · şimdi gider");
    y.sec(y.radyo("zaman", "plan"));
    assert.match(y.ozet(), en ? /^To “Kuzey TR” · as a live post · scheduled: .+\d{2}:\d{2} \(Istanbul\)$/ : /^“Kuzey TR” sitesine · yayınlanmak üzere · planlı: .+\d{2}:\d{2} \(İstanbul\)$/); // ykux6: planlı saat "(İstanbul)" ekiyle
    y.sec(y.radyo("site", 2)); assert.ok(y.ozet().includes("“Kuzey EN”"));
    /* Değiştir özet satırına bağlı; gönder düğmesi de özeti okur (yalnız Web sitesinde) */
    assert.equal(y.$("#bl-yy-degistir").getAttribute("aria-describedby"), "bl-yy-ozet");
    assert.equal(y.gb().getAttribute("aria-describedby"), "bl-yy-hata bl-yy-ozet");
    y.sekme("linkedin").click(); assert.equal(y.gb().getAttribute("aria-describedby"), "bl-yy-hata");
  }
});

test("b2) Değiştir (kit ck-acilir): data-ck-acilir değersiz, aria-controls ayar paneli; açılınca Site / Sitede nasıl dursun? / Ne zaman?", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    const dg = y.$("#bl-yy-degistir"), ayar = y.$("#bl-yy-ayar");
    assert.equal(dg.textContent, en ? "Change" : "Değiştir"); assert.equal(dg.className, "btn btn-metin bl-yy-degistir");
    assert.equal(dg.getAttribute("data-ck-acilir"), ""); assert.equal(dg.getAttribute("aria-controls"), "bl-yy-ayar"); assert.equal(dg.parentNode.className, "ck-acilir bl-yy-degis");
    assert.equal(ayar.className, "ck-acilir__panel bl-yy-ayar"); assert.equal(ayar.hidden, true); assert.equal(dg.getAttribute("aria-expanded"), "false");
    dg.click(); assert.equal(ayar.hidden, false); assert.equal(dg.getAttribute("aria-expanded"), "true");
    assert.deepEqual(ayar.querySelectorAll("legend").map((l) => l.textContent), en ? ["Site", "How should it appear on your site?", "When?"] : ["Site", "Sitede nasıl dursun?", "Ne zaman?"]);
    assert.deepEqual(ayar.querySelectorAll("label").map((l) => l.textContent).slice(0, 6), en ? ["Kuzey TR · WordPress", "Kuzey EN · Webflow", "Draft", "Live", "Now", "Schedule"] : ["Kuzey TR · WordPress", "Kuzey EN · Webflow", "Taslak", "Yayında", "Şimdi", "Planla"]);
    dg.click(); assert.equal(ayar.hidden, true);
  }
});

test("b3) seçenek etiketi düğme etiketiyle aynı değil (G4-4): her kip/zaman birleşiminde; düğme metni etiketYaz ile aynen", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    const etiketler = () => y.kart.querySelectorAll("label").map((l) => l.textContent);
    const gor = [];
    for (const [b, z] of [["draft", "simdi"], ["publish", "simdi"], ["draft", "plan"], ["publish", "plan"]]) {
      y.sec(y.radyo("bicim", b)); y.sec(y.radyo("zaman", z)); gor.push(etiket(y));
      assert.ok(!etiketler().includes(etiket(y)), etiket(y));
    }
    assert.deepEqual(gor, en ? ["Send as draft", "Publish on your site", "Schedule draft", "Schedule publishing"] : ["Taslak olarak gönder", "Sitende yayınla", "Taslağı planla", "Yayını planla"]);
  }
  assert.ok(Y.includes("else m=bYayin.checked?T('Sitende yayınla','Publish on your site'):T('Taslak olarak gönder','Send as draft');"), "etiketYaz aynen");
});

test("b4) 2'den çok site: select (adı legend'dan), seçim özet ve push'a gider; 2 ya da daha az: segment radyoları", async () => {
  const y = await kurY({ siteler: [SITE1(), SITE2(), SITE3()] });
  const s = y.$("#bl-yy-site-sec");
  assert.equal(s.hidden, false); assert.equal(s.getAttribute("aria-labelledby"), "bl-yy-site-ad"); assert.equal(y.$("#bl-yy-site-ad").textContent, "Site");
  assert.deepEqual(s.querySelectorAll("option").map((o) => [o.value, o.textContent]), [["1", "Kuzey TR · WordPress"], ["2", "Kuzey EN · Webflow"], ["3", "Kuzey Destek · WordPress"]]);
  assert.equal(y.radyo("site", 1), undefined, "radyo yok"); assert.equal(s.value, "1");
  s.value = "3"; s.dispatchEvent({ type: "change" });
  assert.equal(y.ozet(), "“Kuzey Destek” sitesine · taslak olarak · şimdi gider");
  await y.gonder(); assert.ok(y.post()[0].u.endsWith("/app/cms/3/push"));
  /* site dili farklı: uyarı seçim kutusuna bağlanır */
  const e = await kurY({ siteler: [SITE1(), SITE2(true), SITE3()] });
  const es = e.$("#bl-yy-site-sec"); es.value = "2"; es.dispatchEvent({ type: "change" });
  assert.equal(e.$(".bl-yy-dil").hidden, false); assert.equal(es.getAttribute("aria-describedby"), "bl-yy-dil");
  const z = await kurY();
  assert.equal(z.$("#bl-yy-site-sec").hidden, true); assert.equal(z.radyo("site", 1).checked, true); assert.equal(z.radyo("site", 2).checked, false);
});

test("b5) hata ya da site yokken özet, Değiştir (kip ve zaman alanları) ve kapak notu (byux15: ara ipucunun yerinde) gizli; açık panel kapanır", async () => {
  for (const liste of [[[500, { ok: false, error: "server" }]], [[200, { ok: true, providers: [], sites: [], posts: [] }]], [[200, { ok: true, providers: [], sites: [], posts: [], limits: { plan_required: "pro" } }]]]) {
    const y = await kurY({ liste });
    assert.equal(y.$(".bl-yy-ozet").hidden, true); assert.equal(gorunur(y.$(".bl-yy-bicim")), false); assert.equal(gorunur(y.$(".bl-yy-zaman")), false);
    assert.equal(y.$(".bl-yy-kapak").hidden, true); assert.equal(y.gb().getAttribute("aria-disabled"), "true");
  }
  const y = await kurY({ liste: [[200, { ok: true, providers: [], sites: [SITE1()], posts: [] }], [500, { ok: false, error: "server" }]] });
  y.$("#bl-yy-degistir").click(); assert.equal(y.$("#bl-yy-ayar").hidden, false);
  /* push site_state → liste yeniden okunur; hata gelince panel kapanır */
  y.k.istek.length = 0; const pq = [[409, { ok: false, error: "site_state" }]];
  const z = await kurY({ push: pq, liste: [[200, { ok: true, providers: [], sites: [SITE1()], posts: [] }], [500, { ok: false, error: "server" }]] });
  z.$("#bl-yy-degistir").click(); await z.gonder();
  z.S.blogKopru.yenile(); await bekle(5);
  assert.equal(z.$("#bl-yy-degistir").getAttribute("aria-expanded"), "true", "liste yeniden okunmadıkça açık kalır");
});

test("b6) ara ipucu (A6-6) byux15'te kalktı (meta siteye gidiyor); kapak varsa yalnız kapak notu (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    assert.equal(y.$(".bl-yy-ara"), null, "ara ipucu yok");
    assert.equal(y.$(".bl-yy-kapak").hidden, true, "kapaksız yazıda not gizli");
    await y.yenile({ kapak: { url: "https://images.pexels.com/photos/1/a.jpeg", credit: "Ayşe" } });
    assert.equal(y.$(".bl-yy-kapak").hidden, false);
    assert.equal(y.$(".bl-yy-kapak").textContent, en ? "The cover image and photographer credit are sent too." : "Kapak görseli ve fotoğrafçı adı da gönderilir.");
  }
});

/* ---------- c) hata sözleşmesi ---------- */
const durumOku = (kap) => { const v = kap.querySelector(".ck-durum"); return v && { sinif: v.className, cocuk: v.cocuk.map((c) => c.className), baslik: v.querySelector(".ck-durum__baslik").textContent, metin: v.querySelector(".ck-durum__metin").textContent, kod: v.querySelector(".ck-durum__kod").textContent, eylem: (v.querySelector(".ck-durum__eylem") || { cocuk: [] }).cocuk.map((x) => x.textContent) }; };
test("c1) liste hatası: ck-durum 'Site listesi alınamadı' + neden + ayrı Kod: satırı + tek 'Yeniden dene' (yeniden okur); kod metinde yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, liste: [[500, { ok: false, error: "server" }]] });
    const d = durumOku(y.$(".bl-yy-liste-hata"));
    assert.deepEqual(d, { sinif: "ck-durum ck-durum--hata bl-yy-durum", cocuk: ["ck-durum__baslik", "ck-durum__metin", "ck-durum__kod", "ck-durum__eylem"],
      baslik: en ? "Couldn’t load your sites" : "Site listesi alınamadı", metin: en ? "Something went wrong. Try again in a moment." : "Bir sorun oldu. Biraz sonra yeniden dene.",
      kod: en ? "Code: server · 500" : "Kod: server · 500", eylem: [en ? "Try again" : "Yeniden dene"] });
    assert.equal(y.$(".bl-yy-liste-hata").className, "not not-hata bl-yy-liste-hata"); assert.equal(y.$(".bl-yy-liste-hata").getAttribute("role"), null);
    assert.equal(y.$(".bl-yy-site-not").hidden, true, "aynı şey iki yerde yazılmaz");
    const n = y.k.istek.length; y.$(".bl-yy-liste-hata button").click(); await bekle(10);
    assert.equal(y.k.istek.length, n + 1); assert.equal(y.$(".bl-yy-liste-hata").hidden, true); assert.equal(y.$(".bl-yy-ozet").hidden, false);
  }
  const a = await kurY({ liste: ["ag"] }); assert.equal(durumOku(a.$(".bl-yy-liste-hata")).kod, "Kod: network");
  /* plan / oturum hata değil: yol notu */
  const p = await kurY({ liste: [[403, { ok: false, error: "plan_required" }]] });
  assert.equal(p.$(".bl-yy-liste-hata").hidden, true); assert.equal(p.$(".bl-yy-site-not").textContent, "Web sitesine gönderim Pro planda. Planını yükselttikten sonra yeniden dene. Pro’ya geç");
});

test("c2) push hatası: 'Gönderilemedi' + neden + Kod + tek eylem; sunucu/ağda 'Tekrar gönder' aynı rid ile; yol kodunda yalnız bağlantı; günlük sınırda eylem yok", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, push: [[500, { ok: false, error: "server" }], [200, { ok: true }]] });
    await y.gonder();
    let d = durumOku(y.cikti());
    assert.deepEqual(d, { sinif: "ck-durum ck-durum--hata bl-yy-durum", cocuk: ["ck-durum__baslik", "ck-durum__metin", "ck-durum__kod", "ck-durum__eylem"],
      baslik: en ? "Couldn’t send" : "Gönderilemedi", metin: en ? "Something went wrong. Try again in a moment." : "Bir sorun oldu. Biraz sonra yeniden dene.",
      kod: en ? "Code: server · 500" : "Kod: server · 500", eylem: [en ? "Send again" : "Tekrar gönder"] });
    assert.equal(y.cikti().className, "not bl-yy-cikti not-hata"); assert.ok(!/\((Kod|Code):/.test(y.cikti().textContent));
    y.cikti().querySelector(".ck-durum__eylem button").click(); await bekle(10);
    assert.equal(y.post().length, 2); assert.equal(y.post()[1].govde.rid, y.post()[0].govde.rid, "aynı rid");
    assert.equal(y.cikti().className, "not bl-yy-cikti not-ok");
  }
  const s = await kurY({ push: [[409, { ok: false, error: "site_state" }]] }); await s.gonder();
  let d = durumOku(s.cikti()); assert.equal(d.kod, "Kod: site_state"); assert.deepEqual(d.eylem, ["Otomatik blog’u aç"]);
  assert.equal(s.cikti().querySelector(".ck-durum__eylem a").href, "/blog-otomatik");
  const g = await kurY({ push: [[429, { ok: false, error: "daily_limit", reset_at: new Date(Date.now() + 36e5).toISOString() }]] }); await g.gonder();
  d = durumOku(g.cikti()); assert.equal(d.eylem.length, 0); assert.equal(d.kod, "Kod: daily_limit"); assert.match(d.metin, /^Günlük gönderim sınırı doldu\. .+ sonrası yeniden dene\.$/);
  const n = await kurY({ push: ["ag"] }); await n.gonder(); d = durumOku(n.cikti()); assert.equal(d.kod, "Kod: network"); assert.deepEqual(d.eylem, ["Tekrar gönder"]);
  assert.equal(d.metin, "Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.");
  const p = await kurY({ push: [[403, { ok: false, error: "plan_required" }]] }); await p.gonder(); d = durumOku(p.cikti()); assert.deepEqual(d.eylem, ["Pro’ya geç"]); assert.equal(d.kod, "Kod: plan_required");
  const b = await kurY({ push: [[400, { ok: false, error: "bad_input", field: "title" }]] }); await b.gonder(); d = durumOku(b.cikti()); assert.deepEqual(d.eylem, []); assert.equal(d.kod, "Kod: title");
});

test("c3) kaynak: kod metne gömülmez (ckHata.metin / metinKod çağrısı yok); kod tek yerde (kodYaz → ck-durum__kod)", () => {
  const s = yorumsuz(Y);
  assert.ok(!/ckHata|metinKod|H\.metin\(/.test(s));
  assert.ok(s.includes("function hataMetni(kod){return HATA[kod]||T('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again in a moment.')}"));
  assert.ok(s.includes("function kodYaz(kod,durum){return kod+(!HATA[kod]&&durum>0?' · '+durum:'')}"));
  assert.ok(!/<h[1-6]/.test(s) && (s.match(/el\('h[1-6]'/g) || []).length === 1, "kartta tek başlık (h3); hata başlığı p");
});

/* ---------- d) LinkedIn ---------- */
test("d1) önizleme: kopyalanacak metin salt okunur (başlık + boş satır + açıklama); başlık / açıklama değişince güncellenir", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en }); y.sekme("linkedin").click();
    const on = y.$(".bl-yy-li-on");
    assert.equal(on.getAttribute("role"), "group"); assert.equal(on.getAttribute("aria-labelledby"), "bl-yy-li-on-ad");
    assert.equal(y.$("#bl-yy-li-on-ad").textContent, en ? "Text to copy" : "Kopyalanacak metin");
    assert.equal(y.$("#bl-yy-li-metin").textContent, "Başlık\n\nAçıklama"); assert.equal(y.$("#bl-yy-li-metin").tagName, "P", "girdi değil");
    await y.yenile({ meta: "Yeni açıklama" }); assert.equal(y.$("#bl-yy-li-metin").textContent, "Başlık\n\nYeni açıklama");
  }
});

test("d2) gönderimden sonra tek kutu: 'Metin kopyalandı' + [Tekrar kopyala] [LinkedIn'i aç ↗] aynı sırada; adım listesi, kutu başlığı ve cikti tekrarı yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en }); y.sekme("linkedin").click(); await y.gonder();
    const hz = y.$(".bl-yy-hizli");
    assert.equal(hz.hidden, false); assert.equal(hz.className, "bl-yy-hizli"); assert.equal(hz.getAttribute("aria-labelledby"), "bl-yy-hz-durum");
    assert.equal(y.$("#bl-yy-hz-durum").getAttribute("role"), "status"); assert.equal(y.$("#bl-yy-hz-durum").textContent, en ? "Text copied" : "Metin kopyalandı");
    const sira = hz.querySelector(".bl-yy-hz-sira"); assert.equal(sira.cocuk.length, 2, "iki düğme aynı satır kapsayıcısında");
    assert.equal(sira.cocuk[0].querySelector("span").textContent, en ? "Copy again" : "Tekrar kopyala");
    assert.equal(sira.cocuk[1].tagName, "A"); assert.equal(sira.cocuk[1].href, "https://www.linkedin.com/feed/?shareActive=true"); assert.equal(sira.cocuk[1].target, "_blank");
    assert.ok(sira.cocuk[1].textContent.startsWith(en ? "Open LinkedIn" : "LinkedIn’i aç"));
    assert.equal(hz.hepsi().filter((x) => /^(H[1-6]|OL|UL|LI)$/.test(x.tagName)).length, 0); assert.equal(y.$(".bl-yy-hz-adim"), null);
    assert.equal(y.cikti().textContent, ""); assert.equal(y.cikti().hidden, true, "sonuç alanı Web sitesinin");
    assert.equal(y.gb().hidden, true, "gönder düğmesi kutuya yer bırakır"); assert.deepEqual(y.k.pano, ["Başlık\n\nAçıklama"]); assert.equal(y.k.acilan.length, 1);
    assert.equal(y.k.durum.length, 0);
    sira.cocuk[0].click(); await bekle(40); assert.equal(y.k.pano.length, 2); assert.equal(sira.cocuk[0].querySelector("span").textContent, en ? "Copied" : "Kopyalandı");
    sira.cocuk[1].click(); assert.equal(y.k.pano.length, 3, "LinkedIn'i aç da kopyalar");
    await y.yenile({ meta: "Başka" }); assert.equal(hz.hidden, true); assert.equal(y.gb().hidden, false, "bayat kutu kalkınca düğme döner");
  }
});

test("d3) kopyalama başarısız: kutu uyarı tonunda, önizleme odak alır ve metin seçili; durum bunu söyler (inceleme 6)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, kopya: false }); y.sekme("linkedin").click(); await y.gonder();
    assert.equal(y.$("#bl-yy-hz-durum").textContent, en ? "The text couldn’t be copied; it’s selected above, copy it from there." : "Metin kopyalanamadı; yukarıdaki metin seçili, oradan kopyala.");
    assert.equal(y.kart.doc.activeElement, y.$("#bl-yy-li-metin"), "odak önizlemede"); assert.equal(y.$("#bl-yy-li-metin").tabIndex, -1);
  }
  const y = await kurY({ kopya: false }); y.sekme("linkedin").click(); await y.gonder();
  assert.equal(y.$(".bl-yy-hizli").className, "bl-yy-hizli bl-yy-hizli--uyari");
  assert.equal(y.$(".bl-yy-hz-ik svg path").getAttribute("d"), "M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z");
});

test("d4) 'LinkedIn gönderisine uyarla': /?konu=<başlık — meta> (EN /en/), yeni sekme, ≤ 300 karakter; istek yok (üretim başlamaz, hak düşmez)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en }); const n = y.k.istek.length; y.sekme("linkedin").click();
    const a = y.$(".bl-yy-uyarla");
    assert.equal(a.className, "btn btn-metin bl-yy-uyarla"); assert.equal(a.target, "_blank"); assert.equal(a.rel, "noopener");
    assert.ok(a.textContent.startsWith(en ? "Adapt into a LinkedIn post" : "LinkedIn gönderisine uyarla"));
    assert.equal(a.href, (en ? "/en/" : "/") + "?konu=" + encodeURIComponent("Başlık — Açıklama"));
    const uzun = "Ç".repeat(120), m = "ğ".repeat(250);
    await y.yenile({ baslik: uzun, meta: m });
    const k = decodeURIComponent(a.href.split("?konu=")[1]);
    assert.equal(Array.from(k).length, 300); assert.ok(k.startsWith(uzun + " — ")); assert.ok(k.endsWith("…"));
    assert.equal(y.k.istek.length, n, "yalnız bağlantı");
    await y.yenile({ baslik: "Başlık", meta: "" }); assert.equal(a.href, (en ? "/en/" : "/") + "?konu=" + encodeURIComponent("Başlık"));
  }
  assert.ok(!/\/gen\//.test(yorumsuz(Y)), "üretim ucu çağrısı yok");
});

/* ---------- e) önceki fazlar ---------- */
test("e1) byux8 sonraki iş: boş başlıkta 'SEO kontrolündeki Başlık alanı' (TR + EN); eski ad yok", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en }); await y.yenile({ baslik: "   " }); await y.gonder();
    assert.equal(y.$(".bl-yy-hata").textContent, en ? "The title is empty; add one in the Title field of the SEO check." : "Başlık boş; SEO kontrolündeki Başlık alanına yaz.");
    assert.equal(y.post().length, 0);
  }
  assert.ok(!Y.includes("Google önizlemesindeki Başlık") && !Y.includes("Title field of the Google preview"));
});

test("e2) byux4 'Gönderildi' kalıcılığı + byux7 'önceki sürüm gönderildi' notu sekmelerle bozulmaz", async () => {
  const ls = depoYap(), y = await kurY({ ls });
  await y.gonder(); assert.equal(etiket(y), "Gönderildi");
  y.sekme("linkedin").click(); y.sekme("web").click(); assert.equal(etiket(y), "Gönderildi"); assert.equal(y.gb().getAttribute("aria-disabled"), "true");
  const z = await kurY({ ls }); assert.equal(etiket(z), "Gönderildi"); assert.ok(z.cikti().textContent.startsWith("Bu yazı “Kuzey TR” sitesine taslak olarak gönderildi: "));
  await y.yenile({ govde: "Düzenlenmiş metin" });
  assert.equal(etiket(y), "Taslak olarak gönder"); assert.ok(y.cikti().querySelector(".bl-yy-cikti-fark"), "fark notu");
});

/* ---------- f) kaynak + CSS + ?v ---------- */
/* sütun 0'daki kural (forced-colors / @container içindeki eş seçiciler girintili) */
const kural = (css, sec) => { const i = css.indexOf("\n" + sec + "{"); if (i < 0) return null; return css.slice(i + sec.length + 2, css.indexOf("}", i)); };
test("f1) CSS: yayın bölgesi .bl-sayfa .bl-yayin altında; Değiştir paneli akışta (kit açılır kutusu çizilmez); ≥ 560 kartta yan yana; LinkedIn kutusu 390'da tek satır", () => {
  assert.equal(kural(SB, ".bl-sayfa .bl-yayin{container"), null);
  assert.ok(SB.includes(".bl-sayfa .bl-yayin{container:bl-yy/inline-size}"));
  const ayar = kural(SB, ".bl-sayfa .bl-yayin .bl-yy-ayar");
  for (const p of ["position:static", "flex:1 1 100%", "max-width:none", "border:0", "background:none", "box-shadow:none", "animation:none"]) assert.ok(ayar.includes(p), p);
  assert.ok(SB.includes("@container bl-yy (min-width:560px){\n  .bl-sayfa .bl-yayin .bl-yy-ayar{grid-template-columns:repeat(2,minmax(0,1fr))}\n  .bl-sayfa .bl-yayin .bl-yy-ayar>.bl-yy-site{grid-column:1/-1}\n}"));
  assert.equal(kural(SB, ".bl-sayfa .bl-yayin .bl-yy-degis"), "display:contents");
  assert.ok(kural(SB, ".bl-sayfa .bl-yayin .bl-yy-sekmeler .ck-sekme").includes("min-height:var(--dokunma)"));
  const dar = SB.slice(SB.indexOf("@media (max-width:768px){\n  .bl-sayfa .bl-yayin{padding:var(--s3b)}"));
  assert.ok(dar.includes(".bl-sayfa .bl-yayin .bl-yy-hz-sira>.btn{flex:1 1 0;min-width:0;padding-inline:var(--s2)}"));
  assert.ok(!dar.slice(0, 400).includes("flex:1 1 100%}\n  .bl-sayfa .bl-yayin .bl-yy-hz-bag"), "eski alt alta kuralı kalktı");
  for (const s of [".bl-yy-grup", ".bl-yy-hz-adim", ".bl-yy-hz-baslik", ".bl-yy-hz-bag"]) assert.ok(!SB.includes(s), s + " kuralı kalktı");
  /* byux9 kuralları yalnız .bl-sayfa .bl-yayin altında; .bo-* bölgesine dokunulmadı */
  const yeni = SB.slice(SB.indexOf("/* byux9 (A6-3/G4-3)"), SB.indexOf("@media (max-width:768px){\n  .bl-sayfa .bl-yayin{padding"));
  for (const r of yeni.split("\n").filter((x) => /^\s*\./.test(x))) assert.ok(/^\s*\.bl-sayfa \.bl-yayin/.test(r), r);
  assert.ok(!/\.bo-/.test(yeni));
  /* forced-colors: kutular kenarla */
  assert.ok(SB.includes("  .bl-sayfa .bl-yayin :is(.bl-yy-ozet,.bl-yy-li-on,.bl-yy-hizli){border:1px solid CanvasText}"));
});

test("f2) ?v: studyo-blog-yayin.js f15 (byux15; TR + EN), studyo-blog.css f49 (Blog + Otomatik blog TR + EN); eski sürüm hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let yy = 0, sb = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog-yayin\.js\?v=f([1-9]|1[0-7])"/, p); assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|3[0-6])"/, p);
    yy += (h.match(/\/assets\/studyo-blog-yayin\.js\?v=f23"/g) || []).length; sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.equal(yy, 2); assert.equal(sb, 4);
  for (const p of ["blog.html", "en/blog.html"]) assert.ok(oku(p).includes('<script src="/assets/studyo-blog-yayin.js?v=f23" defer></script>'), p);
  for (const p of ["blog.html", "en/blog.html", "blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f58">'), p);
});

test("f3) kaynak: innerHTML / satır içi stil / confirm yok; hak, plan ve kayıt metinleri bayt bayt; push gövdesi alanları aynı", () => {
  const s = yorumsuz(Y);
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)|confirm\(|alert\(/.test(s));
  assert.ok(Y.includes("plan_required:T('Web sitesine gönderim Pro planda. Planını yükselttikten sonra yeniden dene.','Sending to your website is on the Pro plan. Upgrade your plan, then try again.')"));
  assert.ok(Y.includes("var KAYIT='studyo-blog-gonderim',KAYIT_MAX=20,KAYIT_OMUR=30*86400000"));
  assert.ok(Y.includes("var govde={title:baslik,markdown:md,mode:mode},kp=ic.kp;"));
  assert.ok(Y.includes("if(kp&&kp.url){govde.cover_url=kp.url;govde.cover_credit=((siteEN(si.s)?'Photo: ':'Fotoğraf: ')+(kp.credit||'Pexels')+' / Pexels').slice(0,200)}"));
  /* kit bağlama: kit varsa ck.baslat(kart), yoksa yalın aç/kapa */
  assert.ok(s.includes("if(KIT){try{window.ck.baslat(kart)}catch(_k){KIT=false}}"));
});

/* ---------- g) byux9 inceleme ---------- */
test("g1) inceleme 1: Değiştir kapalıyken gün / saat hatası (istemci ve sunucu field=at): panel açılır, odak #bl-yy-tarih, alan hatayı okur; düzeltince temizlenir", async () => {
  for (const sunucu of [false, true]) {
    const y = await kurY({ push: sunucu ? [[400, { ok: false, error: "bad_input", field: "at" }]] : [] });
    y.sec(y.radyo("zaman", "plan"));
    const ti = y.$("#bl-yy-tarih"), dg = y.$("#bl-yy-degistir");
    if (!sunucu) ti.value = "2020-01-01T10:00";
    assert.equal(dg.getAttribute("aria-expanded"), "false"); assert.equal(y.$("#bl-yy-ayar").hidden, true);
    await y.gonder();
    assert.equal(y.post().length, sunucu ? 1 : 0);
    assert.equal(y.$(".bl-yy-hata").textContent, "Gün ve saat geçmiş ya da 30 günden uzak. Yeni bir gün ve saat seç.");
    assert.equal(dg.getAttribute("aria-expanded"), "true"); assert.equal(y.$("#bl-yy-ayar").hidden, false); assert.equal(gorunur(ti), true);
    assert.equal(y.kart.doc.activeElement, ti, "odak alanda");
    // ykux6: cihaz İstanbul dışındaysa fark satırı da okunur (bl-yy-tarih-fark); İstanbul'da eskisi gibi
    const ip = () => (y.$("#bl-yy-tarih-fark").hidden ? "bl-yy-tarih-ip" : "bl-yy-tarih-ip bl-yy-tarih-fark");
    assert.equal(ti.getAttribute("aria-invalid"), "true"); assert.equal(ti.getAttribute("aria-describedby"), ip() + " bl-yy-hata");
    ti.value = "2099-01-01T10:00"; ti.dispatchEvent({ type: "input" });
    assert.equal(ti.getAttribute("aria-invalid"), null); assert.equal(ti.getAttribute("aria-describedby"), ip());
  }
});

test("g2) inceleme 2: liste 'Yeniden dene' ile odak yükleniyor satırına; yine hata → yeni Yeniden dene (başlık + nedeni okur); hazır → Değiştir", async () => {
  const y = await kurY({ liste: [[500, { ok: false, error: "server" }], [500, { ok: false, error: "server" }]] });
  const doc = y.kart.doc;
  let b = y.$(".bl-yy-liste-hata button");
  assert.match(b.getAttribute("aria-describedby"), /^bl-yy-d\d+-b bl-yy-d\d+-m$/);
  for (const id of b.getAttribute("aria-describedby").split(" ")) assert.ok(y.$("#" + id), id);
  b.click(); assert.equal(doc.activeElement, y.$(".bl-yy-yukleniyor"), "yüklenirken"); assert.equal(y.$(".bl-yy-yukleniyor").tabIndex, -1);
  await bekle(10);
  b = y.$(".bl-yy-liste-hata button"); assert.equal(doc.activeElement, b, "ikinci hata: yeni Yeniden dene");
  b.click(); await bekle(10);
  assert.equal(y.$(".bl-yy-ozet").hidden, false); assert.equal(doc.activeElement, y.$("#bl-yy-degistir"), "hazır: Değiştir");
  /* açılıştaki ilk okuma odak taşımaz */
  const z = await kurY({ liste: [[500, { ok: false, error: "server" }]] }); assert.equal(z.kart.doc.activeElement, null);
});

test("g3) inceleme 4: ck-durum eylemi bağlantı olsa da düğme görünümünde (Otomatik blog’u aç / Pro’ya geç), href aynı", async () => {
  for (const [st, kod, ad, href] of [[409, "site_state", "Otomatik blog’u aç", "/blog-otomatik"], [403, "plan_required", "Pro’ya geç", "/fiyatlar#pl-pro"]]) {
    const y = await kurY({ push: [[st, { ok: false, error: kod }]] }); await y.gonder();
    const a = y.cikti().querySelector(".ck-durum__eylem a");
    assert.equal(a.className, "btn btn-cizgi btn-kucuk bl-yy-tekrar"); assert.equal(a.textContent, ad); assert.equal(a.href, href);
  }
  assert.ok(SB.includes(".bl-sayfa .bl-yayin a.bl-yy-tekrar{text-decoration:none}"));
});

test("g4) inceleme 5: push 401: tek duyuru (ck-durum'da tek 'Giriş yap'), site notu yazılmaz; yeni taslakta sonuç alanı boşalınca not döner", async () => {
  const y = await kurY({ push: [[401, { ok: false, error: "auth" }]] }); await y.gonder();
  assert.equal(y.$(".bl-yy-site-not").hidden, true);
  assert.equal(y.kart.querySelectorAll("a").filter((a) => a.textContent === "Giriş yap" && gorunur(a)).length, 1);
  assert.equal(durumOku(y.cikti()).kod, "Kod: auth"); assert.deepEqual(durumOku(y.cikti()).eylem, ["Giriş yap"]);
  await y.yenile({ id: 6 });
  assert.equal(y.cikti().textContent, ""); assert.equal(y.$(".bl-yy-site-not").hidden, false);
  assert.equal(y.$(".bl-yy-site-not").textContent, "Web sitene göndermek için giriş yap. Giriş yap");
});

test("g5) inceleme 7: gönderildikten sonra özet '· gönderildi' (planlıda planlı saat kalır); yayın kipi 'yayınlanmak üzere' (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, ls: depoYap() });
    await y.gonder();
    assert.equal(y.ozet(), en ? "To “Kuzey TR” · as a draft · sent" : "“Kuzey TR” sitesine · taslak olarak · gönderildi");
    y.sec(y.radyo("bicim", "publish")); assert.equal(y.ozet(), en ? "To “Kuzey TR” · as a live post · goes now" : "“Kuzey TR” sitesine · yayınlanmak üzere · şimdi gider");
    y.sec(y.radyo("bicim", "draft")); y.sec(y.radyo("zaman", "plan")); await y.gonder();
    assert.match(y.ozet(), en ? /^To “Kuzey TR” · as a draft · scheduled: .+\d{2}:\d{2} \(Istanbul\)$/ : /^“Kuzey TR” sitesine · taslak olarak · planlı: .+\d{2}:\d{2} \(İstanbul\)$/); // ykux6
  }
});

test("g6) inceleme 8: tek sitede seçim yerine düz metin (segment gizli, seçim yine o site); 2 sitede segment", async () => {
  const y = await kurY({ siteler: [SITE1()] });
  assert.equal(y.$(".bl-yy-site-tek").hidden, false); assert.equal(y.$(".bl-yy-site-tek").textContent, "Kuzey TR · WordPress");
  assert.equal(y.$(".bl-yy-site .cip-sira").hidden, true); assert.equal(y.radyo("site", 1).checked, true);
  await y.gonder(); assert.ok(y.post()[0].u.endsWith("/app/cms/1/push"));
  const z = await kurY();
  assert.equal(z.$(".bl-yy-site-tek").hidden, true); assert.equal(z.$(".bl-yy-site .cip-sira").hidden, false);
});

test("g7) inceleme 9: Değiştir'de ok simgesi; açıkken döner (CSS), hareket azaltmada geçiş yok", async () => {
  const y = await kurY();
  const svg = y.$("#bl-yy-degistir svg"); assert.ok(svg); assert.equal(svg.getAttribute("aria-hidden"), "true");
  assert.equal(svg.querySelector("path").getAttribute("d"), "M6 9l6 6 6-6");
  assert.ok(SB.includes('.bl-sayfa .bl-yayin .bl-yy-degistir[aria-expanded="true"]>.ikon{transform:rotate(180deg)}'));
  const hm = SB.slice(SB.indexOf("@media (prefers-reduced-motion:no-preference){"));
  assert.ok(hm.slice(0, 300).includes(".bl-sayfa .bl-yayin .bl-yy-degistir>.ikon{transition:transform var(--sure-hizli) ease}"));
});
