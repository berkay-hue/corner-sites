// node --test src/studyo-l13.test.mjs — 23.12 Stüdyo L13 [ortak] görsel seçimi ve plan bilgisi durumları (liux YOL §1 L13).
// A2-1: /gen/quota hatası birincilin hemen üstünde kit uyarısı (ck-uyari--uyari, başlık, ck-durum__kod, tek eylem "Tekrar dene"), #uret
// aria-disabled (nedeni uyarının başlığı), görsel notu kısa. A2-3: kilitli stok satırı kısa neden + ayrı ikincil yükseltme düğmesi (PRO_CAGRI
// aynen, amber yok). N3: giriş gerekiyorsa neden "Görselli seçenek için önce giriş yap" (LinkedIn "Stok görsel seçeneği…"), fiyatlı çağrı yok.
// A1-3: #hedef hata metni alanın adıyla ("Amaç en çok … karakter olabilir."). #1033: yönetici hesabında (limit null + unlimited) kilit/uyarı yok.
// Kabuk fonksiyonları kaynaktan kesilip küçük sahte DOM'da çalıştırılır (studyo-l12.test.mjs deseni).
// İnceleme düzeltmeleri: #1 kompakt kipte kotaOdak çekmeceyi açar + brif "Yeniden üret" görünür nedenli; #2 LinkedIn ≤1023 uyarı varken düğme
// yapışmaz; #3 kısa neden; #4 başarıda tek duyuru; #5 metin seçeneğin görünen adıyla.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const KURGU = oku("assets/studyo-kurgu.js");

/* ---- kaynaktan kesme: sütun 0'daki bildirimden sonraki sütun 0 bildirimine kadar ---- */
function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- küçük sahte DOM (kök bağlı: isConnected; alt ağaçta id/etiket araması) ---- */
function oge(tag, id) {
  const o = {
    tagName: (tag || "div").toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, href: "", type: "", kok: false,
    dinle: {}, addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, click() { (this.dinle.click || []).forEach((f) => f({ target: this })); },
    focus() { DOC.activeElement = this; },
    classList: {
      _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); },
      toggle(c, on) { if (on ?? !this._s.has(c)) this._s.add(c); else this._s.delete(c); },
    },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, hasAttribute(k) { return k in this.attrs; },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; },
    get nextElementSibling() { return this.nextSibling; },
    get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x.kok; },
    contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); },
    set textContent(v) { this._t = String(v); this.children.forEach((c) => (c.parentNode = null)); this.children = []; },
  };
  return o;
}
const DOC = { activeElement: null, createElement: (t) => oge(t), createTextNode: (t) => { const n = oge("#text"); n._t = String(t); return n; } };
function bul(k, sec) {
  const id = sec.startsWith("#") ? sec.slice(1) : null, tag = id ? null : sec.toUpperCase();
  const gez = (x) => { for (const c of x.children) { if ((id && c.id === id) || (tag && c.tagName === tag)) return c; const r = gez(c); if (r) return r; } return null; };
  return gez(k);
}

/* sahne: form > .st-gonder > [#uret] (blog/görsel/video/IG) ya da form > .li-gonder > .li-gonder-dugme > #uret (LinkedIn) */
function sahne({ en = false, li = false, kind = "linkedin", tok = true, cevrim = true, kompakt = false } = {}) {
  DOC.activeElement = null;
  const form = oge("form", "form"); form.kok = true;
  const gonder = oge("div"), uret = oge("button", "uret"), kvkk = oge("p");
  gonder.className = li ? "st-gonder li-gonder" : "st-gonder";
  form.appendChild(gonder);
  if (li) { const sar = oge("div"); sar.className = "st-gonder li-gonder-dugme"; sar.appendChild(uret); gonder.appendChild(sar); } else gonder.appendChild(uret);
  gonder.appendChild(kvkk);
  const D = { view: "bos", scope: "", mesgul: false, hakHata: "", hakKod: 0, hakSoruluyor: false, hakTekrar: false, plan: undefined, giris: undefined };
  const kayit = { quota: 0, durum: [], esitle: 0, brif: 0, odak: [], cekAc: [] };
  const cek = { acik: false };
  const ctx = {
    d: DOC, document: DOC, EN: en, D, form, uretB: uret, konu: oge("textarea", "konu"), navigator: { onLine: cevrim }, cfg: { kind },
    window: { ckOdak: { odakVer: (l) => { kayit.odak.push(l); const x = l.find(Boolean); if (x) x.focus(); return x; } } },
    T: (tr, e) => (en ? e : tr), el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    $: (s, k) => bul(k || form, s), koruK: (k, f) => f(), durum: (m) => kayit.durum.push(m), uretEsitle: () => { kayit.esitle++; }, brifYaz: () => { kayit.brif++; },
    quotaSor: () => { kayit.quota++; D.hakSoruluyor = true; }, oturumJeton: () => (tok ? "x".repeat(43) : null), JSON, Math, Array, String,
    VK: kompakt, kip: kompakt ? "kompakt" : "tam", cek, cekAc: (t) => { kayit.cekAc.push(t); cek.acik = true; },
  };
  const kod = ["var kotaUy=", "function kotaBaslik(", "function kotaKod(", "function kotaUyariKur(", "function kotaUyariYaz(", "function kotaOdak(", "function pasif(",
    "var DENEME_BITTI=", "var PRO_CAGRI=", "function stokDenemeBitti(", "function secenekAd(", "function hakNotMetni(", "function hakTekrarDugme(", "function gorselEylem(", "function hakTekrarKoy(",
    "function yukseltDugme(", "function girisGerek(", "function stokKilitNot(", "var HEDEF_AD=", "function hedefAd("].map((b) => kes(KABUK, b)).join("\n");
  vm.runInNewContext(kod + "\nthis.f={kotaUyariYaz,kotaOdak,hakNotMetni,hakTekrarDugme,gorselEylem,hakTekrarKoy,yukseltDugme,girisGerek,stokKilitNot,hedefAd};this.K=function(){return {uy:kotaUy,yaz:KOTA_YAZ}};", ctx);
  const uy = () => bul(form, "#st-kota-uyari");
  return { ctx, f: ctx.f, D, form, gonder, uret, kayit, uy };
}

