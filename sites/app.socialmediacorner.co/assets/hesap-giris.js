/* Social Media Corner · hesap: kayıt (+Turnstile), şifre sıfırlama, yeni şifre, e-posta doğrulama (Faz 11, tembel modül)
   smc-hesap.js yalnız kayit, sifre-unuttum, sifre-yenile ve eposta-dogrula sayfasında import eder (window.ckModulAl ya da yerel import). Yüklenince DOM'a dokunmaz;
   kur(C) bölümü bağlar. C: smc-hesap.js yardımcıları; değişken durum C.kullanici() / C.taslak() ile okunur, C.tekrar(f) "Yeniden dene"yi kurar.
   Modül kipinde (sıkı) çalışır. TR metinler kaynakta; EN karşılıkları C.en ile smc-hesap sözlüğüne eklenir. */
(function(){
'use strict';
var M=window.ckModul=window.ckModul||{};if(M['hesap-giris'])return;
M['hesap-giris']={kur:function(C){
var d=document,$=C.$,$$=C.$$,el=C.el,t=C.t,dil=C.dil,ORNEK=C.ORNEK,T0=C.T0,perf=C.perf,hataYaz=C.hataYaz,epostaBak=C.epostaBak,ilkHata=C.ilkHata,bildir=C.bildir,bosMu=C.bosMu,mesgul=C.mesgul,zaman=C.zaman,notBirak=C.notBirak,gitYol=C.gitYol,rEk=C.rEk,yol=C.yol,istek=C.istek,tokenYaz=C.tokenYaz,sahipBak=C.sahipBak,bolumYok=C.bolumYok,uyelikKapali=C.uyelikKapali,genelHata=C.genelHata,adresTemizle=C.adresTemizle,ekran=C.ekran,hataGoster=C.hataGoster;
if(dil==='en')C.en({"Ad en fazla 100 karakter olabilir.":"Name can be at most 100 characters.",
"Adını yaz.":"Enter your name.",
"Bağlantı yeniden gönderildi.":"Link sent again.",
"Bu e-postayla bir hesap var. Giriş yap ya da şifreni sıfırla.":"An account with this email already exists. Log in or reset your password.",
"Hesap açılıyor…":"Creating account…",
"Kayıt tamamlanamadı. Sayfayı yenileyip yeniden dene.":"Registration couldn’t be completed. Refresh the page and try again.",
"Şifre en az 8 karakter olmalı.":"The password must be at least 8 characters.",
"Şifre en fazla 200 karakter olabilir.":"Password can be at most 200 characters.",
"Şifreler aynı değil.":"The passwords don’t match.",
"Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.":"We can’t send email right now. Try again in a little while.",
"Devam etmek için KVKK onay kutusunu işaretle.":"Tick the KVKK consent box to continue.",
"Devam etmek için yapay zekâ onay kutusunu işaretle.":"Tick the AI consent box to continue.",
"Güvenlik doğrulaması yüklenemedi.":"The security check couldn’t load.",
"Güvenlik doğrulaması bitmedi. Birkaç saniye bekleyip yeniden dene.":"The security check isn’t finished yet. Wait a few seconds and try again.",
"Güvenlik doğrulaması tamamlanamadı. Biraz bekleyip yeniden dene.":"The security check couldn’t be completed. Wait a moment and try again.",
"Güvenlik doğrulaması başarısız oldu. Doğrulamayı yeniden tamamlayıp tekrar dene.":"The security check failed. Complete it again and retry.",
"Bu e-posta zaten kayıtlı.":"This email is already registered.",
"Çok fazla deneme yapıldı. Biraz sonra yeniden dene.":"Too many attempts. Try again in a little while.",
"{e} adresi doğrulandı. Artık Stüdyo’da içerik üretebilirsin.":"{e} is verified. You can now create content in the Studio.",
"Bu adres kullanılamıyor":"This address can’t be used",
"Bu e-posta adresi başka bir hesapta kullanılıyor. Ayarlar’dan başka bir adres dene.":"This email address is used by another account. Try a different address from Settings.",
"{e} adresi doğrulandı. Devam etmek için giriş yap.":"Your address is verified. Log in to continue.",
"Adresin {e} olarak değişti. Güvenlik için öbür cihazlardaki oturumlar kapandı.":"Your address is now {e}. For security, you’ve been logged out on your other devices.",
"{n} alanı düzelt":"Fix {n} fields","1 alanı düzelt":"Fix 1 field"});

/* ---- Turnstile (kayıt): açık render; jeton tek kullanımlık, her başarısız denemeden sonra sıfırlanır ----
   hsux3 (HI-8, HI-7): kutu HTML'de data-bekle ile gelir (65 px yer ayrılır, widget gelince form kaymaz); widget jeton ya da hata verince,
   betik yüklenemezse ya da Turnstile yoksa (ÖRNEK, site anahtarı yok) kalkar. Betik yüklenemezse hata satırına var olan "Yeniden dene"
   gelir: sayfa yenilenmez (yazılanlar durur), betik &r=n ile yeniden eklenir. */
var TS=(function(){var m=d.querySelector('meta[name="turnstile-sitekey"]');return ((m&&m.getAttribute('content'))||'').trim()})();
var tsId=null,tsTok='',tsHal='',tsBetik=null,tsN=0;
/* Turnstile betik adresi tek yerde; alan adı kit-izinli.json alanlar'da (onay 09.12) */
var TS_BETIK='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=';
function tsBekle(v){var k=$('#k-turnstile');if(!k)return;if(v)k.setAttribute('data-bekle','');else k.removeAttribute('data-bekle')}
/* metin kendi span'ında; metin varken kutunun aria-describedby'ı span'a bağlanır (HTML'de boş satıra): açıklama "Yeniden dene" düğme metnini okumaz */
function tsHataYaz(tr){var h=$('#k-turnstile-hata');if(!h)return;h.textContent='';if(tr)h.appendChild(el('span',null,t(tr),{id:'k-turnstile-hata-m'}));
  var k=$('#k-turnstile');if(k)k.setAttribute('aria-describedby',tr?'k-turnstile-hata-m':'k-turnstile-hata');
  if(tr&&tsHal==='yok'){var b=el('button','btn btn-cizgi btn-kucuk',t('Yeniden dene'),{type:'button'});b.addEventListener('click',tsYeniden);h.appendChild(d.createTextNode(' '));h.appendChild(b);return b}}
function tsSifirla(){tsTok='';if(tsId!==null&&window.turnstile){try{window.turnstile.reset(tsId)}catch(e){}}}
/* odak kutudaysa (Yeniden dene sonrası yine başarısız) kutu gizlenir; odak yeni "Yeniden dene"ye geçer, body'ye düşmez */
function tsYuklenemedi(){var k=$('#k-turnstile'),o=!!(k&&d.activeElement===k);tsHal='yok';tsTok='';tsBekle(false);var b=tsHataYaz('Güvenlik doğrulaması yüklenemedi.');
  if(o&&b)b.focus()}
function tsYeniden(){if(tsHal!=='yok')return;tsHal='';tsHataYaz('');if(tsBetik&&tsBetik.parentNode)tsBetik.parentNode.removeChild(tsBetik);tsBetik=null;
  tsYukle();var k=$('#k-turnstile');if(k)k.focus()}
function tsYukle(){
  var k=$('#k-turnstile');if(!k||tsHal)return;
  if(!TS||ORNEK){tsBekle(false);return}
  tsHal='yukleniyor';tsBekle(true);
  window.smcKayitTs=function(){
    try{
      tsId=window.turnstile.render(k,{sitekey:TS,appearance:'always',size:'flexible',language:dil,action:'register',
        callback:function(v){tsTok=typeof v==='string'?v:'';tsBekle(false);tsHataYaz('')},
        'expired-callback':function(){tsSifirla()},
        'error-callback':function(){tsTok='';tsBekle(false);tsHataYaz('Güvenlik doğrulaması tamamlanamadı. Biraz bekleyip yeniden dene.');return true}});
      tsHal='hazir';
    }catch(e){tsYuklenemedi()}
  };
  if(window.turnstile&&typeof window.turnstile.render==='function'){window.smcKayitTs();return}
  tsN++;
  var s=tsBetik=d.createElement('script');s.src=TS_BETIK+'smcKayitTs'+(tsN>1?'&r='+tsN:'');s.async=true;s.defer=true; /* lint-izin: Turnstile, Cloudflare'in kendi betiği; CSP script-src'de izinli, kural istisnası kit-izinli.json'da (onay 09.12) */
  s.onerror=tsYuklenemedi;d.head.appendChild(s);
}
/* odak: widget çizildiyse kutuya, çizilmediyse (kutu boş ve gizli) hata metnine */
function tsOdak(tr){tsHataYaz(tr);var k=$('#k-turnstile'),h=$('#k-turnstile-hata'),o=(k&&k.firstChild)?k:h;if(!o)return;if(o===h)h.setAttribute('tabindex','-1');o.focus()}

/* ---- kayıt ----
   hsux3 GÜVENLİK: üç formda (kayıt, şifre sıfırlama, yeni şifre) gönder düğmesi HTML'de disabled başlar (form method="post");
   submit işleyicisi bağlandıktan sonra açılır. Betik yoksa Enter ile örtük gönderim olmaz, şifre adrese yazılmaz. */
/* hsux8 (UX-5): boş ya da hatalı gönderde formun üstünde tek özet (#k-ozet, bildirim-hata role=alert) "{n} alanı düzelt"; alan hataları kalır,
   odak bugünkü gibi ilk hatalı alana (ilkHata). Sayı, gönderimde işaretlenen alanların gönderimdeki kurallarla YAZMADAN sınanmasıyla
   bulunur: alan gerçekten geçerli olunca azalır (tek harf yazmak alanın hata metnini siler ama sayıyı düşürmez), sıfırda özet kalkar;
   gönderimde işaretlenmemiş alan sonradan bozulsa da sayıya girmez (bir sonraki gönderimde girer). Duyuru yalnız gönderimde: yerinde güncellemede aria-live="off" (role=alert yazarken araya girmez).
   Yalnız istemci denetimi; sunucu yanıtlarının kendi bildirimi var. */
function kayitKur(){
  var f=$('#f-kayit');if(!f)return;perf($('[type=submit]',f),'form');
  var ad=$('#k-ad'),ep=$('#k-eposta'),s=$('#k-sifre'),kv=$('#k-kvkk'),ai=$('#k-ai'),oz=$('#k-ozet'),ozm=$('#k-ozet-m'),ozN=0,isaret=[];
  function adHata(){var v=ad.value.trim();return !v?'Adını yaz.':v.length>100?'Ad en fazla 100 karakter olabilir.':''}
  function sifreHata(){var n=s.value.length;return n<8?'Şifre en az 8 karakter olmalı.':n>200?'Şifre en fazla 200 karakter olabilir.':''}
  function onayHata(c){return c.checked?'':c===kv?'Devam etmek için KVKK onay kutusunu işaretle.':'Devam etmek için yapay zekâ onay kutusunu işaretle.'}
  function gecersizMi(x){return !!(x===ad?adHata():x===ep?C.epostaHata(ep.value):x===s?sifreHata():(x===kv||x===ai)?onayHata(x):x.getAttribute('aria-invalid')==='true')}
  function ozetYaz(duyur){if(!oz||!ozm)return;
    if(duyur){isaret=$$('[aria-invalid="true"]',f);oz.removeAttribute('aria-live')}else oz.setAttribute('aria-live','off');
    var n=isaret.filter(gecersizMi).length;if(n===ozN&&oz.hidden===!n)return;ozN=n;
    ozm.textContent=n?t(n===1?'1 alanı düzelt':'{n} alanı düzelt',{n:n}):'';oz.hidden=!n}
  [kv,ai].forEach(function(c){c.addEventListener('change',function(){if(c.checked)hataYaz(c,'')})});
  /* alanın kendi işleyicisi (formOrtak input, onay change) önce çalışır; form düzeyinde yalnız açık özet sessizce yenilenir */
  ['input','change'].forEach(function(o){f.addEventListener(o,function(){if(oz&&!oz.hidden)ozetYaz(false)})});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f);if(bosMu(b))return;
    var adv=ad.value.trim();hataYaz(ad,adHata());epostaBak(ep);hataYaz(s,sifreHata());hataYaz(kv,onayHata(kv));hataYaz(ai,onayHata(ai));
    ozetYaz(true);if(!ilkHata(f))return;bildir('');
    if(TS&&!ORNEK){
      if(tsHal==='yok'){tsOdak('Güvenlik doğrulaması yüklenemedi.');return}
      if(!tsTok){tsOdak('Güvenlik doğrulaması bitmedi. Birkaç saniye bekleyip yeniden dene.');return}
    }
    var bitir=mesgul(b,'Hesap açılıyor…');
    if(ORNEK){zaman(function(){bitir();notBirak('Hesabın açıldı. Şimdi marka sesini tanıt.','ok');gitYol(rEk(yol('kurulum')))},700);return}
    var ts=tsTok;tsTok='';
    istek('/auth/register','POST',{name:adv,email:ep.value.trim(),password:s.value,consent:true,ai_consent:true,ts:ts,hp:$('#k-hp').value,t:Date.now()-T0,lang:dil}).then(function(j){
      bitir();
      if(j._s===200&&j.token){C.kayitOturum(j);return}
      tsSifirla();
      if(j._s===409){
        hataYaz(ep,'Bu e-postayla bir hesap var. Giriş yap ya da şifreni sıfırla.');
        bildir('Bu e-posta zaten kayıtlı.','uyari');var n=$('#not p');if(n){n.appendChild(d.createTextNode(' '));n.appendChild(el('a','bag',t('Giriş yap'),{href:rEk(yol('giris'))}))}
        ep.focus();return;
      }
      if(j._s===400){
        if(j.error==='name'){hataYaz(ad,'Adını yaz.');ad.focus();return}
        if(j.error==='email'){hataYaz(ep,'Geçerli bir e-posta yaz, örneğin ad@sirket.com.');ep.focus();return}
        if(j.error==='password'){hataYaz(s,'Şifre en az 8 karakter olmalı.');s.focus();return}
        if(j.error==='consent'){kv.checked=false;hataYaz(kv,'Devam etmek için KVKK onay kutusunu işaretle.');kv.focus();return}
        if(j.error==='ai_consent'){ai.checked=false;hataYaz(ai,'Devam etmek için yapay zekâ onay kutusunu işaretle.');ai.focus();return}
        bildir('Kayıt tamamlanamadı. Sayfayı yenileyip yeniden dene.','hata');return;
      }
      if(j._s===429){bildir('Çok fazla deneme yapıldı. Biraz sonra yeniden dene.','hata');return}
      if(j._s===403&&j.error==='bot'){bildir('Güvenlik doğrulaması başarısız oldu. Doğrulamayı yeniden tamamlayıp tekrar dene.','hata');tsOdak('');return}
      if(bolumYok(j)){uyelikKapali();return}
      genelHata(j);
    });
  });
  $('[type=submit]',f).disabled=false;
}

/* ---- şifre sıfırlama ----
   hsux8 (UX-8, OZ-12, VE-10): sonuç kendi au-durum ekranında ("gonderildi": zarf, tek başlık, adres cümlesi, sabit sınır cümlesi,
   Yeniden gönder + Başka bir adres yaz, Girişe dön); formun başlığı ve "E-postanı yaz" cümlesi ekranla birlikte gizlenir. Amber yok.
   "Başka bir adres yaz" formu adres dolu geri açar, odak e-posta alanında. Sınır cümlesi her durumda aynı (hesabın varlığı açığa çıkmaz).
   Forma her dönüşte (Başka bir adres yaz ya da Yeniden gönder'e 400) eski bildirim (ör. 503) temizlenir, forma taşınmaz. */
function sifreKur(){
  var f=$('#f-sifre');if(!f)return;perf($('[type=submit]',f),'form');
  var i=$('#s-eposta');
  function formaDon(){bildir('');ekran('ana');i.focus()}
  function gonder(){return ORNEK?new Promise(function(ok){zaman(function(){ok({_s:200})},600)}):istek('/auth/forgot','POST',{email:i.value.trim(),lang:dil})}
  function sonuc(j){
    if(j._s===200)return true;
    if(j._s===503&&j.error==='mail'){bildir('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','hata');return false}
    if(j._s===400){hataYaz(i,'Geçerli bir e-posta yaz, örneğin ad@sirket.com.');formaDon();return false}
    genelHata(j);return false;
  }
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f);if(bosMu(b))return;
    if(!epostaBak(i)){i.focus();return}
    bildir('');var bitir=mesgul(b,'Gönderiliyor…');
    gonder().then(function(j){bitir();if(!sonuc(j))return;
      $('#sifre-adres').textContent=i.value.trim();ekran('gonderildi',true)});
  });
  var bk=$('#sifre-baska');if(bk)bk.addEventListener('click',formaDon);
  $('#sifre-tekrar').addEventListener('click',function(){var b=this;if(bosMu(b))return;var bitir=mesgul(b,'Gönderiliyor…');
    gonder().then(function(j){bitir();if(sonuc(j))bildir('Bağlantı yeniden gönderildi.','ok')})});
  $('[type=submit]',f).disabled=false;
}

