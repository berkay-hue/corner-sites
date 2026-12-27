/* kvux14 (AK-D6b): WebM süre yaması. MediaRecorder'ın WebM çıktısında (Firefox ve MP4 kaydedemeyen tarayıcılar) EBML Duration alanı yok:
   <video>.duration Infinity gelir, Editör ve Kütüphane süreyi okuyamaz. Bu yardımcı yalnız Segment › Info içine Duration (float64) ekler ya da
   geçersiz (0, NaN, sonsuz) olanı yerinde günceller; başka hiçbir bayta dokunmaz.
   Yalnız studyo-motor.js'nin WebM çıkışında tembel yüklenir (MP4 yolunda yüklenmez). Sunucudaki süre onarımı (#970) yedek olarak kalır.
   Güvenlik: dosyanın yalnız başı (en çok 64 KB) okunur; gövde blob.slice ile kopyalanmadan aynen eklenir (tek geçiş, büyük dosyada da
   bellek sabit). Yapı beklenmedikse (EBML/Segment yok, Info'dan önce Tracks/Cluster/Cues, boyu bilinmeyen öğe, Info'da CRC-32,
   kısa/bozuk dizi; yalnız ekleme yolunda: SeekHead ya da sonda Cues) blob DEĞİŞMEDEN döner: sessiz yedek, hata fırlatılmaz.
   Duration 0.0 olan dosya (Firefox: boş SeekHead + 8 baytlık Duration) boy değişmeden yerinde güncellenir; SeekHead engeli ona uygulanmaz.
   API: SmcWebmSure.yaz(blob, sureSn) → Promise<Blob>; SmcWebmSure.planla(bas, toplam, ms) → null | {bas, son} (test ve yeniden kullanım). */
