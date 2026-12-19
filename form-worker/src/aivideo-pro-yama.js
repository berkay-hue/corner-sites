// AI Video Pro (F19-7, plan §2.1 g–h) — eleştiri yamalarının sunucu tarafı uygulaması.
// İstemcideki yamaUygula (sites/app.socialmediacorner.co/assets/aivideo-pro.js) ile bayt bayt aynı kurallar ve hata kodları:
// { sahne, eski, yeni }; eski sahne kodunda TAM BİR KEZ geçer ('yok' / 'cok'), utf8(eski)+utf8(yeni) ≤ 2 KB ('boyut'), turda en çok
// 8 yama ('sinir'), sahne kodu ≤ 12 KB ve toplam ≤ 40 KB ('kod_boyut'). Sunucu ek olarak her başarılı yamadan sonra sahne kodunu
// OZEL_KOD_MAX + YASAK + biçim/sözdizimi denetiminden (aivideo-sahne-kontrol.js denetle) geçirir; geçmeyen yama geri alınır
// (hata "denetim:<neden>"). Kod çalıştırılmaz (Worker'da eval yok); sözdizimi denetimi denetle'nin biçim/tek çağrı taramasıdır.
// Saf modül: D1/ağ yok. CPU: girdi ≤ 24 sahne × 12 KB, en çok 8 indexOf + 8 denetle (doğrusal).

import { denetle } from "./aivideo-sahne-kontrol.js";

export const KOD_MAX = 12288, TOPLAM_MAX = 40960, YAMA_BOY = 2048, YAMA_MAX = 8;

// İstemci utf8 ile aynı (yalnız geçerli vekil çift 4 bayt; yalnız kalan vekil 3 bayt)
export function utf8(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) { n += 4; i++; } else n += 3;
  }
  return n;
}
const duzNesne = x => !!x && typeof x === "object" && !Array.isArray(x);

// sahneler: [{ id, kod }] (kopyalanır, girdi değişmez). → { sahneler, uygulanan: [i], hatalar: [{ i, sahne, hata }] }
export function yamaUygula(sahneler, yamalar) {
  const L = (Array.isArray(sahneler) ? sahneler : []).map(s => (duzNesne(s) ? Object.assign({}, s) : s));
  const uygulanan = [], hatalar = [];
  const toplam = () => L.reduce((a, s) => a + (duzNesne(s) && typeof s.kod === "string" ? utf8(s.kod) : 0), 0);
  (Array.isArray(yamalar) ? yamalar : []).forEach((y, i) => {
    const id = duzNesne(y) && typeof y.sahne === "string" ? y.sahne : "";
    const hata = h => hatalar.push({ i, sahne: id.slice(0, 40), hata: h });
    if (i >= YAMA_MAX) return hata("sinir");
    if (!id || typeof y.eski !== "string" || !y.eski.length || typeof y.yeni !== "string") return hata("bicim");
    if (utf8(y.eski) + utf8(y.yeni) > YAMA_BOY) return hata("boyut");
    const s = L.find(x => duzNesne(x) && x.id === id);
    if (!s || typeof s.kod !== "string") return hata("sahne");
    const a = s.kod.indexOf(y.eski);
    if (a < 0) return hata("yok");
    if (s.kod.indexOf(y.eski, a + 1) >= 0) return hata("cok");
    const eski = s.kod;
    s.kod = eski.slice(0, a) + y.yeni + eski.slice(a + y.eski.length);
    if (!s.kod.length || utf8(s.kod) > KOD_MAX || toplam() > TOPLAM_MAX) { s.kod = eski; return hata("kod_boyut"); }
    // sunucu ek kapısı: yamalı kod yeniden denetlenir; geçmezse geri alınır
    const d = denetle(s.kod);
    if (!d.ok) { s.kod = eski; return hata("denetim:" + d.hata); }
    uygulanan.push(i);
  });
  return { sahneler: L, uygulanan, hatalar };
}
