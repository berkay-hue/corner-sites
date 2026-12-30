// node --test src/smc-editor-webm-sure-istemci.test.mjs — Editör E6c-ek-3 istemci testleri: süresiz (MediaRecorder WebM, Kütüphane
// kaydında sure null) videonun Editörde okunan süresi kayda geriye dönük yazılır (POST /app/varlik/:id {sure} = V.guncelle).
// (1) sureOnarKur davranışı: kayıt başına oturumda TEK istek, sessiz hata (atan/reddeden V.guncelle kullanıcıyı durdurmaz),
//     yerel önbellek (yeniden eklemede "süre bilinmiyor" çıkmaz), geçersiz değer gönderilmez.
// (2) sureTamamlaKur (seçici akışı, DOM'suz): oturum jetonlu kilit, kapanınca devam yok, okuma sırasında eklenen öğe de okunur;
//     urlSureOku (sahte <video>) ve yuklemeSure (yükleme sonu) davranışı; boyutlu önbellek (id yeniden kullanımı).
// (3) Kaynak bağlama: seçici + yedek yükleme yolu bu yardımcılarla; varlik.js'e dokunulmaz (?v f2: yalnız dalga1d "Yeniden dene" sözleri).
// Ağ yok; sunucu kuralları varlik.test.mjs'te.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const ED = oku('assets/editor.js');
const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const bekle = () => new Promise((r) => setImmediate(r));

test('sureGecerli: 0,1..36000 sonlu sayı (sunucu aralığı); dışı, NaN/Infinity, dize, null → false', () => {
  assert.equal(E.SURE_ONAR_MIN, 0.1);
  assert.equal(E.SURE_ONAR_MAX, 36000);
  for (const s of [0.1, 1, 12.3, 36000]) assert.equal(E.sureGecerli(s), true, String(s));
  for (const s of [0, 0.09, -1, 36000.1, NaN, Infinity, -Infinity, '5', null, undefined, true, {}]) assert.equal(E.sureGecerli(s), false, String(s));
});

test('sureOnarKur: kayıt başına oturumda tek istek (POST /app/varlik/:id {sure}); farklı kayıt ayrı istek; değer yerel önbelleğe yazılır', async () => {
  const giden = [];
  const SO = E.sureOnarKur({ guncelle: (id, m) => { giden.push([id, m]); return Promise.resolve({ ok: true, _s: 200 }); } });
  assert.equal(SO.al(7), null);
  assert.equal(SO.onar(7, 12.3), true);
  assert.equal(SO.onar(7, 12.3), false, 'ikinci kez gönderilmez');
  assert.equal(SO.onar('7', 40), false, 'id dize/sayı aynı kayıt');
  assert.equal(SO.onar(8, 5), true);
  await bekle();
  assert.deepEqual(giden, [[7, { sure: 12.3 }], [8, { sure: 5 }]]);
  assert.equal(SO.al(7), 40, 'önbellek son okunan değer (sunucu zaten ezmez)');
  assert.equal(SO.al('8'), 5);
});

test('sureOnarKur: sessiz hata — guncelle atarsa, reddederse ya da 4xx/ağ yanıtı dönerse onar atmaz, unhandled rejection yok; kalıcı 4xx yeniden denenmez (geçici hata: E6c-ek-4, smc-editor-e6c-ek4-istemci)', async () => {
  let n = 0;
  const reddet = [];
  const isle = (e) => reddet.push(e);
  process.on('unhandledRejection', isle);
  try {
    const at = E.sureOnarKur({ guncelle: () => { n++; throw new Error('senkron'); } });
    assert.doesNotThrow(() => at.onar(1, 3));
    assert.equal(at.al(1), 3, 'hata yerel önbelleği bozmaz');
    const red = E.sureOnarKur({ guncelle: () => { n++; return Promise.reject(new Error('ağ')); } });
    assert.equal(red.onar(2, 4), true);
    assert.equal(red.onar(2, 4), false, 'uçuştaki istek bitmeden ikincisi gitmez');
    const hj = E.sureOnarKur({ guncelle: () => { n++; return Promise.resolve({ ok: false, error: 'bad_input', field: 'sure', _s: 400 }); } });
    assert.equal(hj.onar(3, 5), true);
    await bekle(); await bekle();
    assert.equal(hj.onar(3, 5), false, '400 bad_input kalıcı: oturumda yeniden denenmez');
    assert.equal(n, 3);
    assert.deepEqual(reddet, []);
  } finally { process.off('unhandledRejection', isle); }
  // V/guncelle yoksa da sessiz
  assert.doesNotThrow(() => E.sureOnarKur(null).onar(1, 2));
  assert.doesNotThrow(() => E.sureOnarKur({}).onar(1, 2));
});

