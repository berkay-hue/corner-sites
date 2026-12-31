/* tas6: LinkedIn gönderisi SONUÇ ekranının telefon ve tablet kuruluşu (<1024). Üstte tek ince konu satırı, kenardan kenara gönderi kartı,
   menü çubuğunun üstünde tek yapışık eylem çubuğu. Ölçü ve ekran kanıtı tarayıcıda; burada kuruluşu taşıyan sözleşme sabitlenir. */
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), "utf8");
const CSS = oku("assets/studyo-linkedin.css"), JS = oku("assets/studyo-linkedin.js"), HTML = [["tr", oku("index.html")], ["en", oku("en/index.html")]];
const B = CSS.slice(CSS.indexOf("tas6 · telefon ve tablet sonucu"), CSS.indexOf("@media (prefers-reduced-motion:reduce){body[data-ts-ayar]"));
const DAR = B.slice(B.indexOf("@media (max-width:1023px){"), B.indexOf("\n}", B.indexOf("@media (max-width:1023px){")));
/* tas9: telefon düzeni kendi dosyasında; simge() studyo-linkedin.js'te kaldı */
const TEL = oku("assets/studyo-linkedin-telefon.js");
const J = JS.slice(JS.indexOf("function simge("), JS.indexOf("/* tas3: açılış sahnesi")) + TEL.slice(TEL.indexOf("/* tas6: telefon ve tablet sonucu"), TEL.indexOf("\nwindow.smcLiTelefon="));
/* seçicinin gövdesi; seçici tam yazılır, bulunamazsa test düşer */
const kural = (s, b = DAR) => { const i = b.indexOf(`\n  ${s}{`); assert.ok(i >= 0, `kural yok: ${s}`); return b.slice(i + s.length + 4, b.indexOf("}", i)); };

