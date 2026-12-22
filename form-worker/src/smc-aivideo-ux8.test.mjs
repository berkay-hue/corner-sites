// SMC AI Video UX bölüm 8 (22.12): Önizleme + puan (B01, B09; ortak dil O4, O6, O7).
//   B09-1/3: "Bu video nasıl?" aşamalı açılım: yıldızdan önce yalnız yıldızlar; 1–3 yıldızda "Sorunlu olan", 4–5'te "İyi olan" çipleri;
//            öteki grup "…da göster" ile; seçili çipi olan grup hep görünür; not alanı çip seçilince ya da "Not ekle" ile.
//            Çip kodları ve gönderilen gövde DEĞİŞMEZ; seçili yıldız amber kalır (F13), seçili çip nötr (O6/O7).
//   B09-2:   kayıtta ara metin yok, tek duyuru "Kaydedildi." (role=status, av-puan-tamam); hata SmcAvBrif.durum kutusu
//            (sınır uyarı, arıza hata + PU-<http> kodu, geçici arızada "Tekrar dene" aynı puanı yeniden gönderir).
//   B01-2/3: yapışkan çubukta Oynat (ikon + yazı) + birincil sağa yaslı, ≤640 tek satır (Oynat yalnız ikon, durum kesilmez);
//            önizleme kontrolleri ikon düğmesi (aria-label + title): Önceki kare · Oynat · Sonraki kare · Sessiz (aria-pressed).
//   İnceleme: zorla-renkte seçili çip Highlight (nötr kuraldan sonra), basılı Sessiz nötr, ikincil ikon düğmeleri 32 px; uçuşta görünür
//            aria-hidden "Kaydediliyor…" (canlı bölge dışında), sahne oyunda aria-busy; yıldıza uyan grup DOM'da önce; Tekrar dene odağı;
//            kayıtlıya dönülünce hata kutusu kalkar; kirlenince eski "Kaydedildi." sessizce kalkar; 503 + düğmede kısa metin;
//            yükleme hatası durum kutusu; satır kipinde "Ayrıntı ekle" notu doğrudan açar.
// aivideo.js f58, aivideo.css f40, aivideo-arayuz.js f16, aivideo-puan.js f7.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya): puan childNodes, arayüz children kullanır ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), childNodes: [], className: '', id: '', _t: '', attr: {}, dinle: {}, hidden: false, parentNode: null, value: '', type: '' }); }
  get children() { return this.childNodes; }
  appendChild(x) { if (x.parentNode) x.parentNode.childNodes.splice(x.parentNode.childNodes.indexOf(x), 1); x.parentNode = this; this.childNodes.push(x); return x; }
  insertBefore(x, ref) { if (x.parentNode) x.parentNode.childNodes.splice(x.parentNode.childNodes.indexOf(x), 1); x.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(x); else this.childNodes.splice(i, 0, x); return x; }
  setAttribute(k, v) { this.attr[k] = String(v); }
  getAttribute(k) { return k in this.attr ? this.attr[k] : null; }
  removeAttribute(k) { delete this.attr[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tetikle(t, e = {}) { (this.dinle[t] || []).forEach((f) => f(e)); }
  click() { this.tetikle('click'); }
  focus() { Dugum.odak = this; }
  closest() { return null; }
  set textContent(v) { this._t = String(v); this.childNodes = []; }
  get textContent() { return this._t + this.childNodes.map((c) => c.textContent).join(''); }
  get isConnected() { return true; }
  tum(f, l = []) { this.childNodes.forEach((c) => { if (f(c)) l.push(c); c.tum(f, l); }); return l; }
  sinif(s) { return this.tum((c) => (' ' + c.className + ' ').includes(' ' + s + ' ')); }
  gorunur() { for (let n = this; n; n = n.parentNode) if (n.hidden) return false; return true; }
}
const d = { createElement: (t) => new Dugum(t), createElementNS: (_, t) => new Dugum(t) };
globalThis.document = d;

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const PU = req(KOK + 'assets/aivideo-puan.js');
const ET = req(KOK + 'assets/aivideo-puan-etiket.js');
const BR = req(KOK + 'assets/aivideo-brif.js');
const AR = req(KOK + 'assets/aivideo-arayuz.js');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), PUJS = oku('assets/aivideo-puan.js');

