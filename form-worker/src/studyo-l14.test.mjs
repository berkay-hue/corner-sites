// node --test src/studyo-l14.test.mjs — 23.12 Stüdyo L14 [ortak] son taslak, yükleme konumu, kayıt satırı (liux YOL §1 L14).
// B1-2: ≤1023'te yükleme kartı en yakın kenara kaydırılır (block:'nearest'; azaltılmış harekette 'auto'), odak taşınmaz.
// B7-1: "Son taslağın …" bilgisi başlığın altında alt yazı (.ck-meta), Temizle başlık satırındaki ⋯ menüsünde (kit .ck-acilir).
// B7-2: Temizle ertelenmiş silme + "Geri al" bildirimi (yalnız yerel kayıt). C1-3/C5-2: yayın kartı olan sayfada (LinkedIn) kayıt satırında
// Planla yok; Planla yalnız Pro/Enterprise planında. N2(a): S.sonMetin (düzenleme/Metni ayarla sonrası kayıt güncellenir, yenileyince gelir).
// B2-1: sonuç görünümünde form düğmesi "Yeni taslaklar yaz". L3 notu: kalıcı bildirim geniş ekranda kayıt satırını örtmez.
// Kabuk fonksiyonları kaynaktan kesilip küçük sahte ortamda çalıştırılır (studyo-l13.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const LI = oku("assets/studyo-linkedin.js");
const LICSS = oku("assets/studyo-linkedin.css");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- son kayıt ortamı: localStorage + depo + sahte sayfa (cfg.temizle / sonUygula) ---- */
function sonOrtam({ toast = true, en = false, gen = 1280, az = false } = {}) {
  const ls = new Map();
  const kayit = { temizle: 0, uygula: [], toast: [], durum: [], goster: [], odak: [], konuOdak: 0, notKaldir: 0, medyaOku: 0, kaydir: [] };
  const belge = { activeElement: null };
  const baslik = { id: "sonuc-baslik", focus() { kayit.odak.push("baslik"); belge.activeElement = this; }, scrollIntoView(o) { kayit.kaydir.push(o); } };
  const D = { mesgul: false, kartVar: true, view: "sonuc", sonKayit: null };
  let toastApi = null;
  const ck = toast ? {
    toast(o) { const el = { isConnected: true, parentNode: {}, attrs: {}, hasAttribute(k) { return k in this.attrs; } }; toastApi = { o, el, kapali: 0, kapat() { this.kapali++; el.isConnected = false; } }; kayit.toast.push(o); return toastApi; },
  } : undefined;
  const cfg = { kind: "linkedin", sonVer: () => ({}), sonAl: () => { kayit.medyaOku++; return { m: "sayfa" }; }, temizle: () => { kayit.temizle++; } };
  const ctx = {
    D, cfg, EN: en, d: belge, azHareket: () => az, JSON, Number, String, Array, Date, Math,
    T: (tr, e) => (en ? e : tr),
    localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) },
    window: { ck, ckOdak: { odakVer: (l) => { kayit.odak.push("odakVer"); l[0].focus(); } }, addEventListener() {}, MutationObserver: undefined, innerWidth: gen },
    $: (s) => (s === "#sonuc-baslik" ? baslik : null), konu: { focus() { kayit.konuOdak++; } },
    sonNotKaldir: () => { kayit.notKaldir++; }, hakemGizle() {}, sonKoru() {}, goster: (v) => { D.view = v; kayit.goster.push(v); }, durum: (m) => kayit.durum.push(m),
    sonUygula: (k) => { kayit.uygula.push(k); D.sonKayit = k; D.kartVar = true; D.view = "sonuc"; return true; },
  };
  const kod = ["function depo(", "function sonAnah(", "function jsonOku(", "function sonAcik(", "function sonMedya(", "var sonDonuk=", "function sonYaz(",
    "function sonSil(", "function sonGuncelle(", "var TASLAK_RE=", "function sonMetin(", "var sonBek=", "function sonBekBitir(", "var gecBek=", "function gecBekBitir(", "function sonDegisti(", "function sonTemizle(", "function baslikOdak(", "function sonGeriAl("]
    .map((b) => kes(KABUK, b)).join("\n");
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.f={sonMetin:sonMetin,sonTemizle:sonTemizle,sonBekBitir:sonBekBitir,sonGeriAl:sonGeriAl,sonSil:sonSil,bek:function(){return sonBek}};", ctx);
  const kayitKur = () => { D.sonKayit = { v: 1, ts: Date.now(), lang: "tr", r: { drafts: [{ type: "hikaye", text: "ilk" }, { type: "liste", text: "iki" }], draft_ids: [11, 12] }, q: {}, media: { m: "eski" } }; ctx.localStorage.setItem("studyo-son-linkedin", JSON.stringify(D.sonKayit)); };
  return { ctx, D, f: ctx.f, ls, kayit, kayitKur, toast: () => toastApi };
}

