/* Social Media Corner · hesap: marka sesi kurulumu (Faz 11, tembel modül)
   smc-hesap.js yalnız kurulum sayfasında import eder (window.ckModulAl ya da yerel import). Yüklenince DOM'a dokunmaz;
   kur(C) bölümü bağlar. C: smc-hesap.js yardımcıları; değişken durum C.kullanici() / C.taslak() ile okunur, C.tekrar(f) "Yeniden dene"yi kurar, C.on.voice
   J'nin önden başlattığı /app/voice sözüdür (hsux4).
   Modül kipinde (sıkı) çalışır. TR metinler kaynakta; EN karşılıkları C.en ile smc-hesap sözlüğüne eklenir. */
(function(){
'use strict';
var M=window.ckModul=window.ckModul||{};if(M['hesap-kurulum'])return;
M['hesap-kurulum']={kur:function(C){
var d=document,$$=C.$$,$=C.$,el=C.el,t=C.t,dil=C.dil,ORNEK=C.ORNEK,sayi=C.sayi,perf=C.perf,hataYaz=C.hataYaz,bildir=C.bildir,bosMu=C.bosMu,mesgul=C.mesgul,zaman=C.zaman,notBirak=C.notBirak,gitYol=C.gitYol,yol=C.yol,donusR=C.donusR,istek=C.istek,bolumYok=C.bolumYok,genelHata=C.genelHata,ekran=C.ekran,hataGoster=C.hataGoster,oturumBitti=C.oturumBitti,tonAd=C.tonAd;
if(dil==='en')C.en({"Adım {n} / 3":"Step {n} of 3",
"Bir kelime en fazla 40 karakter olabilir.":"Each word can be at most 40 characters.",
"Bu kelime zaten listede.":"This word is already on the list.",
"Devam":"Continue",
"En fazla 3 ton seçebilirsin.":"You can pick up to 3 tones.",
"En fazla 30 kelime ekleyebilirsin.":"You can add up to 30 words.",
"Henüz kelime yok.":"No words yet.",
"Kaldır: {k}":"Remove: {k}",
"Kurulumu bitir":"Finish setup",
"Marka sesi kaydedilemedi. Alanları kontrol edip yeniden dene.":"Brand voice couldn’t be saved. Check the fields and try again.",
"Marka sesin kaydedildi. İstediğin zaman Marka sesi sekmesinden değiştirebilirsin.":"Your brand voice is saved. Change it any time from the Brand voice tab.",
"Yasaklı kelime":"Banned words",
"Yasaklı kelimede | işaretini kullanma.":"Don't use the | character in banned words.",
"{n} / 3":"{n} / 3",
"{n} / 30":"{n} / 30",
"{n} adet":"{n}",
"Örnek gönderi":"Sample posts"});

/* ---- kurulum: marka sesi ---- */
var adim=1,kelimeler=[],ilkKurulum=true,TONLAR=[];
function secilenTon(){return TONLAR.filter(function(x){return x.checked}).map(function(x){return x.value})}
function kurulumCiz(){
  var ka=$('#k-adim');ka.textContent=t('Adım {n} / 3',{n:adim});ka.className='rozet rozet-notr';/* Faz 8: adım sayacı tek rozet kalıbı */
  $$('[data-panel]').forEach(function(p){p.hidden=+p.getAttribute('data-panel')!==adim});
  $$('.adimlar li').forEach(function(li){var n=+li.getAttribute('data-adim');li.classList.toggle('bitti',n<adim);if(n===adim)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')});
  $('#k-geri').hidden=adim===1;$('#k-devam-yazi').textContent=t(adim<3?'Devam':'Kurulumu bitir');
  tonSay();ornekSay();kelimeCiz();
}
function tonSay(){$('#ton-sayac').textContent=t('{n} / 3',{n:secilenTon().length})}
function ornekSay(){[1,2,3].forEach(function(i){$('#ornek-'+i+'-say').textContent=t('{n} / {m}',{n:sayi($('#ornek-'+i).value.length),m:sayi(2200)})});
  var acik=$$('[data-ornek]').filter(function(x){return !x.hidden}).length;$('#ornek-ekle').hidden=acik>=3}
function kelimeCiz(){
  var u=$('#kelimeler');u.textContent='';
  kelimeler.forEach(function(k,i){var li=el('li','kelime');li.appendChild(el('span',null,k));
    var b=el('button',null,'×',{type:'button','aria-label':t('Kaldır: {k}',{k:k})});
    b.addEventListener('click',function(){kelimeler.splice(i,1);kelimeCiz();$('#kelime').focus()});li.appendChild(b);u.appendChild(li)});
  $('#kelime-say').textContent=t('{n} / 30',{n:kelimeler.length});
  if(!kelimeler.length)u.appendChild(el('li','ipucu',t('Henüz kelime yok.')));
  ozetCiz();
}
function kelimeEkle(){
  var i=$('#kelime'),yeni=i.value.split(',').map(function(x){return x.trim().toLocaleLowerCase('tr')}).filter(Boolean),hata='',kalan=[];
  yeni.forEach(function(k){
    if(/[|\n\r\u0085\u2028\u2029]/.test(k)){hata=hata||'Yasaklı kelimede | işaretini kullanma.';kalan.push(k);return}
    if(k.length>40){hata='Bir kelime en fazla 40 karakter olabilir.';kalan.push(k);return}
    if(kelimeler.indexOf(k)>=0){hata=hata||'Bu kelime zaten listede.';kalan.push(k);return}
    if(kelimeler.length>=30){hata='En fazla 30 kelime ekleyebilirsin.';kalan.push(k);return}
    kelimeler.push(k)});
  hataYaz(i,hata);i.value=kalan.join(', ');kelimeCiz();i.focus();
}
function ozetCiz(){
  var dl=$('#ozet');dl.textContent='';var s=$('#sektor'),tn=secilenTon(),n=[1,2,3].filter(function(i){return $('#ornek-'+i).value.trim()}).length;
  [['Sektör',s.value?s.options[s.selectedIndex].textContent:t('Seçilmedi')],['Ton',tn.length?tn.map(tonAd).join(', '):t('Seçilmedi')],['Örnek gönderi',t('{n} adet',{n:n})],['Yasaklı kelime',t('{n} adet',{n:kelimeler.length})]]
  .forEach(function(r){var w=el('div');w.appendChild(el('dt',null,t(r[0])));w.appendChild(el('dd',null,r[1]));dl.appendChild(w)});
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
  $('#kelime').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();kelimeEkle()}});
  $('#sektor').addEventListener('change',ozetCiz);
  $('#k-geri').addEventListener('click',function(){if(adim>1){adim--;kurulumCiz();var h=$('#h-panel-'+adim);if(h)h.focus()}});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('#k-devam');if(bosMu(b))return;
    if(adim<3){adim++;kurulumCiz();var h=$('#h-panel-'+adim);if(h)h.focus();return}
    var bitir=mesgul(b,'Kaydediliyor…');
    function tamam(){bitir();var tr='Marka sesin kaydedildi. İstediğin zaman Marka sesi sekmesinden değiştirebilirsin.';
      if(ilkKurulum){notBirak(tr,'ok');gitYol(donusR()||yol('baglantilar'));return}bildir(tr,'ok');$('#h-kurulum').focus()}
    if(ORNEK){zaman(tamam,600);return}
    var govde={sector:$('#sektor').value,tones:secilenTon(),samples:[1,2,3].map(function(i){return $('#ornek-'+i).value.trim()}).filter(Boolean),banned:kelimeler.slice()};
    istek('/app/voice','PUT',govde).then(function(j){
      if(j._s===200){tamam();return}
      bitir();
      if(j._s===400){bildir('Marka sesi kaydedilemedi. Alanları kontrol edip yeniden dene.','hata');return}
      if(bolumYok(j)){ekran('yakinda',true);return}
      genelHata(j);
    });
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
    if(j._s===200){ilkKurulum=!sesDoldur(j.voice||j);kurulumCiz();kilit(false);ekran('ana');return}
    if(bolumYok(j)){ekran('yakinda');return}
    if(j._s===401){oturumBitti();return}
    C.tekrar(kurulumYukle);hataGoster(j.error||String(j._s));
  });
}

kurulumKur();
return {kurulumYukle:kurulumYukle};
}};
})();