test('sureOnarKur: geçersiz süre ya da id gönderilmez, önbelleğe yazılmaz; yaz istek atmaz', async () => {
  const giden = [];
  const SO = E.sureOnarKur({ guncelle: (id, m) => { giden.push([id, m]); return Promise.resolve({}); } });
  for (const s of [null, 0, 0.05, -2, NaN, Infinity, 36001, '9']) assert.equal(SO.onar(9, s), false, String(s));
  assert.equal(SO.onar(null, 5), false);
  assert.equal(SO.onar('', 5), false);
  assert.equal(SO.al(9), null);
  SO.yaz(10, 6.5); SO.yaz(11, Infinity);
  assert.equal(SO.al(10), 6.5);
  assert.equal(SO.al(11), null);
  await bekle();
  assert.deepEqual(giden, []);
  assert.equal(SO.onar(9, 7), true, 'geçersiz denemeler hakkı tüketmez');
  await bekle();
  assert.deepEqual(giden, [[9, { sure: 7 }]]);
});

test('sureOnarKur: id yeniden kullanılırsa (boyut farklı) eski süre uygulanmaz ve yeni kayıt için onarım hakkı açılır; boyut bilinmiyorsa id yeter', async () => {
  const giden = [];
  const SO = E.sureOnarKur({ guncelle: (id, m) => { giden.push([id, m]); return Promise.resolve({}); } });
  assert.equal(SO.onar(5, 12.3, 1000), true);
  assert.equal(SO.al(5, 1000), 12.3);
  assert.equal(SO.al(5), 12.3, 'boyutsuz sorgu');
  assert.equal(SO.al(5, 2000), null, 'aynı id, başka boyut: silinmiş kaydın süresi');
  assert.equal(SO.al(5, 1000), null, 'girdi düştü');
  assert.equal(SO.onar(5, 7, 2000), true, 'yeni kayıt için yeniden istek');
  SO.yaz(6, 3.3); assert.equal(SO.al(6, 500), 3.3, 'girdide boyut yoksa id yeter');
  SO.yaz(6, 3.3, 500); assert.equal(SO.al(6, 501), null);
  await bekle();
  assert.deepEqual(giden, [[5, { sure: 12.3 }], [5, { sure: 7 }]]);
});

// sureTamamlaKur: seçici akışı (DOM'suz). Sahte okuyucu: kontrol edilebilir promise'ler
function kur(over = {}) {
  const st = { oturum: 1, durum: [], onar: [], etiket: [], mesgul: 0, okunan: [], bekleyen: [], onb: new Map() };
  const T = E.sureTamamlaKur({
    al: (x) => (st.onb.has(x.id) ? st.onb.get(x.id) : null),
    oku: (id) => { st.okunan.push(id); return new Promise((coz, red) => st.bekleyen.push({ id, coz, red })); },
    onar: (x, sn) => st.onar.push([x.id, sn]),
    etiket: (s) => st.etiket.push(s.x.id),
    oturum: () => st.oturum,
    durum: (i, n) => st.durum.push(i == null ? null : `${i}/${n}`),
    mesgul: () => { st.mesgul++; },
    ...over,
  });
  return { st, T };
}
const vid = (id, sure = null) => ({ x: { id, tur: 'video', sure }, b: {} });
const coz = async (st, sn) => { const b = st.bekleyen.shift(); b.coz(sn); await bekle(); await bekle(); };

