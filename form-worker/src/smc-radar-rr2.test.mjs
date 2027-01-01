// node --test src/smc-radar-rr2.test.mjs — RR2 (24.12): Rakip Radarı istemcisi LinkedIn şirket sayfasının sunucuda otomatik
// okunmasını (bayrak RADAR_LI → GET yanıtında oto.li) kanal kanal söyler: kart (sosyalSatirlar), Şimdi tara sonucu (rrux5: kart içi, elleSatir), boş
// durum ve takip formu ipucu. Okunan LinkedIn gönderisi içerik listesine kanal 'linkedin' ile düşer, Benzerini oluştur çalışır.
// Okunamazsa / bayrak kapalıysa RR1 elle ekleme yolu (Gönderi ekle) önerilir. vm: gerçek kaynak gövdeleri sahte DOM ile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const JS = oku('assets/rakip-radar.js');
const CSS = oku('assets/rakip-radar.css');
const ORN = oku('assets/rakip-radar-ornek.js'); /* rrux13: #ornek verisi ayrı küçük modülde */

/* `bas` ile başlayan function … { … } gövdesi (dize ve düzenli ifade içindeki parantezler sayılmaz) */
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '/' && src[j - 1] === '=') { q = '/'; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const satir = (bas) => { const i = JS.indexOf(bas); assert.ok(i >= 0, bas); return JS.slice(i, JS.indexOf(';\n', i) + 1); };

/* EN: true → İngilizce metinler. durum.oto.li = sunucu bayrağı */
function ortam({ en = false, li = false } = {}) {
  const c = { URL, String, Date, isFinite, Array, JSON, EN: en, durum: { oto: { li } } };
  vm.createContext(c);
  vm.runInContext([
    'function L(tr,en){return EN?en:tr}', "function str(x){return x==null?'':String(x)}",
    "function sayi(x,y){return typeof x==='number'&&isFinite(x)?x:y}", 'function kes(s,n){s=str(s);return s.length>n?s.slice(0,n):s}',
    "function tarihYaz(ms){return ms>0?'T'+ms:''}", JS.match(/^var IG_KOK=[^;]*;/m)[0],
    kes(JS, 'function guvenli('), kes(JS, 'function igAdres('), kes(JS, 'function liAdres('), kes(JS, 'function sosyalKanallar('),
    kes(JS, 'function liEtkin('), kes(JS, 'function liOtoOk('), kes(JS, 'function elleKanallar('), kes(JS, 'function otoAl('),
    satir('  var LI_NEDEN='), kes(JS, '  function liNeden('), kes(JS, '  function sosyalSatirlar('),
  ].join('\n'), c);
  return c;
}
const LIC = 'https://www.linkedin.com/company/rakip-as/';
const R = (x = {}) => ({ id: 1, ad: 'Rakip', web: '', feed: '', ig: '', li: '', otomatik: true, ...x, durum: { li_oto: false, li_son: 0, li_hata: '', li_bul: '', sonraki: 0, ...(x.durum || {}) } });

test('RR2 otoAl: yalnız oto.li === true açık sayılır (eski sunucu / bozuk yanıt kapalı)', () => {
  const c = ortam();
  for (const [j, v] of [[{ oto: { li: true } }, true], [{ oto: { li: 'true' } }, false], [{ oto: null }, false], [{}, false], [null, false]]) assert.equal(c.otoAl(j).li, v, JSON.stringify(j));
});

test('RR2 liEtkin / liOtoOk / elleKanallar: sitede bulunan adres sayılır; Instagram hep elle; LinkedIn yalnız okunamıyorsa elle', () => {
  const c = ortam({ li: true });
  const k = (r) => [...c.elleKanallar(r)];
  assert.equal(c.liEtkin(R({ durum: { li_bul: LIC } })), LIC);
  assert.equal(c.liEtkin(R({ li: 'linkedin.com/company/a', durum: { li_bul: LIC } })), 'https://linkedin.com/company/a');
  assert.equal(c.liEtkin(R({ durum: { li_bul: 'javascript:alert(1)' } })), '');
  assert.deepEqual([...c.sosyalKanallar(R({ durum: { li_bul: LIC } }))], ['linkedin']);
  assert.deepEqual(k(R({ ig: '@a', li: LIC, durum: { li_oto: true, li_son: 5 } })), ['instagram']);
  assert.deepEqual(k(R({ li: LIC, durum: { li_oto: true, li_hata: 'engel' } })), ['linkedin']);
  assert.deepEqual(k(R({ li: LIC, durum: { li_oto: false } })), ['linkedin']);
  assert.deepEqual(k(R({ web: 'https://a.example' })), []);
  assert.equal(c.liOtoOk(R({ li: LIC, durum: { li_oto: true } })), true);
  assert.equal(c.liOtoOk(null), false);
});

test('RR2 sosyalSatirlar: kanal başına dürüst satır (okunuyor / okunamadı + neden / yalnız şirket sayfası / bayrak kapalı / Instagram)', () => {
  let c = ortam({ li: true });
  /* rrux6: satır dize ya da parça dizisi ({z: tarih} → <time>); burada düz metne çevrilir (tarih "T<ms>") */
  const s = (r, ilk) => [...c.sosyalSatirlar(r, ilk)].map((p) => (Array.isArray(p) ? p.map((x) => (x && typeof x === 'object' ? c.tarihYaz(x.z) : x)).join('') : p));
  assert.deepEqual(s(R({ li: LIC, ig: '@a', durum: { li_oto: true, li_son: 42 } })),
    ['LinkedIn: son tarama T42.', 'Instagram gönderileri otomatik okunamıyor — gördüğün gönderiyi ekle.']);
  assert.deepEqual(s(R({ web: 'https://a.example', durum: { li_oto: true, li_son: 42, li_bul: LIC } })), ['LinkedIn: son tarama T42 (sayfa rakibin sitesinden bulundu).']);
  const IL = 4e12; // gelecekte
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, sonraki: IL } })), [`LinkedIn: ilk tarama T${IL} civarında.`]);
  // inceleme #3: gecikmiş iş (sonraki geçmişte) → geçmiş saat yazılmaz
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, sonraki: 77 } })), ['LinkedIn: ilk tarama bir saat içinde.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true } })), ['LinkedIn: ilk tarama bir saat içinde.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_son: 9, li_hata: 'engel' } })), ['LinkedIn gönderileri otomatik okunamadı (LinkedIn erişimi kısıtladı) — gördüğün gönderiyi elle ekle.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_hata: 'bos' } })), ['LinkedIn gönderileri otomatik okunamadı (sayfada herkese açık gönderi yok) — gördüğün gönderiyi elle ekle.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_hata: 'yonlendirme' } })), ['LinkedIn gönderileri otomatik okunamadı (LinkedIn sayfayı başka bir adrese yönlendirdi) — gördüğün gönderiyi elle ekle.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_hata: 'istek' } })), ['LinkedIn gönderileri otomatik okunamadı (tarama sınırı doldu, bir sonraki turda yeniden denenir) — gördüğün gönderiyi elle ekle.']);
  // rrux6 (B17): http_NNN ve url de neden yazar; tanınmayan kod metne sızmaz
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_hata: 'http_500' } })), ['LinkedIn gönderileri otomatik okunamadı (LinkedIn 500 hatası döndü) — gördüğün gönderiyi elle ekle.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_hata: 'xyz' } })), ['LinkedIn gönderileri otomatik okunamadı — gördüğün gönderiyi elle ekle.'], 'bilinmeyen kod metne sızmaz');
  assert.deepEqual(s(R({ li: 'https://www.linkedin.com/in/ayse/' })), ['LinkedIn: yalnız şirket sayfaları (linkedin.com/company/…) otomatik okunur — bu hesabın gönderilerini elle ekle.']);
  assert.deepEqual(s(R({ web: 'https://a.example' })), []);
  c = ortam({ li: false });
  assert.deepEqual(s(R({ li: LIC, ig: '@a' })), ['LinkedIn gönderileri otomatik taranmaz — gördüğün gönderiyi ekle.', 'Instagram gönderileri otomatik okunamıyor — gördüğün gönderiyi ekle.']);
  c = ortam({ en: true, li: true });
  assert.deepEqual(s(R({ li: LIC, ig: '@a', durum: { li_oto: true, li_son: 42, li_bul: '' } })), ['LinkedIn: last scan T42.', 'Instagram posts can’t be read automatically — add the ones you see.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, sonraki: IL } })), [`First LinkedIn scan around T${IL}.`]);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true } })), ['First LinkedIn scan within an hour.']);
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_hata: 'authwall' } })), ['LinkedIn posts couldn’t be read automatically (LinkedIn asked for a sign-in) — add the ones you see.']);
  const SS = kes(JS, '  function sosyalSatirlar(') + satir('  var LI_NEDEN=');
  assert.ok(!/\\'/.test(SS) && !/"[^"\n]*'[^"\n]*"/.test(SS), 'düz kesme işareti yok');
});