(function (kok) {
  'use strict';
  var ID_EBML = 0x1A45DFA3, ID_DOCTYPE = 0x4282, ID_SEGMENT = 0x18538067, ID_INFO = 0x1549A966, ID_TCS = 0x2AD7B1, ID_SURE = 0x4489,
    ID_SEEKHEAD = 0x114D9B74, ID_TRACKS = 0x1654AE6B, ID_CLUSTER = 0x1F43B675, ID_CUES = 0x1C53BB6B, ID_CRC = 0xBF;
  var BAS_MAX = 65536, KUYRUK_MAX = 65536;

  /* öğe kimliği: 1–4 bayt, işaret bitleri kimliğin parçası */
  function idOku(u, i) {
    if (i >= u.length) return null;
    var b = u[i], n = b & 0x80 ? 1 : b & 0x40 ? 2 : b & 0x20 ? 3 : b & 0x10 ? 4 : 0;
    if (!n || i + n > u.length) return null;
    var v = 0;
    for (var k = 0; k < n; k++) v = v * 256 + u[i + k];
    return { n: n, v: v };
  }
  /* öğe boyu: 1–8 bayt vint; bütün veri bitleri 1 ise "bilinmeyen boy" (canlı kayıtta Segment/Cluster) */
  function boyOku(u, i) {
    if (i >= u.length) return null;
    var b = u[i], n = 1, m = 0x80;
    while (n <= 8 && !(b & m)) { n++; m >>= 1; }
    if (n > 8 || i + n > u.length) return null;
    var v = b & (m - 1), bilinmez = v === m - 1;
    for (var k = 1; k < n; k++) { v = v * 256 + u[i + k]; if (u[i + k] !== 255) bilinmez = false; }
    if (!bilinmez && v > Number.MAX_SAFE_INTEGER) return null;
    return { n: n, v: v, bilinmez: bilinmez };
  }
  function boyUzun(v) { for (var n = 1; n <= 8; n++) if (v < Math.pow(2, 7 * n) - 1) return n; return 0; }
  function boyYaz(v, n) {
    var o = new Uint8Array(n), x = v;
    for (var k = n - 1; k >= 0; k--) { o[k] = x % 256; x = Math.floor(x / 256); }
    o[0] |= 0x80 >> (n - 1);
    return o;
  }
  /* öğe başlığı: {id, bas, veri, son, boyN, boyBas}; boy bilinmiyorsa son = sinir */
  function oge(u, i, sinir) {
    var id = idOku(u, i); if (!id) return null;
    var b = boyOku(u, i + id.n); if (!b) return null;
    var veri = i + id.n + b.n;
    return { id: id.v, bas: i, boyBas: i + id.n, boyN: b.n, boy: b.v, bilinmez: b.bilinmez, veri: veri, son: b.bilinmez ? sinir : veri + b.v };
  }
  function birlestir(l) {
    var t = 0, i, o;
    for (i = 0; i < l.length; i++) t += l[i].length;
    o = new Uint8Array(t); t = 0;
    for (i = 0; i < l.length; i++) { o.set(l[i], t); t += l[i].length; }
    return o;
  }
  function f64(deger) { var o = new Uint8Array(8); new DataView(o.buffer).setFloat64(0, deger, false); return o; }

  /* bas: dosyanın başı (Uint8Array), toplam: dosyanın tam boyu, ms: yazılacak süre (milisaniye).
     Dönüş: null (dokunma) | {bas: yeni baş baytları, son: özgün dosyada başın bittiği yer, ekle: Duration eklendi mi}. */
  function planla(u, toplam, ms) {
    if (!u || typeof u.length !== 'number' || !(ms > 0) || !isFinite(ms)) return null;
    var e = oge(u, 0, u.length);
    if (!e || e.id !== ID_EBML || e.bilinmez || e.son > u.length) return null;
    var tur = '', j = e.veri, c;
    while (j < e.son) {
      c = oge(u, j, e.son); if (!c || c.bilinmez || c.son > e.son) return null;
      if (c.id === ID_DOCTYPE) tur = String.fromCharCode.apply(null, Array.prototype.slice.call(u, c.veri, c.son)).replace(/\0+$/, '');
      j = c.son;
    }
    if (tur !== 'webm' && tur !== 'matroska') return null;
    var s = oge(u, e.son, u.length);
    if (!s || s.id !== ID_SEGMENT) return null;
    var segSon = s.bilinmez ? toplam : s.son;
    if (segSon > toplam) return null;   // kesik dosya
    var bilgi = null, seekVar = false;
    j = s.veri;
    while (j < u.length && j < segSon) {
      c = oge(u, j, segSon); if (!c || c.bilinmez) return null;
      if (c.id === ID_INFO) { bilgi = c; break; }
      if (c.id === ID_SEEKHEAD) seekVar = true;
      else if (c.id === ID_TRACKS || c.id === ID_CLUSTER || c.id === ID_CUES) return null;   // Info önde değil: beklenmedik
      j = c.son;
    }
    if (!bilgi || bilgi.son > u.length || bilgi.son > segSon) return null;
    var tcs = 1000000, sure = null;
    j = bilgi.veri;
    while (j < bilgi.son) {
      c = oge(u, j, bilgi.son); if (!c || c.bilinmez || c.son > bilgi.son) return null;
      if (c.id === ID_CRC) return null;   // CRC-32'li Info: değişiklik sağlamayı bozardı
      if (c.id === ID_TCS) { if (c.boy < 1 || c.boy > 8) return null; tcs = 0; for (var k = c.veri; k < c.son; k++) tcs = tcs * 256 + u[k]; }
      else if (c.id === ID_SURE) sure = c;
      j = c.son;
    }
    if (!(tcs > 0)) return null;
    var deger = ms * 1e6 / tcs;   // Duration, TimecodeScale biriminde (ns = Duration × TimecodeScale)
    if (sure) {
      var dv = new DataView(u.buffer, u.byteOffset + sure.veri, sure.boy), eski;
      if (sure.boy === 8) eski = dv.getFloat64(0, false); else if (sure.boy === 4) eski = dv.getFloat32(0, false); else return null;
      if (isFinite(eski) && eski > 0) return null;   // geçerli süre var: dosyaya dokunulmaz
      var yeni = sure.boy === 8 ? f64(deger) : new Uint8Array(4);
      if (sure.boy === 4) new DataView(yeni.buffer).setFloat32(0, deger, false);
      return { bas: birlestir([u.subarray(0, sure.veri), yeni, u.subarray(sure.son, bilgi.son)]), son: bilgi.son, ekle: false };
    }
    if (seekVar) return null;   // eklenen baytlar SeekHead konumlarını kaydırırdı
    var ek = birlestir([new Uint8Array([0x44, 0x89, 0x88]), f64(deger)]);
    var bBoy = bilgi.boy + ek.length, bN = bBoy < Math.pow(2, 7 * bilgi.boyN) - 1 ? bilgi.boyN : boyUzun(bBoy);
    if (!bN) return null;
    var bilgiYeni = birlestir([u.subarray(bilgi.bas, bilgi.boyBas), boyYaz(bBoy, bN), u.subarray(bilgi.veri, bilgi.son), ek]);
    var segBoy = u.subarray(s.boyBas, s.veri);
    if (!s.bilinmez) {
      var sYeni = s.boy + (bilgiYeni.length - (bilgi.son - bilgi.bas)), sN = sYeni < Math.pow(2, 7 * s.boyN) - 1 ? s.boyN : boyUzun(sYeni);
      if (!sN) return null;
      segBoy = boyYaz(sYeni, sN);
    }
    return { bas: birlestir([u.subarray(0, s.boyBas), segBoy, u.subarray(s.veri, bilgi.bas), bilgiYeni]), son: bilgi.son, ekle: true };
  }
  function cuesVar(u) {
    for (var i = 0; i + 3 < u.length; i++) if (u[i] === 0x1C && u[i + 1] === 0x53 && u[i + 2] === 0xBB && u[i + 3] === 0x6B) return true;
    return false;
  }
  function oku(b) {
    if (typeof b.arrayBuffer === 'function') return b.arrayBuffer().then(function (a) { return new Uint8Array(a); });
    return new Promise(function (ok, red) {
      var f = new FileReader();
      f.onload = function () { ok(new Uint8Array(f.result)); };
      f.onerror = function () { red(f.error || new Error('oku')); };
      f.readAsArrayBuffer(b);
    });
  }
  /* blob: MediaRecorder WebM'i, sureSn: kaydın süresi (saniye). Her durumda bir Blob döner; dokunulmadıysa aynı blob. */
  function yaz(blob, sureSn) {
    if (!blob || typeof blob.slice !== 'function' || !(blob.size > 0) || !(sureSn > 0) || !isFinite(sureSn)) return Promise.resolve(blob);
    var n = Math.min(blob.size, BAS_MAX), p = null;
    return oku(blob.slice(0, n)).then(function (u) {
      p = planla(u, blob.size, sureSn * 1000);
      if (!p) return true;
      if (!p.ekle) return false;
      var kb = Math.max(p.son, blob.size - KUYRUK_MAX);
      return oku(blob.slice(kb, blob.size)).then(cuesVar);   // Cues'lu (sonlandırılmış) dosyada ekleme konumları kaydırırdı
    }).then(function (dokunma) {
      if (dokunma || !p) return blob;
      return new Blob([p.bas, blob.slice(p.son)], { type: blob.type });
    }).catch(function () { return blob; });
  }
  var api = Object.freeze({ surum: 'w2', yaz: yaz, planla: planla });
  if (kok) kok.SmcWebmSure = api;
})(typeof window !== 'undefined' ? window : null);