/* küçük DOM: yalnız telKur'un kullandığı kadarı */
class Dugum {
  constructor(tag, id = "", cls = "") {
    Object.assign(this, { tag, id, className: cls, ch: [], parentNode: null, attrs: {}, hidden: false, disabled: false, title: "", nodeType: 1, din: {}, tik: 0 });
    this.classList = { contains: (x) => this.sinif(x), add: (x) => { if (!this.sinif(x)) this.className += ` ${x}`; }, remove: (...a) => { this.className = this.className.split(" ").filter((x) => !a.includes(x)).join(" "); } };
  }
  sinif(x) { return this.className.split(" ").includes(x); }
  _cik() { if (this.parentNode) { const c = this.parentNode.ch; c.splice(c.indexOf(this), 1); this.parentNode = null; } }
  insertBefore(n, r) { n._cik(); const i = r ? this.ch.indexOf(r) : this.ch.length; assert.ok(i >= 0, "referans çocuk değil"); this.ch.splice(i, 0, n); n.parentNode = this; if (Dugum.odak && n.contains(Dugum.odak)) Dugum.odak = null; Dugum.tasima++; return n; }
  appendChild(n) { return this.insertBefore(n, null); }
  replaceChild(n, eski) { this.insertBefore(n, eski); eski._cik(); return eski; }
  contains(n) { for (; n; n = n.parentNode) if (n === this) return true; return false; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "class") this.className = v; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  toggleAttribute(k, v) { if (v) this.attrs[k] = ""; else delete this.attrs[k]; }
  hepsi() { return [this, ...this.ch.flatMap((x) => x.hepsi())]; }
  kok() { let n = this; while (n.parentNode) n = n.parentNode; return n; }
  compareDocumentPosition(o) { const h = this.kok().hepsi(); return h.indexOf(o) > h.indexOf(this) ? 4 : 2; }
  matches(s) { const f = SEC[s]; assert.ok(f, `bilinmeyen seçici: ${s}`); return f(this); }
  addEventListener(t, f, yakala) { (this.din[yakala ? `${t}!` : t] ||= []).push(f); }
  /* tarayıcıdaki gibi: önce ataların yakalama dinleyicileri (dıştan içe), sonra düğmenin kendi işi */
  click() { this.tik++; const ata = []; for (let p = this.parentNode; p; p = p.parentNode) ata.unshift(p); ata.forEach((p) => (p.din["click!"] || []).forEach((f) => f({ target: this }))); (this.din.click || []).forEach((f) => f({ target: this })); }
  closest(s) { for (let n = this; n; n = n.parentNode) if (n.matches(s)) return n; return null; }
  focus(a) { Dugum.odak = this; this.odakAyar = a; }
  scrollIntoView(a) { (this.kaydi ||= []).push({ ...a }); }
  set textContent(m) { this.ch = []; this.metin = m; }
  get textContent() { return (this.metin || "") + this.ch.map((x) => x.textContent).join(""); }
}
const ic = (n, id) => { for (let p = n.parentNode; p; p = p.parentNode) if (p.id === id) return true; return false; };
const bir = (...c) => (n) => c.some((x) => n.sinif(x));
const SEC = {
  ".li-yy-hesap>.li-yy-bir": (n) => n.sinif("li-yy-bir") && !!n.parentNode?.sinif("li-yy-hesap"),
  ".li-yy-bir:not(.li-yy-gonder,.li-yy-kuyrukta,.li-yy-yeniden)": (n) => n.sinif("li-yy-bir") && !bir("li-yy-gonder", "li-yy-kuyrukta", "li-yy-yeniden")(n),
  "#d-sonuc :is(.li-yy-asama,.li-yy-gonder,.li-yy-kuyrukta,.li-yy-yeniden)": (n) => ic(n, "d-sonuc") && bir("li-yy-asama", "li-yy-gonder", "li-yy-kuyrukta", "li-yy-yeniden")(n),
  ".li-yy-bir,.li-yy-gonder,.li-yy-asama": bir("li-yy-bir", "li-yy-gonder", "li-yy-asama"),
  "#li-yayin [data-birincil],[data-li-bekler]": (n) => (ic(n, "li-yayin") && n.hasAttribute("data-birincil")) || n.hasAttribute("data-li-bekler"),
  "#sekmeler": (n) => n.id === "sekmeler", ".li-yy-gonder": bir("li-yy-gonder"),
  "#li-arac[data-li-alt]>:is(.li-yy-gonder,.li-yy-yeniden)": (n) => bir("li-yy-gonder", "li-yy-yeniden")(n) && n.parentNode?.id === "li-arac" && n.parentNode.hasAttribute("data-li-alt"),
  "#li-yayin :is(.li-yy-cikti>.ck-uyari--hata,.li-yy-hata:not([hidden]),.li-yy-hizli:not([hidden]))": (n) => ic(n, "li-yayin") && ((n.sinif("ck-uyari--hata") && !!n.parentNode.sinif("li-yy-cikti")) || (bir("li-yy-hata", "li-yy-hizli")(n) && !n.hidden)),
  "#son-menu[data-grup]": (n) => n.id === "son-menu" && n.hasAttribute("data-grup"), ".li-konu-ac": bir("li-konu-ac"), ".li-metin": bir("li-metin"), ".st-bedel": bir("st-bedel"),
};
["li-arac", "d-sonuc", "uret", "yeni-taslak", "li-arac-paylas", "li-arac-not", "li-kopya", "konu", "li-arac-durum"].forEach((i) => (SEC[`#${i}`] = (n) => n.id === i));

