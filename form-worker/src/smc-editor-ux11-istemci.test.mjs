// UX adım 11 (YOL E11, I55–I56): dışa aktarma sonrası — editor.js sonucKur (sahte DOM'la koşar) + editor.css E11 bölümü.
// - Sonuç kartında küçük video önizlemesi (aynı Blob'un object URL'si; sessiz, denetimli, kendiliğinden oynamaz) ve "süre · boyut";
//   URL birak()'ta bırakılır (yeni dışa aktarma, projeden çıkış, pagehide), pencere kapanınca video durur.
// - Kayıt sonrası "Kütüphanede gör" bağlantısı (Kütüphane sayfası; varlığa giden adres parametresi yok), yeni sekme.
// - Kanal satırı (yeri aynı) yalnız bağlı hesapları sayar (GET /app/connections), "Kuyrukta gör" / bağlı yoksa "Hesap bağla".
// - Yayın kartı tek sütun, Kanallar 2×2 ızgara (.ed-yy-kart kapsamında, editor.css sonunda).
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
const CSS = oku('assets/editor.css');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };
const HESAP = oku('assets/smc-hesap.js');

/* ---- sahte DOM (çocuklar, öznitelikler, dinleyiciler, odak) ---- */
function sahteBelge() {
  const belge = { activeElement: null, visibilityState: 'visible', _dinle: {} };
  function dugum(tag) {
    const n = {
      tagName: String(tag).toUpperCase(), className: '', textContent: '', hidden: false, type: '', children: [], parentNode: null,
      _ozn: {}, _dinle: {},
      setAttribute(k, v) { this._ozn[k] = String(v); }, getAttribute(k) { return k in this._ozn ? this._ozn[k] : null; },
      removeAttribute(k) { delete this._ozn[k]; }, hasAttribute(k) { return k in this._ozn; },
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; },
      replaceChild(y, e) { const i = this.children.indexOf(e); if (y.parentNode) y.parentNode.removeChild(y); this.children[i] = y; y.parentNode = this; e.parentNode = null; return e; },
      get lastChild() { return this.children[this.children.length - 1] || null; },
      addEventListener(t, f) { (this._dinle[t] = this._dinle[t] || []).push(f); },
      removeEventListener(t, f) { this._dinle[t] = (this._dinle[t] || []).filter((x) => x !== f); },
      focus() { belge.activeElement = this; },
      tikla() { for (const f of this._dinle.click || []) f({ type: 'click', target: this, preventDefault() {} }); },
    };
    return n;
  }
  belge.createElement = dugum;
  belge.addEventListener = (t, f) => { (belge._dinle[t] = belge._dinle[t] || []).push(f); };
  belge.removeEventListener = (t, f) => { belge._dinle[t] = (belge._dinle[t] || []).filter((x) => x !== f); };
  belge.yay = (t) => { for (const f of belge._dinle[t] || []) f({ type: t }); };
  return belge;
}
function bul(n, sinif) {
  if ((' ' + n.className + ' ').includes(' ' + sinif + ' ')) return n;
  for (const c of n.children) { const x = bul(c, sinif); if (x) return x; }
  return null;
}
const yazi = (n) => n.textContent + n.children.map(yazi).join('');
const gorunurYazi = (n) => (n.className === 'sr' ? '' : n.textContent + n.children.map(gorunurYazi).join(''));
function sahteA() {
  const a = {
    bildirimler: [], genel: [],
    bildir(m, t) { a.bildirimler.push([m, t]); },
    genelHata(j) { a.genel.push(j); },
    mesgul(b) { b.setAttribute('aria-busy', 'true'); return () => b.removeAttribute('aria-busy'); },
    bosMu(b) { return b.getAttribute('aria-busy') === 'true' || b.getAttribute('aria-disabled') === 'true'; },
  };
  return a;
}
const bekle = () => new Promise((r) => setImmediate(r));
const sahteBlob = (size, type = 'video/mp4') => ({ size, type, slice(a, b, t) { return sahteBlob(b - a, t); } });
const BAG = (l) => ({ _s: 200, ok: true, connections: l.map(([platform, status]) => ({ platform, status })) });
function kur(o = {}) {
  const belge = sahteBelge(), kap = belge.createElement('div'), a = sahteA();
  const dlg = belge.createElement('dialog');
  dlg.appendChild(kap);
  const cagri = { url: [], birak: [], istek: [], yukle: [] };
  let urlSay = 0;
  const URLs = o.URLs || {
    createObjectURL(b) { cagri.url.push(b); return 'blob:onizleme-' + (++urlSay); },
    revokeObjectURL(u) { cagri.birak.push(u); },
  };
  // istek: sıradaki yanıtı o.yanit dizisinden ya da elle çözülen sözden verir
  const bekleyen = [];
  const istek = o.istek === null ? undefined : (yol, yontem) => {
    cagri.istek.push([yol, yontem]);
    return new Promise((ok, red) => bekleyen.push({ ok, red }));
  };
  const V = { yukle(f, x) { cagri.yukle.push([f, x]); return Promise.resolve({ ok: true, id: 42 }); }, hataMesaj: () => '' };
  const D = { indir() {}, metin: () => '' };
  const blob = o.blob || sahteBlob(1234567);
  const r = { blob, ad: 'tanitim.mp4', uzanti: 'mp4', sure: o.sure === undefined ? 11.6 : o.sure };
  const son = E.sonucKur({ belge, kap, r, dil: o.dil || 'tr', baslik: 'Tanıtım', a, V, D, URLs, istek, oran: o.oran, Y: () => null, hak: () => null,
    ...(o.ek || {}) });
  const kutu = kap.children[0];
  const q = (s) => bul(kap, s);
  return { son, kap, a, cagri, blob, q, belge, dlg, kutu, bekleyen, URLs };
}

