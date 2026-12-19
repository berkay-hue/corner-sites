// F10 U4: serbest metinden yapısal istek ("hızlı, 5 sahne, rakam vurgulu") → yonetim alanları. Deterministik, LLM çağrısı yok.
// Yalnız kurguyu anlatan kalıplar sayılır. Tek başına sıfat bölümü ("hızlı," / "samimi," / "müşteri odaklı,") reklam metninde de
// geçtiği için ancak yanında açık bir kurgu bölümü varsa ("5 sahne", "rakam vurgulu") ya da metnin son cümlesi yalnız bu
// sıfatlardan oluşuyorsa sayılır. Kuşkuda alan üretilmez: yanlış kural, hiç kural olmamasından kötüdür. Çıktı ham: çağıran
// yonetimTemizle'den geçirir; formda açıkça seçilen alan buradakini ezer.
const SAYI = { dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
// KESIN her yerde kurgudur; ZAYIF ("geçiş", "akış", "video") içerikte de geçer: yalnız bölümün sonundaysa sayılır.
const KESIN = "(?:tempo|ritim|ritm|kurgu|anlatim|pacing|rhythm)";
const ZAYIF = "(?:akis|gecis|video|film|kesme|pace|paced|cuts?|edit|editing|transitions?)(?:ler|lar|li|lerle|larla)?(?: (?:video|film|edit|cuts|olsun|istiyorum|hazirla|olustur|yap|please))*$";
const TEMPO = { hizli: "hizli|yuksek|seri|fast|quick|high", orta: "orta|medium", sakin: "sakin|yavas|agir|dusuk|calm|slow|low" };
const TEMPO_TEK = { hizli: "hizli|tempolu|fast|fast-paced|quick", orta: "orta tempolu|medium paced", sakin: "sakin|yavas|calm|slow|slow-paced" };
const TONLAR = { ciddi: "ciddi|serious", samimi: "samimi|friendly|warm", enerjik: "enerjik|energetic", ilham: "ilham verici|ilham veren|inspiring|inspirational" };
const VURGU = { rakam: "rakam|sayi|numbers?|data", urun: "urun|product", fiyat: "fiyat|price|pricing", musteri: "musteri|customer", cta: "cta|cagri" };

// küçük harf + aksansız (I/İ/ı → i): TR ve EN tek kalıpla
const katla = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/̇/g, "").replace(/ı/g, "i");
const ilk = (tablo, dene) => Object.keys(tablo).find(k => dene(tablo[k])) || null;

const ONCE = "(?:^|[^a-z0-9])";
const RAKAM_SAHNE = new RegExp("(?:^|[^\\d.,a-z])(\\d{1,2})[ -]?(?:sahne|scene)(.*)");
const YAZI_SAHNE = new RegExp(`(?:^|[^a-z])(${Object.keys(SAYI).join("|")})[ -](?:sahne|scene)(.*)`);
// "6 sahneli tiyatro sezonu", "3 scenes from our play" içeriktir; "6 sahneli video", "altı sahnelik tanıtım", "5 sahne olsun" istektir
const SAHNE_ICERIK = /^(?:l[iı]|lik) (?!(?:bir |kisa |dikey )*(?:video|film|tanitim|reklam|reels|kurgu|anlatim|hikaye|animasyon|olsun))|^s? (?:from|of|in|play)(?![a-z])|^(?:miz|si |nin )|(?:tiyatro|theat|oyunu)/;

const ACILIS = {
  soru: "(?:soruyla|soru ile) (?:basla|acil|gir)|(?:open|start|begin)s? with a question",
  rakam: "(?:rakamla|rakam ile|sayiyla|sayi ile) (?:basla|acil|gir)|(?:open|start|begin)s? with a (?:number|stat)",
  sert: "sert (?:bir )?(?:acilis|giris|basla)|(?:hard|bold) (?:open|opening|start)(?![a-z])",
};
const KAPANIS = {
  cta: "(?:cta|cagri|cagriyla)(?: ile)? (?:bit|kapan|sonlan)|(?:end|close|finish)(?:es|s)? with a (?:cta|call to action)",
  sessiz: "sessiz (?:bir )?(?:kapanis|bitis|final)|sessizce bit|(?:quiet|silent) (?:ending|close|outro)",
};
const ucAl = (tablo, b) => ilk(tablo, re => new RegExp(`${ONCE}(?:${re})`).test(b));

