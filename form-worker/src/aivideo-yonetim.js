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
});
