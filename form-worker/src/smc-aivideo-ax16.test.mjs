// SMC AI Video AX16 (YOL av2ux "AX16 [A] Projeler listesi ve tek terim", 24.12):
//   A 11.3 — AI Video'da nesnenin adı "proje": "Projeler", "Proje aç", "Son projeler", "1 / 10 proje", "Bu cihazda 10/10 AI Video projesi var…";
//            EN Drafts → Projects. "taslak" yalnız kayıt durumunda ("Taslak bu cihaza kaydedildi."). Viral Pro'daki "taslak sonuç" anlamı aynı.
//   A 11.1 — başlık JS'te kısaltılmaz (.slice(0, 80) kalktı); CSS iki satırda üç noktayla keser, title tam adı taşır.
//   A 11.2 — Beğendiklerim aynı satır bileşeni (SmcAvTaslakListe satir): küçük resim + başlık + üst satır; birincil "Benzerini yap · N kredi"
//            (N aivideo_kredi.benzer, sunucudan aynen), "Beğeniyi kaldır" hayalet; sayaç yalnız Tüm projeler panelinde.
//   A 11.4 — alttaki "Geri" kalktı; kartın üstünde "‹ Yeni video" (kit §4.2 "‹ Üst"; ‹ CSS'te, okunmaz).
//   Değişmeyen: 10 proje sınırı, IndexedDB şeması (depo 'taslak'), küçük resim kaynağı (palet), ?taslak/?draft bağlantıları.
// İnceleme: #1 rozet kendi boyunda, #2 ≤560'ta üç satır başlık, #4 hayalet ikinciller tek grupta ve hizalı, #5 Beğeniyi kaldır sonrası odak, #6 ölü kurallar.
// aivideo.js f84, aivideo-arayuz.js f30, aivideo-taslak-liste.js f4, aivideo-taslak-yaz.js f5, aivideo-editore.js f5, aivideo.css f65.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) {
    Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, disabled: false, type: '', parentNode: null, ozel: {} });
    const o = this.ozel; this.style = { setProperty: (k, v) => { o[k] = v; } };
  }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  get isConnected() { return true; }
  focus() { d.activeElement = this; }
  contains(x) { return x === this || this.hepsi(() => true).includes(x); }
  get nextElementSibling() { const p = this.parentNode; return (p && p.children[p.children.indexOf(this) + 1]) || null; }
  get previousElementSibling() { const p = this.parentNode; return (p && p.children[p.children.indexOf(this) - 1]) || null; }
  /* yalnız bu dosyadaki iki seçici: '.btn:not([disabled])' ve 'h2' */
  querySelector(sel) { return this.hepsi((x) => (sel === 'h2' ? x.tagName === 'H2' : (' ' + x.className + ' ').includes(' btn ') && !x.disabled))[0] || null; }
  closest(sel) { let x = this; while (x && x.tagName !== sel.toUpperCase()) x = x.parentNode; return x || null; }
}
const d = { activeElement: null, createElement: (ad) => new Dugum(ad), createElementNS: (_ns, ad) => new Dugum(ad) };
globalThis.document = d;
const sinifli = (k, s) => k.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '));
const bekle = () => new Promise((r) => setTimeout(r, 0));

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const TLM = req(KOK + 'assets/aivideo-taslak-liste.js');
const TYM = req(KOK + 'assets/aivideo-taslak-yaz.js');
const AR = req(KOK + 'assets/aivideo-arayuz.js');
const JS = oku('assets/aivideo.js'), ARS = oku('assets/aivideo-arayuz.js'), TLS = oku('assets/aivideo-taslak-liste.js'), CSS = oku('assets/aivideo.css');
const TR = oku('ai-video.html'), EN = oku('en/ai-video.html');
const AX = CSS.slice(CSS.indexOf('/* ---------- AX16 (A 11.1–11.4)'));
const PL = { paletCoz: () => ({ zemin: '#15120e', vurgu: '#ffb71b', metin: '#fbf6ee' }) };
function islev(ad, K = JS) { const i = K.indexOf('function ' + ad + '('); assert.ok(i >= 0, ad); let n = 0, j = K.indexOf('{', i); for (; j < K.length; j++) { if (K[j] === '{') n++; else if (K[j] === '}' && --n === 0) break; } return K.slice(i, j + 1); }