function sahneSayisi(b) {
  const s = b.match(RAKAM_SAHNE) || b.match(YAZI_SAHNE);
  return s && !SAHNE_ICERIK.test(s[2]) ? SAYI[s[1]] || Number(s[1]) : null;
}

export function yonetimMetinden(metin) {
  if (typeof metin !== "string" || !metin) return null;
  const m = katla(metin), o = {};
  const cumle = m.split(/[.!?\n]+/).map(c => c.split(/[,;:()]+/).map(x => x.trim()).filter(Boolean)).filter(c => c.length);
  const tekMi = (b, re) => new RegExp(`^(?:cok |biraz |very |a bit )?(?:${re})(?: olsun| bir video| video)?$`).test(b);

  const tempoYap = b => ilk(TEMPO, re => new RegExp(`${ONCE}(?:${re})[ -](?:bir )?(?:${KESIN}|${ZAYIF})`).test(b));
  const tonYap = b => ilk(TONLAR, re => new RegExp(`${ONCE}(?:${re}) (?:bir )?(?:ton|anlatim|dil|uslup|tone|voice)(?![a-z]*[0-9])`).test(b));
  const vurguYap = b => Object.keys(VURGU).filter(k => {
    const re = `(?:${VURGU[k]})`;
    return new RegExp(`${ONCE}${re}(?:lar|ler|a|e|ya|i|u)? (?:vurgu|on planda|one cik)`).test(b) || new RegExp(`${ONCE}${re}[ -](?:emphasis|focus)$`).test(b)
      || new RegExp(`^(?:please |and )?(?:emphasi[sz]e|highlight|focus on) (?:the |our )?${re}s?(?:$| and )`).test(b);
  });
  const tekAl = b => ({
    tempo: ilk(TEMPO_TEK, re => tekMi(b, re)), ton: ilk(TONLAR, re => tekMi(b, re)),
    vurgu: Object.keys(VURGU).filter(k => new RegExp(`^(?:${VURGU[k]})(?: odakli|[ -]focused)$`).test(b)),
  });

  const yaz = (tempo, ton, vurgu) => {
    if (tempo && !o.tempo) o.tempo = tempo;
    if (ton && !o.ton) o.ton = ton;
    if (vurgu.length) o.vurgu = Object.keys(VURGU).filter(k => vurgu.includes(k) || (o.vurgu || []).includes(k));
  };
  const tekler = [];
  cumle.forEach((c, ci) => {
    const tur = c.map(b => {
      const n = sahneSayisi(b), tempo = tempoYap(b), ton = tonYap(b), vurgu = vurguYap(b), t = tekAl(b);
      if (n !== null && !o.sahne_sayisi) o.sahne_sayisi = n;
      yaz(tempo, ton, vurgu);
      return n !== null || tempo || ton || vurgu.length || ucAl(ACILIS, b) || ucAl(KAPANIS, b) ? "acik" : t.tempo || t.ton || t.vurgu.length ? t : null;
    });
    // yan yana gelen kurgu bölümleri bir küme: kümede açık istek varsa ya da küme son cümlenin tamamıysa sıfatlar da sayılır
    for (let i = 0; i < tur.length; i++) {
      if (!tur[i]) continue;
      let j = i;
      while (j < tur.length && tur[j]) j++;
      const kume = tur.slice(i, j);
      if (kume.includes("acik") || (kume.length === tur.length && ci === cumle.length - 1)) tekler.push(...kume.filter(t => t !== "acik"));
      i = j;
    }
  });
  for (const t of tekler) yaz(t.tempo, t.ton, t.vurgu);

  const ac = ucAl(ACILIS, m), kp = ucAl(KAPANIS, m);
  if (ac) o.acilis = ac;
  if (kp) o.kapanis = kp;
  return Object.keys(o).length ? o : null;
}

