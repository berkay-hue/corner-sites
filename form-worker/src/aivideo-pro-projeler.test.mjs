// node --test src/aivideo-pro-projeler.test.mjs — vpux214 (GX5.1 + GX3.5 kalıcı): Viral Pro › Projeler (assets/aivideo-pro-projeler.js).
// Saf yardımcılar (kabuk uyumu, kaynak_is zinciri → "Sürüm n", tarih, meta) + ekran durumları küçük sahte DOM'da: iskelet ×3, boş, hata
// (VP-LST + Yeniden dene), dolu satırlar, Sil → Geri al (onaysız; /pro/sil toast kapanınca, 404 = başarı, 409 suruyor 60 sn'de yeniden),
// sayfadan çıkışta keepalive, Aç → yerel yeniden çizim (uyumlu kabuk) / eski sürüm durumu / başka cihazda silinmiş (VP-404 değil).
// Gerçek ağ, LLM ya da kredi yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = p => readFileSync(new URL(p, KOK), "utf8");
const PJ = require(new URL("assets/aivideo-pro-projeler.js", KOK).pathname);
const KAYNAK = "https://smc-sahne.pages.dev/kp1?v=6";   // vpux43: güncel kabuk v3; vpux45: v4; video3 F2: v5; video3 kp6: v6

/* ---------- küçük sahte DOM: yalnız modülün kullandığı yüzey (seçici: etiket/.sınıf/[öznitelik="v"]/:not([hidden]), boşlukla soy) ---------- */
function domYap() {
  const doc = { activeElement: null };
  let sira = 0;
  function dugum(tag) {
    const n = {
      tag: String(tag).toUpperCase(), children: [], parentNode: null, attrs: {}, _d: {}, _t: "", hidden: false, id: "", tabIndex: 0, type: "", _no: ++sira,
      get className() { return this.attrs.class || ""; }, set className(v) { this.attrs.class = String(v); },
      contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; },
      get classList() { const s = this; return { contains: c => s.className.split(/\s+/).includes(c) }; },
      get textContent() { return this._t + this.children.map(c => c.textContent).join(""); },
      set textContent(v) { this._t = String(v); this.children.forEach(c => { c.parentNode = null; }); this.children = []; },
      get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === doc.body; },
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; },
      insertBefore(c, r) { if (!r) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.splice(this.children.indexOf(r), 0, c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; },
      replaceWith(y) { const p = this.parentNode; if (!p) return; const i = p.children.indexOf(this); if (y.parentNode) y.parentNode.removeChild(y); p.children[i] = y; y.parentNode = p; this.parentNode = null; },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
      addEventListener(t, fn) { (this._d[t] = this._d[t] || []).push(fn); },
      click() { for (const fn of this._d.click || []) fn({ preventDefault() {}, target: this, currentTarget: this }); },
      focus() { doc.activeElement = this; },
      querySelectorAll(sel) { const out = []; const gez = x => x.children.forEach(c => { if (eslesir(c, sel)) out.push(c); gez(c); }); gez(this); return out; },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      closest(sel) { let x = this; while (x) { if (eslesir(x, sel)) return x; x = x.parentNode; } return null; },
      compareDocumentPosition(o) { const a = yol(this), b = yol(o); for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i] ? 4 : 2; return a.length < b.length ? 20 : 10; },
    };
    return n;
  }
  const yol = n => { const r = []; let x = n; while (x.parentNode) { r.unshift(x.parentNode.children.indexOf(x)); x = x.parentNode; } return r; };
  function tekEslesir(n, s) {
    let not = false;
    s = s.replace(/:not\(\[hidden\]\)/, () => { not = true; return ""; });
    if (not && n.hidden) return false;
    const tag = /^[a-z0-9]+/i.exec(s);
    if (tag && n.tag !== tag[0].toUpperCase()) return false;
    for (const m of s.matchAll(/\.([\w-]+)/g)) if (!n.classList.contains(m[1])) return false;
    for (const m of s.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) { if (!(m[1] in n.attrs)) return false; if (m[2] != null && n.attrs[m[1]] !== m[2]) return false; }
    return true;
  }
  function eslesir(n, sel) {
    const p = sel.trim().split(/\s+/);
    if (!tekEslesir(n, p[p.length - 1])) return false;
    let x = n.parentNode;
    for (let i = p.length - 2; i >= 0; i--) { while (x && !tekEslesir(x, p[i])) x = x.parentNode; if (!x) return false; x = x.parentNode; }
    return true;
  }
  doc.createElement = dugum;
  doc.body = dugum("body");
  return { doc, dugum };
}

const IS = i => (i.toString(16).padStart(2, "0")).repeat(16);
const GUN = 86400e3, SIMDI = new Date(2026, 11, 23, 12).getTime();
const satir = (i, ek) => ({ is_id: IS(i), durum: "bitti", taslak_neden: null, bicim: "oto", proje_bicim: "ikili_sec", sure: 30, baslik: "Kahve mi çay mı " + i,
  olusturma: SIMDI - i * 3600e3, kaynak_is: null, kabuk: "kp1?v=2", ...(ek || {}) });

