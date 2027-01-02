// SMC AI Video AX6 (23.12, YOL av2ux "AX6 [A] Paylaşım tek yerde: kart düzenleyiciye, çubuk 'Videoyu indir' olur"):
//   A 8.1: #av-paylas HTML'den kalktı; aivideo-paylas.js (SmcAvPaylas, eski aivideo.js PY) bölümü kurar, aivideo.js onu düzenleyicinin
//          sağ sütununa önizlemenin hemen altına (kalite kontrolünden önce) koyar. Dışa aktarım bitince odak karta; 4 yol tek role=group,
//          ilk öğe "Videoyu indir"; "seçenekler sayfanın altında" cümlesi ve düğmesi kalktı.
//   A 8.2: geçerli dışa aktarımda yapışkan çubuk "Paylaş" (ikincil, kartı açar) + "Videoyu indir" (birincil); düzenleme (bayat) ya da yeni
//          dışa aktarım çubuğu "Videoyu dışa aktar"a döndürür. Sonuçtaki "Videoyu indir" ikincil (sayfada tek amber).
//   A 8.3: kartta tek açıklama cümlesi; hesap bağlama satırı yalnız hesap bağlı değilken (GET /app/connections).
// İnceleme (AX6): 1 dar çubuk sarar, 2 Klibi değiştir dosyayı eskitir, 3 Editör'e aktarımda odak sonuçta, 4 yayın kartı yol seçilince kurulur,
//   5 bayat kartın cümlesini de değiştirir, 7 sekmeye dönünce hesap satırı yeniden kurulur, 9 bileşen yoksa yollar aria-disabled.
// ?v: aivideo.js f70, aivideo.css f50, aivideo-arayuz.js f20, aivideo-paylas.js f2 (yeni).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), SRC = oku('assets/aivideo-paylas.js'), ARS = oku('assets/aivideo-arayuz.js');
const TR = oku('ai-video.html'), EN = oku('en/ai-video.html');
const PS = req(KOK + 'assets/aivideo-paylas.js');

class Dugum {
  constructor(ad, doc) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', _yazi: '', attrs: {}, hidden: false, parentNode: null, on: {}, doc, id: '' }); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); const i = ref ? this.children.indexOf(ref) : -1; c.parentNode = this; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return e === this.doc.body; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.on[t] ||= []).push(f); }
  click() { (this.on.click || []).forEach((f) => f({})); this.tiklandi = (this.tiklandi || 0) + 1; }
  focus() { this.doc.activeElement = this; }
  scrollIntoView(o) { this.kaydi = o || true; }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
}
function belge() {
  const d = { activeElement: null, visibilityState: 'visible', on: {}, createElement: (ad) => new Dugum(ad, d), createElementNS: (_n, ad) => new Dugum(ad, d), createTextNode: (t) => { const x = new Dugum('#text', d); x._yazi = String(t); return x; }, addEventListener(t, f) { (d.on[t] ||= []).push(f); } };
  d.body = new Dugum('body', d); return d;
}
const bekle = () => new Promise((r) => setTimeout(r, 0));
/* fetch saplaması: GET /app/connections; yanit: dizi (bağlı kanallar), 'hata' (500) ya da 'red' (ağ) */
function kur({ jeton = 'tok', yanit = [], EN: en = false } = {}) {
  const d = belge(), istek = [];
  const w = { fetch: (u, o) => { istek.push({ u, o }); if (yanit === 'red') return Promise.reject(new Error('ag')); if (yanit === 'hata') return Promise.resolve({ ok: false, json: async () => ({}) });
    return Promise.resolve({ ok: true, json: async () => ({ ok: true, connections: yanit.map((p) => ({ platform: p, status: 'connected' })).concat([{ platform: 'linkedin', status: 'connected' }, { platform: 'youtube', status: 'available' }]) }) }); } };
  const PY = PS.kur({ d, w, EN: en, AZ: true, jeton: () => jeton, api: 'https://api.test' });
  d.body.appendChild(PY.kok);
  const dis = d.createElement('button'); dis.attrs = {}; d.body.appendChild(dis);
  const cb = { kayit: [], indir(x) { this.kayit.push(['indir', x]); }, disa() { this.kayit.push(['disa']); } };
  const sec = (f) => PY.kok.hepsi(f);
  return { d, w, PY, dis, cb, istek, sec };
}