test("N2(a) sonMetin: sekme metni kayda yazılır, refine kimliği draft_ids'e geçer, sunucu metni yalnız farklıysa saklanır", () => {
  const o = sonOrtam(); o.kayitKur();
  assert.equal(o.f.sonMetin(0, "düzenlendi", 21, "ilk"), true);
  let k = JSON.parse(o.ls.get("studyo-son-linkedin"));
  assert.equal(k.r.drafts[0].text, "düzenlendi");
  assert.equal(k.r.drafts[0].sunucu, "ilk");
  assert.equal(k.r.drafts[0].type, "hikaye");
  assert.deepEqual(k.r.draft_ids, [21, 12]);
  assert.equal(k.r.drafts[1].text, "iki");
  // aynı metin: sunucu alanı kalkar; geçersiz kimlik draft_ids'i değiştirmez
  o.f.sonMetin(0, "ilk", "x1", "ilk");
  k = JSON.parse(o.ls.get("studyo-son-linkedin"));
  assert.equal("sunucu" in k.r.drafts[0], false);
  assert.deepEqual(k.r.draft_ids, [21, 12]);
  // kayıt yoksa / sınır dışı indeks / metin değil: hiçbir şey olmaz
  assert.equal(o.f.sonMetin(5, "x"), false);
  assert.equal(o.f.sonMetin(0, null), false);
  o.D.sonKayit = null;
  assert.equal(o.f.sonMetin(0, "x"), false);
});

test("B7-2 Temizle: ekran hemen boşalır, kayıt bildirim süresince durur; Geri al taslağı ve medyayı geri getirir", () => {
  const o = sonOrtam(); o.kayitKur();
  o.f.sonTemizle();
  assert.equal(o.kayit.temizle, 1);
  assert.deepEqual(o.kayit.goster, ["bos"]);
  assert.equal(o.kayit.konuOdak, 1);
  assert.equal(o.D.sonKayit, null);
  assert.ok(o.ls.has("studyo-son-linkedin"), "bekleme süresince yerel kayıt durur");
  assert.equal(o.kayit.toast.length, 1);
  assert.equal(o.kayit.toast[0].metin, "Son taslak temizlendi.");
  assert.equal(o.kayit.toast[0].eylem, "Geri al");
  assert.deepEqual(o.kayit.durum, [], "tek duyuru: S.durum yazılmaz");
  // sayfa sıfırlanırken (cfg.temizle) medya sayfadan yeniden okunmaz: kayıttaki medya korunur
  assert.deepEqual(JSON.parse(o.ls.get("studyo-son-linkedin")).media, { m: "sayfa" });
  const okunan = o.kayit.medyaOku;
  // Geri al
  o.D.kartVar = false; o.D.view = "bos";
  o.kayit.toast[0].eylemFn();
  assert.equal(o.kayit.uygula.length, 1);
  assert.equal(o.kayit.uygula[0].r.drafts[0].text, "ilk");
  assert.equal(o.kayit.medyaOku, okunan, "geri yüklerken medya sayfadan yeniden yazılmaz");
  assert.deepEqual(o.kayit.odak, ["odakVer", "baslik"]);
  assert.deepEqual(o.kayit.kaydir, [], "geniş ekranda kaydırılmaz");
  assert.ok(o.ls.has("studyo-son-linkedin"));
  assert.equal(o.f.bek(), null);
});