function saat() {
  let n = 0; const q = new Map();
  return { kur(f) { q.set(++n, f); return n; }, sil(t) { q.delete(t); }, akit() { const l = [...q.values()]; q.clear(); l.forEach((f) => f()); } };
}
const sindir = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0)); };
function ortam({ yanit = (g) => ({ s: 200, y: g.yildiz ? { ok: true, puan: g } : { ok: true, silindi: true } }), EN = false, br = BR } = {}) {
  const cagri = [];
  const w = { document: d, TextEncoder, AbortController, setTimeout: () => 0, clearTimeout() {},
    fetch(url, o) { const g = JSON.parse(o.body); cagri.push(g); const r = yanit(g); if (r === 'ag') return Promise.reject(new TypeError('x')); return Promise.resolve({ status: r.s, json: () => Promise.resolve(r.y) }); } };
  const Z = saat();
  return { P: PU.kur({ w, d, api: 'https://api.ornek.test', jeton: () => 't', EN, E: ET, BR: br, zaman: Z }), Z, cagri };
}
const gruplar = (K) => K.kok.sinif('av-puan-grup');
const gorunenGrup = (K) => gruplar(K).filter((g) => g.gorunur()).map((g) => g.childNodes[0].textContent);
const durumK = (K) => K.kok.sinif('av-puan-durum')[0];

test('B09-1: yıldızdan önce yalnız yıldızlar; 1–3 yıldızda sorunlar, 4–5 iyi olanlar; not kapalı, "Not ekle" görünür', () => {
  const { P } = ortam();
  const K = P.kart({ hedef: 'film', pid: () => 5 });
  const ek = K.kok.sinif('av-puan-ek')[0];
  assert.equal(ek.hidden, true, 'yıldızdan önce çip/not yok');
  for (const [n, beklenen] of [[1, ['Sorunlu olan']], [2, ['Sorunlu olan']], [3, ['Sorunlu olan']], [4, ['İyi olan']], [5, ['İyi olan']]]) {
    K.goster({ yildiz: n, etiketler: [], not: '' });
    assert.equal(ek.hidden, false);
    assert.deepEqual(gorunenGrup(K), beklenen, n + ' yıldız');
    assert.equal(K.notKap.hidden, true, 'not alanı kapalı');
    assert.equal(K.notEkle.hidden, false); assert.equal(K.notEkle.textContent, 'Not ekle');
    assert.equal(K.diger.hidden, false);
    assert.equal(K.diger.textContent, n <= 3 ? 'İyi olanları da göster' : 'Sorunları da göster');
  }
  // 16 çipin hepsi DOM'da (kodlar aynı); 4 yıldızda görünen yalnız 6 olumlu
  assert.equal(K.C.dugmeler.length, ET.hedefIcin('film').length);
  K.goster({ yildiz: 4, etiketler: [], not: '' });
  assert.equal(K.C.dugmeler.filter((b) => b.gorunur()).length, ET.hedefIcin('film').filter((x) => x.yon === 'arti').length);
  // istem kartı da aynı (2 olumlu, 4 olumsuz)
  const I = P.kart({ hedef: 'istem', pid: () => 5 });
  I.goster({ yildiz: 2, etiketler: [], not: '' });
  assert.deepEqual(gorunenGrup(I), ['Sorunlu olan']);
  // EN
  const E = ortam({ EN: true }).P.kart({ hedef: 'film', pid: () => 5 });
  E.goster({ yildiz: 5, etiketler: [], not: '' });
  assert.deepEqual(gorunenGrup(E), ['What worked']);
  assert.equal(E.diger.textContent, 'Show what didn\'t work too'); assert.equal(E.notEkle.textContent, 'Add a note');
  E.goster({ yildiz: 1, etiketler: [], not: '' });
  assert.equal(E.diger.textContent, 'Show what worked too');
});

