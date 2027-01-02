// SMC E1r (21.12, UX-PLAN §10.1 m4): AI Video → Editör aktarımı ("Editör’de düzenle", assets/aivideo-editore.js?v=f7; UX bölüm 12'de f2).
// - editorJson: sahne sırası (her sahne videonun kendi aralığı, ayrı klip), süre, oran (4:5 dahil), sahne yazısı etiket;
//   kısa video kırpma, 0.1 sn altı sahne birleştirme, 200 klip tavanı, geçersiz girdi null; 64 KB sınırında etiketler düşer.
// - Çıktı sunucu projeDogrula'dan (editor.js) geçer; 4:5 sunucuda da kabul (EDITOR_ORAN; form-worker yayını gerekir).
// - hataMetni: 403 plan_required → yükseltme yolu, 401/403 oturum, 404 kapalı, 413 kota, 429 limit, ağ.
// - Sayfa: ai-video.html TR/EN betik sırası (editore f1 → aivideo f39); kilitli durumda Pro rozetli bağlantı fiyat sayfasına
//   (#pl-pro); onay penceresi aktarılamayan alanları aktarmadan ÖNCE yazar; taslak değişmez; HTML dizesi yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire, registerHooks } from 'node:module';

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'cloudflare:sockets') return { url: 'data:text/javascript,export const connect=()=>{throw new Error("sockets")}', shortCircuit: true };
    if (spec === 'cloudflare:email') return { url: 'data:text/javascript,export class EmailMessage{}', shortCircuit: true };
    return next(spec, ctx);
  },
});
await import('./platform.js'); // editor.js ↔ editor-ai.js döngüsü: diğer editör testleri gibi önce platform
const { projeDogrula, EDITOR_ORAN } = await import('./editor.js');

const require = createRequire(import.meta.url);
const YOL = new URL('../../sites/app.socialmediacorner.co/assets/aivideo-editore.js', import.meta.url);
const A = require(YOL.pathname);
const SRC = readFileSync(YOL, 'utf8');
const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');

const FPS = 30;
const film = (satirlar) => ({ baslik: 'Kampanya', sahneler: satirlar.map((s) => ({ satirlar: s })) });
const kare = (...uz) => { let b = 0; return uz.map((k) => { const o = { bas: b, kare: k }; b += k; return o; }); };

test('editorJson: her sahne sırasıyla ayrı klip (videonun kendi aralığı), süre ve oran korunur, sahne yazısı etiket', () => {
  const f = film([['Merhaba', 'dünya'], ['İkinci'], ['Son']]);
  const j = A.editorJson(f, '9:16', 42, 6, kare(60, 90, 30), FPS);
  assert.deepEqual(j, { surum: 1, oran: '9:16', kip: 'kapla', kaynak: 'aivideo', klipler: [
    { kaynak: 'varlik:42', tur: 'video', bas: 0, bit: 2, sure: 6, sahne: 1, etiket: 'Merhaba dünya' },
    { kaynak: 'varlik:42', tur: 'video', bas: 2, bit: 5, sure: 6, sahne: 2, etiket: 'İkinci' },
    { kaynak: 'varlik:42', tur: 'video', bas: 5, bit: 6, sure: 6, sahne: 3, etiket: 'Son' },
  ] });
  const top = j.klipler.reduce((t, k) => t + (k.bit - k.bas), 0);
  assert.equal(top, 6, 'toplam süre = video süresi');
  for (let i = 1; i < j.klipler.length; i++) assert.equal(j.klipler[i].bas, j.klipler[i - 1].bit, 'aralıklar bitişik, boşluk yok');
  assert.deepEqual(f, film([['Merhaba', 'dünya'], ['İkinci'], ['Son']]), 'AI Video taslağı değişmez');
});

