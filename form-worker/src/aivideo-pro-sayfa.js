// AI Video Pro (F19-6 + F19-7, plan ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.2 d–e, §2.4, §3) — temas sayfası yükleme + eleştiri/yama döngüsü.
//   POST /gen/aivideo/pro/imza  { is_id, tur_no, sha256, kurallar? } → { imza }   (yalnız sıradaki tur; kurallar = tarayıcının ölçümü)
//     vpux44: gövdede onar: 1 (yeni istemci; akis: true ile NDJSON) → kalite kapısı (aivideo-pro-kapi.js): bu turda yeniden yazılan sahne varsa
//     imza yerine { yeniden_ciz: true, onarilan, sahneler } (tarayıcı aynı turu yeni kodla yeniden çizer ve yeniden imza ister); yoksa { imza }.
//   POST /gen/aivideo/pro/sayfa?is=&tur=&imza=[&akis=1]  gövde: ham PNG (≤1,5 MB)  → eleştiri + sunucuda uygulanmış yamalar
// İmza: HMAC-SHA256(is_id|tur_no|sha256), anahtar mevcut GEN_SALT'tan HKDF ile türetilir (yeni secret yok; genEnabled zaten GEN_SALT'ı
// şart koşar). Yükleme yolu ikili gövdeyi JSON'a çevirmez; imza gövdenin gerçek SHA-256'sına bağlıdır (başka/değiştirilmiş PNG 403).
// PNG çözülmez (10 ms CPU): yalnız 8 baytlık imza denetlenir, bayt dizisi base64'e çevrilip Opus'a görsel blok olarak gider.
// Kalite kapısı ve tur sayısı sunucudadır (AIVIDEO_F18.pro esik/tur); istemci yalnız sıradaki turu gönderebilir.
// Erken çıkış (F19-8): her turda değerlendirilen kodlar 'kod' adımına yazılır (anlık görüntü). Puan önceki en iyi turun altına düşerse
// o turun yamaları uygulanmaz, kodlar en iyi turun görüntüsüne döner (teslim puanı = en iyi). Art arda iki tur en iyi puanı
// geçemezse döngü durur. Tavan/tur/eşik değerleri değişmez; yalnız gereksiz turlar kesilir.
// vpux36 (vpux3/YOL.md §1(b) vpux36): eleştiri kuyrukta. /pro/sayfa?…&arka=1 + kuyruk bağlaması (AVPRO_Q) + bayrak (pro.arka, arkaAcik) +
// şifreli depo (VARLIK + VARLIK_ANAHTAR) birlikteyse ve tur LLM gerektiriyorsa (tekrar, sıra, durum, boşalmış proje bugünkü yoldan anında):
// imza doğrulanmış PNG R2'ye geçici yazılır (aivideo-pro-gecici.js), kuyruğa { v, adim: 'elestiri', is_id, tur, sha } gider ve uç hemen 202
// { kuyrukta } döner. Tüketici (aivideo-pro-arka.js) aynı sayfaIsle'yi çalıştırır: eleştirmen istemi/şeması, eşik ve tur sayısı aynen. Bu
// turun eleştirisi zaten sürüyorsa (açık, taze adım kilidi) yükleme ve mesaj yok, yine 202. Yazım ya da send düşerse nesne silinir, bugünkü
// yol. Şartlardan biri yoksa bugünkü yol bayt bayt aynı. İstemci /pro/is { is_id, tur } yoklar: elestiri { tur, acik, sonuc? } (elestiriDurum).

import { json, fail } from "./generate.js";
import { nesne, IS_ID_RE, turMax, kaliteEsik, elestiriModel, taslakYaz, ilkIsMi, ndjson, PRO_TUR_UST, PRO_KILIT_MS, arkaAcik, proTavan, rezervTahmin,
  YEDEK_FIYAT, noTable } from "./aivideo-pro.js";
import { geciciHazir, geciciYaz, geciciSil, geciciAnahtar } from "./aivideo-pro-gecici.js";
import { proOn, isYukle, llmAdim, projeOku, temasYaz } from "./aivideo-pro-is.js";
import { yamaUygula, utf8 } from "./aivideo-pro-yama.js";
import { elestiriIstem, elestiriTemizle, ELESTIRI_SEMA, ELESTIRI_MAX_TOKENS, KURAL_MAX, PRO_ELESTIRI_SURUM } from "./aivideo-pro-elestir.js";
import { isKabukYeni } from "./aivideo-pro-kutuphane-doc.js";
import { kapiIsle } from "./aivideo-pro-kapi.js";

