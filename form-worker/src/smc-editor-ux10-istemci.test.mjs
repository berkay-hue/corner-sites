// node --test src/smc-editor-ux10-istemci.test.mjs — Editör UX adım 10 (YOL E10, I37–I40): güvenli kayıt (assets/editor-kayit.js).
// (1) otomatik kayıt: son değişiklikten 3 sn sonra, yalnız kirli + çevrimiçi + başka kayıt / klip yüklemesi / dışa aktarma / terk penceresi
//     yokken; imza aynıysa zamanlayıcı yeniden kurulmaz; hatada bir kez sessiz yeniden deneme, sonra görünür hata (durumKur) + Yeniden dene;
//     ekran okuyucuya tek duyuru (alan aria-live=off, ilk otomatik kayıtta bir kez);
// (2) ⌘S / Ctrl+S: tarayıcının "sayfayı kaydet"i engellenir, metin alanında da Kaydet çalışır, pencere içinde yalnız engellenir;
// (3) #dlg-ed-terk "Kaydet ve çık": mevcut iki düğmenin SAĞINDA (sıra Berkay kararı, değişmedi); başarıda çıkış, hatada pencere açık + hata;
// (4) 409: "Bu proje başka yerde değişti" + Kopya olarak kaydet (POST /app/editor, ad "X (kopya)") + Sayfayı yenile; Kaydet kilitli
//     (aria-disabled + nedeni), otomatik kayıt durur. Sunucu değişmedi: PUT 409 {error:'surum', surum} sözleşmesi kaynaktan doğrulanır.
// Ağ yok; zamanlayıcılar sahte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const K = req(fileURLToPath(new URL('assets/editor-kayit.js', kok)));
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const KS = oku('assets/editor-kayit.js');
const ED = oku('assets/editor.js');
const EDc = yorumsuz(ED);
const CSS = oku('assets/editor.css');
const CSSc = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };
const SUNUCU = readFileSync(new URL('./editor.js', import.meta.url), 'utf8');
const islev = (src, ad) => {
  const i = src.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad + ' bulunamadı');
  let j = src.indexOf('{', i), n = 0;
  for (let k = j; k < src.length; k++) {
    if (src[k] === '{') n++;
    else if (src[k] === '}' && --n === 0) return src.slice(i, k + 1);
  }
  throw new Error(ad + ' kapanmadı');
};

/* ---------- sahte zaman ---------- */
function saat() {
  let simdi = 0, sira = 0;
  const bek = new Map();
  return {
    set(f, ms) { const id = ++sira; bek.set(id, { f, t: simdi + ms }); return id; },
    clear(id) { bek.delete(id); },
    ilerle(ms) {
      const hedef = simdi + ms;
      for (;;) {
        let en = null;
        for (const [id, b] of bek) if (b.t <= hedef && (!en || b.t < en[1].t)) en = [id, b];
        if (!en) break;
        bek.delete(en[0]); simdi = en[1].t; en[1].f();
      }
      simdi = hedef;
    },
    get bekleyen() { return bek.size; }
  };
}
/* otoKur ortamı: kaydet çağrıları kayıt altında, yanıt elle verilir (bitti) */
function ortam(ek = {}) {
  const z = saat(), cagri = [], olay = [];
  const D = { kirli: true, imza: 'a', engel: '', cevrimici: true };
  const A = K.otoKur({
    oto: ek.oto, zaman: z, kirliMi: () => D.kirli, imza: () => D.imza, engel: () => D.engel, cevrimici: () => D.cevrimici,
    kaydet: (kip, b, bitti) => { cagri.push({ kip, b, bitti }); if (ek.hemen) bitti(ek.hemen); },
    yenile: () => olay.push('yenile'), sessizlik: () => olay.push('sessiz'), kilitle: (t) => olay.push('kilitle' + (t === 'yok' ? ':yok' : '')),
    hataGoster: (r) => olay.push('hata:' + (r && r.durum)), hataKaldir: () => olay.push('hataKaldir'), genelHata: (j) => olay.push('genel:' + j._s),
    ilkOto: () => olay.push('ilkOto')
  });
  return { z, cagri, olay, D, A };
}

/* ---------- (1) otomatik kayıt: debounce ---------- */
test('otomatik kayıt: son değişiklikten 3 sn sonra tek PUT (her değişiklik zamanlayıcıyı yeniden kurar)', () => {
  assert.equal(K.OTO_MS, 3000);
  const o = ortam();
  o.A.degisti();
  assert.equal(o.A.durum(), 'zaman'); assert.equal(o.A.bekliyorMu(), true, 'durum alanı "Kaydediliyor…"');
  o.z.ilerle(2000); o.D.imza = 'b'; o.A.degisti();
  o.z.ilerle(2999); assert.equal(o.cagri.length, 0, 'son değişiklikten 3 sn dolmadan PUT yok');
  o.z.ilerle(1); assert.equal(o.cagri.length, 1); assert.equal(o.cagri[0].kip, 'oto');
  assert.equal(o.A.durum(), 'ucus');
  assert.ok(o.olay.includes('sessiz'), 'otomatik turda durum alanı sessiz');
  o.D.kirli = false; o.cagri[0].bitti({ durum: 'ok', surum: 4 });
  assert.equal(o.A.durum(), 'temiz'); assert.equal(o.A.bekliyorMu(), false);
  assert.deepEqual(o.olay.filter((x) => x === 'ilkOto'), ['ilkOto'], 'ilk otomatik kayıtta tek duyuru');
  o.D.kirli = true; o.D.imza = 'c'; o.A.degisti(); o.z.ilerle(3000);
  o.D.kirli = false; o.cagri[1].bitti({ durum: 'ok' });
  assert.equal(o.olay.filter((x) => x === 'ilkOto').length, 1, 'sonraki otomatik kayıtlar duyurulmaz');
});

test('otomatik kayıt: imza aynıysa zamanlayıcı yeniden kurulmaz (başarısız kayıttan sonra döngü yok); temizse hiç kayıt yok', () => {
  const o = ortam();
  o.A.degisti(); o.z.ilerle(1500); o.A.degisti(); o.A.degisti();
  o.z.ilerle(1500); assert.equal(o.cagri.length, 1, 'ilk değişiklikten 3 sn sonra (aynı imza yeniden kurmaz)');
  const t = ortam(); t.D.kirli = false; t.A.degisti(); t.z.ilerle(10000);
  assert.equal(t.cagri.length, 0); assert.equal(t.A.durum(), 'temiz');
  // zamanlayıcı dolduğunda değişiklik geri alınmışsa (temiz) PUT yok
  const g = ortam(); g.A.degisti(); g.D.kirli = false; g.z.ilerle(3000);
  assert.equal(g.cagri.length, 0); assert.equal(g.A.durum(), 'temiz');
});

