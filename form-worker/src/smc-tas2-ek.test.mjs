// tas2-ek: dört canlı yüzeyde (blog, otomatik blog, chatbot, kuyruk) kapatılan kusurlar geri gelmesin (planlar/tasarim2/YOL.md §3 tas2-ek).
// Ölçümler (kayma, taşma, CLS) sahte API ile ayrıca sürüldü (is/tas2-ek/RAPOR.md); burada kaynak kuralları ve saf işlevler korunur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const K = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => fs.readFileSync(new URL(p, K), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const CB = oku('assets/chatbot.js'), CM = oku('assets/cms.js');
const css = (ad) => yorumsuz(oku(`assets/tasarim-${ad}.css`));
const ortam = (s, sorgu) => {
  let c = '', i = -1;
  while ((i = s.indexOf(sorgu + '{', i + 1)) >= 0) {
    let d = 0, j = i + sorgu.length;
    for (;;) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; j++; }
    c += s.slice(i + sorgu.length + 1, j);
  }
  assert.ok(c, 'sorgu yok: ' + sorgu); return c;
};
// adı verilen işlevin kaynağı (süslü parantez sayarak)
const islev = (js, ad) => {
  const i = js.indexOf('function ' + ad + '('); assert.ok(i >= 0, 'işlev yok: ' + ad);
  let d = 0, j = js.indexOf('{', i);
  for (;; j++) { if (js[j] === '{') d++; else if (js[j] === '}' && --d === 0) break; }
  return js.slice(i, j + 1);
};
const SAYFA = {
  blog: ['blog.html', 'en/blog.html'], otoblog: ['blog-otomatik.html', 'en/blog-autopilot.html'],
  kuyruk: ['yayin-kuyrugu.html', 'en/publish-queue.html'], chatbot: ['chatbot.html', 'en/chatbot.html'],
};

test('1 kopyalama başarısı onay simgesiyle, düğmenin eni değişmeden, 1,5 sn', () => {
  const zaman = []; const cocuk = [{ etiket: 'Kodu kopyala' }];
  const b = { querySelector: () => cocuk.find((c) => c.sinif === 'cb-kopya-oldu') || null,
    appendChild(e) { e.parentNode = b; cocuk.push(e); }, removeChild(e) { cocuk.splice(cocuk.indexOf(e), 1); e.parentNode = null; } };
  const kopyaOldu = new Function('h', 'ikon', 'setTimeout', islev(CB, 'kopyaOldu') + ';return kopyaOldu')(
    (t, o, ...c) => ({ sinif: o.class, gizli: o['aria-hidden'], c }), (ad) => 'ikon:' + ad, (f, ms) => zaman.push([f, ms]));
  kopyaOldu(b, 'Kopyalandı');
  assert.equal(cocuk.length, 2); assert.equal(cocuk[0].etiket, 'Kodu kopyala', 'düğmenin kendi içeriği yerinde');
  assert.deepEqual([cocuk[1].sinif, cocuk[1].gizli, cocuk[1].c], ['cb-kopya-oldu', 'true', ['ikon:tamam', 'Kopyalandı']]);
  kopyaOldu(b, 'Kopyalandı'); assert.equal(cocuk.length, 2, 'ikinci tık üst üste binmez');
  zaman.forEach(([f, ms]) => { assert.equal(ms, 1500); f(); });
  assert.equal(cocuk.length, 1, 'eski haline döner'); kopyaOldu(null);
  const c = css('chatbot');
  assert.match(c, /\.cb-kopya-oldu\{position:absolute;inset:0;[^}]*pointer-events:none\}/);
  assert.match(c, /:is\(\.cb-kur-kopya,\.cb-kopya-d\)\{position:relative\}/);
});