/* ---- yeni şifre (#t=<bilet>) ----
   hsux8 (UX-8): geçersiz bağlantı kendi au-durum-hata ekranında ("gecersiz": tek başlık, "1 saat geçerli" açıklaması, amber "Yeni bağlantı
   iste", Girişe dön). Biletsiz açılışta smc-hesap.js acikBasla aynı kararı modül gelmeden verir; burada yinelenir (zararsız).
   Odak yalnız form içindeyse (kullanıcı yazmaya başladıysa) ya da gönderim reddedilince başlığa taşınır. */
function yeniKur(){
  var f=$('#f-sifre-yeni');if(!f)return;perf($('[type=submit]',f),'form');
  var bilet='',m=/(?:^|&)t=([A-Za-z0-9_-]{20,128})(?:&|$)/.exec(location.hash.slice(1));
  if(m){bilet=m[1];adresTemizle()}
  function gecersiz(odak){ekran('gecersiz',odak)}
  if(!bilet&&!ORNEK)gecersiz(!!(d.activeElement&&f.contains(d.activeElement)));
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f);if(bosMu(b))return;
    var a=$('#y-sifre'),c=$('#y-sifre2');
    hataYaz(a,a.value.length<8?'Şifre en az 8 karakter olmalı.':a.value.length>200?'Şifre en fazla 200 karakter olabilir.':'');
    hataYaz(c,c.value&&c.value===a.value?'':'Şifreler aynı değil.');
    if(!ilkHata(f))return;bildir('');
    var bitir=mesgul(b,'Kaydediliyor…');
    if(ORNEK){zaman(function(){bitir();notBirak('Şifren yenilendi. Yeni şifrenle giriş yap.','ok');gitYol(yol('giris'))},600);return}
    istek('/auth/reset','POST',{token:bilet,password:a.value}).then(function(j){
      bitir();
      if(j._s===200&&j.token){C.yenileOturum(j);return}
      if(j._s===200){notBirak('Şifren yenilendi. Yeni şifrenle giriş yap.','ok');location.assign(yol('giris'));return}
      if(j.error==='reset_invalid'){gecersiz(true);return}
      if(j._s===400&&j.error==='password'){hataYaz(a,'Şifre en az 8 karakter olmalı.');a.focus();return}
      genelHata(j);
    });
  });
  $('[type=submit]',f).disabled=false;
}