// F11b maliyet etiketleri: llm_usage.feature → yönetim Maliyet sekmesindeki ad (TR/EN). Hepsi 'aivideo_' önekli olduğu için günlük
// AI video tavanına (TAVAN_SQL, LIKE 'aivideo\_%') kendiliğinden girer. Benzerini yap ayrı ölçülmez: plan() üzerinden
// aivideo_plan satırına yazılır (çocuk proje yeni bir plandır). Yeni bir olcum(c, "aivideo_…") eklenirse buraya da eklenir
// (aivideo-yonetim.test.mjs › "maliyet etiketleri her aivideo ölçümünü kapsar").
export const MALIYET_ETIKET = Object.freeze({
  aivideo_plan: { tr: "AI video planı", en: "AI video plan" },
  aivideo_revize: { tr: "AI video revize", en: "AI video revision" },
  aivideo_istem: { tr: "AI video istem", en: "AI video prompt" },
  aivideo_sahne: { tr: "AI video özel sahne", en: "AI video custom scene" },
  aivideo_gelistir: { tr: "AI video Geliştir", en: "AI video Improve" },
  aivideo_plan_yar: { tr: "AI video yaratıcı plan", en: "AI video creative plan" },  // F11c §2.6 (olcum A4'te, aivideo.js)
  aivideo_plan_viral: { tr: "AI video viral planı", en: "AI video viral plan" },  // F18-3 A1 (aivideo.js)
  aivideo_viral_hakem: { tr: "AI video viral kanca hakemi", en: "AI video viral hook judge" },  // F18-3 A1 (aivideo-viral-kanca.js)
  aivideo_viralpuan: { tr: "AI video viral puanı (deneysel)", en: "AI video viral score (experimental)" },  // F18-4 (aivideo-viral-puan.js)
});

