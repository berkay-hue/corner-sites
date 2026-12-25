// Kütüphane deposunun (R2 bağlaması VARLIK, kova smc-varlik) TEK kapısı: env.VARLIK'e put/get/delete yalnız buradan geçer
// (varlik-depo.test.mjs kaynak taraması başka dosyada doğrudan çağrıyı yakalar).
// Şifreleme (göç 0054, marka_varlik.sifre = 1): R2 SSE-C. Her nesne hesaba özgü 256 bit anahtarla yazılır/okunur; anahtar
// saklanmaz, her istekte ana sırdan türetilir: HMAC-SHA256(VARLIK_ANAHTAR, "smc-varlik|v1|<user_id>|<site>") → 64 hex.
// R2 anahtarı yalnız istek boyunca kullanır, nesnenin yanında tutmaz; doğru anahtar gelmeden nesne okunamaz (başka hesabın
// anahtarıyla okuma R2'de hata verir). Silme anahtarsız çalışır (hesap silme, temizlik).
// VARLIK_ANAHTAR (wrangler secret, 64 hex = 32 bayt) yoksa ya da biçimi bozuksa şifreli yazma/okuma KAPALI kalır: anahtar
// isteyen her çağrı DepoHazirDegil atar → uçlar 503 not_ready. Şifresiz eski nesneler (sifre = 0) anahtarsız okunmaya devam eder.
// Ana sır ve türetilen anahtar hiçbir yanıta, kayda (console.log), istemciye ya da AI istemine girmez.
const HEX64 = /^[0-9a-f]{64}$/;
const enc = new TextEncoder();
const hexOf = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, "0")).join("");
const bytesOf = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));

export class DepoHazirDegil extends Error {
  constructor() { super("not_ready"); this.name = "DepoHazirDegil"; }
}

// İçe aktarılmış HMAC anahtarı modül düzeyinde saklanır (isolate başına bir kez; ücretsiz plan 10 ms CPU). Ana sır değişirse yenilenir.
let onbellek = null;
const anaAnahtar = env => {
  const ham = String(env?.VARLIK_ANAHTAR ?? "").trim().toLowerCase();
  if (!HEX64.test(ham)) return null;
  if (onbellek?.ham !== ham) {
    onbellek = { ham, k: crypto.subtle.importKey("raw", bytesOf(ham), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]) };
    onbellek.k.catch(() => { onbellek = null; });
  }
  return onbellek.k;
};

// Şifreli depo kullanılabilir mi (ana sır var ve biçimi doğru)
export const sifreHazir = env => HEX64.test(String(env?.VARLIK_ANAHTAR ?? "").trim().toLowerCase());

// Hesabın (user_id + site) nesne anahtarı: 64 hex. Ana sır yoksa DepoHazirDegil.
export async function hesapAnahtar(env, uid, site) {
  const k = anaAnahtar(env);
  if (!k) throw new DepoHazirDegil();
  return hexOf(await crypto.subtle.sign("HMAC", await k, enc.encode(`smc-varlik|v1|${uid}|${site}`)));
}

// Satırın nesneleri için anahtar: sifre = 1 → sahibinin (satırın user_id + site) anahtarı; 0 → undefined (eski düz nesne)
export const satirAnahtar = (env, uid, site, sifre) => (Number(sifre) === 1 ? hesapAnahtar(env, uid, site) : Promise.resolve(undefined));

// put: sk varsa SSE-C ile şifreli yazılır. meta (vpux36, isteğe bağlı): R2 customMetadata (yalnız Viral Pro geçici temas sayfası özeti;
// Kütüphane çağrıları vermez, onların yazımı aynen)
export const depoYaz = (env, key, body, mime, sk, meta) =>
  env.VARLIK.put(key, body, { httpMetadata: { contentType: mime }, ...(sk && { ssecKey: sk }), ...(meta && { customMetadata: meta }) });

// get: range { offset, length } isteğe bağlı; sk şifreli nesne için zorunlu, düz nesnede verilmemeli
export const depoOku = (env, key, { range, sk } = {}) => {
  const o = { ...(range && { range }), ...(sk && { ssecKey: sk }) };
  return Object.keys(o).length ? env.VARLIK.get(key, o) : env.VARLIK.get(key);
};

// delete: tek anahtar ya da dizi (≤1000); SSE-C anahtarı gerekmez
export const depoSil = (env, keys) => env.VARLIK.delete(keys);

// list (vpux36): ön ekli listeleme { prefix, limit, cursor } — yalnız Viral Pro geçici temas sayfası temizliği (gecici/avpro/; Kütüphane
// anahtarları v/<uid>/… bu ön eke girmez). SSE-C anahtarı gerekmez (yalnız anahtar ve yükleme zamanı okunur).
export const depoListe = (env, o) => env.VARLIK.list(o);
