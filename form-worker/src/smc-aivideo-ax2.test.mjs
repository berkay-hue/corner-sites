// SMC AI Video UX ikinci tur AX2 (23.12): aivideo.js satır bütçesi + düz kesme işaretleri.
// - Y1: taslak katmanı (IndexedDB 'smc-aivideo-taslak' sürüm 1: dbAc, islem, sahip, hamListe, kayitOku, taslakKaydet,
//   sonTaslaklar, doluMu/doluRed, 800 ms otomatik kayıt kayitZamanla/kayitIptal/kayitZ/kayitBosalt) aivideo.js'ten
//   assets/aivideo-taslak-db.js'e (window.SmcAvTaslakDb) taşındı; davranış aynı. aivideo.js depoya kendisi bağlanmaz.
//   Betik sırası: aivideo-taslak-yaz.js → aivideo-taslak-db.js → aivideo-taslak-liste.js → … → aivideo.js (TR + EN).
//   Modül yoksa AI Video "Önizleme motoru yüklenemedi" kutusunu gösterir (sayfa boş kalmaz).
// - A 13.1: görünür TR metinlerde düz kesme işareti (') yerine ’ (Video oluştur’a, 1 MB’tan, Vazgeç’e, 25 MB’tan, MP4’e,
//   Beğen’e, Revize’de, AI’a, Ayrıntılar’daki Ton’un, Pexels’ten). aivideo-ses.js telif metni (YouTube'da) Editör sayfası da
//   yüklediği için bu fazda yok; aivideo-vp-kapi.js AX7'de.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const YOL = new URL('assets/aivideo-taslak-db.js', kok).pathname;
const TDB = oku('assets/aivideo-taslak-db.js');
const AV = oku('assets/aivideo.js');
const SAYFA = { tr: oku('ai-video.html'), en: oku('en/ai-video.html') };
const satir = (s) => s.split('\n').length - (s.endsWith('\n') ? 1 : 0);

