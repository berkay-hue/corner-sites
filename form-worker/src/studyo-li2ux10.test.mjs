/* li2ux10 · Kabuk mesajları ve temizlik. Gerçek kaynaktan kesilen işlevler sahte DOM'da koşulur (gkux14 / kaux7 deseni); üretim ve yayın çağrısı yok. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kabuk.js"), L = oku("assets/studyo-linkedin.js"), LC = oku("assets/studyo-linkedin.css"), SC = oku("assets/studyo.css");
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
      get firstChild() { return o.children[0] || null; }, get nextSibling() { const p = o.parentNode; return p ? p.children[p.children.indexOf(o) + 1] || null : null; },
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

/* ---------- 1 + 3) görsel notu ---------- */
function notKur({ sade, durum, stok, kapali = false }) {
  const i = K.indexOf("  function notYaz0(){"), j = K.indexOf("not.textContent=neden();", i); assert.ok(i > 0 && j > i);
  const not = { textContent: "x" };
  const ctx = { not, ayar: { sade }, stk: { checked: stok }, D: { kapali }, harcaP: null, MESGUL: "", guncelle() {}, bir: "görseller", stokDurum: () => durum, stokDenemeKalan: () => 2, stokKilitNot: () => ({ metin: "kilit" }),
    hakTekrarKoy() {}, gorselEylem() {}, yukseltDugme() {}, neden: () => "NEDEN", T: (a) => a };
  vm.runInNewContext(K.slice(i, j) + "not.textContent=neden();}\nnotYaz0();", ctx);
  return not.textContent;
}
test("1) Görselsiz seçiliyken LinkedIn'de not boş; Görselli, deneme ve kilit notları aynı; sade olmayan araçta eski not kalır", () => {
  assert.equal(notKur({ sade: true, durum: "acik", stok: false }), "");
  assert.match(notKur({ sade: true, durum: "acik", stok: true }), /Pexels stok fotoğraflarından otomatik eklenir/);
  assert.match(notKur({ sade: true, durum: "deneme", stok: false }), /2 deneme görselin var/);
  assert.equal(notKur({ sade: true, durum: "kilit", stok: false }), "kilit");
  assert.match(notKur({ sade: false, durum: "acik", stok: false }), /^Taslak yalnız metinle hazırlanır\./);
  assert.match(L, /S\.gorselSecim\(fs,\{anahtar:'smc-gorsel-linkedin',sade:true,/);
  assert.match(LC, /\n#gorsel-not:empty\{display:none\}/);
});
test("3) araç kapalıyken LinkedIn'de 'taslak görselsiz hazırlanır' denmez; araç açıkken neden notu kalır", () => {
  assert.equal(notKur({ sade: true, durum: "yok", stok: false, kapali: true }), "");
  assert.equal(notKur({ sade: true, durum: "yok", stok: false, kapali: false }), "NEDEN");
  assert.equal(notKur({ sade: false, durum: "yok", stok: false, kapali: true }), "NEDEN");
  assert.match(K, /function hakKapali\(\)\{D\.kapali=true;/);
  assert.match(K, /D\.acik=true;D\.kapali=false;/);
});

/* ---------- 2) doğrulama ---------- */
test("2) doğrulama uyarısı: iki bölgeden yalnız biri görünür, ikisi de 'Ayarlar’ı aç' bağlantılı (TR + EN)", () => {
  const i = K.indexOf("function formNot(m,tur){"), s = "{formNot('');return}\n  dogrulaNotEsitle()}", j = K.indexOf(s, i); assert.ok(j > i);
  for (const en of [false, true]) {
    const o = dom(), b = o.og("button", "uret"), fn = o.og("p", "form-not"); o.belge.body.appendChild(b); o.belge.body.appendChild(fn);
    const ctx = { d: o.belge, T: (a, e) => (en ? e : a), uretB: b, formNotEl: fn };
    vm.runInNewContext(K.slice(i, j + s.length) + "\nthis.f={formNot:formNot,uye:dogrulaUye,SOZ:DOGRULA_SOZ};", ctx);
    ctx.f.uye({ email_verified: false });
    const n = o.bul("st-dogrula-not"), href = en ? "/en/hesap/settings#a-dogrula" : "/hesap/ayarlar#a-dogrula", ad = en ? "Open Settings" : "Ayarlar’ı aç";
    assert.equal(n.hidden, false); assert.equal(fn.textContent, ""); assert.equal(n.children[0].href, href); assert.equal(n.children[0].textContent, ad);
    ctx.f.formNot(ctx.f.SOZ, "uyari");
    assert.equal(n.hidden, true); assert.equal(fn.textContent, ctx.f.SOZ + " " + ad); assert.equal(fn.children[0].href, href);
    assert.equal(b.getAttribute("aria-disabled"), null, "düğme davranışı aynı");
    ctx.f.formNot(""); assert.equal(n.hidden, false); assert.equal(fn.children.length, 0);
  }
});

/* ---------- 4) kayıt kutusu ---------- */
test("4) kayıt kutusu: ck-uyari simgesi tek ve en başta, hata bitince kalkar; başlıkla arası --s2", () => {
  const o = dom(), p = o.el("p"); p.appendChild(o.el("span", null, "metin"));
  const ctx = { d: o.belge }; vm.runInNewContext(kes(K, "var NS=") + kes(K, "function uyariSimge(") + kes(K, "function kayitSimge(") + "\nthis.f=kayitSimge;", ctx);
  ctx.f(p, true); ctx.f(p, true);
  assert.equal(p.children.length, 2); assert.equal(p.firstChild.getAttribute("class"), "ck-ikon"); assert.equal(p.firstChild.getAttribute("aria-hidden"), "true");
  ctx.f(p, false); assert.equal(p.children.length, 1); assert.equal(p.textContent, "metin");
  assert.match(SC, /\.st-sonuc-ust \.son-not\.ck-uyari\{margin-block-start:var\(--s2\)\}/);
});

/* ---------- 5) odak ---------- */
test("5) üretim bitince odak: bilgi satırı kurulurken başlık .son-bas içine taşınsa da odak başlıkta; odak başka yerdeyse çalınmaz", () => {
  for (const basta of [true, false]) {
    const o = dom(), ust = o.og("div"), h = o.og("h2", "sonuc-baslik"), y = o.og("button"); ust.appendChild(h); ust.appendChild(y); o.belge.body.appendChild(ust);
    const kn = o.og("p", "kayit-not"); o.belge.body.appendChild(kn); (basta ? h : y).focus();
    const ctx = { d: o.belge, $: o.$, el: o.el, sonBas: () => ({ h, ust, grup: true }) };
    vm.runInNewContext(kes(K, "var satirSinif=") + "\n" + kes(K, "function sonSatir(") + "\nthis.f=sonSatir;", ctx);
    assert.equal(ctx.f().id, "son-not"); assert.equal(h.parentNode.className, "son-bas");
    assert.equal(o.belge.activeElement, basta ? h : y);
  }
});

/* ---------- 6) toast ---------- */
function tutKur({ toast, dugme, govde = 400, duzen = false, ust = 60 }) {
  const kay = [], r = (a, b, s = 0, g = 390) => ({ top: a, bottom: b, height: b - a, left: s, right: g });
  const og = (x) => ({ getBoundingClientRect: () => x });
  const b = { ...og(toast), querySelector: () => (toast ? {} : null) };
  const ctx = { st: { duzen }, Math, window: { scrollBy: (x, y) => kay.push(y) }, $: (s) => (s === "#li-yayin" ? {} : og(r(govde, govde + 300))), $$: () => dugme.map((x) => og(r(...x))),
    d: { querySelector: (s) => (s === ".ck-toast-bolge" ? (toast ? { ...b, getBoundingClientRect: () => r(...toast) } : null) : og(r(0, ust))) } };
  vm.runInNewContext(kes(L, "function paylasTut(") + "\npaylasTut();", ctx); return kay;
}
test("6) toast Paylaş düğmesini örtüyorsa sayfa tam o kadar kayar; örtmüyorsa, düzenlemede ya da taslak metni üst bandın altına girecekse kaymaz", () => {
  assert.deepEqual(tutKur({ toast: [700, 780], dugme: [[690, 734]] }), [42]);
  assert.deepEqual(tutKur({ toast: [700, 780], dugme: [[600, 644]] }), []);
  assert.deepEqual(tutKur({ toast: [700, 780, 800, 1200], dugme: [[690, 734, 300, 700]] }), [], "yan yana");
  assert.deepEqual(tutKur({ toast: [700, 780], dugme: [[690, 734]], duzen: true }), []);
  assert.deepEqual(tutKur({ toast: [700, 780], dugme: [[690, 734]], govde: 80 }), []);
  assert.deepEqual(tutKur({ toast: null, dugme: [[690, 734]] }), []);
  assert.ok(L.includes("if(a&&a!==d.body)gorunurTut(a);paylasTut()"));
});

/* ---------- 7 + 8) açılamayan taslak ---------- */
function taslakKur({ yanit, uygula = () => true, search = "?taslak=555&x=1", en = false, ornek = false } = {}) {
  const o = dom(), n = o.og("p", "aktarim-not"), h = o.og("h2", "sonuc-baslik"); n.hidden = true; o.belge.body.appendChild(n); o.belge.body.appendChild(h);
  const k = { durum: [], al: [], uygula: 0 }, D = { mesgul: false, kartVar: false };
  const loc = { search, pathname: en ? "/en/" : "/", hash: ornek ? "#ornek" : "" };
  const ctx = { d: o.belge, NS: "svg", form: null, aktarimSinif: null, $: o.$, el: o.el, T: (a, e) => (en ? e : a), EN: en, D, cfg: { kind: "linkedin", sonVer() {} }, ORNEK_KIP: ornek, location: loc, history: { state: null, replaceState: (a, b, u) => { loc.search = (u.match(/\?[^#]*/) || [""])[0]; } },
    URLSearchParams, window: { innerWidth: 1280, ckOdak: null }, durum: (m) => k.durum.push(m), koruK: (x, f) => f(), hesapYol: () => "/hesap/giris", oturumJeton: () => "t", oturumSina() {},
    al: (u) => { k.al.push(u); return yanit(k.al.length); }, sonYedek: () => false, taslakMetaAl: (x) => x.meta || {}, medyaYerel: () => null, dilAl: () => "tr", sonOku: () => null, gecBekBitir() {}, formAyar() {}, formDegisti: () => false /* dalga2b: elle yazım yok */, formImza: () => "", odakSonuca() {}, sonYaz() {},
    sonUygula: () => { k.uygula++; return D.kartVar = uygula(k.uygula); } };
  vm.runInNewContext(["var TASLAK_RE=", "function urlTaslak(", "function urlTaslakSil(", "function uyariSimge(", "function aktarimUst(", "function aktarimNot(", "function aktarimDuyur(", "function aktarimBitir(", "function aktarimBirak(", "var ARAC=", "function aracKind(", "function taslakArac(", "function taslakAcilamadi(", "function baslikOdak(", "function taslakAc("].map((b) => kes(K, b)).join("\n") +
    "\nthis.f={ac:taslakAc,url:urlTaslak,bitir:aktarimBitir};", ctx);
  return { ...o, n, h, k, D, loc, f: ctx.f, dugme: () => { const c = []; (function gez(x) { for (const y of x.children) { if (/^(A|BUTTON)$/.test(y.tagName)) c.push(y); gez(y); } })(n); return c; } };
}
const TASLAK = { ok: true, draft: { id: 555, platform: "linkedin", body: "Metin", topic: "K" } };
test("7) ağ hatası: 'Yeniden dene' çıkar, ?taslak= adreste kalır; ikinci deneme açar, parametre ve not o zaman silinir, odak başlığa", async () => {
  const o = taslakKur({ yanit: (i) => (i === 1 ? Promise.reject({ kod: "genel" }) : Promise.resolve(TASLAK)) });
  assert.equal(o.f.url(), "555"); assert.equal(o.loc.search, "?taslak=555&x=1", "okumak silmez");
  o.f.ac("555"); await mikro();
  assert.equal(o.loc.search, "?taslak=555&x=1"); assert.equal(o.n.hidden, false);
  assert.match(o.n.textContent, /^Taslak şu an açılamadı\. Bağlantını kontrol edip yeniden dene\.Yeniden dene$/);
  const [b] = o.dugme(); assert.equal(b.id, "aktarim-tekrar"); assert.equal(b.className, "btn btn-cizgi btn-kucuk");
  b.focus(); b.tikla(); b.tikla(); assert.equal(b.getAttribute("aria-busy"), "true"); await mikro();
  assert.equal(o.k.al.length, 2, "çift tık tek istek"); assert.equal(o.k.uygula, 1); assert.equal(o.loc.search, "?x=1"); assert.equal(o.n.hidden, true); assert.equal(o.belge.activeElement, o.h);
});
test("7b) kayıt yoksa parametre silinir ve 'Geçmişi aç' çıkar; geçersiz kimlik istek atmadan silinir", async () => {
  for (const en of [false, true]) {
    const o = taslakKur({ en, yanit: () => Promise.reject({ kod: "not_found" }) }); o.f.ac("555"); await mikro();
    const [a] = o.dugme(); assert.equal(o.dugme().length, 1); assert.equal(a.href, en ? "/en/hesap/history" : "/hesap/gecmis"); assert.equal(a.textContent, en ? "Open History" : "Geçmişi aç"); assert.equal(o.loc.search, "?x=1");
  }
  const g = taslakKur({ search: "?taslak=abc" }); assert.equal(g.f.url(), ""); assert.equal(g.loc.search, "");
});
test("7c) üretim sürerken düşen istek: düğmesiz ağ notu sonuç gelince adresle birlikte kalkar; başka not kalır (TR + EN)", async () => {
  for (const en of [false, true]) {
    const o = taslakKur({ en, yanit: () => Promise.reject({ kod: "genel" }) }); o.D.mesgul = true; o.f.ac("555"); await mikro();
    assert.equal(o.dugme().length, 0); assert.equal(o.n.hidden, false); assert.equal(o.loc.search, "?taslak=555&x=1");
    assert.equal(o.n.textContent, en ? "The draft couldn’t be opened right now; refresh the page in a moment." : "Taslak şu an açılamadı; biraz sonra sayfayı yenile.");
    o.D.mesgul = false; o.D.kartVar = true; o.f.bitir();
    assert.equal(o.n.hidden, true); assert.equal(o.n.textContent, ""); assert.equal(o.loc.search, "?x=1");
    o.n.textContent = "Konu aktarıldı."; o.n.hidden = false; o.f.bitir(); assert.equal(o.n.hidden, false, "başka not");
  }
});
test("7d) istek düşmeden yeni sonuç ekrana geldiyse ağ notu hiç yazılmaz", async () => {
  let red; const o = taslakKur({ yanit: () => new Promise((_, r) => { red = r; }) }); o.f.ac("555"); o.D.kartVar = true; red({ kod: "genel" }); await mikro();
  assert.equal(o.n.hidden, true); assert.deepEqual(o.k.durum, []); assert.equal(o.loc.search, "?x=1");
});
test("7f) 'Yeniden dene' beklerken yeni sonuç geldiyse not kalkar; odak silinen düğmedeyse sonuç başlığına geçer, başka yerdeyse çalınmaz (yanıt gelse de düşse de)", async () => {
  for (const duser of [false, true]) for (const odakta of [true, false]) {
    let ok, red; const o = taslakKur({ yanit: (i) => (i === 1 ? Promise.reject({ kod: "genel" }) : new Promise((a, b) => { ok = a; red = b; })) }); o.f.ac("555"); await mikro();
    const b = o.dugme()[0], baska = o.og("button"); o.belge.body.appendChild(baska); (odakta ? b : baska).focus(); b.tikla();
    o.D.kartVar = true; if (duser) red({ kod: "genel" }); else ok(TASLAK); await mikro();
    assert.equal(o.n.hidden, true); assert.equal(o.k.uygula, 0, "yeni sonucun üstüne yazılmaz"); assert.equal(o.belge.activeElement, odakta ? o.h : baska);
  }
});
test("7g) 'bulunamadı', 'açılamadı' ve 'başka araç' notları yeni sonuç gelince kalkar (kv2ux9 inceleme)", async () => {
  const blog = { ok: true, draft: { ...TASLAK.draft, platform: "blog" } };
  for (const s of [{ yanit: () => Promise.reject({ kod: "not_found" }) }, { yanit: () => Promise.resolve(TASLAK), uygula: () => false }, { yanit: () => Promise.resolve(blog) }]) {
    const o = taslakKur(s); o.f.ac("555"); await mikro(); assert.equal(o.n.hidden, false); o.f.bitir(); assert.equal(o.n.hidden, true); assert.equal(o.n.textContent, "");
  }
});
test("7e) yeniden denemede taslak gelir ama ekrana çizilemezse meşgul düğme kalmaz: 'açılamadı' + Geçmiş + kod", async () => {
  const o = taslakKur({ uygula: () => false, yanit: (i) => (i === 1 ? Promise.reject({ kod: "genel" }) : Promise.resolve(TASLAK)) }); o.f.ac("555"); await mikro();
  o.dugme()[0].tikla(); await mikro();
  assert.equal(o.bul("aktarim-tekrar"), null); assert.equal(o.n.hidden, false); assert.equal(o.n.textContent, "Taslak bu sayfada açılamadı.Kod: formatGeçmişi aç"); assert.equal(o.dugme()[0].href, "/hesap/gecmis");
  assert.equal(o.k.durum.at(-1), "Taslak bu sayfada açılamadı.");
});
test("8) başka aracın taslağı: çıkış ikincil düğme (btn-cizgi, amber değil); dokunma boyu ve 390'da tam genişlik ortak dosyada (kv2ux9: studyo.css)", async () => {
  const o = taslakKur({ yanit: () => Promise.resolve({ ok: true, draft: { ...TASLAK.draft, platform: "blog" } }) }); o.f.ac("555"); await mikro();
  const [a] = o.dugme(); assert.equal(a.className, "btn btn-cizgi btn-kucuk"); assert.equal(a.href, "/blog?taslak=555"); assert.equal(a.textContent, "Blog aracında aç"); assert.equal(a.getAttribute("data-ck-birincil"), null);
  assert.match(SC, /\n\.btn\.son-don,#aktarim-not \.ck-uyari__eylem>\.btn\{min-height:var\(--dokunma\);/); assert.match(SC, /@media \(max-width:600px\)\{\.btn\.son-don,#aktarim-not \.ck-uyari__eylem>\.btn\{width:100%\}/); assert.ok(!LC.includes("#aktarim-not"));
});

/* ---------- 9 + 12) geç gelen yanıt ---------- */
test("9 + 12) geç gelen kısaltma yanıtı: arada sonuç temizlendi ya da yenilendiyse kayıt satırı yazılmaz; hak yine güncellenir, aynı sonuçta satır yazılır", async () => {
  const satir = K.split("\n").find((x) => x.startsWith("  refine:function(q){")); assert.ok(satir);
  for (const degisir of [false, true]) {
    const c = [], D = {}; let coz;
    const ctx = { D, post: () => new Promise((r) => { coz = r; }), hakAl: () => c.push("hak"), hakYaz() {}, kayitNot: (r, tek) => c.push("satir" + tek), Array };
    vm.runInNewContext(kes(K, "function sonDegisti(") + "\nthis.sonDegisti=sonDegisti;this.S={" + satir + "};", ctx);
    ctx.sonDegisti(); const p = ctx.S.refine({}); if (degisir) ctx.sonDegisti(); coz({ drafts: [{ text: "kısa" }] });
    assert.equal((await p).text, "kısa"); assert.deepEqual(c, degisir ? ["hak"] : ["hak", "satirtrue"]);
  }
  for (const f of ["function yukle(", "function sonTemizle(", "function sonUygula("]) assert.ok(kes(K, f).includes("sonDegisti()"), f);
});

/* ---------- 10) boşa düşen kurallar ---------- */
test("10) LC'de hiçbir sayfada olmayan #uy-kart kuralları kalmadı", () => {
  assert.ok(!LC.includes("uy-kart"));
  for (const h of ["index.html", "en/index.html"]) assert.ok(!oku(h).includes('id="uy-kart"'), h);
  assert.ok(!/id=['"]uy-kart|\.id=['"]uy-kart/.test(K + L));
});

/* ---------- 11) kopyalama odağı ---------- */
test("11) kopyala yedeği: gizli alan kalkınca odak kopyalama düğmesinde; yazma başarısızsa da", () => {
  for (const ok of [true, false]) {
    const o = dom(), b = o.og("button"); o.belge.body.appendChild(b); b.focus(); o.belge.execCommand = () => ok; const c = [];
    vm.runInNewContext(kes(K, "function kopyala(") + "\nkopyala('x',function(){c.push('ok')},function(){c.push('fail')});", { d: o.belge, el: o.el, navigator: {}, c });
    assert.deepEqual(c, [ok ? "ok" : "fail"]); assert.equal(o.belge.activeElement, b); assert.equal(o.belge.body.children.length, 1);
  }
});

/* ---------- ?v ---------- */
test("?v: kabuk f72 bütün sayfalarda tek; LinkedIn js f54 + css f58 TR + EN", () => {
  for (const h of ["index.html", "en/index.html", "blog.html", "video.html", "gorsel.html", "instagram-aciklama-uretici.html", "reels-kanca-uretici.html"]) assert.deepEqual([...new Set(oku(h).match(/studyo-kabuk\.js\?v=[^"&]+/g))], [oku("index.html").match(/studyo-kabuk\.js\?v=[^"&]+/)[0]], h);
  for (const h of ["index.html", "en/index.html"]) for (const [a, v] of [["studyo-kabuk.js", 72], ["studyo-linkedin.js", 54], ["studyo-linkedin.css", 58]]) { const m = oku(h).match(new RegExp(a.replace(".", "\\.") + "\\?v=\\w*?f(\\d+)")); assert.ok(m && +m[1] >= v, h + " " + a); }
});
