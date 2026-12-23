// F14-2: AI Video yaratıcı kip — Pexels gerçek video klip araması (gizli; varsayılan KAPALI).
// Kapı (üçü birden, yoksa Pexels çağrısı yok, yanıt baytı baytına aynı): istekte klip:true + llm_ayar aivideo_klip = "1" + yaratıcı açık
// ve yönetim hesabı (Berkay 17.12 geçici varsayılanı: yalnız yönetim). PEXELS_API_KEY yoksa da kapalı.
// Akış: yaratıcı atama yazıldıktan SONRA (kartKaydet) satırın atamasındaki TÜM sahneler seçilir (F16: kapak ve kapanış dahil; önce
// yalnız ≤KLIP_MAX ara sahne), kısa İngilizce sorgular üretilir (önce insansız nesne/mekân), Pexels araması yapılır
// (F14-7: sahne sorgularıyla ≤KLIP_ARAMA arama, tek sayfa, KLIP_PER_PAGE; sonuçlar alaka süzgecinden geçer — klipAlaka),
// ≤KLIP_MAX farklı video ardışık sahne gruplarına eşlenir (aynı video bas kayığıyla sürer)
// ve sonuç json_insert $.klip_<i> ile aynı satıra yazılır
// (göç/yeni sütun/sqlite_sequence yok). Maliyet: tek AI Video kalemi 'avk' (kullanıcı/gün) + Stok genel 'sa' (GEN_STOCK_PER_DAY) +
// saatlik 'sh' (GEN_STOCK_PER_HOUR; Pexels anahtarının 200/saat kotası Stüdyo ile ortak). stockRoute/stock_trial/'su','st','sk' kullanılmaz.
// Pexels hatası, 429 ya da zaman aşımında kota iade edilir ve plan klipsiz sürer: klip yüzünden iş asla düşmez (her hata → null).
// generate.js ile döngüsel içe aktarım var: oradan gelenler yalnız fonksiyon içinde kullanılır (üst düzeyde değil).
import {
  STOCK_VIDEO_URL, STOCK_TIMEOUT, STOCK_DAY_MAX, STOCK_ASPECT, STOCK_ASPECT_ORIENT, stockFit, stockVidOk, stockVidFiles, stockShort, stockLink,
  reserve, decr, keyOf, int, noTable, OFFSET, json, fail, genDay, planCounts,
} from "./generate.js";
import { yonetimMi, PROJE_RE, ayTavan, SINIRSIZ } from "./aivideo.js";
import { hakKalemleri, ayKalan, ekSonra } from "./hak-ek.js";
import { yaraticiAcik, krediAyar } from "./aivideo-sahne.js";
import { klipGecerli, varlikKlipGecerli } from "./aivideo-sahne-kontrol.js";
import { kutuphaneKapi, varlikKlipDogrula } from "./varlik.js";

export const KLIP_ARAMA = 3;  // F14-7: plan başına en çok Pexels araması (her biri avk + sa + sh sayar)
export const KLIP_MAX = 3, KLIP_PER_PAGE = 10, KLIP_KELIME = 4, KLIP_KAR = 40, KLIP_GUN = 30, KLIP_SAAT = 180;
export const KLIP_TAVAN = { mobil: 720, masaustu: 1080 };
export const KLIP_YEDEK = "abstract background";

// Türkçe kök → İngilizce (n: nesne/mekân, k: kişi). Kök ≥4 harfse önek eşleşir (ofiste, şehrin...), daha kısaysa yalnız tam kelime.
// Kişi kelimeleri yalnız hiç nesne/mekân yoksa sorguya girer (kişili klip izinli, ama önce insansız).
const SOZ_N = ("ofis office|buro office|masa desk|bilgisayar computer|laptop laptop|dizustu laptop|telefon smartphone|ekran screen|klavye keyboard|"
  + "kahve coffee|fincan cup|kitap book|defter notebook|kalem pen|grafik chart|sunucu server|yazilim code|kodlama code|sehir city|sehr city|cadde street|"
  + "sokak street|yol road|trafik traffic|bina building|gokdelen skyscraper|fabrika factory|uretim factory|depo warehouse|lojistik logistics|kargo cargo|"
  + "paket package|kutu box|magaza store|dukkan shop|market supermarket|alisveris shopping|restoran restaurant|mutfak kitchen|yemek food|ekmek bread|"
  + "deniz sea|okyanus ocean|dalga waves|plaj beach|sahil coast|orman forest|agac tree|dag mountain|gol lake|nehir river|gokyuzu sky|bulut clouds|"
  + "gunbatimi sunset|batim sunset|gundogumu sunrise|gece night|yagmur rain|cicek flowers|bitki plant|tarla field|ciftlik farm|araba car|otomobil car|ucak airplane|"
  + "tren train|gemi ship|liman port|havaalani airport|hastane hospital|klinik clinic|laboratuvar laboratory|okul school|kampus campus|bisiklet bicycle|"
  + "para money|banka bank|finans finance|borsa stocks|altin gold|enerji energy|elektrik electricity|ruzgar wind|turbin turbine|insaat construction|"
  + "makine machine|robot robot|teknoloji technology|yapay technology|dijital digital|internet network|isik light|neon neon|mobilya furniture|"
  + "koltuk sofa|cay tea|su water|saat clock|takvim calendar|harita map|dunya globe|tasarim design|boya paint|muzik music|gitar guitar|kamera camera|"
  + "mikrofon microphone|studyo studio|konser concert|ev house|oda room|kasa register|cuzdan wallet|kredi card|kart card|veri data|bulut clouds").split("|");
const SOZ_K = ("insan people|kisi person|ekip team|takim team|calisan worker|musteri customer|kadin woman|erkek man|cocuk child|aile family|"
  + "doktor doctor|ogrenci student|toplanti meeting|eller hands|people people|person person|team team|woman woman|man man|meeting meeting").split("|");
let SOZ = null;
function sozluk() {
  if (SOZ) return SOZ;
  const tam = new Map(), onek = [];
  for (const [liste, k] of [[SOZ_N, false], [SOZ_K, true]]) for (const x of liste) {
    const [kok, en] = x.split(" ");
    const e = { en, k };
    if (!tam.has(kok)) tam.set(kok, e);
    if (!tam.has(en)) tam.set(en, e);  // İngilizce tarif (dil en) olduğu gibi eşleşir
    if (kok.length >= 4) onek.push([kok, e]);
  }
  onek.sort((a, b) => b[0].length - a[0].length);  // en uzun kök kazanır (gunbatimi > gun...)
  return (SOZ = { tam, onek });
}
const KATLA = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
const katla = s => String(s ?? "").toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, h => KATLA[h]).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function esle(tok) {
  const { tam, onek } = sozluk();
  if (tam.has(tok)) return tam.get(tok);
  for (const [kok, e] of onek) if (tok.startsWith(kok)) return e;
  return null;
}

