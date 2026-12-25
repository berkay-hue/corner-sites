// Viral Pro arka plan (vpux35a, vpux3/YOL.md §1(b) vpux35a) — kuyruk tüketicisi. Kuyruk smc-avpro (bağlama AVPRO_Q; wrangler.toml), mesaj başına
// tek adım (max_batch_size 1). vpux35a'da iki adım vardı (yonet, dene); vpux35b sahne ve bekçiyi, vpux36 eleştiriyi ekler (aşağıda):
//   yonet: /pro/yonet'in arka yolu (aivideo-pro.js proYonetRoute → yonetAc + arkaGonder) HTTP'de rezervi, deneme hakkını ve iş satırını
//          yazdı; burada yönetmen çağrısı, ölçüm, denetim, onarım turu, rezerv kapanışı ve iş güncellemesi (yonetKos, HTTP ile aynı işlev).
//   dene:  LLM'siz, D1'e yazmayan canlı ölçüm (en çok 40 okuma + bekleme; sonuç yalnız günlükte). Yalnız hesap sahibinin panelden/API'den
//          attığı mesajla gelir: worker bu adımı hiç üretmez.
// Cloudflare ücretsiz plan: tüketici de 10 ms CPU (LLM beklemesi sayılmaz, duvar 15 dk), çağrı başı 50 D1 sorgusu, mesaj ≤ 128 KB.
// Oturum yok: bağlam { env, db, io: { fetch }, origin, ctx }, a = { user: { id: is.kullanici }, site }. Kapı proGorunurUid.
// Sahiplik (çift teslim, yeniden deneme): aivideo_pro_adim (is_id, 0, 'yonet') satırı — llmAdim'in INSERT OR IGNORE + bayat kilit deseni
// (aivideo-pro-is.js). yazim sütunu kullanılmaz (anlamı tur yazım işareti, göç 0047). Taze sahip varken ikinci LLM çağrısı yok: mesaj
// ARKA_TEKRAR_SN sonra yeniden denenir (kilit PRO_KILIT_MS'ten sonra devralınır). Tek açık iş kilidi değişmez: rezervin bas'ı çağrı
// başında yenilenir (onarım turundaki gibi) ama yalnız kullanıcının başka taze yönetmen kilidi yoksa; kilit tutulamıyorsa LLM çağrılmaz,
// iş vpux34'ün bayat yönetmen yoluyla (zaman arızası + iade, tek kez) kapanır. max_retries biterse de aynı yol işi kapatır.
// Maliyet kapıları aynı işlevlerle: rezerv HTTP'de rezervAl (havuz + kilit + günlük adet), onarım turu rezervAdim + video tavanı (yonetKos).
// Devralmada (önceki teslim yarıda öldü, rezervi açık kaldı) ölü çağrının tahmini gün boyu sayılır: havuzdan rezervAdim ile ek pay alınır
// ve o tutarla kapanır (temkinli; havuz doluysa LLM çağrılmaz).
// inceleme 4: LLM çağrılmayan erken çıkışlar HTTP'nin açtığı rezervi açık bırakmaz (tek açık iş kilidi 5 dk boyunca boşuna tutulmasın,
// havuz payı gün boyu boşuna sayılmasın): hiç teslim başlamadıysa 0 ile, ölü teslim varsa temkinli tahminle; taze sahip sürüyorsa dokunulmaz.
// Kapanış yalnız açık rezervde (bitti = 0): yonetKos'un kapattığı rezervin ölçüsü ezilmez.
// vpux36: eleştiri adımı (aşağıda, "vpux36"): /pro/sayfa'nın R2'ye geçici yazdığı temas sayfasını okur, bugünkü eleştiri + yama yolunu
// (aivideo-pro-sayfa.js sayfaIsle) çalıştırır, sonra nesneyi siler.
import { proAyar, proGorunurUid, yonetIstem, yonetKos, yonetmenBayatKapat, oncekiProje, markaGirdi, rezervAdim, rezervKapat, noTable, nesne,
  IS_ID_RE, PRO_KILIT_MS, ARKA_ADIM, ARKA_ADIM_AL, arkaAdimBitir as adimBitir, arkaAdimSonuc, ARKA_BEKCI_SN, arkaBekciMesaj, PRO_TUR_UST } from "./aivideo-pro.js";
import { sahneYaz, projeOku, turGecisArka, SAHNE_ID_RE } from "./aivideo-pro-is.js";
import { SAHNE_DENEME_MAX } from "./aivideo-pro-sahne.js";
import { proOtoIzinliIstem } from "./aivideo-pro-oto.js";
import { kancaAdaySuz } from "./aivideo-pro-sema.js";
import { ARASTIR_KUYRUK_MS } from "./aivideo-pro-arastir.js";
import { sayfaIsle, pngMi, SAYFA_MAX, ARKA_ELESTIRI } from "./aivideo-pro-sayfa.js";
import { geciciOku, geciciSil, geciciAnahtar } from "./aivideo-pro-gecici.js";

