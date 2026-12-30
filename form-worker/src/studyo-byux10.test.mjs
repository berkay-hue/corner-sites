// node --test src/studyo-byux10.test.mjs — 27.12 Blog yazısı byux10 (byux YOL §1 byux10): ORTAK kabuk küçük düzeltmeleri. Yalnız istemci
// (studyo-kabuk.js + blog.html TR/EN); sunucu, istem, kredi, DUVAR/HATA/hak metinleri değişmez.
// Y1   #hedef etiketi alanın istemdeki işine uyar: "Okuru neye yönlendirelim?" / "Where should readers go next?"; konu ipucu okur + ana fikir (byux16: anahtar sözcük ayrı alanda);
//      HEDEF_AD.blog aynı adı söyler (l13 A1-3 de yeni adla).
// E4-6 blogdanMi: /blog ve /en/blog (Blog yazısı) da "Blog yazından aktarıldı" der; Otomatik blog aynen; yabancı köken ve başka yol nötr.
// G2-2 yükleniyor kaydırması yalnız VK olmayan sayfalarda (Video/Görsel kompakt kipi sayfayı zaten başa alır).
// A8-2 geri gelen taslakta iki cümle tek satır: "Dün yazıldı · Geçmiş’te 29 Aralık 14:05’e kadar duruyor · Geçmişi aç" (EN "Written yesterday ·
//      In History until …"); yeni kayıtta igux9 dili aynen; Temizle / yeni üretim birleşik kipi bitirir.
// A7-1 istek no: kod ayrı satır, istek no ilk 8 karakter (tamamı title), "Kopyala" simge düğmesi (aria-label + title), tam değer kopyalanır;
//      LinkedIn L9 B8-1 düzeninin sınıfları (o sayfada görünüm aynen; LinkedIn bölücüsü öğe görünce dokunmaz).
// A2-1 duvar görünürken form inert (bütün sayfalar, bütün genişlikler; h1 formdaysa o blok hariç): Tab duvar eylemlerine gider;
//      duvardan çıkınca yalnız bu işin inert'leri açılır (kompakt kapalı çekmece kalır); odak formdaysa duvar başlığına geçer.
// byux5 #8 çipe dokununca (touch/pen) odak konuya geçmez (klavye açılmaz); fare/klavyede aynen; çip gizlenince odak birincile.
process.env.TZ = "Europe/Istanbul";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const K = oku("assets/studyo-kabuk.js"), LI = oku("assets/studyo-linkedin.js"), BJ = oku("assets/studyo-blog.js");
const TR = oku("blog.html"), EN = oku("en/blog.html");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- küçük sahte DOM (studyo-gkux14 domOge deseni) ---- */
function oge(tag, id) {
  const o = {
    tagName: String(tag).toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, type: "", title: "", href: "", dinle: {}, odak: [],
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, ates(t, e) { (this.dinle[t] || []).forEach((f) => f(e || {})); },
    appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    /* li2ux10: kayitSimge kutunun simgesini böyle arar */
    querySelector(s) { const c = s.slice(1); return this.children.find((x) => x.classList.contains(c) || (x.attrs.class || "").split(" ").includes(c)) || null; },
    removeChild(c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; return c; },
    get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; },
    get firstChild() { return this.children[0] || null; }, get firstElementChild() { return this.children.find((c) => c.tagName !== "#TEXT") || null; },
    contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; },
    focus(o) { this.odak.push(o || null); },
  };
  return o;
}
const gorunen = (e) => (e.hidden ? "" : e._t + e.children.map(gorunen).join(""));

/* ---------- Y1: #hedef etiketi ---------- */
test("Y1 #hedef: etiket 'Okuru neye yönlendirelim?' / 'Where should readers go next?', örnek demo talebi, konu ipucu okur + ana fikir (byux16: anahtar sözcük ayrı alanda) (TR + EN); eski metin yok", () => {
  assert.ok(TR.includes('<label class="st-etiket" for="hedef">Okuru neye yönlendirelim? <span class="zor">(isteğe bağlı)</span></label>'));
  assert.ok(EN.includes('<label class="st-etiket" for="hedef">Where should readers go next? <span class="zor">(optional)</span></label>'));
  assert.ok(TR.includes('placeholder="Örn. ücretsiz demo talebi"'));
  assert.ok(EN.includes('placeholder="E.g. booking a free demo"'));
  // YOL metni "…öğreneceğini ve varsa anahtar sözcüğü yaz." 1280'de iki satıra iniyor, form 1280×800'e sığmıyordu (byux5 ölçütü).
  // İnceleme #3: anahtar sözcük isteğe bağlı kalır ("varsa" / "any"); "ana fikri" ve EN kısa hâli 1280'de sayaç doluyken de tek satır (ölçüldü)
  // byux16 (B3): anahtar sözcük ayrı alana (#anahtar) geçti; konu ipucu yalnız okuru ve ana fikri ister (studyo-byux16.test.mjs a1)
  assert.ok(TR.includes('<p class="ipucu">Okuru ve ana fikri yaz.</p>'));
  assert.ok(EN.includes('<p class="ipucu">Add the reader and the takeaway.</p>'));
  for (const [h, eski] of [[TR, "Okuru, öğreneceğini ve anahtar sözcüğü yaz."], [EN, "the takeaway and a keyword."]]) assert.ok(!h.includes(eski), eski);
  for (const [h, eski] of [[TR, "Anahtar sözcük ya da okur"], [TR, "e-posta pazarlaması, yeni kurulan"], [TR, "Okuru ve öğreneceğini de yaz."], [EN, "Keyword or reader"], [EN, "newly launched online stores"], [EN, "Add the reader and what they should learn."]])
    assert.ok(!h.includes(eski), eski);
  // kabuk hata metni aynı adı söyler (l13 A1-3 cümleyi doğrular)
  assert.ok(K.includes("blog:['“Okuru neye yönlendirelim?” alanı','The “Where should readers go next?” field']"));
  // istem ve sınır değişmez: alan adı hedef, en çok 300
  assert.ok(BJ.includes("hedefMax:300"));
  for (const h of [TR, EN]) assert.match(h, /<input class="st-girdi" type="text" id="hedef" name="goal" maxlength="300"/);
});