/* ---------- (1) kilit koşulları ---------- */
test('otomatik kayıt koşulları: çevrimdışıyken beklemez-kaydetmez, online olayında sürer; yükleme/dışa aktarma sürerken bekler', () => {
  const o = ortam();
  o.D.cevrimici = false; o.A.degisti(); o.z.ilerle(3000);
  assert.equal(o.cagri.length, 0); assert.equal(o.A.durum(), 'cevrimdisi');
  assert.equal(o.A.elleGerek(), true, 'çevrimdışında Kaydet birincile döner');
  o.D.cevrimici = true; o.A.cevrimici(); o.z.ilerle(K.CEVRIMICI_MS);
  assert.equal(o.cagri.length, 1, 'bağlantı gelince kaydeder');
  // yarım varlık kaydedilmez: yükleme sürerken bekler, bitince kaydeder
  const y = ortam(); y.D.engel = 'yukleme'; y.A.degisti(); y.z.ilerle(3000);
  assert.equal(y.cagri.length, 0); assert.equal(y.A.durum(), 'bekle');
  assert.equal(y.A.elleGerek(), false, 'kısa bekleme Kaydet’i birincile çevirmez');
  y.z.ilerle(K.KONTROL_MS * 5); assert.equal(y.cagri.length, 0, 'engel sürdükçe PUT yok');
  y.D.engel = ''; y.z.ilerle(K.KONTROL_MS); assert.equal(y.cagri.length, 1, 'engel kalkınca kaydeder');
  // dışa aktarma da aynı engel yolundan
  const d = ortam(); d.D.engel = 'disa'; d.A.degisti(); d.z.ilerle(3000); assert.equal(d.cagri.length, 0);
  // inceleme: çevrimdışıyken yeni düzenleme "Kaydediliyor…" demez, Kaydet birincil kalır
  const c = ortam(); c.D.cevrimici = false; c.A.degisti();
  assert.equal(c.A.bekliyorMu(), false); assert.equal(c.A.elleGerek(), true);
});

test('aynı anda tek PUT: elle kayıt sürerken otomatik kayıt bekler; otomatik sürerken gelen elle istek sıraya girer; çift ⌘S tek PUT', () => {
  const o = ortam();
  assert.equal(o.A.iste('elle', 'B', null), true);
  assert.equal(o.A.iste('elle', 'B', null), false, 'elle sürerken ikinci elle istek yok sayılır');
  o.D.imza = 'b'; o.A.degisti(); o.z.ilerle(3000);
  assert.equal(o.cagri.length, 1, 'elle sürerken otomatik PUT atılmaz'); assert.equal(o.z.bekleyen, 0, 'elle bitince yeniden bakılır');
  o.cagri[0].bitti({ durum: 'ok' });
  assert.equal(o.cagri.length, 1);
  o.z.ilerle(3000); assert.equal(o.cagri.length, 2, 'değişiklik kaldığı için otomatik kayıt yeniden kurulur');
  // otomatik sürerken Kaydet ve çık: sıraya girer, otomatik bitince çalışır
  const sonuc = [];
  assert.equal(o.A.iste('dlg', 'B', (r) => sonuc.push(r.durum)), true);
  assert.equal(o.cagri.length, 2);
  o.cagri[1].bitti({ durum: 'ok' });
  assert.equal(o.cagri.length, 3); assert.equal(o.cagri[2].kip, 'dlg');
  o.D.kirli = false; o.cagri[2].bitti({ durum: 'ok' });
  assert.deepEqual(sonuc, ['ok']);
});

/* ---------- (1) hata: sessiz tek yeniden deneme, sonra görünür ---------- */
test('otomatik kayıt hatası: bir kez sessiz yeniden deneme, sonra görünür hata + Kaydet birincil; sonraki başarı hatayı kaldırır', () => {
  const o = ortam();
  o.A.degisti(); o.z.ilerle(3000);
  o.cagri[0].bitti({ durum: 'genel' }, { _s: 0, error: 'network' });
  assert.equal(o.olay.filter((x) => x.startsWith('hata:')).length, 0, 'ilk hata sessiz');
  assert.equal(o.A.bekliyorMu(), true, 'yeniden deneme beklerken "Kaydediliyor…"');
  o.z.ilerle(3000); assert.equal(o.cagri.length, 2, 'tek sessiz yeniden deneme');
  o.cagri[1].bitti({ durum: 'hata', metin: 'x' }, { _s: 500, error: 'server' });
  assert.deepEqual(o.olay.filter((x) => x.startsWith('hata:')), ['hata:hata'], 'ikinci hata görünür');
  assert.equal(o.A.durum(), 'hata'); assert.equal(o.A.elleGerek(), true);
  o.z.ilerle(30000); assert.equal(o.cagri.length, 2, 'görünür hatadan sonra kendi kendine döngü yok');
  // inceleme: hata görünürken yeni düzenleme — durum "Kaydediliyor…" demez, Kaydet birincil kalır, sessiz ikinci deneme yok
  o.D.imza = 'h2'; o.A.degisti();
  assert.equal(o.A.bekliyorMu(), false, 'takılıyken "Kaydediliyor…" yok'); assert.equal(o.A.elleGerek(), true, 'Kaydet birincil kalır');
  o.z.ilerle(3000); assert.equal(o.cagri.length, 3, 'yine bir otomatik deneme');
  assert.equal(o.A.elleGerek(), true, 'deneme sürerken de birincil');
  o.cagri[2].bitti({ durum: 'hata', metin: 'x' }, { _s: 500, error: 'server' });
  assert.equal(o.olay.filter((x) => x.startsWith('hata:')).length, 2, 'sessiz deneme atlanır, satır güncellenir');
  o.z.ilerle(30000); assert.equal(o.cagri.length, 3);
  // Yeniden dene (kip dene) başarılı → hata kalkar
  o.A.iste('dene', 'B', null); o.D.kirli = false; o.cagri[2].bitti({ durum: 'ok' });
  assert.ok(o.olay.includes('hataKaldir')); assert.equal(o.A.durum(), 'temiz');
  // Yeniden dene başarısız → hata yeniden çizilir (sessiz deneme yok)
  const t = ortam(); t.A.iste('dene', 'B', null); t.cagri[0].bitti({ durum: 'genel' }, { _s: 0 });
  assert.deepEqual(t.olay.filter((x) => x.startsWith('hata:')), ['hata:genel']);
  // bağlantı gelince hata durumundan bir deneme daha
  t.A.cevrimici(); t.z.ilerle(K.CEVRIMICI_MS); assert.equal(t.cagri.length, 2);
});

test('yerel doğrulama hatası (ör. boş ad): neden bir kez görünür, yeniden denenmez, Kaydet birincil kalır (gidip gelmez); oturum düşerse (401) kabuk genelHata bir kez, otomatik kayıt durur', () => {
  const o = ortam();
  o.A.degisti(); o.z.ilerle(3000); o.cagri[0].bitti({ durum: 'yerel', metin: 'ad' });
  assert.equal(o.A.durum(), 'yerel'); assert.equal(o.A.elleGerek(), true);
  o.z.ilerle(10000); assert.equal(o.cagri.length, 1, 'yerel hatada döngü yok');
  assert.deepEqual(o.olay.filter((x) => x.startsWith('hata:')), ['hata:yerel'], 'neden görünür (eylemsiz satır)');
  // inceleme: ad boşken her düzenlemede Kaydet amber ↔ ikincil gidip gelmez, durum "Kaydediliyor…" demez
  for (const i of ['b', 'c']) {
    o.D.imza = i; o.A.degisti();
    assert.equal(o.A.bekliyorMu(), false, i); assert.equal(o.A.elleGerek(), true, i);
    o.z.ilerle(3000); assert.equal(o.A.elleGerek(), true, i + ' deneme sürerken');
    o.cagri.at(-1).bitti({ durum: 'yerel', metin: 'ad' });
  }
  assert.equal(o.cagri.length, 3, 'yeni değişiklikte yine dener (ad düzelince kendiliğinden kaydeder)');
  o.D.imza = 'd'; o.A.degisti(); o.z.ilerle(3000); o.D.kirli = false; o.cagri.at(-1).bitti({ durum: 'ok' });
  assert.ok(o.olay.includes('hataKaldir')); assert.equal(o.A.elleGerek(), false); assert.equal(o.A.durum(), 'temiz');
  // değişiklik geri alınırsa (temiz) takılı satır kalkar
  const g = ortam(); g.A.degisti(); g.z.ilerle(3000); g.cagri[0].bitti({ durum: 'yerel', metin: 'ad' });
  g.D.kirli = false; g.A.degisti(); assert.ok(g.olay.includes('hataKaldir')); assert.equal(g.A.elleGerek(), false);
  const s = ortam();
  s.A.degisti(); s.z.ilerle(3000); s.cagri[0].bitti({ durum: 'genel' }, { _s: 401, error: 'auth' });
  assert.deepEqual(s.olay.filter((x) => x.startsWith('genel:')), ['genel:401']);
  assert.equal(s.A.durum(), 'durdu'); assert.equal(s.A.elleGerek(), true);
  s.D.imza = 'b'; s.A.degisti(); s.z.ilerle(10000); assert.equal(s.cagri.length, 1, 'oturum düştüyse otomatik PUT yok');
  // elle kayıtta genelHata'yı editor.js kaydet verir (çift değil)
  const e = ortam(); e.A.iste('elle', 'B', null); e.cagri[0].bitti({ durum: 'genel' }, { _s: 401 });
  assert.equal(e.olay.filter((x) => x.startsWith('genel:')).length, 0);
});