/* rrux5: elleNot (#not'a dört cümle) yerine elleSatir — kart içi sonucun ikinci satırı. Kanal açıklaması tekrarlanmaz ("Blog ve web sitesi
   tarandı", "LinkedIn okundu" yok: kartta var); LinkedIn yalnız bu taramada okunmadıysa anılır (liH ya da li_oto kapalı) */
function satirOrtam(o) { const c = ortam(o); vm.runInContext(kes(JS, '  function elleSatir('), c); return c; }
test('RR2 + rrux5 elleSatir: Instagram hep elle; LinkedIn yalnız bu taramada okunmadıysa; biri okunduysa "okunamayan LinkedIn"; hedef rakip', () => {
  const sat = (o, rakipler, liH = {}, liOk = false) => { const x = satirOrtam(o).elleSatir({ rakipler }, liH, liOk); return x && [x.m, x.rid, x.ad]; };
  const okunan = R({ id: 1, ad: 'A', web: 'https://a.example', li: LIC, durum: { li_oto: true, li_son: 5 } });
  const ig = R({ id: 2, ad: 'B', web: 'https://b.example', ig: '@b' });
  const engel = R({ id: 6, ad: 'F', web: 'https://f.example', li: LIC, durum: { li_oto: true, li_son: 7, li_hata: 'engel' } });
  const kapali = R({ id: 3, ad: 'C', web: 'https://c.example', li: LIC });
  const blog = R({ id: 7, ad: 'G', web: 'https://g.example' });
  // okunan LinkedIn + Instagram: yalnız Instagram (okundu cümlesi yok)
  assert.deepEqual(sat({ li: true }, [okunan, ig], {}, true), ['Instagram gönderilerini elle ekleyebilirsin.', 2, 'B']);
  assert.deepEqual(sat({ en: true, li: true }, [okunan, ig], {}, true), ['You can add Instagram posts yourself.', 2, 'B']);
  // yalnız blog / okunan LinkedIn: satır yok
  assert.equal(sat({ li: true }, [blog, okunan], {}, true), null);
  // önceki taramadan kalan LinkedIn hatası (bu taramada liH yok) anılmaz
  assert.equal(sat({ li: true }, [blog, engel], {}, false), null);
  // bu taramada okunamayan LinkedIn (liH) → LinkedIn; hedef o rakip
  assert.deepEqual(sat({ li: true }, [blog, engel], { 6: 1 }), ['LinkedIn gönderilerini elle ekleyebilirsin.', 6, 'F']);
  // otomatik okuma kapalı (li_oto false): LinkedIn bu taramada okunmadı → RR1 anlamı
  assert.deepEqual(sat({ li: false }, [kapali, ig]), ['LinkedIn ve Instagram gönderilerini elle ekleyebilirsin.', 3, 'C']);
  // biri okundu, biri okunamadı: "okunamayan LinkedIn" (çelişki yok)
  assert.deepEqual(sat({ li: true }, [okunan, engel, ig], { 6: 1 }, true)[0], 'Instagram ve okunamayan LinkedIn gönderilerini elle ekleyebilirsin.');
  assert.deepEqual(sat({ en: true, li: true }, [okunan, engel, ig], { 6: 1 }, true)[0], 'You can add Instagram and unread LinkedIn posts yourself.');
  assert.deepEqual(sat({ en: true, li: true }, [engel, ig], { 6: 1 }, false)[0], 'You can add LinkedIn and Instagram posts yourself.');
  // inceleme #5: istemci saati kullanılmaz
  assert.ok(!/li_son>=|Date\.now\(\)/.test(kes(JS, '  function elleSatir(')));
  assert.ok(!/Blog ve web sitesi tarandı|LinkedIn gönderileri de okundu|otomatik okunmuyor; gördüğünü/.test(JS), 'eski #not cümleleri kalktı');
});

