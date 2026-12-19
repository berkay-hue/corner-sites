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
     Alttaki logo altyazı bandına uzanırsa yakılan altyazı logonun üstüne kalkar (kareCiz).
     F15 §4: konum ayrıca 'son' (Sonda: son sahnenin sonunda ortada, zemin levhasıyla) ve 'oto' (Otomatik: logoOtoKarar boş köşe
     seçer, yoksa 'son'). Açıkça seçili alt köşede motor içeriği logonun üstünde biter (logoPay → SmcAvMotor.ciz olcu.logoPay).
     F15 §5: renk 'uyum' → logoTuret düz arka planı saydamlaştırır, logo zeminde okunmuyorsa paletin rengine boyar (cihazda).
     F17: renk 'saydam' (Arka planı kaldır) → yalnız düz arka plan saydamlaşır, renkler aynen. Sonda kartında arka plan her renk
     ayarında kaldırılır ve kart rengi logoyla uyumlu seçilir (sonKart); kart tam opak (kapanış metni soluk görünmez). */
  const LOGO_KONUM = Object.freeze(['sol-alt', 'sag-alt', 'sol-ust', 'sag-ust']);
  const LOGO_KONUM_TUM = Object.freeze([...LOGO_KONUM, 'son', 'oto']);
  const LOGO_BOYUT = Object.freeze({ min: 8, max: 40, varsayilan: 20 });
  /* Rozet yüksekliği motordan okunur (SmcAvMotor.ROZET_YUK); motor yoksa aynı değer: px·1,9, px = u·2,6 (u = kısa kenar / 100) */
  const rozetYuk = () => { const M = kok.SmcAvMotor; return M && typeof M.ROZET_YUK === 'number' ? M.ROZET_YUK : 2.6 * 1.9; };
  const ALTYAZI_PAY = 0.1;        // altyazı kutusunun alt kenarı: güvenli alan altının G.h·%10 üstü

  /* logoAyar(x) → {boyut, konum, renk?} — güvenilmez (IndexedDB) değer; eksik/bozuk alan varsayılana düşer (F9 öncesi kayıtlar ayarsız).
     F15: konum LOGO_KONUM_TUM'dan; renk yalnız 'uyum' ya da 'saydam' (F17) ise yazılır ('ozgun' varsayılan, eski kayıtlarla birebir) */
  function logoAyar(x) {
    const a = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    const b = typeof a.boyut === 'number' && isFinite(a.boyut) ? Math.round(a.boyut) : LOGO_BOYUT.varsayilan;
    const r = { boyut: Math.min(LOGO_BOYUT.max, Math.max(LOGO_BOYUT.min, b)), konum: LOGO_KONUM_TUM.indexOf(a.konum) >= 0 ? a.konum : 'sol-alt' };
    if (a.renk === 'uyum' || a.renk === 'saydam') r.renk = a.renk;
    return r;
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
    if (A.konum === 'oto') return null;
    if (A.konum === 'son') {
      /* F15 §4.2 Sonda: G'nin ortası, genişlik min(G.w·%50, G.h·%35·enBoy); boyut kaydırıcısı kullanılmaz */
      const sw = Math.min(G.w * 0.5, G.h * 0.35 * oran), sh = sw / oran;
      return { x: G.x + (G.w - sw) / 2, y: G.y + (G.h - sh) / 2, w: sw, h: sh, konum: 'son' };
    }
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
  /* logoSecim(film, sag) → logoKutu'nun {rozet, ustYuk} seçeneği (üst köşede motorun üst öğelerinin altı) */
  function logoSecim(film, sag) {
    const M = kok.SmcAvMotor;
    return { rozet: rozetVar(film), ustYuk: M && typeof M.ustBosluk === 'function' ? M.ustBosluk(film, sag) : undefined };
  }
  /* zeminRenk(film) → paletin zemin rengi '#rrggbb' (SmcAvPalet yoksa ya da film bozuksa '#000000') */
  function zeminRenk(film) {
    const PL = kok.SmcAvPalet;
    try { const z = PL && film ? PL.paletCoz(film).zemin : null; return typeof z === 'string' && /^#[0-9a-f]{6}$/i.test(z) ? z : '#000000'; } catch (_) { return '#000000'; }
  }
  /* logoSonAralik(film) → {bas, son} saniye | null — Sonda penceresi (§4.2): son sahne ≥1,6 sn ise L = min(1,5, süre−1)
     (kapanış metni en az 1 sn yalnız görünür), daha kısaysa L = max(0,6, süre·%40); bas = toplam − L.
     F18-3 A3: viral kipte (film.kip === 'viral') üst sınır 1,0 sn (kısa sahne yedeği de 1,0'a kırpılır). */
  function logoSonAralik(film) {
    if (!film || !Array.isArray(film.sahneler) || !film.sahneler.length) return null;
    let K;
    try { K = Sema.sahneKareleri(film, FPS); } catch (_) { return null; }
    const z = K[K.length - 1], T = (z.bas + z.kare) / FPS, ss = z.kare / FPS;
    const ust = film.kip === 'viral' ? 1.0 : 1.5;
    const L = ss >= 1.6 ? Math.min(ust, ss - 1.0) : Math.min(ust, Math.max(0.6, ss * 0.4));
    return { bas: Math.max(0, T - L), son: T };
  }
  /* levhaCiz — seçili köşe içerikle çakışan özel/klip sahnede logonun arkasına zemin renginde yuvarlak levha (alfa 0,88, dolgu u) */
  function levhaCiz(ctx, k, u, renk) {
    try {
      ctx.save(); ctx.globalAlpha = 0.88; ctx.fillStyle = renk; ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(k.x - u, k.y - u, k.w + 2 * u, k.h + 2 * u, u);
      else ctx.rect(k.x - u, k.y - u, k.w + 2 * u, k.h + 2 * u);
      ctx.fill();
    } catch (_) { /* levha isteğe bağlı */ } finally { try { ctx.restore(); } catch (_) { /* yok */ } }
  }
  /* sahneNo(film, t) → t anındaki sahnenin indisi (bozuk filmde -1) */
  function sahneNo(film, t) { try { return Sema.sahneBul(film, t, FPS).i; } catch (_) { return -1; } }
  /* logoCiz(ctx, bmp, w, h, film, ayar, t?, karar?) → kutu | null — önizleme ve kareCiz ortak çizim.
     t verilmezse eski davranış: köşe çizilir; 'son' → null; 'oto' → kararın köşesi varsa o, yoksa null.
     t verilirse: 'oto' → karar ? karar.konum : 'son' (ölçüm bitmeden Sonda gibi); 'son' → pencere dışında null, içinde tam kare kart
     (F17: sonKart rengi, alfa a — tam opak, altındaki kapanış metni soluk kalmaz) + arka planı kaldırılmış logo (kart önce, logo D/2 gecikmeli), easeOut alfa/ölçek
     girişi; köşe → karar.levha o sahneyi içeriyorsa levha. Dönen k.konum ETKİN konumdur (Sonda'da k.kart = kart rengi). */
  function logoCiz(ctx, L, w, h, film, ayar, t, karar) {
    if (!L || !L.width || !L.height) return null;
    const A = logoAyar(ayar), zt = typeof t === 'number' && isFinite(t);
    const kk = karar && typeof karar === 'object' && LOGO_KONUM_TUM.indexOf(karar.konum) >= 0 && karar.konum !== 'oto' ? karar.konum : null;
    let kon = A.konum;
    if (kon === 'oto') kon = kk || (zt ? 'son' : null);
    if (!kon || (kon === 'son' && !zt)) return null;
    const k = logoKutu({ w, h }, L.width, L.height, { boyut: A.boyut, konum: kon }, logoSecim(film, kon.indexOf('sag') === 0));
    if (!k) return null;
    const u = Math.min(w, h) / 100;
    if (kon === 'son') {
      const P = logoSonAralik(film);
      if (!P || t < P.bas) return null;
      /* önce kart (D sn), logo D/2'den 3D/2'ye: geçişin ortasında logo kapanış metninin üstüne binmez (3D/2 ≤ ¾·S) */
      const S = P.son - P.bas, D = S < 0.8 ? S / 2 : 0.4, gir = v => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
      const a = gir((t - P.bas) / D), la = gir((t - P.bas - D / 2) / D), o = 0.92 + 0.08 * la, cx = k.x + k.w / 2, cy = k.y + k.h / 2, SK = sonKart(L, film);
      try {
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = SK.kart; ctx.fillRect(0, 0, w, h);
        if (la > 0) { ctx.globalAlpha = la; ctx.drawImage(SK.img, cx - k.w * o / 2, cy - k.h * o / 2, k.w * o, k.h * o); }
      } catch (_) { /* logo çizilemedi */ } finally { try { ctx.restore(); } catch (_) { /* yok */ } }
      k.alfa = a; k.logoAlfa = la; k.kart = SK.kart;
      return k;
    }
    if (zt && kk === kon && Array.isArray(karar.levha) && karar.levha.length && karar.levha.indexOf(sahneNo(film, t)) >= 0) levhaCiz(ctx, k, u, zeminRenk(film));
    try { ctx.drawImage(L, k.x, k.y, k.w, k.h); } catch (_) { /* logo çizilemedi */ }
    return k;
  }
  /* F15 K5 logoPay(w, h, film, ayar, bmp) → {alt} | null — konum AÇIKÇA 'sol-alt'/'sag-alt' ve logo varken motorun G'si logonun
     üstünde (u·1,5 boşlukla) biter; üst köşe, 'son', 'oto' ya da logo yoksa null (motor çizimi birebir eskisi) */
  function logoPay(w, h, film, ayar, bmp) {
    const kn = ayar && typeof ayar === 'object' ? ayar.konum : null, M = kok.SmcAvMotor;
    if ((kn !== 'sol-alt' && kn !== 'sag-alt') || !bmp || !bmp.width || !bmp.height || !M || typeof M.guvenliAlan !== 'function') return null;
    const G = M.guvenliAlan(w, h), k = logoKutu({ w, h, G }, bmp.width, bmp.height, ayar, logoSecim(film, kn === 'sag-alt'));
    return k ? { alt: (G.y + G.h) - (k.y - Math.min(w, h) / 100 * 1.5) } : null;
  }

  /* ---------- F15 §4.3 Otomatik: köşe doluluğu ---------- */
  const OTO_SIRA = Object.freeze(['sag-ust', 'sol-ust', 'sag-alt', 'sol-alt']);
  const OTO_ESIK = 0.02, OTO_FARK = 48, OTO_MS = 1500;
  const hexRgb = x => (Array.isArray(x) ? x : [1, 3, 5].map(i => parseInt(String(x).slice(i, i + 2), 16) || 0));
  /* kutuDoluluk(px RGBA, w, h, kutu, zemin) → 0..1: kutudaki, zeminden RGB fark toplamı > 48 olan piksel oranı */
  function kutuDoluluk(px, w, h, kutu, zemin) {
    if (!px || !kutu) return 1;
    const z = hexRgb(zemin), x0 = Math.max(0, Math.floor(kutu.x)), y0 = Math.max(0, Math.floor(kutu.y));
    const x1 = Math.min(w, Math.ceil(kutu.x + kutu.w)), y1 = Math.min(h, Math.ceil(kutu.y + kutu.h));
    let n = 0, d = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      n++;
      if (Math.abs(px[i] - z[0]) + Math.abs(px[i + 1] - z[1]) + Math.abs(px[i + 2] - z[2]) > OTO_FARK) d++;
    }
    return n ? d / n : 1;
  }
  /* otoSec([{köşe: doluluk}]) → sağ üst, sol üst, sağ alt, sol alt sırasıyla TÜM örneklerde ≤ 0,02 olan ilk köşe; yoksa 'son' */
  function otoSec(olc) {
    const L = Array.isArray(olc) ? olc : [];
    for (const k of OTO_SIRA) if (L.every(r => r && typeof r[k] === 'number' && r[k] <= OTO_ESIK)) return k;
    return 'son';
  }
  /* sinirli(söz, ms) → {v} | null (zaman aşımı ya da ret) */
  const sinirli = (p, ms) => Promise.race([Promise.resolve(p).then(v => ({ v }), () => null), new Promise(r => setTimeout(() => r(null), ms))]);
  /* logoOtoKarar(film, {oran, logo, logoAyar, anahtar, gecerli?}) → Promise<{konum, levha, anahtar} | null> — sırası gelince gecerli()
     yanlışsa (istek eskidi) ölçmeden null; sırada (kapak/aktar ile çakışmaz) ve klip
     kilidi altında; her sahnede 2 an (kare·%35, %80), 1/4 ölçek logosuz kare. 'oto' → 4 köşe tüm sahneler → otoSec; açık köşe → yalnız
     özel/klip sahneleri, köşesi dolu olanlar levha. Kare 1500 ms'de gelmezse ya da özel karesi eksikse sahne dolu sayılır. */
  async function logoOtoKarar(film, o) {
    return sirala(async () => {
      if (o && typeof o.gecerli === 'function' && !o.gecerli()) return null;
      const bitir = klipKilit();
      try { return await otoOlc(film, o || {}); } finally { bitir(); }
    });
  }
  async function otoOlc(film, o) {
    const L = o.logo, A = logoAyar(o.logoAyar), oto = A.konum === 'oto';
    const r = { konum: oto ? 'son' : A.konum, levha: [], anahtar: o.anahtar == null ? null : o.anahtar };
    if (!L || !L.width || !L.height || !film || !Array.isArray(film.sahneler) || !film.sahneler.length || A.konum === 'son') return r;
    const M = kok.SmcAvMotor, ol = olcu(o.oran), s = Math.max(0.25, 270 / Math.max(ol.w, ol.h));
    const w = Math.round(ol.w * s), h = Math.round(ol.h * s), cv = tuval(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
    if (fn(M, 'fontlarHazir')) await M.fontlarHazir();
    const zemin = zeminRenk(film), K = Sema.sahneKareleri(film, FPS), S = film.sahneler, kos = oto ? OTO_SIRA : [A.konum], kutu = {}, olc = [];
    kos.forEach(kn => { kutu[kn] = logoKutu({ w, h }, L.width, L.height, { boyut: A.boyut, konum: kn }, logoSecim(film, kn.indexOf('sag') === 0)); });
    for (let i = 0; i < S.length; i++) {
      if (!oto && !(S[i] && (S[i].tur === 'ozel' || S[i].klip))) continue;
      let dolu = false;
      for (const f of [0.35, 0.8]) {
        const t = (K[i].bas + K[i].kare * f) / FPS, d = {};
        const oz = await sinirli(ozelAl(film, t, w, h), OTO_MS), kb = oz ? await sinirli(klipBekle(film, t), OTO_MS) : null;
        const eksik = !oz || !kb || !!(oz.v && fn(M, 'ozelKareler') && M.ozelKareler(film, t, FPS).some(x => !oz.v[x.id]));
        let px = null;
        if (!eksik) {
          try { ctx.clearRect(0, 0, w, h); kareCiz(ctx, film, t, { w, h, ozel: oz.v }); px = ctx.getImageData(0, 0, w, h).data; } catch (_) { px = null; }
        }
        kos.forEach(kn => { d[kn] = px && kutu[kn] ? kutuDoluluk(px, w, h, kutu[kn], zemin) : 1; if (d[kn] > OTO_ESIK) dolu = true; });
        olc.push(d);
      }
      if (!oto && dolu) r.levha.push(i);
    }
    if (oto) r.konum = otoSec(olc);
    return r;
  }

  /* ---------- F15 §5 renge uyumlu logo (cihazda; ağ yok) ---------- */
  const kFark = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  /* logoArkaPlan(px, w, h) → {saydam:true} | {renk:[r,g,b]} | null — 4 köşede 3×3 ortalama: ≥2 köşe alfa < 16 → saydam (geniş
     logo alt köşelere uzanabilir); ≥3 opak köşe ikişer ikişer en büyük kanal farkı ≤ 24 → düz renk; düz renk yoksa ve en az bir köşe
     saydamsa yine saydam (saydam zeminli PNG); aksi halde null (düz değil) */
  function logoArkaPlan(px, w, h) {
    if (!px || !(w >= 3) || !(h >= 3)) return null;
    const ort = (x0, y0) => {
      const t = [0, 0, 0, 0];
      for (let y = y0; y < y0 + 3; y++) for (let x = x0; x < x0 + 3; x++) for (let c = 0; c < 4; c++) t[c] += px[(y * w + x) * 4 + c];
      return t.map(v => v / 9);
    };
    const K = [ort(0, 0), ort(w - 3, 0), ort(0, h - 3), ort(w - 3, h - 3)];
    const sk = K.filter(k => k[3] < 16).length;
    if (sk >= 2) return { saydam: true };
    const gruplar = [[0, 1, 2, 3], [1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]];
    for (const g of gruplar) {
      const Q = g.map(j => K[j]);
      if (Q.some(q => q[3] < 16)) continue;
      if (Q.every((a, i) => Q.every((b, j) => j <= i || kFark(a, b) <= 24))) return { renk: [0, 1, 2].map(c => Math.round(Q.reduce((s, q) => s + q[c], 0) / Q.length)) };
    }
    return sk ? { saydam: true } : null;
  }
  /* logoSaydam(px, w, h, arka[r,g,b], ic?) → yeni RGBA dizisi: kenardan başlayan taşma dolgusu (fark < 56; ic yoksa iç delikler korunur;
     F17 ic=true → zemine çok yakın (fark < 28) her piksel de tohumdur: harf içleri (O, R, A) gibi kapalı zemin parçaları da kalkar).
     Kenar yumuşatması: dolgudaki fark ≥ 28 pikseller ve dolguya 2 piksele kadar yakın, fark ≥ 56 dolgu dışı pikseller için 5×5 komşulukta
     zeminden en uzak dolgu dışı piksel mürekkep sayılır; kaplama a = fark / mürekkep farkı (≤ 1), renk zeminden ayrıştırılır
     c' = arka + (c − arka)/a, alfa·a (açık hale kalmaz). Mürekkep bulunamazsa dolgu pikseli 28–56 doğrusal alfa; fark < 28 → alfa 0. */
  function logoSaydam(px, w, h, arka, ic) {
    const out = new Uint8ClampedArray(px), n = w * h, gor = new Uint8Array(n), q = new Int32Array(n);
    let bas = 0, son = 0;
    const fark = i => Math.max(Math.abs(px[i * 4] - arka[0]), Math.abs(px[i * 4 + 1] - arka[1]), Math.abs(px[i * 4 + 2] - arka[2]));
    const ekle = i => { if (!gor[i] && fark(i) < 56) { gor[i] = 1; q[son++] = i; } };
    for (let x = 0; x < w; x++) { ekle(x); ekle((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { ekle(y * w); ekle(y * w + w - 1); }
    if (ic) for (let i = 0; i < n; i++) if (!gor[i] && fark(i) < 28) { gor[i] = 1; q[son++] = i; }
    while (bas < son) {
      const i = q[bas++], x = i % w;
      if (x > 0) ekle(i - 1);
      if (x < w - 1) ekle(i + 1);
      if (i >= w) ekle(i - w);
      if (i < n - w) ekle(i + w);
    }
    /* dolguya uzaklık (8 komşu, en çok 2): 0 dolgu, 1–2 kenar halkası, 3 iç */
    const uz = new Uint8Array(n);
    for (let i = 0; i < n; i++) uz[i] = gor[i] ? 0 : 3;
    for (let t = 1; t <= 2; t++) for (let i = 0; i < n; i++) {
      if (uz[i] !== 3) continue;
      const x = i % w, y = (i - x) / w;
      let yakin = false;
      for (let dy = -1; dy <= 1 && !yakin; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (uz[yy * w + xx] === t - 1) { yakin = true; break; }
      }
      if (yakin) uz[i] = t;
    }
    const murekkep = (i) => {
      const x = i % w, y = (i - x) / w;
      let ef = -1;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const k = yy * w + xx;
        if (gor[k]) continue;
        const f = fark(k);
        if (f > ef) ef = f;
      }
      return ef;
    };
    for (let i = 0; i < n; i++) {
      const j = i * 4, d = fark(i);
      if (gor[i] && d < 28) { out[j + 3] = 0; continue; }
      if (uz[i] === 3 || (!gor[i] && d < 56)) continue; /* iç (ya da iç delik: dolgu dışı, zemine yakın) aynen */
      const mf = murekkep(i);
      let a;
      if (mf > d) a = d / mf;
      else if (gor[i]) a = (d - 28) / 28;
      else continue;
      if (a <= 0) { out[j + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) out[j + c] = arka[c] + (px[j + c] - arka[c]) / a;
      out[j + 3] = px[j + 3] * a;
    }
    return out;
  }
  /* murekkepRenk(px) → saydam olmayan piksellerin alfa ağırlıklı ortalaması '#rrggbb' | null (tümü saydam) */
  function murekkepRenk(px) {
    if (!px) return null;
    let s = 0;
    const t = [0, 0, 0];
    for (let i = 0; i < px.length; i += 4) { const a = px[i + 3] / 255; if (a <= 0) continue; s += a; for (let c = 0; c < 3; c++) t[c] += px[i + c] * a; }
    if (!(s > 0)) return null;
    return '#' + t.map(v => Math.min(255, Math.max(0, Math.round(v / s))).toString(16).padStart(2, '0')).join('');
  }
  /* baskinRenk(px) → '#rrggbb' | null — alfa ağırlıklı parlaklık histogramında (32 kova) en ağır kovanın ortalama rengi: logonun ana
     gövdesi. Ortalamadan farkı: koyu yazı + küçük açık ayrıntı/renkli işaret ortalamayı ortaya çekip karşıtlığı yanlış ölçtürmez. */
  function baskinRenk(px) {
    if (!px) return null;
    const KV = 32, hs = new Float64Array(KV), lum = (j) => (0.2126 * px[j] + 0.7152 * px[j + 1] + 0.0722 * px[j + 2]) / 255;
    for (let j = 0; j < px.length; j += 4) if (px[j + 3] > 0) hs[Math.min(KV - 1, Math.floor(lum(j) * KV))] += px[j + 3];
    let kb = 0;
    for (let k = 1; k < KV; k++) if (hs[k] > hs[kb]) kb = k;
    if (!(hs[kb] > 0)) return null;
    let s = 0;
    const t = [0, 0, 0];
    for (let j = 0; j < px.length; j += 4) {
      if (!(px[j + 3] > 0) || Math.min(KV - 1, Math.floor(lum(j) * KV)) !== kb) continue;
      const a = px[j + 3] / 255; s += a; for (let c = 0; c < 3; c++) t[c] += px[j + c] * a;
    }
    return '#' + t.map(v => Math.min(255, Math.max(0, Math.round(v / s))).toString(16).padStart(2, '0')).join('');
  }
  /* logoRenkUyum(px, palet{zemin, metin, vurgu}) → ton '#rrggbb' | null — saydam olmayan piksellerin alfa ağırlıklı ortalamasının
     zemine karşıtlığı ≥ 3 ise null (boyama yok); değilse metin, metin < 3 ise vurgu, o da < 3 ise null */
  function logoRenkUyum(px, palet) {
    const PL = kok.SmcAvPalet;
    if (!px || !palet || !PL || typeof PL.karsitlik !== 'function') return null;
    const hex = murekkepRenk(px);
    if (!hex) return null;
    if (PL.karsitlik(hex, palet.zemin) >= 3) return null;
    if (PL.karsitlik(palet.metin, palet.zemin) >= 3) return palet.metin;
    if (PL.karsitlik(palet.vurgu, palet.zemin) >= 3) return palet.vurgu;
    return null;
  }
  /* logoBoya(px, ton, zemin) → yeni RGBA: tek ton; alfa pikselin kendi alfası × mürekkep maskesi. Mürekkep = alfa ağırlıklı
     parlaklık histogramında en ağır kova (logonun ana gövdesi); pikselin mürekkepten parlaklık uzaklığı / max(en büyük uzaklık, 0,5)
     maskeyi azaltır: gövde ve kenar yumuşatması (alfası logoSaydam'dan) korunur, gövdeden çok farklı iç ayrıntı (ör. koyu logodaki
     beyaz yazı) saydamlaşır, şekil korunur; düz tek renkli logoda tam ton */
  function logoBoya(px, ton, zemin) {
    const T = hexRgb(ton), out = new Uint8ClampedArray(px.length);
    const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, KV = 32, hs = new Float64Array(KV);
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 0) hs[Math.min(KV - 1, Math.floor(lum(px[i], px[i + 1], px[i + 2]) * KV))] += px[i + 3];
    let kb = 0;
    for (let k = 1; k < KV; k++) if (hs[k] > hs[kb]) kb = k;
    let sw = 0, sl = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (!(px[i + 3] > 0)) continue;
      const l = lum(px[i], px[i + 1], px[i + 2]);
      if (Math.min(KV - 1, Math.floor(l * KV)) === kb) { sw += px[i + 3]; sl += l * px[i + 3]; }
    }
    const lm = sw > 0 ? sl / sw : 0;
    let mx = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 0) mx = Math.max(mx, Math.abs(lum(px[i], px[i + 1], px[i + 2]) - lm));
    const bol = Math.max(mx, 0.5);
    for (let i = 0; i < px.length; i += 4) {
      const m = 1 - Math.min(1, Math.abs(lum(px[i], px[i + 1], px[i + 2]) - lm) / bol);
      out[i] = T[0]; out[i + 1] = T[1]; out[i + 2] = T[2]; out[i + 3] = px[i + 3] * m;
    }
    return out;
  }
  /* F17 Sonda kartı. sonHazirla(L) → {img, arka, ink} — logo bir kez (en uzun kenar ≤ 1024) tuvalde çizilir; düz arka planı varsa
     logoSaydam(ic) ile harf içleri dahil kaldırılır (img = tuval), ink = mürekkebin baskın rengi (baskinRenk). Bitmap başına WeakMap önbelleği (önizleme ve dışa
     aktarma aynı sonucu çizer). Tuval/okuma yoksa (Node testi) ya da hata → {img: L, arka: null, ink: null}. L asla kapatılmaz. */
  const SON_ON = typeof WeakMap === 'function' ? new WeakMap() : null;
  /* KAYNAK: logoTuret'in ürettiği bitmap → özgün bitmap (Arka planı kaldır / Renge uyumlu seçiliyken Sonda kartı logonun özgün düz
     arka plan rengini yine bulabilsin) */
  const KAYNAK = typeof WeakMap === 'function' ? new WeakMap() : null;
  const kaynak = L => { try { return (KAYNAK && L && KAYNAK.get(L)) || null; } catch (_) { return null; } };
  function sonHazirla(L) {
    let r = null;
    try { r = SON_ON ? SON_ON.get(L) : null; } catch (_) { r = null; }
    if (r) return r;
    r = { img: L, arka: null, ink: null };
    try {
      const k = Math.min(1, 1024 / Math.max(L.width, L.height)), w = Math.max(1, Math.round(L.width * k)), h = Math.max(1, Math.round(L.height * k));
      const cv = tuval(w, h), c = cv.getContext('2d', { willReadFrequently: true });
      c.clearRect(0, 0, w, h); c.drawImage(L, 0, 0, w, h);
      let px = c.getImageData(0, 0, w, h).data;
      const arka = logoArkaPlan(px, w, h);
      if (arka) {
        if (arka.renk) { px = logoSaydam(px, w, h, arka.renk, true); c.clearRect(0, 0, w, h); c.putImageData(new kok.ImageData(px, w, h), 0, 0); r.img = cv; }
        r.arka = arka; r.ink = baskinRenk(px);
      }
    } catch (_) { r = { img: L, arka: null, ink: null }; }
    try { if (SON_ON) SON_ON.set(L, r); } catch (_) { /* önbelleksiz */ }
    return r;
  }
  /* sonKart(L, film) → {img, kart '#rrggbb'} — kart rengi paletle uyumlu: mürekkep zemine karşıt (≥3) → zemin; değilse paletin metin
     rengi mürekkebe karşıt (≥3) → metin (ters kart); değilse logonun (türetilmişse özgününün) kendi düz arka plan rengi + arka planı
     kaldırılmış logo (kart solarken kutu görünmez); arka planı düz değilse ya da ölçülemezse zemin + özgün logo. */
  function sonKart(L, film) {
    const r = sonHazirla(L), z = zeminRenk(film), PL = kok.SmcAvPalet, hx = /^#[0-9a-f]{6}$/i;
    if (!r.arka || !r.ink || !PL || typeof PL.karsitlik !== 'function') return { img: r.arka && r.ink ? r.img : L, kart: z };
    const ks = (a, b) => { try { const v = PL.karsitlik(a, b); return typeof v === 'number' && isFinite(v) ? v : 0; } catch (_) { return 0; } };
    if (ks(r.ink, z) >= 3) return { img: r.img, kart: z };
    let m = null;
    try { const pl = PL.paletCoz(film); m = pl && typeof pl.metin === 'string' && hx.test(pl.metin) ? pl.metin : null; } catch (_) { m = null; }
    if (m && ks(r.ink, m) >= 3) return { img: r.img, kart: m };
    const O = kaynak(L), ro = O ? sonHazirla(O) : r;
    if (ro.arka && ro.arka.renk && ro.ink) return { img: ro.img, kart: '#' + ro.arka.renk.map(v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, '0')).join('') };
    return { img: r.img, kart: z };
  }
  /* sonIsit(L) — Sonda hazırlığını (bitmap + varsa özgünü) önceden yapar: ilk Sonda karesinde (önizleme, gerçek zamanlı kayıt)
     eşzamanlı tuval okuma + taşma doldurma takılması olmaz. Hata yutulur. */
  function sonIsit(L) {
    if (!L || !L.width || !L.height) return;
    try { sonHazirla(L); const O = kaynak(L); if (O) sonHazirla(O); } catch (_) { /* önbelleksiz devam */ }
  }
  /* logoTuret(bmpOz, palet, renk) → Promise<{bmp, durum}> — renk 'uyum' ya da 'saydam' (F17: boyama yok) değilse {bmpOz, 'ozgun'}. Değilse en uzun kenar
     min(özgün, 1024) tuvalde: düz arka plan saydamlaşır ('saydam' harf içleri dahil; 'uyum' F15 gibi yalnız kenardan), gerekirse
     boyanır, yeni ImageBitmap (KAYNAK'a özgünüyle yazılır). durum: 'ozgun' (zaten saydam, boyama
     gerekmedi; bmpOz aynen) | 'duz-degil' (arka plan düz değil; bmpOz aynen) | 'saydam' | 'boyandi'. bmpOz asla kapatılmaz. */
  async function logoTuret(bmpOz, palet, renk) {
    if ((renk !== 'uyum' && renk !== 'saydam') || !bmpOz || !bmpOz.width || !bmpOz.height) return { bmp: bmpOz || null, durum: 'ozgun' };
    const k = Math.min(1, 1024 / Math.max(bmpOz.width, bmpOz.height)), w = Math.max(1, Math.round(bmpOz.width * k)), h = Math.max(1, Math.round(bmpOz.height * k));
    const cv = typeof kok.OffscreenCanvas === 'function' ? new kok.OffscreenCanvas(w, h) : tuval(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, w, h); ctx.drawImage(bmpOz, 0, 0, w, h);
    let px = ctx.getImageData(0, 0, w, h).data;
    const arka = logoArkaPlan(px, w, h);
    if (!arka) return { bmp: bmpOz, durum: 'duz-degil' };
    if (arka.renk) px = logoSaydam(px, w, h, arka.renk, renk === 'saydam');
    const ton = renk === 'uyum' ? logoRenkUyum(px, palet) : null;
    if (ton) px = logoBoya(px, ton, palet.zemin);
    else if (arka.saydam) return { bmp: bmpOz, durum: 'ozgun' };
    const bmp = await kok.createImageBitmap(new kok.ImageData(px, w, h));
    try { if (KAYNAK && bmp && typeof bmp === 'object') KAYNAK.set(bmp, bmpOz); } catch (_) { /* yok */ }
    return { bmp, durum: ton ? 'boyandi' : 'saydam' };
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

  /* kareCiz(ctx, film, t, {w, h, logo, logoAyar, cueler, yak, ozel, kelime, platform}) — önizlemeyle aynı: motor + logo (logoCiz) + altyazı.
     ozel: ozelAl çıktısı (dışa aktarma); yoksa motor önizleme kaynağını (ozelKaynak) kullanır.
     F18-1: kelime (SmcAvAltyazi.cizelge) varsa seslendirilen sahnelerde kelime kelime altyazı (platform güvenli alanında);
     kelimesiz sahnede / modül yoksa sahne altyazısı aynen. */
  function kareCiz(ctx, film, t, o) {
    const M = kok.SmcAvMotor, w = o.w, h = o.h;
    const mo = { w, h, fps: FPS };
    if (o.ozel && typeof o.ozel === 'object') mo.ozel = o.ozel;
    if (o.logoPay) mo.logoPay = o.logoPay;
    /* F14-6: dışa aktarmanın karesi klip kilidinden muaf (önizleme kilitliyken havuzu yalnız bu çizim düzenler) */
    const KL = kok.SmcAvKlip;
    if (KL && typeof KL.disaCiz === 'function') KL.disaCiz(() => M.ciz(ctx, film, t, mo));
    else M.ciz(ctx, film, t, mo);
    const k = logoCiz(ctx, o.logo, w, h, film, o.logoAyar, t, o.logoKarar);
    if (o.yak) {
      /* alttaki logo altyazı bandına uzanıyorsa altyazı logonun üstüne kalkar (u boşlukla); Sonda'da ('son') taban yok */
      const taban = k && k.konum !== 'son' && k.konum.slice(-3) === 'alt' ? k.y - Math.min(w, h) / 100 : null;
      const AY = kok.SmcAvAltyazi;
      if (o.kelime && AY && typeof AY.ciz === 'function' && AY.ciz(ctx, o.kelime, t, w, h, { taban, platform: o.platform })) return;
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
    kareCiz(cv.getContext('2d'), film, t, { w: ol.w, h: ol.h, logo: o.logo, logoAyar: o.logoAyar, yak: o.yak, cueler: cueler(film), ozel: oz,
      logoKarar: o.logoKarar, logoPay: logoPay(ol.w, ol.h, film, o.logoAyar, o.logo) });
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
      sonIsit(o.logo);
      const qmax = o.ios ? 2 : 6, anahtar = FPS * ANAHTAR_SN, cizO = { w, h, logo: o.logo, logoAyar: o.logoAyar, yak: o.yak, cueler: cueler(film),
        kelime: o.kelime || null, platform: o.platform, logoKarar: o.logoKarar, logoPay: logoPay(w, h, film, o.logoAyar, o.logo) };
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
    sonIsit(o.logo);
    const ctx = cv.getContext('2d'), cizO = { w, h, logo: o.logo, logoAyar: o.logoAyar, yak: o.yak, cueler: cueler(film),
        kelime: o.kelime || null, platform: o.platform, logoKarar: o.logoKarar, logoPay: logoPay(w, h, film, o.logoAyar, o.logo) };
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
    LOGO_KONUM_TUM, logoSonAralik, logoPay, kutuDoluluk, otoSec, logoOtoKarar, logoArkaPlan, logoSaydam, logoRenkUyum, logoBoya, logoTuret, murekkepRenk, baskinRenk, sonHazirla, sonKart, sonIsit,
  };
});