/* ---------- (4) 409: kilit, otomatik kayıt durur ---------- */
test('409: Kaydet kilitlenir, otomatik kayıt durur; sonraki istekler kilit döner; Kaydet hiç birincil olmaz', () => {
  const o = ortam();
  o.A.degisti(); o.z.ilerle(3000);
  const sira = []; o.A.iste('dlg', 'B', (r) => sira.push(r.durum));
  o.cagri[0].bitti({ durum: 'cakisma', surum: 9 }, { _s: 409, error: 'surum', surum: 9 });
  assert.ok(o.olay.includes('kilitle')); assert.equal(o.A.kilitliMi(), true); assert.equal(o.A.durum(), 'kilit');
  assert.deepEqual(sira, ['kilit'], 'sıradaki Kaydet ve çık kilit sonucu alır (PUT atılmaz)');
  assert.equal(o.cagri.length, 1);
  o.D.imza = 'z'; o.A.degisti(); o.z.ilerle(60000);
  assert.equal(o.cagri.length, 1, 'otomatik kayıt 409’da durdu'); assert.equal(o.z.bekleyen, 0);
  const r = []; assert.equal(o.A.iste('elle', 'B', (x) => r.push(x.durum)), false); assert.deepEqual(r, ['kilit']);
  assert.equal(o.A.elleGerek(), false, 'kilitte Kaydet birincil değil'); assert.equal(o.A.bekliyorMu(), false);
  o.A.cevrimici(); o.z.ilerle(1000); assert.equal(o.cagri.length, 1);
});

test('ÖRNEK (oto:false): zamanlayıcı yok, Kaydet her zaman elle (birincil kuralı eskisi gibi); yokEt sonrası hiçbir şey çalışmaz', () => {
  const o = ortam({ oto: false });
  o.A.degisti(); o.z.ilerle(10000);
  assert.equal(o.cagri.length, 0); assert.equal(o.A.elleGerek(), true); assert.equal(o.A.bekliyorMu(), false);
  const y = ortam(); y.A.degisti(); y.A.yokEt(); y.z.ilerle(10000);
  assert.equal(y.cagri.length, 0); assert.equal(y.A.iste('elle', 'B', null), false);
});

test('404 (proje başka yerde silindi): Yeniden dene yerine kilit (tip yok), otomatik kayıt durur, sıradaki istek kilit alır', () => {
  const o = ortam();
  o.A.degisti(); o.z.ilerle(3000);
  const sira = []; o.A.iste('dlg', 'B', (r) => sira.push(r.durum));
  o.cagri[0].bitti({ durum: 'hata', metin: 'Proje bulunamadı' }, { _s: 404, error: 'not_found' });
  assert.ok(o.olay.includes('kilitle:yok')); assert.equal(o.A.kilitliMi(), true); assert.equal(o.A.kilitTip(), 'yok');
  assert.equal(o.olay.filter((x) => x.startsWith('hata:')).length, 0, 'işe yaramayan Yeniden dene satırı yok');
  assert.deepEqual(sira, ['kilit']);
  o.D.imza = 'z'; o.A.degisti(); o.z.ilerle(60000); assert.equal(o.cagri.length, 1);
  const c = ortam(); c.A.degisti(); c.z.ilerle(3000); c.cagri[0].bitti({ durum: 'cakisma' }, { _s: 409 });
  assert.equal(c.A.kilitTip(), 'cakisma');
});

test('yokEt (proje kapandı): süren ve sıradaki isteklerin sonra’sı bir kez {durum:"eski"} alır; geç gelen yanıt yok sayılır', () => {
  const o = ortam();
  const r = [];
  o.A.iste('dlg', 'B', (x) => r.push('dlg:' + x.durum));
  o.A.iste('dene', 'B', (x) => r.push('dene:' + x.durum));
  o.A.yokEt();
  assert.deepEqual(r, ['dlg:eski', 'dene:eski']);
  o.cagri[0].bitti({ durum: 'ok' });
  assert.deepEqual(r, ['dlg:eski', 'dene:eski'], 'çift çağrı yok'); assert.equal(o.cagri.length, 1, 'sıradaki başlamaz');
  o.A.yokEt(); assert.equal(r.length, 2);
});

/* ---------- (2) kısayol ---------- */
test('kaydetTusu: ⌘S ve Ctrl+S (key ya da code), Shift/Alt ile ya da düz "s" değil', () => {
  const t = (o) => K.kaydetTusu({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, key: 's', code: 'KeyS', ...o });
  assert.equal(t({ metaKey: true }), true);
  assert.equal(t({ ctrlKey: true, key: 'S' }), true);
  assert.equal(t({ metaKey: true, key: 'ı', code: 'KeyS' }), true, 'Latin harf olmayan key: fiziksel konum (code)');
  assert.equal(t({ ctrlKey: true, key: 'ы', code: 'KeyS' }), true, 'Kiril düzen: code');
  assert.equal(t({ metaKey: true, key: 'i', code: 'KeyS' }), false, 'inceleme: Türkçe F’de KeyS tuşu "i" — kayıt değil');
  assert.equal(t({ metaKey: true, key: 's', code: 'Semicolon' }), true, 'Dvorak: S harfi başka fiziksel tuşta');
  assert.equal(t({ ctrlKey: true, key: 'o', code: 'KeyS' }), false, 'Dvorak’ta KeyS = "o": kayıt değil');
  assert.equal(t({}), false);
  assert.equal(t({ metaKey: true, shiftKey: true }), false, '⌘⇧S başka kısayol');
  assert.equal(t({ ctrlKey: true, altKey: true }), false);
  assert.equal(t({ metaKey: true, key: 'z', code: 'KeyZ' }), false);
  assert.equal(K.kaydetTusu(null), false);
});

/* ---------- (4) kopya adı ---------- */
test('kopyaAd: "X (kopya)" / "X (copy)", sunucu ad sınırına (80 kod noktası) sığar, ek hep kalır', () => {
  assert.equal(K.kopyaAd('Kış menüsü', 'tr', 80), 'Kış menüsü (kopya)');
  assert.equal(K.kopyaAd('Winter menu', 'en', 80), 'Winter menu (copy)');
  const uzun = 'ç'.repeat(80), k = K.kopyaAd(uzun, 'tr', 80);
  assert.equal(Array.from(k).length, 80); assert.ok(k.endsWith(' (kopya)'));
  assert.equal(K.kopyaAd('  boşluk  ', 'tr', 80), 'boşluk (kopya)');
  assert.equal(Array.from(K.kopyaAd('😀'.repeat(90), 'en', 80)).length, 80, 'emoji tek kod noktası sayılır');
});

