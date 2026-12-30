// node --test src/studyo-byux4.test.mjs — 27.12 Blog yazısı byux4 (byux YOL §1 byux4): gönderim durumu ve yeniden gönderim. Yalnız istemci (studyo-blog-yayin.js).
// a) Başarıdan sonra düğme pasif "Gönderildi" / "Planlandı" (onay simgesi); ikinci tık istek atmaz ve "zaten gönderildi" çağrısı yok.
// b) Yerel gönderim kaydı (localStorage "studyo-blog-gonderim", taslakId|başlık özeti + site; en çok 20 kayıt, 30 gün): sayfa yenilenince ve Geçmiş'ten aynı
//    taslak açılınca site / kip / saat kayıttan seçilir, düğme pasif, sonuç alanında ne zaman nereye gittiği + "Otomatik blog'da izle".
// c) Kip, saat ya da içerik değişince düğme açılır, tıklamada tek ck.onayla ("Yazı yeniden gönderilsin mi?"; yayında yayın cümleleri aynı pencerede);
//    Vazgeç'te POST 0, onayda yeni rid ile 1 POST. Başka siteye ilk gönderim sormaz.
// d) Ağ hatasından sonra aynı rid (deterministik rid yok); kayıt yalnız başarıda; depo yok / bozuk / yazılamaz / taslak no yok durumları.
// e) byux3 sonraki işler: onaylı yayından sonra işaret notu; site seçeneğinde etiket yoksa okunur alan adı (punycode değil).
// g) İnceleme düzeltmeleri: saat girdisi durumu yeniler; Pexels boyut sorgusu özete girmez (görselli yenileme); saati geçmiş plan "Şimdi";
//    geri kurulan cümle duyurulmaz (aria-live off); onaylanmış yeniden deneme bir daha sormaz; site değişince sonuç alanı o sitenin kaydı.
// f) Kaynak + ?v: studyo-blog-yayin.js f10 (TR + EN), eski yok; innerHTML / satır içi stil / confirm yok; hak metni bayt bayt.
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
const SITE1 = (en) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey TR", base_url: "https://kuzey.com", state: "aktif", lang: en ? "en" : "tr" });
const SITE2 = (en) => ({ id: 2, platform: "webflow", provider: "webflow", label: "Kuzey EN", base_url: "https://kuzey.com/en", state: "aktif", lang: en ? "en" : "tr" });
/* o.ls: paylaşılan sahte localStorage (yenileme = aynı depoyla yeni kurulum); o.push: sıralı push yanıtları ("ag" | [status, data]) */
async function kurY({ en = false, isaret = 0, cevap = true, ls, siteler, push = [], kopru = {}, ck = true } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  const ana = ekle(doc, b, "div.bl-sayfa", [["div.bl-ana", ["div.bl-okur", "div.bl-dok"]]]).querySelector(".bl-ana");
  const k = { durum: [], istek: [], onay: [], cevaplar: Array.isArray(cevap) ? cevap.slice() : null };
  const durum = { id: 5, baslik: "Başlık", govde: "Metin", kapak: null, ...kopru };
  const S = { T: (tr, e) => (en ? e : tr), el, oturumJeton: () => "t".repeat(43), durum: (m) => k.durum.push(m), kopyala: (t, ok) => ok(),
    blogKopru: { hazir: () => true, baslik: () => durum.baslik, meta: () => "Açıklama", md: () => "# " + durum.baslik + "\n\n" + durum.govde, govde: () => durum.govde, kapak: () => durum.kapak, taslakId: () => durum.id, isaret: () => isaret, yenile: null } };
  const pq = push.slice();
  const fetch = (u, o) => {
    k.istek.push({ u, o, govde: o.body ? JSON.parse(o.body) : null });
    if (o.method === "GET") return yanit(200, { ok: true, providers: [{ id: "wordpress", name: "WordPress" }, { id: "webflow", name: "Webflow" }], sites: siteler || [SITE1(en), SITE2(en)], posts: [] });
    const r = pq.length ? pq.shift() : [200, { ok: true }];
    if (r === "ag") return Promise.reject(new TypeError("Failed to fetch"));
    return yanit(r[0], r[1]);
  };
  const ctx = { Studyo: S, document: doc, fetch, setTimeout, clearTimeout, Promise, Date, JSON, Array, Math, String, Number, Object, RegExp, URL, encodeURIComponent, Uint8Array, crypto: globalThis.crypto };
  ctx.window = ctx; ctx.open = () => null; ctx.HTMLDialogElement = class { showModal() {} };
  if (ls) ctx.localStorage = ls;
  if (ck) ctx.ck = { onayla(o) { k.onay.push(JSON.parse(JSON.stringify(o))); const c = k.cevaplar ? k.cevaplar.shift() : cevap; return Promise.resolve(!!c); } };
  vm.createContext(ctx); vm.runInContext(Y, ctx); await bekle(5);
  const kart = ana.querySelector("#bl-yayin");
  const radyo = (ad, deger) => kart.querySelectorAll("input").find((i) => i.name === "bl-yy-" + ad && i.value === String(deger));
  const sec = (i) => { kart.querySelectorAll("input").filter((x) => x.name === i.name).forEach((x) => { x.checked = false; }); i.checked = true; i.dispatchEvent({ type: "change" }); };
  const gb = () => kart.querySelector("button.bl-yy-gonder");
  const gonder = async () => { gb().click(); await bekle(5); };
  const post = () => k.istek.filter((x) => x.o.method === "POST");
  const tarih = kart.querySelector("#bl-yy-tarih");
  const yenile = async (o) => { Object.assign(durum, o); S.blogKopru.yenile(); await bekle(5); };
  return { k, kart, radyo, sec, gb, gonder, post, tarih, yenile, durum, cikti: () => kart.querySelector(".bl-yy-cikti"), hata: () => kart.querySelector(".bl-yy-hata") };
}
const etiket = (y) => y.gb().querySelector("span").textContent;
const ikonAd = (y) => y.gb().querySelector("svg").getAttribute("data-ik");
const kayitlar = (ls) => JSON.parse(ls.getItem(KAYIT) || "[]");
const izle = (y) => y.cikti().querySelector("a.bl-yy-bag");
/* istemcideki basit() ile aynı: kayıt anahtarı taslakId|başlık özeti */
const basit = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
const K5 = "5|" + basit("Başlık");