// Sorgu kısaltma: yalnız [a-z0-9 ], ≤KLIP_KELIME kelime, ≤KLIP_KAR karakter (kelime sınırında); boşsa "".
export function sorguKisalt(s) {
  if (typeof s !== "string") return "";
  const k = s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).slice(0, KLIP_KELIME);
  while (k.length && k.join(" ").length > KLIP_KAR) k.pop();
  return k.join(" ");
}
// F14 inceleme 2: modelin klip sorgusu (ve ipucu) dış servise gider; kullanıcının brifinden kopyalanmış marka/kişi adı, e-posta ya da
// telefon parçası Pexels'e gitmesin. Brifte (v'nin tüm metinleri + atama.go) geçen kelimeler atılır; yalnız genel görsel sözcükler
// (sözlüğün İngilizce karşılıkları, kişi sözcükleri ve kısa bir genel liste) brifte geçse de kalır. Rakam içeren ve tek harfli kelime hep atılır.
const GENEL_SOZ = ("abstract background modern close closeup aerial view slow motion top dark bright blue light minimal texture business "
  + "working typing hands night day morning evening").split(" ");
let GENEL = null;
const genel = () => GENEL || (GENEL = new Set([...SOZ_N, ...SOZ_K].map(x => x.split(" ")[1]).concat([...KISI_SOZ], GENEL_SOZ)));
// v (plan gövdesi) ve ek metinlerden yasak kelime kümesi; derinlik ve toplam uzunluk sınırlı
export function brifYasak(...kaynak) {
  const out = new Set(), kuyruk = [...kaynak];  // FIFO: önce verilen (konu) önce taranır
  let kar = 0, j = 0;
  while (j < kuyruk.length && kar < 8000 && j < 400) {
    const x = kuyruk[j++];
    if (typeof x === "string") {
      kar += x.length;
      for (const t of x.slice(0, 2000).toLowerCase().split(/[^a-z0-9]+/)) if (t) out.add(t);
      for (const t of katla(x.slice(0, 2000)).split(/[^a-z0-9]+/)) if (t) out.add(t);
    } else if (Array.isArray(x)) kuyruk.push(...x.slice(0, 40));
    else if (x && typeof x === "object") kuyruk.push(...Object.values(x).slice(0, 40));
  }
  return out;
}
export function sorguTemiz(s, yasak) {
  const g = genel();
  return sorguKisalt(sorguKisalt(s).split(" ").filter(t => t.length >= 2 && !/[0-9]/.test(t) && (g.has(t) || !yasak?.has(t))).join(" "));
}
// Tek kısa İngilizce Pexels sorgusu. ipucu (ileride LLM'in insansız nesne/mekân sorgusu) geçerliyse o; yoksa metinlerden sözlükle:
// ilk 3 farklı nesne/mekân kelimesi; hiç yoksa kişi kelimeleri (≤2); o da yoksa KLIP_YEDEK. "-people" eklenmez (Pexels desteklemez).
export function klipSorgu(metinler, ipucu) {
  const ip = sorguKisalt(ipucu);
  if (ip) return ip;
  const nesne = [], kisi = [];
  for (const t of Array.isArray(metinler) ? metinler : [metinler]) {
    if (typeof t !== "string" || !t) continue;
    for (const tok of katla(t.slice(0, 400)).split(/[^a-z0-9]+/)) {
      const e = tok.length >= 2 ? esle(tok) : null;
      if (!e) continue;
      const hedef = e.k ? kisi : nesne;
      if (!hedef.includes(e.en)) hedef.push(e.en);
    }
  }
  return sorguKisalt((nesne.length ? nesne.slice(0, 3) : kisi.slice(0, 2)).join(" ")) || KLIP_YEDEK;
}

// Dosya seçimi: yalnız videos.pexels.com mp4 (stockVidFiles), yön sahne oranıyla eşleşir (dikey/yatay; 1:1'de serbest), stockFit
// katmanı ≤2, 360 ≤ kısa kenar ≤ tavan (mobil 720 / masaüstü 1080; F14-1: 720p, 2×1080p bütçeyi aşar). Sıra: daha az kırpma →
// tavana en yakın (tavan altının en büyüğü) → ≤31 fps. Dosya adındaki boyuta değil API width/height'a bakılır.
export function klipDosya(v, oran, tavan = KLIP_TAVAN.mobil) {
  if (!stockVidOk(v) || !Object.hasOwn(STOCK_ASPECT, oran)) return null;
  const hedef = STOCK_ASPECT[oran];
  let f = null, fk = Infinity;
  for (const x of stockVidFiles(v)) {
    const w = Number(x.width), h = Number(x.height), s = stockShort(x);
    if (s < 360 || s > tavan) continue;
    if (hedef < 1 ? w >= h : hedef > 1 ? w <= h : false) continue;
    const fit = stockFit(w, h, oran);
    if (!fit || fit.tier > 2) continue;
    const k = fit.tier * 1e7 + (tavan - s) * 10 + (Number(x.fps) > 31 ? 1 : 0);
    if (k < fk) { f = x; fk = k; }
  }
  return f;
}
// F14-3: klipte insan var mı — Pexels video sayfa adresinin kısa adından (…/video/a-man-working-…-123/); API etiket vermez.
const KISI_SOZ = new Set(("people person persons man men woman women girl girls boy boys child children kid kids family team worker workers "
  + "businessman businesswoman doctor nurse student students couple crowd face portrait hands hand meeting colleagues customer audience").split(" "));
export function klipKisi(v) {
  const u = typeof v?.url === "string" ? v.url : "";
  const m = /\/video\/([a-z0-9-]{1,200})/i.exec(u);
  return !!m && m[1].toLowerCase().split("-").some(t => KISI_SOZ.has(t));
}
// F14-5b: klipte ekran/klavye var mı (deneme videosunda klavye ve ekran yazısı, üstteki metinle yarıştı) — yine kısa addan. Sonuç nesnesine
// alan eklenmez (kayıt biçimi aynı); yalnız aday sıralamasında insansız temiz klip, ekranlı insansızdan önce gelir. Eleme yok.
const EKRAN_SOZ = new Set(("keyboard keyboards typing type laptop laptops computer computers screen screens monitor monitors display code coding "
  + "programming programmer developer smartphone smartphones phone phones cellphone mobile tablet tablets desktop website app apps texting").split(" "));