/* modülü sahte arayüz yardımcılarıyla kurar (aivideo-pro-arayuz.js'in verdiği yüzey) */
function kur(o = {}) {
  const { doc } = domYap();
  const govde = doc.createElement("div");
  doc.body.appendChild(govde);
  const D = { duyurlar: [], toastlar: [], silinen: [], listeCagri: [], sonucCagri: [], acilan: [], forma: [], zaman: [], unutulan: [], dinle: {}, mo: [], durumlar: [], baslik: [], devam: [] };
  let uid = 0;
  const el = (t, c, x) => { const e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const dugme = (x, c, fn) => { const b = el("button", "btn " + c, x); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
  /* AR durum() kopyası (yalnız yapı): hata = ck-durum--hata + h3 başlık + eylemler + Kod satırı; uyarı = ck-uyari + p başlık */
  const KOD = { liste: "VP-LST" };
  const durum = (tur, m, kod, eylem, rolsuz) => {
    D.durumlar.push({ tur, m, kod }); if (rolsuz) D.rolsuz = (D.rolsuz || 0) + 1;
    const uy = tur !== "hata", on = uy ? "ck-uyari" : "ck-durum", k = el("div", uy ? "ck-uyari ck-uyari--uyari avp-uyari" : "ck-durum ck-durum--hata avp-durum-kutu");
    if (kod) k.setAttribute("data-kod", kod);
    const ic = el("div", uy ? "ck-uyari__govde" : "avp-durum-ic"); if (!rolsuz) ic.setAttribute("role", uy ? "status" : "alert");
    ic.appendChild(el(uy ? "p" : "h3", on + "__baslik", m.baslik)); if (m.metin) ic.appendChild(el("p", on + "__metin", m.metin)); k.appendChild(ic);
    const ey = el("div", on + "__eylem");
    (eylem || []).forEach(a => { const b = dugme(a.x, a.sinif || "btn-cizgi", a.fn); if (a.birincil) b.setAttribute("data-birincil", ""); ey.appendChild(b); });
    k.appendChild(ey);
    if (kod && !uy) k.appendChild(el("p", "ck-durum__kod", "Kod: " + KOD[kod]));
    return k;
  };
  const w = {
    ck: o.kitYok ? undefined : {
      toast: x => { const t = { o: x, kapali: 0, el: el("div", "ck-toast"), kapat() { t.kapali++; } }; doc.body.appendChild(t.el); D.toastlar.push(t); return t; },
      baslat: () => {},
    },
    setTimeout: (fn, ms) => { D.zaman.push({ fn, ms }); return D.zaman.length; }, clearTimeout: () => {},
    MutationObserver: class { constructor(cb) { this.cb = cb; D.mo.push(this); } observe() {} disconnect() { this.kopuk = true; } },
    addEventListener: (ad, fn) => { (D.dinle[ad] = D.dinle[ad] || []).push(fn); },
    location: { reload() { D.yenilendi = (D.yenilendi || 0) + 1; } },
  };
  const surucu = {
    liste: imlec => { D.listeCagri.push(imlec); return o.liste ? o.liste(imlec) : Promise.resolve({ isler: [satir(1), satir(2)], imlec: null, saklama_gun: 30 }); },
    sil: (id, s) => { D.silinen.push([id, s]); return o.sil ? o.sil(id, s) : Promise.resolve({ is_id: id, silindi: true }); },
    sonuc: id => { D.sonucCagri.push(id); return o.sonuc ? o.sonuc(id) : Promise.resolve({ is_id: id, durum: "bitti", proje: { baslik: "x" }, sahneler: [], kabuk_surum: "kp1?v=2" }); },
    unut: id => { D.unutulan.push(id); },
  };
  const bicimAdi = b => ({ ikili_sec: o.EN ? "Pick one of two" : "İkili seç", sohbet: o.EN ? "Chat" : "Sohbet" })[b] || b;
  const P = PJ.kur({ w, d: doc, EN: !!o.EN, surucu, kaynak: KAYNAK, el, dugme, durum, duyur: x => D.duyurlar.push(x), kimlik: on => "avp-" + on + "-" + (++uid),
    bicimAdi, govde, temizle: () => { govde.textContent = ""; }, baslikYaz: x => D.baslik.push(x), odak: x => x.focus(), ac: r => D.acilan.push(r), forma: x => D.forma.push(x),
    ...(o.devamYok ? {} : { devam: id => D.devam.push(id) }) });
  P._saat(() => SIMDI);
  return { P, D, doc, govde, w };
}
const bekle = () => new Promise(r => setTimeout(r, 0));
const satirlar = g => g.querySelectorAll(".avp-proje").filter(x => !x.classList.contains("avp-proje-isk"));
const gorunen = g => satirlar(g).filter(x => !x.hidden);
const metin = n => n.textContent;

test("saf: kabuk uyumu (Y6/d) — null eski iş uyumlu, kp1 v1/v2/v3 uyumlu, daha yeni v/kp 'yeni', başka/okunamayan kabuk 'eski'", () => {
  assert.equal(PJ.kabukUyum(null, KAYNAK), "uyumlu", "vpux213 öncesi iş (kabuk kaydı yok)");
  assert.equal(PJ.kabukUyum("", KAYNAK), "uyumlu");
  assert.equal(PJ.kabukUyum("kp1?v=2", KAYNAK), "uyumlu");
  assert.equal(PJ.kabukUyum("kp1?v=1", KAYNAK), "uyumlu", "aynı kabuğun eski v'si (aynı sahne API'si)");
  assert.equal(PJ.kabukUyum("kp1?v=3", KAYNAK), "uyumlu", "vpux43 işi v4 sayfada (v3 çizimleri aynen)");
  assert.equal(PJ.kabukUyum("kp1?v=4", KAYNAK), "uyumlu", "vpux45: güncel kabuk");
  assert.equal(PJ.kabukUyum("kp1?v=4", "https://smc-sahne.pages.dev/kp1?v=3"), "yeni", "sayfa eski: yenileyince açılır");
  assert.equal(PJ.kabukUyum("kp1?v=5", KAYNAK), "uyumlu", "video3 F2 kabuğu");
  assert.equal(PJ.kabukUyum("kp1?v=5", "https://smc-sahne.pages.dev/kp1?v=4"), "yeni", "önbellekteki eski sayfa: yenileyince açılır");
  assert.equal(PJ.kabukUyum("kp1?v=6", KAYNAK), "uyumlu", "video3 kp6: güncel kabuk");
  assert.equal(PJ.kabukUyum("kp1?v=6", "https://smc-sahne.pages.dev/kp1?v=5"), "yeni", "önbellekteki v5 sayfası: yenileyince açılır");
  assert.equal(PJ.kabukUyum("kp1?v=7", KAYNAK), "yeni");
  assert.equal(PJ.kabukUyum("kp2?v=1", KAYNAK), "yeni");
  assert.equal(PJ.kabukUyum("kp0?v=9", KAYNAK), "eski", "açıkça farklı (eski) kabuk");
  assert.equal(PJ.kabukUyum("kpx", KAYNAK), "eski");
  assert.equal(PJ.kabukUyum("kp1?v=2", "x"), "eski", "güncel kabuk okunamazsa çizilmez");
});

test("saf: GX3.5 sürüm = kaynak_is zinciri (revize + ücretsiz tekrar); listede olmayan halka da sayılır; döngüye karşı korumalı", () => {
  const a = satir(1), b = satir(2, { kaynak_is: IS(1) }), c = satir(3, { kaynak_is: IS(2) }), u = satir(4, { kaynak_is: IS(9) });
  const H = { [a.is_id]: a, [b.is_id]: b, [c.is_id]: c, [u.is_id]: u };
  assert.deepEqual([a, b, c, u].map(x => PJ.surumNo(x, H)), [1, 2, 3, 2]);
  const x = satir(5, { kaynak_is: IS(6) }), y = satir(6, { kaynak_is: IS(5) });
  assert.ok(PJ.surumNo(x, { [x.is_id]: x, [y.is_id]: y }) < 99, "döngü sonsuz değil");
});

test("saf: tarih (TR 23.12 / EN Dec 23; başka yıl yıllı) ve meta 'Hazır · İkili seç · 30 sn · 23.12'; başlıksız denetim taslağı (TR/EN)", () => {
  const t = new Date(2026, 11, 23, 9).getTime(), e = new Date(2025, 0, 5, 9).getTime();
  assert.equal(PJ.tarihYaz(t, false, SIMDI), "23.12"); assert.equal(PJ.tarihYaz(t, true, SIMDI), "Dec 23");
  assert.equal(PJ.tarihYaz(e, false, SIMDI), "05.01.2025"); assert.equal(PJ.tarihYaz(e, true, SIMDI), "Jan 5, 2025");
  const bicim = b => ({ ikili_sec: "İkili seç" })[b] || b;
  assert.deepEqual(PJ.metaParca(satir(0, { olusturma: t }), false, bicim, SIMDI), ["Hazır", "İkili seç", "30 sn", "23.12"]);
  assert.deepEqual(PJ.metaParca(satir(0, { olusturma: t, durum: "taslak", taslak_neden: "denetim", proje_bicim: null, bicim: "oto", sure: 45 }), true, bicim, SIMDI), ["Didn’t pass checks", "45 s", "Dec 23"], "Otomatik + plansız: biçim yazılmaz");
  assert.equal(PJ.satirBicim({ proje_bicim: null, bicim: "sohbet" }), "sohbet", "plan yoksa girdi biçimi");
  assert.equal(PJ.adYaz({ baslik: null }, false), "Başlıksız Pro video"); assert.equal(PJ.adYaz({ baslik: "  " }, true), "Untitled Pro video");
  for (const k of Object.keys(PJ.METIN.tr)) {
    assert.ok(PJ.METIN.en[k], "EN eşi: " + k);
    for (const dil of ["tr", "en"]) assert.ok(!PJ.METIN[dil][k].includes("'"), "düz kesme işareti yok: " + dil + "." + k);
  }
  assert.deepEqual(Object.keys(PJ.METIN.en).sort(), Object.keys(PJ.METIN.tr).sort());
  assert.equal(PJ.METIN.tr.bosB, "Henüz Pro videon yok");
  assert.equal(PJ.METIN.tr.eskiB, "Bu video eski bir sürümle yapıldı; yeniden çizilemiyor");
});

test("yükleniyor: 3 satır iskelet (nihai boyutta, aria-busy, aria-hidden), gizli durum duyurusu; ekran başlığı h3 'Projeler' odakta, '‹ Forma dön' (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    const { P, D, govde, doc } = kur({ EN, liste: () => new Promise(() => {}) });
    P.goster();
    const ul = govde.querySelector(".avp-projeler-liste");
    assert.equal(ul.getAttribute("aria-busy"), "true");
    const isk = ul.querySelectorAll(".avp-proje-isk");
    assert.equal(isk.length, 3);
    assert.ok(isk.every(x => x.getAttribute("aria-hidden") === "true"));
    assert.equal(isk[0].querySelectorAll(".ck-iskelet").length, 4, "kapak + 2 satır + düğme");
    assert.deepEqual(D.duyurlar, [M.yukleniyor]);
    const h = govde.querySelector(".avp-projeler-baslik");
    assert.equal(h.tag, "H3"); assert.equal(metin(h), M.projeler); assert.equal(doc.activeElement, h);
    assert.deepEqual(D.baslik, [M.ekranAd], "gizli h2 ekran adı: görünür h3 'Projeler' ile aynı ad iki kez okunmaz (inceleme 7)");
    assert.notEqual(M.ekranAd, M.projeler);
    assert.equal(metin(govde.querySelector(".avp-geri-git")), M.formaDon);
    assert.ok(govde.querySelector(".avp-geri-git").className.includes("btn-metin"));
    assert.equal(metin(govde.querySelector(".avp-projeler-yardim")), M.yardim);
    govde.querySelector(".avp-geri-git").click();
    assert.deepEqual(D.forma, [false]);
  }
});