/* ---------- a) Gönderildi durumu ---------- */
test("a1) başarıdan sonra düğme pasif 'Gönderildi' + onay simgesi; ikinci tık istek atmaz, 'zaten gönderildi' çağrısı yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls });
    assert.equal(etiket(y), en ? "Send as draft" : "Taslak olarak gönder"); assert.equal(ikonAd(y), "gonder"); assert.equal(y.gb().getAttribute("aria-disabled"), null);
    await y.gonder();
    assert.equal(y.post().length, 1);
    assert.equal(etiket(y), en ? "Sent" : "Gönderildi"); assert.equal(ikonAd(y), "tamam"); assert.equal(y.gb().getAttribute("aria-disabled"), "true");
    assert.equal(y.gb().querySelectorAll("svg").length, 1, "tek simge");
    assert.equal(y.cikti().className, "not bl-yy-cikti not-ok");
    assert.equal(izle(y).textContent, en ? "Track it in Blog autopilot" : "Otomatik blog’da izle"); assert.equal(izle(y).getAttribute("href") ?? izle(y).href, en ? "/en/blog-autopilot" : "/blog-otomatik");
    await y.gonder(); await y.gonder();
    assert.equal(y.post().length, 1, "pasif düğme istek atmaz"); assert.equal(y.hata().hidden, true); assert.equal(y.k.onay.length, 0); assert.deepEqual(y.k.durum, []);
  }
});

test("a2) planlı gönderimden sonra 'Planlandı'; saat değişince düğme açılır ve eylem adı döner", async () => {
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls });
    y.sec(y.radyo("zaman", "plan")); const t0 = y.tarih.value; await y.gonder();
    assert.equal(y.post().length, 1); assert.ok(y.post()[0].govde.at);
    assert.equal(etiket(y), en ? "Scheduled" : "Planlandı"); assert.equal(y.gb().getAttribute("aria-disabled"), "true");
    const g = kayitlar(ls)[0]; assert.equal(g.mode, "draft"); assert.ok(g.at); assert.equal(new Date(g.at).getTime(), Date.parse(t0 + ":00+03:00"), "ykux6: girdi İstanbul saati (cihaz saat diliminden bağımsız)");
    y.tarih.value = t0.slice(0, 11) + "23:59"; y.tarih.dispatchEvent({ type: "input" });
    assert.equal(etiket(y), en ? "Schedule draft" : "Taslağı planla"); assert.equal(y.gb().getAttribute("aria-disabled"), null); assert.equal(ikonAd(y), "gonder");
  }
});

