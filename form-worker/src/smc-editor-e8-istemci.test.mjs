// E8 (istemci): Editör düzeni — AI ile düzelt anlaşılırlığı (E8-A, smc-editor-ai-panel.test.mjs) + düzen (E8-B, bu dosya):
// ≥1100 px iki sütun (solda önizleme + çizelge, sağda yapışkan denetçi sekmeleri Klip · Metin · Ses · Altyazı · Logo · AI),
// dar ekranda aynı bölümler açılır-kapanır; tek satır üst çubuk; ses/altyazı/müzik grupları (editor-ses.js data-ed8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const yol = (p) => fileURLToPath(new URL(p, kok));
const oku = (p) => readFileSync(yol(p), 'utf8');
const req = createRequire(import.meta.url);
const E = req(yol('assets/editor.js'));
const ED = oku('assets/editor.js');
const SES = oku('assets/editor-ses.js');
const CSS6 = oku('assets/editor-e6.css');
const CSS = oku('assets/editor.css');
const kodYalin = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const islev = (src, ad) => {
  const b = src.indexOf('function ' + ad + '(');
  assert.ok(b >= 0, 'işlev yok: ' + ad);
  let i = src.indexOf('{', b), n = 0;
  for (; i < src.length; i++) { if (src[i] === '{') n++; else if (src[i] === '}' && --n === 0) break; }
  return src.slice(b, i + 1);
};
const depo = (ilk) => {
  const m = new Map(ilk == null ? [] : [['smc-ed8-sekme', ilk]]);
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('E8 sekme belleği: yalnız bilinen sekmeler okunur/yazılır; depo yoksa ya da hata verirse sessiz', () => {
  assert.deepEqual([...E.ED8_SEKMELER], ['klip', 'metin', 'ses', 'altyazi', 'logo', 'ai']);
  for (const s of E.ED8_SEKMELER) assert.equal(E.sekmeOku({ localStorage: depo(s) }), s);
  assert.equal(E.sekmeOku({ localStorage: depo('bozuk') }), '');
  assert.equal(E.sekmeOku({ localStorage: depo(null) }), '');
  assert.equal(E.sekmeOku({}), '');
  assert.equal(E.sekmeOku(null), '');
  assert.equal(E.sekmeOku({ get localStorage() { throw new Error('engelli'); } }), '');
  const d = depo(null);
  E.sekmeYaz({ localStorage: d }, 'altyazi');
  assert.equal(d.m.get('smc-ed8-sekme'), 'altyazi');
  E.sekmeYaz({ localStorage: d }, '<script>');
  assert.equal(d.m.get('smc-ed8-sekme'), 'altyazi', 'bilinmeyen değer yazılmaz');
  assert.doesNotThrow(() => E.sekmeYaz({ localStorage: { setItem() { throw new Error('kota'); } } }, 'ai'));
  assert.doesNotThrow(() => E.sekmeYaz({ get localStorage() { throw new Error('engelli'); } }, 'ai'));
});

test('E8 sözlük: sekme adları TR ve EN', () => {
  for (const k of ['ed8_denetci', 'ed8_klip', 'ed8_metin', 'ed8_ses', 'ed8_altyazi', 'ed8_logo', 'ed8_ai']) {
    assert.ok(typeof E.M.tr[k] === 'string' && E.M.tr[k], 'tr ' + k);
    assert.ok(typeof E.M.en[k] === 'string' && E.M.en[k], 'en ' + k);
  }
  assert.equal(E.M.en.ed8_altyazi, 'Captions');
});

test('E8 sekmeler: APG tablist (role, aria-controls, aria-selected, roving tabindex, ok/Home/End), seçim hatırlanır', () => {
  const kur = kodYalin(islev(ED, 'ed8Kur'));
  assert.ok(kur.includes("role:'tablist'") && kur.includes("'aria-label':T('ed8_denetci')"), 'tablist + ad');
  assert.ok(kur.includes("role:'tab','aria-controls':pi"), 'sekme → panel bağı');
  assert.ok(kur.includes("'aria-expanded':'false','aria-controls':pi"), 'dar ekran bölüm düğmesi aria-expanded + aria-controls');
  for (const k of ["'ArrowRight'", "'ArrowLeft'", "'Home'", "'End'"]) assert.ok(kur.includes(k), 'tuş ' + k);
  assert.ok(kur.includes('e.preventDefault();ed8Sec(s.ad[j],true,true)'), 'oklar odağı taşır ve seçimi hatırlar');
  assert.ok(kur.includes("t.addEventListener('click',function(){ed8Sec(ad,false,true)})"), 'tık seçer + hatırlar');
  assert.ok(kur.includes('var kayitli=sekmeOku(kok);if(kayitli&&s.p[kayitli]){s.sec=kayitli;s.secildi=true}'), 'açılışta kayıtlı sekme');
  assert.ok(ED.includes("ED8_GENIS='(min-width: 1100px)'"), 'kırılım 1100 px');
  const gos = kodYalin(islev(ED, 'ed8Goster'));
  assert.ok(gos.includes("t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1"), 'roving tabindex');
  assert.ok(gos.includes("pn.setAttribute('role','tabpanel');pn.setAttribute('aria-labelledby',t.id)"), 'geniş: tabpanel');
  assert.ok(gos.includes("pn.setAttribute('role','region');pn.setAttribute('aria-labelledby',a.id)"), 'dar: bölge');
  assert.ok(gos.includes('s.liste.hidden=!s.genis') && gos.includes('a.hidden=s.genis'), 'geniş: sekmeler; dar: açılır bölümler');
  // seçili klip bağlama göre Klip sekmesini yalnız kullanıcı başka bir sekmeyi (Ses/AI) seçmemişse açar; tercih yazılmaz
  assert.ok(kodYalin(islev(ED, 'secKur')).includes("ed8Baglam('klip')"));
  const bag = kodYalin(islev(ED, 'ed8Baglam'));
  assert.ok(bag.replace(/\s+/g, '').includes("if(s.secildi&&s.sec!=='klip'&&s.sec!=='metin')return;ed8Sec(ad,false,false)"), 'seçilmiş Ses/AI sekmesi ezilmez');
  const sec = kodYalin(islev(ED, 'ed8Sec'));
  assert.ok(sec.indexOf('s.secildi=true') >= 0 && sec.indexOf('s.secildi=true') < sec.indexOf('sekmeYaz('), 'kalıcı seçim işaretlenir');
  // AI sonucu gelince AI sekmesi görünür olur (tercih yazılmaz)
  assert.ok(ED.includes("sonucGoster:function(kip,fark){ed8Sec('ai',false,false);aiVurguKur(fark)}"), 'AI sonucu → AI sekmesi (UX adım 4: + değişen öğe vurgusu)');
  assert.ok(ED.includes("sekmeAc:function(){if(!ED8)return false;ed8Sec('ai',false,false);return true}"), 'UX adım 4: araç satırındaki AI ile kurgula yalnız AI sekmesini açar (kısayol; tercih yazılmaz, klip seçimi yine Klip\'e geçer)');
  // projeden çıkışta dinleyici kalkar, dışa aktar düğmesi sayfa başına döner
  assert.ok(kodYalin(islev(ED, 'oynaticiKapat')).startsWith('function oynaticiKapat(){if(KY){KY.yokEt();KY=null}ed8Kapat();'), 'E10: önce güvenli kayıt kapanır');
  const lg = kodYalin(islev(ED, 'listeGoster'));
  assert.ok(lg.includes('if(disaB&&disaYuva&&disaB.parentNode!==disaYuva)disaYuva.appendChild(disaB)'), 'dışa aktar düğmesi geri döner');
  assert.ok(lg.includes('if(disaYuva)disaYuva.hidden=true'), 'UX adım 1 (E1): listede eylem yuvası (MP4 dışa aktar) gizli; açık projede yeniden görünür');
  assert.ok(kur.includes('if(disaYuva&&disaB&&disaB.parentNode!==disaYuva)disaYuva.hidden=true'), 'düğme taşınınca boş yuva gizlenir (beyaz boşluk :empty’yi bozar)');
  assert.ok(lg.includes("kolEl.classList.remove('ed8-acik')"));
  const kap = kodYalin(islev(ED, 'ed8Kapat'));
  assert.ok(kap.includes("removeEventListener('change',s.dinle)") && kap.includes('removeListener(s.dinle)'), 'matchMedia dinleyicisi kalkar');
});

test('E8 düzen yalnız taşır: id değişmez, düğümler yeniden yaratılmaz, AI penceresi gizli sekmede kalmaz', () => {
  const kur = kodYalin(islev(ED, 'ed8Kur'));
  assert.ok(kur.includes("['.eap-arac','.eap-durum','dialog']"), 'AI araç satırı + pencere önizleme üstüne (UX adım 4: kurgu hatası AI bölümündeki kurgu düğmesinin altında kalır)');
  assert.ok(kur.includes('sol.appendChild(o.duzen);sol.appendChild(o.cb)'), 'solda önizleme + çizelge');
  assert.ok(kur.includes("bolumler=[['klip',o.sk],['metin',o.mk]]") && kur.includes("bolumler.push(['ai',o.aiK])"));
  assert.ok(kur.includes('o.kayitK.insertBefore(U.kayitDurum,o.kaydetB)') && kur.includes('o.kayitK.appendChild(disaB)'), 'tek satır üst çubuk');
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|cloneNode|\.id=/.test(kur), 'yalnız appendChild/insertBefore');
  // e2Yenile E8'de bölümleri yerinde yeniler
  assert.ok(kodYalin(islev(ED, 'e2Yenile')).includes('var y8=e2Kur(p);if(y8)ed8Dagit(y8,t);return;'));
  // ed8Kur başarısızsa eski düzen
  assert.ok(ED.includes('if(!ed8Kur(bol,{duzen:duzen,cb:cb,sk:sk,mk:mk,aiK:AI?aiK:null,e2El:e2El,kayitK:kayitK,kaydetB:kaydetB}))if(e2El)bol.appendChild(e2El);'));
});

