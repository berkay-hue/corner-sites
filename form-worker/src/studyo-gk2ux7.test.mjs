// gk2ux7 · Stok, medya ve tek görsel çizgisi (YALNIZ istemci): stok araması slayttan en çok 4 anlamlı kelimeyle başlar, kısa not, "Vazgeç";
// yatay oranda şerit rozetleri küçük resmin altında; tek görselde motor sayfa göstergesi çizmez. Video ile çok slaytlı çizim komut komut aynı kalır.
// İşlevler gerçek kaynaktan alınır; motor kayıt tutan sahte tuvalle çalışır. Ağ/AI/stok çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js"), KC = oku("assets/studyo-kurgu.css"), KD = oku("assets/kurgu-degis.js"), MO = oku("assets/studyo-motor.js");
const islev = (src, ad) => { const a = src.indexOf("function " + ad + "("); assert.ok(a >= 0, ad); const s = src.indexOf("\n", a), ilk = src.slice(a, s); return ilk.endsWith("}") ? ilk : src.slice(a, src.indexOf("\n}", a) + 2); };
const DURAK = KU.slice(KU.indexOf("var DURAK="), KU.indexOf("function ilk4("));

/* ---------- 1) stok araması (7.1) ---------- */
function arama(EN, st) {
  const c = { EN, ctx: { st: { q: "", konu: "", taslak: null, ...st } } };
  vm.runInNewContext([DURAK, islev(KU, "aramaMetni"), islev(KD, "anlamli"), islev(KD, "kisalt"), islev(KD, "slaytArama")].join("\n"), c);
  return (s) => ({ ...c.slaytArama({ text: "", sub: "", ...s }) });
}
const KONU = {
  tr: ["Online mağazada sepet terkini azaltmak için 5 pratik adım", "Küçük işletmeler için sosyal medya takvimi nasıl hazırlanır?", "Diş kliniklerinde randevu iptallerini azaltmanın yolları", "Kahve dükkânında sadakat kartı neden işe yarar",
    "İhracat yapan firmalar için LinkedIn'de güven kazanma rehberi", "Yeni açılan güzellik merkezinin ilk 30 günü", "AI ile 3D", "E-ticarette iade oranını düşüren ürün fotoğrafları", "Restoranlar için yaz menüsü duyurusu", "Muhasebe ofisleri için müşteri kazanmanın 7 yolu"],
  en: ["5 practical steps to reduce cart abandonment in your online store", "How do small businesses plan a social media calendar?", "Ways to cut appointment cancellations at dental clinics", "Why a loyalty card works for your coffee shop",
    "A guide to building trust on LinkedIn for exporters", "The first 30 days of a new beauty salon", "AI in 3D", "Product photos that lower the return rate in e-commerce", "A summer menu announcement for restaurants", "7 ways for accounting offices to win clients"],
};
const ALTIN = [
  [0,"Online mağazada sepet terkini azaltmak için 5 pratik adım","Online mağazada sepet terkini"],
  [0,"Instagram'da satış artırmanın yolları","Instagram satış artırmanın yolları"],
  [0,"LINKEDIN PROFİLİNİ güçlendir","LINKEDIN PROFİLİNİ güçlendir"],
  [0,"Sepeti *geri* kazan","Sepeti geri kazan"],
  [0,"Metin 1","Metin"],
  [0,"Ne?",""],
  [0,"5 practical steps to reduce cart abandonment","practical steps reduce cart"],
  [0,"Don't lose your customers","Don lose customers"],
  [0,"",""],
  [1,"Online mağazada sepet terkini azaltmak için 5 pratik adım","Online mağazada sepet terkini"],
  [1,"Instagram'da satış artırmanın yolları","Instagram satış artırmanın yolları"],
  [1,"LINKEDIN PROFİLİNİ güçlendir","LINKEDIN PROFİLİNİ güçlendir"],
  [1,"Sepeti *geri* kazan","Sepeti geri kazan"],
  [1,"Metin 1","Metin"],
  [1,"Ne?",""],
  [1,"5 practical steps to reduce cart abandonment","practical steps reduce cart"],
  [1,"Don't lose your customers","Don lose customers"],
  [1,"",""],
];
const say = (q) => q.split(" ").filter(Boolean).length;
test("1a) TR/EN 10'ar konuda arama en çok 4 kelime ve boş değil; slayt metninden, konudan ve başlıktan", () => {
  for (const [dil, l] of Object.entries(KONU)) {
    assert.equal(l.length, 10);
    for (const k of l) for (const r of [arama(dil === "en", {})({ text: k }), arama(dil === "en", {})({ sub: k }), arama(dil === "en", { konu: k })({}), arama(dil === "en", { taslak: { title: k } })({})]) {
      assert.ok(say(r.q) >= 1 && say(r.q) <= 4, dil + " " + k + " → " + r.q); assert.equal(r.en, false); assert.equal(r.q, r.q.trim());
    }
  }
  assert.equal(arama(false, { konu: KONU.tr[0] })({}).q, "Online mağazada sepet terkini");
  assert.equal(arama(true, { konu: KONU.en[0] })({}).q, "practical steps reduce cart");
  assert.equal(arama(false, { konu: "AI ile 3D" })({}).q, "AI 3D", "3 harfli kelime yoksa 2 harfliler");
});
test("1b) sıra: slaytın sorgusu, slayt metni, taslak sorgusu, konu; İngilizce sorgu en=true ve bozulmadan 4 kelimeye iner", () => {
  const f = arama(false, { q: "INSTAGRAM INSIGHTS ON a big laptop screen", konu: "Konu cümlesi" });
  assert.deepEqual(f({ q: "coffee shop", text: "Kahve" }), { q: "coffee shop", en: true });
  assert.deepEqual(f({ q: "Team in a meeting" }), { q: "Team in a meeting", en: true }, "4 kelime olduğu gibi");
  assert.deepEqual(f({ q: "woman packing an online order in a small store" }), { q: "woman packing online order", en: true });
  assert.deepEqual(f({ text: "Sepeti *geri* kazan" }), { q: "Sepeti geri kazan", en: false });
  assert.deepEqual(f({}), { q: "INSTAGRAM INSIGHTS big laptop", en: true }, "ON durak kelime; yazım aynı");
  assert.deepEqual(arama(false, {})({}), { q: "", en: false }, "hiç metin yoksa boş");
});
test("1b2) kelimeler yazıldığı gibi kalır: I → ı ve İ → i̇ olmaz; ek, olumsuzluk, emoji ve yalnız durak kelimeli slayt", () => {
  const tr = arama(false, { konu: "Kahve dükkânı" }), en = arama(true, { konu: "Coffee shop" });
  assert.equal(tr({ text: "Instagram'da satış artırmanın yolları" }).q, "Instagram satış artırmanın yolları");
  assert.equal(tr({ text: "LINKEDIN PROFİLİNİ güçlendir" }).q, "LINKEDIN PROFİLİNİ güçlendir");
  assert.equal(tr({ text: "Influencer İLE BİR iş birliği" }).q, "Influencer birliği", "büyük harfli durak kelime de düşer");
  assert.equal(en({ text: "İyi bir PROFİLİNİ hazırla" }).q, "İyi PROFİLİNİ hazırla", "İngilizce sayfada Türkçe metin");
  assert.equal(en({ text: "Don't lose your customers" }).q, "lose customers"); assert.equal(en({ text: "You can’t skip Instagram’s rules" }).q, "skip Instagram rules");
  assert.equal(tr({ text: "Ankara’dan 'kahve' siparişi" }).q, "Ankara kahve siparişi");
  for (const t of ["🎉 🎉", "🎉🎉🎉", "Ne?", "10", "…"]) assert.equal(tr({ text: t }).q, "Kahve dükkânı", t);
  assert.equal(tr({ text: "🎉Kampanya başladı🎉" }).q, "Kampanya başladı");
  for (const f of [tr, en]) for (const t of ["Instagram", "IKEA", "İNDİRİM", "Influencer"]) assert.equal(f({ text: t }).q, t);
});
test("1b3) Video'nun kısaltması (gerçek ilk4): kelimeler aynı, gk2ux10'dan beri yazıldığı gibi (Instagram → ınstagram olmaz)", () => {
  const v = (EN) => { const c = { EN }; vm.runInNewContext(DURAK + "\n" + islev(KU, "ilk4"), c); return c.ilk4; }, tr = v(false), en = v(true);
  for (const [f, t, b] of ALTIN) assert.equal((f ? en : tr)(t), b, t);
});
test("1c) düğmenin ikinci satırı ve seçici aynı işlevi kullanır; Video sırası eskisi gibi", () => {
  assert.ok(islev(KD, "degisYaz").includes("var q=VID?s.q||ilk4(s.text)||ilk4(s.sub)||ctx.st.q||ctx.st.konu||'':slaytArama(s).q;"));
  const z = islev(KD, "secici");
  assert.ok(z.includes("}else{var sa=slaytArama(s);on=sa.q;x.qEn=sa.en?on:''}"));
  assert.ok(z.includes("var sq=s.q||ilk4(s.text)||ilk4(s.sub);\n    on=sq||ctx.st.q||ctx.st.konu||aramaMetni(ctx.st.taslak&&ctx.st.taslak.title)||aramaMetni(s.text)||aramaMetni(s.sub);"));
});
test("1d) not kısa: slaytta numara, tek görselde numarasız, Video'da sahne; arama boşsa ikinci cümle yok (TR/EN)", () => {
  const a = KD.indexOf("  x.hedef.textContent="), kod = KD.slice(a, KD.indexOf("\n", a));
  const yaz = (EN, VID, tek, on, i = 0) => { const c = { VID, on, i, x: { hedef: {} }, T: (t, e) => (EN ? e : t), tekMi: () => tek, tekilK: (n) => (tek ? "the image" : (VID ? "scene " : "slide ") + (n + 1)) }; vm.runInNewContext(kod, c); return c.x.hedef.textContent; };
  assert.equal(yaz(false, false, false, "q"), "1. slaytın arka planı. Aramayı değiştirebilirsin.");
  assert.equal(yaz(true, false, false, "q", 2), "Background for slide 3. You can change the search.");
  assert.equal(yaz(false, false, true, "q"), "Görselin arka planı. Aramayı değiştirebilirsin."); assert.equal(yaz(true, false, true, ""), "Background for the image.");
  assert.equal(yaz(false, true, false, "q", 1), "2. sahnenin arka planı. Aramayı değiştirebilirsin."); assert.equal(yaz(true, true, false, "q", 1), "Background for scene 2. You can change the search.");
});

