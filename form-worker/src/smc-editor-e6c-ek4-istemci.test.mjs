// node --test src/smc-editor-e6c-ek4-istemci.test.mjs — Editör E6c-ek-4 istemci testleri.
// (1) uzun_uyari metni E6c aralıklı çözmeyle çelişmez: sarmalayıcı yalnız '{n}. klip: {m}', asıl metin editor-disa klipUyari/metin
//     (aralik açık + MP4 → "kırp"; aralik kapalı → "kırpmak yetmez"; WebM → "MP4 / kısa sürüm"); metin değişmedi.
// (2) 180 sn üstü / süresi bilinmeyen WebM eklenirken tek, kapatılabilir, aria-live polite ön uyarı (webmOnUyari + kaynak bağlama).
// (3) Süre onarımı/okuma geçici hatayı (ağ/zaman aşımı _s 0, 5xx, 408, 429, ret/atma) kalıcı saymaz; kayıt başına en çok 2 ek deneme;
//     4xx kalıcı.
// (5) editor.css'te kullanılmayan .ed-yukleme kuralı yok. ?v: editor.js f18, editor.css f7.
// Ağ yok; sunucu sureDogrula testleri varlik.test.mjs'te.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const D = req(fileURLToPath(new URL('assets/editor-disa.js', kok)));
const ED = oku('assets/editor.js');
const CSS = oku('assets/editor.css');
const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const bekle = () => new Promise((r) => setImmediate(r));
const yerles = async () => { for (let i = 0; i < 4; i++) await bekle(); };
const C = { klipSure: (k) => k.bit - k.bas };

// ---------------- (3) geçici / kalıcı hata ayrımı ----------------
test('geciciMi: _s 0 / _s yok (Error, undefined, null), 5xx, 408, 429 → geçici; öbür 4xx ve 2xx → değil', () => {
  for (const r of [{ _s: 0 }, {}, new Error('ağ'), undefined, null, { _s: 500 }, { _s: 502 }, { _s: 503 }, { _s: 408 }, { _s: 429 }, { ok: false }]) assert.equal(E.geciciMi(r), true, JSON.stringify(r));
  for (const r of [{ _s: 400 }, { _s: 401 }, { _s: 403 }, { _s: 404 }, { _s: 409 }, { _s: 422 }, { _s: 200 }, { _s: 204 }]) assert.equal(E.geciciMi(r), false, JSON.stringify(r));
});

test('basariMi: ok:true ya da 2xx → başarı; ok:false/4xx/5xx/_s 0/null → değil', () => {
  for (const r of [{ ok: true }, { _s: 200 }, { _s: 204 }, { ok: true, _s: 200 }]) assert.equal(E.basariMi(r), true);
  for (const r of [{ ok: false, _s: 400 }, { _s: 503 }, { _s: 0 }, null, undefined, 'ok', {}]) assert.equal(E.basariMi(r), false);
  assert.equal(E.SURE_DENEME, 3, '1 ilk + 2 ek deneme');
});

function sahteV(yanitlar) {
  const giden = [];
  return { giden, V: { guncelle: (id, m) => { giden.push([id, m]); const y = yanitlar.shift(); return typeof y === 'function' ? y() : Promise.resolve(y); } } };
}

test('sureOnarKur: ağ hatası (_s 0) / 503 / ret → yeniden denenir, kayıt başına en çok 3 istek (2 ek)', async () => {
  const { giden, V } = sahteV([{ ok: false, _s: 0 }, { ok: false, error: 'x', _s: 503 }, () => Promise.reject(new Error('ağ')), { ok: true, _s: 200 }]);
  const SO = E.sureOnarKur(V);
  assert.equal(SO.onar(5, 10), true); await yerles();
  assert.equal(SO.onar(5, 10), true, '1. ek deneme (ağ hatası geçici)'); await yerles();
  assert.equal(SO.onar(5, 10), true, '2. ek deneme (503 geçici)'); await yerles();
  assert.equal(SO.onar(5, 10), false, 'hak doldu: 4. istek yok');
  assert.equal(giden.length, 3);
  assert.equal(SO.al(5), 10, 'yerel önbellek korunur');
});

