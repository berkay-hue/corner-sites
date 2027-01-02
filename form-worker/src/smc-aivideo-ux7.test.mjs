// SMC AI Video UX bölüm 7 (22.12): Taslaklar + Beğendiklerim. O3 (boş durum ck-durum: başlık + neden + tek eylem; "Video oluştur"
// adlı düğme video üretmiyordu → "Yeni video başlat"), O13 (proje satırı: palet küçük resmi + süre, satırın tamamı Aç, Aç öne çıkar
// ama amber değil, Sil hayalet), O2 (yüklemede ck-iskelet), B11 sayaç "n / 10 taslak" (sınır davranışı aynı; "en eski düşer" yok),
// B13 "Proje açıldı" ck.toast, B12 "Bu cihazda yok" yerine ne yapılacağını söyleyen metin + boş Beğendiklerim ck-durum, O15 saklama tek cümle.
// aivideo-taslak-liste.js f2 (yeni), aivideo.js f50, aivideo.css f30, aivideo-arayuz.js f10.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) {
    Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '', parentNode: null, ozel: {} });
    const o = this.ozel; this.style = { setProperty: (k, v) => { o[k] = v; } };
  }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  get firstChild() { return this.children[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  querySelector(s) { if (!s.startsWith('.')) return this.hepsi((c) => c.tagName === s.toUpperCase())[0] || null; const k = s.slice(1); return this.hepsi((c) => (' ' + c.className + ' ').includes(' ' + k + ' '))[0] || null; }
  contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; }
  closest(s) { for (let x = this; x; x = x.parentNode) if (x.tagName === s.toUpperCase()) return x; return null; }
  focus() { d.activeElement = this; }
}
const d = { activeElement: null, createElement: (ad) => new Dugum(ad), createElementNS: (_ns, ad) => new Dugum(ad) };
const sinifli = (k, s) => k.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '));

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const TL = req(KOK + 'assets/aivideo-taslak-liste.js');
const SRC = oku('assets/aivideo-taslak-liste.js'), JS = oku('assets/aivideo.js'), AR = oku('assets/aivideo-arayuz.js'), CSS = oku('assets/aivideo.css');
const TR = oku('ai-video.html'), EN = oku('en/ai-video.html');
function islev(ad, K = JS) { const i = K.indexOf('function ' + ad + '('); assert.ok(i >= 0, ad); let n = 0, j = K.indexOf('{', i); for (; j < K.length; j++) { if (K[j] === '{') n++; else if (K[j] === '}' && --n === 0) break; } return K.slice(i, j + 1); }
const PL = { paletCoz: (f) => (f.palet === 'bozuk' ? { zemin: 'red', vurgu: '#12345', metin: '#ffffff' } : { zemin: '#15120e', vurgu: '#ffb71b', metin: '#fbf6ee' }) };