test('sureTamamla: süresi bilinen video, görsel ve önbellekteki kayıt → devam aynı anda (eski akış), okuma/durum yok', () => {
  const { st, T } = kur();
  st.onb.set(3, 9.9);
  let n = 0;
  const liste = [vid(1, 5), { x: { id: 2, tur: 'gorsel', sure: null }, b: {} }, vid(3)];
  assert.equal(T.tamamla(() => liste, () => n++), 'bitti');
  assert.equal(n, 1);
  assert.equal(liste[2].x.sure, 9.9);
  assert.deepEqual(st.etiket, [3]);
  assert.deepEqual([st.okunan, st.durum, T.okuyorMu()], [[], [], false]);
});

test('sureTamamla: süresiz WebM okunur (E6c-ek-5: en çok 3 paralel), durum biten/n (başta 0/n), okunan süre öğeye + tek onar + etiket; sonra devam; okunamayan için de devam', async () => {
  const { st, T } = kur();
  const liste = [vid(1), vid(2)];
  let n = 0;
  assert.equal(T.tamamla(() => liste, () => n++), 'okuyor');
  assert.equal(T.okuyorMu(), true);
  assert.deepEqual(st.okunan, [], 'okuma eşzamanlı başlamaz (tamamla önce döner)');
  await bekle();
  assert.deepEqual(st.okunan, [1, 2], 'iki kayıt aynı anda okunur');
  await coz(st, 12.3);
  assert.equal(n, 0, 'son okuma bitmeden devam yok');
  await coz(st, null);
  assert.equal(n, 1);
  assert.deepEqual([liste[0].x.sure, liste[1].x.sure], [12.3, null], 'okunamayan null kalır → klipKur "süre bilinmiyor"');
  assert.deepEqual(st.onar, [[1, 12.3]]);
  assert.deepEqual(st.etiket, [1]);
  assert.deepEqual(st.durum, ['0/2', '1/2', '2/2', null], 'ilerleme biten kayıt sayısı (başlayan değil)');
  assert.equal(T.okuyorMu(), false);
});

test('sureTamamla (E6c-ek-5): sınırlı paralel — aynı anda en çok SURE_PARALEL=3 okuma; biten yerine sıradaki başlar; sırasız bitiş; devam bir kez', async () => {
  assert.equal(E.SURE_PARALEL, 3);
  const { st, T } = kur();
  const liste = [vid(1), vid(2), vid(3), vid(4), vid(5)];
  let n = 0;
  T.tamamla(() => liste, () => n++);
  await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3], 'ilk üç başladı, 4 ve 5 bekliyor');
  assert.equal(st.bekleyen.length, 3);
  // ortadaki (2) önce biter → 4 başlar; uçuştaki sayı 3'ü geçmez
  const b2 = st.bekleyen.splice(1, 1)[0]; b2.coz(2.2); await bekle(); await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3, 4]);
  assert.equal(st.bekleyen.length, 3);
  // geçici hata (reddet) da yuvayı boşaltır → 5 başlar
  const b1 = st.bekleyen.shift(); b1.red(Object.assign(new Error('zaman aşımı'), { _s: 0 })); await bekle(); await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3, 4, 5]);
  assert.equal(st.bekleyen.length, 3);
  assert.equal(n, 0);
  while (st.bekleyen.length) await coz(st, 7);
  assert.equal(n, 1, 'devam bir kez');
  assert.deepEqual(st.okunan, [1, 2, 3, 4, 5], 'bu tamamlamada her kayıt bir kez denenir (1 yeniden okunmaz)');
  assert.deepEqual(liste.map((s) => s.x.sure), [null, 2.2, 7, 7, 7]);
  assert.deepEqual(st.durum, ['0/5', '1/5', '2/5', '3/5', '4/5', '5/5', null]);
  assert.equal(T.okuyorMu(), false);
});