/* AV yüzeyindeki kullanıcı metinleri: ai-video.html'in yüklediği AI Video betikleri (Viral Pro: aivideo-pro*, aivideo-vp-kapi hariç) */
const AV_JS = [...TR.matchAll(/src="\/assets\/(aivideo[^"?]*\.js)\?v=/g)].map((m) => m[1]).filter((f) => !/^aivideo-(pro|vp-kapi)/.test(f));
function dizeler(K) {
  const t = K.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''), o = [];
  for (const m of t.matchAll(/(["'`])((?:\\.|(?!\1).)*?)\1/g)) o.push(m[2]);
  return o;
}
/* kod adı (depo, olay kodu, sınıf listesi) ya da konsol uyarısı değil: kullanıcıya görünen metin */
const kullaniciMi = (v) => !/^[a-z0-9_-]+$/.test(v) && !(/^[a-z0-9 _-]+$/.test(v) && /-/.test(v)) && !/^\[aivideo\]/.test(v);
const KAYIT_DURUMU = ['Taslak bu cihaza kaydedildi.', 'Draft saved on this device.', 'Taslak kaydedilemedi.', 'Could not save the draft.'];

test('A 11.3 grep pini: AV yüzeyinde "taslak"/"draft(s)" yalnız kayıt durumunda; HTML metninde hiç yok', () => {
  assert.ok(AV_JS.length >= 30 && AV_JS.includes('aivideo.js') && AV_JS.includes('aivideo-taslak-liste.js') && AV_JS.includes('aivideo-editore.js'), 'AV betik listesi HTML\'den');
  const kalan = [];
  for (const f of AV_JS) for (const v of dizeler(oku('assets/' + f))) if (/taslak|\bdrafts?\b/i.test(v) && kullaniciMi(v) && !KAYIT_DURUMU.includes(v)) kalan.push(f + ': ' + v);
  assert.deepEqual(kalan, []);
  const TDB = oku('assets/aivideo-taslak-db.js');
  for (const s of KAYIT_DURUMU) assert.ok(TDB.includes("'" + s + "'"), 'kayıt durumu kalır: ' + s);
  for (const [ad, H] of [['tr', TR], ['en', EN]]) {
    const metin = H.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(metin, /taslak|\bdrafts?\b/i, ad + ' HTML metni');
  }
  /* Viral Pro'daki "taslak sonuç" anlamı değişmedi (o ekran AX16 kapsamı dışında) */
  const VP = oku('assets/aivideo-pro-arayuz.js');
  assert.ok(VP.includes("taslakBaslik: 'Pro videonun taslağı hazır'") && VP.includes("taslakBaslik: 'Your Pro video draft is ready'"));
});

test('A 11.3 metinler: Projeler, Proje aç, Son projeler, n / 10 proje, 10/10 AI Video projesi, Bir proje sil (TR + EN)', () => {
  for (const s of ["T('Projeler','Projects')", "T('Proje aç','Open a project')", "T('Son projeler','Recent projects')", "T('Projeyi aç: ','Open project: ')",
    "ty=T('Projeler','Projects')", "T('Proje silindi.','Project deleted.')", "T('Proje silinsin mi?','Delete this project?')", "T('Proje geri alındı.','Project restored.')",
    "T('Proje açılamadı. Yeniden dene.','Could not open the project. Try again.')", "{yazi:T('Bir proje sil','Delete a project'),"]) assert.ok(JS.includes(s), s);
  assert.equal((JS.match(/T\('Projeler','Projects'\)/g) || []).length, 2, 'kart başlığı + düzenleyici üst satırı');
  const u = TLM.kur({ d, EN: false, PL }).ust(); u.sayac(1, 'x'); assert.equal(u.rozet.textContent, '1 / 10 proje');
  const ue = TLM.kur({ d, EN: true, PL }).ust(); ue.sayac(10, 'y'); assert.equal(ue.rozet.textContent, '10 / 10 projects');
  assert.equal(TYM.metin('dolu', false), 'Bu cihazda 10/10 AI Video projesi var. Yeni proje için birini sil.');
  assert.equal(TYM.metin('dolu', true), 'This device holds 10/10 AI Video projects. Delete one to start a new project.');
  assert.equal(TYM.metin('silGit', false), 'Bir proje sil'); assert.equal(TYM.metin('silGit', true), 'Delete a project');
  assert.equal(TYM.metin('silindi', false), 'Proje silindi.'); assert.equal(TYM.metin('kisa', true), 'Not saved: 10/10 projects on this device.');
  for (const [en, b, m] of [[false, 'Henüz proje yok', 'Projeler açılamadı'], [true, 'No projects yet', 'Could not open projects']]) {
    const T = TLM.kur({ d, EN: en, PL }); assert.equal(T.metin('bosB'), b); assert.equal(T.metin('hataB'), m);
  }
  /* AX15'teki "Projeler (n)" girişi aynı ada bağlanır; aynı ekranı açar */
  assert.ok(ARS.includes("b.textContent = (EN ? 'Projects' : 'Projeler') + ' (' + x + ')'"));
  assert.ok(ARS.includes("Projeler listesinden açabilirsin.") && !ARS.includes('Projelerim'), 'tek ad: Projeler');
  assert.ok(oku('assets/aivideo-editore.js').includes('AI Video projen değişmez.') && oku('assets/aivideo-editore.js').includes('Your AI Video project does not change.'));
});

test('A 11.3 değişmeyen: 10 proje sınırı, IndexedDB deposu, ?taslak/?draft bağlantıları, kod adları', () => {
  assert.equal(TLM.SINIR, 10); assert.equal(TYM.SAKLA, 10);
  const TDB = oku('assets/aivideo-taslak-db.js');
  assert.ok(/'taslak'/.test(TDB), 'depo adı aynı');
  assert.ok(JS.includes("ad=['taslak','draft','yeni','new','kaynak','source']"), 'eski bağlantılar çalışır');
  assert.ok(JS.includes("k==='taslak_dolu'&&TY)return TY.metin('dolu',EN)"), 'sunucu kodu aynı');
});

test('A 11.1: başlık kısaltılmaz; title tam ad; CSS iki satır (line-clamp) — liste satırı ve Benzerini yap kaynağı', () => {
  const uzun = 'Bölge müdürlerinin her pazartesi sabahı beş dakikada karar verdiği, hedef ile gerçekleşeni yan yana gösteren haftalık satış paneli';
  const r = TLM.kur({ d, EN: false, PL }).satir({ film: { baslik: '  ' + uzun + ' ' } });
  const ad = sinifli(r.li, 'av-taslak-ad')[0];
  assert.equal(ad.textContent, uzun, 'sözcük ortasından kesilmez'); assert.equal(ad.getAttribute('title'), uzun);
  assert.equal(r.ac.getAttribute('aria-label'), 'Aç: ' + uzun);
  /* liste satırında ve kaynak adında .slice(0, 80) yok; sunucuya giden beğeni başlığı (veri sınırı) aynı kalır */
  const liste = islev('liste', ARS), benzer = islev('benzerPanel', ARS);
  assert.ok(!liste.includes('.slice(0, 80)') && !benzer.includes('.slice(0, 80)'));
  assert.ok(benzer.includes("ka.setAttribute('title', ad)"));
  assert.ok(ARS.includes("g.baslik = String(p.baslik || '').slice(0, 80)"), 'beğeni gövdesindeki veri sınırı aynı');
  assert.match(AX, /\.av-taslak-ad\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden\}/);
});

/* Beğendiklerim listesini kur: sahte istek + gerçek satır bileşeni */
function begeniKur(yanitlar, ek = {}) {
  const giden = [], duyuru = [];
  const istek = (g) => { giden.push(JSON.parse(JSON.stringify(g))); const y = yanitlar.shift(); return y instanceof Error ? Promise.reject({ kod: y.message }) : Promise.resolve(y); };
  const V = AR.turev({ EN: !!ek.EN, istek, duyur: (m) => duyuru.push(m), fiyat: () => ({ gelistir: 20, benzer: 30, kalan: 80 }), kap: d.createElement('body') });
  const TL = TLM.kur({ d, EN: !!ek.EN, PL });
  return { V, TL, giden, duyuru };
}

test('A 11.2: Beğendiklerim satırı Tüm projeler ile aynı bileşen; birincil "Benzerini yap · N kredi" (N sunucudan), hayalet Geliştir + Beğeniyi kaldır', async () => {
  const { V, TL, giden, duyuru } = begeniKur([{ ok: true, liste: [
    { proje_id: 'yerelProje000001', baslik: 'Yerel proje', gorsel_dil: { kod: 'gd1', ad: 'Kâğıt kesik' }, tarz: 'kinetik' },
    { proje_id: 'uzakProje0000002', baslik: 'Uzak proje' },
  ], sonraki: null }, { ok: true }]);
  const olay = [];
  const bl = V.liste({ satir: TL.satir, tarzAd: (t) => (t === 'kinetik' ? 'Kinetik yazı' : t), film: (id) => (id === 'yerelProje000001' ? { palet: 'smc-amber', baslik: 'eski' } : null),
    yerel: (id) => id === 'yerelProje000001', gelistir: (x) => olay.push(['gelistir', x.proje_id]), benzer: (x, b) => olay.push(['benzer', x.proje_id, b.tagName]), kaldirildi: (id) => olay.push(['kaldir', id]) });
  await bl.yukle(false);
  const [yr, uz] = sinifli(bl.kok, 'av-begeni');
  /* aynı satır düzeni: li sınıfları + çocuk sırası (küçük resim | bilgi | eylem) Tüm projeler satırıyla aynı */
  const tum = TL.satir({ film: { baslik: 'x', palet: 'smc-amber' }, ust: 'y', sil: true }).li;
  const yapi = (li) => li.children.map((c) => c.className.split(' ')[0]).join('|');
  assert.equal(yapi(yr), yapi(tum)); assert.equal(yapi(uz), yapi(tum)); assert.equal(yapi(tum), 'av-proje-kucuk|av-taslak-bilgi|av-eylem');
  assert.equal(yr.className, 'av-taslak av-proje av-proje--tiksiz av-begeni'); assert.equal(tum.className, 'av-taslak av-proje');
  assert.equal(yr.getAttribute('data-proje'), 'yerelProje000001');
  /* küçük resim: yerel projenin paleti; yerelde yoksa boş (varsayılan palet uydurulmaz) */
  assert.deepEqual(yr.children[0].children.map((x) => x.ozel['--avp-r']), ['#15120e', '#ffb71b', '#fbf6ee']);
  assert.equal(uz.children[0].children.length, 0);
  /* başlık sunucudan (yerel film adı değil), rozet + okunur stil adı, yerelde yoksa ne yapılacağı */
  assert.equal(sinifli(yr, 'av-taslak-ad')[0].textContent, 'Yerel proje'); assert.equal(sinifli(yr, 'av-gd-rozet')[0].textContent, 'Kâğıt kesik');
  assert.equal(sinifli(yr, 'ipucu')[0].textContent, 'Kinetik yazı'); assert.equal(sinifli(yr, 'av-yok').length, 0);
  assert.match(sinifli(uz, 'av-yok')[0].textContent, /^Bu cihazda kayıtlı değil\./);
  /* eylemler: birincil öne çıkan çizgili (amber değil, data-birincil yok), ikinciller hayalet; sıra Benzerini yap → Geliştir → Beğeniyi kaldır */
  /* hayalet ikinciller tek grupta (AX16 inceleme 4): eylem = birincil + .av-proje-ikincil */
  assert.deepEqual(yr.children[2].children.map((x) => x.className.split(' ').pop()), ['av-benzer-ac', 'av-proje-ikincil']);
  assert.equal(tum.children[2].children[1].className, 'av-proje-ikincil'); assert.equal(tum.children[2].children[1].children[0].className, 'btn btn-hafif btn-kucuk av-proje-sil');
  const duz = (e) => e.children.flatMap((b) => (b.className === 'av-proje-ikincil' ? b.children : [b]));
  const ey = (li) => duz(li.children[2]).map((b) => [b.textContent, b.className]);
  assert.deepEqual(ey(yr), [['Benzerini yap · 30 kredi', 'btn btn-cizgi btn-kucuk av-proje-ac av-benzer-ac'], ['Geliştir · 20 kredi', 'btn btn-hafif btn-kucuk av-proje-ek av-gelistir-ac'], ['Beğeniyi kaldır', 'btn btn-hafif btn-kucuk av-proje-ek av-begeni-kaldir']]);
  assert.deepEqual(ey(uz), [['Benzerini yap · 30 kredi', 'btn btn-cizgi btn-kucuk av-proje-ac av-benzer-ac'], ['Beğeniyi kaldır', 'btn btn-hafif btn-kucuk av-proje-ek av-begeni-kaldir']]);
  assert.ok([yr, uz].every((li) => li.hepsi((x) => x.hasAttribute('data-birincil') || x.hasAttribute('data-ck-birincil')).length === 0), 'satırda amber yok');
  assert.equal(sinifli(uz, 'av-benzer-ac')[0].getAttribute('aria-label'), 'Benzerini yap · 30 kredi: Uzak proje');
  assert.equal(sinifli(uz, 'av-begeni-kaldir')[0].getAttribute('aria-label'), 'Beğeniyi kaldır: Uzak proje');
  sinifli(uz, 'av-benzer-ac')[0].click(); sinifli(yr, 'av-gelistir-ac')[0].click();
  sinifli(uz, 'av-begeni-kaldir')[0].click(); await bekle(); await bekle();
  assert.deepEqual(olay, [['benzer', 'uzakProje0000002', 'BUTTON'], ['gelistir', 'yerelProje000001'], ['kaldir', 'uzakProje0000002']]);
  assert.deepEqual(giden[1], { mod: 'begen', proje_id: 'uzakProje0000002', begen: false });
  assert.equal(uz.hidden, true); assert.ok(duyuru.includes('Beğeni kaldırıldı: Uzak proje'));
  /* kredi rakamı koddan değil, aivideo_kredi'den: fiyat bilinmiyorsa yalnız ad */
  const V2 = AR.turev({ EN: true, istek: () => Promise.resolve({ ok: true, liste: [{ proje_id: 'uzakProje0000002', baslik: 'Far' }], sonraki: null }), duyur: () => {}, fiyat: () => null, kap: d.createElement('body') });
  const bl2 = V2.liste({ satir: TLM.kur({ d, EN: true, PL }).satir, yerel: () => false, benzer: () => {} }); await bl2.yukle(false);
  assert.deepEqual(duz(sinifli(bl2.kok, 'av-begeni')[0].children[2]).map((b) => b.textContent), ['Make one like this', 'Remove like']);
  assert.ok(!/Benzerini yap · 30|30 kredi/.test(ARS), 'sabit fiyat yazılmaz');
});

test('A 11.2 bağlama: sayaç ve saklama cümlesi Tüm projeler panelinde (Beğendiklerim\'de görünmez); liste satir + film + tarzAd ile kurulur', () => {
  const t = islev('taslaklar');
  assert.ok(t.includes("tp=el('div','av-sekme-panel');tp.appendChild(ust.kok);tp.appendChild(bos);tp.appendChild(ol);"), 'ust (cümle + sayaç + 10/10 uyarısı) Tüm projeler panelinin başında');
  assert.ok(!t.includes('s.appendChild(ust.kok)'), 'kartın sekme üstü alanında sayaç yok');
  assert.ok(t.includes("bl=V.liste({satir:TL.satir,tarzAd:function(t){return ad('tarz',t)},film:function(id){return yerel[id]||null},yerel:function(id){return !!yerel[id]},"));
  assert.ok(t.includes('yerel={};l.forEach(function(t){yerel[t.id]=t.film||true});'), 'yerel harita filmi taşır (palet için)');
  assert.ok(t.includes('V.sekmeler(tp,bp,function(i){if(i===1)bl.yukle(false)})'));
  /* satırın tamamı yalnız Tüm projeler'de tıklanır; Beğendiklerim'de ücretli eylem yalnız düğmeden */
  assert.match(AX, /\.av-proje--tiksiz \.av-proje-ac::after\{content:none\}/);
  /* iki sekme aynı düzen: eski ≤480 yığılı düzen her genişlikte; düğme boyu iki listede aynı */
  assert.match(AX, /\.av-proje\{grid-template-columns:auto minmax\(0,1fr\);align-items:start;align-content:start\}/);
  assert.match(AX, /\.av-proje>\.av-proje-kucuk\{grid-row:1\/span 2\}/);
  assert.match(AX, /\.av-taslaklar \.av-proje \.btn\{min-height:var\(--kontrol\)\}/);
  assert.match(AX, /\.av-proje:not\(\.av-proje-isk\) \.av-proje-kucuk:empty\{border-style:dashed;background:var\(--bg\)\}/);
  assert.doesNotMatch(AX.replace(/\/\*[\s\S]*?\*\//g, '').replaceAll('- 1px)', ')').replace('@media (max-width:560px)', ''), /#[0-9a-f]{3,6}\b|\d+px/i, 'yalnız token (kenar payı 1px ve kırılım hariç)');
});

test('A 11.4: alttaki Geri kalktı; kartın üstünde "‹ Yeni video" (btn-metin, ‹ okunmaz), brifi koruyarak forma döner', () => {
  for (const [en, m, e] of [[false, 'Yeni video', 'Yeni video formuna dön'], [true, 'New video', 'New video: back to the form']]) {
    let n = 0; const b = TLM.kur({ d, EN: en, PL }).geriGit(() => n++);
    assert.equal(b.tagName, 'BUTTON'); assert.equal(b.type, 'button'); assert.equal(b.className, 'btn btn-metin av-geri-git');
    assert.equal(b.textContent, m, '‹ metinde değil (CSS)'); assert.equal(b.getAttribute('aria-label'), e); assert.ok(e.startsWith(m), 'erişilebilir ad görünür metni içerir (WCAG 2.5.3)');
    b.click(); assert.equal(n, 1);
  }
  const t = islev('taslaklar');
  assert.ok(t.includes('gy=TL.geriGit(function(){baslangic(geri)});') && t.includes('a.appendChild(gy);a.appendChild(s);'), 'kartın üstünde, aynı yere döner');
  assert.ok(!t.includes("T('Geri','Back')") && !t.includes("el('div','av-eylem')"), 'alttaki Geri satırı yok');
  assert.match(AX, /\.av-geri-git::before\{content:"‹";content:"‹"\/"";/);
  assert.match(AX, /\.av-alan:has\(>\.av-geri-git\)\{row-gap:var\(--s2\)\}/);
  assert.ok(TLS.includes('geriGit: function (fn)'));
});

test('?v: aivideo.js f84, aivideo-arayuz.js f30, aivideo-taslak-liste.js f8, aivideo-taslak-yaz.js f5, aivideo-editore.js f5, aivideo.css f65 (TR + EN); eski (main ve ara sürüm) yok', () => {
  const Y = [['aivideo.js', 'f105', 'f104', 'f103', 'f102', 'f95', 'f94', 'f93', 'f92', 'f90', 'f81', 'f82', 'f83', 'f84', 'f85', 'f86', 'f87', 'f88'], ['aivideo-arayuz.js', 'f33', 'f32', 'f31', 'f30', 'f28', 'f29'], ['aivideo-taslak-liste.js', 'f10', 'f7', 'f2', 'f3', 'f4', 'f5', 'f6'], ['aivideo-taslak-yaz.js', 'f5', 'f3', 'f4'], ['aivideo-editore.js', 'f7', 'f3', 'f4'], ['aivideo.css', 'f75', 'f74', 'f73', 'f72', 'f71', 'f70', 'f62', 'f63', 'f64', 'f65', 'f66', 'f67', 'f68']];
  for (const [ad, H] of [['ai-video.html', TR], ['en/ai-video.html', EN]]) {
    for (const [f, yeni, ...eski] of Y) {
      assert.equal(H.split('/assets/' + f + '?v=' + yeni + '"').length - 1, 1, ad + ' ' + f + ' ' + yeni);
      for (const e of eski) assert.ok(!H.includes('/assets/' + f + '?v=' + e + '"'), ad + ' eski ' + f + ' ' + e);
    }
  }
  assert.ok(TLS.startsWith('/* aivideo-taslak-liste.js?v=f10 ') && oku('assets/aivideo-taslak-yaz.js').startsWith('/* aivideo-taslak-yaz.js?v=f5 ') && oku('assets/aivideo-editore.js').startsWith('/* aivideo-editore.js?v=f7 '));
  const HY = readFileSync(new URL('./hak-yonetici-istemci.test.mjs', import.meta.url), 'utf8');
  assert.ok(HY.includes('"aivideo.js": ["f105", "f104", "f103", "f102", "f101", "f98", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85"]'), 'hak-yonetici V tablosu');
  const DK = readFileSync(new URL('./studyo-deneme-kilit.test.mjs', import.meta.url), 'utf8');
  for (const [f, yeni] of Y) assert.ok(DK.includes('"' + f + '": "' + yeni + '"'), 'deneme-kilit V ' + f);
  assert.ok(JS.split('\n').length <= 889, 'aivideo.js satır bütçesi');
});

test('AX16 inceleme 1, 2, 4, 6: rozet kendi boyunda; ≤560 üç satır başlık; hayalet ikinciller hizalı grup; ölü kurallar kalktı', () => {
  assert.match(AX, /\.av-taslak-bilgi>\.av-gd-rozet\{justify-self:start\}/, 'rozet bilgi sütununu doldurmaz');
  assert.match(AX, /@media \(max-width:560px\)\{\.av-taslak-ad\{-webkit-line-clamp:3;line-clamp:3\}\}/, 'dar ekranda 80 karakterlik ad sözcük ortasında kesilmez');
  assert.match(AX, /\.av-proje--tiksiz \.av-proje-ikincil\{flex:1 1 100%\}/);
  assert.match(AX, /\.av-proje--tiksiz \.av-proje-ikincil>\.btn:first-child\{margin-inline-start:calc\(0% - var\(--s2b\) - 1px\)\}/, 'hayalet yazısı birincilin sol kenarıyla hizalı');
  assert.ok(!CSS.includes('.av-begeni-alt') && !CSS.includes('.av-begeniler .btn'), 'kullanılmayan ve ezilen kurallar yok');
  assert.ok(!ARS.includes('"Taslak aç"'));
});

test('AX16 inceleme 5: Beğeniyi kaldır sonrası odak sonraki (yoksa önceki) satırın ilk düğmesine, liste boşalınca kartın h2\'sine', async () => {
  const { V, TL } = begeniKur([{ ok: true, liste: [
    { proje_id: 'birinciProje0001', baslik: 'Bir' }, { proje_id: 'ikinciProje00002', baslik: 'İki' }, { proje_id: 'ucuncuProje00003', baslik: 'Üç' },
  ], sonraki: null }, { ok: true }, { ok: true }, { ok: true }]);
  const bl = V.liste({ satir: TL.satir, yerel: () => false, benzer: () => {} });
  const sec = d.createElement('section'), h2 = d.createElement('h2'); sec.appendChild(h2); sec.appendChild(bl.kok);
  await bl.yukle(false);
  const [a, b, c] = sinifli(bl.kok, 'av-begeni'), kal = (li) => sinifli(li, 'av-begeni-kaldir')[0];
  kal(b).focus(); kal(b).click(); await bekle(); await bekle();
  assert.equal(b.hidden, true); assert.equal(d.activeElement, sinifli(c, 'av-benzer-ac')[0], 'sonraki satırın birincili');
  kal(c).focus(); kal(c).click(); await bekle(); await bekle();
  assert.equal(d.activeElement, sinifli(a, 'av-benzer-ac')[0], 'sonda: önceki görünür satır (gizli satır atlanır)');
  const dis = d.createElement('button'); dis.focus(); kal(a).click(); await bekle(); await bekle();
  assert.equal(d.activeElement, dis, 'odak başka yerdeyse dokunulmaz');
  assert.equal(a.hidden, true);
  /* liste boşalırken odak satırdaysa kartın h2'si */
  const k2 = begeniKur([{ ok: true, liste: [{ proje_id: 'tekProje00000001', baslik: 'Tek' }], sonraki: null }, { ok: true }]);
  const bl2 = k2.V.liste({ satir: k2.TL.satir, yerel: () => false, benzer: () => {} });
  const sec2 = d.createElement('section'), h22 = d.createElement('h2'); sec2.appendChild(h22); sec2.appendChild(bl2.kok);
  await bl2.yukle(false);
  const t = sinifli(bl2.kok, 'av-begeni')[0]; kal(t).focus(); kal(t).click(); await bekle(); await bekle();
  assert.equal(d.activeElement, h22);
});
