/* Social Media Corner · hesap: marka sesi kurulumu (Faz 11, tembel modül)
   smc-hesap.js yalnız kurulum sayfasında import eder (window.ckModulAl ya da yerel import). Yüklenince DOM'a dokunmaz;
   kur(C) bölümü bağlar. C: smc-hesap.js yardımcıları; değişken durum C.kullanici() / C.taslak() ile okunur, C.tekrar(f) "Yeniden dene"yi kurar, C.on.voice
   J'nin önden başlattığı /app/voice sözüdür (hsux4).
   hsux5 (OZ-2, OZ-3, OZ-5, OZ-8, UX-11, VE-13, YENİ-3; K5, K6): ilk kurulum = kayıtlı ses yok (!voice.updated_at; alanların doluluğuna
   bakılmaz). İlk kurulum üç adımlı sihirbazdır; bitince (ya da boşken "Şimdilik atla" ile) ?r= hedefine, yoksa Genel bakış'a gidilir.
   "Kurulumu sonra tamamla" dolu alan varsa önce kaydeder (hata → bildirim, sayfada kalınır). Kayıtlı seste düzenleme kipi: adım listesi
   düğme olur (her adıma doğrudan), her adımda birincil "Kaydet", kayıttan sonra aynı adımda kalınır; adım rozeti ve atla gizlenir,
   başlık altında "Son güncelleme: {t}". Kayıt sürerken (Kaydet, Kurulumu bitir ya da "sonra tamamla") ikinci kayıt başlamaz.
   hsux9 (UX-10, HI-14, VE-14 istemci): adım listesi tek göstergedir (rozet kalktı; tamamlanan adımda ✓, HTML'de, li.bitti ile görünür).
   30 kelimede "Kelime ekle" alanı salt okunur ve aria-disabled, "Ekle" aria-disabled (alanda yazmaya ya da Enter'a basılırsa sınır cümlesi
   çıkar). Kelime yazıldığı biçimde listeye girer ("LinkedIn" "LinkedIn" kalır); tekrar denetimi sunucunun (platform.js voiceIn,
   gen-prompt.js fold) kod noktası katlamasının istemci kopyasıyla yapılır (katla).
   Modül kipinde (sıkı) çalışır. TR metinler kaynakta; EN karşılıkları C.en ile smc-hesap sözlüğüne eklenir. */