/* ---- 1. önizleme ve URL yaşam döngüsü ---- */
test('önizleme: aynı Blob\'un tek object URL\'si; sessiz, denetimli, kendiliğinden oynamaz; oran kutusu; birak() URL\'yi bir kez bırakır', () => {
  const k = kur({ oran: '9:16' });
  assert.deepEqual(k.cagri.url, [k.blob], 'tek URL, aynı Blob (kopya yok)');
  const v = k.q('ed-sonuc-video');
  assert.equal(v.tagName, 'VIDEO');
  assert.equal(v.src, 'blob:onizleme-1');
  assert.equal(v.muted, true);
  assert.equal(v.controls, true);
  assert.equal(v.autoplay, false);
  assert.equal(v.hasAttribute('autoplay'), false);
  assert.equal(v.getAttribute('muted'), '');
  assert.equal(v.getAttribute('preload'), 'metadata');
  assert.equal(v.getAttribute('playsinline'), '');
  assert.equal(v.getAttribute('data-oran'), '9:16');
  assert.equal(v.getAttribute('aria-label'), 'Önizleme: Tanıtım', 'ekran okuyucu proje adını okur, ASCII dosya adını değil');
  // önizleme butonlardan önce (kartın başında; görünür başlık pencerede gizli)
  const sirasi = k.kutu.children.map((x) => x.className);
  assert.ok(sirasi.indexOf('ed-sonuc-oniz') < sirasi.indexOf('ed-sonuc-sira'));
  assert.equal(k.son.durum.url, 'blob:onizleme-1');
  k.son.birak();
  assert.deepEqual(k.cagri.birak, ['blob:onizleme-1']);
  assert.equal(k.son.durum.url, '');
  k.son.birak();
  assert.deepEqual(k.cagri.birak, ['blob:onizleme-1'], 'ikinci birak URL\'yi yeniden bırakmaz');
  // bilinmeyen oran → boş data-oran (CSS 9:16 varsayılanı)
  assert.equal(kur({ oran: '3:2' }).q('ed-sonuc-video').getAttribute('data-oran'), '');
  for (const o of ['4:5', '1:1', '16:9']) assert.equal(kur({ oran: o }).q('ed-sonuc-video').getAttribute('data-oran'), o);
});

