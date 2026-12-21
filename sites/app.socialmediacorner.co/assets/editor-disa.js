/* editor-disa.js?v=f8 — SMC Editör E1b+E2+E6c+E6c-ek: kurguyu cihazda MP4'e dışa aktarma (window.smcEditorDisa).
   Akış (aktar): sınır denetimi (ağsız) → varlık denetimi (her varlık için taze imzalı URL; 404/403'te dışa aktarma BAŞLAMAZ,
   klip atlanmaz) → kodlayıcı yolu (WebCodecs H.264+AAC; yoksa MediaRecorder gerçek zamanlı kayıt + uyarı) → ses (E6c: destekleyen
   tarayıcıda yalnız kullanılan [bas, bit] aralıkları Range + AivideoMux demux + WebCodecs AudioDecoder ile çözülür; olmazsa
   kaynağın tamamı decodeAudioData ile 48 kHz'e çözülür; kesim/sıraya göre tek AudioBuffer'a yerleşir) → SmcVideoKodla.kodlaSonuc.
   Her çıktı karesi: çizelge anı → zamanKlip (kesim + sıra) → kaynak <video> seek (görselde <img>) → tuvale kapla/sığdır
   yerleşimi → metin katmanı (editor-oynat metinCiz, aktifMetinler yarı açık [bas, bas+sure)).
   Sınırlar kod sabiti (SINIR): klip ≤ 3 dk, çıktı ≤ 3 dk, ≤ 40 klip, ≤ 1080p. Klip sınırı aralıklı çözme destekliyse (aralikDestek:
   AudioDecoder + EncodedAudioChunk + AivideoMux + fetch, AAC yoklaması olumsuz değil) KLİP süresine, değilse (bellek: ses tüm
   dosyadan çözülür) KAYNAK dosya süresine uygulanır. Aralıklı çözme dışa aktarmada başarısız olursa (Range/CORS yok, MP4/AAC
   değil, çözücü yok; geçici ağ hatasında bir kez yeniden denenir) o kaynak için eski yol kullanılır; kaynak > 3 dk ise tamamı
   çözülmez, ses_aralik_yok (yeniden dene / kısa sürüm yükle) ile durulur. E6c-ek: WebM klipte (k.bicim) aralıklı çözme olmadığı
   için sınır aralik açıkken de KAYNAK süresine uygulanır (sinir_klip_webm, ön denetimde; kırpmak yetmez, MP4 / kısa sürüm).
   Kaynaklar: <video>/<img> öğeleri son kullanıldıkları klipten sonra, iptal/hata/bitişte HEPSİ bırakılır (src kaldırılır,
   load()); AudioContext kapatılır. Yüklenemeyen varlık havuzda kalıcı hatalı sayılır (id başına tek yükleme turu = ilk URL + bir
   taze imza); gerçek zamanlı yolda da hata klip_hata ile dışa aktarmayı durdurur (önceki kare dondurulup "bitti" denmez).
   AudioContext tıklamada eşzamanlı kurulur (baglamKur, editor.js disaBaslat) ve o.baglam ile verilir; jest dışı bağlam
   Safari/WebKit'te askıda kalır (aivideo-disa ile aynı kural). İndirme: a[download] + objectURL, tıklamadan sonra objectURL geri alınır.
   Klasik <script defer>: video-kodla.js (ve aivideo-mux.js) SONRA, editor.js ÖNCE yüklenir. Node testlerinde module.exports. */