(function(){
'use strict';
var M=window.ckModul=window.ckModul||{};if(M['hesap-kurulum'])return;
M['hesap-kurulum']={kur:function(C){
var d=document,$$=C.$$,$=C.$,el=C.el,t=C.t,dil=C.dil,ORNEK=C.ORNEK,sayi=C.sayi,perf=C.perf,hataYaz=C.hataYaz,bildir=C.bildir,bosMu=C.bosMu,mesgul=C.mesgul,zaman=C.zaman,notBirak=C.notBirak,gitYol=C.gitYol,yol=C.yol,donusR=C.donusR,tarih=C.tarih,istek=C.istek,bolumYok=C.bolumYok,genelHata=C.genelHata,ekran=C.ekran,hataGoster=C.hataGoster,oturumBitti=C.oturumBitti,tonAd=C.tonAd;
if(dil==='en')C.en({"Bir kelime en fazla 40 karakter olabilir.":"Each word can be at most 40 characters.",
"Bu kelime zaten listede.":"This word is already on the list.",
"Devam":"Continue",
"En fazla 3 ton seçebilirsin.":"You can pick up to 3 tones.",
"En fazla 30 kelime ekleyebilirsin.":"You can add up to 30 words.",
"Henüz kelime yok.":"No words yet.",
"Kaydet":"Save",
"Kaldır: {k}":"Remove: {k}",
"Kurulumu bitir":"Finish setup",
"Marka sesi kaydedilemedi. Alanları kontrol edip yeniden dene.":"Brand voice couldn’t be saved. Check the fields and try again.",
"Yasaklı kelime":"Banned words",
"Şimdilik atla":"Skip for now",
"Yasaklı kelimede | işaretini kullanma.":"Don't use the | character in banned words.",
"{n} / 3":"{n} / 3",
"{n} / 30":"{n} / 30",
"{n} adet":"{n}",
"Örnek gönderi":"Sample posts"});

/* ---- kurulum: marka sesi ---- */
var adim=1,kelimeler=[],ilkKurulum=true,TONLAR=[],guncel='',kayitta=false;
function secilenTon(){return TONLAR.filter(function(x){return x.checked}).map(function(x){return x.value})}
/* PUT /app/voice gövdesi (biçimi değişmez) ve dolu mu: dört alandan biri yeter (J gbSesDolu ile aynı kural) */
function govdeAl(){return {sector:$('#sektor').value,tones:secilenTon(),samples:[1,2,3].map(function(i){return $('#ornek-'+i).value.trim()}).filter(Boolean),banned:kelimeler.slice()}}
function govdeDolu(g){return !!(g.sector||g.tones.length||g.samples.length||g.banned.length)}
/* atla hedefi: ?r= (J aynı adresi #k-atla'ya yazar), yoksa Genel bakış */
function atlaYol(){return donusR()||yol('genel')}
/* OZ-8: ilk kurulumda dört alan da boşsa adım 3'te kayıt yok; birincil "Şimdilik atla" olur */
function bosAtla(){return ilkKurulum&&adim===3&&!govdeDolu(govdeAl())}
/* Adım 3'te "sonra tamamla" gizli: birincil ("Kurulumu bitir" ya da boşken "Şimdilik atla") aynı işi yapar, iki eşdeğer eylem kalmaz */
function eylemCiz(){var y=$('#k-devam-yazi'),a=$('#k-atla');
  if(y)y.textContent=t(!ilkKurulum?'Kaydet':adim<3?'Devam':bosAtla()?'Şimdilik atla':'Kurulumu bitir');
  if(a)a.hidden=!ilkKurulum||adim===3}
/* tarih ayrı parça: dar ekranda "Son güncelleme:" sonrasında kırılır, gün ile ay arasında kırılmaz (.hs-tarih-t) */
function tarihCiz(){var p=$('#k-tarih');if(!p)return;var m=!ilkKurulum&&guncel?tarih(guncel):'';p.textContent='';p.hidden=!m;if(!m)return;
  var s=t('Son güncelleme: {t}',{t:m}),i=s.indexOf(m);if(i<0){p.textContent=s;return}
  if(i)p.appendChild(d.createTextNode(s.slice(0,i)));p.appendChild(el('span','hs-tarih-t',m));if(i+m.length<s.length)p.appendChild(d.createTextNode(s.slice(i+m.length)))}
function kurulumCiz(){
  var duz=!ilkKurulum,ol=$('.adimlar');if(ol)ol.toggleAttribute('data-duzen',duz);
  $$('[data-panel]').forEach(function(p){p.hidden=+p.getAttribute('data-panel')!==adim});
  $$('.adimlar li').forEach(function(li){var n=+li.getAttribute('data-adim'),b=$('button',li);li.classList.toggle('bitti',!duz&&n<adim);if(n===adim)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
    /* düzenlemede odaklanan düğme de "geçerli adım" der (li görünüm için kalır) */
    if(b){b.disabled=!duz;if(duz&&n===adim)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')}});
  $('#k-geri').hidden=duz||adim===1;
  tarihCiz();tonSay();ornekSay();kelimeCiz();
}
function adimGit(n){if(n===adim||n<1||n>3)return;adim=n;kurulumCiz();var h=$('#h-panel-'+adim);if(h)h.focus()}
function tonSay(){$('#ton-sayac').textContent=t('{n} / 3',{n:secilenTon().length})}
function ornekSay(){[1,2,3].forEach(function(i){$('#ornek-'+i+'-say').textContent=t('{n} / {m}',{n:sayi($('#ornek-'+i).value.length),m:sayi(2200)})});
  var acik=$$('[data-ornek]').filter(function(x){return !x.hidden}).length;$('#ornek-ekle').hidden=acik>=3}
/* HI-14: 30 kelimede alan ve Ekle aria-disabled (odaklanır, okunur; kit Ekle tıklamasını durdurur). Alan salt okunur: yazılan metin alanda
   sessizce kalmaz; yazmaya ya da Enter'a basınca sınır cümlesi çıkar (sinirUyar). Kelime silinince sınır cümlesi kalkar. */
var SINIR='En fazla 30 kelime ekleyebilirsin.';
function sinirCiz(){var dolu=kelimeler.length>=30,i=$('#kelime'),h=$('#kelime-hata');
  ['#kelime','#kelime-ekle'].forEach(function(q){var x=$(q);if(!x)return;if(dolu)x.setAttribute('aria-disabled','true');else x.removeAttribute('aria-disabled')});
  if(!i)return;i.readOnly=dolu;if(!dolu&&h&&h.textContent===t(SINIR))hataYaz(i,'')}
function sinirUyar(){var h=$('#kelime-hata');if(!h||h.textContent!==t(SINIR))hataYaz($('#kelime'),SINIR)}
function kelimeCiz(){
  var u=$('#kelimeler');u.textContent='';
  kelimeler.forEach(function(k,i){var li=el('li','kelime');li.appendChild(el('span',null,k));
    var b=el('button',null,'×',{type:'button','aria-label':t('Kaldır: {k}',{k:k})});
    b.addEventListener('click',function(){kelimeler.splice(i,1);kelimeCiz();$('#kelime').focus()});li.appendChild(b);u.appendChild(li)});
  /* sayaç aria-live: yalnız değer değişince yazılır (adım geçişinde ve her Ekle denemesinde aynı sayı yeniden duyurulmaz) */
  var sy=$('#kelime-say'),yz=t('{n} / 30',{n:kelimeler.length});if(sy.textContent!==yz)sy.textContent=yz;
  if(!kelimeler.length)u.appendChild(el('li','ipucu',t('Henüz kelime yok.')));
  sinirCiz();ozetCiz();
}
/* VE-14: tekrar denetimi katlanmış biçimde; sunucunun (platform.js voiceIn: fold(k).f.trim() || k) birebir istemci kopyası, gen-prompt.js
   fold/fold1 ile aynı kural: kod noktası başına U+FE00–FE0F ve görünmezler atlanır, Türkçe harf tablosu, tek kod noktalık NFKC, tek kod
   noktalık küçük harf, benzer harf tablosu (Kiril, Yunan). "LinkedIn", "linkedin", "LINKEDIN", "lınkedın" aynı kelime. toLocaleLowerCase('tr')
   kullanılmaz ("LinkedIn"i "lınkedın" yapıp "linkedin"den ayırırdı). Sunucu kuralı değişirse burası da değişir (smc-hesap-hsux9 testi eşler). */
var KATLA={'İ':'i','I':'i','ı':'i','Ş':'s','ş':'s','Ç':'c','ç':'c','Ö':'o','ö':'o','Ü':'u','ü':'u','Ğ':'g','ğ':'g'};
var BENZER={'а':'a','с':'c','ԁ':'d','е':'e','һ':'h','і':'i','ј':'j','к':'k','о':'o','р':'p','ѕ':'s','у':'y','α':'a','ε':'e','ι':'i','κ':'k','ν':'v','ο':'o','ρ':'p','τ':'t','υ':'u'};
var GORUNMEZ=/^[\u00AD\u034F\u115F\u1160\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u3164\uFEFF\uFFA0\u{E0000}-\u{E007F}\uFE00-\uFE0F]$/u;
function katla1(c){if(KATLA[c])return KATLA[c];var n=c.normalize('NFKC');if(Array.from(n).length===1)c=n;
  if(KATLA[c])c=KATLA[c];else{var l=c.toLowerCase();if(Array.from(l).length===1)c=l}return BENZER[c]||c}  // lint-izin: sunucu fold1 eşi; Türkçe harfler önce KATLA tablosuyla katlanır, I/İ buraya gelmez
function katla(s){s=String(s);var f='';Array.from(s).forEach(function(c){if(!GORUNMEZ.test(c))f+=katla1(c)});return f.trim()||s}
function kelimeEkle(){
  var i=$('#kelime'),yeni=i.value.split(',').map(function(x){return x.trim()}).filter(Boolean),hata='',kalan=[];
  yeni.forEach(function(k){
    if(/[|\n\r\u0085\u2028\u2029]/.test(k)){hata=hata||'Yasaklı kelimede | işaretini kullanma.';kalan.push(k);return}
    if(k.length>40){hata='Bir kelime en fazla 40 karakter olabilir.';kalan.push(k);return}
    var kk=katla(k);if(kelimeler.some(function(x){return katla(x)===kk})){hata=hata||'Bu kelime zaten listede.';kalan.push(k);return}
    if(kelimeler.length>=30){hata='En fazla 30 kelime ekleyebilirsin.';kalan.push(k);return}
    kelimeler.push(k)});
  hataYaz(i,hata);i.value=kalan.join(', ');kelimeCiz();i.focus();
}
function ozetCiz(){
  var dl=$('#ozet');dl.textContent='';var s=$('#sektor'),tn=secilenTon(),n=[1,2,3].filter(function(i){return $('#ornek-'+i).value.trim()}).length;
  [['Sektör',s.value?s.options[s.selectedIndex].textContent:t('Seçilmedi')],['Ton',tn.length?tn.map(tonAd).join(', '):t('Seçilmedi')],['Örnek gönderi',t('{n} adet',{n:n})],['Yasaklı kelime',t('{n} adet',{n:kelimeler.length})]]
  .forEach(function(r){var w=el('div');w.appendChild(el('dt',null,t(r[0])));w.appendChild(el('dd',null,r[1]));dl.appendChild(w)});
  eylemCiz();
}
function sesDoldur(v){
  v=v||{};var s=$('#sektor');
  if(typeof v.sector==='string'&&$$('option',s).some(function(o){return o.value===v.sector}))s.value=v.sector;
  var tn=Array.isArray(v.tones)?v.tones:[];TONLAR.forEach(function(x){x.checked=tn.indexOf(x.value)>=0&&secilenTon().length<3});
  var or=Array.isArray(v.samples)?v.samples.filter(function(x){return typeof x==='string'&&x.trim()}).slice(0,3):[];
  [1,2,3].forEach(function(i){$('#ornek-'+i).value=(or[i-1]||'').slice(0,2200);$('[data-ornek="'+i+'"]').hidden=i>1&&!or[i-1]});
  kelimeler=(Array.isArray(v.banned)?v.banned:[]).filter(function(x){return typeof x==='string'&&x.trim()}).map(function(x){return x.trim().slice(0,40)}).slice(0,30);
  return !!(v.sector||tn.length||or.length||kelimeler.length);
}
function kurulumKur(){
  var f=$('#f-kurulum');if(!f)return;perf($('[type=submit]',f),'form');
  TONLAR=$$('#tonlar input');
  TONLAR.forEach(function(x){x.addEventListener('change',function(){var h=$('#ton-hata');
    if(secilenTon().length>3){x.checked=false;h.textContent=t('En fazla 3 ton seçebilirsin.')}else h.textContent='';tonSay();ozetCiz()})});
  [1,2,3].forEach(function(i){$('#ornek-'+i).addEventListener('input',function(){ornekSay();ozetCiz()})});
  $('#ornek-ekle').addEventListener('click',function(){var g=$$('[data-ornek]').filter(function(x){return x.hidden})[0];if(g){g.hidden=false;$('textarea',g).focus()}ornekSay()});
  $('#kelime-ekle').addEventListener('click',kelimeEkle);
  $('#kelime').addEventListener('keydown',function(e){var dolu=kelimeler.length>=30;
    if(e.key==='Enter'){e.preventDefault();if(dolu)sinirUyar();else kelimeEkle()}
    else if(dolu&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey)sinirUyar()});
  $('#sektor').addEventListener('change',ozetCiz);
  $('#k-geri').addEventListener('click',function(){if(adim>1)adimGit(adim-1)});
  /* düzenleme kipi: adım listesi düğmeleri (ilk kurulumda disabled; sihirbaz sırası Devam/Geri ile) */
  $$('.adimlar [data-adim-git]').forEach(function(b){b.addEventListener('click',function(){if(!ilkKurulum)adimGit(+b.getAttribute('data-adim-git'))})});
  /* YENİ-3: ilk kurulumda "sonra tamamla" girilenleri atmaz — dolu alan varsa önce kaydeder, başarıda gider; hata olursa bildirim, sayfada
     kalınır. Boşsa ya da yeni sekme/pencere isteniyorsa (değiştirici tuş, orta tık) bağlantı kendi işini yapar. */
  var atla=$('#k-atla');
  if(atla)atla.addEventListener('click',function(e){
    if(!ilkKurulum||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(kayitta||bosMu(atla)){e.preventDefault();return}
    if(!govdeDolu(govdeAl()))return;
    e.preventDefault();
    kaydet(atla,function(){notBirak('Marka sesin kaydedildi.','ok');gitYol(atlaYol())});
  });
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('#k-devam');if(kayitta||bosMu(b))return;
    if(ilkKurulum&&adim<3){adimGit(adim+1);return}
    /* OZ-8: boş ilk kurulumda kayıt yapılmaz (Başlarken "yapılmadı" der; kurulum "kaydedildi" demez) */
    if(bosAtla()){gitYol(atlaYol());return}
    kaydet(b,function(j){
      /* OZ-2 (K5): ilk kurulum bitince ?r= ya da Genel bakış (Başlarken "Marka sesini kur ✓", sıradaki adım) */
      if(ilkKurulum){notBirak('Marka sesin kaydedildi. Şimdi ilk içeriğini oluştur.','ok');gitYol(atlaYol());return}
      /* OZ-5 (K6): düzenlemede aynı adımda kalınır, odak Kaydet'te; tarih satırı yeni kayıt zamanını gösterir */
      var v=j&&j.voice;if(v&&v.updated_at){guncel=v.updated_at;tarihCiz()}
      bildir('Marka sesin kaydedildi.','ok');
    });
  });
}
/* PUT /app/voice (gövde govdeAl, biçimi değişmez). Düğme (ya da atla bağlantısı) yanıt gelene dek meşgul; başarıda son(j).
   kayitta: yanıt gelene dek ikinci kayıt başlamaz; "sonra tamamla" kaydederken Devam da kapalı (aria-disabled; çift PUT ve iki gidiş yarışı yok). */
function kaydet(b,son){
  var dv=$('#k-devam'),ek=!!dv&&b!==dv&&!dv.hasAttribute('aria-disabled');kayitta=true;if(ek)dv.setAttribute('aria-disabled','true');
  var bitir0=mesgul(b,'Kaydediliyor…'),bitir=function(){bitir0();kayitta=false;if(ek)dv.removeAttribute('aria-disabled')};
  if(ORNEK){zaman(function(){bitir();son(null)},600);return}
  istek('/app/voice','PUT',govdeAl()).then(function(j){
    bitir();
    if(j._s===200){son(j);return}
    if(j._s===400){bildir('Marka sesi kaydedilemedi. Alanları kontrol edip yeniden dene.','hata');return}
    if(bolumYok(j)){ekran('yakinda',true);return}
    genelHata(j);
  });
}
/* hsux4 (HI-4, Ç7): form ilk karede görünür ama kilitli — paneller HTML'de fieldset disabled + aria-busy, Devam meşgul. /app/voice gelince
   sesDoldur + kurulumCiz, sonra kilit açılır: kullanıcı yükleme sırasında yazamaz, gelen değer yazılanı ezmez. Yanıt sözü (C.on.voice) J'nin
   /auth/me ile aynı anda başlattığı istektir (HI-3); bir kez tüketilir, yoksa (eski J, yeniden deneme) istek burada başlar.
   HI-7: hata ekranındaki Yeniden dene sayfayı yenilemeden kurulumYukle'yi yineler (C.tekrar; düğme yanıt gelene dek meşgul). */
function kilit(on){
  $$('#f-kurulum>[data-panel]').forEach(function(p){p.disabled=on;if(on)p.setAttribute('aria-busy','true');else p.removeAttribute('aria-busy')});
  var b=$('#k-devam');if(!b)return;if(on){b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true')}else{b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled')}
}
function kurulumYukle(son){
  if(ORNEK){kurulumCiz();kilit(false);ekran('ana');return}
  kilit(true);
  var on=C.on,s=on&&on.voice;if(s)on.voice=null;
  (s||istek('/app/voice')).then(function(j){
    if(son)son();
    if(j._s===200){var v=j.voice||j;sesDoldur(v);guncel=v&&v.updated_at?String(v.updated_at):'';ilkKurulum=!guncel;kurulumCiz();kilit(false);ekran('ana');return}
    if(bolumYok(j)){ekran('yakinda');return}
    if(j._s===401){oturumBitti();return}
    C.tekrar(kurulumYukle);hataGoster(j.error||String(j._s));
  });
}

kurulumKur();
return {kurulumYukle:kurulumYukle};
}};
})();