/* ---------- E4-6: blogdanMi ---------- */
test("E4-6 blogdanMi: /blog, /en/blog, .html ve Otomatik blog (TR/EN) aynı kökenden 'Blog yazından'; başka yol, yabancı köken ve boş referrer nötr", () => {
  const kos = (ref) => { const c = { d: { referrer: ref }, location: { origin: "https://app.socialmediacorner.co" }, URL }; vm.createContext(c);
    vm.runInContext(kes(K, "var BLOG_YOL=") + kes(K, "function blogdanMi(") + "\nthis.f=blogdanMi;", c); return c.f(); };
  const O = "https://app.socialmediacorner.co";
  for (const y of ["/blog", "/blog.html", "/en/blog", "/en/blog.html", "/blog-otomatik", "/blog-otomatik.html", "/en/blog-autopilot", "/en/blog-autopilot.html"]) assert.equal(kos(O + y + "?x=1"), true, y);
  for (const y of ["/", "/gorsel", "/blog/yazi", "/bloglar", "/en/blogx", "/en/", "/xblog"]) assert.equal(kos(O + y), false, y);
  assert.equal(kos("https://kotu.example/blog"), false, "yabancı köken");
  assert.equal(kos(""), false, "doğrudan açılış");
});

/* ---------- G2-2: yükleniyor kaydırması ---------- */
test("G2-2 yukGoster: ≤1023 VK olmayan sayfada en yakın kenara; Video/Görsel (VK) ve geniş ekranda kaymaz", () => {
  const kos = (gen, VK) => { const c = []; const y = { hidden: false, scrollIntoView: (o) => c.push(o) };
    const ctx = { VK, $: (s) => (s === "#d-yuk" ? y : null), window: { innerWidth: gen, matchMedia: () => ({ matches: false }) } };
    vm.createContext(ctx); vm.runInContext(kes(K, "function azHareket(") + kes(K, "function yukGoster(") + "\nthis.f=yukGoster;", ctx); ctx.f(); return JSON.parse(JSON.stringify(c)); };
  assert.deepEqual(kos(390, false), [{ block: "nearest", behavior: "smooth" }]);
  assert.deepEqual(kos(768, false), [{ block: "nearest", behavior: "smooth" }]);
  assert.deepEqual(kos(390, true), []);
  assert.deepEqual(kos(1280, false), []);
});

/* ---------- A8-2: kayıt satırı tek cümle ---------- */
const KAYIT_KOD = ["function sonNotKaldir(", "var NS=", "function noktaIkon(", "function sonBas(", "function sonMenu(", "function sonMenuGoster(", "var satirSinif=", "function sonSatir(", "function sonNot(",
  "function kayitNot(", "function kayitNot0(", "function kayitBilgiMetin(", "var SAAT_YON_BIR=", "function saatYon(", "function silinmeAn(", "function kayitBekleniyor(", "function kayitHataMetin(", "var SAYI_EK=", "function sayiEk(",
  "function kesikMetin(", "function kesikOzet(", "function kayitHataEk(", "function kayitSimge(", "function kayitHataYaz("];