/* ---------- metinler ---------- */
test('metinler TR (samimi "sen") / EN aynı anahtarlar; kod ve geliştirici dili yok', () => {
  assert.deepEqual(Object.keys(K.M.tr).sort(), Object.keys(K.M.en).sort());
  assert.equal(K.M.tr.cakisma_b, 'Bu proje başka yerde değişti');
  assert.equal(K.M.tr.kopya, 'Kopya olarak kaydet'); assert.equal(K.M.en.kopya, 'Save as a copy');
  assert.equal(K.M.tr.yenile, 'Sayfayı yenile'); assert.equal(K.M.en.yenile, 'Reload page');
  assert.equal(K.M.tr.kopya_ek, ' (kopya)'); assert.equal(K.M.en.kopya_ek, ' (copy)');
  for (const [dil, s] of Object.entries(K.M)) for (const [k, v] of Object.entries(s)) {
    assert.ok(!/\b(409|PUT|POST|surum|null|undefined|error)\b/.test(v), dil + ' ' + k + ': ' + v);
  }
  assert.ok(!/\bsiz\b|\bsizin\b|lütfen/i.test(Object.values(K.M.tr).join(' ')), 'sen dili');
});

/* ---------- DOM bağlama: sahte belge ---------- */
function sahteDom() {
  const kimlik = new Map();
  let odak = null;
  const din = {};
  const belge = {
    body: null,
    get activeElement() { return odak || belge.body; },
    getElementById: (id) => kimlik.get(id) || null,
    createElement: (t) => yeni(t),
    createElementNS: (_, t) => yeni(t),
    addEventListener(t, f) { (din[t] = din[t] || []).push(f); },
    removeEventListener(t, f) { din[t] = (din[t] || []).filter((x) => x !== f); },
    tus(ek, hedef) { const e = { type: 'keydown', target: hedef || belge.body, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, repeat: false, key: 's', code: 'KeyS', onlendi: false, preventDefault() { e.onlendi = true; }, ...ek }; (din.keydown || []).forEach((f) => f(e)); return e; },
    dinleyici: (t) => (din[t] || []).length
  };
  function yeni(tag, id) {
    const oz = new Map(), d = {};
    const x = {
      tagName: String(tag).toUpperCase(), children: [], parentNode: null, hidden: false, open: false, _metin: '',
      get textContent() { return x._metin + x.children.map((c) => c.textContent).join(''); },
      set textContent(v) { x._metin = String(v); x.children.length = 0; },
      get id() { return oz.get('id') || ''; }, set id(v) { x.setAttribute('id', v); },
      get className() { return oz.get('class') || ''; }, set className(v) { oz.set('class', String(v)); },
      get firstChild() { return x.children[0] || null; },
      get childNodes() { return x.children; },
      classList: { contains: (c) => x.className.split(/\s+/).includes(c) },
      setAttribute(k, v) { oz.set(k, String(v)); if (k === 'id') kimlik.set(String(v), x); },
      getAttribute: (k) => (oz.has(k) ? oz.get(k) : null),
      hasAttribute: (k) => oz.has(k),
      removeAttribute: (k) => oz.delete(k),
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = x; x.children.push(c); return c; },
      insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = x; const i = x.children.indexOf(ref); x.children.splice(i < 0 ? x.children.length : i, 0, c); return c; },
      removeChild(c) { const i = x.children.indexOf(c); if (i >= 0) x.children.splice(i, 1); c.parentNode = null; return c; },
      contains(c) { for (let y = c; y; y = y.parentNode) if (y === x) return true; return false; },
      closest(s) { for (let y = x; y; y = y.parentNode) { if (s[0] === '#' ? y.id === s.slice(1) : y.tagName === s.toUpperCase()) return y; } return null; },
      querySelectorAll(s) {
        const r = [], m = s.match(/^\[([\w-]+)\]$/), k = s.match(/^\.([\w-]+)$/), t = s.match(/^([a-z]+)$/);
        (function gez(n) { for (const c of n.children) { if ((m && c.hasAttribute(m[1])) || (k && c.classList.contains(k[1])) || (t && c.tagName === t[1].toUpperCase())) r.push(c); gez(c); } })(x);
        return r;
      },
      querySelector(s) { return x.querySelectorAll(s)[0] || null; },
      addEventListener(t, f) { (d[t] = d[t] || []).push(f); },
      removeEventListener(t, f) { d[t] = (d[t] || []).filter((y) => y !== f); },
      click() { const e = { type: 'click', target: x, currentTarget: x, preventDefault() {}, stopPropagation() {} }; (d.click || []).forEach((f) => f(e)); },
      focus() { odak = x; }
    };
    if (id) x.setAttribute('id', id);
    return x;
  }
  belge.body = yeni('body');
  return { belge, yeni };
}
function kurulum(ek = {}) {
  const { belge, yeni } = sahteDom();
  const z = saat(), duyuru = [], istek = [], acilan = [], kaydet = [], olay = [];
  const pencere = { setTimeout: (f, ms) => z.set(f, ms), clearTimeout: (i) => z.clear(i), navigator: { onLine: true }, ckDuyur: (m) => duyuru.push(m), smcBirincil: () => olay.push('birincil'),
    addEventListener() {}, removeEventListener() {} };
  const ust = yeni('section'), kb = yeni('button', 'ed-kaydet'), kd = yeni('span'), cak = yeni('div', 'ed-cakisma'), yenB = yeni('button');
  kd.setAttribute('aria-live', 'polite'); cak.hidden = true; ust.appendChild(kb); ust.appendChild(kd); ust.appendChild(cak); cak.appendChild(yenB);
  const dlg = yeni('dialog', 'dlg-ed-terk'), alt = yeni('div'), evet = yeni('button', 'ed-terk-evet'), vaz = yeni('button'), tk = yeni('button', 'ed-terk-kaydet');
  alt.className = 'dlg-alt'; vaz.setAttribute('data-kapat', ''); tk.hidden = true;
  dlg.appendChild(alt); alt.appendChild(evet); alt.appendChild(vaz); alt.appendChild(tk);
  const D = { kirli: true, imza: 'a', yanit: [] };
  const a = { bosMu: (b) => b.getAttribute('aria-busy') === 'true' || b.getAttribute('aria-disabled') === 'true', mesgul: (b) => { b.setAttribute('aria-busy', 'true'); return () => b.removeAttribute('aria-busy'); } };
  const KY = K.kur({ belge, kok: pencere, dil: ek.dil || 'tr', oto: ek.oto !== false, projeId: 101, kaydetB: kb, kayitDurum: kd, cakisma: cak, yenidenB: yenB,
    terkDlg: dlg, terkKaydet: tk, adMax: 80, kirliMi: () => D.kirli, imza: () => D.imza, engel: () => '',
    kaydet: (kip, b, bitti) => { kaydet.push(kip); const y = D.yanit.shift(); if (y) bitti(y[0], y[1]); else D.bekleyen = bitti; },
    yenile: () => olay.push('yenile'), kopyaVeri: () => ({ ad: 'Kış menüsü', json: { surum: 1, oran: '9:16', klipler: [] } }),
    ac: (id) => acilan.push(id), cik: () => olay.push('cik'), kaydedildi: () => olay.push('kaydedildi'),
    istek: (u, m, g) => { istek.push([u, m, g]); return Promise.resolve(D.postYanit || { _s: 200, proje: { id: 202 } }); },
    bosMu: a.bosMu, genelHata: (j) => olay.push('genel:' + j._s), surenKur: (b, m) => E.surenKur(a, b, m),
    durumYaz: (kap, tur, m, kod, ey, e) => E.durumKur(belge, ek.dil || 'tr', kap, tur, m, kod, ey, e),
    hataMetin: (j) => E.hataMetin(j, ek.dil || 'tr'), hataKod: E.hataKod, eylemsiz: E.eylemsizMetin, kodMetin: (k) => E.metin(ek.dil || 'tr', 'kod', { k }) });
  return { belge, yeni, z, duyuru, istek, acilan, kaydet, olay, KY, kb, kd, cak, yenB, dlg, tk, vaz, D, pencere };
}

