// node --test src/smc-gecmis-igux4.test.mjs — İçerik geçmişi igux4: satır eylem modeli — başlık açar, Kopyala + Diğer (YOL igux4, madde 1–7).
// 1) Taslak başlığı Stüdyo'da açan bağlantı (h2 > a.kayit-bag, studyoHref); ::after satırı kaplar (AI satırıyla aynı kural); açılamayan türde düz başlık.
// 2) Görünür en çok 2 kontrol: "Kopyala" (hayalet btn-cizgi) + "Diğer" (⋯ ikon düğmesi, "Diğer işlemler: {başlık}", kit ck-acilir + -liste).
//    Menü sırası: Stüdyo'da aç · Yayın kuyruğunda planla · Videoya çevir · Benzerini üret · Açıklamayı kopyala | Sil (tehlike).
// 3) Benzerini üret = aracın ?konu=<konu> bağlantısı (kabuk urlKonu); konu boşsa yok; üretim/hak yok.
// 4) Açıklamayı kopyala yalnız video/karuselde, yayın kuyruğu taslakOn ile aynı ayrım; "Kopyala" tam gövdeyi kopyalar.
// 5) Satırlarda amber yok; E1 işareti (data-birincil) ilk bağlantılı başlıkta, dolgusuz (panel.css bağlantı kuralı).
// 6) AI satırı aynı kalıp (Aç ipucu + Diğer; ayrıntılı davranış aivideo-ax18-gecmis-sil.test.mjs); ≤480 Aç gizleme kuralı kalktı.
// 7) Kopyala/Aç koyu çerçeve ezmeleri kalktı. + silmede odak Diğer'e, menü yönü (yukarı), liste kartı menüyü kırpmaz, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css"), PANEL = oku("assets/panel.css"), KQ = oku("assets/studyo-kuyruk.js"), KABUK = oku("assets/studyo-kabuk.js");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

