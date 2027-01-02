// vpux44 (Berkay 26.12: "Viral Pro kalitesi başka AI kullanmasına gerek kalmasın"; vpux41/PLAN.md §4 sonraki PR, teshis-kalite Ö4 + Ö5) —
// kalite turunda sahne yeniden yazımı, Opus eleştirisinden ÖNCE:
//   (a) ucuz kapı: tarayıcının ölçümünde (/pro/imza kurallar) çalışma anı hatası (calisma, derleme, yasak, zaman, boyut) ya da kp1 ölçüm ihlali
//       (sığmayan metin, bilinmeyen ikon, büyük kırpılan alan, boş kare) olan sahne Sonnet sahne yazarına bir kez baştan yazdırılır;
//   (b) eleştirmenin bir önceki turdaki "yeniden" listesi (avpe7; yamayla düzeltilemeyecek sahne): yeniden yazan eleştirmen değil, sahne yazarıdır.
// Yalnız yeni istemci (/pro/imza gövdesinde onar: 1 ya da 2) açar; yoksa /pro/imza bayt bayt eskisi. Kapı turda BİR kez çalışır (aivideo_pro_adim
// (is_id, tur, 'kapi') sahiplik satırı): yeniden yazılan sahne varsa imza yerine { yeniden_ciz, sahneler } döner, tarayıcı aynı turu yeni kodla
// yeniden çizer ve imzayı onar: 2 ile ister (= "kapının sonucunu çizdim"). Böylece Opus turu (≈ 0,12–0,23 $) ucuz hatalara harcanmaz ve PNG ile
// kod aynı sürüm. İnceleme 3: kapı sürerken gelen ikinci istek (kopan akış, öteki sekme) 409 suruyor alır, eski çizime imza verilmez; kapı bittikten
// sonra onar: 1 ile gelen istek (kapının sonucunu görmemiş çizim) LLM'siz { yeniden_ciz } alır; onar: 2 ya da bayat (sahibi ölmüş) kapı → imza.
// Sınırlar: turda en çok KAPI_MAX sahne; her yeniden yazım sahnenin DENEME SAYACINI kullanır (aivideo_pro_sahne.deneme, SAHNE_DENEME_MAX = 1 yazım +
// 2 yeniden yazım; yeni hak açılmaz) ve llmAdim'in anahtarıyla (is_id, 0, "sahne:<id>:<deneme>") idempotenttir. Harcama mevcut yoldan: iş başı
// video tavanı + günlük Pro havuzu rezervi (llmAdim); ölçüm llm_usage'da ayrı özellik: avpro_kapi (a) ve avpro_yeniden (b), ikisi de 'avpro\_%' havuzunda.
// Yeniden yazım denetimden (sahneOnar) geçmezse ya da toplam kod 40 KB'ı aşarsa eski kod kalır (deneme yine harcanır), tur Opus'a eskisiyle gider.
// Kuyruk tüketicisi yoluna (aivideo-pro-arka.js, sayfaIsle) dokunmaz: kapı tarayıcı varken /pro/imza'da çalışır (yeniden çizim tarayıcıda).
// CPU: kurallar ≤ 8 KB (KURAL_MAX) tek geçiş, sahne ≤ 24; ağır iş LLM'de (G/Ç). D1: okuma 3 + sahiplik 2 + sahne başına llmAdim (~8) + 1 yazım.
// vpux45 (canlı ilk koşu 27.12, gün akışı, eleştiri 6 → 6 → 7 → 7; eleştirmen "yeniden"i hiç kullanmadı, an_1'deki hap çakışması 3 tur yamayla
// düzelmedi, son tur "konumlar kodla birebir eşleşmediği için güvenli bir yama yazamadım" dedi):
//   (c) otomatik yeniden (otoYeniden): (1) sahne id'si art arda iki turun eleştiri notunda geçiyor, araya giren yama o sahneye uygulanmıştı ve
//       puan artmadı ("tekrar"; son turun kapısında baştan yazılan sahne hariç) ya da (2) sahne son notta geçiyor ama ona yama uygulanmadı ve o
//       turda hiç yama uygulanmadı ya da not "yama yazamadım" diyor ("yamasiz"; ifade bir sahneyi anıyorsa yalnız o sahne). Eleştirmen isteğiyle
//       aynı yol (sahne yazarı, notSuz notu, avpro_yeniden, deneme sayacı içinde); öncelik eleştirmenin açık isteğinden sonra, turda en çok KAPI_MAX.
//   (d) kp1?v=4 ölçüm ihlalleri de kapı adayıdır: kd (düşük kontrast), uc (saat ile zaman çizgisi üst üste), ck (kapanışta CTA uyarı notundan küçük).