test('A 8.1 bölüm: JS kurar; kimlikler ve gizli başlangıç; HTML iskeleti iki dilde yok, aivideo-paylas.js aivideo.js’ten önce', () => {
  const { PY } = kur();
  const s = PY.kok;
  assert.equal(s.tagName, 'SECTION'); assert.equal(s.className, 'ck-kart av-kart av-paylas'); assert.equal(s.id, 'av-paylas'); assert.equal(s.hidden, true);
  assert.equal(s.getAttribute('aria-labelledby'), 'h-av-paylas');
  const [h, ac, dr, kart] = s.children;
  assert.equal(h.tagName, 'H2'); assert.equal(h.id, 'h-av-paylas'); assert.equal(h.tabIndex, -1); assert.equal(h.textContent, 'Paylaş veya planla');
  assert.equal(ac.className, 'av-yazi av-py-acik'); assert.equal(dr.id, 'av-paylas-durum'); assert.equal(kart.id, 'av-paylas-kart'); assert.equal(kart.className, 'av-yy-kart');
  assert.equal(PS.kur({ d: belge(), w: {}, EN: true }).kok.children[0].textContent, 'Share or schedule');
  for (const [ad, H] of [['tr', TR], ['en', EN]]) {
    assert.ok(!H.includes('av-paylas'), ad + ': bölüm HTML’de değil');
    const p = H.indexOf('<script src="/assets/aivideo-paylas.js?v=f2" defer></script>\n<script src="/assets/aivideo.js?v=f103" defer></script>');
    assert.ok(p > 0, ad + ': paylas aivideo.js’in hemen önünde');
    assert.ok(H.indexOf('/assets/studyo-kurgu-yayin.js?v=') < p, ad + ': SmcYayin önce');
    assert.equal(H.split('aivideo-paylas.js').length - 1, 1, ad);
  }
});

