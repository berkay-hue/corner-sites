// SMC E3' (21.12, UX-PLAN §2.1 + §4.3): AI Video taslak güvenliği (assets/aivideo-taslak-yaz.js?v=f5).
// - 10/10 sınırı: kendi taslağı 10 iken YENİ id yazılmaz ({ok:false,dolu:true}); aynı id üzerine yazma serbest;
//   başka sahibin kayıtları (hesap değişimi) aynı işlemde silinir; kendi taslakları hiçbir zaman kendiliğinden silinmez.
//   Karşılaştırılan sahip çağırandan (güncel sahip()) gelir; eski hesabın bekleyen kaydı güncel hesabın taslaklarını silemez.
// - sil + geriYaz: ham kayıt (logo Blob dahil) aynen döner ve aynen geri yazılır; aynı id'nin daha yeni sürümü ezilmez.
//   Geri alma 10/10 sınırını aşmaz: boşalan yer bu arada dolduysa 'dolu' döner, hiçbir şey yazılmaz; çağıran kaydı
//   bekleyen olarak bellekte tutar (TY.bekle) ve bir taslak silinince yazılır — veri kaybolmaz, 11. taslak oluşmaz.
// - bekleyen kayıt: doluyken kaydedilemeyen proje bellekte; silinince boşalan yere yazılır; bekleyen varken beforeunload uyarısı;
//   başka sahibin bekleyeni bosalt'ta yazılmaz, bırakılır.
// - durumYaz: yapışkan çubukta yalnız kısa düz metin; uyarı + "Bir taslak sil" çubuk dışındaki kutuda (bir kez kurulur).
// - geriBildirim: ck.toast basari + "Geri al" kit varsayılanında (eylemli = kalıcı, WCAG 2.2.1; kit Esc zinciri), odakGeri.
//   Metin sonu noktasız verilir: kit canlı bölgeye metin + '. ' + eylem yazar ("Taslak silindi.." çift noktası olmaz).
// - aivideo-arayuz.js f8: turev o.hataEk(r, kapat) — Geliştir/Benzerini yap 10/10 reddinde "Bir taslak sil" düğmesi.
// - aivideo.js f39: eski "slice(SAKLA) → sil" kırpması yok; Benzerini yap/Geliştir isteği öncesi doluRed; brif ön kontrolü;
//   silme onaysız + Geri al (ck yoksa eski onay); TR/EN betik sırası taslak-yaz f2 → aivideo f39.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const YOL = new URL('../../sites/app.socialmediacorner.co/assets/aivideo-taslak-yaz.js', import.meta.url);
const Y = require(YOL.pathname);
const SRC = readFileSync(YOL, 'utf8');
const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const AV = oku('assets/aivideo.js');
/* AX2: taslak yazma (TY.kaydet/durumYaz/bekle) ve 10/10 ön kontrolü (doluMu/doluRed) aivideo-taslak-db.js'te; aivideo.js çağırır */
const TDB = oku('assets/aivideo-taslak-db.js');