test('E8 editor-ses: dört grup data-ed8; müzik seçimi + düzey ve ses + Seslendir aynı satır; altyazı kaynağı radio grubu', () => {
  for (const ad of ['muzik', 'ses', 'altyazi', 'logo']) assert.ok(SES.includes("setAttribute('data-ed8','" + ad + "')"), ad);
  assert.match(SES, /^\/\* editor-ses\.js\?v=f12 /);
  assert.ok(SES.includes("mSat=el('div','ed-e2-sira')") && SES.includes('mSat.appendChild(dA)'), 'müzik seçimi + düzey');
  assert.ok(SES.includes("var sSat=el('div','ed-e2-sira')") && SES.includes('sSat.appendChild(sat)'), 'ses + Seslendir');
  assert.ok(SES.includes("{id:'ed-e2-kip',role:'radiogroup','aria-labelledby':'ed-e2-kip-b','aria-describedby':'ed-e2-kip-i'}"), 'radiogroup');
  assert.ok(SES.includes("kG.addEventListener('ck-secim'"), 'kit segment olayı');
  assert.ok(SES.includes("aMk.hidden=kip!=='elle'"), 'metin alanı yalnız Elle yaz');
  for (const y of ['innerHTML', 'eval(', 'new Function', '.style.cssText', "setAttribute('style'", 'fetch(']) assert.ok(!kodYalin(SES).includes(y), 'yasak ' + y);
});

