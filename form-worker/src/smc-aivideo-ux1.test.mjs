// SMC AI Video UX adım 1 (22.12): G6-1 (hata/bitişte hak yeniden okunur), O1 (tek kit durum kutusu: ck-uyari + ck-durum__kod +
// tek eylem), G7-2 (pasif Yaratıcı kilit ikonu + pasif görünüm), O4 (üretimde birincil "Video oluşturuluyor…", ikinciller gizli,
// ilerleme düğmenin altında), O11/O16 (maliyet satırı birincilin hemen üstünde, hak çipi hangi hakkı saydığını söyler).
// İnceleme turu: sınır reddi yalnız plan isteğinde gerekçe kutusuna, ay/gün ayrı hak metni (hakNot), odak yönetimi (notOdak/notGizle),
// Vazgeç bilgi türünde, gerekçe varken maliyet satırı gizli, pasif Yaratıcı kuralı segment tabanından güçlü, maliyette birim, rol dalı kalktı.
// aivideo.js f46, aivideo.css f26, aivideo-brif.js f4, aivideo-ozel.js f16, aivideo-taslak-yaz.js f3.
// AX8 (23.12): plan arızasında kutudaki Tekrar dene tek birincil (A 5.1), taslak_dolu reddi açılıştaki 10/10 kutusuyla aynı (A 5.2),
// kod satırı "Kod: AV-503" / "Code: AV-503" (A 5.3, O16). İnceleme: 5xx ile gelen sınır kodlarında Tekrar dene yok, plan isteği 10/10'da
// sunucuya gitmez (doluRed), duyuru kutudaki "Kod:" terimiyle, ≤860 hata kutusunda birincil varken düğme satırı yapışmaz.
// aivideo.js f73, aivideo-brif.js f8, aivideo.css f52.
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
  /* AX8 inceleme: sunucu bazı sınırları 503 ile döner (daily_usd_cap, yaratici_kapasite); bugün tekrar denemek işe yaramaz */
  for (const kod of ['daily_usd_cap', 'yaratici_kapasite', 'quota', 'taslak_dolu', 'too_large']) assert.equal(BR.tekrarMi({ kod, durum: 503 }), false, kod + ' 503');
});

test('O1 durum(): ck-uyari yapısı, iç kod yalnız ck-durum__kod, Yeniden dene tek düğme (btn-cizgi btn-kucuk)', () => {
  let tik = 0;
  const k = BR.durum(null, { tur: 'hata', metin: 'Sunucu şu an yanıt vermiyor. Hata kodu: AV-503.', kod: 'AV-503', eylem: { tekrar: () => tik++ } });
  assert.equal(k.className, 'ck-uyari ck-uyari--hata av-durum');
  assert.equal(k.getAttribute('role'), null, 'kutuya rol verilmez (form notu duyur() ile okunur, çift okuma yok)');
  const [g] = k.children;
  assert.equal(g.className, 'ck-uyari__govde');
  assert.deepEqual(g.children.map((x) => x.className), ['ck-uyari__metin', 'ck-durum__kod', 'ck-uyari__eylem']);
  assert.equal(g.children[0].textContent, 'Sunucu şu an yanıt vermiyor.', 'kod metinden çıkar');
  assert.equal(g.children[1].textContent, 'Kod: AV-503', 'AX8 (O16): kit/Editör kalıbı');
  const b = g.children[2].children[0];
  assert.equal(b.tagName, 'BUTTON'); assert.equal(b.type, 'button'); assert.equal(b.className, 'btn btn-cizgi btn-kucuk'); assert.equal(b.textContent, 'Yeniden dene');
  b.olay('click'); assert.equal(tik, 1);
  const en = BR.durum(null, { EN: true, tur: 'hata', metin: 'Server busy. Error code: AV-502.', kod: 'AV-502', eylem: { tekrar() {} } });
  assert.equal(en.children[0].children[0].textContent, 'Server busy.');
  assert.equal(en.children[0].children[1].textContent, 'Code: AV-502');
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
  assert.ok(JS.includes("f.insertBefore(dlU,ml);ml.hidden=true}}"), '10/10 kutusunda maliyet satırı yok (AX8: açılış ve plan reddi aynı dluKur)');
});