test("A2-1: quota 500 — birincilin hemen üstünde ck-uyari--uyari (başlık, kısa neden, Kod: 500, tek Yeniden dene); #uret aria-disabled; görsel notu kısa", () => {
  const s = sahne();
  s.D.hakHata = "genel"; s.D.hakKod = 500;
  assert.equal(s.f.kotaUyariYaz(), true, "ilk görünüş true (bir kez duyurulur)");
  const u = s.uy();
  assert.ok(u && !u.hidden);
  assert.equal(u.className, "ck-uyari ck-uyari--uyari st-kota-uyari");
  assert.equal(u.getAttribute("role"), null, "rol yok: duyuru #durum'dan tek kez");
  assert.equal(s.gonder.children.indexOf(u) + 1, s.gonder.children.indexOf(s.uret), "uyarı #uret'in hemen önünde");
  const g = u.children[0];
  assert.equal(g.className, "ck-uyari__govde");
  assert.deepEqual(g.children.map((x) => [x.className, x.textContent]), [
    ["ck-uyari__baslik", "Plan bilgisi alınamadı"],
    ["ck-uyari__metin", "Kalan hakkını göremiyoruz; üretim kapalı."],
    ["ck-durum__kod", "Kod: 500"],
    ["ck-uyari__eylem", "Yeniden dene"],
  ]);
  const b = g.children[3].children;
  assert.equal(b.length, 1, "tek eylem");
  assert.equal(b[0].className, "btn btn-cizgi btn-kucuk st-gorsel-tekrar", "SMC btn-*, nötr (amber yok)");
  assert.equal(b[0].type, "button");
  assert.equal(s.uret.getAttribute("aria-disabled"), "true");
  assert.equal(s.f.kotaUyariYaz(), false, "zaten görünürken yeniden duyurulmaz");
  assert.equal([...s.gonder.children].filter((x) => x.id === "st-kota-uyari").length, 1, "tek uyarı (ikinci kez kurulmaz)");
  assert.equal(s.f.hakNotMetni(), "Görselli seçenek için plan bilgisi gerekiyor.", "inceleme #5: seçeneğin görünen adı");
  assert.equal(s.f.hakNotMetni({ vid: true }), "Görselli ve Videolu seçenekler için plan bilgisi gerekiyor.", "video: iki stok seçeneği");
});

test("A2-1: LinkedIn — düğme tek çocuklu .li-gonder-dugme içindeyse uyarı sarmalayıcının önünde (≤1023 yapışkan düğme)", () => {
  const s = sahne({ li: true });
  s.D.hakHata = "genel"; s.D.hakKod = 502;
  s.f.kotaUyariYaz();
  const sar = s.uret.parentNode;
  assert.ok(sar.classList.contains("li-gonder-dugme"));
  assert.equal(sar.children.length, 1, "düğme sarmalayıcısında yalnız #uret kalır");
  assert.equal(s.gonder.children.indexOf(s.uy()) + 1, s.gonder.children.indexOf(sar));
  assert.equal(bul(s.uy(), "#st-kota-kod").textContent, "Kod: 502");
});

