// tas2-kuyruk: /yayin-kuyrugu ve /en/publish-queue "sahne önde" yerleşiminin kuralları (planlar/tasarim2/YOL.md).
// Kaynak metni okunur; davranış akışı sahte API ile ayrıca sürüldü (is/tas2-kuyruk/betik/akis.mjs). Liste davranışı: ykux4/ykux5/ykux7/ykux11.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const K = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => fs.readFileSync(new URL(p, K), 'utf8');
const TR = oku('yayin-kuyrugu.html'), EN = oku('en/publish-queue.html'), JS = oku('assets/studyo-kuyruk.js');
const ESKI = oku('assets/studyo-kuyruk.css'), CSS = oku('assets/tasarim-kuyruk.css');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

// ortam sorgusunun gövdesini (süslü parantez sayarak) verir
const ortam = (css, sorgu) => {
  const s = yorumsuz(css); let c = '', i = -1;
  while ((i = s.indexOf(sorgu + '{', i + 1)) >= 0) {
    let d = 0, j = i + sorgu.length;
    for (;;) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; j++; }
    c += s.slice(i + sorgu.length + 1, j);
  }
  assert.ok(c, 'sorgu yok: ' + sorgu); return c;
};
const GENIS = ortam(CSS, '@media (min-width:1024px)'), DAR = ortam(CSS, '@media (max-width:1023px)');
// adı verilen işlevin kaynağı (iki boşluk girintili kapanışa kadar)
const islev = (ad) => { const i = JS.indexOf('\n  function ' + ad + '('); assert.ok(i > 0, ad); return JS.slice(i + 1, JS.indexOf('\n  }\n', i) + 4); };

/* Taban (origin/main) id/name/value/data envanteri: eksilme yok, yalnız ekleme serbest. Biçim: belirteç|adet.
   data-gm-list 4 → 3: ilgi bekleyenler ve bitenler aynı kuruluşu (tarihliListe) paylaşır; öznitelik üç listede de durur. */