test('kur: otomatik kayıt etkinse durum alanı aria-live=off (tek duyuru); elle Kaydet / ⌘S öncesi polite; ÖRNEK’te polite kalır', () => {
  const k = kurulum();
  assert.equal(k.kd.getAttribute('aria-live'), 'off');
  k.KY.degisti(); k.z.ilerle(3000);
  assert.deepEqual(k.kaydet, ['oto']);
  k.D.kirli = false; k.D.bekleyen({ durum: 'ok' });
  assert.deepEqual(k.duyuru, [K.M.tr.oto_duyuru], 'ilk otomatik kayıtta tek duyuru');
  k.D.kirli = true; k.D.imza = 'b'; k.KY.elle(k.kb);
  assert.equal(k.kd.getAttribute('aria-live'), 'polite', 'elle kayıt duyurulur');
  const o = kurulum({ oto: false });
  assert.equal(o.kd.getAttribute('aria-live'), 'polite');
});

test('⌘S / Ctrl+S: varsayılan engellenir, metin alanında da Kaydet (elle) çalışır; pencere içinde yalnız engellenir; basılı tutma tek kayıt', () => {
  const k = kurulum();
  const girdi = k.yeni('input'); k.belge.body.appendChild(girdi);
  const e = k.belge.tus({ metaKey: true }, girdi);
  assert.equal(e.onlendi, true, 'tarayıcının "sayfayı kaydet"i açılmaz');
  assert.deepEqual(k.kaydet, ['elle']);
  const r = k.belge.tus({ ctrlKey: true, repeat: true }, girdi);
  assert.equal(r.onlendi, true); assert.deepEqual(k.kaydet, ['elle'], 'tekrar eden tuş yeni kayıt açmaz');
  const ic = k.yeni('input'); k.dlg.appendChild(ic);
  const p = k.belge.tus({ ctrlKey: true }, ic);
  assert.equal(p.onlendi, true); assert.deepEqual(k.kaydet, ['elle'], 'açık pencerede iş yapmaz');
  const s = k.belge.tus({ key: 's', metaKey: false }, girdi);
  assert.equal(s.onlendi, false, 'düz "s" yazıya karışmaz');
  assert.ok(k.belge.dinleyici('keydown') >= 1);
  k.KY.yokEt(); assert.equal(k.belge.dinleyici('keydown'), 0, 'proje kapanınca dinleyici kalkar');
});

test('otomatik kayıt hatası (DOM): ikinci hatada kit uyarı satırı (ck-uyari--hata, role=alert) çakışma bandının üstünde; Yeniden dene; başarıda kalkar', () => {
  const k = kurulum();
  k.D.yanit.push([{ durum: 'genel' }, { _s: 0, error: 'network' }], [{ durum: 'genel' }, { _s: 0, error: 'network' }]);
  k.KY.degisti(); k.z.ilerle(3000);
  assert.equal(k.belge.getElementById('ed-ky-hata'), null, 'ilk hata sessiz');
  k.z.ilerle(3000);
  const h = k.belge.getElementById('ed-ky-hata');
  assert.ok(h, 'görünür hata');
  assert.ok(h.className.includes('ck-uyari ck-uyari--hata') && h.className.includes('ed-ky-uyari'));
  assert.equal(h.getAttribute('role'), 'alert');
  assert.equal(h.parentNode, k.cak.parentNode); assert.ok(h.parentNode.children.indexOf(h) < h.parentNode.children.indexOf(k.cak), 'bandın üstünde');
  assert.equal(h.querySelector('.ck-uyari__baslik').textContent, K.M.tr.hata_b);
  assert.ok(h.querySelector('.ck-uyari__metin').textContent.includes(K.M.tr.guvence), 'güvence: değişiklikler sekmede');
  assert.equal(h.querySelector('.ck-durum__kod').textContent, 'Kod: network', 'kod yalnız ck-durum__kod');
  const b = h.querySelector('button'); assert.equal(b.textContent, 'Yeniden dene');
  b.focus(); b.click();
  assert.deepEqual(k.kaydet, ['oto', 'oto', 'dene']);
  assert.equal(k.kd.getAttribute('aria-live'), 'polite');
  k.D.kirli = false; k.D.bekleyen({ durum: 'ok' });
  assert.equal(k.belge.getElementById('ed-ky-hata'), h, 'kimlik haritası eski');
  assert.equal(h.parentNode, null, 'başarıda satır kalkar');
  assert.equal(k.belge.activeElement, k.kb, 'odak düşmez, Kaydet’e geçer');
});

test('#dlg-ed-terk: "Kaydet ve çık" yalnız Projelere dön onayında; başarıda çıkış, hatada pencere açık + hata satırı (kod ck-durum__kod)', () => {
  const k = kurulum();
  k.KY.terkHazirla('cik'); assert.equal(k.tk.hidden, false);
  k.KY.terkHazirla('yeniden'); assert.equal(k.tk.hidden, true, '409 Yeniden yükle onayında gizli');
  k.KY.terkHazirla('cik');
  k.D.yanit.push([{ durum: 'ok' }]); k.D.kirli = true;
  k.tk.click();
  assert.deepEqual(k.kaydet, ['dlg']); assert.ok(k.olay.includes('cik'), 'başarıda çıkış');
  // hata: pencere açık kalır, hata metinle düğmeler arasında
  const h = kurulum(); h.dlg.open = true; h.KY.terkHazirla('cik');
  h.D.yanit.push([{ durum: 'hata', metin: E.M.tr.genel }, { _s: 500, error: 'server' }]);
  h.tk.click();
  assert.ok(!h.olay.includes('cik'), 'hatada çıkış yok'); assert.equal(h.dlg.open, true);
  const s = h.dlg.querySelector('.ed-ky-terk-hata');
  assert.ok(s && s.className.includes('ck-uyari--hata'));
  assert.equal(s.parentNode, h.dlg); assert.equal(h.dlg.children.indexOf(s) + 1, h.dlg.children.indexOf(h.dlg.querySelector('.dlg-alt')), 'metinle düğmeler arasında');
  assert.equal(s.querySelector('.ck-uyari__baslik').textContent, K.M.tr.terk_hata_b);
  assert.equal(s.querySelector('.ck-durum__kod').textContent, 'Kod: server');
  assert.equal(h.tk.getAttribute('aria-busy'), null, 'süren fiil bitti');
  // yeniden açınca eski hata temizlenir
  h.KY.terkHazirla('cik'); assert.equal(h.dlg.querySelector('.ed-ky-terk-hata'), null);
  // ÖRNEK: Kaydet ve çık yok
  const o = kurulum({ oto: false }); o.KY.terkHazirla('cik'); assert.equal(o.tk.hidden, true);
});