export function klipEkran(v) {
  const u = typeof v?.url === "string" ? v.url : "";
  const m = /\/video\/([a-z0-9-]{1,200})/i.exec(u);
  return !!m && m[1].toLowerCase().split("-").some(t => EKRAN_SOZ.has(t));
}
// F14-7 (alaka süzgeci): Pexels sorgunun genel kelimesine (window, interior…) de eşleşir; "space station window" metro/tren penceresi
// döndürdü ve klipler hiç denetlenmeden 8 sahneye dağıldı (6LNQwH19QT9esSBw, 19.12). Videonun kısa adındaki kelimeler (Pexels başlığı)
// planın konu kelimeleriyle (tüm sahne sorguları + arama sorgusu; genel kelimeler hariç, çoğul eki atılarak) karşılaştırılır:
// en az bir ortak konu kelimesi → "uygun"; kısa adda genel olmayan kelime yoksa (başlıksız video) → "bilinmez" (yalnız uygunlardan sonra, son çare);
// kelimesi olup hiç ortak konu kelimesi olmayan → "ret" (klip verilmez; sahne kendi çizimiyle kalır).
const ALAKA_GENEL = new Set(("the and for with from into onto over under through near inside outside top view views shot shots footage video videos "
  + "clip clips closeup close macro detail details background backgrounds interior interiors exterior wall walls window windows room rooms scene "
  + "scenes slow motion aerial light lights dark bright modern small big large new old beautiful empty minimal texture day night morning evening "
  + "front side back looking person people man woman hands hand working using").split(" "));
// çoğul eki: -ies → y; -sses/-xes/-zes/-ches/-shes → -es atılır (glasses → glass, boxes → box); diğer tek -s atılır (ss ile biten tekil kalır)
const alakaKok = t => t.length > 4 && t.endsWith("ies") ? t.slice(0, -3) + "y" : t.length > 4 && /(ss|x|z|ch|sh)es$/.test(t) ? t.slice(0, -2)
  : t.length > 3 && /[^s]s$/.test(t) ? t.slice(0, -1) : t;
const alakaKelime = s => String(s ?? "").toLowerCase().split(/[^a-z]+/).filter(t => t.length >= 3 && !ALAKA_GENEL.has(t)).map(alakaKok);
// Konu kelimeleri: verilen sorgulardan (dizi/dize karışık) genel olmayan kökler.
export function klipKonu(...sorgular) {
  const out = new Set();
  for (const q of sorgular.flat(2)) for (const t of alakaKelime(typeof q === "string" ? q : "")) out.add(t);
  return out;
}
// "uygun" | "bilinmez" | "ret". konu boşsa (sorgular yalnız genel kelimeden: "dark room light", "woman") süzgeç uygulanmaz → "uygun"
// (F14-7 öncesi davranış: tek arama, sonuç verilir; aksi halde 3 arama kotası harcanıp film klipsiz kalırdı — inceleme 19.12).
export function klipAlaka(v, konu) {
  const u = typeof v?.url === "string" ? v.url : "";
  const m = /\/video\/([a-z0-9-]{1,200})/i.exec(u);
  // genel kelimeler (man, working, close…) konu hakkında bilgi vermez: yalnız onlardan oluşan ad "bilinmez" sayılır
  const ad = m ? m[1].toLowerCase().split("-").filter(t => /^[a-z]{3,}$/.test(t) && !ALAKA_GENEL.has(t)) : [];
  if (!konu?.size) return "uygun";
  if (!ad.length) return "bilinmez";
  return ad.map(alakaKok).some(t => konu.has(t)) ? "uygun" : "ret";
}
// Kararlı sıralama: ekransız adaylar önce, ekranlılar sonra (kendi aralarında Pexels sırası korunur). ekran: Set<id>.
const ekranSona = (liste, ekran) => [...liste.filter(a => !ekran.has(a.id)), ...liste.filter(a => ekran.has(a.id))];
// Sonuç nesnesi {id,url,w,h,sure,yazar,yazar_url,pexels_url} (+ masaüstü için ayrı ≤1080 dosya varsa hd {url,w,h}; F14-3: insanlıysa kisi:true);
// uygun dosya yoksa null
export function klipOut(v, oran) {
  const f = klipDosya(v, oran, KLIP_TAVAN.mobil);
  if (!f) return null;
  const u = v.user && typeof v.user === "object" ? v.user : {};
  const hd = klipDosya(v, oran, KLIP_TAVAN.masaustu);
  return {
    id: v.id, url: f.link, w: Number(f.width), h: Number(f.height), sure: Math.round((Number(v.duration) || 0) * 10) / 10,
    // F14-5 inceleme (F1): üçüncü taraf serbest metni — denetim karakterleri silinir, boşluk tek; yayın açıklamasındaki temizlik istemcide
    yazar: typeof u.name === "string" ? u.name.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) : "", yazar_url: stockLink(u.url), pexels_url: stockLink(v.url),
    ...(hd && hd.link !== f.link ? { hd: { url: hd.link, w: Number(hd.width), h: Number(hd.height) } } : {}),
    ...(klipKisi(v) ? { kisi: true } : {}),
  };
}