/* ---------- b) yerel kayıt: yenileme + Geçmiş ---------- */
test("b1) kayıt biçimi: taslakId|başlık özeti + site, mode, at, ts, h; aynı taslak + site için tek kayıt (son gönderim)", async () => {
  const ls = depoYap(), y = await kurY({ ls }), t = Date.now();
  await y.gonder();
  const l = kayitlar(ls); assert.equal(l.length, 1);
  assert.deepEqual(Object.keys(l[0]).sort(), ["at", "h", "k", "mode", "site", "ts"]);
  assert.equal(l[0].k, K5); assert.ok(!ls.getItem(KAYIT).includes("Başlık"), "başlığın kendisi depoda yok"); assert.equal(l[0].site, "1"); assert.equal(l[0].mode, "draft"); assert.equal(l[0].at, null); assert.ok(l[0].ts >= t && l[0].ts <= Date.now());
  assert.match(l[0].h, /^5:-?\d+:$/, "gövde uzunluğu + özet + kapak adresi");
  y.sec(y.radyo("bicim", "publish")); await y.gonder();
  assert.equal(y.post().length, 2);
  const l2 = kayitlar(ls); assert.equal(l2.length, 1, "aynı taslak + site: üzerine yazılır"); assert.equal(l2[0].mode, "publish");
});

test("b2) sayfa yenilenince: site / kip / saat kayıttan seçilir, düğme pasif, sonuç alanında ne zaman nereye gittiği + izle bağlantısı (TR + EN)", async () => {
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls });
    y.sec(y.radyo("site", 2)); y.sec(y.radyo("bicim", "publish")); await y.gonder();
    assert.equal(y.k.onay.length, 1, "yayın + şimdi onayı (byux3)"); assert.equal(y.post().length, 1);
    const z = await kurY({ en, ls });
    assert.equal(z.radyo("site", 2).checked, true); assert.equal(z.radyo("site", 1).checked, false);
    assert.equal(z.radyo("bicim", "publish").checked, true); assert.equal(z.radyo("zaman", "simdi").checked, true);
    assert.equal(etiket(z), en ? "Sent" : "Gönderildi"); assert.equal(z.gb().getAttribute("aria-disabled"), "true");
    const m = z.cikti().textContent;
    assert.ok(m.startsWith(en ? "This post was sent to go live on “Kuzey EN”: " : "Bu yazı “Kuzey EN” sitesinde yayınlanmak üzere gönderildi: "), m);
    assert.ok(m.endsWith(en ? " (Istanbul). Track it in Blog autopilot" : " (İstanbul). Otomatik blog’da izle"), m);
    assert.equal(z.cikti().className, "not bl-yy-cikti not-ok");
    await z.gonder(); assert.equal(z.post().length, 0, "yenilemeden sonra ikinci gönderim yok"); assert.equal(z.k.onay.length, 0);
  }
});

test("b3) planlı kayıt yenilemede: Planla seçilir, gün ve saat geri yazılır, 'Planlandı'; metin kipe göre", async () => {
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls });
    y.sec(y.radyo("zaman", "plan")); const t0 = y.tarih.value; await y.gonder();
    const z = await kurY({ en, ls });
    assert.equal(z.radyo("zaman", "plan").checked, true); assert.equal(z.tarih.value, t0); assert.equal(z.kart.querySelector(".bl-yy-tarih").hidden, false);
    assert.equal(etiket(z), en ? "Scheduled" : "Planlandı");
    assert.ok(z.cikti().textContent.startsWith(en ? "This post is scheduled to reach “Kuzey TR” as a draft on " : "Bu yazı “Kuzey TR” sitesine "), z.cikti().textContent);
    if (!en) assert.ok(z.cikti().textContent.includes(" için taslak olarak planlandı."));
  }
});

test("b4) Geçmiş'ten aynı taslak açılınca (başka taslaktan dönüş) yine pasif; başka taslakta düğme açık ve sonuç boş", async () => {
  const ls = depoYap(), y = await kurY({ ls });
  await y.gonder(); assert.equal(etiket(y), "Gönderildi");
  await y.yenile({ id: 6, baslik: "Başka yazı" });
  assert.equal(etiket(y), "Taslak olarak gönder"); assert.equal(y.gb().getAttribute("aria-disabled"), null); assert.equal(y.cikti().textContent, "");
  await y.yenile({ id: 5, baslik: "Başlık" });
  assert.equal(etiket(y), "Gönderildi"); assert.equal(y.gb().getAttribute("aria-disabled"), "true");
  assert.ok(y.cikti().textContent.startsWith("Bu yazı “Kuzey TR” sitesine taslak olarak gönderildi: "));
  /* yeni sayfada Geçmiş'ten açılış: aynı depo, aynı taslak */
  const z = await kurY({ ls }); assert.equal(etiket(z), "Gönderildi");
});