test("dolu: satır = kapak (aria-hidden, baş harf) + iki satır başlık + meta + 'Sürüm n' rozeti + Aç (btn-cizgi btn-kucuk, aria-label 'Aç: ad') + Diğer menüsü (kit ck-acilir, Sil tehlike) (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    const isler = [satir(2, { kaynak_is: IS(1), baslik: "ılık süt" }), satir(1), satir(3, { durum: "taslak", taslak_neden: "tur", baslik: null })];
    const { P, D, govde } = kur({ EN, liste: () => Promise.resolve({ isler, imlec: null, saklama_gun: 30 }) });
    P.goster(); await bekle();
    const L = satirlar(govde);
    assert.equal(L.length, 3);
    assert.equal(govde.querySelector(".avp-projeler-liste").getAttribute("aria-busy"), null);
    const k = L[0].querySelector(".avp-proje-kapak");
    assert.equal(k.getAttribute("aria-hidden"), "true"); assert.equal(metin(k), EN ? "I" : "I", "baş harf yerel büyük harf (ı → I)");
    assert.equal(metin(L[0].querySelector(".avp-proje-ad")), "ılık süt");
    const mt = L[0].querySelector(".avp-proje-meta");
    assert.ok(metin(mt).startsWith(EN ? "Ready · Pick one of two · 30 s · Dec 23" : "Hazır · İkili seç · 30 sn · 23.12"), metin(mt));
    assert.equal(metin(L[0].querySelector(".avp-proje-surum")), EN ? "Version 2" : "Sürüm 2");
    assert.ok(L[0].querySelector(".avp-proje-surum").className.includes("ck-rozet"));
    assert.equal(L[1].querySelector(".avp-proje-surum"), null, "ilk sürümde rozet yok");
    assert.equal(metin(L[2].querySelector(".avp-proje-ad")), M.adYok);
    assert.ok(metin(L[2].querySelector(".avp-proje-meta")).startsWith(M.durumTaslak));
    const ac = L[0].querySelector(".avp-proje-ac");
    assert.equal(metin(ac), M.ac); assert.equal(ac.getAttribute("aria-label"), (EN ? "Open: " : "Aç: ") + "ılık süt");
    assert.ok(/\bbtn-cizgi\b/.test(ac.className) && /\bbtn-kucuk\b/.test(ac.className) && !ac.hasAttribute("data-birincil"), "amber yok");
    assert.equal(ac.getAttribute("aria-describedby"), mt.id);
    const dg = L[0].querySelector(".avp-proje-diger-ac"), pn = L[0].querySelector(".ck-acilir__panel");
    assert.ok(dg.hasAttribute("data-ck-acilir") && dg.hasAttribute("data-ck-acilir-liste"));
    assert.equal(dg.getAttribute("aria-controls"), pn.id); assert.equal(pn.hidden, true);
    assert.equal(dg.getAttribute("aria-label"), (EN ? "More actions: " : "Diğer işlemler: ") + "ılık süt", "görünür ad erişilebilir adın başında (2.5.3)");
    const sil = L[0].querySelector(".avp-proje-sil");
    assert.equal(sil.className, "ck-acilir__oge ck-acilir__oge--tehlike avp-proje-sil"); assert.equal(metin(sil), M.sil);
    assert.equal(govde.querySelectorAll("[data-birincil]").length, 0, "dolu listede amber yok (tek birincil formda)");
    assert.deepEqual(D.duyurlar.slice(-1), [PJ.METIN[EN ? "en" : "tr"].yuklendi.replace("{n}", "3")]);
  }
});

test("boş: ck-durum 'Henüz Pro videon yok' + tek birincil 'Pro video başlat' (forma döner, odak istemde); hata: ck-durum--hata + Kod VP-LST + Yeniden dene (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    const B = kur({ EN, liste: () => Promise.resolve({ isler: [], imlec: null }) });
    B.P.goster(); await bekle();
    const k = B.govde.querySelector(".avp-proje-durum");
    assert.ok(k.classList.contains("ck-durum") && !k.hidden);
    assert.equal(metin(k.querySelector(".ck-durum__baslik")), M.bosB); assert.equal(metin(k.querySelector(".ck-durum__metin")), M.bosM);
    const b = B.govde.querySelectorAll("[data-birincil]");
    assert.equal(b.length, 1); assert.equal(metin(b[0]), M.bosEylem); assert.ok(b[0].className.includes("btn-ana"));
    b[0].click(); assert.deepEqual(B.D.forma, [true]);
    let n = 0;
    const H = kur({ EN, liste: () => (++n === 1 ? Promise.reject({ kod: "ag", http: 0 }) : Promise.resolve({ isler: [satir(1)], imlec: null })) });
    H.P.goster(); await bekle();
    const h = H.govde.querySelector(".ck-durum--hata");
    assert.ok(h && h.classList.contains("avp-proje-durum"));
    assert.deepEqual(H.D.durumlar[0], { tur: "hata", m: { baslik: M.hataB, metin: M.hataM, http: 0 }, kod: "liste" });
    assert.equal(metin(h.querySelector(".ck-durum__kod")), "Kod: VP-LST");
    assert.equal(h.querySelectorAll("[role]").length, 0, "kutu rolsüz: cümle iki canlı bölgeden okunmaz (inceleme 3)");
    assert.equal(H.D.duyurlar.filter(x => x.startsWith(M.hataB)).length, 1, "hata bir kez duyurulur");
    assert.equal(H.govde.querySelector(".avp-projeler-liste").getAttribute("aria-busy"), null, "iskelet asılı kalmaz");
    h.querySelector(".ck-durum__eylem .btn").click(); await bekle();
    assert.equal(satirlar(H.govde).length, 1, "Yeniden dene listeyi getirdi");
    assert.equal(H.govde.querySelector(".ck-durum--hata"), null);
  }
});