test('O1: form notu tek yardımcıdan (BR.durum); geçici arızada Yeniden dene, 10/10 Bir taslak sil, kota Planını yükselt', () => {
  assert.match(JS, /function yaz\(sinif,m,r,fn\)\{[^]*?\}not\.hidden=false;if\(!BR\.durum\)\{not\.className=sinif;not\.textContent=m\}else BR\.durum\(not,/);
  assert.match(JS, /kod:r&&sayi\(r\.durum\)>=500\?'AV-'\+r\.durum:''/);
  assert.match(JS, /eylem:r&&YUKSELT\.indexOf\(r\.kod\)>=0\?\{yukselt:true\}:r&&r\.kod==='taslak_dolu'\?\{yazi:T\('Bir proje sil','Delete a project'\)/);
  assert.match(JS, /r&&fn&&BR\.tekrarMi\(r\)\?\{tekrar:fn,birincil:fn===tkP\}:null\}\);vurgu\(!!not\.querySelector\('\[data-birincil\]'\)\);duyur\(BR\.durum\?m\.replace\(T\(' Hata kodu: ',' Error code: '\),T\(' Kod: ',' Code: '\)\):m\)\}/, 'AX8 (A 5.1): plan arızasında Yeniden dene birincil');
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(r),r,gelistir)"), 'İstemi geliştir hatasında Yeniden dene');
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(e),e,function(){posttanDoldur(pk)})"), 'posttan hatasında Yeniden dene');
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
  assert.ok(JS.includes('function notGizle(b){if(not.contains(d.activeElement))try{b.focus()}catch(_){}not.hidden=true;geriAl.hidden=!onceki;vurgu(false)}'), 'UX bölüm 4 inceleme: şerit gizlenince Geri al satıra döner; AX8: Video oluştur birincile döner');
  assert.ok(JS.includes("f.addEventListener('submit',function(e){e.preventDefault();if(mesgul)return;OZ.iptal();kaynakUrl('');\n    if(planNot){notGizle(gonder);") && JS.includes('var k=konuDogru();if(!k)return;notGizle(gonder);'), 'Yeniden dene (submit) odağı Oluştur\'a taşır (UX bölüm 4 inceleme: doğrulamadan sonra)');
  assert.ok(JS.includes("function gelistir(){if(mesgul)return;if(aiNot){notGizle(gel);yaz('not',aiNot);return}var k=konuDogru();if(!k)return;notGizle(gel);"));
  assert.ok(JS.includes('function posttanDoldur(pk){if(mesgul)return;notGizle(gel);mesgulYap(gel,PT);'));
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(r),r,gelistir);notOdak(r,gel)});"), 'İstemi geliştir hatasında odak kutuya');
  assert.ok(JS.includes("yaz('not not-hata',hataYazi({kod:'invalid_output',mod:'istem'}));not.focus();return}"));
  assert.ok(JS.includes("if(od&&!f.contains(d.activeElement))try{not.querySelector('button').focus()}catch(_){}"), 'gelistir başarısında odak body\'de kalmaz (UX bölüm 4: şeridin Geri al düğmesine; gönderiden brifte taşınmaz)');
  assert.ok(JS.includes("yaz('not not-hata',vir&&VRM.hata(r,EN)||hataYazi(r),r,tkP);notOdak(r,gonder)});") && JS.includes('function tkP(){gonder.click()}'));
  assert.ok(JS.includes("yaz('not not-hata',hataYazi(e),e,function(){posttanDoldur(pk)});notOdak(e,gel)});"));
  assert.doesNotMatch(JS, /\.\.not\.hidden=true;mesgulYap/, 'eski çıplak gizleme kalmadı');
});