test('ön koşul: aivideo.js ≤889 satır, sözdizimi geçerli; modül ağ/HTML dizesi/satır içi stil kullanmaz', () => {
  assert.ok(JS.split('\n').length <= 889, 'aivideo.js satır bütçesi');
  assert.doesNotThrow(() => new Function(JS));
  assert.match(SRC, /^\/\* aivideo-taslak-liste\.js\?v=f10 /);
  assert.doesNotMatch(SRC, /\bfetch\s*\(|XMLHttpRequest|innerHTML|outerHTML|insertAdjacentHTML|cssText|setAttribute\('style'|\.style\.(?!setProperty\('--avp-r')/);
  assert.equal((SRC.match(/style\.setProperty\(/g) || []).length, 1, 'renk yalnız --avp-r özel özelliğiyle');
});

test('O15: saklama tek cümle (TR/EN); eski cümle ve "en eski düşer" metni yok', () => {
  for (const [en, beklenen] of [[false, 'AI Video projelerin yalnız bu tarayıcıda durur (en çok 10). Çıkış yaptığında ya da oturumun sona erdiğinde (en geç 30 gün) silinir. Kalıcı kopya için Editör’e aktar ya da videoyu indir.'], [true, 'Your AI Video projects live only in this browser (up to 10). They’re deleted when you log out or your session ends (30 days at most). For a permanent copy, send it to Editor or download the video.']] /* igux11: kalıcı yol cümlesi */) {
    const u = TL.kur({ d, EN: en, PL }).ust();
    assert.equal(sinifli(u.kok, 'av-taslak-sakla')[0].textContent, beklenen);
    assert.equal(sinifli(u.kok, 'av-taslak-sakla')[0].tagName, 'P');
  }
  for (const eski of ['Bu cihazda en çok 10 AI taslağı saklanır', 'Up to 10 AI drafts are kept on this device']) assert.ok(!JS.includes(eski), eski);
  for (const K of [JS, SRC, AR]) assert.doesNotMatch(K, /[Ee]n eski taslak (yeni kayıtta )?düşer|oldest draft (is )?(dropped|removed)/);
});

test('B11-3 sayaç: "n / 10 proje" rozeti (AX16 A 11.3); 10/10 uyarı rozeti + kısa uyarı (metin çağırandan); 0 iken gizli', () => {
  const u = TL.kur({ d, EN: false, PL }).ust();
  assert.equal(u.rozet.hidden, true, 'yüklenmeden gizli');
  u.sayac(4, 'X');
  assert.equal(u.rozet.textContent, '4 / 10 proje'); assert.equal(u.rozet.className, 'ck-rozet av-taslak-sayac'); assert.equal(u.rozet.hidden, false);
  assert.equal(u.uyari.hidden, true, 'sınırın altında uyarı yok');
  u.sayac(10, 'Bu cihazda 10/10 AI Video projesi var. Yeni proje için birini sil.');
  assert.equal(u.rozet.className, 'ck-rozet av-taslak-sayac ck-rozet--uyari');
  assert.equal(u.uyari.hidden, false); assert.equal(u.uyari.className, 'ck-uyari ck-uyari--uyari av-taslak-sinir'); assert.equal(u.uyari.getAttribute('role'), 'status');
  assert.equal(sinifli(u.uyari, 'ck-uyari__metin')[0].textContent, 'Bu cihazda 10/10 AI Video projesi var. Yeni proje için birini sil.');
  u.sayac(0, 'X'); assert.equal(u.rozet.hidden, true); assert.equal(u.uyari.hidden, true);
  const ue = TL.kur({ d, EN: true, PL }).ust(); ue.sayac(3); assert.equal(ue.rozet.textContent, '3 / 10 projects');
  // aivideo.js: sayaç kayıtlı taslak sayısıyla, 10/10 metni taslak-yaz'dan (davranış ve metin tek yerde)
  assert.ok(islev('taslaklar').includes("ust.sayac(l.length,TY?TY.metin('dolu',EN):'')"));
});

test('O2 yükleme: 3 satırlık ck-iskelet (aria-hidden), liste aria-busy, durum yalnız ekran okuyucuda; bitti iskeleti kaldırır', async () => {
  const T = TL.kur({ d, EN: false, PL }), ul = d.createElement('ul'), kap = d.createElement('div');
  T.yukleniyor(ul, kap);
  assert.equal(ul.getAttribute('aria-busy'), 'true'); assert.equal(ul.children.length, 3);
  for (const li of ul.children) { assert.equal(li.getAttribute('aria-hidden'), 'true'); assert.ok(sinifli(li, 'ck-iskelet').length >= 3); }
  const st = kap.children[0]; assert.equal(st.className, 'ck-gizli'); assert.equal(st.getAttribute('role'), 'status');
  assert.equal(st.textContent, '', 'canlı bölge önce boş eklenir (dolu eklenen bölge çoğu zaman duyurulmaz)');
  await new Promise((r) => setTimeout(r, 150)); assert.equal(st.textContent, 'Projeler yükleniyor…');
  T.bitti(ul, kap);
  assert.equal(ul.hasAttribute('aria-busy'), false); assert.equal(ul.children.length, 0, 'hata yolunda iskelet asılı kalmaz'); assert.equal(kap.hidden, true); assert.equal(kap.textContent, '');
  // aivideo.js: iskelet yalnız liste boşken (silme sonrası yeniden yüklemede satırlar titremez); hata yolunda bitti + hata
  const t = islev('taslaklar');
  assert.ok(t.includes('function yukle(){if(!ol.children.length)TL.yukleniyor(ol,bos);sonTaslaklar()'));
  assert.ok(t.includes('},function(){TL.bitti(ol,bos);TL.hata(bos,yukle)})}'));
  assert.ok(!t.includes("T('Yükleniyor…','Loading…')"), 'eski tek satır yükleniyor metni kalktı');
});

test('O3 boş durum: ck-durum (ikon + başlık + neden + tek eylem "Yeni video başlat" = birincil); hata: ck-durum--hata + Yeniden dene', () => {
  for (const [en, b, m, e] of [[false, 'Henüz proje yok', /burada proje olarak durur/, 'Yeni video başlat'], [true, 'No projects yet', /kept here as a project/, 'Start a new video']]) {
    const T = TL.kur({ d, EN: en, PL }), kap = d.createElement('div'); let n = 0;
    const btn = T.bos(kap, () => n++);
    assert.equal(kap.className, 'ck-durum av-taslak-durum'); assert.equal(kap.hidden, false); assert.equal(kap.getAttribute('role'), null);
    assert.equal(sinifli(kap, 'ck-durum__ikon')[0].getAttribute('aria-hidden'), 'true');
    const h = sinifli(kap, 'ck-durum__baslik')[0]; assert.equal(h.tagName, 'H3'); assert.equal(h.textContent, b);
    assert.match(sinifli(kap, 'ck-durum__metin')[0].textContent, m);
    assert.equal(sinifli(kap, 'ck-durum__eylem')[0].children.length, 1, 'tek eylem');
    assert.equal(btn.textContent, e); assert.equal(btn.className, 'btn btn-ana'); assert.equal(btn.getAttribute('data-birincil'), ''); assert.equal(btn.type, 'button');
    btn.click(); assert.equal(n, 1);
    const hk = d.createElement('div'); let r = 0; const tb = T.hata(hk, () => r++);
    assert.equal(hk.className, 'ck-durum av-taslak-durum ck-durum--hata'); assert.equal(hk.getAttribute('role'), 'alert');
    assert.equal(tb.textContent, en ? 'Try again' : 'Yeniden dene'); assert.equal(tb.className, 'btn btn-cizgi'); tb.click(); assert.equal(r, 1);
    assert.doesNotMatch(hk.textContent, /\(|depolaması kapalı olabilir\)/, 'teknik parantez yok');
    T.bitti(d.createElement('ul'), kap); assert.equal(kap.className, 'av-taslak-durum'); assert.equal(kap.hidden, true);
  }
  // aivideo.js: boş durumun eylemi ‹ Yeni video ile aynı yere (brif korunarak başlangıç formu) döner; AX16 (A 11.4): alttaki Geri kalktı
  // AX16 inceleme 3 (bilinçli kabul): G8'in "boşta tek eylem" kuralı içerik alanındaki düğmeler için geçerli kalır (ck-durum'da tek "Yeni video başlat").
  // Kartın üstündeki "‹ Yeni video" sayfa gezinmesidir (kit §4.2 "‹ Üst"): her durumda aynı yerde durur, Beğendiklerim sekmesinde de gerekir; boşta gizlenmez.
  const t = islev('taslaklar');
  assert.ok(t.includes('if(!(l.length||bk.length))TL.bos(bos,function(){baslangic(geri)});'));
  assert.ok(!t.includes('gdG') && !t.includes("T('Geri','Back')"));
  assert.ok(!JS.includes("T('Henüz taslak yok.','No drafts yet.')") && !t.includes("T('Video oluştur','Create video')"));
});

test('O13 proje satırı: palet küçük resmi (zemin, vurgu, metin) + başlık + etiket + süreli özet; Aç öne çıkar (amber değil), Sil hayalet', () => {
  const T = TL.kur({ d, EN: false, PL });
  const r = T.satir({ film: { baslik: 'Haftalık rapor', palet: 'smc-amber' }, etiket: 'Geliştirilmiş · Ana', ust: '7 sahne · 30 sn · 9:16 dikey · 22 Ara 13:02', sil: true });
  assert.equal(r.li.tagName, 'LI'); assert.equal(r.li.className, 'av-taslak av-proje');
  const kk = r.li.children[0]; assert.equal(kk.className, 'av-proje-kucuk'); assert.equal(kk.getAttribute('aria-hidden'), 'true');
  assert.deepEqual(kk.children.map((x) => x.ozel['--avp-r']), ['#15120e', '#ffb71b', '#fbf6ee'], 'Geçmiş ile aynı bant sırası');
  assert.equal(sinifli(r.li, 'av-taslak-ad')[0].textContent, 'Haftalık rapor');
  assert.equal(sinifli(r.li, 'av-cocuk-etiket')[0].textContent, 'Geliştirilmiş · Ana');
  assert.equal(sinifli(r.li, 'ipucu')[0].textContent, '7 sahne · 30 sn · 9:16 dikey · 22 Ara 13:02');
  assert.equal(r.ac.className, 'btn btn-cizgi btn-kucuk av-proje-ac'); assert.equal(r.ac.textContent, 'Aç'); assert.equal(r.ac.getAttribute('aria-label'), 'Aç: Haftalık rapor');
  assert.equal(r.ac.hasAttribute('data-birincil'), false, 'çok satırda birden fazla amber olmasın');
  assert.equal(r.sil.className, 'btn btn-hafif btn-kucuk av-proje-sil'); assert.equal(r.sil.getAttribute('aria-label'), 'Sil: Haftalık rapor');
  assert.equal(r.ac.dinle.click, undefined, 'olay bağlamak çağırana kalır');
  // geçersiz renk yazılmaz; Sil istenmezse yok; EN etiketler
  const b = TL.kur({ d, EN: true, PL }).satir({ film: { baslik: 'Draft', palet: 'bozuk' }, ust: 'x' });
  assert.deepEqual(b.li.children[0].children.map((x) => x.ozel['--avp-r']), ['#ffffff']);
  assert.equal(b.sil, null); assert.equal(b.ac.textContent, 'Open'); assert.equal(b.ac.getAttribute('aria-label'), 'Open: Draft');
  assert.equal(TL.kur({ d, EN: false, PL: null }).satir({ film: {} }).li.children[0].children.length, 0, 'palet modülü yoksa boş küçük resim, hata yok');
  // aivideo.js: iki satır türü de bileşenden; Kaydedilmedi satırında Sil yok; özet süreyi içerir
  const t = islev('taslaklar');
  assert.ok(t.includes("function um(t){return t.film.sahneler.length+T(' sahne · ',' scenes · ')+t.sure+T(' sn · ',' s · ')+ad('oran',t.oran)"));
  assert.ok(t.includes("TL.satir({film:t.film,etiket:T('Kaydedilmedi','Not saved'),ust:um(t)})"));
  assert.ok(t.includes("TL.satir({film:t.film,etiket:AK.cocukEtiket(t.tv,EN),ust:um(t),sil:true})"));
  assert.ok(!t.includes("'btn-cizgi btn-kucuk btn-tehlike'"), 'eski dolu tehlike Sil kalktı');
});

test('sınır ve silme davranışı aynı: onaysız sil + Geri al, 10/10 engeli, bekleyen kayıt (davranış değişmedi)', () => {
  const t = islev('taslaklar');
  assert.ok(t.includes("sil.addEventListener('click',function(){if(TY&&w.ck&&typeof w.ck.toast==='function')silGit();else onay("));
  assert.ok(t.includes('TY.geriBildirim({en:EN,odakGeri:h'));
  assert.ok(t.includes('TY.sil(db,t.id)') && t.includes('TY.bosalt(db,kayitOku,sahip())'));
  assert.match(JS, /if\(!planNot\)doluMu\(\)\.then\(function\(x\)\{if\(!x\|\|planNot\|\|!f\.isConnected\)return;planNot=TY\.metin\('dolu',EN\)/, 'yeni taslak sınırda engellenir');
});

test('B13: "Proje açıldı" kit bildirimi (ck.toast başarı); bulunamadı notu ve kit yoksa eski kutu', () => {
  const kur = (ck) => {
    const alan = d.createElement('div'), duy = [], toast = [];
    const w = ck ? { ck: { toast: (o) => toast.push(o) } } : {};
    const el = (a, s, y) => { const e = d.createElement(a); if (s) e.className = s; if (y != null) e.textContent = y; return e; };
    alan.querySelector = () => null;
    const f = new Function('w', 'el', 'alan', 'duyur', islev('otoNot') + ';return otoNot;')(w, el, alan, (m) => duy.push(m));
    return { f, alan, duy, toast };
  };
  const a = kur(true); a.f('Proje açıldı · Haftalık rapor', { id: 'x' });
  assert.deepEqual(a.toast, [{ metin: 'Proje açıldı · Haftalık rapor', tur: 'basari' }]);
  assert.equal(a.alan.children.length, 0, 'kalıcı kutu yok'); assert.deepEqual(a.duy, [], 'toast kendisi duyurur (çift okuma yok)');
  const b = kur(true); b.f('İstenen proje bu cihazda bulunamadı. ', null);
  assert.equal(b.toast.length, 0); assert.equal(b.alan.children[0].className, 'av-oto'); assert.equal(b.duy.length, 1);
  const c = kur(false); c.f('Proje açıldı · X', { id: 'x' });
  assert.equal(c.alan.children[0].className, 'av-oto', 'kit yoksa eski kutu');
});

test('B12: Beğendiklerim "Bu cihazda yok" yerine yol gösteren metin; boş liste ck-durum (arayüz kaynağı)', () => {
  assert.ok(!AR.includes("'Bu cihazda yok'") && !AR.includes("'Not on this device'"));
  assert.ok(!AR.includes('Başka bir cihazda.') && !AR.includes('On another device.'), 'kesin olmayan yer söylenmez (silinmiş taslak da yerel değildir)');
  assert.ok(AR.includes("T('Bu cihazda kayıtlı değil. Başka cihazda açtıysan orada düzenleyebilirsin; buradan benzerini yapabilirsin.', 'Not saved on this device. If you made it on another device, edit it there; you can make one like it here.')"));
  assert.ok(AR.includes("bosK = el('div', 'ck-durum av-begeni-bos')"));
  assert.ok(AR.includes("function bosYaz() { dur.hidden = true; dur.textContent = ''; bosK.hidden = !!n; }"));
});

test('CSS (UX bölüm 7): satırın tamamı Aç; Sil üstte; yalnız belirteç; zorunlu renk kipi', () => {
  const i = CSS.indexOf('/* ---------- UX bölüm 7 ----------'); assert.ok(i > 0, 'bölüm başlığı sonda');
  const B = CSS.slice(i), K = B.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|z-index|!important/.test(K), 'ham renk / katman / important yok');
  assert.ok(K.includes('.av-proje{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;'));
  assert.ok(K.includes('.av-proje .av-proje-ac{position:static;border-color:var(--ink);font-weight:var(--w-600)}'));
  assert.ok(K.includes('.av-proje .av-proje-ac::after{content:"";position:absolute;inset:0;'));
  assert.ok(K.includes('.av-proje .av-proje-sil{position:relative;color:var(--ink2)}'));
  assert.ok(K.includes('.av-proje-renk{flex:1 1 0;background:var(--avp-r)}'));
  assert.ok(K.includes('@media (pointer:coarse){.av-proje .btn{min-height:var(--dokunma)}}'));
  assert.ok(K.includes('@media (forced-colors:active){'));
  assert.ok(K.includes('.av-taslak-durum[hidden],.av-begeni-bos[hidden],.av-taslak-sinir[hidden],.av-taslak-sayac[hidden]{display:none}'));
});

test('?v: taslak-yaz → taslak-liste f2 → aivideo.js f51; aivideo.css f31, aivideo-arayuz f10; eski ?v yok (TR+EN)', () => {
  for (const H of [TR, EN]) {
    assert.ok(H.includes('<script src="/assets/aivideo-taslak-yaz.js?v=f5" defer></script>\n<script src="/assets/aivideo-taslak-db.js?v=f2" defer></script>\n<script src="/assets/aivideo-taslak-liste.js?v=f10" defer></script>\n<script src="/assets/aivideo-sahne-kart.js?v=f2" defer></script>\n<script src="/assets/aivideo-ayar-sekme.js?v=f2" defer></script>\n<script src="/assets/aivideo-asama.js?v=f4" defer></script>\n<script src="/assets/aivideo-paylas.js?v=f2" defer></script>\n<script src="/assets/aivideo.js?v=f102" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f73">'));
    assert.ok(H.includes('<script src="/assets/aivideo-arayuz.js?v=f31" defer></script>'));
    assert.doesNotMatch(H, /aivideo\.js\?v=f48|aivideo\.css\?v=f28|aivideo-arayuz\.js\?v=f8"/);
  }
});

test('inceleme 1: "Yeniden dene" kutuyu boşaltırken odak bölüm başlığına geçer (BODY\'ye düşmez); odak dışarıdaysa dokunulmaz', async () => {
  const T = TL.kur({ d, EN: false, PL }), sec = d.createElement('section'), h = d.createElement('h2'), ul = d.createElement('ul'), kap = d.createElement('div');
  sec.appendChild(h); sec.appendChild(kap); sec.appendChild(ul);
  const b = T.hata(kap, () => T.yukleniyor(ul, kap)); b.focus();
  b.click(); assert.equal(d.activeElement, h, 'odak h2');
  const dis = d.createElement('button'); dis.focus(); T.hata(kap, () => {}); T.bitti(ul, kap); assert.equal(d.activeElement, dis, 'dışarıdaki odak korunur');
  await new Promise((r) => setTimeout(r, 150));
});

test('inceleme 2: 480 px altında Aç + Sil ikinci satıra iner, başlık tam genişlik', () => {
  const m = CSS.match(/@media \(max-width:480px\)\{\n  \.av-proje\{grid-template-columns:auto minmax\(0,1fr\);align-items:start\}[\s\S]*?\n\}/);
  assert.ok(m, 'dar ekran kuralı'); assert.ok(m[0].includes('.av-proje>.av-proje-kucuk{grid-row:1/span 2}'));
  assert.ok(m[0].includes('.av-proje>.av-eylem,.av-proje>.av-proje-isk-dugme{grid-column:2}'));
});