/* Sahte IndexedDB: istekler zaman uyumsuz (setTimeout), işlem bekleyen istek kalmayınca oncomplete; değerler structuredClone ile saklanır. */
function sahteDb(ilk = []) {
  const veri = new Map(ilk.map((x) => [x.id, structuredClone(x)]));
  let islemSay = 0;
  return {
    veri,
    get islemSay() { return islemSay; },
    transaction(ad, mod) {
      assert.equal(ad, 'taslak');
      islemSay++;
      const tx = { oncomplete: null, onerror: null, onabort: null, bekleyen: 0, bitti: false, abort() { this.bitti = true; setTimeout(() => tx.onabort && tx.onabort()); } };
      const kontrol = () => setTimeout(() => { if (!tx.bitti && tx.bekleyen === 0) { tx.bitti = true; tx.oncomplete && tx.oncomplete(); } });
      const iste = (fn) => {
        if (tx.bitti) throw new Error('TransactionInactiveError');
        const rq = { result: undefined, onsuccess: null };
        tx.bekleyen++;
        setTimeout(() => { rq.result = fn(); tx.bekleyen--; if (rq.onsuccess) rq.onsuccess(); kontrol(); });
        return rq;
      };
      const yaz = () => { if (mod !== 'readwrite') throw new Error('ReadOnlyError'); };
      const st = {
        getAll: () => iste(() => [...veri.values()].map((x) => structuredClone(x))),
        get: (id) => iste(() => (veri.has(id) ? structuredClone(veri.get(id)) : undefined)),
        put: (k) => { yaz(); const c = structuredClone(k); return iste(() => { veri.set(c.id, c); return c.id; }); },
        delete: (id) => { yaz(); return iste(() => { veri.delete(id); }); },
      };
      tx.objectStore = (ad2) => { assert.equal(ad2, 'taslak'); return st; };
      kontrol();
      return tx;
    },
  };
}
const BEN = 'sahip-a';
const kayit = (n, sahip = BEN, ek = {}) => ({ id: 'taslak-' + String(n).padStart(4, '0'), sahip, tarih: 1000 + n, film: { baslik: 'T' + n }, ...ek });
const gecerli = (x) => !!(x && x.film && typeof x.film.baslik === 'string');
const on = (s = BEN) => Array.from({ length: 10 }, (_, i) => kayit(i + 1, s));

test('karar: başka sahip temizlenir, kendi geçerli kayıtları sayılır, aynı id dolu saymaz, bozuk kayıt sınırı doldurmaz', () => {
  const ham = [...on(), kayit(50, 'sahip-b'), { id: 'bozuk-0001', sahip: BEN }, null, { id: 7 }];
  const k = Y.karar(ham, 'yeni-00001', BEN, gecerli);
  assert.deepEqual(k.temizle, ['taslak-0050']);
  assert.equal(k.sayi, 10);
  assert.equal(k.dolu, true, '10 geçerli kendi taslağı + yeni id = dolu');
  const ayni = Y.karar(ham, 'taslak-0003', BEN, gecerli);
  assert.equal(ayni.var_, true);
  assert.equal(ayni.dolu, false, 'aynı id üzerine yazma her zaman serbest');
  const dokuz = Y.karar(on().slice(0, 9).concat([{ id: 'bozuk-0001', sahip: BEN }]), 'yeni-00001', BEN, gecerli);
  assert.equal(dokuz.sayi, 9);
  assert.equal(dokuz.dolu, false, 'bozuk (görünmeyen) kayıt 10. yer sayılmaz');
  assert.equal(Y.SAKLA, 10);
});

test('kaydet: 10/10 iken yeni id reddedilir ve hiçbir kendi taslağı silinmez', async () => {
  const db = sahteDb(on());
  const r = await Y.kaydet(db, kayit(11), gecerli);
  assert.deepEqual(r, { ok: false, dolu: true, sayi: 10 });
  assert.equal(db.veri.size, 10);
  assert.equal(db.veri.has('taslak-0011'), false, 'yeni taslak yazılmadı');
  for (let i = 1; i <= 10; i++) assert.ok(db.veri.has(kayit(i).id), 'kendi taslağı ' + i + ' yerinde (sessiz silme yok)');
});

test('kaydet: 10/10 iken aynı id üzerine yazma çalışır; 9 iken yeni id yazılır', async () => {
  const db = sahteDb(on());
  const r = await Y.kaydet(db, kayit(4, BEN, { film: { baslik: 'Güncel' } }), gecerli);
  assert.deepEqual(r, { ok: true, sayi: 10 });
  assert.equal(db.veri.get('taslak-0004').film.baslik, 'Güncel');
  const db9 = sahteDb(on().slice(0, 9));
  assert.deepEqual(await Y.kaydet(db9, kayit(11), gecerli), { ok: true, sayi: 10 });
  assert.deepEqual(await Y.kaydet(db9, kayit(12), gecerli), { ok: false, dolu: true, sayi: 10 }, '10. yazıldıktan sonra 11. reddedilir');
});