/* ---------- AX8 (A 5.1, A 5.2, A 5.3 / O16): hata ve sınır tekilleştirme, "Kod:" biçimi ----------
   Davranış: aivideo.js'in gerçek yaz/notGizle/tkP/vurgu/dluKur kaynağı küçük bir DOM taklidinde çalışır (BR, TY gerçek modüller). */
class El {
  constructor(d, ad) { Object.assign(this, { d, tagName: ad.toUpperCase(), children: [], parentNode: null, className: '', id: '', _y: '', attrs: {}, dinle: {}, hidden: false, type: '', href: '', tabIndex: 0 }); }
  get classList() { const e = this, l = () => e.className.split(/\s+/).filter(Boolean); return {
    contains: (c) => l().includes(c),
    toggle: (c, on) => { const v = l().filter((x) => x !== c); if (on === undefined ? !l().includes(c) : on) v.push(c); e.className = v.join(' '); },
    replace: (a, b) => { if (!l().includes(a)) return false; e.className = l().map((x) => (x === a ? b : x)).join(' '); return true; },
    add: (c) => { if (!l().includes(c)) e.className = l().concat(c).join(' '); }, remove: (c) => { e.className = l().filter((x) => x !== c).join(' '); } }; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  get firstChild() { return this.children[0] || null; }
  get isConnected() { return true; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; }
  toggleAttribute(k, on) { const v = on === undefined ? !(k in this.attrs) : !!on; if (v) this.attrs[k] = ''; else delete this.attrs[k]; return v; }
  get textContent() { return this._y + this.children.map((c) => c.textContent).join(''); } set textContent(v) { this._y = String(v); this.children = []; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); } olay(t) { (this.dinle[t] || []).forEach((f) => f.call(this, { type: t })); }
  click() { this.olay('click'); } focus() { this.d.activeElement = this; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  contains(x) { return x === this || this.hepsi((c) => c === x).length > 0; }
  closest(s) { let n = this; while (n) { if (s === 'form' && n.tagName === 'FORM') return n; if (s === '[hidden]' && n.hidden) return n; n = n.parentNode; } return null; }
  esle(s) { return s === 'button' ? (c) => c.tagName === 'BUTTON' : (c) => c.hasAttribute(s.slice(1, -1)); }
  querySelector(s) { return this.hepsi(this.esle(s))[0] || null; }
  querySelectorAll(s) { return this.hepsi(this.esle(s)); }
}
const AX8_YAZ = (() => { const i = JS.indexOf('function yaz(sinif,m,r,fn){'); return JS.slice(i, JS.indexOf('\n', i)); })();
const AX8_DLU = (() => { const i = JS.indexOf('function dluKur(){'); const m = JS.slice(i).match(/^function dluKur\(\)\{[^\n]*?ml\.hidden=true\}\}/); return m && m[0]; })();
const AX8_DINLE = "['input','change'].forEach(function(t){f.addEventListener(t,function(){vurgu(false)})});";
function ax8Form(EN) {
  const d = { activeElement: null }; d.createElement = (ad) => new El(d, ad);
  const f = d.createElement('form'), not = d.createElement('div'), ml = d.createElement('p'), sira = d.createElement('div');
  const gonder = d.createElement('button'); gonder.className = 'btn btn-ana'; gonder.type = 'submit'; gonder.setAttribute('data-birincil', '');
  not.hidden = true; f.appendChild(not); f.appendChild(ml); f.appendChild(sira); sira.appendChild(gonder);
  const S = { d, f, not, ml, gonder, duyuru: [], gonderildi: 0, taslakAcildi: 0 };
  gonder.addEventListener('click', () => { S.gonderildi++; });
  const kod = 'var planNot="",pnE=false,pn=null,dlU=null,mesgul=false,onceki=null,geriAl={hidden:true},notY={nextSibling:not};' + AX8_DLU + AX8_YAZ + AX8_DINLE +
    ';return {yaz:yaz,notGizle:notGizle,tkP:tkP,dluKur:dluKur,acilis:function(){planNot=TY.metin("dolu",EN);dluKur()},durum:function(){return {planNot:planNot,dlU:dlU}}}';
  const yardim = { T: (a, b) => (EN ? b : a), sayi: (x) => (typeof x === 'number' && isFinite(x) ? x : null), YUKSELT: ['quota', 'trial_ended', 'kredi_yetersiz', 'plan'],
    duyur: (m) => S.duyuru.push(m), hakYok: () => false, pnYaz() {}, taslaklar: () => { S.taslakAcildi++; }, brifAl: () => ({}) };
  const eski = globalThis.document; globalThis.document = d;
  try { Object.assign(S, new Function('d', 'f', 'not', 'ml', 'gonder', 'BR', 'TY', 'EN', 'T', 'sayi', 'YUKSELT', 'duyur', 'hakYok', 'pnYaz', 'taslaklar', 'brifAl', kod)(d, f, not, ml, gonder, BR, TY, EN, yardim.T, yardim.sayi, yardim.YUKSELT, yardim.duyur, yardim.hakYok, yardim.pnYaz, yardim.taslaklar, yardim.brifAl)); } finally { globalThis.document = eski; }
  S.cagir = (fn) => { const e = globalThis.document; globalThis.document = d; try { return fn(); } finally { globalThis.document = e; } };
  S.amber = () => f.hepsi((c) => c.hasAttribute('data-birincil')).concat(gonder.hasAttribute('data-birincil') && !f.contains(gonder) ? [gonder] : []);
  return S;
}