function kur({ az = false, genis = false, kisa = false, yatay = false, en = false, menu = false, bagla = false } = {}) {
  Dugum.odak = null; Dugum.tasima = 0;
  const D = (t, i, c, ...k) => { const n = new Dugum(t, i, c); k.forEach((x) => n.appendChild(x)); return n; };
  const bedel = D("span", "", "st-bedel"); bedel.textContent = " 3 kredi ";
  const uret = D("button", "uret", "btn", bedel), konu = D("textarea", "konu", ""), sat = D("div", "", "li-konu-satir", D("button", "metin", ""));
  const yeni = D("button", "yeni-taslak", "btn"), ust = D("div", "", "st-sonuc-ust", D("h2", "sonuc-baslik", ""), menu ? D("div", "son-menu", "", yeni) : yeni, D("div", "meta", ""));
  if (menu) ust.ch[1].attrs["data-grup"] = "";
  const kopya = D("button", "li-kopya", "btn"), arac = D("div", "li-arac", "li-arac--yapisik", kopya, D("button", "li-duzenle", "btn"), D("div", "li-tm", ""), D("button", "li-arac-paylas", "btn"));
  const metin = D("div", "", "li-metin", D("div", "kart", ""), D("p", "li-olcu", ""), arac, D("p", "li-arac-not", ""), D("p", "li-arac-durum", ""));
  const ana = (n) => (n.setAttribute("data-birincil", ""), n), asama = D("p", "asama", "li-yy-asama"), gonder = ana(D("button", "gonder", "btn btn-ana li-yy-bir li-yy-gonder"));
  const hesap = D("div", "hesap", "li-yy-hesap"), hb = ana(D("a", "hb", "btn btn-ana li-yy-bir")); if (bagla) hesap.appendChild(hb);
  const eylem = D("div", "eylem", "li-yy-eylem", asama, gonder), yayin = D("section", "li-yayin", "", hesap, eylem);
  const sonuc = D("div", "d-sonuc", "", ust, metin, yayin), b = D("body", "", "", D("form", "form", "", sat, konu, uret), sonuc);
  const gm = { matches: genis, addEventListener: (_, f) => (gm.f = f) }, yk = { matches: !kisa, addEventListener: (_, f) => (yk.f = f) }, yt = { matches: yatay, addEventListener: (_, f) => (yt.f = f) }, izle = [], acik = [];
  const bul = (s, c) => { assert.ok(SEC[s], `bilinmeyen seçici: ${s}`); return (c || b).hepsi().filter((n) => n.nodeType === 1 && n !== c && SEC[s](n)); };
  let birincil = 0;
  const ctx = { EN: en, T: (t, e) => (en ? e : t), $: (s, c) => bul(s, c)[0] || null, $$: bul, el: (t, c) => new Dugum(t, "", c || ""),
    d: { body: b, createElementNS: (_, t) => new Dugum(t), createComment: () => { const n = new Dugum("!"); n.nodeType = 8; return n; }, get activeElement() { return Dugum.odak || b; } },
    MutationObserver: class { constructor(f) { izle.push(f); } observe(k, a) { this.a = a; } } };
  ctx.window = { matchMedia: (q) => { if (q === "(prefers-reduced-motion: reduce)") return { matches: az }; if (q === "(min-width:560px) and (max-height:500px)") return yt; assert.equal(q, "(min-height:501px)"); return yk; }, smcBirincil: () => birincil++ };
  vm.createContext(ctx); vm.runInContext(J, ctx);
  const tel = ctx.telKur(sat, gm, (a) => acik.push(a), ctx);
  return { b, sat, ust, yeni, arac, metin, sonuc, yayin, eylem, hesap, hb, gonder, kopya, uret, konu, acik, tel, bak: (kay = []) => izle.forEach((f) => f(kay)), birincil: () => birincil,
    genislik: (g) => { gm.matches = g; gm.f(); }, boy: (k, y = false) => { yk.matches = !k; yt.matches = y; yk.f(); yt.f(); } };
}
const sira = (n) => n.ch.filter((x) => x.nodeType === 1).map((x) => x.id || x.className);
const ILK = { ust: ["sonuc-baslik", "yeni-taslak", "meta"], metin: ["kart", "li-olcu", "li-arac", "li-arac-not", "li-arac-durum"], arac: ["li-kopya", "li-duzenle", "li-tm", "li-arac-paylas"], eylem: ["asama", "gonder"] };
const ayni = (o, m) => Object.entries(ILK).forEach(([k, v]) => assert.deepEqual(sira(o[k]), v, `${m}: ${k}`));