// Klip alacak sahneler. F16 (arka plan sürekliliği): atama.s'teki TÜM sahneler (kapak 0 ve kapanış dahil), sahne sırasıyla.
// Önce yalnız ≤KLIP_MAX ara sahne klip alıyordu; klipsiz sahnelerde zemin kararıp klipli sahnede açılıyordu (QrwEB2Ljc4w9E8CK teşhisi).
// Farklı video sayısı yine ≤KLIP_MAX: klipEsle ardışık sahneleri gruplar, aynı videoyu kayık (bas) ile sürdürür.
export function klipSahneler(n, atama) {
  const s = Array.isArray(atama?.s) ? atama.s : [], gor = new Set();
  return s.filter(x => x && Number.isInteger(x.sahne_i) && x.sahne_i >= 0 && x.sahne_i < n && !gor.has(x.sahne_i) && gor.add(x.sahne_i))
    .sort((a, b) => a.sahne_i - b.sahne_i);
}
// F14-3 (Ö7): sahnede rakam ya da iddia var mı — varsa insanlı klip verilmez (insan üstüne rakam/iddia yazılmaz).
const IDDIA_RE = /[0-9%]|garanti|kesin|en iyi|en ucuz|en hızlı|1 numara|lider|kanıtlanmış|guarantee|proven|best|cheapest|fastest|number one|leader|#1/i;
export const klipIddia = x => (Number(x?.veri?.sayilar) || 0) > 0 || IDDIA_RE.test(typeof x?.metin === "string" ? x.metin : "");
// Videoları sahnelere eşle (F16): ≤KLIP_MAX farklı video (sabit'teki var olan klipler de sayılır), tek Pexels sonucundan.
// 1) Sahneler süreye göre dengeli ARDIŞIK gruplara bölünür (grup sayısı = kalan bütçe); her grup bir video alır, gruptaki sahneler aynı
//    videoyu kesintisiz sürdürür: bas = grubun önceki sahnelerinin toplam süresi (istemci klip zamanı = bas + yerel t, ping-pong).
//    Önce toplam grup süresine yeten video (yoksa sıradaki).
// 2) Hâlâ klipsiz kalan sahne (aday az / bütçe dolu) en yakın klipli komşunun videosunu (eşitlikte öncekini) kayıkla yeniden kullanır.
// F14-3 kuralı her adımda: önce insansız klip; rakam/iddia taşıyan sahneye insanlı klip hiç verilmez (yeniden kullanım dahil).
// F14-5b: insansız adaylar içinde ekran/klavye kısa adlı olanlar sona (klipEkran).
// sahneler: klip alacak sahneler (sabit'te kaydı olanlar yalnız konum/süre için kullanılır, yeniden yazılmaz). Dönüş: yalnız yeni kayıtlar.
export const KLIP_BAS_MAX = 600;
const ondalik = x => Math.round(x * 10) / 10;
const sahneSure = x => { const d = Number(x?.sure); return Number.isFinite(d) && d > 0 ? d : 0; };
// yedek: "son çare" video id kümesi (F14-7 bilinmez). Seçimde önce yedek olmayanlar (süre ölçütü katman içinde), sonra yedekler.
export function klipEsle(sahneler, videolar, oran, sabit = [], yedek = new Set()) {
  const aday = [], ekran = new Set();
  for (const v of Array.isArray(videolar) ? videolar : []) {
    const o = klipOut(v, oran);
    if (o && !aday.some(a => a.id === o.id)) { aday.push(o); if (klipEkran(v)) ekran.add(o.id); }
  }
  const S = (Array.isArray(sahneler) ? sahneler : []).filter(x => x && Number.isInteger(x.sahne_i)).sort((a, b) => a.sahne_i - b.sahne_i);
  const atandi = new Map();  // sahne_i → kayıt (sabit + yeni)
  for (const k of Array.isArray(sabit) ? sabit : []) if (k && Number.isInteger(k.sahne_i)) atandi.set(k.sahne_i, k);
  const bos = S.filter(x => !atandi.has(x.sahne_i));
  const out = [];
  const ver = (x, a, bas) => {
    const b = ondalik(Math.min(KLIP_BAS_MAX, Math.max(0, Number(bas) || 0)));
    const { bas: _b, sahne_i: _s, ...o } = a;
    const k = { sahne_i: x.sahne_i, ...o, ...(b > 0 ? { bas: b } : {}) };
    atandi.set(x.sahne_i, k);
    out.push(k);
  };
  const sec = (insanli, sure) => {
    const katman = l => [...ekranSona(l.filter(a => !a.kisi), ekran), ...(insanli ? l.filter(a => a.kisi) : [])];
    const ana = katman(aday.filter(a => !yedek.has(a.id))), son = katman(aday.filter(a => yedek.has(a.id)));
    return ana.find(a => a.sure >= sure) || ana[0] || son.find(a => a.sure >= sure) || son[0] || null;
  };
  // 1) ardışık gruplar (ağırlık = süre; süresiz sahne 1 sn sayılır)
  const butce = Math.max(0, KLIP_MAX - new Set([...atandi.values()].map(k => k.id)).size), G = Math.min(butce, bos.length);
  if (G > 0) {
    const w = x => sahneSure(x) || 1, toplam = bos.reduce((t, x) => t + w(x), 0), gruplar = [];
    let g = [], birikim = 0;
    bos.forEach((x, k) => {
      g.push(x); birikim += w(x);
      const kalanGrup = G - gruplar.length - 1;
      if (kalanGrup > 0 && (bos.length - k - 1 === kalanGrup || birikim >= toplam * (gruplar.length + 1) / G - 1e-9)) { gruplar.push(g); g = []; }
    });
    if (g.length) gruplar.push(g);
    for (const grup of gruplar) {
      let hedef = grup, a = sec(!grup.some(klipIddia), grup.reduce((t, x) => t + sahneSure(x), 0));
      if (!a) { hedef = grup.filter(x => !klipIddia(x)); a = hedef.length ? sec(true, hedef.reduce((t, x) => t + sahneSure(x), 0)) : null; }
      if (!a) continue;
      aday.splice(aday.indexOf(a), 1);
      let t = 0;
      for (const x of hedef) { ver(x, a, t); t += sahneSure(x); }
    }
  }
  // 2) yeniden kullanım: en yakın uygun komşu; önceki komşudan sürdürür (bas + aradaki süre), sonrakinden geri sayar (negatifse 0)
  const sureI = new Map(S.map(x => [x.sahne_i, sahneSure(x)]));
  const arasi = (p, q) => { let t = 0; for (let j = p; j < q; j++) t += sureI.get(j) || 0; return t; };
  for (const x of bos) {
    if (atandi.has(x.sahne_i)) continue;
    const iddia = klipIddia(x);
    let en = null, d0 = Infinity;
    for (const k of atandi.values()) {
      if (iddia && k.kisi) continue;
      const d = Math.abs(k.sahne_i - x.sahne_i);
      if (d < d0 || (d === d0 && k.sahne_i < x.sahne_i)) { en = k; d0 = d; }
    }
    if (!en) continue;
    const b0 = Number(en.bas) || 0;
    ver(x, en, en.sahne_i < x.sahne_i ? b0 + arasi(en.sahne_i, x.sahne_i) : b0 - arasi(x.sahne_i, en.sahne_i));
  }
  return out.sort((a, b) => a.sahne_i - b.sahne_i);
}

// Kapı. klip:true değilse DB'ye bile gidilmez (bayrak kapalı yolun maliyeti sıfır). Her hata → kapalı.
export async function klipAcik(c, uid) {
  if (c.body?.klip !== true || !c.env?.PEXELS_API_KEY) return false;
  try {
    const r = await c.db.prepare("SELECT deger FROM llm_ayar WHERE anahtar = 'aivideo_klip'").first();
    if (String(r?.deger ?? "") !== "1") return false;
    return (await yaraticiAcik(c, uid)) && (await yonetimMi(c, uid));
  } catch (e) {
    if (!noTable(e)) console.log("klip kapı", e?.message?.slice(0, 80));
    return false;
  }
}