test('AX8 (A 5.3, O16): kod satırı "Kod: AV-503" / "Code: AV-503" (Editör kalıbı); kodun kendisi ve hataYazi metni aynen', () => {
  const k = BR.durum(null, { tur: 'hata', metin: 'AI şu an yoğun; biraz sonra yeniden dene. Hata kodu: AV-503.', kod: 'AV-503', eylem: null });
  assert.equal(k.children[0].children[0].textContent, 'AI şu an yoğun; biraz sonra yeniden dene.', 'hataYazi eki metinden yine ayıklanır');
  assert.equal(k.children[0].children[1].className, 'ck-durum__kod'); assert.equal(k.children[0].children[1].textContent, 'Kod: AV-503');
  const en = BR.durum(null, { EN: true, tur: 'hata', metin: 'AI is busy right now; try again shortly. Error code: AV-503.', kod: 'AV-503' });
  assert.equal(en.children[0].children[0].textContent, 'AI is busy right now; try again shortly.'); assert.equal(en.children[0].children[1].textContent, 'Code: AV-503');
  const SRC = oku('assets/aivideo-brif.js').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(SRC.includes("(EN ? 'Code: ' : 'Kod: ') + kod") && !/'Hata kodu: '\)|'Error code: '\)/.test(SRC), 'eski etiket yok');
  assert.ok(JS.includes("m+=T(' Hata kodu: AV-'+r.durum+'.',' Error code: AV-'+r.durum+'.')"), 'hataYazi metinleri değişmez (kutuya girerken ayıklanır)');
  assert.ok(JS.includes("T(' Hakkın düşmedi.',' No allowance was used.')"), '"Hakkın düşmedi" eki aynen');
});