/* ---------- 2) Vazgeç (7.2) ---------- */
test("2) stok seçicinin çıkışı her durumda Vazgeç / Cancel; sonuç duyurusu durur", () => {
  assert.ok(!KD.includes("Görselsiz devam") && !KD.includes("Continue without an image"));
  assert.ok(KD.includes("x.vazgec=dugme('btn-hafif kr-stok-vazgec',null,T('Vazgeç','Cancel'));")); assert.equal(KD.split("x.vazgec.textContent").length, 1, "sonradan değişmez");
  assert.ok(KD.includes("Görsel eklenmedi; slayt görselsiz kalır."));
});

/* ---------- 3) yatay rozet (6.2) ---------- */
test("3) yalnız yatay oranda numara ve ✓ küçük resmin altındaki satırda; dikey ve karede köşede", () => {
  const Y = ".kr-degis-serit[data-yon=yatay] ";
  assert.ok(KC.includes(Y + ".kr-degis-kare canvas{grid-column:1/-1}")); assert.ok(KC.includes(Y + ":is(.kr-degis-kno,.kr-degis-tik){position:static}")); assert.ok(KC.includes(Y + ".kr-degis-tik{grid-column:3;margin-block:calc(0px - var(--s1));margin-inline-end:calc(var(--s-px5) - var(--s1))}"), "✓ satırı büyütmez: şerit yüksekliği işaretlenince değişmez");
  assert.ok(KC.includes(Y + ".kr-degis-kmet{grid-area:3/1/auto/-1}"), "başlık kendi satırında");
  assert.match(KC, /\n\.kr-degis-kno\{position:absolute;/); assert.match(KC, /\n\.kr-degis-tik\{position:absolute;/);
  assert.ok(islev(KD, "degisYaz").includes("setAttribute('data-yon',a[0]>a[1]?'yatay':a[0]<a[1]?'dikey':'kare')"));
});

/* ---------- 4) tek görselde sayfa göstergesi yok (9.1) ---------- */
const M = (() => { const w = {}; const c = { window: w, document: { createElement: () => ({ getContext: () => tuval([]) }) }, console, setTimeout, Math }; c.self = c.globalThis = c; vm.runInNewContext(MO, c); return Object.values({ ...w, ...c }).find((v) => v && v.drawSlide && v.aspects); })();
function tuval(kayit) {
  const o = { canvas: { width: 1080, height: 1350 } };
  return new Proxy(o, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? (s) => ({ width: String(s).length * 24, actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 10 }) : /^create|^getImageData/.test(String(k)) ? () => ({ addColorStop() {}, data: [] }) : (...a) => { kayit.push([k, ...a.map((x) => (typeof x === "object" ? "o" : x))]); }),
    set: (t, k, v) => { t[k] = v; kayit.push(["=" + String(k), typeof v === "object" ? "o" : v]); return true; } });
}
const proje = (template, n, ek) => ({ template, aspect: "4:5", palette: Object.keys(M.palettes || {})[0], brand: "marka", lang: "tr", scenes: Array.from({ length: n }, (_, i) => ({ text: "Sepeti geri kazan", sub: "Kısa açıklama", secs: 3, id: i })), ...ek });
const ciz = (p, i = 0) => { const k = []; M.drawSlide(tuval(k), p, i); return k; };
const yazi = (k) => k.filter((x) => x[0] === "fillText").map((x) => String(x[1]).trim());
const SABLON = Object.keys(M.templates || {});
test("4a) tek slaytta her şablonda 01 / 01, 01. ve gösterge yok; metin ile marka durur", () => {
  assert.ok(SABLON.length >= 5, "şablonlar: " + SABLON);
  let degisen = 0;
  for (const t of SABLON) {
    const eski = ciz(proje(t, 1)), yeni = ciz(proje(t, 1, { tek: true })), y = yazi(yeni).join(" ");
    assert.ok(!/\b0?1\s*[\/—.]/.test(y) && !yazi(yeni).includes("01"), t + ": " + y);
    assert.match(y.replace(/\s/g, "").toLocaleLowerCase("tr"), /sepeti/, t); if (JSON.stringify(eski) !== JSON.stringify(yeni)) degisen++;
  }
  assert.equal(degisen, SABLON.length, "her şablonun göstergesi vardı");
});
test("4b) 2 ve 7 slaytta tek alanı çizimi değiştirmez; alan yokken (Video, Blog) 1 sahne de eskisi gibi", () => {
  for (const t of SABLON) for (const n of [2, 7]) for (const i of [0, n - 1]) assert.deepEqual(ciz(proje(t, n, { tek: true }), i), ciz(proje(t, n), i), t + n);
  assert.ok(SABLON.some((t) => yazi(ciz(proje(t, 1))).join(" ").includes("01")), "alan yoksa gösterge durur");
});
test("4c) alanı yalnız Görsel gönderir; motor yalnız durağan çizimde uygular", () => {
  assert.ok(islev(KU, "proje").includes("tek:!VID&&st.sahneler.length===1,"));
  assert.ok(MO.includes("P.tek = stat && n === 1 && P.tekG; if (P.tek) P.showProgress = false;"));
});

/* ---------- 5) ?v ---------- */
test("5) ?v: studyo-kurgu.js f84, studyo-kurgu.css f37 (Görsel + Video), studyo-motor.js f12 (Blog dahil), tembel kurgu-degis.js f25", () => {
  const dort = ["gorsel.html", "video.html", "en/video.html", "en/visual.html"];
  for (const p of dort) { const h = oku(p); for (const x of ["studyo-kurgu.js?v=f100", "studyo-kurgu.css?v=f41"]) assert.ok(h.includes(x), p + x); }
  for (const p of [...dort, "blog.html", "en/blog.html"]) assert.ok(oku(p).includes("studyo-motor.js?v=f12"), p);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f27',"));
});