test("Sil: onaysız; satır gizlenir, odak sonraki satırın Aç'ında, CK.toast 'Video silindi · Geri al'; /pro/sil toast kapanınca (data-cikis); Geri al satırı geri getirir, istek yok (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    const yok = new Set();   // sahte sunucu: silinen iş listeden düşer
    const { P, D, govde, doc } = kur({ EN, liste: () => Promise.resolve({ isler: [satir(1), satir(2), satir(3)].filter(x => !yok.has(x.is_id)), imlec: null }),
      sil: id => { yok.add(id); return Promise.resolve({ is_id: id, silindi: true }); } });
    P.goster(); await bekle();
    let L = satirlar(govde);
    L[0].querySelector(".avp-proje-sil").click();
    assert.equal(L[0].hidden, true);
    assert.equal(doc.activeElement, L[1].querySelector(".avp-proje-ac"), "odak sonraki satırda");
    assert.equal(D.toastlar.length, 1);
    assert.equal(D.toastlar[0].o.metin, M.silindi); assert.equal(D.toastlar[0].o.eylem, M.geriAl);
    assert.equal(D.toastlar[0].o.sure, undefined, "kit eylemli toast'u kendiliğinden kapatmaz (sayaç yok)");
    assert.deepEqual(D.silinen, [], "toast açıkken istek yok");
    D.toastlar[0].o.eylemFn();   // Geri al
    assert.equal(L[0].hidden, false); assert.equal(doc.activeElement, L[0].querySelector(".avp-proje-ac"));
    assert.deepEqual(D.duyurlar.slice(-1), [M.geriAlindi]);
    D.toastlar[0].el.setAttribute("data-cikis", ""); D.mo[0].cb();   // toast kapanır
    assert.deepEqual(D.silinen, [], "geri alınan iş silinmez");
    /* ikinci satır sil → toast kapanınca gider; satır DOM'dan kalkar */
    L[1].querySelector(".avp-proje-sil").click();
    D.toastlar[1].el.setAttribute("data-cikis", ""); D.mo[1].cb();
    assert.deepEqual(D.silinen, [[IS(2), undefined]]);
    await bekle();
    assert.equal(satirlar(govde).length, 2);
    assert.equal(D.mo[1].kopuk, true, "gözlemci bırakıldı");
    /* yeniden yüklemede bekleyen (gizli) satır görünmez */
    L = satirlar(govde);
    L[1].querySelector(".avp-proje-sil").click();
    P.goster(); await bekle();
    assert.deepEqual(satirlar(govde).map(x => x.getAttribute("data-is")), [IS(1)], "silinmek üzere bekleyen iş listede yok");
  }
});

test("Sil: son görünür satır silinince boş durum; 409 suruyor 60 sn arayla en çok 6 kez yeniden denenir; başka hatada satır geri gelir + hata toast'u", async () => {
  const M = PJ.METIN.tr;
  let cevap = () => Promise.reject({ kod: "suruyor", http: 409 });
  const { P, D, govde } = kur({ liste: () => Promise.resolve({ isler: [satir(1)], imlec: null }), sil: () => cevap() });
  P.goster(); await bekle();
  const li = satirlar(govde)[0];
  li.querySelector(".avp-proje-sil").click();
  assert.equal(metin(govde.querySelector(".avp-proje-durum .ck-durum__baslik")), M.bosB, "son satır: boş durum hemen");
  D.toastlar[0].el.setAttribute("data-cikis", ""); D.mo[0].cb();
  for (let i = 0; i < 6; i++) { await bekle(); assert.equal(D.zaman.length, i + 1, "yeniden deneme kuruldu " + i); assert.equal(D.zaman[i].ms, 60000); D.zaman[i].fn(); }
  await bekle();
  assert.equal(D.silinen.length, 7, "ilk + 6 yeniden deneme");
  assert.equal(li.hidden, false, "6 denemeden sonra satır geri geldi");
  assert.equal(D.toastlar[1].o.metin, M.silHata); assert.equal(D.toastlar[1].o.tur, "hata");
  /* başka hata: hemen geri */
  cevap = () => Promise.reject({ kod: "server", http: 500 });
  const K = kur({ liste: () => Promise.resolve({ isler: [satir(1), satir(2)], imlec: null }), sil: () => cevap() });
  K.P.goster(); await bekle();
  const l2 = satirlar(K.govde)[1];
  l2.querySelector(".avp-proje-sil").click();
  K.D.toastlar[0].el.setAttribute("data-cikis", ""); K.D.mo[0].cb(); await bekle();
  assert.equal(l2.hidden, false); assert.equal(K.D.zaman.length, 0);
  /* kit yoksa geri al yok: hemen gider (onay yine yok) */
  const Y = kur({ kitYok: true, liste: () => Promise.resolve({ isler: [satir(1), satir(2)], imlec: null }) });
  Y.P.goster(); await bekle();
  satirlar(Y.govde)[0].querySelector(".avp-proje-sil").click();
  assert.deepEqual(Y.D.silinen, [[IS(1), undefined]]);
});

test("Sil: sayfadan çıkışta bekleyen silmeler keepalive ile gider; sürücü 404'ü başarı sayar (vpux213 a; sürücü testinde)", async () => {
  const { P, D, govde } = kur({ liste: () => Promise.resolve({ isler: [satir(1), satir(2)], imlec: null }) });
  P.goster(); await bekle();
  satirlar(govde)[0].querySelector(".avp-proje-sil").click();
  assert.equal(D.dinle.pagehide.length, 1);
  D.dinle.pagehide[0]();
  assert.deepEqual(D.silinen, [[IS(1), { keepalive: true }]]);
  const SR = oku("assets/aivideo-pro-surucu.js");
  assert.ok(SR.includes("catch (e) { if (!yokMu(e)) throw e; }"), "sil: 404 başarı");
});