/* igux7: tarih grubu adları ve kimlik sayacı (satirEkle) */
const GC_ON = HESAP.match(/var GC_GRUP=[^;]*;/)[0] + "\n";
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const kesVar = (bas) => kes(HESAP, bas).slice(bas.length);
const EN = JSON.parse(kesVar("var EN="));
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.dinle = {}; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; this.parentNode = null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tikla() { (this.dinle.click || []).forEach((f) => f({})); }
  focus() { E.odak = this; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
const T = (s) => "2026-12-24 10:00:00";
const LISTE = [
  { id: "8", p: "linkedin", tur: "li", konu: "Kış kampanyası", metin: "LinkedIn metni" },
  { id: "7", p: "instagram", tur: "caption", konu: "Kurabiye", metin: "IG açıklaması" },
  { id: "6", p: "instagram", tur: "reels", konu: "", metin: "Kanca" },
  { id: "5", p: "blog", tur: "blog", konu: "Kahve nasıl saklanır?", metin: "Başlık\n\nGövde" },
  { id: "4", p: "video", tur: "video", konu: "Yeni şube", metin: "Sahne 1\nSahne 2\n\nCumartesi gel, ilk kahve bizden." },
  { id: "3", p: "video", tur: "carousel", konu: "Kış menüsü", metin: "Kare 1\nKare 2\n\nKaydır ve favorini seç." },
  { id: "2", p: "video", tur: "video", konu: "Ayraçsız video", metin: "Tek satır sahne" },
  { id: "1", p: "instagram", tur: "bilinmez", konu: "Açılamayan tür", metin: "Metin" },
].map((x) => ({ ...x, tarih: T(), ton: "", medya: null }));

/* gecmisCiz sahte DOM'da; plan: kuyruk planı, avpt: Videoya çevir hakkı, birincil: sayfada önceden işaret var mı */
function ciz({ dil = "tr", liste = LISTE, plan = "pro", avpt = true, ornek = false, birincil = false, pano = null } = {}) {
  const D = {}; for (const k of ["#kayitlar", "#f-suzgec", "#gecmis-bos", ".saklama", "#sonuc-say", "#bulunamadi", "#daha", "#daha-not", "#h-gecmis"]) D[k] = new E("div");
  const kok = D["#kayitlar"];
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t),
    querySelector: (s) => { assert.equal(s, "main#icerik [data-birincil]"); return birincil ? new E("a") : kok.hepsi().find((e) => e.hasAttribute("data-birincil")) || null; } };
  /* igux6: kapsamlı arama ($('.kayit-onizle',li), $('[data-onizle]',li)) — tek sınıf ya da tek öznitelik */
  const bul = (s, k) => { const c = s.match(/^\.([\w-]+)$/), a = s.match(/^\[([\w-]+)\]$/); return k.hepsi().find((e) => (c ? new RegExp("(^| )" + c[1] + "( |$)").test(e.className) : a ? e.hasAttribute(a[1]) : false)) || null; };
  const $ = (s, k) => { if (k) return bul(s, k); const m = s.match(/^#kayitlar \[data-diger="(.+)"\]$/); return m ? kok.hepsi().find((e) => e.getAttribute("data-diger") === m[1]) || null : D[s]; };
  const $$ = (s) => { if (s === "#kayitlar .kart-durum") return kok.hepsi().filter((e) => /\bkart-durum\b/.test(e.className)); if (s === "#kayitlar [data-planla]") return kok.hepsi().filter((e) => e.hasAttribute("data-planla")); return []; };
  const kayit = { sil: [], odak: [], kopya: [], toast: [] };
  const navigator = { clipboard: { writeText: (m) => { kayit.kopya.push(m); return { then: (ok) => ok() }; } } };
  const window = { smcHak: { avpt: () => avpt }, ck: { toast: (o) => { kayit.toast.push(o); return { kapat() {} }; } } };
  const f = new Function("d", "$", "$$", "EN", "dil", "ORNEK", "MOCKHOST", "window", "liste", "gecmisPlan", "planGeldi", "SAHIP_ID", "navigator", "kayit", "CSS",
    GC_ON + "var SVGNS='http://www.w3.org/2000/svg',PLAN_K='smc-gecmis-plan',q='',plat='hepsi',bitiyor=false,listeBit=false,gcBitOdak=false,secKip=false,secili={},secKayit=null,sonSay='',sunucuBos=false,dahaVar=false,KIMLIK=/^[1-9]\\d{0,14}$/,PAD=" + kesVar("var PAD=").replace(/;$/, "") + ",KUYRUK_PLAN=/^(pro|enterprise)$/;var STUDYO=" + kesVar("var STUDYO=").replace(/,SERIT_EN=6;?$/, "") + ";\n" +
    "function btn(c,tr,p,f){var b=el('button','btn '+c,t(tr,p),{type:'button'});if(f)b.addEventListener('click',function(){f(b)});return b}function tonAd(k){return k}function tarih(){return ''}function kalanGun(){return ''}function sayi(n){return String(n)}function kisaOlc(){}function avCiz(){}function seritCiz(){}function yol(k){return k==='kuyruk'?(dil==='en'?'/en/publishing-queue':'/yayin-kuyrugu'):k==='aivideo'?(dil==='en'?'/en/ai-video':'/ai-video'):'/'}\n" +
    "function silAc(x){kayit.sil.push(x.id)}function odakVer(l){kayit.odak.push(l)}function mesgulDuyur(){}var kopyaT=null;var sessionStorage={getItem:function(){return null},setItem:function(){}};\n" +
    "var OP_AD=" + kesVar("var OP_AD=") + ",TIKON=" + kesVar("var TIKON=") + ";\n" +
    F("el", "t", "LOC", "padAd", "padAnahtar", "studyoHref", "planlaTur", "planOnbellek", "planlaAcik", "planlaYaz", "platUyar", "gcUyar", "bitiyorYaz", "bitiyorOdak", "bugunSilinir", "silinmeBilgi", "saatEk", "suzulmus", "gecmisCiz", "suzgecGoster", "secAyikla", "secDurum", "secKapat", "secSay",
      /* igux7: tarih grupları ve satır kurucu */
      "sayacMetin", "satirEkle", "satirKur", "gunFark", "gunAnahtar", "grupNo", "saatYaz",
      "ikonYap", "aciklama", "benzerHref", "digerOge", "digerKur", "digerMenu", "digerBagla", "kopyala", "kopyaBildir", "metinSec", "digerSec",
      /* igux6: satır ailesi + Önizle */
      "taslakAd", "taslakMeta", "satirIkon", "turAnahtar", "kapakSrc", "tarihNesne", "goreTarih", "govdeCiz", "onizleKur", "onizleAc") + "\ngecmisCiz();return {digerSec:digerSec};");
  const api = f(d, $, $$, EN, dil, ornek, ornek, window, liste, plan, true, null, navigator, kayit, { escape: (x) => x });
  /* igux6: #kayitlar > ul.rows.gc-rows > li.rw.kayit; başlık h3.rw-t.kayit-ad, eylem kutusu div.rw-a.eylemler */
  /* igux7: tarih grubu başına bir ul (h3.gc-grup + ul.rows) */
  const satir = kok.children.filter((u) => u.tagName === "UL").flatMap((u) => u.children).map((a) => {
    const tum = a.hepsi(), ey = tum.find((e) => /\beylemler\b/.test(e.className)), h2 = tum.find((e) => /\bkayit-ad\b/.test(e.className));
    const tetik = tum.find((e) => /\bkayit-diger-ac\b/.test(e.className)), panel = tum.find((e) => e.className === "ck-acilir__panel");
    const ogeler = panel ? panel.hepsi().filter((e) => /\bck-acilir__oge\b/.test(e.className)) : [];
    const gorunur = ogeler.filter((o) => !o.hidden && !(o.parentNode && o.parentNode.hidden));
    return { a, tum, ey, h2, bag: h2.children[0] || null, tetik, panel, ogeler, gorunur, metin: gorunur.map((o) => o.textContent), id: h2.getAttribute("id").replace("kt-", "") };
  });
  return { satir, kayit, api, kok };
}
const satirBul = (r, id) => r.satir.find((s) => s.id === id);

/* ---------- 1) başlık bağlantısı ---------- */
for (const dil of ["tr", "en"]) {
  test(`igux4 #1 ${dil}: taslak başlığı Stüdyo’da açan bağlantı (h4 > a.kayit-bag, studyoHref; igux6 h2 → h3, igux7 h3 → h4); açılamayan türde düz başlık`, () => {
    const r = ciz({ dil });
    const bek = { tr: { 8: "/?taslak=8", 7: "/instagram-aciklama-uretici?taslak=7", 6: "/reels-kanca-uretici?taslak=6", 5: "/blog?taslak=5", 4: "/video?taslak=4", 3: "/gorsel?taslak=3" },
      en: { 8: "/en/?taslak=8", 7: "/en/instagram-caption-generator?taslak=7", 6: "/en/reels-hook-generator?taslak=6", 5: "/en/blog?taslak=5", 4: "/en/video?taslak=4", 3: "/en/visual?taslak=3" } }[dil];
    for (const [id, href] of Object.entries(bek)) {
      const s = satirBul(r, id);
      assert.equal(s.h2.tagName, "H4", "igux7: görünmez h2 'Stüdyo taslakları' > h3 tarih grubu altında"); assert.equal(s.h2.getAttribute("id"), "kt-" + id, "başlık kimliği aynen");
      assert.equal(s.h2.getAttribute("tabindex"), null, "bağlantılı başlıkta h2 odak hedefi değil (odak bağlantıda)");
      assert.equal(s.bag.tagName, "A"); assert.equal(s.bag.className, "kayit-bag"); assert.equal(s.bag.getAttribute("href"), href);
      assert.equal(s.bag.textContent, s.id === "6" ? (dil === "en" ? "Untitled draft" : "Başlıksız taslak") : LISTE.find((x) => x.id === id).konu, "görünür ad = başlık");
    }
    const yok = satirBul(r, "1");
    assert.equal(yok.bag, null, "açılamayan türde bağlantı yok"); assert.equal(yok.h2.textContent, "Açılamayan tür"); assert.equal(yok.h2.getAttribute("tabindex"), "-1");
  });
}
test("igux4 #1 CSS: başlık bağlantısının ::after'ı satırı kaplar; eylemler ve Önizle alanı üstte (seçilir/tıklanır; igux6); odak halkası satır içinde", () => {
  const b = CSS.slice(CSS.indexOf("AX18 → igux4 — Geçmiş › satır eylem modeli"));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.rw{position:relative;'), "igux6: satır konumlu (satır ailesi)");
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .kayit-bag::after{content:"";position:absolute;inset:0;border-radius:inherit;cursor:pointer}'));
  assert.ok(b.includes('body[data-sayfa="gecmis"] .st-icerik .kayit-bag:focus-visible::after{outline:var(--odak-kalin) solid var(--focus);outline-offset:calc(var(--odak-kalin) * -1)}'));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.kayit>.rw-a{position:relative}'));
  assert.ok(/\.kayit-onizle\{position:relative;/.test(CSS), "Önizle alanı bağlantının üstünde: metin seçilir");
  assert.match(b, /@media \(forced-colors:active\)\{\n[^\n]*\.kayit-bag:focus-visible::after\{outline-color:Highlight\}/);
  assert.match(b, /\.gc-rows>\.rw:has\(:is\(\.rw-a,\.kayit-onizle\):hover\)\{background:transparent\}/, "kontrol üstündeyken satır 'açar' gibi görünmez");
  assert.ok(!/z-index/.test(b), "yığın sayısı yok (kit lint z-sabit)");
  /* odak yeniden dene sonrası ilk taslağın bağlantısına (yoksa düz başlığa) */
  assert.ok(kes(HESAP, "function taslakYinele(").includes("odakVer(['#kayitlar .kayit:first-child :is(.kayit-bag,.kayit-ad[tabindex])','#h-gecmis'])"));
});

/* ---------- 2) görünür en çok 2 kontrol, Diğer menüsü ---------- */
for (const dil of ["tr", "en"]) {
  const L = dil === "en"
    ? { on: "Preview", kop: "Copy", ac: "Open in Studio", pl: "Schedule in publishing queue", vc: "Turn into video", bz: "Create something similar", ak: "Copy caption", sil: "Delete", dg: "More actions: " }
    : { on: "Önizle", kop: "Kopyala", ac: "Stüdyo’da aç", pl: "Yayın kuyruğunda planla", vc: "Videoya çevir", bz: "Benzerini üret", ak: "Açıklamayı kopyala", sil: "Sil", dg: "Diğer işlemler: " };
  test(`igux4 #2 ${dil}: satırda görünür kontrol Kopyala + Diğer; menü sırası aç · planla · çevir · benzeri · açıklama | Sil`, () => {
    const r = ciz({ dil });
    for (const s of r.satir) {
      const ust = s.ey.children.filter((e) => e.tagName === "BUTTON" || e.tagName === "A" || /ck-acilir/.test(e.className));
      assert.deepEqual(ust.map((e) => e.className), ["btn btn-cizgi btn-kucuk kayit-kopyala", "ck-acilir kayit-diger"], "eylem kutusunda iki kontrol");
      assert.equal(ust[0].textContent, L.kop);
      assert.equal(s.ey.children.length, 2, "igux5: kart içi durum satırı yok (geri bildirim kit toast'unda); Diğer sağda (CSS margin-inline-start:auto)");
      const tg = s.tetik;
      assert.equal(tg.className, "btn btn-hafif btn-kucuk kayit-diger-ac");
      assert.equal(tg.getAttribute("type"), "button");
      assert.equal(tg.getAttribute("data-ck-acilir"), "", "değersiz (kit bağlama işaretiyle çakışmaz)");
      assert.equal(tg.getAttribute("data-ck-acilir-liste"), "", "klavyeyle açılınca odak ilk öğeye (kit 1.3.1)");
      assert.equal(tg.getAttribute("aria-expanded"), "false");
      assert.equal(tg.getAttribute("aria-controls"), s.panel.getAttribute("id"));
      assert.equal(tg.getAttribute("id"), "kd-" + s.id, "kararlı kimlik: yeniden çizimde odak korunur (odakAnahtar)");
      assert.equal(tg.getAttribute("data-diger"), s.id);
      assert.equal(tg.textContent, "", "yalnız ikon");
      assert.equal(tg.children[0].tagName, "SVG"); assert.equal(tg.children[0].getAttribute("aria-hidden"), "true");
      assert.equal(s.panel.hidden, true, "menü kapalı başlar");
      const konu = LISTE.find((x) => x.id === s.id).konu || (dil === "en" ? "Untitled draft" : "Başlıksız taslak");
      assert.equal(tg.getAttribute("aria-label"), L.dg + konu, "VPP digerAd kalıbı");
      /* Sil: son öğe, ayraçtan sonra ayrı listede, tehlike renginde kit öğesi */
      const sil = s.ogeler[s.ogeler.length - 1];
      assert.equal(sil.textContent, L.sil); assert.equal(sil.className, "ck-acilir__oge ck-acilir__oge--tehlike"); assert.equal(sil.getAttribute("data-sil"), s.id);
      const pc = s.panel.children.map((e) => e.className);
      assert.equal(pc[pc.length - 1], "ck-acilir__liste"); if (pc.length > 1) assert.equal(pc[pc.length - 2], "ck-acilir__ayrac");
      for (const o of s.ogeler) assert.ok(/^ck-acilir__oge( |$)/.test(o.className) && !/\bbtn\b/.test(o.className), "kit menü öğesi (SMC .btn değil)");
    }
    /* igux6: menünün başında Önizle (her satırda) */
    assert.deepEqual(satirBul(r, "8").metin, [L.on, L.ac, L.pl, L.vc, L.bz, L.sil]);
    assert.deepEqual(satirBul(r, "5").metin, [L.on, L.ac, L.vc, L.bz, L.sil], "blogda Planla yok (kuyruk kabul etmez)");
    assert.deepEqual(satirBul(r, "4").metin, [L.on, L.ac, L.pl, L.vc, L.bz, L.ak, L.sil]);
    assert.deepEqual(satirBul(r, "3").metin, [L.on, L.ac, L.pl, L.vc, L.bz, L.ak, L.sil]);
    assert.deepEqual(satirBul(r, "6").metin, [L.on, L.ac, L.pl, L.vc, L.sil], "konusuz: Benzerini üret yok");
    assert.deepEqual(satirBul(r, "1").metin, [L.on, L.pl, L.vc, L.sil], "açılamayan tür: Stüdyo’da aç ve Benzerini üret yok");
  });
}
test("igux4 #2: Planla ve Videoya çevir kuralları aynen (plan/hak yoksa li gizli, bağlantılar aynı); ÖRNEK'te Videoya çevir yok", () => {
  let r = ciz({ plan: "free", avpt: false });
  const s = satirBul(r, "8");
  assert.deepEqual(s.metin, ["Önizle", "Stüdyo’da aç", "Benzerini üret", "Sil"], "Ücretsiz plan + aivideo_posttan kapalı");
  const pl = s.ogeler.find((o) => o.textContent === "Yayın kuyruğunda planla"), vc = s.ogeler.find((o) => o.textContent === "Videoya çevir");
  assert.equal(pl.getAttribute("href"), "/yayin-kuyrugu?taslak=8"); assert.ok(pl.parentNode.hasAttribute("data-planla")); assert.equal(pl.parentNode.hidden, true);
  assert.equal(vc.getAttribute("href"), "/ai-video?kaynak=d:8"); assert.ok(vc.parentNode.hasAttribute("data-avpt"), "hak-cip [data-avpt] li'yi yönetir"); assert.equal(vc.parentNode.hidden, true);
  r = ciz({ dil: "en" });
  const e = satirBul(r, "8");
  assert.equal(e.ogeler.find((o) => o.textContent === "Schedule in publishing queue").getAttribute("href"), "/en/publishing-queue?draft=8");
  assert.equal(e.ogeler.find((o) => o.textContent === "Turn into video").getAttribute("href"), "/en/ai-video?source=d:8");
  r = ciz({ ornek: true });
  assert.ok(!satirBul(r, "8").ogeler.some((o) => o.textContent === "Videoya çevir"), "ÖRNEK modunda Videoya çevir çizilmez (eski kural)");
  assert.equal(satirBul(r, "8").ogeler.find((o) => o.textContent === "Stüdyo’da aç").getAttribute("href"), "/?taslak=8#ornek");
  /* hak-cip.js değişmedi: [data-avpt] öğelerinin hidden'ını yazar */
  assert.ok(oku("assets/hak-cip.js").includes("function avptYaz(){[].forEach.call(d.querySelectorAll('[data-avpt]'),function(x){x.hidden=!avptAcik})}"));
});
test("igux4 #2: Sil menüden silAc'ı çağırır; silmede ve geri almada odak satırın Diğer tetiğine (Sil gizli panelde)", () => {
  const r = ciz();
  satirBul(r, "7").ogeler.find((o) => o.textContent === "Sil").tikla();
  assert.deepEqual(r.kayit.sil, ["7"]);
  assert.equal(r.api.digerSec("7"), '#kayitlar [data-diger="7"]');
  const sa = kes(HESAP, "function silAc(");
  assert.ok(sa.includes("odakVer([h&&$(digerSec(h.id)),'#h-gecmis'])"));
  assert.ok(kes(HESAP, "function geriAl(").includes("$(digerSec(l[0].x.id))||$('#h-gecmis')"), "igux5: geri alınca ilk geri gelen taslağın Diğer'i");
  assert.ok(!/function silSec\(/.test(HESAP), "eski Sil düğmesi seçicisi kalktı");
});

/* ---------- 3) Benzerini üret ---------- */
test("igux4 #3: Benzerini üret = aracın ?konu=<konu> bağlantısı (TR + EN); konu boş ya da tür açılamıyorsa yok; uzun konu 300 karakter", () => {
  let s = satirBul(ciz(), "5");
  assert.equal(s.ogeler.find((o) => o.textContent === "Benzerini üret").getAttribute("href"), "/blog?konu=" + encodeURIComponent("Kahve nasıl saklanır?"));
  s = satirBul(ciz({ dil: "en" }), "3");
  assert.equal(s.ogeler.find((o) => o.textContent === "Create something similar").getAttribute("href"), "/en/visual?konu=" + encodeURIComponent("Kış menüsü"));
  const uzun = "a".repeat(400);
  s = satirBul(ciz({ liste: [{ ...LISTE[0], konu: uzun }] }), "8");
  assert.equal(s.ogeler.find((o) => o.textContent === "Benzerini üret").getAttribute("href"), "/?konu=" + "a".repeat(300));
  s = satirBul(ciz({ ornek: true }), "8");
  assert.equal(s.ogeler.find((o) => o.textContent === "Benzerini üret").getAttribute("href"), "/?konu=" + encodeURIComponent("Kış kampanyası") + "#ornek");
  const bz = kes(HESAP, "function benzerHref(");
  assert.ok(!/istek\(|fetch\(|\/gen\/|smcHak|hak/i.test(bz.replace(/benzerHref/g, "")), "üretim isteği ve hak yok: yalnız bağlantı");
  /* kabuk ?konu= yalnız konu alanını doldurur, üretim başlatmaz (değişmedi) */
  assert.ok(KABUK.includes("var anah=cfg&&cfg.aktarim||['studyo-konu','studyo-kanca','smc-konu'],v='',uk=konu?urlKonu():''"));
  assert.ok(KABUK.includes("Yazdırana kadar hakkından bir şey düşmez."));
});

/* ---------- 4) Açıklamayı kopyala ---------- */
test("igux4 #4: Açıklamayı kopyala yalnız video/karuselde; yayın kuyruğu taslakOn ile aynı ayrım; Kopyala tam gövde", () => {
  const ac = new Function(kes(HESAP, "function aciklama(") + "\nreturn aciklama;")();
  assert.equal(ac({ p: "video", metin: "S1\nS2\n\nAçıklama" }), "Açıklama");
  assert.equal(ac({ p: "video", metin: "S1\n\n  \n" }), "", "boş açıklama: öğe yok");
  assert.equal(ac({ p: "video", metin: "Tek satır" }), "", "ayraç yok: öğe yok");
  assert.equal(ac({ p: "linkedin", metin: "a\n\nb" }), "", "yalnız video ve karusel");
  assert.ok(KQ.includes("var i = body.indexOf('\\n\\n');\n      body = i < 0 ? '' : body.slice(i + 2);\n      if (!body.trim()) return { id: id, yok: true };"), "KQ taslakOn ayrımı aynen");
  const r = ciz(), s = satirBul(r, "4");
  s.ogeler.find((o) => o.textContent === "Açıklamayı kopyala").tikla();
  assert.deepEqual(r.kayit.kopya, ["Cumartesi gel, ilk kahve bizden."]);
  assert.equal(E.odak, s.tetik, "kopyalayınca odak tetiğe döner (gizlenen öğede kalmaz)");
  /* igux5: geri bildirim kit toast'unda (kart içi role=status yok) */
  assert.deepEqual(r.kayit.toast.map((o) => [o.metin, o.tur]), [["Açıklama kopyalandı.", "basari"]]);
  s.ey.children[0].tikla();
  assert.equal(r.kayit.kopya[1], LISTE.find((x) => x.id === "4").metin, "Kopyala tam gövdeyi (sahne satırlarıyla) kopyalar");
  assert.deepEqual(r.kayit.toast[1].metin, "Kopyalandı.");
  assert.equal(satirBul(r, "2").ogeler.filter((o) => o.textContent === "Açıklamayı kopyala").length, 0, "ayraçsız video");
  assert.equal(EN["Açıklama kopyalandı."], "Caption copied.");
});

/* ---------- 5) amber ---------- */
test("igux4 #5: satırlarda amber/birincil düğme yok; E1 işareti ilk bağlantılı başlıkta, dolgusuz; sayfada işaret varsa eklenmez", () => {
  let r = ciz({ liste: [LISTE[7]].concat(LISTE.slice(0, 3)) });
  const isaret = r.kok.hepsi().filter((e) => e.hasAttribute("data-birincil"));
  assert.equal(isaret.length, 1);
  assert.equal(isaret[0], satirBul(r, "8").bag, "ilk satır açılamıyorsa ilk bağlantılı başlık");
  assert.ok(!r.kok.hepsi().some((e) => /btn-ana|btn-ink/.test(e.className)), "satırlarda btn-ana/btn-ink yok");
  r = ciz({ birincil: true });
  assert.equal(r.kok.hepsi().filter((e) => e.hasAttribute("data-birincil")).length, 0, "başka birincil varsa işaret yok");
  /* panel.js işareti bağlantıya verince kit dolgusu bağlantıda sıfırlanır (dolgusuz E1) */
  assert.ok(PANEL.includes("[data-ck-birincil].ck-btn--birincil:not(.btn,.ck-btn,button,input){--_fg:inherit;background:transparent;border-color:transparent}"));
  /* menü öğeleri içerik alanının (amber tonlu) bağlantı rengini almaz; Sil tehlike rengi */
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik :is(.kayit-diger,.avp-diger) .ck-acilir__oge{color:var(--ink);font:var(--t-14);text-decoration:none}'));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik :is(.kayit-diger,.avp-diger) .ck-acilir__oge--tehlike{color:var(--danger)}'));
});

/* ---------- 6) AI satırı ---------- */
test("igux4 #6: AI satırı Aç ipucu + Diğer (Sil menüde); ≤480 Aç gizleme kuralı kalktı", () => {
  const c = kes(HESAP, "function avCiz(");
  assert.ok(c.includes("digerKur('avp-diger','ad-'+x.id,ad,['data-avp-diger',x.id])"));
  assert.ok(c.includes("digerOge(u2,'button','Sil',{'data-avp-sil':x.id},function(){avSil(x)},'ck-acilir__oge--tehlike avp-sil')"));
  assert.ok(c.includes("digerBagla(ul);"), "kit bağlaması çizimden sonra");
  assert.ok(!/max-width:480px\)\{\nbody\[data-sayfa="gecmis"\] \.st-icerik \.avp-eylem/.test(CSS));
  assert.ok(kes(HESAP, "function avSil(").includes("$$('#avp-liste .avp-diger-ac')"), "silmede odak sonraki projenin Diğer'ine");
});

/* ---------- 7) çerçeve ezmeleri ---------- */
test("igux4 #7: Kopyala (.btn-ink) ve Aç (.avp-ac) koyu çerçeve ezmeleri kalktı", () => {
  assert.ok(!/\.eylemler>\.btn-ink/.test(CSS), "Faz 8 btn-ink ezmesi kalktı");
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .avp-ac{pointer-events:none}'));
  assert.ok(!/\.avp-ac\{[^}]*border-color/.test(CSS), "Aç düz btn-cizgi");
});

/* ---------- menü kırpılmaz, yön, dokunma ---------- */
test("igux4: liste kartları overflow:hidden taşımaz (menü kırpılmaz); ilk/son satır vurgusu kart köşesine uyar; Diğer 36/44 px", () => {
  const k = (sec) => { const m = CSS.match(new RegExp(sec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}")); assert.ok(m, sec); return m[1]; };
  assert.ok(!/overflow:hidden/.test(k('body[data-sayfa="gecmis"] .st-icerik .kayitlar')));
  assert.ok(!/overflow:hidden/.test(k('body[data-sayfa="gecmis"] .st-icerik .avp-liste')));
  /* igux7: taslak kartında tarih grupları — üst köşe ilk grup başlığında, alt köşe kartın son listesinin son satırında; AI listesi ilk/son satır */
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .avp-liste>.rw:first-child{border-start-start-radius:calc(var(--ck-r-lg) - 1px);border-start-end-radius:calc(var(--ck-r-lg) - 1px)}'));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik :is(.avp-liste,.kayitlar>.gc-rows:last-child)>.rw:last-child{border-end-start-radius:calc(var(--ck-r-lg) - 1px);border-end-end-radius:calc(var(--ck-r-lg) - 1px)}'));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .kayitlar>.gc-grup:first-child,'));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik :is(.kayit-diger-ac,.avp-diger-ac){width:var(--s-px36);min-width:var(--s-px36);padding:0;justify-content:center;color:var(--ink2)}'));
  assert.match(CSS, /@media \(pointer:coarse\)\{\n[^\n]*:is\(\.kayit-diger-ac,\.avp-diger-ac\)\{width:var\(--dokunma\);min-width:var\(--dokunma\);min-height:var\(--dokunma\)\}/);
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik :is(.kayit-diger,.avp-diger)[data-yon="yukari"]>.ck-acilir__panel{top:auto;bottom:calc(100% + var(--ck-s4));transform-origin:bottom right}'));
});
test("igux4: menü aşağıda sığmıyorsa ve yukarıda daha çok yer varsa yukarı açılır; kapalıyken işaret kalkar", () => {
  const yap = ({ ust, alt, ph, acik = true, sekme = null, vh = 800 }) => {
    const p = { hidden: !acik, offsetHeight: ph }, k = new E("div"); const b = { parentNode: k, getAttribute: () => (acik ? "true" : "false"), getBoundingClientRect: () => ({ top: ust, bottom: alt }) };
    const $ = (s, kk) => (s === ".ck-acilir__panel" ? p : s === ".st-sekme" ? sekme : s === ".st-ust" ? { getBoundingClientRect: () => ({ bottom: 56 }) } : null);
    new Function("$", "window", "getComputedStyle", kes(HESAP, "function digerYon(") + "\nreturn digerYon;")($, { innerHeight: vh }, () => ({ position: "static" }))(b);
    return k.getAttribute("data-yon");
  };
  assert.equal(yap({ ust: 100, alt: 136, ph: 260 }), null, "aşağıda yer var");
  assert.equal(yap({ ust: 700, alt: 736, ph: 260 }), "yukari", "sayfa altında yukarı");
  assert.equal(yap({ ust: 500, alt: 536, ph: 260, sekme: { getBoundingClientRect: () => ({ top: 740, height: 60 }) } }), "yukari", "alt sekme çubuğu payı");
  assert.equal(yap({ ust: 120, alt: 156, ph: 900 }), null, "yukarıda daha az yer: aşağı kalır");
  assert.equal(yap({ ust: 700, alt: 736, ph: 260, acik: false }), null, "kapalı panel");
  assert.ok(kes(HESAP, "function digerBagla(").includes("C.baslat(kok)") && kes(HESAP, "function gecmisCiz(").includes("digerBagla(kap);"), "kit bağlaması çizimden sonra, yön dinleyicisi kitinkinden sonra");
});

/* ---------- inceleme bulguları ---------- */
/* inceleme 1: ust-hesap.js Esc zinciri (yakalama aşaması) son kaydı önce kapatır; menü açılınca kaydolmazsa önce açılmış Tamamını göster
   kapanır, menü açık kalırdı. Sahte zincir ust-hesap.js döngüsünü izler: sondan başa ilk açık olan kapanır */
test("igux4 inceleme 1: açılan Diğer menüsü Esc zincirine kaydolur; Tamamını göster açıkken Esc önce menüyü kapatır, metin açık kalır", () => {
  const ACIK = [];
  const aciklik = (tetik, panel, o) => { const k = { tetik, panel, ...o }; ACIK.push(k); return () => { const i = ACIK.indexOf(k); if (i >= 0) ACIK.splice(i, 1); }; };
  const esc = () => { for (let i = ACIK.length - 1; i >= 0; i--) { const k = ACIK[i]; if (!k.acikMi()) continue; k.kapat(); E.odak = k.tetik; return k; } return null; };
  const panel = new E("div"), d = { getElementById: (id) => (id === "kd-8-p" ? panel : null) };
  const yap = new Function("d", "window", "var digerKayit=null;\n" + kes(HESAP, "function digerEsc(") + "\nreturn digerEsc;");
  const digerEsc = yap(d, { ckOdak: { aciklik } });
  /* Tamamını göster açık (ckOdak.aciklik kaydı gecmisCiz’deki gibi) */
  let metinAcik = true; const tb = new E("button");
  aciklik(tb, null, { kapat: () => { metinAcik = false; }, acikMi: () => metinAcik });
  /* kit düğmesi: tıklama aria-expanded’i çevirir, sonra bizim dinleyicimiz (digerBagla sırası) */
  const b = new E("button"); b.isConnected = true; b.setAttribute("aria-controls", "kd-8-p"); b.setAttribute("aria-expanded", "false");
  b.click = () => { b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") === "true" ? "false" : "true"); digerEsc(b); };
  b.click();
  assert.equal(ACIK.length, 2, "menü zincirde");
  assert.equal(ACIK[1].panel, panel);
  const k = esc();
  assert.equal(k.tetik, b, "ilk Esc menüyü kapatır");
  assert.equal(b.getAttribute("aria-expanded"), "false");
  assert.equal(metinAcik, true, "Tamamını göster açık kalır");
  assert.equal(E.odak, b, "odak Diğer tetiğinde");
  assert.equal(ACIK.length, 1, "kapanınca kayıt silinir");
  assert.equal(esc().tetik, tb, "ikinci Esc metni kısaltır");
  assert.equal(metinAcik, false);
  /* yeni açılışta tek kayıt; kopan düğme (yeniden çizim) açık sayılmaz */
  b.click(); const b2 = new E("button"); b2.isConnected = true; b2.setAttribute("aria-controls", "kd-8-p"); b2.setAttribute("aria-expanded", "true"); digerEsc(b2);
  assert.equal(ACIK.filter((x) => x.tetik === b || x.tetik === b2).length, 1, "aynı anda tek menü kaydı");
  b2.isConnected = false; assert.equal(ACIK[ACIK.length - 1].acikMi(), false, "kopan düğme kapalı sayılır");
  /* ckOdak yoksa sessizce geçer */
  assert.doesNotThrow(() => yap(d, {})(b));
  assert.ok(kes(HESAP, "function digerBagla(").includes("digerYon(b);digerEsc(b)"), "kaydı kit düğmeyi çevirdikten sonra yapar");
});
test("igux4 inceleme 2: ayracın üstünde görünür öğe yoksa ayraç çizilmez (CSS; planlaYaz/hak-cip sonradan açınca geri gelir)", () => {
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik :is(.kayit-diger,.avp-diger) .ck-acilir__liste:not(:has(>li:not([hidden])))+.ck-acilir__ayrac{display:none}'));
  /* ücretsiz plan + hak yok + açılamayan tür: igux6'dan beri üst listede her zaman Önizle görünür (ayraç çizilir); kural CSS'te kalır */
  const s = satirBul(ciz({ plan: "free", avpt: false }), "1");
  assert.deepEqual(s.metin, ["Önizle", "Sil"]);
  const ilk = s.panel.children[0];
  assert.equal(ilk.className, "ck-acilir__liste");
  assert.equal(ilk.children.filter((li) => !li.hidden).length, 1, "üst listede yalnız Önizle görünür");
  assert.equal(s.panel.children[1].className, "ck-acilir__ayrac");
});
test("igux4 inceleme 5: satır vurgusu yalnız başlığı bağlantı olan (tıklanan) satırda", () => {
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.rw:has(.kayit-bag):hover{background:var(--yuzey-2)}'), "igux6: satır ailesi seçicisi");
  assert.ok(!/\.st-icerik (\.kayit|\.gc-rows>\.rw):hover\{background/.test(CSS), "eski koşulsuz vurgu kalktı");
});
test("igux4 inceleme 4/7: EN cümle içi küçük harf; kullanılmayan eski eylem anahtarları sözlükte yok", () => {
  assert.equal(EN["Yayın kuyruğunda planla"], "Schedule in publishing queue");
  for (const k of ["Planla", "Planla: {k}", "Sil: {k}", "Videoya çevir: {k}"]) {
    assert.ok(!Object.prototype.hasOwnProperty.call(EN, k), k);
    assert.ok(!HESAP.includes("'" + k + "'"), "kodda kullanılmıyor: " + k);
  }
});

/* ---------- dil, kapsam, ?v ---------- */
test("igux4: yeni dizeler EN sözlükte; Viral bayrağı, kilitliMi, fiyat/ödeme metni yeni fonksiyonlarda yok", () => {
  for (const [k, v] of [["Diğer işlemler: {k}", "More actions: {k}"], ["Yayın kuyruğunda planla", "Schedule in publishing queue"], ["Benzerini üret", "Create something similar"], ["Açıklamayı kopyala", "Copy caption"], ["Açıklama kopyalandı.", "Caption copied."]]) assert.equal(EN[k], v, k);
  const js = F("aciklama", "benzerHref", "digerOge", "digerKur", "digerMenu", "digerBagla", "digerYon");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|ödeme|iyzico|innerHTML|insertAdjacentHTML|style\.|\.style/i);
});
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux4 ?v ${d} (igux11 artırdı): smc-hesap.js f80, smc-hesap.css f55`, () => {
    assert.ok(H.includes('<script src="/assets/smc-hesap.js?v=f100" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f72">'));
    assert.ok(H.includes('<script src="/kit/js/bilesenler.js?v=1.3.1" defer></script>'), "kit 1.3.1 (data-ck-acilir-liste)");
  });
}