test('editorJson: dört oranın hepsi (4:5 dahil) geçer; başka oran null', () => {
  for (const o of ['9:16', '4:5', '1:1', '16:9']) assert.equal(A.editorJson(film([['a']]), o, 1, 3, kare(90), FPS).oran, o);
  assert.deepEqual(A.ORAN, EDITOR_ORAN, 'istemci oran listesi = sunucu EDITOR_ORAN');
  for (const o of ['3:4', '', null, '9:16 ']) assert.equal(A.editorJson(film([['a']]), o, 1, 3, kare(90), FPS), null, String(o));
});

test('editorJson: video kısa kaldıysa aralıklar kırpılır, son klip sona uzar; 0.1 sn altı sahne öncekine katılır', () => {
  const k = A.editorJson(film([['a'], ['b'], ['c']]), '1:1', 7, 4, kare(60, 90, 30), FPS).klipler;
  assert.deepEqual(k.map((x) => [x.bas, x.bit, x.sahne]), [[0, 2, 1], [2, 4, 2]], 'kırpılan 3. sahne 2. klibe katılır');
  const u = A.editorJson(film([['a'], ['b']]), '1:1', 7, 5, kare(60, 60), FPS).klipler;
  assert.equal(u.at(-1).bit, 5, 'video kareden uzunsa son klip sona uzar');
  const kisa = A.editorJson(film([['a'], ['b'], ['c']]), '1:1', 7, 4.1, kare(60, 2, 61), FPS).klipler;
  assert.deepEqual(kisa.map((x) => x.sahne), [1, 3], '2 karelik sahne ayrı klip olmaz');
  assert.equal(kisa[0].bit, kisa[1].bas, 'katılan sahnenin süresi kaybolmaz');
  assert.ok(kisa.every((x) => x.bit - x.bas >= 0.1));
  const ms = A.editorJson(film([['a'], ['b']]), '1:1', 7, 1, kare(10, 20), FPS).klipler;
  assert.deepEqual(ms.map((x) => x.bit), [0.333, 1], 'ms yuvarlama');
});

test('editorJson: etiket 120 karakterde kısalır, "varlik:<n>" etiket olmaz, boş yazıda etiket yok; ad 80 karakter', () => {
  const uzun = 'ş'.repeat(200);
  const k = A.editorJson(film([[uzun], ['varlik:5'], [], [' ', '\n']]), '9:16', 1, 4, kare(30, 30, 30, 30), FPS).klipler;
  assert.equal([...k[0].etiket].length, 120); assert.ok(k[0].etiket.endsWith('…'));
  assert.ok(!('etiket' in k[1]) && !('etiket' in k[2]) && !('etiket' in k[3]));
  assert.equal(A.sahneMetni({ satirlar: ['a', 5, 'b'] }), 'a b');
  assert.equal(A.sahneMetni(null), '');
  assert.equal(A.adYap('varlik:3', 'AI Video'), 'AI Video');
  assert.equal(A.adYap('   ', 'AI Video'), 'AI Video');
  assert.equal([...A.adYap('x'.repeat(100), 'AI Video')].length, 80);
  assert.equal(A.adYap('  Yaz  kampanyası ', 'AI Video'), 'Yaz kampanyası');
});

test('editorJson: geçersiz girdi null (oran, varlık id, süre, fps, kare sayısı, kare değeri, boş film, 200 klip üstü)', () => {
  const f = film([['a'], ['b']]), kk = kare(30, 30);
  assert.ok(A.editorJson(f, '9:16', 1, 2, kk, FPS));
  for (const id of [0, -1, 1.5, '1', null, 1e16]) assert.equal(A.editorJson(f, '9:16', id, 2, kk, FPS), null, 'id ' + id);
  for (const s of [0, 0.05, NaN, Infinity, '2']) assert.equal(A.editorJson(f, '9:16', 1, s, kk, FPS), null, 'süre ' + s);
  for (const p of [0, -30, NaN, '30']) assert.equal(A.editorJson(f, '9:16', 1, 2, kk, p), null, 'fps ' + p);
  assert.equal(A.editorJson(f, '9:16', 1, 2, kare(30), FPS), null, 'kare sayısı ≠ sahne sayısı');
  assert.equal(A.editorJson(f, '9:16', 1, 2, [{ bas: 0, kare: 30 }, { bas: NaN, kare: 30 }], FPS), null);
  assert.equal(A.editorJson({ sahneler: [] }, '9:16', 1, 2, [], FPS), null);
  assert.equal(A.editorJson(null, '9:16', 1, 2, [], FPS), null);
  const n = 201, cok = film(Array.from({ length: n }, () => ['x']));
  assert.equal(A.editorJson(cok, '9:16', 1, n, kare(...Array(n).fill(30)), FPS), null, '201 klip');
  const iki = film(Array.from({ length: 200 }, () => ['x']));
  assert.equal(A.editorJson(iki, '9:16', 1, 200, kare(...Array(200).fill(30)), FPS).klipler.length, 200);
});