test('B09-3: çip seçilince not açılır; "Not ekle" notu açıp odaklar; "…da göster" öteki grubu açar ve ilk çipine odaklar', () => {
  const { P } = ortam();
  const K = P.kart({ hedef: 'film', pid: () => 5 });
  K.Y.dugmeler[1].click();   // 2 yıldız
  const sorun = K.C.dugmeler.find((b) => b.getAttribute('data-yon') === 'eksi' && b.gorunur());
  sorun.click();
  assert.equal(K.notKap.hidden, false, 'çip seçilince not açılır'); assert.equal(K.notEkle.hidden, true);
  sorun.click();
  assert.equal(K.notKap.hidden, true, 'çip bırakılınca boş not yeniden kapanır');
  K.notEkle.click();
  assert.equal(K.notKap.hidden, false); assert.equal(Dugum.odak, K.not, 'odak not alanında');
  K.diger.click();
  assert.deepEqual(gorunenGrup(K), ['Sorunlu olan', 'İyi olan'], 'inceleme 5: yıldıza uyan grup önce, açılan grup tetikleyicinin üstünde');
  assert.equal(K.diger.hidden, true, 'açınca düğme kalkar');
  assert.equal(Dugum.odak.getAttribute('data-yon'), 'arti', 'odak yeni açılan grubun ilk çipinde');
  // yıldız silinince aşamalar sıfırlanır
  K.Y.dugmeler[1].click();
  assert.equal(K.Y.oku(), 0);
  K.Y.dugmeler[4].click();
  assert.deepEqual(gorunenGrup(K), ['İyi olan']); assert.equal(K.notKap.hidden, true);
});

test('B09-1: seçili çipi olan grup yıldız değişse de görünür (gönderilen etiket gizli kalmaz); yazılı not açık kalır; gövde aynı', async () => {
  const { P, Z, cagri } = ortam();
  const K = P.kart({ hedef: 'film', pid: () => 9 });
  K.Y.dugmeler[4].click();
  K.C.dugmeler.find((b) => b.getAttribute('data-kod') === 'renk_guzel').click();
  K.Y.dugmeler[1].click();   // 5 → 2 yıldız: olumlu seçili kalır
  assert.deepEqual(gorunenGrup(K), ['Sorunlu olan', 'İyi olan']);
  assert.equal(K.diger.hidden, true);
  K.C.dugmeler.find((b) => b.getAttribute('data-kod') === 'metin_kucuk').click();
  K.not.value = 'Yazılar küçük'; K.not.tetikle('input');
  K.kaydet.click(); await sindir(); Z.akit(); await sindir();
  assert.deepEqual(cagri[cagri.length - 1], { mod: 'puan', proje_id: 9, hedef: 'film', yildiz: 2, etiketler: ['renk_guzel', 'metin_kucuk'], not: 'Yazılar küçük' });
  // kayıtlı puan sunucudan gelir: çipli grup + not görünür
  const K2 = P.kart({ hedef: 'film', pid: () => 9 });
  K2.yaz({ yildiz: 5, etiketler: ['bos_kare'], not: 'boş kare var' });
  assert.deepEqual(gorunenGrup(K2), ['İyi olan', 'Sorunlu olan']);
  // gönderilen etiket sırası DOM sırasından bağımsız (seçim sırası)
  assert.deepEqual(K2.C.oku(), ['bos_kare']);
  assert.equal(K2.notKap.hidden, false);
  // sıfırla: her şey kapanır
  K2.sifirla();
  assert.equal(K.kok.sinif('av-puan-ek')[0].hidden, false); assert.equal(K2.kok.sinif('av-puan-ek')[0].hidden, true);
  K2.goster({ yildiz: 4, etiketler: [], not: '' });
  assert.deepEqual(gorunenGrup(K2), ['İyi olan']); assert.equal(K2.notKap.hidden, true);
});

