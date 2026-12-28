// node --test src/smc-gecmis-igux7.test.mjs — İçerik geçmişi igux7: tarih grupları ve artımlı sayfalama (YOL igux7, madde 1–4).
// 1) Satırlar h3.gc-grup "Bugün" / "Dün" / "Önceki günler" (EN Today / Yesterday / Earlier) gruplarında, her grup kendi ul.rows'u (aria-labelledby
//    = grup başlığı); grup takvim günü farkıyla (goreTarih ile aynı hesap). Bugün/Dün'de satırda yalnız saat, Önceki günler'de goreTarih; tam
//    tarih <time title>. Satır başlığı h4 (h2 "Stüdyo taslakları" > h3 grup). İskelet grup şeridiyle başlar.
// 2) "Daha eski" artımlı: gecmisEkle yeni sayfayı ekler (önceki li'ler aynı nesne), son grup sürüyorsa ona; odak eklenen ilk satırın başlığına,
//    tek duyuru "{n} içerik daha yüklendi" (sayaç sessiz); son sayfada not sessiz yazılır.
// 3) Sayaç dahaVar iken "50+ taslak" (EN "50+ drafts"); COUNT yok.
// 4) AI satırı goreTarih (avTarih yok) — igux6'da yapıldı, burada korunur.
// + liste üstü dar ekranda sıkı (metin aynı), CSS, EN, kapsam, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };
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
const kural = (sec) => { const m = CSS.match(new RegExp(sec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}")); assert.ok(m, sec); return m[1]; };

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.dinle = {}; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; this.parentNode = null; this.isConnected = true; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tikla() { (this.dinle.click || []).forEach((f) => f({})); }
  ates(t) { (this.dinle[t] || []).forEach((f) => f({})); }
  focus() { E.odak = this; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
const sinif = (e, c) => new RegExp("(^| )" + c + "( |$)").test(e.className);
const bul = (k, c) => k.hepsi().find((e) => sinif(e, c)) || null;

/* takvim günü göreli tarihler (yerel saat): bugün 00:00:30 ve bugün şimdi, dün 12:00, 2 gün önce 12:00, 9 gün önce, gelecek (saat kayması) */
const b = new Date(), gun = (n, s = 12, d = 0) => new Date(b.getFullYear(), b.getMonth(), b.getDate() - n, s, d, 0).toISOString();
const LISTE = [
  { id: "20", p: "linkedin", tur: "li", konu: "Gelecek", tarih: new Date(Date.now() + 3 * 6e4).toISOString() },
  { id: "19", p: "linkedin", tur: "li", konu: "Bugün erken", tarih: gun(0, 0, 1) },
  { id: "18", p: "instagram", tur: "caption", konu: "Dün öğle", tarih: gun(1) },
  { id: "17", p: "blog", tur: "blog", konu: "Dün akşam", tarih: gun(1, 20, 5) },
  { id: "16", p: "video", tur: "video", konu: "İki gün önce", tarih: gun(2) },
  { id: "15", p: "linkedin", tur: "li", konu: "Dokuz gün önce", tarih: gun(9) },
].map((x) => ({ op: "", ton: "", metin: "Metin " + x.id, medya: null, ...x }));

function ciz({ dil = "tr", liste = LISTE, dahaVar = false, ornek = false } = {}) {
  const D = {}; for (const k of ["#kayitlar", "#f-suzgec", "#gecmis-bos", ".saklama", "#sonuc-say", "#bulunamadi", "#daha", "#daha-not", "#h-gecmis", "#h-taslak"]) D[k] = new E("div");
  D["#h-taslak"] = new E("h2");
  const kok = D["#kayitlar"];
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t), querySelector: () => kok.hepsi().find((e) => e.hasAttribute("data-birincil")) || null };
  const $ = (s, k) => { if (k) { const c = s.match(/^\.([\w-]+)$/); return k.hepsi().find((e) => (c ? sinif(e, c[1]) : false)) || null; } return D[s]; };
  const $$ = (s, k) => { const c = s.match(/^\.([\w-]+)$/); return k && c ? k.hepsi().filter((e) => sinif(e, c[1])) : []; };
  const kayit = { av: 0, sessiz: 0, bagla: 0, say: 0 };
  const window = { smcHak: { avpt: () => true }, ck: { toast() { return { kapat() {} }; } }, ckOdak: { aciklik: () => () => {} }, getSelection: () => null };
  const f = new Function("d", "$", "$$", "EN", "dil", "ORNEK", "MOCKHOST", "window", "liste", "dahaVar", "kayit",
    GC_ON + "var SVGNS='http://www.w3.org/2000/svg',q='',plat='hepsi',bitiyor=false,listeBit=false,gcBitOdak=false,secKip=false,secili={},secKayit=null,sonSay='',sunucuBos=false,gecmisPlan='pro',planGeldi=true,SAHIP_ID=null,PLAN_K='k',KIMLIK=/^[1-9]\\d{0,14}$/,SAKLA_GUN=3," + HESAP.match(/var (SAAT_EK_BIR=[^;]*);/)[1] + ",PAD=" + kesVar("var PAD=").replace(/;$/, "") +
    ",KUYRUK_PLAN=/^(pro|enterprise)$/,TON=" + kesVar("var TON=").replace(/;$/, "") + ";var STUDYO=" + kesVar("var STUDYO=").replace(/,SERIT_EN=6;?$/, "") + ";\n" +
    "var OP_AD=" + kesVar("var OP_AD=") + ",TIKON=" + kesVar("var TIKON=") + ";\n" +
    "function btn(c,tr,p,f){var b=el('button','btn '+c,t(tr,p),{type:'button'});if(f)b.addEventListener('click',function(){f(b)});return b}function avCiz(){kayit.av++;kayit.sonSay=sonSay}function sayacYaz(){kayit.say++;kayit.sonSay=sonSay}function avSessiz(){kayit.sessiz++}function seritCiz(){return el('div','gc-serit')}" +
    "function yol(k){return '/'+k}function silAc(){}function kopyala(){}function onizleAc(){}var sessionStorage={getItem:function(){return null},setItem:function(){}};\n" +
    F("el", "t", "LOC", "padAd", "padAnahtar", "studyoHref", "planlaTur", "planOnbellek", "planlaAcik", "platUyar", "gcUyar", "bitiyorYaz", "bitiyorOdak", "bugunSilinir", "silinmeBilgi", "saatEk", "suzulmus", "gecmisCiz", "suzgecGoster", "secAyikla", "secDurum", "secKapat", "secSay", "sayacMetin", "satirEkle", "satirKur", "gecmisEkle",
      "gunFark", "gunAnahtar", "grupNo", "saatYaz", "ikonYap", "aciklama", "benzerHref", "digerOge", "digerKur", "digerMenu", "digerBagla", "taslakAd", "taslakMeta", "satirIkon", "turAnahtar",
      "kapakSrc", "tarihNesne", "goreTarih", "kalanGun", "tonAd", "sayi") +
    "\ngecmisCiz();return {ekle:function(l){liste=liste.concat(l);return gecmisEkle(l)},ciz:gecmisCiz,dahaYok:function(){dahaVar=false},gunBoz:function(){gcGun='eski'},sayac:function(){return sonSay},grupNo:grupNo,gunFark:gunFark,saatYaz:saatYaz,goreTarih:goreTarih,sayacMetin:sayacMetin};");
  const api = f(d, $, $$, EN, dil, ornek, ornek, window, liste.slice(), dahaVar, kayit);
  const yapi = () => kok.children.map((c) => c.tagName + (c.tagName === "H3" ? ":" + c.textContent : ":" + c.children.length));
  const satirlar = () => kok.children.filter((c) => c.tagName === "UL").flatMap((u) => u.children);
  return { D, kok, api, kayit, yapi, satirlar };
}
const zaman = (li) => bul(li, "kayit-ust").children.find((e) => e.tagName === "TIME");

/* ---------- 1) tarih grupları ---------- */
for (const [dil, adlar] of [["tr", ["Bugün", "Dün", "Önceki günler"]], ["en", ["Today", "Yesterday", "Earlier"]]]) {
  test(`igux7 #1 ${dil}: satırlar h3.gc-grup ${adlar.join(" / ")} altında, her grup kendi ul.rows'u (aria-labelledby = başlık); gelecek tarih bugün sayılır`, () => {
    const r = ciz({ dil });
    assert.deepEqual(r.yapi(), ["H3:" + adlar[0], "UL:2", "H3:" + adlar[1], "UL:2", "H3:" + adlar[2], "UL:2"]);
    const ids = [];
    r.kok.children.forEach((c, i) => {
      if (c.tagName === "H3") { assert.equal(c.className, "gc-grup"); ids.push(c.getAttribute("id")); return; }
      assert.equal(c.className, "rows gc-rows"); assert.equal(c.getAttribute("aria-labelledby"), r.kok.children[i - 1].getAttribute("id"));
      assert.equal(c.getAttribute("data-grup"), String(ids.length - 1));
    });
    assert.equal(new Set(ids).size, 3, "grup kimlikleri tekil");
    assert.ok(ids.every((x) => /^gg-\d+$/.test(x)));
    /* satır başlığı h4 (h2 Stüdyo taslakları > h3 grup); satır sırası liste sırası */
    assert.deepEqual(r.satirlar().map((li) => bul(li, "kayit-ad").tagName), Array(6).fill("H4"));
    assert.deepEqual(r.satirlar().map((li) => bul(li, "kayit-ad").getAttribute("id")), LISTE.map((x) => "kt-" + x.id));
    assert.equal(r.D["#h-taslak"].hidden, false);
  });
}
test("igux7 #1: Bugün ve Dün'de satırda yalnız saat (gün başlıkta), Önceki günler'de goreTarih; tam tarih ve saat title'da, datetime ISO", () => {
  for (const dil of ["tr", "en"]) {
    const r = ciz({ dil }), l = r.satirlar();
    for (const [i, x] of LISTE.entries()) {
      const z = zaman(l[i]), g = r.api.goreTarih(x.tarih);
      assert.equal(z.getAttribute("title"), g.tam); assert.equal(z.getAttribute("datetime"), g.iso);
      /* inceleme 1: görünür metin yalnız saat; önünde ekran okuyucu için gizli gün ("Bugün " / "Dün "; Tab ile gezen grup başlığını duymaz) */
      if (i < 4) {
        const [gz, sa] = z.children, gunAd = (dil === "en" ? ["Today", "Yesterday"] : ["Bugün", "Dün"])[i < 2 ? 0 : 1];
        assert.equal(gz.className, "ck-gizli"); assert.equal(gz.textContent, gunAd + " ", x.konu);
        assert.equal(sa.className, ""); assert.equal(sa.textContent, r.api.saatYaz(x.tarih), x.konu); assert.match(sa.textContent, /^\d{2}[:.]\d{2}/);
        assert.equal(z.textContent, gunAd + " " + r.api.saatYaz(x.tarih));
      }
      else { assert.equal(z.textContent, g.metin, x.konu); assert.equal(z.children.length, 0); }
    }
    assert.equal(zaman(l[4]).textContent, dil === "en" ? "2 days ago" : "2 gün önce");
    assert.doesNotMatch(zaman(l[5]).textContent, /önce|ago/, "7+ gün kısa tarih (goreTarih)");
  }
  /* gn verilmezse taslakMeta grubu kendisi bulur (Genel bakış ya da başka çağıranlar için geri uyumlu) */
  assert.ok(kes(HESAP, "function taslakMeta(").includes("if(gn==null)gn=grupNo(x);"));
  assert.ok(kes(HESAP, "function taslakMeta(").includes("if(gn<2){z.appendChild(el('span','ck-gizli',t(GC_GRUP[gn])+' '));z.appendChild(el('span',null,saatYaz(x.tarih)))}"));
});
test("igux7 #1: gunFark goreTarih ile aynı takvim günü hesabı; gelecek 0, okunamayan tarih Önceki günler", () => {
  const r = ciz();
  assert.equal(r.api.gunFark(gun(0, 0, 1)), 0); assert.equal(r.api.gunFark(gun(0, 23, 59)), 0); assert.equal(r.api.gunFark(gun(1, 23, 59)), 1); assert.equal(r.api.gunFark(gun(3)), 3);
  assert.equal(r.api.gunFark(new Date(Date.now() + 864e5).toISOString()), 0);
  assert.equal(r.api.gunFark("bozuk"), 2); assert.equal(r.api.grupNo({ tarih: "bozuk" }), 2);
  assert.ok(kes(HESAP, "function gunFark(").includes("Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(x.getFullYear(),x.getMonth(),x.getDate()))/864e5)"));
  assert.ok(kes(HESAP, "function goreTarih(").includes("n=Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(x.getFullYear(),x.getMonth(),x.getDate()))/864e5)"), "goreTarih değişmedi, aynı hesap");
});
test("igux7 #1: yalnız bir grup varsa tek başlık; boş listede başlık yok; ÖRNEK (eski tarihler) Önceki günler", () => {
  let r = ciz({ liste: LISTE.slice(1, 2) });
  assert.deepEqual(r.yapi(), ["H3:Bugün", "UL:1"]);
  r = ciz({ liste: [] });
  assert.deepEqual(r.yapi(), []);
  r = ciz({ liste: [{ ...LISTE[1], id: "3", tarih: "2026-01-02" }], ornek: true });
  assert.deepEqual(r.yapi(), ["H3:Önceki günler", "UL:1"]);
});
for (const [dil, bas] of [["tr", "Stüdyo taslakları"], ["en", "Studio drafts"]]) {
  test(`igux7 #1 ${dil}: iskelet grup şeridiyle başlar (aria-hidden, nihai boy); h2 "${bas}" ve AI bölümünün yeri aynı`, () => {
    const H = SAYFA[dil];
    assert.ok(H.includes('role="status">' + (dil === "en" ? "Loading…" : "Yükleniyor…") + '</p><div class="kayit-iskelet-grup" aria-hidden="true"><span class="ck-iskelet"></span></div><div class="kayit-iskelet" aria-hidden="true">'));
    assert.equal((H.match(/kayit-iskelet-grup/g) || []).length, 1);
    assert.ok(H.indexOf('id="h-avp"') < H.indexOf('id="h-taslak"') && H.indexOf('id="av-projeler"') < H.indexOf('id="kayitlar"'), "AI bölümü listenin üstünde (Karar A bekliyor)");
    assert.ok(H.includes(`<h2 class="ck-gizli" id="h-taslak">${bas}</h2>`));
  });
}

/* ---------- 2) artımlı "Daha eski" ---------- */
test("igux7 #2: gecmisEkle önceki satırları yeniden kurmaz (aynı li), son grup sürüyorsa ona ekler; yeni grup gerekirse yeni h3 + ul; eklenenleri döndürür", () => {
  const r = ciz({ liste: LISTE.slice(0, 4), dahaVar: true });
  const once = r.satirlar(), oncekiUl = r.kok.children.filter((c) => c.tagName === "UL");
  assert.deepEqual(r.yapi(), ["H3:Bugün", "UL:2", "H3:Dün", "UL:2"]);
  /* aynı gruptan (Dün) devam + yeni grup (Önceki günler) */
  const y = r.api.ekle([{ ...LISTE[3], id: "14", konu: "Dün sabah", tarih: gun(1, 8) }, ...LISTE.slice(4)]);
  assert.equal(y.length, 3);
  assert.deepEqual(r.yapi(), ["H3:Bugün", "UL:2", "H3:Dün", "UL:3", "H3:Önceki günler", "UL:2"]);
  const sonra = r.satirlar();
  assert.ok(once.every((li, i) => sonra[i] === li), "önceki satırlar aynı nesne (yeniden kurulmadı)");
  assert.ok(oncekiUl.every((u) => r.kok.children.includes(u)), "önceki listeler yerinde");
  assert.deepEqual(y, sonra.slice(4), "dönen li'ler eklenenler (Dün’ün sonu + Önceki günler)");
  assert.equal(bul(y[0], "kayit-ad").getAttribute("id"), "kt-14");
  assert.equal(r.kayit.sessiz, 1, "sayaç sessiz güncellenir (tek duyuru çağıranın)");
  /* inceleme 7: sayaç sayacYaz ile; AI satırları (avCiz) yeniden kurulmaz */
  assert.equal(r.kayit.av, 1, "avCiz yalnız ilk çizimde"); assert.equal(r.kayit.say, 1, "sayaç sayacYaz → bulYaz");
});
test("igux7 #2: eklenen sayfa yalnız o anki süzgece uyanları ekler; E1 işareti yalnız ilk satırda kalır; liste çizili değilse tam çizim (null)", () => {
  const r = ciz({ liste: LISTE.slice(0, 2), dahaVar: true });
  const y = r.api.ekle(LISTE.slice(2));
  assert.equal(r.kok.hepsi().filter((e) => e.hasAttribute("data-birincil")).length, 1);
  assert.ok(y.every((li) => !li.hepsi().some((e) => e.hasAttribute("data-birincil"))));
  const bos = ciz({ liste: [], dahaVar: false });
  /* inceleme 4: çizili liste yoksa tam çizim, gelen sayfanın çizilen satırları yine döner (odak ve tek duyuru aynı kural) */
  const yb = bos.api.ekle(LISTE.slice(0, 1));
  assert.deepEqual(bos.yapi(), ["H3:Bugün", "UL:1"]);
  assert.equal(yb.length, 1); assert.equal(bul(yb[0], "kayit-ad").getAttribute("id"), "kt-20");
  const c = kes(HESAP, "function gecmisEkle(");
  assert.ok(c.includes("if(!kap||kap.hasAttribute('data-durum')||!$('.gc-rows',kap)||gcGun!==gunAnahtar()||bitiyor){gecmisCiz();return kap?$$('.kayit',kap).filter(function(li){return g.indexOf(li._x)>=0}):[]}"), "hata/boş durumda, gün değişince ya da (igux9 inceleme B4) 'bugün silinecek' süzgecinde (silinme sırası) tam çizim");
  assert.ok(c.includes("satirEkle(kap,g)") && c.includes("g=(gelen||[]).filter(gcUyar)"));
  assert.doesNotMatch(c, /textContent=''/, "kapsayıcı temizlenmez");
});
test("igux7 #2: Daha eski işleyicisi — gecmisEkle, odak ilk yeni satırın başlığına, tek duyuru '{n} içerik daha yüklendi'; son sayfada not sessiz", () => {
  const k = kes(HESAP, "function gecmisKur(");
  const i = k.indexOf("$('#daha-btn').addEventListener('click'"), h = k.slice(i, k.indexOf("\n  });", i));
  assert.ok(h.includes("var y=gecmisEkle(j._gelen);"));
  assert.ok(h.includes("if(!y.length){if(!dahaVar)son('Başka taslak yok.');return}"), "yeni satır yoksa eski davranış");
  assert.ok(h.includes("if(!dahaVar){b.hidden=true;$('#daha').hidden=false;$('#daha-not').textContent=t('Başka taslak yok.')}"), "son sayfada not yazılır, odak almaz");
  assert.ok(h.includes("odakVer([$('.kayit-bag',y[0])||$('.kayit-ad',y[0]),'#h-gecmis']);"));
  assert.ok(h.includes("mesgulDuyur(y.length===1?t('1 içerik daha yüklendi'):t('{n} içerik daha yüklendi',{n:y.length}))"));
  const basari = h.slice(h.indexOf("dahaUyariKaldir();"));
  assert.doesNotMatch(basari, /gecmisCiz\(\)/, "başarıda tam yeniden çizim yok");
  assert.ok(kes(HESAP, "function taslakGetir(").includes("dahaVar=!!j.next;j._gelen=gelen;return j;"), "eklenen sayfa yanıtla döner");
  /* duyuru tek: bitir() boşaltır, ardından tek mesgulDuyur; sayaç gecmisEkle’de avSessiz ile sessiz */
  assert.equal((h.match(/mesgulDuyur\(/g) || []).length, 1);
  assert.ok(kes(HESAP, "function gecmisEkle(").includes("avSessiz()"));
});
test("igux7 #2 EN: yeni duyuru ve grup dizeleri (tekil/çoğul)", () => {
  for (const [k, v] of [["Bugün", "Today"], ["Dün", "Yesterday"], ["Önceki günler", "Earlier"], ["1 içerik daha yüklendi", "1 more item loaded"], ["{n} içerik daha yüklendi", "{n} more items loaded"], ["{n}+ taslak", "{n}+ drafts"]]) assert.equal(EN[k], v, k);
});

test("igux7 inceleme 3: sayfa gece yarısını geçtiyse Daha eski tam çizer (gruplar yeni güne göre); dönen li'ler yalnız gelen sayfanınkiler", () => {
  const r = ciz({ liste: LISTE.slice(0, 2), dahaVar: true });
  const once = r.satirlar();
  r.api.gunBoz();
  const y = r.api.ekle(LISTE.slice(2));
  assert.deepEqual(r.yapi(), ["H3:Bugün", "UL:2", "H3:Dün", "UL:2", "H3:Önceki günler", "UL:2"]);
  assert.ok(once.every((li) => !r.satirlar().includes(li)), "tam çizim: satırlar yeniden kuruldu");
  assert.deepEqual(y.map((li) => bul(li, "kayit-ad").getAttribute("id")), LISTE.slice(2).map((x) => "kt-" + x.id));
  assert.equal(r.kayit.av, 2, "tam çizim yolu avCiz ile");
  /* tam çizim günü yeniden kaydeder: sonraki sayfa yine artımlı */
  const once2 = r.satirlar(), y2 = r.api.ekle([{ ...LISTE[5], id: "9" }]);
  assert.equal(y2.length, 1); assert.ok(once2.every((li, i) => r.satirlar()[i] === li));
  assert.ok(kes(HESAP, "function gecmisCiz(").includes("gcGun=gunAnahtar();satirEkle(kap,f);"));
});
test("igux7 inceleme 8: son sayfadan sonra yeniden çizim (silme/Geri al) 'Başka taslak yok.' notunu gizlemez; not boşsa son sayfada #daha gizli", () => {
  const r = ciz({ liste: LISTE.slice(0, 3), dahaVar: false });
  assert.equal(r.D["#daha"].hidden, true, "ilk sayfa son sayfa: düğme de not da yok");
  r.D["#daha-not"].textContent = "Başka taslak yok."; r.D["#daha"].hidden = false;
  r.api.ciz();
  assert.equal(r.D["#daha"].hidden, false, "not görünür kalır");
  assert.ok(kes(HESAP, "function gecmisCiz(").includes("(!ORNEK&&!dahaVar&&!$('#daha-not').textContent)"));
  assert.ok(kes(HESAP, "function gecmisKur(").includes("sonSay='';$('#daha-btn').hidden=false;$('#daha-not').textContent='';"), "yeni liste notu boşaltır");
});
test("igux7 inceleme 7: sayacYaz avCiz’in sayaç birleşimini çizili AI listesinden kurar (AI satırı yeniden kurulmaz)", () => {
  const c = kes(HESAP, "function sayacYaz(");
  assert.ok(c.includes("n=s&&!s.hidden?$$('#avp-liste > li').length:0"));
  assert.ok(c.includes("bulYaz([sonSay,n?(n===1?t('1 AI Video projesi'):t('{n} AI Video projesi',{n:n})):''].filter(Boolean).join(' · '))"));
  assert.ok(kes(HESAP, "function avCiz(").includes("sy=[sonSay,ek].filter(Boolean).join(' · ')"), "avCiz ile aynı birleşim");
  assert.doesNotMatch(kes(HESAP, "function gecmisEkle("), /avCiz\(\)/);
});

/* ---------- 3) sayaç ---------- */
test("igux7 #3: dahaVar iken sayaç '50+ taslak' (EN '50+ drafts'); son sayfada kesin sayı; ÖRNEK ve tekil kalıplar aynı", () => {
  const elli = Array.from({ length: 50 }, (_, i) => ({ ...LISTE[1], id: String(100 - i) }));
  assert.equal(ciz({ liste: elli, dahaVar: true }).kayit.sonSay, "50+ taslak");
  assert.equal(ciz({ liste: elli, dahaVar: true, dil: "en" }).kayit.sonSay, "50+ drafts");
  assert.equal(ciz({ liste: elli, dahaVar: false }).kayit.sonSay, "50 taslak");
  assert.equal(ciz({ liste: elli.slice(0, 1), dahaVar: false }).kayit.sonSay, "1 taslak");
  /* Daha eski sonrası: son sayfa → kesin sayı */
  const r = ciz({ liste: elli, dahaVar: true });
  r.api.dahaYok(); r.api.ekle(Array.from({ length: 12 }, (_, i) => ({ ...LISTE[4], id: String(40 - i) })));
  assert.equal(r.kayit.sonSay, "62 taslak");
  assert.doesNotMatch(kes(HESAP, "function sayacMetin("), /COUNT|fetch|istek\(/, "toplam sorgusu yok");
  assert.ok(kes(HESAP, "function sayacMetin(").includes("(!ORNEK&&dahaVar&&n&&!bitiyor)?t('{n}+ taslak',{n:n})"), "igux9 inceleme B10: süzgeçte '+' yok (belirsizliği uyarıdaki not söyler)");
});

/* ---------- 4) tek tarih dili ---------- */
test("igux7 #4: AI satırı goreTarih ile (avTarih yok); sayfada mutlak yıllı tarih yardımcısı geçmiş satırlarında kullanılmıyor", () => {
  assert.ok(!/function avTarih\(/.test(HESAP));
  const av = kes(HESAP, "function avCiz(");
  assert.ok(av.includes("goreTarih(x.tarih)") && av.includes("el('time',null,g.metin,{datetime:g.iso,title:g.tam})"));
  for (const fn of ["gecmisCiz", "satirKur", "taslakMeta", "avCiz"]) assert.doesNotMatch(kes(HESAP, "function " + fn + "("), /\btarih\(x\.tarih\)/, fn);
});

/* ---------- CSS ---------- */
test("igux7 CSS: grup şeridi 12 px yarı kalın --ink2, gömük zemin, çizgili; ilk başlık kart köşesini izler; dar ekranda satırla aynı iç boşluk; meşgulde soluk", () => {
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-grup'), "margin:0;padding:var(--s1) var(--s4);border-bottom:1px solid var(--line);background:var(--sunken);color:var(--ink2);font:var(--t-12-k);letter-spacing:0");
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-rows+.gc-grup'), "border-top:1px solid var(--line)");
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .kayitlar>.gc-grup:first-child,\nbody[data-sayfa="gecmis"] .st-icerik .kayitlar>.kayit-iskelet-grup:first-of-type{border-start-start-radius:calc(var(--ck-r-lg) - 1px);border-start-end-radius:calc(var(--ck-r-lg) - 1px)}'));
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .kayit-iskelet-grup'), "display:flex;align-items:center;min-height:calc(var(--ck-lh-12) + 2 * var(--s1));padding:var(--s1) var(--s4);border-bottom:1px solid var(--line);background:var(--sunken)");
  assert.ok(CSS.includes('  body[data-sayfa="gecmis"] .st-icerik :is(.gc-grup,.kayit-iskelet-grup){padding-inline:var(--s3)}'));
  assert.ok(CSS.includes('.kayitlar[aria-busy="true"]>:is(.gc-rows,.gc-uyari,.gc-grup){opacity:.6;'));
  /* ara grupların satırları köşesiz: yalnız kartın son listesinin son satırı alt köşeye uyar */
  assert.ok(!CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.rw:first-child{'));
  assert.ok(!CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.rw:last-child{'));
  /* inceleme 5: ilk çocuk her zaman h3.gc-grup — .kayitlar>.gc-rows:first-child ölü seçicisi yok */
  assert.ok(!CSS.includes(".kayitlar>.gc-rows:first-child"));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .avp-liste>.rw:first-child{border-start-start-radius:calc(var(--ck-r-lg) - 1px);border-start-end-radius:calc(var(--ck-r-lg) - 1px)}'));
  const blok = CSS.slice(CSS.indexOf("/* igux7 (bul 1.3; YOL §2-E)"), CSS.indexOf("@media (max-width:768px){\n  body[data-sayfa=\"gecmis\"] .st-icerik .ekran-bas"));
  assert.doesNotMatch(blok.replace(/1px solid|- 1px\)/g, ""), /#[0-9a-f]{3,6}\b|rgb|\d+px|z-index|!important/i, "yalnız belirteç");
});
test("igux7: liste üstü dar ekranda sıkı — yalnız boşluk değerleri; metin, sıra ve saklama cümleleri aynı", () => {
  /* inceleme 6: igux3’ün ≤600 bloğunda (tek @media), girintili */
  const i = CSS.indexOf("@media (max-width:600px){\n  /* igux3 inceleme 4"); /* igux8: bloğun ilk satırı (.segment 3 sütun) kalktı */
  assert.ok(i >= 0);
  const m = CSS.slice(i, CSS.indexOf("\n}", i));
  assert.ok(m.endsWith([
    '  body[data-sayfa="gecmis"] .st-icerik .ekran-bas{margin-bottom:var(--s3)}',
    '  body[data-sayfa="gecmis"] .st-icerik .sonuc-satir{margin-bottom:var(--s2)}',
    '  body[data-sayfa="gecmis"] .st-icerik .avp-not{padding:var(--s2b) var(--s3)}',
    '  body[data-sayfa="gecmis"] .st-icerik .av-projeler{margin-bottom:var(--s4)}'].join("\n")));
  assert.equal((CSS.match(/@media \(max-width:600px\)\{\nbody\[data-sayfa="gecmis"\]/g) || []).length, 0, "ikinci girintisiz blok yok");
  assert.ok(SAYFA.tr.includes('<p class="giris-p">Hesabınla ürettiğin taslaklar. Ara, kopyala, gerekmeyeni sil.</p>'));
  assert.ok(SAYFA.tr.includes('<span class="saklama" id="gc-saklama">Stüdyo taslakları 3 gün saklanır.</span>'));
  assert.ok(SAYFA.tr.includes("AI Video projelerin yalnız bu tarayıcıda durur (en çok 10). Çıkış yaptığında ya da oturumun sona erdiğinde (en geç 30 gün) silinir."));
});

/* ---------- kapsam, ?v ---------- */
test("igux7: yeni fonksiyonlarda Viral bayrağı, kilitliMi, fiyat/ödeme, satır içi stil ya da HTML dizesi yok; saklama/hak dizeleri aynen", () => {
  const js = F("gecmisCiz", "sayacMetin", "gunFark", "gunAnahtar", "grupNo", "satirEkle", "satirKur", "gecmisEkle", "sayacYaz", "taslakMeta", "saatYaz");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|ödeme|iyzico|innerHTML|insertAdjacentHTML|\.style\b|hak-cip/i);
  for (const [k, v] of [["Stüdyo taslakları 3 gün saklanır, sonra silinir.", "Studio drafts are kept for 3 days, then deleted."], ["Bugün {s} silinir", "Expires today at {s}"], ["Silinmesine {n} gün", "Expires in {n} days"], ["Başka taslak yok.", "No more drafts."]]) assert.equal(EN[k], v, k);
});
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux7 ?v ${d}: smc-hesap.js f80, smc-hesap.css f59 (gbux12); eski sürüm yok`, () => {
    assert.ok(H.includes('<script src="/assets/smc-hesap.js?v=f101" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f72">'));
    assert.doesNotMatch(H, /smc-hesap\.js\?v=(f6\d|f7[01])"|smc-hesap\.css\?v=(f4\d|f5[012])"/);
  });
}
