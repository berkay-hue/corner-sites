// node --test src/studyo-gkux13.test.mjs — 26.12 Görsel ve karusel gkux13 [ortak: studyo-kurgu.js + studyo-kurgu.css]
// Slayt düzenleme kartı: kendini büyüten alan ve yumuşak sınır dili (GR-A3-5, YOL §2 O9 yumuşak sınır).
// a) Ekran metni / Alt satır alanı içeriğe göre büyür (KC field-sizing:content); desteklemeyen tarayıcıda rows=2 yedeği kalır.
// b) 70 (Ekran metni) ve 120 (Alt satır) aşılınca sayaç hata kırmızısı (sayac-uyari) değil uyarı tonu (.kr-sayac-uzun, --ck-warn) + altında kısa metin.
//    Metin studyo-motor.js'nin gerçek davranışı: yazı küçülebilir (fit minSize'a kadar), alt satır o da sığmazsa "…" ile kesilir. Video'da "sahnede".
// c) Eşik aşıldığı an S.durum ile bir kez duyurulur (not canlı bölge değil); alan notu aria-describedby ile okur; liste yeniden çizilince duyuru yok.
// d) Kart iç boşluğu --s2. e) Değişmeyenler: *vurgu* sözdizimi, sınır değerleri, sayım, maxLength, motor, açıklama sayacı (2200 sert sınır, sayac-uyari).
// f) gkux11 inceleme notu: karusel kipinde Görselli/Görselsiz notları "kart" yerine "slayt" (plan cümleleri aynen). g) ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js");
const KC = oku("assets/studyo-kurgu.css");
const MO = oku("assets/studyo-motor.js");
const T = (tr) => tr;
const TEN = (tr, en) => en;

/* "seçici{...}" kuralının gövdesi (iç içe süslü yok) */
function kural(css, sec) { const a = css.indexOf("\n" + sec + "{") + 1; assert.ok(a > 0, "kural yok: " + sec); return css.slice(a + sec.length + 1, css.indexOf("}", a)); }
const fn = (bas) => { const a = KU.indexOf(bas); assert.ok(a >= 0, bas); return KU.slice(a, KU.indexOf("\n}\n", a) + 2); };
/* dby iki satır: bildirim + devamı */
const DBY = (() => { const a = KU.indexOf("function dby("); assert.ok(a >= 0); const b = KU.indexOf("\n", KU.indexOf("\n", a) + 1); return KU.slice(a, b + 1); })();
const satir = (bas) => { const a = KU.indexOf(bas); assert.ok(a >= 0, bas); return KU.slice(a, KU.indexOf("\n", a) + 1); };