test("Aç: uyumlu kabuk → /pro/is → yerel yeniden çizim (ac(r), liste başlığı yedek); eski kabuk → istek yok, 'eski sürüm' durumu + Projelere dön; yeni kabuk → Sayfayı yenile (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    const isler = [satir(1), satir(2, { kabuk: "kp0?v=1", baslik: "Eski video" }), satir(3, { kabuk: "kp1?v=7" }), satir(4, { kabuk: null })];
    const { P, D, govde, doc } = kur({ EN, liste: () => Promise.resolve({ isler, imlec: null }) });
    P.goster(); await bekle();
    let L = satirlar(govde);
    const ac = L[0].querySelector(".avp-proje-ac");
    ac.click();
    assert.equal(ac.getAttribute("aria-busy"), "true"); assert.equal(metin(ac), M.aciliyor);
    await bekle(); await bekle();
    assert.deepEqual(D.sonucCagri, [IS(1)]);
    assert.equal(D.acilan.length, 1); assert.equal(D.acilan[0].is_id, IS(1)); assert.equal(D.acilan[0].liste_baslik, "Kahve mi çay mı 1");
    assert.equal(D.acilan[0].liste_surum, 1, "vpux210 inceleme 4: Aç sürüm numarasını taşır (zincirsiz iş 1)");
    /* kabuk null (eski iş) uyumlu */
    P.goster(); await bekle();
    satirlar(govde)[3].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
    assert.equal(D.acilan.length, 2, "kabuk kaydı olmayan iş açılır");
    /* eski kabuk: istek yok */
    P.goster(); await bekle();
    satirlar(govde)[1].querySelector(".avp-proje-ac").click();
    assert.equal(D.sonucCagri.length, 2, "eski kabukta /pro/is çağrılmaz");
    const u = govde.querySelector(".avp-proje-surum-kutu");
    assert.equal(metin(u.querySelector(".ck-uyari__baslik")), M.eskiB);
    assert.equal(doc.activeElement, u.querySelector(".ck-uyari__baslik"));
    /* inceleme 4: dönüş tek (üstte btn-metin), video adı kutunun üstünde, kutunun eylemi metnin söylediği çare: "Pro video başlat" */
    assert.equal(govde.querySelectorAll(".btn").filter(b => metin(b) === M.projelereDon).length, 1, "tek 'Projelere dön'");
    const ad = govde.querySelector(".avp-proje-eski-ad");
    assert.equal(metin(ad), "Eski video");
    assert.ok(ad.compareDocumentPosition(u) & 4, "ad kutunun üstünde");
    const eb = govde.querySelectorAll("[data-birincil]");
    assert.equal(eb.length, 1); assert.equal(metin(eb[0]), M.eskiEylem); assert.ok(eb[0].className.includes("btn-ana"));
    eb[0].click(); assert.deepEqual(D.forma, [true], "form, odak istemde");
    govde.querySelector(".avp-geri-git").click(); await bekle();
    assert.ok(govde.querySelector(".avp-projeler-liste"), "Projelere dön");
    assert.equal(doc.activeElement, satirlar(govde)[1].querySelector(".avp-proje-ac"), "dönüşte odak açılan satırda");
    /* yeni kabuk: Sayfayı yenile birincil */
    satirlar(govde)[2].querySelector(".avp-proje-ac").click();
    const y = govde.querySelector(".avp-proje-surum-kutu");
    assert.equal(metin(y.querySelector(".ck-uyari__baslik")), M.yeniB);
    const yb = govde.querySelectorAll("[data-birincil]");
    assert.equal(yb.length, 1); assert.equal(metin(yb[0]), M.yenile);
    assert.equal(govde.querySelectorAll(".btn").filter(b => metin(b) === M.projelereDon).length, 1, "yeni sürümde de tek dönüş");
    yb[0].click(); assert.equal(D.yenilendi, 1);
  }
  /* /pro/is'ten dönen kabuk da denetlenir */
  const S = kur({ sonuc: id => Promise.resolve({ is_id: id, durum: "bitti", proje: {}, sahneler: [], kabuk_surum: "kp0?v=1" }) });
  S.P.goster(); await bekle();
  satirlar(S.govde)[0].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
  assert.equal(S.D.acilan.length, 0); assert.ok(S.govde.querySelector(".avp-proje-surum-kutu"));
});

test("Aç: başka cihazda silinmiş iş (404) → satır düşer, kayıt unutulur, yumuşak bilgi (VP-404 'bu hesapta açık değil' yok); başka hata → hata toast'u, satır kalır (vpux213 b)", async () => {
  const M = PJ.METIN.tr;
  let red = { kod: "not_found", http: 404 };
  const { P, D, govde, doc } = kur({ liste: () => Promise.resolve({ isler: [satir(1), satir(2)], imlec: null }), sonuc: () => Promise.reject(red) });
  P.goster(); await bekle();
  satirlar(govde)[0].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
  assert.deepEqual(satirlar(govde).map(x => x.getAttribute("data-is")), [IS(2)]);
  assert.deepEqual(D.unutulan, [IS(1)]);
  assert.equal(D.toastlar[0].o.metin, M.yok); assert.equal(D.toastlar[0].o.tur, "bilgi");
  assert.equal(doc.activeElement, satirlar(govde)[0].querySelector(".avp-proje-ac"));
  assert.ok(!/VP-404|açık değil/.test(JSON.stringify(D.toastlar.map(t => t.o)) + govde.textContent));
  red = { kod: "ag", http: 0 };
  const b = satirlar(govde)[0].querySelector(".avp-proje-ac");
  b.click(); await bekle(); await bekle();
  assert.equal(satirlar(govde).length, 1); assert.equal(D.toastlar[1].o.metin, M.acHata);
  assert.equal(b.getAttribute("aria-busy"), null, "düğme eski hâline döner"); assert.equal(metin(b), M.ac);
});

test("vpux214 inceleme 1: Projeler'den çıkıldıktan sonra gelen liste/açma yanıtı formda duyuru yapmaz, durum kutusu kurmaz, odağı almaz", async () => {
  for (const sonucu of ["hata", "dolu"]) {
    let coz, red;
    const { P, D, govde, doc } = kur({ liste: () => new Promise((a, b) => { coz = a; red = b; }) });
    P.goster(); await bekle();
    govde.textContent = "";   // arayüz forma() → temizle(): Projeler kökü DOM'dan kalkar (PJ.kapat çağrılmasa da)
    const f = doc.createElement("p"); govde.appendChild(f); f.focus();
    const n = D.duyurlar.length;
    if (sonucu === "hata") red({ kod: "ag", http: 0 }); else coz({ isler: [satir(1)], imlec: null });
    await bekle();
    assert.equal(D.duyurlar.length, n, sonucu + ": duyuru yok");
    assert.equal(D.durumlar.length, 0, sonucu + ": durum kutusu kurulmaz (formun odak hedefi ezilmez)");
    assert.equal(doc.activeElement, f, sonucu);
  }
  /* Aç'tan sonra ekrandan çıkıldı: geç 404/hata toast'u yok */
  let red2;
  const A = kur({ sonuc: () => new Promise((a, b) => { red2 = b; }) });
  A.P.goster(); await bekle();
  satirlar(A.govde)[0].querySelector(".avp-proje-ac").click(); await bekle();
  A.govde.textContent = "";
  red2({ kod: "not_found", http: 404 }); await bekle();
  assert.equal(A.D.toastlar.length, 0); assert.equal(A.D.unutulan.length, 0);
});

test("vpux214 inceleme 5/9: EN tekil 'Projects loaded: 1 video.'; liste hatası metni duruma göre (ağ → bağlantı, 401 → oturum, 5xx/migration_pending → şu an); yalnız not_found kodu silinmiş sayılır", async () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    const T = kur({ EN, liste: () => Promise.resolve({ isler: [satir(1)], imlec: null }) });
    T.P.goster(); await bekle();
    assert.equal(T.D.duyurlar.slice(-1)[0], M.yuklendi1);
    for (const [h, m] of [[{ kod: "ag", http: 0 }, M.hataM], [{ kod: "login_required", http: 401 }, M.hataOturum], [{ kod: "migration_pending", http: 503 }, M.hataSunucu], [{ kod: "server", http: 500 }, M.hataSunucu]]) {
      const H = kur({ EN, liste: () => Promise.reject(h) });
      H.P.goster(); await bekle();
      assert.equal(H.D.durumlar[0].m.metin, m, h.kod);
      assert.equal(H.D.duyurlar.slice(-1)[0], M.hataB + ". " + m, h.kod);
    }
  }
  assert.equal(PJ.METIN.en.yuklendi1, "Projects loaded: 1 video.");
  /* 404 ama başka kod (ör. kapı/eski uç): satır düşmez, hata toast'u */
  const K = kur({ sonuc: () => Promise.reject({ kod: "server", http: 404 }) });
  K.P.goster(); await bekle();
  satirlar(K.govde)[0].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
  assert.equal(satirlar(K.govde).length, 2); assert.equal(K.D.toastlar[0].o.metin, PJ.METIN.tr.acHata);
});

test("Daha fazla göster: imleç varsa görünür; basınca liste(imlec), yeni satırlar eklenir, odak ilk yenide; imleç bitince gizlenir", async () => {
  const { P, D, govde, doc } = kur({ liste: im => Promise.resolve(im ? { isler: [satir(3)], imlec: null } : { isler: [satir(1), satir(2)], imlec: "c1" }) });
  P.goster(); await bekle();
  const d = govde.querySelector(".avp-proje-daha");
  assert.equal(d.hidden, false); assert.ok(d.className.includes("btn-cizgi"));
  d.click(); await bekle();
  assert.deepEqual(D.listeCagri, [undefined, "c1"]);
  assert.equal(satirlar(govde).length, 3);
  assert.equal(doc.activeElement, satirlar(govde)[2].querySelector(".avp-proje-ac"));
  assert.equal(d.hidden, true);
});