test('B09-2: kayıtta ara metin yok; tek duyuru "Kaydedildi." (role=status, başarı biçimi); sil "Puan silindi." biçimsiz', async () => {
  const { P, Z } = ortam({ yanit: (g) => ({ s: 200, y: g.yildiz ? { ok: true } : { ok: true, silindi: true } }) });
  const K = P.kart({ hedef: 'film', pid: () => 4 });
  const D = durumK(K);
  assert.equal(D.getAttribute('role'), 'status'); assert.equal(D.tagName, 'DIV');
  K.Y.dugmeler[3].click(); Z.akit();
  assert.equal(D.textContent, '', 'uçuşta ara metin yok');
  assert.equal(K.kaydet.getAttribute('aria-busy'), 'true', 'meşgul bilgisi düğmede');
  await sindir();
  assert.equal(D.textContent, 'Kaydedildi.');
  assert.ok(D.className.includes('av-puan-tamam'));
  K.Y.dugmeler[3].click(); Z.akit(); await sindir();
  assert.equal(D.textContent, 'Puan silindi.'); assert.ok(!D.className.includes('av-puan-tamam'));
  const E = ortam({ EN: true });
  const KE = E.P.kart({ hedef: 'film', pid: () => 4 });
  KE.Y.dugmeler[0].click(); E.Z.akit(); await sindir();
  assert.equal(durumK(KE).textContent, 'Saved.');
  // sahne oyu da aynı tek metni kullanır
  const S = P.sahne({ i: 0, pid: () => 4 });
  S.up.click(); Z.akit(); await sindir();
  assert.equal(S.kok.sinif('av-puan-durum')[0].textContent, 'Kaydedildi.');
});

test('B09-2: kayıt hatası durum sözleşmesiyle: arıza hata + kod + Tekrar dene (aynı puanı yeniden gönderir); sınır uyarı, eylemsiz', async () => {
  let kez = 0;
  const { P, Z, cagri } = ortam({ yanit: () => (++kez === 1 ? { s: 503, y: { error: 'migration_pending' } } : { s: 200, y: { ok: true } }) });
  const K = P.kart({ hedef: 'film', pid: () => 3 });
  K.Y.dugmeler[3].click(); Z.akit(); await sindir();
  const D = durumK(K);
  assert.equal(K.Y.oku(), 0, 'hata: son kayıtlıya döner (F15)');
  const kutu = D.sinif('ck-uyari')[0];
  assert.ok(kutu && kutu.className.includes('ck-uyari--hata') && kutu.className.includes('av-durum'));
  assert.equal(D.sinif('ck-uyari__metin')[0].textContent, 'Puanlama şu an bakımda.', 'inceleme 7: düğme varken metinde "tekrar dene" yok');
  assert.equal(D.sinif('ck-durum__kod')[0].textContent, 'Hata kodu: PU-503');
  assert.ok(D.className.includes('av-puan-hata'));
  const td = D.sinif('ck-uyari__eylem')[0].childNodes[0];
  assert.equal(td.textContent, 'Tekrar dene'); assert.ok(td.className.includes('btn-cizgi'));
  td.click(); await sindir();
  assert.equal(cagri.length, 2); assert.equal(cagri[1].yildiz, 4, 'aynı puan yeniden gider');
  assert.equal(K.Y.oku(), 4); assert.equal(Dugum.odak, K.Y.dugmeler[3], 'odak seçili yıldızda');
  assert.equal(D.textContent, 'Kaydedildi.');
  // günlük sınır: uyarı tonu, tekrar yok, kod 429
  const L = ortam({ yanit: () => ({ s: 429, y: { error: 'daily_limit' } }) });
  const K2 = L.P.kart({ hedef: 'film', pid: () => 3 });
  K2.Y.dugmeler[2].click(); L.Z.akit(); await sindir();
  const k2 = durumK(K2).sinif('ck-uyari')[0];
  assert.ok(k2.className.includes('ck-uyari--uyari'));
  assert.equal(durumK(K2).sinif('ck-uyari__eylem').length, 0);
  assert.equal(durumK(K2).sinif('ck-durum__kod')[0].textContent, 'Hata kodu: PU-429');
  // ağ hatası: kodsuz, Tekrar dene var; EN
  const A = ortam({ EN: true, yanit: () => 'ag' });
  const K3 = A.P.kart({ hedef: 'film', pid: () => 3 });
  K3.Y.dugmeler[2].click(); A.Z.akit(); await sindir();
  assert.equal(durumK(K3).sinif('ck-durum__kod').length, 0);
  assert.equal(durumK(K3).sinif('ck-uyari__eylem')[0].childNodes[0].textContent, 'Try again');
  // SmcAvBrif yoksa düz metin (sayfa bozulmaz); sahne kartı düz metin kalır
  const Y = ortam({ br: null, yanit: () => ({ s: 503, y: { error: 'migration_pending' } }) });
  const K4 = Y.P.kart({ hedef: 'film', pid: () => 3 });
  K4.Y.dugmeler[2].click(); Y.Z.akit(); await sindir();
  assert.equal(durumK(K4).textContent, 'Puanlama şu an bakımda; birazdan tekrar dene.', 'düğmesiz düz metin öğüdü korur'); assert.equal(durumK(K4).sinif('ck-uyari').length, 0);
  const S = ortam({ yanit: () => ({ s: 503, y: { error: 'migration_pending' } }) });
  const SS = S.P.sahne({ i: 1, pid: () => 3 });
  SS.up.click(); S.Z.akit(); await sindir();
  assert.equal(SS.kok.sinif('av-puan-durum')[0].tagName, 'P'); assert.equal(SS.kok.sinif('ck-uyari').length, 0);
});

