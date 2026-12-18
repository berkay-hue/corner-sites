/* aivideo-disa.js — SmcAvDisa: SMC-AV v1 filmini cihazda dışa aktarır (MP4/WebM + SRT/VTT altyazı + kapak JPEG). Ağ yok.
   - matris(env, {oran, kalite, zorla, ses}) → özellik matrisi: VideoEncoder H.264 (avc1.640028 → 4d0028 → 42e01f; 1080p, olmazsa
     720p), AudioEncoder AAC-LC 48 kHz stereo, MediaRecorder MP4/WebM. yol: 'webcodecs' | 'webcodecs-sessiz' |
     'mediarecorder-mp4' | 'mediarecorder-webm' | 'yok'. MP4 içinde Opus asla seçilmez.
   - WebCodecs yolu (gerçek zamandan hızlı): her kare SmcAvMotor.ciz ile gizli tuvale çizilir → VideoFrame → VideoEncoder
     (2 sn'de bir anahtar kare, kuyruk ≤ 6 / iOS ≤ 2); ses SmcAvSes.hazirla → AudioData (1024 örnek) → AudioEncoder (AAC);
     AivideoMux faststart MP4 yazar, AivideoMux.incele ile öz-denetim (moov, süre). 25 MB üstü → bir kez %80 bit hızıyla.
   - MediaRecorder yedeği (gerçek zamanlı): canvas.captureStream(0) + requestFrame; ses AudioContext → MediaStreamDestination.
     Sayfa gizlenince kayıt duraklar (gorunurluk geri çağrısı arayüze "sayfa açık kalsın" bandını açtırır).
   - AbortController ile iptal, ilerleme(oran, asama) geri çağrısı. AudioContext yalnız tıklamada (SmcAvSes.baglam()).
   - Altyazı: sahne sınırlarıyla SRT/VTT; metin SmcAvSema.metin ile temizlenir ('-->', satır sonu, bidi, sıfır genişlik).
   Klasik <script defer> ile yüklenir (palet, sema, motor, mux, ses SONRA bu dosya); tek genel ad window.SmcAvDisa.
   Node testinde module.exports (yalnız saf fonksiyonlar).
   F11: özel sahne (tur 'ozel') kareleri her kareden önce SmcAvSahne.kare ile beklenir (ozelAl); gelmeyen kare şablonla çizilir.
   F11c: ozelAl paralel + önden okuma + hazirBekle + onden (disaDurum); MediaRecorder yolunda uyarilar 'gercek_zaman' (UYARI_METIN). */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const api = node ? kur(kok, require('./aivideo-sema.js')) : kur(kok, kok.SmcAvSema);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvDisa) kok.SmcAvDisa = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok, Sema) {
  'use strict';

  const FPS = 30;
  const ANAHTAR_SN = 2;
  const SINIR = 25e6;
  const AZAMI_BIT = 8e6;
  const ASGARI_BIT = 5e5;
  const SES_BIT = 128000;
  const SES_PARCA = 1024;
  const AAC_ONCU = 1024;          // AAC-LC kodlayıcı ön dolgusu (örnek): MP4 ses izine edts/elst media_time olarak yazılır
  const AVC = Object.freeze(['avc1.640028', 'avc1.4d0028', 'avc1.42e01f']);
  const AAC = Object.freeze({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2 });
  const MR_MP4 = Object.freeze(['video/mp4;codecs=avc1,mp4a', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4']);
  const MR_WEBM = Object.freeze(['video/webm;codecs=vp9,opus', 'video/webm']);
  const OLCU = Object.freeze({ '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] });
  const SATIR_KAR = 42;
  const YOLLAR = Object.freeze(['webcodecs', 'webcodecs-sessiz', 'mediarecorder-mp4', 'mediarecorder-webm', 'yok']);

  /* F11c: dışa aktarma uyarı metinleri [TR, EN] — arayüz (aivideo.js) DISA_UYARI'da yoksa buradan okur */
  const UYARI_METIN = Object.freeze({
    gercek_zaman: Object.freeze(['Tarayıcın hızlı dışa aktarmayı desteklemiyor; video gerçek zamanlı kaydediliyor, bu sekmeyi açık tut.',
      'Your browser does not support fast export; the video is being recorded in real time, keep this tab open.']),
  });

  const hataYap = (kod, neden) => { const e = new Error('aivideo-disa: ' + kod); e.kod = kod; if (neden) e.neden = neden; return e; };
  const cift = n => { const v = Math.max(2, Math.round(n)); return v % 2 ? v - 1 : v; };

  /* olcu(oran, kalite) → {w, h} — 1080 (kısa kenar) ya da 720; her zaman çift. */
  function olcu(oran, kalite) {
    const o = OLCU[oran] || OLCU['9:16'];
    let w = o[0], h = o[1];
    if (Number(kalite) === 720) { const k = 720 / Math.min(w, h); w *= k; h *= k; }
    return { w: cift(w), h: cift(h) };
  }

  /* bitHizi(sureSn) → video bit hızı (bps): min(8 Mbps, 25 MB·8 / süre · 0,9) */
  function bitHizi(sureSn) {
    const s = Number(sureSn);
    if (!(s > 0)) return AZAMI_BIT;
    return Math.max(ASGARI_BIT, Math.round(Math.min(AZAMI_BIT, SINIR * 8 / s * 0.9)));
  }

  /* yenidenKodla(boyut, bit, deneme) → {tekrar:true, bitHizi} yalnız ilk denemede 25 MB aşılırsa (%80 bit hızı). */
  function yenidenKodla(boyut, bit, deneme) {
    if (Number(boyut) > SINIR && !(Number(deneme) > 0)) return { tekrar: true, bitHizi: Math.max(ASGARI_BIT, Math.round(Number(bit) * 0.8)) };
    return { tekrar: false };
  }

  /* yolSec({avc, aac, mr:{mp4, webm}}, {ses=true, zorla}) → {yol, mime?, uyarilar[]} — saf karar. */
  function yolSec(d, o) {
    d = d || {}; o = o || {};
    const ses = o.ses !== false, mr = d.mr || {};
    const mrYol = mr.mp4 ? { yol: 'mediarecorder-mp4', mime: mr.mp4, uyarilar: [] }
      : mr.webm ? { yol: 'mediarecorder-webm', mime: mr.webm, uyarilar: ['webm'] } : null;
    if (o.zorla === 'mediarecorder' && mrYol) return mrYol;
    if (d.avc) {
      if (d.aac || !ses) return { yol: 'webcodecs', uyarilar: [] };
      if (mr.mp4) return { yol: 'mediarecorder-mp4', mime: mr.mp4, uyarilar: ['aac_yok'] };
      return { yol: 'webcodecs-sessiz', uyarilar: ['ses_eklenemedi'] };
    }
    return mrYol || { yol: 'yok', uyarilar: [] };
  }

  async function avcBul(VE, ol) {
    for (const codec of AVC) {
      try {
        const r = await VE.isConfigSupported({ codec, width: ol.w, height: ol.h, bitrate: AZAMI_BIT, framerate: FPS, avc: { format: 'avc' } });
        if (r && r.supported) return codec;
      } catch (_) { /* bu profil yok */ }
    }
    return null;
  }

  function ortam() {
    const C = kok.HTMLCanvasElement;
    return {
      VideoEncoder: kok.VideoFrame ? kok.VideoEncoder : undefined,
      AudioEncoder: kok.AudioData ? kok.AudioEncoder : undefined,
      MediaRecorder: kok.MediaRecorder,
      canvasAkis: !!(C && C.prototype && typeof C.prototype.captureStream === 'function' && kok.MediaStream),
    };
  }

  /* matris(env?, {oran, kalite, zorla, ses}) → Promise<{yol, mime, avc, aac, mr, olcu, kalite, uyarilar}> */
  async function matris(env, opt) {
    env = env || ortam(); opt = opt || {};
    const kalite = Number(opt.kalite) === 720 ? 720 : 1080;
    const d = { avc: null, aac: false, mr: { mp4: null, webm: null }, olcu: olcu(opt.oran, kalite), kalite, uyarilar: [] };
    const VE = env.VideoEncoder;
    if (VE && typeof VE.isConfigSupported === 'function') {
      d.avc = await avcBul(VE, d.olcu);
      if (!d.avc && kalite !== 720) {
        const o7 = olcu(opt.oran, 720), c = await avcBul(VE, o7);
        if (c) { d.avc = c; d.olcu = o7; d.kalite = 720; d.uyarilar.push('kalite_720'); }
      }
    }
    const AE = env.AudioEncoder;
    if (AE && typeof AE.isConfigSupported === 'function') {
      try { const r = await AE.isConfigSupported(Object.assign({ bitrate: SES_BIT }, AAC)); d.aac = !!(r && r.supported); } catch (_) { d.aac = false; }
    }
    const MR = env.MediaRecorder;
    if (MR && typeof MR.isTypeSupported === 'function' && env.canvasAkis !== false) {
      const tip = t => { try { return !!MR.isTypeSupported(t); } catch (_) { return false; } };
      /* Düz 'video/mp4' yalnız tarayıcı MP4'e Opus koyamıyorsa kabul (Opus-MP4 sosyal ağlarda reddedilir). */
      const opusMp4 = tip('video/mp4;codecs=opus') || tip('video/mp4;codecs=avc1,opus');
      d.mr.mp4 = MR_MP4.find(t => tip(t) && (t !== 'video/mp4' || !opusMp4)) || null;
      d.mr.webm = MR_WEBM.find(tip) || null;
    }
    const y = yolSec(d, { zorla: opt.zorla, ses: opt.ses });
    d.yol = y.yol; d.mime = y.mime || null; d.uyarilar = d.uyarilar.concat(y.uyarilar);
    /* F11c: gerçek zamanlı kayıt yolu kullanıcıya açıkça söylenir (UYARI_METIN.gercek_zaman, TR/EN) */
    if (d.yol.indexOf('mediarecorder') === 0) d.uyarilar.push('gercek_zaman');
    return d;
  }

  /* ---------- altyazı ---------- */
  function temizle(s) {
    return Sema.metin(String(s == null ? '' : s), 200).replace(/-{2,}\s*>/g, '→').trim();
  }
  function satirBol(m) {
    if (m.length <= SATIR_KAR) return [m];
    const orta = m.length / 2;
    let en = -1;
    for (let i = 0; i < m.length; i++) if (m[i] === ' ' && (en < 0 || Math.abs(i - orta) < Math.abs(en - orta))) en = i;
    return en < 0 ? [m] : [m.slice(0, en), m.slice(en + 1)];
  }
  function sahneYazisi(s) {
    const p = (s.satirlar || []).slice();
    if (!p.length && Array.isArray(s.dugumler)) p.push(s.dugumler.map(x => x && x.e).filter(Boolean).join(' → '));
    if (!p.length && Array.isArray(s.kartlar)) p.push(s.kartlar.map(x => x && x.b).filter(Boolean).join(' · '));
    return p.join(' ');
  }
  /* cueler(film, fps=30) → [{bas, son (sn), satirlar[]}] — boş sahneler atlanır. */
  function cueler(film, fps) {
    fps = fps || FPS;
    if (!film || !Array.isArray(film.sahneler) || !film.sahneler.length || !(film.bpm > 0)) return [];
    const K = Sema.sahneKareleri(film, fps), out = [];
    film.sahneler.forEach((s, i) => {
      const m = temizle(sahneYazisi(s));
      if (m) out.push({ bas: K[i].bas / fps, son: (K[i].bas + K[i].kare) / fps, satirlar: satirBol(m) });
    });
    return out;
  }
  const iki = n => (n < 10 ? '0' : '') + n;
  function zamanKod(sn, ayrac) {
    const ms = Math.max(0, Math.round(Number(sn) * 1000));
    const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60), k = ms % 1000;
    return iki(h) + ':' + iki(m % 60) + ':' + iki(s % 60) + ayrac + (k < 100 ? (k < 10 ? '00' : '0') : '') + k;
  }
  const srtKac = s => s.replace(/</g, '‹').replace(/>/g, '›');
  const vttKac = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function srt(film, fps) {
    return cueler(film, fps).map((c, i) => (i + 1) + '\n' + zamanKod(c.bas, ',') + ' --> ' + zamanKod(c.son, ',') + '\n'
      + c.satirlar.map(srtKac).join('\n') + '\n').join('\n');
  }
  function vtt(film, fps) {
    const c = cueler(film, fps);
    return 'WEBVTT\n\n' + c.map((x, i) => (i + 1) + '\n' + zamanKod(x.bas, '.') + ' --> ' + zamanKod(x.son, '.') + '\n'
      + x.satirlar.map(vttKac).join('\n') + '\n').join('\n');
  }
  const cueBul = (c, t) => { for (const x of c) if (t >= x.bas && t < x.son) return x; return null; };

  /* ---------- dosya adı, boyut, WAV ---------- */
  const TR_HARF = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  /* tohum (F10): aynı başlığın varyasyonları karışmasın diye video adına eklenir: baslik-t<36 tabanı>.mp4; yoksa ad eskisi gibi */
  function dosyaAdi(baslik, uzanti, tohum) {
    let s = String(baslik == null ? '' : baslik).replace(/İ/g, 'i').replace(/I/g, 'i').toLocaleLowerCase('en-US');
    s = s.replace(/[çğıöşüâîû]/g, h => TR_HARF[h]).normalize('NFKD').replace(/[̀-ͯ]/g, '');
    s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '');
    const u = String(uzanti || '').replace(/[^a-z0-9]/gi, '').slice(0, 5).toLocaleLowerCase('en-US');
    const t = Number.isInteger(tohum) && tohum >= 0 && tohum <= 0xffffffff ? '-t' + tohum.toString(36) : '';
    return (s || 'ai-video') + t + (u ? '.' + u : '');
  }
  function boyutYaz(b, dil) {
    const n = Math.max(0, Number(b) || 0), en = dil === 'en';
    const v = n >= 1e6 ? [n / 1e6, 'MB'] : [n / 1e3, 'KB'];
    const s = (Math.round(v[0] * 10) / 10).toFixed(1);
    return (en ? s : s.replace('.', ',')) + ' ' + v[1];
  }
  /* wavYap(kanallar: Float32Array[], ornekHizi) → ArrayBuffer (16 bit PCM, iç içe) */
  function wavYap(K, sr) {
    K = (K || []).slice(0, 2);
    const ch = Math.max(1, K.length), n = K.length ? K[0].length : 0, veri = n * ch * 2;
    const ab = new ArrayBuffer(44 + veri), v = new DataView(ab);
    const yaz = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    yaz(0, 'RIFF'); v.setUint32(4, 36 + veri, true); yaz(8, 'WAVE'); yaz(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    yaz(36, 'data'); v.setUint32(40, veri, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
      const x = Math.max(-1, Math.min(1, K.length ? K[c][i] || 0 : 0));
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2;
    }
    return ab;
  }
  function ios(nav) {
    nav = nav || kok.navigator || {};
    const ua = String(nav.userAgent || '');
    return /iPad|iPhone|iPod/.test(ua) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  }

  /* dusukBellek(nav) → iOS ya da navigator.deviceMemory ≤ 4 GB ise true (ses kırpma, akışlı parça, 720p varsayılanı). */
  function dusukBellek(nav) {
    nav = nav || kok.navigator || {};
    const m = Number(nav.deviceMemory);
    return ios(nav) || (m > 0 && m <= 4);
  }
  /* varsayilanKalite({ios, dusuk, sureSn}) → '720' | '1080': iOS her zaman 720p; düşük bellekte 60 sn üstü film 720p. */
  function varsayilanKalite(o) {
    o = o || {};
    if (o.ios) return '720';
    if (o.dusuk && Number(o.sureSn) > 60) return '720';
    return '1080';
  }
  /* yayinMetni(film, {en, sinir=2200, pay=24}) → paylaşım metni: film.aciklama (yoksa sahne yazıları) + boş satır +
     #etiketler. sinir − pay karakteri (kod noktası) aşmaz; pay "AI ile üretildi" etiketine yer bırakır. Kısaltma kelime
     sınırında "…" ile; etiketler sığmazsa sondan düşer. */
  function yayinMetni(film, o) {
    o = o || {};
    const sinir = Math.max(40, (Number(o.sinir) || 2200) - (o.pay == null ? 24 : Math.max(0, Number(o.pay) || 0)));
    const uz = x => Array.from(x).length;
    const kes = (x, n) => {
      if (uz(x) <= n) return x;
      const a = Array.from(x).slice(0, Math.max(1, n - 1)).join('');
      const b = a.lastIndexOf(' ');
      return (b > n * 0.6 ? a.slice(0, b) : a).replace(/[\s.,;:!?·→-]+$/u, '') + '…';
    };
    const tek = x => String(x == null ? '' : x).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/[ \t]+/g, ' ').trim();
    film = film || {};
    let govde = tek(film.aciklama);
    if (!govde && Array.isArray(film.sahneler)) {
      govde = film.sahneler.map(x => tek(sahneYazisi(x || {}))).filter(Boolean).join('\n');
    }
    if (!govde) govde = tek(film.baslik);
    const et = [], gor = new Set();
    for (const x of Array.isArray(film.etiketler) ? film.etiketler : []) {
      const e = String(x == null ? '' : x).replace(/^[#\s]+/, '').replace(/[\s#]+/gu, '').replace(/[^\p{L}\p{N}_]/gu, '');
      const k = e.toLocaleLowerCase(o.en ? 'en' : 'tr');
      if (e && !gor.has(k)) { gor.add(k); et.push('#' + e); }
    }
    let etM = et.join(' ');
    while (et.length && uz(etM) > Math.floor(sinir / 3)) { et.pop(); etM = et.join(' '); }
    const ek = etM ? '\n\n' + etM : '';
    return kes(govde, sinir - uz(ek)) + ek;
  }

  /* ---------- çizim ---------- */
  function tuval(w, h) {
    const d = kok.document;
    if (d && typeof d.createElement === 'function') { const c = d.createElement('canvas'); c.width = w; c.height = h; return c; }
    if (typeof kok.OffscreenCanvas === 'function') return new kok.OffscreenCanvas(w, h);
    throw hataYap('destek');
  }
  function yuvarlak(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
    ctx.fill();
  }
  /* altyaziCiz(…, taban?) — taban: kutunun alt kenarı (varsayılan güvenli alan altının %10 üstü; alttaki büyük logo bunu yukarı iter) */
  function altyaziCiz(ctx, cue, w, h, M, taban) {
    if (!cue) return;
    const G = M.guvenliAlan(w, h), fs = Math.round(Math.min(w, h) * 0.042), lh = Math.round(fs * 1.3), pad = Math.round(fs * 0.6);
    ctx.save();
    ctx.font = '600 ' + fs + 'px "Manrope", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const gen = Math.min(G.w, Math.max.apply(null, cue.satirlar.map(s => ctx.measureText(s).width)) + pad * 2);
    const yuk = cue.satirlar.length * lh + pad, alt = altyaziTaban(G, taban), x = G.x + (G.w - gen) / 2, y = alt - yuk;
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    yuvarlak(ctx, x, y, gen, yuk, Math.round(fs * 0.35));
    ctx.fillStyle = '#ffffff';
    cue.satirlar.forEach((s, i) => ctx.fillText(s, x + gen / 2, y + pad / 2 + lh * i + lh / 2, G.w - pad * 2));
    ctx.restore();
  }
  /* ---------- logo yerleşimi (F9A) ----------
     Önizleme (aivideo.js), kapak ve dışa aktarma AYNI logoKutu/logoCiz'i kullanır (WYSIWYG).
     ayar {boyut: güvenli alan genişliğinin %'si 8–40 (varsayılan 20), konum: sol-alt|sag-alt|sol-ust|sag-ust (varsayılan sol-alt)}.
     Yükseklik tavanı boyutla büyür: %20 → güvenli alan yüksekliğinin %8'i (F9 öncesi görünüm), %40 → %25.
     Üst köşedeki logo motorun üst öğelerinin altına iner: SmcAvMotor.ustBosluk(film, sag) → paketin üst süsü (paket.ustYuk),
     sağ üstte "Temsili veri" rozeti, uc_adim çubukları. Pay film boyunca sabittir (logo zıplamaz).
     Alttaki logo altyazı bandına uzanırsa yakılan altyazı logonun üstüne kalkar (kareCiz). */
  const LOGO_KONUM = Object.freeze(['sol-alt', 'sag-alt', 'sol-ust', 'sag-ust']);
  const LOGO_BOYUT = Object.freeze({ min: 8, max: 40, varsayilan: 20 });
  /* Rozet yüksekliği motordan okunur (SmcAvMotor.ROZET_YUK); motor yoksa aynı değer: px·1,9, px = u·2,6 (u = kısa kenar / 100) */
  const rozetYuk = () => { const M = kok.SmcAvMotor; return M && typeof M.ROZET_YUK === 'number' ? M.ROZET_YUK : 2.6 * 1.9; };
  const ALTYAZI_PAY = 0.1;        // altyazı kutusunun alt kenarı: güvenli alan altının G.h·%10 üstü

  /* logoAyar(x) → {boyut, konum} — güvenilmez (IndexedDB) değer; eksik/bozuk alan varsayılana düşer (F9 öncesi kayıtlar ayarsız) */
  function logoAyar(x) {
    const a = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    const b = typeof a.boyut === 'number' && isFinite(a.boyut) ? Math.round(a.boyut) : LOGO_BOYUT.varsayilan;
    return { boyut: Math.min(LOGO_BOYUT.max, Math.max(LOGO_BOYUT.min, b)), konum: LOGO_KONUM.indexOf(a.konum) >= 0 ? a.konum : 'sol-alt' };
  }
  /* logoTavan(boyut) → güvenli alan yüksekliğinin oranı: %8–20 doğrusal (20 → 0,08), %20–40 → 0,08…0,25 */
  const logoTavan = b => (b <= 20 ? 0.004 * b : 0.08 + (b - 20) * 0.0085);
  /* rozetVar(film) → filmde "Temsili veri" rozetli (kaynaksız grafikli) sahne var mı */
  const rozetVar = film => !!(film && Array.isArray(film.sahneler) && film.sahneler.some(s => s && s.grafik && !s.grafik.kaynakli));

  /* logoKutu({w, h, G?}, bmpW, bmpH, ayar, {rozet, ustYuk}?) → {x, y, w, h, konum} | null — saf; kutu her zaman güvenli alanın içinde.
     G verilmezse SmcAvMotor.guvenliAlan(w, h). ustYuk (u biriminde) verilirse iki üst konumda da logo o kadar aşağı iner;
     verilmezse eski kural: yalnız sağ üstte, rozet varsa rozetin altına. */
  function logoKutu(ol, bw, bh, ayar, sec) {
    bw = Number(bw); bh = Number(bh);
    if (!ol || !(bw > 0) || !(bh > 0) || !isFinite(bw) || !isFinite(bh)) return null;
    const W = Number(ol.w), H = Number(ol.h);
    if (!(W > 0) || !(H > 0)) return null;
    const G = ol.G || kok.SmcAvMotor.guvenliAlan(W, H), A = logoAyar(ayar), u = Math.min(W, H) / 100;
    const oran = bw / bh;
    let lw = G.w * A.boyut / 100, lh = lw / oran;
    const tavan = G.h * logoTavan(A.boyut);
    if (lh > tavan) { lh = tavan; lw = lh * oran; }
    if (lw > G.w) { lw = G.w; lh = lw / oran; }
    const sag = A.konum.indexOf('sag') === 0, ust = A.konum.slice(-3) === 'ust';
    let y = ust ? G.y : G.y + G.h - lh;
    if (ust && sec && typeof sec.ustYuk === 'number' && isFinite(sec.ustYuk)) y = G.y + u * Math.max(0, sec.ustYuk);
    else if (ust && sag && sec && sec.rozet) y = G.y + u * (rozetYuk() + 1);
    if (y + lh > G.y + G.h) y = G.y + G.h - lh;
    return { x: sag ? G.x + G.w - lw : G.x, y, w: lw, h: lh, konum: A.konum };
  }
  /* altyaziTaban(G, taban?) → altyazı kutusunun alt kenarı; taban yalnız varsayılandan yukarıdaysa (küçükse) geçerli */
  function altyaziTaban(G, taban) {
    const v = G.y + G.h - G.h * ALTYAZI_PAY;
    return typeof taban === 'number' && isFinite(taban) && taban < v ? Math.max(G.y, taban) : v;
  }
  /* logoCiz(ctx, bmp, w, h, film, ayar) → kutu | null — önizleme ve kareCiz ortak çizim */
  function logoCiz(ctx, L, w, h, film, ayar) {
    if (!L || !L.width || !L.height) return null;
    const M = kok.SmcAvMotor, sag = logoAyar(ayar).konum.indexOf('sag') === 0;
    const ustYuk = M && typeof M.ustBosluk === 'function' ? M.ustBosluk(film, sag) : undefined;
    const k = logoKutu({ w, h }, L.width, L.height, ayar, { rozet: rozetVar(film), ustYuk });
    if (!k) return null;
    try { ctx.drawImage(L, k.x, k.y, k.w, k.h); } catch (_) { /* logo çizilemedi */ }
    return k;
  }

  /* F11 — ozelAl(film, t, w, h, d?) → Promise<{ [ozelId]: ImageBitmap } | null>: bu karede çizilecek özel sahne karelerini kabuktan
     (SmcAvSahne.kare) bekler. Özel sahne yoksa null. Gelmeyen kare haritada olmaz → motor o sahneyi şablonla çizer (hata → şablon).
     Bitmap'lerin sahibi host'tur (önbellek/LRU): burada kapatılmaz.
     F11c (§3.4): aynı karenin ≤2 sahnesi paralel (Promise.all). d = disaDurum() (dışa aktarma) verilirse: sahnenin ilk karesinden
     önce hazirBekle(id, SURE.ac+SURE.hazir) ('yedek' → sahnenin tümü şablon), kalan ≤ ONDEN_KARE karede sonraki özel sahne
     onden ile açılır, önden okuma (tek sahne t+1..t+4, geçişte sahne başına ≤3; havuz dolunca durur), kuyruk dolu yüzünden
     gelen null hata değildir (DOLU_BEKLE ms sonra yeniden), gelmeyen her kare d.yedekKare'ye sayılır. */
  const ONDEN_KARE = FPS * 3, ILERI_TEK = 4, ILERI_GECIS = 3, DOLU_BEKLE = 50, DOLU_DENEME = 40;
  const fn = (H, ad) => !!(H && typeof H[ad] === 'function');
  async function kareAl(H, x, w, h) {
    for (let n = 0; ; n++) {
      const dl = fn(H, 'dolu') && H.dolu();
      let b = null;
      try { b = await H.kare(x.id, x.t, w, h); } catch (_) { b = null; }
      if (b || !dl || n >= DOLU_DENEME || (fn(H, 'durum') && H.durum(x.id) === 'yedek')) return b || null;
      await bekle(DOLU_BEKLE);
    }
  }
  /* disaDurum(film) → dışa aktarma boyunca özel sahne durumu; bitir() canlı iframe sınırını geri verir, yedek kare sayısını yazar */
  function disaDurum(film) {
    const H = kok.SmcAvSahne, S = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    const d = { sahne: new Map(), onden: new Set(), yedekKare: 0, K: null, onceki: null, bitti: false };
    if (!S.some(s => s && s.tur === 'ozel')) return d;
    d.K = Sema.sahneKareleri(film, FPS);
    if (fn(H, 'aktif')) { d.onceki = H.aktif(); H.aktif(2); }
    d.bitir = () => {
      if (d.bitti) return d.yedekKare;
      d.bitti = true;
      if (d.onceki !== null && fn(H, 'aktif')) H.aktif(d.onceki);
      if (kok.console && typeof kok.console.info === 'function') kok.console.info('aivideo-disa: ' + d.yedekKare + ' kare yedekle çizildi');
      return d.yedekKare;
    };
    return d;
  }
  function ondenAc(film, H, d, k) {
    const K = d.K, S = film.sahneler;
    if (!K || !fn(H, 'onden')) return;
    let i = 0;
    while (i + 1 < K.length && K[i + 1].bas <= k) i++;
    const kalan = K[i].bas + K[i].kare - k, s = S[i + 1];
    if (kalan > ONDEN_KARE || !s || s.tur !== 'ozel') return;
    const id = Sema.ozelId(s, i + 1);
    if (d.onden.has(id) || d.sahne.has(id)) return;
    d.onden.add(id);
    try { H.onden(id); } catch (_) { /* açılamadı: ilk karesinde hazirBekle */ }
  }
  function ileriOku(film, H, d, k, w, h) {
    const M = kok.SmcAvMotor, say = {};
    for (let j = 1; j <= ILERI_TEK; j++) {
      const L = M.ozelKareler(film, (k + j) / FPS, FPS), sinir = L.length > 1 ? ILERI_GECIS : ILERI_TEK;
      for (const x of L) {
        if (d.sahne.get(x.id) !== 'hazir' || (say[x.id] || 0) >= sinir) continue;
        if (fn(H, 'dolu') && H.dolu()) return;
        say[x.id] = (say[x.id] || 0) + 1;
        try { Promise.resolve(H.kare(x.id, x.t, w, h)).catch(() => {}); } catch (_) { /* önden okuma isteğe bağlı */ }
      }
    }
  }
  async function ozelAl(film, t, w, h, d) {
    const M = kok.SmcAvMotor, H = kok.SmcAvSahne;
    if (!M || typeof M.ozelKareler !== 'function') return null;
    const L = M.ozelKareler(film, t, FPS);
    if (!L.length) return null;
    const harita = {};
    if (!fn(H, 'kare')) { if (d) d.yedekKare += L.length; return harita; }
    let A = L;
    if (d) {
      const yeni = L.filter(x => !d.sahne.has(x.id));
      if (yeni.length) {
        const ms = H.SURE && H.SURE.ac > 0 && H.SURE.hazir > 0 ? H.SURE.ac + H.SURE.hazir : 10000;
        const R = await Promise.all(yeni.map(x => (fn(H, 'hazirBekle') ? Promise.resolve(H.hazirBekle(x.id, ms)).catch(() => 'yedek') : 'hazir')));
        yeni.forEach((x, i) => d.sahne.set(x.id, R[i] === 'hazir' ? 'hazir' : 'yedek'));
      }
      A = L.filter(x => d.sahne.get(x.id) === 'hazir');
    }
    const B = await Promise.all(A.map(x => kareAl(H, x, w, h)));
    A.forEach((x, i) => { if (B[i]) harita[x.id] = B[i]; });
    if (d) {
      d.yedekKare += L.length - Object.keys(harita).length;
      const k = Math.round(Number(t) * FPS);
      ileriOku(film, H, d, k, w, h);
      ondenAc(film, H, d, k);
    }
    return harita;
  }

  /* kareCiz(ctx, film, t, {w, h, logo, logoAyar, cueler, yak, ozel}) — önizlemeyle aynı: motor + logo (logoCiz) + altyazı.
     ozel: ozelAl çıktısı (dışa aktarma); yoksa motor önizleme kaynağını (ozelKaynak) kullanır. */
  function kareCiz(ctx, film, t, o) {
    const M = kok.SmcAvMotor, w = o.w, h = o.h;
    const mo = { w, h, fps: FPS };
    if (o.ozel && typeof o.ozel === 'object') mo.ozel = o.ozel;
    /* F14-6: dışa aktarmanın karesi klip kilidinden muaf (önizleme kilitliyken havuzu yalnız bu çizim düzenler) */
    const KL = kok.SmcAvKlip;
    if (KL && typeof KL.disaCiz === 'function') KL.disaCiz(() => M.ciz(ctx, film, t, mo));
    else M.ciz(ctx, film, t, mo);
    const k = logoCiz(ctx, o.logo, w, h, film, o.logoAyar);
    if (o.yak) {
      /* alttaki logo altyazı bandına uzanıyorsa altyazı logonun üstüne kalkar (u boşlukla) */
      const taban = k && k.konum.slice(-3) === 'alt' ? k.y - Math.min(w, h) / 100 : null;
      altyaziCiz(ctx, cueBul(o.cueler || [], t), w, h, M, taban);
    }
  }
  const blobAl = (cv, tur, q) => (typeof cv.convertToBlob === 'function' && !cv.toBlob
    ? cv.convertToBlob({ type: tur, quality: q })
    : new Promise((ok, red) => cv.toBlob(b => (b ? ok(b) : red(hataYap('kapak'))), tur, q)));

  /* kapak(film, {oran, kalite, sahne, logo, logoAyar, yak}) → Promise<Blob JPEG 0,9> — sahne 0 → kare 0 (kapak), diğerleri sahnenin ortası. */
  async function kapak(film, o) {
    return sirala(async () => {
      const bitir = klipKilit();
      try { return await kapakIc(film, o); } finally { bitir(); }
    });
  }
  async function kapakIc(film, o) {
    o = o || {};
    const M = kok.SmcAvMotor, ol = olcu(o.oran, o.kalite), cv = tuval(ol.w, ol.h);
    await M.fontlarHazir();
    const K = Sema.sahneKareleri(film, FPS), i = Math.max(0, Math.min(K.length - 1, Math.floor(Number(o.sahne) || 0)));
    const t = i === 0 ? 0 : (K[i].bas + Math.floor(K[i].kare / 2)) / FPS;
    const oz = await ozelAl(film, t, ol.w, ol.h);
    await klipBekle(film, t);
    kareCiz(cv.getContext('2d'), film, t, { w: ol.w, h: ol.h, logo: o.logo, logoAyar: o.logoAyar, yak: o.yak, cueler: cueler(film), ozel: oz });
    return blobAl(cv, 'image/jpeg', 0.9);
  }

  /* ---------- ortak ---------- */
  /* F14-5: gerçek video klibi (SmcAvKlip yüklüyse) bu karede hazır olsun diye beklenir (seek + seeked, zaman aşımlı; asla reddetmez).
     Modül yoksa hiçbir şey beklenmez, dışa aktarma birebir eskisi. */
  /* F14-6: dışa aktarma/kapak süresince klip kilidi — önizlemenin klipCiz'i dışa aktarmanın videolarını serbest bırakamaz.
     Döndürdüğü işlev kilidi bir kez açar (finally'de çağrılır). Modül yoksa ya da eskiyse (önbellek) hiçbir şey yapmaz. */
  /* F14-6: kapak ve aktar sırayla çalışır — ikisi aynı klip videolarını (havuz) paylaşır; biri ötekinin videosunu bırakamaz */
  let sira = Promise.resolve();
  function sirala(fn) {
    const p = sira.then(fn, fn);
    sira = p.then(() => {}, () => {});
    return p;
  }
  function klipKilit() {
    const KL = kok.SmcAvKlip;
    if (!KL || typeof KL.disaBasla !== 'function' || typeof KL.disaBitir !== 'function') return () => {};
    KL.disaBasla();
    let acik = false;
    return () => { if (acik) return; acik = true; try { KL.disaBitir(); } catch (e) { /* yok */ } };
  }
  async function klipBekle(film, t) {
    const KL = kok.SmcAvKlip;
    if (KL && typeof KL.klipHazir === 'function') await KL.klipHazir(film, t, { fps: FPS, motor: kok.SmcAvMotor });
  }
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  const iptalMi = s => !!(s && s.aborted);
  /* ver() → bir sonraki göreve bırakır. MessageChannel görevleri arka plan zamanlayıcı kısıtına (setTimeout ≥1 sn) takılmaz. */
  function ver() {
    return new Promise(r => {
      if (typeof kok.MessageChannel === 'function') {
        const m = new kok.MessageChannel();
        m.port1.onmessage = () => { m.port1.close(); r(); };
        m.port2.postMessage(0);
      } else setTimeout(r, 0);
    });
  }
  function sesKanallari(buf, sure) {
    if (!buf) return null;
    const S = kok.SmcAvSes, K = (S && S.kanallar ? S.kanallar(buf) : []).slice(0, 2);
    if (!K.length) return null;
    const sr = buf.sampleRate || 48000, n = Math.min(K[0].length, Math.round(sure * sr));
    return { K: K.map(x => x.subarray(0, n)), sr, n };
  }
  function denetle(buf, beklenenSn, sesVar) {
    const r = kok.AivideoMux.incele(buf);
    const yol = r.yollar || [], izler = r.izler || [];
    const v = izler.find(x => x.tur === 'video'), a = izler.find(x => x.tur === 'ses' || x.tur === 'audio' || x.tur === 'soun');
    const ok = yol.indexOf('moov') >= 0 && !!v && Math.abs((r.sureSn || 0) - beklenenSn) <= 0.1 + 1 / FPS && (!sesVar || !!a);
    return { ok, inceleme: r };
  }

  /* ---------- WebCodecs ---------- */
  /* kuyrukBekle(enc) — 'dequeue' olayı varsa onu bekler (1 sn güvenlik süresiyle, kapanan kodlayıcı asılı kalmasın);
     olay desteklenmiyorsa 15 ms yoklar. */
  /* sesKuyrukSiniri({ios, dusuk}) → AudioEncoder kuyruğunda bekleyen parça üst sınırı (düşük bellekte 8, yoksa 32) */
  function sesKuyrukSiniri(o) { return o && (o.ios || o.dusuk) ? 8 : 32; }
  function kuyrukBekle(enc) {
    return new Promise(ok => {
      let bitti = false, z = 0;
      const olay = 'ondequeue' in enc && typeof enc.addEventListener === 'function';
      const f = () => { if (bitti) return; bitti = true; clearTimeout(z); if (olay) enc.removeEventListener('dequeue', f); ok(); };
      if (olay) enc.addEventListener('dequeue', f);
      z = setTimeout(f, olay ? 1000 : 15);
    });
  }
  async function webcodecsBir(film, o, bit, deneme) {
    const M = kok.SmcAvMotor, Mux = kok.AivideoMux, w = o.olcu.w, h = o.olcu.h;
    const toplam = M.kareSayisi(film, FPS), sure = toplam / FPS, kareUs = 1e6 / FPS;
    const ses = o.yol === 'webcodecs' ? sesKanallari(o.ses, sure) : null;
    const mux = Mux.olustur({ video: { codec: 'avc', genislik: w, yukseklik: h, fps: FPS }, ses: ses ? { codec: 'aac', ornekHizi: ses.sr, kanal: ses.K.length, oncu: AAC_ONCU } : null });
    let hata = null, ve = null, ae = null;
    const dd = disaDurum(film);
    /* Sekme gizlenince kodlama duraklar (iOS arka planda kodlayıcıyı kapatabilir); görünür olunca sürer. */
    const belge = kok.document;
    let gizli = false, arkaplan = false, uyan = null;
    const gor = () => {
      const g = !!(belge && belge.visibilityState === 'hidden');
      if (g === gizli) return;
      gizli = g;
      if (g) arkaplan = true;
      else if (uyan) { const u = uyan; uyan = null; u(); }
      if (o.gorunurluk) o.gorunurluk(g);
    };
    const gorunurBekle = async () => {
      while (gizli && !iptalMi(o.sinyal)) {
        await new Promise(r => {
          uyan = r;
          if (o.sinyal && o.sinyal.addEventListener) o.sinyal.addEventListener('abort', r, { once: true });
        });
      }
      if (iptalMi(o.sinyal)) throw hataYap('iptal');
      if ((ve && ve.state === 'closed') || (ae && ae.state === 'closed')) throw hataYap('arkaplan');
    };
    if (belge) { belge.addEventListener('visibilitychange', gor); gor(); }
    const kapat = () => {
      if (belge) belge.removeEventListener('visibilitychange', gor);
      [ve, ae].forEach(e => { try { if (e && e.state !== 'closed') e.close(); } catch (_) { /* kapalı */ } });
      if (dd.bitir) dd.bitir();
    };
    try {
      if (ses) {
        ae = new kok.AudioEncoder({
          output: (c, meta) => {
            try {
              const b = new Uint8Array(c.byteLength); c.copyTo(b);
              const asc = meta && meta.decoderConfig && meta.decoderConfig.description;
              mux.sesEkle(b, c.timestamp, c.duration || SES_PARCA * 1e6 / ses.sr, asc || undefined);
            } catch (x) { hata = hata || x; }
          },
          error: x => { hata = hata || x; },
        });
        ae.configure({ codec: AAC.codec, sampleRate: ses.sr, numberOfChannels: ses.K.length, bitrate: SES_BIT, aac: { format: 'aac' } });
        const ch = ses.K.length, sesQ = sesKuyrukSiniri(o);
        /* tek ara tampon: AudioData kurulurken veriyi kopyalar, parça başına yeni Float32Array ayrılmaz (düşük bellek) */
        const tam = new Float32Array(SES_PARCA * ch);
        for (let i = 0; i < ses.n; i += SES_PARCA) {
          if (iptalMi(o.sinyal)) throw hataYap('iptal');
          if (gizli) await gorunurBekle();
          if (hata) throw hataYap('kodlama', hata);
          const n = Math.min(SES_PARCA, ses.n - i), d = n === SES_PARCA ? tam : tam.subarray(0, n * ch);
          for (let c = 0; c < ch; c++) d.set(ses.K[c].subarray(i, i + n), c * n);
          const ad = new kok.AudioData({ format: 'f32-planar', sampleRate: ses.sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(i * 1e6 / ses.sr), data: d });
          try { ae.encode(ad); } finally { ad.close(); }
          if (ae.encodeQueueSize > sesQ) await kuyrukBekle(ae);
        }
        await ae.flush();
        if (iptalMi(o.sinyal)) throw hataYap('iptal');
      }
      ve = new kok.VideoEncoder({
        output: (c, meta) => {
          try {
            const b = new Uint8Array(c.byteLength); c.copyTo(b);
            const avcC = meta && meta.decoderConfig && meta.decoderConfig.description;
            mux.videoEkle(b, c.timestamp, c.duration || kareUs, c.type === 'key', avcC || undefined);
          } catch (x) { hata = hata || x; }
        },
        error: x => { hata = hata || x; },
      });
      ve.configure({ codec: o.codec, width: w, height: h, bitrate: bit, framerate: FPS, avc: { format: 'avc' }, latencyMode: 'quality' });
      const cv = tuval(w, h), ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
      const qmax = o.ios ? 2 : 6, anahtar = FPS * ANAHTAR_SN, cizO = { w, h, logo: o.logo, logoAyar: o.logoAyar, yak: o.yak, cueler: cueler(film) };
      for (let k = 0; k < toplam; k++) {
        if (iptalMi(o.sinyal)) throw hataYap('iptal');
        if (gizli) await gorunurBekle();
        if (hata) throw hataYap('kodlama', hata);
        cizO.ozel = await ozelAl(film, k / FPS, w, h, dd);
        await klipBekle(film, k / FPS);
        kareCiz(ctx, film, k / FPS, cizO);
        const vf = new kok.VideoFrame(cv, { timestamp: Math.round(k * kareUs), duration: Math.round(kareUs) });
        try { ve.encode(vf, { keyFrame: k % anahtar === 0 }); } finally { vf.close(); }
        while (ve.encodeQueueSize > qmax) await kuyrukBekle(ve);
        if (k % 6 === 0) { if (o.ilerleme) o.ilerleme(k / toplam, deneme ? 'yeniden' : 'kodlama'); await ver(); }
      }
      if (gizli) await gorunurBekle();
      await ve.flush();
      if (iptalMi(o.sinyal)) throw hataYap('iptal');
      if (hata) throw hataYap('kodlama', hata);
      kapat();
      if (o.ilerleme) o.ilerleme(1, 'yaziliyor');
      const buf = mux.bitir(), d = denetle(buf, sure, !!ses);
      if (!d.ok) throw hataYap('denetim');
      if (iptalMi(o.sinyal)) throw hataYap('iptal');
      return { buf, sure, sesVar: !!ses, inceleme: d.inceleme, yedekKare: dd.yedekKare };
    } catch (x) {
      /* Sekme gizlendikten sonra kodlayıcı kendiliğinden kapanmışsa (iOS) ayrı kod: "tekrar başlat" */
      const kapanmis = arkaplan && [ve, ae].some(e => e && e.state === 'closed');
      kapat();
      if (iptalMi(o.sinyal)) throw hataYap('iptal');
      if (kapanmis && (!x || !x.kod || x.kod === 'kodlama')) throw hataYap('arkaplan', x);
      throw x && x.kod ? x : hataYap('kodlama', x);
    }
  }
  async function webcodecsAktar(film, o) {
    const M = kok.SmcAvMotor, sure = M.kareSayisi(film, FPS) / FPS;
    let bit = bitHizi(sure);
    for (let deneme = 0; ; deneme++) {
      const r = await webcodecsBir(film, o, bit, deneme);
      const k = yenidenKodla(r.buf.byteLength, bit, deneme);
      if (!k.tekrar) {
        return { blob: new Blob([r.buf], { type: 'video/mp4' }), uzanti: 'mp4', tur: 'video/mp4', boyut: r.buf.byteLength, sure: r.sure,
          sesVar: r.sesVar, bitHizi: bit, deneme, inceleme: r.inceleme, yedekKare: r.yedekKare };
      }
      bit = k.bitHizi;
      if (o.ilerleme) o.ilerleme(0, 'yeniden');
    }
  }

  /* ---------- MediaRecorder (gerçek zamanlı) ---------- */
  async function kayitAktar(film, o) {
    const M = kok.SmcAvMotor, w = o.olcu.w, h = o.olcu.h, toplam = M.kareSayisi(film, FPS), sure = toplam / FPS;
    const cv = tuval(w, h);
    if (typeof cv.captureStream !== 'function') throw hataYap('destek');
    const ctx = cv.getContext('2d'), cizO = { w, h, logo: o.logo, logoAyar: o.logoAyar, yak: o.yak, cueler: cueler(film) };
    cizO.ozel = await ozelAl(film, 0, w, h);
    await klipBekle(film, 0);
    kareCiz(ctx, film, 0, cizO);
    const vs = cv.captureStream(0), vt = vs.getVideoTracks()[0], akis = new kok.MediaStream([vt]);
    const ac = o.ses ? o.baglam : null;
    let kaynak = null, hedef = null;
    if (ac && o.ses) {
      hedef = ac.createMediaStreamDestination();
      kaynak = ac.createBufferSource(); kaynak.buffer = o.ses; kaynak.connect(hedef);
      hedef.stream.getAudioTracks().forEach(t => akis.addTrack(t));
    }
    const kayit = new kok.MediaRecorder(akis, { mimeType: o.mime, videoBitsPerSecond: Math.min(AZAMI_BIT, bitHizi(sure)), audioBitsPerSecond: SES_BIT });
    const parca = [];
    let kayitHata = null;
    kayit.addEventListener('dataavailable', e => { if (e.data && e.data.size) parca.push(e.data); });
    const durdu = new Promise(ok => kayit.addEventListener('stop', ok));
    kayit.addEventListener('error', e => { kayitHata = (e && e.error) || hataYap('kayit'); });
    const belge = kok.document;
    let gizli = false, durakBas = 0, durakTop = 0, t0 = 0;
    const simdi = () => (kok.performance ? kok.performance.now() : Date.now());
    const zaman = () => (kaynak ? ac.currentTime - t0 : (simdi() - t0 - durakTop - (gizli ? simdi() - durakBas : 0)) / 1000);
    const gor = () => {
      const g = !!(belge && belge.visibilityState === 'hidden');
      if (g === gizli || kayit.state === 'inactive') return;
      gizli = g;
      if (g) {
        durakBas = simdi();
        try { kayit.pause(); } catch (_) { /* yok */ }
        if (kaynak && ac.suspend) ac.suspend().catch(() => {});
      } else {
        durakTop += simdi() - durakBas;
        if (kaynak && ac.resume) ac.resume().catch(() => {});
        try { kayit.resume(); } catch (_) { /* yok */ }
      }
      if (o.gorunurluk) o.gorunurluk(g);
    };
    if (belge) belge.addEventListener('visibilitychange', gor);
    const temizle0 = () => {
      if (belge) belge.removeEventListener('visibilitychange', gor);
      try { if (kaynak) { kaynak.stop(); kaynak.disconnect(); } } catch (_) { /* durdu */ }
      akis.getTracks().forEach(t => { try { t.stop(); } catch (_) { /* durdu */ } });
    };
    try {
      if (ac && ac.state === 'suspended' && ac.resume) await ac.resume();
      kayit.start(1000);
      if (kaynak) { t0 = ac.currentTime + 0.05; kaynak.start(t0); } else t0 = simdi();
      if (vt.requestFrame) vt.requestFrame();
      let son = -1;
      for (;;) {
        if (iptalMi(o.sinyal)) throw hataYap('iptal');
        if (kayitHata) throw hataYap('kayit', kayitHata);
        if (gizli) { await bekle(100); continue; }
        const t = zaman();
        if (t >= sure) break;
        const k = Math.max(0, Math.floor(t * FPS));
        if (k !== son) {
          son = k;
          /* gerçek zamanlı kayıtta kabuk beklenmez (bekleme kaydı dondurur, ses akar): motor senkron ozelKaynak'ı kullanır
             (önbellek ya da son kare; arka planda tek istek). Kare kesinliği WebCodecs yolunda (await ozelAl). */
          cizO.ozel = null;
          kareCiz(ctx, film, k / FPS, cizO);
          if (vt.requestFrame) vt.requestFrame();
          if (o.ilerleme && k % 6 === 0) o.ilerleme(t / sure, 'kayit');
        }
        await bekle(Math.max(1, Math.floor(1000 / FPS / 2)));
      }
      if (o.ilerleme) o.ilerleme(1, 'yaziliyor');
      kayit.stop();
      await durdu;
      if (iptalMi(o.sinyal)) throw hataYap('iptal');
    } catch (x) {
      try { if (kayit.state !== 'inactive') kayit.stop(); } catch (_) { /* durdu */ }
      temizle0();
      throw x && x.kod ? x : hataYap('kayit', x);
    }
    temizle0();
    const tur = String(o.mime || '').split(';')[0] || 'video/webm', blob = new Blob(parca, { type: tur });
    if (!blob.size) throw hataYap('kayit');
    return { blob, uzanti: tur === 'video/mp4' ? 'mp4' : 'webm', tur, boyut: blob.size, sure, sesVar: !!kaynak, gercekZaman: true };
  }

  /* aktar(film, {yol, mime, codec, olcu, ses:AudioBuffer|null, baglam:AudioContext (MediaRecorder + ses), logo, logoAyar, yak, sinyal,
     ilerleme(oran, asama), gorunurluk(gizli), ios}) → Promise<{blob, uzanti, tur, boyut, sure, sesVar, ...}> */
  async function aktar(film, o) {
    return sirala(async () => {
      const bitir = klipKilit();
      try { return await aktarIc(film, o); } finally { bitir(); }
    });
  }
  async function aktarIc(film, o) {
    o = o || {};
    if (!film || !film.sahneler || !kok.SmcAvMotor) throw hataYap('film');
    await kok.SmcAvMotor.fontlarHazir();
    if (iptalMi(o.sinyal)) throw hataYap('iptal');
    const bas = Date.now();
    let r;
    if (o.yol === 'webcodecs' || o.yol === 'webcodecs-sessiz') r = await webcodecsAktar(film, o);
    else if (o.yol === 'mediarecorder-mp4' || o.yol === 'mediarecorder-webm') r = await kayitAktar(film, o);
    else throw hataYap('destek');
    r.yol = o.yol; r.sureMs = Date.now() - bas;
    return r;
  }

  return {
    FPS, SINIR, AZAMI_BIT, SES_BIT, AVC, AAC, MR_MP4, MR_WEBM, YOLLAR,
    olcu, bitHizi, yenidenKodla, yolSec, matris, temizle, cueler, zamanKod, srt, vtt, dosyaAdi, boyutYaz, wavYap, ios,
    dusukBellek, varsayilanKalite, yayinMetni, sesKuyrukSiniri, AAC_ONCU,
    kareCiz, kapak, aktar, ozelAl, disaDurum, UYARI_METIN, ONDEN_KARE, ILERI_TEK, ILERI_GECIS, DOLU_BEKLE,
    LOGO_KONUM, LOGO_BOYUT, logoAyar, logoTavan, rozetVar, logoKutu, logoCiz, altyaziTaban,
  };
});