/* ---------- sahte IndexedDB: open + transaction; istekler zaman uyumsuz, değerler structuredClone ---------- */
function sahteIdb(ilk = [], o = {}) {
  const veri = new Map(ilk.map((x) => [x.id, structuredClone(x)]));
  const acilis = [];
  let depoVar = !!o.depoVar;
  const db = {
    onversionchange: null, kapandi: false,
    close() { this.kapandi = true; },
    transaction(ad, mod) {
      assert.equal(ad, 'taslak');
      const tx = { oncomplete: null, onerror: null, onabort: null, bekleyen: 0, bitti: false };
      const kontrol = () => setTimeout(() => { if (!tx.bitti && tx.bekleyen === 0) { tx.bitti = true; if (o.islemHata) { if (tx.onerror) tx.onerror(); } else if (tx.oncomplete) tx.oncomplete(); } });
      const iste = (fn) => { const rq = { result: undefined, onsuccess: null }; tx.bekleyen++; setTimeout(() => { rq.result = fn(); tx.bekleyen--; if (rq.onsuccess) rq.onsuccess(); kontrol(); }); return rq; };
      const yaz = () => { if (mod !== 'readwrite') throw new Error('ReadOnlyError'); };
      const st = {
        getAll: () => iste(() => [...veri.values()].map((x) => structuredClone(x))),
        put: (k) => { yaz(); const c = structuredClone(k); return iste(() => { veri.set(c.id, c); return c.id; }); },
        delete: (id) => { yaz(); return iste(() => { veri.delete(id); }); },
      };
      tx.objectStore = (ad2) => { assert.equal(ad2, 'taslak'); return st; };
      kontrol();
      return tx;
    },
  };
  return {
    veri, acilis, db,
    open(ad, surum) {
      acilis.push([ad, surum]);
      const r = { result: null, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      setTimeout(() => {
        if (o.acmaHata) { r.onerror && r.onerror(); return; }
        r.result = { createObjectStore: (d, k) => { depoVar = { ad: d, k }; } };
        if (!o.depoVar && r.onupgradeneeded) r.onupgradeneeded();
        r.result = db; r.onsuccess && r.onsuccess();
      });
      return r;
    },
    get depo() { return depoVar; },
  };
}
/* modülü tarayıcıdaki gibi (window.SmcAvTaslakDb) sahte pencereyle kur; her çağrı yeni DB önbelleği */
function modul(w) { new Function('window', 'module', TDB)(w, undefined); return w.SmcAvTaslakDb; }
function pencere(idb, sahip = 's1') { const ls = new Map([['smc-yerel-sahip', sahip]]); return { indexedDB: idb, localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) } }; }
/* kayitOku bağımlılıkları: sema/özel/akış yalın saplamalar (temizlik sözleşmesi kendi testlerinde) */
function baglam(o = {}) {
  const duyurlar = [], durumlar = [];
  const S = { aivideoTemizle: (f) => (f.bozuk ? { ok: false } : { ok: true, film: structuredClone({ ...f, sahneler: (f.sahneler || []).filter(Boolean) }) }), sahneTemizle: (s) => (s && s.metin ? structuredClone(s) : null),
    AV: { SAHNE_HAM: 20, SAHNE: 12 }, SURE: [15, 30, 45, 60], metin: (s, n) => String(s).slice(0, n) };
  const c = { S, OZ: { yaraticiFilm: () => false, kabuk: 3 }, VRM: null, AK: { kilitAl: (x) => x || null, tvAl: (x) => x || null }, SV: null, TY: o.TY || null, EN: !!o.EN,
    ORANLAR: ['9:16', '4:5', '1:1', '16:9'], logoAyarAl: (x) => (x && x.boyut === 35 ? x : { boyut: 20, konum: 'sol-alt' }), duyur: (m) => duyurlar.push(m), taslaklar: () => {}, P: () => c.acik };
  return { c, duyurlar, durumlar };
}
const kayit = (n, sahip = 's1', ek = {}) => ({ id: 'taslak-' + String(n).padStart(4, '0'), sahip, tarih: 1000 + n, oran: '9:16', sure: 30, film: { baslik: 'Proje ' + n, dil: 'tr', sahneler: [{ metin: 'a' }] }, ...ek });
const bekle = (ms = 30) => new Promise((r) => setTimeout(r, ms));

test('Y1 modül: UMD, tek genel ad, depo adı/sürüm/nesne deposu aynı, 800 ms; ağ, DOM ve HTML dizesi yok; satır sınırı', () => {
  const M = req(YOL);
  assert.equal(M.DB_AD, 'smc-aivideo-taslak');
  assert.equal(M.DB_SURUM, 1, 'sürüm yükseltilmez');
  assert.equal(M.DEPO, 'taslak');
  assert.equal(M.KAYIT_MS, 800);
  for (const k of ['dbAc', 'islem', 'sahip', 'hamListe', 'kur']) assert.equal(typeof M[k], 'function', k);
  assert.match(TDB, /^\/\* aivideo-taslak-db\.js\?v=f2 — SmcAvTaslakDb/);
  assert.match(TDB, /kok\.SmcAvTaslakDb = m;/);
  const kod = TDB.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|innerHTML|outerHTML|insertAdjacentHTML|createElement|document\.|\.style\b|eval\(|new Function/);
  assert.ok(satir(TDB) <= 80, 'aivideo-taslak-db.js ≤ 80 satır (' + satir(TDB) + ')');
});