/* ---- e-posta doğrulama (/hesap/eposta-dogrula · /en/hesap/verify-email) ----
   Bağlantı #t=<43 karakter>. Oturum gerekmez. Jeton belleğe alınır, adres istekten ÖNCE temizlenir (geçmişte/adres çubuğunda kalmaz).
   Ağ hatası ya da sınırda "Yeniden dene" sayfayı yenilemez, bellekteki jetonla isteği yineler (jeton ancak doğrulanınca harcanır).
   Elle yenileme için jeton sessionStorage'da (DBILET) da durur; kesin sonuçta (doğrulandı, geçersiz, adres dolu) silinir.
   hsux1 (OZ-1, VE-1, UX-9, UX-26, YENİ-2; YOL §2-1/§2-4): eylem bu sekmedeki oturuma göre seçilir (C.tokenAl).
   - Tamam: oturum varsa tek birincil "Devam et" → Genel bakış + ikincil "Ayarlar"; yoksa "Giriş yap" → giriş (?r= Genel bakış), ikincil yok.
     Yanıtta changed:true (adres değişikliği; hsux2 sunucusu) → "Adresin {e} olarak değişti…" cümlesi; alan yoksa bugünkü cümle.
   - Geçersiz: oturum yoksa "Giriş yap" (?r= Ayarlar), varsa "Ayarlar’dan yeni bağlantı iste".
   - Adres dolu (409): uyarı tonu (role=status, hata ikonu yok), tek eylem "Ayarlar’a git" (oturum yoksa girişe, ?r= Ayarlar).
   - Başarıda sessionStorage DTAMAM = zaman damgası (adres yok). Biletsiz açılışta damga 10 dk içindeyse "tamam" genel cümleyle açılır
     (sayfa yenilenince yanlış "geçersiz" çıkmaz). Üç düğme de HTML'de; burada yalnız hidden değişir. */