export const ARKA_KUYRUK = "smc-avpro";
export const ARKA_TEKRAR_SN = 310;        // PRO_KILIT_MS (300 sn) + 10 sn: bayat adım kilidi devralınabilir
export const ARKA_ORIGIN = "https://app.socialmediacorner.co";
const SMC_APP = "app.socialmediacorner.co";
export { ARKA_ADIM };
export const DENE_SORGU_MAX = 40, DENE_BEKLE_MAX = 600000;   // dene: 40 okuma (+ yok yazım), en çok 10 dk bekleme (duvar 15 dk)

const kirp = (v, alt, ust) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(ust, Math.max(alt, n)) : alt; };
const log = (ne, e) => console.log("avpro arka " + ne, String(e?.message || e).slice(0, 100));

export const arkaBaglam = (env, o = {}) => ({ env, db: env.DB, io: { fetch: o.fetch || ((u, i) => fetch(u, i)) }, origin: ARKA_ORIGIN, ctx: o.ctx });

// Adım sahipliği → "yeni" | "devral" | "kayitli" | "suruyor"
const ADIM_OKU = "SELECT sonuc, zaman FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND adim = ?";
async function adimAl(c, isId, now) {
  const al = await c.db.prepare(ARKA_ADIM_AL).bind(isId, ARKA_ADIM, now).run();
  if (Number(al?.meta?.changes) === 1) return "yeni";
  const r = await c.db.prepare(ADIM_OKU).bind(isId, ARKA_ADIM).first();
  if (r && r.sonuc !== null && r.sonuc !== undefined) return "kayitli";
  if (!r || now - Number(r.zaman) < PRO_KILIT_MS) return "suruyor";
  const d = await c.db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ? AND tur_no = 0 AND adim = ? AND sonuc IS NULL AND zaman = ?")
    .bind(now, isId, ARKA_ADIM, r.zaman).run();
  return Number(d?.meta?.changes) === 1 ? "devral" : "suruyor";
}
const adimTazele = (c, isId, zaman) => c.db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ? AND tur_no = 0 AND adim = ? AND sonuc IS NULL")
  .bind(zaman, isId, ARKA_ADIM).run().catch(e => log("adim", e));

// inceleme 4: açık rezervi kapatır (yalnız bitti = 0; kullanıcı ve yönetmen rezervi koşullu). kalan = gün boyu sayılacak pay.
const REZ_ACIK_KAPAT = "UPDATE aivideo_pro_rezerv SET bitti = 1, musd = ? WHERE id = ? AND user_id = ? AND adim = 0 AND bitti = 0";
const acikKapat = (c, rezId, uid, kalan) => c.db.prepare(REZ_ACIK_KAPAT).bind(Math.max(0, Math.ceil(kalan)), rezId, uid).run().catch(e => log("rezerv", e));
// Sahiplik alınmadan çıkılan yollar (iş kapanmış, erişim yok): adım satırı yoksa hiç LLM çağrılmadı (0); taze sahip sürüyorsa dokunulmaz
// (onun finally'si kapatır); bayat ya da bitmiş satırda temkinli tahmin kalır.
async function sahipsizKapat(c, m, uid, now) {
  const r = await c.db.prepare(ADIM_OKU).bind(m.is_id, ARKA_ADIM).first();
  if (r && (r.sonuc === null || r.sonuc === undefined) && now - Number(r.zaman) < PRO_KILIT_MS) return;
  await acikKapat(c, m.rez.id, uid, r ? Number(m.rez.musd) || 0 : 0);
}

// Rezervin kilidini çağrı başında yeniler (bas = now). Koşullar: rezerv bu kullanıcının açık yönetmen rezervi; kullanıcının başka taze yönetmen
// kilidi yok (tek açık iş); devralmada önceki sahibin kilidi de bayat (onarım turu bas'ı yeniler: hâlâ süren eski teslim korunur).
// → "tamam" | "suruyor" (devral, eski sahip taze) | "yok" (rezerv kapanmış ya da başka iş kilidi tutuyor)
const KILIT_TAZE = `UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ? AND user_id = ? AND adim = 0 AND bitti = 0 AND (? = 0 OR bas <= ?)
  AND NOT EXISTS (SELECT 1 FROM aivideo_pro_rezerv WHERE user_id = ? AND adim = 0 AND bitti = 0 AND bas > ? AND id != ?)`;
async function kilitTazele(c, rezId, uid, devral, now) {
  const esik = now - PRO_KILIT_MS;
  const r = await c.db.prepare(KILIT_TAZE).bind(now, rezId, uid, devral ? 1 : 0, esik, uid, esik, rezId).run();
  if (Number(r?.meta?.changes) === 1) return "tamam";
  if (!devral) return "yok";
  const z = await c.db.prepare("SELECT bitti, bas FROM aivideo_pro_rezerv WHERE id = ? AND user_id = ?").bind(rezId, uid).first();
  return z && Number(z.bitti) === 0 && Number(z.bas) > esik ? "suruyor" : "yok";
}