const HT = /(?<![\w-])(?:id|name)="[^"\s]*"|(?<![\w-])data-(?:ekran|erken|grup|hak|sayfa|teklif|dil|menu-anahtar|anahtar|deger)(?:="[^"\s]*")?/g;
const JT = /(?<![\w-])(?:id|name|value|for|type): ?'[^'\s]*'|'data-[a-z-]+'/g;
const TABAN = {
  tr: `data-anahtar="ck_tema"|1 data-deger="acik"|1 data-deger="koyu"|1 data-deger="sistem"|1 data-dil="en"|1 data-erken|1 data-grup="calisma"|1
data-grup="marka"|1 data-grup="olustur"|1 data-grup="otomasyon"|1 data-hak="?"|1 data-menu-anahtar="smc-ray"|1 data-teklif="top"|1 id="h-kuyruk"|1
id="hak"|1 id="hak-balon"|1 id="hak-k"|1 id="hak-yazi"|1 id="hesap-dugme"|1 id="hesap-kim"|1 id="hesap-menu"|1 id="icerik"|1 id="kq-acik"|1
id="kq-canli"|1 id="kq-kok"|1 id="kq-ornek"|1 id="kq-taslak-no"|1 id="kq-taslak-not"|1 id="kq-yakinda"|1 id="kq-yakinda-b"|1 id="pn-menu"|1
id="ray-g-calisma"|1 id="ray-g-marka"|1 id="ray-g-olustur"|1 id="ray-g-otomasyon"|1 id="st-fazla"|1 id="st-rail"|1 name="api-base"|1 name="ck-surum"|1
name="color-scheme"|1 name="description"|1 name="robots"|1 name="theme-color"|2 name="viewport"|1`,
  en: `data-anahtar="ck_tema"|1 data-deger="acik"|1 data-deger="koyu"|1 data-deger="sistem"|1 data-dil="en"|1 data-erken|1 data-grup="calisma"|1
data-grup="marka"|1 data-grup="olustur"|1 data-grup="otomasyon"|1 data-hak="?"|1 data-menu-anahtar="smc-ray"|1 data-teklif="top"|1 id="h-kuyruk"|1
id="hak"|1 id="hak-balon"|1 id="hak-k"|1 id="hak-yazi"|1 id="hesap-dugme"|1 id="hesap-kim"|1 id="hesap-menu"|1 id="icerik"|1 id="kq-acik"|1
id="kq-canli"|1 id="kq-kok"|1 id="kq-ornek"|1 id="kq-taslak-no"|1 id="kq-taslak-not"|1 id="kq-yakinda"|1 id="kq-yakinda-b"|1 id="pn-menu"|1
id="ray-g-calisma"|1 id="ray-g-marka"|1 id="ray-g-olustur"|1 id="ray-g-otomasyon"|1 id="st-fazla"|1 id="st-rail"|1 name="api-base"|1 name="ck-surum"|1
name="color-scheme"|1 name="description"|1 name="robots"|1 name="theme-color"|2 name="viewport"|1`,
  js: `'data-avpt'|1 'data-ck-kes'|5 'data-ck-perf'|2 'data-ck-perf-disla'|1 'data-d'|2 'data-durum'|2 'data-eylem'|4 'data-gecis'|1 'data-gm-list'|3
'data-held'|1 'data-kanal'|1 'data-kq-alan'|2 'data-kq-bolum'|2 'data-kq-editor'|2 'data-kq-hafta'|2 'data-kq-hizli'|2 'data-kq-is'|2
'data-kq-kalinti'|1 'data-kq-sessiz'|2 'data-kq-yenile'|2 'data-kq-yuk'|2 'data-odak-anahtar'|14 'data-odak-yenile'|1 'data-sk-noform'|1
for:'kq-gorsel'|1 for:'kq-li-baslik'|1 for:'kq-metin'|1 for:'kq-ogeler'|1 for:'kq-tt-gizlilik'|1 for:'kq-yt-baslik'|1 for:'kq-yt-gizlilik'|1
id:'kq-bicim-h'|1 id:'kq-bicim-i'|1 id:'kq-bilgi-b'|1 id:'kq-dipnot'|1 id:'kq-durumlar'|1 id:'kq-durumlar-b'|1 id:'kq-duzenle-not'|1 id:'kq-eylem-b'|1
id:'kq-gecmis-b'|1 id:'kq-gonder-h'|1 id:'kq-gorsel'|1 id:'kq-gorsel-h'|1 id:'kq-gorsel-i'|1 id:'kq-kanal-h'|1 id:'kq-kilit-b'|1 id:'kq-li-baslik'|1
id:'kq-li-baslik-h'|1 id:'kq-li-baslik-i'|1 id:'kq-li-baslik-s'|1 id:'kq-li-h'|1 id:'kq-li-i'|1 id:'kq-medya-e'|1 id:'kq-medya-h'|1 id:'kq-medya-k'|1
id:'kq-medya-sec'|1 id:'kq-metin'|1 id:'kq-metin-h'|1 id:'kq-metin-not'|1 id:'kq-ogeler'|1 id:'kq-ogeler-h'|1 id:'kq-ogeler-i'|1 id:'kq-ogeler-s'|1
id:'kq-oniz-b'|1 id:'kq-sayac'|1 id:'kq-tt-gizlilik'|1 id:'kq-tt-gizlilik-i'|1 id:'kq-tt-h'|1 id:'kq-tt-izin-b'|1 id:'kq-tt-marka-b'|1
id:'kq-tt-marka-i'|1 id:'kq-tt-yz-i'|1 id:'kq-tur-h'|1 id:'kq-yt-baslik'|1 id:'kq-yt-baslik-s'|1 id:'kq-yt-cocuk-b'|1 id:'kq-yt-cocuk-i'|1
id:'kq-yt-gizlilik'|1 id:'kq-yt-h'|1 name:'gorsel'|1 name:'gun'|1 name:'ig_bicim'|1 name:'kanal'|1 name:'li_baslik'|1 name:'li_bicim'|1
name:'medya_tur'|1 name:'metin'|1 name:'ogeler'|1 name:'saat'|1 name:'tt_'|1 name:'tt_gizlilik'|1 name:'yt_baslik'|1 name:'yt_cocuk'|1
name:'yt_gizlilik'|1 type:'button'|25 type:'checkbox'|2 type:'date'|1 type:'radio'|6 type:'search'|1 type:'submit'|2 type:'text'|2 type:'time'|1
type:'url'|1 value:''|1`,
};
const say = (s, rx) => { const o = {}; for (const m of s.matchAll(rx)) { const k = m[0].replace(': ', ':'); o[k] = (o[k] || 0) + 1; } return o; };
for (const [ad, s, rx] of [['tr', TR, HT], ['en', EN, HT], ['js', JS, JT]]) {
  test('envanter ' + ad + ': tabandaki hiçbir id/name/value/data eksilmedi', () => {
    const v = say(s, rx), b = TABAN[ad].split(/\s+/);
    assert.ok(b.length > 20);
    assert.deepEqual(b.filter((x) => { const i = x.lastIndexOf('|'); return (v[x.slice(0, i)] || 0) < Number(x.slice(i + 1)); }), []);
  });
}