test("b5) sınırlar: en çok 20 kayıt (en eskiler düşer), 30 günden eski ve bozuk kayıtlar yok sayılır, bozuk JSON gönderimi engellemez", async () => {
  const ls = depoYap(), t = Date.now();
  const eski = Array.from({ length: 25 }, (_, i) => ({ k: "x" + i + "|B", site: "1", mode: "draft", at: null, ts: t - (25 - i) * 1000, h: "1:1:" }));
  eski.push({ k: K5, site: "1", mode: "draft", at: null, ts: t - 31 * 86400000, h: "5:" + 0 + ":" }, { k: 5, site: 1 }, null);
  ls.setItem(KAYIT, JSON.stringify(eski));
  const y = await kurY({ ls });
  assert.equal(etiket(y), "Taslak olarak gönder", "30 günden eski kayıt sayılmaz");
  await y.gonder();
  const l = kayitlar(ls); assert.equal(l.length, 20); assert.equal(l[19].k, K5); assert.equal(l[0].k, "x6|B", "en eski kayıtlar düştü");
  const b = depoYap(); b.setItem(KAYIT, "{bozuk"); const z = await kurY({ ls: b }); await z.gonder();
  assert.equal(z.post().length, 1); assert.equal(kayitlar(b).length, 1);
});

test("b6) depo yok / yazılamaz: sayfa belleğinde sürer (pasif durum çalışır); taslak numarası yoksa depoya yazılmaz", async () => {
  const y = await kurY({}); await y.gonder(); assert.equal(etiket(y), "Gönderildi"); await y.gonder(); assert.equal(y.post().length, 1);
  const q = depoYap({ bozukYaz: true }), z = await kurY({ ls: q }); await z.gonder();
  assert.equal(etiket(z), "Gönderildi"); assert.equal(q.getItem(KAYIT), null); await z.gonder(); assert.equal(z.post().length, 1);
  const ls = depoYap(), w = await kurY({ ls, kopru: { id: null } }); await w.gonder();
  assert.equal(etiket(w), "Gönderildi", "sayfa belleğinde"); assert.equal(ls.getItem(KAYIT), null, "numarasız taslak kalıcı kayda girmez");
  const v = await kurY({ ls, kopru: { id: null } }); assert.equal(etiket(v), "Taslak olarak gönder");
});

/* ---------- c) yeniden gönderim onayı ---------- */
test("c1) kip değişince düğme açılır; tıklamada tek pencere (yeniden gönderim + yayın cümlesi); Vazgeç'te POST 0, onayda yeni rid ile 1 POST (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, ls: depoYap(), cevap: [false, true] });
    await y.gonder(); const rid1 = y.post()[0].govde.rid;
    y.sec(y.radyo("bicim", "publish"));
    assert.equal(etiket(y), en ? "Publish on your site" : "Sitende yayınla"); assert.equal(y.gb().getAttribute("aria-disabled"), null);
    await y.gonder();
    assert.equal(y.k.onay.length, 1, "tek pencere"); assert.equal(y.post().length, 1, "Vazgeç: istek yok");
    const o = y.k.onay[0];
    assert.equal(o.baslik, en ? "Send the post again?" : "Yazı yeniden gönderilsin mi?");
    assert.equal(o.tamam, en ? "Send anyway" : "Yine de gönder"); assert.equal(o.iptal, en ? "Cancel" : "Vazgeç");
    assert.match(o.metin, en ? /^This post was sent to “Kuzey TR” as a draft: .+ \(Istanbul\)\. Sending it again creates a second post on your site\. The new post goes public right away\.$/
      : /^Bu yazı “Kuzey TR” sitesine taslak olarak gönderildi: .+ \(İstanbul\)\. Yeniden göndermek sitende ikinci bir yazı oluşturur\. Yeni yazı hemen herkese açık olur\.$/);
    await y.gonder();
    assert.equal(y.k.onay.length, 2, "yayın onayı ayrıca açılmaz"); assert.equal(y.post().length, 2);
    const p = y.post()[1].govde; assert.equal(p.mode, "publish"); assert.notEqual(p.rid, rid1, "yeni rid");
    assert.equal(etiket(y), en ? "Sent" : "Gönderildi");
    /* taslağa dönünce kayıt artık yayın: yine açık ve sorar */
    y.sec(y.radyo("bicim", "draft")); assert.equal(y.gb().getAttribute("aria-disabled"), null);
  }
});