// İş satırından yonetKos girdisi (HTTP'deki yonetAc ile aynı istem): kayıtlı girdi (oto_izinli ve kabuk ayrılır), kayıtlı tohum, izinli liste,
// marka sesi (hesaptan bugünkü hâli), revize önceki projesi (sahip denetimli, denetim taslağı → null), kaynak hataları (mesajdan).
export async function arkaIstem(c, pro, is, a, onarim = null) {
  let g0;
  try { g0 = JSON.parse(is.girdi); } catch { return null; }
  if (!nesne(g0) || typeof g0.istem !== "string") return null;
  const { oto_izinli: izin, kabuk: _kabuk, kanca_aday: kanca, ...g } = g0;
  const izinli = g.bicim === "oto" ? (Array.isArray(izin) ? izin : proOtoIzinliIstem(pro, g.sure_sn, g.istem)) : null;
  const marka = await markaGirdi(c, a, g);
  const onceki = g.revize?.kaynak ? await oncekiProje(c, a.user.id, g.revize.kaynak) : null;
  // vpux32b: kanca adayları yonetAc'ın yazdığı girdi.kanca_aday'dan (kuyruk yeniden üretmez; avp5 öncesi iş: yok → satır ve kural yok)
  return yonetIstem(pro, g, { tohum: Number(is.tohum), izinli, marka, onceki, kaynakHata: Array.isArray(onarim) && onarim.length ? onarim : null, kanca: kancaAdaySuz(kanca) });
}

// → { sonuc: "tamam" | "atla", neden?, durum? } ya da { tekrar: saniye }
async function arkaYonet(c, m, now) {
  if (typeof m.is_id !== "string" || !IS_ID_RE.test(m.is_id) || !nesne(m.rez) || !Number.isInteger(m.rez.id)) return { sonuc: "atla", neden: "mesaj" };
  const is = await c.db.prepare("SELECT * FROM aivideo_pro_is WHERE is_id = ?").bind(m.is_id).first();
  if (!is) return { sonuc: "atla", neden: "durum" };
  const uid = Number(is.kullanici), a = { user: { id: uid }, site: SMC_APP }, musd = Number(m.rez.musd) || 0;
  if (is.durum !== "yonetmen" || (is.proje !== null && is.proje !== undefined)) { await sahipsizKapat(c, m, uid, now); return { sonuc: "atla", neden: "durum" }; }
  const pro = proAyar(c.env);
  // erişim kapandıysa LLM yok; iş açık kalır, vpux34 bayat yolu (sahibi /pro/is ya da liste) kapatır; rezerv kapanır (inceleme 4)
  if (!pro || !(await proGorunurUid(c, uid))) { await sahipsizKapat(c, m, uid, now); return { sonuc: "atla", neden: "kapi" }; }
  const sahip = await adimAl(c, is.is_id, now);
  if (sahip === "kayitli") return { sonuc: "atla", neden: "kayitli" };
  if (sahip === "suruyor") return { tekrar: ARKA_TEKRAR_SN };
  const devral = sahip === "devral";
  // teşhis sayacı (0059 arka sütunu); sütun yoksa sayaç atlanır, iş sürer
  await c.db.prepare("UPDATE aivideo_pro_is SET arka = arka + 1 WHERE is_id = ?").bind(is.is_id).run().catch(e => { if (!noTable(e)) throw e; });
  // girdi okunamıyorsa (kalıcı) LLM yok: rezerv kapanır (devralmada ölü çağrının tahmini kalır), iş bayat yoldan kapanır
  const ist = await arkaIstem(c, pro, is, a, m.onarim);
  if (!ist) { await adimBitir(c, is.is_id, { atla: "girdi" }); await acikKapat(c, m.rez.id, uid, devral ? musd : 0); return { sonuc: "atla", neden: "girdi" }; }
  // devralmada ek pay kilit yenilenmeden önce: havuz doluysa ana rezervin bas'ına dokunulmaz (ölü sahibin kilidi bayat kalır, iş hemen bayat
  // yoldan kapanabilir; tahmini gün boyu sayılır), LLM yok
  let ek = null, ekKalan = 0;
  if (devral) {
    ek = await rezervAdim(c, pro, uid, musd, now);
    if (ek.hata) { await adimBitir(c, is.is_id, { atla: "tavan" }); return { sonuc: "atla", neden: "tavan" }; }
  }
  try {
    const kilit = await kilitTazele(c, m.rez.id, uid, devral, now);
    if (kilit === "suruyor") return { tekrar: ARKA_TEKRAR_SN };
    if (kilit === "yok") {
      // tek açık iş kilidi tutulamıyor: LLM yok. Koşullu bayat kapanışı (zaman + iade tek kez; başka işin taze kilidi varken kapanmaz)
      await adimBitir(c, is.is_id, { atla: "kilit" });
      await yonetmenBayatKapat(c, is, uid, now).catch(e => log("bayat", e));
      return { sonuc: "atla", neden: "kilit" };
    }
    ekKalan = musd;   // ölü sahip kesinleşti: tahmini gün boyu sayılır
    // canlı tutma: onarım turu başlayınca adım kilidi de yenilenir (rezervin bas'ını yonetKos yeniler); akış satırları yok sayılır
    const ilerle = () => {};
    ilerle.onarim = () => { adimTazele(c, is.is_id, Date.now()); };
    // vpux32c: araştırma adımı (kuyrukta duvar süresi sorun değil, daha uzun zaman aşımı) bitince adım kilidi yenilenir
    ilerle.tazele = () => adimTazele(c, is.is_id, Date.now());
    const s = await yonetKos(c, a, pro, { ...ist, uid, isId: is.is_id, rez: { id: m.rez.id, musd } }, ilerle, { arastirMs: ARASTIR_KUYRUK_MS });
    // vpux35b: istemci sahneleri de kuyrukta bekliyorsa (mesajda sahne: 1) ve plan denetimden geçip 'sahne'ye yazıldıysa adım sonucu bunu
    // söyler (/pro/is arka: true) ve her sahne için ayrı mesaj gider. Gönderim düşerse bekçi ve istemcinin durgunluk yedeği tamamlar.
    const dagit = m.sahne === 1 && s.govde?.ok === true && s.govde.denetim?.ok === true;
    await adimBitir(c, is.is_id, dagit ? { ...arkaAdimSonuc(s), sahne: 1 } : arkaAdimSonuc(s));
    if (dagit) await sahneDagit(c, is.is_id, s.govde.proje).catch(e => log("dagit", e));
    return { sonuc: "tamam", durum: s.durum };
  } finally {
    if (ek) await rezervKapat(c, ek.id, ekKalan).catch(e => log("ek rezerv", e));
  }
}