test('EN eşliği: iki sayfanın id, name, data, sınıf ve yüklenen dosyaları aynı; tek h1', () => {
  const al = (s, rx) => [...s.matchAll(rx)].map((m) => m[1]);
  const ana = (s) => s.slice(s.indexOf('id="icerik"'), s.indexOf('</main>'));
  assert.deepEqual(al(EN, /(?<![\w-])((?:id|name)="[^"]*")/g), al(TR, /(?<![\w-])((?:id|name)="[^"]*")/g));
  assert.deepEqual(al(EN, /(?:href|src)="(\/assets\/[^"]+\.(?:css|js)\?[^"]+)"/g), al(TR, /(?:href|src)="(\/assets\/[^"]+\.(?:css|js)\?[^"]+)"/g));
  assert.deepEqual(al(ana(EN), /class="([^"]*)"/g), al(ana(TR), /class="([^"]*)"/g));
  for (const s of [TR, EN]) { assert.match(s, /<body[^>]*data-masa="kuyruk"/); assert.equal((s.match(/<h1\b/g) || []).length, 1); }
});

test('?v pinleri ve yükleme sırası: eski css, ortak yüzey, sayfanın tasarımı en sonda', () => {
  for (const s of [TR, EN]) {
    const yer = ['studyo-kuyruk.css?v=f46', 'tasarim-yuzey.css?v=f1', 'tasarim-kuyruk.css?v=f2'].map((x) => s.indexOf('/assets/' + x + '"'));
    assert.ok(yer.every((x) => x > 0) && yer[0] < yer[1] && yer[1] < yer[2], String(yer));
    assert.equal(s.lastIndexOf('rel="stylesheet"'), s.indexOf('rel="stylesheet"', s.lastIndexOf('<link', yer[2])));
    assert.ok(s.includes('/assets/studyo-kuyruk.js?v=f55"'));
  }
});

test('tasarim-yuzey.css ortak dosyadır, burada değişmez', () => {
  const h = crypto.createHash('sha1').update(fs.readFileSync(new URL('assets/tasarim-yuzey.css', K))).digest('hex');
  assert.equal(h, '51cf591f6c78babe8c442688f72f873762d9f7a6');
});