function satirSahne({ en = false } = {}) {
  const kok = oge("div", "d-sonuc"), ust = oge("div"), h = oge("h2", "sonuc-baslik"), yt = oge("button", "yeni-taslak"), kn = oge("p", "kayit-not");
  ust.className = "st-sonuc-ust"; ust.jc = "space-between"; h.textContent = "Blog taslağın"; ust.appendChild(h); ust.appendChild(yt); kok.appendChild(ust); kok.appendChild(kn);
  const bul = (sec) => { const [a, b] = sec.split(" "); const gez = (x, id) => { for (const c of x.children) { if (c.id === id) return c; const r = gez(c, id); if (r) return r; } return null; };
    const e = gez(kok, a.slice(1)); if (!b || !e) return e; const ara = (x) => { for (const c of x.children) { if (c.tagName === b.toUpperCase()) return c; const r = ara(c); if (r) return r; } return null; }; return ara(e); };
  const ctx = {
    d: { activeElement: null, createElementNS: (ns, t) => oge(t), createTextNode: (t) => { const n = oge("#text"); n._t = String(t); return n; } }, EN: en, T: (tr, e) => (en ? e : tr), $: bul,
    String, Number, isFinite, Object, JSON, Array, Date, cfg: { kind: "blog", sonVer() {}, taslakId: (ids) => ids[0], kayitPlanla: false }, D: { plan: "pro" },
    el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    getComputedStyle: (u) => ({ justifyContent: u.jc || "normal" }), window: { ck: { baslat() {} } }, sonTemizle() {}, koruK: (x, f) => f(), hakemGizle() {}, planlaYaz() {}, avptYaz() {}, durum() {},
    ORNEK_KIP: false, oturumJeton: () => "tok", sonAcik: () => true, SON_GUN: 3 * 864e5,
  };
  vm.createContext(ctx);
  vm.runInContext(KAYIT_KOD.map((b) => kes(K, b)).join("\n") + "\nthis.f={sonNot:sonNot,sonNotKaldir:sonNotKaldir,kayitNot:kayitNot};", ctx);
  return { f: ctx.f, ctx, bul };
}
const TS = Date.parse("2026-12-26T11:05:00Z"); // İstanbul 26 Aralık 14:05 → Geçmiş'te 29 Aralık 14:05'e kadar
const ileri = (f) => { const r = Date.now; Date.now = () => TS + 30 * 3600e3; try { return f(); } finally { Date.now = r; } };

test("A8-2 geri gelen taslak: 'Dün yazıldı · Geçmiş’te 29 Aralık 14:05’e kadar duruyor · Geçmişi aç' tek parça (TR + EN); ayrı 'Son taslağın …' cümlesi yok", () => {
  const s = satirSahne();
  ileri(() => { s.f.kayitNot({ drafts: [{}], draft_ids: [701] }, false, TS); s.f.sonNot("dün"); });
  const p = s.bul("#son-not");
  assert.deepEqual(p.children.map((c) => c.id), ["kayit-bilgi"]);
  assert.equal(gorunen(p), "Dün yazıldı\u00a0· Geçmiş’te 29 Aralık 14:05’e kadar duruyor\u00a0· Geçmişi aç");
  assert.equal(s.bul("#kayit-bilgi a").href, "/hesap/gecmis");
  // ay adıyla gün ("23 Aralık’ta") büyük harfle başlamaz, "bugün" başlar
  ileri(() => s.f.sonNot("23 Aralık’ta"));
  assert.equal(gorunen(s.bul("#son-not")), "23 Aralık’ta yazıldı\u00a0· Geçmiş’te 29 Aralık 14:05’e kadar duruyor\u00a0· Geçmişi aç");
  ileri(() => s.f.sonNot("bugün"));
  assert.match(gorunen(s.bul("#son-not")), /^Bugün yazıldı\u00a0· /);
  const e = satirSahne({ en: true });
  ileri(() => { e.f.kayitNot({ drafts: [{}], draft_ids: [701] }, false, TS); e.f.sonNot("yesterday"); });
  assert.equal(gorunen(e.bul("#son-not")), "Written yesterday\u00a0· In History until 29 December, 14:05\u00a0· Open History");
  ileri(() => e.f.sonNot("on 23 December"));
  assert.match(gorunen(e.bul("#son-not")), /^Written on 23 December\u00a0· In History until /);
});