test('önizleme: yeni dışa aktarmada eski sonuç bırakılır (sonBirak) → eski URL bırakılır, yeni sonuç kendi URL\'sini kurar', () => {
  // editor.js: yeni dışa aktarma, projeden çıkış, başka proje ve pagehide sonBirak çağırır (E5 testi), birak URL'yi bırakır
  assert.match(ED, /function sonBirak\(\)\{if\(SON\)\{var x=SON;SON=null;x\.birak\(\)\}\}/);
  assert.match(ED, /kok\.addEventListener\('pagehide',sonBirak\)/);
  const sk = ED.slice(ED.indexOf('function sonucKur(o){'), ED.indexOf('function basla('));
  const bk = sk.slice(sk.indexOf('function birak(){'));
  assert.match(bk, /if\(s\.url\)\{try\{URLs\.revokeObjectURL\(s\.url\)\}catch\(_\)\{\}s\.url=''\}/);
  const k1 = kur(), k2 = kur();
  k1.son.birak();
  assert.deepEqual(k1.cagri.birak, ['blob:onizleme-1']);
  assert.deepEqual(k2.cagri.birak, [], 'yeni sonucun URL\'si yaşar');
});

test('önizleme: pencere kapanınca video durur, URL kalır (yeniden açılan pencerede sonuç yaşar); birak dinleyiciyi kaldırır', () => {
  // dinleyici sonucKur sırasında kutu.closest('dialog') ile kurulur: closest'i baştan bilen sahte belge
  const k2 = (() => {
    const belge = sahteBelge(), dlg = belge.createElement('dialog'), kap = belge.createElement('div'); dlg.appendChild(kap);
    const ilk = belge.createElement;
    belge.createElement = (t) => { const n = ilk(t); n.closest = (s) => (s === 'dialog' && n.className === 'ed-sonuc' ? dlg : null); return n; };
    const cagri = { birak: [] };
    const son = E.sonucKur({ belge, kap, r: { blob: sahteBlob(10), ad: 'a.mp4', uzanti: 'mp4', sure: 3 }, dil: 'tr', a: sahteA(), V: null, D: { indir() {}, metin: () => '' },
      URLs: { createObjectURL: () => 'blob:k', revokeObjectURL: (u) => cagri.birak.push(u) }, Y: () => null, hak: () => null });
    return { son, dlg, kap, cagri };
  })();
  const v2 = bul(k2.kap, 'ed-sonuc-video');
  let dur2 = 0; v2.pause = () => { dur2++; };
  assert.equal((k2.dlg._dinle.close || []).length, 1);
  for (const f of k2.dlg._dinle.close) f({ type: 'close' });
  assert.equal(dur2, 1, 'kapanınca durdu');
  assert.deepEqual(k2.cagri.birak, [], 'URL kalır');
  k2.son.birak();
  assert.equal((k2.dlg._dinle.close || []).length, 0, 'dinleyici kalktı');
  assert.deepEqual(k2.cagri.birak, ['blob:k']);
});

test('önizleme: URL kurulamazsa (createObjectURL yok/hata) video yok, süre · boyut satırı yine var; birak bırakacak URL aramaz', () => {
  for (const URLs of [{}, { createObjectURL() { throw new Error('x'); }, revokeObjectURL() { throw new Error('çağrılmamalı'); } }]) {
    const k = kur({ URLs });
    assert.equal(k.q('ed-sonuc-video'), null);
    assert.equal(k.q('ed-sonuc-bilgi').textContent, '0:12 · 1,2 MB');
    k.son.birak();
  }
});