// Sayaçlar: tek AI Video kalemi + Stok genel günlük ve saatlik toplam. 23.12 yon: yönetici → kullanıcı başı 'avk' SINIRSIZ (sa/sh aynen)
export async function klipKalemler(env, day, uid, now = Date.now(), yon = false) {
  const hour = new Date(now + OFFSET).toISOString().slice(11, 13);
  const [kK, aK, hK] = await Promise.all([keyOf(env, day, "avk", String(uid)), keyOf(env, day, "sa", "global"), keyOf(env, day, "sh", "global|" + hour)]);
  return [
    { name: "klip", kind: "avk", key: kK, inc: 1, max: yon ? SINIRSIZ : int(env.AIVIDEO_KLIP_PER_DAY, KLIP_GUN) },
    { name: "all", kind: "sa", key: aK, inc: 1, max: int(env.GEN_STOCK_PER_DAY, STOCK_DAY_MAX) },
    { name: "hour", kind: "sh", key: hK, inc: 1, max: int(env.GEN_STOCK_PER_HOUR, KLIP_SAAT) },
  ];
}
// Tek Pexels araması → { videolar, durum: "ok" | "kota" | "hata" | "zaman" | "429" }. Hata/429/zaman aşımında sayaçlar iade edilir.
// F14-5: sayfa (varsayılan 1) — "Klibi değiştir" aynı sorgunun sonraki sayfasını ister.
export async function klipAra(c, { uid, day, sorgu, oran, sayfa = 1 }) {
  const { env, db } = c;
  const items = await klipKalemler(env, day, uid, Date.now(), await yonetimMi(c, uid));
  if (!(await reserve(db, day, items)).ok) return { videolar: [], durum: "kota" };
  const iade = async durum => {
    try { await db.batch(decr(db, day, items)); } catch (e) { console.log("klip iade", e?.message?.slice(0, 80)); }
    return { videolar: [], durum };
  };
  const u = new URL(STOCK_VIDEO_URL);
  u.searchParams.set("query", sorgu);
  u.searchParams.set("per_page", String(KLIP_PER_PAGE));
  u.searchParams.set("page", String(Number.isInteger(sayfa) && sayfa > 1 ? sayfa : 1));
  if (STOCK_ASPECT_ORIENT[oran]) u.searchParams.set("orientation", STOCK_ASPECT_ORIENT[oran]);
  let data;
  try {
    const get = c.io?.fetch || fetch;  // ayrık çağrı (Workers "Illegal invocation")
    const res = await get(u.toString(), { method: "GET", headers: { authorization: env.PEXELS_API_KEY, accept: "application/json" }, signal: AbortSignal.timeout(STOCK_TIMEOUT) });
    if (!res.ok) return iade(res.status === 429 ? "429" : "hata");
    data = await res.json();
  } catch (e) {
    return iade(e?.name === "TimeoutError" || e?.name === "AbortError" ? "zaman" : "hata");
  }
  return { videolar: Array.isArray(data?.videos) ? data.videos : [], durum: "ok" };
}

// Tek UPDATE, sahne başına bir yol; yol JS'de tamsayı sahne_i ile kurulur (REAL bağlanırsa '$.klip_2.0' olurdu), değer json(?).
// json_insert: var olan klip_<i> ezilmez (eşzamanlı iki istekte ilk yazan kalır). ara: aynı deyimde json_set $.klip_ara = 1 (arama yapıldı).
// F14-5: sorgu verilirse (yalnız ara ile) $.klip_sorgu da yazılır — "Klibi değiştir" aynı sorgunun sonraki sonucunu ister.
export function klipYazDeyim(db, { uid, proje, day }, klipler, { ara = false, sorgu } = {}) {
  const args = klipler.flatMap(k => { const { sahne_i, ...o } = k; return [`$.klip_${sahne_i}`, JSON.stringify(o)]; });
  let ifade = klipler.length ? `json_insert(atama, ${klipler.map(() => "?, json(?)").join(", ")})` : "atama";
  if (ara && typeof sorgu === "string" && sorgu) { ifade = `json_set(${ifade}, '$.klip_ara', 1, '$.klip_sorgu', ?)`; args.push(sorgu); }
  else if (ara) ifade = `json_set(${ifade}, '$.klip_ara', 1)`;
  return db.prepare(`UPDATE aivideo_yaratici SET atama = ${ifade} WHERE user_id = ? AND proje_id = ? AND day = ?`).bind(...args, uid, proje, day);
}


// F14-7: planın tüm sahne sorguları (alaka için konu kaynağı; brif kelimelerinden arınmış)
const S_klip = (atama, yasak) => (Array.isArray(atama?.s) ? atama.s : []).slice(0, 40).map(x => sorguTemiz(x?.klip, yasak)).filter(Boolean);

