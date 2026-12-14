/* aivideo-mux.js — AivideoMux: bağımlılıksız, saf JS ISO-BMFF (MP4) yazıcı ve okuyucu (DOM yok, ağ yok, Worker/WASM/eval yok).
   - olustur({video:{codec:'avc', genislik, yukseklik, fps, avcC}, ses:{codec:'aac', ornekHizi, kanal, asc}|null}, {ofset64})
     → { videoEkle(veri, zamanUs, sureUs, anahtar, avcC?), sesEkle(veri, zamanUs, sureUs, asc?), bitir() → ArrayBuffer, durum() }.
   - Çıktı: ftyp (isom/iso2/avc1/mp41) + moov ÖNDE (faststart) + tek mdat. Örnekler ~0,5 sn'lik parçalar halinde iz iz serpiştirilir.
   - Video verisi WebCodecs VideoEncoder {avc:{format:'avc'}} çıktısıdır: AVCC (uzunluk önekli NAL). avcC = ilk
     metadata.decoderConfig.description. Ses AAC-LC ham çerçeve; asc = AudioSpecificConfig (kodlayıcının
     ilk decoderConfig.description'ı sesEkle ile verilirse o; yoksa ornekHizi/kanal'dan üretilir).
   - Örnekler kod çözme sırasında ve zaman damgası azalmadan gelmeli (B-kare/ctts yok). Her iz kendi ilk damgasından 0'a çekilir.
   - ses.oncu (isteğe bağlı, örnek sayısı; AAC kodlayıcı ön dolgusu için tipik 1024) verilirse ses izine edts/elst yazılır:
     media_time = oncu, segment_duration = (medya süresi − oncu) film ölçeğinde; oynatıcı ilk oncu örneği atlar. Verilmezse çıktı aynen eskisi.
   - incele(buf) → {kutular, sureSn, izler:[{tur, codec, ornekSayisi, ...}]}: testler ve dışa aktarma sonrası öz-denetim için.
   Klasik <script defer> ile yüklenir; tek genel ad window.AivideoMux. Node testinde module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.AivideoMux) kok.AivideoMux = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VIDEO_OLCEK = 90000;      // video zaman ölçeği (30/25/24/60 fps tam bölünür)
  const FILM_OLCEK = 1000;        // mvhd/tkhd zaman ölçeği
  const PARCA_US = 500000;        // serpiştirme parçası ~0,5 sn
  const U32 = 0xffffffff;
  const AAC_HIZ = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  const ENC = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

  /* ---------- bayt yardımcıları ---------- */
  function ascii(s) {
    if (ENC) return ENC.encode(s);
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0x7f;
    return b;
  }
  function birlestir(parcalar) {
    let n = 0;
    for (const p of parcalar) n += p.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const p of parcalar) { o.set(p, k); k += p.length; }
    return o;
  }
  function u8(...v) { return Uint8Array.from(v.map(x => x & 0xff)); }
  function u16(v) { return u8(v >>> 8, v); }
  function u24(v) { return u8(v >>> 16, v >>> 8, v); }
  function u32(v) { return u8(v >>> 24, v >>> 16, v >>> 8, v); }
  function u64(v) {
    const hi = Math.floor(v / 4294967296), lo = v - hi * 4294967296;
    return birlestir([u32(hi), u32(lo)]);
  }
  function sifir(n) { return new Uint8Array(n); }
  function kutu(tip, ...parcalar) {
    const govde = birlestir(parcalar);
    return birlestir([u32(govde.length + 8), ascii(tip), govde]);
  }
  function tamKutu(tip, surum, bayrak, ...parcalar) {
    return kutu(tip, u8(surum), u24(bayrak), ...parcalar);
  }
  function baytlar(v, ad) {
    if (v instanceof Uint8Array) return v;
    if (v instanceof ArrayBuffer) return new Uint8Array(v);
    if (ArrayBuffer.isView(v)) return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    throw new TypeError(ad + ': Uint8Array/ArrayBuffer bekleniyor');
  }
  const kopya = (v, ad) => baytlar(v, ad).slice();
  const MATRIS = birlestir([u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000)]);

  /* ---------- AAC AudioSpecificConfig ---------- */
  function ascUret(ornekHizi, kanal) {
    const hz = Math.round(Number(ornekHizi));
    const ch = Math.round(Number(kanal));
    if (!(hz > 0) || !(ch >= 1 && ch <= 7)) throw new RangeError('ascUret: geçersiz örnek hızı/kanal');
    const i = AAC_HIZ.indexOf(hz);
    if (i >= 0) return u8((2 << 3) | (i >> 1), ((i & 1) << 7) | (ch << 3));
    // açık frekans (indeks 15 + 24 bit): 5+4+24+4 = 37 bit → 5 bayt
    const bit = [];
    const yaz = (v, n) => { for (let k = n - 1; k >= 0; k--) bit.push((v >>> k) & 1); };
    yaz(2, 5); yaz(15, 4); yaz(hz, 24); yaz(ch, 4);
    while (bit.length % 8) bit.push(0);
    const o = new Uint8Array(bit.length / 8);
    for (let k = 0; k < bit.length; k++) o[k >> 3] |= bit[k] << (7 - (k & 7));
    return o;
  }
  function avcCodecAdi(avcC) {
    const b = baytlar(avcC, 'avcC');
    if (b.length < 4) return 'avc1';
    const h = x => x.toString(16).padStart(2, '0');
    return 'avc1.' + h(b[1]) + h(b[2]) + h(b[3]);
  }
  function aacCodecAdi(asc) {
    const b = baytlar(asc, 'asc');
    const aot = b.length ? b[0] >> 3 : 2;
    return 'mp4a.40.' + (aot || 2);
  }

  /* ---------- MPEG-4 tanımlayıcı (esds) ---------- */
  function tanimlayici(etiket, govde) {
    const uz = [];
    let n = govde.length;
    uz.unshift(n & 0x7f);
    n >>>= 7;
    while (n > 0) { uz.unshift((n & 0x7f) | 0x80); n >>>= 7; }
    return birlestir([u8(etiket), Uint8Array.from(uz), govde]);
  }
  function esds(asc, izId, ortBit) {
    const dsi = tanimlayici(5, asc);
    const dcd = tanimlayici(4, birlestir([u8(0x40, (0x05 << 2) | 1), u24(0), u32(ortBit), u32(ortBit), dsi]));
    const sl = tanimlayici(6, u8(2));
    const es = tanimlayici(3, birlestir([u16(izId), u8(0), dcd, sl]));
    return tamKutu('esds', 0, 0, es);
  }

  /* ---------- iz tablosu kutuları ---------- */
  function stts(deltalar) {
    const kos = [];
    for (const d of deltalar) {
      const s = kos[kos.length - 1];
      if (s && s[1] === d) s[0]++;
      else kos.push([1, d]);
    }
    return tamKutu('stts', 0, 0, u32(kos.length), ...kos.map(([n, d]) => birlestir([u32(n), u32(d)])));
  }
  function stsc(parcalar) {
    const kos = [];
    parcalar.forEach((p, i) => {
      const s = kos[kos.length - 1];
      if (!s || s[1] !== p.ornekler.length) kos.push([i + 1, p.ornekler.length]);
    });
    return tamKutu('stsc', 0, 0, u32(kos.length), ...kos.map(([ilk, n]) => birlestir([u32(ilk), u32(n), u32(1)])));
  }
  function stsz(boyutlar) {
    const g = new Uint8Array(12 + boyutlar.length * 4);
    const dv = new DataView(g.buffer);
    dv.setUint32(4, 0); dv.setUint32(8, boyutlar.length);
    boyutlar.forEach((b, i) => dv.setUint32(12 + i * 4, b));
    return kutu('stsz', g);
  }
  function stco(ofsetler, genis) {
    const w = genis ? 8 : 4;
    const g = new Uint8Array(8 + ofsetler.length * w);
    const dv = new DataView(g.buffer);
    dv.setUint32(4, ofsetler.length);
    ofsetler.forEach((o, i) => {
      if (genis) { dv.setUint32(8 + i * 8, Math.floor(o / 4294967296)); dv.setUint32(12 + i * 8, o >>> 0); }
      else dv.setUint32(8 + i * 4, o);
    });
    return kutu(genis ? 'co64' : 'stco', g);
  }
  function stss(anahtarlar) {
    return tamKutu('stss', 0, 0, u32(anahtarlar.length), ...anahtarlar.map(n => u32(n)));
  }
  function avc1(v, avcC) {
    const ad = sifir(32);
    return kutu('avc1',
      sifir(6), u16(1), sifir(16), u16(v.genislik), u16(v.yukseklik),
      u32(0x00480000), u32(0x00480000), u32(0), u16(1), ad, u16(0x0018), u16(0xffff),
      kutu('avcC', avcC));
  }
  function mp4a(s, izId, ortBit) {
    return kutu('mp4a',
      sifir(6), u16(1), sifir(8), u16(s.kanal), u16(16), u16(0), u16(0), u32((s.ornekHizi & 0xffff) * 65536 >>> 0),
      esds(s.asc, izId, ortBit));
  }
  const surumlu = (v) => v > U32;
  function zaman(v, n) { return surumlu(v) || n ? u64(v) : u32(v); }

  function trakKutusu(iz, izId, parcaOfsetleri, genis, filmSure) {
    const video = iz.tur === 'video';
    const izSure = sunumSure(iz);
    const v1 = surumlu(iz.medyaSure) || surumlu(filmSure);
    const tkhd = tamKutu('tkhd', v1 ? 1 : 0, 3,
      v1 ? sifir(16) : sifir(8), u32(izId), u32(0), zaman(izSure, v1),
      sifir(8), u16(0), u16(0), u16(video ? 0 : 0x0100), u16(0), MATRIS,
      u32(video ? iz.cfg.genislik * 65536 : 0), u32(video ? iz.cfg.yukseklik * 65536 : 0));
    const mdhd = tamKutu('mdhd', v1 ? 1 : 0, 0,
      v1 ? sifir(16) : sifir(8), u32(iz.olcek), zaman(iz.medyaSure, v1), u16(0x55c4), u16(0));
    const hdlr = tamKutu('hdlr', 0, 0, u32(0), ascii(video ? 'vide' : 'soun'), sifir(12),
      ascii(video ? 'VideoHandler' : 'SoundHandler'), u8(0));
    const xmhd = video ? tamKutu('vmhd', 0, 1, sifir(8)) : tamKutu('smhd', 0, 0, sifir(4));
    const dinf = kutu('dinf', tamKutu('dref', 0, 0, u32(1), tamKutu('url ', 0, 1)));
    const ortBit = iz.medyaSure > 0 ? Math.round(iz.veriBoyutu * 8 * iz.olcek / iz.medyaSure) >>> 0 : 0;
    const giris = video ? avc1(iz.cfg, iz.avcC) : mp4a(iz.cfg, izId, ortBit);
    const tablo = [
      tamKutu('stsd', 0, 0, u32(1), giris),
      stts(iz.deltalar),
    ];
    if (video) tablo.push(stss(iz.anahtarlar));
    tablo.push(stsc(iz.parcalar), stsz(iz.ornekler.map(o => o.veri.length)), stco(parcaOfsetleri, genis));
    const stbl = kutu('stbl', ...tablo);
    const mdia = kutu('mdia', mdhd, hdlr, kutu('minf', xmhd, dinf, stbl));
    return iz.oncu > 0 ? kutu('trak', tkhd, edts(izSure, iz.oncu), mdia) : kutu('trak', tkhd, mdia);
  }
  // iz sunum süresi (film ölçeğinde): elst varsa ön dolgu düşülür
  function sunumSure(iz) {
    const n = iz.oncu > 0 ? Math.max(0, iz.medyaSure - iz.oncu) : iz.medyaSure;
    return Math.round(n * FILM_OLCEK / iz.olcek);
  }
  function edts(segSure, medyaZaman) {
    const v1 = surumlu(segSure) || surumlu(medyaZaman);
    return kutu('edts', tamKutu('elst', v1 ? 1 : 0, 0, u32(1),
      v1 ? u64(segSure) : u32(segSure), v1 ? u64(medyaZaman) : u32(medyaZaman), u16(1), u16(0)));
  }

  /* ---------- yerleşim: stco mu co64 mü, mdat 32 mi 64 bit mi ---------- */
  function yerlesimSec(ftypBoyutu, moov32, moov64, veriBoyutu, zorla64) {
    const mdat32 = veriBoyutu + 8 <= U32;
    const basBoyutu = mdat32 ? 8 : 16;
    let genis = !!zorla64;
    if (!genis && ftypBoyutu + moov32 + basBoyutu + veriBoyutu > U32) genis = true;
    const moov = genis ? moov64 : moov32;
    const veriBasi = ftypBoyutu + moov + basBoyutu;
    return { genis, mdat64: !mdat32, mdatBas: basBoyutu, veriBasi, toplam: veriBasi + veriBoyutu };
  }

  /* ---------- yazıcı ---------- */
  function olustur(ayar, sec) {
    ayar = ayar || {};
    sec = sec || {};
    const v = ayar.video;
    if (!v || (v.codec && v.codec !== 'avc')) throw new TypeError('olustur: video {codec:"avc"} gerekli');
    const gen = Math.round(Number(v.genislik)), yuk = Math.round(Number(v.yukseklik));
    if (!(gen > 0 && gen <= 65535 && yuk > 0 && yuk <= 65535)) throw new RangeError('olustur: geçersiz video boyutu');
    const fps = Number(v.fps) > 0 ? Number(v.fps) : 30;
    const video = {
      tur: 'video', olcek: VIDEO_OLCEK, cfg: { genislik: gen, yukseklik: yuk, fps },
      avcC: v.avcC ? kopya(v.avcC, 'avcC') : null, ornekler: [], varsayilanUs: 1e6 / fps,
    };
    let ses = null;
    if (ayar.ses) {
      const s = ayar.ses;
      if (s.codec && s.codec !== 'aac') throw new TypeError('olustur: ses yalnız {codec:"aac"}');
      const hz = Math.round(Number(s.ornekHizi)), ch = Math.round(Number(s.kanal || 2));
      if (!(hz > 0 && hz <= 65535)) throw new RangeError('olustur: geçersiz ses örnek hızı');
      const asc = s.asc && baytlar(s.asc, 'asc').length ? kopya(s.asc, 'asc') : ascUret(hz, ch);
      const oncu = Math.round(Number(s.oncu) || 0);
      if (!(oncu >= 0 && oncu <= hz)) throw new RangeError('olustur: geçersiz ses oncu');
      ses = { tur: 'ses', olcek: hz, cfg: { ornekHizi: hz, kanal: ch, asc }, ornekler: [], varsayilanUs: 1024 * 1e6 / hz, oncu };
    }
    let bitti = false;

    function ekle(iz, veri, zamanUs, sureUs, anahtar) {
      if (bitti) throw new Error('AivideoMux: bitir() sonrası örnek eklenemez');
      const b = kopya(veri, 'veri');
      if (!b.length) throw new RangeError('AivideoMux: boş örnek');
      const t = Number(zamanUs);
      if (!Number.isFinite(t)) throw new RangeError('AivideoMux: zamanUs sayı olmalı');
      const onceki = iz.ornekler[iz.ornekler.length - 1];
      if (onceki && t < onceki.t) throw new RangeError('AivideoMux: zaman damgası geri gitti (B-kare/ctts desteklenmez)');
      const d = Number(sureUs);
      iz.ornekler.push({ veri: b, t, d: Number.isFinite(d) && d > 0 ? d : iz.varsayilanUs, k: !!anahtar });
    }

    function videoEkle(veri, zamanUs, sureUs, anahtar, avcC) {
      if (bitti) throw new Error('AivideoMux: bitir() sonrası örnek eklenemez');
      if (avcC && !video.avcC) {
        const a = baytlar(avcC, 'avcC');
        if (a.length) video.avcC = a.slice();
      }
      if (!video.ornekler.length && !anahtar) throw new RangeError('AivideoMux: ilk video örneği anahtar kare olmalı');
      ekle(video, veri, zamanUs, sureUs, anahtar);
    }
    function sesEkle(veri, zamanUs, sureUs, asc) {
      if (!ses) throw new Error('AivideoMux: ses izi tanımlı değil');
      if (asc && !ses.ascKodlayici) {
        const a = baytlar(asc, 'asc');
        if (a.length >= 2) { ses.cfg.asc = a.slice(); ses.ascKodlayici = true; }
      }
      ekle(ses, veri, zamanUs, sureUs, true);
    }

    function hazirla(iz) {
      const o = iz.ornekler, S = iz.olcek, t0 = o[0].t;
      const tik = us => Math.round((us - t0) * S / 1e6);
      iz.deltalar = o.map((x, i) => {
        const d = i + 1 < o.length ? tik(o[i + 1].t) - tik(x.t) : Math.round(x.d * S / 1e6);
        return Math.max(i + 1 < o.length ? 0 : 1, d);
      });
      iz.medyaSure = iz.deltalar.reduce((a, b) => a + b, 0);
      iz.anahtarlar = [];
      o.forEach((x, i) => { if (x.k) iz.anahtarlar.push(i + 1); });
      iz.veriBoyutu = o.reduce((a, x) => a + x.veri.length, 0);
      iz.parcalar = [];
      let p = null;
      for (const x of o) {
        if (!p || (x.t - t0) - p.bas >= PARCA_US) { p = { iz, bas: x.t - t0, ornekler: [], boyut: 0 }; iz.parcalar.push(p); }
        p.ornekler.push(x);
        p.boyut += x.veri.length;
      }
    }

    function bitir() {
      if (bitti) throw new Error('AivideoMux: bitir() bir kez çağrılır');
      if (!video.ornekler.length) throw new Error('AivideoMux: video örneği yok');
      if (!video.avcC || video.avcC.length < 7) throw new Error('AivideoMux: avcC (decoderConfig.description) yok');
      bitti = true;
      const izler = [video];
      if (ses && ses.ornekler.length) izler.push(ses);
      izler.forEach(hazirla);
      // serpiştirme: parçalar başlangıç zamanına göre, eşitte video önce
      const sira = [];
      izler.forEach((iz, ii) => iz.parcalar.forEach(p => sira.push({ p, ii })));
      sira.sort((a, b) => a.p.bas - b.p.bas || a.ii - b.ii);
      let rel = 0;
      for (const { p } of sira) { p.rel = rel; rel += p.boyut; }
      const veriBoyutu = rel;
      const filmSure = Math.max(...izler.map(sunumSure));

      const ftyp = kutu('ftyp', ascii('isom'), u32(0x200), ascii('isom'), ascii('iso2'), ascii('avc1'), ascii('mp41'));
      const moovYap = (taban, genis) => {
        const v1 = surumlu(filmSure);
        const mvhd = tamKutu('mvhd', v1 ? 1 : 0, 0, v1 ? sifir(16) : sifir(8), u32(FILM_OLCEK), zaman(filmSure, v1),
          u32(0x00010000), u16(0x0100), sifir(10), MATRIS, sifir(24), u32(izler.length + 1));
        const traklar = izler.map((iz, i) => trakKutusu(iz, i + 1, iz.parcalar.map(p => taban + p.rel), genis, filmSure));
        return kutu('moov', mvhd, ...traklar);
      };
      // moov boyutu ofset değerlerinden bağımsızdır (alan genişliği sabit); önce iki biçimi ölç, sonra yerleşimi seç
      const m32 = moovYap(0, false).length, m64 = moovYap(0, true).length;
      const y = yerlesimSec(ftyp.length, m32, m64, veriBoyutu, sec.ofset64);
      const moov = moovYap(y.veriBasi, y.genis);
      if (moov.length !== (y.genis ? m64 : m32)) throw new Error('AivideoMux: moov boyutu tutarsız');

      const cikti = new Uint8Array(y.toplam);
      let k = 0;
      cikti.set(ftyp, k); k += ftyp.length;
      cikti.set(moov, k); k += moov.length;
      const dv = new DataView(cikti.buffer);
      if (y.mdat64) {
        dv.setUint32(k, 1); cikti.set(ascii('mdat'), k + 4);
        const top = veriBoyutu + 16;
        dv.setUint32(k + 8, Math.floor(top / 4294967296)); dv.setUint32(k + 12, top >>> 0);
      } else {
        dv.setUint32(k, veriBoyutu + 8); cikti.set(ascii('mdat'), k + 4);
      }
      k += y.mdatBas;
      for (const { p } of sira) for (const x of p.ornekler) { cikti.set(x.veri, k); k += x.veri.length; }
      // belleği bırak
      izler.forEach(iz => { iz.ornekler.length = 0; iz.parcalar = []; });
      return cikti.buffer;
    }

    function durum() {
      return {
        bitti,
        video: video.ornekler.length,
        ses: ses ? ses.ornekler.length : 0,
        bayt: video.ornekler.reduce((a, x) => a + x.veri.length, 0) + (ses ? ses.ornekler.reduce((a, x) => a + x.veri.length, 0) : 0),
        avcC: !!video.avcC,
      };
    }

    return { videoEkle, sesEkle, bitir, durum };
  }

  /* ---------- okuyucu ---------- */
  const KAP = new Set(['moov', 'trak', 'mdia', 'minf', 'dinf', 'stbl', 'edts', 'udta']);
  function kutulariOku(dv, bas, son, yol, cikis) {
    let k = bas;
    while (k + 8 <= son) {
      let boy = dv.getUint32(k);
      const tip = String.fromCharCode(dv.getUint8(k + 4), dv.getUint8(k + 5), dv.getUint8(k + 6), dv.getUint8(k + 7));
      let bas2 = 8;
      if (boy === 1) {
        if (k + 16 > son) throw new Error('incele: kesik largesize');
        boy = dv.getUint32(k + 8) * 4294967296 + dv.getUint32(k + 12);
        bas2 = 16;
      } else if (boy === 0) boy = son - k;
      if (boy < bas2 || k + boy > son) throw new Error('incele: bozuk kutu ' + JSON.stringify(tip) + ' @' + k);
      const d = { tip, ofset: k, boyut: boy, govde: k + bas2, yol: yol ? yol + '/' + tip : tip, cocuk: [] };
      cikis.push(d);
      if (KAP.has(tip)) kutulariOku(dv, d.govde, k + boy, d.yol, d.cocuk);
      else if (tip === 'stsd') {
        const n = dv.getUint32(d.govde + 4);
        let e = d.govde + 8;
        for (let i = 0; i < n && e + 8 <= k + boy; i++) {
          const eb = dv.getUint32(e);
          const et = String.fromCharCode(dv.getUint8(e + 4), dv.getUint8(e + 5), dv.getUint8(e + 6), dv.getUint8(e + 7));
          const g = { tip: et, ofset: e, boyut: eb, govde: e + 8, yol: d.yol + '/' + et, cocuk: [] };
          d.cocuk.push(g);
          const sabit = et === 'avc1' || et === 'avc3' ? 78 : et === 'mp4a' ? 28 : -1;
          if (sabit >= 0) kutulariOku(dv, e + 8 + sabit, e + eb, g.yol, g.cocuk);
          if (eb < 8) break;
          e += eb;
        }
      }
      k += boy;
    }
    if (k !== son) throw new Error('incele: artık bayt @' + k);
    return cikis;
  }
  function bul(dugum, tip) {
    for (const c of dugum.cocuk) {
      if (c.tip === tip) return c;
      const r = bul(c, tip);
      if (r) return r;
    }
    return null;
  }
  function incele(buf, sec) {
    sec = sec || {};
    const b = baytlar(buf, 'incele');
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const kok = kutulariOku(dv, 0, b.length, '', []);
    const yollar = [];
    const gez = l => l.forEach(x => { yollar.push(x.yol); gez(x.cocuk); });
    gez(kok);
    const moov = kok.find(x => x.tip === 'moov');
    const sonuc = { kutular: kok.map(x => x.tip), yollar, sureSn: 0, izler: [] };
    if (!moov) return sonuc;
    const mvhd = moov.cocuk.find(x => x.tip === 'mvhd');
    if (mvhd) {
      const v1 = dv.getUint8(mvhd.govde) === 1;
      const olcek = dv.getUint32(mvhd.govde + (v1 ? 20 : 12));
      const sure = v1 ? dv.getUint32(mvhd.govde + 24) * 4294967296 + dv.getUint32(mvhd.govde + 28) : dv.getUint32(mvhd.govde + 16);
      sonuc.sureSn = olcek ? sure / olcek : 0;
      sonuc.filmOlcek = olcek;
    }
    for (const trak of moov.cocuk.filter(x => x.tip === 'trak')) {
      const hdlr = bul(trak, 'hdlr'), mdhd = bul(trak, 'mdhd'), stsd = bul(trak, 'stsd');
      const h = hdlr ? String.fromCharCode(...b.subarray(hdlr.govde + 8, hdlr.govde + 12)) : '';
      const iz = { tur: h === 'vide' ? 'video' : h === 'soun' ? 'ses' : h, codec: stsd && stsd.cocuk[0] ? stsd.cocuk[0].tip : '' };
      if (mdhd) {
        const v1 = dv.getUint8(mdhd.govde) === 1;
        iz.olcek = dv.getUint32(mdhd.govde + (v1 ? 20 : 12));
        iz.medyaSure = v1 ? dv.getUint32(mdhd.govde + 24) * 4294967296 + dv.getUint32(mdhd.govde + 28) : dv.getUint32(mdhd.govde + 16);
        iz.sureSn = iz.olcek ? iz.medyaSure / iz.olcek : 0;
      }
      const elstK = bul(trak, 'elst');
      if (elstK) {
        const v1 = dv.getUint8(elstK.govde) === 1, n = dv.getUint32(elstK.govde + 4), w = v1 ? 20 : 12;
        iz.elst = [];
        for (let i = 0; i < n; i++) {
          const e = elstK.govde + 8 + i * w;
          iz.elst.push(v1
            ? { sure: dv.getUint32(e) * 4294967296 + dv.getUint32(e + 4), medyaZaman: dv.getUint32(e + 8) * 4294967296 + dv.getUint32(e + 12), hiz: dv.getInt16(e + 16) }
            : { sure: dv.getUint32(e), medyaZaman: dv.getInt32(e + 4), hiz: dv.getInt16(e + 8) });
        }
      }
      const avcC = bul(trak, 'avcC'), esdsK = bul(trak, 'esds');
      if (avcC) iz.codecAdi = avcCodecAdi(b.subarray(avcC.govde, avcC.ofset + avcC.boyut));
      if (esdsK) iz.codecAdi = 'mp4a.40.' + ascOku(b.subarray(esdsK.govde + 4, esdsK.ofset + esdsK.boyut));
      const stszK = bul(trak, 'stsz'), stscK = bul(trak, 'stsc'), stssK = bul(trak, 'stss');
      const coK = bul(trak, 'stco') || bul(trak, 'co64'), sttsK = bul(trak, 'stts');
      const boyutlar = [];
      if (stszK) {
        const sabit = dv.getUint32(stszK.govde + 4), n = dv.getUint32(stszK.govde + 8);
        for (let i = 0; i < n; i++) boyutlar.push(sabit || dv.getUint32(stszK.govde + 12 + i * 4));
      }
      iz.ornekSayisi = boyutlar.length;
      iz.ofsetGenis = !!coK && coK.tip === 'co64';
      const parcaOfs = [];
      if (coK) {
        const n = dv.getUint32(coK.govde + 4);
        for (let i = 0; i < n; i++) {
          parcaOfs.push(iz.ofsetGenis
            ? dv.getUint32(coK.govde + 8 + i * 8) * 4294967296 + dv.getUint32(coK.govde + 12 + i * 8)
            : dv.getUint32(coK.govde + 8 + i * 4));
        }
      }
      iz.parcaSayisi = parcaOfs.length;
      if (stssK) {
        const n = dv.getUint32(stssK.govde + 4);
        iz.anahtarlar = [];
        for (let i = 0; i < n; i++) iz.anahtarlar.push(dv.getUint32(stssK.govde + 8 + i * 4));
      }
      if (sttsK) {
        const n = dv.getUint32(sttsK.govde + 4);
        iz.stts = [];
        for (let i = 0; i < n; i++) iz.stts.push([dv.getUint32(sttsK.govde + 8 + i * 8), dv.getUint32(sttsK.govde + 12 + i * 8)]);
      }
      if (sec.ayrinti && stscK) {
        const n = dv.getUint32(stscK.govde + 4), kos = [];
        for (let i = 0; i < n; i++) kos.push([dv.getUint32(stscK.govde + 8 + i * 12), dv.getUint32(stscK.govde + 12 + i * 12)]);
        const ofsetler = [];
        let s = 0;
        for (let c = 0; c < parcaOfs.length; c++) {
          let adet = 0;
          for (const [ilk, a] of kos) if (ilk <= c + 1) adet = a;
          let o = parcaOfs[c];
          for (let j = 0; j < adet && s < boyutlar.length; j++, s++) { ofsetler.push(o); o += boyutlar[s]; }
        }
        iz.parcaOfsetleri = parcaOfs;
        iz.ornekOfsetleri = ofsetler;
        iz.ornekBoyutlari = boyutlar;
      }
      sonuc.izler.push(iz);
    }
    return sonuc;
  }
  function tanimOku(b, k) {
    // MPEG-4 tanımlayıcı başlığı: etiket + 7 bitlik uzunluk dizisi → {etiket, govde, son}
    const etiket = b[k++];
    let n = 0, i = 0;
    do { n = (n << 7) | (b[k] & 0x7f); i++; } while (b[k++] & 0x80 && i < 4);
    return { etiket, govde: k, son: k + n };
  }
  function ascOku(es) {
    // ES_Descriptor(3) → ES_ID(2) + bayrak(1) → DecoderConfig(4) → 13 bayt → DecoderSpecificInfo(5) → ASC
    try {
      const e = tanimOku(es, 0);
      if (e.etiket !== 3) return 2;
      const bayrak = es[e.govde + 2];
      let k = e.govde + 3 + (bayrak & 0x80 ? 2 : 0);
      if (bayrak & 0x40) k += 1 + es[k];
      if (bayrak & 0x20) k += 2;
      const d = tanimOku(es, k);
      if (d.etiket !== 4) return 2;
      const s = tanimOku(es, d.govde + 13);
      if (s.etiket !== 5 || s.son <= s.govde) return 2;
      return (es[s.govde] >> 3) || 2;
    } catch (_) { return 2; }
  }

  return { olustur, incele, ascUret, avcCodecAdi, aacCodecAdi, _yerlesimSec: yerlesimSec, VIDEO_OLCEK, PARCA_US };
});