test('Y1 taslak katmanı yalnız aivideo-taslak-db.js’te: aivideo.js depoya bağlanmaz, katmanı kurup bağlar', () => {
  for (const yasak of ['indexedDB.open(', '.transaction(', "'smc-aivideo-taslak'", 'smc-yerel-sahip', 'function dbAc(', 'function islem(', 'function sahip(', 'function hamListe(',
    'function kayitOku(', 'function taslakKaydet(', 'function sonTaslaklar(', 'function doluMu(', 'function doluRed(', 'function kayitZ(', 'function kayitBosalt(', 'zKayit', 'st.put(', 'getAll()'])
    assert.ok(!AV.includes(yasak), 'aivideo.js: ' + yasak);
  assert.match(AV, /var TY=w\.SmcAvTaslakYaz\|\|null,TD=w\.SmcAvTaslakDb\|\|\{kur:function\(\)\{return \{\}\}\},TK=TD\.kur\(\{S:S,OZ:OZ,VRM:VRM,AK:AK,SV:SV,TY:TY,EN:EN,ORANLAR:ORANLAR,logoAyarAl:logoAyarAl,duyur:duyur,taslaklar:taslaklar,P:function\(\)\{return P\}\}\),dbAc=TD\.dbAc,islem=TD\.islem,sahip=TD\.sahip,kayitOku=TK\.kayitOku,sonTaslaklar=TK\.sonTaslaklar,taslakKaydet=TK\.taslakKaydet,doluMu=TK\.doluMu,doluRed=TK\.doluRed,kayitZamanla=TK\.kayitZamanla,kayitIptal=TK\.kayitIptal,kayitBosalt=TK\.kayitBosalt;/);
  assert.ok(AV.includes("||!M.ciz||!TK.kayitOku)return yuklenemedi('motor');"), 'modül yüklenmezse yüklenemedi kutusu');
  assert.ok(AV.includes('function yeniOlustur(){kayitIptal();if(P)taslakKaydet();baslangic()}'));
  assert.equal((AV.match(/kayitZamanla\(\)/g) || []).length, 3, 'degisti + sesDegisti + logo ayarDegisti');
  for (const k of ['dbAc', 'islem', 'sahip', 'hamListe', 'kayitOku', 'taslakKaydet', 'sonTaslaklar', 'kayitZ', 'kayitBosalt']) assert.match(TDB, new RegExp('function ' + k + '\\('), k);
  /* satır bütçesi: sınırlar yükseltilmedi; ayrı bir dar sınır yok, bütçe aivideo-f13-2a'daki ≤889 (taşıma 870 → 843) */
  assert.ok(satir(AV) <= 889, 'aivideo.js ' + satir(AV));
});

test('Y1 dbAc: smc-aivideo-taslak sürüm 1 açılır, ilk açılışta taslak deposu (keyPath id) kurulur, bağlantı paylaşılır; açılamazsa sonraki çağrı yeniden dener', async () => {
  const idb = sahteIdb();
  const M = modul(pencere(idb));
  const [a, b] = await Promise.all([M.dbAc(), M.dbAc()]);
  assert.equal(a, b); assert.deepEqual(idb.acilis, [['smc-aivideo-taslak', 1]], 'tek açılış');
  assert.deepEqual(idb.depo, { ad: 'taslak', k: { keyPath: 'id' } });
  a.onversionchange();
  assert.equal(a.kapandi, true, 'başka sekme sürüm yükseltirse bağlantı kapanır');
  await M.dbAc(); assert.equal(idb.acilis.length, 2, 'kapanınca yeniden açılır');
  const kotu = sahteIdb([], { acmaHata: true }); const K = modul(pencere(kotu));
  await assert.rejects(K.dbAc()); await bekle(); await assert.rejects(K.dbAc());
  assert.equal(kotu.acilis.length, 2, 'hata önbelleğe alınmaz');
  const Y = modul({ localStorage: { getItem: () => null } });
  await assert.rejects(Y.dbAc(), 'IndexedDB yoksa reddeder');
  assert.equal(Y.sahip(), '');
});