test("c2) taslak → taslak (saat değişti) onayında yayın cümlesi yok; yayın + işaret varsa işaret cümlesi aynı pencerede", async () => {
  const y = await kurY({ ls: depoYap(), cevap: false });
  await y.gonder(); y.sec(y.radyo("zaman", "plan")); await y.gonder();
  assert.equal(y.k.onay.length, 1); assert.match(y.k.onay[0].metin, /ikinci bir yazı oluşturur\.$/); assert.equal(y.post().length, 1);
  const z = await kurY({ ls: depoYap(), isaret: 2, cevap: false, en: true });
  await z.gonder(); z.sec(z.radyo("bicim", "publish")); z.sec(z.radyo("zaman", "plan")); await z.gonder();
  assert.equal(z.k.onay.length, 1);
  assert.ok(z.k.onay[0].metin.endsWith("Sending it again creates a second post on your site. The new post goes public at the time you scheduled. The post has 2 places to verify; the square brackets will show on your site."), z.k.onay[0].metin);
  /* yalnız gün/saat kutusu değişince (radyo tetiklemeden) düğme açılır ve tıklamada sorar */
  const w = await kurY({ ls: depoYap(), cevap: false });
  w.sec(w.radyo("zaman", "plan")); const t0 = w.tarih.value; await w.gonder(); assert.equal(etiket(w), "Planlandı");
  w.tarih.value = t0.slice(0, 11) + "23:59"; w.tarih.dispatchEvent({ type: "change" });
  assert.equal(w.gb().getAttribute("aria-disabled"), null); assert.equal(etiket(w), "Taslağı planla");
  await w.gonder(); assert.equal(w.k.onay.length, 1); assert.equal(w.post().length, 1);
  w.tarih.value = t0; w.tarih.dispatchEvent({ type: "input" }); assert.equal(etiket(w), "Planlandı", "saat geri alınınca yine pasif");
});

test("c3) içerik (kapak) değişince açılır ve sorar; başka siteye ilk gönderim sormaz, ilk siteye dönünce yine 'Gönderildi'", async () => {
  const y = await kurY({ ls: depoYap(), cevap: false });
  await y.gonder(); assert.equal(etiket(y), "Gönderildi");
  await y.yenile({ kapak: { url: "https://images.pexels.com/photos/1/a.jpeg", credit: "Ayşe" } });
  assert.equal(y.gb().getAttribute("aria-disabled"), null, "kapak değişti"); await y.gonder(); assert.equal(y.k.onay.length, 1); assert.equal(y.post().length, 1);
  await y.yenile({ kapak: null }); assert.equal(etiket(y), "Gönderildi");
  y.sec(y.radyo("site", 2)); assert.equal(etiket(y), "Taslak olarak gönder");
  await y.gonder(); assert.equal(y.k.onay.length, 1, "başka site: ikinci yazı değil, sorulmaz"); assert.equal(y.post().length, 2); assert.equal(y.post()[1].u, "https://api.test/app/cms/2/push");
  y.sec(y.radyo("site", 1)); assert.equal(etiket(y), "Gönderildi");
});

test("c4) kit yoksa eski davranış (sormadan gönderir); pencere açıkken düğme ikinci pencere açmaz", async () => {
  const y = await kurY({ ls: depoYap(), ck: false }); await y.gonder(); y.sec(y.radyo("bicim", "publish")); await y.gonder();
  assert.equal(y.post().length, 2);
  assert.ok(Y.includes("if(g&&!onayli){tekrarOnay(si,g,mode,!!at,function(){webGonder(true)});return}"));
  assert.ok(Y.includes("if(is||soruyor)return;"));
});

/* ---------- d) hata ve rid ---------- */
test("d1) ağ hatasından sonra aynı rid ile yeniden deneme; kayıt yalnız başarıda; sunucu kesin reddinde yeni rid (TR + EN)", async () => {
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls, push: ["ag", [200, { ok: true }]] });
    await y.gonder();
    assert.equal(y.cikti().className, "not bl-yy-cikti not-hata"); assert.equal(ls.getItem(KAYIT), null, "hata: kayıt yok");
    assert.equal(etiket(y), en ? "Send as draft" : "Taslak olarak gönder"); assert.equal(y.gb().getAttribute("aria-disabled"), null);
    await y.gonder();
    assert.equal(y.post().length, 2); assert.equal(y.post()[1].govde.rid, y.post()[0].govde.rid, "aynı rid"); assert.equal(y.k.onay.length, 0);
    assert.equal(etiket(y), en ? "Sent" : "Gönderildi"); assert.equal(kayitlar(ls).length, 1);
  }
  const z = await kurY({ ls: depoYap(), push: [[409, { ok: false, error: "site_state" }], [200, { ok: true }]] });
  await z.gonder(); await z.gonder();
  assert.notEqual(z.post()[1].govde.rid, z.post()[0].govde.rid, "kesin ret: yeni rid (eskisi gibi)");
  assert.ok(Y.includes("govde.rid=son&&son.an===an?son.rid:rastgeleRid();"), "rid rastgele, deterministik değil");
  assert.ok(!/crypto\.subtle|SHA-256/.test(yorumsuz(Y)));
});