import { nesne, sahneModel, PRO_KILIT_MS } from "./aivideo-pro.js";
import { llmAdim, projeOku } from "./aivideo-pro-is.js";
import { proSahneVeri, sahneIstem, sahneOnar, SAHNE_KOD_SEMA, SAHNE_MAX_TOKENS, SAHNE_DENEME_MAX } from "./aivideo-pro-sahne.js";
import { isKabukNo, isKabukYeni } from "./aivideo-pro-kutuphane-doc.js";
import { elestiriTemizle } from "./aivideo-pro-elestir.js";
import { utf8, TOPLAM_MAX } from "./aivideo-pro-yama.js";

export const KAPI_MAX = 2;
export const KAPI_OZELLIK = "avpro_kapi", YENIDEN_OZELLIK = "avpro_yeniden";
export const KAPI_ADIM = "kapi";
// Çalışma anı sınıfı: kp1 host yedek nedenleri (aivideo-sahne-host.js HATA + 'zaman') ve istemci reddinden yalnız 'boyut' (kodu küçülterek düzelir)
export const KAPI_CALISMA = Object.freeze(["calisma", "derleme", "yasak", "zaman", "boyut"]);
// kp1 ölçüm eşikleri (kare başı en kötü değer). kp1 istenen kare boyutunda ölçer (y.w = w): temas sayfası kareleri 360×640 (istemci
// aivideo-pro.js SAYFA.kw/kh). İnceleme 2: kırpılan alan bu karenin %5'i (1080×1920'nin %5'i 360×640 karenin ≈ %45'i olurdu)
export const KARE_W = 360, KARE_H = 640;
export const KIRPIK_ESIK = Math.round(KARE_W * KARE_H * 0.05);
const ID_RE = /^[a-z][a-z0-9_]{0,23}$/, IKON_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/i;
const sayi = v => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.min(v, 1e9) : 0);

// Sonnet'e giden neden cümleleri (sabit; kullanıcı metni girmez). ikon adları istemcinin ölçümünden: biçim süzgecinden geçer.
const NEDEN = Object.freeze({
  calisma: "kod çizerken çalışma hatası verdi (tanımsız değişken ya da istisna), sahne kütüphane yedeğiyle çizildi",
  derleme: "kod tarayıcıda derlenemedi",
  yasak: "kod tarayıcının güvenlik kuralına takıldı",
  zaman: "kare zamanında çizilemedi (kod çok ağır ya da döngü uzun)",
  boyut: "kod boyut sınırını aştı; daha kısa yaz",
  metin_sigmadi: "bir metin alanına sığmadı ve gizlendi (metni kısaltma, kutuyu büyüt ya da yazı boyunu y.w'ye göreli küçült)",
  ikon_yok: "bilinmeyen ikon adı kullanıldı, yerine leke çizildi",
  kirpik: "öğelerin büyük kısmı güvenli alanın dışına taştı ve kırpıldı",
  bos: "kare boş çizildi (görünür öğe yok)",
  // vpux45 (kp1?v=4 ölçümü)
  kontrast: "bir metin zeminiyle düşük kontrastta (küçük yazıda 4,5:1, büyük yazıda 3:1 altı); giriş/çıkış animasyonu dışında yazıyı globalAlpha ile soldurma, küçük yazıda fg kullan ya da yazının arkasına düz bir zemin koy",
  cakisma: "saat hapı zaman çizgisinin üstüne biniyor; hapı ayrıca çizme, y.pro.zamanCizgisi'ne saat seçeneğiyle ver (kendi yuvasına çizer)",
  cta_kucuk: "kapanışta CTA yazısı uyarı notundan büyük değil; CTA en büyük ve en kalın yazı olmalı, not ondan açıkça küçük ve altta",
});
// vpux45: eleştiri notu taşıyan nedenler (sahne yazarına notun o sahneyle ilgili kısmı gider) ve otomatik yeniden cümleleri
const NOTLU = Object.freeze(["elestiri", "tekrar", "yamasiz"]);
const NOT_GIRIS = Object.freeze({
  elestiri: "kalite eleştirmeni bu sahneyi yamayla düzeltilemez bulup baştan yazılmasını istedi",
  tekrar: "bu sahne iki eleştiri turunda üst üste notta geçti, araya giren yama sorunu gidermedi ve puan artmadı; sahne baştan yazılıyor",
  yamasiz: "bu sahneye uygulanabilir bir yama çıkmadı; sahne baştan yazılıyor",
});