/* ---- 2. süre · boyut ---- */
test('süre · boyut: "0:12 · 1,2 MB" (TR virgül, EN nokta); süre proje listesi biçimi, boyut E3 biçimi (≈ yok, ölçülmüş)', () => {
  assert.equal(E.sonucSure(11.6), '0:12');
  assert.equal(E.sonucSure(0.3), '0:01');
  assert.equal(E.sonucSure(62), '1:02');
  assert.equal(E.sonucSure(3723), '1:02:03');
  for (const x of [0, -1, NaN, Infinity, null, undefined, '12']) assert.equal(E.sonucSure(x), '', String(x));
  assert.equal(E.sonucBoyut(1234567, 'tr'), '1,2 MB');
  assert.equal(E.sonucBoyut(1234567, 'en'), '1.2 MB');
  assert.equal(E.sonucBoyut(2000000, 'tr'), '2 MB', '.0 düşer');
  assert.equal(E.sonucBoyut(18400000, 'tr'), '18 MB', '10 MB üstü tam sayı');
  // 25 MB üstü: uyarıdaki sayıyla aynı (mbYaz, 0,1'e yukarı) — "25 MB" yanında "25,1 MB; en çok 25 MB" çelişkisi yok
  assert.equal(E.sonucBoyut(25040000, 'tr'), '25,1 MB');
  assert.equal(E.sonucBoyut(25040000, 'tr'), E.mbYaz(25040000, 'tr') + ' MB');
  assert.equal(E.sonucBoyut(31000000, 'en'), '31.0 MB');
  assert.equal(E.sonucBoyut(25000000, 'tr'), '25 MB', 'sınırda (uyarı yok) tam sayı');
  assert.equal(E.sonucBoyut(20000, 'tr'), '0,1 MB', 'en az 0,1');
  assert.equal(E.sonucBoyut(0, 'tr'), '');
  assert.equal(E.sonucBilgi(11.6, 1234567, 'tr'), '0:12 · 1,2 MB');
  assert.equal(E.sonucBilgi(null, 1234567, 'en'), '1.2 MB', 'süre yoksa yalnız boyut');
  assert.equal(E.sonucBilgi(0, 0, 'tr'), '');
  assert.equal(kur().q('ed-sonuc-bilgi').textContent, '0:12 · 1,2 MB');
  assert.equal(kur({ dil: 'en' }).q('ed-sonuc-bilgi').textContent, '0:12 · 1.2 MB');
  // pencere metnindeki E3 tahmini ile aynı yuvarlama (≈ hariç)
  const DPK = oku('assets/editor-disa-pencere.js');
  assert.ok(DPK.includes("var t = mb < 10 ? (Math.max(0.1, Math.round(mb * 10) / 10)).toFixed(1) : String(Math.round(mb));"));
});

/* ---- 3. Kütüphanede gör ---- */
test('Kütüphanede gör: kayıt başarılıysa düğmenin yerinde Kütüphane sayfasına bağlantı (TR/EN), yeni sekme + ekran okuyucu notu; odak geçer', async () => {
  for (const [dil, href, m, sr] of [['tr', '/kutuphane', 'Kütüphanede gör', ' (yeni sekmede açılır)'], ['en', '/en/library', 'See in library', ' (opens in a new tab)']]) {
    const k = kur({ dil });
    const b = k.q('ed-sonuc-kaydet'), sira = k.q('ed-sonuc-sira');
    const yer = sira.children.indexOf(b);
    b.focus();
    b.tikla();
    await bekle();
    const git = k.q('ed-sonuc-kutuphane');
    assert.equal(git.tagName, 'A', dil);
    assert.equal(sira.children.indexOf(git), yer, 'aynı yerde');
    assert.equal(git.getAttribute('href'), href);
    assert.equal(git.getAttribute('target'), '_blank');
    assert.equal(git.getAttribute('rel'), 'noopener');
    assert.equal(gorunurYazi(git), m);
    assert.equal(yazi(git), m + sr);
    assert.ok(git.className.includes('btn btn-cizgi btn-kucuk'), 'SMC btn sistemi, ikincil');
    assert.equal(k.belge.activeElement, git, 'odak bağlantıya geçti');
    assert.equal(k.son.durum.kayitId, 42);
  }
  // odak başka yerdeyse çekilmez
  const k = kur();
  k.q('ed-sonuc-kaydet').tikla();
  await bekle();
  assert.equal(k.belge.activeElement, null);
  // adres smc-hesap.js YOL ile aynı; Kütüphanede varlığa giden adres parametresi yok (varlik-sayfa yalnız cop/q/sirala okur)
  assert.ok(HESAP.includes("kutuphane:['/kutuphane','/en/library']"));
  assert.deepEqual(E.SONUC_YOL.kutuphane, ['/kutuphane', '/en/library']);
  const VS = oku('assets/varlik-sayfa.js');
  assert.doesNotMatch(VS, /searchParams\.get\('(varlik|id|asset)'\)/);
});