test('AX8 (A 5.1): durum() tekrar.birincil → btn-ana + data-birincil; verilmezse ya da başka eylemde btn-cizgi', () => {
  const b1 = BR.durum(null, { tur: 'hata', metin: 'x', eylem: { tekrar() {}, birincil: true } }).children[0].children[1].children[0];
  assert.equal(b1.className, 'btn btn-ana btn-kucuk'); assert.equal(b1.getAttribute('data-birincil'), '');
  const b2 = BR.durum(null, { tur: 'hata', metin: 'x', eylem: { tekrar() {} } }).children[0].children[1].children[0];
  assert.equal(b2.className, 'btn btn-cizgi btn-kucuk'); assert.equal(b2.getAttribute('data-birincil'), null);
  const b3 = BR.durum(null, { tur: 'uyari', metin: 'x', eylem: { yazi: 'Bir taslak sil', fn() {}, birincil: true } }).children[0].children[1].children[0];
  assert.equal(b3.className, 'btn btn-cizgi btn-kucuk', 'birincil yalnız Yeniden dene için'); assert.equal(b3.getAttribute('data-birincil'), null);
  const b4 = BR.durum(null, { tur: 'hata', metin: 'x', eylem: { tekrar() {}, birincil: 'evet' } }).children[0].children[1].children[0];
  assert.equal(b4.className, 'btn btn-cizgi btn-kucuk', 'yalnız true');
});

test('AX8 (A 5.1, A12): plan arızasında kutudaki Yeniden dene tek birincil, Video oluştur konu/ayar değişene kadar ikincil; eylem sayısı aynı', () => {
  assert.ok(AX8_DLU && AX8_YAZ.includes('function vurgu(v){') && JS.includes(AX8_DINLE), 'kaynak parçaları bulundu');
  for (const EN of [false, true]) {
    const S = ax8Form(EN);
    S.cagir(() => S.yaz('not not-hata', EN ? 'AI is busy right now; try again shortly. Error code: AV-503.' : 'AI şu an yoğun; biraz sonra yeniden dene. Hata kodu: AV-503.', { kod: 'llm_busy', mod: 'plan', durum: 503 }, S.tkP));
    assert.equal(S.not.hidden, false);
    const td = S.not.querySelector('button');
    assert.equal(td.textContent, EN ? 'Try again' : 'Yeniden dene'); assert.equal(td.className, 'btn btn-ana btn-kucuk'); assert.ok(td.hasAttribute('data-birincil'));
    assert.equal(S.gonder.className, 'btn btn-cizgi', 'Video oluştur ikincil'); assert.ok(!S.gonder.hasAttribute('data-birincil'));
    assert.equal(S.gonder.getAttribute('aria-disabled'), null, 'Video oluştur pasif değil: eylem sayısı aynı');
    assert.deepEqual(S.amber(), [td], 'sayfada tek birincil');
    assert.equal(S.not.querySelector('[data-birincil]'), td);
    assert.equal(sinifli(S.not, 'ck-durum__kod')[0].textContent, EN ? 'Code: AV-503' : 'Kod: AV-503');
    td.click(); assert.equal(S.gonderildi, 1, 'Yeniden dene aynı gönderimi yapar (tkP → gonder.click; planTohum korunur)');
    /* konu değişince: Video oluştur birincile döner, kutudaki Tekrar dene ikincile iner (kutu ve kodu kalır) */
    S.f.olay('input');
    assert.equal(S.gonder.className, 'btn btn-ana'); assert.ok(S.gonder.hasAttribute('data-birincil'));
    assert.equal(td.className, 'btn btn-cizgi btn-kucuk'); assert.ok(!td.hasAttribute('data-birincil'));
    assert.equal(S.not.hidden, false, 'hata kutusu kalır'); assert.deepEqual(S.amber(), [S.gonder]);
    /* ayar değişimi (change) da aynı; zaten birincilken dokunmaz (gereksiz öznitelik değişimi yok) */
    const S2 = ax8Form(EN); S2.cagir(() => S2.yaz('not not-hata', 'x', { kod: 'ag', mod: 'plan' }, S2.tkP));
    assert.ok(!S2.gonder.hasAttribute('data-birincil'), 'ağ hatası (kod yok) da aynı');
    S2.f.olay('change'); assert.ok(S2.gonder.hasAttribute('data-birincil')); assert.deepEqual(S2.amber(), [S2.gonder]);
    let degisim = 0; const sa = S2.gonder.setAttribute.bind(S2.gonder); S2.gonder.setAttribute = (k, v) => { degisim++; sa(k, v); }; const ta = S2.gonder.toggleAttribute.bind(S2.gonder); S2.gonder.toggleAttribute = (k, v) => { degisim++; return ta(k, v); };
    S2.f.olay('input'); assert.equal(degisim, 0);
    /* yeni gönderim (notGizle) de birincili geri verir: üretimde Video oluşturuluyor… görünür kalır (CSS .av-uretiliyor) */
    const S3 = ax8Form(EN); S3.cagir(() => S3.yaz('not not-hata', 'x', { kod: 'llm_timeout', mod: 'plan' }, S3.tkP));
    S3.not.querySelector('button').focus(); S3.cagir(() => S3.notGizle(S3.gonder));
    assert.equal(S3.not.hidden, true); assert.ok(S3.gonder.hasAttribute('data-birincil')); assert.equal(S3.gonder.className, 'btn btn-ana'); assert.equal(S3.d.activeElement, S3.gonder);
  }
});