test('B01-3: ikon düğmeleri: aria-label + title, ikon SVG aria-hidden; dugmeYaz ikon ve adı birlikte değiştirir', () => {
  let n = 0;
  const b = AR.ikonDugme({ ikon: 'onceki', ad: 'Önceki kare', fn: () => n++ });
  assert.equal(b.tagName, 'BUTTON'); assert.equal(b.type, 'button');
  assert.equal(b.className, 'btn btn-cizgi btn-kucuk av-ikon-dugme');
  assert.equal(b.getAttribute('aria-label'), 'Önceki kare'); assert.equal(b.getAttribute('title'), 'Önceki kare');
  assert.equal(b.textContent, '', 'görünür metin yok');
  const s = b.childNodes[0];
  assert.equal(s.tagName, 'SVG'); assert.equal(s.getAttribute('aria-hidden'), 'true');
  assert.equal(s.childNodes[0].getAttribute('d'), 'M17 6l-8 6 8 6zM7 6v12');
  b.click(); assert.equal(n, 1);
  AR.dugmeYaz(b, 'dur', 'Duraklat');
  assert.equal(b.childNodes.length, 1); assert.equal(b.getAttribute('aria-label'), 'Duraklat'); assert.equal(b.getAttribute('title'), 'Duraklat');
  assert.equal(AR.ikonDugme({ ikon: 'oynat', ad: 'Play', sinif: 'av-oynat-ana' }).className, 'btn btn-cizgi btn-kucuk av-ikon-dugme av-oynat-ana');
  for (const ik of ['onceki', 'sonraki', 'ses', 'sessiz', 'oynat', 'dur']) assert.ok(new RegExp('\\b' + ik + ": '").test(oku('assets/aivideo-arayuz.js')), ik);
  // çubuk Oynat: ikon + görünür yazı (dar ekranda CSS gizler; ad yazıdan)
  const cb = AR.cubuk({ hedef: 'oy1' });
  assert.equal(cb.oynat.textContent, 'Oynat'); assert.equal(cb.oynat.getAttribute('aria-label'), null);
  assert.equal(cb.oynat.childNodes[0].tagName, 'SVG'); assert.equal(cb.oynat.childNodes[1].className, 'av-dugme-yazi');
  AR.dugmeYaz(cb.oynat, 'dur', 'Duraklat');
  assert.equal(cb.oynat.textContent, 'Duraklat'); assert.equal(cb.oynat.childNodes.length, 2);
  assert.equal(AR.cubuk({ EN: true }).oynat.textContent, 'Play');
});