test('sureTamamla (E6c-ek-5): paralel okumada oturum başına kayıt başına SURE_DENEME sınırı ve kalıcı hata kuralı korunur', async () => {
  const { st, T } = kur();
  const liste = [vid(1), vid(2), vid(3), vid(4)];
  const tamamla = async () => { let n = 0; T.tamamla(() => liste, () => n++); await bekle(); return () => n; };
  // 1. tamamlama: 1 kalıcı (404), 2/3 geçici, 4 okunamaz (null)
  let n = await tamamla();
  assert.deepEqual(st.okunan, [1, 2, 3]);
  st.bekleyen.shift().red(Object.assign(new Error('imza'), { _s: 404 })); await bekle(); await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3, 4]);
  for (const b of st.bekleyen.splice(0)) b.red(new Error('ağ'));
  await bekle(); await bekle(); await bekle();
  assert.equal(n(), 1);
  // 2. ve 3. tamamlama: 1 bir daha okunmaz; 2/3/4 toplam 3 kez okunur, sonra durur
  for (let t = 0; t < 2; t++) {
    n = await tamamla();
    for (const b of st.bekleyen.splice(0)) b.red(new Error('ağ'));
    await bekle(); await bekle(); await bekle();
    assert.equal(n(), 1);
  }
  const say = (id) => st.okunan.filter((x) => x === id).length;
  assert.deepEqual([say(1), say(2), say(3), say(4)], [1, 3, 3, 3]);
  n = await tamamla();
  assert.equal(n(), 1, 'sınır dolunca devam aynı anda');
  assert.equal(st.okunan.length, 10);
  st.oturum = 2;   // yeni seçici oturumu: sayaç sıfırlanır (kalıcı hata sayfa boyu)
  n = await tamamla();
  assert.deepEqual(st.okunan.slice(10), [2, 3, 4]);
});

test('sureTamamla: okuyucu reddederse ya da geçersiz süre dönerse devam yine çağrılır, onar yok', async () => {
  const { st, T } = kur();
  let n = 0;
  T.tamamla(() => [vid(1), vid(2)], () => n++);
  await bekle();
  const b = st.bekleyen.shift(); b.red(new Error('imza')); await bekle(); await bekle();
  await coz(st, Infinity);
  assert.equal(n, 1);
  assert.deepEqual(st.onar, []);
});

test('sureTamamla: kilit oturuma bağlı — aynı oturumda ikinci tamamlama mesgul; pencere kapanınca devam yok, yeni oturumda ekleme beklemeden başlar', async () => {
  const { st, T } = kur();
  let a = 0, b = 0, c = 0;
  T.tamamla(() => [vid(1)], () => a++);
  await bekle();
  assert.equal(T.tamamla(() => [vid(2)], () => b++), 'mesgul');
  assert.equal(st.mesgul, 1);
  st.oturum = 2;   // kapanış (secOturum++): kilit kendiliğinden geçersiz
  assert.equal(T.okuyorMu(), false);
  assert.equal(T.tamamla(() => [vid(3)], () => c++), 'okuyor', 'yeniden açılan pencerede sessizce yutulmaz');
  await bekle();
  assert.deepEqual(st.okunan, [1, 3]);
  // eski okuma biter: oturum değiştiği için devam yok ve yeni oturumun kilidi/durumu bozulmaz
  const eski = st.bekleyen.shift(); eski.coz(4); await bekle(); await bekle();
  assert.equal(a, 0);
  assert.equal(T.okuyorMu(), true, 'yeni oturumun kilidi sürer');
  assert.deepEqual(st.durum, ['0/1', '0/1'], 'eski oturum ne ilerleme ne durum(null) yazdı');
  await coz(st, 6);
  assert.deepEqual([a, b, c], [0, 0, 1]);
  assert.deepEqual(st.durum.at(-1), null);
});

test('sureTamamla: kapanıp aynı oturuma dönülmeden kalan okumalar atlanır; tek kayıt kapanmışsa durum(null) yine yazılır', async () => {
  const { st, T } = kur();
  let n = 0;
  T.tamamla(() => [vid(1), vid(2), vid(3), vid(4)], () => n++);
  await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3], 'paralel sınır: üç uçuşta');
  st.oturum = 2;
  await coz(st, 5);
  assert.deepEqual(st.okunan, [1, 2, 3], 'dördüncü kayıt okunmadı');
  await coz(st, 5); await coz(st, 5);
  assert.deepEqual(st.okunan, [1, 2, 3]);
  assert.equal(n, 0);
  assert.deepEqual(st.durum, ['0/4', null], 'kapanan oturum ilerleme yazmaz; kilit sahibi oturum kapanınca meşgul durumu temizlenir');
});

