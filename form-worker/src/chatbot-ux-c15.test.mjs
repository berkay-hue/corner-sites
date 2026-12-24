// node --test src/chatbot-ux-c15.test.mjs — Chatbot UX C15 Hazır cevap listesi ve yer tutucu işareti (cbux YOL §1 C15): yalnız dosya
// okur, ağ/gerçek DOM yok. Her madde bir test: B-2/2 satır [tutamaç][ad+özet][anahtar][⋯], ⋯ içinde Yukarı/Aşağı taşı, Kopyasını
// oluştur, Cevabı sil (C6 Geri al), anahtar en az dokunma hedefi; B-2/3 ≥8 cevapta arama + Tümü / Kapalı / Doldurulacak (n), "Doldur"
// rozeti, paketin dışa açtığı YER_TUTUCU_RE, sıralama yalnız Tümü'de; A-06/2b uyarı + Göster, paket toast'unda Göster; B-2/4 Ekle 44×44
// ikon düğme, anahtar kelimeler boşsa kapalı details; değişmeyenler; ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const PAKET = oku("assets/chatbot-paket.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
const fonk = (ad) => {
  const m = JS.match(new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const medya = (kosul) => {
  const out = []; let i = 0;
  while ((i = KURAL.indexOf(`@media ${kosul}{`, i)) >= 0) {
    let j = i + `@media ${kosul}{`.length, d = 1; const bas = j;
    while (d && j < KURAL.length) { if (KURAL[j] === "{") d++; else if (KURAL[j] === "}") d--; j++; }
    out.push(KURAL.slice(bas, j - 1)); i = j;
  }
  return out.join("\n");
};
const PK = (() => { const ctx = { window: {} }; vm.runInNewContext(PAKET, ctx); return ctx.window.SMC_CB_PAKET; })();
const TRf = (tr) => tr, ENf = (tr, en) => en;
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

/* yerVar + niyetSuz gerçek kodu */
function suzKur(pk = PK) {
  const kaynak = fonk("PK") + fonk("yerVar") + fonk("niyetSuz");
  return new Function("window", "LOC", `${kaynak}; return {yerVar, niyetSuz};`)({ SMC_CB_PAKET: pk }, "tr-TR");
}
const n = (k, ad, cevap, o = {}) => ({ k, ad, ornekler: o.ornekler || [], anahtarlar: o.anahtarlar || [], cevap, butonlar: [], aktif: o.aktif !== false });

test("B-2/3: paket YER_TUTUCU_RE'yi dışa açar (g bayraksız, tek kaynak); panelde kopya yok, yerVar onu kullanır", () => {
  assert.ok(typeof PK.YER_TUTUCU_RE === "object" && typeof PK.YER_TUTUCU_RE.test === "function");
  assert.equal(PK.YER_TUTUCU_RE.flags, "i", "g bayrağı yok: test() durumsuz");
  for (const x of ["Kargo [buraya yaz] gün", "[telefon / e-posta yaz]", "[write here]", "Reach us at [write phone / email]"]) assert.ok(PK.YER_TUTUCU_RE.test(x), x);
  for (const x of ["[Kargo]", "yaz", "[yazı]", "Kargo 1-3 gün"]) assert.ok(!PK.YER_TUTUCU_RE.test(x), x);
  assert.match(PAKET, /YER_TUTUCU_RE: YER_TUTUCU_RE,/);
  assert.match(PAKET, /if \(!sil\[yer\[n\.k\]\] && YER_TUTUCU_RE\.test\(String\(eski\.cevap \|\| ''\)\)\)/, "birlestir mantığı aynı");
  assert.doesNotMatch(JS, /var YER_RE=/);
  assert.doesNotMatch(JS, /\\b\(yaz\|write\)/, "panelde regex kopyası yok");
  const { yerVar } = suzKur();
  assert.equal(yerVar(n("a", "Kargo", "1-3 gün")), false);
  assert.equal(yerVar(n("a", "Kargo", "Ücret [buraya yaz] TL")), true, "cevapta");
  assert.equal(yerVar(n("a", "[buraya yaz] mağazası", "tamam")), true, "adda");
  assert.equal(yerVar(null), false);
  // paket yüklenmediyse işaret yok (hata yok)
  assert.equal(suzKur(null).yerVar(n("a", "x", "[buraya yaz]")), false);
});

test("B-2/3: niyetSuz — Tümü / Kapalı / Doldurulacak + ad, örnek soru, anahtar kelimede büyük/küçük harf duyarsız arama", () => {
  const { yerVar, niyetSuz } = suzKur();
  const l = [n("a", "Kargo süresi", "1-3 gün", { ornekler: ["kargom nerede"], anahtarlar: ["teslimat"] }),
    n("b", "İade", "[buraya yaz] gün", { aktif: false, anahtarlar: ["değişim"] }),
    n("c", "Fiyatlar", "Fiyat [write here]", { ornekler: ["KUPON var mı"] }),
    n("d", "İletişim", "0212", { aktif: false })];
  assert.deepEqual(niyetSuz(l, "", "", yerVar), [true, true, true, true]);
  assert.deepEqual(niyetSuz(l, "kapali", "", yerVar), [false, true, false, true]);
  assert.deepEqual(niyetSuz(l, "doldur", "", yerVar), [false, true, true, false]);
  assert.deepEqual(niyetSuz(l, "", "KARGO", yerVar), [true, false, false, false], "ad");
  assert.deepEqual(niyetSuz(l, "", "kupon", yerVar), [false, false, true, false], "örnek soru");
  assert.deepEqual(niyetSuz(l, "", "teslim", yerVar), [true, false, false, false], "anahtar kelime");
  assert.deepEqual(niyetSuz(l, "", "iade", yerVar), [false, true, false, false], "TR İ/i (toLocaleLowerCase tr-TR)");
  assert.deepEqual(niyetSuz(l, "doldur", "iade", yerVar), [false, true, false, false], "süzgeç + arama birlikte");
  assert.deepEqual(niyetSuz(l, "", "   ", yerVar), [true, true, true, true], "boşluk arama değil");
  assert.doesNotMatch(fonk("niyetSuz"), /\.cevap/, "arama cevap metninde değil (YOL: ad + örnek soru + anahtar kelime)");
});

test("B-2/3: araç çubuğu ≥8 cevapta ya da süzgeç açıkken; boş süzgeçte ck-durum + 'Süzgeci temizle'; sıralama yalnız Tümü'de", () => {
  assert.match(JS, /var NIYET_ARAC_ESIK=8;/);
  const u = fonk("niyetSuzUygula");
  assert.match(u, /R\.niyetArac\.hidden=!\(l\.length>=NIYET_ARAC_ESIK\|\|!sira\);/);
  assert.match(u, /c\.hidden=!gor\[i\]/, "kartlar hep çizilir, süzgeç yalnız hidden (dizinler aynı)");
  assert.match(u, /L\.classList\.toggle\('cb-niyet-suzulu',!sira\);/);
  assert.match(u, /T\('Bu süzgeçte cevap yok','No replies match this filter'\)/);
  assert.match(u, /eylem:\{ad:T\('Süzgeci temizle','Clear filter'\),fn:function\(\)\{niyetSuzTemizle\(\)\}\}/);
  assert.match(u, /T\('Süzgeç açıkken sıralama kapalı; sıralamak için Tümü\\'yü seç ve aramayı temizle\.','Reordering is off while filtering; choose All and clear the search to reorder\.'\)/);
  assert.match(fonk("siralanir"), /return !z\.tur&&!String\(z\.ara\|\|''\)\.trim\(\)/);
  assert.match(fonk("niyetKart"), /tut\.addEventListener\('keydown',function\(e\)\{if\(!siralanir\(\)\)return;/);
  assert.match(KURAL, /\.cb-niyet-suzulu \.cb-niyet \.cb-tut\{display:none\}/);
  // süzgeç durumu bot başına; bot değişince sıfırlanır
  assert.match(fonk("niyetSuzDurum"), /if\(!z\|\|z\.id!==id\)z=S\.nsuz=\{id:id,tur:'',ara:''\}/);
  // segment: Gelen'deki çip segmentiyle aynı bileşen; Doldurulacak sayısı nötr rozet
  const a = fonk("niyetAracKur");
  assert.match(a, /segment\('cb-niyet-suz',T\('Hazır cevapları süz','Filter quick replies'\),\[\{d:'',ad:T\('Tümü','All'\)\},\{d:'kapali',ad:T\('Kapalı','Off'\)\},\s*\{d:'doldur',ad:T\('Doldurulacak','To fill in'\),rozet:R\.niyetDolR\}\]/);
  assert.match(a, /seg\.classList\.add\('cb-durum-cip','cb-niyet-suz'\);cipKaydir\(seg\);/);
  assert.match(a, /type:'search',class:'kutu cb-ara-g cb-niyet-ara-g'/);
  assert.match(a, /e\.key==='Escape'&&R\.niyetAra\.value/);
  assert.match(fonk("yerIsaretYaz"), /rozetYaz\(R\.niyetDolR,n,T\(', \{n\} cevap',', \{n\} replies'\)\)/);
  assert.match(KURAL, /\.cb-niyet-arac\{display:grid;gap:var\(--s2\);min-width:0\}/);
});

test("B-2/2: satır [tutamaç][ad + özet][anahtar][⋯]; taşı satırdan ⋯ menüsüne (C14 deseni), tehlikeli öğe ayraçtan sonra", () => {
  const k = fonk("niyetKart");
  assert.match(k, /li\.appendChild\(h\('div',\{class:'cb-niyet-ust'\},tut,ac,h\('div',\{class:'cb-niyet-d rw-a'\},akt,h\('div',\{class:'ck-acilir cb-niyet-diger'\},dB,pan\)\)\)\);/);
  assert.match(k, /class:'cb-ikon-d cb-niyet-diger-b','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false'/);
  assert.doesNotMatch(JS, /cb-yukari|cb-asagi/, "satırda ayrı taşı düğmesi kalmadı");
  const sira = [",'yukari',function", ",'asagi',function", ",'kopya',function", "ck-acilir__ayrac", ",'sil',function"].map((x) => k.indexOf(x));
  assert.ok(sira.every((x, i) => x > 0 && (i === 0 || x > sira[i - 1])), "Yukarı, Aşağı, Kopya, ayraç, Sil");
  assert.match(k, /menuOge\('cop',T\('Cevabı sil','Delete reply'\),'sil',function\(btn\)\{\s*if\(window\.ck&&typeof window\.ck\.toast==='function'\)\{niyetSil\(i\);return\}/, "C6 Geri al toast'u");
  assert.match(k, /\},null,'ck-acilir__oge--tehlike'\)\)\)\);/);
  assert.match(k, /niyetTasi\(i,i-1,'\.cb-niyet-diger-b'\)/);
  assert.match(k, /niyetTasi\(i,i\+1,'\.cb-niyet-diger-b'\)/);
  // uçta / süzgeçte / liste doluyken öğe aria-disabled + okunan neden; kapalı öğe işlem yapmaz
  assert.match(k, /tasiNeden\('yukari',i,son,sira\)\)\),/);
  assert.match(k, /tasiNeden\('asagi',i,son,sira\)\)\),/);
  assert.match(k, /dolu\?f\(T\(', liste dolu \(en çok \{n\}\)',', list is full \(up to \{n\}\)'\),\{n:SN\.NIYET\}\):null/);
  const calisti = [];
  const h = (tag, at, ...c) => ({ tag, at, c, attrs: {}, l: {}, setAttribute(a, v) { this.attrs[a] = v; }, getAttribute(a) { return this.attrs[a] ?? null; },
    removeAttribute(a) { delete this.attrs[a]; }, querySelector() { return null; }, appendChild(x) { this.c.push(x); }, addEventListener(t, f) { this.l[t] = f; } });
  const { menuOge } = new Function("h", "ikon", "sr", "api", `${fonk("ogeNeden")}${fonk("menuOge")}; return {menuOge};`)(h, () => null, (t) => ({ t }), { bosMu: () => false });
  const kapali = menuOge("yukari", "Yukarı taşı", "yukari", () => calisti.push("kapali"), ", zaten en üstte");
  const acik = menuOge("asagi", "Aşağı taşı", "asagi", () => calisti.push("acik"), null);
  let dp = false; kapali.l.click({ preventDefault() { dp = true; } }); acik.l.click({ preventDefault() {} });
  assert.deepEqual(calisti, ["acik"]); assert.ok(dp); assert.equal(kapali.getAttribute("aria-disabled"), "true");
  assert.equal(acik.at.class, "ck-acilir__oge"); assert.equal(acik.at["data-islem"], "asagi");
  // anahtar en az dokunma hedefi (her genişlikte), ⋯ ikon düğme --cb-d (≤768/kaba 44)
  assert.match(KURAL, /\.cb-niyet-d>\.cb-anahtar\{justify-content:center;min-width:var\(--dokunma\)\}/);
  // ≤560 tek satır: sarma yok, ad en çok 2 satır, özet tek satır
  const dar = medya("(max-width:560px)");
  assert.doesNotMatch(dar, /\.cb-niyet-ust\{flex-wrap:wrap/);
  assert.doesNotMatch(dar, /\.cb-niyet-d\{width:100%/);
  assert.match(dar, /\.cb-niyet-ad\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden\}/);
  assert.match(dar, /\.cb-niyet-oz-m\{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;overflow-wrap:normal\}/);
  // ⋯ paneli listenin dışına açılır (liste ve satır kırpmaz)
  assert.doesNotMatch(KURAL, /\.cb-niyet-liste\{[^}]*overflow:hidden/);
  assert.doesNotMatch(KURAL, /\.cb-kok \.cb-niyet\{[^}]*overflow:hidden/);
  // kit bağları yeniden çizimde kurulur
  assert.match(fonk("niyetListeCiz"), /niyetSuzUygula\(false\);\n\s*var K=window\.ck;if\(K&&typeof K\.baslat==='function'\)K\.baslat\(R\.niyetListe\);/);
  assert.match(fonk("niyetKartYenile"), /y\.hidden=eski\.hidden;R\.niyetListe\.replaceChild\(y,eski\);/);
  // kapalı satır soluklaştırılmaz (özet 2,6:1 kontrasta düşüyordu)
  assert.doesNotMatch(KURAL, /\.cb-niyet-kapali \.cb-niyet-baslik\{opacity/);
});

test("B-2/2: Kopyasını oluştur — yeni k ile hemen altına, ad '(kopya)' (≤60), butonlar dahil; liste doluyken eklemez; odak + duyuru", () => {
  const kur = (en, l) => {
    let odak = null; const duy = []; let ciz = 0, deg = 0, u = 0;
    const S = { tas: { niyetler: l } };
    const R = { niyetListe: { get children() { return S.tas.niyetler.map((x) => ({ querySelector: () => ({ focus() { odak = x.k; } }) })); } } };
    const { niyetKopya } = new Function("S", "R", "SN", "T", "f", "kopyala", "yeniK", "niyetListeCiz", "degisti", "canliDuyur",
      `${fonk("niyetKopya")}; return {niyetKopya};`)(S, R, { NIYET: 100, NIYET_AD: 60 }, en ? ENf : TRf, fF, (o) => JSON.parse(JSON.stringify(o)),
      () => "kopya" + (++u), () => ciz++, () => deg++, (m) => duy.push(m));
    return { S, niyetKopya, odak: () => odak, duy, ciz: () => ciz, deg: () => deg };
  };
  const l = [n("a", "Kargo", "1-3 gün"), n("b", "İade", "14 gün", { aktif: false })];
  l[1].butonlar = [{ etiket: "Ekip", hedef: "insan" }];
  const t = kur(false, l);
  t.niyetKopya(1);
  assert.deepEqual(t.S.tas.niyetler.map((x) => x.k), ["a", "b", "kopya1"]);
  const c = t.S.tas.niyetler[2];
  assert.equal(c.ad, "İade (kopya)"); assert.equal(c.aktif, false); assert.deepEqual(c.butonlar, l[1].butonlar); assert.notEqual(c.butonlar, l[1].butonlar, "derin kopya");
  assert.equal(t.odak(), "kopya1"); assert.deepEqual(t.duy, ["“İade (kopya)” oluşturuldu."]); assert.equal(t.ciz(), 1); assert.equal(t.deg(), 1);
  const uzun = kur(true, [n("a", "x".repeat(60), "c")]); uzun.niyetKopya(0);
  assert.ok(uzun.S.tas.niyetler[1].ad.length <= 60 && uzun.S.tas.niyetler[1].ad.endsWith(" (copy)"));
  const dolu = kur(false, Array.from({ length: 100 }, (_, i) => n("k" + i, "N" + i, "c")));
  dolu.niyetKopya(0); assert.equal(dolu.S.tas.niyetler.length, 100); assert.equal(dolu.ciz(), 0);
});

test("A-06/2b: yer tutuculu cevap varsa Cevaplar üstünde ck-uyari--uyari '{n} cevapta doldurulmamış yer var' + Göster (Doldurulacak'a alır)", () => {
  const u = fonk("yerUyariKur");
  assert.match(u, /h\('div',\{class:'ck-uyari ck-uyari--uyari cb-yer-uyari',hidden:true\},ik,/, "inceleme 6: role yok, sayı değişince sürekli okunmaz");
  assert.match(u, /dugme\('btn-cizgi btn-kucuk cb-yer-goster',T\('Göster','Show'\),function\(\)\{yerGoster\(\)\},\{'aria-describedby':id\}\)/);
  const y = fonk("yerIsaretYaz");
  assert.match(y, /u\.hidden=!n;/);
  assert.match(y, /T\('\{n\} cevapta doldurulmamış yer var','\{n\} reply has a part left to fill in'\):T\('\{n\} cevapta doldurulmamış yer var','\{n\} replies have parts left to fill in'\)/);
  assert.match(y, /if\(u\.say!==n\)/, "metin yalnız sayı değişince (canlı bölge her tuşta konuşmaz)");
  const g = fonk("yerGoster");
  assert.match(g, /if\(S\.sekme!=='cevaplar'\)\{if\(!sekmeBirak\('cevaplar'\)\)return;sekmeSec\('cevaplar',false\)\}/);
  assert.match(g, /z\.tur='doldur';z\.ara='';niyetSuzUygula\(true\);/);
  assert.match(g, /if\(x\)x\.focus\(\{preventScroll:true\}\);/, "odak ilk yer tutuculu cevapta");
  // yerleşim: başlık + ipucu, uyarı, araç çubuğu, liste, boş durum
  const c = JS.indexOf("R.yerUyari=yerUyariKur();nk.appendChild(R.yerUyari);");
  assert.ok(c > 0 && c < JS.indexOf("R.niyetArac=niyetAracKur();nk.appendChild(R.niyetArac);") && JS.indexOf("R.niyetArac=niyetAracKur()") < JS.indexOf("nk.appendChild(R.niyetListe);"));
  // satırdaki "Doldur" rozeti (uyarı tonu) yazarken yerinde güncellenir
  const k = fonk("niyetKart");
  assert.match(k, /var dolR=h\('span',\{class:'ck-rozet ck-rozet--uyari cb-doldur',text:T\('Doldur','Fill in'\),hidden:!yerVar\(n\)\}\);/);
  assert.match(k, /S\.tas\.niyetler\[i\]\.cevap=v;degisti\(\);dolYaz\(\)/);
  assert.match(k, /S\.tas\.niyetler\[i\]\.ad=v;adSp\.textContent=v\|\|T\('Adsız cevap','Untitled reply'\);degisti\(\);dolYaz\(\)/);
});

test("A-06/2b: C6 paket toast'unda da 'Göster' (yer tutuculu cevap varsa); metin sözlükte 'doldurman gereken yer'", () => {
  const pe = fonk("paketEkle");
  assert.match(pe, /var yeniY=eklenen\.concat\(degisen\)\.filter\(yerVar\)\.length;/);
  assert.match(pe, /menu:menuDoldu,kars:karsDoldu,y:yeniY\}\),\s*'ok',yeniY\?\{ad:T\('Göster','Show'\),fn:function\(\)\{yerGoster\(\)\}\}:null\);/, "inceleme 4: Göster yalnız bu paket yer tutucu getirdiyse");
  assert.match(fonk("paketMetni"), /T\('\{n\} cevapta doldurman gereken yer var','\{n\} replies have parts left to fill in'\)/);
  assert.doesNotMatch(JS, /köşeli parantezli yerleri doldurman gerek/);
});

