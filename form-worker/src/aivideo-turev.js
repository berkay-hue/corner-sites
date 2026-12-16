// F11b AI Video türev uçları: Geliştir (gelistir), Benzerini yap (benzer), Beğen (begen), Beğendiklerim (begeniler).
// Sahibi B (plan §5). Bu dosya A0 sözleşme commit'inde YER TUTUCU olarak açıldı: bayrak (AIVIDEO_YARATICI) kapalıysa
// 404 not_found, açıksa 501 not_implemented. aivideoRoute (aivideo.js) gövde boyutu (413), trial_ended (403) ve demo (402)
// kapılarını bu işlevlerden ÖNCE uygular; Turnstile/kredi/LLM kararları buradadır.
// Sözleşme (plan §0.3): gelistir/benzer/begen/begeniler(c, a); cocukId(tur, parca) → "t" + sha ilk 31 hex (32 karakter,
// PROJE_RE'ye uyar); turevYaz(db, {...}) → INSERT OR IGNORE 'bekliyor', vg=0 deyimi (batch'e girer). benzer, plan(c, a, v,
// { benzer }) çağırır (aivideo.js). Şema eksikse (0040 yok) uçlar 503 migration_pending döner (semaEksik, aivideo-gorsel-dil.js).
import { fail, sha } from "./generate.js";
import { yaraticiAcik } from "./aivideo-sahne.js";

const yerTutucu = async (c, a) => (await yaraticiAcik(c, a.user.id)) ? fail("not_implemented", 501, c.origin) : fail("not_found", 404, c.origin);

export async function gelistir(c, a) { return yerTutucu(c, a); }
export async function benzer(c, a) { return yerTutucu(c, a); }
export async function begen(c, a) { return yerTutucu(c, a); }
export async function begeniler(c, a) { return yerTutucu(c, a); }

// Çocuk proje kimliği SUNUCUDA türetilir (istemci vermez). sha async olduğu için await ile çağrılır.
export async function cocukId(tur, parca) { return "t" + (await sha(`${tur}|${parca}`)).slice(0, 31); }

export function turevYaz(db, { uid, proje, ebeveyn, tur, day, sahneler = null, istek_boy = null }) {
  return db.prepare("INSERT OR IGNORE INTO aivideo_turev (user_id, proje_id, ebeveyn_id, tur, day, vg, iade, durum, sahneler, istek_boy, created_at) VALUES (?,?,?,?,?,0,0,'bekliyor',?,?,?)")
    .bind(uid, proje, ebeveyn, tur, day, sahneler ?? null, istek_boy ?? null, Date.now());
}