test("dosya: satır içi stil / HTML dizgisi yok, kit sınıfları belgeyle aynı; CSS bölümü yalnız .avp- seçicileri, amber/z-index/important yok", () => {
  const J = oku("assets/aivideo-pro-projeler.js"), C = oku("assets/aivideo-pro.css");
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\b|style=/.test(J));
  const KD = oku("../../kit/panel/bilesenler.md") + oku("../../kit/panel/bilesenler.css");   // kit belgesi + kit stili (dosyalar değişmez)
  for (const k of ["ck-acilir", "ck-acilir__panel", "ck-acilir__liste", "ck-acilir__oge--tehlike", "data-ck-acilir-liste", "ck-durum__baslik", "ck-durum__eylem", "ck-iskelet--metin", "ck-rozet", "ck-yardim"]) {
    assert.ok(J.includes(k), k);
    assert.ok(KD.includes(k), "kitte var: " + k);
  }
  const i = C.indexOf("/* ---------- vpux214 (p34)");
  assert.ok(i > 0 && C.trimEnd().endsWith(C.slice(i).trimEnd()), "bölüm dosya sonunda");
  const b = C.slice(i).replace(/\/\*[^]*?\*\//g, "");
  assert.ok(!/z-index|!important|url\(|accent|amber|#ffb71b/i.test(b));
  for (const r of b.split("}").map(x => x.split("{")[0].trim()).filter(x => x && !x.startsWith("@"))) for (const s of r.replace(/^@media[^{]*\{/, "").split(",")) assert.ok(/\.avp-|#avp-/.test(s), "seçici .avp-: " + s);
});

test("vpux210 inceleme 4: Aç, satırdaki 'Sürüm n' rozetiyle aynı numarayı (kaynak_is zinciri + 1) liste_surum olarak sonuca taşır", async () => {
  const isler = [satir(3, { kaynak_is: IS(2) }), satir(2, { kaynak_is: IS(1) }), satir(1)];
  const { P, D, govde } = kur({ liste: () => Promise.resolve({ isler, imlec: null }) });
  P.goster(); await bekle();
  satirlar(govde)[0].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
  assert.equal(D.acilan.length, 1);
  assert.equal(D.acilan[0].is_id, IS(3));
  assert.equal(D.acilan[0].liste_surum, 3);
  assert.equal(PJ.surumNo(isler[0], { [IS(2)]: isler[1], [IS(1)]: isler[2] }), 3, "rozetle aynı kural");
});

// ---- vpux34 (YOL vpux34-3/4): süren işler — rozet, Aç → devam, Sil yalnız bitti/taslak/tur ----
test("vpux34 saf (vpux37 metni): surenEtiket — tur 'İzlenebilir · kalite turu 3/4 bekliyor' (sıradaki tur; tur_max yoksa sayısız, taşma kırpılır), yonetmen/sahne 'Hazırlanıyor', bitmiş iş ''; meta süren işte durum yazmaz; yönetmendeki işin adı 'Yeni Pro video' (TR/EN)", () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    assert.equal(PJ.surenEtiket({ durum: "tur", tur_no: 2 }, EN, 4), EN ? "Ready to watch · quality round 3/4 pending" : "İzlenebilir · kalite turu 3/4 bekliyor");
    assert.equal(PJ.surenEtiket({ durum: "tur", tur_no: 0 }, EN, 4), EN ? "Ready to watch · quality round 1/4 pending" : "İzlenebilir · kalite turu 1/4 bekliyor");
    assert.equal(PJ.surenEtiket({ durum: "tur", tur_no: 9 }, EN, 4), EN ? "Ready to watch · quality round 4/4 pending" : "İzlenebilir · kalite turu 4/4 bekliyor");
    assert.equal(PJ.surenEtiket({ durum: "tur", tur_no: 2 }, EN, 0), M.durumTurSayisiz);
    for (const durum of ["yonetmen", "sahne"]) assert.equal(PJ.surenEtiket({ durum }, EN, 4), M.durumHazirlik);
    for (const durum of ["bitti", "taslak", "ariza"]) assert.equal(PJ.surenEtiket({ durum }, EN, 4), "");
    const mt = PJ.metaParca(satir(1, { durum: "tur" }), EN, null, SIMDI);
    assert.ok(!mt.includes(M.durumHazir) && mt[0] === "ikili_sec", "süren işte 'Hazır' yazılmaz: " + mt.join(" · "));
    assert.equal(PJ.adYaz({ durum: "yonetmen", baslik: null }, EN), M.adPlan);
    assert.equal(PJ.adYaz({ durum: "sahne", baslik: "" }, EN), M.adYok);
    assert.ok(!/[{}]/.test(M.durumHazirlik + M.durumTurSayisiz + M.adPlan));
  }
  assert.deepEqual(Object.keys(PJ.METIN.tr).sort(), Object.keys(PJ.METIN.en).sort(), "TR/EN anahtar paritesi");
  assert.deepEqual([...PJ.SUREN], ["yonetmen", "sahne", "tur"]);
  assert.deepEqual([...PJ.SILINIR], ["bitti", "taslak", "tur"]);
});

test("vpux34 parite: istemci SUREN/SILINIR = sunucu ACIK_DURUM/SIL_DURUM (aivideo-pro-is.js kaynağından)", () => {
  const W = readFileSync(new URL("./aivideo-pro-is.js", import.meta.url), "utf8");
  const dizi = ad => JSON.parse(new RegExp("export const " + ad + " = Object\\.freeze\\((\\[[^\\]]*\\])\\)").exec(W)[1]);
  assert.deepEqual([...PJ.SUREN], dizi("ACIK_DURUM"));
  assert.deepEqual([...PJ.SILINIR], dizi("SIL_DURUM"));
});

test("vpux34 dolu: süren satırda meta başında kit bilgi rozeti (ck-rozet--bilgi), Aç aynı (btn-cizgi, amber yok); plan/sahne satırında Diğer › Sil yok, 'tur' satırında var (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const isler = [satir(1, { durum: "yonetmen", baslik: null, proje_bicim: null, tur_no: 0 }), satir(2, { durum: "sahne", tur_no: 0 }), satir(3, { durum: "tur", tur_no: 2 }), satir(4)];
    const { P, govde } = kur({ EN, liste: () => Promise.resolve({ isler, imlec: null, saklama_gun: 30, tur_max: 4 }) });
    P.goster(); await bekle();
    const L = satirlar(govde), M = PJ.METIN[EN ? "en" : "tr"];
    assert.equal(L.length, 4);
    const rz = L.map(li => li.querySelector(".avp-proje-suren"));
    assert.equal(metin(rz[0]), M.durumHazirlik); assert.equal(metin(rz[1]), M.durumHazirlik);
    assert.equal(metin(rz[2]), EN ? "Ready to watch · quality round 3/4 pending" : "İzlenebilir · kalite turu 3/4 bekliyor");
    assert.equal(rz[3], null, "bitmiş işte rozet yok");
    assert.equal(rz[2].className, "ck-rozet ck-rozet--bilgi avp-proje-suren");
    assert.equal(rz[2].parentNode.className, "avp-proje-meta", "rozet meta satırında (Aç'ın aria-describedby'ı okur)");
    assert.ok(metin(L[2].querySelector(".avp-proje-meta")).startsWith(metin(rz[2]) + " · "), metin(L[2].querySelector(".avp-proje-meta")));
    assert.equal(metin(L[0].querySelector(".avp-proje-ad")), M.adPlan);
    assert.deepEqual(L.map(li => !!li.querySelector(".avp-proje-diger-ac")), [false, false, true, true]);
    assert.deepEqual(L.map(li => !!li.querySelector(".avp-proje-ac")), [true, true, true, true]);
    assert.equal(govde.querySelectorAll("[data-birincil]").length, 0, "amber yok");
  }
});

test("vpux34 Aç: süren iş (sonuc bitmedi) → o.devam(is_id) (bekleme ekranı arayüzde; tarayıcı kaydı gerekmez), hata toast'u yok; devam kancası yoksa (eski arayüz) eski toast", async () => {
  const x = satir(1, { durum: "tur", tur_no: 2 });
  const k = kur({ liste: () => Promise.resolve({ isler: [x], imlec: null, tur_max: 4 }), sonuc: id => Promise.resolve({ is_id: id, bitmedi: true, durum: "tur" }) });
  k.P.goster(); await bekle();
  satirlar(k.govde)[0].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
  assert.deepEqual(k.D.sonucCagri, [x.is_id]);
  assert.deepEqual(k.D.devam, [x.is_id]);
  assert.equal(k.D.acilan.length, 0);
  assert.equal(k.D.toastlar.length, 0);
  const e = kur({ devamYok: true, liste: () => Promise.resolve({ isler: [x], imlec: null }), sonuc: id => Promise.resolve({ is_id: id, bitmedi: true }) });
  e.P.goster(); await bekle();
  satirlar(e.govde)[0].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
  assert.equal(e.D.toastlar.length, 1);
  assert.equal(e.D.toastlar[0].o.metin, PJ.METIN.tr.acHata);
  // eski sürüm kabuklu süren iş: devam yok, eski sürüm durumu (çizilemez)
  const s = kur({ liste: () => Promise.resolve({ isler: [{ ...x, kabuk: "kp0?v=1" }], imlec: null }) });
  s.P.goster(); await bekle();
  satirlar(s.govde)[0].querySelector(".avp-proje-ac").click(); await bekle();
  assert.deepEqual(s.D.devam, []); assert.deepEqual(s.D.sonucCagri, []);
});

test("vpux34 Sil: 'tur' satırı Diğer › Sil ile silinir (Geri al toast'u, /pro/sil toast kapanınca)", async () => {
  const x = satir(1, { durum: "tur", tur_no: 1 });
  const { P, D, govde } = kur({ liste: () => Promise.resolve({ isler: [x, satir(2)], imlec: null, tur_max: 4 }) });
  P.goster(); await bekle();
  const li = satirlar(govde)[0];
  li.querySelector(".avp-proje-sil").click();
  assert.equal(li.hidden, true);
  assert.equal(D.toastlar.at(-1).o.metin, PJ.METIN.tr.silindi);
  D.toastlar.at(-1).el.setAttribute("data-cikis", ""); D.mo.at(-1).cb();
  await bekle();
  assert.deepEqual(D.silinen.map(z => z[0]), [x.is_id]);
});

test("vpux34 dosya: AR devam kancası ve sürücü devam(is_id) birbirine bağlı; Projeler satırı yeni kit sınıfı kitte var", () => {
  const A = oku("assets/aivideo-pro-arayuz.js"), J = oku("assets/aivideo-pro-projeler.js");
  assert.ok(A.includes("devam: id => devamEt(id, true)"), "vpux37 inceleme 5: Projeler'in Aç'ı işaretli");
  assert.ok(A.includes("const devamEt = (is_id, proje) => calis(() => { kosuProje = !!proje; return surucu.devam(is_id); }"));
  assert.ok(J.includes("typeof o.devam === 'function'"));
  const KD = oku("../../kit/panel/bilesenler.md") + oku("../../kit/panel/bilesenler.css");
  for (const k of ["ck-rozet--bilgi"]) { assert.ok(J.includes(k)); assert.ok(KD.includes(k), "kitte var: " + k); }
});

test("vpux37 PJ: 'tur' işi izlenebilir — rozet 'İzlenebilir · kalite turu n/m bekliyor' (n = sıradaki tur: kartın 'Kalite turları sürüyor · n/m' sayımı; inceleme 3), sayısızı 'İzlenebilir · kalite turları bekliyor'; kalite iddiası yok; Aç sürdürür (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const M = PJ.METIN[EN ? "en" : "tr"];
    assert.equal(M.durumTur, EN ? "Ready to watch · quality round {n}/{m} pending" : "İzlenebilir · kalite turu {n}/{m} bekliyor");
    assert.equal(M.durumTurSayisiz, EN ? "Ready to watch · quality rounds pending" : "İzlenebilir · kalite turları bekliyor");
    for (const t of [M.durumTur, M.durumTurSayisiz]) assert.ok(!/Kalite kontrolünden|Passed the quality|geçti|passed|Hazır\b|Ready\b(?! to watch)/.test(t), "dürüstlük: " + t);
    assert.equal(PJ.surenEtiket({ durum: "tur", tur_no: 1 }, EN, 3), EN ? "Ready to watch · quality round 2/3 pending" : "İzlenebilir · kalite turu 2/3 bekliyor", "kartla aynı sayım (1 tur bitti → 2/3)");
    assert.equal(PJ.surenEtiket({ durum: "sahne" }, EN, 3), M.durumHazirlik, "sahneler sürerken izlenebilir denmez");
    assert.equal(PJ.surenEtiket({ durum: "yonetmen" }, EN, 3), M.durumHazirlik);
  }
  const J = oku("assets/aivideo-pro-projeler.js");
  assert.ok(J.includes("vpux37 (?v=p8"), "başlık notu");
  const x = satir(1, { durum: "tur", tur_no: 1 });
  const k = kur({ liste: () => Promise.resolve({ isler: [x], imlec: null, tur_max: 3 }), sonuc: id => Promise.resolve({ is_id: id, bitmedi: true, durum: "tur" }) });
  k.P.goster(); await bekle();
  const rz = satirlar(k.govde)[0].querySelector(".ck-rozet--bilgi");
  assert.ok(rz && /İzlenebilir · kalite turu 2\/3 bekliyor/.test(rz.textContent));
  satirlar(k.govde)[0].querySelector(".avp-proje-ac").click(); await bekle(); await bekle();
  assert.deepEqual(k.D.devam, [x.is_id], "Aç: sürücü devam (sonuç 'ara' olayıyla hemen açılır)");
});