test("B7-2 inceleme #2: ≤1023'te Geri al sonrası odaklanan başlık görünür alanın başına alınır (azaltılmış harekette auto)", () => {
  for (const [gen, az, beklenen] of [[390, false, [{ block: "start", behavior: "smooth" }]], [768, true, [{ block: "start", behavior: "auto" }]], [1023, false, [{ block: "start", behavior: "smooth" }]], [1024, false, []]]) {
    const o = sonOrtam({ gen, az }); o.kayitKur();
    o.f.sonTemizle();
    o.D.kartVar = false; o.D.view = "bos";
    o.kayit.toast[0].eylemFn();
    assert.deepEqual(JSON.parse(JSON.stringify(o.kayit.kaydir)), beklenen, String(gen));
  }
});

test("B7-2 Temizle: bildirim kapanınca / yeni üretimde / sayfadan çıkınca kayıt silinir; yeni sonuç varken Geri al eskiyi geri getirmez", () => {
  const o = sonOrtam(); o.kayitKur();
  o.f.sonTemizle();
  o.f.sonBekBitir(false);
  assert.equal(o.ls.has("studyo-son-linkedin"), false);
  assert.equal(o.toast().kapali, 1, "bildirim de kapanır");
  // yeni üretim bekleme sırasında bitti (kartVar): Geri al yalnız eski kaydı siler, yeni sonuca dokunmaz
  const p = sonOrtam(); p.kayitKur(); p.f.sonTemizle();
  p.D.kartVar = true; p.D.sonKayit = { yeni: 1 };
  p.ls.set("studyo-son-linkedin", "{\"yeni\":1}");
  p.kayit.toast[0].eylemFn();
  assert.equal(p.kayit.uygula.length, 0);
  // sonSil (yeni sonuç kaydı) beklemeyi geri alarak bitirir: yeni kayıt silinmez
  const r = sonOrtam(); r.kayitKur(); r.f.sonTemizle();
  r.D.sonKayit = { v: 1 }; r.ls.set("studyo-son-linkedin", "{\"v\":1}");
  r.f.sonBekBitir(false);
  assert.ok(r.ls.has("studyo-son-linkedin"), "D.sonKayit varsa yeni kayıt silinmez");
  // meşgulken Temizle çalışmaz
  const m = sonOrtam(); m.kayitKur(); m.D.mesgul = true; m.f.sonTemizle();
  assert.equal(m.kayit.temizle, 0);
  assert.ok(m.D.sonKayit);
});

test("B7-2 kit bildirimi yoksa eski davranış: hemen silinir ve durum satırına yazılır; EN metinleri", () => {
  const o = sonOrtam({ toast: false }); o.kayitKur();
  o.f.sonTemizle();
  assert.equal(o.ls.has("studyo-son-linkedin"), false);
  assert.deepEqual(o.kayit.durum, ["Son taslak temizlendi."]);
  const e = sonOrtam({ en: true }); e.kayitKur(); e.f.sonTemizle();
  assert.equal(e.kayit.toast[0].metin, "The last draft was cleared.");
  assert.equal(e.kayit.toast[0].eylem, "Undo");
});

