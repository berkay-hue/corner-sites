/* aivideo-sema.js — SmcAvSema: SMC-AV v1 film şeması için tarayıcı tarafı saf fonksiyonlar (DOM yok, ağ yok).
   - aivideoTemizle / revizeTemizle / sahneTemizle: form-worker/src/aivideo.js ile BİREBİR aynı kurallar (vektör testi
     form-worker/src/aivideo-motor.test.mjs her iki tarafı aivideo-vektor.json ile karşılaştırır). Biri değişirse öteki de değişir.
   - SABLONLAR + sablonUret: 0 token, LLM'siz film iskeletleri (tasarim-guvenli §3.6).
   - kaliteKapisi / otomatikDuzelt: kalite kapısı (kanca, doruk, okuma süresi, flash, parçacık, kapak, süre hedefi).
   - sahneKareleri / filmSuresi / sahneBul: vuruştan kareye; kesmeler vuruş üstünde, birikimli yuvarlama (kayma yok).
   Klasik <script defer> ile yüklenir; tek genel ad window.SmcAvSema. Node testinde module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvSema) kok.SmcAvSema = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------- sabitler (worker aivideo.js ile aynı) ---------- */
  const PALET = ['smc-amber', 'gece', 'kagit', 'okyanus', 'orman', 'mono', 'marka'];
  // F9D1 hareket paketleri: sıra ve adlar sabit (ilk üçü eski projelerin tarzı; motor paketi tarz adıyla bulur)
  const TARZ = ['kinetik', 'veri', 'kurumsal', 'neon', 'editoryal', 'brutal', 'minimal', 'pop', 'sinematik', 'retro', 'organik'];
  // plan girdisinde ek değer (model seçer); film.tarz her zaman TARZ'dan biridir
  const TARZ_OTO = 'oto';
  const RUH = ['sakin', 'enerjik', 'kurumsal', 'gerilim', 'neseli'];
  const TUR = ['kinetic', 'data', 'diagram', 'grid', 'kapanis'];
  const BOLUM = ['hook', 'build', 'stop', 'peak', 'resolve'];
  const GECIS = ['cut', 'flash', 'flip', 'flood', 'iris', 'whip', 'push'];
  const KAMERA = ['sabit', 'yaklas', 'kay', 'sars'];
  const EFEKT = ['yok', 'sarkac', 'spot', 'uc_adim', 'kapanis_hapi', 'parcacik', 'maske', 'sayac', 'halka'];
  const MOD = ['slam', 'rise', 'words', 'chapter'];
  const GRAFIK = ['bars', 'line', 'count', 'ring'];
  const SURE = [15, 30, 45, 60];
  const DIL = ['tr', 'en'];
  const AV = Object.freeze({ SAHNE: 40, SAHNE_HAM: 80, SATIR: 4, SATIR_KAR: 48, FLASH: 2 });
  const VURUS0 = { kinetic: 4, data: 6, diagram: 6, grid: 6, kapanis: 4 };
  const HEX_RE = /^#[0-9a-f]{6}$/;
  /* F10 U3: kompozitör alanları (isteğe bağlı; yoksa bugünkü görüntü). Hareket adları aivideo-hareket.js ile aynı (test denetler). */
  const H_GIRIS = ['solma', 'yukselme', 'dusme', 'soldan', 'sagdan', 'buyume', 'kuculme', 'maske_silme', 'harf_harf', 'donme', 'bulanik_netles'];
  const H_CIKIS = ['solma', 'yukari_cik', 'asagi_cik', 'sola_kay', 'saga_kay', 'buyuyerek', 'kuculerek', 'maske_kapan', 'dagilma', 'bulaniklas'];
  const H_EGRI = ['dogrusal', 'expoOut', 'icDis', 'geri', 'elastik', 'sekme', 'basamak'];
  const H_KAMERA = ['yaklas', 'uzaklas', 'yatay_kay', 'dikey_kay', 'nefes', 'egim', 'sars'];
  const YONETIM = Object.freeze({ tempo: ['sakin', 'orta', 'hizli'], ton: ['ciddi', 'samimi', 'enerjik', 'ilham'], vurgu: ['rakam', 'urun', 'fiyat', 'musteri', 'cta'],
    acilis: ['oto', 'soru', 'rakam', 'sert'], kapanis: ['oto', 'cta', 'hap', 'sessiz'] });
  /* tarzın kendi bpm aralığı (paket yapi.bpm ile aynı; test denetler). Sema sınırı = [min(88, alt), max(140, üst)]; güvenli genel sınır 80–150. */
  const TARZ_BPM = Object.freeze({ kinetik: [116, 140], veri: [96, 120], kurumsal: [86, 108], neon: [124, 148], editoryal: [84, 104], brutal: [120, 150],
    minimal: [80, 100], pop: [120, 136], sinematik: [86, 110], retro: [100, 124], organik: [88, 110] });
  const BPM_SINIR = Object.freeze([80, 150]);
  /* F11: 7. alan (isteğe bağlı) = özel sahne teknik kodları ('-' ya da en çok 3 kod); tür dizisinde özel sahne 'o'. Eski 6 alanlı imza geçerli. */
  const IMZA_RE = /^[kdrgco]{1,40}\|[cfpoiwu]{1,40}\|[koms-]{1,40}\|(sakin|orta|hizli)\|(soru|rakam|sert)\|(cta|hap|sessiz)(\|(-|[a-z]{2,3}(,[a-z]{2,3}){0,2})(\|g:[a-z]{2})?)?$/;
  // F11b görsel dil kartları (sunucu kataloğu ve aivideo-gorsel-dil.js ile aynı 12 kod; testle eşlenir)
  const GORSEL_KOD = Object.freeze(['hy', 'im', 'kk', 'ic', 'vr', 'kl', 'ec', 'ub', 'gb', 'rg', 'fm', 'ng']);
  /* F11 Yaratıcı mod: tur "ozel" = kabukta (smc-sahne) çizilen kodlu sahne; ozel = { teknik, yedek_tur, kod_id?, kod? }.
     yedek_tur TUR'dan biridir ve sahnenin geri kalanı (satırlar, grafik, kartlar...) o türün kurallarıyla temizlenir: kabuk
     çökerse motor aynı sahneyi şablonla çizer. kod yalnız istemci taslağında (IndexedDB) durur; ≤ 12 KB UTF-8. */
  const OZEL_KOD_MAX = 12288;
  const TEKNIK_RE = /^[a-z]{2,3}$/;
  const KOD_ID_RE = /^[A-Za-z0-9_-]{1,32}$/;

  /* ---------- metin temizliği ---------- */
  const BOSLUK_YAP = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;
  const SIL = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const duz = v => String(v).normalize('NFC').replace(BOSLUK_YAP, ' ').replace(SIL, '').replace(/\s+/g, ' ').trim();

  function metin(v, max) {
    if (typeof v !== 'string' && typeof v !== 'number') return '';
    const s = duz(v), cp = [...s];
    if (cp.length <= max) return s;
    const k = cp.slice(0, max);
    const sp = k.lastIndexOf(' ');
    return (sp >= max * 0.6 ? k.slice(0, sp) : k).join('').trim();
  }
  /* Worker toLowerCase() kullanır; enum değerleri ASCII olduğundan "en-US" ile aynı sonuç (kit lint tr-locale). */
  const sec = (v, list, d = null) => {
    if (typeof v !== 'string') return d;
    const s = v.normalize('NFC').trim().toLocaleLowerCase('en-US');
    return list.includes(s) ? s : d;
  };
  const kelime = s => (String(s).match(/\S+/g) || []).length;
  /* bpmSinir(tarz) → [alt, üst]: bilinmeyen tarzda bugünkü 88–140 */
  const bpmSinir = t => {
    const r = TARZ.includes(t) ? TARZ_BPM[t] : null;
    return r ? [Math.min(88, r[0]), Math.max(140, r[1])] : [88, 140];
  };
  /* hareket adları büyük/küçük harf duyarlı (expoOut, icDis) */
  const ad = (v, list) => (typeof v === 'string' && list.includes(v) ? v : null);
  function hareketTemizle(h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
    const o = {}, g = ad(h.giris, H_GIRIS), c = ad(h.cikis, H_CIKIS), e = ad(h.egri, H_EGRI), k = ad(h.kamera_stil, H_KAMERA);
    if (g) o.giris = g;
    if (c) o.cikis = c;
    if (e) o.egri = e;
    if (k) o.kamera_stil = k;
    if (typeof h.ritim === 'number' && Number.isFinite(h.ritim)) o.ritim = Math.round(clamp(h.ritim, 0.45, 0.85) * 100) / 100;
    return Object.keys(o).length ? o : null;
  }
  function yonetimTemizle(y) {
    if (!y || typeof y !== 'object' || Array.isArray(y)) return null;
    const o = {};
    for (const k of ['tempo', 'ton']) { const v = sec(y[k], YONETIM[k]); if (v) o[k] = v; }
    const vg = [];
    for (const x of Array.isArray(y.vurgu) ? y.vurgu.slice(0, 16) : []) { const v = sec(x, YONETIM.vurgu); if (v && !vg.includes(v)) vg.push(v); }
    if (vg.length) o.vurgu = vg;
    if (Number.isInteger(y.sahne_sayisi) && y.sahne_sayisi >= 4 && y.sahne_sayisi <= 14) o.sahne_sayisi = y.sahne_sayisi;
    for (const k of ['acilis', 'kapanis']) { const v = sec(y[k], YONETIM[k]); if (v) o[k] = v; }
    return Object.keys(o).length ? o : null;
  }
  const tohumAl = v => (Number.isInteger(v) && v >= 0 && v <= 0xffffffff ? v : null);

  /* otoTarz: model geçerli tarz döndürmediğinde temizlenmiş içerikten deterministik paket (hep kinetik'e düşmez).
     FNV-1a 32; worker aivideo.js otoTarz ile birebir. kacin'dakiler (son kullanılanlar) mümkünse atlanır. */
  function otoTarz(baslik, sahneler, kacin) {
    const k = Array.isArray(kacin) ? kacin : [];
    const aday = TARZ.filter(x => !k.includes(x));
    const liste = aday.length ? aday : TARZ;
    const s = String(baslik || '') + '|' + sahneler.map(x => x.satirlar.join(' ')).join('|');
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return liste[h % liste.length];
  }
  /* filmTarz: kullanıcı seçtiyse o; oto'da modelinki, model kacin'deki tarzı döndürdüyse (başka aday varsa) otoTarz.
     Worker aivideo.js filmTarz ile birebir. */
  function filmTarz(hedef, raw, baslik, sahneler) {
    const t = sec(hedef.tarz, TARZ);
    if (t) return t;
    const k = Array.isArray(hedef.kacin) ? hedef.kacin : [];
    const m = sec(raw.tarz, TARZ);
    if (m && !(k.includes(m) && TARZ.some(x => !k.includes(x)))) return m;
    return otoTarz(baslik, sahneler, k);
  }

  const BIRLER = { iki: 2, 'üç': 3, 'dört': 4, 'beş': 5, 'altı': 6, yedi: 7, sekiz: 8, dokuz: 9 };
  const ONLAR = { on: 10, yirmi: 20, otuz: 30, 'kırk': 40, elli: 50 };
  const UZUN = 'saat|dakika|saniye|hafta|kişi|adım|sayfa|puan|müşteri|ürün|proje|ülke|şehir|çalışan';
  const KISA = 'ay|gün|yıl|kat|kez|dk|sn';
  const EK = '(?:l[ıiuü]k|l[ae]r\\p{L}*|d[ae]n?|t[ae]n?|[ıiuü]n?|n[ıiuü]n)?';
  const SAYI_RE = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:(${Object.keys(ONLAR).join('|')})(?:\\s+(bir|${Object.keys(BIRLER).join('|')}))?|(${Object.keys(BIRLER).join('|')})|(yüz))(\\s+buçuk)?`
    + `(?=\\s+(?:(?:${UZUN})\\p{L}*|(?:${KISA})${EK}(?!\\p{L})))`, 'gu');
  const BIR_SAYI = Object.assign({ bir: 1 }, BIRLER);

  function sayiDuzelt(s) {
    if (!s) return s;
    return s.replace(SAYI_RE, (_, on, birlik, tek, yuz, bucuk) => {
      const n = on ? ONLAR[on] + (birlik ? BIR_SAYI[birlik] : 0) : tek ? BIRLER[tek] : 100;
      return bucuk ? `${n},5` : String(n);
    }).replace(/(?<![\p{L}\p{N}.,])(\d+)\.(\d)(?![\p{N}.,])/gu, '$1,$2');
  }

  const sayi = v => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && /^-?\d+([.,]\d+)?$/.test(v.trim()) ? Number(v.trim().replace(',', '.')) : NaN;
    return Number.isFinite(n) ? Math.round(clamp(n, -1e12, 1e12) * 100) / 100 : null;
  };

  function satirlar(v, tr) {
    const a = Array.isArray(v) ? v : typeof v === 'string' ? [v] : [];
    const out = [];
    for (const x of a.slice(0, 16)) {
      const s = metin(x, AV.SATIR_KAR);
      if (s) out.push(tr ? metin(sayiDuzelt(s), AV.SATIR_KAR) : s);
      if (out.length >= AV.SATIR) break;
    }
    return out;
  }
  const tm = (v, max, tr) => { const s = metin(v, max); return tr && s ? metin(sayiDuzelt(s), max) : s; };

  const utf8Boy = str => {
    let n = 0;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) { n += 4; i++; } else n += 3;
    }
    return n;
  };
  const kodIdGecerli = v => (Number.isSafeInteger(v) && v > 0) || (typeof v === 'string' && KOD_ID_RE.test(v));
  /* F6 (k7 kabuğu): sunucunun yalnız k7 planında yazdığı alanlar; form-worker/src/aivideo-k7.js sahneK7Temizle ile BİREBİR. Yoksa çıktı eskisiyle aynı. */
  const ANLATI = Object.freeze(['beklenti_gercek', 'once_sonra', 'sorun_cozum', 'itiraz_cevap', 'perde_arkasi', 'veri_soku', 'hikaye']);
  const KADRAJ = Object.freeze(['genis', 'orta', 'yakin', 'ustten', 'yandan']);
  const POZ = Object.freeze(['ayakta', 'yuruyor', 'kosuyor', 'oturuyor', 'yaziyor', 'tasiyor', 'isaret', 'omuzsilk', 'cokmus', 'seviniyor']);
  const IFADE = Object.freeze(['notr', 'mutlu', 'gulen', 'uzgun', 'saskin', 'kizgin', 'dusunceli', 'utangac']);
  const K7_ISARET_MAX = 8192;
  const katla = x => String(x == null ? '' : x).normalize('NFC').replace(/[İI]/g, 'i').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();   // lint-izin: karşılaştırma anahtarı, sunucu katla ile birebir
  const seciliKod = (x, L) => (typeof x === 'string' && L.includes(x.trim().toLowerCase()) ? x.trim().toLowerCase() : undefined);   // lint-izin: ASCII kod, sunucu ile birebir
  const adTemiz = x => Array.from(String(typeof x === 'string' ? x : '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}"'`\\]+/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 24).join('').trim();
  function sahneK7Temizle(x, s) {
    const k = seciliKod(x.kadraj, KADRAJ), kr = [], gor = new Set();
    if (k) s.kadraj = k;
    for (const o of Array.isArray(x.karakterler) ? x.karakterler.slice(0, 6) : []) {
      const ad = o && typeof o === 'object' ? adTemiz(o.ad) : '', a = katla(ad);
      if (!a || gor.has(a)) continue;
      gor.add(a);
      kr.push({ ad, poz: seciliKod(o.poz, POZ) || 'ayakta', ifade: seciliKod(o.ifade, IFADE) || 'notr' });
      if (kr.length >= 2) break;
    }
    if (kr.length) { s.karakterler = kr; delete s.klip; }
  }
  /* veri.k7 işareti (README sözleşmesi): yalnız düz nesne, v 1 ve sınır içindeyse saklanır; alanları kabuk ayrıca süzer */
  function k7IsaretTemizle(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== 1) return null;
    let j;
    try { j = JSON.stringify(o); } catch (e) { return null; }
    return utf8Boy(j) <= K7_ISARET_MAX ? JSON.parse(j) : null;
  }
  /* projenin kabuğu: kayıtlı sürümünden (film.kabuk) ya da sahne işaretinden; eski projeler 3 */
  const filmKabuk = f => (f && typeof f === 'object' && (f.kabuk === 7 || (Array.isArray(f.sahneler) && f.sahneler.some(s => s && s.ozel && s.ozel.k7))) ? 7 : 3);

  /* ozelId(sahne, i) → kabuktaki sahne kimliği: 's<i>' (+ '_<kod_id>'); kabuk ID_RE /^[A-Za-z0-9_-]{1,40}$/ ile uyumlu. */
  const ozelId = (s, i) => 's' + i + (s && s.ozel && kodIdGecerli(s.ozel.kod_id) ? '_' + s.ozel.kod_id : '');

  function sahneTemizle(x, opt) {
    opt = opt || {};
    if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
    if (sec(x.tur, ['ozel'])) {
      const o = x.ozel && typeof x.ozel === 'object' && !Array.isArray(x.ozel) ? x.ozel : {};
      const s = sahneTemizle(Object.assign({}, x, { tur: sec(o.yedek_tur, TUR, 'kinetic'), ozel: undefined }), opt);
      if (!s) return null;
      const teknik = typeof o.teknik === 'string' ? o.teknik.trim().toLocaleLowerCase('en-US') : '';
      if (!TEKNIK_RE.test(teknik)) return s;           // teknik yoksa düz şablon sahnesi
      const oz = { teknik, yedek_tur: s.tur };
      if (kodIdGecerli(o.kod_id)) oz.kod_id = o.kod_id;
      if (typeof o.kod === 'string' && o.kod && utf8Boy(o.kod) <= OZEL_KOD_MAX) {
        oz.kod = o.kod;
        const k7 = k7IsaretTemizle(o.k7);
        if (k7) oz.k7 = k7;
      }
      s.tur = 'ozel'; s.ozel = oz;
      delete s.hareket;                                // özel sahneye hareket paketi atanmaz
      return s;
    }
    const tur0 = sec(x.tur, TUR);
    if (!tur0) return null;
    const v = Number(x.vurus);
    const s = {
      tur: tur0, bolum: sec(x.bolum, BOLUM, 'build'),
      vurus: Number.isFinite(v) && v > 0 ? clamp(Math.round(v), 1, 32) : VURUS0[tur0],
      gecis: sec(x.gecis, GECIS, 'push'), kamera: sec(x.kamera, KAMERA, 'sabit'), efekt: sec(x.efekt, EFEKT, 'yok'),
      satirlar: satirlar(x.satirlar, opt.tr), mod: sec(x.mod, MOD, 'rise'),
    };
    if (tur0 === 'data') {
      const g = x.grafik && typeof x.grafik === 'object' && !Array.isArray(x.grafik) ? x.grafik : {};
      const noktalar = [];
      for (const p of Array.isArray(g.noktalar) ? g.noktalar.slice(0, 16) : []) {
        if (!p || typeof p !== 'object') continue;
        const e = tm(p.e, 16, opt.tr), d = sayi(p.d);
        if (e && d !== null) noktalar.push({ e, d });
        if (noktalar.length >= 8) break;
      }
      if (noktalar.length) {
        const birim = metin(g.birim, 8);
        s.grafik = { tip: sec(g.tip, GRAFIK, 'bars'), birim, noktalar, kaynakli: g.kaynakli === true && opt.kaynakli !== false };
      } else s.tur = 'kinetic';
    } else if (tur0 === 'diagram') {
      const dug = [], yeni = new Map(), ham = Array.isArray(x.dugumler) ? x.dugumler.slice(0, 16) : [];
      for (let j = 0; j < ham.length && dug.length < 5; j++) {
        const d = ham[j], e = d && typeof d === 'object' ? tm(d.e, 24, opt.tr) : '';
        if (e) { yeni.set(j, dug.length); dug.push({ e }); }
      }
      if (dug.length >= 2) {
        const bag = [], gor = new Set();
        for (const b of Array.isArray(x.baglar) ? x.baglar.slice(0, 32) : []) {
          if (!Array.isArray(b) || b.length !== 2) continue;
          const p = Number.isInteger(b[0]) ? yeni.get(b[0]) : undefined, q = Number.isInteger(b[1]) ? yeni.get(b[1]) : undefined;
          if (p === undefined || q === undefined || p === q) continue;
          const k = p < q ? `${p}-${q}` : `${q}-${p}`;
          if (gor.has(k)) continue;
          gor.add(k); bag.push([p, q]);
          if (bag.length >= 8) break;
        }
        s.dugumler = dug; s.baglar = bag;
      } else s.tur = 'kinetic';
    } else if (tur0 === 'grid') {
      const kart = [];
      for (const k of Array.isArray(x.kartlar) ? x.kartlar.slice(0, 16) : []) {
        if (!k || typeof k !== 'object') continue;
        const b = tm(k.b, 24, opt.tr), a = tm(k.a, 60, opt.tr);
        if (b) kart.push({ b, a });
        if (kart.length >= 4) break;
      }
      if (kart.length) s.kartlar = kart; else s.tur = 'kinetic';
    }
    if ((s.tur === 'kinetic' || s.tur === 'kapanis') && !s.satirlar.length) return null;
    if (s.tur !== tur0 && !s.satirlar.length) return null;
    const not = metin(x.not, 200);
    if (not) s.not = not;
    const gorsel = metin(x.gorsel, 200); // F11c yaratıcı: sahnenin yazılana göre anlamı (boşsa alan yok; standart şemada hiç gelmez)
    if (gorsel) s.gorsel = gorsel;
    // F12-3 yaratıcı: nesneler (sunucu sahneTemizle ile BİREBİR; yalnız dizgi, ≤24, boşlar atılır, en çok 3)
    const nes = (Array.isArray(x.nesneler) ? x.nesneler.slice(0, 8) : []).filter(v => typeof v === 'string').map(v => metin(v, 24)).filter(Boolean).slice(0, 3);
    if (nes.length) s.nesneler = nes;
    // F14-3 klip sorgusu (sunucu sahneTemizle ile BİREBİR; küçük harf [a-z0-9], ≤4 kelime, ≤40 karakter)
    const kq = typeof x.klip === 'string' ? x.klip.slice(0, 200).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).slice(0, 4) : [];   // lint-izin: ASCII sorgu anahtarı, sunucu sahneTemizle ile birebir
    while (kq.length && kq.join(' ').length > 40) kq.pop();
    if (kq.length) s.klip = kq.join(' ');
    sahneK7Temizle(x, s);
    const h = hareketTemizle(x.hareket);
    if (h) s.hareket = h;
    return s;
  }

  const sahneKelime = s => s.satirlar.reduce((n, x) => n + kelime(x), 0)
    + (s.kartlar || []).reduce((n, k) => n + kelime(k.b) + kelime(k.a || ''), 0)
    + (s.dugumler || []).reduce((n, d) => n + kelime(d.e), 0);
  const enAzVurus = (s, bpm) => clamp(Math.ceil(Math.max(1.5, 0.5 + 0.3 * sahneKelime(s)) * bpm / 60 - 1e-9), 1, 32);
  const topla = a => a.reduce((x, y) => x + y, 0);

  function zamanla(sahneler, bpm0, T, uyarilar, sinir) {
    const ham = sahneler.map(s => s.vurus);
    const uygula = bpm => sahneler.map((s, i) => Math.max(ham[i], enAzVurus(s, bpm)));
    const icinde = (v, bpm) => !T || Math.abs(topla(v) * 60 / bpm - T) <= 0.1 * T + 1e-9;
    let bpm = bpm0, v = uygula(bpm);
    if (!icinde(v, bpm)) {
      const b2 = clamp(Math.round(topla(v) * 60 / T), sinir[0], sinir[1]);
      const v2 = uygula(b2);
      bpm = b2; v = v2;
      if (!icinde(v, bpm)) {
        const min = sahneler.map(s => enAzVurus(s, bpm)), hedef = Math.round(T * bpm / 60), B = topla(v);
        v = v.map((x, i) => clamp(Math.round(x * hedef / B), min[i], 32));
        let fark = hedef - topla(v);
        for (let tur = 0; fark !== 0 && tur < 64; tur++) {
          let oldu = false;
          for (let i = v.length - 1; i >= 0 && fark !== 0; i--) {
            if (fark > 0 && v[i] < 32) { v[i]++; fark--; oldu = true; }
            else if (fark < 0 && v[i] > min[i]) { v[i]--; fark++; oldu = true; }
          }
          if (!oldu) break;
        }
      }
    }
    if (!icinde(v, bpm)) uyarilar.push({ kod: 'sure_hedef_disi', sure: Math.round(topla(v) * 60 / bpm * 10) / 10 });
    return { bpm, v };
  }

  function doruk(sahneler, uyarilar) {
    const B = topla(sahneler.map(s => s.vurus));
    let bas = 0;
    const m = sahneler.map(s => { const c = (bas + s.vurus / 2) / B; bas += s.vurus; return c; });
    const ok = i => m[i] >= 0.3 - 1e-9 && m[i] <= 0.6 + 1e-9;
    const yakin = list => list.reduce((a, i) => a < 0 || Math.abs(m[i] - 0.45) < Math.abs(m[a] - 0.45) ? i : a, -1);
    const pk = sahneler.map((s, i) => s.bolum === 'peak' ? i : -1).filter(i => i >= 0);
    const p = pk.length ? (pk.some(ok) ? yakin(pk.filter(ok)) : yakin(pk)) : -1;
    for (const i of pk) if (i !== p) sahneler[i].bolum = i < p ? 'build' : 'resolve';
    if (p >= 0 && ok(p)) return;
    const aday = yakin(sahneler.map((s, i) => i).filter(i => i > 0 && sahneler[i].tur !== 'kapanis' && ok(i)));
    if (aday < 0) { uyarilar.push({ kod: 'doruk_disi' }); return; }
    if (p >= 0) sahneler[p].bolum = p < aday ? 'build' : 'resolve';
    sahneler[aday].bolum = 'peak';
  }

  function akis(sahneler, i0, flash) {
    i0 = i0 || 0; flash = flash || 0;
    sahneler.forEach((s, k) => {
      if (i0 + k === 0) { s.gecis = 'cut'; s.bolum = 'hook'; }
      if (s.gecis === 'flash' && ++flash > AV.FLASH) s.gecis = 'push';
      if (k > 0 && s.efekt === 'parcacik' && sahneler[k - 1].efekt === 'parcacik') s.efekt = 'yok';
    });
  }

  const temsili = (sahneler, i0) => {
    const ix = i0 || sahneler.map((_, i) => i);
    return sahneler.flatMap((s, k) => s.grafik && !s.grafik.kaynakli ? [{ kod: 'temsili_veri', sahne: ix[k] }] : []);
  };

  function renkler(v) {
    const out = [];
    for (const x of Array.isArray(v) ? v.slice(0, 16) : []) {
      const r = typeof x === 'string' ? x.trim().toLocaleLowerCase('en-US') : '';
      if (HEX_RE.test(r) && !out.includes(r)) out.push(r);
      if (out.length >= 5) break;
    }
    return out;
  }

  /* ---------- F11d §4b: yaratıcı kipte yedek alanlar (worker yaraticiSahne / yaraticiTamamla ile birebir) ----------
     Kanca/doruk/CTA zorlaması YOK (akis/doruk/filmTarz yalnız standartta); yalnız güvenlik ve sınır temizliği. */
  const VERI_ALAN = ['grafik', 'dugumler', 'baglar', 'kartlar'];
  const doluDizi = v => Array.isArray(v) && v.length > 0;
  // Ham yaratıcı sahne → sahneTemizle biçimi; tur'u olan (özel, kayıtlı, şablon) sahne aynen geçer. Saf.
  function yaraticiSahne(x, son) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || x.tur === 'ozel' || TUR.includes(x.tur)) return x;
    const { veri, ...m } = x;
    const vd = veri && typeof veri === 'object' && !Array.isArray(veri) ? veri : {};
    for (const k of VERI_ALAN) if (vd[k] !== undefined && vd[k] !== null) m[k] = vd[k];
    const g = m.grafik && typeof m.grafik === 'object' && !Array.isArray(m.grafik);
    m.tur = son && doluDizi(m.satirlar) ? 'kapanis' : g ? 'data' : doluDizi(m.dugumler) ? 'diagram' : doluDizi(m.kartlar) ? 'grid' : 'kinetic';
    return m;
  }
  // Temizlenmiş yaratıcı filmi yerinde tamamlar: son sahne (satırı varsa, özel değilse) kapanış, öncekiler kapanış değil;
  // bolum build/resolve, gecis/kamera/efekt/mod nötr; film.tarz/muzik.ruh geçerli değerlere düşer.
  function yaraticiTamamla(film) {
    if (!film || typeof film !== 'object' || !Array.isArray(film.sahneler)) return film;
    const n = film.sahneler.length;
    film.sahneler.forEach((s, i) => {
      if (!s || typeof s !== 'object') return;
      const son = i === n - 1;
      if (son && s.tur !== 'ozel' && doluDizi(s.satirlar)) { s.tur = 'kapanis'; for (const k of VERI_ALAN) delete s[k]; }
      else if (!son && s.tur === 'kapanis') s.tur = 'kinetic';
      s.bolum = son ? 'resolve' : 'build'; s.gecis = 'push'; s.kamera = 'sabit'; s.efekt = 'yok'; s.mod = 'rise';
    });
    film.tarz = sec(film.tarz, TARZ, 'minimal');
    film.muzik = { ruh: sec(film.muzik && typeof film.muzik === 'object' ? film.muzik.ruh : null, RUH, 'kurumsal') };
    return film;
  }

  /* aivideoTemizle(raw, hedef?) → { ok:true, film, uyarilar } | { ok:false, neden } — worker ile aynı.
     F11d: hedef.yaratici === true → yaraticiSahne + yaraticiTamamla (akis/doruk/filmTarz yok, tarz hedef.tarz ya da minimal, bpm 88–140). */
  function aivideoTemizle(raw, hedef) {
    hedef = hedef || {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, neden: 'bicim' };
    const uyarilar = [], yar = hedef.yaratici === true;
    const dil = sec(hedef.dil, DIL) || sec(raw.dil, DIL, 'tr'), tr = dil === 'tr';
    const opt = { tr, kaynakli: hedef.kaynakli !== false };
    const sahneler = [], ham = Array.isArray(raw.sahneler) ? raw.sahneler.slice(0, AV.SAHNE_HAM) : [];
    for (let k = 0; k < ham.length; k++) {
      const s = sahneTemizle(yar ? yaraticiSahne(ham[k], k === ham.length - 1) : ham[k], opt);
      if (s) sahneler.push(s);
      if (sahneler.length >= AV.SAHNE) break;
    }
    if (!sahneler.length) return { ok: false, neden: 'sahne_yok' };
    if (yar) yaraticiTamamla({ sahneler }); else akis(sahneler);
    const T = SURE.includes(hedef.sure) ? hedef.sure : null;
    // başlık ve tarz zamanlamadan önce (satırlara bağlı; zamanlama satır değiştirmez): bpm sınırı tarza göre
    const baslik = tm(raw.baslik, 60, tr) || metin(sahneler[0].satirlar.join(' '), 60) || 'AI video';
    // tarz aralığı yalnız kompozitörlü (tohumlu) filmde; tohumsuz (LLM ham çıktısı, şablon, eski proje) bugünkü 88–140
    // F11d: yaratıcıda tarz yalnız yedek çizim içindir: kullanıcınınki, yoksa nötr 'minimal' (model/otoTarz yok), bpm 88–140
    const tarz = yar ? sec(hedef.tarz, TARZ, 'minimal') : filmTarz(hedef, raw, baslik, sahneler), th = tohumAl(raw.tohum);
    const sinir = th !== null && !yar ? bpmSinir(tarz) : [88, 140];
    const b0 = Math.round(Number(raw.bpm));
    const z = zamanla(sahneler, clamp(Number.isFinite(b0) ? b0 : 120, sinir[0], sinir[1]), T, uyarilar, sinir);
    sahneler.forEach((s, i) => { s.vurus = z.v[i]; });
    if (!yar) doruk(sahneler, uyarilar);
    let palet = sec(hedef.palet, PALET) || sec(raw.palet, PALET, 'smc-amber');
    let renk = [];
    if (palet === 'marka') {
      renk = renkler(Array.isArray(hedef.renkler) && hedef.renkler.length ? hedef.renkler : raw.renkler);
      if (renk.length < 2) { palet = 'smc-amber'; renk = []; uyarilar.push({ kod: 'marka_renk_yok' }); }
    }
    const etiketler = [], gor = new Set();
    for (const x of Array.isArray(raw.etiketler) ? raw.etiketler.slice(0, 32) : []) {
      const e = metin(typeof x === 'string' ? x.replace(/^[#\s]+/, '') : '', 24);
      const k = e.toLocaleLowerCase(tr ? 'tr' : 'en');
      if (e && !gor.has(k)) { gor.add(k); etiketler.push(e); }
      if (etiketler.length >= 8) break;
    }
    const film = {
      v: 1, baslik, dil, bpm: z.bpm,
      // hedef.tarz 'oto' (ya da yok) ise modelinki (kacin'de değilse); o da olmazsa içerikten deterministik paket
      palet, tarz,
      muzik: { ruh: sec(raw.muzik && typeof raw.muzik === 'object' ? raw.muzik.ruh : null, RUH, 'kurumsal') },
    };
    if (renk.length) film.renkler = renk;
    film.sahneler = sahneler;
    film.aciklama = metin(raw.aciklama, 300);
    film.etiketler = etiketler;
    // F10 U3 kompozitör alanları: yalnız geçerliyse (eski projelerde yok; anahtar sırası değişmez)
    const yn = yonetimTemizle(raw.yonetim);
    if (th !== null) film.tohum = th;
    if (yn) film.yonetim = yn;
    if (typeof raw.imza === 'string' && IMZA_RE.test(raw.imza)) film.imza = raw.imza;
    if (typeof raw.gorsel_dil === 'string' && GORSEL_KOD.includes(raw.gorsel_dil)) film.gorsel_dil = raw.gorsel_dil;
    const anlati = seciliKod(raw.anlati, ANLATI);
    if (anlati) film.anlati = anlati;
    if (raw.kabuk === 7) film.kabuk = 7;   // yalnız istemci yazar (plan isteği kabuk 7 ile gittiyse)
    uyarilar.push(...temsili(sahneler));
    return { ok: true, film, uyarilar };
  }

  function revizeAkis(out, gonderilen) {
    const donen = new Map(out.map(x => [x.i, x.sahne]));
    const kalan = [...gonderilen].filter(([i]) => !donen.has(i));
    const kp = kalan.find(([, s]) => s.bolum === 'peak');
    const op = out.find(x => x.i !== 0 && x.sahne.bolum === 'peak');
    const peak = kp ? kp[0] : op ? op.i : -1;
    let flash = kalan.filter(([, s]) => s.gecis === 'flash').length;
    for (const { i, sahne: s } of out) {
      if (i === 0) { s.gecis = 'cut'; s.bolum = 'hook'; }
      if (s.bolum === 'peak' && i !== peak) s.bolum = i < peak ? 'build' : 'resolve';
      if (s.gecis === 'flash' && ++flash > AV.FLASH) s.gecis = 'push';
      const komsu = k => donen.get(k) || gonderilen.get(k);
      const once = komsu(i - 1), sonra = !donen.has(i + 1) ? gonderilen.get(i + 1) : null;
      if (s.efekt === 'parcacik' && ((once && once.efekt === 'parcacik') || (sonra && sonra.efekt === 'parcacik'))) s.efekt = 'yok';
    }
  }

  /* revizeTemizle(raw, gonderilen: Map<i, sahne>, oz: {dil, bpm}, secenek?) → { ok, sahneler:[{i, sahne}], uyarilar } — worker ile aynı.
     F11d: secenek.yaratici === true → revizeAkis (hook/peak/flash zorlaması) yok. Sunucu yaratıcı yanıtı zaten yaraticiRevize'den
     geçirip özel biçimde döndürür; istemcide yeniden tür türetilmez (son özel sahne kapanışa çevrilmesin). Standart (3 argüman) aynen.
     Yayın sırası: worker önce (eski worker kip'i yok sayar, yanıt standart biçimde gelir). */
  function revizeTemizle(raw, gonderilen, oz, secenek) {
    const yar = !!secenek && secenek.yaratici === true;
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.sahneler)) return { ok: false, neden: 'bicim' };
    const tr = oz.dil === 'tr', out = [], gor = new Set();
    for (const x of raw.sahneler.slice(0, AV.SAHNE_HAM)) {
      if (!x || typeof x !== 'object' || !Number.isInteger(x.i) || !gonderilen.has(x.i) || gor.has(x.i)) continue;
      const g = gonderilen.get(x.i);
      const s = sahneTemizle(x.sahne, { tr, kaynakli: !!(g && g.grafik && g.grafik.kaynakli === true) });
      if (!s) continue;
      gor.add(x.i);
      s.vurus = Math.max(s.vurus, enAzVurus(s, oz.bpm));
      out.push({ i: x.i, sahne: s });
    }
    if (!out.length) return { ok: false, neden: 'sahne_yok' };
    out.sort((a, b) => a.i - b.i);
    if (!yar) revizeAkis(out, gonderilen);
    return { ok: true, sahneler: out, uyarilar: temsili(out.map(x => x.sahne), out.map(x => x.i)) };
  }

  /* ---------- zaman ---------- */
  const filmVurus = film => topla(film.sahneler.map(s => s.vurus));
  const filmSuresi = film => filmVurus(film) * 60 / film.bpm;

  /* sahneKareleri(film, fps=30) → [{bas, kare}] — kesme karesi birikimli vuruştan yuvarlanır; toplam = round(B·60/bpm·fps). */
  function sahneKareleri(film, fps) {
    fps = fps || 30;
    const at = b => Math.round(b * 60 / film.bpm * fps);
    let cum = 0;
    return film.sahneler.map(s => {
      const bas = at(cum);
      cum += s.vurus;
      return { bas, kare: Math.max(1, at(cum) - bas) };
    });
  }

  /* sahneBul(film, t, fps=30) → { i, kare, yerel (sn), sure (sn), ilerleme 0..1, toplamKare } */
  function sahneBul(film, t, fps, kareler) {
    fps = fps || 30;
    const K = kareler || sahneKareleri(film, fps);
    const son = K[K.length - 1], toplam = son.bas + son.kare;
    const kare = clamp(Math.floor((Number(t) || 0) * fps + 1e-6), 0, toplam - 1);
    let lo = 0, hi = K.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (K[m].bas <= kare) lo = m; else hi = m - 1; }
    const k = K[lo], sure = k.kare / fps;
    const yerel = clamp((Number(t) || 0) - k.bas / fps, 0, sure);
    return { i: lo, kare, yerel, sure, ilerleme: sure > 0 ? yerel / sure : 1, toplamKare: toplam };
  }

  /* ---------- kalite kapısı ---------- */
  const SATIR_KELIME = 6, SATIR_HEDEF_KAR = 14;

  /* kaliteKapisi(film, opt?: {sure}) → { ok, ihlaller:[{kod, sahne?}], oneriler:[{kod, sahne?}] }
     ihlaller (sert): sema, kanca, kapak, doruk_yok, doruk_cok, doruk_disi, okuma_suresi, kapanis_kisa, satir_uzun,
     flash_cok, flash_siki, parcacik_ardisik, sure_hedef_disi. oneriler (yumuşak): satir_genis, birim_cift, dil_degisimi_cok, temsili_veri. */
  // F11d-2: yaratıcı film (ilk ya da son sahne 'ozel'; akis.yaraticiMi ile aynı ölçüt) — rol kalıbı (kanca/doruk) denetlenmez, otomatik düzeltme yaratıcı temizlemeyle
  function filmYaratici(film) {
    const l = film && Array.isArray(film.sahneler) ? film.sahneler : [], a = l[0], b = l[l.length - 1];
    const oz = x => !!x && x.tur === 'ozel' && !!x.ozel && typeof x.ozel === 'object';
    return l.length > 0 && (oz(a) || oz(b));
  }
  // F11d-2: yaratıcı filmde otomatik düzeltme kullanıcının sahne seçimlerini (tür, bölüm, geçiş, efekt, veri alanları) korur;
  // yaraticiTamamla'nın nötrleştirmesi yalnız LLM ham çıktısı içindir. Süre korunan sahnelerle yeniden ölçülür.
  function yaraticiKoru(r, ham, sure) {
    const tr = r.film.dil === 'tr', l = Array.isArray(ham.sahneler) ? ham.sahneler.slice(0, AV.SAHNE_HAM) : [], ss = [];
    for (let k = 0; k < l.length && ss.length < AV.SAHNE; k++) { const s = sahneTemizle(l[k], { tr, kaynakli: true }); if (s) ss.push(s); }
    if (ss.length !== r.film.sahneler.length) return;
    const uy = r.uyarilar.filter(u => u.kod !== 'sure_hedef_disi');
    const z = zamanla(ss, r.film.bpm, SURE.includes(sure) ? sure : null, uy, [88, 140]);
    ss.forEach((s, i) => { s.vurus = z.v[i]; });
    r.film.bpm = z.bpm; r.film.sahneler = ss; r.uyarilar = uy;
  }
  function kaliteKapisi(film, opt) {
    opt = opt || {};
    const ih = [], on = [];
    if (!film || !Array.isArray(film.sahneler) || !film.sahneler.length || !(film.bpm >= bpmSinir(film.tarz)[0] && film.bpm <= bpmSinir(film.tarz)[1])) {
      return { ok: false, ihlaller: [{ kod: 'sema' }], oneriler: [] };
    }
    const S = film.sahneler, bpm = film.bpm, B = filmVurus(film), sn = 60 / bpm;
    const s0 = S[0], yar = filmYaratici(film);
    if (!yar && (s0.bolum !== 'hook' || s0.gecis !== 'cut')) ih.push({ kod: 'kanca', sahne: 0 });
    if (!s0.satirlar || !s0.satirlar.length) ih.push({ kod: 'kapak', sahne: 0 });
    let bas = 0;
    const merkez = [], basSn = [];
    S.forEach(s => { merkez.push((bas + s.vurus / 2) / B); basSn.push(bas * sn); bas += s.vurus; });
    const pk = S.map((s, i) => s.bolum === 'peak' ? i : -1).filter(i => i >= 0);
    if (yar) { /* yaratıcı: doruk kuralı yok */ }
    else if (!pk.length) ih.push({ kod: 'doruk_yok' });
    else if (pk.length > 1) ih.push({ kod: 'doruk_cok' });
    else if (merkez[pk[0]] < 0.3 - 1e-9 || merkez[pk[0]] > 0.6 + 1e-9) ih.push({ kod: 'doruk_disi', sahne: pk[0] });
    S.forEach((s, i) => {
      if (s.vurus < enAzVurus(s, bpm)) ih.push({ kod: 'okuma_suresi', sahne: i });
      (s.satirlar || []).forEach(x => {
        if (kelime(x) > SATIR_KELIME) ih.push({ kod: 'satir_uzun', sahne: i });
        else if ([...x].length > SATIR_HEDEF_KAR * 2) on.push({ kod: 'satir_genis', sahne: i });
      });
      if (i > 0 && s.efekt === 'parcacik' && S[i - 1].efekt === 'parcacik') ih.push({ kod: 'parcacik_ardisik', sahne: i });
      if (s.grafik) {
        const b = (s.grafik.birim || '').trim();
        if (b && s.grafik.noktalar.some(p => p.e.endsWith(b))) on.push({ kod: 'birim_cift', sahne: i });
        if (!s.grafik.kaynakli) on.push({ kod: 'temsili_veri', sahne: i });
      }
    });
    if (S[S.length - 1].vurus * sn < 1.5 - 1e-9) ih.push({ kod: 'kapanis_kisa', sahne: S.length - 1 });
    const fl = S.map((s, i) => s.gecis === 'flash' && i > 0 ? basSn[i] : -1).filter(x => x >= 0);
    if (fl.length > AV.FLASH) ih.push({ kod: 'flash_cok' });
    for (let i = 0; i + 3 < fl.length; i++) if (fl[i + 3] - fl[i] < 1) { ih.push({ kod: 'flash_siki' }); break; }
    const dur = B * sn;
    if (SURE.includes(opt.sure) && Math.abs(dur - opt.sure) > 0.1 * opt.sure + 1e-9) ih.push({ kod: 'sure_hedef_disi', sure: Math.round(dur * 10) / 10 });
    let deg = 0;
    for (let i = 1; i < S.length; i++) if (S[i].tur !== S[i - 1].tur) deg++;
    if (deg > Math.max(3, Math.floor(3 * dur / 30))) on.push({ kod: 'dil_degisimi_cok' });
    return { ok: ih.length === 0, ihlaller: ih, oneriler: on };
  }

  /* Uzun satırı ≤6 kelimelik parçalara böler; toplam 4 satırı aşan kısım atılır. */
  function satirBol(list) {
    const out = [];
    let kirp = false;
    for (const x of list) {
      const w = String(x).match(/\S+/g) || [];
      if (w.length <= SATIR_KELIME) { out.push(x); continue; }
      const parca = Math.ceil(w.length / SATIR_KELIME), boy = Math.ceil(w.length / parca);
      for (let i = 0; i < w.length; i += boy) out.push(w.slice(i, i + boy).join(' '));
    }
    if (out.length > AV.SATIR) { kirp = true; out.length = AV.SATIR; }
    return { satirlar: out, kirp };
  }

  /* otomatikDuzelt(film, opt?: {sure}) → { ok, film, uyarilar, duzeltmeler:[kod], kapi } — güvenli düzeltmeler + yeniden temizleme. */
  function otomatikDuzelt(film, opt) {
    opt = opt || {};
    if (!film || typeof film !== 'object') return { ok: false, neden: 'bicim' };
    const ham = JSON.parse(JSON.stringify(film)), duz = [];
    (Array.isArray(ham.sahneler) ? ham.sahneler : []).forEach(s => {
      if (!s || typeof s !== 'object') return;
      if (Array.isArray(s.satirlar)) {
        const r = satirBol(s.satirlar);
        if (r.satirlar.length !== s.satirlar.length || r.kirp) duz.push(r.kirp ? 'satir_kirpildi' : 'satir_bolundu');
        s.satirlar = r.satirlar;
      }
      const g = s.grafik;
      if (g && typeof g.birim === 'string' && g.birim.trim() && Array.isArray(g.noktalar)) {
        const b = g.birim.trim();
        g.noktalar.forEach(p => {
          if (p && typeof p.e === 'string' && p.e.trim().endsWith(b) && p.e.trim().length > b.length) {
            p.e = p.e.trim().slice(0, -b.length).trim(); duz.push('birim_cift');
          }
        });
      }
    });
    const yar = filmYaratici(film);
    const r = aivideoTemizle(ham, {
      dil: film.dil, sure: opt.sure, palet: film.palet, tarz: film.tarz, renkler: film.renkler,
      ...(yar ? { yaratici: true } : {}),
    });
    if (!r.ok) return r;
    if (yar) yaraticiKoru(r, ham, opt.sure);
    const kapi = kaliteKapisi(r.film, opt);
    return { ok: true, film: r.film, uyarilar: r.uyarilar, duzeltmeler: [...new Set(duz)], kapi };
  }

  /* ---------- şablonlar (0 token) ---------- */
  const al = (v, d) => (typeof v === 'string' && v.trim() ? v : d);
  const liste = (v, d) => {
    const a = (Array.isArray(v) ? v : []).filter(x => typeof x === 'string' && x.trim());
    return a.length ? a : d;
  };
  const sayilar = (v, d) => {
    const a = (Array.isArray(v) ? v : []).filter(p => p && typeof p === 'object' && typeof p.e === 'string' && sayi(p.d) !== null);
    return a.length ? a : d;
  };
  const sh = (tur, bolum, vurus, gecis, kamera, efekt, satir, mod, ek) => Object.assign({ tur, bolum, vurus, gecis, kamera, efekt, satirlar: satir, mod }, ek || {});

  const VARSAYILAN = {
    tr: {
      konu: 'Raporu okuyan yok mu?',
      maddeler: ['Tek ekranda özet', 'Haftalık otomatik gönderim', 'Ekip yorumları yan yana'],
      cta: 'Ücretsiz deneyin',
      rakamlar: [{ e: 'Ocak', d: 22 }, { e: 'Şubat', d: 31 }, { e: 'Mart', d: 48 }],
      birim: '%',
      buyukRakam: { e: 'Okunma oranı', d: 48 },
      vurgu: 'Üç ayda iki katı',
      adimlar: ['Bağla', 'Planla', 'Yayınla', 'Ölç'],
      once: 'Dağınık tablolar, kayıp saatler',
      sonra: 'Tek panel, net karar',
      urun: 'Social Media Corner',
      ozellikler: [{ b: 'Planlama', a: 'Takvimde sürükle bırak' }, { b: 'Raporlama', a: 'Haftalık otomatik özet' }, { b: 'Ekip', a: 'Onay akışı tek yerde' }],
      tarih: '15 Ocak',
      duyuru: 'Yeni özellik yayında',
      etiket: ['sosyalmedya', 'b2b'],
    },
    en: {
      konu: 'Nobody reads the report?',
      maddeler: ['One-screen summary', 'Weekly automatic delivery', 'Team comments side by side'],
      cta: 'Try it free',
      rakamlar: [{ e: 'Jan', d: 22 }, { e: 'Feb', d: 31 }, { e: 'Mar', d: 48 }],
      birim: '%',
      buyukRakam: { e: 'Read rate', d: 48 },
      vurgu: 'Doubled in three months',
      adimlar: ['Connect', 'Plan', 'Publish', 'Measure'],
      once: 'Scattered sheets, lost hours',
      sonra: 'One panel, clear decisions',
      urun: 'Social Media Corner',
      ozellikler: [{ b: 'Planning', a: 'Drag and drop calendar' }, { b: 'Reporting', a: 'Weekly automatic summary' }, { b: 'Team', a: 'Approvals in one place' }],
      tarih: 'January 15',
      duyuru: 'New feature is live',
      etiket: ['socialmedia', 'b2b'],
    },
  };
  const YAZI = {
    tr: { madde: 'Üç neden', once: 'Önce', sonra: 'Sonra', simdi: 'Şimdi', tarih: 'Tarih', sonuc: 'Sonuç', kac: 'Kaç adımda?' },
    en: { madde: 'Three reasons', once: 'Before', sonra: 'After', simdi: 'Now', tarih: 'Date', sonuc: 'Result', kac: 'How many steps?' },
  };

  /* F9B'de başlangıçtaki şablon kartı kalktı ama bu liste ve sablonUret ÖLÜ KOD DEĞİL: tarz kartı önizlemeleri
     (aivideo-arayuz tarzSec/ornek), AI kapalıyken 'ornek' akışı ve testler bunları kullanır. Silme. */
  const SABLONLAR = [
    {
      id: 'kanca-3-madde', ad: { tr: 'Kanca + 3 madde', en: 'Hook + 3 points' },
      alanlar: ['konu', 'maddeler', 'cta'],
      kur(g, d, Y, kisa) {
        const m = liste(g.maddeler, d.maddeler).slice(0, 3);
        const s = [sh('kinetic', 'hook', 4, 'cut', 'yaklas', 'yok', [al(g.konu, d.konu)], 'slam')];
        if (!kisa) m.forEach((x, i) => s.push(sh('kinetic', 'build', 4, i === 0 ? 'whip' : 'push', 'sabit', i === 0 ? 'uc_adim' : 'yok', [x], 'rise')));
        s.push(sh('grid', 'peak', 6, 'flash', 'sabit', 'spot', [Y.madde], 'rise', { kartlar: m.map(x => ({ b: x, a: '' })) }));
        s.push(sh('kapanis', 'resolve', 4, 'iris', 'sabit', 'kapanis_hapi', [al(g.cta, d.cta)], 'rise'));
        return s;
      },
    },
    {
      id: 'rakamla-anlat', ad: { tr: 'Rakamla anlat', en: 'Tell it with numbers' },
      alanlar: ['konu', 'buyukRakam', 'rakamlar', 'birim', 'vurgu', 'cta'],
      kur(g, d, Y, kisa) {
        const r = sayilar(g.rakamlar, d.rakamlar).slice(0, 6), br = g.buyukRakam && sayi(g.buyukRakam.d) !== null ? g.buyukRakam : d.buyukRakam;
        const birim = typeof g.birim === 'string' ? g.birim : d.birim;
        const s = [sh('kinetic', 'hook', 4, 'cut', 'yaklas', 'yok', [al(g.konu, d.konu)], 'slam')];
        s.push(sh('data', 'build', 6, 'push', 'sabit', 'sayac', [String(br.e || '')], 'rise',
          { grafik: { tip: 'count', birim, noktalar: [{ e: br.e || '—', d: br.d }], kaynakli: g.kaynakli === true } }));
        if (!kisa) s.push(sh('data', 'peak', 8, 'flip', 'sabit', 'yok', [], 'rise', { grafik: { tip: 'bars', birim, noktalar: r, kaynakli: g.kaynakli === true } }));
        s.push(sh('kinetic', kisa ? 'peak' : 'stop', 4, 'flash', 'sars', 'halka', [al(g.vurgu, d.vurgu)], 'slam'));
        s.push(sh('kapanis', 'resolve', 4, 'iris', 'sabit', 'kapanis_hapi', [al(g.cta, d.cta)], 'rise'));
        return s;
      },
    },
    {
      id: 'surec', ad: { tr: 'Süreç', en: 'Process' },
      alanlar: ['konu', 'adimlar', 'cta'],
      kur(g, d, Y, kisa) {
        const a = liste(g.adimlar, d.adimlar).slice(0, 5);
        const s = [sh('kinetic', 'hook', 4, 'cut', 'yaklas', 'yok', [al(g.konu, Y.kac)], 'slam')];
        s.push(sh('diagram', 'peak', 8, 'push', 'sabit', 'uc_adim', [], 'rise',
          { dugumler: a.map(e => ({ e })), baglar: a.slice(1).map((_, i) => [i, i + 1]) }));
        if (!kisa) s.push(sh('grid', 'build', 6, 'whip', 'kay', 'yok', [], 'rise', { kartlar: a.slice(0, 4).map((b, i) => ({ b: `${i + 1}. ${b}`, a: '' })) }));
        s.push(sh('kapanis', 'resolve', 4, 'iris', 'sabit', 'kapanis_hapi', [al(g.cta, d.cta)], 'rise'));
        return s;
      },
    },
    {
      id: 'once-sonra', ad: { tr: 'Önce / sonra', en: 'Before / after' },
      alanlar: ['konu', 'once', 'sonra', 'cta'],
      kur(g, d, Y, kisa) {
        const s = [sh('kinetic', 'hook', 4, 'cut', 'yaklas', 'yok', [al(g.konu, d.konu)], 'slam')];
        s.push(sh('kinetic', 'build', 4, 'push', 'sabit', 'yok', [Y.once, al(g.once, d.once)], 'chapter'));
        s.push(sh('kinetic', 'peak', 4, 'flip', 'sars', 'spot', [Y.sonra, al(g.sonra, d.sonra)], 'chapter'));
        if (!kisa) s.push(sh('kinetic', 'stop', 4, 'flood', 'sabit', 'halka', [Y.simdi], 'slam'));
        s.push(sh('kapanis', 'resolve', 4, 'iris', 'sabit', 'kapanis_hapi', [al(g.cta, d.cta)], 'rise'));
        return s;
      },
    },
    {
      id: 'urun-tanitimi', ad: { tr: 'Ürün tanıtımı', en: 'Product intro' },
      alanlar: ['urun', 'konu', 'ozellikler', 'buyukRakam', 'birim', 'cta'],
      kur(g, d, Y, kisa) {
        const oz = (Array.isArray(g.ozellikler) && g.ozellikler.some(k => k && typeof k.b === 'string' && k.b.trim()) ? g.ozellikler : d.ozellikler).slice(0, 4);
        const br = g.buyukRakam && sayi(g.buyukRakam.d) !== null ? g.buyukRakam : d.buyukRakam;
        const birim = typeof g.birim === 'string' ? g.birim : d.birim;
        const s = [sh('kinetic', 'hook', 4, 'cut', 'yaklas', 'yok', [al(g.urun, d.urun), al(g.konu, d.konu)], 'slam')];
        s.push(sh('grid', 'peak', 6, 'push', 'sabit', 'yok', [], 'rise', { kartlar: oz.map(k => ({ b: k.b, a: kisa ? '' : (k.a || '') })) }));
        if (!kisa) s.push(sh('data', 'build', 6, 'flip', 'sabit', 'sayac', [String(br.e || '')], 'rise',
          { grafik: { tip: 'count', birim, noktalar: [{ e: br.e || '—', d: br.d }], kaynakli: g.kaynakli === true } }));
        s.push(sh('kapanis', 'resolve', 4, 'iris', 'sabit', 'kapanis_hapi', [al(g.urun, d.urun), al(g.cta, d.cta)], 'rise'));
        return s;
      },
    },
    {
      id: 'duyuru', ad: { tr: 'Duyuru', en: 'Announcement' },
      alanlar: ['duyuru', 'konu', 'tarih', 'cta'],
      kur(g, d, Y, kisa) {
        const s = [sh('kinetic', 'hook', 4, 'cut', 'yaklas', 'yok', [al(g.duyuru, d.duyuru)], 'chapter')];
        s.push(sh('kinetic', 'build', 4, 'push', 'sabit', 'yok', [al(g.konu, d.konu)], 'words'));
        s.push(sh('kinetic', 'peak', 4, 'flash', 'sars', 'parcacik', [al(g.tarih, d.tarih)], 'slam'));
        if (!kisa) s.push(sh('kinetic', 'stop', 4, 'whip', 'kay', 'yok', [Y.tarih, al(g.tarih, d.tarih)], 'chapter'));
        s.push(sh('kapanis', 'resolve', 4, 'iris', 'sabit', 'kapanis_hapi', [al(g.cta, d.cta), al(g.tarih, d.tarih)], 'rise'));
        return s;
      },
    },
  ];

  /* sablonUret(id, girdi?, opt?: {dil, sure, palet, tarz, renkler, muzik}) → otomatikDuzelt sonucu { ok, film, uyarilar, duzeltmeler, kapi } */
  function sablonUret(id, girdi, opt) {
    girdi = girdi || {}; opt = opt || {};
    const sb = SABLONLAR.find(x => x.id === id);
    if (!sb) return { ok: false, neden: 'sablon_yok' };
    const dil = sec(opt.dil, DIL, 'tr'), d = VARSAYILAN[dil], Y = YAZI[dil];
    const sure = SURE.includes(opt.sure) ? opt.sure : 30;
    const raw = {
      v: 1, baslik: al(girdi.baslik, al(girdi.konu, al(girdi.urun, sb.ad[dil]))), dil, bpm: 120,
      palet: opt.palet || 'smc-amber', tarz: opt.tarz || 'kinetik',
      muzik: { ruh: opt.muzik || (id === 'duyuru' ? 'enerjik' : 'kurumsal') },
      renkler: opt.renkler, sahneler: sb.kur(girdi, d, Y, sure <= 15),
      aciklama: al(girdi.aciklama, ''), etiketler: liste(girdi.etiketler, d.etiket),
    };
    const r = aivideoTemizle(raw, { dil, sure, palet: opt.palet, tarz: opt.tarz, renkler: opt.renkler });
    if (!r.ok) return r;
    const z = otomatikDuzelt(r.film, { sure });
    if (z.ok) z.sablon = id;
    return z;
  }

  return {
    PALET, TARZ, TARZ_OTO, RUH, TUR, BOLUM, GECIS, KAMERA, EFEKT, MOD, GRAFIK, SURE, DIL, AV,
    H_GIRIS, H_CIKIS, H_EGRI, H_KAMERA, YONETIM, TARZ_BPM, BPM_SINIR, IMZA_RE, GORSEL_KOD, OZEL_KOD_MAX, TEKNIK_RE, ANLATI, KADRAJ, POZ, IFADE, filmKabuk, ozelId, bpmSinir, hareketTemizle, yonetimTemizle,
    metin, sayiDuzelt, kelime, otoTarz, filmTarz, sahneTemizle, enAzVurus, aivideoTemizle, revizeTemizle, yaraticiSahne, yaraticiTamamla,
    filmSuresi, sahneKareleri, sahneBul, kaliteKapisi, otomatikDuzelt, SABLONLAR, sablonUret,
  };
});
