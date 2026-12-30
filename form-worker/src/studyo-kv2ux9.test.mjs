/* kv2ux9 · Kabuk mesajları: vazgeçme bildirimi, üretim hatası gövdesi, e-posta uyarısı, açılamayan taslak notu, kaydedilemedi uyarısı ve
   devreden küçük işler. Gerçek kaynaktan kesilen işlevler sahte DOM'da koşulur (li2ux10 deseni); üretim, ses ve yayın çağrısı yok. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kabuk.js"), SC = oku("assets/studyo.css"), VC = oku("assets/studyo-video.css"), LC = oku("assets/studyo-linkedin.css"), B = oku("assets/studyo-blog.js"), L = oku("assets/studyo-linkedin.js");
const temiz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
function kes(src, bas) {
  const i = src.indexOf("\n" + bas); assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g; re.lastIndex = i + 1; const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}
const mikro = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };

function dom() {
  const belge = { activeElement: null };
  const og = (tag, id = "") => {
    const o = {
      tagName: tag.toUpperCase(), id, hidden: false, children: [], attrs: {}, dinle: {}, _t: "", className: "", href: "", parentNode: null,
      setAttribute(k, v) { o.attrs[k] = String(v); }, getAttribute(k) { return o.attrs[k] ?? null; }, removeAttribute(k) { delete o.attrs[k]; },
      addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); }, tikla() { (o.dinle.click || []).forEach((f) => f()); },
      get isConnected() { let x = o; while (x.parentNode) x = x.parentNode; return x === belge.body; },
      cikar(c) { o.children.splice(o.children.indexOf(c), 1); c.parentNode = null; if (c.contains(belge.activeElement)) belge.activeElement = belge.body; },
      appendChild(c) { if (c.parentNode) c.parentNode.cikar(c); o.children.push(c); c.parentNode = o; return c; },
      insertBefore(c, ref) { if (c.parentNode) c.parentNode.cikar(c); const i = ref ? o.children.indexOf(ref) : -1; if (i < 0) o.children.push(c); else o.children.splice(i, 0, c); c.parentNode = o; return c; },
      removeChild(c) { o.cikar(c); return c; },
      get firstElementChild() { return o.children[0] || null; }, get nextElementSibling() { return o.nextSibling; }, get firstChild() { return o.children[0] || null; }, get nextSibling() { const p = o.parentNode; return p ? p.children[p.children.indexOf(o) + 1] || null : null; },
      contains(x) { for (; x; x = x.parentNode) if (x === o) return true; return false; },
      querySelector(s) { const c = s.slice(1); for (const x of o.children) { if ((x.className + " " + (x.attrs.class || "")).split(" ").includes(c)) return x; const r = x.querySelector(s); if (r) return r; } return null; },
      focus() { belge.activeElement = o; }, select() { belge.activeElement = o; },
      get textContent() { return o._t + o.children.map((c) => c.textContent).join(""); }, set textContent(v) { [...o.children].forEach((c) => o.cikar(c)); o._t = String(v); },
    };
    Object.defineProperty(o, "classList", { value: { contains: (c) => o.className.split(" ").includes(c) } });
    return o;
  };
  belge.body = og("body"); belge.activeElement = belge.body;
  belge.createElement = (t) => og(t); belge.createElementNS = (n, t) => og(t); belge.createTextNode = (t) => { const x = og("#text"); x._t = String(t); return x; };
  const bul = (id) => { const gez = (x) => { for (const c of x.children) { if (c.id === id) return c; const r = gez(c); if (r) return r; } return null; }; return gez(belge.body); };
  const el = (t, c, m) => { const e = og(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; };
  return { belge, og, bul, el, $: (s) => bul(s.slice(1)) };
}

/* ---------- 1) vazgeçme ---------- */
test("1) Vazgeç: görünür bildirim; konu doluysa 'Konun duruyor.' eklenir, boşsa eklenmez; hak hakkında söz yok (TR + EN)", () => {
  for (const [en, konu, bek] of [[false, "Konum", "Vazgeçildi. Konun duruyor."], [false, "  ", "Vazgeçildi."], [true, "Topic", "Cancelled. Your topic is still here."], [true, "", "Cancelled."]]) {
    const k = { bildirim: [], durum: [], odak: 0 };
    const ctx = { D: { istek: 1, kartVar: false }, T: (a, e) => (en ? e : a), konu: { value: konu, focus() { k.odak++; } }, VK: false, kip: "", $: () => null,
      durdur() {}, uretMesgul() {}, uretBitti() {}, goster() {}, quotaSor() {}, bildirim: (m) => k.bildirim.push(m), durum: (m) => k.durum.push(m) };
    vm.runInNewContext(kes(K, "function vazgec(") + "\nvazgec();", ctx);
    assert.deepEqual(k.bildirim, [bek]); assert.deepEqual(k.durum, [], "tek duyuru: bildirim kendisi söyler"); assert.equal(k.odak, 1); assert.equal(ctx.D.istek, 2);
  }
  assert.ok(!/hak|credit/i.test(kes(K, "function vazgec(").match(/bildirim\(.*?\);/)[0]));
});

