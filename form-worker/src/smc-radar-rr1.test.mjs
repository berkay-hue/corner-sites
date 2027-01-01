// node --test src/smc-radar-rr1.test.mjs — RR1 (24.12, Berkay onaylı): Rakip Radarı LinkedIn/Instagram gönderilerini KAZIMAZ;
// kullanıcı bunu üç yerde görür: (1) sosyal bağlantılı rakip kartında açıklama + görünür "Gönderi ekle", (2) "Şimdi tara" sonucunda
// cümle + diyaloğu açan düğme, (4) boş durumda tek cümle. (3) Gönderi ekle diyaloğunda varsayılan kanal kartın ilk sosyal kanalı;
// yapıştırılan adresin alan adından kanal seçilir (yalnız istemci ön doldurması; sunucuya giden alanlar ve doğrulama aynı).
// vm: saf yardımcılar (sosyalKanallar, linkKanalBul) ve diyalog kanal seçimi (kanalSec, linkKanal) sahte DOM ile.
// RR2 (24.12): LinkedIn şirket sayfası sunucu bayrağı açıkken otomatik okunur; kart metinleri kanal başına sosyalSatirlar'a taşındı,
// RR1 elle ekleme yolu (Gönderi ekle, diyalog, sonuç düğmesi) aynen kalır. RR2'ye özgü sınamalar: smc-radar-rr2.test.mjs.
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
    if (c === '/' && src[j - 1] === '=' ) { q = '/'; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}

function yardimci() {
  const c = { URL, String };
  vm.createContext(c);
  const kokSatir = JS.match(/^var IG_KOK=[^;]*;/m);
  assert.ok(kokSatir, 'IG_KOK satırı');
  vm.runInContext(['function str(x){return x==null?\'\':String(x)}', kokSatir[0],
    kes(JS, 'function guvenli('), kes(JS, 'function igAdres('), kes(JS, 'function liAdres('),
    kes(JS, 'function sosyalKanallar('), kes(JS, 'function liEtkin('), kes(JS, 'function linkKanalBul(')].join('\n'), c);
  return c;
}

test('linkKanalBul: alan adından kanal (şemasız, alt alan adlı), benzer adlı alanlar eşleşmez', () => {
  const c = yardimci();
  const B = {
    'https://www.instagram.com/p/ABC123/': 'instagram', 'instagram.com/reel/XYZ/': 'instagram', ' http://m.instagram.com/p/1 ': 'instagram',
    'https://www.linkedin.com/posts/ornek_b2b-activity-1': 'linkedin', 'www.linkedin.com/feed/update/urn:li:activity:1/': 'linkedin',
    'tr.linkedin.com/pulse/yazi': 'linkedin', 'HTTPS://WWW.LINKEDIN.COM/posts/x': 'linkedin', 'linkedin.com': 'linkedin',
    'https://evilinstagram.com/p/1': '', 'https://instagram.com.ornek.example/p/1': '', 'https://ornek.example/linkedin.com/posts/1': '',
    'notlinkedin.com/posts/1': '', '': '', 'Instagram gönderisi': '', 'javascript:alert(1)//instagram.com/': '',
  };
  for (const [v, k] of Object.entries(B)) assert.equal(c.linkKanalBul(v), k, JSON.stringify(v));
  assert.equal(c.linkKanalBul(null), '');
});

test('sosyalKanallar: kart sırası Instagram, LinkedIn; yalnız geçerli bağlantılar', () => {
  const c = yardimci();
  const k = (r) => [...c.sosyalKanallar(r)];
  assert.deepEqual(k({ ig: '@ornekajans', li: 'https://www.linkedin.com/company/ornek' }), ['instagram', 'linkedin']);
  assert.deepEqual(k({ ig: '', li: 'linkedin.com/company/atlas-medya' }), ['linkedin']);
  assert.deepEqual(k({ ig: 'instagram.com/ornek', li: '' }), ['instagram']);
  assert.deepEqual(k({ web: 'https://ornek.example', ig: '', li: '' }), []);
  assert.deepEqual(k({ ig: 'javascript:alert(1)', li: 'https://ornek.example/linkedin' }), []);
  assert.deepEqual(k(null), []);
});