test("A8-2 sınırlar: yeni kayıt igux9 dilinde; kayıtsız (anonim) eski cümle; özel not (Geçmiş’ten açılış) ayrı kalır; süre dolmuşsa 'Geçmiş’e kaydedildi'; Temizle ve yeni üretim birleşimi bitirir", () => {
  // yeni üretim (ts yok): eski geri gelme bilgisi taşınmaz
  const s = satirSahne();
  ileri(() => { s.f.kayitNot({ drafts: [{}], draft_ids: [701] }, false, TS); s.f.sonNot("dün"); });
  const r = Date.now; Date.now = () => TS; try { s.f.kayitNot({ drafts: [{}], draft_ids: [702] }); } finally { Date.now = r; }
  assert.equal(gorunen(s.bul("#son-not")), "Geçmiş’e kaydedildi\u00a0· 29 Aralık 14:05’e kadar duruyor\u00a0· Geçmişi aç");
  assert.equal(s.ctx.D.sonYazildi, "");
  // kayıt bilgisi yoksa (anonim, örnek) eski tek cümle
  const a = satirSahne(); a.ctx.oturumJeton = () => ""; a.f.sonNot("dün");
  assert.equal(gorunen(a.bul("#son-not")), "Son taslağın dün yazıldı.");
  // özel not (ör. Geçmiş'ten açıldı) birleşmez, kayıt bilgisi yeni kayıt dilinde
  const o = satirSahne();
  ileri(() => { o.f.kayitNot({ drafts: [{}], draft_ids: [701] }, false, TS); o.f.sonNot("", "Geçmiş’ten açıldı."); });
  assert.deepEqual(o.bul("#son-not").children.map((c) => c.id), ["son-not-m", "kayit-bilgi"]);
  assert.equal(gorunen(o.bul("#son-not-m")), "Geçmiş’ten açıldı.");
  assert.match(gorunen(o.bul("#kayit-bilgi")), /^Geçmiş’e kaydedildi\u00a0· /);
  // silinme anı geçmişse (an boş): "Dün yazıldı · Geçmiş’e kaydedildi · Geçmişi aç"
  const g = satirSahne(); const r2 = Date.now; Date.now = () => TS + 4 * 864e5;
  try { g.f.kayitNot({ drafts: [{}], draft_ids: [701] }, false, TS); g.f.sonNot("dün"); } finally { Date.now = r2; }
  assert.equal(gorunen(g.bul("#son-not")), "Dün yazıldı\u00a0· Geçmiş’e kaydedildi\u00a0· Geçmişi aç");
  // Temizle: satır ve birleşim biter
  s.f.sonNotKaldir(); assert.equal(s.bul("#son-not"), null); assert.equal(s.ctx.D.sonYazildi, "");
  // sıra: sonUygula önce kayitNot sonra sonNot (kaynak aynen)
  assert.ok(kes(K, "function sonUygula(").includes("goster('sonuc',false);kayitNot(r,false,k.ts);"));
});

/* ---------- A7-1: istek no ---------- */
function hataSahne({ en = false, kopyaOk = true, ck = true } = {}) {
  const p = oge("p", "hata-kod"), K2 = { kopya: [], toast: [], eski: [] };
  const ctx = {
    d: { createElementNS: (ns, t) => { const e = oge(t); e.ns = ns; return e; }, createTextNode: (t) => { const n = oge("#text"); n._t = String(t); return n; } }, T: (a, b) => (en ? b : a), $: (s) => (s === "#hata-kod" ? p : null), String, NS: "http://www.w3.org/2000/svg",
    el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    kopyala: (t, ok, fail) => { K2.kopya.push(t); (kopyaOk ? ok : fail)(); }, toast: (m) => K2.eski.push(m),
    window: ck ? { ck: { toast: (o) => K2.toast.push({ ...o }) } } : {},
  };
  vm.createContext(ctx);
  vm.runInContext(kes(K, "var KOPYA_IK=") + kes(K, "function kopyaIkon(") + kes(K, "function bildirim(") + kes(K, "function hataKodYaz(") + "\nthis.f=hataKodYaz;", ctx);
  return { p, f: ctx.f, K2 };
}
const RID = "840fef47-624e-4608-be8c-f51eff05b7df";
test("A7-1 hataKodYaz: kod ayrı satır, istek no ilk 8 karakter + title (tamamı) + Kopyala simge düğmesi (aria-label + title, svg aria-hidden); TR + EN", () => {
  for (const en of [false, true]) {
    const s = hataSahne({ en });
    s.f(en ? "Code" : "Kod", "llm_fail", RID);
    const [s1, s2] = s.p.children;
    assert.equal(s.p.children.length, 2);
    assert.equal(s1.className, "li-kod-satir"); assert.equal(s2.className, "li-kod-satir");
    assert.equal(gorunen(s1), (en ? "Code" : "Kod") + ": llm_fail");
    assert.equal(s1.children.at(-1).tagName, "BR", "kod satırı satır sonuyla biter");
    assert.equal(s1.children[0].className, "li-kod-deger");
    const v = s2.children[0];
    assert.equal(v.className, "li-kod-deger"); assert.equal(v.textContent, "840fef47"); assert.equal(v.title, RID);
    assert.equal(gorunen(s2), (en ? "Request ID: " : "İstek no: ") + "840fef47 ");
    const b = s2.children.at(-1);
    assert.equal(s2.children.at(-2).tagName, "#TEXT", "inceleme #4: numara ile düğme arasında boşluk düğümü"); assert.equal(s2.children.at(-2)._t, " ");
    assert.equal(b.tagName, "BUTTON"); assert.equal(b.type, "button");
    assert.equal(b.className, "btn btn-hafif btn-kucuk li-istek-kopya");
    const ad = en ? "Copy request ID" : "İstek numarasını kopyala";
    assert.equal(b.getAttribute("aria-label"), ad); assert.equal(b.title, ad);
    const ik = b.children[0];
    assert.equal(ik.tagName, "SVG"); assert.equal(ik.getAttribute("aria-hidden"), "true"); assert.equal(ik.getAttribute("focusable"), "false"); assert.equal(ik.children.length, 2);
    assert.equal(s.p.textContent.includes(RID), false, "tam değer görünen metinde yok");
  }
});