// ---------------------------------------------------------------- vpux35b: sahne ve bekçi ----------------------------------------------------------------
// sahne: { v, adim: "sahne", is_id, sahne, deneme }. Mesaj başına TEK deneme (ücretsiz plan: çağrı başı 50 D1 sorgusu, 10 ms CPU; bir deneme
// ≈ 15–20 sorgu). Bugünkü sahneYaz (aivideo-pro-is.js) aynen: llmAdim (is_id, 0, "sahne:<id>:<deneme>") idempotent, yerel onarım (sahneOnar),
// SAHNE_DENEME_MAX ve yedek kuralı, son sahnede 'tur' geçişi (+ gorulmedi). Yerel onarım tutmazsa aynı sahnenin bir sonraki denemesi yeni
// mesajla. Paralellik kuyruğun max_concurrency'si (4). Çift teslim: deneme satırdakinden farklıysa (eski_deneme) ya da sahne yazılmışsa LLM
// yok; aynı deneme aynı anda iki teslimde llmAdim kilidi (suruyor → ARKA_TEKRAR_SN sonra; kilit bayatsa devralınır).
// inceleme 3/9: sahne mesajları kademeli gider (i. mesaj min(i, SAHNE_KADEME_UST) × SAHNE_KADEME_SN gecikmeyle; 0/5/10/15 sn, kalanlar 15 sn):
// ilk çağrı istem önbelleğini (PRO_DOC) yazıp sonrakiler okusun ve kısa bir aşırı yük anında paralel ilk dalganın geçici hataları HATA_SINIR'ı
// birkaç saniyede doldurmasın. Kuyruk zaten 4'ten fazlasını aynı anda koşmadığından toplam süreye etkisi yok denecek kadar az.
// bekci: { v, adim: "bekci", is_id, n (1..BEKCI_MAX), yonet? }. İş 'yonetmen'/'sahne'de ve son ilerlemeden (aivideo_pro_adim.zaman,
// aivideo_pro_sahne.guncelleme) bu yana BEKCI_BAYAT_MS geçmişse eksik adımı yeniden kuyruğa koyar. İş başına en çok BEKCI_MAX bekçi: her n yuvası
// aivideo_pro_adim (is_id, 0, "bekci:<n>") satırıyla bir kez çalışır (çift teslim bir şey yapmaz), zincir n < BEKCI_MAX iken sürer → sonsuz
// döngü yok. Yönetmen evresi (inceleme 4): mesaj alınmadıysa açılıştan 90 sn sonra, sahibi öldüyse adım kilidi bayatlayınca (PRO_KILIT_MS)
// yönetmen bir kez yeniden kuyruğa konur ("bekci:yonet" yuvası); ikincisinde vpux34'ün bayat yönetmen yolu (zaman arızası + iade, koşullu, tek
// kez). Süren yönetmende zincir bitmez: sıradaki bekçi kilidin bayatlayacağı ana kurulur (zincir yine 3 ile sınırlı); yönetmen biterse sahne
// dağıtımındaki devir (bekciDevir) aynı yuvayı alır, ikisinden biri boşa düşer. Sahne evresi (inceleme 5): zincirin son bekçisi BEKCI_SON_SN
// sonra gelir ve sahne sahne bakar (iş ilerlerken tek bir kayıp mesajı da yakalar); öncekiler işin son ilerlemesine bakar. Satırlar sonuçlu
// yazılır: silme korkuluğu (açık adım) onlara takılmaz; saklama ve hesap silme aivideo_pro_adim'i zaten kapsar.
export const BEKCI_MAX = 3, BEKCI_BAYAT_MS = 90000, BEKCI_SON_SN = ARKA_TEKRAR_SN;
export const SAHNE_TEKRAR_SN = 30;        // geçici LLM hatası (meşgul, zaman aşımı): kısa bekleme; 3. hatada iş arızaya düşer (HATA_SINIR)
export const SAHNE_KADEME_SN = 5, SAHNE_KADEME_UST = 3;
const GECICI = new Set(["llm_busy", "llm_timeout", "llm_fail", "server"]);
const BEKCI_DURUM = Object.freeze(["yonetmen", "sahne"]);
const YUVA_AL = "INSERT OR IGNORE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, ?, ?, 0, ?)";
const yuvaAl = async (c, isId, ad, now) => Number((await c.db.prepare(YUVA_AL).bind(isId, ad, JSON.stringify({ bekci: ad }), now).run())?.meta?.changes) === 1;
const sahneMesaj = (isId, sahne, deneme) => ({ v: 1, adim: "sahne", is_id: isId, sahne, deneme });
const sahneIdleri = proje => (Array.isArray(proje?.sahneler) ? proje.sahneler : []).map(x => x?.id).filter(id => typeof id === "string" && SAHNE_ID_RE.test(id));
// bir eşiğin dolacağı ana kurulan bekçinin gecikmesi (sn): en az ARKA_BEKCI_SN, eşikten 10 sn sonra
const bekleSn = ms => Math.max(ARKA_BEKCI_SN, Math.ceil(Math.max(0, ms) / 1000) + 10);