/* Diyalog: sahte iki radyo + bağlantı kutusu; kanalSec / linkKanal gerçek kaynak gövdeleriyle */
test('diyalog: varsayılan kanal kartın ilk sosyal kanalı; yapıştırınca alan adından kanal, tanınmayan adreste seçim kalır', () => {
  const c = yardimci();
  const dom = { '#rr-k-kanal-ig': { checked: true }, '#rr-k-kanal-li': { checked: false }, link: '' };
  c.$ = (s) => dom[s] || null;
  c.deger = () => dom.link.trim();
  vm.runInContext([kes(JS, 'function kanalSec('), kes(JS, 'function linkKanal(){')].join('\n'), c);
  const sec = () => (dom['#rr-k-kanal-li'].checked ? 'linkedin' : 'instagram') + (dom['#rr-k-kanal-ig'].checked === dom['#rr-k-kanal-li'].checked ? '!' : '');
  // kayitAc ile aynı ifade: sosyalKanallar(r)[0] || 'instagram'
  const ac = (r) => c.kanalSec(c.sosyalKanallar(r)[0] || 'instagram');
  ac({ ig: '', li: 'linkedin.com/company/a' }); assert.equal(sec(), 'linkedin');
  ac({ ig: '@a', li: 'linkedin.com/company/a' }); assert.equal(sec(), 'instagram');
  ac({ web: 'https://a.example' }); assert.equal(sec(), 'instagram');
  dom.link = 'www.linkedin.com/posts/a_b-activity-1'; c.linkKanal(); assert.equal(sec(), 'linkedin');
  dom.link = 'https://www.instagram.com/p/X/'; c.linkKanal(); assert.equal(sec(), 'instagram');
  dom.link = 'https://ornek.example/yazi'; c.linkKanal(); assert.equal(sec(), 'instagram', 'tanınmayan adres seçimi değiştirmez');
  assert.match(JS, /kanalSec\(sosyalKanallar\(r\)\[0\]\|\|'instagram'\)/, 'kayitAc varsayılanı');
  assert.match(JS, /kl\.addEventListener\('input',linkKanal\);kl\.addEventListener\('change',linkKanal\)/, 'yapıştırma (input) anında kanal');
});

test('diyalog: sunucuya giden alanlar ve doğrulama değişmedi; yeni alan yok', () => {
  const K = kes(JS, 'function kayitKaydet(');
  assert.ok(K.includes("var govdeV={firma_id:r.id,kanal:kn,link:link,metin:metin};if(tarih)govdeV.tarih=tarih;"));
  assert.ok(K.includes("var kn=($('#rr-k-kanal-li')&&$('#rr-k-kanal-li').checked)?'linkedin':'instagram'"));
  assert.ok(K.includes("var host=kn==='linkedin'?/^https:\\/\\/([a-z0-9-]+\\.)*linkedin\\.com\\/(posts|feed\\/update|pulse)\\//i:/^https:\\/\\/([a-z0-9-]+\\.)*instagram\\.com\\/([A-Za-z0-9._]+\\/)?(p|reel|tv)\\//i;"));
  for (const H of [oku('rakip-radari.html'), oku('en/competitor-radar.html')]) {
    const dlg = H.slice(H.indexOf('<dialog class="dlg-k rr-kayit-dlg"'), H.indexOf('</dialog>'));
    assert.equal((dlg.match(/<(input|textarea|select)\b/g) || []).length, 5, 'diyalogda 2 radyo + bağlantı + metin + tarih');
  }
});