export const SAYFA_MAX = 1572864;   // 1,5 MB (generate.js BODY_MAX.aivideo_pro_sayfa ile eş)
export const PNG_IMZA = Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const HEX64 = /^[0-9a-f]{64}$/, TUR_RE = /^[1-9]$/;
const enc = new TextEncoder();
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
const hexBayt = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));

// HKDF(GEN_SALT) → HMAC anahtarı; izolat başına önbellek (GEN_SALT değişirse yeniden türetilir)
let anahtarOnb = null;
export async function imzaAnahtar(env) {
  const salt = String(env.GEN_SALT || "");
  if (!salt) throw new Error("GEN_SALT yok");
  if (anahtarOnb?.salt === salt) return anahtarOnb.key;
  const ham = await crypto.subtle.importKey("raw", enc.encode(salt), "HKDF", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: enc.encode("smc-avpro"), info: enc.encode("avpro-sayfa-v1") },
    ham, { name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign", "verify"]);
  anahtarOnb = { salt, key };
  return key;
}
export const imzaMetni = (isId, tur, sha) => enc.encode(`${isId}|${tur}|${sha}`);
export async function imzala(env, isId, tur, sha) { return hex(await crypto.subtle.sign("HMAC", await imzaAnahtar(env), imzaMetni(isId, tur, sha))); }

export const pngMi = u8 => u8 instanceof Uint8Array && u8.length >= PNG_IMZA.length && PNG_IMZA.every((b, i) => u8[i] === b);

// Bayt → base64 (çözmeden). Uint8Array.prototype.toBase64 varsa yerel; yoksa 32 KB'lık parçalarla btoa.
export function b64(u8, yerelKullan = true) {
  if (yerelKullan && typeof u8.toBase64 === "function") return u8.toBase64();
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

// deneme: true → her sahnede deneme sayacı da (yalnız eleştirmen istemi için; yanıt gövdeleri eski alanlarla)
const sahneKodlari = async (c, isId, proje, deneme = false) => {
  const { results = [] } = await c.db.prepare("SELECT sahne, kod, yedek, deneme FROM aivideo_pro_sahne WHERE is_id = ?").bind(isId).all();
  const m = new Map(results.map(r => [r.sahne, r]));
  return (Array.isArray(proje?.sahneler) ? proje.sahneler : []).filter(s => s && typeof s.id === "string")
    .map(s => ({ id: s.id, kod: m.get(s.id)?.kod ?? null, yedek: Number(m.get(s.id)?.yedek) === 1, ...(deneme && { deneme: Number(m.get(s.id)?.deneme) || 0 }) }));
};
// vpux44 inceleme 1: kapı destekli koşunun imzası kurallar satırına onar: 1 işareti koyar (eleştirmenin "yeniden" isteği ancak o koşuda
// uygulanır). Eleştirmene giden ölçüm işaretsiz; yalnız işaretten oluşan satır (istemci ölçüm göndermedi) ölçüm yok sayılır.
const ONAR_ISARET = "onar";
export function kuralAyir(k) {
  if (!nesne(k)) return { kurallar: null, onar: false };
  if (!Object.hasOwn(k, ONAR_ISARET)) return { kurallar: k, onar: false };
  const { [ONAR_ISARET]: o, ...r } = k;
  return { kurallar: Object.keys(r).length ? r : null, onar: o === 1 };
}
// vpux310: işin kullanıcı istemi (girdi.istem) ve revize notu (girdi.revize.not); saklama sildiyse ya da girdi bozuksa null
export const girdiMetin = is => {
  let g = null;
  try { g = JSON.parse(is?.girdi ?? "null"); } catch { /* bozuk girdi: ikisi de null */ }
  return { istem: typeof g?.istem === "string" ? g.istem : null, not: typeof g?.revize?.not === "string" ? g.revize.not : null };
};
export const girdiIstem = is => girdiMetin(is).istem;
const adimOku = async (c, isId, tur, adim) => {
  const r = await c.db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = ?").bind(isId, tur, adim).first();
  try { return JSON.parse(r?.sonuc ?? "null"); } catch { return null; }
};

// ---- /pro/imza ----
export async function proImzaRoute(c) {
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a, pro } = on, { body, origin } = c;
  if (!nesne(body)) return fail("bad_input", 400, origin, { field: "json" });
  const { tur_no: tur, sha256: sha, kurallar } = body;
  // onar: 1 = kapı açılabilir; 2 = kapının yeniden yazdığı sahneler çizildi (kapı yeniden açılmaz, imza)
  if (body.onar !== undefined && body.onar !== 1 && body.onar !== 2) return fail("bad_input", 400, origin, { field: "onar" });
  if (!Number.isInteger(tur) || tur < 1 || tur > PRO_TUR_UST) return fail("bad_input", 400, origin, { field: "tur_no" });
  if (typeof sha !== "string" || !HEX64.test(sha)) return fail("bad_input", 400, origin, { field: "sha256" });
  let kural = null;
  if (kurallar !== undefined && kurallar !== null) {
    if (!nesne(kurallar)) return fail("bad_input", 400, origin, { field: "kurallar" });
    kural = JSON.stringify(kurallar);
    if (utf8(kural) > KURAL_MAX) return fail("bad_input", 400, origin, { field: "kurallar", max: KURAL_MAX });
  }
  const y = await isYukle(c, a.user.id, body.is_id);
  if (y.yanit) return y.yanit;
  const is = y.is;
  if (is.durum !== "tur") return fail("durum", 409, origin, { durum: is.durum });
  // vpux22: 30 günlük saklama projeyi boşalttıysa (generate.js PRO_SAKLAMA) imza verilmez, istemcinin kuralları yazılmaz
  if (!projeOku(is)) return fail("sahne_yok", 404, origin);
  if (tur !== Number(is.tur_no) + 1 || tur > turMax(pro)) return fail("tur_sira", 409, origin, { tur_no: Number(is.tur_no), tur_max: turMax(pro) });
  const onar = body.onar === 1 || body.onar === 2;
  if (kural !== null || onar) {
    // onar varsa satır işaretli (kuralAyir); istemcinin kendi 'onar' anahtarı işaretle ezilir
    const kayit = onar ? JSON.stringify({ ...(kural !== null ? kurallar : {}), [ONAR_ISARET]: 1 }) : kural;
    await c.db.prepare("INSERT OR REPLACE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, ?, 'kurallar', ?, 0, ?)")
      .bind(is.is_id, tur, kayit, Date.now()).run();
  }
  const imzaGovde = async () => ({ ok: true, is_id: is.is_id, tur_no: tur, imza: await imzala(c.env, is.is_id, tur, sha) });
  if (!onar) return json(await imzaGovde(), 200, origin);
  // vpux44: kalite kapısı (Opus'tan önce Sonnet yeniden yazımı); kapı yoksa ya da hiçbir sahne değişmediyse imza (yanıt eskisiyle aynı alanlar)
  const calis = async ilerle => {
    const k = await kapiIsle(c, a, pro, is, tur, kural !== null ? kurallar : null, ilerle, body.onar);
    if (k?.hata) return { durum: k.hata[1], govde: { ok: false, error: k.hata[0], charged: false, ...(k.hata[2] || {}) } };
    if (k?.degisen.length) {
      return { durum: 200, govde: { ok: true, is_id: is.is_id, tur_no: tur, yeniden_ciz: true, onarilan: k.degisen,
        sahneler: await sahneKodlari(c, is.is_id, projeOku(is)) } };
    }
    return { durum: 200, govde: await imzaGovde() };
  };
  if (body.akis === true) return ndjson(c, calis);
  const s = await calis();
  return json(s.govde, s.durum, origin);
}

// ---- /pro/sayfa ----
const sayfaGovde = (is, pro, tur, durum, e, yama, sahneler, tekrar) => ({
  ok: true, is_id: is.is_id, tur, tur_max: turMax(pro), durum, surum: PRO_ELESTIRI_SURUM,
  puan: e?.puan ?? 0, esik: kaliteEsik(pro), bitti: e?.bitti === true, notlar: e?.notlar ?? "", yamalar: e?.yamalar ?? [],
  uygulanan: yama?.uygulanan ?? [], hatalar: yama?.hatalar ?? [], sahneler, deneme_hak: Number(is.deneme_hak) || 0, tekrar,
  teslim_puan: Number.isFinite(yama?.teslim) ? yama.teslim : e?.puan ?? 0, geri_tur: Number(yama?.geri) || 0,
  taslak_neden: durum === "taslak" ? is.taslak_neden || null : null,
});

// Önceki turlar: eleştiri puanları (tur sırasıyla) + en iyi puanlı turun kod görüntüsü (eşitlikte sonraki tur)
export async function turGecmisi(c, isId, tur) {
  const bos = { puanlar: [], enIyi: -1, enIyiTur: 0, goruntu: null };
  if (tur <= 1) return bos;
  const { results = [] } = await c.db.prepare("SELECT tur_no, adim, sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no BETWEEN 1 AND ? AND adim IN ('elestiri', 'kod')")
    .bind(isId, tur - 1).all();
  const oku = r => { try { return JSON.parse(r?.sonuc ?? "null"); } catch { return null; } };
  const g = { ...bos };
  for (let t = 1; t < tur; t++) {
    const p = Number(oku(results.find(r => Number(r.tur_no) === t && r.adim === "elestiri"))?.puan);
    if (!Number.isFinite(p)) continue;
    g.puanlar.push(p);
    const k = oku(results.find(r => Number(r.tur_no) === t && r.adim === "kod"));
    if (nesne(k) && p >= g.enIyi) Object.assign(g, { enIyi: p, enIyiTur: t, goruntu: k });
  }
  return g;
}
// Puan dizisinde son iki tur, kendinden önceki en iyiyi geçemediyse durgun (en az 3 tur)
export function durgunMu(puanlar) {
  const n = puanlar.length, artis = k => puanlar[k] > Math.max(...puanlar.slice(0, k));
  return n >= 3 && !artis(n - 1) && !artis(n - 2);
}

async function tekrarYanit(c, pro, isId, uid, tur) {
  const { is } = await isYukle(c, uid, isId);
  // vpux213: iş bu arada silindiyse (/pro/sil) öteki uçlar gibi 404
  if (!is) return { durum: 404, govde: { ok: false, error: "not_found", charged: false } };
  const e = elestiriTemizle(await adimOku(c, isId, tur, "elestiri"));
  const yama = await adimOku(c, isId, tur, "yama");
  return { durum: 200, govde: sayfaGovde(is, pro, tur, is.durum, e, yama, await sahneKodlari(c, isId, projeOku(is)), true) };
}

// vpux36: kuyruk tüketicisi de çağırır (aivideo-pro-arka.js; a = { user: { id } }, ilerle yok)
export async function sayfaIsle(c, a, pro, is, tur, sha, png, ilerle) {
  const isId = is.is_id, uid = a.user.id;
  if (Number(is.tur_no) === tur && is.son_hash === sha) return tekrarYanit(c, pro, isId, uid, tur);
  const tm = turMax(pro);
  if (is.durum !== "tur") return { durum: 409, govde: { ok: false, error: "durum", charged: false, durum: is.durum } };
  if (Number(is.tur_no) !== tur - 1 || tur > tm) return { durum: 409, govde: { ok: false, error: "tur_sira", charged: false, tur_no: Number(is.tur_no), tur_max: tm } };
  const proje = projeOku(is);
  // vpux22: 30 günlük saklama projeyi boşalttıysa (generate.js PRO_SAKLAMA) eleştiri çağrısı yapılmaz (kesin hata, istemci döngüye girmez)
  if (!proje) return { durum: 404, govde: { ok: false, error: "sahne_yok", charged: false } };
  const sahneler = await sahneKodlari(c, isId, proje, true);
  const { kurallar, onar } = kuralAyir(await adimOku(c, isId, tur, "kurallar"));
  // vpux310 (avpe4, D5): eleştirmen işin istemini ve revize notunu da görür (içerik puanı yalnız ölçüm; kapı görsel puanda)
  // vpux44 inceleme 1: "yeniden" yalnız kapı destekli koşuda ve son tur değilken; hakkı biten sahne istemde işaretli
  const istem = elestiriIstem({ proje, sahneler, kurallar, png64: b64(png), tur, turMax: tm, ...girdiMetin(is), yenidenAcik: onar && tur < tm, yeni: isKabukYeni(is) });
  const { model, effort } = elestiriModel(pro);
  const r = await llmAdim(c, a, pro, is, tur, "elestiri", { istem, schema: ELESTIRI_SEMA, maxTokens: ELESTIRI_MAX_TOKENS, model, effort,
    ozellik: "avpro_elestiri", durum: "tur", ilerle });
  if (r.hata) return { durum: r.hata[1], govde: { ok: false, error: r.hata[0], charged: false, ...(r.hata[2] || {}) } };
  const e = elestiriTemizle(r.obj);
  // erken çıkış: puan önceki en iyinin altındaysa yamalar uygulanmaz, kodlar en iyi turun görüntüsüne döner
  const gc = await turGecmisi(c, isId, tur);
  const geri = gc.goruntu !== null && e.puan < gc.enIyi;
  const y = geri
    ? { sahneler: sahneler.map(s => ({ ...s, kod: typeof gc.goruntu[s.id] === "string" ? gc.goruntu[s.id] : s.kod })), uygulanan: [], hatalar: [] }
    : yamaUygula(sahneler, e.yamalar);
  const son = tur >= tm, now = Date.now(), esik = kaliteEsik(pro);
  const teslim = geri ? gc.enIyi : e.puan, durgun = durgunMu([...gc.puanlar, e.puan]);
  // kalite kapısı sunucuda: eşik + (model bitti dedi / son tur / durgunluk / en iyiye dönüş) → bitti; kapı geçilmeden döngü biterse
  // taslak (iadesiz, 1 ücretsiz deneme). Neden: son tur → 'tur', aksi halde eşik altı → 'esik'.
  const kapanis = son || durgun || (geri ? gc.enIyi >= esik : e.bitti);
  const yeni = kapanis ? (teslim >= esik ? "bitti" : "taslak") : "tur";
  const neden = yeni === "taslak" ? (son ? "tur" : "esik") : null;
  const set = yeni === "bitti" ? ["durum = 'bitti', bitis = ?", [now]] : yeni === "taslak" ? [null, [now]] : ["durum = 'tur'", []];
  const yamaKayit = { uygulanan: y.uygulanan, hatalar: y.hatalar, teslim, geri: geri ? gc.enIyiTur : 0 };
  const degisen = geri
    ? new Set(y.sahneler.filter((s, i) => s.kod !== sahneler[i].kod).map(s => s.id))
    : new Set(y.uygulanan.map(i => e.yamalar[i]?.sahne));
  const goruntu = JSON.stringify(Object.fromEntries(sahneler.filter(s => typeof s.kod === "string").map(s => [s.id, s.kod])));
  // bekçi: istek başına rastgele yazım işareti. Sahne/yama yazımları yalnız BU istekte ana UPDATE uygulandıysa geçer; aynı (tur, sha)
  // eşzamanlı ikinci istek (eski is okuyup erken tekrar denetimini geçen) zaten yamalı kodu bir kez daha yamalayamaz.
  const yazim = hex(crypto.getRandomValues(new Uint8Array(16)));
  const bekci = "EXISTS (SELECT 1 FROM aivideo_pro_is WHERE is_id = ? AND yazim = ?)";
  const sorgular = ds => [
    c.db.prepare(`UPDATE aivideo_pro_is SET tur_no = ?, son_hash = ?, yazim = ?, ${ds} WHERE is_id = ? AND durum = 'tur' AND tur_no = ?`)
      .bind(tur, sha, yazim, ...set[1], isId, tur - 1),
    ...y.sahneler.filter(s => degisen.has(s.id)).map(s =>
      c.db.prepare(`UPDATE aivideo_pro_sahne SET kod = ?, guncelleme = ? WHERE is_id = ? AND sahne = ? AND ${bekci}`)
        .bind(s.kod, now, isId, s.id, isId, yazim)),
    c.db.prepare(`INSERT OR REPLACE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) SELECT ?, ?, 'yama', ?, 0, ? WHERE ${bekci}`)
      .bind(isId, tur, JSON.stringify(yamaKayit), now, isId, yazim),
    c.db.prepare(`INSERT OR REPLACE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) SELECT ?, ?, 'kod', ?, 0, ? WHERE ${bekci}`)
      .bind(isId, tur, goruntu, now, isId, yazim),
  ];
  // batch atomik: taslak_neden sütunu yoksa (0048 öncesi) hiçbir şey yazılmamış olur, taslakYaz nedensiz yeniden dener
  const sonuc = yeni === "taslak" ? await taslakYaz(neden, ds => c.db.batch(sorgular(ds))) : await c.db.batch(sorgular(set[0]));
  if (Number(sonuc?.[0]?.meta?.changes) !== 1) {
    // yarış: aynı PNG başka istekle işlendiyse kayıtlı sonuç; başka bir tur işlendiyse sıra hatası
    const s = await c.db.prepare("SELECT tur_no, son_hash FROM aivideo_pro_is WHERE is_id = ?").bind(isId).first();
    if (Number(s?.tur_no) === tur && s?.son_hash === sha) return tekrarYanit(c, pro, isId, uid, tur);
    return { durum: 409, govde: { ok: false, error: "tur_sira", charged: false } };
  }
  const guncel = { ...is, deneme_hak: yeni === "taslak" && ilkIsMi(is) && Number(is.deneme_hak) === 0 ? 1 : is.deneme_hak, taslak_neden: neden };
  return { durum: 200, govde: sayfaGovde(guncel, pro, tur, yeni, e, yamaKayit, y.sahneler.map(s => ({ id: s.id, kod: s.kod, yedek: s.yedek })), r.tekrar === true) };
}

// ---- vpux36: eleştiri kuyrukta ----
export const ARKA_ELESTIRI = "elestiri";
const ADIM_ACIK_SQL = "SELECT sonuc IS NULL AS acik, zaman FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = 'elestiri'";
const acikMi = (r, now) => !!r && Number(r.acik) === 1 && now - Number(r.zaman) < PRO_KILIT_MS;
const log = (ne, e) => console.log("avpro sayfa " + ne, String(e?.message || e).slice(0, 80));
// İnceleme 1: günlük Pro havuzu bu eleştiriye yetmiyorsa kuyruk yok (tüketici 'tavan'ı kimseye gösteremez; istemci 90 sn yanlış bekliyordu):
// bugünkü yol 'tavan'ı anında verir. Pay temkinli üst tahmin (rezervAdim'in rezervTahmin'i: görsel + max_tokens çıktı + ≤ 60 bin token metin
// = Opus yedek fiyatıyla ≈ 0,57 $); havuzun son ≈ 0,57 $'ında bugünkü yol çalışır (sonuç aynı, yalnız kuyruk yok). Okuma proTavan (salt okuma).
export const ELESTIRI_ON_PAY = rezervTahmin({ system: "", user: [{ type: "image" }] }, ELESTIRI_MAX_TOKENS) + 60000 * YEDEK_FIYAT.cw5;
async function havuzYeter(c, pro) {
  try { const t = await proTavan(c, pro); return Math.round(t.usd * 1e6) + ELESTIRI_ON_PAY <= Math.floor(t.tavan * 1e6); }
  catch (e) { if (!noTable(e)) log("havuz", e); return false; }
}
// → Response (202 kuyrukta) | null (bugünkü yol)
async function sayfaKuyruk(c, a, pro, is, tur, sha, png) {
  const { env, origin } = c;
  if (typeof env.AVPRO_Q?.send !== "function" || !geciciHazir(env)) return null;
  // LLM gerektirmeyen her durum bugünkü yoldan (kayıtlı tekrar, 409 durum/sıra, 404 sahne_yok): yükleme yok
  if (Number(is.tur_no) === tur && is.son_hash === sha) return null;
  if (is.durum !== "tur" || Number(is.tur_no) !== tur - 1 || tur > turMax(pro) || !projeOku(is)) return null;
  if (!(await arkaAcik(c, pro, a.user.id))) return null;
  const kuyrukta = () => json({ ok: true, is_id: is.is_id, tur, kuyrukta: true, charged: false }, 202, origin);
  // bu turun eleştirisi sürüyor (kuyrukta ya da başka sekmede): yeniden yükleme ve ikinci mesaj yok; kayıtlı sonuç varsa bugünkü yol (ücretsiz)
  const r = await c.db.prepare(ADIM_ACIK_SQL).bind(is.is_id, tur).first();
  if (acikMi(r, Date.now())) return kuyrukta();
  if (r && Number(r.acik) !== 1) return null;
  if (!(await havuzYeter(c, pro))) return null;
  try { await geciciYaz(env, is.is_id, tur, a.user.id, png, sha); } catch (e) { log("yaz", e); return null; }
  try { await env.AVPRO_Q.send({ v: 1, adim: ARKA_ELESTIRI, is_id: is.is_id, tur, sha }); return kuyrukta(); }
  catch (e) {
    // belirsiz send hatasında mesaj kuyruğa girmiş olabilir: nesne silinir, tüketici "png_yok" ile bırakır; bugünkü yol llmAdim kilidini alır
    log("send", e);
    await geciciSil(env, [geciciAnahtar(is.is_id, tur)]).catch(x => log("sil", x));
    return null;
  }
}

// /pro/is { is_id, tur } (vpux36): kuyruktaki eleştirinin durumu → { tur, acik, sonuc? }. sonuc yalnız tur işlendiyse (tur_no === tur ve
// kayıtlı eleştiri) ve /pro/sayfa yanıtıyla aynı gövde (tekrar: true; sahne kodları işin bugünkü kodları). acik = bu turun adımı sunucuda
// sürüyor (taze kilit). tur verilmezse /pro/is bu işlevi çağırmaz (yanıt bayt bayt eskisi).
export async function elestiriDurum(c, pro, is, tur) {
  if (Number(is.tur_no) === tur) {
    const ham = await adimOku(c, is.is_id, tur, "elestiri");
    if (nesne(ham)) {
      const yama = await adimOku(c, is.is_id, tur, "yama");
      return { tur, acik: false, sonuc: sayfaGovde(is, pro, tur, is.durum, elestiriTemizle(ham), yama, await sahneKodlari(c, is.is_id, projeOku(is)), true) };
    }
  }
  const r = await c.db.prepare(ADIM_ACIK_SQL).bind(is.is_id, tur).first();
  return { tur, acik: acikMi(r, Date.now()) };
}

export async function proSayfaRoute(c) {
  const { origin, query, body } = c;
  // oturum önce: kimliksiz istek gövde özeti (CPU) harcatamaz
  const on = await proOn(c);
  if (on.yanit) return on.yanit;
  const { a, pro } = on;
  const isId = query?.get("is") || "", turS = query?.get("tur") || "", imza = query?.get("imza") || "";
  if (!IS_ID_RE.test(isId)) return fail("bad_input", 400, origin, { field: "is_id" });
  if (!TUR_RE.test(turS) || Number(turS) > PRO_TUR_UST) return fail("bad_input", 400, origin, { field: "tur" });
  if (!HEX64.test(imza)) return fail("bad_input", 400, origin, { field: "imza" });
  if (!pngMi(body) || body.length > SAYFA_MAX) return fail("bad_input", 400, origin, { field: "png" });
  const tur = Number(turS);
  const sha = hex(await crypto.subtle.digest("SHA-256", body));
  if (!(await crypto.subtle.verify("HMAC", await imzaAnahtar(c.env), hexBayt(imza), imzaMetni(isId, tur, sha)))) return fail("imza", 403, origin);
  const y = await isYukle(c, a.user.id, isId);
  if (y.yanit) return y.yanit;
  const tm = await temasYaz(c, y.is);   // vpux34: istemcinin son teması (en sık 30 sn'de bir)
  if (tm) return tm;
  // vpux36: arka=1 (yeni istemci) → eleştiri kuyrukta; şartlardan biri yoksa aşağıdaki yol bayt bayt eskisi
  if (query.get("arka") === "1") { const k = await sayfaKuyruk(c, a, pro, y.is, tur, sha, body); if (k) return k; }
  const calis = ilerle => sayfaIsle(c, a, pro, y.is, tur, sha, body, ilerle);
  if (query.get("akis") === "1") return ndjson(c, calis);
  const s = await calis();
  return json(s.govde, s.durum, origin);
}
