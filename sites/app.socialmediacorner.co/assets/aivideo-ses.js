/* aivideo-ses.js — SmcAvSes: SMC-AV v1 filmi için ses (bağımlılık yok, ağ yok, DOM yok).
   - sentezle(film, opt): filmin bpm'ine kilitli sentez müzik (tarz başına desen: kinetik / veri / kurumsal; bas + akor pad +
     hafif perküsyon), sahne geçişlerinde whoosh, vurgu efektlerinde hit, kapanışta söndürme. Örnekler saf JS ile tohumlu
     (mulberry32) üretilir: aynı film → bit bit aynı ses, Node'da test edilebilir; tarayıcıda OfflineAudioContext yalnız
     AudioBuffer oluşturur.
   - kullaniciSes(file, opt): MP3/M4A/AAC/WAV/OGG ≤ 15 MB; MIME + ilk bayt (magic) denetimi; decodeAudioData; film süresine
     kırpma ya da döngü + söndürme. Dosya cihazda işlenir, SUNUCUYA GİTMEZ. Telif uyarısı METIN.tr/en.telif.
   - karistir / normalizeEt / olcum / uyarla / soldur: saf Float32Array fonksiyonları (RMS hedefi −18 dBFS ≈ −16 LUFS
     yaklaşığı, ileri bakışlı tepe sınırlayıcı −1 dBFS, kırpma yok).
   - "Ses yok": hazirla(film, {kaynak: 'yok'}) → null (dışa aktarma sessiz MP4 yazar).
   - AudioContext (önizleme çalma) yalnız baglam()/oynat() ile ve YALNIZ kullanıcı jestinin içinde, eşzamanlı çağrıyla
     oluşturulur (iOS jest kuralı, PLAN E1.7). Mikrofon yok (Permissions-Policy microphone=()).
   Ritim/doku fikri AI-Video-Factory score.ts/sounds.ts'ten (MIT) uyarlanıp yeniden yazıldı; bkz. assets/aivideo/LISANSLAR.txt.
   Klasik <script defer> ile yüklenir; tek genel ad window.SmcAvSes. Node testinde module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvSes) kok.SmcAvSes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';

  /* ---------- sabitler ---------- */
  const AZAMI_BAYT = 15 * 1024 * 1024;
  const ORNEK_HIZI = 48000;
  const HEDEF_RMS_DB = -18;
  const TEPE_DB = -1;
  const KAYNAK = Object.freeze(['sentez', 'dosya', 'yok']);
  const TARZLAR = Object.freeze(['kinetik', 'veri', 'kurumsal']);
  /* MIME → kabul edilen magic türleri. '' ve octet-stream: tür yalnız ilk baytlardan anlaşılır. */
  const HER = Object.freeze(['mp3', 'aac', 'm4a', 'wav', 'ogg']);
  const MIME_TUR = Object.freeze({
    'audio/mpeg': ['mp3'], 'audio/mp3': ['mp3'], 'audio/mpeg3': ['mp3'], 'audio/x-mpeg-3': ['mp3'], 'audio/x-mp3': ['mp3'],
    'audio/mp4': ['m4a'], 'audio/x-m4a': ['m4a'], 'audio/m4a': ['m4a'],
    'audio/aac': ['aac', 'm4a'], 'audio/x-aac': ['aac', 'm4a'], 'audio/aacp': ['aac'], 'audio/x-hx-aac-adts': ['aac'],
    'audio/wav': ['wav'], 'audio/x-wav': ['wav'], 'audio/wave': ['wav'], 'audio/vnd.wave': ['wav'],
    'audio/ogg': ['ogg'], 'application/ogg': ['ogg'],
    '': HER, 'application/octet-stream': HER,
  });
  /* <input type="file" accept="…"> için. */
  const KABUL = '.mp3,.m4a,.aac,.wav,.ogg,audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/ogg';

  const METIN = Object.freeze({
    tr: Object.freeze({
      baslik: 'Ses',
      kaynak: Object.freeze({ sentez: 'Otomatik müzik', dosya: 'Kendi sesin', yok: 'Ses yok' }),
      telif: 'Yalnızca kullanma hakkına sahip olduğun müziği yükle. Telifli parçalar Instagram, TikTok ve YouTube\'da sesin kapatılmasına ya da videonun kaldırılmasına yol açabilir. Dosya cihazında işlenir, sunucuya gönderilmez.',
      dosyaIpucu: 'MP3, M4A, AAC, WAV ya da OGG; en fazla 15 MB.',
      muzikDuzeyi: 'Müzik düzeyi',
      efektDuzeyi: 'Efekt düzeyi',
      kirpildi: 'Ses film süresine kırpıldı.',
      donguldu: 'Ses film süresine uyması için döngüye alındı.',
      hata: Object.freeze({
        bos: 'Dosya boş.',
        boyut: 'Dosya 15 MB\'tan büyük.',
        tur: 'Bu dosya desteklenen bir ses biçimi değil (MP3, M4A, AAC, WAV, OGG).',
        okunamadi: 'Dosya okunamadı.',
        cozulemedi: 'Ses dosyası bu tarayıcıda açılamadı. Başka bir biçim dene.',
        destek: 'Bu tarayıcı ses işlemeyi desteklemiyor.',
      }),
    }),
    en: Object.freeze({
      baslik: 'Audio',
      kaynak: Object.freeze({ sentez: 'Auto music', dosya: 'Your audio', yok: 'No audio' }),
      telif: 'Only upload music you have the right to use. Copyrighted tracks can get your audio muted or your video removed on Instagram, TikTok and YouTube. The file is processed on your device and never sent to our servers.',
      dosyaIpucu: 'MP3, M4A, AAC, WAV or OGG; up to 15 MB.',
      muzikDuzeyi: 'Music level',
      efektDuzeyi: 'Effects level',
      kirpildi: 'Audio was trimmed to the film length.',
      donguldu: 'Audio was looped to fit the film length.',
      hata: Object.freeze({
        bos: 'The file is empty.',
        boyut: 'The file is larger than 15 MB.',
        tur: 'This file is not a supported audio format (MP3, M4A, AAC, WAV, OGG).',
        okunamadi: 'The file could not be read.',
        cozulemedi: 'This browser could not open the audio file. Try another format.',
        destek: 'This browser does not support audio processing.',
      }),
    }),
  });

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const dbLin = db => Math.pow(10, db / 20);
  const linDb = x => (x > 0 ? 20 * Math.log10(x) : -Infinity);
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  const hataYap = kod => { const h = new Error('aivideo-ses:' + kod); h.kod = kod; return h; };

  /* mulberry32(tohum) → () => [0,1) (aivideo-motor.js ile aynı) */
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ozet(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }

  /* ---------- kanal yardımcıları ---------- */
  /* kanallar(x) → Float32Array[] (AudioBuffer, tek Float32Array ya da dizi; kopya DEĞİL) */
  function kanallar(x) {
    if (!x) return [];
    if (x instanceof Float32Array) return [x];
    if (Array.isArray(x)) return x;
    if (typeof x.getChannelData === 'function') {
      const out = [];
      for (let c = 0; c < x.numberOfChannels; c++) out.push(x.getChannelData(c));
      return out;
    }
    return [];
  }
  const kopyala = K => K.map(k => new Float32Array(k));
  /* kanalUyarla(K, kanal) → kanal sayısı kadar kopya: mono çoğaltılır, fazlası ilk ikiye / ortalamaya iner. */
  function kanalUyarla(K, kanal) {
    if (!K.length) return [];
    if (kanal === 1) {
      if (K.length === 1) return [new Float32Array(K[0])];
      const n = K[0].length, o = new Float32Array(n);
      for (let c = 0; c < K.length; c++) for (let i = 0; i < n; i++) o[i] += K[c][i] / K.length;
      return [o];
    }
    const out = [];
    for (let c = 0; c < kanal; c++) out.push(new Float32Array(K[Math.min(c, K.length - 1)]));
    return out;
  }

  /* ---------- ölçüm ---------- */
  /* olcum(buffer) → { rmsDb, tepeDb } — tüm kanallar birlikte; sessizde -Infinity. */
  function olcum(buffer) {
    const K = kanallar(buffer);
    let top = 0, tepe = 0, say = 0;
    for (const k of K) {
      for (let i = 0; i < k.length; i++) { const v = k[i]; top += v * v; const a = v < 0 ? -v : v; if (a > tepe) tepe = a; }
      say += k.length;
    }
    return { rmsDb: say ? linDb(Math.sqrt(top / say)) : -Infinity, tepeDb: linDb(tepe) };
  }
  const rmsLin = K => { let t = 0, s = 0; for (const k of K) { for (let i = 0; i < k.length; i++) t += k[i] * k[i]; s += k.length; } return s ? Math.sqrt(t / s) : 0; };

  /* ---------- sınırlayıcı ---------- */
  /* limitle(K, ornekHizi, tavan, {bakisSn, birakSn}) — YERİNDE. İleri bakışlı kazanç: her örneğin gereken kazancı
     (tavan/|x|) bakış penceresinde en küçüğe indirilir, aynı pencerede ortalanır (yumuşak iniş, tepeyi her zaman kapsar),
     bırakma doğrusal. Sonuç: |y| ≤ tavan, kazanç sürekli (kare dalga kırpması yok). Dönüş: kazanç dizisi. */
  function limitle(K, sr, tavan, opt) {
    opt = opt || {};
    const n = K.length ? K[0].length : 0;
    const g = new Float64Array(n);
    if (!n) return g;
    const T = tavan * 0.999;
    const L = Math.max(1, Math.round((opt.bakisSn || 0.005) * sr));
    const adim = 1 / Math.max(1, (opt.birakSn || 0.08) * sr);
    const gr = new Float64Array(n);
    let gerek = false;
    for (let i = 0; i < n; i++) {
      let m = 0;
      for (let c = 0; c < K.length; c++) { const a = Math.abs(K[c][i]); if (a > m) m = a; }
      gr[i] = m > T ? T / m : 1;
      if (gr[i] < 1) gerek = true;
    }
    if (!gerek) { g.fill(1); return g; }
    /* gmin[j] = min(gr[j .. j+L-1]) — tek yönlü kayan en küçük (deque) */
    const gmin = new Float64Array(n), dq = new Int32Array(n);
    let bas = 0, son = 0;
    for (let j = n - 1; j >= 0; j--) {
      while (son > bas && gr[dq[son - 1]] >= gr[j]) son--;
      dq[son++] = j;
      while (dq[bas] > j + L - 1) bas++;
      gmin[j] = gr[dq[bas]];
    }
    /* gs[i] = ortalama(gmin[i-L+1 .. i]); son = min(gs, önceki + bırakma adımı) */
    let top = 0, onceki = 1;
    for (let i = 0; i < n; i++) {
      top += gmin[i];
      if (i >= L) top -= gmin[i - L];
      const gs = top / Math.min(i + 1, L);
      const v = Math.min(gs, onceki + adim);
      g[i] = v; onceki = v;
    }
    for (let c = 0; c < K.length; c++) { const k = K[c]; for (let i = 0; i < n; i++) k[i] *= g[i]; }
    return g;
  }

  /* normalizeEt(buffer, {hedefRmsDb=-18, tepeDb=-1, ornekHizi}) — RMS hedefe çekilir, tepe sınırlayıcıdan geçer; sınırlayıcı
     RMS'i düşürdüyse kazanç yeniden ayarlanır (≤ 6 tur, ±0,1 dB). Toplam kazanç ≤ +40 dB (gürültü şişmesin).
     AudioBuffer verilirse YERİNDE yazar ve onu döndürür; Float32Array / dizi verilirse yeni kopya döndürür. Sessiz → değişmez. */
  function normalizeEt(buffer, opt) {
    opt = opt || {};
    const hedef = Number.isFinite(opt.hedefRmsDb) ? opt.hedefRmsDb : HEDEF_RMS_DB;
    const tavan = dbLin(Number.isFinite(opt.tepeDb) ? opt.tepeDb : TEPE_DB);
    const sr = (buffer && buffer.sampleRate) || opt.ornekHizi || ORNEK_HIZI;
    const K0 = kanallar(buffer);
    const r0 = rmsLin(K0);
    let Y = kopyala(K0);
    if (r0 > 1e-9) {
      let g = Math.min(100, dbLin(hedef) / r0);
      for (let tur = 0; tur < 6; tur++) {
        Y = K0.map(k => { const o = new Float32Array(k.length); for (let i = 0; i < k.length; i++) o[i] = k[i] * g; return o; });
        limitle(Y, sr, tavan, opt);
        const fark = hedef - linDb(rmsLin(Y));
        if (Math.abs(fark) < 0.1 || g >= 100) break;
        g = Math.min(100, g * dbLin(fark));
      }
    }
    if (buffer && typeof buffer.getChannelData === 'function') {
      for (let c = 0; c < Y.length; c++) buffer.getChannelData(c).set(Y[c]);
      return buffer;
    }
    return buffer instanceof Float32Array ? Y[0] : Y;
  }

  /* karistir(muzik, efektler, {muzikDuzeyi=1, efektDuzeyi=1}) → Float32Array[] — doğrusal kazançla toplar; uzunluk en
     uzunu, kanal sayısı en çoğu (mono tüm kanallara yayılır). Girdiler değişmez. null/boş girdi yok sayılır. */
  function karistir(muzik, efektler, opt) {
    opt = opt || {};
    const gm = Number.isFinite(opt.muzikDuzeyi) ? Math.max(0, opt.muzikDuzeyi) : 1;
    const ge = Number.isFinite(opt.efektDuzeyi) ? Math.max(0, opt.efektDuzeyi) : 1;
    const parca = [[kanallar(muzik), gm], [kanallar(efektler), ge]].filter(p => p[0].length);
    if (!parca.length) return [];
    const kanal = Math.max(...parca.map(p => p[0].length));
    const n = Math.max(...parca.map(p => p[0][0].length));
    const out = [];
    for (let c = 0; c < kanal; c++) out.push(new Float32Array(n));
    for (const [K, g] of parca) {
      if (!g) continue;
      for (let c = 0; c < kanal; c++) {
        const k = K[K.length === 1 ? 0 : Math.min(c, K.length - 1)], o = out[c];
        for (let i = 0; i < k.length; i++) o[i] += k[i] * g;
      }
    }
    return out;
  }

  /* soldur(K, ornekHizi, {girisSn=0, cikisSn=0}) — YERİNDE yarım kosinüs açılış/söndürme; son örnek 0. */
  function soldur(K, sr, opt) {
    opt = opt || {};
    const n = K.length ? K[0].length : 0;
    const gi = Math.min(n, Math.round((opt.girisSn || 0) * sr)), ci = Math.min(n, Math.round((opt.cikisSn || 0) * sr));
    for (const k of K) {
      for (let i = 0; i < gi; i++) k[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / gi);
      for (let j = 0; j < ci; j++) { const i = n - 1 - j; k[i] *= 0.5 - 0.5 * Math.cos(Math.PI * j / ci); }
    }
    return K;
  }

  /* uyarla(K, hedefN, {ornekHizi, kanal=2, dongu=true, caprazSn=0.05, girisSn=0.01, cikisSn=1.5})
     → { kanallar (uzunluk tam hedefN), kirpildi, donguldu } — uzunsa kırpar; kısaysa doğrusal çapraz geçişle döngüler
     (dongu=false ise sessizlikle doldurur); sonra açılış + söndürme. Girdi değişmez. */
  function uyarla(K0, hedefN, opt) {
    opt = opt || {};
    const sr = opt.ornekHizi || ORNEK_HIZI, N = Math.max(0, Math.round(hedefN));
    const K = kanalUyarla(kanallar(K0), opt.kanal === 1 ? 1 : 2);
    const L = K.length ? K[0].length : 0;
    const out = (K.length ? K : [null, null]).map(() => new Float32Array(N));
    let kirpildi = false, donguldu = false;
    if (L >= N) { kirpildi = L > N; for (let c = 0; c < K.length; c++) out[c].set(K[c].subarray(0, N)); }
    else if (L > 0 && opt.dongu === false) { for (let c = 0; c < K.length; c++) out[c].set(K[c]); }
    else if (L > 0) {
      donguldu = true;
      const xf = Math.max(0, Math.min(Math.round((opt.caprazSn === undefined ? 0.05 : opt.caprazSn) * sr), Math.floor(L / 4)));
      const adim = L - xf;
      for (let bas = 0; bas < N; bas += adim) {
        const sonraki = bas + adim < N;
        for (let k = 0; k < L && bas + k < N; k++) {
          let w = 1;
          if (bas > 0 && k < xf) w = k / xf;
          else if (sonraki && k >= L - xf) w = (L - k) / xf;
          for (let c = 0; c < K.length; c++) out[c][bas + k] += K[c][k] * w;
        }
      }
    }
    soldur(out, sr, { girisSn: opt.girisSn === undefined ? 0.01 : opt.girisSn, cikisSn: opt.cikisSn === undefined ? 1.5 : opt.cikisSn });
    return { kanallar: out, kirpildi, donguldu };
  }

  /* ---------- zamanlama + desen (saf) ---------- */
  /* zamanlama(film, {sure}) → { bpm, vurusSn, B, sure, sahneler: [{i, bas, bit, basSn, bolum, gecis, efekt}] }
     bas/bit vuruş cinsinden (birikimli); sure verilmezse B·60/bpm (aivideo-sema filmSuresi ile aynı). */
  function zamanlama(film, opt) {
    opt = opt || {};
    const b = Number(film && film.bpm);
    const bpm = Number.isFinite(b) && b >= 40 && b <= 240 ? b : 120;
    const vs = 60 / bpm;
    let cum = 0;
    const sahneler = (film && Array.isArray(film.sahneler) ? film.sahneler : []).map((s, i) => {
      const v = Math.max(1, Math.round(Number(s && s.vurus) || 4));
      const o = { i, bas: cum, bit: cum + v, basSn: cum * vs, bolum: (s && s.bolum) || 'build', gecis: (s && s.gecis) || 'cut', efekt: (s && s.efekt) || 'yok' };
      cum += v;
      return o;
    });
    const sure = opt.sure > 0 ? opt.sure : cum * vs;
    return { bpm, vurusSn: vs, B: cum, sure, sahneler };
  }

  /* Tarz başına temel doku (ölçü içi vuruş konumları; hat/bas/arp: vuruş başına vuruş sayısı). */
  const DESEN = Object.freeze({
    kinetik: Object.freeze({ kick: [0, 1, 2, 3], snare: [1, 3], hat: 4, bas: 2, arp: 0, pad: false, dolgu: true }),
    veri: Object.freeze({ kick: [0, 2.5], snare: [2], hat: 2, bas: 1, arp: 4, pad: true, dolgu: false }),
    kurumsal: Object.freeze({ kick: [0, 2], snare: [], hat: 2, bas: 1, arp: 2, pad: true, dolgu: false }),
  });
  /* doku(tarz, bolum) — bölüm dokuyu değiştirir, tempo değil (AVF grooveOf fikri): duruşta davul susar, doruk tam,
     kurulum seyrek, çözülme yalnız pad + tek vuruş. */
  function doku(tarz, bolum) {
    const d = DESEN[tarz] || DESEN.kinetik;
    switch (bolum) {
      case 'stop': return { kick: [], snare: [], hat: 0, bas: 0, arp: 0, pad: true, dolgu: false };
      case 'resolve': return { kick: [0], snare: [], hat: 0, bas: 1, arp: d.arp ? 1 : 0, pad: true, dolgu: false };
      case 'peak': return { kick: d.kick.length < 4 ? [0, 1, 2, 3] : d.kick, snare: d.snare.length ? d.snare : [1, 3], hat: Math.max(d.hat, 2), bas: 2, arp: d.arp, pad: true, dolgu: d.dolgu };
      case 'build': return { kick: tarz === 'kinetik' ? [0, 2] : d.kick, snare: d.snare, hat: d.hat, bas: d.bas, arp: d.arp ? Math.min(d.arp, 2) : 0, pad: d.pad, dolgu: d.dolgu };
      default: return { kick: d.kick, snare: d.snare, hat: d.hat, bas: d.bas, arp: d.arp, pad: d.pad, dolgu: d.dolgu };
    }
  }
  const WHOOSH = Object.freeze({
    flash: { sn: 0.25, perde: 1.8 }, flip: { sn: 0.3, perde: 1.2 }, flood: { sn: 0.6, perde: 0.7 },
    iris: { sn: 0.45, perde: 1 }, whip: { sn: 0.35, perde: 1.5 }, push: { sn: 0.5, perde: 0.8 },
  });
  const VURGU = new Set(['sarkac', 'spot', 'uc_adim', 'kapanis_hapi', 'parcacik', 'maske', 'sayac', 'halka']);
  const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const TONLAR = [45, 47, 48, 50, 52]; // A2 B2 C3 D3 E3 (bas oktavı)

  /* olayPlani(film, {sure}) → { bpm, vurusSn, sure, tarz, minor, ton, olaylar } — saf, belirlenimli.
     Müzik olayları: {tur: kick|snare|hat|crash|kabar|bas|arp|pad, vurus (on altılık ızgarada), t = vurus·60/bpm, ...}.
     Efekt olayları: whoosh (tepe = kesme anı = sahnenin ilk vuruşu), hit (sahnenin ilk vuruşu). Tümü bpm ızgarasında. */
  function olayPlani(film, opt) {
    const Z = zamanlama(film, opt);
    const tarz = DESEN[film && film.tarz] ? film.tarz : 'kinetik';
    const ruh = film && film.muzik && film.muzik.ruh;
    const minor = ruh === 'gerilim' || ruh === 'enerjik' || (tarz === 'kinetik' && ruh !== 'neseli' && ruh !== 'sakin');
    const olcek = minor ? MINOR : MAJOR;
    const yurume = minor ? [0, 5, 2, 6] : [0, 4, 5, 3];
    const tohum = ozet(String((film && film.baslik) || 'smc') + '|' + tarz);
    const ton = TONLAR[tohum % TONLAR.length];
    const derece = d => ton + olcek[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const rnd = mulberry32(tohum);
    const vs = Z.vurusSn, S = Z.sahneler, olaylar = [];
    const at = v => v * vs;
    const ekle = (tur, vurus, ek) => olaylar.push(Object.assign({ tur, vurus, t: at(vurus) }, ek));
    const adimSay = Math.ceil(Z.sure / vs * 4 - 1e-9);
    let si = 0;
    for (let k = 0; k < adimSay; k++) {
      const v = k / 4;
      while (si < S.length - 1 && v >= S[si].bit) si++;
      const s = S[si] || { bas: 0, bit: Infinity, bolum: 'build' };
      const g = doku(tarz, s.bolum);
      const poz = (k % 16) / 4;
      const olcu = Math.floor(k / 16);
      const akor = yurume[olcu % 4];
      const kok0 = derece(akor);
      if (v === s.bas && s.bolum === 'peak') ekle('crash', v, { kazanc: 0.3 });
      if (g.kick.includes(poz)) ekle('kick', v, { kazanc: 0.9 });
      if (g.snare.includes(poz)) ekle('snare', v, { kazanc: 0.45 });
      if (g.hat && k % (4 / g.hat) === 0) ekle('hat', v, { kazanc: (k % 4 === 0 ? 0.2 : 0.12) * (0.85 + 0.3 * rnd()) });
      if (g.bas && k % (4 / g.bas) === 0) ekle('bas', v, { nota: kok0, sure: 0.85 / g.bas, kazanc: k % 4 === 0 ? 0.26 : 0.18 });
      if (g.arp && k % (4 / g.arp) === 0) {
        const n = Math.floor(k / (4 / g.arp)), sira = [0, 2, 4, 2][n % 4];
        ekle('arp', v, { nota: derece(akor + sira) + 24, sure: 0.9 / g.arp, kazanc: 0.1, pan: n % 2 ? 0.35 : -0.35 });
      }
      if (g.pad && k % 16 === 0) ekle('pad', v, { notalar: [0, 2, 4].map(d => derece(akor + d) + 24), sure: 4, kazanc: 0.05 });
      /* dolgu: bölümün son vuruşunda on altılık trampet (sonraki duruşsa susar) */
      const sonraki = S[si + 1];
      if (g.dolgu && sonraki && sonraki.bolum !== 'stop' && v >= s.bit - 1 && v < s.bit && s.bit - s.bas >= 4) ekle('snare', v, { kazanc: 0.2 + 0.08 * (k % 4) });
      /* duruştan sonra: son vuruşta kabaran ters zil */
      if (s.bolum === 'stop' && sonraki && v === s.bit - 1) ekle('kabar', v, { sure: 1, kazanc: 0.25 });
    }
    for (let i = 1; i < S.length; i++) {
      const s = S[i], w = WHOOSH[s.gecis];
      if (s.basSn >= Z.sure) break;
      if (w) {
        const sure = Math.min(w.sn, (S[i - 1].bit - S[i - 1].bas) * vs * 0.9);
        olaylar.push({ tur: 'whoosh', vurus: s.bas, t: at(s.bas) - sure * 0.75, tepe: at(s.bas), sure, perde: w.perde, kazanc: 0.32 });
      }
    }
    for (const s of S) {
      if (s.basSn >= Z.sure) break;
      if (VURGU.has(s.efekt) || s.bolum === 'peak') ekle('hit', s.bas, { kazanc: s.bolum === 'peak' ? 0.5 : 0.36 });
    }
    return { bpm: Z.bpm, vurusSn: vs, sure: Z.sure, tarz, minor, ton, olaylar };
  }
  const EFEKT_TUR = new Set(['whoosh', 'hit']);

  /* ---------- çalgılar (saf, örnek düzeyinde) ---------- */
  function panK(K, pan) {
    if (K.length === 1) return [1];
    const p = clamp(pan || 0, -1, 1);
    return [Math.min(1, 1 - p), Math.min(1, 1 + p)];
  }
  function yaz(K, pg, i, v) { for (let c = 0; c < K.length; c++) K[c][i] += v * pg[c]; }

  function kick(K, at, sr, g) {
    const n = K[0].length, pg = panK(K, 0);
    let ph = 0;
    for (let k = 0; k < 0.3 * sr && at + k < n; k++) {
      const t = k / sr;
      ph += 2 * Math.PI * (45 + 95 * Math.exp(-t * 35)) / sr;
      yaz(K, pg, at + k, Math.sin(ph) * Math.exp(-t * 9) * g);
    }
  }
  function snare(K, at, sr, g, rnd) {
    const n = K[0].length, pg = panK(K, -0.1);
    let alt = 0;
    for (let k = 0; k < 0.2 * sr && at + k < n; k++) {
      const t = k / sr, x = rnd() * 2 - 1;
      alt += 0.25 * (x - alt);
      yaz(K, pg, at + k, ((x - alt) * Math.exp(-t * 22) * 0.8 + Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 30) * 0.5) * g);
    }
  }
  function hat(K, at, sr, g, rnd, acik, pan) {
    const n = K[0].length, pg = panK(K, pan), sure = acik ? 0.5 : 0.05, d = acik ? 6 : 90;
    let once = 0;
    for (let k = 0; k < sure * sr && at + k < n; k++) {
      const t = k / sr, x = rnd() * 2 - 1;
      yaz(K, pg, at + k, (x - once) * Math.exp(-t * d) * g);
      once = x;
    }
  }
  function kabar(K, at, sr, len, g, rnd) {
    const n = K[0].length, pg = panK(K, 0);
    let once = 0;
    for (let k = 0; k < len && at + k < n; k++) {
      const x = rnd() * 2 - 1, p = k / len;
      yaz(K, pg, at + k, (x - once) * p * p * g);
      once = x;
    }
  }
  /* bas: testere + açılıp kapanan tek kutuplu süzgeç (tok bas) */
  function bas(K, at, sr, len, f, g) {
    const n = K[0].length, pg = panK(K, 0);
    let y = 0, ph = 0;
    for (let k = 0; k < len && at + k < n; k++) {
      const t = k / sr;
      ph = (ph + f / sr) % 1;
      y += (1 - Math.exp(-2 * Math.PI * (180 + 900 * Math.exp(-t * 18)) / sr)) * (2 * ph - 1 - y);
      yaz(K, pg, at + k, y * Math.min(1, t / 0.004, (len - k) / (0.01 * sr)) * g);
    }
  }
  function arp(K, at, sr, len, f, g, pan) {
    const n = K[0].length, pg = panK(K, pan), w = 2 * Math.PI * f / sr;
    for (let k = 0; k < len && at + k < n; k++) {
      const t = k / sr;
      const v = (Math.sin(w * k) + 0.25 * Math.sin(2 * w * k)) * Math.exp(-t * 12) * Math.min(1, t / 0.003, (len - k) / (0.008 * sr));
      yaz(K, pg, at + k, v * g);
    }
  }
  /* pad: akorun üç sesi, yavaş açılan sinüsler; stereoda kanal başına ±3 sent ayrık */
  function pad(K, at, sr, len, notalar, g) {
    const n = K[0].length;
    for (let c = 0; c < K.length; c++) {
      const sent = K.length === 1 ? 0 : (c ? 3 : -3);
      const w = notalar.map(m => 2 * Math.PI * hz(m + sent / 100) / sr);
      const k0 = K[c];
      for (let k = 0; k < len && at + k < n; k++) {
        const t = k / sr;
        let v = 0;
        for (let j = 0; j < w.length; j++) v += Math.sin(w[j] * k);
        k0[at + k] += v * Math.min(1, t / 0.25, (len - k) / (0.2 * sr)) * g;
      }
    }
  }
  /* whoosh: gürültü → bant geçiren (RBJ, 0 dB tepe) süzgeç; merkez frekans kesmeye doğru yükselir, sonra iner;
     zarf kesmede tepe yapar (sürenin %75'i), stereoda soldan sağa süpürür. */
  function whoosh(K, at, sr, len, perde, g, rnd) {
    const n = K[0].length, tepe = Math.max(1, Math.round(len * 0.75));
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let k = 0; k < len; k++) {
      const i = at + k;
      if ((k & 15) === 0) {
        const p = k < tepe ? k / tepe : 1 - (k - tepe) / Math.max(1, len - tepe);
        const f0 = Math.min(sr * 0.45, 250 * perde * Math.pow(14, p));
        const w0 = 2 * Math.PI * f0 / sr, al = Math.sin(w0) / (2 * 1.4), a0 = 1 + al;
        b0 = al / a0; b2 = -al / a0; a1 = -2 * Math.cos(w0) / a0; a2 = (1 - al) / a0;
      }
      const x = rnd() * 2 - 1;
      const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      if (i < 0 || i >= n) continue;
      const e = k < tepe ? Math.pow(k / tepe, 2) : Math.exp(-(k - tepe) / sr * 18);
      yaz(K, panK(K, -0.6 + 1.2 * k / len), i, y * e * g * 2.2);
    }
  }
  /* hit: aşağı süpüren alçak gümbürtü + kısa gürültü patlaması + gövde */
  function hit(K, at, sr, g, rnd) {
    const n = K[0].length, pg = panK(K, 0);
    let ph = 0, alt = 0;
    for (let k = 0; k < 0.7 * sr && at + k < n; k++) {
      const t = k / sr, x = rnd() * 2 - 1;
      ph += 2 * Math.PI * (40 + 80 * Math.exp(-t * 12)) / sr;
      alt += 0.35 * (x - alt);
      const v = Math.sin(ph) * Math.exp(-t * 5) * 0.8 + alt * Math.exp(-t * 40) * 0.9 + Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 20) * 0.3;
      yaz(K, pg, at + k, v * g);
    }
  }

  /* sentezHam(film, {ornekHizi=48000, kanal=2, sure}) → { muzik: Float32Array[], efekt: Float32Array[], ornekHizi, n, plan }
     Saf (Node'da çalışır). Müzik RMS'i −20 dBFS'e getirilir (efektler ona göre ~8 dB alçakta); söndürme/normalize yok. */
  function sentezHam(film, opt) {
    opt = opt || {};
    const sr = opt.ornekHizi || ORNEK_HIZI, kanal = opt.kanal === 1 ? 1 : 2;
    const plan = olayPlani(film, opt);
    const n = Math.max(1, Math.round(plan.sure * sr));
    const yeni = () => Array.from({ length: kanal }, () => new Float32Array(n));
    const M = yeni(), E = yeni();
    const rnd = mulberry32(ozet('ses|' + plan.ton + '|' + plan.tarz + '|' + n));
    const ornek = t => Math.round(t * sr), vs = plan.vurusSn;
    for (const o of plan.olaylar) {
      const i = ornek(o.t);
      switch (o.tur) {
        case 'kick': kick(M, i, sr, o.kazanc); break;
        case 'snare': snare(M, i, sr, o.kazanc, rnd); break;
        case 'hat': hat(M, i, sr, o.kazanc, rnd, false, 0.25); break;
        case 'crash': hat(M, i, sr, o.kazanc, rnd, true, 0); break;
        case 'kabar': kabar(M, i, sr, Math.round(o.sure * vs * sr), o.kazanc, rnd); break;
        case 'bas': bas(M, i, sr, Math.round(o.sure * vs * sr), hz(o.nota - 12), o.kazanc); break;
        case 'arp': arp(M, i, sr, Math.round(o.sure * vs * sr), hz(o.nota), o.kazanc, o.pan); break;
        case 'pad': pad(M, i, sr, Math.round(o.sure * vs * sr), o.notalar, o.kazanc); break;
        case 'whoosh': whoosh(E, i, sr, Math.max(1, Math.round(o.sure * sr)), o.perde, o.kazanc, rnd); break;
        case 'hit': hit(E, i, sr, o.kazanc, rnd); break;
        default: break;
      }
    }
    const r = rmsLin(M);
    if (r > 1e-9) { const g = dbLin(-20) / r; for (const k of M) for (let j = 0; j < n; j++) k[j] *= g; }
    /* efekt tepesi −6 dBFS: müzik tepesinin (~−1…−2 dBFS) birkaç dB altında, sınırlayıcıyı zorlamadan duyulur */
    const te = Math.pow(10, olcum(E).tepeDb / 20);
    if (te > 1e-9) { const g = dbLin(-6) / te; for (const k of E) for (let j = 0; j < n; j++) k[j] *= g; }
    return { muzik: M, efekt: E, ornekHizi: sr, n, plan };
  }

  /* ---------- tarayıcı: AudioBuffer, sentez, kullanıcı dosyası ---------- */
  /* yeniBuffer(K, ornekHizi) → AudioBuffer (OfflineAudioContext.createBuffer; yoksa AudioBuffer kurucusu) */
  function yeniBuffer(K, sr) {
    const n = Math.max(1, K.length ? K[0].length : 1), kanal = Math.max(1, K.length);
    const C = kok.OfflineAudioContext || kok.webkitOfflineAudioContext;
    let buf = null;
    if (C) { try { buf = new C(kanal, n, sr).createBuffer(kanal, n, sr); } catch (_) { buf = null; } }
    if (!buf && typeof kok.AudioBuffer === 'function') { try { buf = new kok.AudioBuffer({ length: n, numberOfChannels: kanal, sampleRate: sr }); } catch (_) { buf = null; } }
    if (!buf) throw hataYap('destek');
    for (let c = 0; c < K.length; c++) {
      if (typeof buf.copyToChannel === 'function') buf.copyToChannel(K[c], c);
      else buf.getChannelData(c).set(K[c]);
    }
    return buf;
  }

  const cikisSn = sure => Math.min(1.5, Math.max(0.3, sure * 0.1));

  /* sentezKanallar(film, opt) → Float32Array[] — müzik + efekt karışık, açılış/söndürme, normalize (saf). */
  function sentezKanallar(film, opt) {
    opt = opt || {};
    const h = sentezHam(film, opt);
    const K = karistir(h.muzik, h.efekt, opt);
    soldur(K, h.ornekHizi, { girisSn: 0.003, cikisSn: cikisSn(h.plan.sure) });
    return normalizeEt(K, { ornekHizi: h.ornekHizi, hedefRmsDb: opt.hedefRmsDb, tepeDb: opt.tepeDb });
  }

  /* sentezle(film, {ornekHizi=48000, kanal=2, sure, muzikDuzeyi=1, efektDuzeyi=1}) → Promise<AudioBuffer> */
  function sentezle(film, opt) {
    opt = opt || {};
    return new Promise((ok, red) => {
      try { ok(yeniBuffer(sentezKanallar(film, opt), opt.ornekHizi || ORNEK_HIZI)); } catch (x) { red(x && x.kod ? x : hataYap('destek')); }
    });
  }

  /* sihir(bytes) → 'mp3' | 'aac' | 'wav' | 'm4a' | 'ogg' | null — ilk baytlardan biçim (≥ 12 bayt verin). */
  function sihir(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    if (b.length < 4) return null;
    const asc = (o, s) => b.length >= o + s.length && [...s].every((ch, i) => b[o + i] === ch.charCodeAt(0));
    if (asc(0, 'ID3')) return 'mp3';
    if (asc(0, 'RIFF')) return asc(8, 'WAVE') ? 'wav' : null;
    if (asc(4, 'ftyp')) return 'm4a';
    if (asc(0, 'OggS')) return 'ogg';
    if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) {
      const katman = (b[1] >> 1) & 3, surum = (b[1] >> 3) & 3;
      if (katman === 0) return (b[1] & 0xf6) === 0xf0 ? 'aac' : null; // ADTS: FFF + katman 00
      return surum !== 1 ? 'mp3' : null;
    }
    return null;
  }
  const mimeAl = t => String(t || '').split(';')[0].trim().toLocaleLowerCase('en-US');

  /* dosyaDenetle({size, type}, bytes?) → { ok: true, tur? } | { ok: false, kod: 'bos'|'boyut'|'tur' }
     bytes verilmezse yalnız boyut + MIME denetlenir (okumadan önce erken ret). */
  function dosyaDenetle(dosya, bytes) {
    const boyut = Number(dosya && dosya.size);
    if (!Number.isFinite(boyut) || boyut <= 0) return { ok: false, kod: 'bos' };
    if (boyut > AZAMI_BAYT) return { ok: false, kod: 'boyut' };
    const izin = MIME_TUR[mimeAl(dosya.type)];
    if (!izin) return { ok: false, kod: 'tur' };
    if (bytes === undefined) return { ok: true };
    const tur = sihir(bytes);
    if (!tur || !izin.includes(tur)) return { ok: false, kod: 'tur' };
    return { ok: true, tur };
  }

  function coz(ctx, ab) {
    return new Promise((ok, red) => {
      let bitti = false;
      const iyi = b => { if (!bitti) { bitti = true; ok(b); } };
      const kotu = () => { if (!bitti) { bitti = true; red(hataYap('cozulemedi')); } };
      let p;
      try { p = ctx.decodeAudioData(ab, iyi, kotu); } catch (_) { kotu(); return; }
      if (p && typeof p.then === 'function') p.then(iyi, kotu);
    });
  }

  /* tutulacakOrnek(kaynakN, hedefN, dusuk) → çözülen kaynaktan kopyalanıp tutulacak örnek sayısı (kanal başına).
     Düşük bellekte (iOS / deviceMemory ≤ 4) film süresinden uzun kaynak hedefe kırpılır, kalan bırakılır; döngü gerekiyorsa
     (kaynak kısa) ya da bellek bolsa tamamı. */
  function tutulacakOrnek(kaynakN, hedefN, dusuk) {
    const L = Math.max(0, Math.floor(Number(kaynakN) || 0)), N = Math.max(0, Math.round(Number(hedefN) || 0));
    return dusuk && L > N ? N : L;
  }

  /* kullaniciSes(file, {sure | film, ornekHizi=48000, kanal=2, dongu=true, normalize=true, dusuk=false})
     → Promise<{ buffer: AudioBuffer, kanallar, tur, kaynakSure, sure, kirpildi, donguldu }>
     Ret: Error.kod ∈ bos | boyut | tur | okunamadi | cozulemedi | destek (METIN[dil].hata[kod]). Ağ isteği YOK. */
  async function kullaniciSes(file, opt) {
    opt = opt || {};
    const sr = opt.ornekHizi || ORNEK_HIZI, kanal = opt.kanal === 1 ? 1 : 2;
    const on = dosyaDenetle(file);
    if (!on.ok) throw hataYap(on.kod);
    let bas8, ab;
    try { bas8 = new Uint8Array(await file.slice(0, 16).arrayBuffer()); } catch (_) { throw hataYap('okunamadi'); }
    const d = dosyaDenetle(file, bas8);
    if (!d.ok) throw hataYap(d.kod);
    const C = kok.OfflineAudioContext || kok.webkitOfflineAudioContext;
    if (!C) throw hataYap('destek');
    try { ab = await file.arrayBuffer(); } catch (_) { throw hataYap('okunamadi'); }
    let ctx;
    try { ctx = new C(kanal, 1, sr); } catch (_) { throw hataYap('destek'); }
    let cozulen = await coz(ctx, ab);
    ab = null;
    const sure = opt.sure > 0 ? opt.sure : zamanlama(opt.film).sure;
    /* decodeAudioData bağlamın hızına çevirir; çevirmeyen eski motorlarda uzunluk dosyanın hızıyla hesaplanır. */
    const srOut = cozulen.sampleRate || sr, hedefN = Math.round(sure * srOut), kaynakSure = cozulen.duration;
    let K0 = kanallar(cozulen), kirpik = false;
    const tut = tutulacakOrnek(K0.length ? K0[0].length : 0, hedefN, !!opt.dusuk);
    if (K0.length && tut < K0[0].length) {
      /* düşük bellek: yalnız gereken baş kısmı kopyala, çözülen tam tamponu bırak (GC) */
      K0 = K0.map(k => k.slice(0, tut));
      cozulen = null;
      kirpik = true;
    }
    const u = uyarla(K0, hedefN, { ornekHizi: srOut, kanal, dongu: opt.dongu !== false, cikisSn: cikisSn(sure) });
    K0 = null; cozulen = null;
    const K = opt.normalize === false ? u.kanallar : normalizeEt(u.kanallar, { ornekHizi: srOut });
    return { buffer: yeniBuffer(K, srOut), kanallar: K, tur: d.tur, kaynakSure, sure, kirpildi: u.kirpildi || kirpik, donguldu: u.donguldu };
  }

  /* hazirla(film, {kaynak: 'sentez'|'dosya'|'yok', dosya: kullaniciSes sonucu ya da AudioBuffer, muzikDuzeyi, efektDuzeyi,
     ornekHizi, kanal, sure}) → Promise<AudioBuffer|null> — 'yok' → null (sessiz MP4). 'dosya' ise kullanıcı müziği +
     filmin whoosh/hit efektleri (efektDuzeyi 0 → yalnız müzik). */
  function hazirla(film, opt) {
    opt = opt || {};
    const kaynak = KAYNAK.includes(opt.kaynak) ? opt.kaynak : 'sentez';
    if (kaynak === 'yok') return Promise.resolve(null);
    if (kaynak === 'sentez') return sentezle(film, opt);
    return new Promise((ok, red) => {
      try {
        const kaynakBuf = opt.dosya && opt.dosya.buffer ? opt.dosya.buffer : opt.dosya;
        const muzik = kanallar(kaynakBuf);
        if (!muzik.length) throw hataYap('bos');
        const sr = (kaynakBuf && kaynakBuf.sampleRate) || opt.ornekHizi || ORNEK_HIZI;
        const h = sentezHam(film, { ornekHizi: sr, kanal: muzik.length === 1 ? 1 : 2, sure: opt.sure || (muzik[0].length / sr) });
        const K = karistir(normalizeEt(muzik, { ornekHizi: sr, hedefRmsDb: -20 }), h.efekt, opt);
        ok(yeniBuffer(normalizeEt(K, { ornekHizi: sr }), sr));
      } catch (x) { red(x && x.kod ? x : hataYap('destek')); }
    });
  }

  /* ---------- önizleme çalma (YALNIZ kullanıcı jestinde) ---------- */
  let calma = null;
  /* baglam() → AudioContext | null. Tıklama işleyicisinin içinde, await'ten ÖNCE eşzamanlı çağırın (iOS). */
  function baglam() {
    const C = kok.AudioContext || kok.webkitAudioContext;
    if (!C) return null;
    if (!calma || calma.state === 'closed') calma = new C();
    if (calma.state === 'suspended' && typeof calma.resume === 'function') {
      const p = calma.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
    return calma;
  }
  /* oynat(buffer, {bas=0}) → { durdur(), baglam, baslangic } | null — jest içinde çağrılmalı. */
  function oynat(buffer, opt) {
    const c = baglam();
    if (!c || !buffer) return null;
    const bas0 = Math.max(0, (opt && opt.bas) || 0);
    const s = c.createBufferSource();
    s.buffer = buffer;
    s.connect(c.destination);
    s.start(0, bas0);
    return {
      baglam: c,
      baslangic: c.currentTime - bas0,
      durdur() { try { s.stop(); } catch (_) { /* zaten durdu */ } s.disconnect(); },
    };
  }

  return {
    AZAMI_BAYT, ORNEK_HIZI, HEDEF_RMS_DB, TEPE_DB, KAYNAK, TARZLAR, MIME_TUR, KABUL, METIN, DESEN, WHOOSH,
    mulberry32, zamanlama, doku, olayPlani, EFEKT_TUR, sentezHam, sentezKanallar, sentezle,
    olcum, limitle, normalizeEt, karistir, soldur, uyarla, kanallar,
    sihir, dosyaDenetle, kullaniciSes, tutulacakOrnek, hazirla, yeniBuffer, baglam, oynat,
  };
});