test('sureOnarKur: 408 / 429 geçici; senkron atan guncelle geçici', async () => {
  const { giden, V } = sahteV([{ ok: false, _s: 408 }, { ok: false, _s: 429 }, { ok: true, _s: 200 }]);
  const SO = E.sureOnarKur(V);
  SO.onar(1, 3); await yerles();
  SO.onar(1, 3); await yerles();
  assert.equal(SO.onar(1, 3), true); await yerles();
  assert.equal(giden.length, 3);
  let n = 0;
  const at = E.sureOnarKur({ guncelle: () => { n++; throw new Error('senkron'); } });
  assert.equal(at.onar(2, 4), true);
  assert.equal(at.onar(2, 4), true, 'atma geçici: yeniden denenir');
  assert.equal(at.onar(2, 4), true);
  assert.equal(at.onar(2, 4), false, 'en çok 3');
  assert.equal(n, 3);
});

test('sureOnarKur: 2xx sonrası ve kalıcı 4xx (400/404/403) sonrası o kayıt için oturumda istek yok', async () => {
  for (const y of [{ ok: true, _s: 200 }, { ok: false, error: 'bad_input', _s: 400 }, { ok: false, error: 'not_found', _s: 404 }, { ok: false, _s: 403 }]) {
    const { giden, V } = sahteV([y, { ok: true, _s: 200 }]);
    const SO = E.sureOnarKur(V);
    assert.equal(SO.onar(9, 7), true); await yerles();
    assert.equal(SO.onar(9, 7), false, JSON.stringify(y));
    assert.equal(giden.length, 1, JSON.stringify(y));
  }
});

test('sureOnarKur: uçuştaki istek bitmeden ikinci istek gitmez; geçici hatayla bitince yeniden açılır', async () => {
  let coz;
  const { giden, V } = sahteV([() => new Promise((r) => { coz = r; }), { ok: true, _s: 200 }]);
  const SO = E.sureOnarKur(V);
  assert.equal(SO.onar(4, 6), true);
  assert.equal(SO.onar(4, 6), false, 'uçuşta');
  await yerles();
  assert.equal(SO.onar(4, 6), false, 'hâlâ uçuşta');
  coz({ ok: false, _s: 0 }); await yerles();
  assert.equal(SO.onar(4, 6), true, 'geçici hata → yeniden');
  assert.equal(giden.length, 2);
});

test('sureOnarKur: yaz (sunucuda süre var) → onar istek atmaz; boyut değişince (id yeniden kullanıldı) hak sıfırlanır', async () => {
  const { giden, V } = sahteV([{ ok: false, _s: 400 }, { ok: true, _s: 200 }]);
  const SO = E.sureOnarKur(V);
  SO.yaz(1, 5, 100);
  assert.equal(SO.onar(1, 5, 100), false);
  assert.equal(SO.onar(2, 5, 100), true); await yerles();
  assert.equal(SO.onar(2, 5, 100), false, '400 kalıcı');
  assert.equal(SO.onar(2, 8, 200), true, 'başka boyut = başka kayıt: yeni hak');
  assert.equal(giden.length, 2);
});

test('sureOnarKur: geçici hatalar unhandled rejection üretmez', async () => {
  const reddet = [];
  const isle = (e) => reddet.push(e);
  process.on('unhandledRejection', isle);
  try {
    const SO = E.sureOnarKur({ guncelle: () => Promise.reject(new Error('ağ')) });
    SO.onar(1, 2); await yerles(); SO.onar(1, 2); await yerles(); SO.onar(1, 2); await yerles();
    assert.equal(SO.onar(1, 2), false);
    assert.deepEqual(reddet, []);
  } finally { process.off('unhandledRejection', isle); }
});

