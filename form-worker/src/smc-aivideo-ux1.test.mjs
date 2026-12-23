// SMC AI Video UX adım 1 (22.12): G6-1 (hata/bitişte hak yeniden okunur), O1 (tek kit durum kutusu: ck-uyari + ck-durum__kod +
// tek eylem), G7-2 (pasif Yaratıcı kilit ikonu + pasif görünüm), O4 (üretimde birincil "Video oluşturuluyor…", ikinciller gizli,
// ilerleme düğmenin altında), O11/O16 (maliyet satırı birincilin hemen üstünde, hak çipi hangi hakkı saydığını söyler).
// İnceleme turu: sınır reddi yalnız plan isteğinde gerekçe kutusuna, ay/gün ayrı hak metni (hakNot), odak yönetimi (notOdak/notGizle),
// Vazgeç bilgi türünde, gerekçe varken maliyet satırı gizli, pasif Yaratıcı kuralı segment tabanından güçlü, maliyette birim, rol dalı kalktı.
// aivideo.js f46, aivideo.css f26, aivideo-brif.js f4, aivideo-ozel.js f14, aivideo-taslak-yaz.js f3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '', href: '', parentNode: null }); }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  get firstChild() { return this.children[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  olay(t) { (this.dinle[t] || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  contains(x) { return x === this || this.hepsi((c) => c === x).length > 0; }
  closest(s) { let n = this; while (n) { if (s === 'form' && n.tagName === 'FORM') return n; if (s === '[hidden]' && n.hidden) return n; n = n.parentNode; } return null; }
  querySelectorAll(s) { return s === '[data-ck-yukselt]' ? this.hepsi((c) => c.hasAttribute('data-ck-yukselt')) : []; }
}
globalThis.document = { createElement: (ad) => new Dugum(ad) };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const BR = req(KOK + 'assets/aivideo-brif.js');
const OZ = req(KOK + 'assets/aivideo-ozel.js');
const TY = req(KOK + 'assets/aivideo-taslak-yaz.js');
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), OZJS = oku('assets/aivideo-ozel.js');
const sinifli = (k, s) => k.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '));

test('O1 durumTur: sınır/kota uyarı, arıza hata, kullanıcının Vazgeç\'i bilgi; tekrarMi yalnız geçici arıza', () => {
  assert.equal(BR.durumTur({ kod: 'vazgec' }), 'bilgi', 'kullanıcının kendi Vazgeç\'i kırmızı hata değil');
  for (const kod of ['quota', 'trial_ended', 'plan', 'kredi_yetersiz', 'daily_limit', 'daily_usd_cap', 'yaratici_kapasite', 'taslak_dolu', 'too_large']) assert.equal(BR.durumTur({ kod }), 'uyari', kod);
  for (const kod of ['llm_busy', 'invalid_output', 'ag', 'refused', 'bad_input']) assert.equal(BR.durumTur({ kod }), 'hata', kod);
  assert.equal(BR.durumTur(null), 'hata');
  for (const r of [{ kod: 'llm_busy' }, { kod: 'llm_timeout' }, { kod: 'ag' }, { kod: 'zaman' }, { kod: 'x', durum: 503 }]) assert.equal(BR.tekrarMi(r), true, JSON.stringify(r));
  for (const r of [{ kod: 'quota' }, { kod: 'refused' }, { kod: 'bad_input', durum: 400 }, null, 'llm_busy']) assert.equal(BR.tekrarMi(r), false, JSON.stringify(r));
});

