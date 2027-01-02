/* aivideo-sahne-host.js — SmcAvSahne (F11 Yaratıcı mod): özel sahne kodunu ayrı kökenli, kum havuzlu kabukta
   (https://smc-sahne.pages.dev/k5, F12-8; k3'ün üst kümesi + kayıt/oynatma ve kare olcum'u; Pages .html'yi 308 ile yönlendirir) çizdirir ve kareleri ImageBitmap olarak alır. Kod bu sayfada ASLA çalışmaz.
   iframe: sandbox="allow-scripts" (allow-same-origin YOK → köken "null"), allow="" (izin yok), referrerpolicy no-referrer.
   F11c havuz: sahne başına bir iframe (IFRAME_SAHNE 1), aynı anda en çok AKTIF_IFRAME 3 canlı iframe (odak, sonraki, önceki);
   uzaktaki iframe kapanır, LRU kalır; geri dönülünce YENİ iframe açılır (k1 belge başına tek yukle). Tek "message" dinleyicisi
   örneği e.source ile bulur; tanımsız kaynak yok sayılır. Mesaj kabulü: e.origin === "null", v === 1, beklenen tür; kare yanıtında
   n bekleyen bir isteğe eşit, aynı örnek ve id, bmp gerçek ImageBitmap ve istenen w×h. Mesaj metni DOM'a hiç yazılmaz.
   Bekçi (örnek başına, yalıtılmış): ilk nabız 5 sn, hazir 5 sn, nabız 3 sn, kare 2 sn. Kare zaman aşımında YALNIZ o kare yedektir;
   üst üste 3 aşım, nabız kaybı, gezinme ya da 3 çalışma hatası YALNIZ o sahneyi yedeğe düşürür.
   F12-4c geç tetik: sayfa askıya alınınca (örtülü pencere, App Nap, uyku) zamanlayıcılar geç tetiklenir; geçen süre beklenenin
   2 katını aşarsa bekçi düşürmez, süreyi yeniden kurar (ac/hazir/kare/hazirBekle 1 kez, nabız üst üste GEC_MAX 3 kez; nabız gelince sıfırlanır). ceil(N/2) iframe bekçiyle düşerse
   sinir_video: yeni iframe açılmaz, bitmap'i olan sahne özel kalır, olmayan yedek. N > 16 ya da toplam kod > 192 KB → fazlası 'sinir'.
   F12-7f §2E: olc(id, t, w, h, {denetim}) önbelleksiz ölçüm karesi (olcum + k6 denetim adları; bitmap hemen kapanır, 'kare' olayı ve yedek sayacı yok).
   F19-4: olustur({sahneMax: 24}) yalnız yönetim Pro hattında (kp1) 24 sahneye izin verir; veri.pro düz nesnesi geçer (yoksa çıktı aynı).
   Yedek = motor sahneyi ozel.yedek_tur şablonuyla çizer; video her durumda çıkar.
   Bitmap sahipliği bu modüldedir: önbellek (havuz geneli LRU 90, piksel bütçesi) çıkardığı bitmap'i kapatır; çağıran kapatmaz.
   Klasik <script defer>; tek genel ad window.SmcAvSahne; Node'da module.exports (olustur ile sahte pencereyle test). */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports;
  const api = kur(kok, node ? (ad => { try { return require('./' + ad); } catch (e) { return null; } }) : null);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvSahne) kok.SmcAvSahne = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok, gerek) {
  'use strict';

  const KAYNAK = 'https://smc-sahne.pages.dev/k6?v=2';
  const KAYNAK7 = 'https://smc-sahne.pages.dev/k7?v=1';   // F6: yalnız kabuğu 7 olan projeler (ac({kabuk: 7})); diğerleri KAYNAK'ta kalır
  const SURE = Object.freeze({ ac: 5000, hazir: 5000, nabiz: 3000, kare: 2000 });
  const GEC_MAX = 3, YENIDEN_MAX = 2, CALISMA_MAX = 3, ZAMAN_MAX = 3, LRU_MAX = 90, PIKSEL_MAX = 48e6, BEKLEYEN_MAX = 8;
  const IFRAME_SAHNE = 1, AKTIF_IFRAME = 3, VIDEO_SAHNE_MAX = 16;
  const PRO_SAHNE_MAX = 24;   // F19-4: yalnız yönetim Pro hattı (aivideo-pro.js, kp1) olustur({sahneMax: 24}) ile ister; başka değer 16'da kalır
  const KOD_MAX = 12288, TOPLAM_MAX = 36864, VIDEO_KOD_MAX = 196608, VERI_MAX = 16384;
  const ID_RE = /^[A-Za-z0-9_-]{1,40}$/, HEX_RE = /^#[0-9a-f]{6}$/i, FONT_RE = /^[A-Za-z0-9 ,"'-]+$/;
  const HATA = ['boyut', 'yasak', 'derleme', 'kayit_yok', 'calisma'];
  const PALET_ANAHTAR = ['bg', 'fg', 'vurgu', 'ikincil', 'vurguMetin', 'vurguUstu', 'soluk'];
  const FONT = '"Manrope","Manrope Yedek",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';

  const sayi = x => typeof x === 'number' && Number.isFinite(x);
  const duzNesne = x => !!x && typeof x === 'object' && !Array.isArray(x);
  function utf8(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { n += 4; i++; } else n += 3;
    }
    return n;
  }
  function ozet(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const lib = ad => (kok && kok[ad]) || null;
  const Sema = () => lib('SmcAvSema') || (gerek && gerek('aivideo-sema.js'));
  const Palet = () => lib('SmcAvPalet') || (gerek && gerek('aivideo-palet.js'));
  const Motor = () => lib('SmcAvMotor') || null;

  /* ---------- şema süzgeci ---------- */
  function projeTemizle(p) {
    if (!duzNesne(p)) return null;
    const w = p.w, h = p.h;
    if (!Number.isInteger(w) || !Number.isInteger(h) || w < 16 || h < 16 || w > 4096 || h > 4096) return null;
    const ham = duzNesne(p.palet) ? p.palet : {}, palet = {};
    for (const k of PALET_ANAHTAR) if (typeof ham[k] === 'string' && HEX_RE.test(ham[k])) palet[k] = ham[k].toLocaleLowerCase('en-US');
    const g = duzNesne(p.guvenli) ? p.guvenli : null;
    const gOk = g && sayi(g.x) && sayi(g.y) && sayi(g.w) && sayi(g.h) && g.w > 0 && g.h > 0;
    return {
      w, h, fps: sayi(p.fps) && p.fps >= 1 && p.fps <= 60 ? p.fps : 30,
      tohum: sayi(p.tohum) ? p.tohum >>> 0 : 1,
      palet,
      font: typeof p.font === 'string' && p.font.length <= 300 && FONT_RE.test(p.font) ? p.font : FONT,
      guvenli: gOk ? { x: g.x, y: g.y, w: g.w, h: g.h } : null,
      dil: p.dil === 'en' ? 'en' : 'tr',
    };
  }
  function veriTemizle(v) {
    if (!duzNesne(v)) return {};
    let j;
    try { j = JSON.stringify(v); } catch (e) { return {}; }
    if (typeof j !== 'string' || j.length > VERI_MAX) return {};
    const o = JSON.parse(j), out = {};
    if (typeof o.baslik === 'string') out.baslik = o.baslik.slice(0, 200);
    const liste = (a, n, f) => (Array.isArray(a) ? a.slice(0, n).filter(f) : []);
    out.metinler = liste(o.metinler, 6, x => typeof x === 'string').map(x => x.slice(0, 200));
    out.sayilar = liste(o.sayilar, 8, sayi);
    out.etiketler = liste(o.etiketler, 8, x => typeof x === 'string').map(x => x.slice(0, 200));
    // F11d (yalnız yaratıcı sahneVeri bu alanları yazar; yoksa çıktı eskisiyle bayt bayt aynı)
    if (typeof o.gorsel === 'string') out.gorsel = o.gorsel.slice(0, 200);
    if (Array.isArray(o.satirlar)) out.satirlar = liste(o.satirlar, 6, x => typeof x === 'string').map(x => x.slice(0, 200));
    // F19-4 (plan §2.2c): Pro sahne durumu (yalnız aivideo-pro.js yazar; kp1 kabuğu ayrıca süzer). Yoksa çıktı eskisiyle aynı.
    if (duzNesne(o.pro)) out.pro = o.pro;
    // F6: k7 işareti {v,kart,dil,veriler} (README sözleşmesi; kabuk ayrıca süzer). Yoksa çıktı eskisiyle aynı.
    if (duzNesne(o.k7)) out.k7 = o.k7;
    return out;
  }
  /* sahnelerTemizle(liste) → { tamam:[{id,sure,veri,kod}], red:[{id,hata}] } — sahne kodu ≤ 12 KB (iframe başı ≤ 36 KB; iframe'de
     tek sahne). Sessiz kesme yok: 17. sahne ya da toplam kodu 192 KB'ı aşan sahne red'e 'sinir' ile girer (yedeğe düşer). */
  function sahnelerTemizle(liste, sahneMax) {
    const tamam = [], red = [], gor = new Set(), smax = sahneMax === PRO_SAHNE_MAX ? PRO_SAHNE_MAX : VIDEO_SAHNE_MAX;
    let toplam = 0;
    for (const s of Array.isArray(liste) ? liste : []) {
      if (!duzNesne(s) || typeof s.id !== 'string' || !ID_RE.test(s.id) || gor.has(s.id)) continue;
      gor.add(s.id);
      const n = typeof s.kod === 'string' && s.kod.length ? utf8(s.kod) : -1;
      if (n < 0 || n > KOD_MAX || n > TOPLAM_MAX) { red.push({ id: s.id, hata: 'boyut' }); continue; }
      if (tamam.length >= smax || toplam + n > VIDEO_KOD_MAX) { red.push({ id: s.id, hata: 'sinir' }); continue; }
      toplam += n;
      tamam.push({ id: s.id, sure: sayi(s.sure) && s.sure > 0 && s.sure <= 120 ? s.sure : 4, veri: veriTemizle(s.veri), kod: s.kod });
    }
    return { tamam, red };
  }

  /* ---------- film → proje / sahneler (istemci yardımcıları) ---------- */
  /* projeYap(film, {w, h, fps}) → kabuğun proje nesnesi (palet motorla aynı çözülür; güvenli alan motorun). */
  function projeYap(film, o) {
    o = o || {};
    const w = o.w || 1080, h = o.h || 1920, fps = o.fps || 30;
    const P = Palet(), M = Motor();
    let pal = {};
    try { pal = P && film ? P.paletCoz(film) : {}; } catch (e) { pal = {}; }
    const palet = { bg: pal.zemin, fg: pal.metin, vurgu: pal.vurgu, ikincil: pal.ikincil, vurguMetin: pal.vurguMetin, vurguUstu: pal.vurguUstu, soluk: pal.soluk };
    let guvenli = null;
    try { guvenli = M && typeof M.guvenliAlan === 'function' ? M.guvenliAlan(w, h) : null; } catch (e) { guvenli = null; }
    const t = film && Number.isInteger(film.tohum) && film.tohum >= 0 && film.tohum <= 0xffffffff ? film.tohum >>> 0 : ozet(film && film.baslik || 'smc');
    return projeTemizle({ w, h, fps, tohum: t, palet, font: FONT, guvenli: guvenli && { x: guvenli.x, y: guvenli.y, w: guvenli.w, h: guvenli.h }, dil: film && film.dil });
  }
  /* sahneVeri(s, film, i?) → kabuğun y.veri'si: başlık + metinler + sayılar + etiketler (sahnenin yedek şablon içeriğinden).
     F11d (yalnız yaratıcı film: ilk ya da son sahne özel; standartta ikisi de özel olmaz): her sahne film başlığını alır (F11c'de yalnız sahne 0
     alıyordu; "başlığı yalnız sahne 0'da çiz" kararı istemdedir, veri eksik kalmaz) ve ek olarak `gorsel` (sahnenin görsel tarifi,
     ≤200, yoksa '') ile `satirlar` (sahnenin kendi satırları, ≤6) gelir. Standart filmde çıktı eskisiyle aynı. i artık kullanılmaz. */
  /* yaratıcı film = ilk ya da son sahne özel (aivideo-motor.js yaraticiKip ve aivideo-ozel.js yaraticiFilm ile aynı ölçüt; standart
     Geliştir 0. sahneyi ve kapanışı özel yapamaz, F11b §2). Motor yüklü değilken de aynı sonuç için kural burada da yazılı. */
  function yaraticiFilm(film) {
    const L = film && Array.isArray(film.sahneler) ? film.sahneler : [], a = L[0], b = L[L.length - 1];
    return L.length > 0 && !!((a && a.tur === 'ozel') || (b && b.tur === 'ozel'));
  }
  /* sahne koduna giden kullanıcı metni tek temizlikten geçer: kontrol karakterleri boşluğa, kırp, ≤200 */
  const duzMetin = x => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 200) : '');
  /* F6: sahnenin k7 işareti. veriler[i] ile grafik noktaları aynı sırada (sunucu k7Veriler): düzenleyicide değişen değer, etiket ve birim
     işarete de yazılır; kabuk bayat sayı çizmez. Kaynaklı/örnek bilgisi (kaynakAd, donem) ve kimlikler sunucudan geldiği gibi kalır. */
  function k7Veri(s) {
    const k = s.ozel && s.ozel.k7;
    if (!duzNesne(k) || k.v !== 1) return null;
    const g = s.grafik, L = Array.isArray(k.veriler) ? k.veriler.filter(duzNesne) : [];
    const N = g && Array.isArray(g.noktalar) ? g.noktalar.slice(0, 8).filter(p => p && sayi(p.d)) : [];
    return Object.assign({}, k, { veriler: N.map((p, j) => Object.assign({ id: 'd' + (j + 1), kaynak: 'istem', donem: L[0] && typeof L[0].donem === 'string' ? L[0].donem : '' }, L[0] && typeof L[0].kaynakAd === 'string' ? { kaynakAd: L[0].kaynakAd } : null, L[j],
      { deger: p.d, birim: String(g.birim || '').slice(0, 24), etiket: String(p.e || '').slice(0, 90) })) });
  }
  function sahneVeri(s, film, i) {
    const metinler = [], sayilar = [], etiketler = [];
    for (const x of Array.isArray(s.satirlar) ? s.satirlar : []) if (typeof x === 'string' && x) metinler.push(x);
    for (const k of Array.isArray(s.kartlar) ? s.kartlar : []) { if (k && k.b) etiketler.push(k.b); if (k && k.a) metinler.push(k.a); }
    for (const d of Array.isArray(s.dugumler) ? s.dugumler : []) if (d && d.e) etiketler.push(d.e);
    const g = s.grafik;
    for (const p of g && Array.isArray(g.noktalar) ? g.noktalar : []) { if (p && sayi(p.d)) sayilar.push(p.d); if (p && p.e) etiketler.push(p.e); }
    const baslik = (film && typeof film.baslik === 'string' ? film.baslik : '') || metinler[0] || '';
    const v = { baslik, metinler: metinler.slice(0, 6), sayilar: sayilar.slice(0, 8), etiketler: etiketler.slice(0, 8) };
    if (!yaraticiFilm(film)) return v;
    v.gorsel = duzMetin(s.gorsel);
    v.satirlar = (Array.isArray(s.satirlar) ? s.satirlar : []).map(duzMetin).filter(x => x).slice(0, 6);
    const k7 = k7Veri(s);
    if (k7) v.k7 = k7;
    return v;
  }
  /* sahnelerYap(film, {fps}) → [{id, sure, veri, kod, i}] — kodu olan tur:"ozel" sahneler (id = Sema.ozelId). */
  function sahnelerYap(film, o) {
    const S = Sema(), fps = o && o.fps || 30;
    if (!film || !Array.isArray(film.sahneler) || !S) return [];
    const K = S.sahneKareleri(film, fps), out = [];
    film.sahneler.forEach((s, i) => {
      if (!s || s.tur !== 'ozel' || !s.ozel || typeof s.ozel.kod !== 'string' || !s.ozel.kod) return;
      out.push({ id: S.ozelId(s, i), sure: K[i].kare / fps, veri: sahneVeri(s, film, i), kod: s.ozel.kod, i });
    });
    return out;
  }

  /* ---------- örnek ---------- */
  /* olustur(ortam) → bağımsız host (F11c havuz). ortam: { pencere, belge, zaman:{kur,sil}, ImageBitmap, kaynak, motor:() => SmcAvMotor }.
     Sahne durumu: bekliyor → hazir | yedek (yedek kesin). Örnek (iframe) durumu: aciliyor → hazir → kapali (kapanan örnek bir daha kullanılmaz). */
  function olustur(ortam) {
    ortam = ortam || {};
    const W = ortam.pencere || kok, D = ortam.belge || (W && W.document);
    const zKur = ortam.zaman && ortam.zaman.kur || ((f, ms) => W.setTimeout(f, ms));
    const zSil = ortam.zaman && ortam.zaman.sil || (id => W.clearTimeout(id));
    const simdi = ortam.zaman && ortam.zaman.simdi || (() => Date.now());   // duvar saati: uyku ve kısma ikisini de gösterir
    const IB = () => ortam.ImageBitmap || (W && W.ImageBitmap) || null;
    const motorAl = ortam.motor || Motor;
    let kaynak = ortam.kaynak || KAYNAK;
    const sahneMax = ortam.sahneMax === PRO_SAHNE_MAX ? PRO_SAHNE_MAX : VIDEO_SAHNE_MAX;

    let proje = null, projeAnahtar = '', dinliyor = false;
    let sahneler = new Map();               // id → { tanim, i, durum, neden, calisma, zaman, ornek, bekleyenler, acildi }
    let sira = [];                          // kabul edilen sahne id'leri video sırasıyla
    const ornekler = new Map(), cwHarita = new Map();   // örnek no → örnek; contentWindow → örnek
    const bekleyen = new Map(), bekAnahtar = new Map();
    let sayac = 0, ornekSay = 0, yeniden = 0, arka = 0, odak = 0, aktifMax = AKTIF_IFRAME, dusme = 0, sinirVideo = false, kusak = 0;
    let sirada = null, siraPlan = false;    // F12-7g: arka yuva doluyken ıskalanan son ozelKaynak isteği (derinlik 1, son gelen kazanır)
    const onbellek = new Map(), sonlar = new Map();
    let piksel = 0;
    const olaylar = { yedek: [], hazir: [], kare: [], sinir: [], sinir_video: [], kare_yedek: [] };

    const yay = (olay, x) => { for (const f of olaylar[olay].slice()) { try { f(x); } catch (e) { /* dinleyici hatası */ } } };
    const IBmi = b => { const C = IB(); return !!C && b instanceof C; };
    const kapatBmp = b => { if (b && typeof b.close === 'function') { try { b.close(); } catch (e) { /* zaten kapalı */ } } };
    const sonMu = b => { for (const v of sonlar.values()) if (v === b) return true; return false; };
    const anahtar = (id, t, w, h) => id + '|' + t + '|' + w + '|' + h;   // [D#15] boyut anahtarda: önizleme yarım, dışa aktarım tam boy
    const zSifirla = (O, k) => { if (O.Z[k] !== null) { zSil(O.Z[k]); O.Z[k] = null; } };
    /* F12-4c bekçi zamanlayıcısı: sahip[k] = kimlik. Tetik beklenenin 2 katından geç gelirse (sayfa askıdaydı) f çağrılmaz,
       süre baştan kurulur (en çok hak kez); kabuğun mesajları askıdan sonra kuyruktan gelip bekçiyi zamanında sıfırlar. */
    function bekciKur(sahip, k, f, ms, hak) {
      const t0 = simdi();
      sahip[k] = zKur(() => {
        sahip[k] = null;
        if (hak > 0 && simdi() - t0 > 2 * ms) { bekciKur(sahip, k, f, ms, hak - 1); return; }
        f();
      }, ms);
    }

    function gonder(O, m) { if (O && O.cw) { try { O.cw.postMessage(m, '*'); } catch (e) { /* kabuk gitti */ } } }

    /* önbellek (havuz geneli LRU + piksel bütçesi) */
    function onbellekKoy(k, b) {
      if (onbellek.has(k)) { const e = onbellek.get(k); onbellek.delete(k); piksel -= e.width * e.height; if (e !== b && !sonMu(e)) kapatBmp(e); }
      onbellek.set(k, b); piksel += b.width * b.height;
      while (onbellek.size > LRU_MAX || (piksel > PIKSEL_MAX && onbellek.size > 1)) {
        const [k0, b0] = onbellek.entries().next().value;
        onbellek.delete(k0); piksel -= b0.width * b0.height;
        if (!sonMu(b0)) kapatBmp(b0);
      }
    }
    function onbellekAl(k) { const b = onbellek.get(k); if (b) { onbellek.delete(k); onbellek.set(k, b); } return b || null; }
    function onbellekIcinde(b) { for (const v of onbellek.values()) if (v === b) return true; return false; }
    function onbellekBosalt() {
      for (const b of onbellek.values()) if (!sonMu(b)) kapatBmp(b);
      onbellek.clear(); piksel = 0;
    }
    function sonKoy(id, b) {
      const e = sonlar.get(id);
      sonlar.set(id, b);
      if (e && e !== b && !onbellekIcinde(e)) kapatBmp(e);
    }
    function sonlarBosalt() { for (const b of sonlar.values()) if (!onbellekIcinde(b)) kapatBmp(b); sonlar.clear(); }
    function bmpVar(id) {
      if (sonlar.has(id)) return true;
      for (const k of onbellek.keys()) if (k.startsWith(id + '|')) return true;
      return false;
    }

    /* sahne durumu — sonuc() henüz açılmamış (bekliyor) sahneleri içermez; onlar sonra "hazir"/"yedek" olayıyla gelir */
    function sonuc() {
      const o = {};
      for (const [id, s] of sahneler) if (s.durum !== 'bekliyor') o[id] = s.durum === 'hazir' ? { ok: true } : { ok: false, hata: s.neden || 'kabuk' };
      return o;
    }
    function sahneCoz(s, deger) {
      const l = s.bekleyenler; s.bekleyenler = [];
      for (const f of l) { try { f(deger); } catch (e) { /* bekleyen hatası */ } }
    }
    /* yedekYap: YALNIZ bu sahne yedeğe düşer; bekleyen kareleri null, örneği kapanır, hazirBekle'ler 'yedek' alır */
    function yedekYap(id, neden) {
      const s = sahneler.get(id);
      if (!s || s.durum === 'yedek') return;
      s.durum = 'yedek'; s.neden = neden;
      yay('yedek', { id, neden });
      sahneBekleyenBitir(id, neden);
      if (s.ornek) ornekKapat(s.ornek, neden);
      sahneCoz(s, 'yedek');
    }

    /* bekleyen kare istekleri (havuz geneli BEKLEYEN_MAX) */
    function bitir(b, deger, neden) {
      if (b.bitti) return;
      b.bitti = true;
      if (b.zm !== null) { zSil(b.zm); b.zm = null; }
      bekleyen.delete(b.n); bekAnahtar.delete(b.k);
      // F12-7g: arka yuva olaydan ÖNCE senkron boşalır (eskiden söz mikro görevinde boşalıyordu: 'kare' olayıyla yeniden çizim
      // yuvayı dolu görüp önceki sahnenin doğru zamanını hiç istemiyor, sınır karesi yanlış zamanlı son() ile kalıyordu)
      if (b.arka) { b.arka = false; arka--; }
      if (sirada && !siraPlan) { siraPlan = true; Promise.resolve().then(siradakiIste); }
      if (deger === null && neden && !b.olc) yay('kare_yedek', { id: b.id, n: b.n, neden });
      b.coz(deger);
    }
    function bekleyenBitir() { for (const b of [...bekleyen.values()]) bitir(b, null); }
    function sahneBekleyenBitir(id, neden) { for (const b of [...bekleyen.values()]) if (b.id === id) bitir(b, null, neden); }
    function ornekBekleyenBitir(O, neden) { for (const b of [...bekleyen.values()]) if (b.O === O) bitir(b, null, neden); }
    function kareGonder(b) {
      b.gitti = true;
      const m = { v: 1, tur: 'kare', n: b.n, id: b.id, t: b.t, w: b.w, h: b.h };
      if (b.olc && b.den) m.denetim = 1;
      gonder(b.O, m);
      /* F12-7f §2E: ölçüm karesi (olc) zaman aşımında yalnız kendisi biter; sahne zaman/yedek sayacına girmez */
      bekciKur(b, 'zm', () => (b.olc ? bitir(b, null) : kareZaman(b)), b.olc ? 2 * SURE.kare : SURE.kare, 1);
    }
    /* kare 2 sn: YALNIZ o kare yedek; aynı sahnede üst üste ZAMAN_MAX aşım → sahne yedek ('zaman') */
    function kareZaman(b) {
      const s = sahneler.get(b.id);
      bitir(b, null, 'zaman');
      if (s && s.durum !== 'yedek' && ++s.zaman >= ZAMAN_MAX) { if (s.ornek) ornekDus(s.ornek, 'zaman'); else yedekYap(b.id, 'zaman'); }
    }

    /* örnek (iframe) yaşam döngüsü */
    function dinle() {
      if (dinliyor || !W || typeof W.addEventListener !== 'function') return;
      W.addEventListener('message', mesaj); dinliyor = true;
    }
    function ornekKapat(O, neden) {
      if (!O || O.durum === 'kapali') return;
      O.durum = 'kapali';
      zSifirla(O, 'ac'); zSifirla(O, 'hazir'); zSifirla(O, 'nabiz');
      gonder(O, { v: 1, tur: 'kapat' });
      try { if (O.el.parentNode) O.el.parentNode.removeChild(O.el); } catch (e) { /* yok */ }
      ornekler.delete(O.no);
      if (O.cw) cwHarita.delete(O.cw);
      O.cw = null; O.canli = false;
      const s = sahneler.get(O.sahne);
      if (s && s.ornek === O) s.ornek = null;
      ornekBekleyenBitir(O, neden || 'havuz');
    }
    function hepsiniKapat(neden) { for (const O of [...ornekler.values()]) ornekKapat(O, neden); }
    /* bekçi düşüşü: o sahne yedek; ceil(N/2) düşüşte sinir_video (yeni iframe yok; bitmap'i olan özel kalır, olmayan yedek) */
    function ornekDus(O, neden) {
      if (O.durum === 'kapali') return;
      dusme++;
      yedekYap(O.sahne, neden);
      ornekKapat(O, neden);
      if (!sinirVideo && sira.length && dusme >= Math.ceil(sira.length / 2)) {
        sinirVideo = true;
        for (const [id, s] of sahneler) if (s.durum !== 'yedek' && !bmpVar(id)) yedekYap(id, 'sinir_video');
        yay('sinir_video', { dusme, n: sira.length });
      }
    }
    /* havuz sınırı: hedef dışında, odaktan en uzak örnek kapanır (önce boşta olan). Önden açmada yalnız boştaki, hazır, odak dışı örnek. */
    function kurbanSec(hedef, onden) {
      let en = null, enP = -Infinity;
      for (const O of ornekler.values()) {
        if (O.sahne === hedef) continue;
        const so = sahneler.get(O.sahne), i = so ? so.i : -1;
        let mesgul = false;
        for (const b of bekleyen.values()) if (b.O === O) { mesgul = true; break; }
        if (onden && (mesgul || O.durum !== 'hazir' || i === odak)) continue;
        const p = Math.abs(i - odak) - (mesgul ? 1000 : 0) - (i === odak ? 10000 : 0);
        if (p > enP) { enP = p; en = O; }
      }
      return en;
    }
    function ornekAc(id, onden) {
      const s = sahneler.get(id);
      if (!s || s.durum === 'yedek' || !proje || !D) return null;
      if (s.ornek && s.ornek.durum !== 'kapali') return s.ornek;
      if (sinirVideo) return null;
      while (ornekler.size >= aktifMax) {
        const k = kurbanSec(id, onden);
        if (!k) return null;
        ornekKapat(k, 'havuz');
      }
      if (s.acildi) yeniden++;
      s.acildi = true;
      return ornekKur(s);
    }
    function ornekKur(s) {
      dinle();
      const el = D.createElement('iframe');
      el.setAttribute('sandbox', 'allow-scripts');
      el.setAttribute('allow', '');
      el.setAttribute('referrerpolicy', 'no-referrer');
      el.setAttribute('loading', 'eager');
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('tabindex', '-1');
      el.setAttribute('width', '1');
      el.setAttribute('height', '1');
      el.setAttribute('title', '');
      el.className = 'av-sahne-kabuk';
      el.setAttribute('src', kaynak);
      const O = { no: ++ornekSay, sahne: s.tanim.id, el, cw: null, durum: 'aciliyor', canli: false, yuklendi: false, yukleme: 0, Z: { ac: null, hazir: null, nabiz: null } };
      // kabuk belgesi bir kez yüklenir; ikinci "load" = çerçeve kendi kendine gezindi (location=, meta refresh). Sandbox bunu
      // engellemez; gezinilen belge de köken "null" ve aynı contentWindow ile konuşabilir → YALNIZ bu örnek kalkar, sahnesi yedek.
      if (typeof el.addEventListener === 'function') {
        el.addEventListener('load', () => { if (O.durum !== 'kapali' && ++O.yukleme > 1) ornekDus(O, 'gezinme'); });
      }
      (D.body || D.documentElement).appendChild(el);
      O.cw = el.contentWindow || null;
      if (O.cw) cwHarita.set(O.cw, O);
      ornekler.set(O.no, O); s.ornek = O;
      bekciKur(O.Z, 'ac', () => { if (!O.canli) ornekDus(O, 'kabuk'); }, SURE.ac, 1);
      return O;
    }
    function nabizKur(O) {
      zSifirla(O, 'nabiz');
      bekciKur(O.Z, 'nabiz', () => {
        if (O.durum === 'kapali') return;
        if (D && D.hidden) { nabizKur(O); return; }        // gizli sekmede zamanlayıcılar kısılır; yanlış alarm verme
        ornekDus(O, 'nabiz');
      }, SURE.nabiz, GEC_MAX);
    }
    /* [D#15] iframe başına TEK tam çözünürlüklü yukle (k1 belge başına bir yukle); kare istekleri w×h ile ölçeklenir */
    function yukleGonder(O) {
      const s = sahneler.get(O.sahne);
      if (!s || s.durum === 'yedek' || O.yuklendi) return;
      O.yuklendi = true;
      const t = s.tanim;
      gonder(O, { v: 1, tur: 'yukle', proje, sahneler: [{ id: t.id, sure: t.sure, veri: t.veri, kod: t.kod }] });
      bekciKur(O.Z, 'hazir', () => { if (O.durum === 'aciliyor') ornekDus(O, 'hazir'); }, SURE.hazir, 1);
    }
    function hazirAl(O, liste) {
      if (O.durum !== 'aciliyor' || !O.yuklendi) return;
      zSifirla(O, 'hazir');
      const s = sahneler.get(O.sahne);
      if (!s || s.ornek !== O || s.durum === 'yedek') { ornekKapat(O, 'havuz'); return; }
      const x = liste.find(x => duzNesne(x) && x.id === O.sahne);
      if (!x) { yedekYap(O.sahne, 'kayit_yok'); return; }
      if (x.ok !== true) { yedekYap(O.sahne, HATA.includes(x.hata) ? x.hata : 'derleme'); return; }
      O.durum = 'hazir';
      if (s.durum === 'bekliyor') { s.durum = 'hazir'; s.neden = null; s.calisma = 0; s.zaman = 0; yay('hazir', { id: O.sahne }); }
      for (const b of [...bekleyen.values()]) if (b.O === O && !b.gitti) kareGonder(b);
      sahneCoz(s, 'hazir');
    }
    /* k5 (F12-8b): kare yanıtındaki olcum yalnız düz sayılar + kısa ikon adları olarak geçer; yoksa olay eskisi gibi */
    function olcumTemiz(o) {
      if (!duzNesne(o)) return null;
      const t = {};
      let say = 0;
      for (const ad of Object.keys(o)) {
        if (++say > 32) break;
        if (!/^[a-zA-Z]{1,24}$/.test(ad) && ad !== 'atlanan_oge') continue;   // F12-7f §2E: k6 mantıksal atlanan öğe sayımı
        const x = o[ad];
        if (sayi(x)) t[ad] = Math.max(0, Math.min(1e9, x));
        else if (ad === 'ikonAd' && Array.isArray(x)) t.ikonAd = x.slice(0, 8).filter(a => typeof a === 'string').map(a => a.slice(0, 40));
      }
      return t;
    }
    /* F12-7f §2E: denetim dökümündeki atlama kayıtlarından yalnız düz kısa alanlar (ImageData vb. alınmaz) */
    function atlamaTemiz(d) {
      const a = duzNesne(d) && Array.isArray(d.atlamalar) ? d.atlamalar : null;
      if (!a) return [];
      const o = [];
      for (let i = 0; i < a.length && o.length < 64; i++) {
        const x = a[i];
        if (!duzNesne(x)) continue;
        o.push({ yer: typeof x.yer === 'string' ? x.yer.slice(0, 8) : '', tur: typeof x.tur === 'string' ? x.tur.slice(0, 24) : '', ad: typeof x.ad === 'string' ? x.ad.slice(0, 40) : '' });
      }
      return o;
    }
    /* ölçüm karesi: bitmap kapatılır, önbelleğe/son kareye girmez, 'kare' olayı yayılmaz; hata sahne sayaçlarına yazılmaz */
    function olcAl(b, d) {
      if (IBmi(d.bmp)) kapatBmp(d.bmp);
      if (d.bmp === undefined || d.hata) { bitir(b, null); return; }
      const ol = olcumTemiz(d.olcum);
      bitir(b, ol ? { olcum: ol, atlamalar: b.den ? atlamaTemiz(d.denetim) : [] } : null);
    }
    function kareAl(b, d) {
      if (b.olc) { olcAl(b, d); return; }
      const s = sahneler.get(b.id);
      const bmp = d.bmp;
      if (bmp !== undefined) {
        if (IBmi(bmp) && bmp.width === b.w && bmp.height === b.h && s && s.durum === 'hazir') {
          s.calisma = 0; s.zaman = 0;
          onbellekKoy(b.k, bmp); sonKoy(b.id, bmp);
          bitir(b, bmp);
          const ol = olcumTemiz(d.olcum);
          yay('kare', ol ? { id: b.id, olcum: ol } : { id: b.id });
          return;
        }
        if (IBmi(bmp)) kapatBmp(bmp);
      }
      if (s && s.durum === 'hazir') {
        if (d.hata === 'kayit_yok') { yedekYap(b.id, 'kayit_yok'); return; }
        if (++s.calisma >= CALISMA_MAX) { if (s.ornek) ornekDus(s.ornek, 'calisma'); else yedekYap(b.id, 'calisma'); return; }
      }
      const yedek = sonlar.get(b.id);
      const v = s && s.durum === 'hazir' && yedek && yedek.width === b.w && yedek.height === b.h ? yedek : null;
      bitir(b, v, 'calisma');
    }
    /* tek dinleyici: örnek e.source ile bulunur; tanımsız kaynak yok sayılır */
    function mesaj(e) {
      if (!e || e.origin !== 'null' || !e.source) return;
      const O = cwHarita.get(e.source);
      if (!O || O.durum === 'kapali' || O.cw !== e.source) return;
      const d = e.data;
      if (!duzNesne(d) || d.v !== 1 || typeof d.tur !== 'string') { if (d && IBmi(d.bmp)) kapatBmp(d.bmp); return; }
      if (d.tur === 'nabiz') {
        if (!sayi(d.t)) return;
        nabizKur(O);
        if (!O.canli) { O.canli = true; zSifirla(O, 'ac'); yukleGonder(O); }
      } else if (d.tur === 'hazir') {
        if (Array.isArray(d.sahneler)) hazirAl(O, d.sahneler);
      } else if (d.tur === 'kare') {
        const b = Number.isInteger(d.n) ? bekleyen.get(d.n) : null;
        if (!b || b.O !== O || b.zm === null || d.id !== b.id) { if (IBmi(d.bmp)) kapatBmp(d.bmp); return; }
        kareAl(b, d);
      } else if (IBmi(d.bmp)) kapatBmp(d.bmp);
    }

    /* ---------- genel API ---------- */
    /* ac: proje süzülür; iframe açmaz (havuz yukle/kare/hazirBekle ile tembel açar). Proje değişirse tüm örnekler kapanır. */
    function ac(opt) {
      const p = projeTemizle(opt && opt.proje);
      if (!p) return Promise.reject(new Error('proje'));
      /* kabuk projeyle birlikte seçilir; değişirse proje değişmiş sayılır (açık örnekler kapanır) */
      const yeni = ortam.kaynak || (opt.kabuk === 7 ? KAYNAK7 : KAYNAK), k = JSON.stringify(p) + (yeni === KAYNAK7 ? '|k7' : '');
      motoraBagla();
      dinle();
      if (k !== projeAnahtar) {
        kusak++; sirada = null;   // F12-7g: eski projenin sıradaki isteği bitir'in mikro görevinde yeni projeyle açılmasın
        hepsiniKapat('havuz'); bekleyenBitir(); onbellekBosalt(); sonlarBosalt();
        proje = p; projeAnahtar = k; kaynak = yeni;
      }
      return Promise.resolve();
    }
    /* yukle(liste) → { id: {ok} | {ok:false, hata} } — ilk aktifMax sahne açılıp sonuçlanana dek bekler; kalanlar tembel açılır */
    async function yukle(liste) {
      if (!proje) throw new Error('ac');
      const { tamam, red } = sahnelerTemizle(liste, sahneMax);
      sirada = null;
      hepsiniKapat('havuz'); bekleyenBitir(); onbellekBosalt(); sonlarBosalt();
      for (const s of sahneler.values()) sahneCoz(s, 'yedek');
      sahneler = new Map(); sira = []; yeniden = 0; dusme = 0; sinirVideo = false; odak = 0;
      const bu = ++kusak;
      tamam.forEach((t, i) => {
        sahneler.set(t.id, { tanim: t, i, durum: 'bekliyor', neden: null, calisma: 0, zaman: 0, ornek: null, bekleyenler: [], acildi: false });
        sira.push(t.id);
      });
      const sinirlar = [];
      for (const r of red) {
        sahneler.set(r.id, { tanim: null, i: -1, durum: 'yedek', neden: r.hata, calisma: 0, zaman: 0, ornek: null, bekleyenler: [], acildi: false });
        if (r.hata === 'sinir') sinirlar.push(r.id);
      }
      // sınır aşımı görünür: sessiz kesme yok; her sahne 'yedek' + toplu 'sinir' olayı
      for (const id of sinirlar) yay('yedek', { id, neden: 'sinir' });
      if (sinirlar.length) yay('sinir', { ids: sinirlar, sahne_max: sahneMax, kod_max: VIDEO_KOD_MAX });
      await Promise.all(sira.slice(0, aktifMax).map(id => hazirBekle(id, SURE.ac + SURE.hazir + SURE.nabiz)));
      if (bu !== kusak) return sonuc();                 // bu sırada yeni yukle geldi
      return sonuc();
    }
    function kare(id, t, w, h) {
      const s = sahneler.get(id);
      if (!s || s.durum === 'yedek' || !proje) return Promise.resolve(null);
      if (!sayi(t) || t < 0 || !Number.isInteger(w) || !Number.isInteger(h) || w < 16 || h < 16 || w > 4096 || h > 4096) return Promise.resolve(null);
      const k = anahtar(id, t, w, h);
      const c = onbellekAl(k);
      if (c) return Promise.resolve(c);
      const var0 = bekAnahtar.get(k);
      if (var0) return var0.soz;
      if (bekleyen.size >= BEKLEYEN_MAX) return Promise.resolve(null);
      odak = s.i;
      const O = ornekAc(id, false);
      if (!O) return Promise.resolve(null);
      const b = { n: ++sayac, id, t, w, h, k, O, zm: null, gitti: false, bitti: false, coz: null, soz: null };
      b.soz = new Promise(r => { b.coz = r; });
      bekleyen.set(b.n, b); bekAnahtar.set(k, b);
      if (O.durum === 'hazir') kareGonder(b);
      return b.soz;
    }
    /* F12-7f §2E olc(id, t, w, h, {denetim}) → Promise<{olcum, atlamalar}|null>: önbelleği atlayan ölçüm karesi (kabuk tekrar kararı).
       Görüntü kullanılmaz; sahne hazır değilse null. denetim:1 kabuktan atlama dökümünü ister (yalnız yer/tur/ad alanları geçer). */
    function olc(id, t, w, h, opt) {
      const s = sahneler.get(id);
      if (!s || s.durum !== 'hazir' || !proje) return Promise.resolve(null);
      if (!sayi(t) || t < 0 || !Number.isInteger(w) || !Number.isInteger(h) || w < 16 || h < 16 || w > 4096 || h > 4096) return Promise.resolve(null);
      if (bekleyen.size >= BEKLEYEN_MAX) return Promise.resolve(null);
      const O = ornekAc(id, false);
      if (!O) return Promise.resolve(null);
      const k = anahtar(id, t, w, h) + '|o' + (sayac + 1);
      const b = { n: ++sayac, id, t, w, h, k, O, zm: null, gitti: false, bitti: false, coz: null, soz: null, olc: true, den: !!(opt && opt.denetim) };
      b.soz = new Promise(r => { b.coz = r; });
      bekleyen.set(b.n, b); bekAnahtar.set(k, b);
      if (O.durum === 'hazir') kareGonder(b);
      return b.soz;
    }
    /* hazirBekle(id, ms) → Promise<'hazir'|'yedek'> — sahnenin örneğini açar; ms dolarsa 'yedek' (host durumu değişmez) */
    function hazirBekle(id, ms) {
      const s = sahneler.get(id);
      if (!s || s.durum === 'yedek') return Promise.resolve('yedek');
      if (s.durum === 'hazir') { ornekAc(id, false); return Promise.resolve('hazir'); }
      if (!ornekAc(id, false)) return Promise.resolve('yedek');
      const sure = sayi(ms) && ms >= 0 ? ms : SURE.ac + SURE.hazir;
      return new Promise(r => {
        let bitti = false;
        const Z = { zm: null };
        const f = v => { if (bitti) return; bitti = true; if (Z.zm !== null) zSil(Z.zm); r(v); };
        s.bekleyenler.push(f);
        bekciKur(Z, 'zm', () => f('yedek'), sure, 1);
      });
    }
    /* onden(id): sonraki sahnenin örneğini önceden açar (yalnız boştaki uzak örneği kapatır) → true|false */
    function onden(id) { return !!(typeof id === 'string' && sahneler.has(id) && ornekAc(id, true)); }
    /* aktif(n): canlı iframe üst sınırı 1..AKTIF_IFRAME (dışa aktarımda 2) */
    function aktif(n) {
      if (Number.isInteger(n)) aktifMax = Math.max(1, Math.min(AKTIF_IFRAME, n));
      while (ornekler.size > aktifMax) { const k = kurbanSec(null, false); if (!k) break; ornekKapat(k, 'havuz'); }
      return aktifMax;
    }
    const dolu = () => bekleyen.size >= BEKLEYEN_MAX;
    const son = id => sonlar.get(id) || null;
    function durum(id) { const s = sahneler.get(id); return s ? s.durum : 'yedek'; }
    function kapat() {
      kusak++; sirada = null;
      hepsiniKapat('kapali'); bekleyenBitir(); onbellekBosalt(); sonlarBosalt();
      for (const s of sahneler.values()) { if (s.durum !== 'yedek') { s.durum = 'yedek'; s.neden = 'kapali'; } sahneCoz(s, 'yedek'); }
      if (dinliyor) { try { W.removeEventListener('message', mesaj); } catch (e) { /* yok */ } dinliyor = false; }
      proje = null; projeAnahtar = ''; aktifMax = AKTIF_IFRAME;
      const M = motorAl();
      if (M && M.ozelKaynak === ozelKaynak) M.ozelKaynak = null;
    }
    function on(olay, fn) {
      if (!olaylar[olay] || typeof fn !== 'function') return () => {};
      olaylar[olay].push(fn);
      return () => { const i = olaylar[olay].indexOf(fn); if (i >= 0) olaylar[olay].splice(i, 1); };
    }
    /* arka yuvada istek: açılırsa (ya da aynı anahtar zaten bekliyorsa) yuvayı tutar; bitir yuvayı senkron boşaltır */
    function arkaIste(id, tq, w, h) {
      kare(id, tq, w, h);
      const b = bekAnahtar.get(anahtar(id, tq, w, h));
      if (!b || b.bitti) return false;
      if (!b.arka) { b.arka = true; arka++; }
      return true;
    }
    /* F12-7g: bir istek bitince (mikro görev) yuva boşsa sıradaki ıskalanan isteği açar; yeni kuşakta/yedek sahnede atılır */
    function siradakiIste() {
      siraPlan = false;
      const x = sirada;
      if (!x || arka >= 1) return;
      sirada = null;
      if (x.kusak !== kusak || !proje) return;
      const s = sahneler.get(x.id);
      if (!s || s.durum === 'yedek' || onbellekAl(x.k)) return;
      if (!arkaIste(x.id, x.tq, x.w, x.h)) sirada = x;   // açılamadı (kuyruk dolu/iframe yok): sonraki bitişte yeniden
    }
    /* ozelKaynak(id, t, w, h) → ImageBitmap|null (senkron; motorun önizleme yolu). Önbellekte yoksa son kareyi verir ve
       arka planda en çok 1 istek açar (sahnenin iframe'i yoksa açılır); sonraki sahne önden açılır. Kare gelince "kare" olayı.
       F12-7g: yuva doluyken ıskalanan son istek sıraya alınır (derinlik 1) ve yuva boşalınca açılır; sahne sınırında motor
       gelen sahneyi ısıtırken önceki sahnenin doğru zamanı böylece kaybolmaz (k25/k29 son sınır bos_kare). */
    function ozelKaynak(id, t, w, h) {
      const s = sahneler.get(id);
      if (!s || s.durum === 'yedek' || !proje) return null;
      odak = s.i;
      w = Math.round(w); h = Math.round(h);
      const tq = Math.round((sayi(t) ? Math.max(0, t) : 0) * proje.fps) / proje.fps;
      const k = anahtar(id, tq, w, h);
      const c = onbellekAl(k);
      if (!c) {
        if (sirada && sirada.k === k) sirada = null;
        if (bekAnahtar.has(k)) { /* zaten yolda */ }
        else if (arka < 1) { if (!arkaIste(id, tq, w, h)) sirada = { id, tq, w, h, k, kusak }; }
        else sirada = { id, tq, w, h, k, kusak };
      }
      if (sira[s.i + 1]) onden(sira[s.i + 1]);
      return c || son(id);
    }
    function motoraBagla() {
      const M = motorAl();
      if (M && typeof M === 'object' && 'ozelKaynak' in M && !Object.isFrozen(M)) M.ozelKaynak = ozelKaynak;
    }
    const ic = () => {
      let canli = false, el = null;
      for (const O of ornekler.values()) { if (O.canli) canli = true; el = O.el; }
      return { canli, yeniden, bekleyen: bekleyen.size, onbellek: onbellek.size, piksel, iframe: el, iframeSay: ornekler.size,
        havuz: [...ornekler.values()].map(O => ({ id: O.sahne, durum: O.durum })), sinirVideo, dusme, aktif: aktifMax, yenileniyor: false,
        arka, sirada: sirada ? { id: sirada.id, t: sirada.tq } : null };
    };
    return { ac, yukle, kare, olc, son, durum, kapat, on, ozelKaynak, motoraBagla, hazirBekle, onden, aktif, dolu, _ic: ic };
  }

  const ortak = { olustur, projeYap, sahnelerYap, sahneVeri, projeTemizle, sahnelerTemizle, veriTemizle, utf8,
    SURE, GEC_MAX, YENIDEN_MAX, CALISMA_MAX, ZAMAN_MAX, LRU_MAX, PIKSEL_MAX, BEKLEYEN_MAX, KAYNAK, KAYNAK7, FONT,
    IFRAME_SAHNE, AKTIF_IFRAME, VIDEO_SAHNE_MAX, PRO_SAHNE_MAX, KOD_MAX, TOPLAM_MAX, VIDEO_KOD_MAX };
  /* Tarayıcıda varsayılan örnek (window.SmcAvSahne.ac/yukle/...) + yardımcılar; Node'da yalnız yardımcılar ve olustur. */
  const tarayici = !gerek && kok && kok.document && typeof kok.document.createElement === 'function';
  if (!tarayici) return ortak;
  const v = olustur({ pencere: kok, belge: kok.document });
  return Object.assign(v, ortak);
});