test('RR2 Şimdi tara sonucu (inceleme #4, rrux5): LinkedIn okunamayan rakip sayılır, uyarı tonunda ve rakibe giden bağlantıyla söylenir; li_son önceki değerle kıyaslanır', () => {
  const T = kes(JS, '  function tara(');
  assert.ok(T.includes('function bir(r){var oLi=sayi(r.durum&&r.durum.li_son,0),oSon='), 'rrux4: önceki son_tarama da tutulur (ilk tarama "bulundu")');
  assert.ok(T.includes('if(y.durum.li_oto&&y.durum.li_son>oLi){if(y.durum.li_hata){liHz++;liH[str(y.id)]=1}else liOk++}'));
  assert.ok(T.includes("liHz&&{m:L(liHz+' rakibin LinkedIn sayfası okunamadı.','Couldn’t read the LinkedIn page for '+liHz+(liHz===1?' competitor.':' competitors.')),rid:lm()}"));
  assert.ok(T.includes("hz&&{m:L(hz+' rakibin kaynağı okunamadı.','Couldn’t read the source for '+hz+(hz===1?' competitor.':' competitors.')),rid:hzId}"));
  assert.ok(T.includes("else v={tur:hz||liHz?'uyari':'ok',m:sonucMetin(ok,yeniN,ilk)"));
  assert.ok(!/bas=Date\.now\(\)/.test(T));
  /* rrux4 (VE-4) + rrux5: m = 0 → "Bu taramada yeni içerik yok." (kartın 7 günlük "Yeni: n" rozetiyle çelişmez); ilk taramada "bulundu" */
  const S = kes(JS, '  function sonucMetin(');
  for (const m of ["'Tarama bitti: '+ok+' rakip tarandı, '+yn+' yeni içerik bulundu.'", "'Tarama bitti: '+ok+' rakip tarandı. Bu taramada yeni içerik yok.'",
    "'Tarama bitti: '+ok+' rakip tarandı, '+yn+' içerik bulundu.'", "'Scan finished: '+ok+r+' scanned. No new content in this scan.'"]) assert.ok(S.includes(m), m);
  assert.ok(!/yeni içerik\.'/.test(T), 'eski "n yeni içerik." cümlesi kalktı');
});

test('RR2 içerik listesi: LinkedIn gönderisi kanal linkedin, metin (Devamı) + Gönderiyi aç; Benzerini oluştur LinkedIn kaynağıyla', () => {
  const c = ortam();
  Object.assign(c, { dz: (x) => (Array.isArray(x) ? x : []), YEDI: 7 * 864e5 });
  vm.runInContext(kes(JS, '  function ogeler('), c);
  const l = c.ogeler({ icerik: [{ id: 1, kanal: 'linkedin', baslik: 'x', tarih: '2026-12-20', yeni: true }, { id: 2, kanal: 'blog', baslik: 'y', tarih: '2026-12-19' }, { id: 3, baslik: 'z' }], kayitlar: [] });
  assert.deepEqual(JSON.parse(JSON.stringify(l.map((o) => [o.tip, o.kanal]))), [['icerik', 'linkedin'], ['icerik', 'blog'], ['icerik', 'blog']]);
  const S = kes(JS, '  function satirCiz(');
  /* rrux13 (UX-2): başlık ya da metin özeti satırın kendisi (dış bağlantı); blog başlığı tam, LinkedIn/Instagram metni 2 satırda kesilir (Devamı) */
  assert.ok(S.includes("var blog=o.tip==='icerik'&&o.kanal==='blog',mt=blog?kes(x.baslik,220)||siteKisa(x.link):str(o.tip==='kayit'?x.metin:x.baslik)||L('Gönderiyi aç','Open post')"), 'blog başlığı; LinkedIn içeriği metin gibi (Devamı)');
  /* tas2-radar: öne çıkan büyük kartta 320, listede 100 karakter */
  assert.ok(S.includes("sn=buyuk?320:100,uz=!blog&&mt.length>sn"), 'yalnız LinkedIn/Instagram metni kesilir');
  assert.ok(S.includes("o.tip==='kayit'&&digerCiz(id,kid,ad,x)") && kes(JS, '  function digerCiz(').includes("L('Sil','Delete')"), 'Beğen/Sil yalnız elle kayıtta (Diğer menüsü)');
  assert.ok(kes(JS, '  function satirAd(').includes("if(o.tip==='icerik'&&o.kanal==='blog')return"), 'LinkedIn satır adı: rakip · LinkedIn · tarih');
  const B = kes(JS, '  function benzerGit(');
  /* rrux10 (VE-12): başlık metnin ilk cümlesi, metin kalanı (konuda tekrar yok); metin yoksa "Rakip · LinkedIn" */
  assert.ok(B.includes("kaynak=c.kanal==='linkedin'?{firma:kes(r.ad,80),kanal:'linkedin',baslik:kes(cl[0]||str(r.ad)+' · '+KANAL_AD.linkedin,220),link:kes(c.link,500),metin:kes(cl[1],2000)}"));
  // blog kaynak satırı yalnız site/RSS'li rakipte (yalnız LinkedIn'li rakipte "İlk tarama bir saat içinde" yanılgısı yok)
  assert.ok(kes(JS, '  function rakipCiz(').includes("if(r.otomatik&&(r.web||r.feed)){var k=el('p','rr-kaynak');"));
});

test('RR2 boş durum ve form ipucu: bayrağa göre iki metin; durum.oto yanıttan (otoAl) ve #ornek (rrux10: açık)', () => {
  const B = kes(JS, '  function bosCiz(');
  assert.ok(B.includes("durum.oto.li\n      ?L('Kendi firman ya da müşterin için rakipleri ekle. Blog, web sitesi ve LinkedIn şirket sayfası haftada bir otomatik taranır; Instagram gönderileri taranmaz, gördüğün gönderiyi sen eklersin.'"));
  assert.ok(B.includes("k.appendChild(el('p','ck-durum__metin',durum.oto.li\n      ?L("), 'rrux8: iki sürüm de ck-durum__metin içinde (boş kart kit kalıbı)');
  const I = kes(JS, '  function ipucuYaz(');
  assert.ok(I.includes('Blog ve LinkedIn şirket sayfası (linkedin.com/company/…) haftada bir otomatik taranır; Instagram gönderilerini sonra elle eklersin.'));
  assert.ok(I.includes('Blogs and LinkedIn company pages (linkedin.com/company/…) are scanned automatically once a week; you add Instagram posts yourself later.'));
  assert.ok(JS.includes(/* tas2-radar: üçüncü değer = form boş durumda kendiliğinden açık (odak çalmaz) */ "function formAc(t,tetik,sessiz){benzerKapat(false);if(!t&&dolu()){ustGuncelle();return}ipucuYaz();"), 'form her açılışta güncel ipucu');
  assert.ok(JS.includes('durum.limits=limAl(j)||{};durum.oto=otoAl(j);durum.takipler=listeAl(j)'));
  assert.ok(ORN.includes("oto:{li:true},takipler:["), 'rrux10 (VE-18): #ornek canlıyla (RADAR_LI açık) aynı (rrux13: veri rakip-radar-ornek.js içinde)');
  assert.match(CSS, /\.rr-sosyal__metin>p\{margin:0\}/);
  assert.match(CSS, /\.rr-sosyal__metin>p\+p\{margin-top:var\(--s1\)\}/);
});

test('RR2 sayfa girişi: TR/EN metin her iki durumda doğru (otomatik/elle iddiası yok), meta ile aynı, düz kesme işareti yok', () => {
  for (const [p, m] of [['rakip-radari.html', 'Rakiplerinin blog yazılarını ve sosyal medya gönderilerini tek yerde izle; beğendiğinden benzerini oluştur.'],
    ['en/competitor-radar.html', 'Follow your competitors’ blog posts and social posts in one place, and create something similar from the ones you like.']]) {
    const H = oku(p);
    assert.ok(H.includes(`<meta name="description" content="${m}">`) && H.includes(`<p class="giris-p">${m}</p>`), p);
    assert.ok(!/elle eklersin|posts yourself/.test(H.slice(0, H.indexOf('<dialog'))), 'eski "elle eklersin" girişi kalmadı');
  }
});
