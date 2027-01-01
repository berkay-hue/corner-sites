// tas2-chatbot: /chatbot ve /en/chatbot "sahne önde" yerleşiminin kuralları (planlar/tasarim2/YOL.md).
// Kaynak metni okunur; davranış akışı sahte API ile ayrıca sürüldü (is/tas2-chatbot/akis.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const K = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => fs.readFileSync(new URL(p, K), 'utf8');
const TR = oku('chatbot.html'), EN = oku('en/chatbot.html'), JS = oku('assets/chatbot.js');
const ESKI = oku('assets/chatbot.css'), CSS = oku('assets/tasarim-chatbot.css');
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
const GENIS = ortam(CSS, '@media (min-width:1024px)');

/* Taban (origin/main) id/name/value/data envanteri: eksilme yok, yalnız ekleme serbest. Biçim: belirteç|adet */
const HT = /(?<![\w-])(?:id|name)="[^"\s]*"|(?<![\w-])data-(?:ekran|erken|grup|hak|sayfa|teklif|dil|menu-anahtar|anahtar|deger)(?:="[^"\s]*")?/g;
const JT = /(?<![\w-])(?:id|name|value|for|type):'[^'\s]*'|(?<![\w-])(?:name|value|for|id)=\"[^\"\s]*\"|(?<![\w-])data-[a-z-]+(?==)|'data-[a-z-]+'/g;
const TABAN = {
  tr: `data-anahtar="ck_tema"|1 data-deger="acik"|1 data-deger="koyu"|1 data-deger="sistem"|1 data-dil="en"|1 data-ekran="ana"|1 data-ekran="hata"|1 data-ekran="kapali"|1
data-ekran="yakinda"|1 data-erken|1 data-grup="calisma"|1 data-grup="marka"|1 data-grup="olustur"|1 data-grup="otomasyon"|1 data-hak="?"|1 data-menu-anahtar="smc-ray"|1
data-sayfa="chatbot"|1 data-teklif="top"|1 id="cb-kok"|1 id="cb-onay-evet"|1 id="cikis"|1 id="dlg-cb-onay"|1 id="dlg-cb-onay-a"|1 id="dlg-cb-onay-b"|1
id="h-cb"|1 id="h-hata"|1 id="h-kapali"|1 id="h-yakinda"|1 id="hak"|1 id="hak-balon"|1 id="hak-k"|1 id="hak-yazi"|1
id="hata-kod"|1 id="hata-tekrar"|1 id="hesap-dugme"|1 id="hesap-menu"|1 id="icerik"|1 id="not"|1 id="pn-menu"|1 id="ray-g-calisma"|1
id="ray-g-marka"|1 id="ray-g-olustur"|1 id="ray-g-otomasyon"|1 id="st-fazla"|1 id="st-rail"|1 name="api-base"|1 name="ck-surum"|1 name="color-scheme"|1
name="description"|1 name="robots"|1 name="theme-color"|2 name="viewport"|1`,
  en: `data-anahtar="ck_tema"|1 data-deger="acik"|1 data-deger="koyu"|1 data-deger="sistem"|1 data-dil="en"|1 data-ekran="ana"|1 data-ekran="hata"|1 data-ekran="kapali"|1
data-ekran="yakinda"|1 data-erken|1 data-grup="calisma"|1 data-grup="marka"|1 data-grup="olustur"|1 data-grup="otomasyon"|1 data-hak="?"|1 data-menu-anahtar="smc-ray"|1
data-sayfa="chatbot"|1 data-teklif="top"|1 id="cb-kok"|1 id="cb-onay-evet"|1 id="cikis"|1 id="dlg-cb-onay"|1 id="dlg-cb-onay-a"|1 id="dlg-cb-onay-b"|1
id="h-cb"|1 id="h-hata"|1 id="h-kapali"|1 id="h-yakinda"|1 id="hak"|1 id="hak-balon"|1 id="hak-k"|1 id="hak-yazi"|1
id="hata-kod"|1 id="hata-tekrar"|1 id="hesap-dugme"|1 id="hesap-menu"|1 id="icerik"|1 id="not"|1 id="pn-menu"|1 id="ray-g-calisma"|1
id="ray-g-marka"|1 id="ray-g-olustur"|1 id="ray-g-otomasyon"|1 id="st-fazla"|1 id="st-rail"|1 name="api-base"|1 name="ck-surum"|1 name="color-scheme"|1
name="description"|1 name="robots"|1 name="theme-color"|2 name="viewport"|1`,
  js: `'data-adim'|6 'data-bekle'|3 'data-birincil'|4 'data-bolum'|2 'data-cikis'|2 'data-ck-acilir'|6 'data-ck-acilir-liste'|5 'data-ck-birincil'|2
'data-ck-kes'|1 'data-ck-tablo-izin'|1 'data-durum'|2 'data-ekran'|1 'data-etiket'|5 'data-gm-list'|3 'data-ipucu'|11 'data-islem'|5
'data-k'|3 'data-kilit'|1 'data-kuruldu'|2 'data-lead'|1 'data-mod'|1 'data-odak-anahtar'|6 'data-renk'|2 'data-tur'|1
data-bot|2 data-ekran|1 data-islem|2 data-k|4 data-odak-anahtar|1 for="'+x.id+'"|1 id:'cb-desen-ai'|1 id:'cb-niyet-b'|1
id:'cb-niyet-say'|1 id:'cb-test-b'|1 id:'gelistirici'|1 id:'kod'|1 name:'cb-bulunamazsa'|1 name:'cb-kur-ek'|1 name="cb-gelen-durum"|1 name="cb-gelen-gor"|2
name="cb-ist-gun"|2 name="cb-lead-d"|2 type:'application/zip'|1 type:'button'|24 type:'checkbox'|2 type:'color'|1 type:'radio'|3 type:'range'|1
type:'search'|2 type:'submit'|3 type:'text'|3 type:'text/csv;charset=utf-8'|1 type:'url'|1 value:''|2 value:'en'|1 value:'ig'|1
value:'islendi'|1 value:'n:'|1 value:'tr'|1 value:'web'|1 value:'yeni'|1 value=""|2 value="90"|1 value="karma"|1
value="konusmalar"|1`,
};
const say = (s, rx) => { const o = {}; for (const m of s.matchAll(rx)) o[m[0]] = (o[m[0]] || 0) + 1; return o; };
for (const [ad, s, rx] of [['tr', TR, HT], ['en', EN, HT], ['js', JS, JT]]) {
  test('envanter ' + ad + ': tabandaki hiçbir id/name/value/data eksilmedi', () => {
    const v = say(s, rx), b = TABAN[ad].split(/\s+/);
    assert.ok(b.length > 20);
    const eksik = b.filter((x) => { const i = x.lastIndexOf('|'); return (v[x.slice(0, i)] || 0) < Number(x.slice(i + 1)); });
    assert.deepEqual(eksik, []);
  });
}