// kurallar (istemcinin kuralOlc'u; güvenilmez) → Map(id → { neden: [kod], ikon: [ad] }). Yalnız bilinen alanlar, biçim süzgeçli.
export function kuralSahne(kurallar) {
  const m = new Map();
  if (!nesne(kurallar)) return m;
  const ekle = (id, kod, ikon) => {
    if (typeof id !== "string" || !ID_RE.test(id)) return;
    const x = m.get(id) || { neden: [], ikon: [] };
    if (kod && !x.neden.includes(kod)) x.neden.push(kod);
    for (const a of ikon || []) if (typeof a === "string" && IKON_RE.test(a) && x.ikon.length < 4 && !x.ikon.includes(a)) x.ikon.push(a);
    m.set(id, x);
  };
  for (const r of Array.isArray(kurallar.red) ? kurallar.red.slice(0, 24) : []) if (nesne(r) && r.hata === "boyut") ekle(r.sahne, "boyut");
  for (const s of Array.isArray(kurallar.sahne) ? kurallar.sahne.slice(0, 24) : []) {
    if (!nesne(s)) continue;
    if (typeof s.n === "string" && KAPI_CALISMA.includes(s.n)) ekle(s.s, s.n);
    if (sayi(s.ms) > 0) ekle(s.s, "metin_sigmadi");
    if (sayi(s.iy) > 0) ekle(s.s, "ikon_yok", Array.isArray(s.ad) ? s.ad.slice(0, 8) : []);
    if (sayi(s.ka) >= KIRPIK_ESIK) ekle(s.s, "kirpik");
    if (s.bos === 1) ekle(s.s, "bos");
    if (sayi(s.kd) > 0) ekle(s.s, "kontrast");
    if (sayi(s.uc) > 0) ekle(s.s, "cakisma");
    if (sayi(s.ck) > 0) ekle(s.s, "cta_kucuk");
  }
  return m;
}
const calismaMi = neden => neden.some(k => KAPI_CALISMA.includes(k));

