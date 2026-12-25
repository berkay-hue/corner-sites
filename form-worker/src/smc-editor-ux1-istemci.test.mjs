// node --test src/smc-editor-ux1-istemci.test.mjs — Editör UX adım 1 (E1), yalnız editör dosyaları:
// (1) seçici pencerelerde yerel liste kalkanı (studyo-hesap.css .dlg ul madde imi/girintisini ezer) + Kütüphaneden ekle alt bilgisi
//     tek satır (solda Kapat, sağda birincil "N öğeyi ekle"; 0 seçimde pasif + neden metni);
// (2) "Kaydedildi · 14:05" editörün kendi durum alanında (sabit ölçü, :empty gizleme yok, tek aria-live=polite; kabuk bandı yok),
//     Kaydet temizken ikincil, kirliyken birincil (tek data-birincil, smcBirincil yeniden çalışır);
// (3) liste görünümünde "MP4 dışa aktar" gizli, 0 klipte dışa aktarma pasif + nedeni yazılı (aria-describedby), bırakma notunda WebP,
//     AI panelinin ikinci Geri al düğmesi (.eap-geri) kalktı (araç çubuğundaki Geri al AI.geriAl çağırır).
// İnceleme: seçici dipi yapışkan (+ odak kaydırma), Kaydet meşgulken genişlik sabit, aynı metinli kayıt yeniden duyurulur,
//     paneldeki tek başına Yinele kalktı (araç çubuğu çifti kalır), tekil "Öğeyi ekle".
// Ağ yok.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const ED = oku('assets/editor.js');
const ciplak = yorumsuz(ED);
const AIP = oku('assets/editor-ai-panel.js');
const AIPc = yorumsuz(AIP);
const CSS = oku('assets/editor.css');
const CSSc = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };
const islev = (src, ad) => {
  const i = src.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad + ' bulunamadı');
  let j = src.indexOf('{', i), n = 0;
  for (let k = j; k < src.length; k++) {
    if (src[k] === '{') n++;
    else if (src[k] === '}' && --n === 0) return src.slice(i, k + 1);
  }
  throw new Error(ad + ' kapanmadı');
};