test('kaydet: başka sahibin taslakları aynı işlemde silinir (hesap değişimi temizliği korunur), dolu olsa bile', async () => {
  const db = sahteDb([...on('sahip-b'), kayit(30, 'sahip-c'), kayit(31, '')]);
  const r = await Y.kaydet(db, kayit(40), gecerli);
  assert.equal(r.ok, true);
  assert.deepEqual([...db.veri.keys()], ['taslak-0040'], 'yalnız yeni sahibin kaydı kalır');
  const db2 = sahteDb([...on(), kayit(60, 'sahip-b')]);
  const r2 = await Y.kaydet(db2, kayit(61), gecerli);
  assert.equal(r2.dolu, true);
  assert.equal(db2.veri.has('taslak-0060'), false, 'doluyken de başka sahip temizlenir');
  assert.equal(db2.veri.size, 10);
});

test('kaydet: güncel sahip (ben) ayrı verilir; eski hesabın kaydı güncel hesabın taslaklarını silmez ve yazılmaz', async () => {
  const db = sahteDb([...on('sahip-b').slice(0, 4)]);
  const r = await Y.kaydet(db, kayit(80, BEN), gecerli, 'sahip-b');
  assert.deepEqual(r, { ok: false, sahip: true });
  assert.equal(db.veri.size, 4, 'sahip-b taslaklarının hiçbiri silinmedi');
  assert.equal(db.veri.has('taslak-0080'), false, 'eski hesabın kaydı yazılmadı');
  assert.equal(db.islemSay, 0, 'IndexedDB işlemi bile açılmadı');
  const r2 = await Y.kaydet(db, kayit(81, 'sahip-b'), gecerli, 'sahip-b');
  assert.equal(r2.ok, true);
  assert.equal(db.veri.size, 5);
});

test('say: sahibe göre doluluk', async () => {
  const db = sahteDb([...on(), kayit(70, 'sahip-b')]);
  assert.deepEqual(await Y.say(db, BEN, gecerli), { sayi: 10, dolu: true });
  assert.deepEqual(await Y.say(db, 'sahip-b', gecerli), { sayi: 1, dolu: false });
  assert.equal(db.veri.size, 11, 'say salt okur, hiçbir şey silmez');
});

test('sil + geriYaz: ham kayıt (logo Blob, iç içe alanlar dahil) aynen döner ve aynen geri yazılır', async () => {
  const logo = new Blob([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], { type: 'image/png' });
  const ham = kayit(5, BEN, { logo, marka: { renk: '#ffb71b', logoAd: 'l.png' }, sahneler: [{ satirlar: ['a', 'b'] }], ozel: { x: [1, { y: null }] } });
  const db = sahteDb([...on().filter((x) => x.id !== ham.id), ham]);
  const once = structuredClone(db.veri.get(ham.id));
  const donen = await Y.sil(db, ham.id);
  assert.equal(db.veri.has(ham.id), false, 'silindi');
  assert.deepEqual(donen, once);
  assert.ok(donen.logo instanceof Blob);
  assert.equal(donen.logo.type, 'image/png');
  assert.deepEqual(new Uint8Array(await donen.logo.arrayBuffer()), new Uint8Array([137, 80, 78, 71, 1, 2, 3]));
  assert.equal(await Y.sil(db, 'yok-000001'), null, 'olmayan id null');
  assert.equal(await Y.geriYaz(db, donen, gecerli), true);
  const geri = db.veri.get(ham.id);
  assert.deepEqual(geri, once, 'geri alınan kayıt silinenle aynı');
  assert.deepEqual(new Uint8Array(await geri.logo.arrayBuffer()), new Uint8Array([137, 80, 78, 71, 1, 2, 3]));
  assert.equal(db.veri.size, 10);
});

