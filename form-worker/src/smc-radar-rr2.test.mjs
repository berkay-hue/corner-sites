// node --test src/smc-radar-rr2.test.mjs — RR2 (24.12): Rakip Radarı istemcisi LinkedIn şirket sayfasının sunucuda otomatik
// okunmasını (bayrak RADAR_LI → GET yanıtında oto.li) kanal kanal söyler: kart (sosyalSatirlar), Şimdi tara sonucu (elleNot), boş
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
    "function saatYaz(ms){return ms>0?'T'+ms:''}", JS.match(/^var IG_KOK=[^;]*;/m)[0],
    kes(JS, 'function guvenli('), kes(JS, 'function igAdres('), kes(JS, 'function liAdres('), kes(JS, 'function sosyalKanallar('),
    kes(JS, 'function liEtkin('), kes(JS, 'function liOtoOk('), kes(JS, 'function elleKanallar('), kes(JS, 'function otoAl('),
    satir('  var LI_NEDEN='), kes(JS, '  function sosyalSatirlar('),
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
  const s = (r) => [...c.sosyalSatirlar(r)];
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
  assert.deepEqual(s(R({ li: LIC, durum: { li_oto: true, li_hata: 'http_500' } })), ['LinkedIn gönderileri otomatik okunamadı — gördüğün gönderiyi elle ekle.'], 'bilinmeyen kod metne sızmaz');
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

/* elleNot: sahte #not kutusu; cümle = son <p>'ye eklenen metin, düğme kutuya */
function notOrtam(o) {
  const c = ortam(o), p = { metin: '', appendChild(x) { this.metin += x.t || ''; } }, nt = { cocuk: [], appendChild(x) { this.cocuk.push(x); } };
  Object.assign(c, {
    $: (s) => (s === '#not' ? nt : null), $$: (s) => (s === '#not p' ? [p] : []), d: { createTextNode: (t) => ({ t }) },
    el: (tag, cls, txt, ozn) => ({ tag, cls, txt, ozn, addEventListener() {} }), rakipBul() {}, benzerKapat() {}, kayitAc() {}, yukle() {}, a: {}, M: {},
  });
  vm.runInContext(kes(JS, '  function elleNot('), c);
  return { c, p, nt };
}
test('RR2 elleNot: "tarandı" yalnız tam + blog; "LinkedIn okundu" yalnız bu taramada; elle kanallar bayrağa ve hataya göre', () => {
  // liBu = bu taramada LinkedIn'i hatasız okunan rakip var mı (tara() sunucu li_son'unu önceki değerle kıyaslayarak sayar)
  const bas = 1000, cumle = (o, t, tam, liBu = false) => { const { c, p, nt } = notOrtam(o); c.elleNot(t, tam, liBu); return [p.metin, nt.cocuk.length, nt.cocuk[0]?.ozn?.['aria-label']]; };
  const okunan = R({ id: 1, ad: 'A', web: 'https://a.example', li: LIC, durum: { li_oto: true, li_son: bas + 5 } });
  const ig = R({ id: 2, ad: 'B', web: 'https://b.example', ig: '@b' });
  assert.deepEqual(cumle({ li: true }, { rakipler: [okunan, ig] }, true, true),
    [' Blog ve web sitesi tarandı. LinkedIn gönderileri de okundu. Instagram gönderilerini elle ekleyebilirsin.', 1, 'Gönderi ekle: B']);
  // bayrak kapalı: RR1 anlamı (LinkedIn ve Instagram elle)
  assert.deepEqual(cumle({ li: false }, { rakipler: [R({ id: 3, ad: 'C', web: 'https://c.example', li: LIC })] }, true),
    [' Blog ve web sitesi tarandı. LinkedIn ve Instagram gönderilerini elle ekleyebilirsin.', 1, 'Gönderi ekle: C']);
  // yalnız LinkedIn'li rakip: blog cümlesi yok
  assert.deepEqual(cumle({ li: true }, { rakipler: [R({ id: 4, ad: 'D', li: LIC, durum: { li_oto: true, li_son: bas } })] }, true, true)[0],
    ' LinkedIn gönderileri okundu. Instagram gönderilerini elle ekleyebilirsin.');
  // önceki taramada okunmuş (bu taramada okunan yok: liBu false) → "okundu" denmez; okunamayan LinkedIn → elle kanallara girer
  const eski = R({ id: 5, ad: 'E', web: 'https://e.example', li: LIC, durum: { li_oto: true, li_son: bas - 1 } });
  const engel = R({ id: 6, ad: 'F', web: 'https://f.example', li: LIC, durum: { li_oto: true, li_son: bas + 1, li_hata: 'engel' } });
  assert.deepEqual(cumle({ li: true }, { rakipler: [eski, engel] }, true), [' Blog ve web sitesi tarandı. LinkedIn ve Instagram gönderilerini elle ekleyebilirsin.', 1, 'Gönderi ekle: F']);
  // biri okundu, biri okunamadı: "okundu" + "okunamayan LinkedIn" (çelişki yok)
  assert.deepEqual(cumle({ li: true }, { rakipler: [okunan, engel] }, true, true)[0],
    ' Blog ve web sitesi tarandı. LinkedIn gönderileri de okundu. Instagram ve okunamayan LinkedIn gönderilerini elle ekleyebilirsin.');
  assert.deepEqual(cumle({ en: true, li: true }, { rakipler: [okunan, engel] }, false, true)[0],
    ' LinkedIn posts were read. You can add Instagram and unread LinkedIn posts yourself.');
  // yarıda kalan tarama: çelişkisiz tek cümle
  assert.deepEqual(cumle({ li: false }, { rakipler: [ig] }, false)[0], ' LinkedIn ve Instagram gönderileri otomatik okunmuyor; gördüğünü elle ekleyebilirsin.');
  assert.deepEqual(cumle({ en: true, li: true }, { rakipler: [okunan, ig] }, true, true)[0],
    ' Blogs and websites were scanned. LinkedIn posts were read too. You can add Instagram posts yourself.');
  // inceleme #5: istemci saati kullanılmaz (li_son >= bas kıyası yok)
  assert.ok(!/li_son>=|Date\.now\(\)/.test(kes(JS, '  function elleNot(')));
});