test('editorJson çıktısı sunucu projeDogrula\'dan geçer (4:5 dahil); 200 klip + uzun çok baytlı yazı 64 KB\'ı aşmaz (etiketler düşer)', () => {
  for (const o of ['9:16', '4:5', '1:1', '16:9']) {
    const j = A.editorJson(film([['Bir', 'iki'], ['Üç'], ['varlik:9']]), o, 123, 6, kare(60, 60, 60), FPS);
    const r = projeDogrula(j);
    assert.deepEqual(r.ids, [123], 'yalnız yüklenen video sahiplik denetimine girer (etiket varlik:<n> olamaz)');
    assert.deepEqual(r.klipIds, [123]);
    assert.deepEqual(JSON.parse(r.metin), j, 'sahne/etiket bilgi alanları saklanır');
  }
  assert.throws(() => projeDogrula({ surum: 1, oran: '3:4', klipler: [] }), /bad_input/);
  const n = 200, buyuk = film(Array.from({ length: n }, (_, i) => ['ş'.repeat(150) + i]));
  const j = A.editorJson(buyuk, '9:16', 1, n, kare(...Array(n).fill(30)), FPS);
  assert.equal(j.klipler.length, 200);
  assert.ok(j.klipler.every((k) => !('etiket' in k)), 'sınırı aşacak etiketler düşer');
  projeDogrula(j);
  const orta = A.editorJson(film(Array.from({ length: 30 }, () => ['ş'.repeat(150)])), '9:16', 1, 30, kare(...Array(30).fill(30)), FPS);
  assert.ok(orta.klipler.every((k) => k.etiket), 'olağan sahne sayısında etiketler kalır');
});

test('hataMetni: plan → yükseltme yolu; oturum, kapalı, kota, limit, ağ, genel (TR + EN)', () => {
  const T = A.METIN.tr, E = A.METIN.en;
  assert.deepEqual(A.hataMetni({ _s: 403, error: 'plan_required' }, 'tr'), { metin: T.plan, plan: true });
  assert.deepEqual(A.hataMetni({ _s: 403, error: 'plan_required' }, 'en'), { metin: E.plan, plan: true });
  assert.deepEqual(A.hataMetni({ _s: 401, error: 'unauthorized' }, 'tr'), { metin: T.oturum });
  assert.deepEqual(A.hataMetni({ _s: 403, error: 'forbidden' }, 'tr'), { metin: T.oturum });
  assert.deepEqual(A.hataMetni({ _s: 404 }, 'tr'), { metin: T.kapali });
  assert.deepEqual(A.hataMetni({ _s: 503 }, 'en'), { metin: E.kapali });
  assert.deepEqual(A.hataMetni({ _s: 413, error: 'boyut' }, 'tr'), { metin: T.kota413 });
  assert.ok(A.hataMetni({ _s: 429, error: 'limit', max: 50 }, 'tr').metin.includes('(50)'));
  assert.ok(A.hataMetni({ _s: 429, error: 'limit' }, 'en').metin.includes('(50)'));
  assert.deepEqual(A.hataMetni({ _s: 0, error: 'network' }, 'tr'), { metin: T.ag });
  assert.deepEqual(A.hataMetni(null, 'en'), { metin: E.ag });
  assert.deepEqual(A.hataMetni({ _s: 500 }, 'tr'), { metin: T.genel });
  for (const d of ['tr', 'en']) for (const v of Object.values(A.METIN[d])) for (const s of [].concat(v)) assert.ok(!/[<>]/.test(s), 'metinde HTML yok');
  assert.deepEqual(Object.keys(A.METIN.tr).sort(), Object.keys(A.METIN.en).sort(), 'TR/EN aynı anahtarlar');
});