test("A7-1 Kopyala: tam değer panoya; başarı kit bildirimi 'basari'; kopyalanamazsa bildirimde tam numara; kit yoksa eski toast; istemci hatasında istek no yok", () => {
  const s = hataSahne(); s.f("Kod", "llm_fail", RID);
  s.p.children[1].children.at(-1).ates("click");
  assert.deepEqual(s.K2.kopya, [RID]);
  assert.deepEqual(s.K2.toast, [{ metin: "İstek numarası kopyalandı.", tur: "basari" }]);
  const f = hataSahne({ en: true, kopyaOk: false }); f.f("Code", "llm_busy", RID);
  f.p.children[1].children.at(-1).ates("click");
  assert.deepEqual(f.K2.toast, [{ metin: "Couldn’t copy automatically. Request ID: " + RID, tur: "bilgi" }]);
  const e = hataSahne({ ck: false }); e.f("Kod", "llm_fail", RID); e.p.children[1].children.at(-1).ates("click");
  assert.deepEqual(e.K2.eski, ["İstek numarası kopyalandı."]);
  const n = hataSahne(); n.f("Kod", "network", "");
  assert.equal(n.p.children.length, 1); assert.equal(n.p.textContent, "Kod: network");
  assert.equal(n.p.children[0].children.some((c) => c.tagName === "BR"), false, "tek satırda satır sonu yok");
  // ikinci hata eski satırları siler
  s.f("Kod", "timeout", ""); assert.equal(s.p.textContent, "Kod: timeout");
});

test("A7-1 kaynak: hataGoster kodu ve rid'i hataKodYaz'a verir (istemci hatasında rid yok); LinkedIn bölücüsü öğe görünce dokunmaz; satır içi stil / HTML dizesi yok", () => {
  const hg = kes(K, "function hataGoster(");
  assert.ok(hg.includes("hataKodYaz(T('Kod','Code'),h.e==='istemci'?(k==='zaman'?'timeout':'network'):(h.kod||k),h.e==='istemci'?'':D.rid);"));
  assert.ok(!hg.includes("$('#hata-kod').textContent="), "eski tek satır yazımı yok");
  assert.ok(LI.includes("function hataKodYaz(){var p=$('#hata-kod');if(!p||p.firstElementChild)return;"), "LinkedIn bölücüsü aynen");
  const yeni = kes(K, "function hataKodYaz(") + kes(K, "function kopyaIkon(") + kes(K, "function bildirim(");
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|cssText/.test(yeni));
  // HATA metinleri değişmedi (örnek: llm_fail)
  assert.ok(K.includes("llm_fail:{b:T('Taslak yazılamadı.'") || /llm_fail:\{b:/.test(K));
});

/* ---------- A2-1: duvarda form inert ---------- */
function duvarSahne({ basli = true, VK = false, kip = "tam", cekAcik = false } = {}) {
  const form = oge("form", "form"), bas = oge("div"), alan = oge("div"), oz = oge("details"), gon = oge("div"), eski = oge("div");
  bas.className = basli ? "st-sayfa-bas" : "st-alan"; gon.className = "st-gonder"; eski.setAttribute("inert", "");
  for (const c of [bas, alan, oz, eski, gon]) form.appendChild(c);
  const izgara = oge("div"); izgara.className = "st-izgara"; izgara.appendChild(form);
  form.querySelector = (q) => (q === ".st-sayfa-bas" && basli ? bas : null);
  const ctx = { form, D: { view: "bos" }, VK, kip, cek: { acik: cekAcik } };
  vm.createContext(ctx); vm.runInContext(kes(K, "function formDuvar(") + kes(K, "function duvarTikMi(") + "\nthis.f=formDuvar;this.tik=duvarTikMi;", ctx); return { ctx, form, bas, alan, oz, gon, eski, izgara };
}
test("A2-1 formDuvar (LinkedIn/IG/Reels, h1 formda): duvarda formun öbür çocukları inert, başlık bloğu değil; çıkınca yalnız kendi inert'leri açılır; hata görünümünde açık", () => {
  const s = duvarSahne(), c = s.ctx;
  c.D.view = "duvar"; c.f();
  for (const e of [s.alan, s.oz, s.gon]) assert.ok(e.hasAttribute("inert"));
  assert.ok(!s.bas.hasAttribute("inert"), "h1 bloğu inert olmaz");
  assert.ok(!s.form.hasAttribute("inert"));
  assert.equal(c.D.formKilit.length, 3, "önceden inert olan listede yok");
  c.f(); assert.equal(c.D.formKilit.length, 3, "ikinci çağrı aynı");
  c.D.view = "sonuc"; c.f();
  for (const e of [s.alan, s.oz, s.gon]) assert.ok(!e.hasAttribute("inert"));
  assert.ok(s.eski.hasAttribute("inert"), "başkasının inert'i kalır"); assert.equal(c.D.formKilit, null);
  const h = duvarSahne(); h.ctx.D.view = "hata"; h.ctx.f(); assert.ok(!h.alan.hasAttribute("inert"));
});