test("geriYaz: boşalan yer bu arada dolduysa 'dolu' döner, 11. taslak yazılmaz; ham kayıt bekleyen olarak tutulup silinince yazılır", async () => {
  const db = sahteDb(on());
  const ham = await Y.sil(db, 'taslak-0005');
  assert.equal((await Y.kaydet(db, kayit(20), gecerli)).ok, true, 'boşalan yere yeni taslak (ör. bosalt)');
  assert.equal(await Y.geriYaz(db, ham, gecerli), 'dolu');
  assert.equal(db.veri.size, 10, '11. taslak oluşmaz');
  assert.equal(db.veri.has(ham.id), false);
  assert.equal(await Y.geriYaz(db, kayit(40, 'baska-sahip'), gecerli), true, 'başka sahibin sayısı 0: yazılır (sınır sahibe göre)');
  db.veri.delete(kayit(40).id);
  const bozuk = sahteDb([...on().slice(0, 9), { id: 'taslak-0010', sahip: BEN, tarih: 1 }]);
  assert.equal(await Y.geriYaz(bozuk, kayit(30), gecerli), true, 'bozuk kayıt sınırı doldurmaz');
  assert.equal(await Y.geriYaz(bozuk, kayit(31)), 'dolu', 'gecerli verilmezse her kayıt sayılır');
});

test('geriYaz: silindikten sonra aynı id daha yeni sürümle yazıldıysa (başka sekme) eski ham kayıt onu ezmez', async () => {
  const db = sahteDb(on());
  const ham = await Y.sil(db, 'taslak-0002');
  const yeni = kayit(2, BEN, { tarih: ham.tarih + 500, film: { baslik: 'Sekme 2 düzenlemesi' } });
  assert.equal((await Y.kaydet(db, yeni, gecerli)).ok, true);
  assert.equal(await Y.geriYaz(db, ham), false);
  assert.equal(db.veri.get('taslak-0002').film.baslik, 'Sekme 2 düzenlemesi', 'yeni sürüm korunur');
  const eski = kayit(3, BEN, { tarih: 1 });
  db.veri.set('taslak-0003', structuredClone(eski));
  assert.equal(await Y.geriYaz(db, kayit(3, BEN, { tarih: 50, film: { baslik: 'Geri' } })), true, 'var olan daha eskiyse yazılır');
  assert.equal(db.veri.get('taslak-0003').film.baslik, 'Geri');
});

test('bekleyen kayıt: doluyken bellekte, silinince boşalan yere yazılır; beforeunload yalnız bekleyen varken', async () => {
  const dinle = [];
  const fw = { addEventListener: (t, f) => dinle.push(['+', t, f]), removeEventListener: (t, f) => dinle.push(['-', t, f]) };
  new Function('window', 'module', SRC)(fw, undefined);
  const Z = fw.SmcAvTaslakYaz;
  assert.ok(Z && typeof Z.bekle === 'function', 'tarayıcıda window.SmcAvTaslakYaz');
  const db = sahteDb(on());
  const yeni = kayit(99, BEN, { film: { baslik: 'Kredi harcanan proje' } });
  assert.equal((await Z.kaydet(db, yeni, gecerli)).dolu, true);
  Z.bekle(yeni);
  assert.deepEqual(Z.bekleyenler(), [yeni]);
  assert.deepEqual(dinle.map((x) => x.slice(0, 2)), [['+', 'beforeunload']]);
  const e = { preventDefault() { this.p = 1; }, returnValue: null };
  dinle[0][2](e);
  assert.equal(e.p, 1, 'çıkışta tarayıcı uyarısı');
  assert.equal(await Z.bosalt(db, gecerli), 0, 'yer yokken yazılmaz, bellekte kalır');
  assert.equal(Z.bekleyenler().length, 1);
  await Z.sil(db, 'taslak-0001');
  assert.equal(await Z.bosalt(db, gecerli), 1);
  assert.deepEqual(db.veri.get(yeni.id), yeni, 'bekleyen proje kaydedildi');
  assert.deepEqual(Z.bekleyenler(), []);
  assert.deepEqual(dinle.map((x) => x.slice(0, 2)), [['+', 'beforeunload'], ['-', 'beforeunload']]);
  Z.birak('olmayan');
  assert.equal(dinle.length, 2);
  // hesap değişimi: bekleyen eski hesabın (BEN) kaydı, güncel sahip 'sahip-b' iken yazılmaz ve onun taslaklarını silmez
  const dbB = sahteDb(on('sahip-b').slice(0, 5));
  const eski = kayit(98, BEN);
  Z.bekle(eski);
  assert.equal(await Z.bosalt(dbB, gecerli, 'sahip-b'), 0);
  assert.equal(dbB.veri.size, 5, 'güncel hesabın taslakları yerinde');
  assert.equal(dbB.veri.has(eski.id), false);
  assert.deepEqual(Z.bekleyenler(), [], 'başka sahibin bekleyeni bırakıldı');
});