test('onay metni: aktarılan (sıra, süre, oran, medya) ve aktarılamayan alanlar (yazı videoya işli, animasyon/stil, ses) önceden yazılır', () => {
  for (const d of ['tr', 'en']) {
    const M = A.METIN[d];
    assert.equal(M.gelenL.length, 4); assert.equal(M.gitmezL.length, 3);
    assert.ok(M.gelenL[0].includes('{n}') && M.gelenL[1].includes('{s}') && M.gelenL[2].includes('{o}'));
    assert.ok(/projen değişmez|project does not change/.test(M.giris), 'AI Video projesi değişmez yazılır (AX16 A 11.3: proje terimi)');
  }
  assert.ok(/videoya işlenir/.test(A.METIN.tr.gitmezL[0]) && /burned into the video/.test(A.METIN.en.gitmezL[0]));
  const ac = SRC.indexOf('function onayAc('), tik = SRC.indexOf("b.addEventListener('click'");
  assert.ok(ac > 0 && tik > ac && /onayAc\(\)\.then\(function\(ok\)\{\s*if\(!ok/.test(SRC.slice(tik)), 'aktarım yalnız onaydan sonra');
  assert.ok(SRC.includes("dlg=el('dialog','ck-modal av-ed-dlg')") && SRC.includes('ck.modal.ac(dlg,b)'), 'kit ck-modal');
  assert.ok(SRC.includes("ip.setAttribute('autofocus','')"), 'odak Vazgeç\'te');
});

test('kilit: Pro rozetli bağlantı fiyat sayfasına (#pl-pro), plan hatasında "Planları gör"; açık/kilit/yok durumları hak-cip smc-editor ile', () => {
  assert.ok(SRC.includes("FIY=EN?'/en/pricing#pl-pro':'/fiyatlar#pl-pro'"));
  assert.ok(SRC.includes("kl.href=FIY") && SRC.includes("rz.setAttribute('data-pro-rozet','')") && SRC.includes("el('span','ck-rozet ck-rozet--bilgi','Pro')"));
  assert.ok(SRC.includes("kl.setAttribute('aria-describedby',notId)"), 'kilit notu ekran okuyucuya bağlı');
  // İnceleme: not bağlantının İÇİNDE olursa hem ada hem açıklamaya girer (iki kez okunur). Not bağlantının dışında, gizli
  // (aria-describedby gizli öğeyi de okur), yalnız açıklama olarak duyulur.
  assert.ok(SRC.includes("kn.id=notId;kn.hidden=true;") && SRC.includes("sar.appendChild(kl);sar.appendChild(kn);"), 'not bağlantının dışında');
  assert.equal(SRC.includes('kl.appendChild(kn)'), false, 'not bağlantının adına girmez');
  assert.ok(SRC.includes('if(plan){var a=el(\'a\',\'btn btn-cizgi btn-kucuk av-ed-plan\',M.planB);a.href=FIY'));
  assert.ok(SRC.includes("b.hidden=s!=='acik';kl.hidden=s!=='kilit';sar.hidden=s==='yok'"));
  assert.ok(SRC.includes("d.addEventListener('smc:editor',goster)"));
  assert.ok(SRC.includes("v==='1'?'acik':v==='k'?'kilit':'yok'"), 'yedek sessionStorage smc-editor 1|k');
  assert.ok(SRC.includes("ED=EN?'/en/editor':'/editor'") && SRC.includes("kok.location.assign(ED+'?proje='+pid)"), 'yeni proje Editör\'de açılır');
  assert.ok(SRC.includes("fetch(API+'/app/editor',o)") && SRC.includes("method:'POST'"), 'yeni proje (POST), var olan projeye yazılmaz');
  assert.equal(/\bPUT\b|\/app\/aivideo/.test(SRC), false, 'AI Video taslağına yazma yok');
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML|document\.write|\.style\.|\beval\(|confirm\(|alert\(/.test(SRC), 'HTML dizesi, satır içi stil, confirm/alert yok');
  assert.ok(SRC.includes("h.Authorization='Bearer '+t") && !/console\./.test(SRC), 'jeton yalnız başlıkta');
});

test('sayfa: ai-video.html TR/EN editore f1 aivideo.js f39\'den önce; aivideo.js EDA bağlı; aivideo.css av-ed stilleri; editor.html 4:5', () => {
  for (const ad of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(ad);
    assert.equal(H.split('<script src="/assets/aivideo-editore.js?v=f7" defer></script>').length - 1, 1, ad);
    assert.ok(H.indexOf('aivideo-editore.js?v=f7') < H.indexOf('/assets/aivideo.js?v=f105'), ad + ': sıra');
  }
  const AV = oku('assets/aivideo.js');
  assert.ok(AV.includes('var EDA=w.SmcAvEditore&&w.SmcAvEditore.kur?w.SmcAvEditore.kur({EN:EN,yer:edY,film:'));
  assert.ok(AV.includes('if(EDA)EDA.sonuc(r,anl)') && AV.includes('if(EDA)EDA.vazgec()') && AV.includes('if(EDA)EDA.birak()'));
  const CSS = oku('assets/aivideo.css');
  for (const k of ['.av-ed{', '.av-ed-kilit{', '.av-ed-durum{', '.av-ed-liste{']) assert.ok(CSS.includes(k), k);
  assert.ok(SRC.startsWith('/* aivideo-editore.js?v=f7'));
  const CZ = oku('assets/editor-cizelge.js');
  assert.ok(CZ.includes("ORAN:['9:16','4:5','1:1','16:9']") && CZ.includes("oran==='4:5'?{w:n,h:cift(n*5/4)}"), 'Editör 4:5 projeyi açar ve önizler');
  assert.ok(oku('editor.html').includes('9:16, 4:5, 1:1 ya da 16:9') && oku('en/editor.html').includes('4:5'));
});

// İnceleme (21.12): editor-cizelge.js her dilimde değişiyor. ?v=f7 adı bu (E1r 4:5 + E6a + E6b iz geometrisi + E3-ek çift sayı boyut)
// içeriğe aittir; kenar ?v'yi immutable önbelleğe alır, aynı adla farklı içerik yayınlanırsa eski dosya sunulur. İçerik değiştiyse ?v'yi f8'e çıkar,
// editor.html + en/editor.html + studyo-deneme-kilit.test.mjs pinlerini güncelle ve bu testi yeni sürüme göre düzenle.
test('editor-cizelge.js?v=f7 içeriği sabit (E1r 4:5 + E6a + E6b + E3-ek çift boyut) (aynı ?v ile farklı içerik yayınlanmaz)', () => {
  const CZ = oku('assets/editor-cizelge.js');
  assert.ok(CZ.startsWith('/* editor-cizelge.js?v=f7'), 'editor-cizelge.js başlığı f7');
  const h = createHash('sha256').update(readFileSync(new URL('../../sites/app.socialmediacorner.co/assets/editor-cizelge.js', import.meta.url))).digest('hex');
  assert.equal(h, '1b2ec8376c2680e15dc8e1ebfe118a589cc4cb5c95cdaa48fa2576dab67ac33a',
    'editor-cizelge.js değişti ama ?v hâlâ f7: f8\'e çıkar (editor.html, en/editor.html, pin testleri)');
});