test("A2-1 formDuvar (Blog, Video, Görsel: h1 formun dışında): formun kendisi inert (kaydırılan panel Tab durağı olmaz); Video/Görsel kompakt kapalı çekmecede inert kalır", () => {
  const b = duvarSahne({ basli: false });
  b.ctx.D.view = "duvar"; b.ctx.f(); assert.ok(b.form.hasAttribute("inert"));
  // inceleme #1: çocuklar da işaretlenir (form zaten inert, işlev aynı; .ck-kilitli > [inert] soluk görünüm)
  for (const e of [b.bas, b.alan, b.oz, b.gon]) assert.ok(e.hasAttribute("inert"));
  assert.equal(b.ctx.D.formKilit.length, 5, "form + 4 çocuk; önceden inert olan yok");
  b.ctx.D.view = "sonuc"; b.ctx.f(); assert.ok(!b.form.hasAttribute("inert"));
  for (const e of [b.bas, b.alan, b.oz, b.gon]) assert.ok(!e.hasAttribute("inert")); assert.ok(b.eski.hasAttribute("inert"), "başkasının inert'i kalır");
  const v = duvarSahne({ basli: false, VK: true });
  v.ctx.D.view = "duvar"; v.ctx.f(); assert.ok(v.form.hasAttribute("inert"));
  v.ctx.kip = "kompakt"; v.ctx.D.view = "sonuc"; v.ctx.f(); assert.ok(v.form.hasAttribute("inert"), "kapalı çekmece (kipYaz) inert kalır"); assert.equal(v.ctx.D.formKilit, null);
  assert.ok(!v.alan.hasAttribute("inert"), "çocuklar açılır (çekmece açılınca canlı)");
  const a = duvarSahne({ basli: false, VK: true, kip: "kompakt", cekAcik: true });
  a.ctx.D.view = "duvar"; a.ctx.f(); a.ctx.D.view = "sonuc"; a.ctx.f(); assert.ok(!a.form.hasAttribute("inert"), "açık çekmece");
  // form zaten inert (başkasının): dokunulmaz, çıkışta da kalır
  const z = duvarSahne({ basli: false }); z.form.setAttribute("inert", ""); z.ctx.D.view = "duvar"; z.ctx.f(); assert.equal(z.ctx.D.formKilit.length, 0);
  assert.ok(!z.alan.hasAttribute("inert"), "başkasının inert formunun çocuklarına da dokunulmaz");
  z.ctx.D.view = "bos"; z.ctx.f(); assert.ok(z.form.hasAttribute("inert"));
});

test("A2-1 goster: formDuvar kipYaz'dan sonra; odak formdaysa duvar başlığına; pasif #uret aria-describedby duvar başlığı; DUVAR metinleri ve duvarHazirla aynen", () => {
  const g = kes(K, "function goster(");
  // byux12a: üretimdeki form kilidi (formYuk) kipYaz ile formDuvar arasında; sıra aynen (formDuvar kipYaz'dan sonra)
  assert.ok(g.includes("uretEtiket();uretEsitle();hakYaz();kipYaz();formYuk();formDuvar();"));
  assert.ok(g.includes("if(v==='duvar'&&form&&a&&a!==d.body&&form.contains(a))odak=true;"));
  assert.ok(g.indexOf("odak=true") < g.indexOf("D.view=v"), "odak kararı görünüm değişmeden (a hâlâ formda)");
  assert.match(K, /'aria-describedby','duvar-baslik'|duvar-baslik/);
  // kit panel.js birincil seçimi inert'i dışlar: duvarda amber duvar eyleminde
  const P = oku("assets/panel.js");
  assert.ok(/\[inert\]/.test(P), "panel.js inert'i birincil adayından çıkarır");
});