test('A 8.1 yerleşim: kart .av-duzen’de önizlemenin hemen ardından (dar ekranda doğrudan altında; genişte sağ sütunda py alanı, kalite kontrolünden önce); düzenleyici değişince gizlenir; modül yoksa PY null', () => {
  assert.ok(JS.includes("var PY=w.SmcAvPaylas&&typeof w.SmcAvPaylas.kur==='function'?w.SmcAvPaylas.kur({d:d,w:w,EN:EN,AZ:AZ,jeton:oturumJeton,api:API}):null;function bayat(){if(PY)PY.bayat()}"));
  assert.ok(JS.includes('duz.appendChild(on);/* AX6 (A 8.1): paylaş kartı önizlemenin hemen altında (dar ekranda doğrudan; genişte sağ sütunda, kalite kontrolünden önce: ızgara alanı py) */if(PY)duz.appendChild(PY.kok);duz.appendChild(sol);duz.appendChild(sag);'));
  assert.ok(JS.includes('kal.appendChild(kalE);sag.appendChild(kal);') && !JS.includes('sag.appendChild(PY.kok)'), 'kalite kontrolü sağ sütunun başında kalır');
  assert.ok(JS.indexOf('if(PY)duz.appendChild(PY.kok)') < JS.indexOf('duz.appendChild(cb.kok)'), 'yapışkan çubuk .av-duzen’in son çocuğu kalır');
  const i = CSS.indexOf('/* ---------- AX6 (YOL av2ux'), blok = CSS.slice(i);
  assert.ok(blok.includes('@media (min-width:1024px){\n  .av-duzen{grid-template-rows:auto auto 1fr auto;grid-template-areas:"sol on" "sol py" "sol sag" "cubuk cubuk"}\n  .av-duzen>.av-paylas{grid-area:py}\n}'), 'genişte sağ sütun: önizleme → kart → kalite/sahneler');
  assert.ok(CSS.indexOf('grid-template-areas:"sol on" "sol sag" "cubuk cubuk"') < i, 'F8d ızgarası yerinde, AX6 sonda ezer');
  assert.ok(JS.includes("if(PY)PY.bos();alan.textContent='';fn(alan);"), 'ekran değişince kart gizlenir ve sökülür');
  assert.ok(!/getElementById\('(h-)?av-paylas/.test(JS), 'aivideo.js HTML iskeleti aramaz');
});

test('A 8.1 + A 8.3 hazır: tek açıklama cümlesi, 4 yol tek role=group (ilk "Videoyu indir"), not cümlesi yok; yol dışa aktarı başlatır', () => {
  const { PY, dis, sec, cb } = kur();
  PY.cubuk(cb); PY.hazir(dis);
  assert.equal(PY.kok.hidden, false);
  assert.equal(PY.kok.children[1].textContent, 'İndir, şimdi yayınla ya da 6 güne kadar planla; önce video bu cihazda hazırlanır.');
  const g = sec((x) => x.getAttribute('role') === 'group');
  assert.equal(g.length, 1, 'tek grup');
  assert.equal(g[0].getAttribute('aria-label'), 'Paylaşım yolu');
  assert.deepEqual(g[0].children.map((x) => x.textContent), ['Videoyu indir', 'Şimdi yayınla', 'Planla', 'Hızlı paylaş']);
  assert.ok(g[0].children.every((x) => x.className.startsWith('btn btn-cizgi') && !x.hasAttribute('data-birincil')), 'kartta amber yok');
  const p = sec((x) => x.tagName === 'P' && !x.hidden && x.textContent);
  assert.deepEqual(p.map((x) => x.textContent), ['İndir, şimdi yayınla ya da 6 güne kadar planla; önce video bu cihazda hazırlanır.'], 'kartta tek görünür cümle');
  assert.deepEqual(cb.kayit, [['disa']], 'hazırda çubuk "Videoyu dışa aktar"');
  g[0].children[2].click(); assert.equal(dis.tiklandi, 1, '"Planla" dışa aktar düğmesine tıklar');
  const E = kur({ EN: true }); E.PY.hazir(E.dis);
  assert.equal(E.PY.kok.children[1].textContent, 'Download, publish now or schedule up to 6 days ahead; the video is prepared on this device first.');
  assert.deepEqual(E.sec((x) => x.getAttribute('role') === 'group')[0].children.map((x) => x.textContent), ['Download video', 'Publish now', 'Schedule', 'Quick share']);
});

test('A 8.3 hesap satırı: oturum yoksa giriş (yeni sekme); hesap bağlıysa yok; bağlı değilse var; okunamazsa yok; sekmeye dönünce yeniden okunur', async () => {
  const satir = (o) => o.sec((x) => x.className === 'ipucu av-py-bag')[0];
  let o = kur({ jeton: null }); o.PY.hazir(o.dis); await bekle();
  let s = satir(o); assert.equal(s.hidden, false); assert.ok(s.textContent.startsWith('Yayınlamak ve planlamak için giriş yap'));
  assert.equal(s.children[0].getAttribute ? s.children[0].target : null, '_blank'); assert.equal(s.children[0].rel, 'noopener'); assert.equal(o.istek.length, 0, 'oturumsuz istek yok');
  o = kur({ yanit: ['instagram'] }); o.PY.hazir(o.dis); s = satir(o); assert.equal(s.hidden, true, 'okunana kadar gizli (yanıp sönmez)'); await bekle(); await bekle();
  assert.equal(s.hidden, true, 'Instagram bağlı: satır yok');
  assert.equal(o.istek[0].u, 'https://api.test/app/connections'); assert.equal(o.istek[0].o.headers.Authorization, 'Bearer tok'); assert.equal(o.istek[0].o.credentials, 'omit');
  o.PY.video({ url: 'blob:x', ad: 'v.mp4', kur: null }); await bekle(); await bekle();
  assert.equal(o.istek.length, 1, 'sayfa başına bir kez okunur');
  o = kur({ yanit: [] }); o.PY.hazir(o.dis); await bekle(); await bekle(); s = satir(o);
  assert.equal(s.hidden, false, 'LinkedIn bağlı ama AI Video kanalı yok: satır görünür');
  assert.ok(s.textContent.startsWith('Otomatik paylaşım ve planlama için Instagram, TikTok ya da YouTube hesabını bağla (yeni sekmede açılır):'));
  assert.equal(s.children[0].href, '/hesap/baglantilar'); assert.equal(s.children[0].target, '_blank');
  for (const y of ['hata', 'red']) { const x = kur({ yanit: y }); x.PY.hazir(x.dis); await bekle(); await bekle(); assert.equal(satir(x).hidden, true, y + ': okunamazsa satır yok'); }
  // yeni sekmede hesap bağlandı → sekmeye dönüş: yeniden okunur, satır kalkar
  const z = kur({ yanit: [] }); z.PY.hazir(z.dis); await bekle(); await bekle(); assert.equal(satir(z).hidden, false);
  z.w.fetch = () => Promise.resolve({ ok: true, json: async () => ({ connections: [{ platform: 'tiktok', status: 'connected' }] }) });
  z.d.on.visibilitychange.forEach((f) => f()); await bekle(); await bekle();
  assert.equal(satir(z).hidden, true);
  assert.equal(PS.bagliMi(null), null); assert.equal(PS.bagliMi({ connections: [{ platform: 'youtube', status: 'error' }] }), false); assert.equal(PS.bagliMi({ connections: [{ platform: 'youtube', status: 'connected' }] }), true);
});

test('A 8.1 video: "Videon hazır" tek cümle, indir bağlantısı grubun ilk öğesi; yayın kartı ilk yol seçiminde kurulur (inceleme 4); bileşen yoksa uyarı kartta; git() kartı görünür alana alır ve başlığa odaklanır', async () => {
  const { PY, dis, sec, d } = kur({ yanit: ['youtube'] });
  PY.hazir(dis); PY.isliyor();
  let kapandi = 0, kuruldu = 0; const yolS = [];
  PY.video({ url: 'blob:v1', ad: 'rapor.mp4', kur: (host) => { kuruldu++; return Promise.resolve({ yol: (y) => yolS.push(y), kapat: () => kapandi++, host }); } });
  await bekle(); await bekle();
  assert.equal(PY.kok.children[1].textContent, 'Videon hazır: indir, şimdi yayınla ya da 6 güne kadar planla.');
  assert.equal(kuruldu, 0, 'yol seçilmeden yayın kartı (kanallar, açıklama, Yayınla) kurulmaz: önizlemenin altı kısa kalır');
  const g = sec((x) => x.getAttribute('role') === 'group')[0];
  assert.equal(g.children[0].tagName, 'A'); assert.equal(g.children[0].href, 'blob:v1'); assert.equal(g.children[0].download, 'rapor.mp4'); assert.equal(g.children[0].textContent, 'Videoyu indir');
  g.children[1].click(); g.children[2].click();
  assert.equal(sec((x) => x.textContent === 'Paylaşım kartı hazırlanıyor…').length, 1, 'kurulurken tek bekleme cümlesi');
  await bekle(); await bekle(); await bekle();
  assert.equal(kuruldu, 1, 'kart bir kez kurulur'); assert.deepEqual(yolS, ['plan'], 'kurulurken son seçilen yol açılır');
  g.children[3].click(); assert.deepEqual(yolS, ['plan', 'hizli'], 'kart varken yol doğrudan karta gider');
  assert.equal(sec((x) => x.textContent === 'Paylaşım kartı hazırlanıyor…').length, 0, 'kart gelince bekleme cümlesi kalkar');
  assert.equal(sec((x) => x.className === 'ipucu av-py-bag')[0], PY.kok.children[2].children[PY.kok.children[2].children.length - 1], 'hesap satırı kartın sonunda kalır');
  PY.git();
  assert.deepEqual(PY.kok.kaydi, { block: 'start', behavior: 'auto' }); assert.equal(d.activeElement, PY.kok.children[0], 'odak kart başlığında');
  const o = kur(); o.PY.hazir(o.dis); o.PY.video({ url: 'blob:v2', ad: 'x.mp4', kur: null }); await bekle(); await bekle();
  const u = o.sec((x) => x.className === 'not not-uyari')[0];
  assert.equal(u.textContent, 'Paylaşım bileşeni yüklenemedi; videoyu indirip elle paylaşabilirsin.');
  const og = o.sec((x) => x.getAttribute('role') === 'group')[0];
  assert.ok(og.children.slice(1).every((b) => b.getAttribute('aria-disabled') === 'true' && b.getAttribute('aria-describedby') === u.id), 'inceleme 9: üç yol devre dışı görünür, nedeni okunur');
  assert.equal(og.children[0].hasAttribute('aria-disabled'), false, 'indirme açık');
  o.PY.bos(); assert.equal(o.PY.kok.hidden, true); assert.equal(o.PY.kok.children[2].children.length, 0);
  // kur null dönerse (ör. dışa aktarım değişti) ilk yolda uyarı + devre dışı
  const n = kur(); n.PY.hazir(n.dis); n.PY.video({ url: 'blob:v3', ad: 'y.mp4', kur: () => Promise.resolve(null) });
  const ng = n.sec((x) => x.getAttribute('role') === 'group')[0]; ng.children[1].click(); await bekle(); await bekle(); await bekle();
  assert.equal(n.sec((x) => x.className === 'not not-uyari').length, 1); assert.equal(ng.children[1].getAttribute('aria-disabled'), 'true');
  ng.children[2].click(); await bekle(); assert.equal(n.sec((x) => x.className === 'not not-uyari').length, 1, 'tekrar tıklama uyarı çoğaltmaz');
});

test('inceleme 5: video gösterilirken düzenleme → kartın cümlesi uyarır, yollar ona bağlanır; dışa aktarım sırasında düzenleme olduysa video baştan bu cümleyle gelir', () => {
  const ESKI = 'Son değişikliklerin bu videoda yok; güncel hâli için videoyu yeniden dışa aktar.';
  const { PY, dis, sec, cb } = kur(); PY.cubuk(cb);
  PY.hazir(dis); PY.bayat(); assert.equal(PY.kok.children[1].textContent, 'İndir, şimdi yayınla ya da 6 güne kadar planla; önce video bu cihazda hazırlanır.', 'video yokken cümle değişmez');
  PY.isliyor(); PY.video({ url: 'blob:a', ad: 'a.mp4', kur: null });
  const ac = PY.kok.children[1], g = () => sec((x) => x.getAttribute('role') === 'group')[0];
  assert.equal(ac.textContent, 'Videon hazır: indir, şimdi yayınla ya da 6 güne kadar planla.'); assert.equal(g().hasAttribute('aria-describedby'), false);
  PY.bayat(); assert.equal(ac.textContent, ESKI); assert.equal(g().getAttribute('aria-describedby'), ac.id); assert.equal(ac.id, 'av-paylas-acik');
  PY.hazir(dis); assert.notEqual(ac.textContent, ESKI, 'yeni dışa aktarım hazırlığında cümle sıfırlanır');
  PY.isliyor(); PY.bayat(); PY.video({ url: 'blob:b', ad: 'b.mp4', kur: null });
  assert.equal(ac.textContent, ESKI, 'çubuk indirmeye geçmedi, kart da "hazır" demez');
  const E = kur({ EN: true }); E.PY.hazir(E.dis); E.PY.isliyor(); E.PY.video({ url: 'blob:e', ad: 'e.mp4', kur: null }); E.PY.bayat();
  assert.equal(E.PY.kok.children[1].textContent, 'Your latest changes are not in this video; export it again to get the current version.');
});

test('inceleme 7: oturumsuz giriş satırı, yeni sekmede giriş yapılıp dönülünce aynı yerde hesap satırına döner (bağlıysa gizli)', async () => {
  let jet = null;
  const d = belge(), w = { fetch: () => Promise.resolve({ ok: true, json: async () => ({ connections: [] }) }) };
  const PY = PS.kur({ d, w, EN: false, AZ: true, jeton: () => jet, api: 'https://api.test' }); d.body.appendChild(PY.kok);
  const dis = d.createElement('button'); PY.hazir(dis);
  const satir = () => PY.kok.hepsi((x) => x.className === 'ipucu av-py-bag');
  assert.ok(satir()[0].textContent.startsWith('Yayınlamak ve planlamak için giriş yap'));
  jet = 'tok'; d.on.visibilitychange.forEach((f) => f()); await bekle(); await bekle();
  assert.equal(satir().length, 1, 'satır çoğalmaz');
  assert.ok(satir()[0].textContent.startsWith('Otomatik paylaşım ve planlama için'), 'giriş satırı kalktı');
  assert.equal(satir()[0].hidden, false, 'hesap bağlı değil: görünür');
  const dr = PY.kok.children[2]; assert.equal(dr.children[dr.children.length - 1], satir()[0], 'yeri aynı (kartın sonu)');
  w.fetch = () => Promise.resolve({ ok: true, json: async () => ({ connections: [{ platform: 'instagram', status: 'connected' }] }) });
  d.on.visibilitychange.forEach((f) => f()); await bekle(); await bekle(); assert.equal(satir()[0].hidden, true);
});

test('A 8.2 durum: dışa aktarım bitince çubuk indirmeye geçer; sırada düzenleme olduysa geçmez; hazir/bayat çubuğu dışa aktara döndürür; bos çubuğu bırakır', async () => {
  const { PY, dis, cb } = kur();
  PY.cubuk(cb); PY.hazir(dis); cb.kayit.length = 0;
  PY.isliyor(); PY.video({ url: 'blob:a', ad: 'a.mp4', kur: null });
  assert.equal(cb.kayit.length, 1); assert.equal(cb.kayit[0][0], 'indir'); assert.equal(cb.kayit[0][1].url, 'blob:a'); assert.equal(cb.kayit[0][1].ad, 'a.mp4'); assert.equal(cb.kayit[0][1].paylas, PY.git, '"Paylaş" kartı açar');
  PY.bayat(); assert.deepEqual(cb.kayit[1], ['disa'], 'düzenleme → "Videoyu dışa aktar"');
  cb.kayit.length = 0; PY.hazir(dis); PY.isliyor(); PY.bayat(); PY.video({ url: 'blob:b', ad: 'b.mp4', kur: null });
  assert.ok(!cb.kayit.some((x) => x[0] === 'indir'), 'dışa aktarım sürerken proje değişti: dosya eski, çubuk indirmeye geçmez');
  cb.kayit.length = 0; PY.hazir(dis); PY.isliyor(); PY.video({ url: 'blob:c', ad: 'c.mp4', kur: null });
  assert.equal(cb.kayit.filter((x) => x[0] === 'indir').length, 1, 'yeni dışa aktarımda kirli bayrağı sıfırlanır');
  PY.bos(); cb.kayit.length = 0; PY.bayat(); assert.equal(cb.kayit.length, 0, 'eski düzenleyicinin çubuğu bırakılır');
});

test('A 8.2 çubuk (aivideo-arayuz.js): indir() "Paylaş" + "Videoyu indir" (birincil), dışa aktar gizli; disa() geri döner, odak dışa aktara', () => {
  const d = belge(); const eski = globalThis.document; globalThis.document = d;
  try {
    const AR = req(KOK + 'assets/aivideo-arayuz.js');
    const kap = d.createElement('div'), git = d.createElement('button'), ipt = d.createElement('button'); kap.appendChild(git); kap.appendChild(ipt); d.body.appendChild(kap);
    git.className = 'btn btn-ana'; git.textContent = 'Videoyu dışa aktar'; git.setAttribute('data-birincil', '');
    const cb = AR.cubuk({ EN: false, git, iptal: ipt });
    d.body.appendChild(cb.kok);
    const E = git.parentNode;
    assert.equal(typeof cb.indir, 'function'); assert.equal(typeof cb.disa, 'function');
    cb.disa(); assert.equal(E.hidden, false, 'indirme kipi yokken disa etkisiz');
    let ac = 0; cb.indir({ url: 'blob:z', ad: 'z.mp4', paylas: () => ac++ });
    const I = cb.kok.children.find((x) => x.className === 'av-cubuk-eylem av-cubuk-indir');
    assert.ok(I && I.hidden === false && E.hidden === true, 'indirme grubu dışa aktarın yerinde');
    assert.equal(cb.kok.children.indexOf(I) + 1, cb.kok.children.indexOf(E), 'aynı sırada');
    const [pay, a] = I.children;
    assert.equal(pay.textContent, 'Paylaş'); assert.equal(pay.className, 'btn btn-cizgi av-cubuk-paylas'); assert.equal(pay.type, 'button');
    assert.equal(a.tagName, 'A'); assert.equal(a.textContent, 'Videoyu indir'); assert.equal(a.href, 'blob:z'); assert.equal(a.download, 'z.mp4'); assert.ok(a.hasAttribute('data-birincil'));
    pay.click(); assert.equal(ac, 1, 'Paylaş kartı açar');
    a.focus(); cb.disa();
    assert.equal(I.hidden, true); assert.equal(E.hidden, false); assert.equal(a.hasAttribute('href'), false, 'eski dosya bağlantısı bırakılır');
    assert.equal(d.activeElement, git, 'odak gizlenen bağlantıdan dışa aktar düğmesine');
    cb.indir({ url: 'blob:y', ad: 'y.mp4' }); assert.equal(I.children.length, 2, 'grup bir kez kurulur'); assert.equal(pay.hidden, true, 'paylas yoksa Paylaş gizli');
    const E2 = AR.cubuk({ EN: true, git: d.createElement('button') }); E2.indir({ url: 'blob:e', ad: 'e.mp4', paylas: () => {} });
    const I2 = E2.kok.children.find((x) => x.className === 'av-cubuk-eylem av-cubuk-indir');
    assert.deepEqual(I2.children.map((x) => x.textContent), ['Share', 'Download video']);
    const H = AR.cubuk({ EN: false, hata: d.createElement('p') }); H.indir({ url: 'blob:h' }); H.disa();
    assert.equal(H.kok.children.filter((x) => /av-cubuk-indir/.test(x.className)).length, 0, 'bileşen yoksa indirme kipi yok');
  } finally { globalThis.document = eski; }
});

test('A 8.2 bağlantı (aivideo.js): çubuk karta bağlı; düzenleme, ses, logo ve dışa aktar ayarı bayat(); sonuçtaki indir ikincil; odak karta', () => {
  assert.ok(JS.includes("if(dp.hata&&P.sk)P.sk.sec('disa');/* AX6 (A 8.2): çubuk paylaş kartına bağlı; Kapak ve dışa aktar ayarı değişince dosya eskir */if(PY)PY.cubuk(cb);dp.b.addEventListener('change',bayat);"));
  assert.ok(JS.includes('function degisti(yapi){if(yapi!==false)metinYaz();cizKare();if(KA&&KA.esitle())cizKare();dp.yenile();bayat();'));
  assert.ok(JS.includes('P.sesDegisti=function(){sesTaze();kayitZamanla();bayat()};'));
  assert.ok(JS.includes("cizKare();kayitZamanla();if(P.kayitDurum)P.kayitDurum.textContent='';logoTaze();bayat()};"), 'logo boyut/konum');
  assert.ok(JS.includes("a=el('a','btn btn-cizgi',T('Videoyu indir','Download video'));a.href=url;a.download=D.dosyaAdi(ad,r.uzanti,anl.film.tohum);e.appendChild(a);"), 'sonuçtaki indir ikincil');
  assert.ok(!/a=el\('a','btn btn-ana',T\('Videoyu indir'/.test(JS));
  assert.ok(JS.includes('if(PY)PY.altan();if(PY&&!edaB)PY.git();else a.focus();edaB=false}'), 'bitince odak karta; Editör’e aktarımda sonuçta (inceleme 3)');
  assert.ok(JS.includes('disa:function(){if(!ab)baslat();edaB=!!ab;return !!ab}}'), 'EDA bayrağı dışa aktarım başladıktan sonra');
  assert.ok(JS.includes("oynatDur();edaB=false;serbest();if(PY)PY.isliyor();"), 'her dışa aktarımda bayrak sıfırlanır');
  assert.ok(JS.includes("ka=KA.ac(P,function(){if(P!==kp)return;if(oy&&!oy.cal)cizKare();") && JS.includes('var s=kaI();if(s!==kaS){kaS=s;bayat()}});kaS=kaI();if(ka)on.appendChild(ka)}'), 'Klibi değiştir → çubuk dışa aktara döner; yalnız klip ataması değişince');
  assert.ok(JS.includes('kaI=function(){return JSON.stringify(P.film.sahneler.map(function(_,i){return [KLa.atif(i),KLa.varlik?KLa.varlik(i):null]}))}'), 'imza: sahne başına Pexels atfı ya da kütüphane varlığı');
  const yk = JS.slice(JS.indexOf('function yayinKur('), JS.indexOf('function kapat(){sira++'));
  assert.ok(!yk.includes('PY.git()') && !yk.includes('sayfanın altında') && !yk.includes('av-disa-yayin'), 'yönlendirme satırları kalktı');
  assert.ok(yk.includes("aiEtiketi:true") && yk.includes("kaynak:'aivideo'") && yk.includes('kullaniciMuzik:s===\'dosya\''), 'yayın kartı içeriği aynen');
  assert.equal((JS.match(/setAttribute\('data-birincil',''\)/g) || []).length, 3, 'aivideo.js birincilleri: giriş, Video oluştur, Dışa aktar');
  assert.ok(ARS.includes("a = el('a', 'btn btn-ana av-cubuk-indir-a', EN ? 'Download video' : 'Videoyu indir'); a.setAttribute('data-birincil', '');"));
});

test('satır bütçesi, güvenlik ve CSS: aivideo.js ≤889 ve AX4’ten kısa; aivideo-paylas.js DOM güvenli; AX6 CSS bölümü sonda, VP gizleme kuralı korunur', () => {
  const n = JS.split('\n').length - (JS.endsWith('\n') ? 1 : 0);
  assert.ok(n <= 889, 'aivideo.js satır sınırı'); assert.ok(n < 840, 'PY taşındı: net satır azaldı (AX4 sonrası 840)');
  assert.doesNotThrow(() => new Function(SRC));
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\.style\.|cssText|setAttribute\('style'/.test(SRC), 'HTML dizesi / satır içi stil yok');
  assert.match(SRC, /^\/\* aivideo-paylas\.js\?v=f2 /);
  assert.ok(!/kilitliMi|AIVIDEO_F18|viral|kredi|fiyat/i.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')), 'Viral bayrağı, kilit, kredi, fiyat yok');
  const i = CSS.indexOf('/* ---------- AX6 (YOL av2ux');
  const j = CSS.indexOf('/* ----------', i + 10);
  assert.ok(i > 0 && (j < 0 || CSS.slice(j).startsWith('/* ---------- AX8 inceleme')), 'AX6 bölümü sonda (ardından yalnız AX8 inceleme bölümü)');
  const blok = CSS.slice(i);
  assert.ok(blok.includes('.av-duzen>.av-paylas{max-width:none;margin:0}'), '1280: kart ızgara genişliğinde, önünde boşluk yok');
  assert.ok(blok.includes('.av-py-bag[hidden]{display:none}'));
  assert.ok(blok.includes('@media (max-width:640px){\n  .av-cubuk:has(>.av-cubuk-indir:not([hidden])){flex-wrap:wrap}\n  .av-cubuk:has(>.av-cubuk-indir:not([hidden]))>.av-cubuk-durum:not(:empty){flex:1 1 100%}\n}'), 'inceleme 1: dar ekranda indirme kipinde durum ayrı satır');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|z-index|!important/i.test(blok.replace(/\/\*[\s\S]*?\*\//g, '')));
  assert.ok(CSS.includes('#icerik[data-av-sekme="viral-pro"] .av-paylas{display:none}'), 'Viral Pro sekmesinde kart gizli (korunur)');
  assert.ok(!CSS.includes('.av-disa-yayin') && !CSS.includes('av-yy-ac') && !CSS.includes('av-py-not') && !CSS.includes('margin-top:var(--s5);justify-items:stretch'), 'eski yönlendirme ve sayfa altı kuralları kalktı');
});

test('?v: aivideo.js f70, aivideo.css f50, aivideo-arayuz.js f20, aivideo-paylas.js f2 (TR + EN); eski ?v yok', () => {
  for (const [ad, H] of [['tr', TR], ['en', EN]]) {
    for (const s of ['/assets/aivideo.js?v=f103"', '/assets/aivideo.css?v=f74"', '/assets/aivideo-arayuz.js?v=f31"', '/assets/aivideo-paylas.js?v=f2"']) assert.equal(H.split(s).length - 1, 1, ad + ' ' + s);
    for (const e of ['aivideo.js?v=f68"', 'aivideo.css?v=f48"', 'aivideo-arayuz.js?v=f18"', 'aivideo.js?v=f69"', 'aivideo.css?v=f49"', 'aivideo-arayuz.js?v=f19"', 'aivideo-paylas.js?v=f1"']) assert.ok(!H.includes(e), ad + ' ' + e);
  }
});