test('RR2 Şimdi tara bildirimi (inceleme #4): LinkedIn okunamayan rakip sayılır, uyarı tonunda söylenir; li_son önceki değerle kıyaslanır', () => {
  const T = kes(JS, '  function tara(');
  assert.ok(T.includes('function bir(r){var oLi=sayi(r.durum&&r.durum.li_son,0),oSon='), 'rrux4: önceki son_tarama da tutulur (ilk tarama "bulundu")');
  assert.ok(T.includes('if(y.durum.li_oto&&y.durum.li_son>oLi){if(y.durum.li_hata)liHz++;else liOk++}'));
  assert.ok(T.includes(`if(liHz)m+=' '+L(liHz+' rakibin LinkedIn sayfası okunamadı.',"Couldn't read the LinkedIn page for "+liHz+(liHz===1?' competitor.':' competitors.'));`));
  assert.ok(T.includes("a.bildir(m,hz||liHz?'uyari':'ok');elleNot(t,!hz,liOk>0);"));
  assert.ok(!/bas=Date\.now\(\)/.test(T));
  /* rrux4 (VE-4): sonuç cümlesi sunucunun bulunan sayısıyla; m = 0 → "Yeni içerik yok."; ilk taramada "bulundu" (smc-radar-rrux4 vm ile sınar) */
  const S = kes(JS, '  function sonucMetin(');
  for (const m of ["'Tarama bitti: '+ok+' rakip tarandı, '+yn+' yeni içerik bulundu.'", "'Tarama bitti: '+ok+' rakip tarandı. Yeni içerik yok.'",
    "'Tarama bitti: '+ok+' rakip tarandı, '+yn+' içerik bulundu.'", "'Scan finished: '+ok+r+' scanned. No new content.'"]) assert.ok(S.includes(m), m);
  assert.ok(!/yeni içerik\.'/.test(T), 'eski "n yeni içerik." cümlesi kalktı');
});

test('RR2 içerik listesi: LinkedIn gönderisi kanal linkedin, metin (Devamı) + Gönderiyi aç; Benzerini oluştur LinkedIn kaynağıyla', () => {
  const c = ortam();
  Object.assign(c, { dz: (x) => (Array.isArray(x) ? x : []), YEDI: 7 * 864e5 });
  vm.runInContext(kes(JS, '  function ogeler('), c);
  const l = c.ogeler({ icerik: [{ id: 1, kanal: 'linkedin', baslik: 'x', tarih: '2026-12-20', yeni: true }, { id: 2, kanal: 'blog', baslik: 'y', tarih: '2026-12-19' }, { id: 3, baslik: 'z' }], kayitlar: [] });
  assert.deepEqual(JSON.parse(JSON.stringify(l.map((o) => [o.tip, o.kanal]))), [['icerik', 'linkedin'], ['icerik', 'blog'], ['icerik', 'blog']]);
  const S = kes(JS, '  function satirCiz(');
  assert.ok(S.includes("if(o.tip==='icerik'&&o.kanal==='blog'){var bt="), 'yalnız blog başlık bağlantısı');
  assert.ok(S.includes("var mt=str(o.tip==='kayit'?x.metin:x.baslik);"), 'LinkedIn içeriği metin gibi (pre-line, Devamı)');
  assert.ok(S.includes("if(o.tip==='kayit'){var bb=") && S.includes("if(o.tip==='kayit')ey.appendChild(el('button','btn btn-metin btn-kucuk',L('Sil','Delete')"), 'Beğen/Sil yalnız elle kayıtta');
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
  const I = kes(JS, '  function ipucuYaz(');
  assert.ok(I.includes('Blog ve LinkedIn şirket sayfası (linkedin.com/company/…) haftada bir otomatik taranır; Instagram gönderilerini sonra elle eklersin.'));
  assert.ok(I.includes('Blogs and LinkedIn company pages (linkedin.com/company/…) are scanned automatically once a week; you add Instagram posts yourself later.'));
  assert.ok(JS.includes("function formAc(t,tetik){benzerKapat(false);if(!t&&dolu()){ustGuncelle();return}ipucuYaz();"), 'form her açılışta güncel ipucu');
  assert.ok(JS.includes('durum.limits=limAl(j)||{};durum.oto=otoAl(j);durum.takipler=listeAl(j)'));
  assert.ok(JS.includes("oto:{li:true},takipler:["), 'rrux10 (VE-18): #ornek canlıyla (RADAR_LI açık) aynı');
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