test('Kaydet ve çık 409 alırsa: pencerede çakışma açıklaması, düğme gizlenir, odak Vazgeç’e; Kaydet kilitlenir', () => {
  const k = kurulum(); k.dlg.open = true; k.KY.terkHazirla('cik');
  k.D.yanit.push([{ durum: 'cakisma', surum: 9 }, { _s: 409, error: 'surum', surum: 9 }]);
  k.tk.click();
  assert.equal(k.tk.hidden, true); assert.equal(k.belge.activeElement, k.vaz);
  const s = k.dlg.querySelector('.ed-ky-terk-hata');
  assert.equal(s.querySelector('.ck-uyari__metin').textContent, K.M.tr.terk_cakisma);
  assert.equal(s.querySelector('.ck-durum__kod'), null, 'çakışmada kod yok');
  assert.equal(k.kb.getAttribute('aria-disabled'), 'true');
});

test('409 (DOM): bant "Bu proje başka yerde değişti" + Kopya olarak kaydet (birincil) + Sayfayı yenile; Kaydet aria-disabled + nedeni; otomatik kayıt durur', async () => {
  const k = kurulum();
  k.D.yanit.push([{ durum: 'cakisma', surum: 9 }, { _s: 409, error: 'surum', surum: 9 }]);
  k.KY.degisti(); k.z.ilerle(3000);
  assert.ok(k.cak.className.includes('ck-uyari ck-uyari--hata') && k.cak.className.includes('ed-ky-uyari'));
  assert.equal(k.cak.querySelector('.ck-uyari__baslik').textContent, 'Bu proje başka yerde değişti');
  const ey = k.cak.querySelector('.ck-uyari__eylem'), [kopB, yenB] = ey.children;
  assert.equal(kopB.textContent, 'Kopya olarak kaydet'); assert.equal(kopB.className, 'btn btn-ana btn-kucuk'); assert.ok(kopB.hasAttribute('data-birincil'));
  assert.equal(yenB, k.yenB, 'Sayfayı yenile = mevcut Yeniden yükle akışı (kaydedilmemiş değişiklik onayı)');
  assert.equal(yenB.textContent, 'Sayfayı yenile'); assert.equal(yenB.className, 'btn btn-cizgi btn-kucuk');
  assert.equal(k.kb.getAttribute('aria-disabled'), 'true');
  assert.equal(k.kb.getAttribute('aria-describedby'), 'ed-ky-neden');
  assert.equal(k.belge.getElementById('ed-ky-neden'), k.cak.querySelector('.ck-uyari__metin'), 'neden bandın metni');
  assert.ok(k.olay.includes('birincil'), 'amber tek birincil yeniden seçilir');
  assert.equal(k.KY.kilitliMi(), true); assert.equal(k.KY.elleGerek(), false);
  k.D.imza = 'b'; k.KY.degisti(); k.z.ilerle(60000); assert.deepEqual(k.kaydet, ['oto'], 'otomatik kayıt durdu');
  // ⌘S / Kaydet kilitte: PUT yok, neden duyurulur, odak Kopya'ya
  k.belge.tus({ metaKey: true });
  assert.deepEqual(k.kaydet, ['oto']); assert.equal(k.duyuru.at(-1), K.M.tr.kilit_duyuru); assert.equal(k.belge.activeElement, kopB);
  // Kopya olarak kaydet: POST /app/editor {ad: "X (kopya)", json}; başarıda kopya açılır
  kopB.click();
  assert.equal(kopB.getAttribute('aria-busy'), 'true');
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(k.istek, [['/app/editor', 'POST', { ad: 'Kış menüsü (kopya)', json: { surum: 1, oran: '9:16', klipler: [] } }]]);
  assert.deepEqual(k.acilan, [202]);
  assert.equal(k.duyuru.at(-1), 'Kopya kaydedildi: Kış menüsü (kopya). Artık kopyada çalışıyorsun.');
  assert.deepEqual(K.KOPYA.bekleyen, { id: 202 });
  // açılan kopya "Kaydedildi · SS:DD" ile başlar (tek sefer)
  const { belge } = sahteDom();
  const pen = { setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {}, removeEventListener() {} }, ol = [];
  K.kur({ belge, kok: pen, dil: 'tr', projeId: 202, kirliMi: () => false, imza: () => '', engel: () => '', kaydet() {}, kaydedildi: () => ol.push('k') });
  assert.deepEqual(ol, ['k']); assert.equal(K.KOPYA.bekleyen, null);
});

test('kopya hatası (ör. 50 proje sınırı): bandın içinde yol gösteren neden + kod, kopya açılmaz, düğme birincil vurgusunu bırakır', async () => {
  const k = kurulum();
  k.D.yanit.push([{ durum: 'cakisma' }, { _s: 409 }]);
  k.KY.elle(k.kb);
  k.D.postYanit = { _s: 429, error: 'limit', max: 50 };
  const kopB = k.belge.getElementById('ed-ky-kopya'); kopB.click();
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(k.acilan, []);
  const h = k.cak.querySelector('.ed-ky-kopya-hata');
  assert.equal(h.querySelector('.ck-uyari__metin').textContent, 'Kopya kaydedilemedi: en çok 50 proje olabilir. Başka bir sekmede projelerinden birini silip yeniden dene.');
  assert.equal(h.querySelector('.ck-durum__kod').textContent, 'Kod: limit');
  assert.equal(kopB.className, 'btn btn-cizgi btn-kucuk', 'sınırda amber kalmaz'); assert.equal(kopB.hasAttribute('data-birincil'), false);
  assert.ok(k.olay.includes('birincil'));
  // başka hata (ağ): eski metin kalıbı, düğme birincil kalır
  const n = kurulum(); n.D.yanit.push([{ durum: 'cakisma' }, { _s: 409 }]); n.KY.elle(n.kb);
  n.D.postYanit = { _s: 0, error: 'network' };
  const nb = n.belge.getElementById('ed-ky-kopya'); nb.click();
  await new Promise((r) => setImmediate(r));
  assert.ok(n.cak.querySelector('.ed-ky-kopya-hata').querySelector('.ck-uyari__metin').textContent.startsWith('Kopya kaydedilemedi. '));
  assert.ok(nb.hasAttribute('data-birincil'));
  assert.ok(k.cak.querySelector('.ck-uyari__govde').children.indexOf(h) < k.cak.querySelector('.ck-uyari__govde').children.indexOf(k.cak.querySelector('.ck-uyari__eylem')));
});

test('EN: kopya adı "(copy)", bant metinleri İngilizce', () => {
  const k = kurulum({ dil: 'en' });
  k.D.yanit.push([{ durum: 'cakisma' }, { _s: 409 }]); k.KY.elle(k.kb);
  assert.equal(k.cak.querySelector('.ck-uyari__baslik').textContent, 'This project changed somewhere else');
  assert.equal(k.yenB.textContent, 'Reload page');
  assert.equal(K.kopyaAd('Winter menu', 'en', 80), 'Winter menu (copy)');
});

test('inceleme: kopya kaydedildi ama açılamadıysa ikinci tıklama yeni POST atmaz, yalnız kopyayı açar ("Kopyayı aç")', async () => {
  const k = kurulum();
  k.D.yanit.push([{ durum: 'cakisma' }, { _s: 409 }]); k.KY.elle(k.kb);
  const kopB = k.belge.getElementById('ed-ky-kopya'); kopB.click();
  await new Promise((r) => setImmediate(r));
  assert.equal(k.istek.length, 1); assert.deepEqual(k.acilan, [202]);
  assert.equal(kopB.textContent, 'Kopyayı aç'); assert.equal(kopB.getAttribute('aria-busy'), null);
  K.KOPYA.bekleyen = null;   // açılış düştü (GET ağ hatası): projeAc eski projede kaldı
  kopB.click();
  await new Promise((r) => setImmediate(r));
  assert.equal(k.istek.length, 1, 'ikinci POST yok (kota harcanmaz)'); assert.deepEqual(k.acilan, [202, 202]);
  assert.deepEqual(K.KOPYA.bekleyen, { id: 202 }, 'açılan kopya yine "Kaydedildi" ile başlar');
  K.KOPYA.bekleyen = null;
});