test('Kütüphanede gör: hata yolunda düğme kalır (bağlantı yok); otomatik kayıt yok (kayıt yalnız tıklamayla)', async () => {
  const k = kur();
  assert.equal(k.cagri.yukle.length, 0, 'sonuç kurulunca kendiliğinden kaydedilmez');
  assert.equal(k.q('ed-sonuc-kutuphane'), null);
  const belge = sahteBelge(), kap = belge.createElement('div');
  E.sonucKur({ belge, kap, r: { blob: sahteBlob(10), ad: 'a.mp4', uzanti: 'mp4', sure: 1 }, dil: 'tr', a: sahteA(),
    V: { yukle: () => Promise.resolve({ ok: false, hata: { _s: 413, error: 'kota_adet' } }), hataMesaj: () => '' },
    D: { indir() {}, metin: () => '' }, URLs: {}, Y: () => null, hak: () => null });
  bul(kap, 'ed-sonuc-kaydet').tikla();
  await bekle();
  assert.ok(bul(kap, 'ed-sonuc-kaydet'), 'düğme yerinde');
  assert.equal(bul(kap, 'ed-sonuc-kutuphane'), null);
});

/* ---- 4. kanal süzgeci ---- */
test('bagliSuz: yalnız status "connected" yayın kanalları, YAYIN_PLATFORM sırasıyla; okunamayan yanıt null', () => {
  assert.deepEqual(E.bagliSuz(BAG([['tiktok', 'connected'], ['linkedin', 'available'], ['instagram', 'connected'], ['youtube', 'error']])), ['instagram', 'tiktok']);
  assert.deepEqual(E.bagliSuz(BAG([['youtube', 'connected'], ['linkedin', 'connected']])), ['linkedin', 'youtube']);
  assert.deepEqual(E.bagliSuz(BAG([['linkedin', 'not_configured'], ['instagram', 'no_api'], ['facebook', 'connected']])), [], 'bilinmeyen platform sayılmaz');
  assert.deepEqual(E.bagliSuz(BAG([])), []);
  for (const j of [null, undefined, {}, { _s: 500, error: 'server' }, { _s: 0, error: 'network' }, { _s: 401 }, { _s: 200, connections: 'x' }]) assert.equal(E.bagliSuz(j), null);
});

test('kanal satırı: yeri aynı (düğmelerden sonra, Yayınla açıklaması yalnız metin); yanıt gelene dek görünmez yer tutucu; bağlı → "Bağlı hesapların: … · Kuyrukta gör"', async () => {
  const k = kur();
  const p = k.q('ed-sonuc-kanal');
  assert.equal(p.getAttribute('id'), 'ed-sonuc-kanal');
  const sira = k.kutu.children.map((x) => x.className);
  assert.equal(sira.indexOf('ed-sonuc-kanal'), sira.indexOf('ed-sonuc-sira') + 1, 'yer değişmedi');
  assert.equal(k.q('ed-sonuc-yayinla').getAttribute('aria-describedby'), 'ed-sonuc-kanal-m ed-sonuc-uyari', 'bağlantı adları açıklamaya karışmaz');
  assert.deepEqual(k.cagri.istek, [['/app/connections', 'GET']]);
  // bekleme: satır yerini tutar (geç yanıtta kayma yok) ama görünmez; kanal listesi yok (yanlış liste gösterilmez)
  assert.equal(p.hidden, false);
  assert.equal(p.getAttribute('data-bekle'), '', 'görünmez yer tutucu');
  assert.equal(bul(p, 'ed-sonuc-kanal-m'), null);
  assert.equal(gorunurYazi(p), 'Kuyrukta gör', 'yer tutucu okunamadı hâliyle aynı tek satır');
  k.bekleyen[0].ok(BAG([['linkedin', 'available'], ['instagram', 'connected'], ['tiktok', 'connected'], ['youtube', 'available']]));
  await bekle();
  assert.equal(p.getAttribute('data-bekle'), null, 'yanıt gelince görünür');
  assert.equal(gorunurYazi(p), 'Bağlı hesapların: Instagram, TikTok\u00a0· Kuyrukta gör');
  assert.equal(bul(p, 'ed-sonuc-kanal-m').getAttribute('id'), 'ed-sonuc-kanal-m');
  const ay = bul(p, 'ed-sonuc-ayrac');
  assert.equal(ay.getAttribute('aria-hidden'), 'true');
  assert.equal(ay.textContent, '\u00a0· ', 'ayraç önceki sözcüğe bölünmez boşlukla bağlı, sonrasında kırılabilir boşluk');
  const ku = bul(p, 'ed-sonuc-kuyruk');
  assert.equal(ku.getAttribute('href'), '/yayin-kuyrugu');
  assert.equal(ku.getAttribute('target'), '_blank');
  assert.equal(bul(p, 'ed-sonuc-bagla'), null);
  assert.deepEqual(k.son.durum.bagli, ['instagram', 'tiktok']);
});