test('EN eşliği: iki sayfanın id, name ve yüklenen dosyaları aynı; gövde data-masa taşır', () => {
  const ids = (s) => [...s.matchAll(/(?<![\w-])(?:id|name)="[^"]*"/g)].map((m) => m[0]);
  const dos = (s) => [...s.matchAll(/(?:href|src)="(\/assets\/[^"]+\.(?:css|js)\?[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids(EN), ids(TR));
  assert.deepEqual(dos(EN), dos(TR));
  for (const s of [TR, EN]) { assert.match(s, /<body[^>]*data-masa="chatbot"/); assert.equal((s.match(/<h1\b/g) || []).length, 1); }
});

test('?v pinleri ve yükleme sırası; paket sabit', () => {
  for (const s of [TR, EN]) {
    const yer = ['chatbot.css?v=f51', 'tasarim-yuzey.css?v=f1', 'tasarim-chatbot.css?v=f1'].map((x) => s.indexOf('/assets/' + x + '"'));
    assert.ok(yer.every((x) => x > 0) && yer[0] < yer[1] && yer[1] < yer[2], String(yer));
    assert.ok(s.includes('/assets/chatbot.js?v=f67"'));
    assert.ok(s.includes('/assets/chatbot-paket.js?v=p7"'));
  }
});

test('tasarim-yuzey.css makettekiyle bayt bayt aynı (ortak dosya, burada değişmez)', () => {
  const h = crypto.createHash('sha1').update(fs.readFileSync(new URL('assets/tasarim-yuzey.css', K))).digest('hex');
  assert.equal(h, '51cf591f6c78babe8c442688f72f873762d9f7a6');
});

test('≥1024: sahne solda, panel sağda; sayfa değil sahne ve panel kayar; Kaydet panelin altında', () => {
  assert.match(GENIS, /\.cb-kok \.cb-duzen\{[^}]*grid-template:[^;}]*minmax\(0,1fr\) var\(--tm-panel\)/);
  assert.match(GENIS, /\.cb-kok \.cb-test-yan\{[^}]*grid-area:3\/1\/6\/2[^}]*\}/);
  assert.match(GENIS, /\.cb-kok \.cb-panel\{[^}]*overflow-y:auto/);
  assert.match(GENIS, /\.cb-kok \.cb-alt-cubuk\{position:static;grid-row:5/);
  assert.match(GENIS, /\.cb-kok \.cb-alt-d>\.btn-ana\{min-width:140px;min-height:48px\}/);
  for (const s of [GENIS, yorumsuz(ESKI)]) assert.doesNotMatch(s, /\.cb-test-yan[^{}]*\{[^}]*position:sticky/); // test sütunu kendi alanında durur
  assert.doesNotMatch(yorumsuz(CSS), /(?:^|[;{\s])order:/);
});

test('tek eşik 1023/1024: eski 1099/1100 düzeni kalmadı, js aynı eşiği kullanır', () => {
  for (const s of [ESKI, CSS]) assert.doesNotMatch(yorumsuz(s), /(?:max|min)-width:\s*(?:1099|1100)px/);
  assert.match(JS, /\(min-width:1024px\)/);
  assert.doesNotMatch(JS, /min-width:1100px|max-width:1099px/);
});

test('cevap modu ve kota yalnız Cevaplar sekmesinde', () => {
  assert.match(CSS, /\.cb-duzen:not\(\.cb-duzen-cevap\) \.cb-serit-d\{display:none\}/);
  assert.match(JS, /cb-duzen-cevap/);
});

test('telefon: yapışkan çubuk odağı örtmez ve menünün üstünde durur', () => {
  const t = ortam(CSS, '@media (max-width:860px)');
  assert.match(t, /scroll-padding-bottom:calc\(var\(--alt-bar\)[^;}]*68px/);
  assert.match(t, /\.cb-kok \.cb-alt-cubuk\{bottom:calc\(var\(--alt-bar\)/);
  assert.match(ortam(CSS, '@media (max-width:1023px)'), /scroll-padding-bottom:calc\(68px/);
});

test('açılış sekmesi: hash > kayıt > bekleyen konuşma varsa Gelen > Cevaplar', () => {
  const m = JS.match(/function acilisSekme\(\)\{([^\n]*)\}/); assert.ok(m);
  const f = new Function('S', m[1]);
  assert.equal(f({ tas: { ozet: { bekleyen: 2 } } }), 'gelen');
  assert.equal(f({ tas: { ozet: { okunmamis: 1 } } }), 'gelen');
  assert.equal(f({ tas: { ozet: { bekleyen: 0, okunmamis: 0 } } }), 'cevaplar');
  assert.equal(f({}), 'cevaplar');
  const i = JS.indexOf("lsAl('smc-cb-sekme')"), j = JS.indexOf('S.sekme=acilisSekme()');
  assert.ok(i > 0 && j > i, 'kayıt, varsayılandan önce okunur');
});

test('örnek sohbet canlı test günlüğüyle karışmaz; canlı günlük tek', () => {
  const o = JS.slice(JS.indexOf('function ornekSohbet('), JS.indexOf('function ornekSohbet(') + 2500);
  assert.match(o, /class:'cb-ornek-log'/);
  assert.equal((JS.match(/class:'cb-tel-log'/g) || []).length, 1);
  assert.doesNotMatch(o, /role:'log'|aria-live/);
});

test('Gelen rozetinin adı sayının ne olduğunu söyler (TR + EN)', () => {
  for (const x of ['{n} okunmamış mesaj', '{n} unread message', '{n} unread messages']) assert.ok(JS.includes(x), x);
});

test('CSP: satır içi stil ve innerHTML yok; forced-colors seçili hali var', () => {
  for (const s of [TR, EN]) assert.doesNotMatch(s, /\sstyle="/);
  assert.doesNotMatch(JS, /\.innerHTML\s*=/);
  assert.match(ortam(CSS, '@media (forced-colors:active)'), /Highlight/);
});