test('AX8 (A 5.1): istem/posttan arızası, sınır ve 10/10 kutularında Video oluştur birincil kalır', () => {
  const S = ax8Form(false);
  const gelistir = () => {};
  S.cagir(() => S.yaz('not not-hata', 'AI şu an yoğun.', { kod: 'llm_busy', mod: 'istem', durum: 503 }, gelistir));
  assert.equal(S.not.querySelector('button').className, 'btn btn-cizgi btn-kucuk', 'birincil başka iş yapıyor: kutu eylemi ikincil');
  assert.deepEqual(S.amber(), [S.gonder]);
  /* önce plan arızası, sonra başka bir yazı (ör. Geri al bilgisi) kutuyu ezerse birincil geri döner */
  S.cagir(() => S.yaz('not not-hata', 'x', { kod: 'llm_busy', mod: 'plan', durum: 503 }, S.tkP)); assert.ok(!S.gonder.hasAttribute('data-birincil'));
  S.cagir(() => S.yaz('not', 'Önceki istem geri yüklendi.')); assert.deepEqual(S.amber(), [S.gonder]); assert.equal(S.gonder.className, 'btn btn-ana');
  /* plan sınırı (kredi): Planını yükselt bağlantısı, düğme yok */
  const K = ax8Form(false); K.cagir(() => K.yaz('not not-hata', 'Kredin yetmiyor.', { kod: 'kredi_yetersiz', mod: 'istem' }, K.tkP));
  assert.equal(K.not.querySelector('button'), null); assert.deepEqual(K.amber(), [K.gonder]);
});