// sureTamamlaKur: okuma hakkı (oturumlar arası, kayıt başına 3)
function kur(okuyucu) {
  const st = { okunan: [], onar: [], oturum: 1, onb: new Map() };
  const T = E.sureTamamlaKur({
    al: (x) => (st.onb.has(x.id) ? st.onb.get(x.id) : null),
    oku: (id) => { st.okunan.push(id); return okuyucu(id); },
    onar: (x, sn) => st.onar.push([x.id, sn]),
    etiket: () => {}, oturum: () => st.oturum, durum: () => {}, mesgul: () => {},
  });
  return { st, T };
}
const vid = (id) => ({ x: { id, tur: 'video', sure: null }, b: {} });
async function tamamla(T, liste) { let n = 0; T.tamamla(() => liste, () => n++); await yerles(); await yerles(); return n; }

test('sureTamamla: okunamayan (null / geçici ret) kayıt sonraki tamamlamada yeniden okunur; en çok 3 okuma, sonra devam okumasız', async () => {
  const { st, T } = kur(() => Promise.resolve(null));
  for (let i = 0; i < 3; i++) { assert.equal(await tamamla(T, [vid(1)]), 1); st.oturum++; }
  assert.deepEqual(st.okunan, [1, 1, 1]);
  assert.equal(T.tamamla(() => [vid(1)], () => {}), 'bitti', 'hak doldu: okumadan devam (aynı anda)');
  assert.deepEqual(st.okunan, [1, 1, 1]);
  const g = kur(() => Promise.reject({ _s: 0 }));
  await tamamla(g.T, [vid(2)]); g.st.oturum++;
  await tamamla(g.T, [vid(2)]);
  assert.deepEqual(g.st.okunan, [2, 2], 'geçici ret yeniden okunur');
});

test('sureTamamla: kalıcı ret (imza 404/401) okuma hakkını hemen bitirir', async () => {
  const { st, T } = kur(() => Promise.reject({ ok: false, error: 'not_found', _s: 404 }));
  assert.equal(await tamamla(T, [vid(3)]), 1);
  st.oturum++;
  assert.equal(T.tamamla(() => [vid(3)], () => {}), 'bitti');
  assert.deepEqual(st.okunan, [3]);
});

test('sureTamamla: süre önbellekteyse okumadan onar yeniden çağrılır (onarım geçici hatayla kaldıysa yeniden dener)', () => {
  const { st, T } = kur(() => Promise.resolve(null));
  st.onb.set(6, 12.5);
  const liste = [vid(6)];
  assert.equal(T.tamamla(() => liste, () => {}), 'bitti');
  assert.deepEqual(st.onar, [[6, 12.5]]);
  assert.equal(liste[0].x.sure, 12.5);
  assert.deepEqual(st.okunan, []);
});

test('kaynak: kutuphaneSureOku imza hatası geçiciyse null, kalıcıysa ret; ogeCiz önbellekten gelen süreyle onar çağırır', () => {
  assert.match(ciplak, /function kutuphaneSureOku\(id\)\{[\s\S]{0,400}?function\(e\)\{if\(geciciMi\(e\)\)return null;throw e\}\)/);
  assert.match(ciplak, /if\(so!=null\)\{x\.sure=so;SO\.onar\(x\.id,so,x\.boyut\)\}/);
  assert.match(ciplak, /function\(e\)\{if\(!geciciMi\(e\)\)okunan\.set\(k,SURE_DENEME\)\}/);
});

// ---------------- (2) WebM ön uyarısı ----------------
const webm = (o) => ({ tur: 'video', bicim: 'webm', bas: 0, bit: 10, ...o });