/* ---------- 2) üretim hatası ---------- */
function hataKart(kod, en = false) {
  const o = dom(), og = (t, id) => { const e = o.og(t, id); o.belge.body.appendChild(e); return e; };
  for (const id of ["hata-baslik", "hata-metin", "hata-hak", "hata-tekrar"]) og("p", id);
  const k = { durum: [] };
  const ctx = { D: { plan: "anon", deneme: 0 }, T: (a, e) => (en ? e : a), EN: en, $: (s) => (s.includes(" ") ? null : o.$(s)), ayBilgi: () => null, hataKodYaz: (a, b) => { k.kod = b; }, goster() {}, durum: (m) => k.durum.push(m) };
  const i = K.indexOf("var HATA="), j = K.indexOf("\n};", i) + 3; assert.ok(i > 0 && j > i);
  vm.runInNewContext(K.slice(i, j) + "\n" + kes(K, "function hataGoster(") + "\nhataGoster(" + JSON.stringify(kod) + ",true,false);", ctx);
  return { ...o, k, b: o.bul("hata-baslik").textContent, m: o.bul("hata-metin"), hak: o.bul("hata-hak"), d: o.bul("hata-tekrar") };
}
test("2) yapay zekâ yanıt vermediğinde ve süre dolduğunda kart ne olduğunu ve sonraki adımı söyler; kod ve düğme aynı (TR + EN)", () => {
  for (const en of [false, true]) {
    const a = hataKart("llm_fail", en);
    assert.equal(a.b, en ? "We couldn’t write the draft" : "Taslak yazılamadı"); assert.equal(a.m.hidden, false);
    assert.equal(a.m.textContent, en ? "The AI didn’t respond. Your topic is still here; you can try again." : "Yapay zekâ yanıt vermedi. Konun duruyor; yeniden deneyebilirsin.");
    assert.equal(a.k.kod, "llm_fail"); assert.equal(a.d.textContent, en ? "Try again · 1 credit" : "Tekrar dene · 1 hak");
    const z = hataKart("zaman", en);
    assert.equal(z.b, en ? "No response came back." : "Yanıt gelmedi."); assert.equal(z.m.hidden, false);
    assert.equal(z.m.textContent, en ? "Your topic is still here; you can try again." : "Konun duruyor; yeniden deneyebilirsin."); assert.equal(z.k.kod, "timeout");
  }
});