test('kanal satırı: bağlı hesap yoksa "Bağlı hesap yok · Hesap bağla" (Kuyrukta gör yok); okunamazsa yalnız Kuyrukta gör; TR/EN adresler', async () => {
  for (const [dil, m, bagla, href] of [['tr', 'Bağlı hesap yok', 'Hesap bağla', '/hesap/baglantilar'], ['en', 'No connected accounts', 'Connect an account', '/en/hesap/connections']]) {
    const k = kur({ dil });
    k.bekleyen[0].ok(BAG([['linkedin', 'available'], ['instagram', 'error'], ['tiktok', 'available']]));
    await bekle();
    const p = k.q('ed-sonuc-kanal');
    assert.equal(p.getAttribute('data-bekle'), null);
    assert.equal(gorunurYazi(p), m + '\u00a0· ' + bagla, dil);
    const a = bul(p, 'ed-sonuc-bagla');
    assert.equal(a.getAttribute('href'), href);
    assert.equal(a.getAttribute('rel'), 'noopener');
    assert.equal(bul(p, 'ed-sonuc-kuyruk'), null);
  }
  for (const ver of [(b) => b.ok({ _s: 500, error: 'server' }), (b) => b.ok({ _s: 401, error: 'auth' }), (b) => b.red(new Error('ag'))]) {
    const k = kur();
    ver(k.bekleyen[0]);
    await bekle();
    const p = k.q('ed-sonuc-kanal');
    assert.equal(p.getAttribute('data-bekle'), null, 'yer tutucu kalkar');
    assert.equal(gorunurYazi(p), 'Kuyrukta gör', 'kanal listesi yok, kuyruk yolu kalır');
    assert.equal(bul(p, 'ed-sonuc-kuyruk').getAttribute('href'), '/yayin-kuyrugu');
    assert.equal(bul(p, 'ed-sonuc-kanal-m'), null);
    assert.equal(bul(p, 'ed-sonuc-ayrac'), null);
    assert.deepEqual(k.a.genel, [], 'edilgen okuma oturum hatasıyla kullanıcıyı sayfadan atmaz');
  }
  // istek verilmediyse (eski çağıran) yer tutucu yok, yalnız Kuyrukta gör; hata yok
  const k = kur({ istek: null });
  assert.equal(k.q('ed-sonuc-kanal').getAttribute('data-bekle'), null);
  assert.equal(gorunurYazi(k.q('ed-sonuc-kanal')), 'Kuyrukta gör');
});

test('kanal satırı: sekmeye dönünce yeniden okunur (yeni sekmede hesap bağlandı); başarısız yeniden okuma eski doğru bilgiyi silmez; birak sonrası yazılmaz', async () => {
  const k = kur();
  k.bekleyen[0].ok(BAG([['instagram', 'available']]));
  await bekle();
  assert.ok(bul(k.q('ed-sonuc-kanal'), 'ed-sonuc-bagla'));
  k.belge.visibilityState = 'hidden'; k.belge.yay('visibilitychange');
  assert.equal(k.cagri.istek.length, 1, 'gizlenirken okunmaz');
  k.belge.visibilityState = 'visible'; k.belge.yay('visibilitychange');
  assert.equal(k.cagri.istek.length, 2);
  k.bekleyen[1].ok(BAG([['instagram', 'connected']]));
  await bekle();
  const p = k.q('ed-sonuc-kanal');
  assert.equal(gorunurYazi(p), 'Bağlı hesapların: Instagram\u00a0· Kuyrukta gör');
  assert.equal(p.children.length, 3, 'eski içerik temizlendi');
  k.belge.yay('visibilitychange');
  k.bekleyen[2].ok({ _s: 0, error: 'network' });
  await bekle();
  assert.equal(gorunurYazi(p), 'Bağlı hesapların: Instagram\u00a0· Kuyrukta gör', 'eski doğru bilgi kalır');
  // sıra: geç gelen eski yanıt yeniyi ezmez
  k.belge.yay('visibilitychange'); k.belge.yay('visibilitychange');
  k.bekleyen[4].ok(BAG([['tiktok', 'connected']]));
  await bekle();
  k.bekleyen[3].ok(BAG([]));
  await bekle();
  assert.equal(gorunurYazi(p), 'Bağlı hesapların: TikTok\u00a0· Kuyrukta gör');
  // birak: dinleyici kalkar, geç yanıt yazılmaz
  k.belge.yay('visibilitychange');
  k.son.birak();
  assert.equal((k.belge._dinle.visibilitychange || []).length, 0);
  k.bekleyen[5].ok(BAG([]));
  await bekle();
  assert.equal(gorunurYazi(p), 'Bağlı hesapların: TikTok\u00a0· Kuyrukta gör');
});