test("A2-1: kod sözleşmesi — ağ: network, zaman aşımı: timeout, çevrimdışı başlık 'Bağlantı yok'; EN metinler", () => {
  const s = sahne();
  s.D.hakHata = "ag"; s.f.kotaUyariYaz();
  assert.equal(bul(s.uy(), "#st-kota-kod").textContent, "Kod: network");
  s.D.hakHata = "zaman"; s.f.kotaUyariYaz();
  assert.equal(bul(s.uy(), "#st-kota-kod").textContent, "Kod: timeout");
  const c = sahne({ cevrim: false });
  c.D.hakHata = "ag"; c.f.kotaUyariYaz();
  assert.equal(bul(c.uy(), "#st-kota-uyari-b").textContent, "Bağlantı yok");
  const e = sahne({ en: true });
  e.D.hakHata = "genel"; e.D.hakKod = 500; e.f.kotaUyariYaz();
  assert.deepEqual(e.uy().children[0].children.map((x) => x.textContent),
    ["We couldn’t check your plan", "Credits unknown; generating is paused.", "Code: 500", "Try again"]);
  assert.equal(e.f.hakNotMetni(), "The “With images” option needs your plan details.");
  assert.equal(e.f.hakNotMetni({ vid: true }), "The “With images” and “With video” options need your plan details.");
});

test("A2-1: Yeniden dene — sorgu başlar, kayıtlı not işlevleri 'bekle'ye çevirir, düğme aria-busy (etiket aynı), sonuç gelince uyarı kalkar ve odak birincile", () => {
  const s = sahne();
  s.D.hakHata = "genel"; s.D.hakKod = 500; s.f.kotaUyariYaz();
  let yazildi = 0; const yaz = () => { yazildi++; };
  const not = s.ctx.el("p", "st-gorsel-not"); s.form.appendChild(not);
  s.f.hakTekrarKoy(not, yaz); s.f.hakTekrarKoy(not, yaz);
  assert.equal(s.ctx.K().yaz.length, 1, "aynı not işlevi bir kez kaydedilir");
  const b = bul(s.uy(), "BUTTON");
  b.focus(); b.click();
  assert.equal(s.kayit.quota, 1); assert.equal(s.D.hakTekrar, true); assert.equal(yazildi, 1);
  assert.equal(b.getAttribute("aria-busy"), "true"); assert.equal(b.getAttribute("aria-disabled"), "true");
  assert.equal(b.textContent, "Yeniden dene", "meşgulde etiket değişmez (K2)");
  assert.deepEqual(s.kayit.durum, ["Plan bilgisi alınıyor…"]);
  b.click(); assert.equal(s.kayit.quota, 1, "sorgu sürerken ikinci tık yok sayılır");
  // başarı: quotaSor başarı yolu hakHata'yı temizler, aria-disabled'ı kaldırır, sonra kotaUyariYaz
  s.D.hakSoruluyor = false; s.D.hakHata = ""; s.uret.removeAttribute("aria-disabled");
  assert.equal(s.f.kotaUyariYaz(), false);
  assert.equal(s.uy().hidden, true, "uyarı kalktı");
  assert.equal(DOC.activeElement, s.uret, "odak kaybolan düğmenin altındaki birincile");
  assert.equal(s.uret.getAttribute("aria-disabled"), null);
});

test("A2-1: kilitli üret'e dokunma/Enter → odak uyarının Yeniden dene düğmesine; uyarı yokken kotaOdak false", () => {
  const s = sahne();
  assert.equal(s.f.kotaOdak(), false);
  s.D.hakHata = "genel"; s.D.hakKod = 500; s.f.kotaUyariYaz();
  assert.equal(s.f.kotaOdak(), true);
  assert.equal(DOC.activeElement, bul(s.uy(), "BUTTON"));
  assert.deepEqual(s.kayit.cekAc, [], "tam kipte çekmece yok");
});

test("inceleme #1: kompakt kipte (video/görsel sonuç görünümü) kotaOdak önce çekmeceyi tetikleyiciyle açar, odak Yeniden dene'ye; açıksa yeniden açmaz", () => {
  const s = sahne({ kompakt: true });
  s.D.hakHata = "genel"; s.D.hakKod = 500; s.f.kotaUyariYaz();
  const brif = oge("button", "brif-yeniden");
  assert.equal(s.f.kotaOdak(brif), true);
  assert.deepEqual(s.kayit.cekAc, [brif], "tetik = brif Yeniden üret (kapanınca odak döner)");
  assert.equal(DOC.activeElement, bul(s.uy(), "BUTTON"));
  s.f.kotaOdak(brif);
  assert.equal(s.kayit.cekAc.length, 1, "çekmece açıkken ikinci kez açılmaz");
});

