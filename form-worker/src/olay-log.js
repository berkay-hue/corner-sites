// Tek satır yapılandırılmış olay günlüğü (25.12 Editör AI ai_bos teşhisi). İzleme (wrangler tail --format json ya da Workers Logs)
// her satırı JSON olarak okur: { olay: "hata" | "onarim" | …, kod, …alanlar }.
// KİŞİSEL VERİ YOK: yalnız kod, neden, sayı, model ve kısa kod dizgeleri yazılır. Alan adı yasak listedeyse (uid, kullanıcı, e-posta,
// metin, istem, not, istek, ad, ip, anahtar…) ya da değer sayı / mantıksal / kod biçimli dizge değilse (boşluk, @, Türkçe harf, 80+
// karakter) alan YAZILMAZ. Bu yüzden serbest metin, e-posta ya da kimlik yanlışlıkla geçirilse de satıra düşmez.
// CPU: tek JSON.stringify + console.log; yalnız hata / onarım anında çağrılır (olağan istekte maliyet yok).
const KOD_RE = /^[A-Za-z0-9_.:/-]{1,80}$/;
const ALAN_RE = /^[a-z][a-z0-9_]{0,23}$/;
const YASAK_ALAN = /^(uid|user|user_id|userid|kullanici|kullanici_id|eposta|posta|email|mail|metin|text|istem|prompt|not|notu|istek|ad|isim|name|ip|token|anahtar|key|sifre|password|govde|body)$/;

export function olaySatiri(kod, alanlar, olay = "hata") {
  const o = { olay: KOD_RE.test(olay) ? olay : "hata", kod: typeof kod === "string" && KOD_RE.test(kod) ? kod : "gecersiz" };
  if (alanlar && typeof alanlar === "object") {
    for (const [k, v] of Object.entries(alanlar)) {
      if (!ALAN_RE.test(k) || YASAK_ALAN.test(k) || Object.hasOwn(o, k)) continue;
      if (typeof v === "number" && Number.isFinite(v)) o[k] = Math.round(v * 1000) / 1000;
      else if (typeof v === "boolean") o[k] = v;
      else if (typeof v === "string" && KOD_RE.test(v)) o[k] = v;
    }
  }
  return o;
}

// olayLog("ai_bos", { oz: "editor_revize", neden: "degismedi", model: "claude-…", mk: 1 }) → console.log tek satır; satır nesnesini döner
export function olayLog(kod, alanlar, olay = "hata") {
  const o = olaySatiri(kod, alanlar, olay);
  try { console.log(JSON.stringify(o)); } catch { /* günlük yazılamazsa istek etkilenmez */ }
  return o;
}

// Rota anahtarı (kimliksiz): rakam içeren ya da 24 karakterden uzun ya da kod dışı karakterli her parça ":id" olur, sorgu dizgesi atılır.
// "/app/editor/123/ai" → "/app/editor/:id/ai"; "/publish/media/ab12…" → "/publish/media/:id". En çok 8 parça, 80 karakter.
export function yolAnahtar(pathname) {
  const p = String(pathname || "/").split("?")[0].split("/").slice(1, 9)
    .map(s => (/\d/.test(s) || s.length > 24 || !/^[a-z_-]*$/i.test(s) ? ":id" : s));
  return ("/" + p.join("/")).slice(0, 80);
}