test("tas9 yatay telefon: Paylaş araçların içinde kalır, dik telefona dönünce çubuğa çıkar; klavye açık dar ekranda ve masaüstünde eskisi gibi", () => {
  const o = kur({ kisa: true, yatay: true }); o.tel(true, false);
  assert.equal(o.arac.parentNode, o.metin); assert.deepEqual(sira(o.arac), ILK.arac); assert.deepEqual(sira(o.metin), ILK.metin);
  assert.ok(o.sat.hasAttribute("data-li-ust"), "üst satır yine kısa");
  const p = o.arac.ch.find((x) => x.id === "li-arac-paylas"); p.focus();
  o.boy(false); assert.equal(o.arac.parentNode, o.sonuc); assert.ok(o.arac.hasAttribute("data-li-alt"));
  o.boy(true, true); assert.deepEqual(sira(o.arac), ILK.arac); assert.deepEqual(sira(o.metin), ILK.metin); assert.equal(Dugum.odak, p, "odak elde kalır");
  o.boy(true, false); assert.equal(p.parentNode, o.metin, "klavye açık 390: Paylaş gönderinin altında, araçların dışında");
  o.genislik(true); ayni(o, "masaüstü");
});
test("tas6 üst satır: konu, yeniden yaz (bedeliyle), Geçmiş ve Yeni taslak tek satırda, hepsinin adı var (TR/EN); menülü hâl birlikte taşınır", () => {
  for (const en of [false, true]) for (const menu of [false, true]) {
    const o = kur({ en, menu }); o.tel(true, false);
    const [, ye, ge, yt] = o.sat.ch.filter((x) => x.nodeType === 1), ad = en ? "Write new drafts" : "Yeni taslaklar yaz";
    assert.equal(o.sat.ch.length, 4); assert.equal(yt.id, menu ? "son-menu" : "yeni-taslak"); assert.ok(o.sat.hasAttribute("data-li-ust"));
    assert.equal(ye.title, ad); assert.equal(ye.getAttribute("aria-label"), `${ad} · 3 kredi`, "bedel düğmenin adında"); assert.equal(ye.textContent, "3 kredi", "bedel gözle de görünür"); assert.equal(ye.hidden, false);
    assert.equal(ge.href, en ? "/en/hesap/history" : "/hesap/gecmis"); assert.equal(ge.getAttribute("aria-label"), en ? "History" : "Geçmiş");
  }
});
test("tas6 yeniden yaz: aynı Üret düğmesi çalışır; düğme kapalıysa üretim yok, form açılır ve odak konuya gider", () => {
  const o = kur(); o.tel(true, false); const ye = o.sat.ch[1];
  ye.click(); assert.equal(o.uret.tik, 1); assert.deepEqual(o.acik, [true]);
  assert.equal(Dugum.odak, o.uret, "form açılınca gizlenen düğme odağı üretime bırakır, odak sayfa başına düşmez"); assert.equal(o.uret.odakAyar.preventScroll, true);
  o.uret.setAttribute("aria-disabled", "true"); ye.click(); o.uret.removeAttribute("aria-disabled"); o.uret.disabled = true; ye.click();
  assert.equal(o.uret.tik, 1, "kapalı düğme çalışmaz"); assert.equal(Dugum.odak, o.konu);
});
test("tas6 yapışık çubuk: paylaş eylemi başta, sonra Kopyala, Düzenle, Metni ayarla; Paylaş kısayolu metnin yanında; ikinci çizimde kopya ya da taşıma yok", () => {
  const o = kur(); o.tel(true, false);
  assert.deepEqual(sira(o.arac), ["asama", "gonder", "li-kopya", "li-duzenle", "li-tm"]); assert.equal(o.sonuc.ch.at(-1), o.arac, "çubuk belge sırasında da sonda");
  assert.deepEqual(sira(o.metin), ["kart", "li-olcu", "li-arac-paylas", "li-arac-not", "li-arac-durum"]); assert.ok(o.arac.hasAttribute("data-li-alt")); assert.ok(!o.arac.sinif("li-arac--yapisik"));
  const t = Dugum.tasima; o.bak(); o.bak(); assert.equal(Dugum.tasima, t, "gözlemci döngüye girmez"); assert.equal(o.gonder.din.click, undefined, "düğmeye ikinci dinleyici eklenmez");
});
test("tas6 geri dönüş: ≥1024'te, sonuç kapanınca ve hiç açılmadan her öğe eski yerinde; işaret kalmaz", () => {
  const o = kur(); ayni(o, "ilk"); o.tel(true, false);
  o.genislik(true); ayni(o, "≥1024"); assert.ok(!o.sat.hasAttribute("data-li-ust") && !o.arac.hasAttribute("data-li-alt")); assert.ok(o.sat.ch[1].hidden && o.sat.ch[2].hidden);
  o.genislik(false); assert.equal(o.arac.parentNode, o.sonuc); o.tel(false, false); ayni(o, "sonuç kapalı"); assert.equal(o.b.hepsi().filter((x) => x.nodeType === 8).length, 0);
  const g = kur({ genis: true }); g.tel(true, false); ayni(g, "masaüstü");
});
test("tas6 form açıkken ve kısa pencerede (≤500, klavye) çubuk yapışmaz: akışta, taslağın altında", () => {
  for (const o of [(() => { const x = kur(); x.tel(true, true); return x; })(), (() => { const x = kur({ kisa: true }); x.tel(true, false); return x; })()]) {
    assert.ok(!o.arac.hasAttribute("data-li-alt")); assert.equal(o.arac.parentNode, o.metin); assert.deepEqual(sira(o.eylem), ILK.eylem, "yayın düğmesi kartında");
  }
  const o = kur(); o.tel(true, false); o.boy(true); assert.equal(o.arac.parentNode, o.metin); o.boy(false); assert.equal(o.arac.parentNode, o.sonuc);
});
test("tas6 taşınan düğme odağı kaybetmez (iki yönde)", () => {
  const o = kur(); o.gonder.focus(); o.tel(true, false); assert.equal(Dugum.odak, o.gonder); o.genislik(true); assert.equal(Dugum.odak, o.gonder);
  o.kopya.focus(); o.genislik(false); assert.equal(Dugum.odak, o.kopya);
});
test("tas6 hesap bağlı değilken çubukta 'Hesap bağla' durur ve tek amber adayı odur; bağlanınca paylaş düğmesi geri gelir", () => {
  const o = kur({ bagla: true }); o.tel(true, false);
  assert.equal(sira(o.arac)[0], "hb"); assert.deepEqual(sira(o.eylem), ILK.eylem);
  assert.ok(!o.gonder.hasAttribute("data-birincil") && o.gonder.hasAttribute("data-li-bekler")); assert.ok(o.hb.hasAttribute("data-birincil")); assert.ok(o.birincil() >= 1);
  o.hb.hidden = true; o.bak(); assert.equal(o.hb.parentNode, o.hesap); assert.deepEqual(sira(o.arac).slice(0, 2), ["asama", "gonder"]);
  assert.ok(o.gonder.hasAttribute("data-birincil") && !o.gonder.hasAttribute("data-li-bekler"));
  const g = kur({ bagla: true }); g.tel(true, false); g.genislik(true); assert.ok(g.gonder.hasAttribute("data-birincil"), "masaüstünde aday listesi eskisi gibi"); assert.equal(g.hb.parentNode, g.hesap);
});
test("tas6 çubuktan paylaşınca çıkan hata, tarih hatası ve hızlı paylaşım kutusu bir kez görünür alana kaydırılır; odak oynamaz", () => {
  const kutu = (o, cls, sar) => { const k = new Dugum("div", "", cls); if (sar) { const s = new Dugum("div", "", sar); s.appendChild(k); o.yayin.appendChild(s); } else o.yayin.appendChild(k); return k; };
  for (const [cls, sar] of [["ck-uyari ck-uyari--hata", "li-yy-cikti"], ["li-yy-hata"], ["ck-uyari li-yy-hizli"]]) for (const az of [false, true]) {
    const o = kur({ az }); o.tel(true, false); o.gonder.focus(); o.gonder.click(); o.bak(); o.bak();
    const k = kutu(o, cls, sar); o.bak(); o.bak();
    assert.deepEqual(k.kaydi, [{ block: "nearest", behavior: az ? "auto" : "smooth" }], cls); assert.equal(Dugum.odak, o.gonder);
  }
  /* eski kutu, kart içinden paylaşma (akıştaki çubuk) ve başka taslağa geçiş sayfayı oynatmaz */
  const a = kur(); a.tel(true, false); const ka = kutu(a, "li-yy-hata"); a.bak(); assert.equal(ka.kaydi, undefined);
  const b = kur(); b.tel(true, true); b.gonder.click(); const kb = kutu(b, "li-yy-hata"); b.bak(); assert.equal(kb.kaydi, undefined);
  const c = kur(); c.tel(true, false); const sek = new Dugum("div", "sekmeler"), t2 = new Dugum("button"); sek.appendChild(t2); c.sonuc.appendChild(sek);
  c.gonder.click(); c.bak(); t2.click(); const kc = kutu(c, "li-yy-hata"); c.bak(); assert.equal(kc.kaydi, undefined);
  /* başarıda (düğme "Kuyrukta gör"e döndü) istek biter: sonradan çıkan kutu kaydırmaz */
  const e = kur(); e.tel(true, false); e.gonder.click(); e.gonder.hidden = true; e.bak(); const ke = kutu(e, "li-yy-hata"); e.bak(); assert.equal(ke.kaydi, undefined);
});
test("tas9 yatay telefon: araç hatası çıkınca kutu bir kez görünür alana kaydırılır, odak düğmede kalır; ilerleme yazısı, ilgisiz değişiklik, dik telefon ve masaüstü sayfayı oynatmaz", () => {
  const dene = (a, { tur = "hata", kendi = true, gizli = false } = {}) => {
    const o = kur(a); o.tel(true, false); o.kopya.focus();
    const k = o.metin.ch.find((x) => x.id === "li-arac-durum"); k.hidden = gizli; k.setAttribute("data-tur", tur);
    o.bak([{ target: kendi ? k : o.kopya }]); o.bak([{ target: o.kopya }]); assert.equal(Dugum.odak, o.kopya); return k.kaydi;
  };
  const Y = { kisa: true, yatay: true };
  assert.deepEqual(dene(Y), [{ block: "nearest", behavior: "smooth" }]); assert.deepEqual(dene({ ...Y, az: true }), [{ block: "nearest", behavior: "auto" }]);
  assert.equal(dene(Y, { tur: "bilgi" }), undefined); assert.equal(dene(Y, { kendi: false }), undefined); assert.equal(dene(Y, { gizli: true }), undefined);
  assert.equal(dene({}), undefined, "dik telefon"); assert.equal(dene({ kisa: true }), undefined, "klavye açık"); assert.equal(dene({ ...Y, genis: true }), undefined, "masaüstü");
});
test("tas6 css: paylaşım sürerken ilerleme yazısı düğmelerin üstünde tek satır, düğmeler bir arada; sayfa ve bildirim payı çubukla uzar", () => {
  assert.match(kural("#li-arac[data-li-alt]>.li-yy-asama:not(:empty)"), /flex:0 0 100%;margin:0;.*font:var\(--t-12\)/);
  assert.ok(CSS.includes("\n#d-sonuc #li-arac>.li-yy-gonder{order:0}\n"), "kartın order:-1 kuralı çubukta geçmez");
  assert.match(kural(":root:has(#li-arac[data-li-alt])"), /var\(--li-arac-boy,69px\)/);
  assert.equal(kural(":root:has(#li-arac[data-li-alt]>.li-yy-asama:not([hidden],:empty))"), "--li-arac-boy:93px");
});
test("tas6 css: çubuk menünün, güvenli alanın ve çerez bandının üstünde; 52px; içerik ve bildirim payı çubuğa göre", () => {
  assert.match(kural('.st-onizle:is([data-gorunum="sonuc"],[data-gorunum="yuk"])'), /--li-dip:calc\(var\(--li-alt-bar,var\(--alt-bar\)\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\)\)/);
  assert.match(kural("#icerik#icerik #li-arac[data-li-alt]"), /position:fixed;inset:auto 0 var\(--li-dip\)/);
  assert.match(kural("#li-arac[data-li-alt]>.btn,#li-arac[data-li-alt] #li-ton"), /min-height:52px/);
  assert.match(kural("#li-arac[data-li-alt] :is(#li-duzenle,#li-ton)"), /min-width:var\(--dokunma\)/);
  assert.match(kural(":root:has(#li-arac[data-li-alt])"), /--li-arac-ust:calc\(.*var\(--cerez-h,0px\).*scroll-padding-bottom:calc\(var\(--li-arac-ust\)/);
  assert.match(kural("body:has(#li-arac[data-li-alt]) #icerik"), /padding-bottom:calc\(var\(--li-arac-ust\)/);
  assert.match(kural("body:has(#li-arac[data-li-alt]) :is(.ck-toast-bolge,#toast)"), /bottom:calc\(var\(--li-arac-ust\)/);
});
test("tas6 css: kart tam genişlik, metin 16px; düzenlerken yalnız Vazgeç + Bitti; sebep satırı çubuğun üstünde; başlık odak hedefi kalır", () => {
  assert.match(kural("#d-sonuc .li-metin>.li-kart"), /flex:0 0 100%/); assert.match(kural("#d-sonuc .li-kart .li-govde"), /font-size:var\(--ck-fs-16\);line-height:var\(--ck-lh-16\)/);
  assert.match(kural("#d-sonuc:has(#li-duzen:not([hidden])) #li-arac[data-li-alt]>:is(#li-kopya,#li-tm,.li-yy-bir,.li-yy-gonder,.li-yy-asama)"), /^display:none$/);
  assert.match(kural("#icerik #d-sonuc .li-metin>#li-arac-durum:has(.btn-ana)"), /position:sticky;bottom:calc\(var\(--li-arac-ust,0px\)/);
  assert.match(kural("#form~.st-onizle #sonuc-baslik"), /scroll-margin-top:100vh/); assert.match(kural("#d-sonuc>#sekmeler .li-dz-ikon"), /position:absolute/);
  assert.ok(!/(^|[;{])order:/m.test(B), "görünen sıra belge sırasıdır"); assert.ok(!/--accent|--ts-[\w-]+:/.test(B), "amber ve ortak sahne değişkeni bu bölümde yok");
});
test("tas6 css: ölçüler yalnız <1024'te; genel tek kural eklenen düğmeleri gizler; kâğıtta çubuk yok; forced-colors kenarı var", () => {
  const ust = B.slice(B.indexOf("*/") + 2, B.indexOf("@media")).trim();
  assert.equal(ust, "#form .li-konu-satir>:is(.li-konu-yeniden,.li-konu-gecmis)[hidden],.li-konu-ac>.li-i{display:none}");
  for (const m of B.match(/@media[^{]+/g)) assert.match(m, /max-width:(1023|430|374|359)px|forced-colors:active/);
  assert.match(CSS, /@media print\{#icerik#icerik #li-arac\[data-li-alt\]\{display:none\}\}/);
  assert.match(B, /@media \(forced-colors:active\)\{\s*#icerik#icerik #li-arac\[data-li-alt\]\{border-top-color:CanvasText\}/);
});
test("tas6 yasal ve bedel metni yerinde; ?v TR/EN aynı", () => {
  for (const [dil, h] of HTML) {
    assert.ok(h.includes("/assets/studyo-linkedin.css?v=f76") && h.includes("/assets/studyo-linkedin.js?v=f72"), dil); assert.equal((h.match(/class="[^"]*\bst-bedel\b/g) || []).length >= 1, true);
    assert.ok(!h.includes("li-konu-yeniden"), "üst satır düğmeleri betikten gelir: betiksiz sayfada ölü düğme yok");
  }
  assert.ok(!/fetch\(|\/api\//.test(J), "bu kuruluş ağ çağrısı yapmaz"); assert.ok(!/innerHTML|\.style\b/.test(J));
});