test("inceleme #1 kaynak: brif 'Yeniden üret' kilitliyken görünür neden (#brif-kota, aria-describedby) ve pencere yakalaması kotaOdak(by)", () => {
  assert.ok(KABUK.includes("var kt=el('p','st-brif-degisti');kt.id='brif-kota';kt.hidden=true;"));
  const b = kes(KABUK, "function brifYaz0(");
  assert.ok(b.includes("var kt=$('#brif-kota'),kh=!!(D.hakHata&&!D.mesgul&&!kn0);if(kt){kt.hidden=!kh;kt.textContent=kh?kotaBaslik()+T('. “Konu ve ayarlar”ı açıp yeniden dene.','. Open “Topic & settings” to try again.'):''}"));
  assert.ok(b.includes("if(kn0)yu.setAttribute('aria-describedby','brif-mesgul');else if(kh)yu.setAttribute('aria-describedby','brif-kota');else yu.removeAttribute('aria-describedby')"), "kvux6: kayıt/ses nedeni önce");
  const f = kes(KABUK, "function formKur(");
  const satir = f.split("\n").find((x) => x.includes("window.addEventListener('click'"));
  assert.ok(satir.includes("by=t.closest('#brif-yeniden');if(by&&pasif(by)&&D.hakHata&&!kilitNeden())kotaOdak(by)"), "kvux6: kayıt/ses kilidinde çekmece açılmaz");
  // çalıştır: kilitli brif düğmesine dokunma → kotaOdak(by); kilit yoksa, hata yoksa ya da meşgulken dokunmaz
  const kos = ({ hata = "genel", kilit = true, mesgul = false, kn = "" } = {}) => {
    const by = oge("button", "brif-yeniden"); if (kilit) by.setAttribute("aria-disabled", "true");
    const cagri = []; let dinle = null;
    const ctx = { D: { view: "sonuc", mesgul, hakHata: hata }, uretB: oge("button", "uret"), goster() {}, kotaOdak: (t) => cagri.push(t), kilitNeden: () => kn, duvarTikMi: () => false,
      pasif: (x) => x.getAttribute("aria-disabled") === "true", window: { addEventListener: (t, fn) => { dinle = fn; } } };
    vm.runInNewContext(satir, ctx);
    dinle({ target: { closest: (q) => (q === "#brif-yeniden" ? by : null) } });
    return cagri.map((x) => x.id);
  };
  assert.deepEqual(kos(), ["brif-yeniden"]);
  assert.deepEqual(kos({ hata: "" }), [], "kota hatası yok (ör. meşgul kilidi)");
  assert.deepEqual(kos({ kilit: false }), []);
  assert.deepEqual(kos({ mesgul: true }), []);
  assert.deepEqual(kos({ kn: "kayit" }), [], "kvux6: video kaydı sürerken kota çekmecesi açılmaz");
  assert.deepEqual(kos({ kn: "ses" }), []);
  assert.ok(kes(KABUK, "function kotaOdak(").includes("var kc=VK&&kip==='kompakt';if(kc&&!cek.acik)cekAc(tetik);"));
});

test("L13 ölçümü: çekmece perdesi body'nin başında — eşit z katmanında (--ck-z-side-ust = --ck-z-side) form perdenin üstünde, çekmeceye dokunuş perdeye gitmez", () => {
  const b = kes(KABUK, "function brifKur(");
  assert.ok(b.includes("d.body.insertBefore(p,d.body.firstChild);cek.perde=p;"));
  assert.ok(!b.includes("d.body.appendChild(p)"));
  assert.match(oku("assets/tokens.css"), /--ck-z-side-ust:var\(--ck-z-side\)/, "eşit z (değişirse bu düzeltme yeniden değerlendirilir)");
  assert.ok(oku("assets/studyo-kurgu.css").includes("[data-kip=kompakt] #form.st-yaz{position:fixed;top:0;right:0;bottom:0;z-index:var(--ck-z-side-ust);"));
  assert.ok(oku("assets/studyo-kurgu.css").includes("[data-cekmece=acik] .st-cek-perde{display:block;position:fixed;inset:0;z-index:var(--ck-z-side);"));
});

test("inceleme #4: Yeniden dene başarısı tek duyuru — form altı satırı kalan hakkı söylüyorsa sessiz, söylemiyorsa 'Plan bilgisi alındı.'; görsel notu okunmaz", () => {
  const kos = (fa) => {
    const durumlar = []; let zam = null;
    const ctx = { D: { hakTekrar: true }, durum: (m) => durumlar.push(m), T: (t) => t, $: (q) => (q === "#st-form-alt" ? fa : { textContent: "Görsel notu" }), setTimeout: (f) => { zam = f; } };
    vm.runInNewContext(kes(KABUK, "function hakTekrarDuyur(") + "\nhakTekrarDuyur();", ctx);
    zam();
    return durumlar;
  };
  assert.deepEqual(kos({ hidden: false, textContent: "Bu ay 56 hakkın kaldı." }), [], "form altı aria-live zaten söylüyor");
  assert.deepEqual(kos({ hidden: true, textContent: "" }), ["Plan bilgisi alındı."]);
  assert.deepEqual(kos(null), ["Plan bilgisi alındı."]);
  assert.ok(!kes(KABUK, "function hakTekrarDuyur(").includes("#gorsel-not"));
});