test("byux10 inceleme #1 formDuvar: kilitli form .ck-kilitli alır (iki düzende de form; ebeveyn değil: duvar kardeşte, birincili amber kalır); çıkınca yalnız kendi eklediği sınıf kalkar", () => {
  const s = duvarSahne(); s.ctx.D.view = "duvar"; s.ctx.f();
  assert.ok(s.form.classList.contains("ck-kilitli")); assert.ok(!s.izgara.classList.contains("ck-kilitli"));
  s.ctx.D.view = "sonuc"; s.ctx.f(); assert.ok(!s.form.classList.contains("ck-kilitli")); assert.equal(s.ctx.D.formKap, null);
  const b = duvarSahne({ basli: false }); b.ctx.D.view = "duvar"; b.ctx.f();
  assert.ok(b.form.classList.contains("ck-kilitli")); assert.ok(!b.izgara.classList.contains("ck-kilitli"), "ebeveyn (.st-izgara) duvarı da kapsar: sınıf almaz");
  b.ctx.D.view = "bos"; b.ctx.f(); assert.ok(!b.form.classList.contains("ck-kilitli"));
  // sınıf zaten varsa (başkasının) dokunulmaz, çıkışta da kalır
  const z = duvarSahne({ basli: false }); z.form.classList.add("ck-kilitli"); z.ctx.D.view = "duvar"; z.ctx.f(); z.ctx.D.view = "bos"; z.ctx.f();
  assert.ok(z.form.classList.contains("ck-kilitli"));
  // hiçbir şey kilitlenmediyse (kompakt kapalı çekmece zaten inert) sınıf eklenmez
  const k = duvarSahne({ basli: false }); k.form.setAttribute("inert", ""); k.ctx.D.view = "duvar"; k.ctx.f(); assert.ok(!k.form.classList.contains("ck-kilitli"));
  // görünüm sınıfı mevcut kalıplardan: SMC kilit dili (panel.css) ve kit soluk çocuk; panel.js birincil adayı .ck-kilitli içini dışlar
  const PC = oku("assets/panel.css"), PJ = oku("assets/panel.js");
  assert.ok(PC.includes(".ck-kilitli{background:var(--disabled-alan,var(--sunken));border-style:dashed}"));
  assert.ok(PJ.includes("if(x.closest('.cms-kilitli,.ck-kilitli,fieldset[disabled]'))return false;"));
});

test("byux10 inceleme #1 duvarTikMi: duvarda kilitli forma (kap hedef, nokta formda) dokunuş/tık duvara götürür; h1 bloğu, form dışı, klavye tıkı ve duvar dışı görünüm sayılmaz", () => {
  const s = duvarSahne(); const c = s.ctx;
  s.form.getBoundingClientRect = () => ({ left: 0, right: 390, top: 100, bottom: 900 });
  const main = oge("main"); main.appendChild(s.izgara);
  const ev = (target, x, y, detail = 1) => ({ target, clientX: x, clientY: y, detail });
  assert.equal(c.tik(ev(s.form, 50, 300)), false, "duvar yokken");
  c.D.view = "duvar"; c.f();
  assert.equal(c.tik(ev(s.form, 50, 300)), true, "hedef form (LinkedIn: çocuklar inert)");
  assert.equal(c.tik(ev(main, 50, 300)), true, "hedef ata (Blog/Video/Görsel: form inert)");
  assert.equal(c.tik(ev(s.bas, 50, 120)), false, "h1 bloğu açık, hedefi kendisi");
  assert.equal(c.tik(ev(main, 50, 950)), false, "form dışı");
  assert.equal(c.tik(ev(s.form, 50, 300, 0)), false, "klavye tıkı");
  const alt = oge("nav"); assert.equal(c.tik(ev(alt, 50, 850)), false, "formun üstündeki başka öğe (alt çubuk)");
  c.D.view = "sonuc"; c.f(); assert.equal(c.tik(ev(s.form, 50, 300)), false, "duvardan çıkınca");
  // formKur'daki window yakalaması önce duvarTikMi'ye bakar, sonra L12 #uret yolu aynen
  assert.ok(K.includes("if(duvarTikMi(e)){goster('duvar',true);return}if(uretB&&pasif(uretB)&&t.closest('#uret')===uretB){if(D.view==='duvar')goster('duvar',true);"));
});