// plan() kancası: kapı kapalıysa {} (yanıt aynı kalır). Açıksa satırın atamasını okur; bu sahnelerin klibi zaten varsa onları döner
// (arama yok, kota yok), yoksa arar + yazar. { klip: [...] } yalnız boş değilse. Hiçbir hata dışarı sızmaz.
// F14 inceleme 1: arama satır (atama) başına en çok BİR kez yapılır: başarılı aramadan sonra $.klip_ara = 1 yazılır (sonuç az/boş olsa da);
// sonraki isabet/tekrar planda yalnız var olan klipler döner, arama/kota yok. Arama yalnız klibi olmayan sahneler için yapılır ve var olan
// klip_<i> asla ezilmez (json_insert): sahne kodu o klibe (kişili/kişisiz) göre üretilmiş olabilir. Yeni plan atamayı baştan yazar → işaret
// de gider (yeni plan = yeni arama hakkı). Kota/429/hata/zaman aşımında işaret yazılmaz (kota iade edildi; sonraki istek yeniden dener).
// acik: çağıran klipAcik sonucunu zaten bildiyse (plan v.klip) verir; kapı ikinci kez sorgulanmaz (inceleme 4). brif: yasak kelime kaynağı.
// K5 varlik: plan süzgecinden (varlikSahneSuz) geçmiş [{ sahne_i, id, tur }]. Pexels kapısından bağımsız: önce klip_<i> = { kaynak:"varlik",
// id, tur } json_insert ile yazılır (var olan klip_<i>, Pexels ya da varlık, ezilmez), sonra satırdaki varlık kayıtları yanıta girer ve o
// sahneler Pexels aramasının/eşlemesinin dışında kalır. varlik boşsa davranış ve yanıt K5 öncesiyle aynı.
export async function klipYanit(c, { uid, proje, day, n, ipucu, acik, brif, varlik }) {
  const vg = Array.isArray(varlik) ? varlik.filter(x => x && Number.isInteger(x.sahne_i) && x.sahne_i >= 0 && x.sahne_i < n) : [];
  const pex = typeof acik === "boolean" ? acik : await klipAcik(c, uid);
  if (!pex && !vg.length) return {};
  try {
    if (vg.length) await klipYazDeyim(c.db, { uid, proje, day }, vg.map(x => ({ sahne_i: x.sahne_i, kaynak: "varlik", id: x.id, tur: x.tur }))).run();
    const r = await c.db.prepare("SELECT atama FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? AND day = ?").bind(uid, proje, day).first();
    const atama = r ? JSON.parse(r.atama || "{}") : null;
    // varlık kayıtları (satırdan; yazılamadıysa yoktur): yanıtta { sahne_i, kaynak, id, tur }, Pexels'ten bağımsız
    const vk = [];
    for (let i = 0; i < n && atama; i++) { const o = atama[`klip_${i}`]; if (varlikKlipGecerli(o)) vk.push({ sahne_i: i, kaynak: "varlik", id: o.id, tur: o.tur }); }
    const vs = new Set(vk.map(x => x.sahne_i));
    const yanit0 = kl => { const t = [...vk, ...kl]; return t.length ? { klip: t.sort((a, b) => a.sahne_i - b.sahne_i) } : {}; };
    if (!pex) return yanit0([]);
    const sahneler = klipSahneler(n, atama).filter(x => !vs.has(x.sahne_i));
    if (!sahneler.length) return yanit0([]);
    const oran = Object.hasOwn(STOCK_ASPECT, atama.oran) ? atama.oran : "9:16";
    const var_ = sahneler.map(x => atama[`klip_${x.sahne_i}`]);
    const mevcut = sahneler.flatMap((x, k) => klipGecerli(var_[k]) ? [{ sahne_i: x.sahne_i, ...var_[k] }] : []);
    const yanit = yanit0;
    const eksik = sahneler.filter((x, k) => !klipGecerli(var_[k]));
    if (!eksik.length || atama.klip_ara) return yanit(mevcut);
    const go = Array.isArray(atama.go) ? atama.go : [];
    const yasak = brifYasak(brif, go);
    // F14-3: modelin sahne başına insansız İngilizce sorgusu (atama.s[].klip) ipucundan önce gelir; ikisi de brif kelimelerinden arınır
    // F14-7: tek sorgu yerine sahne sırasıyla farklı sorgular (≤KLIP_ARAMA arama); her sonuç alaka süzgecinden geçer, yeterli uygun video
    // bulununca durulur (gündelik konularda yine tek arama). İlk arama başarısızsa eski davranış (işaret yazılmaz, sonraki istek dener).
    const ipler = [...new Set([...eksik.map(x => sorguTemiz(x.klip, yasak)), sorguTemiz(ipucu, yasak)].filter(Boolean))];
    const sorgular = ipler.length ? ipler : [klipSorgu([...go, ...eksik.map(x => x.gorsel), ...eksik.map(x => x.metin)])];
    const konu = klipKonu(sorgular, S_klip(atama, yasak));
    // F16: var olan klipler sabit (yeniden yazılmaz, farklı video bütçesine sayılır); yeni benzersiz videolar onların dışından seçilir
    const kullanilan = new Set(mevcut.map(k => k.id));
    const gerek = Math.min(Math.max(0, KLIP_MAX - kullanilan.size), eksik.length);
    const uygun = [], bilinmez = [], gor = new Set();
    let sorgu = sorgular[0], ret = 0, arama = 0, bulanSorgu = "";
    for (const q of sorgular.slice(0, KLIP_ARAMA)) {
      const { videolar, durum } = await klipAra(c, { uid, day, sorgu: q, oran });
      // ilk arama ya da elde hiç aday yokken hata: işaret yazılmaz (kota iade edildi; sonraki istek yeniden dener)
      if (durum !== "ok") { if (!arama || !(uygun.length + bilinmez.length)) return yanit(mevcut); break; }
      arama++;
      for (const v of videolar) {
        if (!v || kullanilan.has(v.id) || gor.has(v.id)) continue;
        gor.add(v.id);
        const al = klipAlaka(v, konu);
        if (al === "ret") { ret++; continue; }
        if (al === "bilinmez") { bilinmez.push(v); continue; }
        uygun.push(v);  // bu oranda dosyası olmayanı klipEsle zaten eler
        if (!bulanSorgu && klipOut(v, oran)) bulanSorgu = q;
      }
      if (uygun.filter(v => klipOut(v, oran)).length >= gerek) break;
    }
    if (bulanSorgu) sorgu = bulanSorgu;
    if (ret) console.log("klip alaka ret", ret, "arama", arama);
    const klipler = klipEsle(sahneler, [...uygun, ...bilinmez], oran, mevcut, new Set(bilinmez.map(v => v?.id)));
    await klipYazDeyim(c.db, { uid, proje, day }, klipler, { ara: true, sorgu }).run();
    return yanit([...mevcut, ...klipler]);
  } catch (e) {
    console.log("klip", e?.message?.slice(0, 80));
    return {};
  }
}

// F14-5: istemciye "Gerçek video" anahtarını göstermek için /gen/quota sinyali. Yalnız yönetim + PEXELS_API_KEY + llm_ayar aivideo_klip = "1"
// iken true; aksi hâlde (ve her hatada) false → aivideoDurum alanı hiç eklemez (yanıt baytı baytına aynı). Sunucu kapısı (klipAcik) ayrıca
// her istekte yine denetlenir: istemci klip:true gönderse de bayrak kapalıysa yok sayılır.
export async function klipGosterilir(c, yon) {
  if (!yon || !c.env?.PEXELS_API_KEY) return false;
  try {
    const r = await c.db.prepare("SELECT deger FROM llm_ayar WHERE anahtar = 'aivideo_klip'").first();
    return String(r?.deger ?? "") === "1";
  } catch (e) {
    if (!noTable(e)) console.log("klip sinyal", e?.message?.slice(0, 80));
    return false;
  }
}

// F14-5: "Klibi değiştir" — tek sahneye aynı sorgunun SONRAKİ Pexels sayfasından başka bir klip. Kapı klipAcik ile aynı (istekte klip:true).
// Sahiplik: satır yalnız (user_id, proje_id) ile bulunur (başkasının projesi → 404). Maliyet: plandaki aramayla AYNI sayaçlar
// (avk AIVIDEO_KLIP_PER_DAY + sa + sh). Sorgu: planda yazılan $.klip_sorgu (yeniden brif kelimelerinden arınır),
// yoksa yalnız sözlükten (ad/marka dış servise gitmez). Ö7: sahne kodu eski klibin kişi durumuna göre üretildi → kişili klip yalnız eski
// klip de kişiliyse VE sahnede rakam/iddia yoksa; aksi hâlde yalnız insansız.
// F14-5 inceleme düzeltmeleri:
// - Sayfa SAHNE başına: $.klip_sayfa_<i> (1 = plan araması; ≤ KLIP_SAYFA_MAX). Uygun klip yoksa sayfa yine ilerler (aynı sonuç tekrar
//   gelmesin), eski klip kalır.
// - Yarış: sayfa + değişim sayacı Pexels çağrısından ÖNCE tek koşullu UPDATE ile ayrılır (WHERE sayfa = okunan değer; changes 0 →
//   409 isleniyor). Sayaç artışı SQL içinde (json_extract + 1), kayıp güncelleme yok. Kota/Pexels hatasında ayrılan sayfa (hâlâ
//   bizimkiyse) ve sayaç geri alınır; "yok" sonucunda yalnız sayaç geri alınır.
// - Kredi (plan "sahne başına 2 ücretsiz, sonra 1 kredi"): $.klip_deg_<i> yalnız BAŞARILI değişimi sayar; ≥ KLIP_UCRETSIZ ise her değişim
//   1 vg (aylık video/görsel hakkı; istemcide K.birim kredi) — Geliştir ile aynı reserve/iade deseni. Plan "sk" diyordu; gerçek kredi
//   vg olduğu için vg (F14-DURUM kararı). Kredi yetmezse 402 kredi_yetersiz, Pexels çağrısı yok.
export const KLIP_DEG_BODY = 512, KLIP_SAYFA_MAX = 8, KLIP_UCRETSIZ = 2, KLIP_KREDI = 1;
const klipListe = atama => Object.keys(atama).flatMap(k => { const m = /^klip_([0-9]+)$/.exec(k); return m && klipGecerli(atama[k]) ? [{ sahne_i: Number(m[1]), ...atama[k] }] : []; })
  .sort((p, q) => p.sahne_i - q.sahne_i);