test('Y1 kayitOku + sonTaslaklar: başka sahibin ve bozuk kayıt elenir, alanlar izinli değerlere iner, yeni kabuk kodu düşer, en yeni önce', async () => {
  const ilk = [kayit(1), kayit(2, 's2'), kayit(3, 's1', { oran: '3:2', sure: 99, logoAyar: { boyut: 35, konum: 'sag-ust' } }), kayit(4, 's1', { film: { bozuk: true } }),
    { ...kayit(5), id: '../x' }, kayit(6, 's1', { kabuk: 9, film: { baslik: 'Kabuk', dil: 'en', sahneler: [{ metin: 'x', ozel: { kod: 'k' } }, null] } })];
  const M = modul(pencere(sahteIdb(ilk)));
  const { c } = baglam();
  const T = M.kur(c);
  const l = await T.sonTaslaklar();
  assert.deepEqual(l.map((t) => t.id), ['taslak-0006', 'taslak-0003', 'taslak-0001'], 'sahip s1, geçerli, tarih azalan');
  const t3 = l[1];
  assert.equal(t3.oran, '9:16'); assert.equal(t3.sure, 30); assert.deepEqual(t3.logoAyar, { boyut: 35, konum: 'sag-ust' });
  assert.equal(t3.parca, 'oto'); assert.equal(t3.logo, null); assert.equal(t3.ses, null);
  assert.deepEqual(l[0].film.sahneler, [{ metin: 'x', ozel: {} }], 'daha yeni kabukla yazılmış özel kod düşer; boş sahne elenir');
  assert.equal(T.kayitOku(null), null); assert.equal(T.kayitOku({ id: 'abcdefgh', sahip: 's1' }), null, 'filmsiz');
});

test('Y1 taslakKaydet: yazılan kayıt geri okunur; geç gelen sonuç yalnız kaydı başlatan proje açıksa satırına yazılır', async () => {
  const idb = sahteIdb();
  const M = modul(pencere(idb));
  const { c } = baglam();
  const T = M.kur(c);
  T.taslakKaydet(); await bekle();
  assert.equal(idb.veri.size, 0, 'açık proje yokken yazmaz');
  const p = { id: 'proje-000001', film: { baslik: 'Haftalık rapor', dil: 'tr', sahneler: [{ metin: 'a' }] }, oran: '4:5', sure: 45, logoAyar: null, parca: 'oto', tv: null, kayitDurum: { textContent: '' } };
  c.acik = p; T.taslakKaydet(); await bekle();
  const ham = idb.veri.get('proje-000001');
  assert.equal(ham.sahip, 's1'); assert.equal(ham.ad, 'Haftalık rapor'); assert.equal(ham.kabuk, 3); assert.equal(ham.oran, '4:5'); assert.equal(typeof ham.tarih, 'number');
  assert.equal(p.kayitDurum.textContent, 'Taslak bu cihaza kaydedildi.');
  const [t] = await T.sonTaslaklar(); assert.equal(t.id, 'proje-000001'); assert.equal(t.sure, 45);
  /* geç sonuç: kayıt sürerken başka proje açıldı → eski projenin durum satırına yazılmaz */
  p.kayitDurum.textContent = 'eski'; T.taslakKaydet(); c.acik = { id: 'proje-000002' }; await bekle();
  assert.equal(p.kayitDurum.textContent, 'eski');
  /* yazma hatası: dürüst durum, EN */
  const H = modul(pencere(sahteIdb([], { islemHata: true })));
  const b = baglam({ EN: true }); const q = { ...p, kayitDurum: { textContent: '' } }; b.c.acik = q;
  H.kur(b.c).taslakKaydet(); await bekle();
  assert.equal(q.kayitDurum.textContent, 'Could not save the draft.');
});