test('sureTamamla: okuma sırasında seçime eklenen süresiz video da okunur (liste yeniden alınır); her kayıt bir kez denenir', async () => {
  const { st, T } = kur();
  const secim = [vid(1)];
  let n = 0;
  T.tamamla(() => secim.slice(), () => n++);
  await bekle();
  secim.push(vid(2));   // okuma sürerken tıklama/Enter ile eklendi
  assert.equal(T.tamamla(() => secim.slice(), () => n++), 'mesgul');
  await coz(st, null);   // 1 okunamadı: yeniden denenmez
  assert.deepEqual(st.okunan, [1, 2]);
  await coz(st, 8.1);
  assert.equal(n, 1, 'devam bir kez');
  assert.equal(secim[1].x.sure, 8.1);
  assert.deepEqual(st.durum, ['0/1', '1/1', '1/2', '2/2', null]);
});

// inceleme (puan turu 2): yavaş ağda paralellik 1; eşzamanlılık sınırı oturumlar arası ortak; uçuştaki kayıt yeniden okunmaz
test('sureParalel: saveData ya da 2g/3g/slow-2g → 1; 4g, bilinmeyen ya da connection yok → SURE_PARALEL', () => {
  assert.equal(E.sureParalel(undefined), 3);
  assert.equal(E.sureParalel(null), 3);
  assert.equal(E.sureParalel({}), 3);
  assert.equal(E.sureParalel({ effectiveType: '4g' }), 3);
  assert.equal(E.sureParalel({ effectiveType: '3g' }), 1);
  assert.equal(E.sureParalel({ effectiveType: '2g' }), 1);
  assert.equal(E.sureParalel({ effectiveType: 'slow-2g' }), 1);
  assert.equal(E.sureParalel({ effectiveType: '4g', saveData: true }), 1);
  assert.equal(E.sureParalel({ effectiveType: '13g' }), 3, 'yalnız tam 2g/3g eşleşir');
});

test('sureTamamla (inceleme): o.paralel() 1 dönerse okumalar tek tek; ilerleme biten sayıyla artar', async () => {
  const { st, T } = kur({ paralel: () => 1 });
  let n = 0;
  T.tamamla(() => [vid(1), vid(2), vid(3)], () => n++);
  await bekle();
  assert.deepEqual(st.okunan, [1]);
  await coz(st, 1.5);
  assert.deepEqual(st.okunan, [1, 2]);
  await coz(st, 2.5);
  await coz(st, 3.5);
  assert.equal(n, 1);
  assert.deepEqual(st.durum, ['0/3', '1/3', '2/3', '3/3', null]);
});

test('sureTamamla (inceleme): seçici kapanıp açılınca sınır ortak — yeni oturumun okuması eskiler bitene kadar bekler, uçuştaki sayı 3\'ü geçmez', async () => {
  const { st, T } = kur();
  T.tamamla(() => [vid(1), vid(2), vid(3)], () => {});
  await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3]);
  st.oturum = 2;
  let n = 0;
  assert.equal(T.tamamla(() => [vid(4), vid(5)], () => n++), 'okuyor');
  await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3], 'eski üç okuma uçuşta: yeni oturum yuva bekler');
  await coz(st, 1);
  assert.deepEqual(st.okunan, [1, 2, 3, 4], 'biten eski okumanın yuvası yeni oturuma geçer');
  assert.equal(st.bekleyen.length, 3);
  await coz(st, 2); await coz(st, 3);
  assert.deepEqual(st.okunan, [1, 2, 3, 4, 5]);
  assert.equal(st.bekleyen.length, 2);
  await coz(st, 4); await coz(st, 5);
  assert.equal(n, 1);
  assert.deepEqual(st.durum, ['0/3', '0/2', '1/2', '2/2', null], 'eski oturum ilerleme yazmaz');
});