test('webmOnUyari: 180 sn üstü WebM → uyarı (Node: aralik kapalı → genel "kırpmak yetmez"); süresi bilinmeyen → bilinmiyor', () => {
  const u = E.webmOnUyari([webm({ sure: 240 })], C, D);
  assert.equal(u.kod, 'klip_uzun');
  assert.equal(u.p.s, 240);
  assert.match(D.metin('tr', u.kod, u.p), /kırpmak yetmez/);
  const b = E.webmOnUyari([webm({ sure: null })], C, D);
  assert.equal(b.p.bilinmiyor, 1);
  assert.match(D.metin('tr', b.kod, b.p), /süresi okunamadı/);
  assert.match(D.metin('en', b.kod, b.p), /could not be read/);
  // aralik açık tarayıcıda WebM metni (sec ile zorlanır): eşik editor-disa SINIR.KLIP_SN
  const a = D.klipUyari(webm({ sure: D.SINIR.KLIP_SN + 1 }), C, { aralik: true });
  assert.equal(a.p.webm, 1);
  assert.match(D.metin('tr', a.kod, a.p), /WebM video 3 dakikadan uzun/);
});

test('webmOnUyari: 180 sn ve altı WebM, MP4 (uzun olsa da), görsel, boş liste → null; ilk uyarı veren WebM döner', () => {
  assert.equal(E.webmOnUyari([webm({ sure: 180 })], C, D), null);
  assert.equal(E.webmOnUyari([{ tur: 'video', bas: 0, bit: 10, sure: 999 }], C, D), null, 'MP4 eski bildirim yolunda');
  assert.equal(E.webmOnUyari([{ tur: 'gorsel', bas: 0, bit: 5 }], C, D), null);
  assert.equal(E.webmOnUyari([], C, D), null);
  assert.equal(E.webmOnUyari(null, C, D), null);
  assert.equal(E.webmOnUyari([webm({ sure: 999 })], C, null), null, 'editor-disa yoksa sessiz');
  const u = E.webmOnUyari([webm({ sure: 60 }), { tur: 'video', bas: 0, bit: 5, sure: 900 }, webm({ sure: 300 }), webm({ sure: null })], C, D);
  assert.equal(u.p.s, 300);
});

