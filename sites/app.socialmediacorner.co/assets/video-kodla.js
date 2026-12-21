/* video-kodla.js — SmcVideoKodla: filmden bağımsız cihaz içi video kodlayıcı (WebCodecs H.264 + AAC → faststart MP4; olmazsa
   MediaRecorder gerçek zamanlı kayıt). Ağ yok. AI Video (aivideo-disa.js) ve Editör aynı yolu kullanır; kare içeriğini
   çağıran kareCiz ile verir.
   - kodla(o) → Promise<Blob> ; kodlaSonuc(o) → Promise<{blob, uzanti, tur, boyut, sure, sesVar, bitHizi, deneme, inceleme} |
     {blob, uzanti, tur, boyut, sure, sesVar, gercekZaman:true}>.
   - o: {w, h, fps=30, sure (sn) | kareSayisi, kareCiz(ctx, t, {k, gercekZaman}) → void|Promise, ses: AudioBuffer|null,
     sinyal: AbortSignal, ilerleme(oran, asama), yol ('webcodecs' varsayılan | 'webcodecs-sessiz' | 'mediarecorder-mp4' |
     'mediarecorder-webm'), codec (avc1.*), mime (MediaRecorder), baglam (AudioContext, MediaRecorder + ses), ios, dusuk,
     gorunurluk(gizli), denemeBasla(deneme), denemeBitir(), onek (hata öneki), sesBaslaMs (askıdaki bağlamı sürdürme süresi, 4 sn)}.
   - Askıdaki AudioContext'in resume() beklemesi iptal sinyali ve zaman aşımıyla yarışır (jest dışı bağlam asılı kalmaz → 'kayit').
   - Kare sayısı = ceil(sure·fps) (kareSayisi verilirse o); kare k'nin damgası round(k·1e6/fps) µs; 2 sn'de bir anahtar kare;
     kuyruk ≤ 6 (iOS ≤ 2). Ses 1024 örneklik AudioData parçaları (tek ara tampon) → AAC; mux'a oncu 1024. 25 MB üstü → bir kez
     %80 bit hızıyla yeniden. Öz-denetim AivideoMux.incele (moov, video izi, süre ± 0,1 + 1/fps, ses izi).
   - WebCodecs yolunda kareCiz her kare için beklenir; MediaRecorder yolunda yalnız ilk kare beklenir, döngü duvar saatiyle akar
     (kareCiz senkron çağrılır, {gercekZaman:true}). Sekme gizlenince duraklar (gorunurluk geri çağrısı).
   - Hatalar: Error(onek + ': ' + kod), e.kod ∈ iptal | arkaplan | kodlama | denetim | destek | kayit.
   Klasik <script defer> ile yüklenir (aivideo-mux SONRA bu dosya); tek genel ad window.SmcVideoKodla. Node testinde module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcVideoKodla) kok.SmcVideoKodla = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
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

  const hataYapan = onek => (kod, neden) => { const e = new Error(onek + ': ' + kod); e.kod = kod; if (neden) e.neden = neden; return e; };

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

  /* kareSayisi(sure, fps) → ceil(sure·fps); kayan nokta artığı (1,1·30 = 33,000…04) yukarı yuvarlanmaz */
  function kareSayisi(sure, fps) {
    const n = Number(sure) * Number(fps);
    if (!(n > 0)) return 0;
    return Math.ceil(Math.round(n * 1e6) / 1e6);
  }

  /* sesKuyrukSiniri({ios, dusuk}) → AudioEncoder kuyruğunda bekleyen parça üst sınırı (düşük bellekte 8, yoksa 32) */
  function sesKuyrukSiniri(o) { return o && (o.ios || o.dusuk) ? 8 : 32; }

  /* kuyrukBekle(enc) — 'dequeue' olayı varsa onu bekler (1 sn güvenlik süresiyle, kapanan kodlayıcı asılı kalmasın);
     olay desteklenmiyorsa 15 ms yoklar. */
  function kuyrukBekle(enc) {
    return new Promise(ok => {
      let bitti = false, z = 0;
      const olay = 'ondequeue' in enc && typeof enc.addEventListener === 'function';
      const f = () => { if (bitti) return; bitti = true; clearTimeout(z); if (olay) enc.removeEventListener('dequeue', f); ok(); };
      if (olay) enc.addEventListener('dequeue', f);
      z = setTimeout(f, olay ? 1000 : 15);
    });
  }
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  const iptalMi = s => !!(s && s.aborted);
  const SES_BASLA_MS = 4000;
  /* surdur(ac, sinyal, ms, hataYap) — askıdaki AudioContext'i sürdürür; resume() jest dışında (Safari/WebKit) hiç çözülmeyebilir:
     iptal sinyaliyle ('iptal') ve ms zaman aşımıyla ('kayit'; bağlam o an çalışıyorsa sürer) yarışır, asılı kalmaz. */
  function surdur(ac, sinyal, ms, hataYap) {
    return new Promise((ok, red) => {
      let bitti = false, z = 0;
      const son = (f, v) => {
        if (bitti) return;
        bitti = true; clearTimeout(z);
        if (sinyal && typeof sinyal.removeEventListener === 'function') sinyal.removeEventListener('abort', ab);
        f(v);
      };
      const ab = () => son(red, hataYap('iptal'));
      if (iptalMi(sinyal)) { ab(); return; }
      if (sinyal && typeof sinyal.addEventListener === 'function') sinyal.addEventListener('abort', ab);
      z = setTimeout(() => (ac.state === 'running' ? son(ok) : son(red, hataYap('kayit'))), ms > 0 ? ms : SES_BASLA_MS);
      let p;
      try { p = ac.resume(); } catch (x) { son(red, hataYap('kayit', x)); return; }
      Promise.resolve(p).then(() => son(ok), x => son(red, hataYap('kayit', x)));
    });
  }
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
  function tuval(w, h, hataYap) {
    const d = kok.document;
    if (d && typeof d.createElement === 'function') { const c = d.createElement('canvas'); c.width = w; c.height = h; return c; }
    if (typeof kok.OffscreenCanvas === 'function') return new kok.OffscreenCanvas(w, h);
    throw hataYap('destek');
  }
  /* kanallar(x) → Float32Array[] (SmcAvSes yüklüyse onunki; değilse aynı kural: AudioBuffer, Float32Array ya da dizi; kopya değil) */
  function kanallar(x) {
    const S = kok.SmcAvSes;
    if (S && typeof S.kanallar === 'function') return S.kanallar(x);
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
  function sesKanallari(buf, sure) {
    if (!buf) return null;
    const K = kanallar(buf).slice(0, 2);
    if (!K.length) return null;
    const sr = buf.sampleRate || 48000, n = Math.min(K[0].length, Math.round(sure * sr));
    return { K: K.map(x => x.subarray(0, n)), sr, n };
  }
  function denetle(buf, beklenenSn, sesVar, fps) {
    const r = kok.AivideoMux.incele(buf);
    const yol = r.yollar || [], izler = r.izler || [];
    const v = izler.find(x => x.tur === 'video'), a = izler.find(x => x.tur === 'ses' || x.tur === 'audio' || x.tur === 'soun');
    const ok = yol.indexOf('moov') >= 0 && !!v && Math.abs((r.sureSn || 0) - beklenenSn) <= 0.1 + 1 / fps && (!sesVar || !!a);
    return { ok, inceleme: r };
  }

  /* hazirla(o) → iç ayar: kare sayısı, süre, fps, hata yapıcı */
  function hazirla(o) {
    const fps = Number(o.fps) > 0 ? Number(o.fps) : FPS;
    const toplam = Number(o.kareSayisi) > 0 ? Math.floor(Number(o.kareSayisi)) : kareSayisi(o.sure, fps);
    return { fps, toplam, sure: toplam / fps, hataYap: hataYapan(o.onek || 'video-kodla') };
  }

  /* ---------- WebCodecs ---------- */
  async function webcodecsBir(o, c, bit, deneme) {
    const Mux = kok.AivideoMux, w = o.w, h = o.h, hataYap = c.hataYap, fps = c.fps;
    const toplam = c.toplam, sure = c.sure, kareUs = 1e6 / fps;
    const ses = (o.yol || 'webcodecs') === 'webcodecs' ? sesKanallari(o.ses, sure) : null;
    const mux = Mux.olustur({ video: { codec: 'avc', genislik: w, yukseklik: h, fps }, ses: ses ? { codec: 'aac', ornekHizi: ses.sr, kanal: ses.K.length, oncu: AAC_ONCU } : null });
    let hata = null, ve = null, ae = null;
    if (o.denemeBasla) o.denemeBasla(deneme);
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
    let kapandi = false;
    const kapat = () => {
      if (belge) belge.removeEventListener('visibilitychange', gor);
      [ve, ae].forEach(e => { try { if (e && e.state !== 'closed') e.close(); } catch (_) { /* kapalı */ } });
      if (!kapandi) { kapandi = true; if (o.denemeBitir) o.denemeBitir(); }
    };
    try {
      if (ses) {
        ae = new kok.AudioEncoder({
          output: (ck, meta) => {
            try {
              const b = new Uint8Array(ck.byteLength); ck.copyTo(b);
              const asc = meta && meta.decoderConfig && meta.decoderConfig.description;
              mux.sesEkle(b, ck.timestamp, ck.duration || SES_PARCA * 1e6 / ses.sr, asc || undefined);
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
          for (let k = 0; k < ch; k++) d.set(ses.K[k].subarray(i, i + n), k * n);
          const ad = new kok.AudioData({ format: 'f32-planar', sampleRate: ses.sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(i * 1e6 / ses.sr), data: d });
          try { ae.encode(ad); } finally { ad.close(); }
          if (ae.encodeQueueSize > sesQ) await kuyrukBekle(ae);
        }
        await ae.flush();
        if (iptalMi(o.sinyal)) throw hataYap('iptal');
      }
      ve = new kok.VideoEncoder({
        output: (ck, meta) => {
          try {
            const b = new Uint8Array(ck.byteLength); ck.copyTo(b);
            const avcC = meta && meta.decoderConfig && meta.decoderConfig.description;
            mux.videoEkle(b, ck.timestamp, ck.duration || kareUs, ck.type === 'key', avcC || undefined);
          } catch (x) { hata = hata || x; }
        },
        error: x => { hata = hata || x; },
      });
      ve.configure({ codec: o.codec || AVC[0], width: w, height: h, bitrate: bit, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' });
      const cv = tuval(w, h, hataYap), ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
      const qmax = o.ios ? 2 : 6, anahtar = fps * ANAHTAR_SN;
      for (let k = 0; k < toplam; k++) {
        if (iptalMi(o.sinyal)) throw hataYap('iptal');
        if (gizli) await gorunurBekle();
        if (hata) throw hataYap('kodlama', hata);
        await o.kareCiz(ctx, k / fps, { k, gercekZaman: false });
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
      const buf = mux.bitir(), d = denetle(buf, sure, !!ses, fps);
      if (!d.ok) throw hataYap('denetim');
      if (iptalMi(o.sinyal)) throw hataYap('iptal');
      return { buf, sure, sesVar: !!ses, inceleme: d.inceleme };
    } catch (x) {
      /* Sekme gizlendikten sonra kodlayıcı kendiliğinden kapanmışsa (iOS) ayrı kod: "tekrar başlat" */
      const kapanmis = arkaplan && [ve, ae].some(e => e && e.state === 'closed');
      kapat();
      if (iptalMi(o.sinyal)) throw hataYap('iptal');
      if (kapanmis && (!x || !x.kod || x.kod === 'kodlama')) throw hataYap('arkaplan', x);
      throw x && x.kod ? x : hataYap('kodlama', x);
    }
  }
  async function webcodecsAktar(o, c) {
    let bit = bitHizi(c.sure);
    for (let deneme = 0; ; deneme++) {
      const r = await webcodecsBir(o, c, bit, deneme);
      const k = yenidenKodla(r.buf.byteLength, bit, deneme);
      if (!k.tekrar) {
        return { blob: new Blob([r.buf], { type: 'video/mp4' }), uzanti: 'mp4', tur: 'video/mp4', boyut: r.buf.byteLength, sure: r.sure,
          sesVar: r.sesVar, bitHizi: bit, deneme, inceleme: r.inceleme };
      }
      bit = k.bitHizi;
      if (o.ilerleme) o.ilerleme(0, 'yeniden');
    }
  }

  /* ---------- MediaRecorder (gerçek zamanlı) ---------- */
  async function kayitAktar(o, c) {
    const w = o.w, h = o.h, hataYap = c.hataYap, fps = c.fps, sure = c.sure;
    const cv = tuval(w, h, hataYap);
    if (typeof cv.captureStream !== 'function') throw hataYap('destek');
    const ctx = cv.getContext('2d');
    await o.kareCiz(ctx, 0, { k: 0, gercekZaman: false });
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
      if (kaynak && ac.state === 'suspended' && typeof ac.resume === 'function') await surdur(ac, o.sinyal, o.sesBaslaMs, hataYap);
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
        const k = Math.max(0, Math.floor(t * fps));
        if (k !== son) {
          son = k;
          /* gerçek zamanlı kayıtta kare beklenmez (bekleme kaydı dondurur, ses akar): kareCiz senkron çağrılır */
          o.kareCiz(ctx, k / fps, { k, gercekZaman: true });
          if (vt.requestFrame) vt.requestFrame();
          if (o.ilerleme && k % 6 === 0) o.ilerleme(t / sure, 'kayit');
        }
        await bekle(Math.max(1, Math.floor(1000 / fps / 2)));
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

  /* kodlaSonuc(o) → Promise<sonuç nesnesi> — yol seçimi; boyut/kareCiz denetimi; ön iptal */
  async function kodlaSonuc(o) {
    o = o || {};
    const c = hazirla(o), yol = o.yol || 'webcodecs';
    if (!(o.w > 0 && o.h > 0) || typeof o.kareCiz !== 'function') throw c.hataYap('destek');
    if (iptalMi(o.sinyal)) throw c.hataYap('iptal');
    if (yol === 'webcodecs' || yol === 'webcodecs-sessiz') return webcodecsAktar(o, c);
    if (yol === 'mediarecorder-mp4' || yol === 'mediarecorder-webm') return kayitAktar(o, c);
    throw c.hataYap('destek');
  }
  /* kodla({w, h, fps, sure, kareCiz, ses, sinyal, ilerleme, ...}) → Promise<Blob> */
  async function kodla(o) { return (await kodlaSonuc(o)).blob; }

  return {
    FPS, ANAHTAR_SN, SINIR, AZAMI_BIT, ASGARI_BIT, SES_BIT, SES_PARCA, AAC_ONCU, AVC, AAC, MR_MP4, MR_WEBM,
    bitHizi, yenidenKodla, kareSayisi, sesKuyrukSiniri, surdur, kodla, kodlaSonuc,
  };
});