// Kuyruğa gönderim (bağlama yoksa false). Çoklu mesaj tek sendBatch (alt istek sayısı küçük); yoksa sırayla send. o.delaySeconds: hepsine;
// o.kademe: i. mesaja ayrıca min(i, SAHNE_KADEME_UST) × kademe sn.
export async function kuyrukGonder(env, govdeler, o = {}) {
  const q = env?.AVPRO_Q;
  if (!q || typeof q.send !== "function" || !govdeler.length) return false;
  const gec = i => (Number(o.delaySeconds) || 0) + (o.kademe ? Math.min(i, SAHNE_KADEME_UST) * o.kademe : 0);
  try {
    if (govdeler.length > 1 && typeof q.sendBatch === "function") await q.sendBatch(govdeler.map((body, i) => (gec(i) ? { body, delaySeconds: gec(i) } : { body })));
    else for (const [i, b] of govdeler.entries()) { if (gec(i)) await q.send(b, { delaySeconds: gec(i) }); else await q.send(b); }
    return true;
  } catch (e) { log("send", e); return false; }
}

// Yönetmen bitti, iş 'sahne'de: her sahne için deneme 0 mesajı (kademeli) + bekçi zincirinin sıradaki boş yuvası (yönetmen evresinde
// kullanılanlar sayılır; son yuvaysa BEKCI_SON_SN sonra)
const BEKCI_SAY = "SELECT COUNT(*) AS n FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND adim IN ('bekci:1', 'bekci:2', 'bekci:3')";
async function sahneDagit(c, isId, proje) {
  await kuyrukGonder(c.env, sahneIdleri(proje).map(id => sahneMesaj(isId, id, 0)), { kademe: SAHNE_KADEME_SN });
  await bekciDevir(c, isId);
}
async function bekciDevir(c, isId) {
  const r = await c.db.prepare(BEKCI_SAY).bind(isId).first();
  const n = (Number(r?.n) || 0) + 1;
  if (n <= BEKCI_MAX) await kuyrukGonder(c.env, [arkaBekciMesaj(isId, n)], { delaySeconds: n === BEKCI_MAX ? BEKCI_SON_SN : ARKA_BEKCI_SN });
}