async function klipSatir(c, uid, proje) {
  const r = await c.db.prepare("SELECT atama, day FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? ORDER BY day DESC LIMIT 1").bind(uid, proje).first();
  let atama = null;
  try { atama = r ? JSON.parse(r.atama || "{}") : null; } catch (e) { atama = null; }
  return atama && typeof atama === "object" && !Array.isArray(atama) ? { atama, day: r.day } : null;
}
export async function klipDegistir(c, a) {
  const { body, origin, env, db } = c, uid = a.user.id;
  if (!(await klipAcik(c, uid))) return fail("not_found", 404, origin);
  if (typeof body.proje_id !== "string" || !PROJE_RE.test(body.proje_id)) return fail("bad_input", 400, origin, { field: "proje_id" });
  const i = body.sahne_i;
  if (!Number.isInteger(i) || i < 0 || i > 99) return fail("bad_input", 400, origin, { field: "sahne_i" });
  const sat = await klipSatir(c, uid, body.proje_id);
  if (!sat) return fail("not_found", 404, origin);
  const { atama } = sat;
  const s = Array.isArray(atama.s) ? atama.s : [];
  const x = s.find(y => y && y.sahne_i === i), eski = atama[`klip_${i}`];
  if (!x || !klipGecerli(eski)) return fail("bad_input", 400, origin, { field: "sahne_i" });
  // yollar JS'de tamsayı i ile kurulur (bağlı değer değil)
  const SK = `'$.klip_sayfa_${i}'`, DK = `'$.klip_deg_${i}'`, where = " WHERE user_id = ? AND proje_id = ? AND day = ?", W = [uid, body.proje_id, sat.day];
  const ham = atama[`klip_sayfa_${i}`], hamOk = Number.isInteger(ham) && ham > 0, p0 = hamOk ? ham : 1, sayfa = p0 + 1;
  if (sayfa > KLIP_SAYFA_MAX) return json({ ok: false, durum: "sinir", sahne_i: i }, 200, origin);
  const deg0 = Number.isInteger(atama[`klip_deg_${i}`]) && atama[`klip_deg_${i}`] > 0 ? atama[`klip_deg_${i}`] : 0;
  // 1) sayfa + sayaç ayrılır (koşullu; eşzamanlı ikinci istek 409)
  // alan yok/bozuk koşulu JS hamOk'un SQL karşılığı: bağlı sayı REAL (2.0) olarak da yazılabilir (JSON.parse → 2, Number.isInteger)
  const SV = `json_extract(atama, ${SK})`;
  const kosul = hamOk ? ` AND ${SV} = ?`
    : ` AND NOT coalesce(json_type(atama, ${SK}) IN ('integer', 'real') AND ${SV} > 0 AND ${SV} = CAST(${SV} AS INTEGER), 0)`;
  const ayir = await db.prepare(`UPDATE aivideo_yaratici SET atama = json_set(atama, ${SK}, ?, ${DK}, coalesce(json_extract(atama, ${DK}), 0) + 1)` + where + kosul)
    .bind(sayfa, ...W, ...(hamOk ? [p0] : [])).run();
  if (!Number(ayir.meta?.changes)) return fail("isleniyor", 409, origin);
  const degGeri = () => db.prepare(`UPDATE aivideo_yaratici SET atama = CASE WHEN coalesce(json_extract(atama, ${DK}), 0) <= 1 THEN json_remove(atama, ${DK}) `
    + `ELSE json_set(atama, ${DK}, json_extract(atama, ${DK}) - 1) END` + where).bind(...W);
  const sayfaGeri = () => db.prepare(`UPDATE aivideo_yaratici SET atama = ${hamOk ? `json_set(atama, ${SK}, ?)` : `json_remove(atama, ${SK})`}` + where + ` AND json_extract(atama, ${SK}) = ?`)
    .bind(...(hamOk ? [p0] : []), ...W, sayfa);
  const day = genDay(), month = day.slice(0, 7);
  // 2) kredi: ilk KLIP_UCRETSIZ başarılı değişim ücretsiz
  let kr = null;
  if (deg0 >= KLIP_UCRETSIZ) {
    const K = krediAyar(env), yon = await yonetimMi(c, uid);
    const { m, off, ek } = await planCounts(db, month, uid, a.user, a.P), mmax = ayTavan(a.P, m.vg, yon);
    // 23.12: önce plan kredisi, bitince ek hak bakiyesi (hak-ek.js)
    const hk = hakKalemleri({ month, uid, kind: "vg", inc: KLIP_KREDI, m: m.vg, off: off.vg, mmax, ek: ek.vg, sinirsiz: yon });
    const r = hk ? await reserve(db, day, hk.kalemler) : { ok: false };
    if (!r.ok) {
      await db.batch([degGeri(), sayfaGeri()]);
      return fail("kredi_yetersiz", 402, origin, { kind: "video_gorsel", gerek: KLIP_KREDI * K.birim, kalan_kredi: ayKalan(mmax, m.vg, ek.vg) * K.birim });
    }
    kr = { K, kalan: ayKalan(mmax, r.n.mo + off.vg, ekSonra(r, ek.vg)), kalemler: hk.kalemler };
  }
  const krediIade = async () => {
    if (!kr) return;
    try { await db.batch(decr(db, day, kr.kalemler)); } catch (e) { console.log("klip kredi iade", e?.message?.slice(0, 80)); }
  };
  const oran = Object.hasOwn(STOCK_ASPECT, atama.oran) ? atama.oran : "9:16";
  const go = Array.isArray(atama.go) ? atama.go : [];
  const sorgu = sorguTemiz(typeof atama.klip_sorgu === "string" ? atama.klip_sorgu : "", brifYasak(go)) || klipSorgu([...go, x.gorsel, x.metin]);
  const { videolar, durum } = await klipAra(c, { uid, day, sorgu, oran, sayfa });
  if (durum !== "ok") {
    await db.batch([degGeri(), sayfaGeri()]);
    await krediIade();
    return durum === "kota" ? fail("daily_limit", 429, origin, { scope: "klip" }) : fail("busy", 503, origin, { scope: "klip" });
  }
  const kullanilan = new Set(klipListe(atama).map(k => k.id));
  // F16: aynı videoyu paylaşan sahne grubu birlikte değişir (farklı video sayısı ≤KLIP_MAX kalır; her sahne kendi bas kayığını korur).
  // Kişili klip yalnız gruptaki HİÇBİR sahnede rakam/iddia yoksa; süre önceliği grubun toplam süresine göre.
  const grup = klipListe(atama).filter(k => k.id === eski.id).map(k => k.sahne_i);
  if (!grup.includes(i)) grup.push(i);
  const gs = grup.map(j => s.find(y => y && y.sahne_i === j) || (j === i ? x : null));
  const kisiOk = eski.kisi === true && !gs.some(y => y && klipIddia(y)), sure = gs.reduce((t, y) => t + (Number(y?.sure) || 0), 0);
  const aday0 = [], ekran = new Set(), yedek = new Set();
  const konu = klipKonu(sorgu, S_klip(atama, brifYasak(go)));  // F14-7: değiştirmede de alakasız klip verilmez
  for (const v of videolar) {
    const al = kullanilan.has(v?.id) ? "ret" : klipAlaka(v, konu);
    if (al === "ret") continue;
    const o = klipOut(v, oran);
    if (o && (!o.kisi || kisiOk) && !aday0.some(y => y.id === o.id)) { aday0.push(o); if (klipEkran(v)) ekran.add(o.id); if (al === "bilinmez") yedek.add(o.id); }
  }
  // F14-5b: ekran/klavye kısa adlı adaylar sona (eleme yok); F14-7: bilinmez (başlıksız) adaylar uygunlardan sonra, son çare
  const ana = ekranSona(aday0.filter(y => !yedek.has(y.id)), ekran), son = ekranSona(aday0.filter(y => yedek.has(y.id)), ekran);
  const yeni = ana.find(y => y.sure >= sure) || ana[0] || son.find(y => y.sure >= sure) || son[0] || null;
  if (!yeni) {
    await degGeri().run();  // sayfa ilerlemiş kalır
    await krediIade();
    return json({ ok: false, durum: "yok", sahne_i: i }, 200, origin);
  }
  // yollar JS'de tamsayı j ile kurulur; tek deyim (grup birlikte yazılır)
  const yaz = grup.map(j => { const b = Number(atama[`klip_${j}`]?.bas) || 0, k = b > 0 ? { ...yeni, bas: b } : yeni; atama[`klip_${j}`] = k; return [j, k]; });
  await db.prepare(`UPDATE aivideo_yaratici SET atama = json_set(atama, ${yaz.map(([j]) => `'$.klip_${j}', json(?)`).join(", ")})` + where)
    .bind(...yaz.map(([, k]) => JSON.stringify(k)), ...W).run();
  return json({
    ok: true, sahne_i: i, klip: klipListe(atama), charged: !!kr, ucretsiz_kalan: Math.max(0, KLIP_UCRETSIZ - deg0 - 1),
    ...(kr ? { kredi: { harcanan: KLIP_KREDI * kr.K.birim, kalan: kr.kalan * kr.K.birim } } : {}),
  }, 200, origin);
}