/* ---------- e) byux3 sonraki işler ---------- */
test("e1) onaylı yayından sonra işaret notu (şimdi ve planlı); taslak notu aynı (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, isaret: 2 }); y.sec(y.radyo("bicim", "publish")); await y.gonder();
    const n = y.cikti().querySelector(".bl-yy-cikti-not");
    assert.ok(n); assert.equal(n.querySelector("svg").getAttribute("aria-hidden"), "true");
    assert.equal(n.textContent, en ? "2 places to verify will show in square brackets on your site; fix them there once it’s live." : "2 doğrulanmalı yer köşeli parantezle sitende görünecek; yayından sonra sitende düzelt.");
    const p = await kurY({ en, isaret: 1 }); p.sec(p.radyo("bicim", "publish")); p.sec(p.radyo("zaman", "plan")); await p.gonder();
    assert.equal(p.cikti().querySelector(".bl-yy-cikti-not").textContent, en ? "1 place to verify will show in square brackets on your site; fix it there once it’s live." : "1 doğrulanmalı yer köşeli parantezle sitende görünecek; yayından sonra sitende düzelt.");
    const t = await kurY({ en, isaret: 2 }); await t.gonder();
    assert.equal(t.cikti().querySelector(".bl-yy-cikti-not").textContent, en ? "2 places to verify; fix them on your site before publishing." : "2 doğrulanmalı yer var; yayınlamadan önce sitende düzelt.");
    const z = await kurY({ en }); z.sec(z.radyo("bicim", "publish")); await z.gonder(); assert.equal(z.cikti().querySelector(".bl-yy-cikti-not"), null);
  }
});

test("e2) site seçeneğinde etiket yoksa alan adı okunur biçimde (Türkçe karakterli adres punycode değil; önizlemeyle aynı gorHost)", async () => {
  const y = await kurY({ siteler: [{ id: 3, platform: "wordpress", provider: "wordpress", label: "", base_url: "https://küz.com/blog", state: "aktif", lang: "tr" }, { id: 4, platform: "wordpress", provider: "wordpress", label: "", base_url: "https://example.org", state: "aktif", lang: "tr" }] });
  const l = y.kart.querySelectorAll("label").map((x) => x.textContent);
  assert.ok(l.includes("küz.com · WordPress"), l.join(" | ")); assert.ok(l.includes("example.org · WordPress"));
  assert.ok(!l.some((x) => x.includes("xn--")));
});

/* ---------- g) inceleme düzeltmeleri ---------- */
test("g1) görselli yazı: yenilemede ve Geçmiş'ten açılışta görsel adresi başka boyutla gelse de 'Gönderildi'; görsel değişince açılır (TR + EN)", async () => {
  const px = (id, q) => "https://images.pexels.com/photos/" + id + "/pexels-photo-" + id + ".jpeg?" + q;
  const gov = (q) => "Giriş\n\n![Görsel 2](" + px(31, q) + ")\n\nMetin\n\n![Görsel 3](" + px(32, q) + ")";
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls, kopru: { govde: gov("h=650"), kapak: { url: px(30, "h=650"), credit: "Ayşe" } } });
    await y.gonder(); assert.equal(etiket(y), en ? "Sent" : "Gönderildi");
    assert.ok(y.post()[0].govde.markdown.includes("?h=650"), "gönderilen gövde değişmez");
    const z = await kurY({ en, ls, kopru: { govde: gov("w=940"), kapak: { url: px(30, "w=940"), credit: "Ayşe" } } });
    assert.equal(etiket(z), en ? "Sent" : "Gönderildi"); assert.equal(z.gb().getAttribute("aria-disabled"), "true");
    await z.gonder(); assert.equal(z.k.onay.length, 0); assert.equal(z.post().length, 0);
    await z.yenile({ kapak: { url: px(33, "w=940"), credit: "Ayşe" } }); assert.equal(z.gb().getAttribute("aria-disabled"), null, "başka görsel: açılır");
    await z.yenile({ kapak: { url: px(30, "w=940"), credit: "Ayşe" }, govde: gov("w=940").replace(px(32, "w=940"), px(34, "w=940")) });
    assert.equal(z.gb().getAttribute("aria-disabled"), null, "gövdede başka görsel: açılır");
  }
});

test("g2) planlanan saati geçmiş kayıt: yenilemede 'Şimdi' seçilir, saat yazılmaz, pasif 'Gönderildi'; cümle planlanan saati söyler (TR + EN)", async () => {
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls });
    y.sec(y.radyo("zaman", "plan")); await y.gonder();
    const l = kayitlar(ls); l[0].at = new Date(Date.now() - 2 * 3600000).toISOString(); l[0].ts = Date.now() - 3 * 3600000; ls.setItem(KAYIT, JSON.stringify(l));
    const z = await kurY({ en, ls });
    assert.equal(z.radyo("zaman", "simdi").checked, true); assert.equal(z.radyo("zaman", "plan").checked, false);
    assert.equal(z.tarih.value, ""); assert.equal(z.kart.querySelector(".bl-yy-tarih").hidden, true);
    assert.equal(etiket(z), en ? "Sent" : "Gönderildi"); assert.equal(z.gb().getAttribute("aria-disabled"), "true");
    assert.ok(z.cikti().textContent.startsWith(en ? "This post is scheduled to reach “Kuzey TR” as a draft on " : "Bu yazı “Kuzey TR” sitesine "), z.cikti().textContent);
    await z.gonder(); assert.equal(z.post().length, 0);
    z.sec(z.radyo("bicim", "publish")); assert.equal(z.gb().getAttribute("aria-disabled"), null); assert.equal(z.hata().hidden, true);
  }
});

