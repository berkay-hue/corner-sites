// 23.12 Ek hak bakiyesi (yönetim paneli "Hak ekle"; Berkay: "panelden arttıramıyorum, oradan arttırma alanı olmalı").
// Aylık plan hakları (gen_month lb = LinkedIn + blog, vg = kısa video + görsel) bitince düşülen kalıcı bakiye. Göç yok: gen_usage
// satırı day 'lb_ek' | 'vg_ek', key 'u:<id>', kind 'lbe' | 'vge', n = kalan (ses_ek kalıbı). genCleanup yalnız günlük (rakamla başlayan)
// satırları siler → ay dönümünde silinmez. Düşme sırası: önce plan hakkı, plan bitince ek. Ekten karşılanan üretim de gen_month'a
// yazılır (gen_month = bu ay TOPLAM üretim; plan hakkının kullanımı min(gen_month, limit)), böylece yönetimdeki "bu ay üretim" eksik saymaz.
// Bu modül saf yardımcılar + SQL sabitleri: D1 çağrısı yok (generate.js reserve ek kalemini çalıştırır).
export const EK_TUR = Object.freeze(["lb", "vg"]);
export const EK_GUN = Object.freeze({ lb: "lb_ek", vg: "vg_ek" });
export const EK_KIND = Object.freeze({ lb: "lbe", vg: "vge" });
export const EK_MAX_EKLE = 1000;       // tek seferde en çok (yönetim ucu 1..1000)
export const EK_BAKIYE_MAX = 100000;   // toplam bakiye tavanı
export const ekKey = uid => "u:" + uid;

// reserve kalemi ek:true → generate.js up/down bu iki deyimi kullanır. Düşme koşullu (bakiye yetmezse satır dönmez → kalem başarısız);
// iade satır yoksa yeniden oluşturur (bakiye sıfırlanıp silinmiş olsa da hak kaybolmaz).
export const EK_DUS = "UPDATE gen_usage SET n = n - ? WHERE day = ? AND key = ? AND n >= ? RETURNING n";
export const EK_IADE = "INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, ?, ?) ON CONFLICT(day, key) DO UPDATE SET n = gen_usage.n + excluded.n";
// Taşma iadesi (inceleme 23.12 #1/#3): ayrılmış bir aylık hak (mo) iade edilirken gen_month satırı plan tavanının (lim = mmax − off)
// üstündeyse taşan pay ek bakiyeye döner: MIN(inc, n − lim). Aynı batch'te M_DECR'den ÖNCE çalışır. Böylece "ek = verilen ek −
// max(0, toplam üretim − lim)" eşitliği, eşzamanlı plan/ek yolları hangi sırayla iade edilirse edilsin korunur: plan yolundan
// ayrılan hak, araya ek yolundan bir üretim girmişken iade edilince birim kaybolmaz; ek yolunun iadesi de ek kalemine bakmadan
// aynı hesapla döner (ek kalemi ayrıca iade edilmez, çift sayılmaz). Bağlar: day, key, kind, inc, lim, month, user_id, kind, lim.
export const EK_TASMA = `INSERT INTO gen_usage (day, key, kind, n) SELECT ?, ?, ?, MIN(?, n - ?) FROM gen_month
  WHERE month = ? AND user_id = ? AND kind = ? AND n > ? ON CONFLICT(day, key) DO UPDATE SET n = gen_usage.n + excluded.n`;
export const tasmaBind = (st, i) => st.bind(EK_GUN[i.kind], ekKey(i.user), EK_KIND[i.kind], i.inc, i.lim, i.month, i.user, i.kind, i.lim);

// Ay kalanı (plan + ek): plan kalanı negatif olmaz (gen_month limitin üstünde olabilir: ekten karşılanan üretim)
export const ayKalan = (mmax, m, ek) => Math.max(0, (Number(mmax) || 0) - (Number(m) || 0)) + Math.max(0, Number(ek) || 0);

// Aylık hak kalemleri (generate.js reserve biçimi). m = sayılan kullanım (demo'da deneme toplamı), off = m'nin bu ay dışındaki payı,
// mmax = plan sınırı (yöneticide SINIRSIZ → her zaman "plan" yolu), ek = ek bakiye. → { kalemler, kaynak } | null (hak yetmez).
// "plan": bugünkü davranış birebir (mo tavanı mmax − off). "ek"/"karma": mo iyimser kilitle (okunan değer + inc; araya başka üretim
// girdiyse kalem düşer, çağıran bir kez yeniden okur) + ek bakiyeden inc − plan kalanı.
// mo kalemi lim (= mmax − off, gen_month satırının plan tavanı) taşır: generate.js decr iadede taşmayı ek bakiyeye çevirir (EK_TASMA).
// sinirsiz (yönetici; aivideo ayTavan sınırı kayan bir değer) → lim yok, iade düz M_DECR (ek bakiyeye dokunulmaz).
export function hakKalemleri({ month, uid, kind, inc, m, off = 0, mmax, ek = 0, sinirsiz = false }) {
  if (!(inc > 0)) return { kalemler: [], kaynak: "yok" };
  const p = Math.max(0, mmax - m), lim = sinirsiz ? {} : { lim: mmax - off };
  if (p >= inc) return { kalemler: [{ name: "mo", month, user: uid, kind, inc, max: mmax - off, ...lim }], kaynak: "plan" };
  if (p + Math.max(0, ek) < inc) return null;
  return {
    kalemler: [
      { name: "mo", month, user: uid, kind, inc, max: m - off + inc, ...lim },
      { name: "ek", ek: true, day: EK_GUN[kind], key: ekKey(uid), kind: EK_KIND[kind], inc: inc - p },
    ],
    kaynak: p > 0 ? "karma" : "ek",
  };
}

// Kısmi iade (k birim, k ≤ ayrılan inc): mo k azalır, ek min(ek payı, k) geri gelir (önce ek iade edilir; inc − k birim baştan
// ayrılsaydı plan payı önce düşerdi). k = inc → kalemlerin tamamı. lim'li mo varken decr ek kalemini atlar, ek payı EK_TASMA ile
// gen_month taşmasından hesaplanır (sıralı durumda aynı sonuç: min(k, n − lim)).
export function hakIade(kalemler, k) {
  const out = [];
  for (const i of kalemler) {
    const n = Math.min(i.inc, k);
    if (n > 0) out.push({ ...i, inc: n });
  }
  return out;
}

// Ek kalemi ayrıldıysa kalan bakiye (reserve n.ek), yoksa okunan bakiye
export const ekSonra = (r, ek) => r?.n?.ek !== undefined ? r.n.ek : ek;