test('sureTamamla (inceleme): uçuştaki kayıt yeni oturumda yeniden okunmaz (çift imza isteği yok); yeni oturum aynı sonucu alır', async () => {
  const { st, T } = kur();
  T.tamamla(() => [vid(1), vid(2), vid(3)], () => {});
  await bekle();
  st.oturum = 2;
  const yeni = [vid(1), vid(2), vid(3), vid(4)];
  let n = 0;
  T.tamamla(() => yeni, () => n++);
  await bekle();
  assert.deepEqual(st.okunan, [1, 2, 3], '1–3 uçuştaki sözü paylaşır');
  await coz(st, 6.1);
  assert.equal(yeni[0].x.sure, 6.1, 'paylaşılan okumanın sonucu yeni listedeki öğeye de yazılır');
  assert.deepEqual(st.okunan, [1, 2, 3, 4], 'yalnız 4 yeni okuma');
  while (st.bekleyen.length) await coz(st, 7);
  assert.equal(n, 1);
  assert.deepEqual(yeni.map((s) => s.x.sure), [6.1, 7, 7, 7]);
  assert.deepEqual(st.onar.filter(([id]) => id === 1).length, 2, 'onar her oturum öğesi için çağrılır; sureOnarKur tekrar istek atmaz');
});

test('sureTamamla (inceleme): okuyucu eşzamanlı atarsa yuva boşalır, öteki kayıtlar okunur, devam çağrılır', async () => {
  const { st, T } = kur({ paralel: () => 1, oku: (id) => { st.okunan.push(id); if (id === 1) throw new Error('senkron'); return new Promise((coz, red) => st.bekleyen.push({ id, coz, red })); } });
  let n = 0;
  T.tamamla(() => [vid(1), vid(2)], () => n++);
  await bekle(); await bekle();
  assert.deepEqual(st.okunan, [1, 2], 'atan okuma yuvayı kilitlemedi');
  await coz(st, 4.4);
  assert.equal(n, 1);
  assert.deepEqual(st.durum, ['0/2', '1/2', '2/2', null]);
});

// urlSureOku: sahte <video>
function sahteBelge(davran) {
  const v = { ev: {}, removed: 0, addEventListener(t, f) { this.ev[t] = f; }, removeAttribute() { this.removed++; }, load() {},
    set src(u) { this._src = u; queueMicrotask(() => davran(this)); }, get src() { return this._src; } };
  return { v, belge: { createElement: (t) => { assert.equal(t, 'video'); return v; } } };
}

test('urlSureOku: sonlu süre 0,1 sn aşağı yuvarlanır; Infinity → disa.sureOku; hata/zaman aşımı → null; kaynak bırakılır', async () => {
  let s1 = sahteBelge((v) => { v.duration = 12.36; v.ev.loadedmetadata(); });
  assert.equal(await E.urlSureOku('u1', { belge: s1.belge, disa: null, ms: 1000 }), 12.3);
  assert.equal(s1.v.preload, 'metadata');
  assert.ok(s1.v.removed > 0, 'src bırakıldı');
  const cagri = [];
  const disa = { sureOku: (v, ms) => { cagri.push(ms); return Promise.resolve(61.79); } };
  const s2 = sahteBelge((v) => { v.duration = Infinity; v.ev.loadedmetadata(); });
  assert.equal(await E.urlSureOku('u2', { belge: s2.belge, disa, ms: 50 }), 61.7);
  assert.deepEqual(cagri, [50]);
  const s3 = sahteBelge((v) => { v.duration = 0; v.ev.loadedmetadata(); });
  assert.equal(await E.urlSureOku('u3', { belge: s3.belge, disa: { sureOku: () => Promise.reject(new Error('x')) }, ms: 50 }), null);
  const s4 = sahteBelge((v) => v.ev.error());
  assert.equal(await E.urlSureOku('u4', { belge: s4.belge, disa, ms: 50 }), null);
  const s5 = sahteBelge(() => {});   // hiç olay yok
  assert.equal(await E.urlSureOku('u5', { belge: s5.belge, disa, ms: 20 }), null);
  const s6 = sahteBelge((v) => { v.duration = Infinity; v.ev.loadedmetadata(); });
  assert.equal(await E.urlSureOku('u6', { belge: s6.belge, disa: null, ms: 50 }), null, 'sureOku yoksa Infinity → null');
});