test("g3) geri kurulan cümle duyurulmaz (aria-live off); sonraki gönderim sonucu yine duyurulur (polite)", async () => {
  const ls = depoYap(), y = await kurY({ ls });
  assert.equal(y.cikti().getAttribute("role"), "status");
  await y.gonder(); assert.equal(y.cikti().getAttribute("aria-live"), "polite");
  const z = await kurY({ ls, cevap: true });
  assert.ok(z.cikti().textContent.startsWith("Bu yazı “Kuzey TR” sitesine taslak olarak gönderildi: "));
  assert.equal(z.cikti().getAttribute("aria-live"), "off", "yenilemede kayıttan kurulan cümle sessiz");
  z.sec(z.radyo("bicim", "publish")); await z.gonder();
  assert.equal(z.post().length, 1); assert.equal(z.cikti().getAttribute("aria-live"), "polite"); assert.ok(z.cikti().textContent.startsWith("Sıraya alındı"));
});

test("g4) onaylanmış yeniden gönderimde ağ hatası: tekrar tıklama pencereyi yeniden açmaz, aynı rid (TR + EN); onaylı yayın da öyle", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, ls: depoYap(), cevap: true, push: [[200, { ok: true }], "ag", [200, { ok: true }]] });
    await y.gonder(); y.sec(y.radyo("bicim", "publish")); await y.gonder();
    assert.equal(y.k.onay.length, 1); assert.equal(y.post().length, 2); assert.equal(y.cikti().className, "not bl-yy-cikti not-hata");
    await y.gonder();
    assert.equal(y.k.onay.length, 1, "aynı gönderim yeniden sorulmaz"); assert.equal(y.post().length, 3); assert.equal(y.post()[2].govde.rid, y.post()[1].govde.rid);
    assert.equal(etiket(y), en ? "Sent" : "Gönderildi");
  }
  const p = await kurY({ cevap: true, push: ["ag", [200, { ok: true }]] }); p.sec(p.radyo("bicim", "publish")); await p.gonder(); await p.gonder();
  assert.equal(p.k.onay.length, 1); assert.equal(p.post().length, 2); assert.equal(p.post()[1].govde.rid, p.post()[0].govde.rid);
  /* kip değişince (başka gönderim) yine sorar */
  const q = await kurY({ cevap: [true, false], push: ["ag"] }); q.sec(q.radyo("bicim", "publish")); await q.gonder();
  q.sec(q.radyo("zaman", "plan")); q.sec(q.radyo("zaman", "simdi")); await q.gonder(); assert.equal(q.k.onay.length, 1, "aynı an: sorulmaz, istek gider"); assert.equal(q.post().length, 2);
});

test("g5) site değişince eski başarı kutusu kalmaz; gönderilmiş siteye dönünce onun cümlesi (sessiz); hata kutusuna dokunmaz", async () => {
  const y = await kurY({ ls: depoYap() });
  await y.gonder(); assert.ok(y.cikti().textContent.startsWith("Sıraya alındı"));
  y.sec(y.radyo("site", 2)); assert.equal(y.cikti().textContent, ""); assert.equal(etiket(y), "Taslak olarak gönder");
  y.sec(y.radyo("site", 1)); assert.ok(y.cikti().textContent.startsWith("Bu yazı “Kuzey TR” sitesine taslak olarak gönderildi: "), y.cikti().textContent);
  assert.equal(y.cikti().getAttribute("aria-live"), "off"); assert.equal(etiket(y), "Gönderildi");
  const z = await kurY({ ls: depoYap(), push: [[409, { ok: false, error: "site_state" }]] });
  await z.gonder(); const m = z.cikti().textContent; z.sec(z.radyo("site", 2)); assert.equal(z.cikti().textContent, m, "hata kutusu kalır");
});

