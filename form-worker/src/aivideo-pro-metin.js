// vpux216 (GX3.4; G13b'nin kısıta uyan yolu) — Viral Pro "Metni düzelt": ücretsiz, LLM'siz metin düzeltmesi.
//   POST /gen/aivideo/pro/metin { is_id, metinler: [{ yol, metin }] } → { ok, is_id, duzenlendi, metin_ozgun: { yol: n }, metinler }
// Yalnız kaydeder: LLM çağrısı yok, ücret yok, hak/adet/rezerv yok, llm_usage'e yazılmaz. Göç yok. Sahiplik isYukle ile (başkasının işi
// ve olmayan iş 404, varlığı sızmaz); yalnız bitmiş iş (bitti/taslak, denetim taslağı hariç: onun metni hiç istemciye gitmez, Y4) → 409.
// Proje JSON'unda YALNIZ ekran metinleri değişir (durum, puan, sahne kodu, süre, yapı aynı):
//   baslik · sahneler.i.metinler.j.metin · secenekler.i.etiket · karakterler.i.ad
// Sınır: alanın şema üst sınırı ile özgün uzunluk × 1,15'in (yukarı yuvarlanır) küçüğü (kod noktası). Özgün = ilk düzeltmeden önceki
// metin (girdi.metin.ozgun; sonraki düzeltmeler sınırı büyütmez). Metin güvenliği yönetmen çıktısıyla aynı kural (proDenetle →
// metinDenetle + YASAK listesi + biçim kuralları): düzeltmeden SONRA çıkan yeni ihlal (yol+kod) 400 bad_input { field: "metin", yol, kod }.
// Düzeltmeden önce zaten var olan ihlal (kural sonradan sıkılaştıysa) düzeltmeyi engellemez.
// Özgün metinler girdi.metin.ozgun'da tutulur (yalnız değişen yollar): bütün yollar özgününe dönerse kayıt kalkar ve iş "düzenlenmemiş"
// sayılır (Kalite kontrolü etiketi yeniden doğru olur). Saklama ve silmede girdi yalnız {bicim, dil, sure_sn, revize.kaynak} olarak yeniden
// kurulur (generate.js PRO_GIRDI): bu alan kendiliğinden düşer. Yazım iyimser kilitle (eski proje metni eşleşmeli): arada silinen iş 404,
// değişen iş 409 durum. CPU: ≤16 KB proje iki kez proDenetle (doğrusal) + bir JSON.parse/stringify.

import { json, fail } from "./generate.js";
import { noTable, nesne } from "./aivideo-pro.js";
import { proOn, isYukle, projeOku } from "./aivideo-pro-is.js";
import { proDenetle, PRO_SINIR } from "./aivideo-pro-sema.js";

export const METIN_DURUM = Object.freeze(["bitti", "taslak"]);
export const METIN_PAY = 1.15;
export const METIN_ALAN_MAX = 420;   // 24 sahne × 16 metin + 16 seçenek + 16 karakter + başlık (üst sınır)
const YOL_RE = /^(?:baslik|secenekler\.(\d{1,2})\.etiket|karakterler\.(\d{1,2})\.ad|sahneler\.(\d{1,2})\.metinler\.(\d{1,2})\.metin)$/;
const cp = s => [...s].length;

// Yol → { max (şema sınırı), oku(proje), yaz(proje, v) } ya da null (bilinmeyen/olmayan alan). vpux43: proje verilirse sahne metninin
// şema sınırı rolüne göre: rol "ust" (saat ya da etiket hapı) UST_MAX 24, öteki roller METIN_MAX (vpux42 notu: eskiden ust de 120'ye dek
// kabul edilip ancak proDenetle'de reddediliyordu; artık sınır baştan 24, istemci aynı kuralla sayar).
export function metinAlan(yol, proje) {
  const m = typeof yol === "string" ? YOL_RE.exec(yol) : null;
  if (!m) return null;
  if (yol === "baslik") return { max: PRO_SINIR.BASLIK_MAX, oku: p => p?.baslik, yaz: (p, v) => { p.baslik = v; } };
  if (m[1] !== undefined) { const i = +m[1]; return { max: PRO_SINIR.SECENEK_ETIKET_MAX, oku: p => p?.secenekler?.[i]?.etiket, yaz: (p, v) => { p.secenekler[i].etiket = v; } }; }
  if (m[2] !== undefined) { const i = +m[2]; return { max: PRO_SINIR.AD_MAX, oku: p => p?.karakterler?.[i]?.ad, yaz: (p, v) => { p.karakterler[i].ad = v; } }; }
  const i = +m[3], j = +m[4], ust = proje?.sahneler?.[i]?.metinler?.[j]?.rol === "ust";
  return { max: ust ? PRO_SINIR.UST_MAX : PRO_SINIR.METIN_MAX, oku: p => p?.sahneler?.[i]?.metinler?.[j]?.metin, yaz: (p, v) => { p.sahneler[i].metinler[j].metin = v; } };
}
// Sınır: min(şema, ⌈özgün × 1,15⌉) — tamsayı aritmetiğiyle (20 × 1,15 = 22,999… kayan nokta hatası yok)
export const metinSinir = (ozgunN, max) => Math.min(max, Math.max(1, Math.floor((ozgunN * 115 + 99) / 100)));

const ihlalAnahtar = h => `${h.yol}|${h.kod}`;
const opt = p => ({ bicim: p?.bicim, dil: p?.dil });