test('1 pano reddedilirse yol söylenir; başarı duyurusu tek ve iki dilde', () => {
  assert.match(CB, /Kopyalanamadı\. Metni seçip Ctrl\+C/); assert.match(CB, /Couldn\\'t copy\. Select the text and press Ctrl\+C/);
  assert.match(CB, /kopyaOldu\(b,T\('Kopyalandı','Copied'\)\);canliDuyur\(T\('Kod kopyalandı','Code copied'\)\)/);
});

test('2 niyet özeti ve okunmamış sayısı: EN tekil/çoğul, birim mesaj', () => {
  const kur = (en) => new Function('T', 'f', islev(CB, 'niyetOzet') + ';return niyetOzet')((t, e) => (en ? e : t),
    (m, o) => m.replace(/\{(\w+)\}/g, (_, k) => o[k]));
  const n = (o, a) => ({ ornekler: Array(o).fill('x'), anahtarlar: Array(a).fill('y') });
  assert.equal(kur(true)(n(1, 1)), '1 sample · 1 keyword'); assert.equal(kur(true)(n(2, 0)), '2 samples · 0 keywords');
  assert.equal(kur(false)(n(1, 3)), '1 örnek · 3 anahtar kelime');
  assert.match(CB, /T\('\{n\} okunmamış mesaj var',ok===1\?'\{n\} unread message':'\{n\} unread messages'\)/);
  assert.ok(!/'1 samples'|okunmamış konuşma var/.test(CB));
});

test('2 az bekleyen varken sahneye son cevaplananlar gelir: salt okuma, geniş ekranda, bir kez', () => {
  const g = islev(CB, 'gunSonAl');
  assert.match(g, /!mqGenis\.matches/); assert.match(g, /g\.sonAn===an/); assert.match(g, /,'GET'\)/); assert.match(g, /return !k\.bekleyen/);
  assert.ok(!/'(?:POST|PUT|PATCH|DELETE)'/.test(g));
});

test('2 son cevaplananlar: yeniden yazan kişi iki listede durmaz; bekleyenler değişince bir kez tazelenir', async () => {
  const son = CB.match(/son=sira\.length<3\?\(g\.gun\.son\|\|\[\]\)([^\n]+?):\[\],/);
  assert.ok(son, 'son süzgeci');
  const suz = new Function('liste', 'bek', 'return liste' + son[1]);
  const A = { id: 29, bot_id: 1 }, B = { id: 30, bot_id: 1 }, C = { id: 31, bot_id: 1 };
  assert.deepEqual(suz([A, B, C], [{ id: 29, bot_id: 1 }]), [B, C]); assert.deepEqual(suz([A, B, C], []), [A, B, C]);
  assert.match(CB, /if\(!uzak&&sira\.length<3\)gunSonAl\(yer,bek\);/);
  let istekSay = 0, cizim = 0; const S = { bot: { id: 1 }, gelen: { durum: 'bekleyen', gun: { yer: 'b1', son: [] } } };
  const al = new Function('S', 'mqGenis', 'istek', 'tumMu', 'gunCiz', islev(CB, 'gunSonAl') + ';return gunSonAl')(S, { matches: true },
    async () => { istekSay++; return { ok: true, konusmalar: [{ id: 29, bekleyen: true }, { id: 30, bekleyen: false }] }; }, () => false, () => { cizim++; });
  const dur = () => new Promise((r) => setImmediate(r));
  al('b1', [A]); al('b1', [A]); await dur(); al('b1', [A]);
  assert.equal(istekSay, 1); assert.equal(cizim, 1); assert.deepEqual(S.gelen.gun.son.map((k) => k.id), [30]);
  al('b1', []); await dur(); al('b1', []); assert.equal(istekSay, 2, 'cevaplanınca bir kez tazelenir');
  S.gelen.durum = ''; al('b1', [B]); assert.equal(istekSay, 2, 'süzgeçsiz liste zaten yeterli');
});