/* asgari DOM */
function sahteBelge() {
  const d = {
    createElement(t) {
      return { tagName: t.toUpperCase(), className: '', type: '', _t: '', cocuk: [], dinle: {}, ownerDocument: d,
        get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(''); },
        set textContent(v) { this._t = String(v); this.cocuk = []; },
        appendChild(c) { this.cocuk.push(c); return c; },
        addEventListener(n, f) { this.dinle[n] = f; } };
    },
  };
  return d;
}

test('uyari + durumYaz: TR/EN 10/10 metni ve "Bir proje sil" düğmesi Projeler listesine götürür (AX16 A 11.3: proje terimi)', () => {
  const d = sahteBelge();
  let git = 0;
  const u = Y.uyari(d, false, () => git++);
  assert.equal(u.className, 'ck-uyari ck-uyari--uyari av-taslak-dolu', 'UX adım 1: kit uyarı kutusu (sınır = uyarı)');
  const g = u.cocuk[0];
  assert.equal(g.className, 'ck-uyari__govde');
  assert.equal(g.cocuk[0].className, 'ck-uyari__metin av-taslak-dolu-yazi');
  assert.equal(g.cocuk[0].textContent, 'Bu cihazda 10/10 AI Video projesi var. Yeni proje için birini sil.');
  assert.equal(g.cocuk[1].className, 'ck-uyari__eylem', 'tek eylem kit eylem satırında');
  const b = g.cocuk[1].cocuk[0];
  assert.equal(b.tagName, 'BUTTON');
  assert.equal(b.type, 'button');
  assert.equal(b.className, 'btn btn-cizgi btn-kucuk', 'kit düğme tabanı (btn) olmadan kare/çerçevesiz görünür');
  assert.equal(b.textContent, 'Bir proje sil');
  b.dinle.click();
  assert.equal(git, 1);
  const e = Y.uyari(d, true, () => {});
  assert.equal(e.cocuk[0].cocuk[0].textContent, 'This device holds 10/10 AI Video projects. Delete one to start a new project.');
  assert.equal(e.cocuk[0].cocuk[1].textContent, 'Delete a project');
  assert.equal(Y.uyari(d, false, () => {}, 'dolu', 'av-taslak-dolu').id, 'av-taslak-dolu');
  const h = d.createElement('p'), kutu = d.createElement('div');
  kutu.hidden = true;
  let git2 = 0;
  Y.durumYaz(h, true, false, () => git2++, 'Kaydedildi', kutu);
  assert.equal(h.textContent, 'Kaydedilmedi: cihazda 10/10 proje var.', 'yapışkan çubukta yalnız kısa düz metin');
  assert.equal(h.cocuk.length, 0, 'durum satırına (p) blok öğe girmez');
  assert.equal(kutu.hidden, false);
  assert.equal(kutu.cocuk.length, 1);
  assert.match(kutu.cocuk[0].cocuk[0].textContent, /henüz kaydedilmedi/);
  const ilk = kutu.cocuk[0];
  Y.durumYaz(h, true, false, () => git2++, 'Kaydedildi', kutu);
  assert.equal(kutu.cocuk[0], ilk, 'kutu her kayıtta yeniden kurulmaz');
  kutu.cocuk[0].cocuk[0].cocuk[1].cocuk[0].dinle.click();
  assert.equal(git2, 1);
  Y.durumYaz(h, false, false, () => {}, 'Taslak bu cihaza kaydedildi.', kutu);
  assert.equal(h.textContent, 'Taslak bu cihaza kaydedildi.');
  assert.equal(kutu.hidden, true, 'kayıt başarılı olunca uyarı kutusu gizlenir');
  Y.durumYaz(h, true, true, () => {}, '', null);
  assert.equal(h.textContent, 'Not saved: 10/10 projects on this device.');
  assert.deepEqual(Object.keys(Y.M.tr), Object.keys(Y.M.en), 'TR/EN anahtarları aynı');
  for (const k of Object.keys(Y.M.tr)) assert.ok(Y.M.tr[k] && Y.M.en[k] && Y.M.tr[k] !== Y.M.en[k], 'TR/EN: ' + k);
  assert.equal(Y.metin('yok', false), '');
});