test("B7-2 kaynak: bildirim kapanışı (data-cikis / DOM'dan çıkış) ve pagehide beklemeyi bitirir; yeni üretim önce bekleyeni siler", () => {
  assert.ok(KABUK.includes("window.addEventListener('pagehide',function(){sonBekBitir(false);gecBekBitir()});"));
  assert.ok(KABUK.includes("if(sonBek===b&&(!t.isConnected||t.hasAttribute('data-cikis')))sonBekBitir(false)"));
  assert.ok(/sonBekBitir\(false\);[^\n]*goster\('yuk',false\);yukGoster\(\);/.test(KABUK), "yükle: bekleyen silme önce tamamlanır, kart gösterilir");
});

/* ---- B7-1: başlık altı bilgi + ⋯ menüsü (sahte DOM) ---- */
function domOge(tag, id) {
  const o = {
    tagName: tag.toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, type: "", dinle: {}, jc: "",
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, hasAttribute(k) { return k in this.attrs; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); },
    appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    removeChild(c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; return c; },
    get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; },
    get firstChild() { return this.children[0] || null; },
    contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; },
  };
  return o;
}
function basSahne({ grup = true, kayitUstte = false, yeni = true, en = false } = {}) {
  const kok = domOge("div", "d-sonuc"), ust = domOge("div"), h = domOge("h2", "sonuc-baslik"), yt = domOge("button", "yeni-taslak"), kn = domOge("p", "kayit-not");
  ust.className = "st-sonuc-ust"; ust.jc = grup ? "space-between" : "normal";
  h.textContent = "LinkedIn taslağın"; ust.appendChild(h); if (yeni) ust.appendChild(yt);
  kok.appendChild(ust); (kayitUstte ? ust : kok).appendChild(kn);
  const bul = (sec) => { const id = sec.slice(1); const gez = (x) => { for (const c of x.children) { if (c.id === id) return c; const r = gez(c); if (r) return r; } return null; }; return gez(kok); };
  const baslatilan = [];
  const d = { createElementNS: (ns, t) => domOge(t), createTextNode: (t) => { const n = domOge("#text"); n._t = String(t); return n; } };
  const ctx = {
    d, EN: en, T: (tr, e) => (en ? e : tr), $: bul, String,
    el: (t, c, i) => { const e = domOge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    getComputedStyle: (u) => ({ justifyContent: u.jc }),
    window: { ck: { baslat: (m) => baslatilan.push(m) } }, sonTemizle() {}, D: {},
  };
  /* gkux14: satır sonSatir ile kurulur (sonNot ve kayitNot aynı satırı paylaşır) */
  const kod = ["function sonNotKaldir(", "var NS=", "function noktaIkon(", "function sonBas(", "function sonMenu(", "function sonMenuGoster(", "var satirSinif=", "function sonSatir(", "function sonNot("].map((b) => kes(KABUK, b)).join("\n");
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.f={sonNot:sonNot,sonNotKaldir:sonNotKaldir};", ctx);
  return { f: ctx.f, kok, ust, h, yt, kn, bul, baslatilan };
}

test("B7-1 iki uca yaslı başlık satırı: bilgi başlığın altında .ck-meta alt yazı, Temizle ⋯ menüsünde (Yeni taslak ile tek grup)", () => {
  const s = basSahne();
  s.f.sonNot("23 Aralık’ta");
  const p = s.bul("#son-not");
  assert.equal(p.textContent, "Son taslağın 23 Aralık’ta yazıldı.");
  assert.equal(p.className, "ck-meta son-not");
  assert.equal(p.parentNode, s.h.parentNode, "başlıkla aynı blokta");
  assert.ok(p.parentNode.classList.contains("son-bas"));
  assert.equal(p.parentNode.children.indexOf(p), 1, "başlığın hemen altında");
  const m = s.bul("#son-menu");
  assert.equal(m.className, "ck-acilir son-menu");
  assert.ok(m.hasAttribute("data-grup"));
  assert.equal(m.parentNode, s.ust);
  assert.deepEqual(m.children.map((c) => c.id), ["yeni-taslak", "son-menu-ac", "son-menu-panel"]);
  const t = s.bul("#son-menu-ac");
  assert.equal(t.hidden, false);
  assert.equal(t.className, "btn btn-hafif btn-kucuk son-menu-ac");
  assert.ok(t.hasAttribute("data-ck-acilir") && t.hasAttribute("data-ck-acilir-liste"));
  assert.equal(t.getAttribute("aria-controls"), "son-menu-panel");
  assert.equal(t.getAttribute("aria-label"), "Son taslak seçenekleri");
  const c = s.bul("#son-temizle");
  assert.equal(c.className, "ck-acilir__oge", "inceleme #3: eski bağlantı stili (.son-temizle) menü öğesine gelmez");
  assert.equal(c.textContent, "Son taslağı temizle");
  assert.equal(c.parentNode.parentNode.className, "ck-acilir__liste");
  assert.equal(s.bul("#son-menu-panel").hidden, true);
  assert.equal(s.baslatilan.length, 1, "kit açılırı bağlanır");
  // ikinci kez: aynı blok ve menü yeniden kullanılır, tek bilgi
  s.f.sonNot("dün");
  assert.equal(s.baslatilan.length, 1);
  assert.equal(s.ust.children.filter((x) => x.classList.contains("son-bas")).length, 1);
  assert.equal(s.bul("#son-not").textContent, "Son taslağın dün yazıldı.");
  // kaldırınca menü düğmesi gizlenir, Yeni taslak görünür kalır
  s.f.sonNotKaldir();
  assert.equal(s.bul("#son-not"), null);
  assert.equal(s.bul("#son-menu-ac").hidden, true);
  assert.equal(s.yt.hidden, false);
});

test("B7-1 sarmalı satır (Blog) ⋯ Yeni taslak'ın arkasında, bilgi satırın altında; Video kayıt satırı başlıkta; menüsüz eski Temizle; EN", () => {
  const b = basSahne({ grup: false });
  b.f.sonNot("23 Aralık 2026");
  const m = b.bul("#son-menu");
  assert.equal(m.hidden, false);
  assert.equal(b.yt.nextSibling, m);
  assert.equal(b.ust.nextSibling, b.bul("#son-not"));
  b.f.sonNotKaldir();
  assert.equal(m.hidden, true);

  const v = basSahne({ kayitUstte: true });
  v.f.sonNot("23 Aralık 2026");
  assert.equal(v.bul("#son-not").nextSibling, v.kn);
  assert.equal(v.bul("#son-not").className, "not son-not");

  const y = basSahne({ yeni: false });
  y.f.sonNot("");
  assert.equal(y.bul("#son-not").textContent.startsWith("Son taslağın geri geldi."), true);
  assert.equal(y.bul("#son-temizle").textContent, "Temizle");

  const e = basSahne({ en: true });
  e.f.sonNot("on 23 December");
  assert.equal(e.bul("#son-not").textContent, "Your last draft was written on 23 December.");
  assert.equal(e.bul("#son-menu-ac").getAttribute("aria-label"), "Last draft options");
  assert.equal(e.bul("#son-temizle").textContent, "Clear last draft");
});

test("B7-1 inceleme #8 sonTarih: bugün / dün / '23 Aralık’ta' (ay ekleri), yıl yok, İstanbul takvimi; EN today / yesterday / on 23 December", () => {
  const kur = (en) => { const ctx = { EN: en, T: (tr, e) => (en ? e : tr), Date, Number }; vm.createContext(ctx); vm.runInContext(kes(KABUK, "var AY_EK=") + kes(KABUK, "function sonTarih(") + "\nthis.f=sonTarih;", ctx); return ctx.f; };
  const tr = kur(false), en = kur(true);
  const simdi = Date.parse("2026-12-23T09:00:00Z"); // İstanbul 12:00
  assert.equal(tr("2026-12-23T06:00:00Z", simdi), "bugün");
  assert.equal(tr("2026-12-22T21:30:00Z", simdi), "bugün", "İstanbul'da 23 Aralık 00:30");
  assert.equal(tr("2026-12-22T10:00:00Z", simdi), "dün");
  assert.equal(tr("2026-12-20T10:00:00Z", simdi), "20 Aralık’ta");
  assert.equal(en("2026-12-23T06:00:00Z", simdi), "today");
  assert.equal(en("2026-12-22T10:00:00Z", simdi), "yesterday");
  assert.equal(en("2026-12-20T10:00:00Z", simdi), "on 20 December");
  const ekler = { 1: "Ocak’ta", 2: "Şubat’ta", 3: "Mart’ta", 4: "Nisan’da", 5: "Mayıs’ta", 6: "Haziran’da", 7: "Temmuz’da", 8: "Ağustos’ta", 9: "Eylül’de", 10: "Ekim’de", 11: "Kasım’da", 12: "Aralık’ta" };
  for (const [ay, ek] of Object.entries(ekler)) assert.equal(tr(`2026-${String(ay).padStart(2, "0")}-10T10:00:00Z`, simdi + 400 * 864e5), "10 " + ek);
  assert.equal(tr("bozuk", simdi), "");
  assert.ok(kes(KABUK, "function sonUygula(").includes("sonNot(sonTarih(tarih),notMetin)"));
});

test("B7-1 kaynak: satır içi stil ve HTML dizgesi yok", () => {
  const blok = kes(KABUK, "function sonMenu(") + kes(KABUK, "function sonNot(") + kes(KABUK, "function noktaIkon(");
  assert.ok(!/\.style\b|innerHTML|insertAdjacentHTML|cssText/.test(blok));
});

/* ---- C1-3 / C5-2: Planla ---- */
function planOrtam(plan, en = false) {
  const a = { href: "", hidden: false, attrs: {}, removeAttribute(k) { delete this.attrs[k]; this.href = ""; } }, k = { hidden: true };
  const ctx = { D: { plan }, EN: en, String, $: (s) => (s === "#kayit-planla" ? a : s === "#kayit-planla-k" ? k : null), avptYaz() {}, hakemYaz() {} };
  vm.createContext(ctx);
  vm.runInContext(["var TASLAK_RE=", "var KUYRUK_PLAN=", "function kuyrukAcik(", "function planlaYaz(", "function planlaGoster("].map((b) => kes(KABUK, b)).join("\n") + "\nthis.f=planlaYaz;this.g=planlaGoster;", ctx);
  return { yaz: ctx.f, goster: ctx.g, D: ctx.D, a, k };
}

test("C5-2 Planla yalnız Pro/Enterprise'ta (sunucu QUEUE_PLANS); Basic ve yönetici Basic hesabında yok; plan bilinene kadar gizli", () => {
  for (const [plan, gor] of [["pro", true], ["enterprise", true], ["basic", false], ["free", false], ["anon", false], [undefined, false], ["", false]]) {
    const o = planOrtam(plan); o.yaz(9201);
    assert.equal(o.k.hidden, !gor, String(plan));
    if (gor) assert.equal(o.a.href, "/yayin-kuyrugu?taslak=9201");
  }
  const e = planOrtam("pro", true); e.yaz(9201);
  assert.equal(e.a.href, "/en/publish-queue?draft=9201");
  const g = planOrtam("pro"); g.yaz("x");
  assert.equal(g.k.hidden, true);
  // inceleme #1: son taslak /gen/quota'dan önce geri gelir; plan sonra gelince son kimlikle yeniden çizilir (Basic'te gizli kalır)
  const b = planOrtam(undefined); b.yaz(9201);
  assert.equal(b.k.hidden, true);
  b.D.plan = "basic"; b.goster(); assert.equal(b.k.hidden, true);
  b.D.plan = "pro"; b.goster(); assert.equal(b.k.hidden, false); assert.equal(b.a.href, "/yayin-kuyrugu?taslak=9201");
  const hak = kes(KABUK, "function hakAl(");
  assert.ok(/var pe=D\.plan;D\.plan=r\.plan;[^}]*if\(pe!==D\.plan\)planlaGoster\(\)/.test(hak), "plan değişince Planla yeniden çizilir");
  const PLANS = readFileSync(new URL("./plans.js", import.meta.url), "utf8");
  assert.ok(/QUEUE_PLANS\s*=\s*Object\.freeze\(\[\s*"pro"\s*,\s*"enterprise"\s*\]\)/.test(PLANS), "istemci kuralı sunucuyla aynı");
});