test('2 yan menü 700–839 px yükseklikte kendi içinde kayar; dört sayfada aynı kural', () => {
  for (const [ad, sec] of [['blog', 'data-masa=blog'], ['chatbot', 'data-masa=chatbot'], ['kuyruk', 'data-masa=kuyruk'], ['otoblog', 'data-sayfa=blog-otomatik']]) {
    const o = ortam(css(ad), '@media (min-width:861px) and (max-width:1279px) and (min-height:700px) and (max-height:839px)');
    assert.ok(o.includes(`body[${sec}] .st-rail{overflow:hidden auto}`), ad); assert.match(o, /::after\{position:fixed/, ad);
    for (const s of SAYFA[ad]) assert.ok(new RegExp('<body[^>]*' + sec.replace('=', '="?') + '"?').test(oku(s)), s);
  }
});

test('3 kuyruk: en dar ekranda eylem sırası yapışmaz; bugün sütunu forced-colors altında aynı hizada', () => {
  const c = css('kuyruk');
  assert.match(ortam(c, '@media (width<360px)'), /\.kq-form \.kq-dugmeler-ana\{position:static;/);
  assert.match(ortam(c, '@media (min-width:1080px) and (forced-colors:active)'), /\.kq-gun-bugun\{border-block-start:0\}/);
  assert.match(ortam(c, '@media (max-width:1079px) and (forced-colors:active)'), /\.kq-gun-bugun\{border-inline-start:0\}/);
});

test('4 otomatik blog: EN platform adı, kimlik aynı; ayraç öğesiyle birlikte iner', () => {
  const ad = (EN) => new Function('EN', 'str', islev(CM, 'adYerel') + ';return adYerel')(EN, (x) => (x == null ? '' : String(x)));
  const p = Object.freeze({ id: 'github', name: 'GitHub (statik site)' });
  assert.deepEqual(ad(true)(p), { id: 'github', name: 'GitHub (static site)' }); assert.equal(ad(false)(p), p);
  const w = { id: 'wp', name: 'WordPress' }; assert.equal(ad(true)(w), w);
  const el = (t, c) => ({ c, cocuk: [], appendChild(x) { this.cocuk.push(x); return x; } });
  const noktali = new Function('el', 'ekle', 'd', islev(CM, 'noktali') + ';return noktali')((t, c, m) => (m == null ? el(t, c) : { c, m }),
    (a, ...x) => { x.forEach((y) => y && a.appendChild(y)); return a; }, { createTextNode: (m) => ({ metin: m }) });
  const r = noktali('Her gün · 09:00 · Türkçe'), oge = r.cocuk.filter((x) => x.c === 'to-nk-o');
  assert.equal(oge.length, 3);
  assert.deepEqual(oge.map((o) => o.cocuk.map((y) => y.m).join('')), ['Her gün', '· 09:00', '· Türkçe'], 'hiçbir öğe ayraçla bitmez');
  const c = css('otoblog');
  assert.match(c, /\.to-nk\{[^}]*clip-path:inset\(0 0 0 14px\)\}/);
  assert.match(ortam(c, '@media (max-width:768px)'), /\.cms-yazi \.rw-t\{display:block;overflow:visible;-webkit-line-clamp:none/);
  assert.match(c, /\.to-bant:not\(\[hidden\]\)::before\{content:""/);
});

test('5 blog: bandın üstünde satır yarım kesilmez; telefonda başlık yerini özete bırakır ama okuyucuda kalır', () => {
  const c = css('blog');
  assert.match(c, /\.bl-dok::before\{content:"";[^}]*linear-gradient\(to bottom,transparent,var\(--surface\)\);pointer-events:none\}/);
  const t = ortam(c, '@media screen and (max-width:768px)');
  assert.match(t, /\[data-kip=kompakt\] #icerik>\.st-bas\{position:absolute;[^}]*clip-path:inset\(50%\)\}/); assert.ok(!/display:none/.test(t));
});

test('örtüler forced-colors altında metni kapatmaz', () => {
  for (const [ad, k] of [['blog', '.bl-dok::before{content:none}'], ['otoblog', '.to-bant::before{content:none}'], ['chatbot', '.cb-kopya-oldu{background:ButtonFace;color:ButtonText}']])
    assert.ok(css(ad).includes(k), ad);
});

// sürüm en az bu fazınki; sonraki fazlar artırabilir, TR ve EN hep aynı sürümü yükler
test('?v: değişen dosyalar TR ve EN sayfada aynı ve en az bu fazın sürümü', () => {
  const V = { 'chatbot.js': 69, 'cms.js': 48, 'tasarim-blog.css': 2, 'tasarim-otoblog.css': 3, 'tasarim-kuyruk.css': 2, 'tasarim-chatbot.css': 3 };
  const SAH = { 'chatbot.js': 'chatbot', 'cms.js': 'otoblog', 'tasarim-blog.css': 'blog', 'tasarim-otoblog.css': 'otoblog', 'tasarim-kuyruk.css': 'kuyruk', 'tasarim-chatbot.css': 'chatbot' };
  for (const [d, en] of Object.entries(V)) {
    const s = SAYFA[SAH[d]].map((p) => { const m = oku(p).match(new RegExp('/' + d.replace('.', '\\.') + '\\?v=f(\\d+)"')); assert.ok(m, p + ' ' + d); return +m[1]; });
    assert.equal(s[0], s[1], d); assert.ok(s[0] >= en, d + ' f' + s[0]);
  }
});

test('envanter: dört sayfada TR ve EN aynı id ve name kümesini taşır', () => {
  const kume = (p) => [...oku(p).matchAll(/(?<![\w-])(?:id|name)="[^"\s]*"/g)].map((m) => m[0]).sort();
  for (const [ad, [tr, en]] of Object.entries(SAYFA)) assert.deepEqual(kume(tr), kume(en), ad);
});