test('≥1024: sahne solda, panel sağda; ikisi ayrı kayar, sayfa kaymaz', () => {
  assert.match(GENIS, /\.tq-iki\{display:grid;grid-template:minmax\(0,1fr\) \/ minmax\(0,1fr\) var\(--tm-panel\)/);
  assert.match(GENIS, /\.tq-sahne\{[^}]*grid-area:1 \/ 1[^}]*overflow:auto/);
  assert.match(GENIS, /\.tq-panel\{grid-area:1 \/ 2[^}]*overflow:auto/);
  // ayrıntı ve form aynı panel genişliğini kullanır; formda kaydet düğmeleri panelin altında
  assert.match(GENIS, /\.kq-ayrinti\{display:grid;grid-template:auto auto 1fr \/ minmax\(0,1fr\) var\(--tm-panel\)/);
  assert.match(GENIS, /\.kq-form\{display:grid;grid-template:[^;}]*\/ minmax\(0,1fr\) var\(--tm-panel\)/);
  assert.match(GENIS, /\.kq-form>\.kq-dugmeler\{grid-area:5 \/ 2/);
  assert.match(GENIS, /\.kq-kok\{[^}]*overflow:auto/);
});

test('dar ekran: panel sahnenin altında beyaz bant; telefonda iki eşit sekme ve iki eşit düğme', () => {
  assert.match(DAR, /\.tq-iki\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
  assert.match(DAR, /\.tq-panel\{[^}]*background:var\(--surface\)/);
  const tel = ortam(CSS, '@media (max-width:767px)');
  assert.match(tel, /\.kq-sekme\{flex:1 1 0[^}]*min-height:48px/);
  assert.match(tel, /\.kq-ust-eylem>\*\{flex:1 1 0/);
});

test('görsel sıra DOM sırasıdır: css order yok; az içerikte dikey denge var', () => {
  assert.doesNotMatch(yorumsuz(CSS), /(?:^|[;{\s])order:/); // studyo-kuyruk.css'teki eski iki kural yalnız odaksız metni taşır
  assert.match(GENIS, /:is\(\.tq-az,\.tq-bos\)>\.tq-sahne::before/);
});

test('medya türü segmenti iki eşit sütun; tek kalan seçenek satırı doldurur', () => {
  assert.match(yorumsuz(CSS), /\.kq-form-sag \.segment\{display:grid;[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(CSS, /\.segment>\.secim:last-child:nth-child\(odd\)\{grid-column:1 \/ -1\}/);
});

test('renk: --ts-* yalnız sayfa tasarım css’inde kullanılır; düz renk kodu ve amber dolgu yok', () => {
  assert.doesNotMatch(ESKI, /--ts-/); assert.doesNotMatch(JS, /--ts-/);
  for (const s of [TR, EN]) assert.doesNotMatch(s, /--ts-/);
  assert.doesNotMatch(yorumsuz(CSS), /#[0-9a-f]{3,8}\b(?![^{}]*\{)|rgba?\(|--accent/i);
});

test('tek birincil (amber) düğme: liste ve takvimde yalnız "Gönderi ekle"; kartın eylemi ikincil', () => {
  for (const ad of ['siraKart', 'siradaki', 'dikkatGit', 'tarihliListe', 'bosOrnek', 'listeGoster']) assert.doesNotMatch(islev(ad), /btn-ana/, ad);
  assert.equal((islev('ustCubuk').match(/btn-ana/g) || []).length, 1);
});

test('CSP: satır içi stil ve HTML dizesi yok; forced-colors kenarlıkları var', () => {
  for (const s of [TR, EN]) { assert.doesNotMatch(s, /\sstyle="/); assert.doesNotMatch(s, /<style\b/); }
  assert.doesNotMatch(JS, /\.(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write/);
  assert.match(ortam(CSS, '@media (forced-colors:active)'), /\.tq-kart[^{}]*\{border:1px solid CanvasText\}/);
});

test('hesap adı uydurulmaz: yalnız bağlı hesabın handle/label alanı; okunamazsa gizli kalır', () => {
  const o = islev('hesapOku');
  assert.match(o, /c\.status === 'connected' \? String\(c\.handle \|\| c\.label \|\| ''\)/);
  assert.match(islev('hesapEl'), /hidden: !ad/);
  for (const ad of ['siraKartIci', 'hesapEl', 'isHesapAd']) assert.doesNotMatch(islev(ad), /Hesabın|Your account/, ad);
});

/* kalanSure, siraSec: gerçek kaynaktan */
const DK = 60000, GUN = 86400000, SAAT = 60 * DK;
const kalan = (en) => new Function('L', 'DK_MS', 'GUN_MS', 'ist', 'gunBasi', islev('kalanSure') + ';return kalanSure')(
  (t, e) => (en ? e : t), DK, GUN, (ms) => ({ gun: new Date(ms).toISOString().slice(0, 10) }), (g) => Date.parse(g + 'T00:00:00Z'));
test('kalan süre: tekil ve çoğul doğru, geçmiş saatte boş (TR + EN)', () => {
  const an = Date.parse('2026-12-31T08:00:00Z'), en = kalan(true), tr = kalan(false);
  assert.deepEqual([DK, 5 * DK, SAAT, 3 * SAAT, GUN, 3 * GUN].map((f) => en(an + f, an)), ['in 1 minute', 'in 5 minutes', 'in 1 hour', 'in 3 hours', 'in 1 day', 'in 3 days']);
  assert.deepEqual([DK, 59.6 * DK, SAAT, GUN].map((f) => tr(an + f, an)), ['1 dakika sonra', '1 saat sonra', '1 saat sonra', '1 gün sonra']);
  assert.equal(en(an, an), ''); assert.equal(tr(an - DK, an), '');
});
test('sıradaki iş: en erken planlı; yoksa ileri tarihli taslak; o da yoksa tarih uydurulmaz', () => {
  const ms = (j) => (j.t == null ? NaN : j.t);
  const sec = new Function('isMs', 'siraFn', islev('siraSec') + ';return siraSec')(ms, (a, b) => ms(a) - ms(b));
  const p = (id, t, state = 'planlandi') => ({ id, t, state });
  assert.equal(sec([p(1, 900), p(2, 500), p(3, 100, 'taslak')], 50).id, 2);
  assert.equal(sec([p(3, 100, 'taslak'), p(4, 20, 'taslak')], 50).id, 3);
  assert.equal(sec([p(4, 20, 'taslak'), p(5, null, 'taslak'), p(6, 90, 'yayinlandi')], 50), null);
  assert.match(islev('listeGoster'), /L\('Planlı gönderi yok', 'Nothing scheduled'\)/);
});
test('sıradaki iş altta tekrar edilmez', () => {
  assert.match(islev('listeGoster'), /ilkDegil = function \(j\) \{ return j !== ilk; \}/);
  assert.match(islev('listeGoster'), /uzak = uzak\.filter\(ilkDegil\)/);
});

test('liste tarihi: etiket geniş ekranda kendi satırında, ayraç satır sonunda kalmaz; dar ekranda " · " durur', () => {
  assert.ok(JS.includes("h('span', { class: 'tq-etiket', text: p[0] }), h('span', { class: 'tq-ayrac', text: ' · ' }), p[1]"));
  const g = ortam(CSS, '(min-width:1024px)');
  assert.ok(g.includes('.kq-gun-baslik .tq-etiket{display:block}') && g.includes('.kq-gun-baslik .tq-ayrac{display:none}'));
  assert.equal(CSS.split('.tq-ayrac').length, 2, 'ayraç yalnız geniş ekranda gizli');
});

/* ---- inceleme düzeltmeleri ---- */
test('planlı gönderi yokken alt cümle listedeki gerçek durumu söyler', () => {
  const l = islev('listeGoster');
  assert.match(l, /kalan\.some\(function \(j\) \{ return j\.state === 'taslak'; \}\) \? L\('Bekleyen taslağa/);
  assert.match(l, /kalan\.some\(function \(j\) \{ return j\.state === 'yayinlaniyor'; \}\) \? L\('Bir gönderi şu anda yayınlanıyor\.'/);
  assert.match(l, /: kalan\.length \? L\('Gönderilerin durumu aşağıda\.', 'Your posts are listed below\.'\)/);
});

test('onay yönlendirmesi ekrandaki yere dayanmaz: eylem bloğu geniş ekranda yanda, dar ekranda üstte', () => {
  for (const s of ['aşağıdan', 'Aşağıdan', 'again below', 'it below']) assert.ok(!yorumsuz(JS).includes(s), s);
  assert.ok(JS.includes('Yayınlanması için yeniden onayla.') && JS.includes('Approve it again to publish it.'));
});

test('saati geçmiş sıradaki gönderi bunu söyler', () => {
  assert.ok(islev('siraAlt').includes("L('Saati geldi, henüz yayınlanmadı', 'Past its time, not published yet')"));
});

test('sıradaki kart ekli medyayı doğru adla yazar', () => {
  const sar = (EN) => new Function('EN', `var L=(t,e)=>EN?e:t, liBicim=j=>j.b, igBicim=j=>j.b, isTur=j=>j.t, igOgeler=j=>Array(j.n||0);${islev('medyaAdi')}return medyaAdi;`)(EN);
  const tr = sar(false), en = sar(true), li = (b, n) => ({ platform: 'linkedin', b, n, t: 'image' }), ig = (b, n, t = 'image') => ({ platform: 'instagram', b, n, t });
  assert.equal(tr(li('yok')), '', 'yayına gitmeyecek medya ekli denmez');
  assert.equal(tr(li('document')), 'PDF ekli');
  assert.equal(tr(li('multi_image', 3)), '3 görsel ekli');
  assert.equal(en(li('multi_image', 3)), '3 images attached');
  assert.equal(tr(ig('carousel', 4)), '4 öğeli karusel ekli');
  assert.equal(en(ig('carousel')), 'Carousel attached');
  assert.equal(tr(ig('reels', 0, 'video')), 'Video ekli');
  assert.equal(tr(ig('feed')), 'Görsel ekli');
});

test('panelde gösterilecek iş yoksa panel ince bant olur', () => {
  assert.match(islev('listeGoster'), /sakin = !dikkat\.length && !yeni\.length && !biten\.length/);
  assert.ok(GENIS.includes('.tq-iki.tq-sakin{grid-template:minmax(0,1fr) auto / minmax(0,1fr)}'));
});

test('dar takvimde iş satırı kutusuz, seyrek geniş haftada yazı büyük', () => {
  assert.match(DAR, /\.kq-cip\{[^}]*border:0/);
  assert.match(DAR, /\.kq-cip \.kq-saat\{[^}]*var\(--t-16-k\)/);
  assert.match(JS, /az \? ' kq-hafta--az' : ''/);
  assert.match(CSS, /\.kq-hafta--az \.kq-cip \.kq-ozet\{[^}]*line-clamp:6/);
});

test('ayrıntıda durum iki kez yazılmaz, gün ve saat büyük', () => {
  assert.match(ESKI, /^\.kq-ayrinti-bas \.kq-bas-rozet\{display:none\}/m);
  assert.match(JS, /class: 'kq-h2-ayrac', text: ' · '/);
  assert.match(CSS, /\.kq-h2-ayrac\{display:none\}/);
});