test("C1-3 yayın kartı olan sayfa (cfg.kayitPlanla===false) kayıt satırında Planla kurmaz; ayraç bağlantıyla birlikte gizlenir", () => {
  const k0 = kes(KABUK, "function kayitNot0(");
  assert.ok(k0.includes("cfg.kayitPlanla!==false"));
  assert.ok(k0.includes("kayit-planla-k"));
  assert.ok(LI.includes("kayitPlanla:false,"));
  // gkux14 (AK-A5-3 "üç Planla"): Görsel ve Video'nun da kendi Yayınla / Paylaş kartı var; Planla kayıt satırında yok (studyo-medya.js cfg)
  assert.ok(oku("assets/studyo-medya.js").includes("kayitPlanla:false,"));
});

/* ---- B2-1 ---- */
test("B2-1 sonuç görünümünde form düğmesi 'Yeni taslaklar yaz' (hak etiketi aynen), boş görünümde ilk metin; EN", () => {
  for (const en of [false, true]) {
    const s = { textContent: en ? "Write LinkedIn drafts" : "LinkedIn taslağı yaz" };
    const D = { kartVar: false };
    const ctx = { D, cfg: { uretSonuc: ["Yeni taslaklar yaz", "Write new drafts"] }, T: (tr, e) => (en ? e : tr), Array, uretB: { querySelector: (q) => { assert.equal(q, "span:not(.st-bedel)"); return s; } } };
    vm.createContext(ctx);
    vm.runInContext(kes(KABUK, "var uretIlk=") + kes(KABUK, "function uretEtiket(") + "\nthis.f=uretEtiket;", ctx);
    ctx.f(); assert.equal(s.textContent, en ? "Write LinkedIn drafts" : "LinkedIn taslağı yaz");
    D.kartVar = true; ctx.f(); assert.equal(s.textContent, en ? "Write new drafts" : "Yeni taslaklar yaz");
    D.kartVar = false; ctx.f(); assert.equal(s.textContent, en ? "Write LinkedIn drafts" : "LinkedIn taslağı yaz");
  }
  // cfg.uretSonuc vermeyen sayfa: dokunulmaz
  const s = { textContent: "Blog yazısı yaz" };
  const ctx = { D: { kartVar: true }, cfg: {}, T: (a) => a, Array, uretB: { querySelector: () => s } };
  vm.createContext(ctx);
  vm.runInContext(kes(KABUK, "var uretIlk=") + kes(KABUK, "function uretEtiket(") + "\nthis.f=uretEtiket;", ctx);
  ctx.f(); assert.equal(s.textContent, "Blog yazısı yaz");
  assert.ok(/function goster\([^]*?uretEtiket\(\)/.test(KABUK), "goster etiketi günceller");
  assert.ok(LI.includes("uretSonuc:['Yeni taslaklar yaz','Write new drafts']"));
});

/* ---- B1-2 ---- */
test("B1-2 yükleme kartı ≤1023'te en yakın kenara kayar (azaltılmış harekette auto); geniş ekranda ve gizliyken kaymaz; odak taşınmaz; byux10: Video/Görsel (VK) kaymaz", () => {
  const kos = (gen, az, gizli = false, VK = false) => {
    const cagri = [];
    const y = { hidden: gizli, scrollIntoView: (o) => cagri.push(o), focus() { throw new Error("odak taşınmamalı"); } };
    const ctx = { VK, $: (s) => (s === "#d-yuk" ? y : null), window: { innerWidth: gen, matchMedia: (q) => ({ matches: az && q === "(prefers-reduced-motion: reduce)" }) } };
    vm.createContext(ctx);
    vm.runInContext(kes(KABUK, "function azHareket(") + kes(KABUK, "function yukGoster(") + "\nthis.f=yukGoster;", ctx);
    ctx.f(); return JSON.parse(JSON.stringify(cagri));
  };
  assert.deepEqual(kos(390, false), [{ block: "nearest", behavior: "smooth" }]);
  assert.deepEqual(kos(1023, true), [{ block: "nearest", behavior: "auto" }]);
  assert.deepEqual(kos(1024, false), []);
  assert.deepEqual(kos(390, false, true), []);
  assert.deepEqual(kos(390, false, false, true), [], "byux10: kompakt kip sayfayı zaten başa alır");
});

/* ---- N2(a) LinkedIn çağrıları ---- */
test("N2(a) LinkedIn: kalici() düzenleme bitişinde, Metni ayarla sonrası, geri al ve kanca uygulamada S.sonMetin'i çağırır; geri yüklerken sunucu metni", () => {
  assert.ok(LI.includes("function kalici(n){var x=st.ds[n];if(x&&typeof S.sonMetin==='function')S.sonMetin(n,x.text,st.tids[n],st.sunucu[n])}"));
  assert.ok(LI.includes("if(on&&on.ds===st.ds&&on.n===st.i)kalici(st.i);"), "duzenBitir yalnız aynı taslak setinde");
  assert.ok((LI.match(/kalici\((?:n|st\.i)\)/g) || []).length >= 4);
  assert.ok(/temizle:function\(\)\{if\(st\.duzen\)duzenBitir\(\);|if\(st\.duzen\)duzenBitir\(\);/.test(LI), "Temizle açık düzenlemeyi önce kayda işler");
  assert.ok(KABUK.includes("sonMetin:sonMetin") || /sonMetin\s*:\s*sonMetin/.test(KABUK), "window.Studyo.sonMetin");
});

/* ---- L3 notu: bildirim kayıt satırını örtmez ---- */
test("L3 notu CSS: kalıcı bildirim varken #icerik alt boşluğu bildirim payı kadar büyür (geniş, dar ve araç çubuklu sonuç)", () => {
  const sec = 'html:has(.ck-toast-bolge .ck-toast:not([data-cikis])) #icerik{padding-bottom:calc(var(--ck-s16) + var(--cerez-h,0px) + var(--ck-toast-pay,0px) + var(--s2))}';
  assert.ok(LICSS.includes(sec));
  assert.ok(LICSS.includes('html:has(.ck-toast-bolge .ck-toast:not([data-cikis])) #icerik{padding-bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--ck-s8) + var(--ck-toast-pay,0px) + var(--s2))}'));
  assert.ok(LICSS.includes('html:has(.st-onizle[data-gorunum="sonuc"]):has(.ck-toast-bolge .ck-toast:not([data-cikis])) #icerik{padding-bottom:calc(var(--li-arac-ust) + var(--s2) + var(--ck-toast-pay,0px) + var(--s2))}'));
});

/* ---- ?v ---- */
test("?v: studyo-kabuk.js f46 her HTML'de; studyo-linkedin.js f56/.css f61 TR + EN LinkedIn sayfasında; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { kabuk: 0, li: 0, licss: 0 };
  for (const p of html) {
    const h = oku(p);
    for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f74", p); say.kabuk++; }
    for (const x of h.match(/\/assets\/studyo-linkedin\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-linkedin.js?v=f56", p); say.li++; }
    for (const x of h.match(/\/assets\/studyo-linkedin\.css\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-linkedin.css?v=f61", p); say.licss++; }
  }
  assert.deepEqual(say, { kabuk: 20, li: 2, licss: 2 });
});