/* ---------- f) kaynak + ?v ---------- */
test("f) ?v: studyo-blog-yayin.js f10 (blog.html + en/blog.html), eski yok; innerHTML / satır içi stil / confirm yok; hak metni bayt bayt; çağrı cümlesi kalktı", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let yy = 0;
  for (const p of html) { const h = oku(p); assert.doesNotMatch(h, /\/assets\/studyo-blog-yayin\.js\?v=f[1-9]"/, p); yy += (h.match(/\/assets\/studyo-blog-yayin\.js\?v=f22"/g) || []).length; }
  assert.equal(yy, 2);
  for (const p of ["blog.html", "en/blog.html"]) assert.ok(oku(p).includes('<script src="/assets/studyo-blog-yayin.js?v=f22" defer></script>'), p);
  const s = yorumsuz(Y);
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)|confirm\(|alert\(/.test(s));
  assert.ok(!Y.includes("değiştirirsen yeniden gönderebilirsin") && !Y.includes("to send it again."), "Y:287 çağrı cümlesi kalktı");
  assert.ok(Y.includes("plan_required:T('Web sitesine gönderim Pro planda. Planını yükselttikten sonra yeniden dene.','Sending to your website is on the Pro plan. Upgrade your plan, then try again.')"));
  assert.ok(Y.includes("var KAYIT='studyo-blog-gonderim',KAYIT_MAX=20,KAYIT_OMUR=30*86400000"));
});

/* ---------- ykux6 (B4 a, Y-5): tek zaman kaynağı — saat dilimi matrisi ---------- */
const TZ_MATRIS = ["Europe/Istanbul", "UTC", "America/New_York", "Asia/Shanghai"];
async function tzIle(tz, f) { const e = process.env.TZ; process.env.TZ = tz; try { return await f(); } finally { if (e === undefined) delete process.env.TZ; else process.env.TZ = e; } }
const istGun = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
const farkDk = (tz, ms) => (tz === "Europe/Istanbul" ? 0 : -new Date(ms).getTimezoneOffset() - 180);

test("ykux6: 4 bölgede aynı gün/saat → aynı push 'at' (+03:00), aynı özet ve sonuç; kayıttan kurulan saat aynı; fark satırı yalnız İstanbul dışında", async () => {
  const v = istGun(Date.now() + 3 * 864e5) + "T12:00", at = v + ":00+03:00", ms = Date.parse(at);
  const gorulen = [];
  for (const tz of TZ_MATRIS) await tzIle(tz, async () => {
    const ls = depoYap(), y = await kurY({ ls });
    y.sec(y.radyo("zaman", "plan"));
    const ip = y.kart.querySelector("#bl-yy-tarih-ip"), fk = y.kart.querySelector("#bl-yy-tarih-fark");
    assert.equal(ip.textContent, "İstanbul saati (GMT+3). En çok 30 gün sonrası.", tz);
    const ist = (x) => Date.parse(x + ":00+03:00") - Date.now();
    assert.ok(ist(y.tarih.min) > -2 * 60000 && ist(y.tarih.min) <= 0, tz + " min " + y.tarih.min);
    y.tarih.value = v; y.tarih.dispatchEvent({ type: "input" });
    const dk = farkDk(tz, ms);
    assert.equal(fk.hidden, !dk, tz);
    assert.equal(fk.textContent, dk ? "Senin saatin " + Math.abs(dk) / 60 + " saat " + (dk > 0 ? "ileride." : "geride.") : "", tz);
    assert.equal(y.tarih.getAttribute("aria-describedby"), dk ? "bl-yy-tarih-ip bl-yy-tarih-fark" : "bl-yy-tarih-ip", tz);
    const ozet = y.kart.querySelector("#bl-yy-ozet").textContent;
    await y.gonder();
    assert.equal(y.post().length, 1); assert.equal(y.post()[0].govde.at, at, tz + ": push gövdesi +03:00");
    const g = kayitlar(ls)[0]; assert.equal(Date.parse(g.at), ms, tz + ": kayıt aynı an");
    const sonuc = y.cikti().textContent;
    // yenilemede kayıttan kurulan saat (kayitAt) aynı İstanbul değeri: düğme "Planlandı" kalır
    const z = await kurY({ ls });
    gorulen.push([ozet, sonuc, z.tarih.value, etiket(z)]);
  });
  for (const x of gorulen) assert.deepEqual(x, gorulen[0], "her bölgede aynı metin");
  assert.ok(gorulen[0][0].endsWith("planlı: " + new Date(ms).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" }) + " (İstanbul)"), gorulen[0][0]);
  assert.ok(gorulen[0][1].startsWith("Planlandı: ") && gorulen[0][1].includes(" 12:00 (İstanbul) — o saatte"), gorulen[0][1]);
  assert.equal(gorulen[0][2], v); assert.equal(gorulen[0][3], "Planlandı");
});

test("ykux6: EN ipucu + fark satırı (kuyruktaki ykux5 cümlesi)", async () => {
  await tzIle("UTC", async () => {
    const y = await kurY({ en: true });
    y.sec(y.radyo("zaman", "plan"));
    assert.equal(y.kart.querySelector("#bl-yy-tarih-ip").textContent, "Istanbul time (GMT+3). Up to 30 days ahead.");
    assert.equal(y.kart.querySelector("#bl-yy-tarih-fark").textContent, "Your clock is 3 hours behind.");
  });
});
