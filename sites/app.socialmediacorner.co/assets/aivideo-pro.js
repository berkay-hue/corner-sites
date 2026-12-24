/* aivideo-pro.js — SmcAvPro (F19-4, yalnız yönetim; plan F19-YONETMEN-PLAN.md §2.2 c-e, §2.3): Viral Pro projesini kp1 kabuğunda
   (https://smc-sahne.pages.dev/kp1, k5 + gömülü y.pro kütüphanesi) çizdirir ve temas sayfası (contact sheet) üretir.
   - Çizim SmcAvSahne.olustur({kaynak: kp1, motor: () => null, sahneMax: 24}) ile ayrı, kum havuzlu iframe'lerde olur (k5 hattı aynen; kod bu
     sayfada ASLA çalışmaz, iframe havuzu AKTIF_IFRAME 3). Varsayılan SmcAvSahne örneğine (k5, motor bağlı) dokunulmaz.
   - temasSayfasi(proje, sahneler, o) → { blob: PNG 1080×2560, kareler, zamanlar, boyut }: video boyunca 12 eşit aralıklı an
     ((k + 0,5) / 12), 3 sütun × 4 satır, kare başı 360×640. Gereken sahneler (≤ 12) yüklenir; gelmeyen kare düz gri yer tutucu.
   - Pro sınırları (k6-pro profili, kabuk adı kp1): sahne ≤ 24, sahne kodu ≤ 12 KB, toplam kod ≤ 40 KB, veri ≤ 16 KB (JSON).
     Sahneler arası durum (plan §2.2c) veri.pro altında gider: host (f12) düz nesneyi geçirir, kp1 düz JSON olarak süzer → y.veri.pro.
   - F19-7 kancaları: yamaUygula (eski tam bir kez eşleşir, yama ≤ 2 KB, tur ≤ 8 yama, tur sonu sınır denetimi), dongu (eleştiri
     çağrısı DIŞARIDAN verilir; bu dosya ağ isteği yapmaz), sayfaOzet (F19-6 iş imzası için SHA-256 onaltılık).
   - F19-11: BICIMLER (id, tr, en, beta; sunucu PRO_BICIM_BILGI ile aynı) + bicimBilgi(id): Pro arayüzü beta biçimlere "beta" çipi koyar
     (burç ızgarası, ilk ne gördün, mum seç testi). kp1?v=2 bu biçimlerin çizimlerini (y.pro.burc/burcIzgara/ilkGor/mum) taşır.
   - vpux25: BICIMLER her biçime izinli süre listesi (sure) taşır (biçim–süre matrisi; sunucuyla birebir). Form vpux26'da kullanır.
   - vpux27: niyetIpucu(istem) yerel niyet süzgeci (TR/EN anahtar kelime tablosu, ağsız); Pro formu biçim önerisi ve AI Video yönlendirmesi için kullanır.
   - vpux31a: BICIMLER'e "konu" (Konu odaklı / Topic-led, hazır, her süre; sunucu PRO_BICIM_BILGI ile aynı sırada, sonda). Yerel süzgeç
     (niyetIpucu) konuyu vpux33'te tanır; bugün işaret yoksa null döner ve Otomatik'te sunucu konuyu varsayılan seçer.
   - vpux29: gorulmeyen(sureler) temas örneklemesinin dışında kalan sahne sayısı (Y5 ara çözüm; arayüz "Kalite kontrolünden geçti" etiketini buna göre yazar).
   - Arayüz yok, kendiliğinden çalışmaz: yalnız hesap/admin.html yükler; sunucu kapısı AIVIDEO_F18.pro F19 sunucu şeridindedir.
   Klasik <script defer>; tek genel ad window.SmcAvPro; Node'da module.exports. */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports;
  const api = kur(kok, node ? (ad => { try { return require('./' + ad); } catch (e) { return null; } }) : null);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvPro) kok.SmcAvPro = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok, gerek) {
  'use strict';

  const KAYNAK = 'https://smc-sahne.pages.dev/kp1?v=2';   // v=2: F19-11 beta çizimleri (burc, burcIzgara, ilkGor, mum)
  const SURUM = 'pro1';
  const PRO_SAHNE_MAX = 24, AKTIF_IFRAME = 3, VERI_MAX = 16384, KOD_MAX = 12288, TOPLAM_MAX = 40960;
  const SAYFA = Object.freeze({ w: 1080, h: 2560, sutun: 3, satir: 4, kw: 360, kh: 640 });
  const KARE_SAYI = SAYFA.sutun * SAYFA.satir;
  const YAMA_BOY = 2048, YAMA_MAX = 8, TUR_MAX = 6;
  const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
  const YER_TUTUCU = '#3a3d44', ZEMIN = '#16181d';
  // F19-11: biçim üst verisi (sunucu PRO_BICIM_BILGI ile aynı; parite testi). beta=true → arayüzde "beta" etiketi gösterilir.
  // vpux25: sure = o biçimde izinli hedef süreler (sn, artan; sunucu süreyi en yakın izinliye çeker). Burç ≥ 30, mum seç ≤ 45 sn.
  const SURE_HEPSI = Object.freeze([15, 30, 45, 60]);
  const BICIMLER = Object.freeze([
    Object.freeze({ id: 'ikili_sec', tr: 'İkili SEÇ', en: 'Pick one', beta: false, sure: SURE_HEPSI }),
    Object.freeze({ id: 'sohbet', tr: 'Sohbet', en: 'Chat', beta: false, sure: SURE_HEPSI }),
    Object.freeze({ id: 'burc_izgara', tr: 'Burç ızgarası', en: 'Zodiac grid', beta: true, sure: Object.freeze([30, 45, 60]) }),
    Object.freeze({ id: 'ilk_ne_gordun', tr: 'İlk ne gördün', en: 'What did you see first', beta: true, sure: SURE_HEPSI }),
    Object.freeze({ id: 'test', tr: 'Mum seç testi', en: 'Candle pick quiz', beta: true, sure: Object.freeze([15, 30, 45]) }),
    Object.freeze({ id: 'konu', tr: 'Konu odaklı', en: 'Topic-led', beta: false, sure: SURE_HEPSI }),   // vpux31a: hazır, oyunsuz; sunucuda sona eklendi
  ]);
  const bicimBilgi = id => BICIMLER.find(b => b.id === id) || null;

  /* vpux27 (N1.3/N3.3): yerel niyet süzgeci — LLM yok, ağ yok, ücretsiz; yalnız öneri (sunucu Otomatik'te kendi seçer).
     niyetIpucu(istem) → { bicim, neden: bicim } | { bicim_disi: true, neden: 'anlatim' } | null.
     İstem küçük harfe ve ASCII'ye indirilir (İ/I → i, ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u; aksanlar atılır). Her biçimin iki işaret listesi var:
     re (güçlü: biçimin kendisini anlatır — whatsapp, yazışma, burç, ilk ne gördün, "1–6 arası", cevap sonraki videoda) ve zayif (tek başına
     belirsiz — "mi … mi", "X or Y?", candle, sms, conversation, part 2, 12 farklı). Sıra: 1) güçlü işaretler (ilk ne gördün → burç → cevap
     sonraki videoda → yazışma → seçim ızgarası), 2) biçim dışı (tanıtım / anlatım / eğitim videosu), 3) zayıf işaretler. İnceleme 1: zayıf
     işaret biçim dışını ezmez ("Promo video for our candle shop", "SMS kampanyamızı duyuran video" → biçim dışı). Yeni biçim eklenince
     satırı burada açılır (YOL §2-2 kontrol listesi); tablo testi aivideo-pro-istemci.test.mjs (TR/EN istem + yanlış pozitif listesi). */
  const kalip = l => new RegExp(l.join('|'));
  const NIYET = Object.freeze([
    Object.freeze({ bicim: 'ilk_ne_gordun', re: kalip([
      '\\bilk (ne|neyi|hangisini|hangi \\w+) gor', '\\bilk gordug', '\\bne goruyorsun', '\\bgozune ilk', '\\balgi (testi|resmi|yanilsamasi)',
      '\\bgoz yanilsamasi', '\\billuzyon', '\\bwhat (did|do) you (see|notice) first', '\\bfirst (thing )?you (see|saw|notice)', '\\billusion',
      '\\bperception test', '\\bsee first\\b']), zayif: null }),
    Object.freeze({ bicim: 'burc_izgara', re: kalip(['\\bburc', '\\bzodiac', '\\bhoroscope', '\\bastrolog', '\\bstar signs?\\b']),
      zayif: kalip(['\\b12 (karakter|tip|kisilik|farkli)', '\\b(12|twelve) (characters|types|personalities)\\b']) }),
    Object.freeze({ bicim: 'test', re: kalip([
      '\\b(cevap|yanit|anlam)\\w* (da |de )?(bir )?sonraki (video|bolum)', '\\bsonraki videoda\\b',
      '\\banswers? (is |are |come |comes |will come |will be )?(in|on) (the |my |our )?next (video|post|part)', '\\b(in|on) the next video\\b',
      '\\bmum (sec|yak)', '\\bbir mum\\b', '\\b(pick|choose) a candle\\b']),
      zayif: kalip(['\\bikinci bolumde\\b', '\\bpart 2\\b', '\\bmumlar\\b', '\\bcandles?\\b']) }),
    Object.freeze({ bicim: 'sohbet', re: kalip([
      '\\byazism', '\\bmesajlas', '\\bmesaj (balon|ekran)', '\\bwhatsapp', '\\btext(ing)? (thread|conversation|messages?)\\b', '\\btexting\\b',
      '\\bmessage bubbles?\\b', '\\bimessage', '\\bdm\\b', '\\bdms\\b', '\\byazisiyor', '\\byazistig']),
      zayif: kalip(['\\bsohbet', '\\bchat\\b', '\\bchats\\b', '\\bchatting\\b', '\\bconversation', '\\bmessaging\\b', '\\bsms\\b', '\\bdiyalog', '\\bdialog(ue)?\\b']) }),
    Object.freeze({ bicim: 'ikili_sec', re: kalip([
      '\\b\\d{1,2} ?[-–] ?\\d{1,2} arasi',
      '\\bbir (kutu|kart|kapi|zarf|bardak|fincan|sayi|renk|numara|hediye|anahtar|sandik|kupa)\\w* sec', '\\bbirini sec', '\\bhangisini sec',
      '\\bhangi tipsin', '\\bhangisisin', '\\bpick (a|one|your)\\b', '\\bchoose (a|one|your)\\b', '\\bfrom 1 to \\d', '\\bwhich one are you',
      '\\bwhich (one )?would you (pick|choose)']),
      zayif: kalip(['\\bm[iu]\\b[^?.!]{1,60}\\bm[iu]\\b', '\\b\\w+ or \\w+[^?.!,;]{0,30}\\?']) }),
  ]);
  const NIYET_DISI = kalip([
    '\\btanit', '\\blansman', '\\bozelli[kg]', '\\bnasil kullanilir', '\\badim adim', '\\begitim videosu', '\\bkampanya', '\\bduyuru', '\\bdemo\\b',
    '\\bvaka (calismasi|analizi)', '\\bmusteri (yorumu|hikayesi)', '\\breferans video', '\\bwebinar', '\\bkurumsal (video|film)', '\\bhakkimizda',
    '\\bmarka (hikayesi|filmi)', '\\bexplainer', '\\bproduct (launch|demo|tour|video|overview)', '\\bfeatures?\\b', '\\bhow to\\b', '\\btutorial',
    '\\bstep[- ]by[- ]step', '\\bwalkthrough', '\\bannounce', '\\bpromo(tional)?\\b', '\\btestimonial', '\\bcase study', '\\bonboarding',
    '\\babout us\\b', '\\bbrand (story|film)', '\\blaunch']);
  const ASCII = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
  const niyetMetni = s => String(s == null ? '' : s).replace(/[İI]/g, 'i').toLocaleLowerCase('tr').replace(/[çğıöşü]/g, h => ASCII[h])
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '\'').replace(/\s+/g, ' ');
  function niyetIpucu(istem) {
    const s = niyetMetni(istem);
    if (s.replace(/[^a-z0-9]/g, '').length < 3) return null;
    for (const k of NIYET) if (k.re.test(s)) return { bicim: k.bicim, neden: k.bicim };
    if (NIYET_DISI.test(s)) return { bicim_disi: true, neden: 'anlatim' };
    for (const k of NIYET) if (k.zayif && k.zayif.test(s)) return { bicim: k.bicim, neden: k.bicim };
    return null;
  }

  const sayi = x => typeof x === 'number' && Number.isFinite(x);
  const duzNesne = x => !!x && typeof x === 'object' && !Array.isArray(x);
  function utf8(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) { n += 4; i++; } else n += 3;
    }
    return n;
  }
  const Host = () => (kok && kok.SmcAvSahne) || (gerek && gerek('aivideo-sahne-host.js'));

  /* sahnelerDenetle(liste) → { tamam:[{id,sure,veri,kod}], red:[{id,hata}], toplam } — sessiz kesme yok: sınırı aşan sahne red'e girer.
     hata: 'bicim' (id/kod yok), 'boyut' (kod > 12 KB), 'veri' (veri JSON > 16 KB ya da serileşmez), 'sinir' (25. sahne / toplam > 40 KB). */
  function sahnelerDenetle(liste) {
    const tamam = [], red = [], gor = new Set();
    let toplam = 0;
    for (const s of Array.isArray(liste) ? liste : []) {
      const id = duzNesne(s) && typeof s.id === 'string' && ID_RE.test(s.id) && !gor.has(s.id) ? s.id : null;
      if (!id) { red.push({ id: duzNesne(s) && typeof s.id === 'string' ? s.id.slice(0, 40) : '', hata: 'bicim' }); continue; }
      gor.add(id);
      if (typeof s.kod !== 'string' || !s.kod.length) { red.push({ id, hata: 'bicim' }); continue; }
      const n = utf8(s.kod);
      if (n > KOD_MAX) { red.push({ id, hata: 'boyut' }); continue; }
      let veri = {};
      if (s.veri !== undefined) {
        let j = null;
        try { j = duzNesne(s.veri) ? JSON.stringify(s.veri) : null; } catch (e) { j = null; }
        if (typeof j !== 'string' || utf8(j) > VERI_MAX) { red.push({ id, hata: 'veri' }); continue; }
        veri = JSON.parse(j);
      }
      if (tamam.length >= PRO_SAHNE_MAX || toplam + n > TOPLAM_MAX) { red.push({ id, hata: 'sinir' }); continue; }
      toplam += n;
      tamam.push({ id, sure: sayi(s.sure) && s.sure > 0 && s.sure <= 120 ? s.sure : 4, veri, kod: s.kod });
    }
    return { tamam, red, toplam };
  }

  /* zamanlar(sureler, n = 12) → [{k, t, sahne, yerel}] — k. an (k + 0,5) / n × toplam süre; sahne = o anı içeren sahnenin sırası,
     yerel = sahne içi saniye (1/30 sn'ye yuvarlı, sahne sonunu aşmaz). Geçersiz süre listesi → []. */
  function zamanlar(sureler, n) {
    n = Number.isInteger(n) && n > 0 && n <= 64 ? n : KARE_SAYI;
    if (!Array.isArray(sureler) || !sureler.length || !sureler.every(s => sayi(s) && s > 0)) return [];
    const top = sureler.reduce((a, b) => a + b, 0), out = [];
    for (let k = 0; k < n; k++) {
      const T = (k + 0.5) / n * top;
      let bas = 0, i = 0;
      while (i < sureler.length - 1 && T >= bas + sureler[i]) { bas += sureler[i]; i++; }
      const yerel = Math.min(Math.round((T - bas) * 30) / 30, Math.max(0, Math.floor(sureler[i] * 30 - 1) / 30));
      out.push({ k, t: T, sahne: i, yerel });
    }
    return out;
  }
  /* vpux29 (Y5 ara çözüm): gorulmeyen(sureler, n = 12) → temas sayfasının n anının hiçbirine düşmeyen sahne sayısı (zamanlar ile aynı
     örnekleme; süre kuralı sahnelerDenetle ile aynı: geçersiz ya da 120 sn'yi aşan süre 4 sn sayılır). Eleştirmen o sahneleri görmedi:
     arayüz sıfırdan büyükse "Kalite kontrolünden geçti" yazmaz. Örnekleme ve sunucuya giden ölçüm değişmez. Boş liste → 0. */
  function gorulmeyen(sureler, n) {
    if (!Array.isArray(sureler) || !sureler.length) return 0;
    const L = sureler.map(s => (sayi(s) && s > 0 && s <= 120 ? s : 4));
    const gor = new Set(zamanlar(L, n).map(z => z.sahne));
    return L.length - gor.size;
  }
  /* hucre(k) → temas sayfasında k. karenin yeri (satır satır, soldan sağa) */
  function hucre(k) {
    return { x: (k % SAYFA.sutun) * SAYFA.kw, y: Math.floor(k / SAYFA.sutun) * SAYFA.kh, w: SAYFA.kw, h: SAYFA.kh };
  }

  const tuvalYap = (w, h) => {
    if (typeof kok.OffscreenCanvas === 'function') return new kok.OffscreenCanvas(w, h);
    const cv = kok.document.createElement('canvas'); cv.width = w; cv.height = h; return cv;
  };
  const blobAl = (cv, tur) => (typeof cv.convertToBlob === 'function' && !cv.toBlob
    ? cv.convertToBlob({ type: tur })
    : new Promise((ok, red) => cv.toBlob(b => (b ? ok(b) : red(new Error('sayfa'))), tur)));

  /* temasSayfasi(proje, sahneler, o) → Promise<{ blob, kareler:[{k, sahne, t, yerel, durum:'ok'|'yedek'}], zamanlar, boyut, red }>
     proje: kabuğun proje nesnesi (w, h, fps, tohum, palet, guvenli, dil; SmcAvSahne.projeTemizle süzer).
     o: { host (sınama/yeniden kullanım; verilmezse kp1 için yeni host açılır ve sonunda kapanır), tuval(w, h), ilerleme(oran) } */
  async function temasSayfasi(proje, sahneler, o) {
    o = o || {};
    const D = sahnelerDenetle(sahneler);
    if (!D.tamam.length) throw new Error('sahne');
    const Z = zamanlar(D.tamam.map(s => s.sure));
    const gerekli = [...new Set(Z.map(z => z.sahne))].map(i => D.tamam[i]);   // ≤ 12 sahne (host sınırı 16'nın altında)
    const H0 = o.host || null, HM = H0 ? null : Host();
    if (!H0 && !(HM && typeof HM.olustur === 'function')) throw new Error('host');
    const H = H0 || HM.olustur({ kaynak: KAYNAK, motor: () => null, sahneMax: PRO_SAHNE_MAX });
    const cv = (typeof o.tuval === 'function' ? o.tuval : tuvalYap)(SAYFA.w, SAYFA.h), ctx = cv.getContext('2d');
    const kareler = [];
    try {
      await H.ac({ proje });
      const sonuc = await H.yukle(gerekli.map(s => ({ id: s.id, sure: s.sure, veri: s.veri, kod: s.kod })));
      ctx.fillStyle = ZEMIN; ctx.fillRect(0, 0, SAYFA.w, SAYFA.h);
      for (const z of Z) {
        const s = D.tamam[z.sahne], r = hucre(z.k);
        let bmp = null;
        // yukle yalnız ilk aktifMax sahneyi bekler; kalanlar sonuc'ta yoktur ('bekliyor') ve host.kare onları tembel açar.
        // Bu yüzden YALNIZ açıkça reddedilen (ok === false) sahne atlanır; yedek/reddedilen sahnede host.kare zaten null döner.
        if (!(sonuc && sonuc[s.id] && sonuc[s.id].ok === false)) {
          try { bmp = await H.kare(s.id, z.yerel, SAYFA.kw, SAYFA.kh); } catch (e) { bmp = null; }
        }
        if (bmp) ctx.drawImage(bmp, r.x, r.y, r.w, r.h);    // bitmap sahibi host'tur; burada kapatılmaz
        else { ctx.fillStyle = YER_TUTUCU; ctx.fillRect(r.x + 8, r.y + 8, r.w - 16, r.h - 16); }
        kareler.push({ k: z.k, sahne: s.id, t: z.t, yerel: z.yerel, durum: bmp ? 'ok' : 'yedek' });
        if (typeof o.ilerleme === 'function') { try { o.ilerleme((z.k + 1) / Z.length); } catch (e) { /* arayüz */ } }
      }
      const blob = await blobAl(cv, 'image/png');
      return { blob, kareler, zamanlar: Z, boyut: blob && blob.size, red: D.red };
    } finally {
      if (!H0) { try { H.kapat(); } catch (e) { /* yok */ } }
    }
  }

  /* yamaUygula(sahneler, yamalar) → { sahneler (yeni dizi; girdi değişmez), uygulanan:[i], hatalar:[{i, sahne, hata}] }
     yama: { sahne: id, eski, yeni } — eski sahne kodunda tam bir kez geçmeli ('yok' | 'cok'); eski+yeni ≤ 2 KB ('boyut');
     tur başı ≤ 8 yama (fazlası 'sinir'); yamalı sahne kodu 12 KB / toplam 40 KB'ı aşarsa o yama geri alınır ('kod_boyut').
     YASAK + sözdizimi denetimi kabukta (yukle → 'yasak' | 'derleme') ve sunucuda (aivideo-sahne-kontrol.js) yeniden çalışır. */
  function yamaUygula(sahneler, yamalar) {
    const L = (Array.isArray(sahneler) ? sahneler : []).map(s => (duzNesne(s) ? Object.assign({}, s) : s));
    const uygulanan = [], hatalar = [];
    const toplam = () => L.reduce((a, s) => a + (duzNesne(s) && typeof s.kod === 'string' ? utf8(s.kod) : 0), 0);
    (Array.isArray(yamalar) ? yamalar : []).forEach((y, i) => {
      const id = duzNesne(y) && typeof y.sahne === 'string' ? y.sahne : '';
      const hata = h => hatalar.push({ i, sahne: id.slice(0, 40), hata: h });
      if (i >= YAMA_MAX) return hata('sinir');
      if (!id || typeof y.eski !== 'string' || !y.eski.length || typeof y.yeni !== 'string') return hata('bicim');
      if (utf8(y.eski) + utf8(y.yeni) > YAMA_BOY) return hata('boyut');
      const s = L.find(x => duzNesne(x) && x.id === id);
      if (!s || typeof s.kod !== 'string') return hata('sahne');
      const a = s.kod.indexOf(y.eski);
      if (a < 0) return hata('yok');
      if (s.kod.indexOf(y.eski, a + 1) >= 0) return hata('cok');
      const eski = s.kod;
      s.kod = eski.slice(0, a) + y.yeni + eski.slice(a + y.eski.length);
      if (!s.kod.length || utf8(s.kod) > KOD_MAX || toplam() > TOPLAM_MAX) { s.kod = eski; return hata('kod_boyut'); }
      uygulanan.push(i);
    });
    return { sahneler: L, uygulanan, hatalar };
  }

  /* sayfaOzet(blob) → Promise<string> SHA-256 onaltılık (F19-6 iş imzası is_id|tur_no|sha256 için; imza sunucuda) */
  async function sayfaOzet(blob) {
    const C = kok.crypto && kok.crypto.subtle;
    if (!C || !blob || typeof blob.arrayBuffer !== 'function') throw new Error('ozet');
    const h = new Uint8Array(await C.digest('SHA-256', await blob.arrayBuffer()));
    return Array.from(h, b => b.toString(16).padStart(2, '0')).join('');
  }

  /* dongu(proje, sahneler, o) → Promise<{ sahneler, turlar:[{tur, sayfa, yama}], durum:'bitti'|'tur_max'|'durdu' }> — F19-7 kancası.
     o.elestir(sayfa, {tur, sahneler}) → Promise<{ yamalar, bitti }> ÇAĞIRANDAN gelir (sunucu ucu F19-6/7'de; burada ağ yok).
     o.onTur({tur, sayfa, yama}) her turdan sonra (arayüz ilerlemesi); o.turMax ≤ 6 (varsayılan 3); o.dur() true → durur. */
  async function dongu(proje, sahneler, o) {
    o = o || {};
    if (typeof o.elestir !== 'function') throw new Error('elestir');
    const turMax = Number.isInteger(o.turMax) && o.turMax >= 1 ? Math.min(o.turMax, TUR_MAX) : 3;
    let L = sahnelerDenetle(sahneler).tamam;
    const turlar = [];
    for (let tur = 1; tur <= turMax; tur++) {
      if (typeof o.dur === 'function' && o.dur()) return { sahneler: L, turlar, durum: 'durdu' };
      const sayfa = await temasSayfasi(proje, L, { host: o.host, tuval: o.tuval });
      const c = (await o.elestir(sayfa, { tur, sahneler: L })) || {};
      const yama = yamaUygula(L, c.yamalar);
      L = sahnelerDenetle(yama.sahneler).tamam;
      const kayit = { tur, sayfa, yama };
      turlar.push(kayit);
      if (typeof o.onTur === 'function') { try { o.onTur(kayit); } catch (e) { /* arayüz */ } }
      if (c.bitti === true || !yama.uygulanan.length) return { sahneler: L, turlar, durum: 'bitti' };
    }
    return { sahneler: L, turlar, durum: 'tur_max' };
  }

  return Object.freeze({ KAYNAK, SURUM, PRO_SAHNE_MAX, AKTIF_IFRAME, VERI_MAX, KOD_MAX, TOPLAM_MAX, SAYFA, KARE_SAYI, YAMA_BOY, YAMA_MAX, TUR_MAX,
    BICIMLER, bicimBilgi, NIYET, niyetIpucu, sahnelerDenetle, zamanlar, gorulmeyen, hucre, temasSayfasi, yamaUygula, sayfaOzet, dongu, utf8 });
});