test('B01-2/3 bağlantı: aivideo.js kontrolleri ikon düğmesi, sıra Önceki · Oynat · Sonraki · Sessiz; guncelle iki Oynat\'ı birlikte yazar; ≤889 satır', () => {
  assert.ok(JS.split('\n').length <= 889, 'aivideo.js satır ' + JS.split('\n').length);
  for (const s of [
    "var oynat=AR.ikonDugme({ikon:'oynat',ad:T('Oynat','Play'),sinif:'av-oynat-ana',fn:function(){dokun()}});",
    "var sus=AR.ikonDugme({ikon:'ses',ad:T('Sessiz','Mute'),fn:function(){var v=sus.getAttribute('aria-pressed')!=='true';sus.setAttribute('aria-pressed',String(v));AR.dugmeYaz(sus,v?'sessiz':'ses',T('Sessiz','Mute'));",
    "var geriK=AR.ikonDugme({ikon:'onceki',ad:T('Önceki kare','Previous frame'),fn:function(){adimAt(-1)}}),ileriK=AR.ikonDugme({ikon:'sonraki',ad:T('Sonraki kare','Next frame'),fn:function(){adimAt(1)}});",
    'kont.appendChild(geriK);kont.appendChild(oynat);kont.appendChild(ileriK);kont.appendChild(sus);',
    "AR.dugmeYaz(oynat,ik,m);AR.dugmeYaz(cb.oynat,ik,m)",
  ]) assert.ok(JS.includes(s), s);
  assert.ok(!JS.includes("oynat.textContent=cb.oynat.textContent"), 'eski metin yazımı kalktı');
  assert.ok(!/dugme\(T\('(Önceki kare|Sonraki kare|Sessiz)'/.test(JS), 'eşit metin düğmeleri kalktı');
  // sayfadaki tek data-ck-birincil kuralına dokunulmadı: çubuk Oynat ikincil
  assert.ok(!/av-cubuk-oynat[^']*data-ck-birincil/.test(oku('assets/aivideo-arayuz.js')));
});

test('CSS UX bölüm 8: dosya sonunda; birincil sağa yaslı, ≤640 tek satır; not/araç [hidden]; çip nötr, yıldız amber; yalnız token', () => {
  const i = CSS.indexOf('/* ---------- UX bölüm 8');
  assert.ok(i > CSS.indexOf('/* ---------- UX bölüm 15'), 'dosyanın sonunda');
  /* bölüm 3 (UX bölüm 3) sonradan dosya sonuna eklendi: blok bir sonraki bölüm başlığında biter */
  const j = CSS.indexOf('/* ---------- UX bölüm', i + 10), B = CSS.slice(i, j > i ? j : undefined);
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|z-index|!important/.test(B));
  assert.match(B, /\.av-cubuk \.av-cubuk-oynat\{margin-inline-start:auto\}/);
  const m = B.slice(B.indexOf('@media (max-width:640px)'));
  assert.match(m, /\.av-cubuk\{flex-wrap:nowrap\}/);
  assert.match(m, /\.av-cubuk:has\(>\.av-disa-ilerleme:not\(\[hidden\]\)\)\{flex-wrap:wrap\}/, 'dışa aktarma sürerken ilerleme kendi satırına (bölüm 12)');
  assert.match(m, /\.av-cubuk \.av-cubuk-durum\{flex:1 1 0\}/);
  assert.match(m, /\.av-cubuk \.av-cubuk-oynat \.av-dugme-yazi\{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset\(50%\)/);
  assert.ok(!/av-cubuk-durum\{[^}]*(text-overflow|nowrap)/.test(B), 'durum metni kesilmez (puan turu 2)');
  assert.match(B, /\.av-puan-arac\[hidden\],\.av-puan-arac>\[hidden\],\.av-puan-not\[hidden\]\{display:none\}/);
  assert.match(B, /\.av-puan-cip\[aria-pressed="true"\]\{background:var\(--ck-surface-3\);border-color:var\(--ink\)/);
  assert.match(B, /\.btn\.av-ikon-dugme\{[^}]*inline-size:var\(--kontrol-k\)/);
  assert.match(B, /forced-colors/);
  // inceleme 1: zorla-renkte seçili çip Highlight; nötr çip kuralından SONRA (aynı özgüllükte ezilmesin)
  const fc = B.lastIndexOf('@media (forced-colors:active){');
  assert.ok(fc > B.indexOf('.av-puan-cip[aria-pressed="true"]{background:var(--ck-surface-3)'), 'forced-colors çip kuralı nötr kuraldan sonra');
  assert.ok(fc > B.indexOf('.av-kontrol .btn.av-ikon-dugme[aria-pressed="true"]{background:var(--ck-surface-3)'));
  assert.match(B.slice(fc), /\.av-kontrol \.btn\.av-ikon-dugme\[aria-pressed="true"\],\.btn\.av-ikon-dugme\[aria-pressed="true"\],\.av-puan-cip\[aria-pressed="true"\]\{border-color:Highlight;color:Highlight\}/);
  // inceleme 3/10: basılı Sessiz nötr (amber değil), ikincil ikon düğmeleri 32 px (--kontrol)
  assert.match(B, /\.av-kontrol \.btn\.av-ikon-dugme\[aria-pressed="true"\]\{background:var\(--ck-surface-3\);border-color:var\(--ink\)/);
  assert.match(B, /\.av-kontrol \.btn\.av-ikon-dugme:not\(\.av-oynat-ana\)\{inline-size:var\(--kontrol\);min-inline-size:var\(--kontrol\);min-height:var\(--kontrol\)\}/);
  assert.match(B, /\.av-puan-kayit\[hidden\]\{display:none\}/);
  assert.match(CSS, /\.av-puan-y\[data-dolu="1"\]\{color:var\(--accent-strong\)\}/, 'seçili yıldız amber kalır (F13)');
  // başarı satırı Yorumu kaydet görünürken görsel gizli, display:none değil (duyuru kalır)
  assert.match(B, /\.av-puan-kaydet:not\(\[hidden\]\)\)>\.av-puan-tamam\{position:absolute/);
  assert.ok(!/av-puan-tamam\{display:none/.test(B));
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\.style\./.test(PUJS));
});

test('?v: aivideo.js f58, aivideo.css f40, aivideo-arayuz.js f16, aivideo-puan.js f7 (TR + EN); eski sürüm yok; etiket kataloğu f1', () => {
  for (const h of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(h);
    for (const s of ['/assets/aivideo.js?v=f60"', '/assets/aivideo.css?v=f42"', '/assets/aivideo-arayuz.js?v=f16"', '/assets/aivideo-puan.js?v=f7"', '/assets/aivideo-puan-etiket.js?v=f1"']) assert.equal(H.split(s).length - 1, 1, h + ' ' + s);
    for (const s of ['aivideo.js?v=f56"', 'aivideo.js?v=f57"', 'aivideo.css?v=f38"', 'aivideo.css?v=f39"', 'aivideo-arayuz.js?v=f14"', 'aivideo-arayuz.js?v=f15"', 'aivideo-puan.js?v=f5"', 'aivideo-puan.js?v=f6"']) assert.ok(!H.includes(s), h + ' eski ' + s);
    assert.ok(H.indexOf('/assets/aivideo-arayuz.js?v=f16') < H.indexOf('/assets/aivideo-puan.js?v=f7') && H.indexOf('/assets/aivideo-puan.js?v=f7') < H.indexOf('/assets/aivideo-brif.js?v=') && H.indexOf('/assets/aivideo-brif.js?v=') < H.indexOf('/assets/aivideo.js?v=f60'), h + ' sıra');
  }
});

test('inceleme 2: uçuşta görünür "Kaydediliyor…" yalnız Yorumu kaydet gizliyken, aria-hidden ve canlı bölge dışında; sahne oyunda aria-busy', async () => {
  const { P, Z } = ortam();
  const K = P.kart({ hedef: 'film', pid: () => 4 });
  const ks = K.kok.sinif('av-puan-kayit')[0], D = durumK(K);
  assert.ok(ks && ks.hidden, 'başta gizli'); assert.equal(ks.getAttribute('aria-hidden'), 'true');
  assert.ok(!ks.tum(() => true).includes(D) && ks.parentNode === K.kok && !D.tum(() => true).includes(ks), 'durum kabının dışında');
  K.Y.dugmeler[3].click(); Z.akit();
  assert.equal(ks.hidden, false, 'yalnız yıldız (düğme gizli): görünür meşgul bilgisi');
  assert.equal(ks.textContent, 'Kaydediliyor…'); assert.equal(D.textContent, '', 'duyuru yok');
  await sindir();
  assert.equal(ks.hidden, true); assert.equal(D.textContent, 'Kaydedildi.');
  // Yorumu kaydet görünürken bilgi düğmede: işaret gizli kalır
  K.notEkle.click(); K.not.value = 'iyi'; K.not.tetikle('input');
  K.kaydet.click(); Z.akit();
  assert.equal(K.kaydet.textContent, 'Kaydediliyor…'); assert.equal(ks.hidden, true);
  await sindir();
  // sahne
  const S = P.sahne({ i: 2, pid: () => 4 });
  const sk = S.kok.sinif('av-puan-kayit')[0];
  S.up.click(); Z.akit();
  assert.equal(S.up.getAttribute('aria-busy'), 'true'); assert.equal(S.dn.getAttribute('aria-busy'), 'true'); assert.equal(sk.hidden, false);
  await sindir();
  assert.equal(S.up.getAttribute('aria-busy'), null); assert.equal(sk.hidden, true);
  assert.equal(S.kok.sinif('av-puan-durum')[0].textContent, 'Kaydedildi.');
  assert.equal(ortam({ EN: true }).P.kart({ hedef: 'film', pid: () => 4 }).kok.sinif('av-puan-kayit')[0].textContent, 'Saving…');
});

test('inceleme 4/6: Tekrar dene odağı yorum kaydında düğmede; kayıtlıya dönülünce hata kutusu kalkar; kirlenince eski "Kaydedildi." sessizce kalkar', async () => {
  let kez = 0;
  const { P, Z, cagri } = ortam({ yanit: (g) => (++kez === 2 ? { s: 500, y: { error: 'x' } } : { s: 200, y: { ok: true, puan: g } }) });
  const K = P.kart({ hedef: 'film', pid: () => 6 });
  const D = durumK(K);
  K.Y.dugmeler[1].click(); Z.akit(); await sindir();
  assert.equal(D.textContent, 'Kaydedildi.');
  K.C.dugmeler.find((b) => b.getAttribute('data-yon') === 'eksi' && b.gorunur()).click();
  assert.equal(D.textContent, '', 'kirlenince eski başarı metni kalkar');
  K.kaydet.click(); await sindir();
  assert.equal(D.sinif('ck-durum__kod')[0].textContent, 'Hata kodu: PU-500');
  D.sinif('ck-uyari__eylem')[0].childNodes[0].click(); await sindir();
  assert.equal(cagri.length, 3); assert.deepEqual(cagri[2].etiketler.length, 1);
  assert.equal(Dugum.odak, K.kaydet, 'odak Yorumu kaydet düğmesinde (yıldıza zıplamaz)');
  assert.equal(D.textContent, 'Kaydedildi.');
  // kayıtlıya dönüş: hata kutusu kalkar
  let k2 = 0;
  const H = ortam({ yanit: (g) => (++k2 === 2 ? { s: 500, y: { error: 'x' } } : { s: 200, y: { ok: true, puan: g } }) });
  const K2 = H.P.kart({ hedef: 'film', pid: () => 6 });
  K2.Y.dugmeler[4].click(); H.Z.akit(); await sindir();
  const cip = K2.C.dugmeler.find((b) => b.getAttribute('data-yon') === 'arti' && b.gorunur());
  cip.click(); K2.kaydet.click(); await sindir();
  assert.equal(durumK(K2).sinif('ck-uyari').length, 1);
  cip.click();   // kayıtlı hale döndü
  durumK(K2).sinif('ck-uyari__eylem')[0].childNodes[0].click(); await sindir();
  assert.equal(H.cagri.length, 2, 'eşit: istek gitmez'); assert.equal(durumK(K2).textContent, '', 'işlevsiz Tekrar dene kalmaz');
});

test('inceleme 8/9: yükleme hatası durum kutusunda (kod, eylemsiz); satır kipinde "Ayrıntı ekle" notu doğrudan açar', async () => {
  const { P } = ortam({ yanit: () => ({ s: 503, y: { error: 'migration_pending' } }) });
  const Dp = P.depo({ pid: 8 });
  await Dp.yukle();
  const D = durumK(Dp.film);
  assert.equal(D.sinif('ck-uyari').length, 1); assert.equal(D.sinif('ck-durum__kod')[0].textContent, 'Hata kodu: PU-503');
  assert.equal(D.sinif('ck-uyari__eylem').length, 0);
  const S = ortam().P.kart({ hedef: 'istem', satir: true, pid: () => null });
  S.Y.dugmeler[3].click();
  assert.equal(S.notKap.hidden, true); assert.equal(S.notEkle.hidden, false);
  const ay = S.kok.sinif('av-puan-ayrinti')[0];
  ay.open = true; ay.tetikle('toggle');
  assert.equal(S.notKap.hidden, false, 'not doğrudan görünür'); assert.equal(S.notEkle.hidden, true);
  S.sifirla(); S.Y.dugmeler[3].click();
  assert.equal(S.notKap.hidden, true, 'sıfırlanınca yeniden aşamalı');
});