test("B-2/4: çip alanında Ekle girdinin sağında 44×44 ikon düğme (adı aria-label + ipucu); dar ekranda alta sarmaz", () => {
  const c = fonk("cipAlan");
  assert.match(c, /var ekleAd=o\.ekleAd\|\|f\(T\('Ekle: \{e\}','Add: \{e\}'\),\{e:o\.etiket\}\);/);
  assert.match(c, /var ekleB=dugme\('btn-cizgi cb-cip-ekle',null,function\(\)\{ekleIt\(\)\},\{ik:'arti','aria-label':ekleAd,'data-ipucu':ekleAd\}\);/);
  assert.doesNotMatch(c, /T\('Ekle','Add'\)/);
  assert.match(KURAL, /\.cb-kok \.cb-cip-ekle\{width:var\(--cb-d\);min-width:var\(--cb-d\);height:var\(--cb-d\);min-height:var\(--cb-d\);padding:0;justify-content:center\}/);
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-kok,\.cb-cekmece\{--cb-d:var\(--dokunma\)\}/, "≤768/kaba --cb-d = 44");
  assert.doesNotMatch(KURAL, /\.cb-cip-sira\{flex-wrap:wrap\}/);
  assert.doesNotMatch(KURAL, /\.cb-cip-sira>\.btn\{flex:1 1 auto\}/);
  for (const ad of ["T('Örnek soru ekle','Add sample question')", "T('Anahtar kelime ekle','Add keyword')"]) assert.ok(JS.includes("ekleAd:" + ad), ad);
  assert.equal((JS.match(/ekleAd:T\('Alan adı ekle','Add domain'\)/g) || []).length, 2, "sihirbaz + Kanallar alan adı");
});