/* ---- 5. Kuyrukta gör ---- */
test('Kuyrukta gör: yayın kuyruğu adresi (TR /yayin-kuyrugu, EN /en/publish-queue; smc-hesap YOL ile aynı), yeni sekme', async () => {
  assert.ok(HESAP.includes("kuyruk:['/yayin-kuyrugu','/en/publish-queue']"));
  assert.ok(HESAP.includes("baglantilar:['/hesap/baglantilar','/en/hesap/connections']"));
  const k = kur({ dil: 'en' });
  k.bekleyen[0].ok(BAG([['youtube', 'connected']]));
  await bekle();
  const p = k.q('ed-sonuc-kanal');
  assert.equal(gorunurYazi(p), 'Connected accounts: YouTube Shorts\u00a0· See the queue');
  const a = bul(p, 'ed-sonuc-kuyruk');
  assert.equal(a.getAttribute('href'), '/en/publish-queue');
  assert.equal(a.getAttribute('target'), '_blank');
  assert.equal(yazi(a), 'See the queue (opens in a new tab)');
});

/* ---- 6. bağlama, kaynak, CSS ---- */
test('editor.js: sonucKur çağrısı istek (a.istek) ve dışa aktarılan oranı geçirir; sonucKur CSP dostu, fetch yok', () => {
  assert.ok(ED.includes("if(ayni)SON=sonucKur({belge:d,kap:U.disa,r:r,dil:DIL,baslik:p.ad||T('adsiz'),a:a,V:V,D:D,URLs:kok.URL,istek:a.istek,oran:js.oran,"));
  const sk = ED.slice(ED.indexOf('function sonucKur(o){'), ED.indexOf('function basla('));
  assert.doesNotMatch(sk, /innerHTML|outerHTML|insertAdjacentHTML|\.style\.|\.on[a-z]+\s*=|setAttribute\('style'|fetch\(|autoplay:|\.play\(\)/);
  assert.ok(sk.includes("o.istek('/app/connections','GET')"));
  // Safari/Firefox tarayıcı uyarısı ve studyo-kurgu-yayin ?v dokunulmadı
  for (const h of Object.values(SAYFA)) assert.equal(h.split('/assets/studyo-kurgu-yayin.js?v=f18" defer').length - 1, 1);
});

test('editor.css E11: dosya sonunda bölüm; önizleme sabit yükseklik + oran kutusu; kanal bağlantısı 44 px dokunmatik; yayın kartı tek sütun; Kanallar 2×2; renk yok', () => {
  const bas = '/* ---------------- UX adım 11 (E11) · dışa aktarma sonrası ---------------- */';
  const i = CSS.indexOf(bas);
  assert.ok(i > 0 && CSS.lastIndexOf('/* ----------------') === i, 'son bölüm');
  const b = CSS.slice(i).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(b, /\.ed-sonuc-video\{display:block;block-size:16rem;inline-size:auto;max-inline-size:100%;aspect-ratio:9 \/ 16;[^}]*object-fit:contain\}/);
  for (const [o, ar] of [['4:5', '4 / 5'], ['1:1', '1 / 1']]) assert.ok(b.includes(`.ed-sonuc-video[data-oran="${o}"]{aspect-ratio:${ar}}`), o);
  assert.ok(b.includes('.ed-sonuc-video[data-oran="16:9"]{block-size:auto;inline-size:100%;aspect-ratio:16 / 9}'), 'yatay video tam genişlik');
  // kanal satırı: flex yok (dar ekranda "·" satır başına düşmez), bekleme yer tutucusu görünmez; bağlantı 20 px satır + 2×12 px dolgu
  // = 44 px dokunma alanı, eksi kenar boşluğu satır yüksekliğini büyütmez
  assert.doesNotMatch(b, /\.ed-sonuc-kanal\{[^}]*display:flex/);
  assert.ok(b.includes('.ed-sonuc-kanal[data-bekle]{visibility:hidden}'));
  assert.ok(b.includes('.ed-sonuc-bag{white-space:nowrap}'), 'bağlantı iki satıra bölünmez');
  assert.match(b, /@media \(pointer:coarse\),\(max-width:560px\)\{\s*\.ed-sonuc-kanal\{padding-block:var\(--s1\)\}\s*\.ed-sonuc-bag\{display:inline-block;padding-block:var\(--s3\);margin-block:calc\(0px - var\(--s3\)\)\}/);
  assert.match(CSS, /\.ed-sonuc-kanal,\.ed-sonuc-not\{margin:0;font:var\(--t-13\);/, 'satır t-13 (20 px satır yüksekliği)');
  assert.ok(b.includes('.ed-yy-kart>.kr-yayin .kr-yy-kanal .cip-sira{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}'));
  assert.ok(b.includes('.ed-yy-kart>.kr-yayin .kr-yy-kanal .cip:last-child:nth-child(odd){grid-column:1/-1}'));
  // dar ekranda İndir + Kütüphane yan yana, pencere kuralından (editor-disa-pencere.css, sonra yüklenir) daha özgül
  assert.ok(b.includes('.ed-dp-kap .ed-sonuc>.ed-sonuc-sira{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}'));
  assert.ok(b.includes('.ed-dp-kap .ed-sonuc>.ed-sonuc-sira>.ed-sonuc-yayinla{grid-column:1/-1}'));
  // aivideo.css'ten gelen ≥1024 px iki sütunlu form (pencerede Kanallar 191 px'e sıkışıyordu) kalktı; ızgara yalnız .ed-yy-kart kapsamında
  assert.doesNotMatch(CSS, /\.ed-yy-kart>\.kr-yayin \.kr-yy-form\{display:grid/);
  assert.doesNotMatch(CSS, /\.kr-yy-form>\.kr-yy-zaman\{grid-column:2\}/);
  for (const r of b.match(/[^{}]+\{[^{}]*\}/g) || []) {
    const sec = r.slice(0, r.indexOf('{')).trim();
    if (/cip/.test(sec)) assert.ok(sec.startsWith('.ed-yy-kart>.kr-yayin .kr-yy-kanal'), sec);
  }
  const renk = b.replace(/@media \(forced-colors:active\)\{[\s\S]*$/, '');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|!important/i.test(renk), 'renk/önem yok');
  assert.doesNotMatch(renk, /color:var\(--(warn|danger|ok|bad|accent)/);
  assert.match(b, /@media \(forced-colors:active\)\{\s*\.ed-sonuc-video\{border:1px solid CanvasText\}/);
});

test('TR/EN: E11 metinleri iki dilde, yer tutucular eşit; EN Türkçe harfsiz, TR "sen" sesi; eski anahtarlar kalktı', () => {
  const yeni = ['kutuphane_gor', 'kanal_bagli', 'kanal_yok', 'hesap_bagla', 'kuyrukta_gor', 'yeni_sekme', 'sonuc_oniz'];
  const yt = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of yeni) {
    assert.ok(E.M.tr[k] && E.M.en[k], k);
    assert.equal(yt(E.M.tr[k]), yt(E.M.en[k]), k);
    assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(E.M.en[k]), k);
  }
  assert.equal(E.M.tr.kanal_bagli, 'Bağlı hesapların: {l}');
  for (const k of ['kutuphane_kayitli', 'kanallar']) assert.equal(E.M.tr[k], undefined, k);
});

test('?v: editor.js f41, editor.css f27 — başlıklar, TR/EN sayfada tek, eski sürüm yok', () => {
  assert.ok(ED.startsWith('/* editor.js?v=f44 '));
  assert.ok(CSS.startsWith('/* editor.css?v=f27 '));
  for (const [dil, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/editor.js?v=f44" defer').length - 1, 1, dil);
    assert.equal(h.split('/assets/editor.css?v=f27"').length - 1, 1, dil);
    assert.ok(!h.includes('editor.js?v=f40') && !h.includes('editor.css?v=f26'), dil + ' eski ?v');
  }
});