test('O1 durum(): ck-uyari yapısı, iç kod yalnız ck-durum__kod, Tekrar dene tek düğme (btn-cizgi btn-kucuk)', () => {
  let tik = 0;
  const k = BR.durum(null, { tur: 'hata', metin: 'Sunucu şu an yanıt vermiyor. Hata kodu: AV-503.', kod: 'AV-503', eylem: { tekrar: () => tik++ } });
  assert.equal(k.className, 'ck-uyari ck-uyari--hata av-durum');
  assert.equal(k.getAttribute('role'), null, 'kutuya rol verilmez (form notu duyur() ile okunur, çift okuma yok)');
  const [g] = k.children;
  assert.equal(g.className, 'ck-uyari__govde');
  assert.deepEqual(g.children.map((x) => x.className), ['ck-uyari__metin', 'ck-durum__kod', 'ck-uyari__eylem']);
  assert.equal(g.children[0].textContent, 'Sunucu şu an yanıt vermiyor.', 'kod metinden çıkar');
  assert.equal(g.children[1].textContent, 'Hata kodu: AV-503');
  const b = g.children[2].children[0];
  assert.equal(b.tagName, 'BUTTON'); assert.equal(b.type, 'button'); assert.equal(b.className, 'btn btn-cizgi btn-kucuk'); assert.equal(b.textContent, 'Tekrar dene');
  b.olay('click'); assert.equal(tik, 1);
  const en = BR.durum(null, { EN: true, tur: 'hata', metin: 'Server busy. Error code: AV-502.', kod: 'AV-502', eylem: { tekrar() {} } });
  assert.equal(en.children[0].children[0].textContent, 'Server busy.');
  assert.equal(en.children[0].children[1].textContent, 'Error code: AV-502');
  assert.equal(en.children[0].children[2].children[0].textContent, 'Try again');
  /* geçersiz kod biçimi yazılmaz; bilgi türünde değiştirici sınıf yok; kullanılmayan rol/sinif seçenekleri kalktı (verilse de yok sayılır) */
  const bi = BR.durum(null, { tur: 'bilgi', metin: 'Bilgi', kod: '<b>1</b>', rol: true, sinif: 'x' });
  assert.equal(bi.className, 'ck-uyari av-durum'); assert.equal(bi.children[0].children.length, 1); assert.equal(bi.getAttribute('role'), null);
  assert.doesNotMatch(oku('assets/aivideo-brif.js'), /x\.rol|x\.sinif/);
});

test('O1 durum(): Planını yükselt var olan planlar sayfasına; formda görünür ikinci bağlantı varsa eklenmez; özel eylem yazısı', () => {
  for (const EN of [false, true]) {
    const k = BR.durum(null, { EN, tur: 'uyari', metin: 'Hakkın kalmadı.', eylem: { yukselt: true } });
    assert.equal(k.className, 'ck-uyari ck-uyari--uyari av-durum');
    const a = k.children[0].children[1].children[0];
    assert.equal(a.tagName, 'A'); assert.equal(a.className, 'ck-yukselt__bag'); assert.ok(a.hasAttribute('data-ck-yukselt'));
    assert.equal(a.href, EN ? '/en/pricing' : '/fiyatlar'); assert.equal(a.textContent, EN ? 'Upgrade your plan' : 'Planını yükselt');
  }
  const form = new Dugum('form'), kap = form.appendChild(new Dugum('div')), kip = form.appendChild(new Dugum('div'));
  const yb = kip.appendChild(new Dugum('a')); yb.setAttribute('data-ck-yukselt', '');
  BR.durum(kap, { tur: 'uyari', metin: 'x', eylem: { yukselt: true } });
  assert.equal(kap.hepsi((x) => x.hasAttribute('data-ck-yukselt')).length, 0, 'kip seçicideki görünür bağlantı varken ikincisi yok');
  kip.hidden = true;
  BR.durum(kap, { tur: 'uyari', metin: 'x', eylem: { yukselt: true } });
  assert.equal(kap.hepsi((x) => x.hasAttribute('data-ck-yukselt')).length, 1, 'gizli bağlantı sayılmaz');
  BR.durum(kap, { tur: 'uyari', metin: 'x', eylem: { yukselt: true } });
  assert.equal(kap.hepsi((x) => x.hasAttribute('data-ck-yukselt')).length, 1, 'kutunun kendi eski bağlantısı yeniden çizimi engellemez, çoğalmaz');
  let s = 0;
  const t = BR.durum(null, { tur: 'uyari', metin: '10/10', eylem: { yazi: 'Bir taslak sil', fn: () => s++ } });
  const b = t.children[0].children[1].children[0];
  assert.equal(b.textContent, 'Bir taslak sil'); b.olay('click'); assert.equal(s, 1);
});