test("B-2/4: anahtar kelimeler boşsa kapalı details 'Anahtar kelime ekle (isteğe bağlı)'; hata alanı açar; 'en az biri' kuralı aynı", () => {
  const k = fonk("niyetKart");
  assert.match(k, /var anD=\(n\.anahtarlar\|\|\[\]\)\.length\?anK:h\('details',\{class:'cb-sih-yedek cb-anahtar-d'\},\s*h\('summary',null,h\('span',\{class:'cb-sih-yedek-ad',text:T\('Anahtar kelime ekle \(isteğe bağlı\)','Add keywords \(optional\)'\)\}\),ikon\('asagi'\)\),anK\);/);
  assert.doesNotMatch(k, /h\('details',\{[^}]*open/, "kapalı başlar");
  assert.match(fonk("hatalariIsle"), /if\(odakla\)for\(var dx=y\.i\.parentNode;dx;dx=dx\.parentNode\)if\(dx\.tagName==='DETAILS'&&!dx\.open\)dx\.open=true;/);
  assert.match(fonk("hatalariIsle"), /if\(m&&odakla\)\{var kc=R\.niyetListe&&R\.niyetListe\.children\[Number\(m\[1\]\)\];if\(kc&&kc\.hidden\)niyetSuzTemizle\(\)\}/, "süzgeçte gizli hatalı kart görünür olur");
  assert.match(JS, /if\(!o\.length&&!a\.length\)e\(y\+'\.ornekler','bos'\);/, "doğrulama 'en az biri' aynı");
});

test("C6 silme odağı: süzgeç açıkken görünen en yakın karta (sonraki, yoksa önceki)", () => {
  const s = fonk("niyetSil");
  assert.match(s, /for\(q=Math\.min\(i,sn\);q<=sn&&!k;q\+\+\)if\(ch\[q\]&&!ch\[q\]\.hidden\)k=ch\[q\];/);
  assert.match(s, /for\(q=Math\.min\(i,sn\)-1;q>=0&&!k;q--\)if\(ch\[q\]&&!ch\[q\]\.hidden\)k=ch\[q\];/);
});

test("İnceleme 1: ⋯ taşı öğeleri süzgeç değişince güncellenir; süzgeç açıkken niyetTasi gizli komşuyla yer değiştirmez", () => {
  const { tasiNeden } = new Function("T", `${fonk("tasiNeden")}; return {tasiNeden};`)(TRf);
  assert.equal(tasiNeden("yukari", 0, 3, false), ", süzgeç açıkken sıralanmaz");
  assert.equal(tasiNeden("asagi", 1, 3, false), ", süzgeç açıkken sıralanmaz");
  assert.equal(tasiNeden("yukari", 0, 3, true), ", zaten en üstte");
  assert.equal(tasiNeden("asagi", 3, 3, true), ", zaten en altta");
  assert.equal(tasiNeden("yukari", 2, 3, true), null);
  assert.equal(tasiNeden("asagi", 2, 3, true), null);
  // ogeNeden: neden açılıp kapanır, eski okunan metin kalmaz
  const mk = () => { const x = { attrs: {}, c: [], setAttribute(a, v) { this.attrs[a] = v; }, removeAttribute(a) { delete this.attrs[a]; },
    appendChild(e) { this.c.push(e); }, removeChild(e) { this.c.splice(this.c.indexOf(e), 1); }, querySelector() { return this.c.find((e) => e.sr) || null; } }; return x; };
  const { ogeNeden } = new Function("sr", `${fonk("ogeNeden")}; return {ogeNeden};`)((t) => ({ sr: 1, t }));
  const x = mk(); ogeNeden(x, ", süzgeç açıkken sıralanmaz");
  assert.equal(x.attrs["aria-disabled"], "true"); assert.equal(x.c.length, 1);
  ogeNeden(x, null); assert.equal(x.attrs["aria-disabled"], undefined); assert.equal(x.c.length, 0);
  ogeNeden(x, ", zaten en üstte"); ogeNeden(x, ", zaten en altta"); assert.equal(x.c.length, 1); assert.equal(x.c[0].t, ", zaten en altta");
  const u = fonk("niyetSuzUygula");
  assert.match(u, /\['yukari','asagi'\]\.forEach\(function\(yon\)\{var x=c\.querySelector\('\.cb-diger-panel \[data-islem="'\+yon\+'"\]'\);if\(x\)ogeNeden\(x,tasiNeden\(yon,i,son,sira\)\)\}\)/);
  // niyetTasi gerçek kod: süzgeç açıkken sıra değişmez, yeniden çizilir
  const kur = (sira) => {
    const S = { tas: { niyetler: [n("a", "A", "1"), n("b", "B", "2"), n("c", "C", "3")] } }; let ciz = 0, deg = 0;
    const { niyetTasi } = new Function("S", "R", "siralanir", "niyetListeCiz", "degisti", "canliDuyur", "f", "T",
      `${fonk("niyetTasi")}; return {niyetTasi};`)(S, { niyetListe: { children: [] } }, () => sira, () => ciz++, () => deg++, () => {}, fF, TRf);
    return { S, niyetTasi, ciz: () => ciz, deg: () => deg };
  };
  const kapali = kur(false); kapali.niyetTasi(1, 0);
  assert.deepEqual(kapali.S.tas.niyetler.map((x) => x.k), ["a", "b", "c"]); assert.equal(kapali.deg(), 0); assert.equal(kapali.ciz(), 1);
  const acik = kur(true); acik.niyetTasi(1, 0);
  assert.deepEqual(acik.S.tas.niyetler.map((x) => x.k), ["b", "a", "c"]); assert.equal(acik.deg(), 1);
});

test("İnceleme 2: süzgeç açıkken yeni cevap ya da paket eklenince süzgeç sıfırlanır (eklenen görünür)", () => {
  assert.match(fonk("suzgecSifirla"), /var z=niyetSuzDurum\(\);z\.tur='';z\.ara=''/);
  const e = fonk("niyetEkle");
  assert.ok(e.indexOf("suzgecSifirla();") > 0 && e.indexOf("suzgecSifirla();") < e.indexOf("niyetListeCiz();"), "çizimden önce");
  assert.match(fonk("paketEkle"), /if\(kart&&kart\.hidden\)\{suzgecSifirla\(\);niyetSuzUygula\(false\);kart=sec\(\)\}/);
});

test("İnceleme 3: araç çubuğu odak içindeyken gizlenirse odak ilk görünür cevaba; inceleme 8: Göster'de doldurulacak yoksa boş durum düğmesi", () => {
  const u = fonk("niyetSuzUygula");
  assert.match(u, /var aracOdak=R\.niyetArac&&!R\.niyetArac\.hidden&&R\.niyetArac\.contains\(d\.activeElement\);/);
  assert.match(u, /if\(aracOdak&&R\.niyetArac\.hidden\)\{var ilkAc=Array\.prototype\.filter\.call\(L\.querySelectorAll\('\.cb-niyet-ac'\),gorunur\)\[0\];/);
  assert.ok(u.indexOf("var aracOdak=") < u.indexOf("R.niyetArac.hidden=!("), "gizlemeden önce bakılır");
  assert.match(fonk("yerGoster"), /if\(!x\)x=\(R\.niyetBos&&!R\.niyetBos\.hidden&&R\.niyetBos\.querySelector\('button'\)\)\|\|R\.yeniNiyet;/);
});

test("İnceleme 4: paket toast'u kalıcıysa yenisi öncekini kapatır (kalıcı toast ≤3)", () => {
  const pe = fonk("paketEkle");
  assert.match(pe, /if\(paketToast\)\{try\{paketToast\.kapat\(\)\}catch\(e\)\{\}paketToast=null\}/);
  assert.match(pe, /if\(yeniY\)paketToast=pt;/);
  assert.match(JS, /\n  var paketToast=null;\n/);
});

test("İnceleme 5 + 7: son satırın alt köşesi yuvarlak (gövde kapalıyken); 'Doldur' rozeti zorlanmış renklerde çerçeveli", () => {
  assert.match(KURAL, /\.cb-niyet-liste>\.cb-niyet:last-child:not\(:has\(>\.cb-niyet-govde\)\)>\.cb-niyet-ust\{border-end-start-radius:var\(--ck-r-md\);border-end-end-radius:var\(--ck-r-md\)\}/);
  assert.doesNotMatch(KURAL, /\.cb-niyet-ust:last-child/);
  assert.match(medya("(forced-colors:active)"), /\.cb-doldur\{border:1px solid CanvasText\}/);
});

test("Değişmeyenler: paket mantığı, bot JSON alanları, fiyat/ödeme yok, satır içi stil ve HTML dizesi yok", () => {
  assert.equal(typeof PK.birlestir, "function"); assert.equal(typeof PK.doldur, "function");
  assert.match(JS, /var UST=\['ad','mod','aktif','dil','karsilama','geri_donus','devir_mesaji','bulunamazsa','menu','niyetler','ai','web','bildirim_eposta'\];/);
  const yeni = ["niyetSuzUygula", "yerIsaretYaz", "yerUyariKur", "niyetAracKur", "niyetKopya", "menuOge", "yerGoster"].map(fonk).join("\n");
  assert.doesNotMatch(yeni, /innerHTML|insertAdjacentHTML|\.style\.|setAttribute\('style'|fiyat|odeme|iyzico/i);
  assert.doesNotMatch(KURAL, /\.cb-niyet[^{]*\{[^}]*--accent/, "satırda amber yok");
});

test("?v: chatbot.css f44, chatbot.js f47, chatbot-paket.js p5 (C15); TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f50"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f60" defer'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7" defer'));
    assert.ok(h.indexOf("chatbot-paket.js?v=p7") < h.indexOf("chatbot.js?v=f60"), "paket önce yüklenir");
    assert.ok(!/chatbot\.css\?v=f4[0-3]"|chatbot\.js\?v=f4[0-6]"|chatbot-paket\.js\?v=p[0-4]"/.test(h));
  }
});
