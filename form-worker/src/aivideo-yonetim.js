// F10 U4: serbest metinden yapısal istek ("hızlı, 5 sahne, rakam vurgulu") → yonetim alanları. Deterministik, LLM çağrısı yok.
// Yalnız kurguyu anlatan kalıplar sayılır: kelime tek başına bir bölümse ("hızlı,") ya da kurgu sözcüğüne bitişikse ("hızlı kurgu").
// "Hızlı teslimat" ya da "müşteri odaklı hizmet" içeriktir, alan üretmez. Çıktı ham: çağıran yonetimTemizle'den geçirir;
// formda açıkça seçilen alan buradakini ezer.
const SAYI = { dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const KURGU = "(?:tempo|ritim|ritm|kurgu|akis|gecis|video|film|anlatim|kesme|pace|paced|pacing|cuts?|edit|editing|rhythm|transitions?)";
const TEMPO = { hizli: "hizli|yuksek|seri|fast|quick|high", orta: "orta|medium", sakin: "sakin|yavas|agir|dusuk|calm|slow|low" };
const TEMPO_TEK = { hizli: "hizli|tempolu|fast|fast-paced|quick", orta: "orta tempolu|medium paced", sakin: "sakin|yavas|calm|slow|slow-paced" };
const TONLAR = { ciddi: "ciddi|serious", samimi: "samimi|friendly|warm", enerjik: "enerjik|energetic", ilham: "ilham verici|ilham veren|inspiring|inspirational" };
const VURGU = { rakam: "rakam|sayi|numbers?|data", urun: "urun|product", fiyat: "fiyat|price|pricing", musteri: "musteri|customer", cta: "cta|cagri" };

// küçük harf + aksansız (I/İ/ı → i): TR ve EN tek kalıpla
const katla = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/̇/g, "").replace(/ı/g, "i");
const ilk = (tablo, dene) => Object.keys(tablo).find(k => dene(tablo[k])) || null;

export function yonetimMetinden(metin) {
  if (typeof metin !== "string" || !metin) return null;
  const m = katla(metin), bolum = m.split(/[,;:.!?\n()]+/).map(x => x.trim()).filter(Boolean), o = {};
  const var_ = re => new RegExp(`(?:^|[^a-z0-9])(?:${re})`).test(m);
  const tek = re => bolum.some(b => new RegExp(`^(?:cok |biraz |very |a bit )?(?:${re})(?: olsun| bir video| video)?$`).test(b));

  const s = m.match(/(?:^|[^\d.,a-z])(\d{1,2})[ -]?(?:sahne|scene)/) || m.match(new RegExp(`(?:^|[^a-z])(${Object.keys(SAYI).join("|")})[ -](?:sahne|scene)`));
  if (s) o.sahne_sayisi = SAYI[s[1]] || Number(s[1]);

  const tempo = ilk(TEMPO_TEK, tek) || ilk(TEMPO, re => var_(`(?:${re})[ -](?:bir )?${KURGU}`));
  if (tempo) o.tempo = tempo;
  const ton = ilk(TONLAR, tek) || ilk(TONLAR, re => var_(`(?:${re}) (?:bir )?(?:ton|anlatim|dil|uslup|tone|voice)(?![a-z]*[0-9])`));
  if (ton) o.ton = ton;

  const vurgu = Object.keys(VURGU).filter(k => {
    const re = `(?:${VURGU[k]})`;
    return var_(`${re}(?:lar|ler|a|e|ya|i|u)? (?:vurgu|on planda|one cik)`) || var_(`${re}[ -](?:emphasis|focus(?:ed)?(?![a-z])|driven|led(?![a-z]))`)
      || var_(`(?:emphasi[sz]e|highlight|focus on) (?:the )?${re}`) || bolum.some(b => new RegExp(`^${re} odakli$`).test(b));
  });
  if (vurgu.length) o.vurgu = vurgu;

  if (var_("(?:soruyla|soru ile) (?:basla|acil|gir)|(?:open|start|begin)s? with a question")) o.acilis = "soru";
  else if (var_("(?:rakamla|rakam ile|sayiyla|sayi ile) (?:basla|acil|gir)|(?:open|start|begin)s? with a (?:number|stat)")) o.acilis = "rakam";
  else if (var_("sert (?:bir )?(?:acilis|giris|basla)|(?:hard|bold) (?:open|opening|start)(?![a-z])")) o.acilis = "sert";
  if (var_("(?:cta|cagri|cagriyla)(?: ile)? (?:bit|kapan|sonlan)|(?:end|close|finish)(?:es|s)? with a (?:cta|call to action)")) o.kapanis = "cta";
  else if (var_("sessiz (?:bir )?(?:kapanis|bitis|final)|sessizce bit|(?:quiet|silent) (?:ending|close|outro)")) o.kapanis = "sessiz";
  return Object.keys(o).length ? o : null;
}