/* ---------- byux5 #8: çip dokunuşu ---------- */
function cipSahne({ gizlenir = false, konuUst = 154, azHar = false } = {}) {
  const b = oge("button"), konu = oge("textarea", "konu"), uretB = oge("button", "uret"), K2 = { durum: [], sayac: 0, hata: [], secim: [] };
  b.setAttribute("data-konu", "Kafe sadakat programı");
  b.getClientRects = () => (gizlenir && konu.value ? [] : [{}]); b.closest = () => null; uretB.closest = () => null;
  konu.setSelectionRange = (a, z) => K2.secim.push([a, z]);
  konu.kay = []; konu.scrollIntoView = (o) => konu.kay.push(o); konu.closest = () => null;
  konu.getBoundingClientRect = () => ({ top: konuUst, bottom: konuUst + 120, height: 120 });
  const ctx = { b, konu, uretB, konuHataEl: {}, d: { activeElement: b }, T: (a) => a, konuSayacYaz: () => K2.sayac++, alanHata: (a, e, m) => K2.hata.push(m), durum: (m) => K2.durum.push(m),
    window: { innerHeight: 844, matchMedia: () => ({ matches: azHar }) } };
  vm.createContext(ctx); vm.runInContext(kes(K, "function azHareket(") + kes(K, "function konuGoster(") + kes(K, "function cipBagla(") + "\ncipBagla(b);", ctx); return { b, konu, uretB, K2 };
}
test("byux5 #8 çip: dokunmatikte (touch/pen) konu dolar ama odak konuya geçmez (klavye açılmaz), bir kez duyurulur; fare ve klavyede odak konuda, imleç sonda", () => {
  const t = cipSahne();
  t.b.ates("pointerdown", { pointerType: "touch" }); t.b.ates("click", { detail: 1 });
  assert.equal(t.konu.value, "Kafe sadakat programı"); assert.equal(t.K2.sayac, 1); assert.equal(JSON.stringify(t.K2.hata), '[""]');
  assert.equal(t.konu.odak.length, 0, "dokunuşta konu odaklanmaz");
  assert.equal(JSON.stringify(t.K2.durum), '["Konu yazıldı; istersen düzenle."]');
  const p = cipSahne(); p.b.ates("pointerdown", { pointerType: "pen" }); p.b.ates("click", { detail: 1 }); assert.equal(p.konu.odak.length, 0);
  const m = cipSahne(); m.b.ates("pointerdown", { pointerType: "mouse" }); m.b.ates("click", { detail: 1 });
  assert.equal(m.konu.odak.length, 1); assert.equal(JSON.stringify(m.K2.secim), "[[21,21]]"); assert.equal(m.K2.durum.length, 0);
  // klavye (Enter/Space: detail 0), önceki dokunuştan sonra bile odak konuya
  const k = cipSahne(); k.b.ates("pointerdown", { pointerType: "touch" }); k.b.ates("click", { detail: 1 }); k.b.ates("click", { detail: 0 });
  assert.equal(k.konu.odak.length, 1, "bayrak tık başına sıfırlanır");
});

test("byux5 #8 çip: dokunuşla konu dolunca çip gizlenirse odak kaydırmadan birincile; çip görünürse yerinde; bağlama tek yerden", () => {
  const g = cipSahne({ gizlenir: true }); g.b.ates("pointerdown", { pointerType: "touch" }); g.b.ates("click", { detail: 1 });
  assert.equal(JSON.stringify(g.uretB.odak), '[{"preventScroll":true}]'); assert.equal(g.konu.odak.length, 0);
  const v = cipSahne(); v.b.ates("pointerdown", { pointerType: "touch" }); v.b.ates("click", { detail: 1 });
  assert.equal(v.uretB.odak.length, 0);
  assert.ok(K.includes("$$('[data-konu]').forEach(cipBagla);"));
});

test("byux10 inceleme #2 çip: dokunuşta konu ekran dışındaysa (IG/Reels: örnekler önizlemede) ortaya kayar, odak taşınmaz; görünürse kaymaz; fare/klavyede kaydırma yok (focus getirir)", () => {
  const ig = cipSahne({ konuUst: -226 }); ig.b.ates("pointerdown", { pointerType: "touch" }); ig.b.ates("click", { detail: 1 });
  assert.equal(JSON.stringify(ig.konu.kay), '[{"block":"center","behavior":"smooth"}]'); assert.equal(ig.konu.odak.length, 0);
  const az = cipSahne({ konuUst: 900, azHar: true }); az.b.ates("pointerdown", { pointerType: "touch" }); az.b.ates("click", { detail: 1 });
  assert.equal(JSON.stringify(az.konu.kay), '[{"block":"center","behavior":"auto"}]', "azaltılmış harekette anında");
  const gor = cipSahne({ konuUst: 154 }); gor.b.ates("pointerdown", { pointerType: "touch" }); gor.b.ates("click", { detail: 1 });
  assert.equal(gor.konu.kay.length, 0, "görünürse kaymaz");
  const m = cipSahne({ konuUst: -226 }); m.b.ates("pointerdown", { pointerType: "mouse" }); m.b.ates("click", { detail: 1 });
  assert.equal(m.konu.kay.length, 0); assert.equal(m.konu.odak.length, 1);
});

/* ---------- ?v ---------- */
function htmlGez(dir, l = []) { for (const f of readdirSync(dir)) { const p = new URL(f, dir); if (statSync(p).isDirectory()) { if (!/^(assets|kit|fonts|img)$/.test(f)) htmlGez(new URL(f + "/", dir), l); } else if (f.endsWith(".html")) l.push(readFileSync(p, "utf8")); } return l; }
test("?v: studyo-kabuk.js f62 (byux12a; byux10 f60) kabuk yükleyen her sayfada (20, TR + EN); eski sürüm yok", () => {
  const H = htmlGez(SITE);
  const say = H.filter((h) => h.includes("/assets/studyo-kabuk.js?v=f80")).length;
  assert.equal(say, 20);
  assert.equal(H.filter((h) => /studyo-kabuk\.js\?v=(?!f80")/.test(h)).length, 0);
  for (const h of [TR, EN]) assert.ok(h.includes("/assets/studyo-kabuk.js?v=f80"));
});