test('geriBildirim: ck.toast basari + "Geri al" + odakGeri; sure verilmez (kit: eylemli toast kalıcı, Esc zinciri); ck yoksa null', () => {
  let ops = null, dinleyici = 0;
  const odak = { ad: 'h2' };
  const fw = { addEventListener() {}, removeEventListener() {}, ck: { toast(o) { ops = o; return { el: { addEventListener: () => { dinleyici++; } }, kapat() {} }; } } };
  new Function('window', 'module', SRC)(fw, undefined);
  const Z = fw.SmcAvTaslakYaz;
  let geri = 0;
  const api = Z.geriBildirim({ en: false, odakGeri: odak, geriFn: () => geri++ });
  assert.ok(api);
  assert.equal(ops.metin, 'Proje silindi', 'nokta yok: kit metin + ". " + eylem yazar');
  assert.equal(ops.tur, 'basari');
  assert.equal(ops.eylem, 'Geri al');
  assert.equal('sure' in ops, false, 'süre verilmez: kitin eylemli toast varsayılanı (kendiliğinden kapanmaz)');
  assert.equal(ops.odakGeri, odak);
  assert.equal(dinleyici, 0, 'yerel Escape dinleyicisi yok; kit Esc zinciri kalıcı toast\'u kapatır');
  ops.eylemFn();
  assert.equal(geri, 1);
  assert.equal(Z.GERI_SURE, undefined);
  Z.geriBildirim({ en: true, geriFn() {}, ek: 'The unsaved project was saved.' });
  assert.equal(ops.metin, 'Project deleted. The unsaved project was saved', 'yalnız sondaki nokta atılır');
  assert.equal(ops.eylem, 'Undo');
  const yok = { addEventListener() {}, removeEventListener() {} };
  new Function('window', 'module', SRC)(yok, undefined);
  assert.equal(yok.SmcAvTaslakYaz.geriBildirim({ en: false, geriFn() {} }), null);
});