test('kaynak: tek, kapatılabilir not + kalıcı aria-live polite canlı bölge; Kapat TR/EN; mevcut .ed6-uyari/.ed6-bol-not deseni', () => {
  assert.match(ciplak, /el\('span','sr',null,\{id:'ed6-webm-canli',role:'status','aria-live':'polite'\}\)/);
  assert.match(ciplak, /el\('p','ed6-uyari ed6-bol-not ed6-webm-not',null,\{id:'ed6-webm-not'\}\);wn\.hidden=true;/);
  assert.match(ciplak, /dugme\('btn btn-metin btn-kucuk ed6-webm-kapat',T\('uyari_kapat'\),\{'aria-describedby':'ed6-webm-m'\}\)/);
  assert.match(ciplak, /wk\.addEventListener\('click',webmGizle\)/);
  assert.equal((ciplak.match(/id:'ed6-webm-not'/g) || []).length, 1, 'tek not');
  assert.equal((ciplak.match(/uyari_kapat:'Kapat'/g) || []).length, 1);
  assert.equal((ciplak.match(/uyari_kapat:'Dismiss'/g) || []).length, 1);
  // tek not: yeni metin aynı düğümün metnini değiştirir; aynı metin yeniden duyurulmaz; kapatınca odak araç çubuğuna
  assert.match(ciplak, /function webmGoster\(m\)\{\s*var A=U\.arac;if\(!A\|\|!m\)return false;\s*A\.wm\.textContent=m;A\.wn\.hidden=false;if\(A\.wl\.textContent!==m\)A\.wl\.textContent=m;return true;/);
  assert.match(ciplak, /function webmGizle\(\)\{[^}]*A\.wn\.hidden=true;A\.wm\.textContent='';A\.wl\.textContent='';if\(odak\)aracOdak\(\);/);
});

test('kaynak: eklemeUyar WebM için nota, öbürleri için eski bildirime; WebM çizelgeden çıkınca aracCiz notu kaldırır', () => {
  assert.match(ciplak, /function eklemeUyar\(klipler,hevc\)\{\s*var D=kok\.smcEditorDisa,uz=null,w=webmOnUyari\(klipler,C,D\),wv=!!\(w&&webmGoster\(D\.metin\(DIL,w\.kod,w\.p\)\)\);/);
  assert.match(ciplak, /if\(!\(wv&&D\.webmMi\(klipler\[i\]\)\)\)uz=D\.klipUyari\(klipler\[i\],C\)/);
  assert.match(ciplak, /if\(uz\)a\.bildir\(D\.metin\(DIL,'klip_uzun',uz\.p\),'uyari'\);\s*if\(hevc\)a\.bildir\(T\('hevc_uyari'\),'uyari'\);/);
  assert.match(ciplak, /if\(!A\.wn\.hidden&&!webmOnUyari\(k,C,D\)\)webmGizle\(\);/);
  assert.match(ciplak, /k\.appendChild\(bn\);k\.appendChild\(wn\);k\.appendChild\(uy\);/);
});

// ---------------- (1) uzun_uyari metni ----------------
test('uzun_uyari yalnız sarmalayıcı; aralik açık MP4 → "kırp" (yalnız kullanılan bölüm), kısa klip uzun kaynak → uyarı yok; aralik kapalı → "kırpmak yetmez"', () => {
  assert.equal((ciplak.match(/uzun_uyari:'\{n\}\. klip: \{m\}'/g) || []).length, 1);
  assert.equal((ciplak.match(/uzun_uyari:'Clip \{n\}: \{m\}'/g) || []).length, 1);
  const mp4 = (o) => ({ tur: 'video', bas: 0, bit: 10, sure: 600, ...o });
  const kirp = D.klipUyari(mp4({ bit: 200 }), C, { aralik: true });
  assert.equal(kirp.p.kirp, 1);
  assert.match(D.metin('tr', kirp.kod, kirp.p), /klibi kırp.*yalnız kullandığın bölüm sayılır/);
  assert.match(D.metin('en', kirp.kod, kirp.p), /trim the clip.*only the part you use counts/);
  assert.equal(D.klipUyari(mp4({ bit: 60 }), C, { aralik: true }), null, 'aralıklı çözmede kısa klip uzun kaynaktan uyarı vermez');
  const tam = D.klipUyari(mp4({ bit: 60 }), C, { aralik: false });
  assert.equal(tam.p.kirp, undefined);
  assert.match(D.metin('tr', tam.kod, tam.p), /videonun tamamı okunduğu için kırpmak yetmez/);
  assert.match(D.metin('en', tam.kod, tam.p), /reads the whole video, so trimming will not help/);
});

// ---------------- (5) CSS + ?v ----------------
test('editor.css: kullanılmayan .ed-yukleme kuralı yok ve editor.js bu sınıfı üretmiyor; ?v editor.css f7 / editor.js f18 TR+EN', () => {
  assert.ok(!/\.ed-yukleme\b/.test(CSS.replace(/\/\*[\s\S]*?\*\//g, '')));
  assert.ok(!/ed-yukleme/.test(ciplak));
  assert.ok(CSS.startsWith('/* editor.css?v=f7 '));
  assert.ok(ED.startsWith('/* editor.js?v=f18 '));
  for (const p of ['editor.html', 'en/editor.html']) {
    const H = oku(p);
    assert.equal(H.split('/assets/editor.css?v=f7"').length - 1, 1, p);
    assert.equal(H.split('/assets/editor.js?v=f18" defer').length - 1, 1, p);
    assert.ok(!/editor\.css\?v=f6"|editor\.js\?v=f17"/.test(H), p);
    assert.ok(H.includes('/assets/editor-disa.js?v=f8"') && H.includes('/assets/editor-e6.css?v=f4"') && H.includes('/assets/varlik.js?v=f1"'), p + ' öbür ?v değişmedi');
  }
});