test('O11 maliyet(): bu üretimin kullandığı + kalan hak tek satırda; Viral\'de yalnız kalan hak', () => {
  assert.equal(BR.maliyet({ kalan: { ay: 4, gun: 2 }, kredi: 15 }), 'Bu video 15 kredi kullanır · bu ay 4, bugün 2 video hakkın kaldı.');
  assert.equal(BR.maliyet({ EN: true, kalan: { ay: 4, gun: 2 }, kredi: 5 }), 'This video uses 5 credits · 4 videos left this month, 2 today.');
  assert.equal(BR.maliyet({ kalan: { ay: 3, gun: 1 } }), 'Bu video aylık video hakkından düşer · bu ay 3, bugün 1 video hakkın kaldı.');
  assert.equal(BR.maliyet({ kalan: { ay: 1e6, gun: 1e6 }, kredi: 0 }), 'Bu video aylık video hakkından düşer · sınırsız hak.');
  assert.equal(BR.maliyet({ viral: true, kalan: { ay: 2, gun: 1 }, kredi: 5 }), 'bu ay 2, bugün 1 video hakkın kaldı.');
  assert.equal(BR.maliyet({ viral: true }), '');
});

test('G6-1: hata/bitişte hak yeniden okunur, hak yoksa Oluştur gerekçeyle pasif kalır', () => {
  assert.ok(JS.includes("function bitir(){mesgul=false;"));
  assert.match(JS, /function bitir\(\)\{[^\n]*if\(!planNot&&aiAcik\(\)&&hakYok\(\)\)\{planNot=hakNot\(\);pnYaz\(\)\}/);
  assert.match(JS, /function mlYaz\(\)\{[^\n]*if\(!planNot&&!mesgul&&aiAcik\(\)&&hakYok\(\)\)\{planNot=hakNot\(\);gonder\.setAttribute\('aria-disabled','true'\);pnYaz\(\)\}/);
  assert.ok(JS.includes("planNot=aiNot||(hakYok()?hakNot():'');"), 'açılışta da aynı metin');
  assert.match(JS, /if\(ay!==null&&gun!==null\)KALAN=\{ay:ay,gun:gun,yon:k\.sinirsiz===true\|\|!!\(KALAN&&KALAN\.yon\)\}\}if\(mlY\)mlY\(\);/, 'cipYaz yeni hakkı maliyet satırına ve G6-1 denetimine iletir');
  assert.match(JS, /if\(r&&r\.kod==='quota'\)cipYaz\(\{ay:0,gun:KALAN\?KALAN\.gun:0\}\);bitir\(\);/, 'quota reddinde hak 0 yazılır, sonra bitir');
  assert.match(JS, /pnYaz\(\)\{if\(!BR\.durum\)return;[^\n]*gonder\.setAttribute\('aria-describedby',pn\.id\);ml\.hidden=true\}/, 'gerekçe kalıcı kit uyarısında, Oluştur ona bağlı, maliyet satırı gizli');
  assert.match(JS, /eylem:!aiNot&&\(pnE\|\|KALAN&&KALAN\.ay===0\)\?\{yukselt:true\}:null/, 'aylık hak 0 ya da kalıcı plan reddi → Planını yükselt');
  assert.match(JS, /dlU\.querySelector\('button'\)\.focus\(\)\}else if\(pn\)pn\.focus\(\);else yaz\('not',planNot\);return\}/, 'pasifken tıklama gerekçeye odaklar; metin değişmediği için ayrıca duyurulmaz');
  assert.ok(JS.includes("var yk=r&&YUKSELT.indexOf(r.kod)>=0;if(BR.durum&&r&&r.mod==='plan'&&(yk&&(planNot||r.kod==='trial_ended'||r.kod==='plan')||r.kod==='daily_limit'&&planNot&&hakYok())){planNot=m;pnE=yk;gonder.setAttribute('aria-disabled','true');pnYaz();not.hidden=true;duyur(m);pn.focus();return}"), 'yalnız plan isteğinin sınır reddi gerekçe kutusuna; deneme bitti/plan kalıcı → Oluştur pasif + Planını yükselt; günlük sınır gerekçeyi yalnız hak 0 iken ezer');
  assert.ok(JS.includes('ml.hidden=!ml.textContent||!!planNot}'), 'gerekçe varken maliyet satırı yok');
  assert.ok(JS.includes("f.insertBefore(dlU,ml);ml.hidden=true});"), '10/10 kutusunda maliyet satırı yok');
});