test('kaynak: modül ağ isteği ve HTML dizesi kullanmaz; başlık ?v=f2', () => {
  assert.match(SRC, /^\/\* aivideo-taslak-yaz\.js\?v=f5 /);
  assert.doesNotMatch(SRC, /\bfetch\s*\(|XMLHttpRequest|innerHTML|insertAdjacentHTML/);
});

test('aivideo.js f39: sessiz kırpma yok; yeni üretim yollarında ön kontrol; silme onaysız + Geri al', () => {
  assert.doesNotMatch(AV, /slice\(SAKLA\)|\bSAKLA\b/, 'eski "son 10 kalsın" kırpması kalktı');
  assert.ok(AV.split('\n').length <= 900, 'aivideo.js ≤900 satır');
  assert.match(AV, /TY=w\.SmcAvTaslakYaz/);
  assert.match(TDB, /TY\.kaydet\(db,kayit,kayitOku,sahip\(\)\)/, 'güncel sahip ayrı verilir');
  assert.match(TDB, /TY\.durumYaz\(p\.kayitDurum,dolu,EN,c\.taslaklar,T\([^)]*\),p\.doluKutu\)/, 'uyarı yapışkan çubuk dışındaki kutuda');
  assert.match(AV, /var dk=el\('div','av-taslak-kutu'\);dk\.hidden=true;ust\.appendChild\(dk\);P\.doluKutu=dk;/);
  assert.match(TDB, /TY\.bekle\(kayit\)/);
  assert.match(TDB, /function doluRed\(\)\{return doluMu\(\)\.then\(function\(x\)\{if\(x\)return Promise\.reject\(\{kod:'taslak_dolu'\}\)\}\)\}/);
  assert.match(AV, /doluMu=TK\.doluMu,doluRed=TK\.doluRed/, 'aivideo.js ön kontrolü taslak katmanından alır');
  assert.equal((AV.match(/doluRed\(\)\.then\(function\(\)\{return istek\(/g) || []).length, 3, 'Benzerini yap + Geliştir + (AX8 inceleme) plan isteği öncesi 10/10 kontrolü');
  assert.match(AV, /if\(!planNot\)doluMu\(\)\.then\(function\(x\)\{if\(!x\|\|planNot\|\|!f\.isConnected\)return;planNot=TY\.metin\('dolu',EN\)/, 'brif ön kontrolü Oluştur\'u engeller');
  assert.match(AV, /dlU=TY\.uyari\(d,EN,function\(\)\{taslaklar\(brifAl\(\)\)\},'dolu','av-taslak-dolu'\);gonder\.setAttribute\('aria-describedby',dlU\.id\)/, 'pasif Oluştur gerekçesi aria-describedby ile');
  assert.match(AV, /if\(dlU&&dlU\.isConnected\)\{duyur\(planNot\);dlU\.querySelector\('button'\)\.focus\(\)\}else if\(pn\)pn\.focus\(\);else yaz\('not',planNot\);return\}/, 'gönderimde aynı metin ikinci kez yazılmaz (UX adım 1: kalıcı gerekçe kutusuna odak; metin değişmediği için yeniden duyurulmaz)');
  assert.match(AV, /function taslaklar\(geri\)\{geri=geri&&typeof geri==='object'&&typeof geri\.konu==='string'\?geri:null;/);
  assert.match(AV, /gy=TL\.geriGit\(function\(\)\{baslangic\(geri\)\}\)/, 'Projeler → ‹ Yeni video brifi geri getirir (AX16: eski alttaki Geri)');
  assert.match(AV, /if\(g0\)\{doldur\(g0\);/);
  assert.match(AV, /k==='taslak_dolu'&&TY\)return TY\.metin\('dolu',EN\)/);
  assert.match(AV, /TY\.sil\(db,t\.id\)/);
  assert.match(AV, /TY\.bosalt\(db,kayitOku,sahip\(\)\)/);
  assert.match(AV, /TY\.geriBildirim\(\{en:EN,odakGeri:h/);
  assert.match(AV, /TY\.geriYaz\(db,ham,kayitOku\)\}\)\.then\(function\(y\)\{if\(y==='dolu'\)TY\.bekle\(ham\);yukle\(\)/);
  assert.match(AV, /TY\.metin\('geriDolu',EN\)/);
  assert.match(AV, /hataEk:function\(r,kapat\)\{[^}]*r\.kod!=='taslak_dolu'\)return null;return dugme\(TY\.metin\('silGit',EN\)/);
  assert.match(AV, /if\(TY&&w\.ck&&typeof w\.ck\.toast==='function'\)silGit\(\);else onay\(/, 'bildirim yoksa onay kutusu yedek');
  assert.ok(AV.includes("ad=['taslak','draft','yeni','new','kaynak','source']"), '?taslak/?draft, ?yeni/?new, ?kaynak/?source korunur');
});

test('?v pinleri: TR/EN ai-video.html taslak-yaz f2 → aivideo f39', () => {
  for (const s of ['ai-video.html', 'en/ai-video.html']) {
    const h = oku(s);
    const a = h.indexOf('<script src="/assets/aivideo-taslak-yaz.js?v=f5" defer></script>');
    const b = h.indexOf('<script src="/assets/aivideo.js?v=f101" defer></script>');
    const e = h.indexOf('/assets/aivideo-editore.js?v=f7');
    assert.ok(a > 0 && b > a && e > 0 && e < a, s + ': editore → taslak-yaz → aivideo');
    assert.doesNotMatch(h, /aivideo\.js\?v=f37/);
  }
});