test('Y1 10/10 (SmcAvTaslakYaz ile): doluMu/doluRed ön kontrolü; yeni id yazılmaz, bellekte bekler, uyarı bir kez duyurulur', async () => {
  const on = Array.from({ length: 10 }, (_, i) => kayit(i + 1));
  const w = pencere(sahteIdb(on));
  new Function('window', 'module', oku('assets/aivideo-taslak-yaz.js'))(w, undefined);
  const M = modul(w), TY = w.SmcAvTaslakYaz;
  const durum = [];
  const TYs = Object.assign(Object.create(TY), { durumYaz: (...a) => durum.push(a.slice(1, 2)) });
  const { c, duyurlar } = baglam({ TY: TYs });
  const T = M.kur(c);
  assert.equal(await T.doluMu(), true);
  await assert.rejects(T.doluRed(), (e) => e.kod === 'taslak_dolu');
  const p = { id: 'yeni-proje-01', film: { baslik: 'Yeni', dil: 'tr', sahneler: [{ metin: 'a' }] }, oran: '9:16', sure: 30, kayitDurum: {} };
  c.acik = p; T.taslakKaydet(); await bekle(); T.taslakKaydet(); await bekle();
  assert.equal(w.indexedDB.veri.size, 10, '11. taslak yazılmaz');
  assert.deepEqual(TY.bekleyenler().map((k) => k.id), ['yeni-proje-01'], 'kayıt bellekte bekler');
  assert.deepEqual(duyurlar, [TY.metin('kaydedilmedi', false)], 'uyarı bir kez');
  assert.deepEqual(durum, [[true], [true]]);
  const bos = modul(pencere(sahteIdb([kayit(1)])));
  const b2 = baglam({ TY }); assert.equal(await bos.kur(b2.c).doluMu(), false);
  assert.equal(await modul({}).kur(baglam().c).doluMu(), false, 'IndexedDB yoksa engellemez');
});

test('Y1 otomatik kayıt: kayitZamanla 800 ms erteler ve birleştirir; kayitBosalt bekleyeni hemen yazar; kayitIptal yazmaz', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const M = modul(pencere(sahteIdb()));
  const { c } = baglam();
  /* taslakKaydet kaydı eş zamanlı kurar (S.metin): çağrı sayısı = kayıt denemesi */
  let n = 0;
  const orij = c.S.metin; c.S.metin = (x, k) => { n++; return orij(x, k); };
  const T = M.kur(c);
  c.acik = { id: 'proje-000003', film: { baslik: 'A', dil: 'tr', sahneler: [] }, oran: '9:16', sure: 30 };
  T.kayitZamanla(); T.kayitZamanla(); t.mock.timers.tick(799);
  assert.equal(n, 0, '800 ms dolmadan yazmaz');
  t.mock.timers.tick(1);
  assert.equal(n, 1, 'art arda düzenleme tek kayıt');
  T.kayitBosalt(); assert.equal(n, 1, 'bekleyen yokken bosalt yazmaz');
  T.kayitZamanla(); T.kayitBosalt(); assert.equal(n, 2, 'bekleyen hemen yazılır');
  t.mock.timers.tick(1000); assert.equal(n, 2, 'zamanlayıcı düştü');
  T.kayitZamanla(); T.kayitIptal(); t.mock.timers.tick(1000); T.kayitBosalt(); assert.equal(n, 2, 'iptal edilen kayıt yazılmaz');
  T.kayitZamanla(); c.acik = null; T.kayitBosalt(); assert.equal(n, 2, 'proje kapalıysa yazmaz');
});