/* ---------- açık hatalar Paket 2 (4): Projeler'den çıkıp dönünce Geri al / silme hatası yeni listede görünür ---------- */
const liste3 = () => Promise.resolve({ isler: [satir(1), satir(2), satir(3)], imlec: null });
const silBas = (k, i) => satirlar(k.govde)[i].querySelector(".avp-proje-sil").click();
const kapsar = k => k.govde.querySelector(".avp-projeler") && gorunen(k.govde).map(x => x.getAttribute("data-is"));

test("hata2 Projeler: sil, çık, dön, Geri al → satır yeni listede görünür, odak o satırın Aç'ında, 'geri alındı' duyurulur, silme gitmez (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const k = kur({ EN, liste: liste3 });
    k.P.goster(); await bekle(); silBas(k, 1);
    k.P.kapat(); k.govde.textContent = "";
    k.P.goster(); await bekle();
    assert.deepEqual(kapsar(k), [IS(1), IS(3)], "geri alınana kadar gizli");
    k.D.toastlar[0].o.eylemFn(); await bekle(); await bekle();
    assert.deepEqual(kapsar(k), [IS(1), IS(2), IS(3)]);
    assert.equal(k.doc.activeElement, satirlar(k.govde)[1].querySelector(".avp-proje-ac"));
    assert.equal(k.D.duyurlar.at(-1), k.P.M.geriAlindi);
    assert.equal(k.D.silinen.length, 0);
  }
});