var DBILET='smc-dogrula-bilet',DTAMAM='smc-dogrula-tamam',DTAMAM_SURE=6e5;
function goster(s,v){var x=$(s);if(x)x.hidden=!v}
function tamamGoster(e,degisti){
  var jt=!!C.tokenAl(),a=$('#dogrula-adres');
  if(a&&e)a.textContent=degisti?t('Adresin {e} olarak değişti. Güvenlik için öbür cihazlardaki oturumlar kapandı.',{e:e})
    :t(jt?'{e} adresi doğrulandı. Artık Stüdyo’da içerik üretebilirsin.':'{e} adresi doğrulandı. Devam etmek için giriş yap.',{e:e});
  goster('#dogrula-devam',jt);goster('#dogrula-ayar',jt);goster('#dogrula-giris',!jt);
  ekran('tamam',true);
}
function gecersizGoster(dolu){
  var jt=!!C.tokenAl(),k=$('[data-ekran="gecersiz"] .au-kart'),i=$('[data-ekran="gecersiz"] .st-simge');
  if(dolu){$('#h-dogrula-gecersiz').textContent=t('Bu adres kullanılamıyor');$('#dogrula-neden').textContent=t('Bu e-posta adresi başka bir hesapta kullanılıyor. Ayarlar’dan başka bir adres dene.')}
  if(k){k.classList.toggle('au-durum-hata',!dolu);k.classList.toggle('au-durum-uyari',!!dolu);k.setAttribute('role',dolu?'status':'alert')}
  if(i){i.classList.toggle('st-simge-hata',!dolu);i.classList.toggle('st-simge-uyari',!!dolu)}
  /* 409 oturumsuz (ör. yeni cihaz): "Ayarlar’a git" kapıdan kayda düşmesin, girişe (?r= Ayarlar) gider */
  var ga=$('#dogrula-g-ayar'),gg=$('#dogrula-g-giris');if(dolu&&!jt&&ga&&gg)ga.setAttribute('href',gg.getAttribute('href'));
  goster('#dogrula-g-giris',!dolu&&!jt);goster('#dogrula-g-yeni',!dolu&&jt);goster('#dogrula-g-ayar',!!dolu);
  ekran('gecersiz',true);
}
function yakinTamam(){try{var z=+sessionStorage.getItem(DTAMAM)||0,n=Date.now();return z>0&&n>=z&&n-z<DTAMAM_SURE}catch(e){return false}}
function dogrulaBasla(){
  var m=/(?:^|&)t=([A-Za-z0-9_-]{43})(?:&|$)/.exec(location.hash.slice(1)),bilet=m?m[1]:'';
  if(m)adresTemizle();
  if(ORNEK){tamamGoster('',false);return}
  try{if(bilet)sessionStorage.setItem(DBILET,bilet);else{var k=sessionStorage.getItem(DBILET)||'';if(/^[A-Za-z0-9_-]{43}$/.test(k))bilet=k}}catch(e){}
  function bitti(){try{sessionStorage.removeItem(DBILET)}catch(e){}}
  if(!bilet){if(yakinTamam())tamamGoster('',false);else gecersizGoster(false);return}
  function dene(son){
    ekran('ana');
    istek('/auth/verify','POST',{token:bilet}).then(function(j){
      if(son)son();
      if(j._s===200&&j.user){bitti();try{sessionStorage.setItem(DTAMAM,String(Date.now()))}catch(e){}tamamGoster(typeof j.user.email==='string'?j.user.email:'',j.changed===true);return}
      if(j._s===400&&j.error==='verify_invalid'){bitti();gecersizGoster(false);return}
      if(j._s===409&&j.error==='email_taken'){bitti();gecersizGoster(true);return}
      if((j._s===403&&j.error==='origin')||bolumYok(j)){ekran('kapali',true);return}
      C.tekrar(dene);
      if(j._s===429){hataGoster('rate',true);return}
      hataGoster(j.error||String(j._s),true);
    });
  }
  dene();
}

kayitKur();sifreKur();yeniKur();
return {tsYukle:tsYukle,dogrulaBasla:dogrulaBasla};
}};
})();