test('Y1 sayfa: taslak-yaz → taslak-db → taslak-liste art arda, aivideo.js’ten önce; ?v güncel, eskiler yok (TR + EN)', () => {
  for (const [dil, H] of Object.entries(SAYFA)) {
    assert.ok(H.includes('<script src="/assets/aivideo-taslak-yaz.js?v=f3" defer></script>\n<script src="/assets/aivideo-taslak-db.js?v=f2" defer></script>\n<script src="/assets/aivideo-taslak-liste.js?v=f2" defer></script>'), dil);
    assert.equal((H.match(/aivideo-taslak-db\.js/g) || []).length, 1, dil);
    assert.ok(H.indexOf('/assets/aivideo-taslak-db.js?v=f2') < H.indexOf('/assets/aivideo.js?v=f81'), dil);
    for (const s of ['/assets/aivideo.js?v=f81"', '/assets/aivideo-arayuz.js?v=f28"', '/assets/aivideo-puan.js?v=f11"', '/assets/aivideo-akis.js?v=f9"', '/assets/aivideo-klip-arayuz.js?v=f13"'])
      assert.ok(H.includes(s), dil + ' ' + s);
    for (const e of ['aivideo.js?v=f64"', 'aivideo-arayuz.js?v=f16"', '/aivideo-puan.js?v=f7"', 'aivideo-akis.js?v=f7"', 'aivideo-klip-arayuz.js?v=f9"',
      'aivideo.js?v=f65"', 'aivideo-arayuz.js?v=f17"', '/aivideo-puan.js?v=f8"', 'aivideo-akis.js?v=f8"', 'aivideo-klip-arayuz.js?v=f10"', 'aivideo-taslak-db.js?v=f1"']) assert.ok(!H.includes(e), dil + ' eski ' + e);
  }
});

test('A 13.1: görünür TR metinlerde ’ (düz kesme işareti yok), anlam aynı; EN metinler değişmedi', () => {
  assert.ok(AV.includes('Video hakkın yalnız Video oluştur’a basınca düşer.\'') && !SAYFA.tr.includes('Video oluştur\'a'), 'AX10: açıklama formda, ’ ile');
  const beklenen = {
    'assets/aivideo.js': ["T('Logo 1 MB’tan büyük.'", 'Değiştirmek istersen Vazgeç’e bas.', 'Düzenle, sonra Video oluştur’a bas.', "T('Video 25 MB’tan büyük", 'Bu tarayıcı sesi MP4’e ekleyemiyor;', "'This change would switch the film\\'s mode"],
    'assets/aivideo-arayuz.js': ['Düzenleyicide Beğen’e bastığın projeler', 'Şekil seçimi Revize’de kullanılmaz.'],
    'assets/aivideo-puan.js': ['AI’a gönderilmez.'],
    'assets/aivideo-akis.js': ['Ayrıntılar’daki Ton’un yerine geçer.'],
    'assets/aivideo-klip-arayuz.js': ['Pexels’ten gerçek stok video'],
  };
  for (const [f, l] of Object.entries(beklenen)) { const s = oku(f); for (const m of l) assert.ok(s.includes(m), f + ': ' + m); }
  assert.equal((AV.match(/Video oluştur’a bas\./g) || []).length, 4, 'AX15 inceleme #4: gönderiden brifin n=0 metinleri de aynı ’ ile');
  /* inceleme 6: dosyanın tamamında (T() dışı diziler, DISA_UYARI dahil) kaçışlı düz kesme yalnız İngilizce 's / 't kısaltmasında kalır;
     Türkçe ek ('da, 'tan, 'a …) kalmadı. aivideo-ses.js editor.html'de de yüklendiği için (Editör ?v'si bu fazda değişmez) iki bilinen
     istisna burada açıkça duruyor; dosya ele alındığında liste boşalmalı. */
  const istisna = { 'assets/aivideo-ses.js': ["YouTube\\'da", "MB\\'tan"] };
  for (const f of [...Object.keys(beklenen), 'assets/aivideo-ses.js']) {
    const s = oku(f), re = /.{0,12}[A-Za-zÇĞİÖŞÜçğıöşü0-9]\\'(?![st]\b)[a-zçğıöşü]{1,4}/g;
    const kalan = (s.match(re) || []).map((x) => x.slice(x.search(/\S+\\'/)));
    assert.deepEqual(kalan, istisna[f] || [], f);
  }
  assert.ok(!/[a-zçğıöşü]'[a-zçğıöşü]/i.test(SAYFA.tr.replace(/<[^>]*>/g, ' ').replace(/<!--[\s\S]*?-->/g, '')), 'ai-video.html görünür metin');
});