test('AX8 (A 5.2, A19): plan isteğinin taslak_dolu reddi açılıştaki doluMu yoluyla aynı: Oluştur pasif + aria-describedby + aynı TY.uyari, maliyet yok', () => {
  for (const EN of [false, true]) {
    const A = ax8Form(EN), B2 = ax8Form(EN);
    A.cagir(() => A.acilis());
    B2.cagir(() => B2.yaz('not not-hata', TY.metin('dolu', EN), { kod: 'taslak_dolu', mod: 'plan', durum: 409 }, B2.tkP));
    for (const S of [A, B2]) {
      const { planNot, dlU } = S.durum();
      assert.equal(planNot, TY.metin('dolu', EN));
      assert.ok(dlU && dlU.className.includes('ck-uyari--uyari') && dlU.className.includes('av-taslak-dolu'));
      assert.equal(dlU.id, 'av-taslak-dolu'); assert.equal(S.gonder.getAttribute('aria-describedby'), 'av-taslak-dolu');
      assert.equal(S.gonder.getAttribute('aria-disabled'), 'true'); assert.equal(S.ml.hidden, true, 'maliyet satırı yok');
      assert.equal(S.f.children.indexOf(dlU), S.f.children.indexOf(S.ml) - 1, 'kutu maliyet satırının yerinde (düğmelerin hemen üstünde)');
      assert.equal(S.not.hidden, true, 'ikinci (hata) kutusu yok');
      assert.equal(S.gonder.className, 'btn btn-ana'); assert.ok(S.gonder.hasAttribute('data-birincil'), 'pasif birincil (amber değil: panel.css aria-disabled)');
      assert.equal(sinifli(S.f, 'ck-uyari').length, 1);
    }
    /* iki yol aynı DOM: sınıf, metin, düğme */
    const ozet = (S) => S.f.children.map((c) => c.tagName + '.' + c.className + (c.hidden ? '[gizli]' : '') + ':' + (c.hidden ? '' : c.textContent));
    assert.deepEqual(ozet(B2), ozet(A));
    /* reddin yolu: duyurulur, odak "Bir taslak sil"e (pasif Oluştur'a basınca olan aynı yer), düğme taslak listesini açar */
    const sil = B2.durum().dlU.querySelector('button');
    assert.equal(B2.d.activeElement, sil); assert.equal(sil.textContent, TY.metin('silGit', EN)); assert.deepEqual(B2.duyuru, [TY.metin('dolu', EN)]);
    sil.click(); assert.equal(B2.taslakAcildi, 1);
  }
  /* dal yalnız plan isteğinde; TY yoksa eski kutu yolu */
  assert.ok(JS.includes("if(TY&&r&&r.mod==='plan'&&r.kod==='taslak_dolu'){planNot=TY.metin('dolu',EN);dluKur();notGizle(gonder);duyur(planNot);dlU.querySelector('button').focus();return}"));
  assert.ok(JS.includes("if(!planNot)doluMu().then(function(x){if(!x||planNot||!f.isConnected)return;planNot=TY.metin('dolu',EN);dluKur()});"), 'açılış aynı kurucuyu kullanır');
  assert.ok(JS.includes("var planTohum=null;"), 'planTohum aynen');
});

test('AX8 ?v: aivideo.js f73 + aivideo-brif.js f8 + aivideo.css f52 (TR + EN); eski ?v yok', () => {
  for (const y of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(y);
    assert.ok(H.includes('<script src="/assets/aivideo-brif.js?v=f14" defer></script>') && H.includes('<script src="/assets/aivideo.js?v=f103" defer></script>'), y);
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f74">'), y);
    for (const e of ['aivideo.js?v=f70"', 'aivideo.js?v=f71"', 'aivideo-brif.js?v=f5"', 'aivideo-brif.js?v=f6"', 'aivideo.css?v=f50"', 'aivideo.js?v=f72"', 'aivideo-brif.js?v=f7"', 'aivideo.css?v=f51"']) assert.ok(!H.includes(e), y + ' ' + e);
  }
});

/* ---------- AX8 inceleme: sınır kodlarında Tekrar dene yok, 10/10'da plan sunucuya gitmez, duyuru "Kod:" der, ≤860 yapışkan satır ---------- */
test('AX8 inceleme (1): 503 ile gelen sınır (daily_usd_cap, yaratici_kapasite) uyarıdır; Yeniden dene çıkmaz, Video oluştur birincil kalır', () => {
  for (const EN of [false, true]) {
    for (const kod of ['daily_usd_cap', 'yaratici_kapasite']) {
      const S = ax8Form(EN);
      S.cagir(() => S.yaz('not not-hata', (EN ? 'Limit reached.' : 'Sınıra ulaşıldı.') + (EN ? ' Error code: AV-503.' : ' Hata kodu: AV-503.'), { kod, mod: 'plan', durum: 503 }, S.tkP));
      assert.equal(S.not.hidden, false); assert.ok(S.not.className.includes('ck-uyari--uyari'), kod + ': uyarı türü');
      assert.equal(S.not.querySelector('button'), null, kod + ': kutuda Yeniden dene yok');
      assert.deepEqual(S.amber(), [S.gonder], kod + ': tek birincil Video oluştur'); assert.equal(S.gonder.className, 'btn btn-ana');
    }
  }
});