/* ---------- (1) seçici: liste kalkanı + alt bilgi ---------- */
test('CSS kalkan: .dlg .ed-sec-izgara ve .dlg .ed-dp-liste madde imi/girinti yok; özgüllük studyo-hesap .dlg ul (0,1,1) üstünde', () => {
  assert.ok(CSSc.includes('.dlg .ed-sec-izgara,.dlg .ed-dp-liste{list-style:none;padding:0}'));
  // (0,2,0) > (0,1,1): iki sınıf seçicisi, element seçicisinden güçlü
  const kural = CSSc.match(/\.dlg \.ed-sec-izgara,\.dlg \.ed-dp-liste\{/);
  assert.ok(kural && kural.index > CSSc.indexOf('.ed-sec-izgara{'), 'kalkan dosya sonunda (UX adım 1 başlığı altında)');
  assert.ok(CSS.indexOf('/* ---------------- UX adım 1 (E1) ---------------- */') < CSS.indexOf('.dlg .ed-sec-izgara,.dlg .ed-dp-liste{'));
  // satır içi stil ya da !important ile değil
  assert.ok(!/\.ed-sec-izgara[^{]*\{[^}]*!important/.test(CSSc));
});

test('Kütüphaneden ekle HTML (TR/EN): "Daha fazla göster" ızgaranın altında, alt bilgide yalnız Kapat (birincili JS sağa ekler)', () => {
  const metin = { tr: ['Daha fazla göster', 'Kapat'], en: ['Show more', 'Close'] };
  for (const [dil, H] of Object.entries(SAYFA)) {
    const re = new RegExp('<ul class="ed-sec-izgara" id="ed-sec-izgara" aria-labelledby="ed-sec-b"></ul>\\s*'
      + '<button type="button" class="btn btn-cizgi ed-sec-daha" id="ed-sec-daha" hidden>' + metin[dil][0] + '</button>\\s*'
      + '<div class="dlg-alt ed-sec-alt">\\s*<button type="button" class="btn btn-metin" data-kapat>' + metin[dil][1] + '</button>\\s*</div>');
    assert.match(H, re, dil);
    assert.equal(H.split('id="ed-sec-daha"').length - 1, 1, dil + ' tek "daha fazla"');
    assert.ok(!/style=/.test(H.slice(H.indexOf('id="dlg-ed-sec"'), H.indexOf('id="dlg-ed-sec"') + 1500)), dil + ' satır içi stil yok');
  }
});

test('CSS alt bilgi: tek satır (nowrap), Kapat solda, birincil sağda; gizli birincil ve "daha fazla" yer kaplamaz', () => {
  assert.ok(CSSc.includes('.ed-sec-alt{flex-wrap:nowrap;justify-content:space-between;align-items:center}'));
  assert.ok(CSSc.includes('.ed-sec-alt .ed6-sec-cok{margin-inline-start:auto}'));
  assert.ok(CSSc.includes('.ed-sec-alt .ed6-sec-cok[hidden],.ed-sec-daha[hidden]{display:none}'));
});

test('seçici JS: birincil alt bilgiye eklenir (data-ck-birincil, 0 seçimde aria-disabled + neden metnine bağlı); boş Kütüphanede gizli', () => {
  assert.ok(ciplak.includes("secCokB=dugme('btn btn-ana ed6-sec-cok',T('sec_yok'),{'aria-disabled':'true','data-ck-birincil':'','aria-describedby':'ed6-sec-sayi'})"));
  assert.ok(ciplak.includes("secSayi=el('p','ince ed6-sec-sayi',T('sec_neden'),{role:'status',id:'ed6-sec-sayi'})"));
  assert.ok(ciplak.includes("var secDip=el('div','ed-sec-dip');"));
  assert.ok(ciplak.includes('dAlt.parentNode.insertBefore(secDip,dAlt);secDip.appendChild(secCubuk);secDip.appendChild(dAlt);dAlt.appendChild(secCokB)'), 'birincil Kapat ile aynı satırda, ikisi tek yapışkan dipte');
  assert.ok(!ciplak.includes('secCubuk.appendChild(secCokB)'), 'birincil artık ipucu çubuğunda değil');
  // f32: değiştirme kipinde (secDeg) neden ve düğme metni kendi anahtarlarıyla; ekleme kipi aynı
  assert.ok(ciplak.includes("var sm=secDeg?T(n?'degistir_secildi':'degistir_sec_neden'):(n?T('sec_secildi',{n:n}):T('sec_neden'))"), '0 seçimde neden yazılı');
  assert.ok(ciplak.includes("secCokB.textContent=secDeg?T(n?'degistir_uygula':'degistir_sec_yok'):(n?(n===1?T('sec_cok_1'):T('sec_cok',{n:n})):T('sec_yok'))"));
  assert.ok(ciplak.includes('if(secCokB)secCokB.hidden=!secIz.children.length;'), 'boş Kütüphane: alt bilgide yalnız Kapat (boş durumun kendi birincili var)');
});

test('seçici metinleri TR (sen dili) / EN: "N öğeyi ekle", tekil, neden', () => {
  assert.equal(E.metin('tr', 'sec_cok', { n: 2 }), '2 öğeyi ekle');
  assert.equal(E.metin('en', 'sec_cok', { n: 2 }), 'Add 2 items');
  assert.equal(E.metin('tr', 'sec_cok_1'), 'Öğeyi ekle');
  assert.equal(E.metin('en', 'sec_cok_1'), 'Add 1 item');
  assert.equal(E.metin('tr', 'sec_neden'), 'Henüz seçim yok. Eklemek için en az bir öğe seç.');
  assert.equal(E.metin('en', 'sec_neden'), 'Nothing selected yet. Select at least one item to add.');
});

/* ---------- (2) kayıt durumu + Kaydet birincilliği ---------- */
test('kayıt durumu kutusu: :empty gizleme yok, sabit ölçü (boşken yer tutar → CLS yok)', () => {
  assert.ok(!/\.ed-kayit-durum:empty/.test(CSSc), ':empty{display:none} kalktı');
  const k = CSSc.match(/\.ed-kayit-durum\{([^}]*)\}/g) || [];
  const son = k[k.length - 1] || '';
  assert.ok(/inline-size:7\.5rem/.test(son) && /min-block-size:calc\(var\(--ck-lh-12\) \* 2\);line-height:var\(--ck-lh-12\)/.test(son), 'sabit genişlik + en az yükseklik');
  assert.ok(/display:inline-flex/.test(son));
});

test('kayıt durumu alanı: tek aria-live=polite (role=status değil), Kaydet ilk çizimde ikincil', () => {
  assert.ok(ciplak.includes("U.kayitDurum=el('span','ince ed-kayit-durum',null,{'aria-live':'polite'})"));
  assert.ok(!/kayitDurum=el\([^)]*role/.test(ciplak));
  assert.ok(ciplak.includes("var kaydetB=dugme('btn btn-cizgi',T('kaydet'),{id:'ed-kaydet'})"));
  assert.ok(!ciplak.includes("dugme('btn btn-ana',T('kaydet')"));
  assert.ok(ciplak.includes('U.kaydetB=kaydetB'));
});

test('kirliKur: metin yalnız değişince yazılır; kirliyken Kaydet btn-ana + data-birincil, temizken btn-cizgi; smcBirincil yeniden çalışır', () => {
  const f = yorumsuz(islev(ED, 'kirliKur'));
  // E10: otomatik kayıt yakında/sürüyorken kirli durum "Kaydediliyor…"
  assert.ok(f.includes("var m=k?(KY&&KY.bekliyorMu()?T('kaydediliyor'):T('kaydedilmedi')):(S.kaydedildi?(S.kayitSaat?T('kaydedildi_saat',{s:S.kayitSaat}):T('kaydedildi')):'')"));
  assert.ok(f.includes('if(U.kayitDurum&&U.kayitDurum.textContent!==m)U.kayitDurum.textContent=m;'));
  // f32: boş projede (0 klip) Kaydet kirli olsa da ikincil; sayfanın birincili önizlemedeki "Bilgisayardan seç"
  // E10: otomatik kayıt sağlıklıyken Kaydet ikincil (KY.elleGerek)
  assert.ok(f.includes('var kb=U.kaydetB,kbB=k&&kl().length>0&&(!KY||KY.elleGerek());'));
  assert.ok(f.includes("kb.hasAttribute('data-birincil')!==kbB"), 'yalnız durum değişince dokunur');
  assert.ok(f.includes("kb.classList.toggle('btn-ana',kbB);kb.classList.toggle('btn-cizgi',!kbB)"));
  assert.ok(f.includes("if(kbB)kb.setAttribute('data-birincil','');else kb.removeAttribute('data-birincil')"));
  assert.ok(f.includes("if(typeof kok.smcBirincil==='function')kok.smcBirincil()"));
  assert.ok(!/data-ck-birincil/.test(f), 'data-ck-birincil panel.js isaretle()’nin işi (tek öğe)');
});

test('kayıt başarısı: saat durum alanına yazılır, kabuk bandına "Kaydedildi" bildirimi gitmez; boyut uyarısı yine bildirilir', () => {
  assert.ok(!/a\.bildir\(T\('kaydedildi'\)/.test(ciplak));
  const i = ciplak.indexOf('S.kayitSaat=saatYaz();');
  assert.ok(i > 0 && i < ciplak.indexOf('S.kaydedildi=true;kirliKur();', i), 'saat kirliKur’dan önce');
  assert.ok(ciplak.includes("S.kaydedildi=false;S.kayitSaat='';"), 'proje açılınca sıfırlanır');
  // E10: otomatik turda boyut uyarısı proje başına bir kez (her kayıtta bant açmaz); elle kayıtta her sefer bildirilir
  assert.ok(ciplak.includes("if(bd.uyari&&(!oto||boyutOto!==p)){if(oto)boyutOto=p;a.bildir(T('boyut_uyari',{b:bd.bayt,m:bd.max}),'uyari')}"));
  assert.ok(/new Intl\.DateTimeFormat\(DIL==='en'\?'en-GB':'tr-TR',\{hour:'2-digit',minute:'2-digit'\}\)/.test(ciplak));
  assert.ok(yorumsuz(islev(ED, 'saatYaz')).includes("try{return SF?SF.format(new Date()):''}catch(_){return ''}"), 'Intl yoksa boş → düz "Kaydedildi"');
});

test('kayıt metinleri TR/EN', () => {
  assert.equal(E.metin('tr', 'kaydedildi_saat', { s: '14:05' }), 'Kaydedildi · 14:05');
  assert.equal(E.metin('en', 'kaydedildi_saat', { s: '14:05' }), 'Saved · 14:05');
  assert.equal(E.metin('tr', 'kaydedildi'), 'Kaydedildi');
});

/* ---------- (3) dışa aktarma görünürlüğü/nedeni, WebP, tek Geri al ---------- */
test('liste görünümünde dışa aktar yuvası gizli; proje açılınca (ed8Kur taşımazsa) yeniden görünür', () => {
  const lg = yorumsuz(islev(ED, 'listeGoster'));
  assert.ok(lg.includes('if(disaYuva)disaYuva.hidden=true;'));
  assert.ok(!lg.includes('disaYuva.hidden=false'));
  assert.ok(yorumsuz(islev(ED, 'projeGoster')).includes('if(disaYuva&&disaB&&disaB.parentNode===disaYuva)disaYuva.hidden=false;'));
});

test('0 klipte dışa aktar pasif ve nedeni yazılı: boş bırakma alanında #ed-disa-neden, düğmeye aria-describedby', () => {
  // f32: neden boş çizelge şeridinin tek satırında (eski büyük bırakma kutusu önizlemeye taşındı)
  assert.ok(ciplak.includes("bosSatir.appendChild(el('span','ed-disa-neden',T('disa_neden'),{id:'ed-disa-neden'}));"));
  const f = yorumsuz(islev(ED, 'disaDurum'));
  assert.ok(f.includes('disaB.disabled=!S.proje||!kl().length||!!DS;'));
  assert.ok(f.includes("if(S.proje&&!kl().length&&!DS&&d.getElementById('ed-disa-neden'))disaB.setAttribute('aria-describedby','ed-disa-neden');else disaB.removeAttribute('aria-describedby')"));
  assert.equal(E.metin('tr', 'disa_neden'), 'Dışa aktarmak için önce bir klip ekle.');
  assert.equal(E.metin('en', 'disa_neden'), 'Add a clip first to export.');
});

test('bırakma notu WebP içerir (TR/EN)', () => {
  assert.equal(E.metin('tr', 'birak_not', { mb: '50 MB' }), 'MP4, MOV, WebM, PNG, JPG, WebP · video en fazla 50 MB');
  assert.equal(E.metin('en', 'birak_not', { mb: '50 MB' }), 'MP4, MOV, WebM, PNG, JPG, WebP · video up to 50 MB');
});

test('AI paneli: ikinci Geri al (.eap-geri) yok, geriAl() API ve durum().geri durur; araç çubuğu Geri al AI.geriAl çağırır', () => {
  assert.ok(!AIPc.includes('eap-geri'));
  assert.ok(!/geri_al:|kisayol_geri:/.test(AIPc), 'kullanılmayan metinler kalktı');
  assert.ok(/function geriAl\(\)/.test(AIPc));
  assert.ok(AIPc.includes('[aiGitB,gecB]'), 'UX adım 4: araç satırında AI bölümüne giden düğme + Sürüm geçmişi (kurgu penceresi bölümden açılır)');
  assert.ok(!AIPc.includes('eap-yinele') && !/yineleB/.test(AIPc), 'panelde tek başına Yinele yok (araç çubuğu Geri al/Yinele çifti kalır)');
  assert.ok(!/kisayol_yinele:|\byinele:'/.test(AIPc), 'kullanılmayan Yinele metinleri kalktı');
  assert.ok(/function yinele\(\)/.test(AIPc), 'yinele() API durur');
  assert.ok(/AI\.yinele\(\)/.test(ciplak), 'araç çubuğu Yinele AI paneline devreder');
  assert.ok(/AI\.geriAl\(\)/.test(ciplak), 'editör geri al AI paneline devreder');
  // Düzelt düğmesi davranışı (E8 A3, kilitsiz 0'da etkin) bu adımda değişmedi
  assert.ok(AIPc.includes('duzeltB'));
});

test('?v: editor.css f16, editor.js f24, editor-ai-panel.js f7 — başlıklar ve TR/EN sayfalarda tek', () => {
  assert.ok(CSS.startsWith('/* editor.css?v=f27 '));
  assert.ok(ED.startsWith('/* editor.js?v=f44 '));
  assert.ok(AIP.startsWith('/* editor-ai-panel.js?v=f10 '));
  for (const [dil, H] of Object.entries(SAYFA)) {
    assert.equal(H.split('/assets/editor.css?v=f27"').length - 1, 1, dil);
    assert.equal(H.split('/assets/editor.js?v=f44" defer').length - 1, 1, dil);
    assert.equal(H.split('/assets/editor-ai-panel.js?v=f10" defer').length - 1, 1, dil);
    assert.ok(!/editor\.css\?v=f1[23]"|editor\.js\?v=f(19|20)"|editor-ai-panel\.js\?v=f[45]"/.test(H), dil + ' eski ?v yok');
  }
});

/* ---------- inceleme düzeltmeleri ---------- */
test('seçici: seçim çubuğu + alt bilgi tek yapışkan dipte (uzun Kütüphanede "N öğeyi ekle" kaydırmadan görünür)', () => {
  const dip = CSSc.match(/\.ed-sec-dip\{([^}]*)\}/);
  assert.ok(dip, '.ed-sec-dip kuralı');
  assert.ok(/position:sticky/.test(dip[1]) && /inset-block-end:0/.test(dip[1]) && /background:var\(--surface\)/.test(dip[1]));
  assert.ok(/z-index:var\(--ck-z-yapiskan\)/.test(dip[1]), 'z-index belirteçle');
  assert.ok(CSSc.includes('.ed-sec-dip .ed6-sec-cubuk{position:static;padding:0;border-block-start:0;background:none}'), 'iç içe ikinci yapışkan yok');
  assert.ok(CSS.indexOf('/* ---------------- UX adım 1 (E1) ---------------- */') < CSS.indexOf('.ed-sec-dip{'));
});

test('seçici: dipin altında kalan odak ortaya kaydırılır (focusin; dipin kendi öğeleri ve eksik API korunur)', () => {
  assert.ok(ciplak.includes("secDlg.addEventListener('focusin',function(ev){var h=ev.target;"));
  assert.ok(ciplak.includes("if(!h||!secDip.isConnected||secDip.contains(h)||typeof h.getBoundingClientRect!=='function'||typeof h.scrollIntoView!=='function')return;"));
  assert.ok(ciplak.includes("if(h.getBoundingClientRect().bottom>secDip.getBoundingClientRect().top)h.scrollIntoView({block:'center'})"));
});

test('Kaydet: meşgulken (dönen simge) genişlik sabit — boşta yarım simge+boşluk kadar fazladan iç boşluk', () => {
  assert.ok(CSSc.includes('.ed-kayit>.btn{padding-inline:calc(var(--s3) + (var(--s4) + var(--s1b)) / 2)}'));
  assert.ok(CSSc.includes('.ed-kayit>.btn[aria-busy="true"]{padding-inline:var(--s3)}'));
  assert.ok(CSSc.indexOf('.ed-kayit>.btn{') < CSSc.indexOf('.ed-kayit>.btn[aria-busy="true"]{'), 'meşgul kuralı sonra');
});

test('kayıt başarısı: metin aynı kalırsa (aynı dakikada ikinci kayıt) alan boşaltılıp yeniden yazılır → yeniden duyurulur', () => {
  assert.ok(ciplak.includes("var kdEl=U.kayitDurum,kdOnce=kdEl?kdEl.textContent:'';"));
  const i = ciplak.indexOf("var kdEl=U.kayitDurum,kdOnce=kdEl?kdEl.textContent:'';");
  const j = ciplak.indexOf('S.kaydedildi=true;kirliKur();', i);
  assert.ok(j > i && j - i < 200, 'önceki metin kirliKur’dan önce alınır');
  assert.ok(ciplak.includes("if(kdEl&&kdEl.textContent===kdOnce&&kdOnce){kdEl.textContent='';setTimeout(function(){if(kdEl.isConnected&&U.kayitDurum===kdEl)kirliKur()},120)}"));
});