export async function proMetinRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a } = on, { body, origin } = c;
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  const L = body.metinler;
  if (!Array.isArray(L) || L.length < 1 || L.length > METIN_ALAN_MAX) return fail("bad_input", 400, origin, { field: "metinler" });
  const y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  const is = y.is;
  if (!METIN_DURUM.includes(is.durum) || (is.durum === "taslak" && is.taslak_neden === "denetim")) return fail("durum", 409, origin, { durum: is.durum });
  const proje = projeOku(is);
  if (!proje) return fail("durum", 409, origin, { durum: is.durum });
  let g = null;
  try { g = JSON.parse(is.girdi || "null"); } catch { g = null; }
  const eskiOzgun = nesne(g?.metin?.ozgun) ? g.metin.ozgun : {};
  const yeni = JSON.parse(is.proje);
  const gorulen = new Set(), degisen = [];
  for (const x of L) {
    const al = nesne(x) ? metinAlan(x.yol, proje) : null;
    if (!al || gorulen.has(x.yol)) return fail("bad_input", 400, origin, { field: "yol", ...(nesne(x) && typeof x.yol === "string" && { yol: x.yol.slice(0, 40) }) });
    gorulen.add(x.yol);
    const simdi = al.oku(proje);
    if (typeof simdi !== "string") return fail("bad_input", 400, origin, { field: "yol", yol: x.yol });
    if (typeof x.metin !== "string") return fail("bad_input", 400, origin, { field: "metin", yol: x.yol, kod: "tur" });
    const v = x.metin.normalize("NFC");
    const oz = typeof eskiOzgun[x.yol] === "string" ? eskiOzgun[x.yol] : simdi;
    const max = metinSinir(cp(oz), al.max), n = cp(v);
    if (n > max) return fail("bad_input", 400, origin, { field: "metin", yol: x.yol, kod: "uzun", max, n });
    if (v.trim() === "") return fail("bad_input", 400, origin, { field: "metin", yol: x.yol, kod: "bos" });
    if (v === simdi) continue;
    al.yaz(yeni, v);
    degisen.push({ yol: x.yol, oz, v });
  }
  if (!degisen.length) return json(yanitGovde(is.is_id, eskiOzgun, proje, []), 200, origin);
  // yeni ihlal = düzeltmeden sonra çıkan (yol, kod); öncesinde olanlar sayılmaz
  const once = new Set(proDenetle(proje, opt(proje)).hatalar.map(ihlalAnahtar));
  const yeniHata = proDenetle(yeni, opt(proje)).hatalar.find(h => !once.has(ihlalAnahtar(h)));
  if (yeniHata) return fail("bad_input", 400, origin, { field: "metin", yol: yeniHata.yol, kod: yeniHata.kod, ...(yeniHata.max && { max: yeniHata.max }) });
  // özgünler: ilk düzeltmedeki metin kalır; özgününe dönen yol kayıttan düşer
  const ozgun = { ...eskiOzgun };
  for (const d of degisen) { if (d.v === d.oz) delete ozgun[d.yol]; else if (!(d.yol in ozgun)) ozgun[d.yol] = d.oz; }
  for (const k of Object.keys(ozgun)) { const al = metinAlan(k); if (!al || al.oku(yeni) === ozgun[k]) delete ozgun[k]; }
  const duz = Object.keys(ozgun).length ? JSON.stringify({ zaman: Date.now(), ozgun }) : null;
  let w;
  try {
    // iyimser kilit: okuma ile yazım arasında proje değiştiyse ya da iş silindiyse yazılmaz
    w = await c.db.prepare(`UPDATE aivideo_pro_is SET proje = ?,
        girdi = CASE WHEN ? IS NULL THEN json_remove(CASE WHEN json_valid(girdi) THEN girdi ELSE '{}' END, '$.metin')
          ELSE json_set(CASE WHEN json_valid(girdi) THEN girdi ELSE '{}' END, '$.metin', json(?)) END
      WHERE is_id = ? AND kullanici = ? AND durum IN ('bitti', 'taslak') AND proje = ?`)
      .bind(JSON.stringify(yeni), duz, duz, is.is_id, a.user.id, is.proje).run();
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (Number(w?.meta?.changes) !== 1) {
    const hala = await c.db.prepare("SELECT 1 AS x FROM aivideo_pro_is WHERE is_id = ? AND kullanici = ? AND durum != 'silindi'").bind(is.is_id, a.user.id).first();
    return hala ? fail("durum", 409, origin) : fail("not_found", 404, origin);
  }
  return json(yanitGovde(is.is_id, ozgun, yeni, degisen), 200, origin);
}

// metin_ozgun: düzeltilmiş yolların özgün uzunluğu (istemci sınırı aynı kuralla kurar; özgün metnin kendisi dönmez)
export const ozgunBoy = ozgun => Object.fromEntries(Object.entries(nesne(ozgun) ? ozgun : {}).filter(([k, v]) => metinAlan(k) && typeof v === "string").map(([k, v]) => [k, cp(v)]));
function yanitGovde(isId, ozgun, proje, degisen) {
  const ob = ozgunBoy(ozgun);
  return { ok: true, is_id: isId, duzenlendi: Object.keys(ob).length > 0, metin_ozgun: ob, metinler: degisen.map(d => ({ yol: d.yol, metin: metinAlan(d.yol).oku(proje) })) };
}