// Saf seçim. sahneler: [{ id, kod, deneme, yedek }] (projenin sırası); kurallar: istemcinin ölçümü; yeniden: önceki turun eleştirmen listesi.
// → [{ id, kaynak: "kapi" | "yeniden" | "oto", neden: [kod], ikon: [ad] }] (≤ KAPI_MAX). Öncelik: çalışma anı hatası > eleştirmen isteği >
// otomatik yeniden (vpux45) > ölçüm ihlali. "oto" da sahne yazarıdır, maliyeti avpro_yeniden özelliğinde.
// Sahne projede olmalı, deneme hakkı kalmalı (deneme < SAHNE_DENEME_MAX). Ölçüm adayı yalnız kodlu sahne. İnceleme 6: kütüphane yedeği (yedek = 1)
// bugün yalnız deneme SAHNE_DENEME_MAX'a varınca yazılır (aivideo-pro-is.js), bu yüzden kapı yedekteki sahneye ulaşmaz; eleştirmen istemi bu sahneleri
// yeniden="0" ile işaretler (elestiriIstem). Yedeğe ayrı hak tanımak maliyet kararıdır (Berkay). Eleştirmen isteği çalışma hatasıyla aynı sahnedeyse
// (kapı adayı) eleştirmenin notu da gider ("elestiri" nedeni).
// vpux45: oto = otoYeniden'in [{ id, neden: "tekrar" | "yamasiz" }] listesi (sırası öncelik); eleştirmenin açık isteğinden sonra, ölçüm ihlalinden önce.
export function kapiAday({ sahneler, kurallar, yeniden = [], oto = [] }) {
  const L = (Array.isArray(sahneler) ? sahneler : []).filter(s => s && typeof s.id === "string" && (Number(s.deneme) || 0) < SAHNE_DENEME_MAX);
  const olc = kuralSahne(kurallar), yen = new Set(Array.isArray(yeniden) ? yeniden : []);
  const ot = new Map((Array.isArray(oto) ? oto : []).filter(x => x && typeof x.id === "string" && NOTLU.includes(x.neden) && !yen.has(x.id)).map(x => [x.id, x.neden]));
  const kodlu = s => typeof s.kod === "string" && s.kod.length > 0;
  const aday = (s, kaynak) => ({ id: s.id, kaynak,
    neden: [...(yen.has(s.id) ? ["elestiri"] : ot.has(s.id) ? [ot.get(s.id)] : []), ...(olc.get(s.id)?.neden || [])], ikon: olc.get(s.id)?.ikon || [] });
  const sira = [
    ...L.filter(s => kodlu(s) && olc.has(s.id) && calismaMi(olc.get(s.id).neden)).map(s => aday(s, "kapi")),
    ...L.filter(s => yen.has(s.id)).map(s => aday(s, "yeniden")),
    ...[...ot.keys()].map(id => L.find(s => s.id === id)).filter(Boolean).map(s => aday(s, "oto")),
    ...L.filter(s => kodlu(s) && olc.has(s.id) && olc.get(s.id).neden.length).map(s => aday(s, "kapi")),
  ];
  const o = [];
  for (const a of sira) { if (o.length >= KAPI_MAX) break; if (!o.some(x => x.id === a.id)) o.push(a); }
  return o;
}

// İnceleme 9: eleştirmenin notu bütün sahneleri kapsar (≤ 400 karakter); sahne yazarına yalnız o sahnenin id'sinin geçtiği cümleler gider
// (cümle sonu . ! ? ya da satır; noktalı virgül cümleyi bölmez: "X boş; şunu yap" bir arada kalır). Hiçbiri id'yi anmıyorsa not bütün gider;
// istem her durumda "yalnız <id> ile ilgili kısmını uygula" der.
export function notSuz(notlar, id) {
  const t = String(notlar || "");
  if (!t || typeof id !== "string") return t;
  const re = new RegExp(`(^|[^a-z0-9_])${id}([^a-z0-9_]|$)`, "i");
  const c = t.split(/(?<=[.!?])\s+|\n+/).map(x => x.trim()).filter(Boolean);
  const s = c.filter(x => re.test(x));
  return s.length ? s.join(" ") : t;
}
// aday → sahne yazarına giden neden metni (sabit cümleler + süzülmüş ikon adları + eleştirmenin notu; not modelin yazdığı ≤ 400 karakter)
export function kapiNeden(a, notlar = "") {
  const p = a.neden.filter(k => !NOTLU.includes(k)).map(k => k === "ikon_yok" && a.ikon.length ? `${NEDEN[k]} (${a.ikon.join(", ")})` : NEDEN[k]).filter(Boolean);
  const n = notSuz(notlar, a.id), k0 = NOTLU.find(k => a.neden.includes(k));
  const e = k0 ? [`${NOT_GIRIS[k0]}${n ? `; eleştirmenin notu${typeof a.id === "string" ? ` (yalnız ${a.id} ile ilgili kısmını uygula)` : ""}: "${n.replace(/[<>"]/g, " ").slice(0, 400)}"` : ""}`] : [];
  return [...e, ...p].join("; ");
}