// → { sonuc, ... } | { tekrar }
async function arkaSahne(c, m) {
  if (typeof m.is_id !== "string" || !IS_ID_RE.test(m.is_id) || typeof m.sahne !== "string" || !SAHNE_ID_RE.test(m.sahne)
    || !Number.isInteger(m.deneme) || m.deneme < 0 || m.deneme >= SAHNE_DENEME_MAX) return { sonuc: "atla", neden: "mesaj" };
  const is = await c.db.prepare("SELECT * FROM aivideo_pro_is WHERE is_id = ?").bind(m.is_id).first();
  if (!is || is.durum !== "sahne") return { sonuc: "atla", neden: "durum" };
  const uid = Number(is.kullanici), pro = proAyar(c.env);
  if (!pro || !(await proGorunurUid(c, uid))) return { sonuc: "atla", neden: "kapi" };
  const s = await sahneYaz(c, { user: { id: uid }, site: SMC_APP }, pro, is, m.sahne, undefined, { arka: true, deneme: m.deneme });
  const g = s.govde;
  if (!g.ok) {
    if (g.error === "suruyor") return { tekrar: ARKA_TEKRAR_SN };
    if (GECICI.has(g.error) && !g.ariza) return { tekrar: SAHNE_TEKRAR_SN };
    return { sonuc: "atla", neden: g.error };
  }
  if (g.kod || g.yedek || g.durum !== "sahne") return { sonuc: "tamam", durum: g.durum };
  // yerel onarım tutmadı (yedek sınırına gelinmedi): aynı sahnenin sıradaki denemesi ayrı mesajla (gönderilemezse bekçi koyar)
  const yeniden = await kuyrukGonder(c.env, [sahneMesaj(is.is_id, m.sahne, Number(g.deneme) || 0)]);
  return { sonuc: "tamam", durum: g.durum, yeniden: yeniden ? 1 : 0 };
}

// Bekçi, yönetmen evresi → { devam, yeniden, gecikme? } (gecikme: sıradaki bekçi, sn)
async function bekciYonet(c, is, yonet, now) {
  const r = await c.db.prepare(ADIM_OKU).bind(is.is_id, ARKA_ADIM).first();
  const acik = !!r && (r.sonuc === null || r.sonuc === undefined), yas = now - Number(is.olusturma);
  // alınmadı, henüz 90 sn olmadı: 90 sn dolunca yeniden bak
  if (!r && yas < BEKCI_BAYAT_MS) return { devam: true, yeniden: 0, gecikme: bekleSn(BEKCI_BAYAT_MS - yas) };
  // süren yönetmen (kilit taze): zincir bitmez, kilit bayatlayınca bakılır (sahibi öldüyse orada yeniden kuyruğa)
  if (acik && now - Number(r.zaman) < PRO_KILIT_MS) return { devam: true, yeniden: 0, gecikme: bekleSn(PRO_KILIT_MS - (now - Number(r.zaman))) };
  // alınmadı (≥ 90 sn) ya da sahibi öldü: bir kez yeniden kuyruğa; sıradaki bekçi o çağrının kilidi bayatlayınca
  if ((!r || acik) && yonet && await yuvaAl(c, is.is_id, "bekci:yonet", now) && await kuyrukGonder(c.env, [yonet])) return { devam: true, yeniden: 1, gecikme: ARKA_TEKRAR_SN };
  // ikinci kez (ya da adım bitti ama iş kaldı): vpux34 bayat yolu; açılış ya da rezerv kilidi henüz bayat değilse o ana bir bekçi daha
  const k = await yonetmenBayatKapat(c, is, Number(is.kullanici), now).catch(e => { log("bayat", e); return 0; });
  return k ? { devam: false, yeniden: 0 } : { devam: true, yeniden: 0, gecikme: bekleSn(Number(is.olusturma) + PRO_KILIT_MS - now) };
}