// ---- F11c §2.6 yaratıcı maliyet raporu (göç yok) ----
// Yönetim > Maliyet "Yaratıcı" kartının verisi (platform.js smcAdminCost → yaratici). ?1 başlangıç günü (YYYY-MM-DD, İstanbul),
// ?2 aynı günün 00:00 TR saati epoch ms (aivideo_sahne_kod'da day kolonu yok, created_at ms). tekrar = sahne çağrısı (llm_usage.n)
// − planlanan ayrı sahne; gen_usage avsd sayaçları rapor kaynağı DEĞİL (özet anahtar, busy'de geri alınır). Yalnız yönetim
// ucunda koşar, CPU kapısındaki yollara girmez. Fiyatsız llm_usage satırı JOIN'de düşer (usd ve cagri_sahne fiyatlı satırlardır).
export const YARATICI_MALIYET_SQL = `WITH fiyat AS (
  SELECT l.feature, l.n,
         (l.tok_in*p.in_per_m + l.tok_out*p.out_per_m + l.cache_read*p.cr_per_m + l.cache_w5m*p.cw5_per_m + l.cache_w1h*p.cw1h_per_m)/1e6 AS usd
  FROM llm_usage l JOIN llm_price p ON p.model = l.model
   AND p.gecerli_gun = (SELECT MAX(q.gecerli_gun) FROM llm_price q WHERE q.model = l.model AND q.gecerli_gun <= l.day)
  WHERE l.day >= ?1 AND l.feature IN ('aivideo_plan_yar','aivideo_sahne')),
maliyet AS (SELECT COALESCE(SUM(CASE WHEN feature='aivideo_plan_yar' THEN usd END),0) AS usd_plan,
                   COALESCE(SUM(CASE WHEN feature='aivideo_sahne' THEN usd END),0)    AS usd_sahne,
                   COALESCE(SUM(CASE WHEN feature='aivideo_sahne' THEN n END),0)      AS cagri_sahne FROM fiyat),
video AS (SELECT COUNT(*) AS video, COALESCE(SUM(ozel_plan),0) AS sahne, COALESCE(SUM(ozel_hata),0) AS kesin_hata,
                 SUM(CASE WHEN iade > 0 THEN 1 ELSE 0 END) AS iade_video,
                 SUM((SELECT SUM(json_extract(e.value,'$.sure')) FROM json_each(y.atama,'$.s') e)) AS saniye
          FROM aivideo_yaratici y WHERE y.day >= ?1 AND y.ozel_plan > 0),
kod AS (SELECT COUNT(DISTINCT CASE WHEN k.durum = 'cizildi' THEN k.user_id || '|' || k.proje_id || '|' || k.sahne_i END) AS cizilen
        FROM aivideo_sahne_kod k
        WHERE k.kaynak = 'llm' AND k.created_at >= ?2
          AND EXISTS (SELECT 1 FROM aivideo_yaratici y WHERE y.user_id = k.user_id AND y.proje_id = k.proje_id AND y.day >= ?1 AND y.ozel_plan > 0))
SELECT video, sahne, saniye, cagri_sahne, cizilen, iade_video, kesin_hata,
       ROUND((usd_plan + usd_sahne) / NULLIF(video,0), 4)          AS usd_video,
       ROUND(usd_sahne / NULLIF(cizilen,0), 4)                    AS usd_cizilen_sahne,
       ROUND((usd_plan + usd_sahne) / NULLIF(saniye,0), 5)        AS usd_saniye,
       ROUND(1.0 * MAX(cagri_sahne - sahne, 0) / NULLIF(sahne,0), 3) AS tekrar_orani,
       ROUND(1.0 * kesin_hata / NULLIF(sahne,0), 3)               AS kesin_hata_orani,
       ROUND(1.0 * cizilen / NULLIF(sahne,0), 3)                  AS cizim_orani,
       ROUND(1.0 * iade_video / NULLIF(video,0), 3)               AS iade_orani
FROM maliyet, video, kod`;
export const YARATICI_DONEM = Object.freeze([7, 30]);
const TR_OFFSET = 3 * 3600e3;  // generate.js genDay OFFSET (Europe/Istanbul, UTC+3, yaz saati yok)
// bugun (İstanbul günü) dahil son `gun` gün: başlangıç günü + o günün 00:00 TR epoch ms'i
export function yaraticiBas(bugun, gun) {
  const t = Date.parse(bugun + "T00:00:00Z") - (gun - 1) * 864e5;
  return { bas: new Date(t).toISOString().slice(0, 10), ms: t - TR_OFFSET };
}
const SAYI_ALAN = ["video", "sahne", "saniye", "cagri_sahne", "cizilen", "iade_video", "kesin_hata"];
const ORAN_ALAN = ["usd_video", "usd_cizilen_sahne", "usd_saniye", "tekrar_orani", "kesin_hata_orani", "cizim_orani", "iade_orani"];
// → { g7, g30 }: her dönem { gun, bas, sayılar (null → 0), oranlar (payda 0 → null, arayüz "—") }. İki sorgu paralel.
export async function yaraticiMaliyet(db, bugun) {
  const donem = YARATICI_DONEM.map(g => ({ gun: g, ...yaraticiBas(bugun, g) }));
  const sonuc = await Promise.all(donem.map(d => db.prepare(YARATICI_MALIYET_SQL).bind(d.bas, d.ms).all()));
  return Object.fromEntries(donem.map((d, i) => {
    const r = sonuc[i]?.results?.[0] || {}, o = { gun: d.gun, bas: d.bas };
    for (const k of SAYI_ALAN) o[k] = Number(r[k]) || 0;
    for (const k of ORAN_ALAN) o[k] = r[k] == null ? null : Number(r[k]);
    return [`g${d.gun}`, o];
  }));
}
// Kartın dipnotu (§2.6 raporun bilinen sınırları), TR/EN
export const YARATICI_DIPNOT = Object.freeze({
  tr: Object.freeze([
    "Aynı gün yeniden plan, o projenin sayaçlarını sıfırlar; ilk turun LLM maliyeti kalır, video başı USD en çok 2 kata kadar yukarı sapabilir.",
    "LLM kullanımı günlük toplamdır; USD gün ortalamasıdır, videolara tek tek dağıtılmaz.",
    "Özel sahne çağrıları Geliştir ve Benzerini yap sahnelerini de içerir; tekrar oranı bu yüzden biraz yüksek görünebilir.",
    "Kesin hatadan sonra yeniden çizilen sahne iki oranda da sayılabilir; oranların toplamı 1'i geçebilir.",
    "Fiyatı girilmemiş modelin çağrıları USD'ye ve çağrı sayısına girmez.",
  ]),
  en: Object.freeze([
    "A same-day re-plan resets that project's counters; the first round's LLM cost stays, so cost per video can read up to 2x high.",
    "LLM usage is a daily total; USD is a daily average, not split per video.",
    "Custom scene calls include Improve and Make similar scenes, so the retry rate can read a little high.",
    "A scene redrawn after a hard failure can count in both rates; the rates can add up to more than 1.",
    "Calls to a model with no price entered are left out of USD and the call count.",
  ]),
});
