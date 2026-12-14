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

  /* ---------- F8 kitaplık çalgıları (saf) ---------- */
  /* davul: perdesi f0+f1'den f0'a inen sinüs gövde (sert / yumuşak / tok davul aynı çekirdek) */
  function davul(K, at, sr, g, f0, f1, dk, sn) {
    const n = K[0].length, pg = panK(K, 0);
    let ph = 0;
    for (let k = 0; k < sn * sr && at + k < n; k++) {
      const t = k / sr;
      ph += 2 * Math.PI * (f0 + f1 * Math.exp(-t * 30)) / sr;
      yaz(K, pg, at + k, Math.sin(ph) * Math.exp(-t * dk) * Math.min(1, t / 0.001) * g);
    }
  }
  /* el çırpma: üç kısa gürültü patlaması + kuyruk (yüksek geçiren fark süzgeci) */
  function alkis(K, at, sr, g, rnd) {
    const n = K[0].length, pg = panK(K, 0.1);
    let once = 0;
    for (let k = 0; k < 0.25 * sr && at + k < n; k++) {
      const t = k / sr, x = rnd() * 2 - 1, y = x - once;
      once = x;
      const tp = t < 0.022 ? Math.exp(-((t % 0.011) * 260)) : Math.exp(-(t - 0.022) * 20);
      yaz(K, pg, at + k, y * tp * 0.6 * g);
    }
  }
  function rim(K, at, sr, g) {
    const n = K[0].length, pg = panK(K, -0.15);
    for (let k = 0; k < 0.08 * sr && at + k < n; k++) {
      const t = k / sr;
      yaz(K, pg, at + k, (Math.sin(2 * Math.PI * 1700 * t) * Math.exp(-t * 90) * 0.6 + Math.sin(2 * Math.PI * 820 * t) * Math.exp(-t * 60) * 0.5) * g);
    }
  }
  function marakas(K, at, sr, g, rnd, pan) {
    const n = K[0].length, pg = panK(K, pan);
    let once = 0;
    for (let k = 0; k < 0.09 * sr && at + k < n; k++) {
      const t = k / sr, x = rnd() * 2 - 1;
      yaz(K, pg, at + k, (x - once) * Math.min(1, t / 0.012) * Math.exp(-t * 45) * g);
      once = x;
    }
  }
  /* telli (Karplus-Strong): tohumlu gürültüyle dolan gecikme hattı, ortalama süzgeçle söner */
  function telli(K, at, sr, len, f, g, pan, rnd, sonum) {
    const n = K[0].length, pg = panK(K, pan), L = Math.max(2, Math.round(sr / f)), d = new Float32Array(L);
    let o = 0;
    for (let i = 0; i < L; i++) { const x = rnd() * 2 - 1; o += 0.5 * (x - o); d[i] = o; }
    let p = 0;
    for (let k = 0; k < len && at + k < n; k++) {
      const q = p + 1 === L ? 0 : p + 1, y = d[p];
      d[p] = sonum * 0.5 * (d[p] + d[q]);
      p = q;
      yaz(K, pg, at + k, y * Math.min(1, (len - k) / (0.02 * sr)) * g);
    }
  }
  /* FM: piyano (oran 1) ve çan (oran 3,5) — dizin zamanla söner, tını yumuşar */
  function fm(K, at, sr, len, f, g, pan, oran, dizin, dk, idk) {
    const n = K[0].length, pg = panK(K, pan), wc = 2 * Math.PI * f / sr, wm = wc * oran;
    for (let k = 0; k < len && at + k < n; k++) {
      const t = k / sr;
      const v = Math.sin(wc * k + dizin * Math.exp(-t * idk) * Math.sin(wm * k)) * Math.exp(-t * dk);
      yaz(K, pg, at + k, v * Math.min(1, t / 0.002, (len - k) / (0.03 * sr)) * g);
    }
  }
  /* testere lead: iki ayrık testere + tek kutuplu alçak geçiren + gecikmeli vibrato */
  function testere(K, at, sr, len, f, g, pan, kesim) {
    const n = K[0].length, pg = panK(K, pan), a = 1 - Math.exp(-2 * Math.PI * kesim / sr);
    let p1 = 0, p2 = 0.37, y = 0;
    for (let k = 0; k < len && at + k < n; k++) {
      const t = k / sr, vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t / 0.3);
      p1 = (p1 + f * vib / sr) % 1; p2 = (p2 + f * 1.006 * vib / sr) % 1;
      y += a * (2 * p1 + 2 * p2 - 2 - y);
      yaz(K, pg, at + k, y * 0.5 * Math.min(1, t / 0.01, (len - k) / (0.04 * sr)) * (0.7 + 0.3 * Math.exp(-t * 3)) * g);
    }
  }
  function alt(K, at, sr, len, f, g) {
    const n = K[0].length, pg = panK(K, 0), w = 2 * Math.PI * f / sr;
    for (let k = 0; k < len && at + k < n; k++) {
      const t = k / sr;
      yaz(K, pg, at + k, (Math.sin(w * k) + 0.15 * Math.sin(2 * w * k)) * Math.min(1, t / 0.006, (len - k) / (0.03 * sr)) * g);
    }
  }
  /* yaylı pad: kanal başına ±7 sent ayrık testereler, yavaş açılan zarf, 1,6 kHz alçak geçiren */
  function yayli(K, at, sr, len, notalar, g) {
    const n = K[0].length, a = 1 - Math.exp(-2 * Math.PI * 1600 / sr);
    for (let c = 0; c < K.length; c++) {
      const sent = K.length === 1 ? 0 : (c ? 7 : -7), fs = notalar.map(m => hz(m + sent / 100) / sr), ph = notalar.map((_, j) => (j * 0.29 + c * 0.5) % 1), k0 = K[c];
      let y = 0;
      for (let k = 0; k < len && at + k < n; k++) {
        let x = 0;
        for (let j = 0; j < fs.length; j++) { ph[j] += fs[j]; if (ph[j] >= 1) ph[j] -= 1; x += 2 * ph[j] - 1; }
        y += a * (x - y);
        k0[at + k] += y * Math.min(1, k / (0.4 * sr), (len - k) / (0.3 * sr)) * g;
      }
    }
  }
  /* plak cızırtısı: seyrek tohumlu tıkırtılar + çok alçak hışırtı (yalnız lo-fi) */
  function cizirti(K, at, sr, len, g, rnd) {
    const n = K[0].length;
    let tik = 0, h = 0;
    for (let k = 0; k < len && at + k < n; k++) {
      const r = rnd();
      if (r < 6 / sr) tik = (rnd() * 2 - 1);
      h += 0.05 * ((rnd() * 2 - 1) - h);
      const v = (tik + h * 0.6) * g;
      tik *= 0.82;
      for (let c = 0; c < K.length; c++) K[c][at + k] += v;
    }
  }

  /* ---------- F8 telifsiz müzik kitaplığı: 8 parça, hepsi bu motorda SMC tarafından bestelenir (indirme yok) ----------
     Desen: 16 adımlık ölçü; 'x' tam, 'o' yarım kazanç, '.' boş. yurume: ölçü başına akor kökü (dizi derecesi).
     Parça temposu, filmin bpm'inin ×½/×1/×2'si içinden aralığa en yakını: vuruşlar filmin ızgarasına kilitli kalır. */
  const P = (o) => Object.freeze(o);
  const PARCALAR = Object.freeze([
    P({ id: 'lofi', ad: { tr: 'Lo-fi Kahve', en: 'Lo-fi Coffee' }, ruh: { tr: 'Rahat ve sıcak; anlatım, ürün tanıtımı', en: 'Relaxed and warm; storytelling, product intros' },
      bpm: [70, 90], minor: false, yurume: [0, 5, 1, 4], yedili: true, swing: 0.2, cizirti: true,
      kick: { tur: 'yumusak', d: 'x.....x...x.....' }, trampet: { tur: 'rim', d: '....x.......x...' }, hat: { tur: 'marakas', d: 'x.o.x.o.x.o.x.o.' },
      bas: { tur: 'alt', d: 'x.........x.....' }, akor: { tur: 'piyano', d: 'x.......o.......' }, melodi: { tur: 'can', d: '......x.....x...' } }),
    P({ id: 'kurumsal', ad: { tr: 'Kurumsal Yükseliş', en: 'Corporate Rise' }, ruh: { tr: 'İyimser ve temiz; şirket, hizmet, duyuru', en: 'Upbeat and clean; company, service, announcements' },
      bpm: [108, 124], minor: false, yurume: [0, 4, 5, 3], yedili: false, swing: 0,
      kick: { tur: 'sert', d: 'x...x...x...x...' }, trampet: { tur: 'alkis', d: '....x.......x...' }, hat: { tur: 'hat', d: '..x...x...x...x.' },
      bas: { tur: 'testere', d: 'x.x.x.x.x.x.x.x.' }, akor: { tur: 'arp', d: 'x.x.x.x.x.x.x.x.' }, melodi: { tur: 'piyano', d: 'x.....x.....x...' } }),
    P({ id: 'ambient', ad: { tr: 'Ambient Ufuk', en: 'Ambient Horizon' }, ruh: { tr: 'Sakin ve geniş; teknoloji, sağlık, düşündüren anlatım', en: 'Calm and wide; tech, wellness, reflective stories' },
      bpm: [60, 80], minor: false, yurume: [0, 3, 5, 3], yedili: true, swing: 0,
      kick: null, trampet: null, hat: { tur: 'marakas', d: '........x.......' },
      bas: { tur: 'alt', d: 'x...............' }, akor: { tur: 'yayli', d: 'x...............' }, melodi: { tur: 'can', d: 'x.......x...x...' } }),
    P({ id: 'synthwave', ad: { tr: 'Synthwave Gece', en: 'Synthwave Night' }, ruh: { tr: 'Retro ve parlak; oyun, teknoloji, gece kampanyası', en: 'Retro and bright; gaming, tech, night campaigns' },
      bpm: [96, 112], minor: true, yurume: [0, 5, 2, 6], yedili: false, swing: 0,
      kick: { tur: 'sert', d: 'x...x...x...x...' }, trampet: { tur: 'snare', d: '....x.......x...' }, hat: { tur: 'hat', d: 'xoxoxoxoxoxoxoxo' },
      bas: { tur: 'testere', d: 'xoxoxoxoxoxoxoxo', oktav: true }, akor: { tur: 'yayli', d: 'x...............' }, melodi: { tur: 'lead', d: 'x..x..x...x.x...' } }),
    P({ id: 'akustik', ad: { tr: 'Akustik Gün', en: 'Acoustic Day' }, ruh: { tr: 'Doğal ve samimi; yaşam tarzı, yeme içme, aile işletmesi', en: 'Natural and friendly; lifestyle, food, family business' },
      bpm: [88, 108], minor: false, yurume: [0, 4, 5, 3], yedili: false, swing: 0.12,
      kick: { tur: 'yumusak', d: 'x.......x.......' }, trampet: { tur: 'rim', d: '....x.......x...' }, hat: { tur: 'marakas', d: 'x.x.x.x.x.x.x.x.' },
      bas: { tur: 'alt', d: 'x.......x.......' }, akor: { tur: 'strum', d: 'x..x..x.x..x..x.' }, melodi: { tur: 'telli', d: '..........x.x...' } }),
    P({ id: 'sinematik', ad: { tr: 'Sinematik Doruk', en: 'Cinematic Peak' }, ruh: { tr: 'Güçlü ve dramatik; lansman, fragman, büyük haber', en: 'Powerful and dramatic; launches, trailers, big news' },
      bpm: [80, 100], minor: true, yurume: [0, 5, 2, 6], yedili: false, swing: 0,
      kick: { tur: 'tok', d: 'x.....x.x.......' }, trampet: null, hat: null,
      bas: { tur: 'alt', d: 'x.......x.......' }, akor: { tur: 'yayli', d: 'x...............' }, melodi: { tur: 'piyano', d: 'xoxoxoxoxoxoxoxo' } }),
    P({ id: 'minimal', ad: { tr: 'Minimal Teknoloji', en: 'Minimal Tech' }, ruh: { tr: 'Odaklı ve modern; SaaS, veri, uygulama tanıtımı', en: 'Focused and modern; SaaS, data, app demos' },
      bpm: [116, 128], minor: true, yurume: [0, 0, 5, 6], yedili: false, swing: 0,
      kick: { tur: 'sert', d: 'x...x...x...x...' }, trampet: { tur: 'rim', d: '..x..x....x..x..' }, hat: { tur: 'hat', d: '..x...x...x...x.' },
      bas: { tur: 'telli', d: 'x..x..x.x..x..x.' }, akor: null, melodi: { tur: 'can', d: 'x.....x.....x...' } }),
    P({ id: 'pop', ad: { tr: 'Enerjik Pop', en: 'Energetic Pop' }, ruh: { tr: 'Hızlı ve coşkulu; indirim, etkinlik, Reels kancası', en: 'Fast and lively; sales, events, Reels hooks' },
      bpm: [118, 132], minor: false, yurume: [5, 3, 0, 4], yedili: false, swing: 0,
      kick: { tur: 'sert', d: 'x...x...x...x...' }, trampet: { tur: 'alkis', d: '....x.......x...' }, hat: { tur: 'hat', d: 'x.x.x.x.x.x.x.xo' },
      bas: { tur: 'testere', d: 'x..x..x.x..x..x.' }, akor: { tur: 'piyano', d: '..x...x...x...x.' }, melodi: { tur: 'lead', d: 'x.x...x.x.x.....' } }),
  ]);
  const PARCA = Object.freeze(Object.fromEntries(PARCALAR.map(p => [p.id, p])));
  const parcaGecerli = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(PARCA, id);
  /* bölüm dokusu (kitaplık): duruşta yalnız akor, çözülmede seyrek, kurulumda melodi yarım, dorukta tam + zil */
  function parcaDoku(b) {
    switch (b) {
      case 'stop': return { kick: 0, trampet: 0, hat: 0, bas: 0, akor: 1, melodi: 0, zil: false };
      case 'resolve': return { kick: 2, trampet: 0, hat: 0, bas: 1, akor: 1, melodi: 0, zil: false };
      case 'build': return { kick: 1, trampet: 1, hat: 2, bas: 1, akor: 1, melodi: 2, zil: false };
      case 'peak': return { kick: 1, trampet: 1, hat: 1, bas: 1, akor: 1, melodi: 1, zil: true };
      default: return { kick: 1, trampet: 1, hat: 1, bas: 1, akor: 1, melodi: 1, zil: false };
    }
  }
  /* parcaCarpan(filmBpm, aralik) → ×½ / ×1 / ×2 içinden aralığa en yakını (eşitlikte ×1 öncelikli) */
  function parcaCarpan(F, ar) {
    let c = 1, en = Infinity;
    for (const x of [1, 0.5, 2]) {
      const t = F * x, u = t < ar[0] ? ar[0] - t : t > ar[1] ? t - ar[1] : 0;
      if (u < en - 1e-9) { en = u; c = x; }
    }
    return c;
  }
  const sonrakiAdim = (d, j) => { for (let q = 1; q <= 16; q++) if (d[(j + q) % 16] !== '.') return q; return 16; };

  /* parcaPlani(film, id, {sure}) → { bpm, vurusSn, sure, tarz, parca, carpan, adimSn, ton, minor, olaylar } — saf, belirlenimli.
     Müzik olayları 'p_*' türünde ve saniye cinsinden (sn); efektler (whoosh/hit) olayPlani'nden aynen alınır. */
  function parcaPlani(film, id, opt) {
    const R = PARCA[id];
    const Z = zamanlama(film, opt), S = Z.sahneler;
    const c = parcaCarpan(Z.bpm, R.bpm), adimSn = 60 / (Z.bpm * c) / 4;
    const tohum = ozet(String((film && film.baslik) || 'smc') + '|' + id);
    const ton = TONLAR[tohum % TONLAR.length], olcek = R.minor ? MINOR : MAJOR;
    const derece = d => ton + olcek[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const rnd = mulberry32(tohum);
    const motif = [];
    for (let j = 0; j < 32; j++) motif.push([0, 2, 4, 7, 4, 2, 1, 5][Math.floor(rnd() * 8)]);
    const akorDer = R.yedili ? [0, 2, 4, 6] : [0, 2, 4];
    const olaylar = [];
    const adimSay = Math.ceil(Z.sure / adimSn - 1e-9);
    let si = 0, onceSi = -1, arpN = 0;
    for (let k = 0; k < adimSay; k++) {
      const v = k / 4 / c;
      while (si < S.length - 1 && v >= S[si].bit - 1e-9) si++;
      const s = S[si] || { bolum: 'build' }, g = parcaDoku(s.bolum), ilk = si !== onceSi;
      onceSi = si;
      const j = k % 16, olcu = Math.floor(k / 16), kok = R.yurume[olcu % R.yurume.length];
      const t = k * adimSn + (R.swing && j % 4 === 2 ? R.swing * adimSn : 0);
      const ekle = (tur, ek) => olaylar.push(Object.assign({ tur, adim: k, vurus: v, t }, ek));
      const kat = ch => (ch === 'x' ? 1 : ch === 'o' ? 0.55 : 0);
      const boy = (d) => sonrakiAdim(d, j) * adimSn;
      if (ilk && g.zil && R.kick) ekle('p_crash', { kazanc: 0.22 });
      if (R.kick && g.kick && (g.kick !== 2 || j === 0) && kat(R.kick.d[j])) ekle('p_kick', { ses: R.kick.tur, kazanc: 0.9 * kat(R.kick.d[j]) });
      if (R.trampet && g.trampet && kat(R.trampet.d[j])) ekle('p_trampet', { ses: R.trampet.tur, kazanc: 0.5 * kat(R.trampet.d[j]) });
      if (R.hat && g.hat && (g.hat === 1 || j % 4 === 0) && kat(R.hat.d[j])) ekle('p_hat', { ses: R.hat.tur, kazanc: 0.16 * kat(R.hat.d[j]) * (0.85 + 0.3 * rnd()), pan: j % 8 < 4 ? 0.25 : -0.25 });
      if (R.bas && g.bas && kat(R.bas.d[j])) {
        const okt = R.bas.oktav && R.bas.d[j] === 'o' ? 12 : 0;
        ekle('p_bas', { ses: R.bas.tur, nota: derece(kok) - 12 + okt, sn: boy(R.bas.d) * 0.92, kazanc: 0.32 * (R.bas.d[j] === 'o' && !okt ? 0.6 : 1) });
      }
      if (R.akor && g.akor && kat(R.akor.d[j])) {
        const notalar = akorDer.map(d => derece(kok + d) + 12), sn = R.akor.tur === 'yayli' ? 16 * adimSn : boy(R.akor.d);
        if (R.akor.tur === 'arp') { const m = notalar[arpN % notalar.length] + 12; arpN++; ekle('p_akor', { ses: 'arp', nota: m, sn: sn * 0.95, kazanc: 0.13 * kat(R.akor.d[j]), pan: arpN % 2 ? 0.3 : -0.3 }); }
        else ekle('p_akor', { ses: R.akor.tur, notalar, sn, kazanc: (R.akor.tur === 'yayli' ? 0.035 : 0.09) * kat(R.akor.d[j]) });
      }
      if (R.melodi && g.melodi && (g.melodi === 1 || olcu % 2 === 1) && kat(R.melodi.d[j])) {
        ekle('p_melodi', { ses: R.melodi.tur, nota: derece(kok + motif[k % 32]) + 24, sn: Math.min(boy(R.melodi.d), 8 * adimSn), kazanc: 0.15 * kat(R.melodi.d[j]), pan: 0.12 });
      }
    }
    /* plak cızırtısı 4 sn'lik dilimler: tek dev olay dilimli sentezin bütçesini (ana iş parçacığı) aşmasın */
    if (R.cizirti) for (let t = 0; t < Z.sure; t += 4) olaylar.push({ tur: 'p_cizirti', adim: 0, vurus: 0, t, sn: Math.min(4, Z.sure - t), kazanc: 0.02 });
    const ef = olayPlani(film, opt).olaylar.filter(o => EFEKT_TUR.has(o.tur));
    return { bpm: Z.bpm, vurusSn: Z.vurusSn, sure: Z.sure, tarz: 'parca:' + id, parca: id, carpan: c, adimSn, ton, minor: R.minor, olaylar: olaylar.concat(ef) };
  }

  /* olayCal(o, M, E, sr, vs, rnd) — tek olayı yazar; döner: yaklaşık işlem maliyeti (örnek × ses). */
  function olayCal(o, M, E, sr, vs, rnd) {
    const i = Math.round(o.t * sr), L = sn => Math.max(1, Math.round(sn * sr));
    switch (o.tur) {
      case 'kick': kick(M, i, sr, o.kazanc); return 0.3 * sr;
      case 'snare': snare(M, i, sr, o.kazanc, rnd); return 0.2 * sr;
      case 'hat': hat(M, i, sr, o.kazanc, rnd, false, 0.25); return 0.05 * sr;
      case 'crash': hat(M, i, sr, o.kazanc, rnd, true, 0); return 0.5 * sr;
      case 'kabar': kabar(M, i, sr, Math.round(o.sure * vs * sr), o.kazanc, rnd); return o.sure * vs * sr;
      case 'bas': bas(M, i, sr, Math.round(o.sure * vs * sr), hz(o.nota - 12), o.kazanc); return o.sure * vs * sr;
      case 'arp': arp(M, i, sr, Math.round(o.sure * vs * sr), hz(o.nota), o.kazanc, o.pan); return o.sure * vs * sr;
      case 'pad': pad(M, i, sr, Math.round(o.sure * vs * sr), o.notalar, o.kazanc); return 6 * o.sure * vs * sr;
      case 'whoosh': whoosh(E, i, sr, Math.max(1, Math.round(o.sure * sr)), o.perde, o.kazanc, rnd); return o.sure * sr;
      case 'hit': hit(E, i, sr, o.kazanc, rnd); return 0.7 * sr;
      case 'p_kick':
        if (o.ses === 'yumusak') davul(M, i, sr, o.kazanc * 0.9, 50, 60, 10, 0.3);
        else if (o.ses === 'tok') davul(M, i, sr, o.kazanc * 1.1, 62, 45, 4.5, 0.9);
        else davul(M, i, sr, o.kazanc, 46, 105, 8, 0.35);
        return 0.6 * sr;
      case 'p_trampet':
        if (o.ses === 'alkis') alkis(M, i, sr, o.kazanc, rnd);
        else if (o.ses === 'rim') rim(M, i, sr, o.kazanc * 0.7);
        else snare(M, i, sr, o.kazanc, rnd);
        return 0.25 * sr;
      case 'p_crash': hat(M, i, sr, o.kazanc, rnd, true, 0); return 0.5 * sr;
      case 'p_hat':
        if (o.ses === 'marakas') marakas(M, i, sr, o.kazanc * 1.2, rnd, o.pan); else hat(M, i, sr, o.kazanc, rnd, false, o.pan);
        return 0.09 * sr;
      case 'p_bas': {
        const f = hz(o.nota);
        if (o.ses === 'testere') bas(M, i, sr, L(o.sn), f, o.kazanc * 0.9);
        else if (o.ses === 'telli') telli(M, i, sr, L(o.sn), f * 2, o.kazanc * 1.4, 0, rnd, 0.995);
        else alt(M, i, sr, L(o.sn), f, o.kazanc * 1.3);
        return o.sn * sr;
      }
      case 'p_akor': {
        if (o.ses === 'arp') { telli(M, i, sr, L(o.sn), hz(o.nota), o.kazanc * 1.6, o.pan, rnd, 0.996); return o.sn * sr; }
        if (o.ses === 'yayli') { yayli(M, i, sr, L(o.sn), o.notalar, o.kazanc); return 2 * o.notalar.length * o.sn * sr; }
        if (o.ses === 'strum') { o.notalar.forEach((m, q) => telli(M, i + Math.round(q * 0.012 * sr), sr, L(o.sn), hz(m), o.kazanc * 1.5, (q - 1) * 0.25, rnd, 0.997)); return o.notalar.length * o.sn * sr; }
        o.notalar.forEach((m, q) => fm(M, i, sr, L(o.sn), hz(m), o.kazanc, (q - 1) * 0.2, 1, 1.8, 2.5, 6));
        return o.notalar.length * o.sn * sr;
      }
      case 'p_melodi': {
        const f = hz(o.nota);
        if (o.ses === 'can') fm(M, i, sr, L(Math.max(o.sn, 1.2)), f, o.kazanc * 0.8, o.pan, 3.5, 2.5, 1.8, 3);
        else if (o.ses === 'lead') testere(M, i, sr, L(o.sn), f, o.kazanc * 0.7, o.pan, 2600);
        else if (o.ses === 'telli') telli(M, i, sr, L(o.sn), f, o.kazanc * 1.6, o.pan, rnd, 0.997);
        else fm(M, i, sr, L(o.sn), f, o.kazanc, o.pan, 1, 1.8, 2.5, 6);
        return o.sn * sr;
      }
      case 'p_cizirti': cizirti(M, i, sr, L(o.sn), o.kazanc, rnd); return o.sn * sr;
      default: return 0;
    }
  }

  /* hamKur / hamBitir: sentezHam'in ortak başı ve sonu (eşzamanlı ve dilimli sürüm bit bit aynı sonucu verir). */
  function hamKur(film, opt) {
    opt = opt || {};
    const sr = opt.ornekHizi || ORNEK_HIZI, kanal = opt.kanal === 1 ? 1 : 2;
    const parca = parcaGecerli(opt.parca) ? opt.parca : null;
    const plan = parca ? parcaPlani(film, parca, opt) : olayPlani(film, opt);
    const n = Math.max(1, Math.round(plan.sure * sr));
    const yeni = () => Array.from({ length: kanal }, () => new Float32Array(n));
    const rnd = mulberry32(ozet(parca ? 'ses|' + parca + '|' + String((film && film.baslik) || 'smc') + '|' + n : 'ses|' + plan.ton + '|' + plan.tarz + '|' + n));
    return { sr, n, plan, M: yeni(), E: yeni(), rnd };
  }
  function hamBitir(h) {
    const { M, E, n } = h;
    const r = rmsLin(M);
    if (r > 1e-9) { const g = dbLin(-20) / r; for (const k of M) for (let j = 0; j < n; j++) k[j] *= g; }
    /* efekt tepesi −6 dBFS: müzik tepesinin (~−1…−2 dBFS) birkaç dB altında, sınırlayıcıyı zorlamadan duyulur */
    const te = Math.pow(10, olcum(E).tepeDb / 20);
    if (te > 1e-9) { const g = dbLin(-6) / te; for (const k of E) for (let j = 0; j < n; j++) k[j] *= g; }
    return { muzik: M, efekt: E, ornekHizi: h.sr, n, plan: h.plan };
  }

  /* sentezHam(film, {ornekHizi=48000, kanal=2, sure, parca}) → { muzik: Float32Array[], efekt: Float32Array[], ornekHizi, n, plan }
     Saf (Node'da çalışır). parca yok ya da 'oto' → tarza göre otomatik müzik (F6 davranışı, değişmedi); parca ∈ PARCALAR →
     kitaplık parçası. Müzik RMS'i −20 dBFS'e getirilir (efektler ona göre ~8 dB alçakta); söndürme/normalize yok. */
  function sentezHam(film, opt) {
    const h = hamKur(film, opt), vs = h.plan.vurusSn;
    for (const o of h.plan.olaylar) olayCal(o, h.M, h.E, h.sr, vs, h.rnd);
    return hamBitir(h);
  }
  /* sentezHamDilimli(film, opt) → Promise — aynı sonuç; ~1,5 M örnek-işlemde bir setTimeout(0) ile ana iş parçacığına nefes
     aldırır (60 sn film tek parça ~0,5 sn bloklardı). opt.sinyal (AbortSignal) iptal eder (kod 'iptal'). */
  function sentezHamDilimli(film, opt) {
    opt = opt || {};
    let h;
    try { h = hamKur(film, opt); } catch (x) { return Promise.reject(x); }
    const ol = h.plan.olaylar, vs = h.plan.vurusSn, BUTCE = 1.5e6;
    let i = 0;
    return new Promise((ok, red) => {
      const adim = () => {
        if (opt.sinyal && opt.sinyal.aborted) { red(hataYap('iptal')); return; }
        try {
          let m = 0;
          while (i < ol.length && m < BUTCE) m += olayCal(ol[i++], h.M, h.E, h.sr, vs, h.rnd) * h.M.length;
          if (i < ol.length) { setTimeout(adim, 0); return; }
          ok(hamBitir(h));
        } catch (x) { red(x); }
      };
      adim();
    });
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

  /* sentezKanallar(film, opt) → Float32Array[] — müzik + efekt karışık, açılış/söndürme, normalize (saf).
     opt.parca: kitaplık parçası (yoksa otomatik). opt.seslendirme: seslendirmeYerlestir sonucu (müzik alçalır, ses eklenir). */
  function sentezKanallar(film, opt) {
    opt = opt || {};
    return miksBitir(sentezHam(film, opt), opt);
  }
  /* miksBitir(ham, opt) — sentezHam çıktısını karıştırır; seslendirme yoksa F6 ile bit bit aynı yol. */
  function miksBitir(h, opt) {
    const sv = opt.seslendirme && opt.seslendirme.ses && opt.seslendirme.ses.length ? opt.seslendirme : null;
    if (sv && sv.zarf) zarfUygula(h.muzik, sv.zarf);
    const K = karistir(h.muzik, h.efekt, opt);
    soldur(K, h.ornekHizi, { girisSn: 0.003, cikisSn: cikisSn(h.plan.sure) });
    if (sv) sesEkle(K, sv.ses, opt.sesDuzeyi);
    return normalizeEt(K, { ornekHizi: h.ornekHizi, hedefRmsDb: opt.hedefRmsDb, tepeDb: opt.tepeDb });
  }
  /* sentezKanallarDilimli(film, opt) → Promise<Float32Array[]> — sentezKanallar ile aynı sonuç, ana iş parçacığını bloklamaz. */
  function sentezKanallarDilimli(film, opt) {
    opt = opt || {};
    return sentezHamDilimli(film, opt).then(h => miksBitir(h, opt));
  }

  /* sentezle(film, {ornekHizi=48000, kanal=2, sure, muzikDuzeyi=1, efektDuzeyi=1, parca}) → Promise<AudioBuffer> */
  function sentezle(film, opt) {
    opt = opt || {};
    return new Promise((ok, red) => {
      try { ok(yeniBuffer(sentezKanallar(film, opt), opt.ornekHizi || ORNEK_HIZI)); } catch (x) { red(x && x.kod ? x : hataYap('destek')); }
    });
  }

  /* ---------- F8 parça dinleme örneği (eşzamanlı; Dinle tıklamasının içinde çağrılır) ---------- */
  const ORNEK_ON = new Map();
  /* ornekFilm(id) → kitaplık parçasının ya da otomatik tarzın tanıtım filmi: kanca 2 ölçü + doruk 4 ölçü (~9 sn) */
  function ornekFilm(id, tarz, sn) {
    const R = PARCA[id];
    const bpm = R ? Math.round((R.bpm[0] + R.bpm[1]) / 2) : 112;
    const B = Math.max(4, Math.round((sn || 9) / (60 / bpm)));
    const a = Math.max(2, Math.round(B / 3));
    return { baslik: 'ornek', bpm, tarz: TARZLAR.includes(tarz) ? tarz : 'kinetik', sahneler: [{ vurus: a, bolum: 'hook' }, { vurus: B - a, bolum: 'peak' }] };
  }
  /* ornek(id, {sn=9, ornekHizi=24000, tarz}) → Float32Array[] (normalize, söndürmeli); id 'oto' → tarza göre otomatik müzik.
     Önbellekli (id + tarz başına bir kez hesaplanır). Ağ isteği yok. */
  function ornek(id, opt) {
    opt = opt || {};
    const pid = parcaGecerli(id) ? id : 'oto';
    const sr = opt.ornekHizi || 24000, sn = clamp(Number(opt.sn) || 9, 3, 12);
    const anahtar = pid + '|' + (pid === 'oto' ? opt.tarz || '' : '') + '|' + sr + '|' + sn;
    if (ORNEK_ON.has(anahtar)) return ORNEK_ON.get(anahtar);
    const f = ornekFilm(pid, opt.tarz, sn);
    const h = sentezHam(f, { ornekHizi: sr, kanal: 2, parca: pid === 'oto' ? null : pid, sure: sn });
    const K = karistir(h.muzik, h.efekt, { efektDuzeyi: 0.6 });
    soldur(K, sr, { girisSn: 0.01, cikisSn: 1.2 });
    const out = normalizeEt(K, { ornekHizi: sr });
    if (ORNEK_ON.size > 12) ORNEK_ON.delete(ORNEK_ON.keys().next().value);
    ORNEK_ON.set(anahtar, out);
    return out;
  }

  /* ---------- F8 seslendirme: zaman sıkıştırma, yerleştirme, müziği alçaltma (saf) ---------- */
  /* sikistir(k, sr, oran) → Float32Array — WSOLA; perdeyi korur, süreyi oran kadar kısaltır (oran ≤ 1 → aynen döner). */
  function sikistir(x0, sr, r) {
    const L = x0.length;
    const N = 2 * Math.round(sr * 0.015), H = N / 2, D = Math.round(sr * 0.008);
    if (!(r > 1) || L < 4 * N) return x0;
    const M2 = Math.floor(L / r), y = new Float32Array(M2 + N), ws = new Float32Array(M2 + N), w = new Float32Array(N);
    for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    let once = 0;
    for (let k = 0; k * H < M2; k++) {
      const ideal = Math.min(L - N, Math.round(k * H * r));
      let p = ideal;
      if (k > 0) {
        let en = -Infinity;
        const dogal = once + H;
        for (let d = -D; d <= D; d += 2) {
          const q = ideal + d;
          if (q < 0 || q + N > L || dogal + N > L) continue;
          let c = 0, e = 1e-9;
          for (let j = 0; j < N; j += 4) { c += x0[dogal + j] * x0[q + j]; e += x0[q + j] * x0[q + j]; }
          const s = c / Math.sqrt(e);
          if (s > en) { en = s; p = q; }
        }
      }
      const o = k * H;
      for (let j = 0; j < N && o + j < y.length; j++) { y[o + j] += x0[p + j] * w[j]; ws[o + j] += w[j]; }
      once = p;
    }
    const out = new Float32Array(M2);
    for (let i = 0; i < M2; i++) out[i] = ws[i] > 1e-3 ? y[i] / ws[i] : y[i];
    return out;
  }
  /* hizUyar(kaynakSn, yerSn) → hızlandırma oranı (1 = gerek yok; en çok 1,15 — daha hızlısı doğal duyulmaz) */
  function hizUyar(kaynakSn, yerSn) {
    const r = Math.min(1.15, kaynakSn / Math.max(0.5, yerSn - 0.4));
    return r > 1.02 ? r : 1;
  }
  function yenidenOrnekle(k, a, b) {
    if (!(a > 0) || a === b) return k;
    const n = Math.max(1, Math.round(k.length * b / a)), out = new Float32Array(n), s = a / b;
    for (let i = 0; i < n; i++) { const t = i * s, j = Math.floor(t), f = t - j; out[i] = (k[j] || 0) * (1 - f) + (k[j + 1] || 0) * f; }
    return out;
  }
  /* etkinRms(k) → konuşulan bölümün RMS'i (20 ms çerçevelerden en güçlüsünün −20 dB üstündekiler) */
  function etkinRms(k, sr) {
    const F = Math.max(64, Math.round(sr * 0.02)), cer = [];
    for (let i = 0; i + F <= k.length; i += F) { let t = 0; for (let j = 0; j < F; j++) t += k[i + j] * k[i + j]; cer.push(t / F); }
    if (!cer.length) return 0;
    const esik = Math.max(...cer) * 0.01;
    let t = 0, n = 0;
    for (const e of cer) if (e >= esik) { t += e; n++; }
    return n ? Math.sqrt(t / n) : 0;
  }
  /* seslendirmeYerlestir(klipler[{bas sn, K: Float32Array[] | buffer: AudioBuffer, ornekHizi?, bit? sn}], {ornekHizi, kanal, n, hedefDb=-16, alcaltDb=-10})
     → { ses: Float32Array[], zarf: Float32Array, sure: [{bas, bit, oran}] } — her klip sahnesinin başında; sığmazsa (bit verildiyse)
     WSOLA ile en çok ×1,15 hızlanır; yine sığmazsa kesilmez, üst üste binmesin diye sonraki klibe kadar söndürülür.
     zarf: müzik kazancı (1 → konuşmada alcaltDb), 0,1 sn önden, 80 ms iniş / 350 ms çıkış yumuşak rampalar. */
  function seslendirmeYerlestir(klipler, opt) {
    opt = opt || {};
    const sr = opt.ornekHizi || ORNEK_HIZI, kanal = opt.kanal === 1 ? 1 : 2, n = Math.max(1, Math.round(opt.n || 1));
    const ses = Array.from({ length: kanal }, () => new Float32Array(n)), maske = new Uint8Array(n), bilgi = [];
    const liste = (klipler || []).filter(k => k && Number.isFinite(k.bas)).slice().sort((a, b) => a.bas - b.bas);
    for (let q = 0; q < liste.length; q++) {
      const kl = liste[q];
      let K = kl.K ? kanallar(kl.K) : kanallar(kl.buffer);
      if (!K.length || !K[0].length) continue;
      const ksr = kl.ornekHizi || (kl.buffer && kl.buffer.sampleRate) || sr;
      K = K.map(k => yenidenOrnekle(k, ksr, sr));
      const bas = Math.max(0, Math.round(kl.bas * sr));
      if (bas >= n) continue;
      let oran = 1;
      if (Number.isFinite(kl.bit) && kl.bit > kl.bas) {
        oran = hizUyar(K[0].length / sr, kl.bit - kl.bas);
        if (oran > 1) K = K.map(k => sikistir(k, sr, oran));
      }
      const r = etkinRms(K[0], sr), g = r > 1e-6 ? clamp(dbLin(Number.isFinite(opt.hedefDb) ? opt.hedefDb : -16) / r, 0.25, 4) : 1;
      const sonraki = q + 1 < liste.length ? Math.round(liste[q + 1].bas * sr) : n;
      /* E: klibin yazılabileceği son nokta (sonraki klip ya da film sonu). Klip E'den uzunsa son 40 ms söner — tık yok. */
      const len = Math.min(K[0].length, n - bas), sinir = Math.max(bas + 1, sonraki) - bas, E = Math.min(sinir, n - bas);
      const sol = Math.max(1, Math.min(Math.round(sr * 0.04), E)), kes = K[0].length > E;
      for (let c = 0; c < kanal; c++) {
        const k = K[K.length === 1 ? 0 : Math.min(c, K.length - 1)], o = ses[c];
        for (let i = 0; i < len; i++) {
          let v = k[i] * g;
          if (i >= E) break;
          if (kes && i > E - sol) v *= (E - i) / sol;
          o[bas + i] += v;
        }
      }
      const son = bas + Math.min(len, E);
      for (let i = bas; i < son; i++) maske[i] = 1;
      bilgi.push({ bas: bas / sr, bit: son / sr, oran, sigmadi: K[0].length > sinir + Math.round(sr * 0.05) });
    }
    return { ses, zarf: alcaltmaZarfi(maske, sr, Number.isFinite(opt.alcaltDb) ? opt.alcaltDb : -10), sure: bilgi };
  }
  /* alcaltmaZarfi(maske, sr, db) → Float32Array kazanç; konuşmadan 0,1 sn önce inmeye başlar (iki yönlü tek kutuplu süzgeç) */
  function alcaltmaZarfi(m, sr, db) {
    const n = m.length, z = new Float32Array(n), alt0 = dbLin(db), on = Math.round(sr * 0.1);
    let kalan = 0;
    for (let i = n - 1; i >= 0; i--) { if (m[i]) kalan = on; else if (kalan > 0) kalan--; z[i] = m[i] || kalan > 0 ? alt0 : 1; }
    const ai = 1 - Math.exp(-1 / (sr * 0.08 / 3)), ac = 1 - Math.exp(-1 / (sr * 0.35 / 3));
    let y = 1;
    for (let i = 0; i < n; i++) { const t = z[i]; y += (t < y ? ai : ac) * (t - y); z[i] = y; }
    return z;
  }
  function zarfUygula(K, z) {
    for (const k of K) { const L = Math.min(k.length, z.length); for (let i = 0; i < L; i++) k[i] *= z[i]; }
  }
  function sesEkle(K, S, duzey) {
    const g = Number.isFinite(duzey) ? Math.max(0, duzey) : 1;
    for (let c = 0; c < K.length; c++) {
      const s = S[S.length === 1 ? 0 : Math.min(c, S.length - 1)], o = K[c], L = Math.min(o.length, s.length);
      for (let i = 0; i < L; i++) o[i] += s[i] * g;
    }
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

  /* hazirla(film, {kaynak: 'sentez'|'dosya'|'yok', parca, dosya: kullaniciSes sonucu ya da AudioBuffer, muzikDuzeyi, efektDuzeyi,
     seslendirme: klipler[{bas, bit, K|buffer}], ornekHizi, kanal, sure, sinyal}) → Promise<AudioBuffer|null>
     'yok' → null (sessiz MP4; seslendirme de eklenmez). 'sentez' → parça (ya da otomatik) dilimli sentezlenir.
     'dosya' → kullanıcı müziği + filmin whoosh/hit efektleri. Seslendirme varsa müzik konuşma altında ~10 dB alçalır. */
  async function hazirla(film, opt) {
    opt = opt || {};
    const kaynak = KAYNAK.includes(opt.kaynak) ? opt.kaynak : 'sentez';
    if (kaynak === 'yok') return null;
    const klip = Array.isArray(opt.seslendirme) && opt.seslendirme.length ? opt.seslendirme : null;
    try {
      if (kaynak === 'sentez') {
        const sr = opt.ornekHizi || ORNEK_HIZI;
        const n = Math.max(1, Math.round(zamanlama(film, opt).sure * sr));
        const sv = klip ? seslendirmeYerlestir(klip, { ornekHizi: sr, kanal: opt.kanal === 1 ? 1 : 2, n }) : null;
        const K = await sentezKanallarDilimli(film, Object.assign({}, opt, { seslendirme: sv }));
        return yeniBuffer(K, sr);
      }
      const kaynakBuf = opt.dosya && opt.dosya.buffer ? opt.dosya.buffer : opt.dosya;
      const muzik = kanallar(kaynakBuf);
      if (!muzik.length) throw hataYap('bos');
      const sr = (kaynakBuf && kaynakBuf.sampleRate) || opt.ornekHizi || ORNEK_HIZI;
      const h = sentezHam(film, { ornekHizi: sr, kanal: muzik.length === 1 ? 1 : 2, sure: opt.sure || (muzik[0].length / sr) });
      const M = normalizeEt(muzik, { ornekHizi: sr, hedefRmsDb: -20 });
      const sv = klip ? seslendirmeYerlestir(klip, { ornekHizi: sr, kanal: M.length === 1 ? 1 : 2, n: M[0].length }) : null;
      if (sv) zarfUygula(M, sv.zarf);
      const K = karistir(M, h.efekt, opt);
      if (sv) sesEkle(K, sv.ses, opt.sesDuzeyi);
      return yeniBuffer(normalizeEt(K, { ornekHizi: sr }), sr);
    } catch (x) { throw x && x.kod ? x : hataYap('destek'); }
  }

  /* ---------- önizleme çalma (YALNIZ kullanıcı jestinde) ---------- */
  let calma = null;
  /* baglam() → AudioContext | null. Tıklama işleyicisinin içinde, await'ten ÖNCE eşzamanlı çağırın (iOS). */
  function baglam() {
    const C = kok.AudioContext || kok.webkitAudioContext;
    if (!C) return null;
    if (!calma || calma.state === 'closed') calma = new C();
    /* 'suspended' ve iOS'un 'interrupted' durumu: ikisi de jestte sürdürülür */
    if (calma.state !== 'running' && typeof calma.resume === 'function') {
      const p = calma.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
    return calma;
  }
  /* mevcutBaglam() → çalışan bağlam ya da null — YENİ bağlam kurmaz (jest dışı otomatik oynatma için). */
  function mevcutBaglam() { return calma && calma.state === 'running' ? calma : null; }
  /* oynat(buffer | Float32Array[], {bas=0, sessiz=false, baglam, ornekHizi}) → { durdur(), sessiz(v), bitince(fn), baglam, baslangic } | null
     Jest içinde çağrılmalı (opt.baglam verilmezse baglam() kurar/sürdürür). GainNode yalnız destekleniyorsa kullanılır. */
  function oynat(buffer, opt) {
    opt = opt || {};
    const c = opt.baglam || baglam();
    if (!c || !buffer) return null;
    let buf = buffer;
    if (Array.isArray(buffer)) {
      if (!buffer.length || typeof c.createBuffer !== 'function') return null;
      const sr = opt.ornekHizi || ORNEK_HIZI;
      buf = c.createBuffer(buffer.length, buffer[0].length, sr);
      for (let k = 0; k < buffer.length; k++) buf.getChannelData(k).set(buffer[k]);
    }
    const bas0 = Math.max(0, opt.bas || 0);
    const s = c.createBufferSource();
    s.buffer = buf;
    const g = typeof c.createGain === 'function' ? c.createGain() : null;
    if (g) { g.gain.value = opt.sessiz ? 0 : 1; s.connect(g); g.connect(c.destination); } else s.connect(c.destination);
    let bitti = false, cb = null;
    s.onended = () => { bitti = true; if (cb) cb(); };
    s.start(0, bas0);
    return {
      baglam: c,
      baslangic: c.currentTime - bas0,
      sessiz(v) {
        if (!g) return;
        try { g.gain.setTargetAtTime(v ? 0 : 1, c.currentTime, 0.015); } catch (_) { g.gain.value = v ? 0 : 1; }
      },
      bitince(fn) { cb = fn; if (bitti && fn) fn(); },
      durdur() { cb = null; try { s.stop(); } catch (_) { /* zaten durdu */ } s.disconnect(); if (g) g.disconnect(); },
    };
  }

  return {
    AZAMI_BAYT, ORNEK_HIZI, HEDEF_RMS_DB, TEPE_DB, KAYNAK, TARZLAR, MIME_TUR, KABUL, METIN, DESEN, WHOOSH,
    mulberry32, zamanlama, doku, olayPlani, EFEKT_TUR, sentezHam, sentezHamDilimli, sentezKanallar, sentezKanallarDilimli, sentezle,
    olcum, limitle, normalizeEt, karistir, soldur, uyarla, kanallar,
    sihir, dosyaDenetle, kullaniciSes, tutulacakOrnek, hazirla, yeniBuffer, baglam, mevcutBaglam, oynat,
    PARCALAR, parcaGecerli, parcaPlani, parcaCarpan, ornek, sikistir, hizUyar, seslendirmeYerlestir, alcaltmaZarfi,
  };
});