/* ---------- 3) e-posta doğrulama ---------- */
test("3) e-posta uyarısı: 'Ayarlar’ı aç' bağlantılı, iki kez yazılmaz; denetim metne değil duruma bakar", () => {
  const i = K.indexOf("function formNot(m,tur){"), s = "{formNot('');return}\n  dogrulaNotEsitle()}", j = K.indexOf(s, i);
  for (const en of [false, true]) {
    const o = dom(), b = o.og("button", "uret"), fn = o.og("p", "form-not"); o.belge.body.appendChild(b); o.belge.body.appendChild(fn);
    const ctx = { d: o.belge, T: (a, e) => (en ? e : a), uretB: b, formNotEl: fn };
    vm.runInNewContext(K.slice(i, j + s.length) + "\nthis.f={formNot:formNot,uye:dogrulaUye,SOZ:DOGRULA_SOZ};", ctx);
    const gorunen = () => o.belge.body.children.filter((x) => x !== b && !x.hidden && x.textContent);
    ctx.f.uye({ email_verified: false }); assert.equal(gorunen().length, 1);
    ctx.f.formNot(ctx.f.SOZ, "uyari"); ctx.f.uye({ email_verified: false });
    assert.equal(gorunen().length, 1, "bağlantı eklenince metin değişse de tek uyarı"); assert.equal(gorunen()[0], fn);
    assert.equal(fn.children.length, 1); assert.equal(fn.children[0].textContent, en ? "Open Settings" : "Ayarlar’ı aç"); assert.equal(fn.children[0].href, en ? "/en/hesap/settings#a-dogrula" : "/hesap/ayarlar#a-dogrula");
    ctx.f.uye({ email_verified: true }); assert.equal(gorunen().length, 0, "doğrulanınca ikisi de kalkar");
  }
  assert.ok(!/textContent===DOGRULA|indexOf\(DOGRULA/.test(K));
});

/* ---------- 4 + 6) formun üstündeki taslak notu ---------- */
function notKur({ sinif = "not", en = false, bas = [] } = {}) {
  const o = dom(), f = o.og("form", "form"), a = o.og("div"), n = o.og("p", "aktarim-not"); n.className = sinif; n.hidden = true;
  for (const c of bas) { const e = o.og("div"); e.className = c; f.appendChild(e); }
  a.className = "st-alan"; a.appendChild(o.og("textarea", "konu")); a.appendChild(n); f.appendChild(a); o.belge.body.appendChild(f);
  const ctx = { d: o.belge, $: o.$, el: o.el, T: (x, e) => (en ? e : x), D: {}, form: f, hesapYol: () => "/hesap/giris", urlTaslakSil() {}, durum() {} };
  vm.runInNewContext(["var NS=", "var satirSinif=", "function uyariSimge(", "function aktarimUst(", "function aktarimNot(", "function aktarimBitir("].map((b) => kes(K, b)).join("\n") + "\nthis.f={not:aktarimNot,bitir:aktarimBitir};", ctx);
  return { ...o, form: f, n, f: ctx.f };
}
const parca = (n) => n.children.map((c) => (c.attrs.class || c.className));
test("4) bulunamayan taslak: not formun en üstünde kit bilgi uyarısı: simge, metin ve tek çizgili 'Geçmişi aç' düğmesi (TR + EN)", () => {
  for (const en of [false, true]) {
    const o = notKur({ en }), m = en ? "Not found." : "Taslak bulunamadı.", ad = en ? "Open History" : "Geçmişi aç";
    o.f.not(m, false, { href: "/hesap/gecmis", metin: ad });
    assert.equal(o.form.children[0], o.n); assert.equal(o.n.className, "ck-uyari ck-uyari--bilgi"); assert.equal(o.n.hidden, false);
    assert.deepEqual(parca(o.n), ["ck-ikon", "ck-uyari__govde"]); assert.equal(o.n.children[0].getAttribute("aria-hidden"), "true");
    const g = o.n.children[1]; assert.deepEqual(parca(g), ["ck-uyari__metin", "ck-uyari__eylem"]); assert.equal(g.children[0].textContent, m);
    const [a] = g.children[1].children; assert.equal(a.className, "btn btn-cizgi btn-kucuk"); assert.equal(a.textContent, ad); assert.equal(a.getAttribute("data-ck-birincil"), null);
  }
  const t = kes(K, "function taslakAc(");
  assert.ok(t.includes("Taslak bulunamadı ya da 3 günlük saklama süresi doldu."), "3 günlük saklama cümlesi aynen");
});
test("4b) not çekmece ve sayfa başlığının altında, alanların üstünde durur; ikinci yazışta yerinde kalır", () => {
  const o = notKur({ bas: ["st-cek-bas", "st-sayfa-bas"] });
  o.f.not("A"); o.f.not("B");
  assert.deepEqual(o.form.children.map((c) => c.className), ["st-cek-bas", "st-sayfa-bas", "ck-uyari ck-uyari--bilgi", "st-alan"]);
  assert.equal(o.n.children.length, 2, "eski içerik birikmez"); assert.equal(o.n.textContent, "B");
});
test("6) düğmesiz sade not: boş eylem kutusu yok; ağ notu kalkınca sayfanın kendi sınıfı geri gelir", () => {
  for (const sinif of ["not", "ck-uyari ck-uyari--bilgi"]) {
    const o = notKur({ sinif }); o.f.not("Taslak şu an açılamadı; biraz sonra sayfayı yenile.", false, { ag: true });
    assert.deepEqual(parca(o.n.children[1]), ["ck-uyari__metin"]);
    o.f.bitir(); assert.equal(o.n.hidden, true); assert.equal(o.n.textContent, ""); assert.equal(o.n.className, sinif);
  }
  const o = notKur(); let n = 0; o.f.not("X", false, { ag: true, tekrar: () => n++ });
  const b = o.bul("aktarim-tekrar"); assert.equal(b.parentNode.className, "ck-uyari__eylem", "düğme cümlenin içinde değil"); assert.equal(b.textContent, "Yeniden dene");
  b.tikla(); b.tikla(); assert.equal(n, 1); assert.equal(b.getAttribute("aria-busy"), "true");
});

test("6b) sayfanın kendi notu (Blog'da yarıda kalan taslak, LinkedIn'de Geçmiş eki) aynı kutuda: simge, metin, düğme; Blog'unki yeni sonuçta kalkar (TR + EN)", () => {
  for (const en of [false, true]) {
    const o = notKur({ en }), S = { T: (a, e) => (en ? e : a), aktarimNot: o.f.not }; let girdi = 0;
    class Event { constructor(t) { this.type = t; } }
    const konu = o.bul("konu"); konu.dispatchEvent = () => girdi++;
    const ctx = { S, T: S.T, $: o.$, Event }; vm.runInNewContext(kes(B, "function bekleyenNot(") + "\nthis.f=bekleyenNot;", ctx);
    ctx.f(" Kafe "); assert.equal(o.form.children[0], o.n); assert.equal(o.n.className, "ck-uyari ck-uyari--bilgi");
    assert.deepEqual(parca(o.n.children[1]), ["ck-uyari__metin", "ck-uyari__eylem"]);
    const b = o.n.children[1].children[1].children[0]; assert.equal(b.className, "btn btn-cizgi btn-kucuk"); assert.equal(b.type, "button"); assert.equal(b.textContent, en ? "Write again on the same topic" : "Aynı konuyla yeniden yaz");
    b.tikla(); assert.equal(konu.value, "Kafe"); assert.equal(girdi, 1); assert.equal(o.belge.activeElement, konu); assert.equal(o.n.hidden, true);
    ctx.f(""); assert.deepEqual(parca(o.n.children[1]), ["ck-uyari__metin"]); assert.equal(o.n.hidden, false); o.f.bitir(); assert.equal(o.n.hidden, true);
    o.f.not("Ek açıldı."); o.f.bitir(); assert.equal(o.n.hidden, false, "kalıcı not üretimden sonra da doğru");
  }
  assert.ok(/durum:durum,aktarimNot:aktarimNot,/.test(K)); assert.ok(L.includes("S.aktarimNot(m);S.durum(m)"));
  for (const s of [B, L]) assert.ok(!/aktarim-not'\)[^;]*;[^]{0,80}n\.textContent=[^']/.test(s), "gri satıra elle yazım yok");
});