test("A2-1 kaynak: üret kilidi tüm yollarda korunur (uret, uretMesgul, goster, brif), açıklama uyarı başlığı, quota iki yolda uyarıyı çizer", () => {
  assert.match(KABUK, /function uret\(\)\{\n  if\(!cfg\|\|D\.mesgul\)return;\n  var kn=kilitNeden\(\);if\(kn\)\{formNot\(KILIT_SOZ\[kn\],'uyari'\);return\}\n  if\(D\.hakHata\)\{kotaOdak\(\);return\}/);
  assert.ok(KABUK.includes("uretB.removeAttribute('aria-busy');if(!D.hakHata)uretB.removeAttribute('aria-disabled')"));
  assert.ok(KABUK.includes("if(uretB&&!D.mesgul&&!D.hakHata&&!/^(yakinda|kapasite)$/.test(D.scope))uretB.removeAttribute('aria-disabled')"));
  assert.ok(KABUK.includes("if(D.mesgul||D.hakHata||kn0)yu.setAttribute('aria-disabled','true')"));
  assert.ok(KABUK.includes("var IDS=['st-form-alt','duvar-baslik','st-kota-uyari-b'];"));
  assert.ok(KABUK.includes("D.hakHata&&!D.mesgul&&$('#st-kota-uyari-b')?'st-kota-uyari-b':'st-form-alt'"));
  assert.ok(KABUK.includes("if(D.view==='duvar')goster('duvar',true);else if(D.hakHata)kotaOdak()"), "pencere yakalaması: duvar (L12) + kota");
  assert.ok(KABUK.includes("else if(D.hakHata)kotaOdak();return}uret()"), "form submit");
  const q = kes(KABUK, "function quotaSor(");
  assert.equal((q.match(/kotaUyariYaz\(\)/g) || []).length, 3, "başarı, hata, not_ready");
  assert.match(q, /D\.hakHata='';kotaUyariYaz\(\);hakKapali\(\)/, "not_ready: kota uyarısı kalkar, çok yakında duvarı");
  assert.match(q, /if\(D\.hakTekrar\)hakTekrarDuyur\(hakHataMetni\(\)\);else if\(yeni\)durum\(kotaBaslik\(\)\)/, "tek duyuru");
  // görsel notunda artık Tekrar dene yok (eylem uyarıda); eski radyoya odak taşıma kalktı
  assert.doesNotMatch(kes(KABUK, "function hakTekrarKoy("), /hakTekrarDugme/);
});

test("A2-3: kilitli stok — kısa neden + ayrı ikincil yükseltme düğmesi (btn-cizgi btn-kucuk, PRO_CAGRI aynen, data-ck-yukselt), notun ardındaki eylem satırında", () => {
  const s = sahne();
  s.D.plan = "basic"; s.D.stokDeneme = { limit: 1, used: 1 };
  assert.deepEqual(JSON.parse(JSON.stringify(s.f.stokKilitNot())), { metin: "Deneme görseli kullanıldı — Pro’da sınırsız.", dugme: true });
  s.D.stokDeneme = null;
  assert.deepEqual(JSON.parse(JSON.stringify(s.f.stokKilitNot())), { metin: "Görselli seçenek Pro ve Enterprise planlarıyla açılır.", dugme: true });
  assert.equal(s.f.stokKilitNot({ vid: true }).metin, "Görselli ve Videolu seçenekler Pro ve Enterprise planlarıyla açılır.", "inceleme #5: video iki seçeneği kapsar");
  const a = s.f.yukseltDugme();
  assert.equal(a.tagName, "A"); assert.equal(a.className, "btn btn-cizgi btn-kucuk st-gorsel-bag");
  assert.equal(a.textContent, "Pro’ya geç · 3.299 TL/ay, KDV dahil"); assert.equal(a.href, "/fiyatlar#pl-pro"); assert.ok(a.hasAttribute("data-ck-yukselt"));
  const fs = oge("fieldset"), not = oge("p", "gorsel-not"); fs.appendChild(not); s.form.appendChild(fs);
  s.f.gorselEylem(not, a);
  const ey = not.nextElementSibling;
  assert.ok(ey.classList.contains("st-gorsel-eylem")); assert.equal(ey.hidden, false);
  assert.deepEqual(ey.children, [a]); assert.equal(not.children.length, 0, "düğme notun (aria-describedby) içinde değil");
  s.f.hakTekrarKoy(not, null);
  assert.equal(ey.hidden, true); assert.equal(ey.children.length, 0, "eylem satırı boşalır");
  const e = sahne({ en: true }); e.D.plan = "basic";
  assert.equal(e.f.stokKilitNot().metin, "The “With images” option comes with the Pro and Enterprise plans.");
  assert.equal(e.f.stokKilitNot({ vid: true }).metin, "The “With images” and “With video” options come with the Pro and Enterprise plans.");
  assert.equal(e.f.yukseltDugme().textContent, "Upgrade to Pro · $79/mo, VAT included");
  assert.equal(e.f.yukseltDugme().href, "/en/pricing#pl-pro");
});

test("N3: giriş gerekiyorsa (login_required, giriş duvarı, jetonsuz misafir) neden 'Görselli seçenek için önce giriş yap', düğme/fiyat yok", () => {
  for (const [ad, kur, tok] of [["D.giris", (D) => { D.giris = true; D.plan = "anon"; }, true], ["scope giris", (D) => { D.scope = "giris"; }, true],
    ["jetonsuz anon", (D) => { D.plan = "anon"; }, false], ["jetonsuz, plan yok", () => {}, false]]) {
    const s = sahne({ tok }); kur(s.D);
    assert.equal(s.f.girisGerek(), true, ad);
    const k = s.f.stokKilitNot();
    assert.equal(k.metin, "Görselli seçenek için önce giriş yap.", ad); assert.equal(k.dugme, false, ad);
    assert.equal(s.f.stokKilitNot({ vid: true }).metin, "Görselli ve Videolu seçenekler için önce giriş yap.", ad);
    assert.ok(!/3\.299|Pro’ya geç/.test(k.metin), ad);
  }
  const e = sahne({ en: true }); e.D.giris = true;
  assert.equal(e.f.stokKilitNot().metin, "Sign in first to use the “With images” option.");
  // girişli Basic: giriş değil, plan nedeni
  const b = sahne(); b.D.plan = "basic"; b.D.giris = false;
  assert.equal(b.f.girisGerek(), false);
  // jetonlu ama plan henüz bilinmiyor (kota yolda): giriş sayılmaz
  assert.equal(sahne().f.girisGerek(), false);
});

test("#1033: yönetici hesabı (limit null + unlimited + yonetici) — stok açık, kilit ve kota uyarısı yok, giriş gerekmez", () => {
  const D = { plan: undefined, hakScope: "user", left: null, cap: 3, stock: undefined, ay: null, giris: undefined, hakHata: "", hakSoruluyor: false };
  const ctx = { D, cfg: { yol: "/gen/linkedin" }, Math, oturumJeton: () => "x".repeat(43), hakGeldi: true, harcaP: null, planlaGoster() {} /* L14 */ };
  vm.runInNewContext(["var AY_TUR=", "function ayBilgi(", "function hakAl(", "function stokDenemeAl(", "function stokDenemeVar(", "function stokDurum(", "function girisGerek("]
    .map((b) => kes(KABUK, b)).join("\n") + "\nthis.f={hakAl,stokDurum,girisGerek};", ctx);
  ctx.f.hakAl({ ok: true, left: 1e6, cap: 1e6, scope: "plan", plan: "pro", unlimited: true, yonetici: true, stock: true,
    month: { linkedin_blog: { used: 75, limit: null, sinirsiz: true }, video_gorsel: { used: 40, limit: null, sinirsiz: true } } });
  assert.equal(D.yonetici, true);
  assert.equal(ctx.f.stokDurum(), "acik");
  assert.equal(ctx.f.girisGerek(), false);
  const s = sahne(); Object.assign(s.D, { plan: "pro", yonetici: true, giris: false });
  assert.equal(s.f.kotaUyariYaz(), false); assert.equal(s.uy(), null, "kota başarılı: uyarı hiç kurulmaz");
  assert.equal(s.uret.getAttribute("aria-disabled"), null);
});

test("A2-3 + N3 kaynak: gorselSecim notu stokKilitNot + gorselEylem kullanır; 'hesabında şu an…' ve uye() kalktı; L12 duvar davranışı aynen", () => {
  const g = kes(KABUK, "function gorselSecim(");
  assert.ok(g.includes("if(x==='kilit'){var kn=stokKilitNot();not.textContent=kn.metin;if(kn.dugme)gorselEylem(not,yukseltDugme());return}"));
  assert.ok(g.includes("if(x==='hata')return hakNotMetni();"));
  assert.ok(g.includes("if(x==='kilit')return stokKilitNot().metin;"));
  assert.doesNotMatch(g, /function uye\(|function bag\(/);
  for (const [ad, s] of [["kabuk", KABUK], ["kurgu", KURGU]]) {
    assert.ok(!s.includes("bu planlardan biri tanımlı değil"), ad);
    assert.ok(!s.includes("isn’t on one of these plans yet"), ad);
  }
  // L12: duvar eylemi birincil, kilitli üret'e dokununca duvar başlığı, hak gelince duvar kapanır
  assert.ok(KABUK.includes("a.setAttribute('data-birincil','')"));
  assert.ok(KABUK.includes("if(D.view==='duvar'&&D.left>0&&/^(plan|user|global|demo)$/.test(D.scope))goster(D.kartVar?'sonuc':'bos',false);"));
  // fiyat ve plan metni aynen
  assert.ok(KABUK.includes("var PRO_CAGRI=T('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included'),PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro';"));
  assert.ok(KURGU.includes("var PRO_CAGRI=T('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included'),PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro';"));
  assert.ok(KABUK.includes("var DENEME_BITTI=T('Deneme görseli kullanıldı — Pro’da sınırsız','Trial image used — unlimited on Pro');"));
  // dışa açık API (kurgu aynı dili kullanır)
  assert.ok(KABUK.includes("hakNotMetni:hakNotMetni,stokKilitNot:stokKilitNot,girisGerek:girisGerek,gorselEylem:gorselEylem,yukseltDugme:yukseltDugme,"));
});

test("N3 + A2-3 kurgu (/gorsel, /video): yalnız kilit/giriş kalıbı — S.stokKilitNot, ayrı düğme S.gorselEylem + S.yukseltDugme; gUye kalktı; not kısa", () => {
  assert.doesNotMatch(KURGU, /gUye/);
  assert.ok(KURGU.includes("if(dr==='kilit'&&typeof S.stokKilitNot==='function'){\n    var kn=S.stokKilitNot({vid:VID});gNot.textContent=kn.metin;\n    if(kn.dugme&&typeof S.gorselEylem==='function'&&typeof S.yukseltDugme==='function')S.gorselEylem(gNot,S.yukseltDugme());\n    return;\n  }"));
  assert.ok(KURGU.includes("if(dr==='kilit')return typeof S.stokKilitNot==='function'?S.stokKilitNot({vid:VID}).metin:"));
  assert.ok(KURGU.includes("if(dr==='hata'&&typeof S.hakNotMetni==='function')return S.hakNotMetni({vid:VID});"));
  // kurgu davranışı: kabuktan verilen nedenle not yazılır, düğme eylem satırına gider (sahte S ile gNotYaz'ın kilit dalı)
  const i = KURGU.indexOf("  if(dr==='kilit'&&typeof S.stokKilitNot==='function'){"), j = KURGU.indexOf("  gNot.textContent=gNeden();", i);
  const dal = KURGU.slice(i, j);
  for (const [k, beklenen] of [[{ metin: "Görselli ve Videolu seçenekler için önce giriş yap.", dugme: false }, 0], [{ metin: "Görselli ve Videolu seçenekler Pro ve Enterprise planlarıyla açılır.", dugme: true }, 1]]) {
    const gNot = { textContent: "" }, eylem = [], arg = [];
    const S = { stokKilitNot: (o) => { arg.push(o); return k; }, gorselEylem: (n, b) => eylem.push([n, b]), yukseltDugme: () => "DUGME" };
    vm.runInNewContext("(function(){var dr='kilit';" + dal + "})()", { S, gNot, VID: true });
    assert.deepEqual(JSON.parse(JSON.stringify(arg)), [{ vid: true }], "video sayfası iki seçeneği adlandırır");
    assert.equal(gNot.textContent, k.metin); assert.equal(eylem.length, beklenen);
    if (beklenen) assert.deepEqual(eylem[0], [gNot, "DUGME"]);
  }
});

test("A1-3: #hedef hata metni alanın adıyla — LinkedIn 'Amaç en çok … karakter olabilir.', blog (byux10 Y1) '“Okuru neye yönlendirelim?” alanı …', sunucu reddi de aynı ad", () => {
  for (const [kind, en, ad] of [["linkedin", false, "Amaç"], ["linkedin", true, "The goal"], ["blog", false, "“Okuru neye yönlendirelim?” alanı"], ["blog", true, "The “Where should readers go next?” field"], ["ig", false, "Hedef"]]) {
    const s = sahne({ kind, en });
    assert.equal(s.f.hedefAd()[en ? 1 : 0], ad, kind);
  }
  const d = kes(KABUK, "function dogrula(");
  assert.ok(d.includes("var ha=hedefAd();alanHata(hedef,hedefHataEl,T(ha[0]+' en çok '+cfg.hedefMax+' karakter olabilir.',ha[1]+' can be at most '+cfg.hedefMax+' characters.'))"));
  assert.ok(!KABUK.includes("T('Hedef en çok '"));
  assert.ok(KABUK.includes("T(ha[0]+' kabul edilmedi; kısaltıp yeniden dene.',ha[1]+' wasn’t accepted; shorten it and try again.')"));
  // TR ve EN etiketleri hata metnindeki adla uyumlu
  assert.ok(oku("index.html").includes('for="hedef">Gönderinin amacı <span class="zor">(isteğe bağlı)</span>'));
  assert.ok(oku("en/index.html").includes('for="hedef">Goal of the post <span class="zor">(optional)</span>'));
  assert.ok(oku("blog.html").includes('for="hedef">Okuru neye yönlendirelim? <span class="zor">(isteğe bağlı)</span>'));
  assert.ok(oku("en/blog.html").includes('for="hedef">Where should readers go next? <span class="zor">(optional)</span>'));
  // dogrula'nın hedef satırı çalışır: 201 karakter → "Amaç en çok 200 karakter olabilir."
  const hedef = oge("input", "hedef"); hedef.value = "a".repeat(201); const he = oge("p", "hedef-hata"); let odak = null;
  const ctx = { cfg: { kind: "linkedin", hedefMax: 200 }, hedef, hedefHataEl: he, konu: { value: "konu" }, stil: null, KONU_MAX: 300, STIL_MAX: 3000, T: (t) => t, $: () => null,
    alanHata: (inp, el, m) => { if (el) { el.textContent = m || ""; el.hidden = !m; } }, formNot() {}, formAc: (x) => { odak = x; }, konuHataEl: null };
  vm.runInNewContext([kes(KABUK, "var HEDEF_AD="), kes(KABUK, "function hedefAd("), "function konuDeger(){return konu.value}", kes(KABUK, "function dogrula(")].join("\n") + "\nthis.sonuc=dogrula();", ctx);
  assert.equal(ctx.sonuc, false); assert.equal(he.textContent, "Amaç en çok 200 karakter olabilir."); assert.equal(odak, hedef);
});

test("inceleme #5: LinkedIn mkNotAd notu 'Stok görsel' adına çevirir (kabuk metinleri 'Görselli seçenek' / '“With images”' kalıbında)", () => {
  const LI = oku("assets/studyo-linkedin.js");
  const m = LI.match(/var R=(\[\[[^\n]*?\]\]);/);
  assert.ok(m, "mkNotAd çeviri tablosu");
  const R = vm.runInNewContext(m[1]);
  const cevir = (x) => R.reduce((y, r) => y.split(r[0]).join(r[1]), x);
  const tr = sahne(), en = sahne({ en: true });
  assert.equal(cevir(tr.f.hakNotMetni()), "Stok görsel seçeneği için plan bilgisi gerekiyor.");
  tr.D.giris = true; assert.equal(cevir(tr.f.stokKilitNot().metin), "Stok görsel seçeneği için önce giriş yap.");
  tr.D.giris = false; tr.D.plan = "basic"; assert.equal(cevir(tr.f.stokKilitNot().metin), "Stok görsel seçeneği Pro ve Enterprise planlarıyla açılır.");
  assert.equal(cevir(en.f.hakNotMetni()), "The “Stock image” option needs your plan details.");
  en.D.giris = true; assert.equal(cevir(en.f.stokKilitNot().metin), "Sign in first to use the “Stock image” option.");
});

test("inceleme #2 CSS: LinkedIn ≤1023 plan uyarısı görünürken birincil yapışmaz (uyarı ile düğme formun sonunda birlikte)", () => {
  const css = oku("assets/studyo-linkedin.css");
  assert.ok(css.includes('#icerik:not(:has(.st-onizle:is([data-gorunum="sonuc"],[data-gorunum="hata"],[data-gorunum="duvar"]))) #form:not(:has(#st-kota-uyari:not([hidden]))) .li-gonder-dugme{position:sticky;'));
});

test("?v: studyo-kabuk.js f46 ve studyo-kurgu.js f39 her HTML'de (TR + en/) tek sürüm; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { kabuk: 0, kurgu: 0 };
  for (const p of html) {
    const h = oku(p);
    const k = h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || [], g = h.match(/\/assets\/studyo-kurgu\.js\?v=[A-Za-z0-9]+/g) || [];
    for (const x of k) assert.equal(x, "/assets/studyo-kabuk.js?v=f82", p);
    for (const x of g) assert.equal(x, "/assets/studyo-kurgu.js?v=f107", p);
    say.kabuk += k.length; say.kurgu += g.length;
  }
  assert.deepEqual(say, { kabuk: 20, kurgu: 4 });
});