test('O1: form notu tek yardımcıdan (BR.durum); geçici arızada Tekrar dene, 10/10 Bir taslak sil, kota Planını yükselt', () => {
  assert.match(JS, /function yaz\(sinif,m,r,fn\)\{[^]*?\}not\.hidden=false;if\(!BR\.durum\)\{not\.className=sinif;not\.textContent=m\}else BR\.durum\(not,/);
  assert.match(JS, /kod:r&&sayi\(r\.durum\)>=500\?'AV-'\+r\.durum:''/);
  assert.match(JS, /eylem:r&&YUKSELT\.indexOf\(r\.kod\)>=0\?\{yukselt:true\}:r&&r\.kod==='taslak_dolu'\?\{yazi:T\('Bir taslak sil','Delete a draft'\)/);
  assert.match(JS, /r&&fn&&BR\.tekrarMi\(r\)\?\{tekrar:fn\}:null\}\);duyur\(m\)\}/);
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(r),r,gelistir)"), 'İstemi geliştir hatasında Tekrar dene');
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(e),e,function(){posttanDoldur(pk)})"), 'posttan hatasında Tekrar dene');
  assert.doesNotMatch(JS, /yukseltGoster|yukseltYenile/, 'eski gri ipucu + ayrı bağlantı kalktı');
  assert.ok(JS.trimEnd().split('\n').length <= 889, 'aivideo.js satır bütçesi');
});

test('O4: üretimde birincil durumu söyler, ikinciller gizli, Vazgeç ayrı; ilerleme düğmenin altında; O11 maliyet üstünde', () => {
  assert.match(JS, /if\(b===gonder\)\{gonder\.textContent=T\('Video oluşturuluyor…','Creating video…'\);sira\.classList\.add\('av-uretiliyor'\)\}/);
  assert.match(JS, /gonder\.textContent=T\('Video oluştur','Create video'\);sira\.classList\.remove\('av-uretiliyor'\)/);
  assert.ok(JS.includes("iptal=dugme(T('Vazgeç','Cancel'),'btn-cizgi av-vazgec',vazgec)"));
  assert.ok(JS.includes("var ml=el('p','av-maliyet');f.appendChild(ml);f.appendChild(sira);"));
  assert.ok(JS.includes('if(il)f.appendChild(il.kok);f.appendChild(adim);'), 'AX4: aşama listesi (SmcAvAsama) + adım metni');
  assert.ok(JS.indexOf("f.appendChild(sira);") < JS.indexOf('if(il)f.appendChild(il.kok);f.appendChild(adim);'), 'aşama listesi + adım düğme sırasının altında');
  assert.ok(JS.includes("T('Aylık video hakkı (Video ve AI Video ortak)','Monthly video allowance (shared by Video and AI Video)')"), 'O16 çip hangi hakkı saydığını söyler');
  const i = CSS.indexOf('UX adım 1');
  assert.ok(i > 0, 'yeni kurallar dosya sonunda ayrı bölümde');
  const B = CSS.slice(i);
  assert.ok(B.includes('.av-eylem.av-uretiliyor>.btn:not([data-birincil],.av-vazgec){display:none}'));
  assert.ok(B.includes('.av-maliyet{margin:0;font:var(--t-14);color:var(--ink2);max-width:72ch}'));
  assert.doesNotMatch(B, /#[0-9a-f]{3,8}\b|!important/i, 'renkler belirteçten');
});

/* kip() için sahte DOM: gerçek segment yapısı (.cip > input + label) */
function kipKur(K, EN = false) {
  const w = { console: { warn() {} }, localStorage: { getItem: () => null, setItem() {} }, crypto: globalThis.crypto, TextEncoder, AbortController,
    document: { createElementNS: (ns, ad) => { const d = new Dugum(ad); d.ns = ns; d.tagName = ad; return d; } },
    fetch: () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ aivideo_kredi: K }) }) };
  const el = (ad, sinif, yazi) => { const d = new Dugum(ad); if (sinif) d.className = sinif; if (yazi != null) d.textContent = yazi; d.isConnected = true; return d; };
  const AR = { segment(o) {
    const s = el('div', o.sinif); s.value = o.deger;
    s.radyolar = o.liste.map((x) => {
      const cip = s.appendChild(el('div', 'cip')), r = cip.appendChild(el('input')), lb = cip.appendChild(el('label'));
      cip.classList = { add: (c) => { cip.className += ' ' + c; } };
      r.disabled = false; r.nextElementSibling = lb; lb.appendChild(el('span', '', x[1])); return r;
    });
    return s;
  } };
  const c = { w, EN, T: (tr, en) => (EN ? en : tr), el, AR, uid: (p) => 'av-' + p + '-1', sayi: (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null),
    duyur() {}, hataYazi: (e) => 'hata:' + e.kod, HATA: {}, aiAcik: () => true, api: 'https://api.example', jeton: () => 'tok', ornek: false, S: {}, M: {}, FPS: 30 };
  return OZ.kur(c);
}
const bekle0 = () => new Promise((r) => setTimeout(r, 0));