/* ---------- sahte DOM ---------- */
class E {
  constructor(tag, cls) { this.tagName = String(tag).toUpperCase(); this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.dinle = {}; this._t = ""; this.id = ""; this.value = ""; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get classList() { const e = this; const var_ = (k) => e.className.split(/\s+/).includes(k);
    return { add: (...c) => { for (const k of c) if (!var_(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); },
      toggle: (k, v) => { if (v === undefined ? !var_(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: var_ }; }
  appendChild(c) { this.cocuk.push(c); c.parentNode = this; return c; }
  insertBefore(c, r) { const i = this.cocuk.indexOf(r); this.cocuk.splice(i < 0 ? this.cocuk.length : i, 0, c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  yaz(v) { this.value = v; (this.dinle.input || []).forEach((f) => f({ target: this })); }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  bul(tag) { return this.hepsi().find((e) => e.tagName === tag.toUpperCase()); }
}
const el = (tag, cls, metin) => { const e = new E(tag, cls); if (metin != null) e.textContent = metin; return e; };

/* yaziAlani + oneriSayac + uzunNot + dby gerçek kaynaktan; S.durum duyuruları toplanır */
function alan({ tur = "m", vid = false, en = false, deger = "", oneri = 70, max = 160 } = {}) {
  const duy = [];
  const g = { el, MOD: vid ? "video" : "gorsel", VID: vid, T: en ? TEN : T, R: {}, st: null, S: { durum: (m) => duy.push(m) }, tekil: (i) => "Slayt " + (i + 1),
    guncelle() {}, sesOto() {}, setTimeout: () => 0, clearTimeout() {}, Array };
  vm.runInNewContext(DBY + fn("function uzunNot(") + fn("function oneriSayac(") + fn("function yaziAlani(") + "function vurgulaDugme(){return el('button','kr-vurgula')}" /* kv2ux6: yalnız Video'da; davranışı studyo-kv2ux6 */ +
    `\nthis.k=yaziAlani(0,${JSON.stringify(tur)},${JSON.stringify(en ? (tur === "m" ? "Screen text" : "Sub line") : (tur === "m" ? "Ekran metni" : "Alt satır"))},${JSON.stringify(deger)},${oneri},${max},2,function(){});`, g);
  const k = g.k, ta = k.bul("textarea"), say = k.hepsi().find((e) => e.className === "sayac" || e.className.startsWith("sayac ")), not = k.hepsi().find((e) => e.className === "kr-yazi-not");
  return { k, ta, say, not, duy };
}
const durum = (a) => ({ sayac: a.say.textContent, uzun: a.say.classList.contains("kr-sayac-uzun"), hata: a.say.classList.contains("sayac-uyari"), not: a.not.hidden ? null : a.not.textContent,
  db: a.ta.getAttribute("aria-describedby"), invalid: a.ta.getAttribute("aria-invalid") });

/* ---------- a) kendini büyüten alan ---------- */
test("a1) yaziAlani: textarea kr-ta-oto sınıfı alır, rows=2 yedeği ve maxLength aynı; alanın altında not paragrafı (gizli)", () => {
  const a = alan({ deger: "Kısa" });
  assert.equal(a.ta.className, "st-girdi kr-ta kr-ta-oto");
  assert.equal(a.ta.rows, 2, "desteklemeyen tarayıcı için rows yedeği");
  assert.equal(a.ta.maxLength, 160);
  assert.equal(a.ta.id, "kr-gorsel-m-0"); assert.equal(a.not.id, "kr-gorsel-m-0-not"); assert.equal(a.not.tagName, "P");
  assert.deepEqual(a.k.cocuk.map((c) => c.className), ["kr-yazi-ust", "st-girdi kr-ta kr-ta-oto", "kr-yazi-not"], "sıra: başlık + sayaç, alan, not");
  assert.equal(a.not.hidden, true);
  /* iki çağrı da aynı (Ekran metni 70/160, Alt satır 120/240) */
  assert.ok(KU.includes("li.appendChild(yaziAlani(i,'m',T('Ekran metni','Screen text'),s.text,UZ_MET,160,2,function(v){s.text=v}));"));
  assert.ok(KU.includes("li.appendChild(yaziAlani(i,'a',T('Alt satır','Sub line'),s.sub,UZ_ALT,240,2,function(v){s.sub=v}));"));
});
test("a2) KC: field-sizing:content yalnız @supports içinde ve yalnız kr-ta-oto'da (açıklama alanı .kr-ack büyümez); en az dokunma yüksekliği, elle boyut yok", () => {
  assert.ok(KC.includes("@supports (field-sizing:content){textarea.kr-ta-oto{field-sizing:content;min-height:var(--dokunma);resize:none}}"));
  assert.equal(KC.split("field-sizing").length - 1, 2, "yalnız @supports koşulu + tek bildirim");
  assert.equal(kural(KC, ".kr-ta"), "width:100%;min-height:0;resize:vertical;line-height:var(--lh-govde)", "yedek: rows + elle boyutlandırma");
  assert.ok(KC.indexOf("@supports (field-sizing:content)") > KC.indexOf(".kr-ta{"), "@supports .kr-ta'dan sonra");
  /* "textarea." öneki: studyo.css textarea.st-girdi (0,1,1) resize:vertical'ı geçer; KC studyo.css'ten sonra yüklenir */
  assert.ok(oku("assets/studyo.css").includes("textarea.st-girdi,.alan-k textarea{resize:vertical}"));
  for (const h of ["gorsel.html", "video.html"]) { const x = oku(h); assert.ok(x.indexOf("/assets/studyo-kurgu.css?v=") > x.indexOf("/assets/studyo.css?v="), h); }
  assert.ok(KU.includes("var ta=el('textarea','st-girdi kr-ta kr-ack');ta.id=id;ta.rows=7;"), "açıklama alanı kr-ta-oto almıyor");
});

/* ---------- b) yumuşak sınır: uyarı tonu + metin ---------- */
test("b1) 70'e kadar normal; 71 ve üstünde uyarı (kr-sayac-uzun), hata sınıfı ve aria-invalid yok; not görünür ve aria-describedby'a eklenir", () => {
  const a = alan({ deger: "x".repeat(70) });
  assert.deepEqual(durum(a), { sayac: "70 / 70", uzun: false, hata: false, not: null, db: "kr-gorsel-m-0-say", invalid: null });
  a.ta.yaz("x".repeat(101));
  assert.deepEqual(durum(a), { sayac: "101 / 70", uzun: true, hata: false, not: "Biraz uzun; slaytta yazı küçülebilir.", db: "kr-gorsel-m-0-say kr-gorsel-m-0-not", invalid: null });
  a.ta.yaz("x".repeat(60));
  assert.deepEqual(durum(a), { sayac: "60 / 70", uzun: false, hata: false, not: null, db: "kr-gorsel-m-0-say", invalid: null }, "kısalınca not ve describedby kalkar");
  assert.equal(a.ta.value.length, 60, "metin kesilmez");
});
test("b2) Alt satır 120 eşiği; metin '…' kesmesini de söyler; Video'da 'sahnede'; EN eşleri", () => {
  const a = alan({ tur: "a", oneri: 120, max: 240, deger: "y".repeat(121) });
  assert.deepEqual(durum(a), { sayac: "121 / 120", uzun: true, hata: false, not: "Biraz uzun; slaytta yazı küçülebilir, sığmazsa sonu “…” ile kesilir.", db: "kr-gorsel-a-0-say kr-gorsel-a-0-not", invalid: null });
  assert.equal(alan({ vid: true, deger: "x".repeat(80) }).not.textContent, "Biraz uzun; sahnede yazı küçülebilir.");
  assert.equal(alan({ vid: true, tur: "a", oneri: 120, max: 240 }).not.textContent, "Biraz uzun; sahnede yazı küçülebilir, sığmazsa sonu “…” ile kesilir.");
  assert.equal(alan({ en: true }).not.textContent, "A bit long; the text may get smaller on the slide.");
  assert.equal(alan({ en: true, tur: "a", oneri: 120, max: 240 }).not.textContent, "A bit long; the text may get smaller on the slide and is cut off with “…” if it still doesn’t fit.");
  assert.equal(alan({ en: true, vid: true }).not.textContent, "A bit long; the text may get smaller in the scene.");
  assert.equal(alan({ en: true, vid: true, tur: "a", oneri: 120, max: 240 }).not.textContent, "A bit long; the text may get smaller in the scene and is cut off with “…” if it still doesn’t fit.");
  const v = alan({ vid: true, deger: "x".repeat(80) }); assert.equal(v.ta.id, "kr-video-m-0"); assert.equal(v.ta.getAttribute("aria-describedby"), "kr-video-m-0-say kr-video-m-0-not");
});
test("b3) metin motorun gerçek davranışıyla uyumlu: fit() minSize'a kadar küçültür, sığmazsa son satırı '…' ile keser (motor değişmedi)", () => {
  assert.ok(MO.includes("if (!test(hi)) { while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (test(mid)) lo = mid; else hi = mid - 1; } } else lo = hi;"), "ikili aramayla küçültme");
  assert.ok(MO.includes("if (L.length > maxN) { L = L.slice(0, maxN); cut = true; }") && MO.includes("ln.items.push({ t: '…', hl: false, x: ln.w, w: ew, j: toks.length });"), "sığmayınca '…'");
  for (const h of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) assert.ok(oku(h).includes("/assets/studyo-motor.js?v=f10"), "motor ?v aynı: " + h);
});
test("b4) KC: uyarı sayacı --ck-warn + kalın (renk görmeyen için de ayrışır), not --ck-warn ipucu yazısı; aşınca sayaç odak dışında da görünür; eski hata kuralı kurgu alanından kalktı", () => {
  assert.equal(kural(KC, ".kr-yazi .sayac.kr-sayac-uzun"), "color:var(--ck-warn);font-weight:var(--w-600)");
  assert.equal(kural(KC, ".kr-yazi-not"), "margin:0;font:var(--f-ipucu);color:var(--ck-warn)");
  assert.ok(KC.includes(".kr-yazi:focus-within .sayac,.kr-yazi .sayac.kr-sayac-uzun{opacity:1}"));
  assert.ok(!KC.includes(".kr-yazi .sayac.sayac-uyari"), "kurgu alanı artık sayac-uyari kullanmıyor");
  assert.ok(!/danger/.test(kural(KC, ".kr-yazi .sayac.kr-sayac-uzun") + kural(KC, ".kr-yazi-not")), "kırmızı yok");
  /* --ck-warn SMC marka değerleri: açık #b93d0b, koyu #ff8a4c (ölçüm: yüzeyde 5,62 / 7,87); yüksek karşıtlıkta renk sistemden gelir */
  const MS = oku("kit/marka/marka-smc.css");
  assert.ok(MS.includes("--ck-warn: #b93d0b;") && MS.includes("--ck-warn: #ff8a4c;"));
});

test("b5) O9 sayım UTF-16 .length: 40 emoji = 80 / 70 uyarı (maxLength 160 ile aynı ölçü)", () => {
  const a = alan({ deger: "" });
  a.ta.yaz("\u{1F600}".repeat(40));
  assert.equal(durum(a).sayac, "80 / 70");
  assert.equal(durum(a).uzun, true);
});

/* ---------- c) tek duyuru ---------- */
test("c1) eşik aşıldığı an S.durum bir kez: 71, 72, 73 tek duyuru; altına inip yeniden aşınca bir kez daha; kısalırken duyuru yok", () => {
  const a = alan({ deger: "x".repeat(70) });
  for (const n of [71, 72, 73]) a.ta.yaz("x".repeat(n));
  assert.deepEqual(a.duy, ["Ekran metni: Biraz uzun; slaytta yazı küçülebilir."]);
  a.ta.yaz("x".repeat(65)); assert.equal(a.duy.length, 1, "altına inince duyuru yok (not kalkar)");
  a.ta.yaz("x".repeat(90)); assert.equal(a.duy.length, 2);
  assert.deepEqual(alan({ en: true, tur: "a", oneri: 120, max: 240, deger: "x" }).duy, []);
  const e = alan({ en: true, deger: "x" }); e.ta.yaz("x".repeat(71)); assert.deepEqual(e.duy, ["Screen text: A bit long; the text may get smaller on the slide."]);
});
test("c2) zaten uzun metinle kurulunca (liste yeniden çizimi, taslak açılışı) not görünür ama duyuru yok; not canlı bölge değil", () => {
  const a = alan({ deger: "x".repeat(101) });
  assert.equal(durum(a).not, "Biraz uzun; slaytta yazı küçülebilir."); assert.deepEqual(a.duy, []);
  assert.equal(a.not.getAttribute("role"), null); assert.equal(a.not.getAttribute("aria-live"), null);
  assert.ok(fn("function yaziAlani(").includes("k.appendChild(ta);k.appendChild(not);oneriSayac(ta,say,not,oneri,etiket,false);"), "ilk yazım duyurusuz");
  assert.ok(fn("function yaziAlani(").includes("yaz(ta.value);oneriSayac(ta,say,not,oneri,etiket,true);"), "yazarken duyurulu");
});

/* ---------- d) kart iç boşluğu ---------- */
test("d1) .kr-sahne-o iç boşluk --s2 (öğe arası --s2 aynı); odak kenarı yok (gkux12) korunuyor", () => {
  const g = kural(KC, ".kr-sahne-o");
  assert.ok(g.includes("gap:var(--s2);padding:var(--s2);"), g);
  assert.ok(!g.includes("padding:var(--s3)"));
  assert.ok(!KC.includes(".kr-sahne-o:focus-within{"));
});

/* ---------- e) değişmeyenler ---------- */
test("e1) sınır değerleri, sayım ve açıklama sayacı aynı; *vurgu* sözdizimi ve tuval etiketi aynı", () => {
  assert.ok(KU.includes("UZ_MET=70,UZ_ALT=120,UZ_ACK=2200;"));
  assert.ok(KU.includes("function sayacYaz(ta,say,max){var n=ta.value.length;say.textContent=n+' / '+max;say.classList.toggle('sayac-uyari',n>max)}"), "açıklama (2200 sert sınır) hata tonunda kalır");
  assert.ok(KU.includes("ta.addEventListener('input',function(){st.aciklama=ta.value;sayacYaz(ta,say,UZ_ACK);"));
  assert.ok(fn("function oneriSayac(").includes("var n=ta.value.length,"), "sayım O9: UTF-16 .length (maxLength ile aynı ölçü)");
  assert.ok(!fn("function oneriSayac(").includes("Array.from"), "O9: Array.from kullanılmaz");
  assert.ok(fn("function yaziAlani(").includes("R.kareler[i].setAttribute('aria-label',tekil(i)+(ta.value?': '+ta.value.replace(/\\*/g,'').slice(0,60):''));"));
  assert.equal((KU.match(/sayac-uyari/g) || []).length, 1, "sayac-uyari yalnız açıklama sayacında");
});

/* ---------- f) karusel dili ---------- */
test("f1) karusel kipinde Görselli/Görselsiz notu ve duyurusu 'slayt' der (Video 'sahne'); plan cümleleri aynen", () => {
  for (const s of ["T('Taslak hazır olunca ilk slayta 1 deneme görseli otomatik eklenir; istersen kaldırırsın. Pro’da sınırsız.','When the draft is ready, the first slide gets 1 trial image automatically; you can remove it. Unlimited on Pro.')",
    "T('Taslak hazır olunca her slayta Pexels’ten otomatik fotoğraf eklenir; istersen değiştirir ya da kaldırırsın.','When the draft is ready, each slide gets a Pexels photo automatically; you can change or remove it.')",
    "T('Görselli seçildi: taslak hazır olunca ilk slayta 1 deneme görseli otomatik eklenir.','With images: the first slide gets 1 trial image automatically when the draft is ready.')",
    "T('Görselli seçildi: taslak hazır olunca slaytlara Pexels fotoğrafı otomatik eklenir.','With images: slides get Pexels photos automatically when the draft is ready.')",
    "T('Görselsiz seçildi: slaytlar yalnız metin ve renkle.','No images: slides use text and color only.')"]) assert.ok(KU.includes(s), s);
  for (const s of ["olunca ilk karta", "olunca her karta", "kartlara Pexels", "kartlar yalnız", "first card gets", "each card gets", "cards get Pexels", "cards use text"]) assert.ok(!KU.includes(s), s);
  assert.ok(KU.includes("T('Taslak hazır olunca ilk sahneye 1 deneme görseli otomatik eklenir; istersen kaldırırsın. Pro’da sınırsız.'"), "Video eşi değişmedi");
  assert.ok(KU.includes("Pro’da her sahneye.','When the draft is ready, the first scene gets 1 trial video clip automatically; you can remove it. Every scene on Pro.')"), "plan cümlesi aynen");
});

/* ---------- g) ?v ---------- */
test("g1) ?v: studyo-kurgu.js f39 + studyo-kurgu.css f13 yalnız Görsel + Video (TR + EN); eski f35 / f36 / f11 / f12 yok", () => {
  const yukleyen = [];
  const gez = (d) => { for (const f of readdirSync(new URL(d, S), { withFileTypes: true })) { const yol = d + f.name;
    if (f.isDirectory()) { if (!/^(kit|assets|_|\.)/.test(f.name)) gez(yol + "/"); }
    else if (f.name.endsWith(".html")) { const h = oku(yol); const j = h.match(/\/assets\/studyo-kurgu\.js\?v=[A-Za-z0-9]+/g), c = h.match(/\/assets\/studyo-kurgu\.css\?v=[A-Za-z0-9]+/g);
      if (j || c) { assert.deepEqual(j, ["/assets/studyo-kurgu.js?v=f74"], yol); assert.deepEqual(c, ["/assets/studyo-kurgu.css?v=f32"], yol); yukleyen.push(yol); } } } };
  gez("");
  assert.deepEqual(yukleyen.sort(), ["en/video.html", "en/visual.html", "gorsel.html", "video.html"]);
});