// Bekçi, sahne evresi: yazılmamış sahnelerin sıradaki denemesi (o deneme taze bir çağrıda sürmüyorsa) yeniden kuyruğa. Önceki bekçiler işin son
// ilerlemesi bayatsa (hepsi birden: gönderim düştü), son bekçi sahne sahne (o sahnenin son ilerlemesi bayatsa: tek kayıp mesaj). Hepsi yazılmış
// ama 'tur' geçişi kaçmışsa geçiş burada (aynı koşullu UPDATE).
const SAHNE_ADIM_RE = /^sahne:([a-z0-9_]+):\d+$/;
async function bekciSahne(c, is, now, son) {
  const [{ results: sat = [] }, { results: ad = [] }] = await Promise.all([
    c.db.prepare("SELECT sahne, kod, yedek, deneme, guncelleme FROM aivideo_pro_sahne WHERE is_id = ?").bind(is.is_id).all(),
    c.db.prepare("SELECT adim, sonuc IS NULL AS acik, zaman FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND (adim = 'yonet' OR adim LIKE 'sahne:%')")
      .bind(is.is_id).all(),
  ]);
  let enSon = Number(is.olusturma) || 0;
  for (const x of sat) enSon = Math.max(enSon, Number(x.guncelleme) || 0);
  for (const x of ad) enSon = Math.max(enSon, Number(x.zaman) || 0);
  const isBayat = now - enSon >= BEKCI_BAYAT_MS;
  if (!isBayat && !son) return { devam: true, yeniden: 0 };
  const sm = new Map(sat.map(x => [x.sahne, x])), am = new Map(ad.map(x => [x.adim, x])), sahneSon = new Map();
  for (const x of ad) { const e = SAHNE_ADIM_RE.exec(x.adim); if (e) sahneSon.set(e[1], Math.max(sahneSon.get(e[1]) || 0, Number(x.zaman) || 0)); }
  const ids = sahneIdleri(projeOku(is)), eksik = [];
  for (const id of ids) {
    const r = sm.get(id);
    if (r && (r.kod !== null || Number(r.yedek) === 1)) continue;
    const deneme = Number(r?.deneme) || 0;
    if (deneme >= SAHNE_DENEME_MAX) continue;
    const a = am.get(`sahne:${id}:${deneme}`);
    if (a && Number(a.acik) === 1 && now - Number(a.zaman) < PRO_KILIT_MS) continue;   // bu deneme hâlâ sürüyor
    if (!isBayat && now - Math.max(Number(r?.guncelleme) || 0, sahneSon.get(id) || 0) < BEKCI_BAYAT_MS) continue;   // son bekçi: bu sahne taze
    eksik.push(sahneMesaj(is.is_id, id, deneme));
  }
  if (!eksik.length) {
    if (ids.length) await turGecisArka(c, is.is_id, ids.length, now);
    return { devam: true, yeniden: 0 };
  }
  return { devam: true, yeniden: (await kuyrukGonder(c.env, eksik, { kademe: SAHNE_KADEME_SN })) ? eksik.length : 0 };
}

async function arkaBekci(c, m, now) {
  if (typeof m.is_id !== "string" || !IS_ID_RE.test(m.is_id) || !Number.isInteger(m.n) || m.n < 1 || m.n > BEKCI_MAX) return { sonuc: "atla", neden: "mesaj" };
  const is = await c.db.prepare("SELECT * FROM aivideo_pro_is WHERE is_id = ?").bind(m.is_id).first();
  if (!is || !BEKCI_DURUM.includes(is.durum)) return { sonuc: "atla", neden: "durum" };
  if (!(await yuvaAl(c, is.is_id, "bekci:" + m.n, now))) return { sonuc: "atla", neden: "kayitli" };
  const yonet = nesne(m.yonet) && m.yonet.adim === ARKA_ADIM && m.yonet.is_id === m.is_id ? m.yonet : null;
  const r = is.durum === "yonetmen" ? await bekciYonet(c, is, yonet, now) : await bekciSahne(c, is, now, m.n === BEKCI_MAX);
  if (r.devam && m.n < BEKCI_MAX) {
    const gecikme = r.gecikme ?? (m.n + 1 === BEKCI_MAX ? BEKCI_SON_SN : ARKA_BEKCI_SN);
    await kuyrukGonder(c.env, [arkaBekciMesaj(is.is_id, m.n + 1, is.durum === "yonetmen" ? yonet : null)], { delaySeconds: gecikme });
  }
  return { sonuc: "tamam", durum: is.durum, yeniden: r.yeniden };
}