test('AX8 inceleme (2): plan isteği önce cihazdaki 10/10\'a bakar; doluysa sunucuya gitmez, ret mod:plan ile yaz()\'a (açılıştaki kutu)', async () => {
  const PARCA = "doluRed().then(function(){return istek(govde,95000)},function(e){e.mod='plan';throw e}).then(function(y){try{";
  assert.ok(JS.includes(PARCA), 'plan isteği doluRed ardından');
  assert.ok(JS.indexOf('govde.tohum=planTohum') < JS.indexOf(PARCA), 'tohum istekten önce (aynen)');
  const kos = (dolu) => { let gitti = 0; const doluRed = () => (dolu ? Promise.reject({ kod: 'taslak_dolu' }) : Promise.resolve()); const istek = () => { gitti++; return Promise.resolve({ ok: 1 }); };
    return new Function('doluRed', 'istek', 'govde', 'return ' + PARCA.slice(0, PARCA.indexOf('.then(function(y){try{')))(doluRed, istek, { mod: 'plan' }).then((y) => ({ y, gitti }), (r) => ({ r, gitti })); };
  const a = await kos(true); assert.equal(a.gitti, 0, 'kredi harcanmaz'); assert.deepEqual(a.r, { kod: 'taslak_dolu', mod: 'plan' });
  const b = await kos(false); assert.equal(b.gitti, 1); assert.deepEqual(b.y, { ok: 1 });
  /* reddin yaz() yolu: açılıştaki kutu, ikinci hata kutusu yok */
  const S = ax8Form(false); S.cagir(() => S.yaz('not not-hata', TY.metin('dolu', false), a.r, S.tkP));
  assert.equal(S.not.hidden, true); assert.equal(S.gonder.getAttribute('aria-describedby'), 'av-taslak-dolu'); assert.equal(S.gonder.getAttribute('aria-disabled'), 'true');
});

test('AX8 inceleme (3): duyuru kutudaki kod satırıyla aynı terimi okur ("Kod: AV-503" / "Code: AV-503"); hataYazi metni aynen', () => {
  for (const EN of [false, true]) {
    const S = ax8Form(EN);
    S.cagir(() => S.yaz('not not-hata', EN ? 'AI is busy right now; try again shortly. Error code: AV-503.' : 'AI şu an yoğun; biraz sonra yeniden dene. Hata kodu: AV-503.', { kod: 'llm_busy', mod: 'plan', durum: 503 }, S.tkP));
    assert.deepEqual(S.duyuru, [EN ? 'AI is busy right now; try again shortly. Code: AV-503.' : 'AI şu an yoğun; biraz sonra yeniden dene. Kod: AV-503.']);
    assert.equal(sinifli(S.not, 'ck-durum__kod')[0].textContent, EN ? 'Code: AV-503' : 'Kod: AV-503');
  }
});

test('AX8 inceleme (4): ≤860 hata kutusunda birincil (Yeniden dene) varken düğme satırı yapışık kalmaz; dosya sonunda bölüm başlığıyla', () => {
  const i = CSS.lastIndexOf('/* ---------- AX8 inceleme (A12, ≤860)');
  assert.ok(i > 0 && i > CSS.lastIndexOf('/* ---------- UX bölüm 10'), 'yeni kural dosyanın sonunda');
  assert.ok(CSS.slice(i).includes('@media (max-width:860px){\n  .av-form:not([aria-busy]):has(>.av-durum:not([hidden]) [data-birincil])>.av-eylem{position:static;box-shadow:none}\n}'));
  assert.ok(CSS.includes('.av-form:not([aria-busy]):has(>.av-eylem>[data-birincil][aria-disabled="true"])>.av-eylem{position:static;box-shadow:none}'), 'pasif Oluştur kuralı aynen');
  assert.equal(BR.durum(null, { metin: 'x' }).className, 'ck-uyari av-durum', 'form notu .av-durum sınıfını alır (seçici buna bağlı; .not sınıfı ezilir)');
});