test('inceleme: 404 (DOM) — bant "Bu proje artık yok" + yalnız Kopya olarak kaydet (Sayfayı yenile yok), bant görünür, Kaydet kilitli; Kaydet ve çık 404’te pencerede açıklama', () => {
  const k = kurulum();
  k.D.yanit.push([{ durum: 'hata', metin: E.M.tr.proje_yok }, { _s: 404, error: 'not_found' }]);
  k.KY.degisti(); k.z.ilerle(3000);
  assert.equal(k.cak.hidden, false);
  assert.equal(k.cak.querySelector('.ck-uyari__baslik').textContent, K.M.tr.silindi_b);
  assert.equal(k.cak.querySelector('.ck-uyari__metin').textContent, K.M.tr.silindi_m);
  const ey = k.cak.querySelector('.ck-uyari__eylem');
  assert.equal(ey.children.length, 1); assert.equal(ey.children[0].textContent, 'Kopya olarak kaydet');
  assert.equal(k.belge.getElementById('ed-ky-hata'), null, 'Yeniden dene satırı yok');
  assert.equal(k.kb.getAttribute('aria-disabled'), 'true');
  k.belge.tus({ metaKey: true }); assert.equal(k.duyuru.at(-1), K.M.tr.kilit_yok_duyuru);
  const t = kurulum(); t.dlg.open = true; t.KY.terkHazirla('cik');
  t.D.yanit.push([{ durum: 'hata', metin: E.M.tr.proje_yok }, { _s: 404, error: 'not_found' }]);
  t.tk.click();
  assert.equal(t.tk.hidden, true);
  const th = t.dlg.querySelector('.ed-ky-terk-hata');
  assert.equal(th.querySelector('.ck-uyari__metin').textContent, K.M.tr.terk_yok);
  assert.equal(th.querySelector('.ck-durum__kod'), null);
});

test('inceleme: "Kaydet ve çık" sürerken proje kapanırsa (Kaydetmeden çık) düğmenin meşgul hâli kalkar; sonraki projede çalışır', () => {
  const k = kurulum(); k.dlg.open = true; k.KY.terkHazirla('cik');
  k.tk.click();
  assert.equal(k.tk.getAttribute('aria-busy'), 'true');
  k.KY.yokEt();
  assert.equal(k.tk.getAttribute('aria-busy'), null, 'meşgul kalkar (bir sonraki projede düğme çalışır)');
  k.D.bekleyen({ durum: 'ok' });
  assert.ok(!k.olay.includes('cik'), 'geç gelen başarı çıkış tetiklemez');
});

test('inceleme: hata satırı metin aynıysa yeniden yazılmaz (role=alert yeniden duyurulmaz); metin değişince güncellenir', () => {
  const k = kurulum();
  const ag = [{ durum: 'genel' }, { _s: 0, error: 'network' }];
  k.D.yanit.push(ag, ag, ag, [{ durum: 'hata', metin: E.M.tr.genel }, { _s: 500, error: 'server' }]);
  k.KY.degisti(); k.z.ilerle(6000);
  const h = k.belge.getElementById('ed-ky-hata'), b = h.querySelector('button');
  k.D.imza = 'b'; k.KY.degisti(); k.z.ilerle(3000);
  assert.deepEqual(k.kaydet, ['oto', 'oto', 'oto'], 'takılıyken sessiz ikinci deneme yok');
  assert.equal(h.querySelector('button'), b, 'aynı metin: satır yeniden yazılmadı');
  k.D.imza = 'c'; k.KY.degisti(); k.z.ilerle(3000);
  assert.equal(h.querySelector('.ck-durum__kod').textContent, 'Kod: server', 'metin değişince güncellenir');
  assert.notEqual(h.querySelector('button'), b);
});

test('inceleme: yerel hata (boş ad) satırı eylemsiz, nedeni yazar; güvence cümlesi ve kod yok', () => {
  const k = kurulum();
  k.D.yanit.push([{ durum: 'yerel', metin: E.M.tr.ad_gecersiz }]);
  k.KY.degisti(); k.z.ilerle(3000);
  const h = k.belge.getElementById('ed-ky-hata');
  assert.ok(h); assert.equal(h.querySelector('.ck-uyari__metin').textContent, E.M.tr.ad_gecersiz);
  assert.equal(h.querySelector('button'), null); assert.equal(h.querySelector('.ck-durum__kod'), null);
  assert.equal(k.KY.elleGerek(), true);
});

/* ---------- sunucu sözleşmesi (değişmedi) ---------- */
test('sunucu (değişmedi): PUT iyimser kilit 409 {error:"surum", surum}, POST yeni proje + 50 sınırı; kayitYorum 409 → cakisma', () => {
  assert.ok(SUNUCU.includes('if (once.surum !== b.surum) hata("surum", 409, { surum: once.surum });'));
  assert.ok(SUNUCU.includes('hata("surum", 409, { surum: son.surum });'));
  assert.ok(SUNUCU.includes('if (n >= EDITOR_MAX_ADET) hata("limit", 429, { max: EDITOR_MAX_ADET });'), 'kopya kotaya sayılır');
  assert.equal(E.kayitYorum({ _s: 409, error: 'surum', surum: 9 }, 'tr').durum, 'cakisma');
});

/* ---------- editor.js bağlantıları ---------- */
test('editor.js: yalnız bağlantı — KY proje başına kur/yokEt, kirliKur KY.degisti, Kaydet/⌘S KY.elle, terkSor terkHazirla, terkGec ortak çıkış', () => {
  assert.ok(EDc.includes('var KY=null,yukSay=0,boyutOto=null;'));
  assert.ok(yorumsuz(islev(ED, 'kirliKur')).includes('if(KY)KY.degisti();'));
  assert.ok(yorumsuz(islev(ED, 'oynaticiKapat')).startsWith('function oynaticiKapat(){if(KY){KY.yokEt();KY=null}'));
  const pg = yorumsuz(islev(ED, 'projeGoster'));
  assert.ok(pg.includes('if(KY)KY.yokEt();KY=kayitKur(p,kaydetB,cak,yenidenB);'));
  assert.ok(pg.indexOf('KY=kayitKur(') < pg.lastIndexOf('degisti(false);'), 'ilk degisti’den önce');
  assert.ok(pg.includes("kaydetB.addEventListener('click',function(){if(KY)KY.elle(kaydetB);else kaydet(kaydetB)});"), 'modül yoksa eski elle Kaydet');
  const kk = yorumsuz(islev(ED, 'kayitKur'));
  assert.ok(kk.includes('var KK=kok.smcEditorKayit;if(!(KK&&typeof KK.kur===\'function\'))return null;'));
  assert.ok(kk.includes("oto:!ORNEK"));
  assert.ok(kk.includes("engel:function(){return DS?'disa':(yukSay>0?'yukleme':'')}"), 'dışa aktarma ve yükleme otomatik kaydı bekletir');
  assert.ok(kk.includes('kaydet:function(kip,b,bitti){kaydet(b,{kip:kip,bitti:bitti})},yenile:kirliKur'));
  assert.ok(kk.includes('ac:function(id){projeAc(id,null,true)},cik:terkGec'), 'kopya onaysız açılır; Kaydet ve çık ortak çıkış yolu');
  assert.ok(kk.includes("if(AI){var kj=AI.kaydetOncesi(p.json);if(kj!==p.json)aiYaz(p,kj,{neden:'elle'})}"), 'kopyada AI kilitleri kaydetteki gibi');
  assert.ok(yorumsuz(islev(ED, 'terkSor')).includes('if(KY)KY.terkHazirla(tip);'));
  assert.ok(EDc.includes("if(terkEvet&&terkDlg)terkEvet.addEventListener('click',terkGec);"));
  // yükleme sayacı: parti başında artar, bitince (başarı/hata) iner
  const de = yorumsuz(islev(ED, 'dosyalarEkle'));
  assert.ok(de.includes('if(kuyruk.length){yukSay++;var yukBitti=function(){if(yukSay>0)yukSay--};sira.then(yukBitti,yukBitti)}'));
  // kayıt durum alanı ve birincil kuralı
  const kr = yorumsuz(islev(ED, 'kirliKur'));
  assert.ok(kr.includes("KY&&KY.bekliyorMu()?T('kaydediliyor'):T('kaydedilmedi')"));
  assert.ok(kr.includes('kbB=k&&kl().length>0&&(!KY||KY.elleGerek())'));
  // beforeunload korunur
  assert.ok(kr.includes("kok.addEventListener('beforeunload',cikisUyari)"));
});