test('(1) rakip kartı: sosyal bağlantı varsa açıklama satırı + görünür birincil olmayan Gönderi ekle; yoksa satır yok', () => {
  const S = kes(JS, 'function sosyalCiz('), SS = kes(JS, 'function sosyalSatirlar(');
  /* rrux13 (OZ-11.3): içerik önce, kanal durumu ve Gönderi ekle sonda */
  /* tas2-radar: içerik sahnede, tek kez; rakip satırında yalnız kanal durumu (hiç içerik yoksa boş notu) */
  assert.match(JS, /if\(!l\.length\)w\.appendChild\(el\('p','ince rr-bos-ic',L\('Henüz içerik yok\.','No content yet\.'\)\)\);w\.appendChild\(sosyalCiz\(r,ad,ilk\)\);return w;/);
  // satır yalnız kanal varken (rrux6: ve yazılacak satır varken; hiç taranmamış takipte LinkedIn ilk tarama satırı yok): dönüş satırdan önce
  const D = 'if(!st.length){while(bg.firstChild)ey.appendChild(bg.firstChild);return ey}';
  assert.ok(S.includes('st=ks.length?sosyalSatirlar(r,ilk):[]') && S.indexOf(D) > 0 && S.indexOf(D) < S.indexOf("el('div','rr-sosyal')"), 'bağlantı yoksa satır yok');
  // düğme: btn-ana DEĞİL (panel.js birincil sırası .btn-ana'yı seçer; amber tek kalır); elle eklenecek kanal varken (RR2: LinkedIn
  // otomatik okunuyorsa yalnız Instagram) küçük değil + artı simgesi
  assert.ok(S.includes("elle=elleKanallar(r).length>0") && S.includes("elle?'btn btn-cizgi':'btn btn-cizgi btn-kucuk'"));
  assert.ok(!/btn-ana|data-birincil/.test(S), 'sosyal satırda birincil aday yok');
  assert.ok(S.includes(/* tas2-radar: artı simgesi küçük düğmede de var */ "kb.insertBefore(ikon('arti'),kb.firstChild);kb.setAttribute('aria-describedby',nid);"));
  assert.ok(S.includes("'data-rr':'kayit-ekle','data-id':str(r.id)"), 'olay devri ve kayıttan sonraki odak aynı seçici');
  for (const m of ["L('Instagram’a git','Open Instagram')", "L('LinkedIn’e git','Open LinkedIn')", "st.forEach(function(x){mt.appendChild(parcaEkle(el('p'),x))})"]) assert.ok(S.includes(m), 'metin: ' + m);
  // RR2: kanal başına satır; bayrak kapalıyken LinkedIn metni RR1 ile aynı anlam, Instagram her zaman elle
  for (const m of ["L('LinkedIn gönderileri otomatik taranmaz — gördüğün gönderiyi ekle.','LinkedIn posts aren’t scanned automatically — add the ones you see.')",
    "L('Instagram gönderileri otomatik okunamıyor — gördüğün gönderiyi ekle.','Instagram posts can’t be read automatically — add the ones you see.')"]) assert.ok(SS.includes(m), 'metin: ' + m);
  // düz kesme işareti yok (’ kullanılır): tek tırnaklı dizelerde kaçışlı ' ya da çift tırnaklı dize yok
  for (const G of [S, SS, kes(JS, 'function elleSatir('), kes(JS, 'function sonucCiz('), kes(JS, 'function bosCiz(')]) assert.ok(!/\\'/.test(G) && !/"[^"\n]*'[^"\n]*"/.test(G), 'düz kesme işareti');
  assert.ok(!JS.includes("\"Instagram'a git\"") && !JS.includes("\"LinkedIn'e git\""), 'eski düz tırnaklı bağlantı metni kalktı');
});

test('(2) Şimdi tara sonucu (rrux5: kartın içinde): başarı ve yarıda kalmada elle eklenecek kanal cümlesi + diyaloğu açan düğme', () => {
  const T = kes(JS, 'function tara(');
  /* elle satırı yalnız en az bir rakip tarandıysa (tam ya da yarıda); hiç taranmadıysa cümle yok */
  assert.ok(T.includes('if(v&&ok){var e2=elleSatir(t,liH,liOk>0);if(e2){v.m2=e2.m;v.rid=e2.rid;v.ad=e2.ad}}'), 'satır 2 yalnız ok > 0');
  assert.ok(T.includes("else v={tur:hz||liHz?'uyari':'ok',m:sonucMetin(ok,yeniN,ilk)"), 'tam başarı (yeni yoksa da); okunamayan varsa uyarı tonu');
  assert.ok(!/elleNot/.test(JS), 'eski #not cümlesi (elleNot) kalktı');
  const C = kes(JS, '  function sonucCiz(');
  assert.ok(C.includes("if(v.m2&&v.rid!=null){var e=el('div','ck-uyari__eylem'),b=el('button','btn btn-cizgi btn-kucuk',L('Gönderi ekle','Add post'),{type:'button','data-rr':'sonuc-kayit','data-id':str(v.rid),'aria-label':L('Gönderi ekle: ','Add post: ')+v.ad});"), 'düğme: birincil değil, hedef rakibin adıyla');
  assert.ok(!/btn-ana|data-birincil/.test(C));
  /* düğme diyaloğu açar (tetik = düğme; kayıttan / Vazgeç'ten sonra odak geri gelir); bayat düğme (rakip silinmiş) sessiz kalmaz; tas2-radar: sahnedeki kısa yol (sahne-kayit) da aynı kurala uyar */
  assert.ok(JS.includes("else if(rr==='kayit-ekle'||rr==='sonuc-kayit'||rr==='sahne-kayit'){var r=rakipBul(id);if(r){benzerKapat(false);kayitAc(b,r)}else if(rr!=='kayit-ekle')yukle().then(function(){toastVer(M.yok,'hata')})}"));
  /* hedef: Instagram'lı ya da bu taramada LinkedIn'i okunamayan ilk rakip */
  assert.ok(kes(JS, '  function elleSatir(').includes('r=t.rakipler.filter(function(x){return igAdres(x.ig)||liE(x)})[0];'));
});

test('(4) boş durum: tek cümlede ne taranır, ne elle eklenir', () => {
  const B = kes(JS, 'function bosCiz(');
  /* rrux8: cümle kitin ck-durum kalıbında, başlığın altındaki tek metin (ck-durum__metin) */
  assert.ok(B.includes("k.appendChild(el('p','ck-durum__metin',durum.oto.li"), 'cümle ck-durum__metin içinde');
  assert.ok(B.includes("Blog ve web sitesi haftada bir otomatik taranır; LinkedIn ve Instagram gönderileri taranmaz, gördüğün gönderiyi sen eklersin."));
  assert.ok(B.includes("Blogs and websites are scanned automatically once a week; LinkedIn and Instagram posts aren’t, so you add the ones you see."));
});

test('rakip-radar.css: .rr-sosyal yalnız belirteç, zorunlu renk kipinde kenarlı', () => {
  const kurallar = CSS.split('\n').filter((s) => s.includes('.rr-sosyal'));
  assert.ok(kurallar.length >= 3);
  for (const k of kurallar) assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|style=/i.test(k), k);
  /* rrux11 (UX-3): zeminsiz not, solda 2 px --line çizgi (önce --yuzey-2 zemin) */
  /* rrux13 (OZ-11.3): çizgi "Kanal durumu" içindeki metinde, --edge (rrux11 notu: koyu temada --line seçilmiyordu) */
  assert.match(CSS, /\.rr-sosyal__metin\{[^}]*border-inline-start:2px solid var\(--edge\)/);
  assert.doesNotMatch(CSS, /\.rr-sosyal(__metin)?\{[^}]*background/);
  assert.match(CSS, /\.rr-sosyal__metin\{[^}]*color:var\(--ink2\)/);
  assert.match(CSS, /@media \(forced-colors:active\)\{[\s\S]*\.rr-sosyal__metin\{border-inline-start:2px solid CanvasText\}/);
});