(function (kok) {
  'use strict';

  const SINIR = Object.freeze({ KLIP_SN: 180, CIKTI_SN: 180, KLIP_MAX: 40, KISA: 1080 });
  const SR = 48000;
  const SEEK_MS = 8000;
  const YUKLE_MS = 20000;
  const KENAR = 96;           // klip sınırında ses yumuşatma (örnek)
  const SAPMA = 0.3;          // gerçek zamanlı kayıtta oynayan videonun izin verilen kayması (sn)
  const SINIR_ESIK = 0.05;    // E6c H10: klip sınırında konumlama eşiği (sn, 30 fps'te ~1,5 kare; editor-oynat klipBaslat ile aynı)

  var M = {tr:{
    disa:'MP4 olarak dışa aktar',
    baslik:'Dışa aktarma',
    hazir:'Dışa aktarmaya hazır.',
    denetim:'Klipler denetleniyor…',
    ses:'Ses hazırlanıyor…',
    kodlama:'Kodlanıyor… %{p}',
    kayit:'Gerçek zamanlı kaydediliyor… %{p}',
    yeniden:'Dosya büyük çıktı; daha düşük bit hızıyla yeniden kodlanıyor…',
    yaziliyor:'MP4 dosyası yazılıyor…',
    bitti:'{ad} indirildi.',
    iptal:'İptal',
    iptal_edildi:'Dışa aktarma iptal edildi.',
    bos:'Dışa aktarmak için önce çizelgeye klip ekle.',
    sinir_klip_sayi:'Projede {n} klip var; dışa aktarma en çok {m} klip destekler. Dışa aktarma başlamadı.',
    sinir_klip_sure:'{n}. klibin kaynağı {s}; bu tarayıcıda videonun tamamı okunduğu için kaynak video en çok {m} olabilir, kırpmak yetmez. Videonun {m} altındaki bir sürümünü yükle. Dışa aktarma başlamadı.',
    sinir_klip_webm:'{n}. klibin WebM kaynağı {s}; WebM’de kullandığın bölüm tek başına okunamadığı için kaynak video en çok {m} olabilir, kırpmak yetmez. Videonun MP4 ya da {m} altındaki bir sürümünü yükle. Dışa aktarma başlamadı.',
    ses_aralik_yok:'{n}. klibin sesi yalnız kullanılan bölümden okunamadı (bağlantı kesildi ya da video biçimi desteklenmiyor); kaynak {s} olduğu için tamamı da açılamıyor (en çok {m}). Bağlantını denetleyip yeniden dene; sürerse videonun {m} altındaki bir sürümünü yükle.',
    sinir_cikti:'Video süresi {s}; en çok {m} dışa aktarılabilir. Klipleri kısalt. Dışa aktarma başlamadı.',
    sinir_cozunurluk:'Çıktı çözünürlüğü en çok {m}p olabilir. Dışa aktarma başlamadı.',
    varlik_yok:'{n}. klibin dosyasına artık erişilemiyor (silinmiş ya da hazır değil). Klibi çizelgeden çıkar ya da değiştir; dışa aktarma başlamadı.',
    ag:'Bağlantı kurulamadı; dışa aktarma başlamadı. Yeniden dene.',
    genel:'Dışa aktarma tamamlanamadı. Yeniden dene.',
    destek:'Bu tarayıcı cihazda video kodlamayı desteklemiyor. Güncel Chrome, Edge ya da Safari ile dene.',
    gercek_zaman:'Bu tarayıcıda dışa aktarma gerçek zamanlı kayıtla yapılır: video süresi kadar sürer, sekmeyi açık tut.',
    aac_yok:'Bu tarayıcı AAC ses kodlamıyor; ses için gerçek zamanlı kayıt kullanılıyor.',
    ses_eklenemedi:'Bu tarayıcıda ses kodlanamıyor; video sessiz dışa aktarılacak.',
    logo_eksik:'Logo yüklenmedi; video logosuz dışa aktarılacak. Logoyu kapatıp yeniden açarak tekrar dene.',
    webm:'Bu tarayıcı MP4 kaydetmiyor; dosya WebM olarak inecek.',
    kalite_720:'Bu cihaz 1080p kodlamıyor; video 720p dışa aktarılacak.',
    klip_hata:'{n}. klip okunamadı; dışa aktarma durdu. Yeniden dene.',
    arkaplan:'Sekme arka planda kaldığı için kodlama kesildi. Sekmeyi açık tutup yeniden dene.',
    denetim_hata:'Oluşan dosya denetimden geçmedi. Yeniden dene.',
    kayit_hata:'Kayıt tamamlanamadı. Yeniden dene.',
    gizli:'Sekme gizli: kodlama duraklatıldı, sekmeye dönünce sürer.',
    ilerleme_etiket:'Dışa aktarma ilerlemesi',
    dk:'{m} dk',
    sn:'{s} sn',
    dk_sn:'{m} dk {s} sn',
    klip_uzun:'Bu video {d} dakikadan uzun; bu tarayıcıda videonun tamamı okunduğu için kırpmak yetmez. Dışa aktarmak için videonun {d} dakikadan kısa bir sürümünü yükle ya da bu klibi sil.',
    klip_uzun_rozet:'{d} dk üstü',
    sinir_klip_kirp:'{n}. klip {s} uzunluğunda; dışa aktarma klip başına en çok {m} destekler. Klibi kırp (en çok {m}); çoğu MP4’te yalnız kullandığın bölüm sayılır. Dışa aktarma başlamadı.',
    klip_kirp:'Bu klip {d} dakikadan uzun; dışa aktarmak için klibi kırp (en çok {d} dk). Çoğu MP4’te videonun tamamı değil, yalnız kullandığın bölüm sayılır.',
    klip_kirp_rozet:'Kırp ≤ {d} dk',
    klip_webm:'Bu WebM video {d} dakikadan uzun; WebM’de kullandığın bölüm tek başına okunamadığı için kırpmak yetmez. Dışa aktarmak için videonun MP4 ya da {d} dakikadan kısa bir sürümünü yükle veya bu klibi sil.',
    klip_sure_yok:'Bu WebM videonun süresi okunamadı; {d} dakikadan uzunsa dışa aktarma tamamlanmayabilir. Sorun olursa videonun MP4 sürümünü yükle.',
    klip_sure_yok_rozet:'Kaynak süresi bilinmiyor'
  },en:{
    disa:'Export as MP4',
    baslik:'Export',
    hazir:'Ready to export.',
    denetim:'Checking clips…',
    ses:'Preparing audio…',
    kodlama:'Encoding… {p}%',
    kayit:'Recording in real time… {p}%',
    yeniden:'The file came out large; re-encoding at a lower bitrate…',
    yaziliyor:'Writing the MP4 file…',
    bitti:'{ad} downloaded.',
    iptal:'Cancel',
    iptal_edildi:'Export cancelled.',
    bos:'Add a clip to the timeline before exporting.',
    sinir_klip_sayi:'The project has {n} clips; export supports at most {m}. Export did not start.',
    sinir_klip_sure:'The source of clip {n} is {s}; this browser reads the whole video, so sources can be at most {m} per clip and trimming will not help. Upload a version under {m}. Export did not start.',
    sinir_klip_webm:'The WebM source of clip {n} is {s}; the part you use cannot be read on its own from WebM, so the source can be at most {m} and trimming will not help. Upload an MP4 version or one under {m}. Export did not start.',
    ses_aralik_yok:'The audio of clip {n} could not be read from just the part you use (the connection dropped or the video format is not supported), and its {s} source is too long to read whole (at most {m}). Check your connection and try again; if it persists, upload a version under {m}.',
    sinir_cikti:'The video is {s} long; at most {m} can be exported. Shorten the clips. Export did not start.',
    sinir_cozunurluk:'Output resolution can be at most {m}p. Export did not start.',
    varlik_yok:'The file for clip {n} is no longer available (deleted or not ready). Remove or replace the clip; export did not start.',
    ag:'Could not connect; export did not start. Please try again.',
    genel:'Export could not be completed. Please try again.',
    destek:'This browser cannot encode video on the device. Try an up-to-date Chrome, Edge or Safari.',
    gercek_zaman:'In this browser, export records in real time: it takes as long as the video. Keep this tab open.',
    aac_yok:'This browser cannot encode AAC audio; real-time recording is used for sound.',
    ses_eklenemedi:'This browser cannot encode audio; the video will be exported without sound.',
    logo_eksik:'The logo is not loaded; the video will be exported without it. Turn the logo off and on again to retry.',
    webm:'This browser cannot record MP4; the file will download as WebM.',
    kalite_720:'This device cannot encode 1080p; the video will be exported at 720p.',
    klip_hata:'Clip {n} could not be read; export stopped. Please try again.',
    arkaplan:'Encoding stopped because the tab stayed in the background. Keep the tab open and try again.',
    denetim_hata:'The generated file failed its check. Please try again.',
    kayit_hata:'Recording could not be completed. Please try again.',
    gizli:'Tab hidden: encoding is paused and resumes when you return.',
    ilerleme_etiket:'Export progress',
    dk:'{m} min',
    sn:'{s} s',
    dk_sn:'{m} min {s} s',
    klip_uzun:'This video is longer than {d} minutes; this browser reads the whole video, so trimming will not help. To export, upload a version under {d} minutes or delete this clip.',
    klip_uzun_rozet:'Over {d} min',
    sinir_klip_kirp:'Clip {n} is {s} long; export supports at most {m} per clip. Trim the clip (at most {m}); in most MP4s only the part you use counts. Export did not start.',
    klip_kirp:'This clip is longer than {d} minutes; to export, trim the clip (at most {d} min). In most MP4s only the part you use counts, not the whole video.',
    klip_kirp_rozet:'Trim ≤ {d} min',
    klip_webm:'This WebM video is longer than {d} minutes; the part you use cannot be read on its own from WebM, so trimming will not help. To export, upload an MP4 version or one under {d} minutes, or delete this clip.',
    klip_sure_yok:'The length of this WebM video could not be read; if it is longer than {d} minutes, export may not finish. If that happens, upload an MP4 version.',
    klip_sure_yok_rozet:'Source length unknown'
  }};

  function sozluk(dil) { return M[dil === 'en' ? 'en' : 'tr']; }
  function metin(dil, k, p) {
    /* E6c: aralıklı çözmede öneri "kısa sürüm yükle" değil "kırp"; E6c-ek: WebM kaynakta "MP4 ya da kısa sürüm yükle",
       WebM süresi okunamadıysa uyarı (klipUyari p bayrakları: kirp | webm | bilinmiyor; rozet anahtarları da aynı eşleme) */
    if ((k === 'klip_uzun' || k === 'klip_uzun_rozet') && p) {
      const ek = k === 'klip_uzun_rozet' ? '_rozet' : '';
      if (p.bilinmiyor) k = 'klip_sure_yok' + ek;
      else if (p.webm) k = ek ? k : 'klip_webm';
      else if (p.kirp) k = 'klip_kirp' + ek;
    }
    const s = sozluk(dil), t = Object.prototype.hasOwnProperty.call(s, k) ? s[k] : k;
    return t.replace(/\{(\w+)\}/g, (x, a) => (p && p[a] != null ? String(p[a]) : x));
  }
  /* sureYaz(sn, dil) → "3 dk" / "2 dk 5 sn" / "45 sn" (yukarı yuvarlanmış saniye) */
  function sureYaz(sn, dil) {
    const n = Math.max(0, Math.ceil(Number(sn) - 1e-9) || 0), m = Math.floor(n / 60), s = n % 60;
    if (!m) return metin(dil, 'sn', { s });
    return s ? metin(dil, 'dk_sn', { m, s }) : metin(dil, 'dk', { m });
  }
  const SURE_ALAN = { sinir_klip_sure: ['s', 'm'], sinir_klip_kirp: ['s', 'm'], sinir_klip_webm: ['s', 'm'], ses_aralik_yok: ['s', 'm'], sinir_cikti: ['s', 'm'] };
  /* uyariMetin(kod, p, dil) → kullanıcı metni (süre alanları biçimlenir) */
  function uyariMetin(kod, p, dil) {
    const q = Object.assign({}, p || {});
    (SURE_ALAN[kod] || []).forEach(a => { if (q[a] != null) q[a] = sureYaz(q[a], dil); });
    return metin(dil, kod, q);
  }
  /* video-kodla hata kodları → sözlük anahtarı */
  const KODLA_HATA = { iptal: 'iptal_edildi', arkaplan: 'arkaplan', kodlama: 'genel', denetim: 'denetim_hata', destek: 'destek', kayit: 'kayit_hata' };
  /* hataMetin(e, dil) → hata nesnesinden genel, anlaşılır metin (ham ayrıntı sızmaz) */
  function hataMetin(e, dil) {
    const kod = e && typeof e.kod === 'string' ? e.kod : '';
    if (Object.prototype.hasOwnProperty.call(KODLA_HATA, kod)) return metin(dil, KODLA_HATA[kod]);
    if (kod && Object.prototype.hasOwnProperty.call(sozluk(dil), kod)) return uyariMetin(kod, e.p, dil);
    return metin(dil, 'genel');
  }
  function hata(kod, p) { const e = new Error('editor-disa: ' + kod); e.kod = kod; if (p) e.p = p; return e; }
  const iptalMi = s => !!(s && s.aborted);
  const sayi = v => typeof v === 'number' && isFinite(v);

  /* ---------- saf denetimler ---------- */
  function klipVideoMu(k) { return !!k && k.tur !== 'gorsel'; }
  /* kaynakSure(k, C, aralik) → sınır için klibin süresi: videoda dosya süresi (sure; yoksa bit), görselde ekranda kalma süresi.
     aralik (E6c, aralıklı çözme destekli) → videoda da klip süresi (bit − bas): ses yalnız o aralıktan çözülür. */
  function kaynakSure(k, C, aralik) {
    if (!klipVideoMu(k) || aralik) return C.klipSure(k);
    return sayi(k.sure) && k.sure > 0 ? k.sure : (sayi(k.bit) ? k.bit : 0);
  }
  /* aralikAcik(sec) → sec.aralik verildiyse o, yoksa bu tarayıcının aralikDestek() sonucu (Node'da false) */
  function aralikAcik(sec) { return sec && sec.aralik != null ? !!sec.aralik : aralikDestek(); }
  /* E6c-ek bicimBul(mime, ad) → 'webm' | null: video türü/uzantısı WebM mi (editor.js klibe bicim:'webm' yazar; sunucu bilinmeyen
     klip alanlarını korur, kirp/bol kopyalar). webmMi(k): WebM video klibi — aralıklı ses çözme yalnız MP4/AAC'de çalışır, WebM'de
     ses kaynağın tamamından çözülür: aralik açık olsa da sınır KAYNAK süresine uygulanır (kırpmak yetmez). */
  function bicimBul(mime, ad) {
    return /(^|\/)webm($|;|\s)/i.test(String(mime || '').trim()) || /\.webm$/i.test(String(ad || '').trim()) ? 'webm' : null;
  }
  function webmMi(k) { return klipVideoMu(k) && k.bicim === 'webm'; }
  /* sinirDenetle(json, C, kisa=1080, sec) → null | {kod, p}. Sıra: boş → klip sayısı → klip süresi → çıktı süresi → çözünürlük. Ağ yok.
     sec.aralik (varsayılan aralikDestek()): doğruysa klip süresi > KLIP_SN → sinir_klip_kirp; değilse kaynak süresi → sinir_klip_sure.
     E6c-ek: aralik açık ama klip WebM ise kaynak süresi → sinir_klip_webm (dışa aktarmanın ortasında ses_aralik_yok yerine baştan). */
  function sinirDenetle(json, C, kisa, sec) {
    const kl = json && Array.isArray(json.klipler) ? json.klipler : [];
    if (!kl.length || !(C.toplamSure(kl) > 0)) return { kod: 'bos' };
    if (kl.length > SINIR.KLIP_MAX) return { kod: 'sinir_klip_sayi', p: { n: kl.length, m: SINIR.KLIP_MAX } };
    const aralik = aralikAcik(sec);
    for (let i = 0; i < kl.length; i++) {
      const w = aralik && webmMi(kl[i]), s = kaynakSure(kl[i], C, aralik && !w);
      if (s > SINIR.KLIP_SN) return { kod: w ? 'sinir_klip_webm' : aralik ? 'sinir_klip_kirp' : 'sinir_klip_sure', p: { n: i + 1, s, m: SINIR.KLIP_SN } };
    }
    const t = C.toplamSure(kl);
    if (t > SINIR.CIKTI_SN) return { kod: 'sinir_cikti', p: { s: t, m: SINIR.CIKTI_SN } };
    const k = kisa == null ? SINIR.KISA : Number(kisa), o = C.oranBoyut(json.oran, k);
    if (!(k > 0) || k > SINIR.KISA || Math.min(o.w, o.h) > SINIR.KISA) return { kod: 'sinir_cozunurluk', p: { m: SINIR.KISA } };
    return null;
  }
  /* E6a klipUyari(klip, C | kaynakSaniye, sec) → null | {kod:'klip_uzun', p:{s, m, d[, kirp]}}. Ekleme anında ve çizelgede dışa
     aktarmadan ÖNCE gösterilen saf ön denetim; sinirDenetle ile aynı kural. Aralıklı çözme yoksa (sec.aralik false; varsayılan
     aralikDestek()): kaynak > KLIP_SN, ikinci bağımsız değişken sayıysa kaynak süresi, değilse kaynakSure(klip, C) — E6a aynen.
     Varsa (E6c): klip süresi (C.klipSure; C yoksa bit − bas) > KLIP_SN ve p.kirp = 1 → metin('klip_uzun') "klibi kırp" metnini
     verir. Görselde (ekranda kalma ≤ 60 sn) uyarı yok.
     E6c-ek WebM (k.bicim 'webm'): aralik açıkken kaynak süresi (sayı verildiyse o, yoksa k.sure) > KLIP_SN → p.webm = 1 (metin
     "MP4 ya da kısa sürüm yükle"); E6c-ek-2: aralik kapalıysa sinirDenetle gibi genel kaynak yolu (p.webm yok). Süre geçersizse
     (MediaRecorder WebM: Infinity/0) ve klibin kendisi sınırı aşmıyorsa iki yolda da p.bilinmiyor = 1 → engellemeyen uyarı
     ("süre okunamadı"); klip > KLIP_SN ise s = klip sonu (alt sınır).
     Not: C.klipYap süresiz video klibi kurmadığı için bilinmiyor yolu bugün savunma amaçlıdır (eski/elle kayıtlar için). */
  function klipUyari(klip, C, sec) {
    if (!klip || typeof klip !== 'object' || !klipVideoMu(klip)) return null;
    const aralik = aralikAcik(sec), d = Math.round(SINIR.KLIP_SN / 60);
    if (webmMi(klip)) {
      const ks = C && typeof C.klipSure === 'function' ? C.klipSure(klip) : (sayi(klip.bit) && sayi(klip.bas) ? klip.bit - klip.bas : 0);
      let s = sayi(C) ? C : (sayi(klip.sure) && klip.sure > 0 ? klip.sure : null);
      if (s == null) {
        if (!(ks > SINIR.KLIP_SN) && !(sayi(klip.bit) && klip.bit > SINIR.KLIP_SN)) return { kod: 'klip_uzun', p: { m: SINIR.KLIP_SN, d, bilinmiyor: 1 } };
        s = Math.max(ks, sayi(klip.bit) ? klip.bit : 0);
      }
      if (aralik) return s > SINIR.KLIP_SN ? { kod: 'klip_uzun', p: { s, m: SINIR.KLIP_SN, d, webm: 1 } } : null;
      /* aralik kapalı: tarayıcı her videoyu baştan sona okur; WebM'e özgü metin değil genel kaynak yolu (sinirDenetle ile aynı) */
    }
    if (aralik) {
      const s = C && typeof C.klipSure === 'function' ? C.klipSure(klip)
        : (sayi(klip.bit) && sayi(klip.bas) ? klip.bit - klip.bas : (sayi(C) ? C : 0));
      return s > SINIR.KLIP_SN ? { kod: 'klip_uzun', p: { s, m: SINIR.KLIP_SN, d, kirp: 1 } } : null;
    }
    const s = sayi(C) ? C : (C && typeof C.klipSure === 'function' ? kaynakSure(klip, C) : (sayi(klip.sure) ? klip.sure : 0));
    if (!(s > SINIR.KLIP_SN)) return null;
    return { kod: 'klip_uzun', p: { s, m: SINIR.KLIP_SN, d } };
  }
  /* E6c-ek sureOku(v, ms=SURE_MS) → Promise<number | null>: loadedmetadata sonrası <video> süresi. MediaRecorder WebM'lerinde
     duration çoğu zaman Infinity (ya da 0/NaN; dosyada süre başlığı yok): sona seek (currentTime = 1e101) tarayıcıyı dosyanın
     sonunu okumaya zorlar, gerçek süre durationchange / seeked / timeupdate ile gelir. ms içinde gelmezse null (çağıran "süre
     okunamadı" der). Dinleyiciler her yolda kaldırılır; öğeyi bırakmak çağıranın işi. */
  const SURE_MS = 6000;
  function sureOku(v, ms) {
    const iyi = x => sayi(x) && x > 0;
    if (!v) return Promise.resolve(null);
    if (iyi(v.duration)) return Promise.resolve(v.duration);
    return new Promise(coz => {
      const olaylar = ['durationchange', 'seeked', 'timeupdate'];
      let bitti = false, z = 0;
      function son(x) {
        if (bitti) return;
        bitti = true; clearTimeout(z);
        olaylar.forEach(a => { try { v.removeEventListener(a, bak); } catch (_) { /* yok */ } });
        coz(iyi(x) ? x : null);
      }
      function bak() { if (iyi(v.duration)) son(v.duration); }
      olaylar.forEach(a => v.addEventListener(a, bak));
      z = setTimeout(() => son(v.duration), ms > 0 ? ms : SURE_MS);
      try { v.currentTime = 1e101; } catch (_) { son(null); }
    });
  }
  /* E6c H10 akisKarar(aktif:{el, index}, simdi:{el, index, cur, hedef, seeking}) → 'baslat' | 'seek' | 'sira' | null. Gerçek
     zamanlı kayıtta: başka öğe → baslat (durdur/konumla/oynat); aynı öğe ama klip sırası değişti (aynı kaynaktan ardışık parça) →
     SAPMA'dan bağımsız, kayma > SINIR_ESIK ise seek (1-2 kare kayma kalmaz), öğe zaten hedefteyse (kesintisiz bölme A[0-5] →
     A[5-10]) 'sira' (yalnız sıra güncellenir; gereksiz seek kareyi dondurmaz); aynı klip içinde yalnız seek sürmüyorsa ve
     kayma > SAPMA ise seek. */
  function akisKarar(aktif, simdi) {
    const a = aktif || {}, s = simdi || {}, kayma = Math.abs((Number(s.cur) || 0) - s.hedef);
    if (a.el !== s.el) return 'baslat';
    if (a.index !== s.index) return kayma > SINIR_ESIK ? 'seek' : 'sira';
    if (!s.seeking && kayma > SAPMA) return 'seek';
    return null;
  }
  /* ilkKullanim(klipler, C) → Map(id → ilk klip sırası); sonKullanim → Map(id → son klip sırası) */
  function kullanim(klipler, C, son) {
    const h = new Map();
    for (let i = 0; i < klipler.length; i++) {
      const id = C.varlikId(klipler[i] && klipler[i].kaynak);
      if (id && (son || !h.has(id))) h.set(id, i);
    }
    return h;
  }
  /* varlikDenetle(klipler, C, V, sinyal) → {ok:true, url:Map(id→url)} | {ok:false, kod, p}. Her benzersiz varlık için taze imza
     (V.imzaYenile); ilk hatada durur. 404/403/410 → varlik_yok (n = o varlığı kullanan ilk klip), _s 0 → ag, diğer → genel. */
  async function varlikDenetle(klipler, C, V, sinyal) {
    const kl = Array.isArray(klipler) ? klipler : [];
    for (let i = 0; i < kl.length; i++) if (!C.varlikId(kl[i] && kl[i].kaynak)) return { ok: false, kod: 'varlik_yok', p: { n: i + 1 } };
    const ilk = kullanim(kl, C, false), url = new Map();
    for (const [id, i] of ilk) {
      if (iptalMi(sinyal)) throw hata('iptal');
      try {
        const r = await V.imzaYenile(id);
        if (!r || typeof r.url !== 'string' || !r.url) return { ok: false, kod: 'genel', p: { n: i + 1 } };
        url.set(id, r.url);
      } catch (j) {
        if (iptalMi(sinyal)) throw hata('iptal');
        const s = j && typeof j._s === 'number' ? j._s : -1;
        if (s === 404 || s === 403 || s === 410) return { ok: false, kod: 'varlik_yok', p: { n: i + 1 } };
        return { ok: false, kod: s === 0 ? 'ag' : 'genel', p: { n: i + 1 } };
      }
    }
    return { ok: true, url };
  }
  /* kareEsle(klipler, t, C) → null | {index, id, tur, kaynakT, yerel}: çıktı anı → klip (sıra) + kaynaktaki an (kesim) */
  function kareEsle(klipler, t, C) {
    const z = C.zamanKlip(klipler, t);
    if (!z) return null;
    const k = klipler[z.index];
    return { index: z.index, id: C.varlikId(k.kaynak), tur: klipVideoMu(k) ? 'video' : 'gorsel', kaynakT: z.kaynakT, yerel: z.yerel };
  }

  /* ---------- kodlayıcı yolu ---------- */
  function yolSec(d, o) {
    d = d || {}; o = o || {};
    const ses = o.ses !== false, mr = d.mr || {};
    const mrYol = mr.mp4 ? { yol: 'mediarecorder-mp4', mime: mr.mp4, uyarilar: [] }
      : mr.webm ? { yol: 'mediarecorder-webm', mime: mr.webm, uyarilar: ['webm'] } : null;
    if (d.avc) {
      if (d.aac || !ses) return { yol: 'webcodecs', uyarilar: [] };
      if (mr.mp4) return { yol: 'mediarecorder-mp4', mime: mr.mp4, uyarilar: ['aac_yok'] };
      return { yol: 'webcodecs-sessiz', uyarilar: ['ses_eklenemedi'] };
    }
    return mrYol || { yol: 'yok', uyarilar: [] };
  }
  function ortam(g) {
    g = g || kok || {};
    const HC = g.HTMLCanvasElement;
    return {
      VideoEncoder: g.VideoFrame ? g.VideoEncoder : undefined,
      AudioEncoder: g.AudioData ? g.AudioEncoder : undefined,
      MediaRecorder: g.MediaRecorder,
      canvasAkis: !!(HC && HC.prototype && typeof HC.prototype.captureStream === 'function' && g.MediaStream),
    };
  }
  async function avcBul(VE, K, w, h) {
    for (const codec of K.AVC) {
      try {
        const r = await VE.isConfigSupported({ codec, width: w, height: h, bitrate: K.AZAMI_BIT, framerate: K.FPS, avc: { format: 'avc' } });
        if (r && r.supported) return codec;
      } catch (_) { /* bu profil yok */ }
    }
    return null;
  }
  /* yolBul(env, K, {oran, kisa, ses}, C) → {yol, mime, codec, olcu:{w,h}, uyarilar[]} */
  async function yolBul(env, K, o, C) {
    const d = { avc: null, aac: false, mr: { mp4: null, webm: null }, uyarilar: [] };
    let olcu = C.oranBoyut(o.oran, o.kisa || SINIR.KISA);
    const VE = env.VideoEncoder;
    if (VE && typeof VE.isConfigSupported === 'function') {
      d.avc = await avcBul(VE, K, olcu.w, olcu.h);
      if (!d.avc && Math.min(olcu.w, olcu.h) > 720) {
        const o7 = C.oranBoyut(o.oran, 720), c = await avcBul(VE, K, o7.w, o7.h);
        if (c) { d.avc = c; olcu = o7; d.uyarilar.push('kalite_720'); }
      }
    }
    const AE = env.AudioEncoder;
    if (AE && typeof AE.isConfigSupported === 'function') {
      try { const r = await AE.isConfigSupported(Object.assign({ bitrate: K.SES_BIT }, K.AAC)); d.aac = !!(r && r.supported); } catch (_) { d.aac = false; }
    }
    const MR = env.MediaRecorder;
    if (MR && typeof MR.isTypeSupported === 'function' && env.canvasAkis !== false) {
      const tip = t => { try { return !!MR.isTypeSupported(t); } catch (_) { return false; } };
      const opusMp4 = tip('video/mp4;codecs=opus') || tip('video/mp4;codecs=avc1,opus');
      d.mr.mp4 = K.MR_MP4.find(t => tip(t) && (t !== 'video/mp4' || !opusMp4)) || null;
      d.mr.webm = K.MR_WEBM.find(tip) || null;
    }
    const y = yolSec(d, { ses: o.ses });
    const uyarilar = d.uyarilar.concat(y.uyarilar);
    if (y.yol.indexOf('mediarecorder') === 0) uyarilar.push('gercek_zaman');
    return { yol: y.yol, mime: y.mime || null, codec: d.avc, olcu, uyarilar };
  }

  /* ---------- ses ---------- */
  /* sesYerlestir(out, klipler, id, kaynak, C) → yerleşen örnek sayısı. out: 2 kanallı çıktı AudioBuffer (SR); kaynak: çözülmüş
     AudioBuffer. id'yi kullanan her video klibin [bas, bit) kaynak aralığı, çizelgedeki başlangıcına kopyalanır; tek kanal iki
     kanala gider; klip sınırlarında KENAR örneklik yumuşatma (çıt sesi olmasın). kazancF(klip, i) (E2, isteğe bağlı): klip ses
     düzeyi 0..2 (sessiz = 0 → klip yerleşmez). E6c: kaynak.baslangic (sn, varsayılan 0) → kaynak yalnız o saniyeden başlayan
     aralık tamponudur (aralikCoz). */
  function sesYerlestir(out, klipler, id, kaynak, C, kazancF) {
    if (!out || !kaynak || !(kaynak.length > 0)) return 0;
    const osr = out.sampleRate || SR, ksr = kaynak.sampleRate || osr, oran = ksr / osr;
    const kn = Math.max(1, kaynak.numberOfChannels || 1), cikis = [], giris = [];
    for (let c = 0; c < Math.min(2, out.numberOfChannels || 2); c++) cikis.push(out.getChannelData(c));
    for (let c = 0; c < kn; c++) giris.push(kaynak.getChannelData(c));
    let toplam = 0;
    for (let i = 0; i < klipler.length; i++) {
      const k = klipler[i];
      if (!klipVideoMu(k) || C.varlikId(k.kaynak) !== id) continue;
      const kz = typeof kazancF === 'function' ? kazancF(k, i) : 1;
      if (!(kz > 0)) continue;
      const bas = Math.round(C.klipBaslangic(klipler, i) * osr), n = Math.round((C.klipBaslangic(klipler, i) + C.klipSure(k)) * osr) - bas;
      const ko = Math.round((k.bas - (kaynak.baslangic || 0)) * ksr);
      for (let c = 0; c < cikis.length; c++) {
        const hedef = cikis[c], kaynakK = giris[Math.min(c, kn - 1)];
        for (let j = 0; j < n; j++) {
          const oi = bas + j, ki = ko + Math.floor(j * oran);
          if (oi >= hedef.length) break;
          if (ki < 0 || ki >= kaynakK.length) continue;
          const g = Math.min(1, j / KENAR, (n - 1 - j) / KENAR);
          hedef[oi] = kaynakK[ki] * (g > 0 ? g : 0) * kz;
        }
      }
      toplam += n;
    }
    return toplam;
  }
  function bufferYap(g, uzunluk) {
    const AB = g.AudioBuffer;
    if (typeof AB === 'function') {
      try { return new AB({ length: uzunluk, numberOfChannels: 2, sampleRate: SR }); } catch (_) { /* eski tarayıcı */ }
    }
    const OAC = g.OfflineAudioContext || g.webkitOfflineAudioContext;
    return new OAC(2, 1, SR).createBuffer(2, uzunluk, SR);
  }
  function coz(g, ab) {
    const OAC = g.OfflineAudioContext || g.webkitOfflineAudioContext;
    if (typeof OAC !== 'function') return Promise.resolve(null);
    const ctx = new OAC(2, 1, SR);
    return new Promise(ok => {
      let bitti = false;
      const son = b => { if (!bitti) { bitti = true; ok(b || null); } };
      try {
        const p = ctx.decodeAudioData(ab, son, () => son(null));
        if (p && typeof p.then === 'function') p.then(son, () => son(null));
      } catch (_) { son(null); }
    });
  }
  /* sesHazirla({klipler, url:Map, C, g, getir, sinyal, ilerleme, kazanc, aralik, Mux, yedek(id)}) → AudioBuffer | null (hiçbir klipte
     ses yoksa). Kaynaklar sırayla indirilir/çözülür (bellek: aynı anda tek kaynak). İndirme hatası → klip_hata; çözülemeyen (sessiz)
     dosya → sessiz. E6c aralik: önce aralikSes (yalnız [bas, bit]; aralik_yok dışı hatada — ağ, 5xx, çözücü — bir kez yeniden
     denenir, sesYerlestir yazar/toplamaz); başarısızsa o kaynak için eski yol — ama kaynak > KLIP_SN ise tüm dosya çözülmez
     (bellek), ses_aralik_yok ile durulur (ön denetim klip süresine baktığı için "başlamadı" değil, yeniden dene / kısa sürüm). */
  async function sesHazirla(o) {
    const kl = o.klipler, C = o.C, g = o.g;
    const ilk = kullanim(kl, C, false), videoIdler = [];
    ilk.forEach((i, id) => { if (kl.some(k => klipVideoMu(k) && C.varlikId(k.kaynak) === id)) videoIdler.push(id); });
    if (!videoIdler.length) return null;
    const out = bufferYap(g, Math.max(1, Math.ceil(C.toplamSure(kl) * SR)));
    let yer = 0;
    for (let x = 0; x < videoIdler.length; x++) {
      const id = videoIdler[x];
      if (iptalMi(o.sinyal)) throw hata('iptal');
      const n = { n: ilk.get(id) + 1 };
      if (o.aralik) {
        let basarili = false;
        /* E6c-ek: WebM kaynakta aralıklı çözme yapısal olarak olmaz (moov yok) → Range isteği atılmadan eski yola */
        const webm = kl.some(k => webmMi(k) && C.varlikId(k.kaynak) === id);
        for (let deneme = 0; deneme < 2 && !basarili && !webm; deneme++) {
          try {
            yer += await aralikSes({ getir: o.getir, url: o.url.get(id), klipler: kl, id, C, g, sinyal: o.sinyal, Mux: o.Mux || (g && g.AivideoMux), out, kazanc: o.kazanc });
            basarili = true;
          } catch (e) {
            if (iptalMi(o.sinyal) || (e && e.kod === 'iptal')) throw hata('iptal');
            if (e && e.kod === 'aralik_yok') break;     // yapısal (Range/MP4/AAC yok): yeniden deneme anlamsız
          }
        }
        if (basarili) {
          if (o.ilerleme) o.ilerleme((x + 1) / videoIdler.length);
          continue;
        }
        for (let i = 0; i < kl.length; i++) {
          const k = kl[i];
          if (!klipVideoMu(k) || C.varlikId(k.kaynak) !== id) continue;
          const s = kaynakSure(k, C, false);
          if (s > SINIR.KLIP_SN) throw hata('ses_aralik_yok', { n: i + 1, s, m: SINIR.KLIP_SN });
        }
        if (typeof o.yedek === 'function') o.yedek(id);
      }
      let ab;
      try {
        const r = await o.getir(o.url.get(id), { signal: o.sinyal, credentials: 'omit' });
        if (!r || !r.ok) throw hata('klip_hata', n);
        ab = await r.arrayBuffer();
      } catch (e) {
        if (iptalMi(o.sinyal)) throw hata('iptal');
        throw e && e.kod === 'klip_hata' ? e : hata('klip_hata', n);
      }
      if (iptalMi(o.sinyal)) throw hata('iptal');
      const buf = await coz(g, ab);
      ab = null;
      if (buf) yer += sesYerlestir(out, kl, id, buf, C, o.kazanc);
      if (o.ilerleme) o.ilerleme((x + 1) / videoIdler.length);
    }
    return yer > 0 ? out : null;
  }

  /* ---------- E6c: aralıklı ses çözme (H4) ---------- */
  /* Uzun kaynaktan kısa klipte bellek korunur: kaynağın tamamı decodeAudioData ile çözülmez. moov Range ile okunur, ses izinin
     örnek tabloları AivideoMux.incele (mevcut demux) ile çıkarılır, yalnız kullanılan [bas, bit] aralıklarının AAC örnekleri Range
     ile indirilip WebCodecs AudioDecoder ile çözülür. Tampon en çok 2 kanal ve aralık süresi kadardır (aralık ≤ KLIP_SN). */
  const ARALIK = Object.freeze({ BAS_BAYT: 65536, MOOV_AZAMI: 32 * 1048576, BOSLUK_BAYT: 524288, PARCA_AZAMI: 8 * 1048576,
    ESZAMAN: 4, ON_YUK: 0.1, ARD_YUK: 0.05, BIRLESTIR_SN: 2, KUYRUK: 64, KUTU_ADIM: 64 });
  let aacDurum = null;          // AudioDecoder AAC yoklaması: null (yoklanmadı/sürüyor) | true | false
  /* aralikTemel(g) → AudioDecoder + EncodedAudioChunk + fetch + AivideoMux.incele var mı (eşzamanlı özellik denetimi) */
  function aralikTemel(g) {
    const X = g && g.AivideoMux;
    return !!(g && typeof g.AudioDecoder === 'function' && typeof g.EncodedAudioChunk === 'function' && typeof g.fetch === 'function'
      && X && typeof X.incele === 'function');
  }
  /* aralikDestek(g=window) → aralıklı çözme bu tarayıcıda kullanılabilir mi. AAC yoklaması olumsuz sonuçlandıysa false;
     yoklama sürerken iyimser (temel varsa true). Node'da (kok yok) false. */
  function aralikDestek(g) {
    const x = g || kok;
    if (!aralikTemel(x)) return false;
    return !(x === kok && aacDurum === false);
  }
  /* aralikYokla(g=window) → Promise<bool>: AudioDecoder.isConfigSupported(AAC-LC 48 kHz stereo); window için aacDurum'a yazar */
  function aralikYokla(g) {
    const x = g || kok;
    if (!aralikTemel(x)) return Promise.resolve(false);
    const AD = x.AudioDecoder;
    if (typeof AD.isConfigSupported !== 'function') return Promise.resolve(true);
    let p;
    try { p = AD.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2 }); } catch (_) { p = null; }
    return Promise.resolve(p).then(r => !!(r && r.supported), () => false).then(v => { if (x === kok) aacDurum = v; return v; });
  }
  function govdeIptal(r) {
    try { const c = r && r.body && typeof r.body.cancel === 'function' ? r.body.cancel() : null; if (c && typeof c.catch === 'function') c.catch(() => {}); } catch (_) { /* yok */ }
  }
  /* aralikAl(getir, url, a, b, sinyal) → {veri: Uint8Array, toplam}. Yalnız 206 + content-range başlangıcı a ise kabul; değilse
     gövde iptal edilir: 5xx ya da yarıda kesilen gövde → aralik_ag (geçici, sesHazirla bir kez yeniden dener), diğer (Range
     yok/200, CORS başlığı görünmüyor) → aralik_yok (çağıran eski yola döner). */
  async function aralikAl(getir, url, a, b, sinyal) {
    const r = await getir(url, { headers: { Range: 'bytes=' + a + '-' + b }, signal: sinyal, credentials: 'omit' });
    const cr = r && r.headers && typeof r.headers.get === 'function' ? r.headers.get('content-range') : null;
    const m = cr && /^bytes (\d+)-(\d+)\/(\d+|\*)$/.exec(String(cr).trim());
    if (r && r.status >= 500) { govdeIptal(r); throw hata('aralik_ag'); }
    if (!r || r.status !== 206 || !m || Number(m[1]) !== a) { govdeIptal(r); throw hata('aralik_yok'); }
    const veri = new Uint8Array(await r.arrayBuffer());
    if (veri.length !== Number(m[2]) - a + 1) throw hata('aralik_ag');     // gövde yarıda kesildi: geçici
    return { veri, toplam: m[3] === '*' ? null : Number(m[3]) };
  }
  const u32 = (b, k) => ((b[k] << 24) >>> 0) + (b[k + 1] << 16) + (b[k + 2] << 8) + b[k + 3];
  const u16 = (b, k) => (b[k] << 8) + b[k + 1];
  const dort = (b, k) => String.fromCharCode(b[k], b[k + 1], b[k + 2], b[k + 3]);
  /* kutuTara(b, bas, son) → [{tip, ofset, boyut, govde}] | null (bozuksa null; hata atmaz) — tek düzey */
  function kutuTara(b, bas, son) {
    const l = [];
    let k = bas;
    while (k + 8 <= son) {
      let boy = u32(b, k), g = 8;
      if (boy === 1) { if (k + 16 > son) return null; boy = u32(b, k + 8) * 4294967296 + u32(b, k + 12); g = 16; }
      else if (boy === 0) boy = son - k;
      if (boy < g || k + boy > son) return null;
      l.push({ tip: dort(b, k + 4), ofset: k, boyut: boy, govde: k + g });
      k += boy;
    }
    return l;
  }
  function cocuk(b, d, tip) {
    if (!d) return null;
    const l = kutuTara(b, d.govde, d.ofset + d.boyut);
    return l ? l.find(x => x.tip === tip) || null : null;
  }
  /* moovBul(getir, url, sinyal) → Uint8Array (moov kutusunun tamamı). Üst düzey kutular Range ile atlanır (moov sonda da olabilir);
     MP4 değilse (webm vb.), moov yoksa ya da MOOV_AZAMI'dan büyükse aralik_yok. */
  async function moovBul(getir, url, sinyal) {
    const bas = await aralikAl(getir, url, 0, ARALIK.BAS_BAYT - 1, sinyal), toplam = bas.toplam;
    if (!(toplam > 0)) throw hata('aralik_yok');
    let k = 0;
    for (let adim = 0; adim < ARALIK.KUTU_ADIM && k + 8 <= toplam; adim++) {
      const h = k + 16 <= bas.veri.length ? bas.veri.subarray(k, k + 16)
        : (await aralikAl(getir, url, k, Math.min(toplam, k + 16) - 1, sinyal)).veri;
      if (h.length < 8) break;
      let boy = u32(h, 0);
      const tip = dort(h, 4);
      if (boy === 1) { if (h.length < 16) throw hata('aralik_yok'); boy = u32(h, 8) * 4294967296 + u32(h, 12); }
      else if (boy === 0) boy = toplam - k;
      if (boy < 8 || k + boy > toplam) throw hata('aralik_yok');
      if (tip === 'moov') {
        if (boy > ARALIK.MOOV_AZAMI) throw hata('aralik_yok');
        if (k + boy <= bas.veri.length) return bas.veri.slice(k, k + boy);
        return (await aralikAl(getir, url, k, k + boy - 1, sinyal)).veri;
      }
      k += boy;
    }
    throw hata('aralik_yok');
  }
  /* MPEG-4 tanımlayıcı: etiket + 7 bitlik uzunluk dizisi */
  function tanim(b, k) {
    const etiket = b[k++];
    let n = 0, i = 0;
    do { n = (n << 7) | (b[k] & 0x7f); i++; } while (b[k++] & 0x80 && i < 4);
    return { etiket, govde: k, son: k + n };
  }
  /* ascAl(es) → AudioSpecificConfig baytları | null. es: esds gövdesi (sürüm/bayrak sonrası). ES(3) → DecoderConfig(4, MPEG-4 ses
     0x40) → DecoderSpecificInfo(5). */
  function ascAl(es) {
    try {
      const e = tanim(es, 0);
      if (e.etiket !== 3) return null;
      const bayrak = es[e.govde + 2];
      let k = e.govde + 3 + (bayrak & 0x80 ? 2 : 0);
      if (bayrak & 0x40) k += 1 + es[k];
      if (bayrak & 0x20) k += 2;
      const d = tanim(es, k);
      if (d.etiket !== 4 || es[d.govde] !== 0x40) return null;
      const s = tanim(es, d.govde + 13);
      if (s.etiket !== 5 || s.son <= s.govde || s.son > es.length) return null;
      return es.slice(s.govde, s.son);
    } catch (_) { return null; }
  }
  const AAC_HIZ = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  /* ascBilgi(asc) → {nesne, sr, kanal} | null (nesne 31 kaçışı, hız indeksi 15 = açık 24 bit) */
  function ascBilgi(asc) {
    if (!asc || asc.length < 2) return null;
    let bit = 0;
    const oku = n => { let v = 0; for (let i = 0; i < n; i++, bit++) v = (v * 2) + (((asc[bit >> 3] || 0) >> (7 - (bit & 7))) & 1); return v; };
    let nesne = oku(5);
    if (nesne === 31) nesne = 32 + oku(6);
    const hi = oku(4), sr = hi === 15 ? oku(24) : (AAC_HIZ[hi] || 0);
    return { nesne, sr, kanal: oku(4) };
  }
  function kutuYap(tip, parcalar) {
    let n = 8;
    parcalar.forEach(p => { n += p.length; });
    const b = new Uint8Array(n);
    b[0] = n >>> 24; b[1] = (n >>> 16) & 255; b[2] = (n >>> 8) & 255; b[3] = n & 255;
    for (let i = 0; i < 4; i++) b[4 + i] = tip.charCodeAt(i);
    let k = 8;
    parcalar.forEach(p => { b.set(p, k); k += p.length; });
    return b;
  }
  /* sesIzi(moov, Mux) → null (ses izi yok: sessiz) | {olcek, stts, ornekSayisi, ofs, boy, codec, asc, sr, kanal, kayma, gecikme}.
     İlk 'soun' izi; örnek girişi mp4a + esds olmalı (AAC). Demux: mvhd + yalnız ses izinin gerekli kutuları (stsd sade mp4a v0 +
     özgün esds) AivideoMux.incele'ye verilir; QuickTime v1/v2 girişleri ve öteki izler böylece okuyucuyu bozmaz. elst: ilk
     medyaZaman ≥ 0 → kayma (ön dolgu), öncesindeki boş düzenlemeler → gecikme (sn). Desteklenmeyen yapı → aralik_yok. */
  function sesIzi(moov, Mux) {
    const b = moov, ust = kutuTara(b, 0, b.length), mk = ust && ust.find(x => x.tip === 'moov');
    if (!mk || !Mux || typeof Mux.incele !== 'function') throw hata('aralik_yok');
    const ic = kutuTara(b, mk.govde, mk.ofset + mk.boyut);
    if (!ic) throw hata('aralik_yok');
    let trak = null, mdia = null, stbl = null;
    for (const t of ic) {
      if (t.tip !== 'trak') continue;
      const md = cocuk(b, t, 'mdia'), hd = cocuk(b, md, 'hdlr');
      if (!hd || hd.govde + 12 > b.length || dort(b, hd.govde + 8) !== 'soun') continue;
      trak = t; mdia = md; stbl = cocuk(b, cocuk(b, md, 'minf'), 'stbl');
      break;
    }
    if (!trak) return null;
    const ham = d => b.subarray(d.ofset, d.ofset + d.boyut);
    const stsd = cocuk(b, stbl, 'stsd'), mvhd = ic.find(x => x.tip === 'mvhd'), mdhd = cocuk(b, mdia, 'mdhd'), hdlr = cocuk(b, mdia, 'hdlr');
    const stts = cocuk(b, stbl, 'stts'), stsc = cocuk(b, stbl, 'stsc'), stsz = cocuk(b, stbl, 'stsz'), co = cocuk(b, stbl, 'stco') || cocuk(b, stbl, 'co64');
    if (!stsd || !mvhd || !mdhd || !stts || !stsc || !stsz || !co) throw hata('aralik_yok');
    const e = stsd.govde + 8, eb = e + 8 <= stsd.ofset + stsd.boyut ? u32(b, e) : 0;
    if (eb < 36 || e + eb > stsd.ofset + stsd.boyut || dort(b, e + 4) !== 'mp4a') throw hata('aralik_yok');
    let es = -1;
    for (let i = e + 36; i + 4 <= e + eb; i++) if (b[i] === 0x65 && dort(b, i) === 'esds') { es = i - 4; break; }
    const esBoy = es >= 0 ? u32(b, es) : 0;
    if (es < 0 || esBoy < 12 || es + esBoy > e + eb) throw hata('aralik_yok');
    const asc = ascAl(b.subarray(es + 12, es + esBoy)), bilgi = ascBilgi(asc);
    if (!bilgi) throw hata('aralik_yok');
    const sr = bilgi.sr || (u32(b, e + 32) >>> 16), kanal = bilgi.kanal || u16(b, e + 24);
    if (!(sr > 0 && kanal > 0)) throw hata('aralik_yok');
    const g28 = new Uint8Array(28);
    g28[7] = 1; g28[16] = kanal >> 8; g28[17] = kanal & 255; g28[19] = 16;
    if (sr <= 65535) { g28[24] = sr >> 8; g28[25] = sr & 255; }
    const mp4a = kutuYap('mp4a', [g28, ham({ ofset: es, boyut: esBoy })]);
    const yeniStsd = kutuYap('stsd', [new Uint8Array([0, 0, 0, 0, 0, 0, 0, 1]), mp4a]);
    const edts = cocuk(b, trak, 'edts');
    const yeniTrak = kutuYap('trak', (edts ? [ham(edts)] : []).concat([kutuYap('mdia', [ham(mdhd), ham(hdlr),
      kutuYap('minf', [kutuYap('stbl', [yeniStsd, ham(stts), ham(stsc), ham(stsz), ham(co)])])])]));
    let r;
    try { r = Mux.incele(kutuYap('moov', [ham(mvhd), yeniTrak]), { ayrinti: true }); } catch (_) { throw hata('aralik_yok'); }
    const iz = r && r.izler && r.izler[0];
    if (!iz || !(iz.olcek > 0) || !(iz.ornekSayisi > 0) || !iz.ornekOfsetleri || iz.ornekOfsetleri.length !== iz.ornekSayisi || !iz.stts)
      throw hata('aralik_yok');
    let kayma = 0, gecikme = 0;
    const film = r.filmOlcek > 0 ? r.filmOlcek : 1000;
    for (const x of iz.elst || []) {
      if (x.medyaZaman === -1) { gecikme += x.sure / film; continue; }
      kayma = Math.max(0, x.medyaZaman);
      break;
    }
    return { olcek: iz.olcek, stts: iz.stts, ornekSayisi: iz.ornekSayisi, ofs: iz.ornekOfsetleri, boy: iz.ornekBoyutlari,
      codec: 'mp4a.40.' + bilgi.nesne, asc, sr, kanal, kayma, gecikme };
  }
  /* sesAraliklari(klipler, id, C, kazancF, birlestir=BIRLESTIR_SN) → [{bas, bit, klipler:[i]}] kaynak saniyesinde, sıralı.
     Sessiz (kazanç 0) klip alınmaz; aradaki boşluk ≤ birlestir sn olan aralıklar, birleşik süre ≤ KLIP_SN kaldıkça birleşir. */
  function sesAraliklari(klipler, id, C, kazancF, birlestir) {
    const esik = birlestir == null ? ARALIK.BIRLESTIR_SN : birlestir, ara = [];
    for (let i = 0; i < klipler.length; i++) {
      const k = klipler[i];
      if (!klipVideoMu(k) || C.varlikId(k.kaynak) !== id) continue;
      if (typeof kazancF === 'function' && !(kazancF(k, i) > 0)) continue;
      const bas = Math.max(0, sayi(k.bas) ? k.bas : 0), bit = bas + C.klipSure(k);
      if (bit > bas) ara.push({ bas, bit, klipler: [i] });
    }
    ara.sort((a, b) => a.bas - b.bas || a.bit - b.bit);
    const son = [];
    for (const a of ara) {
      const s = son[son.length - 1];
      if (s && a.bas - s.bit <= esik && Math.max(s.bit, a.bit) - s.bas <= SINIR.KLIP_SN) {
        s.bit = Math.max(s.bit, a.bit); s.klipler.push(a.klipler[0]);
      } else son.push(a);
    }
    return son;
  }
  /* ornekSec(iz, bas, bit, onYuk=ON_YUK, ardYuk=ARD_YUK) → null | {ilk, son, zaman[], sure[]}: sunum zamanı
     t = (dts − kayma) / olcek + gecikme olan örneklerden [bas − onYuk, bit + ardYuk] ile kesişenler (ön yük: AAC örtüşmesi ısınsın) */
  function ornekSec(iz, bas, bit, onYuk, ardYuk) {
    const a = bas - (onYuk == null ? ARALIK.ON_YUK : onYuk), z = bit + (ardYuk == null ? ARALIK.ARD_YUK : ardYuk);
    const zaman = [], sure = [];
    let ilk = -1, son = -1, dts = 0, s = 0;
    dis: for (const [n, d] of iz.stts || []) {
      for (let j = 0; j < n && s < iz.ornekSayisi; j++, s++, dts += d) {
        const t0 = (dts - (iz.kayma || 0)) / iz.olcek + (iz.gecikme || 0), sn = d / iz.olcek;
        if (t0 + sn <= a) continue;
        if (t0 >= z) break dis;
        if (ilk < 0) ilk = s;
        son = s; zaman.push(t0); sure.push(sn);
      }
    }
    return ilk < 0 ? null : { ilk, son, zaman, sure };
  }
  /* bayParcalari(ofs, boy, ilk, son, bosluk=BOSLUK_BAYT, azami=PARCA_AZAMI) → [{bas, son (hariç), ornekIlk, ornekSon}]: ileri giden,
     arası ≤ bosluk bayt örnekler tek Range isteğinde birleşir (istek sayısı az), parça ≤ azami bayt. */
  function bayParcalari(ofs, boy, ilk, son, bosluk, azami) {
    const bo = bosluk == null ? ARALIK.BOSLUK_BAYT : bosluk, az = azami || ARALIK.PARCA_AZAMI, p = [];
    let c = null;
    for (let i = ilk; i <= son; i++) {
      const a = ofs[i], z = a + boy[i];
      if (c && a >= c.son && a - c.son <= bo && z - c.bas <= az) { c.son = z; c.ornekSon = i; }
      else { c = { bas: a, son: z, ornekIlk: i, ornekSon: i }; p.push(c); }
    }
    return p;
  }
  /* sesTampon(sr, kanal, uzunluk, baslangic) → AudioBuffer benzeri (sesYerlestir için); baslangic: kaynak saniyesi */
  function sesTampon(sr, kn, uzunluk, baslangic) {
    const kanallar = [];
    for (let c = 0; c < Math.max(1, Math.min(2, kn || 1)); c++) kanallar.push(new Float32Array(uzunluk));
    return { sampleRate: sr, numberOfChannels: kanallar.length, length: uzunluk, kanallar, baslangic: baslangic || 0, getChannelData: c => kanallar[c] };
  }
  const bekle = ms => new Promise(ok => setTimeout(ok, ms));
  /* aralikCoz({getir, url, iz, bas, bit, g, sinyal}) → sesTampon (baslangic = bas, en çok 2 kanal) | null (aralıkta örnek yok).
     Örnekler ESZAMAN'lı Range gruplarıyla indirilir ve hemen çözücüye verilir (ham bayt tutulmaz); kuyruk > KUYRUK ise beklenir.
     İç AbortController: bir istek ya da çözücü hata verince (ve her çıkışta) uçuştaki öbür Range istekleri iptal edilir;
     kullanıcı iptali (o.sinyal) ona bağlanır. */
  async function aralikCoz(o) {
    const g = o.g, iz = o.iz, sec = ornekSec(iz, o.bas, o.bit);
    if (!sec) return null;
    const AD = g.AudioDecoder, EAC = g.EncodedAudioChunk;
    const cfg = { codec: iz.codec, sampleRate: iz.sr, numberOfChannels: iz.kanal, description: iz.asc };
    if (typeof AD.isConfigSupported === 'function') {
      let r = null;
      try { r = await AD.isConfigSupported(cfg); } catch (_) { r = null; }
      if (!r || !r.supported) throw hata('aralik_yok');
    }
    let tampon = null, hataX = null;
    const yerlestir = ad => {
      try {
        const sr = ad.sampleRate || iz.sr;
        if (!tampon) tampon = sesTampon(sr, ad.numberOfChannels, Math.max(1, Math.ceil((o.bit - o.bas) * sr)), o.bas);
        const n = ad.numberOfFrames, b0 = Math.round((ad.timestamp / 1e6 - o.bas) * tampon.sampleRate);
        const i0 = Math.max(0, -b0), i1 = Math.min(n, tampon.length - b0);
        if (i1 > i0) {
          const gecici = new Float32Array(n);
          for (let c = 0; c < tampon.numberOfChannels; c++) {
            ad.copyTo(gecici, { planeIndex: Math.min(c, (ad.numberOfChannels || 1) - 1), format: 'f32-planar' });
            tampon.kanallar[c].set(gecici.subarray(i0, i1), b0 + i0);
          }
        }
      } catch (e) { if (!hataX) hataX = e; } finally { try { ad.close(); } catch (_) { /* yok */ } }
    };
    const dec = new AD({ output: yerlestir, error: e => { if (!hataX) hataX = e || hata('aralik_yok'); } });
    const dis = o.sinyal, ic = typeof AbortController === 'function' && (!dis || typeof dis.addEventListener === 'function') ? new AbortController() : null;
    const disIptal = () => { if (ic) ic.abort(); };
    if (ic && dis) { if (dis.aborted) ic.abort(); else dis.addEventListener('abort', disIptal); }
    const sig = ic ? ic.signal : dis;
    try {
      dec.configure(cfg);
      const parcalar = bayParcalari(iz.ofs, iz.boy, sec.ilk, sec.son);
      for (let x = 0; x < parcalar.length; x += ARALIK.ESZAMAN) {
        if (iptalMi(o.sinyal)) throw hata('iptal');
        const grup = parcalar.slice(x, x + ARALIK.ESZAMAN);
        const veriler = await Promise.all(grup.map(p => aralikAl(o.getir, o.url, p.bas, p.son - 1, sig)));
        for (let y = 0; y < grup.length; y++) {
          const p = grup[y], v = veriler[y].veri;
          if (v.length < p.son - p.bas) throw hata('aralik_ag');
          for (let i = p.ornekIlk; i <= p.ornekSon; i++) {
            if (hataX) throw hataX;
            const s = i - sec.ilk, a = iz.ofs[i] - p.bas;
            dec.decode(new EAC({ type: 'key', timestamp: Math.round(sec.zaman[s] * 1e6), duration: Math.round(sec.sure[s] * 1e6), data: v.subarray(a, a + iz.boy[i]) }));
          }
          veriler[y] = null;
        }
        while (!hataX && dec.decodeQueueSize > ARALIK.KUYRUK) await bekle(4);
      }
      if (hataX) throw hataX;
      await dec.flush();
      if (hataX) throw hataX;
    } finally {
      if (ic) { if (dis) dis.removeEventListener('abort', disIptal); ic.abort(); }
      try { if (dec.state !== 'closed') dec.close(); } catch (_) { /* kapalı */ }
    }
    return tampon;
  }
  /* aralikSes({getir, url, klipler, id, C, g, sinyal, Mux, out, kazanc}) → yerleşen örnek sayısı (0: ses izi yok/aralıkta örnek yok).
     Aralıklar sırayla (bellek: aynı anda tek aralık tamponu) çözülür ve yalnız o aralığın klipleri yerleştirilir. Hata atarsa
     çağıran (sesHazirla) eski yola döner. */
  async function aralikSes(o) {
    const moov = await moovBul(o.getir, o.url, o.sinyal);
    const iz = sesIzi(moov, o.Mux || (o.g && o.g.AivideoMux));
    if (!iz) return 0;
    let yer = 0;
    const araliklar = sesAraliklari(o.klipler, o.id, o.C, o.kazanc);
    for (const r of araliklar) {
      if (iptalMi(o.sinyal)) throw hata('iptal');
      const tampon = await aralikCoz({ getir: o.getir, url: o.url, iz, bas: r.bas, bit: r.bit, g: o.g, sinyal: o.sinyal });
      if (tampon) yer += sesYerlestir(o.out, o.klipler, o.id, tampon, o.C, (k, i) => (r.klipler.indexOf(i) >= 0 ? (o.kazanc ? o.kazanc(k, i) : 1) : 0));
    }
    return yer;
  }

  /* ---------- kaynak havuzu (video/görsel öğeleri) ---------- */
  function olayBekle(el, olay, ms, basla) {
    return new Promise((ok, red) => {
      let z = 0;
      const bit = b => { clearTimeout(z); el.removeEventListener(olay, iy); el.removeEventListener('error', kt); if (b) ok(); else red(hata('klip_hata')); };
      const iy = () => bit(true), kt = () => bit(false);
      el.addEventListener(olay, iy); el.addEventListener('error', kt);
      z = setTimeout(() => bit(false), ms);
      try { basla(); } catch (_) { bit(false); }
    });
  }
  function seek(el, t, ms) {
    const sure = sayi(el.duration) && el.duration > 0 ? el.duration : Infinity;
    const hedef = Math.max(0, Math.min(t, sure - 0.001));
    if (Math.abs((el.currentTime || 0) - hedef) < 1e-4 && el.readyState >= 2 && !el.seeking) return Promise.resolve();
    return olayBekle(el, 'seeked', ms, () => { el.currentTime = hedef; });
  }
  /* havuz({belge, V, url, C, klipler, ms}) → {al(index)→Promise<el>, hazir(id)→el|null, hataBul(id)→klip_hata|null, birakOnce(index), hepsi()}.
     Bir id'nin yükleme turu (ilk URL + bir taze imza) başarısızsa al() aynı hatayla hemen reddeder; yeniden yükleme/imza yok. */
  function havuz(o) {
    const C = o.C, kl = o.klipler, belge = o.belge, harita = new Map(), son = kullanim(kl, C, true), ilk = kullanim(kl, C, false);
    const yuklemeMs = o.yukleMs || YUKLE_MS;
    function bosalt(el) {
      try { if (typeof el.pause === 'function') el.pause(); } catch (_) { /* yok */ }
      try { el.removeAttribute('src'); } catch (_) { /* yok */ }
      try { if (typeof el.load === 'function') el.load(); } catch (_) { /* yok */ }
    }
    const kalici = new Map();     // id → klip_hata: yüklenemeyen varlık yeniden denenmez (imza isteği seli olmasın)
    async function yukle(id, video) {
      const n = { n: ilk.get(id) + 1 };
      for (let deneme = 0; deneme < 2; deneme++) {
        let url = deneme === 0 && o.url && o.url.get(id);
        try {
          if (!url) url = (await (deneme ? o.V.imzaYenile(id) : o.V.imza(id))).url;
        } catch (_) { throw hata('klip_hata', n); }
        const el = belge.createElement(video ? 'video' : 'img');
        el.crossOrigin = 'anonymous';
        if (video) { el.muted = true; el.playsInline = true; el.setAttribute('playsinline', ''); el.preload = 'auto'; }
        else el.decoding = 'async';
        const kayit = { el, video };
        harita.set(id, kayit);
        try {
          await olayBekle(el, video ? 'loadeddata' : 'load', yuklemeMs, () => { el.src = url; });
          return el;
        } catch (_) {
          bosalt(el); harita.delete(id);
          if (o.url) o.url.delete(id);
        }
      }
      throw hata('klip_hata', n);
    }
    function yukleKalici(id, video) {
      return yukle(id, video).catch(e => { const x = e && e.kod ? e : hata('klip_hata', { n: ilk.get(id) + 1 }); kalici.set(id, x); throw x; });
    }
    const bekleyen = new Map();
    function al(index) {
      const k = kl[index], id = C.varlikId(k.kaynak);
      if (kalici.has(id)) return Promise.reject(kalici.get(id));
      const h = harita.get(id);
      if (h && !bekleyen.has(id)) return Promise.resolve(h.el);
      if (!bekleyen.has(id)) {
        const p = yukleKalici(id, klipVideoMu(k)).finally(() => bekleyen.delete(id));
        bekleyen.set(id, p);
      }
      return bekleyen.get(id);
    }
    function hazir(id) { const h = harita.get(id); return h && !bekleyen.has(id) ? h.el : null; }
    /* hataBul(id) → yükleme turu başarısız olduysa klip_hata nesnesi, yoksa null */
    function hataBul(id) { return kalici.get(id) || null; }
    /* birakOnce(index): son kullanımı index'ten önce kalan öğeler bırakılır */
    function birakOnce(index) {
      harita.forEach((h, id) => { if ((son.get(id) || 0) < index && !bekleyen.has(id)) { bosalt(h.el); harita.delete(id); } });
    }
    function hepsi() { harita.forEach(h => bosalt(h.el)); harita.clear(); }
    return { al, hazir, hataBul, birakOnce, hepsi, boyut: () => harita.size };
  }
  function ciz(ctx, el, w, h, kip, C) {
    const kw = el.videoWidth || el.naturalWidth || el.width || 0, kh = el.videoHeight || el.naturalHeight || el.height || 0;
    if (!(kw > 0 && kh > 0)) return false;
    const y = C.yerlesim(kw, kh, w, h, kip);
    ctx.drawImage(el, y.x, y.y, y.w, y.h);
    return true;
  }
  function siyah(ctx, w, h) { ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h); }

  /* guvenliAd(ad, uzanti) → indirme adı: Türkçe harfler sadeleşir, [a-z0-9-], en çok 60 karakter; boşsa editor-video */
  const TR_HARF = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  function guvenliAd(ad, uzanti) {
    let s = String(ad == null ? '' : ad).replace(/İ/g, 'i').replace(/I/g, 'i').toLocaleLowerCase('en-US');
    s = s.replace(/[çğıöşüâîû]/g, x => TR_HARF[x]).normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '');
    const u = String(uzanti || 'mp4').replace(/[^a-z0-9]/gi, '').slice(0, 5).toLocaleLowerCase('en-US');
    return (s || 'editor-video') + (u ? '.' + u : '');
  }
  /* indir(blob, ad, belge, URLs, bekleMs=1500) → Promise (objectURL geri alınınca çözülür) */
  function indir(blob, ad, belge, URLs, bekleMs) {
    const u = URLs.createObjectURL(blob), a = belge.createElement('a');
    a.href = u; a.download = ad; a.rel = 'noopener';
    belge.body.appendChild(a);
    try { a.click(); } finally { if (a.parentNode) a.parentNode.removeChild(a); }
    return new Promise(ok => setTimeout(() => { URLs.revokeObjectURL(u); ok(u); }, bekleMs == null ? 1500 : bekleMs));
  }

  /* baglamKur(g) → AudioContext | null. Dışa aktar TIKLAMASININ içinde, await'ten ÖNCE eşzamanlı çağrılır (Safari/WebKit jest dışı
     bağlamı askıda başlatır, resume() çözülmeyebilir); resume burada, jestte istenir. aktar(o.baglam) sonunda kapatır. */
  function baglamKur(g) {
    g = g || kok || {};
    const AC = g.AudioContext || g.webkitAudioContext;
    if (typeof AC !== 'function') return null;
    let b = null;
    try { b = new AC({ sampleRate: SR }); } catch (_) { try { b = new AC(); } catch (__) { b = null; } }
    if (b && b.state !== 'running' && typeof b.resume === 'function') {
      try { const p = b.resume(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (_) { /* jest yok */ }
    }
    return b;
  }

  /* ---------- dışa aktarma ---------- */
  /* aktar({json, ad, kip, sinyal, ilerleme(oran, asama), uyari(kod), C, O, V, Kodla, belge, g, env, getir, kisa, baglam})
     → Promise<{blob, uzanti, tur, boyut, sure, sesVar, yol, ad}>. Hata: e.kod (+ e.p); metni hataMetin(e, dil).
     baglam: tıklamada baglamKur ile kurulan AudioContext (MediaRecorder + ses yolunda kullanılır); her durumda sonunda kapatılır. */
  async function aktar(o) {
    o = o || {};
    const disBaglam = o.baglam && o.baglam.state !== 'closed' ? o.baglam : null;
    const kapat = b => { if (b && typeof b.close === 'function' && b.state !== 'closed') { try { const p = b.close(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (_) { /* kapalı */ } } };
    try { return await aktarIc(o, disBaglam); } finally { kapat(disBaglam); }
  }
  async function aktarIc(o, disBaglam) {
    const C = o.C, O = o.O, V = o.V, K = o.Kodla, g = o.g || kok || {}, belge = o.belge || g.document;
    const json = o.json || {}, kl = Array.isArray(json.klipler) ? json.klipler : [], sinyal = o.sinyal;
    const ilerle = (r, a) => { if (o.ilerleme) o.ilerleme(Math.max(0, Math.min(1, r)), a); };
    const uyari = k => { if (o.uyari) o.uyari(k); };
    const kip = o.kip === 'sigdir' ? 'sigdir' : 'kapla', metinler = Array.isArray(json.metinler) ? json.metinler : [];
    /* E6c: aralıklı ses çözme (o.aralik verilmezse bu tarayıcının özellik denetimi) → klip sınırı klip süresine uygulanır */
    const aralik = o.aralik != null ? !!o.aralik : aralikDestek(g);
    const s = sinirDenetle(json, C, o.kisa, { aralik });
    if (s) throw hata(s.kod, s.p);
    if (!C || !O || !V || !K || !belge) throw hata('destek');
    if (iptalMi(sinyal)) throw hata('iptal');
    ilerle(0, 'denetim');
    const vd = await varlikDenetle(kl, C, V, sinyal);
    if (!vd.ok) throw hata(vd.kod, vd.p);
    const videoVar = kl.some(klipVideoMu);
    /* E2 (editor-ses): müzik/seslendirme/klip düzeyi/geçiş miksi ve kararma + altyazı + logo katmanı — önizlemeyle aynı işlevler */
    const E2 = o.E2 && o.E2.mod ? o.E2 : null, e2Ses = !!(E2 && E2.mod.sesVarMi(json, E2.hazir));
    const kt = E2 ? E2.mod.katman(json, E2.hazir, C) : null;
    /* miks yalnız gerektiğinde (müzik/seslendirme, kararma, %100 üstü düzey): E2 ayarı yoksa klip sesi E1b'deki gibi ham kalır */
    const e2Miks = !!(E2 && (typeof E2.mod.miksGerek !== 'function' || E2.mod.miksGerek(json, E2.hazir, C)));
    const sesGerek = videoVar || e2Ses;
    const yb = await yolBul(o.env || ortam(g), K, { oran: json.oran, kisa: o.kisa, ses: sesGerek }, C);
    if (yb.yol === 'yok') throw hata('destek');
    yb.uyarilar.forEach(uyari);
    if (E2 && typeof E2.mod.logoEksik === 'function' && E2.mod.logoEksik(json, E2.hazir)) uyari('logo_eksik');
    if (iptalMi(sinyal)) throw hata('iptal');
    const w = yb.olcu.w, h = yb.olcu.h, sure = C.toplamSure(kl), gercek = yb.yol.indexOf('mediarecorder') === 0;
    const H = havuz({ belge, V, url: vd.url, C, klipler: kl, yukleMs: o.yukleMs });
    let baglam = null, aktifVideo = null, aktifIndex = -1;
    try {
      let ses = null;
      if (sesGerek && yb.yol !== 'webcodecs-sessiz') {
        ilerle(0.05, 'ses');
        if (videoVar) {
          ses = await sesHazirla({ klipler: kl, url: vd.url, C, g, getir: o.getir || (g.fetch && g.fetch.bind(g)), sinyal, ilerleme: r => ilerle(0.05 + 0.1 * r, 'ses'),
            kazanc: E2 ? k => E2.mod.klipKazanc(k) : null, aralik, Mux: o.Mux || g.AivideoMux });
        }
        if (e2Miks && (ses || e2Ses)) {
          if (!ses) ses = bufferYap(g, Math.max(1, Math.ceil(sure * SR)));
          const mk = e2Ses ? await E2.mod.muzikUret(json, { sr: SR, sure: ses.length / SR, sinyal }) : null;
          if (iptalMi(sinyal)) throw hata('iptal');
          E2.mod.miksUygula([ses.getChannelData(0), ses.getChannelData(1)], json, { muzik: mk, hazir: E2.hazir, sr: SR, C });
        }
        if (ses && gercek) {
          /* tıklamada kurulan bağlam (jest içinde sürdürüldü); verilmediyse yedek (jest dışı: Safari'de askıda kalabilir,
             video-kodla resume beklemesini iptal + zaman aşımıyla yarıştırır) */
          baglam = disBaglam || baglamKur(g);
          if (!baglam) { ses = null; uyari('ses_eklenemedi'); }
        }
      }
      if (iptalMi(sinyal)) throw hata('iptal');
      const seekMs = o.seekMs || SEEK_MS;
      /* kare kesin: her kare için seek beklenir (WebCodecs yolu ve kaydın ilk karesi) */
      async function kesinCiz(ctx, t) {
        const e = kareEsle(kl, t, C);
        siyah(ctx, w, h);
        if (e) {
          const el = await H.al(e.index);
          if (e.tur === 'video') {
            try { await seek(el, e.kaynakT, seekMs); } catch (_) { await seek(el, e.kaynakT, seekMs).catch(() => { throw hata('klip_hata', { n: e.index + 1 }); }); }
          }
          ciz(ctx, el, w, h, kip, C);
          H.birakOnce(e.index);
        }
        if (kt) kt.gecisCiz(ctx, w, h, t);
        O.metinCiz(ctx, w, h, C.aktifMetinler(metinler, t));
        if (kt) kt.ustCiz(ctx, w, h, t);
      }
      /* gerçek zamanlı (MediaRecorder): senkron; oynayan video kaynakT'ye yakın tutulur, yüklenirken önceki kare kalır.
         Yükleme hatası (bu ya da sıradaki klip) akisHata'ya yazılır; sonraki karede klip_hata atılır → kayıt durur, klip atlanmaz
         ve donmuş kareyle "bitti" denmez (kesinCiz ile aynı sonuç). Havuz başarısız id'yi yeniden yüklemez. */
      let akisHata = null;
      const akisYakala = x => { if (!akisHata) akisHata = x && x.kod ? x : hata('klip_hata'); };
      function akisCiz(ctx, t) {
        if (akisHata) throw akisHata;
        const e = kareEsle(kl, t, C);
        if (!e) return;
        const hx = H.hataBul(e.id);
        if (hx) throw hx;
        H.al(e.index).catch(akisYakala);
        if (e.index + 1 < kl.length) H.al(e.index + 1).catch(akisYakala);
        const el = H.hazir(e.id);
        if (!el) return;
        if (e.tur === 'video') {
          /* E6c H10: aynı kaynaktan ardışık parçada öğe aynı kalır; klip sırası değişince kayma sınır eşiğini aşarsa konumlanır */
          const karar = akisKarar({ el: aktifVideo, index: aktifIndex }, { el, index: e.index, cur: el.currentTime, hedef: e.kaynakT, seeking: el.seeking });
          if (karar === 'baslat') {
            if (aktifVideo) { try { aktifVideo.pause(); } catch (_) { /* yok */ } }
            aktifVideo = el; aktifIndex = e.index;
            try { el.currentTime = e.kaynakT; } catch (_) { /* yok */ }
            const p = el.play && el.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } else if (karar === 'seek') {
            aktifIndex = e.index;
            try { el.currentTime = e.kaynakT; } catch (_) { /* yok */ }
          } else if (karar === 'sira') aktifIndex = e.index;
          if (!(el.readyState >= 2)) return;
        } else if (aktifVideo) { try { aktifVideo.pause(); } catch (_) { /* yok */ } aktifVideo = null; aktifIndex = -1; }
        siyah(ctx, w, h);
        ciz(ctx, el, w, h, kip, C);
        H.birakOnce(e.index);
        if (kt) kt.gecisCiz(ctx, w, h, t);
        O.metinCiz(ctx, w, h, C.aktifMetinler(metinler, t));
        if (kt) kt.ustCiz(ctx, w, h, t);
      }
      const r = await K.kodlaSonuc({
        w, h, fps: K.FPS, sure, ses, baglam, yol: yb.yol, codec: yb.codec, mime: yb.mime, sinyal, onek: 'editor-disa', ios: o.ios,
        ilerleme: (x, a) => ilerle(0.15 + 0.85 * x, a),
        gorunurluk: gz => { if (gz) uyari('gizli'); },
        kareCiz: (ctx, t, b) => (b && b.gercekZaman ? akisCiz(ctx, t) : kesinCiz(ctx, t)),
      });
      r.yol = yb.yol; r.ad = guvenliAd(o.ad, r.uzanti);
      return r;
    } finally {
      H.hepsi();
      if (baglam && baglam !== disBaglam && typeof baglam.close === 'function') { try { baglam.close(); } catch (_) { /* kapalı */ } }
    }
  }

  const D = { M, SINIR, SR, SEEK_MS, YUKLE_MS, metin, sureYaz, uyariMetin, hataMetin, sinirDenetle, kaynakSure, klipUyari, bicimBul, webmMi, sureOku, SURE_MS, varlikDenetle, kareEsle,
    yolSec, yolBul, ortam, sesYerlestir, sesHazirla, havuz, seek, guvenliAd, indir, baglamKur, aktar,
    ARALIK, akisKarar, aralikDestek, aralikYokla, sesAraliklari, ornekSec, bayParcalari, aralikAl, moovBul, sesIzi, ascAl, ascBilgi, aralikCoz, aralikSes };
  /* E6c: AAC çözücü yoklaması sayfa açılışında (sonuç gelene dek aralikDestek iyimser) */
  if (kok && aralikTemel(kok)) aralikYokla(kok).catch(() => {});
  if (kok) kok.smcEditorDisa = D;
  if (typeof module === 'object' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : null);