test('E8 CSS: editor.css değişmez; iki sütun, yapışkan denetçi, 320 px seçim, 3 satır metin, azaltılmış hareket, zorunlu renkler', () => {
  assert.ok(CSS.startsWith('/* editor.css?v=f28'), 'editor.css aynı');
  assert.ok(!/ed8-/.test(CSS));
  assert.ok(CSS6.startsWith('/* editor-e6.css?v=f9'));
  assert.ok(CSS6.includes('.ed8-alan.ed8-genis{grid-template-columns:minmax(0,1fr) minmax(22rem,26rem)}'));
  assert.ok(CSS6.includes('.ed8-genis .ed8-denetci{position:sticky;top:calc(var(--st-ust) + var(--s2))'));
  assert.ok(/max-block-size:calc\(100vh[^;]*;max-block-size:calc\(100dvh/.test(CSS6), 'dvh + vh yedeği');
  assert.ok(CSS6.includes('.ed8-genis .ed8-sekmeler{position:sticky;top:0;z-index:var(--ck-z-yapiskan);background:var(--surface)}'), 'denetçi kayarken sekmeler üstte');
  assert.ok(CSS6.includes('.ed-bas-eylem[hidden]{display:none}') && !CSS6.includes('.ed-bas-eylem:empty'), 'boş yuva [hidden] ile gizlenir');
  assert.ok(CSS6.includes('.ed8-alan select,.ed8-alan .ed-e2-sec{max-inline-size:320px}'));
  assert.ok(CSS6.includes('.ed8-alan textarea{min-block-size:calc(3lh + var(--s2));field-sizing:content'));
  const rm = CSS6.slice(CSS6.lastIndexOf('@media (prefers-reduced-motion:reduce)'));
  assert.ok(rm.includes('.ed8-ok{transition:none}'));
  // UX adım 7: E7 bölümü kendi forced-colors bloğunu dosya sonuna ekledi; E8 bloğu E8 bölümü içinde aranır
  const e8 = CSS6.slice(CSS6.indexOf('/* ---- E8 düzen'), CSS6.indexOf('/* ---- YOL E6 (UX adım 6)'));
  const fc = e8.slice(e8.lastIndexOf('@media (forced-colors:active)'));
  assert.ok(fc.includes('.ed8-sekme[aria-selected="true"]') && fc.includes('.ed8-akordeon[aria-expanded="true"]'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(/i.test(CSS6.slice(CSS6.indexOf('/* ---- E8 düzen'))), 'yalnız token');
});

test('E8 HTML: JS yüklenmezse sayfa başı ve MP4 düğmesi yerinde (düzen JS ile kurulur); TR/EN aynı', () => {
  for (const p of ['editor.html', 'en/editor.html']) {
    const H = oku(p);
    assert.match(H, /<div class="ed-bas-eylem">\s*<button[^>]*id="ed-disa"/, p);
    assert.ok(!/ed8-|role="tablist"/.test(H), p + ': düzen HTML’de değil');
    assert.ok(H.includes('/assets/editor-ses.js?v=f12" defer') && H.includes('/assets/editor.js?v=f48" defer') && H.includes('/assets/editor-e6.css?v=f9"'), p);
  }
});

/* E8 "Örneği dinle": dinle/dinleDur işlevleri saplarla çalıştırılır (ağ yok) */
function dinleKur({ ttsHata, oynatYok, baglamYok, ornekKip } = {}) {
  const kayit = { tts: [], bildir: [], durdur: 0, abort: 0 };
  let bitti = null;
  const ui = { sesS: { value: 'ses-a' }, dinB: { textContent: '', attr: {}, setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; } } };
  const V2 = {
    sesFiltre: () => [{ id: 'ses-varsayilan' }],
    ttsIste: (a) => { kayit.tts.push(a); return ttsHata ? Promise.reject(ttsHata) : Promise.resolve({ ab: 'AB' }); },
    sesCoz: (ab) => Promise.resolve('BUF:' + ab),
    hataMetni: (e, en) => 'hata:' + e.kod + (en ? ':en' : ''),
  };
  const S = { baglam: () => (baglamYok ? null : { ctx: 1 }), oynat: (buf) => (oynatYok ? null : { durdur() { kayit.durdur++; }, bitince(f) { bitti = f; }, buf }) };
  class AC { constructor() { this.signal = { aborted: false }; } abort() { kayit.abort++; this.signal.aborted = true; } }
  const kokS = { fetch() {}, AbortController: AC };
  const govde = 'var dn={el:null,ac:null,tur:0},yokEdildi=false,ORNEK_ON=new Map(),ORNEK_MAX=8;' + islev(SES, 'dinleDur') + islev(SES, 'dinle') + 'return {dinle,dinleDur,dn,ORNEK_ON};';
  const f = new Function('ui', 'o', 'SV', 'Ses', 'apiBase', 'd', 'kok', 'jeton', 'dil', 'T', 'bildir', govde);
  const r = f(ui, { ornek: !!ornekKip }, () => V2, () => S, () => 'https://api.x', {}, kokS, () => 'j', 'tr', (k) => '[' + k + ']', (m, t) => kayit.bildir.push([m, t]));
  return { ...r, ui, kayit, bitir: () => bitti && bitti() };
}
const mikro = () => new Promise((r) => setImmediate(r));

test('E8 Örneği dinle: ücretsiz örnek (ornek:true) seçili sesle istenir, çalar, ikinci basış durdurur; önbellek ikinci istemi önler', async () => {
  const k = dinleKur();
  k.dinle();
  assert.equal(k.ui.dinB.textContent, '[durdur]', 'basınca Durdur olur');
  assert.equal(k.kayit.tts.length, 1);
  assert.deepEqual(k.kayit.tts[0].govde, { ornek: true, ses: 'ses-a', dil: 'tr' }, 'hak düşmeyen örnek istemi');
  assert.equal(k.kayit.tts[0].api, 'https://api.x');
  await mikro(); await mikro();
  assert.ok(k.dn.el, 'çalıyor');
  assert.equal(k.ui.dinB.attr['aria-busy'], undefined, 'yükleme bitti');
  k.dinle();
  assert.equal(k.kayit.durdur, 1, 'ikinci basış durdurur');
  assert.equal(k.ui.dinB.textContent, '[dinle]');
  assert.equal(k.dn.el, null);
  k.dinle();
  await mikro(); await mikro();
  assert.equal(k.kayit.tts.length, 1, 'aynı ses+dil için önbellekten');
  k.bitir();
  assert.equal(k.ui.dinB.textContent, '[dinle]', 'bitince düğme geri döner');
});

test('E8 Örneği dinle: yüklenirken durdurmak istemi iptal eder; hata kit bildirimiyle (iptal sessiz); örnek görünüm/AudioContext yok', async () => {
  const k = dinleKur();
  k.dinle(); k.dinle();
  assert.equal(k.kayit.abort, 1, 'yüklemede ikinci basış iptal');
  await mikro(); await mikro();
  assert.equal(k.dn.el, null, 'iptal sonrası çalmaz');

  const h = dinleKur({ ttsHata: { kod: 'tts_limit', scope: 'ornek' } });
  h.dinle(); await mikro(); await mikro();
  assert.deepEqual(h.kayit.bildir, [['hata:tts_limit', 'hata']]);
  assert.equal(h.ui.dinB.textContent, '[dinle]');

  const i = dinleKur({ ttsHata: { kod: 'iptal' } });
  i.dinle(); await mikro(); await mikro();
  assert.equal(i.kayit.bildir.length, 0, 'iptal bildirilmez');

  const o = dinleKur({ ornekKip: true });
  o.dinle();
  assert.deepEqual(o.kayit.bildir, [['[ornek]', 'bilgi']]);
  assert.equal(o.kayit.tts.length, 0);

  const b = dinleKur({ baglamYok: true });
  b.dinle();
  assert.deepEqual(b.kayit.bildir, [['[dinle_yok]', 'hata']]);
  assert.equal(b.kayit.tts.length, 0);
});

test('E8 Örneği dinle: düğme Seslendir’in yanında, ücretsiz notu bağlı; ses değişimi ve yokEt durdurur; TR/EN metinler', () => {
  assert.ok(SES.includes("sat.appendChild(ui.dinB);sat.appendChild(ui.sesB)"), 'Dinle → Seslendir sırası');
  assert.ok(SES.includes("'aria-describedby':'ed-e2-dinle-n'") && SES.includes("{id:'ed-e2-dinle-n'}"), 'ücretsiz notu bağlı');
  assert.ok(SES.includes("ui.sesS.addEventListener('change',function(){dinleDur();sesYaz()})"), 'ses değişince durur');
  assert.ok(kodYalin(islev(SES, 'yokEt')).startsWith('function yokEt(){yokEdildi=true;dinleDur();'), 'yokEt durdurur');
  assert.ok(kodYalin(islev(SES, 'dinle')).indexOf('S.baglam()') < kodYalin(islev(SES, 'dinle')).indexOf('ttsIste('), 'AudioContext jest içinde, istemden önce');
  for (const k of ["dinle:'Örneği dinle'", "durdur:'Durdur'", "dinle:'Preview voice'", "durdur:'Stop'", 'ücretsizdir, hak kullanmaz', 'free, uses no credit']) assert.ok(SES.includes(k), k);
});