test('G7-2: kredi yetmezse Yaratıcı kilit ikonlu ve pasif görünümlü; gerekçe aria-describedby; kilitliMi mantığı aynı', async () => {
  const o = kipKur({ birim: 5, standart: 5, yaratici: 15, kalan: 10, yaratici_acik: true });
  const k = o.kip();
  await bekle0(); await bekle0();
  const sec = k.kok.children[0], [r0, r1] = sec.radyolar;
  assert.equal(r1.disabled, true); assert.equal(r0.disabled, false);
  assert.equal(r1.getAttribute('aria-describedby'), 'av-kn-1');
  assert.match(r1.parentNode.className, /\bav-kip-pasif\b/);
  assert.doesNotMatch(r0.parentNode.className, /av-kip-pasif/);
  const lb = r1.nextElementSibling, ik = lb.children[0];
  assert.equal(ik.tagName, 'svg'); assert.equal(ik.ns, 'http://www.w3.org/2000/svg');
  assert.equal(ik.getAttribute('class'), 'ck-ikon ck-ikon--k av-kip-kilit');
  assert.equal(ik.getAttribute('aria-hidden'), 'true'); assert.equal(ik.getAttribute('focusable'), 'false');
  assert.equal(lb.children.length, 2, 'ikon + mevcut etiket yazısı');
  assert.equal(r0.nextElementSibling.children.length, 1, 'Standart ikonsuz');
  assert.equal(k.yaratici(), false);
  /* kredi yeterse ikon da pasif sınıf da yok */
  const o2 = kipKur({ birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true });
  const k2 = o2.kip();
  await bekle0(); await bekle0();
  const s2 = k2.kok.children[0];
  assert.equal(s2.radyolar[1].disabled, false);
  assert.equal(sinifli(k2.kok, 'av-kip-pasif').length, 0);
  assert.ok(OZJS.includes('if (K.kalan < yr) {'), 'kilit kuralı değişmedi');
  /* segment çip tabanı (studyo.css .cip label 0,2,1: saydam kenar, boş zemin) pasif kuralı ezmesin: .av-segment .cip.av-kip-pasif (0,3,1) */
  assert.ok(CSS.includes('.av-segment .cip.av-kip-pasif label{border:1px dashed var(--edge);background:var(--sunken);color:var(--ink2);cursor:not-allowed}'));
  assert.ok(CSS.includes('.av-segment .cip.av-kip-pasif .av-kip-kilit{flex:none}'), 'kilit ikonu akışta');
  assert.doesNotMatch(CSS, /av-kip-kilit\{[^}]*position:absolute/, 'ikon başlığın üstüne binmez');
  assert.doesNotMatch(CSS, /(^|\n)\.av-kip-pasif /, 'zayıf (0,1,1) seçici kalmadı');
  assert.match(CSS, /@media \(forced-colors:active\)\{\s*\.av-segment \.cip\.av-kip-pasif label,\.av-segment \.cip\.av-kip-pasif label small\{border-style:dashed;color:GrayText\}/);
});

test('O1 TY.uyari: 10/10 kutusu kit uyarısı (ck-uyari--uyari) + tek eylem', () => {
  let git = 0;
  const kutu = TY.uyari(document, false, () => git++);
  assert.match(kutu.className, /^ck-uyari ck-uyari--uyari av-taslak-dolu$/);
  assert.equal(kutu.children[0].className, 'ck-uyari__govde');
  const b = kutu.children[0].children[1].children[0];
  assert.equal(b.className, 'btn btn-cizgi btn-kucuk'); b.olay('click'); assert.equal(git, 1);
});

test('İnceleme: hakNot hangi hakkın bittiğini söyler (aylık / günlük), TR + EN', () => {
  const m = JS.match(/function hakNot\(\)\{[^\n]*\}(?=\n)/);
  assert.ok(m, 'hakNot hakYok yanında');
  const kur = (KALAN, EN) => new Function('KALAN', 'EN', 'function T(tr,en){return EN?en:tr}' + m[0] + ';return hakNot()')(KALAN, EN);
  assert.equal(kur({ ay: 0, gun: 0 }, false), 'Bu ayki video hakkın bitti.');
  assert.equal(kur({ ay: 0, gun: 3 }, true), 'Your video allowance for this month is used up.');
  assert.equal(kur({ ay: 4, gun: 0 }, false), 'Bugünkü video hakkın bitti; yarın yenilenir.');
  assert.equal(kur({ ay: 4, gun: 0 }, true), "Today's video allowance is used up; it resets tomorrow.");
  assert.equal(kur(null, false), 'Hakkın kalmadı.');
});

test('İnceleme: odak yönetimi — gizlenen kutudan odak düşmez, hata sonrası kutuya, Vazgeç sonrası başlatan düğmeye', () => {
  assert.ok(JS.includes("function notOdak(r,b){var v=r&&r.kod==='vazgec';if(v||!not.hidden)try{(v?b:not).focus()}catch(_){}}"), 'gerekçe kutusuna yönlenen ret odağı gizli kutuya çekmez');
  assert.ok(JS.includes('function notGizle(b){if(not.contains(d.activeElement))try{b.focus()}catch(_){}not.hidden=true;geriAl.hidden=!onceki}'), 'UX bölüm 4 inceleme: şerit gizlenince Geri al satıra döner');
  assert.ok(JS.includes("f.addEventListener('submit',function(e){e.preventDefault();if(mesgul)return;OZ.iptal();kaynakUrl('');\n    if(planNot){notGizle(gonder);") && JS.includes('var k=konuDogru();if(!k)return;notGizle(gonder);'), 'Tekrar dene (submit) odağı Oluştur\'a taşır (UX bölüm 4 inceleme: doğrulamadan sonra)');
  assert.ok(JS.includes("function gelistir(){if(mesgul)return;if(aiNot){notGizle(gel);yaz('not',aiNot);return}var k=konuDogru();if(!k)return;notGizle(gel);"));
  assert.ok(JS.includes('function posttanDoldur(pk){if(mesgul)return;notGizle(gel);mesgulYap(gel,PT);'));
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(r),r,gelistir);notOdak(r,gel)});"), 'İstemi geliştir hatasında odak kutuya');
  assert.ok(JS.includes("yaz('not not-hata',hataYazi({kod:'invalid_output',mod:'istem'}));not.focus();return}"));
  assert.ok(JS.includes("if(od&&!f.contains(d.activeElement))try{not.querySelector('button').focus()}catch(_){}"), 'gelistir başarısında odak body\'de kalmaz (UX bölüm 4: şeridin Geri al düğmesine; gönderiden brifte taşınmaz)');
  assert.ok(JS.includes("yaz('not not-hata',vir&&VRM.hata(r,EN)||hataYazi(r),r,function(){gonder.click()});notOdak(r,gonder)});"));
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(e),e,function(){posttanDoldur(pk)});notOdak(e,gel)});"));
  assert.doesNotMatch(JS, /\.\.not\.hidden=true;mesgulYap/, 'eski çıplak gizleme kalmadı');
});