// ---------------------------------------------------------------- vpux36: eleştiri ----------------------------------------------------------------
// elestiri: { v, adim: "elestiri", is_id, tur, sha }. Mesaj başına tek eleştiri (Opus, görselli; ≈ 45 sn duvar, CPU bugünkü HTTP isteğiyle
// aynı iş: base64 + istem). Sıra: iş satırı → kapı → R2'den PNG (hesap anahtarıyla) → sayfaIsle (llmAdim (is_id, tur, 'elestiri')
// idempotent: çift teslimde ikinci LLM yok) → nesne silinir. İş bu turu artık beklemiyorsa (işlendi, silindi, taslak/arıza) nesne silinir,
// LLM yok. Nesne yoksa (send hatasında HTTP sildi, cron sildi) atla; özeti mesajınkinden farklıysa (aynı tura yeni yükleme) atla ve nesneye
// dokunma: yeni mesaj işler. Geçici LLM hatasında 30 sn sonra yeniden (3. hatada iş HATA_SINIR ile arızaya düşer); adım başka çağrıda
// sürüyorsa 310 sn sonra (kilit o zaman devralınır). İstemci /pro/is { tur } yoklar; mesaj kaybolursa durgunlukta bugünkü yoldan gönderir.
// İnceleme 1: günlük havuz kuyruğa girmeden önce denetlenir (sayfaKuyruk havuzYeter, temkinli pay); yalnız arada dolarsa burada 'tavan'
// atla olur ve istemci durgunlukta (90 sn) bugünkü yoldan gönderip hatayı görür. Kapı da HTTP'de geçilmişti (arada kapanması aynı yol).
const HEX64 = /^[0-9a-f]{64}$/;
async function arkaElestiri(c, m) {
  if (typeof m.is_id !== "string" || !IS_ID_RE.test(m.is_id) || !Number.isInteger(m.tur) || m.tur < 1 || m.tur > PRO_TUR_UST
    || typeof m.sha !== "string" || !HEX64.test(m.sha)) return { sonuc: "atla", neden: "mesaj" };
  const sil = () => geciciSil(c.env, [geciciAnahtar(m.is_id, m.tur)]).catch(e => log("gecici", e));
  const is = await c.db.prepare("SELECT * FROM aivideo_pro_is WHERE is_id = ?").bind(m.is_id).first();
  if (!is || is.durum !== "tur" || Number(is.tur_no) !== m.tur - 1) { await sil(); return { sonuc: "atla", neden: "durum" }; }
  const uid = Number(is.kullanici), pro = proAyar(c.env);
  if (!pro || !(await proGorunurUid(c, uid))) { await sil(); return { sonuc: "atla", neden: "kapi" }; }
  let g;
  try { g = await geciciOku(c.env, m.is_id, m.tur, uid); } catch (e) { log("gecici oku", e); return { tekrar: SAHNE_TEKRAR_SN }; }
  if (!g) return { sonuc: "atla", neden: "png_yok" };
  if (g.sha !== m.sha) return { sonuc: "atla", neden: "eski" };
  if (!pngMi(g.png) || g.png.length > SAYFA_MAX) { await sil(); return { sonuc: "atla", neden: "png" }; }
  await c.db.prepare("UPDATE aivideo_pro_is SET arka = arka + 1 WHERE is_id = ?").bind(is.is_id).run().catch(e => { if (!noTable(e)) throw e; });
  const s = await sayfaIsle(c, { user: { id: uid }, site: SMC_APP }, pro, is, m.tur, m.sha, g.png);
  const r = s.govde;
  if (!r.ok) {
    if (r.error === "suruyor") return { tekrar: ARKA_TEKRAR_SN };
    if (GECICI.has(r.error) && !r.ariza) return { tekrar: SAHNE_TEKRAR_SN };
    await sil();
    return { sonuc: "atla", neden: r.error };
  }
  await sil();
  return { sonuc: "tamam", durum: r.durum, tur: r.tur };
}

// LLM'siz canlı ölçüm: okuma sayısı ve bekleme mesajdan (sınırlı), yazım yok. Günlük satırı: duvar süresi ve yapılan okuma.
async function arkaDene(c, m) {
  const sorgu = kirp(m.sorgu, 0, DENE_SORGU_MAX), bekle = kirp(m.bekle_ms, 0, DENE_BEKLE_MAX);
  const t0 = Date.now();
  let n = 0;
  for (let i = 0; i < sorgu; i++) {
    await c.db.prepare("SELECT durum FROM aivideo_pro_is WHERE is_id = ?").bind(i.toString(16).padStart(32, "0")).first();
    n++;
  }
  const t1 = Date.now();
  if (bekle) await new Promise(coz => setTimeout(coz, bekle));
  const olcum = { sorgu: n, d1_ms: t1 - t0, bekle_ms: bekle, duvar_ms: Date.now() - t0, etiket: typeof m.etiket === "string" ? m.etiket.slice(0, 40) : "" };
  console.log("avpro arka dene " + JSON.stringify(olcum));
  return { sonuc: "tamam", dene: olcum };
}

// Tek mesaj → { sonuc, ... } ya da { tekrar }. Bilinmeyen mesaj atlanır (onaylanır, yeniden denenmez).
export async function proArkaAdim(env, govde, o = {}) {
  const c = arkaBaglam(env, o), now = o.now ?? Date.now();
  if (!nesne(govde)) return { sonuc: "atla", neden: "mesaj" };
  if (govde.adim === "dene") return proAyar(env) ? arkaDene(c, govde) : { sonuc: "atla", neden: "kapi" };
  if (govde.adim === ARKA_ADIM) return arkaYonet(c, govde, now);
  if (govde.adim === "sahne") return arkaSahne(c, govde);
  if (govde.adim === "bekci") return arkaBekci(c, govde, now);
  if (govde.adim === ARKA_ELESTIRI) return arkaElestiri(c, govde);
  return { sonuc: "atla", neden: "adim" };
}

// index.js queue(batch, env, ctx). Beklenmedik hatada mesaj ARKA_TEKRAR_SN sonra yeniden denenir (adım kilidi o zaman devralınır).
export async function proArkaKuyruk(batch, env, ctx, o = {}) {
  for (const msg of batch?.messages || []) {
    let r;
    try { r = await proArkaAdim(env, msg.body, { ...o, ctx }); }
    catch (e) { log("hata", e); r = { tekrar: ARKA_TEKRAR_SN }; }
    if (r?.tekrar) msg.retry({ delaySeconds: r.tekrar });
    else msg.ack();
  }
}