// vpux45: otomatik yeniden. idler: projenin sahne id'leri (sırası); e1: son turun eleştirisi (elestiriTemizle), y1: son turun 'yama' kaydı
// ({ uygulanan: [i] } — i, e1.yamalar dizinindeki yama), e0: bir önceki turun eleştirisi (yoksa null), y0: bir önceki turun 'yama' kaydı
// (i, e0.yamalar dizininde), yenilenen: son turun kapısında baştan yazılan sahneler (kapı kaydında ok: true). → [{ id, neden }] (sıra: önce
// "tekrar", sonra "yamasiz"; her grupta son notta ilk anılma sırası). Saf işlev; sahnenin deneme hakkı ve kodu kapiAday'de denetlenir.
// "tekrar" (inceleme 3): sahne iki notta da geçiyor, puan artmadı VE araya giren yama o sahneye uygulanmıştı (yamayla düzelmedi); son turun
// kapısında baştan yazılan sahne sayılmaz (e0 eski kodu anlatıyordu). Yalnız adının iki kez geçmesi yetmez (övgü de olabilir).
// "yamasiz": sahne son notta geçiyor, o turda ona yama uygulanmadı ve ya o turda hiç yama uygulanmadı ya da eleştirmen yama yazamadığını
// söyledi (YAMASIZ_RE). İnceleme 4: ifade bir sahne id'si anan cümledeyse yalnız o cümlenin sahneleri; id'siz genel cümleyse ("Konumlar
// kodla birebir eşleşmediği için güvenli bir yama yazamadım", canlı 4. tur) yaması olmayan bütün anılan sahneler.
// YAMASIZ_RE: "güvenli bir yama yazamadım", "yama yazılamadı", "yamalayamadım", "yamayla düzelmedi" (TR) ya da "couldn't write a safe patch" (EN).
export const YAMASIZ_RE = /yama\s*yaz(?:a|ı)ma|yama\s+yaz[ıi]lamad|yamala(?:ya|na)ma|yamayla\s+(?:da\s+)?düzel(?:m[eiı]|eme)|(?:could\s*n[o']?t|cannot|can't|unable\s+to)\s+(?:write\s+)?(?:a\s+)?(?:safe\s+)?patch/iu;
const idRe = id => new RegExp(`(^|[^a-z0-9_])${id}([^a-z0-9_]|$)`, "i");
const anilma = (notlar, id) => {
  const m = idRe(id).exec(String(notlar || ""));
  return m ? m.index + m[1].length : -1;
};
const yamaliSet = (e, y) => {
  const yamalar = nesne(e) && Array.isArray(e.yamalar) ? e.yamalar : [];
  const uyg = nesne(y) && Array.isArray(y.uygulanan) ? y.uygulanan : [];
  return { n: uyg.length, s: new Set(uyg.map(i => yamalar[i]?.sahne).filter(x => typeof x === "string")) };
};
export function otoYeniden({ idler, e1, y1, e0 = null, y0 = null, yenilenen = [] }) {
  if (!nesne(e1) || typeof e1.notlar !== "string" || !e1.notlar) return [];
  const ids = (Array.isArray(idler) ? idler : []).filter(id => typeof id === "string" && ID_RE.test(id));
  const yeni = new Set(Array.isArray(yenilenen) ? yenilenen : []);
  const Y1 = yamaliSet(e1, y1), Y0 = yamaliSet(e0, y0);
  const puanArtmadi = nesne(e0) && typeof e0.notlar === "string" && Number(e1.puan) <= Number(e0.puan);
  const anilan = ids.map(id => [id, anilma(e1.notlar, id)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]).map(([id]) => id);
  const tekrar = puanArtmadi ? anilan.filter(id => !yeni.has(id) && Y0.s.has(id) && anilma(e0.notlar, id) >= 0) : [];
  // YAMASIZ_RE geçen cümleler: id anıyorsa o id'ler, anmıyorsa genel
  let genel = Y1.n === 0;
  const ozel = new Set();
  for (const c of e1.notlar.split(/(?<=[.!?])\s+|\n+/)) {
    if (!YAMASIZ_RE.test(c)) continue;
    const bu = anilan.filter(id => idRe(id).test(c));
    if (bu.length) bu.forEach(id => ozel.add(id)); else genel = true;
  }
  const yamasiz = anilan.filter(id => !Y1.s.has(id) && !tekrar.includes(id) && (genel || ozel.has(id)));
  return [...tekrar.map(id => ({ id, neden: "tekrar" })), ...yamasiz.map(id => ({ id, neden: "yamasiz" }))];
}

const adimOku = async (c, isId, tur, adim) => {
  const r = await c.db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = ?").bind(isId, tur, adim).first();
  try { return JSON.parse(r?.sonuc ?? "null"); } catch { return null; }
};
// Önceki turun eleştirmen "yeniden" listesi; o tur en iyi tura geri döndüyse (yama.geri > 0) kodlar başka sürüm: liste geçersiz.
// vpux45: idler verilirse otomatik yeniden adayları da (oto; bir önceki turun eleştirisi ve yamasıyla karşılaştırma, son turun kapı kaydı).
// Tek sorgu (iki tur; elestiri, yama, kapi).
export async function oncekiYeniden(c, isId, tur, idler = null) {
  if (tur <= 1) return { yeniden: [], notlar: "", oto: [] };
  const { results = [] } = await c.db.prepare(`SELECT tur_no, adim, sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no IN (?, ?) AND adim IN ('elestiri', 'yama', '${KAPI_ADIM}')`)
    .bind(isId, tur - 1, tur - 2).all();
  const oku = (t, ad) => { const r = results.find(x => Number(x.tur_no) === t && x.adim === ad); try { return JSON.parse(r?.sonuc ?? "null"); } catch { return null; } };
  const e = oku(tur - 1, "elestiri"), y = oku(tur - 1, "yama");
  if (!nesne(e) || (nesne(y) && Number(y.geri) > 0)) return { yeniden: [], notlar: "", oto: [] };
  const t = elestiriTemizle(e), e0 = tur >= 3 ? oku(tur - 2, "elestiri") : null, y0 = tur >= 3 ? oku(tur - 2, "yama") : null;
  // son turun kapısında baştan yazılan sahneler (e0 onların eski kodunu anlatıyordu: "tekrar" sayılmaz)
  const k1 = oku(tur - 1, KAPI_ADIM);
  const yenilenen = (Array.isArray(k1) ? k1 : []).filter(x => nesne(x) && x.ok === true && typeof x.id === "string").map(x => x.id);
  const oto = Array.isArray(idler) ? otoYeniden({ idler, e1: t, y1: y, e0: nesne(e0) ? elestiriTemizle(e0) : null, y0, yenilenen }) : [];
  return { yeniden: t.yeniden, notlar: t.notlar, oto };
}

// Tek sahnenin yeniden yazımı (kalite turunda, iş 'tur'). → { id, ok, kod?, hata?, son? } — son: işi bitiren hata (tavan, arıza) [kod, durum, ek]
async function yenidenYaz(c, a, pro, is, proje, satir, aday, notlar, ilerle) {
  const id = satir.id, deneme = Number(satir.deneme) || 0, isId = is.is_id;
  const kabukY = isKabukYeni(is), v = proSahneVeri(proje, id, isKabukNo(is));
  if (!v) return { id, ok: false, hata: "sahne_yok" };
  const { model, effort } = sahneModel(pro);
  const istem = sahneIstem(proje, id, v.veri, "", { neden: kapiNeden(aday, notlar), kod: satir.kod || "" }, kabukY, is.girdi);
  const adim = `sahne:${id}:${deneme}`;
  const r = await llmAdim(c, a, pro, is, 0, adim, { istem, schema: SAHNE_KOD_SEMA, maxTokens: SAHNE_MAX_TOKENS, model, effort,
    ozellik: aday.kaynak === "yeniden" || aday.kaynak === "oto" ? YENIDEN_OZELLIK : KAPI_OZELLIK, durum: "tur", ilerle, redAriza: false });
  let obj;
  if (r.hata) {
    const [kod, , ek] = r.hata;
    if (kod === "tavan_video" || ek?.ariza) return { id, ok: false, hata: kod, son: r.hata };
    // geçici hata ve süren adım: deneme harcanmaz (llmAdim sahipliği bıraktı), tur eski kodla Opus'a gider
    if (kod !== "refused") return { id, ok: false, hata: kod };
    obj = { red: true };
    await c.db.prepare(`INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, ?, ?, 0, ?)
      ON CONFLICT(is_id, tur_no, adim) DO UPDATE SET sonuc = excluded.sonuc WHERE aivideo_pro_adim.sonuc IS NULL`)
      .bind(isId, adim, JSON.stringify(obj), Date.now()).run();
  } else obj = r.obj;
  const d = obj?.red ? { ok: false, hata: "red" } : sahneOnar(obj?.kod);
  return { id, ok: d.ok, ...(d.ok ? { kod: d.kod } : { hata: String(d.hata || "denetim").slice(0, 40) }), deneme };
}

// Bu turun kapı satırı (yoksa null). İnceleme 3: sonuç yazılmadıysa ve kilit tazeyse kapı başka istekte sürüyor
const kapiSatir = (c, isId, tur) => c.db.prepare(`SELECT sonuc, zaman FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = '${KAPI_ADIM}'`).bind(isId, tur).first();
const SURUYOR = Object.freeze(["suruyor", 409, Object.freeze({ adim: KAPI_ADIM })]);
// Kapı bu turda çalıştıysa: sürüyor → hata; bitti ve istek kapının sonucunu çizmemiş (onar 1) → yeniden yazılan sahneler (LLM yok); diğer → null (imza)
function kapiBitti(k, onar, now) {
  if (k.sonuc === null || k.sonuc === undefined) return now - Number(k.zaman) < PRO_KILIT_MS ? { hata: SURUYOR } : null;
  if (onar !== 1) return null;
  let l = null;
  try { l = JSON.parse(k.sonuc); } catch { l = null; }
  const degisen = (Array.isArray(l) ? l : []).filter(x => nesne(x) && x.ok === true && typeof x.id === "string" && ID_RE.test(x.id)).map(x => x.id);
  return degisen.length ? { degisen, sonuc: l, tekrar: true } : null;
}

// /pro/imza (onar: 1 | 2) → null (kapı yok: aday yok, bu turda çalıştı) | { degisen: [id], sonuc: [...] } | { hata: [kod, durum, ek] }
export async function kapiIsle(c, a, pro, is, tur, kurallar, ilerle, onar = 1) {
  const isId = is.is_id;
  const proje = projeOku(is);
  if (!proje) return null;
  const [{ results = [] }, onc, ks] = await Promise.all([
    c.db.prepare("SELECT sahne, kod, deneme, yedek FROM aivideo_pro_sahne WHERE is_id = ?").bind(isId).all(),
    oncekiYeniden(c, isId, tur, Array.isArray(proje.sahneler) ? proje.sahneler.map(s => s && s.id) : []),
    kapiSatir(c, isId, tur),
  ]);
  if (ks) return kapiBitti(ks, onar, Date.now());
  const rm = new Map(results.map(r => [r.sahne, r]));
  const satirlar = (Array.isArray(proje.sahneler) ? proje.sahneler : []).filter(s => s && typeof s.id === "string" && rm.has(s.id))
    .map(s => ({ id: s.id, kod: rm.get(s.id).kod ?? null, deneme: Number(rm.get(s.id).deneme) || 0, yedek: Number(rm.get(s.id).yedek) === 1 }));
  const adaylar = kapiAday({ sahneler: satirlar, kurallar, yeniden: onc.yeniden, oto: onc.oto });
  if (!adaylar.length) return null;
  // turda bir kez: sahiplik satırı (aynı anda gelen öteki istek 409 suruyor alır; bitince kapiBitti)
  const al = await c.db.prepare(`INSERT OR IGNORE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, ?, '${KAPI_ADIM}', NULL, 0, ?)`)
    .bind(isId, tur, Date.now()).run();
  if (Number(al?.meta?.changes) !== 1) return { hata: SURUYOR };
  if (typeof ilerle?.onarim === "function") { try { ilerle.onarim(); } catch { /* akış yok */ } }
  const sonuc = await Promise.all(adaylar.map(x => yenidenYaz(c, a, pro, is, proje, satirlar.find(s => s.id === x.id), x, onc.notlar, ilerle)));
  // toplam kod 40 KB'ı aşmasın (temas sayfası 'sinir' reddi); aşan yeni kod sırayla düşer (eski kod kalır)
  const kodlar = new Map(satirlar.map(s => [s.id, s.kod]));
  for (const s of sonuc) {
    if (!s.ok) continue;
    const eski = kodlar.get(s.id);
    kodlar.set(s.id, s.kod);
    if ([...kodlar.values()].reduce((t, k) => t + (typeof k === "string" ? utf8(k) : 0), 0) > TOPLAM_MAX) { kodlar.set(s.id, eski); Object.assign(s, { ok: false, hata: "kod_boyut" }); delete s.kod; }
  }
  const now = Date.now(), yaz = [], yazilan = [];
  for (const s of sonuc) {
    if (s.deneme === undefined) continue;   // LLM çağrısı olmadı ya da geçici hata: deneme harcanmadı
    // deneme her durumda bir artar (hak harcandı); kod yalnız geçen yazımda değişir. İş 'tur' değilse (silindi, taslak) ya da bu tur artık
    // eleştirildiyse (tur_no ilerledi; inceleme 3) yazım yok: eleştirilen PNG ile kod ayrışmaz.
    yazilan.push(s);
    // savunma: geçen yazım yedek bayraklı sahneye kod verirse bayrak kalkar (bugün kapı yedeğe ulaşmaz; kapiAday yorumu)
    const kod = s.ok ? s.kod : null;
    yaz.push(c.db.prepare(`UPDATE aivideo_pro_sahne SET deneme = ?, kod = COALESCE(?, kod), yedek = CASE WHEN ? IS NULL THEN yedek ELSE 0 END, guncelleme = ?
      WHERE is_id = ? AND sahne = ? AND deneme = ? AND EXISTS (SELECT 1 FROM aivideo_pro_is WHERE is_id = ? AND durum = 'tur' AND tur_no = ?)`)
      .bind(s.deneme + 1, kod, kod, now, isId, s.id, s.deneme, isId, tur - 1));
  }
  const kayit = sonuc.map(s => { const x = adaylar.find(y => y.id === s.id); return { id: s.id, kaynak: x.kaynak, neden: x.neden, ok: s.ok, ...(s.hata && { hata: s.hata }) }; });
  yaz.push(c.db.prepare(`UPDATE aivideo_pro_adim SET sonuc = ?, zaman = ? WHERE is_id = ? AND tur_no = ? AND adim = '${KAPI_ADIM}'`).bind(JSON.stringify(kayit), now, isId, tur));
  const r = await c.db.batch(yaz);
  const degisen = yazilan.filter((s, i) => s.ok && Number(r?.[i]?.meta?.changes) === 1).map(s => s.id);
  const son = sonuc.find(s => s.son);
  if (son) return { hata: son.son, sonuc: kayit };
  console.log("avpro kapi " + JSON.stringify({ tur, aday: kayit.map(k => `${k.kaynak}:${k.ok ? 1 : 0}`) }));
  return { degisen, sonuc: kayit };
}