/* ---------- 5 + 6) kaydedilemedi ---------- */
function kayitKur(h, en = false) {
  const o = dom(), p = o.og("p", "son-not"), kb = o.og("span", "kayit-bilgi"); p.className = "ck-meta son-not"; p.appendChild(kb); o.belge.body.appendChild(p);
  const D = { kayitHata: h }, ctx = { d: o.belge, $: o.$, el: o.el, D, EN: en, T: (a, e) => (en ? e : a), sonSatir: () => p, kayitHataMetin: () => "METİN", kayitTekrar() {}, hesapYol: () => "/hesap/giris", satirSinif: "ck-meta son-not" };
  vm.runInNewContext(["var NS=", "function uyariSimge(", "function kayitSimge(", "function kayitHataYaz("].map((b) => kes(K, b)).join("\n") + "\nthis.f=kayitHataYaz;", ctx);
  ctx.f(); return { ...o, p, kb, D, yaz: ctx.f };
}
test("5) kaydedilemedi: her araçta kit uyarısı; metin + 'Yeniden dene' yan yana, kod ve Geçmiş küçük ikinci satırda; düzelince satır eski hâlinde (TR + EN)", () => {
  for (const en of [false, true]) {
    const o = kayitKur({ tur: "medya", kod: "network", tekrar: true }, en), g = o.bul("kayit-hata");
    assert.equal(o.p.className, "son-not ck-uyari ck-uyari--uyari"); assert.equal(o.p.children[0].getAttribute("class"), "ck-ikon");
    assert.deepEqual(parca(g), ["ck-uyari__metin", "son-not__alt", "ck-uyari__eylem"]);
    assert.deepEqual(g.children[1].children.map((c) => c.textContent), en ? ["Code: network", "Open History"] : ["Kod: network", "Geçmişi aç"]);
    assert.deepEqual(g.children[2].children.map((c) => c.className + "|" + c.textContent), ["btn btn-cizgi btn-kucuk|" + (en ? "Try again" : "Yeniden dene")]);
    assert.equal(o.kb.hidden, true);
    o.D.kayitHata = null; o.yaz(); assert.equal(o.p.className, "ck-meta son-not"); assert.equal(o.p.children.length, 1); assert.equal(o.kb.hidden, false);
  }
  assert.ok(temiz(SC).includes(".son-not>.ck-uyari__govde{display:grid;grid-template-columns:minmax(0,1fr) auto;"));
  assert.ok(temiz(SC).includes("body #icerik #d-sonuc .st-sonuc-ust .son-not .ck-uyari__eylem>.btn{background:transparent;border-color:var(--edge);color:var(--ink)}"), "Video'nun koyu şeridinde düğme yazısı okunur");
  assert.ok(!K.includes("not son-not not-uyari"), "Video'nun simgesiz kopyası yok");
});
test("5b) eylemi olmayan uyarıda boş satır ve boş eylem kutusu kurulmaz; oturum kapandıysa eylem 'Giriş yap'", () => {
  assert.deepEqual(parca(kayitKur({ tur: "yok" }).bul("kayit-hata")), ["ck-uyari__metin"]);
  const g = kayitKur({ tur: "medya", kod: "401", oturum: true }).bul("kayit-hata"); assert.deepEqual(parca(g), ["ck-uyari__metin", "son-not__alt", "ck-uyari__eylem"]); assert.equal(g.children[2].textContent, "Giriş yap");
});