test("hata2 Projeler: tek proje silinip dönülünce Geri al boş durumu kaldırır; yeni liste daha yüklenirken Geri al da satırı getirir", async () => {
  const k = kur({ liste: () => Promise.resolve({ isler: [satir(1)], imlec: null }) });
  k.P.goster(); await bekle(); silBas(k, 0); k.P.kapat(); k.P.goster(); await bekle();
  assert.equal(k.govde.querySelector(".avp-proje-durum").hidden, false, "boş durum");
  k.D.toastlar[0].o.eylemFn(); await bekle(); await bekle();
  assert.equal(gorunen(k.govde).length, 1); assert.equal(k.govde.querySelector(".avp-proje-durum").hidden, true);
  const y = kur({ liste: liste3 });
  y.P.goster(); await bekle(); silBas(y, 0); y.P.goster();
  y.D.toastlar[0].o.eylemFn(); await bekle(); await bekle();
  assert.deepEqual(kapsar(y), [IS(1), IS(2), IS(3)]);
});

test("hata2 Projeler: Geri al formdayken ekran kurmaz, odağı almaz; satır daha sonraki sayfadaysa odak başlıkta", async () => {
  const k = kur({ liste: liste3 });
  k.P.goster(); await bekle(); silBas(k, 1); k.P.kapat(); k.govde.textContent = "";
  k.doc.activeElement = null; const n = k.D.listeCagri.length;
  k.D.toastlar[0].o.eylemFn(); await bekle();
  assert.equal(k.D.listeCagri.length, n); assert.equal(k.doc.activeElement, null); assert.equal(k.D.duyurlar.at(-1), k.P.M.geriAlindi);
  k.P.goster(); await bekle(); assert.deepEqual(kapsar(k), [IS(1), IS(2), IS(3)]);
  let ilk = true;
  const s = kur({ liste: () => { const r = ilk ? [satir(1), satir(2)] : [satir(1)]; ilk = false; return Promise.resolve({ isler: r, imlec: "x" }); } });
  s.P.goster(); await bekle(); silBas(s, 1); s.P.goster(); await bekle();
  s.D.toastlar[0].o.eylemFn(); await bekle(); await bekle();
  assert.equal(s.doc.activeElement, s.govde.querySelector(".avp-projeler-baslik"));
});

test("hata2 Projeler: sil, çık, dön, silme hatası → satır yeni listede geri gelir, odak kaymaz; aynı ekranda boş durum satırla birlikte kalmaz", async () => {
  const k = kur({ liste: liste3, sil: () => Promise.reject({ kod: "server", http: 500 }) });
  k.P.goster(); await bekle(); silBas(k, 1); k.P.goster(); await bekle();
  const ac = satirlar(k.govde)[1].querySelector(".avp-proje-ac"); ac.focus();
  k.D.toastlar[0].el.setAttribute("data-cikis", ""); k.D.mo[0].cb(); await bekle(); await bekle(); await bekle();
  assert.deepEqual(kapsar(k), [IS(1), IS(2), IS(3)]);
  assert.equal(k.D.toastlar.at(-1).o.tur, "hata");
  assert.equal(k.doc.activeElement, satirlar(k.govde)[2].querySelector(".avp-proje-ac"), "odak bulunduğu satırda (3. proje) kalır");
  const t = kur({ liste: () => Promise.resolve({ isler: [satir(1)], imlec: null }), sil: () => Promise.reject({ kod: "server", http: 500 }) });
  t.P.goster(); await bekle(); silBas(t, 0);
  t.D.toastlar[0].el.setAttribute("data-cikis", ""); t.D.mo[0].cb(); await bekle(); await bekle();
  assert.equal(gorunen(t.govde).length, 1); assert.equal(t.govde.querySelector(".avp-proje-durum").hidden, true);
});

/* hata4: silme hatası yüklü sayfaları sıfırlamaz. Sunucu sırası olusturma DESC, is_id DESC; imleç "<olusturma>_<is_id>". */
const imlecOf = i => (SIMDI - i * 3600e3) + "_" + IS(i);
const sayfali = im => { const b = im ? (im === imlecOf(2) ? 3 : 5) : 1; return Promise.resolve({ isler: [satir(b), satir(b + 1)], imlec: b < 5 ? imlecOf(b + 1) : null }); };
const silDus = async k => { k.D.toastlar[0].el.setAttribute("data-cikis", ""); k.D.mo[0].cb(); await bekle(); await bekle(); await bekle(); };
const dahaBas = async k => { k.govde.querySelector(".avp-proje-daha").click(); await bekle(); await bekle(); };
const ret = () => Promise.reject({ kod: "server", http: 500 });

test("hata4 Projeler: silme hatası yüklenen sayfaları korur, satır kendi yerine döner; ek istek yok, odak ve kaydırma yerinde", async () => {
  for (const n of [0, 1, 3]) {   // ilk satır, ilk sayfanın son satırı (imleç satırı), ikinci sayfanın son satırı
    const k = kur({ liste: sayfali, sil: ret });
    k.P.goster(); await bekle(); await dahaBas(k); silBas(k, n);
    k.P.goster(); await bekle(); await dahaBas(k);
    const once = kapsar(k), odak = satirlar(k.govde)[1].querySelector(".avp-proje-ac"), say = k.D.listeCagri.length;
    assert.equal(once.length, 3); odak.focus();
    await silDus(k);
    assert.deepEqual(kapsar(k), [IS(1), IS(2), IS(3), IS(4)], "satır " + n);
    assert.equal(k.D.listeCagri.length, say, "liste yeniden istenmez");
    assert.equal(k.doc.activeElement, odak); assert.equal(odak.isConnected, true);
    assert.equal(k.D.toastlar.at(-1).o.tur, "hata");
    await dahaBas(k); assert.deepEqual(kapsar(k), [IS(1), IS(2), IS(3), IS(4), IS(5), IS(6)], "sonraki sayfa kaldığı yerden, çift satır yok");
  }
});
test("hata4 Projeler: satır henüz yüklenmemiş sayfadaysa araya girmez, o sayfayla gelir; ilk sayfa yüklenirken düşen silme yeni istek açmaz", async () => {
  const k = kur({ liste: sayfali, sil: ret });
  k.P.goster(); await bekle(); await dahaBas(k); silBas(k, 3); k.P.goster(); await bekle();
  await silDus(k); assert.deepEqual(kapsar(k), [IS(1), IS(2)]);
  await dahaBas(k); assert.deepEqual(kapsar(k), [IS(1), IS(2), IS(3), IS(4)]);
  let coz = null, no = 0;
  const y = kur({ liste: im => (++no === 2 ? new Promise(r => { coz = () => r({ isler: [satir(1), satir(2)], imlec: null }); }) : sayfali(im)), sil: ret });
  y.P.goster(); await bekle(); silBas(y, 0); y.P.goster(); await bekle(); await silDus(y);
  assert.equal(y.D.listeCagri.length, 2); coz(); await bekle(); await bekle();
  assert.deepEqual(kapsar(y), [IS(1), IS(2)]);
});
test("hata4 Projeler: üste giren satır görünen yeri kaydırmaz", async () => {
  const k = kur({ liste: sayfali, sil: ret }); const kay = [];
  k.P.goster(); await bekle(); silBas(k, 0); k.P.goster(); await bekle();
  const ul = k.govde.querySelector(".avp-projeler-liste");
  for (const li of ul.children) li.getBoundingClientRect = () => { const i = ul.children.indexOf(li); return { top: i * 80 - 40, bottom: i * 80 + 40 }; };
  k.w.scrollBy = (x, y) => kay.push([x, y]);
  await silDus(k); assert.deepEqual(kay, [[0, 80]]);
});
