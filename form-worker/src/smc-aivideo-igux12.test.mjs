// SMC İçerik geçmişi igux12 (YOL "igux12: AI Video editore=1 giriş parametresi", 25.12; sunucu yok, AI Video alanı):
//   /ai-video?taslak=<id>&editore=1 (EN /en/ai-video?draft=<id>&editore=1) projeyi açar, proje yüklendikten SONRA var olan
//   "Editör’de düzenle" onay penceresi (aivideo-editore.js window.SmcAvEditore) bir kez açılır. Kendiliğinden dışa aktarma yok:
//   aktarım yalnız pencerede onaylanınca başlar. Parametre replaceState ile adresten silinir (yenilemede pencere yeniden açılmaz).
//   Editör kapalı ya da kilitliyse (smcHak.editor) ya da taslak yoksa sessizce yok sayılır. aivideo-editore.js, kabuk, hak değişmez.
// Ölçütler: pencere 1 kez; Vazgeç'te proje değişmez; Editör kapalıyken hiçbir şey olmaz; yeniden yüklemede tekrar açılmaz.
// aivideo.js f84 → f85 → f86 (inceleme: bildirim atlama) (TR + EN ai-video.html + pin testleri + V tabloları).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), EDS = oku('assets/aivideo-editore.js');
function islev(ad, K = JS) { const i = K.indexOf('function ' + ad + '('); assert.ok(i >= 0, ad); let n = 0, j = K.indexOf('{', i); for (; j < K.length; j++) { if (K[j] === '{') n++; else if (K[j] === '}' && --n === 0) break; } return K.slice(i, j + 1); }

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '', value: '', parentNode: null, bagli: true }); }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  remove() { if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; }
  get nextSibling() { const p = this.parentNode; return (p && p.children[p.children.indexOf(this) + 1]) || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  removeEventListener(t, f) { this.dinle[t] = (this.dinle[t] || []).filter((x) => x !== f); }
  olay(t, e = {}) { const l = this.dinle[t] || []; this.dinle[t] = l.slice(); l.forEach((f) => f.call(this, e)); }
  click() { this.olay('click'); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  get isConnected() { return this.bagli; }
  /* yalnız bu dosyadaki seçici: '.sinif' */
  querySelector(sel) { const s = sel.slice(1); return this.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '))[0] || null; }
}
function belge() {
  const d = new Dugum('#document'), body = new Dugum('body'); d.appendChild(body); d.body = body; d.acik = null;
  d.createElement = (ad) => new Dugum(ad); d.createTextNode = (y) => { const n = new Dugum('#text'); n._yazi = y; return n; };
  const qs = d.querySelector.bind(d); d.querySelector = (sel) => (sel === 'dialog[open]' ? d.acik : sel.startsWith('meta') ? null : qs(sel));
  return d;
}
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---- aivideo.js'in gerçek otoParam'ı: sahte location/history ---- */
function otoParamKur(arama, yol = '/ai-video') {
  const w = { location: { search: arama, pathname: yol, hash: '' }, history: { state: null, cagri: [], replaceState(s, _t, u) { this.cagri.push(u); const i = u.indexOf('?'); w.location.search = i < 0 ? '' : u.slice(i); } } };
  const f = new Function('w', 'URLSearchParams', 'var ptBekle="";' + islev('otoParam') + '\nreturn {otoParam:otoParam,pt:function(){return ptBekle}};')(w, URLSearchParams);
  return { w, ...f };
}

test('otoParam: ?taslak=<id>&editore=1 (EN ?draft=) ed=true okur; parametreler tek replaceState ile silinir, başka parametre kalır', () => {
  const { w, otoParam } = otoParamKur('?taslak=avProjeKis01&editore=1&utm=x');
  const r = otoParam();
  assert.equal(r.id, 'avProjeKis01'); assert.equal(r.var_, true); assert.equal(r.ed, true);
  assert.deepEqual(w.history.cagri, ['/ai-video?utm=x'], 'taslak ve editore adresten silinir');
  const en = otoParamKur('?draft=avProjeKis01&editore=1', '/en/ai-video'), re = en.otoParam();
  assert.equal(re.id, 'avProjeKis01'); assert.equal(re.ed, true); assert.deepEqual(en.w.history.cagri, ['/en/ai-video']);
  for (const a of ['?taslak=avProjeKis01', '?taslak=avProjeKis01&editore=0', '?taslak=avProjeKis01&editore=evet', '?taslak=avProjeKis01&editore']) assert.equal(otoParamKur(a).otoParam().ed, false, a);
  const yalniz = otoParamKur('?editore=1'), ry = yalniz.otoParam();
  assert.equal(ry.var_, false, 'taslaksız editore yok sayılır (başlangıç formu)'); assert.deepEqual(yalniz.w.history.cagri, ['/ai-video'], 'yine de adresten silinir');
});

test('yeniden yükleme: ilk okumadan sonra adreste editore kalmaz; ikinci açılışta ed=false (pencere yeniden açılmaz)', () => {
  const { w, otoParam } = otoParamKur('?taslak=avProjeKis01&editore=1');
  assert.equal(otoParam().ed, true);
  assert.equal(w.location.search, '', 'adres temiz');
  const ikinci = otoParamKur(w.location.search).otoParam();
  assert.equal(ikinci.ed, false); assert.equal(ikinci.var_, false);
});

test('otoAc: edOto yalnız istenen proje bulunup açıldıktan sonra (acTaslak sonra); bulunamazsa, ?yeni / ?kaynak / IndexedDB yoksa çağrılmaz', () => {
  const o = islev('otoAc');
  assert.ok(/acTaslak\(t,true,function\(\)\{[^}]*r\.ed&&edOto\(P\)[^}]*\}\)/.test(o), 'proje yüklendikten sonra (acTaslak geri çağrısında)');
  assert.ok(/if\(!\(r\.ed&&edOto\(P\)\)\)otoNot\(m,t\)/.test(o), 'pencere açıldıysa "Proje açıldı" bildirimi yok (inert bölgede duyurulmaz); açılmadıysa bildirim aynen');
  assert.equal(o.split('edOto(').length - 1, 1, 'tek çağrı');
  assert.ok(o.indexOf('if(!t){baslangic();') < o.indexOf('edOto('), 'proje yoksa başlangıç formu, pencere yok');
  assert.ok(/if\(ptBekle\|\|r\.yeni\|\|!r\.var_\|\|!w\.indexedDB\)\{baslangic\(\);/.test(o), 'erken dönüş yolları aynen');
  assert.ok(o.startsWith('function otoAc(){if(otoYapildi){baslangic();return}otoYapildi=true;'), 'sayfa başına bir kez');
  assert.ok(JS.includes("if(!EDA)edY.hidden=true;else P.edB=EDA.kok.querySelector('.av-ed-dugme');"), 'düğme disaPanel EDA kökünden');
  assert.ok(EDS.includes("var b=el('button','btn btn-cizgi av-ed-dugme',M.dugme)"), 'aivideo-editore.js düğme sınıfı (değişmedi)');
});

/* ---- aivideo.js'in gerçek edOto'su ---- */
function edOtoKur({ gizli = false, editor = { acik: true, kilit: false }, ck = true, acikDialog = null } = {}) {
  const d = belge(); d.acik = acikDialog;
  const b = new Dugum('button'); b.className = 'btn btn-cizgi av-ed-dugme'; b.hidden = gizli; let tik = 0; b.addEventListener('click', () => { tik++; });
  const sekme = []; const pp = { edB: b, sk: { ac: (e) => { sekme.push(e); return true; } } };
  const w = { smcHak: editor === null ? undefined : { editor }, ck: ck ? { modal: { ac() {} }, baslat() {} } : undefined };
  const zaman = []; const st = (f, ms) => { zaman.push({ f, ms }); return zaman.length; };
  const ortam = { P: pp };
  /* P (açık proje) ortamdan okunur: olay anında P değişimi için ortam.P değiştirilir, dene() P'yi yeniden okur */
  const edOtoCanli = new Function('w', 'd', 'ortam', 'setTimeout', 'clearTimeout', 'var P;' + islev('edOto').replace('function dene(){', 'function dene(){P=ortam.P;') + '\nreturn function(x){P=ortam.P;return edOto(x)};')(w, d, ortam, st, () => {});
  return { d, b, pp, w, sekme, zaman, ortam, edOto: edOtoCanli, tik: () => tik };
}

test('edOto: Editör açıkken pencere düğmesi tam 1 kez tetiklenir; önce Dışa aktar sekmesi seçilir; sonraki smc:editor olayları yeniden açmaz', () => {
  const k = edOtoKur();
  k.b.addEventListener('click', () => { k.d.acik = new Dugum('dialog'); });
  assert.equal(k.edOto(k.pp), true, 'pencere açıldı: true (bildirim atlanır)');
  assert.equal(k.tik(), 1, 'onay penceresi bir kez');
  assert.deepEqual(k.sekme, [k.b], 'sekme düğmeyi içeren panele');
  assert.equal((k.d.dinle['smc:editor'] || []).length, 0, 'bekleyen dinleyici yok');
  k.d.olay('smc:editor', { detail: { acik: true } }); k.d.olay('smc:editor', { detail: { acik: true } });
  assert.equal(k.tik(), 1, 'tekrar yok');
});

test('edOto: Editör kapalı ya da kilitliyken hiçbir şey olmaz (tık yok, sekme değişmez, dinleyici kalmaz)', () => {
  for (const editor of [{ acik: false, kilit: false }, { acik: false, kilit: true }]) {
    const k = edOtoKur({ gizli: true, editor });
    assert.equal(k.edOto(k.pp), false, 'pencere yok: false (Proje açıldı bildirimi gösterilir)');
    assert.equal(k.tik(), 0, JSON.stringify(editor)); assert.equal(k.sekme.length, 0); assert.equal((k.d.dinle['smc:editor'] || []).length, 0); assert.equal(k.zaman.length, 0);
  }
});

test('edOto: hak henüz gelmediyse smc:editor beklenir (en çok 10 sn); açık gelirse 1 kez, kapalı gelirse hiç; süre dolunca dinleyici kalkar', () => {
  const k = edOtoKur({ gizli: true, editor: null });
  assert.equal(k.edOto(k.pp), false, 'beklerken false: bildirim gösterilir');
  assert.equal(k.tik(), 0); assert.equal(k.d.dinle['smc:editor'].length, 1); assert.equal(k.zaman[0].ms, 10000);
  k.b.hidden = false; k.w.smcHak = { editor: { acik: true, kilit: false } }; // aivideo-editore.js goster() önce kayıtlı: düğme görünür olur
  k.d.olay('smc:editor'); k.d.olay('smc:editor');
  assert.equal(k.tik(), 1); assert.equal(k.d.dinle['smc:editor'].length, 0);

  const h = edOtoKur({ gizli: true, editor: { acik: null, kilit: false } });
  h.edOto(h.pp); assert.equal(h.d.dinle['smc:editor'].length, 1, 'hak hatası (acik null): bekler');
  h.w.smcHak.editor = { acik: false, kilit: true }; h.d.olay('smc:editor');
  assert.equal(h.tik(), 0, 'kilitli geldi: pencere yok'); assert.equal(h.d.dinle['smc:editor'].length, 0);

  const z = edOtoKur({ gizli: true, editor: null });
  z.edOto(z.pp); z.zaman[0].f();
  assert.equal(z.d.dinle['smc:editor'].length, 0, '10 sn sonra dinleyici kalkar');
  z.b.hidden = false; z.w.smcHak = { editor: { acik: true } }; z.d.olay('smc:editor');
  assert.equal(z.tik(), 0, 'geç gelen hak pencere açmaz');
});

test('edOto: proje değiştiyse, düğme sayfadan çıktıysa, kit penceresi yoksa ya da başka pencere açıksa sessiz (kendiliğinden dışa aktarma yok)', () => {
  const p = edOtoKur({ gizli: true, editor: null });
  p.edOto(p.pp); p.ortam.P = { edB: null }; p.b.hidden = false; p.w.smcHak = { editor: { acik: true } }; p.d.olay('smc:editor');
  assert.equal(p.tik(), 0, 'başka projeye geçildi'); assert.equal(p.d.dinle['smc:editor'].length, 0);
  const c = edOtoKur(); c.b.bagli = false; c.edOto(c.pp); assert.equal(c.tik(), 0, 'düğme sayfada değil');
  const k = edOtoKur({ ck: false }); assert.equal(k.edOto(k.pp), false);
  assert.equal(k.tik(), 0, 'ck.modal yoksa aivideo-editore.js onaysız aktarırdı: tıklanmaz'); assert.equal(k.sekme.length, 0);
  const a = edOtoKur({ acikDialog: new Dugum('dialog') }); assert.equal(a.edOto(a.pp), false, 'başka pencere açık: false'); assert.equal(a.tik(), 0, 'açık pencere üstüne açılmaz');
  const y = edOtoKur(); assert.equal(y.edOto({ edB: undefined }), false); assert.equal(y.edOto(null), false); assert.equal(y.tik(), 0, 'EDA yok (dışa aktarma bileşeni yüklenemedi)');
});

/* ---- gerçek aivideo-editore.js + gerçek edOto: Vazgeç'te proje değişmez, dışa aktarma başlamaz ---- */
test('uçtan uca: editore=1 → gerçek "Editör’de düzenle" penceresi 1 kez açılır; Vazgeç → disa() çağrılmaz, film aynen, durum satırı boş, odak düğmeye döner', async () => {
  const d = belge(); const req = createRequire(import.meta.url);
  const pencere = [];
  const ck = { baslat() {}, modal: { ac(dlg, donus) { dlg.attrs.open = ''; d.acik = dlg; pencere.push({ dlg, donus }); } } };
  const w = { document: d, ck, smcHak: { editor: { acik: true, kilit: false } }, sessionStorage: { getItem: () => null }, location: { assign() { throw new Error('gezinme olmamalı'); } } };
  const eski = { window: globalThis.window }; globalThis.window = w;
  delete req.cache[req.resolve(KOK + 'assets/aivideo-editore.js')];
  try { req(KOK + 'assets/aivideo-editore.js'); } finally { globalThis.window = eski.window; }
  assert.ok(w.SmcAvEditore && typeof w.SmcAvEditore.kur === 'function', 'SmcAvEditore');
  const film = { baslik: 'Kış kampanyası', dil: 'tr', sahneler: [{ satirlar: ['Bir'] }, { satirlar: ['İki'] }] }, ilk = JSON.stringify(film);
  const yer = new Dugum('div'), kap = new Dugum('section'); kap.appendChild(yer); d.body.appendChild(kap);
  let disa = 0;
  const EDA = w.SmcAvEditore.kur({ EN: false, yer, film: () => film, oran: () => '9:16', fps: 30, sure: () => 6, kareler: () => [{ bas: 0, kare: 90 }, { bas: 90, kare: 90 }], disa: () => { disa++; return true; } });
  const b = EDA.kok.querySelector('.av-ed-dugme'); assert.ok(b && !b.hidden, 'Editör açık: düğme görünür');
  const sekme = []; const pp = { edB: b, sk: { ac: (e) => { sekme.push(e); return true; } } };
  const edOto = new Function('w', 'd', 'P', 'setTimeout', 'clearTimeout', islev('edOto') + '\nreturn edOto;')(w, d, pp, setTimeout, clearTimeout);
  assert.equal(edOto(pp), true, 'gerçek pencere eşzamanlı açılır: true'); await bekle();
  assert.equal(pencere.length, 1, 'pencere 1 kez'); assert.equal(pencere[0].donus, b, 'kapanınca odak düğmeye');
  assert.deepEqual(sekme, [b]);
  const dlg = pencere[0].dlg; assert.equal(dlg.className, 'ck-modal av-ed-dlg'); assert.ok(dlg.textContent.includes('Editör’de düzenle') && dlg.textContent.includes('AI Video projen değişmez.'));
  assert.equal(edOto(pp), false); await bekle(); assert.equal(pencere.length, 1, 'pencere açıkken ikinci çağrı yeni pencere açmaz');
  dlg.returnValue = 'iptal'; delete dlg.attrs.open; d.acik = null; dlg.olay('close'); await bekle(); await bekle(250);
  assert.equal(disa, 0, 'Vazgeç: dışa aktarma başlamaz'); assert.equal(JSON.stringify(film), ilk, 'Vazgeç: proje değişmez');
  assert.equal(b.getAttribute('aria-busy'), null); const dur = kap.hepsi((x) => x.className.includes('av-ed-durum'))[0]; assert.ok(dur && dur.hidden, 'durum satırı gizli');
  assert.equal(d.body.hepsi((x) => x.tagName === 'DIALOG').length, 0, 'pencere DOM’dan kalkar');

  /* aynı sayfada yeniden çağrı yok: otoAc sayfa başına bir kez; kullanıcı düğmeye kendisi basarsa yine aynı pencere (mevcut davranış) */
  b.click(); await bekle(); assert.equal(pencere.length, 2);
  const dlg2 = pencere[1].dlg; dlg2.returnValue = 'tamam'; dlg2.olay('close'); await bekle();
  assert.equal(disa, 1, 'onaylanınca (kullanıcı) dışa aktarma başlar: kendiliğinden değil');
});

test('kapsam: aivideo-editore.js f5 aynen (içerik ve ?v), hak-cip.js/kabuk dokunulmadı; edOto yalnız aivideo.js açılışında; dize ve satır içi stil yok', () => {
  assert.ok(EDS.startsWith('/* aivideo-editore.js?v=f7 '));
  for (const [ad, H] of [['ai-video.html', oku('ai-video.html')], ['en/ai-video.html', oku('en/ai-video.html')]]) {
    assert.equal(H.split('<script src="/assets/aivideo.js?v=f103" defer></script>').length - 1, 1, ad);
    assert.ok(!H.includes('/assets/aivideo.js?v=f85"'), ad + ' eski');
    assert.ok(H.includes('/assets/aivideo-editore.js?v=f7"') && H.indexOf('/assets/aivideo-editore.js?v=f7"') < H.indexOf('/assets/aivideo.js?v=f103"'), ad + ' sıra');
  }
  const e = islev('edOto');
  assert.ok(!/innerHTML|style\.|T\(|'[^']*\s[^']*'/.test(e.replaceAll("'.av-ed-dugme'", '').replaceAll("'dialog[open]'", '').replaceAll("'smc:editor'", '').replaceAll("'function'", '')), 'kullanıcı metni / stil yok');
  assert.equal(JS.split('edOto(').length - 1, 2, 'tanım + otoAc çağrısı');
  assert.ok(JS.split('\n').length <= 900, 'aivideo.js ≤ 900 satır');
});