/* ---------- 6) ortak düğme ölçüsü ---------- */
test("6) duvar ve hata çıkışı ile not düğmesi: 44 px, okunur kenar, ≤600'de tam genişlik; kural tek yerde (studyo.css)", () => {
  const c = temiz(SC), s = ".btn.son-don,#aktarim-not .ck-uyari__eylem>.btn";
  assert.ok(c.includes(s + "{min-height:var(--dokunma);border-color:var(--edge)}")); assert.ok(c.includes("@media (max-width:600px){" + s + "{width:100%}}"));
  assert.ok(!LC.includes("#aktarim-not"), "LinkedIn'e özel kopya kalktı"); assert.ok(temiz(VC).includes(".son-not.ck-uyari"), "Video şeridinde uyarı kendi satırında");
});

test("?v: studyo-kabuk.js f76 ve studyo.css f60 bütün stüdyo sayfalarında (TR + EN)", () => {
  for (const h of ["index", "blog", "video", "gorsel", "en/index", "en/blog", "en/video", "en/visual"]) { const s = oku(h + ".html");
    assert.deepEqual([...new Set(s.match(/studyo-kabuk\.js\?v=\w+/g))], ["studyo-kabuk.js?v=f78"], h); assert.match(s, /studyo\.css\?v=f60"/, h); }
});