test('editor.js kaydet: kip elle eskisi gibi; oto düğmeyi meşgul etmez, bildirmez, ad kutusuna yazmaz, 409’da odak çekmez; her yol bitti’yi çağırır', () => {
  const kd = yorumsuz(islev(ED, 'kaydet'));
  assert.ok(kd.startsWith('function kaydet(b,o){'));
  assert.ok(kd.includes("var kip=o&&o.kip||'elle',oto=kip==='oto',sessiz=kip!=='elle';"));
  assert.ok(kd.includes("if(!sessiz&&a.bosMu(b))return son({durum:'mesgul'});"));
  assert.ok(kd.includes("function yerel(m){if(!sessiz)a.bildir(m,'hata');return son({durum:'yerel',metin:m})}"));
  assert.ok(kd.includes('p.ad=ad;if(U.ad&&!oto)U.ad.value=ad;'), 'yazarken imleç kaymaz');
  assert.ok(kd.includes("var bitir=sessiz?function(){}:a.mesgul(b,'');"));
  assert.equal(kd.split("if(S.proje!==p){bitir();return son({durum:'eski'})}").length - 1, 2, "PUT ve hata2 GET yanıtı: eski projenin yanıtı yeni panele yazmaz");
  assert.ok(kd.includes('son(y,j);return;'), 'başarı bitti');
  assert.match(kd, /son\(y,j\);\s*if\(y\.durum==='cakisma'\)\{if\(U\.cakisma\)\{U\.cakisma\.hidden=false;/, '409’da önce editor-kayit bandı doldurur, sonra bant görünür');
  assert.ok(kd.includes('if(yb&&!oto)yb.focus()'));
  assert.ok(kd.includes('if(sessiz)return;\n        if(y.durum===\'genel\'){notTut(function(){a.genelHata(j)});return}'));
  // her return yolu son() ile
  const ciplakReturn = kd.match(/return;/g) || [];
  assert.equal(ciplakReturn.length, 2, 'çıplak return yalnız bitti çağrıldıktan sonra (ok dalı, sessiz hata)');
});

/* ---------- HTML ---------- */
test('HTML (TR/EN): editor-kayit.js?v=f4 defer, editor-ai-panel’den sonra editor.js’ten önce, tek; terk penceresinde üçüncü düğme sağda', () => {
  const metin = { tr: ['Kaydetmeden çık', 'Vazgeç', 'Kaydet ve çık'], en: ['Leave without saving', 'Cancel', 'Save and leave'] };
  for (const [dil, H] of Object.entries(SAYFA)) {
    assert.equal(H.split('/assets/editor-kayit.js').length - 1, 1, dil);
    const i = (s) => H.indexOf('<script src="/assets/' + s + '" defer></script>');
    assert.ok(i('editor-ai-panel.js?v=f14') > 0 && i('editor-ai-panel.js?v=f14') < i('editor-kayit.js?v=f4') && i('editor-kayit.js?v=f4') < i('editor.js?v=f48'), dil + ' sıra');
    const [a, b, c] = metin[dil];
    assert.ok(H.includes(`<div class="dlg-alt"><button type="button" class="btn btn-tehlike" id="ed-terk-evet">${a}</button><button type="button" class="btn btn-cizgi" data-kapat>${b}</button><button type="button" class="btn btn-ana" id="ed-terk-kaydet" data-ck-birincil hidden>${c}</button></div>`),
      dil + ': mevcut iki düğmenin sırası aynı (Berkay kararı), yeni düğme sağda; JS yoksa gizli');
    assert.ok(!/style=/.test(H.slice(H.indexOf('id="dlg-ed-terk"'), H.indexOf('id="dlg-ed-terk"') + 800)), dil);
  }
});

test('?v: editor-kayit.js f2, editor.js f41, editor.css f29 — başlıklar, TR/EN tek, eski sürüm yok', () => {
  assert.ok(KS.startsWith('/* editor-kayit.js?v=f4 '));
  assert.ok(ED.startsWith('/* editor.js?v=f48 '));
  assert.ok(CSS.startsWith('/* editor.css?v=f31 '));
  for (const [dil, H] of Object.entries(SAYFA)) {
    assert.equal(H.split('/assets/editor.js?v=f48"').length - 1, 1, dil);
    assert.equal(H.split('/assets/editor.css?v=f31"').length - 1, 1, dil);
    assert.ok(!H.includes('editor.js?v=f35') && !H.includes('editor.css?v=f21') && !H.includes('editor-kayit.js?v=f2"'), dil + ' eski ?v');
  }
});

/* ---------- CSS / kaynak ---------- */
test('CSS: E10 bölümü dosya sonunda; gizli uyarı yer tutmaz; renk verilmez (kit/kabuk belirteci)', () => {
  const bas = '/* ---------------- UX adım 10 (E10) · güvenli kayıt ---------------- */';
  // ardından yalnız UX adım 9 (E9 + E8) bölümü gelir (dosya sonu)
  const bas9 = '/* ---------------- UX adım 9 (E9 + E8) · proje listesi 2.0, Yeni video penceresi ---------------- */';
  assert.ok(CSS.indexOf(bas9) > CSS.indexOf(bas) && CSS.indexOf('/* ---------------- UX adım 11 (E11) · dışa aktarma sonrası ---------------- */') > CSS.indexOf(bas9) && CSS.lastIndexOf('/* ----------------') === CSS.indexOf('/* ---------------- UX adım 11 (E11) · dışa aktarma sonrası ---------------- */'));
  const b = CSS.slice(CSS.indexOf(bas), CSS.indexOf(bas9)).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(b.includes('.ed-ky-uyari[hidden]{display:none}'));
  assert.ok(b.includes('.dlg .ed-ky-terk-hata{margin-block-start:var(--s2)}'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|--(warn|danger|ok|bad|accent)\b|color:/i.test(b), 'renk yok');
});

test('editor-kayit.js kaynağı: CSP dostu (innerHTML/eval/on*/satır içi stil yok), modül + window dışa aktarımı', () => {
  const c = yorumsuz(KS);
  assert.doesNotMatch(c, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\.on[a-z]+\s*=|\.style\b|setInterval/);
  assert.ok(c.includes('if(kok)kok.smcEditorKayit=api;'));
  assert.ok(c.includes("if(typeof module==='object'&&module.exports)module.exports=api;"));
});