test('yuklemeSure: ana yol yalnız önbellek (istek yok), yedek yol tek onarım; görsel/id yok → hiçbir şey', async () => {
  const giden = [];
  const SO = E.sureOnarKur({ guncelle: (id, m) => { giden.push([id, m]); return Promise.reject(new Error('503')); } });
  assert.equal(E.yuklemeSure(SO, 'video', 41, true, 5.5, 100), false);
  assert.equal(SO.al(41, 100), 5.5);
  assert.equal(E.yuklemeSure(SO, 'video', 42, false, 61.7, 200), true);
  assert.equal(E.yuklemeSure(SO, 'video', 42, false, 61.7, 200), false, 'yeniden istek yok');
  assert.equal(E.yuklemeSure(SO, 'gorsel', 43, false, 3, 1), false);
  assert.equal(E.yuklemeSure(SO, 'video', null, false, 3, 1), false);
  assert.equal(E.yuklemeSure(null, 'video', 44, false, 3, 1), false);
  await bekle();
  assert.deepEqual(giden, [[42, { sure: 61.7 }]]);
  assert.equal(SO.al(42, 200), 61.7, 'onarım başarısız olsa da seçicide önbellekten süre gelir');
});

test('kaynak: uygulama başına tek SO; seçici sureTamamlaKur ile bağlı (oturum jetonu, boyutlu önbellek, durum/meşgul); ogeCiz önbellekten süre alır', () => {
  assert.equal((ciplak.match(/=sureOnarKur\(V\)/g) || []).length, 1);
  assert.match(ciplak, /var SO=sureOnarKur\(V\);/);
  assert.equal((ciplak.match(/=sureTamamlaKur\(\{/g) || []).length, 1);
  assert.match(ciplak, /al:function\(x\)\{return SO\.al\(x\.id,x\.boyut\)\},\s*oku:kutuphaneSureOku,\s*onar:function\(x,sn\)\{SO\.onar\(x\.id,sn,x\.boyut\)\},/);
  assert.match(ciplak, /oturum:function\(\)\{return secOturum\},\s*paralel:function\(\)\{var nv=kok\.navigator;return sureParalel\(nv&&nv\.connection\)\},\s*durum:secDurumYaz,/);
  assert.match(ciplak, /function ogeCiz\(x\)\{\s*if\(x\.tur==='video'&&x\.sure==null\)\{var so=SO\.al\(x\.id,x\.boyut\);if\(so!=null\)\{x\.sure=so;SO\.onar\(x\.id,so,x\.boyut\)\}\}/);
  assert.match(ciplak, /function secHepsiEkle\(\)\{\s*if\(!S\.proje\|\|!secSecim\.length\)return;\s*secST\.tamamla\(function\(\)\{return secSecim\.slice\(\)\},secHepsiEkleSureli\);\s*\}/);
  assert.match(ciplak, /secST\.tamamla\(function\(\)\{return \[\{x:x,b:b\}\]\},tekEkleSureli\);/);
  // oturum jetonu: baştan yükleme (açılış/tür değişimi) ve kapanış artırır; "Daha fazla" (secYukle(false)) artırmaz
  assert.match(ciplak, /if\(bastan\)\{secOturum\+\+;/);
  assert.match(ciplak, /secDlg\.addEventListener\('close',function\(\)\{secSira\+\+;secOturum\+\+;/);
  assert.equal((ciplak.match(/secOturum\+\+/g) || []).length, 2);
  // okuma sürerken "N klip ekle" kapalı, ızgara aria-busy, durum metni
  assert.match(ciplak, /if\(n&&!\(secST&&secST\.okuyorMu\(\)\)\)secCokB\.removeAttribute\('aria-disabled'\)/);
  assert.match(ciplak, /secSonDurum=T\('sure_okunuyor',\{i:i,n:n\}\)/);
  assert.match(ciplak, /secIz\.setAttribute\('aria-busy','true'\)/);
  // ÖRNEK kipte ağ yok; imzalı URL urlSureOku'ya
  assert.match(ciplak, /function kutuphaneSureOku\(id\)\{\s*if\(ORNEK\|\|typeof V\.imza!=='function'\)return Promise\.resolve\(null\);/);
  assert.match(ciplak, /urlSureOku\(u,\{belge:d,disa:kok\.smcEditorDisa,ms:YOKLA_MS\}\)/);
  // okunamazsa eski "süre bilinmiyor" yolları korunur
  assert.match(ciplak, /function tekEkleSureli\(\)\{\s*if\(!S\.proje\)return;\s*var k=klipKur\(x,x\.sure,x\.mime,x\.ad\);\s*if\(!k\)\{if\(secDurum\)secDurum\.textContent=T\(webmMi\(x\.mime,x\.ad\)\?'sure_yok_webm':'sure_yok'\);return\}/);
  // f32: değiştirme kipi (secDeg) önce kendi dalında tek öğeyi koyar; ekleme yolu aynı
  assert.match(ciplak, /function secHepsiEkleSureli\(\)\{\s*if\(!S\.proje\|\|!secSecim\.length\)return;\s*if\(secDeg\)\{[\s\S]*?return;\s*\}\s*var yeni=\[\]/);
  assert.equal((ciplak.match(/V\.guncelle\(/g) || []).length, 1, 'V.guncelle yalnız sureOnarKur içinde');
  assert.doesNotMatch(ciplak, /secOkuyor/);
  // TR/EN durum metni
  assert.match(E.M.tr.sure_okunuyor, /\{i\}\/\{n\}/);
  assert.match(E.M.en.sure_okunuyor, /\{i\}\/\{n\}/);
});

test('kaynak: dosyaHazirla yükleme sonu yuklemeSure ile (ana yol = yukleKur var), başarısız yüklemeden sonra, klip kurulmadan önce', () => {
  assert.match(ciplak, /\(yi\?yi\.p:V\.yukle\(f,\{\},adimIlerle\)\)\.then\(function\(y\)\{/);
  const i = ciplak.indexOf('(yi?yi.p:V.yukle(f,{},adimIlerle))');
  const j = ciplak.indexOf('klipKur({id:y.id,tur:t.tur},r.sure,t.mime,f.name)', i);
  assert.ok(i > 0 && j > i);
  const govde = ciplak.slice(i, j);
  assert.ok(govde.indexOf('if(!y||!y.ok)') < govde.indexOf('yuklemeSure(SO,t.tur,y.id,!!yi,r.sure,f.size)'));
  assert.ok(govde.indexOf('if(y&&y.iptal)return null;') < govde.indexOf('yuklemeSure('));
  // ana yol ekSure'yi POST /app/varlik'a taşımaya devam eder; r.sure videoYokla'da 0,1 sn'ye aşağı yuvarlanır
  assert.match(ciplak, /yukleIptalli\(f,adimIlerle,r\.sure\)/);
  assert.match(ciplak, /function bitir\(s\)\{son\(\{ok:v\.videoWidth>0,sure:isFinite\(s\)&&s>0\?Math\.floor\(s\*10\)\/10:null\}\)\}/);
});

test('varlik.js değişmedi: yukle imzası ve ?v f2 (dalga1d yalnız söz; Kütüphane dahil sayfalarda ?v artırmak gerekmesin); editor.js ?v f29 TR/EN', () => {
  const VJ = oku('assets/varlik.js');
  assert.match(VJ, /function guncelle\(id,m\)\{return jsonIstek\('\/app\/varlik\/'\+encodeURIComponent\(id\),'POST',m\)\}/);
  assert.doesNotMatch(VJ, /E6c-ek-3/);
  assert.match(ED, /^\/\* editor\.js\?v=f48 /);
  for (const p of ['editor.html', 'en/editor.html']) {
    const H = oku(p);
    assert.equal(H.split('/assets/editor.js?v=f48" defer').length - 1, 1, p);
    assert.ok(!/\/assets\/editor\.js\?v=f(1[0-8]|[0-9])"/.test(H), p);
    assert.match(H, /\/assets\/varlik\.js\?v=f2"/, p);
  }
});