// F14-5 inceleme (F3): taslaktan/geçmişten yeniden açılışta, sayfa yenilemede ve Geliştir çocuğunda klipler istemcide yoktur (yalnız plan
// yanıtı taşır). Hafif okuma: satırdaki geçerli klip_<i> listesi + sahnenin plan sorgusu (atama.s[].klip; istemci aynı dizinde aynı sorgu
// duran sahneyi eşler, düzenlemeyle kaymış filmde yanlış sahneye video binmez). Kapı klipAcik ile aynı; Pexels, kota ve kredi yok; satır yoksa 404.
// K5: gövdede kutuphane:true + kütüphane kapısı (kutuphaneKapi) açıksa satırdaki { kaynak:"varlik" } kayıtları da döner — tüketim anında
// yeniden doğrulanmış (sahiplik + site + hazir + tür; silinen/kapanan varlık dönmez) { sahne_i, kaynak:"varlik", id, tur }; sorgu yalnız
// Pexels kayıtları için. Pexels kapısı kapalı olsa da varlık okunur (iki kapı da kapalıysa 404). Varlık kaydı yoksa yanıt K5 öncesiyle bayt bayt aynı.
export async function klipOku(c, a) {
  const { body, origin } = c, uid = a.user.id;
  const pex = await klipAcik(c, uid), kut = body.kutuphane === true && await kutuphaneKapi(c, a.user, a.site);
  if (!pex && !kut) return fail("not_found", 404, origin);
  if (typeof body.proje_id !== "string" || !PROJE_RE.test(body.proje_id)) return fail("bad_input", 400, origin, { field: "proje_id" });
  const sat = await klipSatir(c, uid, body.proje_id);
  if (!sat) return fail("not_found", 404, origin);
  const klip = pex ? klipListe(sat.atama) : [], sorgu = {}, S = Array.isArray(sat.atama.s) ? sat.atama.s : [];
  for (const r of klip) { const x = S.find(y => y && y.sahne_i === r.sahne_i); if (typeof x?.klip === "string" && x.klip) sorgu[r.sahne_i] = x.klip.slice(0, 200); }
  const vk = kut ? await varlikKlipDogrula(c, uid, a.site, varlikListe(sat.atama), true) : [];
  return json({ ok: true, klip: vk.length ? [...klip, ...vk].sort((x, y) => x.sahne_i - y.sahne_i) : klip, sorgu }, 200, origin);
}

// Satırdaki biçimce geçerli varlık kayıtları [{ sahne_i, id }] (anahtar taraması klipListe ile aynı); sahiplik varlikKlipDogrula'da.
export function varlikListe(atama) {
  const o = [];
  for (const k of Object.keys(atama || {})) {
    const m = /^klip_([0-9]+)$/.exec(k);
    if (m && varlikKlipGecerli(atama[k])) o.push({ sahne_i: Number(m[1]), id: atama[k].id });
  }
  return o.sort((x, y) => x.sahne_i - y.sahne_i);
}
