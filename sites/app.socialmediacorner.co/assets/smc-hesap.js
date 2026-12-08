/* Social Media Corner · hesap sayfaları (A5-2)
   CSP yalnız 'self': satır içi betik/stil yok. DOM yalnız textContent ve createElement ile kurulur.
   Mod: api-base boşsa ya da yerel/pages.dev önizlemede adreste #ornek varsa ÖRNEK modu çalışır; hiçbir istek gitmez.
   Oturum: smc-oturum (Beni hatırla işaretliyse localStorage, değilse sessionStorage). */
(function(){
'use strict';
var d=document,root=d.documentElement,body=d.body;
var EN={"Geri al":"Undo","Kapat":"Dismiss","Bildirimi kapat ve silmeyi onayla":"Dismiss and confirm the deletion","Taslak geri alındı.":"Draft restored.","Taslak silinemedi, listeye geri eklendi. (Kod: {k})":"The draft couldn’t be deleted and is back in the list. (Code: {k})","Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene. (Kod: {k})":"We couldn’t reach the server. Check your connection and try again. (Code: {k})","Çok fazla deneme. Biraz bekleyip yeniden dene. (Kod: {k})":"Too many attempts. Wait a little and try again. (Code: {k})","İstek işlenemedi. Girdiklerini kontrol edip yeniden dene. (Kod: {k})":"We couldn’t process the request. Check what you entered and try again. (Code: {k})","Bu işlem için yetkin yok. Hesap sahibine ya da yöneticine danış. (Kod: {k})":"You don’t have permission for this. Ask the account owner or your admin. (Code: {k})","Tekrar dene":"Try again","Bu alanı kontrol et.":"Check this field.","Bu hesap kapatıldı. Bir yanlışlık olduğunu düşünüyorsan bizimle iletişime geç.":"This account has been closed. If you think this is a mistake, please contact us.","Hesap menüsü":"Account menu","Hesap menüsü: ":"Account menu: ","Gizle":"Hide","Göster":"Show","Şifreyi gizle":"Hide password","Şifreyi göster":"Show password","1 taslak":"1 draft","Karusel":"Carousel","Stüdyo’da aç":"Open in Studio","Stüdyo’da aç: {k}":"Open in Studio: {k}","Yüklenen görsel":"Uploaded image","Görsel":"Image","1 görsel":"1 image","{n} görsel":"{n} images","Silinmesine {n} gün":"Deleted in {n} days","Silinmesine 1 gün":"Deleted in 1 day","Bugün silinecek":"Deleted today",
"Henüz taslak yok.":"No drafts yet.","İlk içeriğini oluştur":"Create your first post","{p} bağla":"Connect {p}","Bağlantı durumu alınamadı.":"Couldn’t load connection status.","Hak bilgisi şu an alınamadı.":"Couldn’t load your allowance right now.","Deneme bitti":"Trial ended","Planınıza dahil değil":"Not included in your plan","{k}/{l} kaldı":"{k}/{l} left","Video+Görsel":"Video+Visual","Bu ay":"This month","Deneme hakkı":"Trial allowance","Seslendirme hakkı":"Voiceover credits","+{e} ek hak":"+{e} extra",
"Bağla":"Connect",
"Bağlantı ve kayıtlı yetki burada silinir; {p} tarafındaki izni {p} ayarlarından kaldırırsın. Bu hesaba otomatik paylaşım yapılmaz. Geçmiş’teki taslakların silinmez; istediğin an yeniden bağlarsın.":"The connection and stored access are deleted here; you remove the permission in your {p} settings. Nothing will be shared to this account automatically. Your drafts in History stay; you can reconnect any time.",
"Bağlantılar ya da Panel sayfasında bu hesabın bağlantısını kaldır.":"Remove this account’s connection on the Connections or Panel page.",
"Bağlantıyı kaldır":"Remove connection",
"Bağlantıyı nasıl kaldırırım?":"How do I remove the connection?",
"Bu {p} hesabı başka bir Corner sitesindeki (örneğin Brand Corner) ya da başka bir kullanıcıdaki hesaba bağlı. Önce orada bağlantıyı kaldır, sonra burada yeniden dene.":"This {p} account is linked to an account on another Corner site (for example Brand Corner) or to another user. Remove the connection there first, then try again here.",
"Kaldırılıyor…":"Removing…",
"Otomatik paylaşım Pro planda.":"Auto-sharing is on the Pro plan.",
"Planlanan taslaklar bu hesaba otomatik paylaşılır.":"Scheduled drafts are shared to this account automatically.",
"Planları gör":"See plans",
"Yakında":"Coming soon",
"{p} bağlantısı kaldırıldı.":"The {p} connection was removed.",
"{p} bağlantısı kaldırılsın mı?":"Remove the {p} connection?",
"{p} bağlantısını kaldır":"Remove the {p} connection",
"Ad en fazla 100 karakter olabilir.":"Name can be at most 100 characters.",
"Adım {n} / 3":"Step {n} of 3",
"Adını yaz.":"Enter your name.",
"Bağlanamadı":"Couldn’t connect",
"Bağlantı yeniden gönderildi.":"Link sent again.",
"Bağlantının süresi doldu. Yeniden bağlanmayı dene.":"The connection expired. Try connecting again.",
"Bağlanıyor":"Connecting",
"Bağlı":"Connected",
"Bağlı değil":"Not connected",
"Bağlı olduğu Corner hesabında oturum aç.":"Log in to the Corner account it is linked to.",
"Başka taslak yok.":"No more drafts.",
"Başlıksız taslak":"Untitled draft",
"Bir kelime en fazla 40 karakter olabilir.":"Each word can be at most 40 characters.",
"Bir sorun oldu. Biraz sonra yeniden dene. (Kod: {k})":"Something went wrong. Try again in a little while. (Code: {k})",
"Bir sorun oldu. Biraz sonra yeniden dene.":"Something went wrong. Try again in a little while.","İstek işlenemedi. Girdiklerini kontrol edip yeniden dene.":"We couldn’t process the request. Check what you entered and try again.","Taslak silinemedi, listeye geri eklendi.":"The draft couldn’t be deleted and is back in the list.",
"Bu bağlantı başka bir oturumda başlatıldı. Buradan yeniden bağlanmayı dene.":"This connection was started in another session. Try connecting again from here.",
"Bu bölüm yakında.":"This section is coming soon.",
"Bu e-postayla bir hesap var. Giriş yap ya da şifreni sıfırla.":"An account with this email already exists. Log in or reset your password.",
"Bu hesap başka bir Corner hesabına bağlı.":"This account is linked to another Corner account.",
"Bu kelime zaten listede.":"This word is already on the list.",
"Buraya dönüp Yeniden dene düğmesine bas.":"Come back here and press Try again.",
"Deneniyor…":"Trying…",
"Devam":"Continue",
"Devam etmek için kutuyu işaretle.":"Tick the box to continue.",
"Dosya indirilemedi. Başka bir tarayıcıda yeniden dene.":"The file couldn’t be downloaded. Try again in another browser.",
"E-postanı yaz.":"Enter your email.",
"En fazla 3 ton seçebilirsin.":"You can pick up to 3 tones.",
"En fazla 30 kelime ekleyebilirsin.":"You can add up to 30 words.",
"Esprili":"Witty",
"Geçerli bir e-posta yaz, örneğin ad@sirket.com.":"Enter a valid email, for example name@company.com.",
"Giriş yapılıyor…":"Logging in…",
"Gönderiliyor…":"Sending…",
"Hazırlanıyor":"Preparing",
"Hazırlanıyor…":"Preparing…",
"Henüz kelime yok.":"No words yet.",
"Hesabın açıldı. Şimdi marka sesini tanıt.":"Your account is ready. Now introduce your brand voice.",
"Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.":"Your account was deleted. Your connections and saved permissions were deleted too.",
"Hesap açılıyor…":"Creating account…",
"Instagram bağlantısı Meta’nın uygulama incelemesini bekliyor. İnceleme bitince bu düğme açılır.":"The Instagram connection is waiting for Meta’s app review. This button turns on when the review is done.",
"Kaldır: {k}":"Remove: {k}",
"Kaydediliyor…":"Saving…",
"Kayıt tamamlanamadı. Sayfayı yenileyip yeniden dene.":"Registration couldn’t be completed. Refresh the page and try again.",
"Kod: taken":"Code: taken",
"Kod: {k}":"Code: {k}",
"Kopyala":"Copy",
"Kopyala: {k}":"Copy: {k}",
"Planla":"Schedule",
"Planla: {k}":"Schedule: {k}",
"Kopyalanamadı. Metni seçip elle kopyala.":"Couldn’t copy. Select the text and copy it manually.",
"Kopyalandı.":"Copied.",
"Kurulumu bitir":"Finish setup",
"Kurumsal":"Corporate",
"Kısalt":"Show less",
"Marka sesi kaydedilemedi. Alanları kontrol edip yeniden dene.":"Brand voice couldn’t be saved. Check the fields and try again.",
"Marka sesin kaydedildi. İstediğin zaman Marka sesi sekmesinden değiştirebilirsin.":"Your brand voice is saved. Change it any time from the Brand voice tab.",
"Net ve kısa":"Short and clear",
"Oturumun sona erdi. Yeniden giriş yap.":"Your session has ended. Log in again.",
"Samimi":"Friendly",
"Sektör":"Sector",
"Seçilmedi":"Not chosen",
"Sil":"Delete",
"Sil: {k}":"Delete: {k}",
"Siliniyor…":"Deleting…",
"Son güncelleme: {t}":"Last updated: {t}",
"Bağlanma tarihi: {t}":"Connected on: {t}",
"Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.":"We couldn’t reach the server. Check your connection and try again.",
"Tamamını göster":"Show all",
"Taslak silindi.":"Draft deleted.",
"Ton":"Tone",
"Ton: {t}":"Tone: {t}",
"Tüm cihazlardan çıkış yap":"Log out of all devices",
"Tüm cihazlardan çıkış yaptın.":"You are logged out of all devices.",
"Tüm cihazlardan çıkılıyor…":"Logging out of all devices…",
"Veri odaklı":"Data-driven",
"Verilerin JSON dosyası olarak indirildi.":"Your data was downloaded as a JSON file.",
"Yasaklı kelime":"Banned words",
"Yasaklı kelimede | işaretini kullanma.":"Don't use the | character in banned words.",
"Yeni bağlantılar şu an kapalı. Açıldığında bu düğme çalışır.":"New connections are closed right now. This button will work once they open.",
"Yeniden dene":"Try again",
"Yeniden yetkilendir":"Re-authorise",
"Paylaşım izni ver":"Allow posting",
"Planlanan videolar bu TikTok hesabına paylaşılır. Paylaşım için bağladıktan sonra ayrıca izin verirsin.":"Scheduled videos are posted to this TikTok account. After connecting, you allow posting as a separate step.",
"TikTok’ta paylaşım için izin ver: planlanan videolar bu hesaba, her video için seçtiğin ayarlarla paylaşılır.":"Allow posting on TikTok: scheduled videos are posted to this account with the settings you choose for each video.",
"DM izni ver":"Allow DMs",
"Otomatik paylaşım izni verildi.":"Auto-posting permission granted.",
"Instagram DM chatbot izni verildi.":"Instagram DM chatbot permission granted.",
"İstersen paylaşım izni ver: planlanan taslaklar bu hesaba otomatik paylaşılır.":"Optionally allow posting: scheduled drafts are posted to this account automatically.",
"İstersen DM izni ver: chatbot Instagram mesajlarını otomatik yanıtlar.":"Optionally allow DMs: the chatbot answers Instagram messages automatically.",
"Yeniden yetkilendirince ölçümler kaldığı yerden sürer. Taslakların etkilenmez.":"Re-authorise and metrics pick up where they left off. Your drafts are not affected.",
"Yetki yenilenmeli":"Needs re-authorisation",
"Yönlendiriliyor…":"Redirecting…",
"Yükleniyor…":"Loading…",
"{n} / 3":"{n} / 3",
"{n} / 30":"{n} / 30",
"{n} / {m} taslak gösteriliyor":"Showing {n} of {m} drafts",
"{n} adet":"{n}",
"{n} karakter":"{n} characters",
"{n} taslak":"{n} drafts",
"{p} bağlandı.":"{p} connected.",
"{p} bağlantısı henüz hazır değil. Hazır olunca bu düğme açılır.":"The {p} connection isn’t ready yet. This button turns on once it is.",
"{p} bağlantısı tamamlanamadı. Yeniden bağlanmayı dene.":"The {p} connection couldn’t be completed. Try connecting again.",
"{p} bağlantısı şu an başlatılamadı.":"The {p} connection couldn’t be started right now.",
"{p} bağlantısını onaylamadın. İstediğin zaman yeniden deneyebilirsin.":"You didn’t approve the {p} connection. You can try again any time.",
"{p} hesabını bağla":"Connect {p}",
"{p} yetkisinin süresi doldu.":"{p} access has expired.",
"{p} şu an yanıt vermedi. Biraz sonra yeniden dene.":"{p} didn’t respond just now. Try again in a little while.",
"Çok fazla deneme. Biraz bekleyip yeniden dene.":"Too many attempts. Wait a little and try again.",
"Çok fazla hatalı deneme. 15 dakika bekleyip yeniden dene.":"Too many failed attempts. Wait 15 minutes and try again.",
"Çıkış yaptın.":"You are logged out.",
"Çıkış yapılıyor…":"Logging out…",
"ÖRNEK: Başka taslak yok.":"SAMPLE: No more drafts.",
"ÖRNEK: Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.":"SAMPLE: Your account was deleted. Your connections and stored access were deleted too.",
"ÖRNEK: Verilerin JSON dosyası olarak indirildi.":"SAMPLE: Your data was downloaded as a JSON file.",
"ÖRNEK: {p} bağlandı.":"SAMPLE: {p} connected.",
"Örnek Ajans":"Sample Agency",
"Örnek gönderi":"Sample posts",
"Öğretici":"Educational",
"İlham verici":"Inspiring",
"Şifre en az 8 karakter olmalı.":"The password must be at least 8 characters.",
"Şifre en fazla 200 karakter olabilir.":"Password can be at most 200 characters.",
"Şifre hatalı.":"Incorrect password.",
"Şifreler aynı değil.":"The passwords don’t match.",
"Şifren yenilendi.":"Your password has been reset.",
"Şifren yenilendi. Yeni şifrenle giriş yap.":"Your password was reset. Log in with the new one.",
"Şifreni yaz.":"Enter your password.",
"Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.":"We can’t send email right now. Try again in a little while.",
"Devam etmek için KVKK onay kutusunu işaretle.":"Tick the KVKK consent box to continue.",
"Devam etmek için yapay zekâ onay kutusunu işaretle.":"Tick the AI consent box to continue.",
"Güvenlik doğrulaması yüklenemedi. Sayfayı yenileyip yeniden dene.":"The security check couldn’t load. Refresh the page and try again.",
"Güvenlik doğrulaması bitmedi. Birkaç saniye bekleyip yeniden dene.":"The security check isn’t finished yet. Wait a few seconds and try again.",
"Güvenlik doğrulaması tamamlanamadı. Biraz bekleyip yeniden dene.":"The security check couldn’t be completed. Wait a moment and try again.",
"Güvenlik doğrulaması başarısız oldu. Doğrulamayı yeniden tamamlayıp tekrar dene.":"The security check failed. Complete it again and retry.",
"Bu e-posta zaten kayıtlı.":"This email is already registered.",
"Giriş yap":"Log in",
"Çok fazla deneme yapıldı. Biraz sonra yeniden dene.":"Too many attempts. Try again in a little while.",
"Üyelik çok yakında açılıyor.":"Accounts are opening very soon.",
"Hesabın açıldı. E-postana bir doğrulama bağlantısı gönderdik; içerik üretmeden önce adresini doğrula. Şimdi marka sesini tanıt.":"Your account is ready. We’ve sent a verification link to your email; verify your address before creating content. Now describe your brand voice.",
"Önce e-posta adresini doğrula. Doğrulama e-postasını Hesap sayfasından yeniden gönderebilirsin.":"Please verify your email first. You can resend the verification email from your Account page.",
"Hesap sayfasına git":"Go to your Account page",
"{e} adresi doğrulandı. Artık Stüdyo’da içerik üretebilirsin.":"{e} is verified. You can now create content in the Studio.",
"Bu adres kullanılamıyor":"This address can’t be used",
"Bu e-posta adresi başka bir hesapta kullanılıyor. Hesap sayfasından başka bir adres dene.":"This email address is used by another account. Try a different address from your Account page.",
"Doğrulanmadı":"Not verified",
"Doğrulandı":"Verified",
"E-posta adresin henüz doğrulanmadı. İçerik üretmek için e-postandaki bağlantıya tıkla; bağlantı 24 saat geçerli.":"Your email address isn’t verified yet. Click the link in your email to create content; the link is valid for 24 hours.",
"Yeni adresin {e} doğrulama bekliyor. Bağlantıya tıklayınca adresin değişir; o zamana kadar bu adresle giriş yaparsın.":"Your new address {e} is waiting for verification. It changes when you click the link; until then you log in with your current address.",
"Doğrulama e-postasını yeniden gönder":"Resend verification email",
"ÖRNEK: Doğrulama e-postası gönderildi.":"SAMPLE: Verification email sent.",
"E-posta adresin zaten doğrulanmış.":"Your email address is already verified.",
"Doğrulama bağlantısını e-postana gönderdik. Bağlantı 24 saat geçerli.":"We’ve sent a verification link to your email. The link is valid for 24 hours.",
"Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.":"We’ve sent a verification link to {e}. The link is valid for 24 hours.",
"Çok fazla doğrulama e-postası istendi. Biraz sonra yeniden dene.":"Too many verification emails requested. Try again later.",
"Yeni adres şu anki adresinle aynı.":"The new address is the same as your current one.",
"Bu e-posta başka bir hesapta kayıtlı.":"This email is registered to another account."};
var dil=root.getAttribute('lang')==='en'?'en':'tr';
var SAYFA=body.getAttribute('data-sayfa')||'';
var KORUMALI=body.hasAttribute('data-korumali');
var T0=Date.now();
var YOL={genel:['/genel-bakis','/en/overview'],giris:['/hesap/giris','/en/hesap/login'],kayit:['/hesap/kayit','/en/hesap/register'],kurulum:['/hesap/kurulum','/en/hesap/setup'],baglantilar:['/hesap/baglantilar','/en/hesap/connections'],gecmis:['/hesap/gecmis','/en/hesap/history'],ayarlar:['/hesap/ayarlar','/en/hesap/settings'],kuyruk:['/yayin-kuyrugu','/en/publish-queue'],'blog-otomatik':['/blog-otomatik','/en/blog-autopilot'],chatbot:['/chatbot','/en/chatbot']};
var ACIK_SAYFA=/\/(giris|kayit|sifre-unuttum|sifre-yenile|eposta-dogrula|login|register|forgot-password|reset-password|verify-email)$/;
var TOKEN_RE=/^[A-Za-z0-9_-]{43}$/,R_RE=/^\/(en\/?)?(hesap\/[a-z-]+|genel-bakis|overview|video|gorsel|visual|blog|blog-otomatik|blog-autopilot|yayin-kuyrugu|publish-queue|seo-analizi|seo-analysis|chatbot)?$/,EPOSTA=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var meta=d.querySelector('meta[name="api-base"]');
var API=((meta&&meta.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var MOCKHOST=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.pages\.dev$/.test(location.hostname);
var ORNEK=!API||(MOCKHOST&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1)));
var TON={samimi:'Samimi',kurumsal:'Kurumsal',esprili:'Esprili',ogretici:'Öğretici',ilham:'İlham verici',net:'Net ve kısa',veri:'Veri odaklı'};
var PAD={linkedin:'LinkedIn',instagram:'Instagram'};
/* A15: geçmiş rozeti; blog/video satırı da gelir, karusel video, Reels instagram satırıdır (meta.kind). Saklama 3 gün (sunucu DRAFT_KEEP_DAYS). */
var SAKLA_GUN=3;
function padAd(x){var k=x.tur;if(x.p==='video')return k==='carousel'?t('Karusel'):'Video';if(x.p==='blog')return 'Blog';if(x.p==='instagram'&&k==='reels')return 'Reels';return PAD[x.p]||String(x.p||'')}
function kalanGun(s){var x=tarihNesne(s),ms=x.getTime()+SAKLA_GUN*864e5-Date.now();if(isNaN(ms)||ms<=0)return '';var n=Math.ceil(ms/864e5);return n<=1&&ms<36e5*12?t('Bugün silinecek'):n===1?t('Silinmesine 1 gün'):t('Silinmesine {n} gün',{n:n})}

/* ---- yardımcılar ---- */
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return Array.prototype.slice.call((k||d).querySelectorAll(s))}
function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
function zaman(f,ms){return setTimeout(f,ms)}
function t(s,p){var r=(dil==='en'&&Object.prototype.hasOwnProperty.call(EN,s))?EN[s]:s;if(p)r=r.replace(/\{(\w+)\}/g,function(m,k){return p[k]!=null?String(p[k]):m});return r}
function LOC(){return dil==='en'?'en-GB':'tr-TR'}
function sayi(n){return Number(n).toLocaleString(LOC())}
function tarihNesne(s){
  if(typeof s==='number')return new Date(s<1e12?s*1000:s);
  s=String(s||'');
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return new Date(s+'T12:00:00');
  if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s))return new Date(s.replace(' ','T')+'Z');
  return new Date(s);
}
function tarih(s){try{var x=tarihNesne(s);if(isNaN(x.getTime()))return '';return new Intl.DateTimeFormat(LOC(),{day:'numeric',month:'long',year:'numeric'}).format(x)}catch(e){return ''}}
function yol(k){var y=YOL[k];return y?y[dil==='en'?1:0]:'/'}
function gitYol(u){if(ORNEK&&API&&u.indexOf('#')<0)u+='#ornek';location.assign(u)}
function adresTemizle(){try{history.replaceState(null,'',location.pathname+(ORNEK&&API?'#ornek':''))}catch(e){}}

/* ---- oturum ---- */
function depo(k){try{return k==='l'?window.localStorage:window.sessionStorage}catch(e){return null}}
function tokenAl(){var r=null;['s','l'].some(function(k){try{var s=depo(k),v=s&&s.getItem('smc-oturum');if(v&&TOKEN_RE.test(v)){r=v;return true}}catch(e){}return false});return r}
function tokenSil(){['s','l'].forEach(function(k){try{var s=depo(k);if(s)s.removeItem('smc-oturum')}catch(e){}})}
function tokenYaz(tok,kalici){tokenSil();if(!TOKEN_RE.test(tok||''))return;try{var s=depo(kalici?'l':'s');if(s)s.setItem('smc-oturum',tok)}catch(e){}}
function notBirak(tr,tur,p){try{sessionStorage.setItem('smc-hesap-not',JSON.stringify([tr,tur||'ok',p||null]))}catch(e){}}
function notAl(){try{var v=sessionStorage.getItem('smc-hesap-not');if(!v)return;sessionStorage.removeItem('smc-hesap-not');var a=JSON.parse(v);if(Array.isArray(a)&&typeof a[0]==='string')bildir(a[0],a[1],a[2])}catch(e){}}
/* A3: ?r= yalnız aynı kökenli, beyaz listedeki yol olabilir ("/" ile başlar; "//" ve "/\\" R_RE'den geçemez). */
function donusR(){var r='';try{r=new URLSearchParams(location.search).get('r')||''}catch(e){}return (R_RE.test(r)&&!ACIK_SAYFA.test(r)&&r!==location.pathname.replace(/\.html$/,''))?r:''}
function rEk(p){var r=donusR();return r?p+'?r='+encodeURIComponent(r):p}
function girisYolu(){return yol('giris')+'?r='+encodeURIComponent(location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/'))}
/* 08.12: girişten sonra Genel bakış; ?r= önceliklidir */
function hedefYol(){return donusR()||yol('genel')}
function oturumBitti(){tokenSil();yerelTemizle();notBirak('Oturumun sona erdi. Yeniden giriş yap.','uyari');location.replace(girisYolu())}

/* ---- istek ---- */
function istek(yolu,yontem,govde){
  var h={'Accept':'application/json'},tok=tokenAl(),o={method:yontem||'GET',headers:h,credentials:'omit',cache:'no-store',mode:'cors'},z=null;
  if(tok)h.Authorization='Bearer '+tok;
  if(govde!==undefined){h['Content-Type']='application/json';o.body=JSON.stringify(govde)}
  if(typeof AbortController==='function'){var ac=new AbortController();o.signal=ac.signal;z=zaman(function(){ac.abort()},12000)}
  return fetch(API+yolu,o).then(function(r){return r.text().then(function(x){var j=null;try{j=x?JSON.parse(x):{}}catch(e){j={}}
    if(!j||typeof j!=='object'||Array.isArray(j))j={veri:j};j._s=r.status;return j})})
  .catch(function(){return {error:'network',_s:0}})
  .then(function(j){if(z)clearTimeout(z);return j});
}
function ulasilir(){return fetch(API+'/',{method:'GET',credentials:'omit',cache:'no-store',mode:'no-cors'}).then(function(){return true},function(){return false})}
/* /auth/me: 200 oturum · 401 açık · 403 origin ya da yanıt okunamayıp kök no-cors ile yanıt veriyorsa kapalı · diğerleri hata */
function yokla(){
  return istek('/auth/me').then(function(j){
    if(j._s===200&&j.user){sahipBak(j.user);return {d:'oturum',user:j.user}}
    if(j._s===401)return {d:'acik'};
    if((j._s===403&&j.error==='origin')||j._s===404||(j._s===503&&j.error==='not_ready'))return {d:'kapali'};
    if(j._s===0)return ulasilir().then(function(v){return v?{d:'kapali'}:{d:'hata',kod:'network'}});
    return {d:'hata',kod:j.error||String(j._s)};
  });
}
function bolumYok(j){return j._s===404||(j._s===503&&j.error==='not_ready')}

/* ---- ekran ve bildirim ---- */
/* Faz 9: [data-boot] (boot-m) genel/gecmis ilk çizimde tek yazımla kalkar; perf: kit ölçüm etiketi */
function bootBitir(){if(SAYFA!=='genel'&&SAYFA!=='gecmis')return;var b=$('[data-boot]');if(b)b.remove()}
function perf(el,v){if(el)el.setAttribute(v?'data-ck-perf':'data-ck-perf-disla',v||'')}
function ekran(ad,odak){
  $$('[data-ekran]').forEach(function(s){s.hidden=s.getAttribute('data-ekran')!==ad});bootBitir();
  var ic=$('#icerik');if(ic)ic.removeAttribute('aria-busy');
  var s=$('[data-ekran="'+ad+'"]');if(s)durumH1(s);
  if(odak){var h=s&&($('h1',s)||$('h2[tabindex="-1"]',s));if(h)h.focus({focusVisible:false})}
}
/* Faz 8: görünen durum ekranının (yok/kapalı/yakında/hata) başlığı sayfanın tek görünür h1'i olur.
   Yalnız düzey değişir: metin, id, sınıf, tabindex ve aria-labelledby bağı aynı kalır (CSS h1 ile h2:where(#h-…) eşit). */
function durumH1(s){
  if($('h1',s))return;var id=s.getAttribute('aria-labelledby'),h=id&&d.getElementById(id);
  if(!h||h.tagName!=='H2'||!s.contains(h))return;
  var y=d.createElement('h1');for(var i=0;i<h.attributes.length;i++)y.setAttribute(h.attributes[i].name,h.attributes[i].value);
  while(h.firstChild)y.appendChild(h.firstChild);h.parentNode.replaceChild(y,h);
}
function hataGoster(kod,odak){$('#hata-kod').textContent=t('Kod: {k}',{k:kod||'network'});ekran('hata',odak)}
/* Faz 6: hata bildirimi gelirken odak body'ye düşmüşse (gönderen düğme yeniden çizimle gittiyse) bildirim kutusu odak alır */
function bildir(tr,tur,p){var n=$('#not');if(!n)return;n.className='bildirim'+(tur?' bildirim-'+tur:'');n.textContent='';if(tr)n.appendChild(el('p',null,t(tr,p)));
  var a=d.activeElement;if(tr&&tur==='hata'&&(!a||a===d.body||!a.isConnected)){if(!n.hasAttribute('tabindex'))n.setAttribute('tabindex','-1');n.focus({focusVisible:false})}}
/* Faz 4: Kod yalnız güvenli kısa ad (ham metin/JSON ekrana çıkmaz); yoksa HTTP durumu */
function kodTemiz(j){var k=j&&j.error;return (typeof k==='string'&&/^[a-z0-9_]{1,40}$/i.test(k))?k:String((j&&j._s)||'network')}
/* "Tekrar dene" yalnız AZ ÖNCE biten eylemin düğmesini yeniden çalıştırır: mesgul()'ün bitir() çağrısı düğmeyi
   yalnız aynı görev için (setTimeout 0'a dek) işaretler, sonra işaret düşer. Böylece mesgul kullanmayan akışların
   (bağla, taslak silme, süzgeç) hatası eski/ilgisiz bir düğmeyi çalıştıramaz. Diyalog içindeki onay düğmeleri
   (bağlantı kaldır, hesap sil) asla işaretlenmez: yıkıcı işlem onay diyaloğu açılmadan yinelenmez. */
var sonDugme=null,sonForm=null;
/* Faz 10 (C): sayısal HTTP kodlu hata metni ortak window.ckHata.metin ile kurulur ("… (Kod: 500)" / "(Code: 500)");
   ckHata yoksa ya da kod bir ad ise (network/forbidden/alan adı) yerel "(Kod: {k})" kalıbı */
function kodluBildir(temel,k,tur){var H=window.ckHata;k=String(k);
  if(H&&H.metin&&/^\d+$/.test(k))bildir(H.metin(+k,t(temel),dil),tur||'hata');
  else bildir(temel+' (Kod: {k})',tur||'hata',{k:k})}
function tekrarDugme(){
  var n=$('#not p'),b=sonDugme;sonDugme=null;if(!n||!b||!b.isConnected||bosMu(b))return;
  var x=el('button','btn btn-cizgi btn-kucuk',t('Tekrar dene'),{type:'button','data-odak-yenile':''});
  x.addEventListener('click',function(){if(b.isConnected)b.focus();bildir('');if(b.type==='submit'&&b.form){if(b.form.requestSubmit)b.form.requestSubmit(b);else b.click()}else b.click()});
  n.appendChild(d.createTextNode(' '));n.appendChild(x);
}
function genelHata(j){
  if(j._s===0){bildir('Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene. (Kod: {k})','hata',{k:'network'});tekrarDugme();return}
  if(j._s===403&&j.error==='origin'){ekran('kapali',true);return}
  if(j._s===403&&j.error==='email_unverified'){dogrulaUyar();return}
  if(j._s===403&&j.error==='forbidden'){izinYok();return}
  if(j._s===401&&KORUMALI&&j.error!=='invalid'){oturumBitti();return}
  if(j._s===429){kodluBildir('Çok fazla deneme. Biraz bekleyip yeniden dene.',429);return}
  if(bolumYok(j)){bildir('Bu bölüm yakında.','uyari');return}
  if(j._s===422){kodluBildir('İstek işlenemedi. Girdiklerini kontrol edip yeniden dene.',kodTemiz(j));alan422(j);return}
  kodluBildir('Bir sorun oldu. Biraz sonra yeniden dene.',kodTemiz(j));tekrarDugme();
}
/* 422: aynı girdiyi yeniden göndermek işe yaramaz, "Tekrar dene" yok. Kod (j.field ya da j.error) az önce biten formun
   bir alanına eşlenirse alan aria-invalid + alt hata metni alır ve odak oraya gider; eşlenmezse yalnız sayfa bildirimi. */
var ALAN422={email:'input[type=email]',password:'input[type=password]',missing:'input[type=password]',name:'input[autocomplete=name]'};
function alan422(j){
  /* sonForm diyalog içindeki düğmeyi de tutar (422'de alan işaretlenir, yeniden gönderilmez); kapanmış diyalogdaki alana odak verilmez */
  var b=sonForm;sonForm=null;sonDugme=null;var f=b&&b.form;if(!f)return;
  var k=[j.field,j.error].filter(function(x){return typeof x==='string'&&ALAN422[x]})[0],a=k&&$(ALAN422[k],f);
  var dl=a&&a.closest('dialog');if(!a||!a.id||(dl&&!dl.open))return;hataYaz(a,'Bu alanı kontrol et.');if(a.getAttribute('aria-invalid')!=='true')a.setAttribute('aria-invalid','true');a.focus();
}
/* izin yok: bu hesapla yapılamayan işlem (403 forbidden) */
function izinYok(){bildir('Bu işlem için yetkin yok. Hesap sahibine ya da yöneticine danış. (Kod: {k})','uyari',{k:'forbidden'})}
/* ücretli uç doğrulanmamış smc hesabına 403 email_unverified döner; uyarıda Hesap sayfası bağlantısı (yeniden gönderme orada) */
function dogrulaUyar(){bildir('Önce e-posta adresini doğrula. Doğrulama e-postasını Hesap sayfasından yeniden gönderebilirsin.','uyari');var n=$('#not p');if(n&&SAYFA!=='ayarlar'){n.appendChild(d.createTextNode(' '));n.appendChild(el('a','bag',t('Hesap sayfasına git'),{href:yol('ayarlar')}))}}
/* Faz 4: meşgul düğme etiketini KORUR (metin değişmez, genişlik oynamaz); durum ekran okuyucuya ayrı, görünmez canlı bölgeden duyurulur */
function mesgulDuyur(tr){var s=$('#mesgul-duyuru');if(!s){s=el('span','sr','',{id:'mesgul-duyuru',role:'status'});d.body.appendChild(s)}var m=tr?t(tr):'';zaman(function(){s.textContent=m},30)}
function mesgul(b,tr){sonDugme=null;sonForm=null;b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');mesgulDuyur(tr);return function(){b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled');mesgulDuyur('');sonForm=b;if(!b.closest('dialog'))sonDugme=b;zaman(function(){if(sonDugme===b)sonDugme=null;if(sonForm===b)sonForm=null},0)}}
function bosMu(b){return b.getAttribute('aria-busy')==='true'||b.getAttribute('aria-disabled')==='true'}
function hataYaz(inp,tr){var h=$('#'+inp.id+'-hata');if(!h)return;if(tr){inp.setAttribute('aria-invalid','true');h.textContent=t(tr)}else{inp.removeAttribute('aria-invalid');h.textContent=''}}
function epostaBak(i){var v=i.value.trim();hataYaz(i,!v?'E-postanı yaz.':(EPOSTA.test(v)&&v.length<=254)?'':'Geçerli bir e-posta yaz, örneğin ad@sirket.com.');return !i.hasAttribute('aria-invalid')}
function ilkHata(f){var x=$('[aria-invalid="true"]',f);if(x)x.focus();return !x}
/* Faz 6 odak yardımcıları: window.ckOdak (ust-hesap.js) varsa onu, yoksa yerel yedeği kullanır (çağrı anında bakılır) */
function odakGitti(){var a=d.activeElement;return !a||a===d.body||!a.isConnected}
function baslikOdak(){var h=$('[data-ekran]:not([hidden]) h1')||$('main h1')||$('h1');if(h){if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus()}}
function odakVer(adaylar){var O=window.ckOdak;if(O&&O.odakVer)return O.odakVer(adaylar);
  for(var i=0;i<adaylar.length;i++){var x=adaylar[i];if(typeof x==='string')x=$(x);if(x&&x.isConnected&&x.getClientRects().length&&!x.closest('[hidden]')){x.focus();return x}}baslikOdak();return null}
function odakAnahtar(a){var v=a.id;if(v)return '#'+CSS.escape(v);v=a.getAttribute('data-sil');if(v!=null)return '[data-sil="'+CSS.escape(v)+'"]';v=a.getAttribute('aria-controls');return v?'[aria-controls="'+CSS.escape(v)+'"]':null}
/* yeniden çizim: odak kok içindeyse aynı anahtarlı yeni öğeye döner; bulunamazsa odakVer yedeği (body'ye düşmez) */
function koru(kok,ciz,yedek){var O=window.ckOdak,a=d.activeElement,ic=!!(kok&&a&&a!==kok&&kok.contains(a));
  if(O&&O.koru&&kok)O.koru(kok,ciz);else{var k=ic&&odakAnahtar(a);ciz();if(ic&&odakGitti()&&k){var y=kok.querySelector(k);if(y&&y.getClientRects().length)y.focus()}}
  if(ic&&odakGitti())odakVer(yedek||[])}
function btn(cls,tr,p,f){var b=el('button','btn '+cls,t(tr,p),{type:'button'});if(f)b.addEventListener('click',function(){if(!bosMu(b))f(b)});return b}

/* ---- dil, ÖRNEK bağlantıları (tema seçimi kit .ck-seg[data-ck-tema] ile, bilesenler.js) ---- */
function dilKur(){$$('a[hreflang]').forEach(function(a){a.addEventListener('click',function(){try{localStorage.setItem('smc-dil',a.getAttribute('hreflang'))}catch(e){}})})}
function ornekKur(){
  var b=$('.bant');if(b)b.hidden=false;
  if(API)$$('a[href^="/hesap/"],a[href^="/en/hesap/"]').forEach(function(a){var h=a.getAttribute('href');if(h.indexOf('#')<0)a.setAttribute('href',h+'#ornek')});
}

/* ---- ortak form davranışı ---- */
function formOrtak(){
  $$('.goster').forEach(function(b){b.addEventListener('click',function(){var i=$('#'+b.getAttribute('aria-controls')),ac=b.getAttribute('aria-pressed')!=='true';if(!i)return;i.type=ac?'text':'password';b.setAttribute('aria-pressed',ac?'true':'false');b.textContent=t(ac?'Gizle':'Göster');b.setAttribute('aria-label',t(ac?'Şifreyi gizle':'Şifreyi göster'))})});
  $$('.kutu').forEach(function(i){i.addEventListener('input',function(){if(i.getAttribute('aria-invalid')==='true')hataYaz(i,'')})});
}

/* ---- diyaloglar ---- */
var donus=new WeakMap();
function dlgAc(x,tetik){if(!x||x.open)return;donus.set(x,tetik);x.showModal();var c=$('[data-kapat]',x);if(c)c.focus()}
function dlgKur(){$$('dialog').forEach(function(x){
  /* Faz 6: kapanış (Esc, Vazgeç, arka plan, başarı) odağı tetiğe verir. Tetik yeniden çizimle gittiyse aynı id'li öğe,
     o da yoksa ckOdak.odakVer / görünür ekranın h1'i. close olayı geç (kuyrukta) gelir: kod odağı zaten taşıdıysa
     (ör. bağlantı kaldırınca kart başlığı) dokunulmaz; yalnız odak body'de, kopuk ya da kapanan diyaloğun içindeyse. */
  x.addEventListener('close',function(){var tt=donus.get(x),O=window.ckOdak;donus.delete(x);
    /* Faz 10 (C): dönüş ortak ckOdak.geriVer(tetik, yedekler) ile (yoksa yerel); sıra aynı: tetik, aynı id'li yeni öğe, görünür ekranın h1'i */
    if(tt&&d.body.contains(tt)&&!tt.closest('[hidden]')){if(O&&O.geriVer)O.geriVer(tt,['[data-ekran]:not([hidden]) h1','h1']);else tt.focus();return}
    var a=d.activeElement;if(a&&a!==d.body&&a.isConnected&&!x.contains(a))return;
    var y=tt&&tt.id&&d.getElementById(tt.id);
    if(O&&O.geriVer){O.geriVer(y&&!y.closest('[hidden]')?y:null,['[data-ekran]:not([hidden]) h1','h1']);return}
    if(y&&!y.closest('[hidden]')){y.focus();return}
    var h=$('[data-ekran]:not([hidden]) h1')||$('main h1')||$('h1');if(h){if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus()}});
  x.addEventListener('click',function(e){if(e.target===x)x.close()});
  $$('[data-kapat]',x).forEach(function(b){b.addEventListener('click',function(){x.close()})});
})}

/* ---- giriş ---- */
function girisHata(acik){$('#giris-hata').hidden=!acik;$('#g-sifre').setAttribute('aria-describedby',acik?'giris-hata g-sifre-hata':'g-sifre-hata')}
function girisKur(){
  var f=$('#f-giris');if(!f)return;perf($('[type=submit]',f),'form');
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f);if(bosMu(b))return;
    var ep=$('#g-eposta'),s=$('#g-sifre');epostaBak(ep);hataYaz(s,s.value?'':'Şifreni yaz.');
    if(!ilkHata(f))return;girisHata(false);bildir('');
    var bitir=mesgul(b,'Giriş yapılıyor…');
    if(ORNEK){zaman(function(){bitir();gitYol(hedefYol())},600);return}
    istek('/auth/login','POST',{email:ep.value.trim(),password:s.value}).then(function(j){
      bitir();
      if(j._s===200&&j.token){tokenYaz(j.token,$('#g-hatirla').checked);sahipBak(j.user);location.assign(hedefYol());return}
      if(j._s===403&&j.error==='disabled'){s.value='';bildir('Bu hesap kapatıldı. Bir yanlışlık olduğunu düşünüyorsan bizimle iletişime geç.','hata');return}
      if(j._s===401){girisHata(true);s.value='';s.focus();return}
      if(j._s===429){bildir('Çok fazla hatalı deneme. 15 dakika bekleyip yeniden dene.','hata');return}
      if(j._s===400&&j.error==='email'){hataYaz(ep,'Geçerli bir e-posta yaz, örneğin ad@sirket.com.');ep.focus();return}
      if(j._s===400){hataYaz(s,'Şifreni yaz.');s.focus();return}
      if(bolumYok(j)){uyelikKapali();return}
      genelHata(j);
    });
  });
}

/* ---- kayıt ---- */
/* ---- üyelik durumu (A11-2): data-uyelik="bekle|acik|kapali" öğeleri /auth durumuna göre görünür ---- */
function uyelikDurum(s){$$('[data-uyelik]').forEach(function(x){x.hidden=x.getAttribute('data-uyelik').split(' ').indexOf(s)<0})}
/* gönderimde üyelik kapalı (503 not_ready) ya da uç yok (404): açılıştaki gibi 'kapalı' ekranına geç, form yeniden gönderilmesin */
function uyelikKapali(){uyelikDurum('kapali');bildir('');ekran('kapali',true)}

/* ---- Turnstile (kayıt): açık render; jeton tek kullanımlık, her başarısız denemeden sonra sıfırlanır ---- */
var TS=(function(){var m=d.querySelector('meta[name="turnstile-sitekey"]');return ((m&&m.getAttribute('content'))||'').trim()})();
var tsId=null,tsTok='',tsHal='';
function tsHataYaz(tr){var h=$('#k-turnstile-hata');if(h)h.textContent=tr?t(tr):''}
function tsSifirla(){tsTok='';if(tsId!==null&&window.turnstile){try{window.turnstile.reset(tsId)}catch(e){}}}
function tsYuklenemedi(){tsHal='yok';tsTok='';tsHataYaz('Güvenlik doğrulaması yüklenemedi. Sayfayı yenileyip yeniden dene.')}
function tsYukle(){
  var k=$('#k-turnstile');if(!k||!TS||ORNEK||tsHal)return;
  tsHal='yukleniyor';
  window.smcKayitTs=function(){
    try{
      tsId=window.turnstile.render(k,{sitekey:TS,appearance:'always',size:'flexible',language:dil,action:'register',
        callback:function(v){tsTok=typeof v==='string'?v:'';tsHataYaz('')},
        'expired-callback':function(){tsSifirla()},
        'error-callback':function(){tsTok='';tsHataYaz('Güvenlik doğrulaması tamamlanamadı. Biraz bekleyip yeniden dene.');return true}});
      tsHal='hazir';
    }catch(e){tsYuklenemedi()}
  };
  var s=d.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=smcKayitTs';s.async=true;s.defer=true;
  s.onerror=tsYuklenemedi;d.head.appendChild(s);
}
/* odak: widget çizildiyse kutuya, çizilmediyse (kutu boş ve gizli) hata metnine */
function tsOdak(tr){tsHataYaz(tr);var k=$('#k-turnstile'),h=$('#k-turnstile-hata'),o=(k&&k.firstChild)?k:h;if(!o)return;if(o===h)h.setAttribute('tabindex','-1');o.focus()}

/* ---- kayıt ---- */
function kayitKur(){
  var f=$('#f-kayit');if(!f)return;perf($('[type=submit]',f),'form');
  var kv=$('#k-kvkk'),ai=$('#k-ai');
  [kv,ai].forEach(function(c){c.addEventListener('change',function(){if(c.checked)hataYaz(c,'')})});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f);if(bosMu(b))return;
    var ad=$('#k-ad'),ep=$('#k-eposta'),s=$('#k-sifre');
    var adv=ad.value.trim();hataYaz(ad,!adv?'Adını yaz.':adv.length>100?'Ad en fazla 100 karakter olabilir.':'');epostaBak(ep);
    hataYaz(s,s.value.length<8?'Şifre en az 8 karakter olmalı.':s.value.length>200?'Şifre en fazla 200 karakter olabilir.':'');
    hataYaz(kv,kv.checked?'':'Devam etmek için KVKK onay kutusunu işaretle.');
    hataYaz(ai,ai.checked?'':'Devam etmek için yapay zekâ onay kutusunu işaretle.');
    if(!ilkHata(f))return;bildir('');
    if(TS&&!ORNEK){
      if(tsHal==='yok'){tsOdak('Güvenlik doğrulaması yüklenemedi. Sayfayı yenileyip yeniden dene.');return}
      if(!tsTok){tsOdak('Güvenlik doğrulaması bitmedi. Birkaç saniye bekleyip yeniden dene.');return}
    }
    var bitir=mesgul(b,'Hesap açılıyor…');
    if(ORNEK){zaman(function(){bitir();notBirak('Hesabın açıldı. Şimdi marka sesini tanıt.','ok');gitYol(rEk(yol('kurulum')))},700);return}
    var ts=tsTok;tsTok='';
    istek('/auth/register','POST',{name:adv,email:ep.value.trim(),password:s.value,consent:true,ai_consent:true,ts:ts,hp:$('#k-hp').value,t:Date.now()-T0,lang:dil}).then(function(j){
      bitir();
      if(j._s===200&&j.token){tokenYaz(j.token,false);sahipBak(j.user);notBirak('Hesabın açıldı. E-postana bir doğrulama bağlantısı gönderdik; içerik üretmeden önce adresini doğrula. Şimdi marka sesini tanıt.','ok');location.assign(rEk(yol('kurulum')));return}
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
}

/* ---- şifre sıfırlama ---- */
function sifreKur(){
  var f=$('#f-sifre');if(!f)return;perf($('[type=submit]',f),'form');
  var i=$('#s-eposta');
  function gonder(){return ORNEK?new Promise(function(ok){zaman(function(){ok({_s:200})},600)}):istek('/auth/forgot','POST',{email:i.value.trim(),lang:dil})}
  function sonuc(j){
    if(j._s===200)return true;
    if(j._s===503&&j.error==='mail'){bildir('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','hata');return false}
    if(j._s===400){hataYaz(i,'Geçerli bir e-posta yaz, örneğin ad@sirket.com.');f.hidden=false;$('#sifre-tamam').hidden=true;i.focus();return false}
    genelHata(j);return false;
  }
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f);if(bosMu(b))return;
    if(!epostaBak(i)){i.focus();return}
    bildir('');var bitir=mesgul(b,'Gönderiliyor…');
    gonder().then(function(j){bitir();if(!sonuc(j))return;
      f.hidden=true;$('#sifre-adres').textContent=i.value.trim();$('#sifre-tamam').hidden=false;$('#h-sifre-tamam').focus()});
  });
  $('#sifre-tekrar').addEventListener('click',function(){var b=this;if(bosMu(b))return;var bitir=mesgul(b,'Gönderiliyor…');
    gonder().then(function(j){bitir();if(sonuc(j))bildir('Bağlantı yeniden gönderildi.','ok')})});
}

/* ---- yeni şifre (#t=<bilet>) ---- */
function yeniKur(){
  var f=$('#f-sifre-yeni');if(!f)return;perf($('[type=submit]',f),'form');
  var bilet='',m=/(?:^|&)t=([A-Za-z0-9_-]{20,128})(?:&|$)/.exec(location.hash.slice(1));
  if(m){bilet=m[1];adresTemizle()}
  function gecersiz(){f.hidden=true;var h=$('#yenile-hata');h.hidden=false}
  if(!bilet&&!ORNEK)gecersiz();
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
      if(j._s===200&&j.token){tokenYaz(j.token,false);sahipBak(j.user);notBirak('Şifren yenilendi.','ok');location.assign(yol('genel'));return}
      if(j._s===200){notBirak('Şifren yenilendi. Yeni şifrenle giriş yap.','ok');location.assign(yol('giris'));return}
      if(j.error==='reset_invalid'){gecersiz();$('#yenile-hata a').focus();return}
      if(j._s===400&&j.error==='password'){hataYaz(a,'Şifre en az 8 karakter olmalı.');a.focus();return}
      genelHata(j);
    });
  });
}

/* ---- e-posta doğrulama (/hesap/eposta-dogrula · /en/hesap/verify-email) ----
   Bağlantı #t=<43 karakter>. Oturum gerekmez. Jeton belleğe alınır, adres istekten ÖNCE temizlenir (geçmişte/adres çubuğunda kalmaz).
   Ağ hatası ya da sınırda "Yeniden dene" sayfayı yenilemez, bellekteki jetonla isteği yineler (jeton ancak doğrulanınca harcanır).
   Elle yenileme için jeton sessionStorage'da (DBILET) da durur; kesin sonuçta (doğrulandı, geçersiz, adres dolu) silinir. */
var DBILET='smc-dogrula-bilet';
function dogrulaBasla(){
  var m=/(?:^|&)t=([A-Za-z0-9_-]{43})(?:&|$)/.exec(location.hash.slice(1)),bilet=m?m[1]:'';
  if(m)adresTemizle();
  if(ORNEK){ekran('tamam',true);return}
  try{if(bilet)sessionStorage.setItem(DBILET,bilet);else{var k=sessionStorage.getItem(DBILET)||'';if(/^[A-Za-z0-9_-]{43}$/.test(k))bilet=k}}catch(e){}
  function bitti(){try{sessionStorage.removeItem(DBILET)}catch(e){}}
  if(!bilet){ekran('gecersiz',true);return}
  function dene(son){
    ekran('ana');
    istek('/auth/verify','POST',{token:bilet}).then(function(j){
      if(son)son();
      if(j._s===200&&j.user){bitti();var a=$('#dogrula-adres');if(a&&j.user.email)a.textContent=t('{e} adresi doğrulandı. Artık Stüdyo’da içerik üretebilirsin.',{e:j.user.email});ekran('tamam',true);return}
      if(j._s===400&&j.error==='verify_invalid'){bitti();ekran('gecersiz',true);return}
      if(j._s===409&&j.error==='email_taken'){bitti();$('#h-dogrula-gecersiz').textContent=t('Bu adres kullanılamıyor');$('#dogrula-neden').textContent=t('Bu e-posta adresi başka bir hesapta kullanılıyor. Hesap sayfasından başka bir adres dene.');ekran('gecersiz',true);return}
      if((j._s===403&&j.error==='origin')||bolumYok(j)){ekran('kapali',true);return}
      TEKRAR=dene;
      if(j._s===429){hataGoster('rate',true);return}
      hataGoster(j.error||String(j._s),true);
    });
  }
  dene();
}

/* ---- oturumlu kabuk ---- */
var KULLANICI=null;
function oturumKur(u){
  KULLANICI=u||{};
  $$('[data-oturum]').forEach(function(x){x.hidden=false});
  $$('.alt-kim .kullanici').forEach(function(x){x.textContent=KULLANICI.email||KULLANICI.name||''});
  /* üst çubuk avatarı: adın/e-postanın ilk harfi (stüdyo ile aynı) */
  var av=$('#hesap-dugme .st-av'),ad=String(KULLANICI.name||KULLANICI.email||'').trim(),ilk=ad?Array.from(ad)[0].toLocaleUpperCase(dil==='en'?'en':'tr'):'';
  if(av&&ilk){av.textContent=ilk;av.classList.add('st-av-harf')}
  /* hesap menüsü başı (Faz 3): avatar harfi + ad; e-posta .alt-kim .kullanici'de. Düğme adı "Hesap menüsü: Ad" */
  var isim=String(KULLANICI.name||'').trim(),mav=$('#hesap-menu .st-menu-av'),mad=$('#hesap-menu .st-menu-ad'),hb=$('#hesap-dugme');
  if(mav&&ilk)mav.textContent=ilk;
  if(mad)mad.textContent=KULLANICI.email?isim:'';
  if(hb)hb.setAttribute('aria-label',isim?t('Hesap menüsü: ')+isim:t('Hesap menüsü'));
  var a=$('#a-ad'),e=$('#a-eposta');if(a)a.textContent=KULLANICI.name||'';if(e)e.textContent=KULLANICI.email||'';
  /* T6 + S4: Yönetim bağlantısı ve plan satırı tek yerde, ust-hesap.js'te (menuUye); kullanıcı oraya smcUye + 'smc-uye' ile verilir */
  window.smcUye=KULLANICI;try{d.dispatchEvent(new CustomEvent('smc-uye',{detail:KULLANICI}))}catch(e){}
  dogrulaDurum();
}
/* D: çıkışta, hesap silmede ve oturum bitince bu cihazdaki kullanıcıya ait kayıtlar silinir (son sonuç, süren blog, yerel medya
   yedeği, ses seçimi ve yerel marka sesi, kurgu taslakları, görsel ayarları, aktarılan konu/kanca, sahip etiketi). Tema, dil,
   çerez, ray, anonim kimlik ve sohbet kutusu kayıtları kalır. tokenSil'e bağlanmaz: girişte de çağrılır, misafirin işini silerdi.
   ust-hesap.js aynı listeyi kullanır; ikisi birlikte değişir. */
var YEREL_ON=['studyo-son-','studyo-bekleyen-','studyo-medya-','smc-gorsel-'],YEREL_TAM=['smc-ses-secim','smc-ses-v1','smc-kurgu-video','smc-kurgu-gorsel','smc-konu','studyo-konu','studyo-kanca','smc-yerel-sahip','studyo-li-donus'];
function yerelTemizle(){['l','s'].forEach(function(k){try{var s=depo(k);if(!s)return;var sil=[];
  for(var i=0;i<s.length;i++){var a=s.key(i);if(typeof a==='string'&&(YEREL_TAM.indexOf(a)>=0||YEREL_ON.some(function(o){return a.indexOf(o)===0})))sil.push(a)}
  sil.forEach(function(a){try{s.removeItem(a)}catch(e){}})}catch(e){}});
  /* LinkedIn medya ekleri (studyo-linkedin.js / studyo-kurgu.js): dosyalar IndexedDB 'smc-ek' içinde durur */
  try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-ek')}catch(e){}}
/* sahip etiketi: localStorage 'smc-yerel-sahip' = kullanıcı id (metin). /auth/me 200'de ve giriş/kayıt/şifre yanıtında bakılır:
   başka hesabın etiketi varsa önce yerel kayıtlar silinir; etiket yoksa misafir işi korunur. Sonra bu hesabın id'si yazılır. */
var SAHIP='smc-yerel-sahip',SAHIP_ID=null;
function sahipBak(u){if(!u||u.id==null)return;var id=String(u.id);SAHIP_ID=id;try{var s=depo('l');if(!s)return;var e=s.getItem(SAHIP);if(e===id)return;if(e)yerelTemizle();s.setItem(SAHIP,id)}catch(e){}}
/* başka sekmede çıkış, depo temizliği ya da hesap değişimi: bu sekme girişli görünüyorsa bir kez yenilenir (misafir sekmeye
   dokunulmaz). Sekme başına 30 sn kilit (sessionStorage) iki farklı oturumlu sekmenin birbirini sürekli yenilemesini önler. */
function yerelDinle(){try{window.addEventListener('storage',function(e){
  var l=depo('l');if(!l||e.storageArea!==l)return;
  /* belirteç yalnız bu sekmede (sessionStorage): oturum öteki sekmelerden bağımsız; yenileme yok. Çıkış etiketi sildiyse
     etiket bu hesapla yeniden yazılır ki sonraki başka hesap girişi bu sekmenin bıraktığı kayıtları temizlesin. */
  var so=null;try{var ss0=depo('s');so=ss0&&ss0.getItem('smc-oturum')}catch(x){}
  if(so){if((e.key===SAHIP||e.key===null)&&SAHIP_ID){try{if(!l.getItem(SAHIP))l.setItem(SAHIP,SAHIP_ID)}catch(x){}}return}
  if(!(e.key===null||(e.key==='smc-oturum'&&!e.newValue)||(e.key===SAHIP&&e.newValue&&e.newValue!==SAHIP_ID)))return;
  if(!SAHIP_ID&&!KULLANICI&&!tokenAl())return;
  try{var ss=depo('s'),z=+(ss&&ss.getItem('smc-yerel-yenile'))||0,n=Date.now();if(n>=z&&n-z<30000)return;if(ss)ss.setItem('smc-yerel-yenile',String(n))}catch(x){}
  location.reload()})}catch(e){}}
function cikisKur(){$$('#cikis').forEach(function(b){perf(b);b.addEventListener('click',function(){
  if(bosMu(b))return;
  if(ORNEK){yerelTemizle();notBirak('Çıkış yaptın.','ok');gitYol(yol('giris'));return}
  var bitir=mesgul(b,'Çıkış yapılıyor…');
  istek('/auth/logout','POST',{}).then(function(){bitir();tokenSil();yerelTemizle();notBirak('Çıkış yaptın.','ok');location.assign(yol('giris'))});
})});
  /* Bütün oturumlar sunucuda silinir (POST /auth/logout-all); 401 = oturum zaten yok, yine yerelden çıkılır */
  var tum=$('#cikis-tum');perf(tum);if(tum)tum.addEventListener('click',function(){
    if(bosMu(tum))return;
    if(ORNEK){yerelTemizle();notBirak('Tüm cihazlardan çıkış yaptın.','ok');gitYol(yol('giris'));return}
    var bitir=mesgul(tum,'Tüm cihazlardan çıkılıyor…');
    istek('/auth/logout-all','POST',{}).then(function(j){bitir();
      if(j._s!==200&&j._s!==401){genelHata(j);return}
      tokenSil();yerelTemizle();notBirak('Tüm cihazlardan çıkış yaptın.','ok');location.assign(yol('giris'))});
  })}

/* ---- veri indirme ---- */
function indir(veri,ad){try{var u=URL.createObjectURL(new Blob([JSON.stringify(veri,null,2)],{type:'application/json'})),a=el('a',null,null,{href:u,download:ad});d.body.appendChild(a);a.click();a.remove();zaman(function(){URL.revokeObjectURL(u)},1000);return true}catch(e){return false}}
/* indirilen dosyaya bu tarayıcıdaki panel kayıtları da eklenir (this_browser). Yalnız izin listesi; oturum jetonu, notlar ve
   biletler asla. Her okuma try/catch, JSON değilse ham metin, değer başına ~20 KB'ta kesilir. */
var IZINLI_TAM=['smc-ses-v1','smc-ses-secim','smc-kurgu-video','smc-kurgu-gorsel','smc-gorsel-video','smc-gorsel-gorsel','smc-gorsel-linkedin','smc-gorsel-blog','smc-anon','ck_tema','smc-tema','smc-dil','smc-ray','smc-cerez'],
    IZINLI_ON=['studyo-son-','studyo-bekleyen-','studyo-medya-'],IZIN_MAX=20000;
function buTarayici(){
  var o={note:dil==='en'?'Panel records kept in this device’s browser; not on our servers.':'Bu cihazın tarayıcısında tutulan panel kayıtları; sunucumuzda değil.',local:{},session:{}};
  [['l','local'],['s','session']].forEach(function(p){try{var s=depo(p[0]);if(!s)return;
    for(var i=0;i<s.length;i++){try{var a=s.key(i);if(typeof a!=='string'||!(IZINLI_TAM.indexOf(a)>=0||IZINLI_ON.some(function(x){return a.indexOf(x)===0})))continue;
      var v=s.getItem(a);if(v==null)continue;if(v.length>IZIN_MAX){o[p[1]][a]=v.slice(0,IZIN_MAX);continue}
      try{o[p[1]][a]=JSON.parse(v)}catch(e){o[p[1]][a]=v}}catch(e){}}}catch(e){}});
  return o;
}
function indirKur(){$$('[data-indir]').forEach(function(b){b.addEventListener('click',function(){
  if(bosMu(b))return;
  if(ORNEK){
    indir({ornek:true,profil:{ad:KULLANICI&&KULLANICI.name,eposta:KULLANICI&&KULLANICI.email,dil:dil},taslaklar:TASLAK.map(function(x){return {tarih:x.tarih,platform:x.p,konu:x.konu,metin:x.metin}}),this_browser:buTarayici()},'smc-verilerim-ORNEK.json');
    bildir('ÖRNEK: Verilerin JSON dosyası olarak indirildi.','ok');return;
  }
  var bitir=mesgul(b,'Hazırlanıyor…');
  istek('/app/export').then(function(j){
    bitir();
    if(j._s===200){delete j._s;j.this_browser=buTarayici();if(indir(j,'smc-verilerim.json'))bildir('Verilerin JSON dosyası olarak indirildi.','ok');else bildir('Dosya indirilemedi. Başka bir tarayıcıda yeniden dene.','hata');return}
    genelHata(j);
  });
})})}

/* ---- kurulum: marka sesi ---- */
var adim=1,kelimeler=[],ilkKurulum=true,TONLAR=[];
function secilenTon(){return TONLAR.filter(function(x){return x.checked}).map(function(x){return x.value})}
function tonAd(k){return t(TON[k]||k)}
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
function kurulumYukle(){
  if(ORNEK){kurulumCiz();ekran('ana');return}
  istek('/app/voice').then(function(j){
    if(j._s===200){ilkKurulum=!sesDoldur(j.voice||j);kurulumCiz();ekran('ana');return}
    if(bolumYok(j)){ekran('yakinda');return}
    if(j._s===401){oturumBitti();return}
    hataGoster(j.error||String(j._s));
  });
}

/* ---- bağlantılar ---- */
/* Kart: platform ikonu, durum çipi (Bağlı / Bağlı değil / Yakında), neden bağlanır, Pro rozeti + Planlar bağlantısı.
   Uçlar aynı: /app/connections, /app/connect (OAuth başlangıcı), /app/connect/finish, /app/disconnect. */
var ROZET={bagli:['rozet rozet-ok','Bağlı'],yok:['rozet rozet-notr','Bağlı değil'],yenile:['rozet rozet-uyari','Yetki yenilenmeli'],izin:['rozet rozet-uyari','Yakında'],hazir:['rozet rozet-uyari','Yakında'],kapali:['rozet rozet-notr','Yakında'],taken:['rozet rozet-uyari','Bağlanamadı'],bekliyor:['rozet rozet-bilgi','Bağlanıyor']};
var SVGNS='http://www.w3.org/2000/svg';
/* sade çizgi ikonlar; marka logosu dosyası yok */
var PIKON={linkedin:[['rect',{x:3,y:3,width:18,height:18,rx:3}],['path',{d:'M8 10.5V17M8 7.25v.01M12 17v-6.5M12 13.5a2.5 2.5 0 0 1 5 0V17'}]],
  instagram:[['rect',{x:3,y:3,width:18,height:18,rx:5}],['circle',{cx:12,cy:12,r:4}],['path',{d:'M17.5 6.5v.01'}]],
  tiktok:[['path',{d:'M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5'}],['path',{d:'M14 4c.5 2.5 2.5 4 5 4'}]]};
/* Bağlantı kartları: TikTok yalnız sunucu yayın kapısını açık dediğinde (izin.yayin.acik) ya da hesap bağlıyken çizilir (baglarGetir) */
var BAGAD={linkedin:'LinkedIn',instagram:'Instagram',tiktok:'TikTok'},bagP=['linkedin','instagram'];
function ikonYap(parca){var v=d.createElementNS(SVGNS,'svg');v.setAttribute('class','ikon');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');v.setAttribute('focusable','false');
  parca.forEach(function(x){var e=d.createElementNS(SVGNS,x[0]);Object.keys(x[1]).forEach(function(k){e.setAttribute(k,String(x[1][k]))});v.appendChild(e)});return v}
var bag={},koparP=null;
function bagDurum(p,r,kapali){
  if(!r)return {s:kapali?'kapali':'hazir'};
  var kul=r.handle||r.label||'';
  if(r.status==='connected')return {s:'bagli',kul:kul,tarih:r.connected_at||r.updated_at,izin:r.izin||null};
  if(r.status==='error')return {s:'yenile',kul:kul,tarih:r.connected_at||r.updated_at};
  if(r.status==='available')return {s:'yok'};
  if(p==='instagram'&&(r.status==='not_configured'||r.status==='review'||r.status==='no_api'))return {s:'izin'};
  return {s:'hazir'};
}
function bagCiz(){
  var kap=$('#baglar');kap.textContent='';
  bagP.forEach(function(p){
    var B=bag[p]||{s:'hazir'},s=B.s,ad=BAGAD[p],k=el('article','sheet bag-kart'+(s==='taken'?' sheet-hata':''),null,{'aria-labelledby':'bk-'+p,'aria-describedby':'bn-'+p});
    var bas=el('div','bag-bas'),sim=el('span','bag-simge bag-simge-'+p);sim.appendChild(ikonYap(PIKON[p]));bas.appendChild(sim);
    var adK=el('div','bag-ad-k');adK.appendChild(el('h2','bag-ad',ad,{id:'bk-'+p,tabindex:'-1'}));adK.appendChild(el('span','rozet rozet-bilgi pl-et pl-et-pro','Pro'));bas.appendChild(adK);
    bas.appendChild(el('span',ROZET[s][0],t(ROZET[s][1])));k.appendChild(bas);
    k.appendChild(el('p','bag-neden',t(p==='tiktok'?'Planlanan videolar bu TikTok hesabına paylaşılır. Paylaşım için bağladıktan sonra ayrıca izin verirsin.':'Planlanan taslaklar bu hesaba otomatik paylaşılır.'),{id:'bn-'+p}));
    var pl=el('p','ince bag-plan',t('Otomatik paylaşım Pro planda.')+' ');var plA=el('a','bag',t('Planları gör'),{href:dil==='en'?'/en/pricing':'/fiyatlar'});pl.appendChild(plA);k.appendChild(pl);
    /* Faz 8: birincil ipucu yalnız Meta dışı ilk eyleme (Planları gör); Meta .btn-ink düğmeleri işaretsiz kalır */
    if(!kap.querySelector('[data-birincil]'))plA.setAttribute('data-birincil','');
    var ey=el('div','eylemler');
    function kaldirB(){return btn('btn-cizgi btn-kucuk','Bağlantıyı kaldır',null,function(b){koparAc(p,b)})}
    if(s==='bagli'||s==='yenile'){if(B.kul){var kim=el('p','bag-kim-sira');kim.appendChild(el('span','bag-kim kullanici',B.kul));k.appendChild(kim)}
      var tt=tarih(B.tarih);if(tt)k.appendChild(el('p','ince',t('Bağlanma tarihi: {t}',{t:tt})))}
    if(s==='bagli'){
      /* seçmeli ek izinler: yalnız sunucunun açık dediği ya da verilmiş olanlar gelir; düğme yalnız bu izni ister, verilmiş olanlar korunur */
      if(B.izin)[['yayin','Otomatik paylaşım izni verildi.','Paylaşım izni ver',p==='tiktok'?'TikTok’ta paylaşım için izin ver: planlanan videolar bu hesaba, her video için seçtiğin ayarlarla paylaşılır.':'İstersen paylaşım izni ver: planlanan taslaklar bu hesaba otomatik paylaşılır.'],
        ['dm','Instagram DM chatbot izni verildi.','DM izni ver','İstersen DM izni ver: chatbot Instagram mesajlarını otomatik yanıtlar.']].forEach(function(x){
        var z=B.izin[x[0]];if(!z)return;
        if(z.verildi){k.appendChild(el('p','ince',t(x[1])));return}
        if(!z.acik)return;
        k.appendChild(el('p','ince',t(x[3])));
        ey.appendChild(btn('btn-ink btn-kucuk',x[2],null,function(b){baglan(p,b,[x[0]])}))});
      var kb=kaldirB();kb.setAttribute('aria-label',t('{p} bağlantısını kaldır',{p:ad}));ey.appendChild(kb)}
    if(s==='yenile'){var u=el('div','bildirim bildirim-uyari');u.appendChild(el('strong',null,t('{p} yetkisinin süresi doldu.',{p:ad})));u.appendChild(el('p',null,t('Yeniden yetkilendirince ölçümler kaldığı yerden sürer. Taslakların etkilenmez.')));k.appendChild(u);
      ey.appendChild(btn('btn-ink btn-kucuk','Yeniden yetkilendir',null,function(b){baglan(p,b)}));var kb2=kaldirB();kb2.setAttribute('aria-label',t('{p} bağlantısını kaldır',{p:ad}));ey.appendChild(kb2)}
    if(s==='yok'||s==='bekliyor'){
      var bb=btn('btn-ink btn-kucuk','Bağla',null,function(b){baglan(p,b)});bb.setAttribute('aria-label',t('{p} hesabını bağla',{p:ad}));
      if(s==='bekliyor'){bb.setAttribute('aria-busy','true');bb.setAttribute('aria-disabled','true')}ey.appendChild(bb)}
    if(s==='izin'||s==='hazir'||s==='kapali'){
      var acik=s==='izin'?'Instagram bağlantısı Meta’nın uygulama incelemesini bekliyor. İnceleme bitince bu düğme açılır.':s==='kapali'?'Yeni bağlantılar şu an kapalı. Açıldığında bu düğme çalışır.':'{p} bağlantısı henüz hazır değil. Hazır olunca bu düğme açılır.';
      var ib=btn('btn-ink btn-kucuk','Yakında');ib.setAttribute('aria-disabled','true');ib.setAttribute('aria-label',t('{p} hesabını bağla',{p:ad})+' — '+t('Yakında'));ib.setAttribute('aria-describedby','izin-'+p);ey.appendChild(ib);
      k.appendChild(ey);k.appendChild(el('p','ince bag-acik',t(acik,{p:ad}),{id:'izin-'+p}));kap.appendChild(k);return}
    if(s==='taken'){var h=el('div','bildirim bildirim-hata');h.appendChild(el('strong',null,t('Bu hesap başka bir Corner hesabına bağlı.')));
      h.appendChild(el('p',null,t('Bu {p} hesabı başka bir Corner sitesindeki (örneğin Brand Corner) ya da başka bir kullanıcıdaki hesaba bağlı. Önce orada bağlantıyı kaldır, sonra burada yeniden dene.',{p:ad})));
      h.appendChild(el('p','kod',t('Kod: taken')));k.appendChild(h);
      var det=el('details','acilir');det.appendChild(el('summary',null,t('Bağlantıyı nasıl kaldırırım?')));var ol=el('ol');
      ['Bağlı olduğu Corner hesabında oturum aç.','Bağlantılar ya da Panel sayfasında bu hesabın bağlantısını kaldır.','Buraya dönüp Yeniden dene düğmesine bas.'].forEach(function(x){ol.appendChild(el('li',null,t(x)))});det.appendChild(ol);
      ey.appendChild(btn('btn-ink btn-kucuk','Yeniden dene',null,function(b){baglan(p,b)}));k.appendChild(ey);k.appendChild(det);kap.appendChild(k);return}
    k.appendChild(ey);kap.appendChild(k);
  });
}
function odakKart(p){var h=$('#bk-'+p);if(h)h.focus()}
function baglan(p,_b,izin){
  var once=bag[p];bag[p]={s:'bekliyor'};bagCiz();var b=$('#bk-'+p).closest('article').querySelector('[aria-busy]');if(b)b.focus();bildir('');mesgulDuyur('Yönlendiriliyor…');
  if(ORNEK){zaman(function(){var iz=null;if(izin&&izin.length&&once&&once.izin){iz={};Object.keys(once.izin).forEach(function(x){iz[x]=izin.indexOf(x)>=0?{acik:true,verildi:true}:once.izin[x]})}
    bag[p]={s:'bagli',kul:p==='linkedin'?t('Örnek Ajans'):'@ornekajans',tarih:new Date().toISOString(),izin:iz};bagCiz();bildir('ÖRNEK: {p} bağlandı.','ok',{p:BAGAD[p]});odakKart(p)},900);return}
  istek('/app/connect','POST',{platform:p,izin:izin||[]}).then(function(j){
    if(j._s===200&&typeof j.url==='string'){var ok=false;try{ok=new URL(j.url).protocol==='https:'}catch(e){}
      if(ok){location.assign(j.url);return}}
    bag[p]=once;mesgulDuyur('');
    if(j.error==='disabled'){bag[p]={s:'kapali'}}
    else if(j.error==='not_configured'||j.error==='no_api'||j.error==='review'){bag[p]=bagDurum(p,{status:j.error})}
    bagCiz();odakKart(p);
    if(j._s===200||j.error==='disabled'||j.error==='not_configured'||j.error==='no_api'||j.error==='review'){bildir('{p} bağlantısı şu an başlatılamadı.','uyari',{p:BAGAD[p]});return}
    genelHata(j);
  });
}
function koparAc(p,tetik){koparP=p;var ad=BAGAD[p];$('#dlg-kopar-b').textContent=t('{p} bağlantısı kaldırılsın mı?',{p:ad});
  $('#dlg-kopar-a').textContent=t('Bağlantı ve kayıtlı yetki burada silinir; {p} tarafındaki izni {p} ayarlarından kaldırırsın. Bu hesaba otomatik paylaşım yapılmaz. Geçmiş’teki taslakların silinmez; istediğin an yeniden bağlarsın.',{p:ad});dlgAc($('#dlg-kopar'),tetik)}
function baglarKur(){
  if(!$('#baglar'))return;
  $('#kopar-evet').addEventListener('click',function(){var b=this,p=koparP;if(!p||bosMu(b))return;
    function bitti(){$('#dlg-kopar').close();bag[p]={s:'yok'};bagCiz();bildir('{p} bağlantısı kaldırıldı.','ok',{p:BAGAD[p]});odakKart(p)}
    if(ORNEK){bitti();return}
    var bitir=mesgul(b,'Kaldırılıyor…');
    istek('/app/disconnect','POST',{platform:p}).then(function(j){bitir();if(j._s===200){bitti();baglarGetir();return}$('#dlg-kopar').close();genelHata(j)});
  });
}
function baglarGetir(){
  return istek('/app/connections').then(function(j){
    if(j._s!==200)return j;
    var satir={};(Array.isArray(j.connections)?j.connections:[]).forEach(function(r){if(r&&BAGAD[r.platform])satir[r.platform]=r});
    /* TikTok: bağlı/hatalıysa (kaldırılabilsin) ya da yayın kapısı açıksa; bağlanabilir listede değilse hiç */
    var tt=satir.tiktok,ttVar=!!(tt&&(tt.status==='connected'||tt.status==='error'||(tt.status==='available'&&tt.izin&&tt.izin.yayin&&tt.izin.yayin.acik)));
    bagP=['linkedin','instagram'].concat(ttVar?['tiktok']:[]);
    bagP.forEach(function(p){bag[p]=bagDurum(p,satir[p],!!j.disabled)});
    if($('#baglar'))bagCiz();return j;
  });
}
/* OAuth dönüşü (?oauth=&result= + #ticket=): korumaliBasla /auth/me'yi beklemeden okur ve adresi temizler (DONUS bellekte) */
var DONUS;
function donusOku(){
  if(DONUS!==undefined)return DONUS;DONUS=null;
  var q;try{q=new URLSearchParams(location.search)}catch(e){return null}
  var p=q.get('oauth'),r=q.get('result');if(!p||!BAGAD[p])return null;
  var m=/(?:^|&)ticket=([A-Za-z0-9_-]{43})(?:&|$)/.exec(location.hash.slice(1));
  adresTemizle();
  return DONUS={p:p,r:r,bilet:m?m[1]:''};
}
/* A14: "Web siteniz (blog)" bölümü cms.js içinde (B3: ayrı sayfa /blog-otomatik); ortak yardımcılar buradan verilir. */
function cmsBasla(){if(typeof window.smcCmsBasla==='function')window.smcCmsBasla({istek:istek,bildir:bildir,genelHata:genelHata,mesgul:mesgul,bosMu:bosMu,dlgAc:dlgAc,ORNEK:ORNEK,dil:dil,cmsBilet:cmsBiletAl()})}
/* site bağlama dönüşü ?cms_bilet=: /blog-otomatik açılışta /auth/me beklenmeden adresten silinir; cms.js api.cmsBilet ile alır */
var CMS_BILET;
function cmsBiletAl(){
  if(CMS_BILET!==undefined)return CMS_BILET;CMS_BILET='';
  var q;try{q=new URLSearchParams(location.search)}catch(e){return ''}
  var b=q.get('cms_bilet');if(!b)return '';CMS_BILET=b;
  q.delete('cms_bilet');var s=q.toString();
  try{history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){}
  return b;
}
function ornekBag(){bagP=['linkedin','instagram','tiktok'];bag={linkedin:{s:'bagli',kul:t('Örnek Ajans'),tarih:'2026-11-12'},instagram:{s:'izin'},tiktok:{s:'bagli',kul:'@ornekajans',tarih:'2026-11-20',izin:{yayin:{acik:true,verildi:false}}}}}
function baglarYukle(){
  if(ORNEK){ornekBag();bagCiz();ekran('ana');cmsBasla();return}
  var don=donusOku();
  var once=Promise.resolve(null);
  if(don&&don.r==='pending'&&don.bilet)once=istek('/app/connect/finish','POST',{ticket:don.bilet});
  once.then(function(f){
    return baglarGetir().then(function(j){
      if(j._s!==200){if(bolumYok(j)){ekran('yakinda');return}if(j._s===401){oturumBitti();return}hataGoster(j.error||String(j._s));return}
      ekran('ana');cmsBasla();
      if(!don)return;
      var ad=BAGAD[don.p];
      if(don.r==='denied'){bildir('{p} bağlantısını onaylamadın. İstediğin zaman yeniden deneyebilirsin.','uyari',{p:ad});return}
      if(!f){bildir('{p} bağlantısı tamamlanamadı. Yeniden bağlanmayı dene.','uyari',{p:ad});return}
      if(f._s===200){bildir('{p} bağlandı.','ok',{p:ad});odakKart(don.p);return}
      if(f.error==='taken'){bag[don.p]={s:'taken'};bagCiz();odakKart(don.p);return}
      if(f.error==='ticket_owner'){bildir('Bu bağlantı başka bir oturumda başlatıldı. Buradan yeniden bağlanmayı dene.','uyari');return}
      if(f.error==='ticket'){bildir('Bağlantının süresi doldu. Yeniden bağlanmayı dene.','uyari');return}
      if(f._s===502){bildir('{p} şu an yanıt vermedi. Biraz sonra yeniden dene.','hata',{p:ad});return}
      genelHata(f);
    });
  });
}

/* ---- geçmiş ---- */
/* ÖRNEK medya: sunucudaki meta.media ile aynı şema (PLAN sözleşmesi); Pexels adresleri gerçek, "y1" fotosu yüklenen görsel yer tutucusunu gösterir */
function pxOrnek(k,id){return {k:k,id:id,src:'https://images.pexels.com/photos/'+id+'/pexels-photo-'+id+'.jpeg',w:1080,h:1350,alt:'',photographer:'Pexels',url:'https://www.pexels.com/photo/'+id+'/'}}
var TASLAK=[
 {id:9,p:'video',tur:'video',tarih:'2026-11-23',ton:'',konu:'Ekibimizle bir gün',metin:'Sabah 9: kahve ve haftalık plan\nÖğlen: müşteri görüşmesi\nÖğleden sonra: tasarım incelemesi\nAkşam: haftanın özeti',
  medya:{template:'sinema',aspect:'9:16',palette:'gece',scenes:[{text:'Ekibimizle bir gün',secs:3,video:'v1'},{text:'Sabah 9: kahve ve haftalık plan',secs:3,foto:'a'},{text:'Öğlen: müşteri görüşmesi',secs:3,foto:'b'},{text:'Öğleden sonra: tasarım incelemesi',secs:3,foto:'c'},{text:'Akşam: haftanın özeti',secs:3,foto:'d'},{text:'Bizi takip et',secs:2},{text:'Teşekkürler',secs:2}],
   photos:[pxOrnek('a',1181244),pxOrnek('b',3182812),pxOrnek('c',7688336),pxOrnek('d',3184418)],
   videos:[{k:'v1',id:3196344,src:'https://videos.pexels.com/video-files/3196344/3196344-uhd_2160_4096_25fps.mp4',poster:'https://images.pexels.com/videos/3196344/free-video-3196344.jpg',w:1080,h:1920,dur:12,user:'Pexels',url:'https://www.pexels.com/video/3196344/'}]}},
 {id:8,p:'blog',tur:'blog',tarih:'2026-11-22',ton:'Öğretici',konu:'KOBİ’ler için LinkedIn rehberi',metin:'KOBİ’ler için LinkedIn rehberi\n\n## Profil önce gelir\n\nŞirket sayfası, kurucunun profili kadar güven vermez. İlk adım kurucu profilini düzenlemek.\n\n## Haftada iki gönderi yeter\n\nDüzen, sıklıktan önemlidir. Aynı gün ve saatte paylaşmak takipçiye ritim kazandırır.',
  medya:{palette:'marka',photos:[pxOrnek('a',6476589),pxOrnek('b',1181406)],blog:{yer:[{k:'a',fotoId:6476589},{k:'b',fotoId:1181406}],tek:false}}},
 {id:7,p:'video',tur:'carousel',tarih:'2026-11-22',ton:'',konu:'Müşteri kaybını azaltmanın 5 yolu',metin:'1. İlk 14 gün\n2. Kurulum görüşmesi\n3. Haftalık kullanım listesi\n4. Tek soruluk iptal anketi\n5. Eksik özelliği önceliklendir',
  medya:{template:'liste',aspect:'4:5',palette:'lavanta',brand:{name:'Örnek Ajans',handle:'@ornekajans'},scenes:[{text:'Müşteri kaybını azaltmanın 5 yolu'},{text:'İlk 14 gün',foto:'a'},{text:'Kurulum görüşmesi',foto:'b'},{text:'Haftalık kullanım listesi',foto:'y1'},{text:'Tek soruluk iptal anketi',foto:'c'},{text:'Eksik özelliği önceliklendir'}],photos:[pxOrnek('a',3184465),pxOrnek('b',3183150),pxOrnek('c',3184291)]}},
 {id:6,p:'linkedin',tarih:'2026-11-21',ton:'Samimi',konu:'İlk 100 müşteriye ulaştık',metin:'Bugün 100. müşterimizi karşıladık.\n\nİki yıl önce üç kişilik bir ekiptik ve ilk satışı yapmak dört ay sürdü. Bu sürede öğrendiğimiz en önemli şey şuydu: müşteri ürünü değil, sorununun çözüldüğünü hissetmeyi satın alıyor.\n\nİlk on müşterimizin yedisi bugün hâlâ bizimle. Rakamdan çok bu oran içimi rahatlatıyor.\n\nYolu birlikte yürüdüğümüz herkese teşekkürler.'},
 {id:5,p:'instagram',tarih:'2026-11-20',ton:'Esprili',konu:'Yeni ofisimize taşındık',metin:'Kutular açıldı, kahve makinesi kuruldu, Wi-Fi şifresini hâlâ kimse bilmiyor.\n\nYeni ofisimizden ilk merhaba! Kadıköy’deyiz; uğrarsanız çay bizden.\n\n#yeniofis #ekip #kadıköy'},
 {id:4,p:'linkedin',tarih:'2026-11-18',ton:'Öğretici',konu:'Müşteri kaybını nasıl yarıya indirdik',metin:'Altı ayda müşteri kaybını %8’den %4’e indirdik. Üç adımda:\n\n1. İlk 14 günü yeniden tasarladık. Kurulum görüşmesini isteğe bağlı değil, varsayılan yaptık.\n2. Kullanmayan hesapları haftalık listeyle izledik ve sorun büyümeden aradık.\n3. İptal nedenini tek soruyla sorduk; cevapların yarısı aynı eksik özelliği gösterdi.\n\nEn büyük ders: kayıp iptal gününde değil, ilk hafta başlıyor.'},
 {id:3,p:'instagram',tarih:'2026-11-15',ton:'Samimi',konu:'Ekipten biri: tasarımcımız Ece',metin:'Ekipten biri serisinde bu hafta Ece var.\n\nSabahları ilk iş eskiz defterini açıyor, öğleden sonra müşteriyle masaya oturuyor. En sevdiği iş: karmaşık bir fikri tek görselle anlatmak.\n\nEce’ye sormak istediğin bir şey var mı? Yorumlara yaz.'},
 {id:2,p:'linkedin',tarih:'2026-11-10',ton:'Net ve kısa',konu:'Uzaktan çalışmada toplantıları azalttık',metin:'Haftalık toplantı saatimizi 9’dan 4’e indirdik.\n\nTek kural koyduk: gündem yoksa toplantı yok. Kararlar yazılı, durum güncellemeleri belge üzerinden.\n\nKazandığımız beş saat ürüne gitti.'},
 {id:1,p:'linkedin',tarih:'2026-11-04',ton:'Veri odaklı',konu:'KOBİ’lerde dijital pazarlama: görüşme notları',metin:'Görüştüğümüz 40 KOBİ’den 31’i sosyal medyayı satış kanalı olarak görüyor, ama yalnız 9’u düzenli ölçüm yapıyor.\n\nEn sık duyduğumuz engel zaman. İkinci sırada ne paylaşacağını bilmemek geliyor.\n\nGörüşme notlarının tamamını önümüzdeki hafta paylaşacağız.'}
];
var liste=[],q='',plat='hepsi',dahaVar=false,bekleyen=null,araZ=null;
/* D (madde 2): küçük resim şeridi ve "Stüdyo'da aç". medya önce sunucudaki meta.media'dan, yoksa bu cihazdaki
   studyo-medya-<id> yedeğinden gelir (W canlı değilken uç 404 döner, kabuk yerel yazar). Yalnız Pexels adresleri resim olur;
   anahtarı çözülemeyen foto/video kullanıcının yüklediği dosyadır (blob saklanmaz) ve yer tutucuyla gösterilir. */
var KIMLIK=/^[1-9]\d{0,14}$/,HEX6=/^#[0-9a-fA-F]{6}$/,PALET=['marka','lavanta','gece','krem','neon','mercan'],ORAN={'1:1':'kare','4:5':'dikey','9:16':'uzun','16:9':'yatay'};
var STUDYO={gorsel:['/gorsel','/en/visual'],video:['/video','/en/video'],blog:['/blog','/en/blog'],ig:['/instagram-aciklama-uretici','/en/instagram-caption-generator'],reels:['/reels-kanca-uretici','/en/reels-hook-generator']},SERIT_EN=6;
function studyoHref(x){
  var k=x.p==='blog'?'blog':x.p==='video'?(x.tur==='carousel'?'gorsel':'video'):x.p==='instagram'?(x.tur==='reels'?'reels':!x.tur||x.tur==='caption'?'ig':''):'';
  if(!k||!KIMLIK.test(String(x.id)))return '';
  return STUDYO[k][dil==='en'?1:0]+'?taslak='+x.id+(ORNEK&&MOCKHOST?'#ornek':'');
}
function medyaYerel(id){if(!KIMLIK.test(String(id)))return null;try{var s=depo('l'),v=s&&s.getItem('studyo-medya-'+id);if(!v||v.length>40000)return null;return JSON.parse(v)}catch(e){return null}}
function pxKucuk(s){if(typeof s!=='string'||s.length>2000)return '';try{var u=new URL(s);if(u.protocol!=='https:'||u.host!=='images.pexels.com'||u.username||u.password)return '';return u.origin+u.pathname+'?auto=compress&cs=tinysrgb&w=240'}catch(e){return ''}}
function pxVideo(s){if(typeof s!=='string'||s.length>2000)return false;try{var u=new URL(s);return u.protocol==='https:'&&u.host==='videos.pexels.com'}catch(e){return false}}
function duz(o){return !!o&&typeof o==='object'&&!Array.isArray(o)}
function medyaDuz(m){
  if(!duz(m))return null;
  var fo=Object.create(null),vi=Object.create(null),kar=[],sc=Array.isArray(m.scenes)?m.scenes.slice(0,40):[];
  (Array.isArray(m.photos)?m.photos.slice(0,40):[]).forEach(function(p){if(duz(p)&&p.k!=null){var s=pxKucuk(p.src);if(s)fo[String(p.k)]=s}});
  (Array.isArray(m.videos)?m.videos.slice(0,40):[]).forEach(function(v){if(duz(v)&&v.k!=null&&pxVideo(v.src))vi[String(v.k)]={src:pxKucuk(v.poster)}});
  sc.forEach(function(c){if(!duz(c))return;
    if(c.video!=null&&c.video!==''){var v=vi[String(c.video)];kar.push(v?{t:'v',src:v.src}:{t:'y'});return}
    if(c.foto!=null&&c.foto!==''){var f=fo[String(c.foto)];kar.push(f?{t:'f',src:f}:{t:'y'});return}
    kar.push({t:'k',metin:typeof c.text==='string'?c.text.trim().slice(0,120):''})});
  if(!sc.length){Object.keys(vi).forEach(function(k){kar.push({t:'v',src:vi[k].src})});Object.keys(fo).forEach(function(k){kar.push({t:'f',src:fo[k]})})}
  if(!kar.length)return null;
  var pa=typeof m.palette==='string'?m.palette:duz(m.palette)?m.palette.id:'',vu=typeof m.vurgu==='string'?m.vurgu:duz(m.palette)?m.palette.accent:'';
  return {pal:PALET.indexOf(pa)>=0?pa:'marka',vurgu:HEX6.test(vu||'')?vu:'',oran:ORAN[m.aspect]||'',kar:kar};
}
function yerTutucu(cls,yazi){var s=el('span','gc-kare gc-yer '+cls);s.appendChild(el('span','gc-yazi',yazi));return s}
function seritCiz(md){
  var n=md.kar.length,g=n>SERIT_EN?SERIT_EN-1:n,sr=el('div','gc-serit gc-pal-'+md.pal+(md.oran?' gc-o-'+md.oran:''),null,{role:'img','aria-label':n===1?t('1 görsel'):t('{n} görsel',{n:n})});
  if(md.vurgu)sr.style.setProperty('--gc-vurgu',md.vurgu);
  md.kar.slice(0,g).forEach(function(k){
    if(k.t==='y'){sr.appendChild(yerTutucu('gc-yuklenen',t('Yüklenen görsel')));return}
    if(k.t==='k'){sr.appendChild(yerTutucu('gc-metin',k.metin));return}
    if(!k.src){sr.appendChild(yerTutucu('gc-video',k.t==='v'?'Video':t('Görsel')));return}
    var s=el('span','gc-kare'+(k.t==='v'?' gc-video':'')),i=el('img',null,null,{src:k.src,alt:'',loading:'lazy',decoding:'async',referrerpolicy:'no-referrer',width:'120',height:'150'});
    i.addEventListener('error',function(){if(s.parentNode)s.parentNode.replaceChild(yerTutucu(k.t==='v'?'gc-video':'gc-yuklenen',k.t==='v'?'Video':t('Görsel')),s)});
    s.appendChild(i);if(k.t==='v')s.appendChild(el('span','gc-oynat'));sr.appendChild(s);
  });
  if(n>g)sr.appendChild(el('span','gc-kare gc-fazla','+'+(n-g)));
  return sr;
}
function taslakCevir(x){var m=x.meta&&typeof x.meta==='object'?x.meta:{},id=String(x.id);return {id:id,p:x.platform,tur:typeof m.kind==='string'?m.kind:'',tarih:x.created_at,ton:m.tone||'',konu:String(x.topic||''),metin:String(x.body||''),medya:medyaDuz(m.media)||medyaDuz(medyaYerel(id))}}
/* Görsel/Karusel süzgeci: karusel video satırıdır (meta.kind=carousel); süzme istemcide de yapılır, W'nin kind süzgeci gelmeden önce de doğru çalışsın */
function platUyar(x){return plat==='hepsi'||(plat==='gorsel'?x.p==='video'&&x.tur==='carousel':plat==='video'?x.p==='video'&&x.tur!=='carousel':x.p===plat)}
function suzulmus(){if(!ORNEK)return liste.filter(platUyar);var qq=q.toLocaleLowerCase(LOC());return liste.filter(function(x){return platUyar(x)&&(!qq||(x.konu+'\n'+x.metin).toLocaleLowerCase(LOC()).indexOf(qq)>=0)})}
function gecmisCiz(){
  var f=suzulmus(),suz=!!q||plat!=='hepsi',bos=!suz&&(ORNEK?liste.length===0:f.length===0),kap=$('#kayitlar');kap.textContent='';
  $('#f-suzgec').hidden=bos;$('#gecmis-bos').hidden=!bos;$('.saklama').hidden=bos;
  var say=$('#sonuc-say');
  say.textContent=bos?'':(ORNEK&&f.length!==liste.length)?t('{n} / {m} taslak gösteriliyor',{n:f.length,m:liste.length}):(f.length===1?t('1 taslak'):t('{n} taslak',{n:f.length}));
  $('#bulunamadi').hidden=bos||f.length>0;
  f.forEach(function(x){
    var tid=String(x.id).replace(/[^A-Za-z0-9_-]/g,''),a=el('article','sheet kayit',null,{'aria-labelledby':'kt-'+tid}),u=el('p','kayit-ust');
    u.appendChild(el('span','rozet rozet-notr',padAd(x)));var tt=tarih(x.tarih);if(tt)u.appendChild(el('span',null,tt));
    var kg=ORNEK?'':kalanGun(x.tarih);if(kg)u.appendChild(el('span',null,kg));
    if(x.ton)u.appendChild(el('span',null,t('Ton: {t}',{t:tonAd(x.ton)})));u.appendChild(el('span',null,t('{n} karakter',{n:sayi(x.metin.length)})));a.appendChild(u);
    var konu=x.konu||t('Başlıksız taslak');
    a.appendChild(el('h2','kayit-ad',konu,{id:'kt-'+tid,tabindex:'-1'}));
    var m=el('p','metin kisa',x.metin,{id:'km-'+tid});a.appendChild(m);
    if(ORNEK){a.querySelector('.kayit-ad').setAttribute('lang','tr');m.setAttribute('lang','tr')}
    var tb=btn('btn-metin kayit-ac','Tamamını göster');tb.setAttribute('aria-expanded','false');tb.setAttribute('aria-controls','km-'+tid);tb.id='ka-'+tid;
    /* Faz 6: açıkken ckOdak.aciklik'e kaydolur (Esc kapatır, odak tetikte kalır) */
    var tbSet=function(ac){tb.setAttribute('aria-expanded',ac?'true':'false');m.classList.toggle('kisa',!ac);tb.textContent=t(ac?'Kısalt':'Tamamını göster')};
    tb.addEventListener('click',function(){var ac=tb.getAttribute('aria-expanded')!=='true';tbSet(ac);var O=window.ckOdak;if(ac&&O&&O.aciklik)O.aciklik(tb,m,{kapat:function(){if(tb.getAttribute('aria-expanded')==='true')tbSet(false)}})});a.appendChild(tb);
    if(x.medya)a.appendChild(seritCiz(x.medya));
    var ey=el('div','eylemler'),durumP=el('p','kart-durum ince',null,{role:'status'});
    var kb=btn('btn-ink btn-kucuk','Kopyala',null,function(){kopyala(x,durumP)});kb.setAttribute('aria-label',t('Kopyala: {k}',{k:konu}));ey.appendChild(kb);
    // Stüdyo'da aç: karusel /gorsel, video /video, blog /blog; kabuk ?taslak=<id> ile GET /app/drafts/:id okuyup geri yükler (B)
    var sh=studyoHref(x);if(sh){var sa=el('a','btn btn-cizgi btn-kucuk',t('Stüdyo’da aç'),{href:sh,'aria-label':t('Stüdyo’da aç: {k}',{k:konu})});
      /* Faz 8: sayfada başka birincil ipucu yoksa ilk Stüdyo’da aç birincil olur; Kopyala (.btn-ink) yalnız görünüşte hayalet */
      if(!d.querySelector('main#icerik [data-birincil]'))sa.setAttribute('data-birincil','');ey.appendChild(sa)}
    // Planla: yalnız LinkedIn/Instagram taslağı; kuyruk sayfası ?taslak=<id> (EN ?draft=<id>) ile taslağı forma doldurur
    if(PAD[x.p]&&/^[1-9]\d{0,14}$/.test(String(x.id))){ey.appendChild(el('a','btn btn-cizgi btn-kucuk',t('Planla'),{href:yol('kuyruk')+(dil==='en'?'?draft=':'?taslak=')+x.id+(ORNEK&&MOCKHOST?'#ornek':''),'aria-label':t('Planla: {k}',{k:konu})}))}
    ey.appendChild(durumP);
    var sb=btn('btn-cizgi btn-kucuk','Sil',null,function(b){silAc(x,b)});sb.setAttribute('aria-label',t('Sil: {k}',{k:konu}));sb.setAttribute('data-sil',String(x.id));ey.appendChild(sb);
    a.appendChild(ey);kap.appendChild(a);
  });
  $('#daha').hidden=bos||(ORNEK?f.length===0:liste.length===0)||(!ORNEK&&!dahaVar);
  kisaOlc();
}
function kisaOlc(){$$('#kayitlar .kayit').forEach(function(a){
  var m=$('.metin',a),tb=$('.kayit-ac',a);if(!m.getClientRects().length||tb.getAttribute('aria-expanded')==='true')return;
  m.classList.add('kisa');var tas=m.scrollHeight>m.clientHeight*1.3;m.classList.toggle('kisa',tas);tb.hidden=!tas})}
function kopyala(x,p){
  $$('#kayitlar .kart-durum').forEach(function(e){if(e!==p)e.textContent=''});
  var ok=function(){p.textContent=t('Kopyalandı.')},no=function(){p.textContent=t('Kopyalanamadı. Metni seçip elle kopyala.')};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(x.metin).then(ok,no);else no()}catch(e){no()}
}
/* Faz 4: taslak silme = iyimser kaldırma + ZAMANLAYICISIZ "Geri al" (WCAG 2.2.1; onay diyaloğu yok).
   Sunucuya silme isteği yalnız şu anlarda gider: bildirim kapatılınca, yeni bir silmede, liste yenilenince (süzgeç/arama/daha fazla), sayfadan çıkarken (pagehide, keepalive). */
function geriAlKur(odakla){
  var ps=$$('#not p'),n=ps[ps.length-1];if(!n)return;
  var g=el('button','btn btn-cizgi btn-kucuk',t('Geri al'),{type:'button'}),k=el('button','btn btn-metin btn-kucuk',t('Kapat'),{type:'button','aria-label':t('Bildirimi kapat ve silmeyi onayla')});
  g.addEventListener('click',function(){var p=bekleyen;if(!p)return;bekleyen=null;liste.splice(Math.min(p.i,liste.length),0,p.x);gecmisCiz();bildir('Taslak geri alındı.','ok');
    odakVer([$(silSec(p.x.id)),'#h-gecmis'])});
  k.addEventListener('click',function(){silGonder(false);bildir('');odakVer(['#h-gecmis'])});
  n.appendChild(d.createTextNode(' '));n.appendChild(g);n.appendChild(k);if(odakla)g.focus();
}
/* Faz 6: silinince odak sonraki taslağın Sil düğmesine, yoksa öncekine, yoksa #h-gecmis'e (body'ye asla).
   "Geri al" bildirimde kalır ve canlı bölge duyurur. */
function silSec(id){return '#kayitlar [data-sil="'+CSS.escape(String(id))+'"]'}
function silAc(x){
  silGonder(false);
  var i=liste.indexOf(x);if(i<0)return;var f0=suzulmus(),j=f0.indexOf(x);liste.splice(i,1);bekleyen={x:x,i:i};gecmisCiz();
  bildir('Taslak silindi.','ok');geriAlKur(false);
  var f=suzulmus(),h=j>=0?(f[j]||f[j-1]):null;odakVer([h&&$(silSec(h.id)),'#h-gecmis']);
}
function silGonder(kalici){
  var p=bekleyen;if(!p)return;bekleyen=null;if(ORNEK)return;
  var u='/app/drafts/'+encodeURIComponent(p.x.id)+'/delete';
  if(kalici){var tok=tokenAl(),h={'Accept':'application/json','Content-Type':'application/json'};if(tok)h.Authorization='Bearer '+tok;
    try{fetch(API+u,{method:'POST',headers:h,body:'{}',credentials:'omit',mode:'cors',keepalive:true}).catch(function(){})}catch(e){}return}
  istek(u,'POST',{}).then(function(j){
    if(j._s===200||j._s===404)return;
    liste.splice(Math.min(p.i,liste.length),0,p.x);koru($('#kayitlar'),gecmisCiz);
    /* geç gelen hata, sonraki silmenin "Geri al"ını silmesin: o silme hâlâ bekliyorsa Geri al/Kapat ikinci satırda yeniden kurulur,
       odak bildirimin içindeydiyse yeni Geri al'a döner (BODY'ye düşmez) */
    var nt=$('#not'),odak=!!(nt&&d.activeElement&&nt.contains(d.activeElement));
    if(j._s===0||j._s===401||j._s===403)genelHata(j);
    else kodluBildir('Taslak silinemedi, listeye geri eklendi.',kodTemiz(j));
    nt=$('#not');if(bekleyen&&nt){nt.appendChild(el('p',null,t('Taslak silindi.')));geriAlKur(odak)}
  });
}
function taslakGetir(ekle){
  var s=new URLSearchParams();if(q)s.set('q',q);
  /* gorsel = video satırı + kind=carousel; video seçilince kind=video. W'den önce sunucu kind'ı yok sayar, platUyar istemcide süzer */
  if(plat!=='hepsi'){s.set('platform',plat==='gorsel'?'video':plat);if(plat==='gorsel'||plat==='video')s.set('kind',plat==='gorsel'?'carousel':'video')}
  if(ekle&&liste.length)s.set('before',liste[liste.length-1].id);
  var qs=s.toString();
  return istek('/app/drafts'+(qs?'?'+qs:'')).then(function(j){
    if(j._s!==200)return j;
    var gelen=(Array.isArray(j.drafts)?j.drafts:[]).filter(function(x){return x&&x.id!=null}).map(taslakCevir);
    liste=ekle?liste.concat(gelen):gelen;dahaVar=!!j.next||gelen.length>=50;return j;
  });
}
function gecmisKur(){
  if(!$('#kayitlar'))return;
  window.addEventListener('resize',kisaOlc);
  if(d.fonts&&d.fonts.ready)d.fonts.ready.then(kisaOlc);
  window.addEventListener('pagehide',function(){silGonder(true)});
  function yenile(){
    silGonder(false);
    if(ORNEK){gecmisCiz();return}
    clearTimeout(araZ);araZ=zaman(function(){taslakGetir(false).then(function(j){if(j._s===200)gecmisCiz();else genelHata(j)})},ORNEK?0:300);
  }
  $('#ara').addEventListener('input',function(){q=this.value.trim().slice(0,100);yenile()});
  $('#f-suzgec').addEventListener('submit',function(e){e.preventDefault()});
  $$('input[name=plat]').forEach(function(r){r.addEventListener('change',function(){plat=r.value;yenile()})});
  $('#temizle').addEventListener('click',function(){q='';plat='hepsi';$('#ara').value='';$('#p-hepsi').checked=true;yenile();$('#ara').focus()});
  $('#daha-btn').addEventListener('click',function(){var b=this;if(bosMu(b))return;silGonder(false);var bitir=mesgul(b,'Yükleniyor…');
    function son(tr){b.hidden=true;var n=$('#daha-not');n.textContent=t(tr);n.focus()}
    if(ORNEK){zaman(function(){bitir();son('ÖRNEK: Başka taslak yok.')},500);return}
    taslakGetir(true).then(function(j){bitir();if(j._s!==200){genelHata(j);return}gecmisCiz();if(!dahaVar)son('Başka taslak yok.')});
  });
}
function ornekListe(){return TASLAK.map(function(x){return {id:String(x.id),p:x.p,tur:x.tur||'',tarih:x.tarih,ton:x.ton,konu:x.konu,metin:x.metin,medya:medyaDuz(x.medya)||medyaDuz(medyaYerel(x.id))}})}
function gecmisYukle(){
  if(ORNEK){liste=ornekListe();ekran('ana');gecmisCiz();return}
  taslakGetir(false).then(function(j){
    if(j._s===200){ekran('ana');gecmisCiz();return}
    if(bolumYok(j)){ekran('yakinda');return}
    if(j._s===401){oturumBitti();return}
    hataGoster(j.error||String(j._s));
  });
}

/* ---- ayarlar: hesabı sil ---- */
function ayarKur(){
  var f=$('#f-hesap');if(!f)return;perf($('#hesap-sil-ac'));perf($('[type=submit]',f));
  $('#hesap-sil-ac').addEventListener('click',function(){dlgAc($('#dlg-hesap'),this)});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f),s=$('#hs-sifre');if(bosMu(b))return;
    hataYaz(s,s.value?'':'Şifreni yaz.');if(!s.value){s.focus();return}
    var bitir=mesgul(b,'Siliniyor…');
    if(ORNEK){zaman(function(){bitir();yerelTemizle();notBirak('ÖRNEK: Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.','ok');gitYol(yol('giris'))},700);return}
    istek('/app/account/delete','POST',{password:s.value}).then(function(j){
      bitir();
      if(j._s===200){tokenSil();yerelTemizle();notBirak('Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.','ok');location.assign(yol('giris'));return}
      if(j._s===401&&j.error==='invalid'){hataYaz(s,'Şifre hatalı.');s.focus();return}
      $('#dlg-hesap').close();genelHata(j);
    });
  });
}

/* ---- ayarlar: e-posta doğrulama durumu ve adres değişikliği (yalnız smc /auth/me email_verified + pending_email) ----
   email_verified yoksa (eski sunucu, doğrulama alanı yok) rozet ve kutu çıkmaz. Yeni adres doğrulanana dek users.email değişmez. */
function dogrulaDurum(){var k=$('#a-dogrula');if(k)koru(k,dogrulaCiz,['#eposta-degis-ac','#h-ayarlar']);else dogrulaCiz()}
function dogrulaCiz(){
  var u=KULLANICI||{},k=$('#a-dogrula'),e=$('#a-eposta');
  $$('.smc-dogru').forEach(function(x){x.remove()});
  if(e&&typeof u.email_verified==='boolean'){e.appendChild(d.createTextNode(' '));e.appendChild(el('span','smc-dogru rozet'+(u.email_verified?' rozet-ok':' rozet-uyari'),t(u.email_verified?'Doğrulandı':'Doğrulanmadı')))}
  if(!k)return;
  k.textContent='';
  var bekleyen=typeof u.pending_email==='string'&&u.pending_email;
  if(u.email_verified!==false&&!bekleyen){k.hidden=true;return}
  k.appendChild(el('p',null,bekleyen?t('Yeni adresin {e} doğrulama bekliyor. Bağlantıya tıklayınca adresin değişir; o zamana kadar bu adresle giriş yaparsın.',{e:bekleyen}):t('E-posta adresin henüz doğrulanmadı. İçerik üretmek için e-postandaki bağlantıya tıkla; bağlantı 24 saat geçerli.')));
  var s=el('div','alt-sira'),b=el('button','btn btn-cizgi',t('Doğrulama e-postasını yeniden gönder'),{type:'button',id:'dogrula-gonder'});
  b.addEventListener('click',function(){dogrulaGonder(b)});s.appendChild(b);k.appendChild(s);k.hidden=false;
}
function dogrulaGonder(b){
  if(bosMu(b))return;var bitir=mesgul(b,'Gönderiliyor…');
  if(ORNEK){zaman(function(){bitir();bildir('ÖRNEK: Doğrulama e-postası gönderildi.','ok')},600);return}
  istek('/auth/verify/resend','POST',{lang:dil}).then(function(j){
    bitir();
    if(j._s===200&&j.already){KULLANICI.email_verified=true;dogrulaDurum();bildir('E-posta adresin zaten doğrulanmış.','ok');return}
    if(j._s===200){if(j.pending_email)bildir('Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.','ok',{e:j.pending_email});else bildir('Doğrulama bağlantısını e-postana gönderdik. Bağlantı 24 saat geçerli.','ok');return}
    if(j._s===429){bildir('Çok fazla doğrulama e-postası istendi. Biraz sonra yeniden dene.','hata');return}
    if(j._s===503&&j.error==='mail'){bildir('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','hata');return}
    genelHata(j);
  });
}
function epostaKur(){
  var f=$('#f-eposta'),ac=$('#eposta-degis-ac');if(!f||!ac)return;
  ac.addEventListener('click',function(){var y=$('#e-yeni'),s=$('#e-sifre');y.value='';s.value='';hataYaz(y,'');hataYaz(s,'');dlgAc($('#dlg-eposta'),ac);y.focus()});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f),y=$('#e-yeni'),s=$('#e-sifre');if(bosMu(b))return;
    var yeni=y.value.trim().toLocaleLowerCase('en-US'),simdi=String((KULLANICI&&KULLANICI.email)||'').toLocaleLowerCase('en-US');
    if(epostaBak(y)&&yeni===simdi)hataYaz(y,'Yeni adres şu anki adresinle aynı.');
    hataYaz(s,s.value?'':'Şifreni yaz.');
    if(!ilkHata(f))return;
    var bitir=mesgul(b,'Gönderiliyor…');
    if(ORNEK){zaman(function(){bitir();$('#dlg-eposta').close();KULLANICI.pending_email=yeni;dogrulaDurum();bildir('ÖRNEK: Doğrulama e-postası gönderildi.','ok')},600);return}
    /* profile: updateProfile gövdedeki profili yazar; mevcut profil aynen gönderilir ki silinmesin */
    istek('/app/profile','POST',{email:yeni,password:s.value,lang:dil,profile:(KULLANICI&&KULLANICI.profile)||{}}).then(function(j){
      bitir();
      if(j._s===200&&j.user){
        ['email_verified','pending_email'].forEach(function(k){if(j.user[k]===undefined)delete KULLANICI[k];else KULLANICI[k]=j.user[k]});
        $('#dlg-eposta').close();dogrulaDurum();
        if(j.user.pending_email)bildir('Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.','ok',{e:j.user.pending_email});
        return;
      }
      if(j._s===400&&j.error==='email'){hataYaz(y,'Geçerli bir e-posta yaz, örneğin ad@sirket.com.');y.focus();return}
      if(j._s===400&&j.error==='missing'){hataYaz(s,'Şifreni yaz.');s.focus();return}
      if(j._s===401&&j.error==='invalid'){hataYaz(s,'Şifre hatalı.');s.focus();return}
      if(j._s===409&&j.error==='email_taken'){hataYaz(y,'Bu e-posta başka bir hesapta kayıtlı.');y.focus();return}
      $('#dlg-eposta').close();
      if(j._s===429){bildir('Çok fazla deneme. Biraz bekleyip yeniden dene.','hata');return}
      if(j._s===503&&j.error==='mail'){bildir('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','hata');return}
      genelHata(j);
    });
  });
}

/* ---- başlangıç ---- */
/* Yeniden dene: TEKRAR doluysa (adresten belleğe alınmış bilet/jeton olan akışlar) sayfa yenilenmeden yinelenir, yoksa yenilenir */
var TEKRAR=null;
function hataTekrarKur(){var b=$('#hata-tekrar');if(b)b.setAttribute('data-odak-yenile','');if(b)b.addEventListener('click',function(){if(bosMu(b))return;var bitir=mesgul(b,'Deneniyor…');if(TEKRAR){var f=TEKRAR;TEKRAR=null;f(bitir);return}location.reload()})}
/* ---- Genel bakış (08.12): yalnız var olan uçlar — /app/drafts (son 5), /app/connections. Hak bilgisi üst çubuktaki hak hapında (hak-cip.js) ---- */
function kartBitir(k){k.textContent='';k.removeAttribute('aria-busy');return k}
function genelYukle(){
  if(ORNEK){liste=ornekListe();ornekBag();ekran('ana');genelCiz(true);return}
  Promise.all([taslakGetir(false),baglarGetir()]).then(function(r){var j=r[0],b=r[1];
    if(j._s!==200){if(bolumYok(j)){ekran('yakinda');return}if(j._s===401){oturumBitti();return}hataGoster(j.error||String(j._s));return}
    if(b._s===401){oturumBitti();return}
    ekran('ana');genelCiz(b._s===200);
  });
}
function genelCiz(bagOk){
  var k=kartBitir($('#gb-taslak')),son=liste.slice(0,5);
  if(!son.length){var bs=el('div','bos gb-bos');bs.appendChild(el('p',null,t('Henüz taslak yok.')));bs.appendChild(el('a','btn btn-ana',t('İlk içeriğini oluştur'),{href:dil==='en'?'/en/':'/'}));k.appendChild(bs)}
  else{var ul=el('ul','gb-liste');son.forEach(function(x){var li=el('li','gb-satir'),a=el('a','gb-konu',x.konu||t('Başlıksız taslak'),{href:studyoHref(x)||yol('gecmis')});
    if(ORNEK&&x.konu)a.setAttribute('lang','tr');
    li.appendChild(a);var alt=el('span','gb-alt');alt.appendChild(el('span','rozet rozet-notr',padAd(x)));var tt=tarih(x.tarih);if(tt)alt.appendChild(el('span','ince',tt));li.appendChild(alt);ul.appendChild(li)});k.appendChild(ul)}
  /* Faz 8: birincil hedef kartı (.mod--ana) taslak kartı; taslak varsa Tümünü gör birincil ipucu alır, yoksa İlk içeriğini oluştur (.btn-ana) */
  var gk=k.closest('.gb-kart');if(gk)gk.classList.add('mod--ana');
  var tg=gk&&gk.querySelector('.ck-kart__bas a.bag');if(tg){if(son.length)tg.setAttribute('data-birincil','');else tg.removeAttribute('data-birincil')}
  var bk=kartBitir($('#gb-bag'));
  if(!bagOk){bk.appendChild(el('p','ince',t('Bağlantı durumu alınamadı.')))}
  else{var bu=el('ul','gb-liste');bagP.forEach(function(p){var b=bag[p]||{s:'hazir'},r=ROZET[b.s]||ROZET.hazir,li=el('li','gb-satir gb-bag');
    var sol=el('span','gb-bag-ad');sol.appendChild(ikonYap(PIKON[p]));sol.appendChild(el('span',null,BAGAD[p]));li.appendChild(sol);
    var sag=el('span','gb-alt');sag.appendChild(el('span',r[0],t(r[1])));
    if(b.s==='yok'||b.s==='yenile')sag.appendChild(el('a','bag',t('Bağla'),{href:yol('baglantilar')+(ORNEK&&MOCKHOST?'#ornek':''),'aria-label':t('{p} bağla',{p:BAGAD[p]})}));
    li.appendChild(sag);bu.appendChild(li)});bk.appendChild(bu)}
}
/* Ayarlar > Plan ve kullanım (#ay-kota, T9): hak hapının /gen/quota yanıtı (hak-cip.js; tek kaynak, ikinci istek yok).
   Yanıt hazırsa smcHak.son okunur, değilse smcHakCb kuyruğuna eklenir. */
function kotaAl(cb){var h=window.smcHak;if(h&&h.hazir)cb(h.son);else (window.smcHakCb=window.smcHakCb||[]).push(cb)}
function kotaCiz(r,k){
  var on='ay-kota-';kartBitir(k);
  if(!r){k.appendChild(el('p','ince',t('Hak bilgisi şu an alınamadı.')));return}
  if(r.trial_ended===true){k.appendChild(el('p',null,t('Deneme bitti')));return}
  var m=r.month||{},ul=el('ul','gb-liste');
  [['linkedin_blog','LinkedIn+Blog'],['video_gorsel','Video+Görsel']].forEach(function(c,i){var ay=m[c[0]];if(!ay||ay.limit==null)return;
    var li=el('li','gb-kota'),id=on+i,ust=el('span','gb-alt');ust.appendChild(el('span','gb-kota-ad',t(c[1]),{id:id}));
    if(+ay.limit===0){ust.appendChild(el('span','ince',t('Planınıza dahil değil')));li.appendChild(ust);ul.appendChild(li);return}
    var lim=ay.limit|0,kalan=Math.max(0,lim-(ay.used|0));
    ust.appendChild(el('span','ck-ilerleme-metin',t('{k}/{l} kaldı',{k:kalan,l:lim})));li.appendChild(ust);
    var pr=el('progress','ck-ilerleme',null,{max:String(lim),'aria-labelledby':id});pr.value=kalan;li.appendChild(pr);ul.appendChild(li)});
  /* seslendirme hakkı ({limit, used, ek, kalan}; yalnız /gen/tts olan sitede gelir): aylık kalan + varsa ek bakiye */
  var sh=r.seslendirme;
  if(sh&&typeof sh==='object'&&sh.limit!=null){var li2=el('li','gb-kota'),id2=on+'ses',u2=el('span','gb-alt'),lm=sh.limit|0,ek=Math.max(0,sh.ek|0);
    u2.appendChild(el('span','gb-kota-ad',t('Seslendirme hakkı'),{id:id2}));
    if(lm<=0&&!ek){u2.appendChild(el('span','ince',t('Planınıza dahil değil')));li2.appendChild(u2)}
    else{var kl=Math.max(0,lm-(sh.used|0));u2.appendChild(el('span','ck-ilerleme-metin',t('{k}/{l} kaldı',{k:kl,l:lm})));if(ek)u2.appendChild(el('span','ince',t('+{e} ek hak',{e:ek})));li2.appendChild(u2);
      if(lm>0){var pr2=el('progress','ck-ilerleme',null,{max:String(lm),'aria-labelledby':id2});pr2.value=kl;li2.appendChild(pr2)}}
    ul.appendChild(li2)}
  if(!ul.firstChild){k.appendChild(el('p','ince',t('Hak bilgisi şu an alınamadı.')));return}
  k.appendChild(el('p','ince',t(r.plan==='demo'?'Deneme hakkı':'Bu ay')));k.appendChild(ul);
}
/* T9: Ayarlar sekmeleri (kit sekmeBagla tıklama/ok tuşlarını kurar). Açılış sekmesi ?sekme= ya da #sil'den; seçim adrese
   ?sekme= olarak yazılır (geri tuşu yığılmaz). Plan ve kullanım hak hapının /gen/quota yanıtını kullanır (ikinci istek yok). */
var AY_SEKME={profil:'profil',plan:'plan',gorunum:'gorunum',veriler:'veri'};
function ayarSekmeKur(){
  var kap=$('.ay-sekmeler');if(!kap)return;
  /* Faz 5 B-4: Görünüm > Yoğunluk bölümü HTML'de hidden gelir; theme.js yoğunluk betiği (ckYogunluk) yüklüyse açılır, yoksa gizli kalır */
  var yb=$('[data-yogunluk-bolum]');if(yb)yb.hidden=!window.ckYogunluk;
  /* Faz 8: her sekmenin ana eylemine birincil ipucu (gizli sekmedekiler seçilmez; tek işaret ust-hesap.js'te) */
  ['#eposta-degis-ac','#p-plan .alt-sira a.btn','#p-veri section:not(.sheet-hata)>[data-indir]'].forEach(function(sel){var x=$(sel);if(x)x.setAttribute('data-birincil','')});
  var q=/[?&]sekme=([a-z]+)/.exec(location.search),a=q&&AY_SEKME[q[1]];
  if(!a&&location.hash.slice(1).split('&').indexOf('sil')>=0)a='veri';
  if(a){var hedef=$('#s-'+a);if(hedef)$$('[role="tab"]',kap).forEach(function(x){var bu=x===hedef,p=$('#'+x.getAttribute('aria-controls'));
    x.setAttribute('aria-selected',bu?'true':'false');x.tabIndex=bu?0:-1;if(p)p.hidden=!bu})}
  kap.addEventListener('ck-sekme',function(e){var s=e.detail&&e.detail.sekme,id=s&&s.id.replace(/^s-/,''),k='';
    for(var x in AY_SEKME)if(AY_SEKME[x]===id)k=x;if(!k)return;
    var ara=location.search.replace(/^\?/,'').split('&').filter(function(v){return v&&!/^sekme=/.test(v)});if(k!=='profil')ara.push('sekme='+k);
    try{history.replaceState(history.state,'',location.pathname+(ara.length?'?'+ara.join('&'):'')+location.hash)}catch(err){}});
  var ak=$('#ay-kota');if(!ak)return;
  kotaAl(function(r){kotaCiz(r,ak)});
}
/* Faz 6: açılışta ekran değişimi odak taşımaz (ilk Tab "İçeriğe geç"e gider; sayfa yüklenirken başlığa zorla odak yok) */
function yukle(){
  if(SAYFA==='kurulum')kurulumYukle();
  else if(SAYFA==='baglantilar'){if(/[?&]cms(_bilet)?=/.test(location.search)){location.replace(yol('blog-otomatik')+location.search);return}baglarYukle()}
  else if(SAYFA==='gecmis')gecmisYukle();
  else if(SAYFA==='genel')genelYukle();
  else if(SAYFA==='blog-otomatik'){ekran('ana');cmsBasla()}
  else if(SAYFA==='chatbot'){ekran('ana');if(typeof window.smcBotBasla==='function')window.smcBotBasla({istek:istek,bildir:bildir,genelHata:genelHata,mesgul:mesgul,bosMu:bosMu,dlgAc:dlgAc,ORNEK:ORNEK,dil:dil,kullanici:KULLANICI})}
  else if(SAYFA==='admin'){if(ORNEK||!KULLANICI||KULLANICI.admin!==true||typeof window.smcAdminBasla!=='function'){ekran('yok');return}
    window.smcAdminBasla({istek:istek,ekran:ekran,bildir:bildir,genelHata:genelHata,hataGoster:hataGoster,mesgul:mesgul,bosMu:bosMu})}
  else ekran('ana');
}
function korumaliBasla(){
  /* ÖRNEK: demo planı, 10 gün kaldı; adreste #ornek&bitti varsa deneme bitmiş görünür */
  if(ORNEK){var bt=/(^|&)bitti(=|&|$)/.test(location.hash.slice(1));oturumKur({name:'Deniz Yılmaz',email:'deniz@ornekajans.com.tr',plan:'demo',trial_ends_at:new Date(Date.now()+(bt?-1:10)*864e5).toISOString(),trial_ended:bt});yukle();return}
  if(!tokenAl()){location.replace(girisYolu());return}
  /* adresteki bilet /auth/me beklenmeden belleğe alınıp silinir; yokla hatasında Yeniden dene yenilemeden yineler (bilet kaybolmaz) */
  if(SAYFA==='baglantilar')donusOku();else if(SAYFA==='blog-otomatik')cmsBiletAl();
  (function dene(son){yokla().then(function(r){
    if(son)son();
    if(r.d==='acik'){oturumBitti();return}
    if(r.d==='kapali'){ekran('kapali');return}
    if(r.d==='hata'){TEKRAR=dene;hataGoster(r.kod);return}
    oturumKur(r.user);yukle();
  })})();
}
function acikBasla(){
  if(SAYFA==='eposta-dogrula'){dogrulaBasla();return}
  if(ORNEK){uyelikDurum('acik');ekran('ana');return}
  var tok=tokenAl();
  /* sifre-yenile: #t= bileti yeniKur'da zaten belleğe alınıp silindi; Yeniden dene yenilemeden yineler */
  (function dene(son){yokla().then(function(r){
    if(son)son();
    if(r.d==='oturum'&&(SAYFA==='giris'||SAYFA==='kayit')){location.replace(hedefYol());return}
    if(r.d==='kapali'){uyelikDurum('kapali');ekran('kapali');return}
    if(r.d==='hata'){TEKRAR=dene;hataGoster(r.kod);return}
    if(r.d==='acik'){uyelikDurum('acik');if(tok)tokenSil()}
    ekran('ana');
    if(SAYFA==='kayit')tsYukle();
  })})();
}
dilKur();dlgKur();formOrtak();hataTekrarKur();
if(ORNEK)ornekKur();
girisKur();kayitKur();sifreKur();yeniKur();cikisKur();indirKur();kurulumKur();baglarKur();gecmisKur();ayarKur();ayarSekmeKur();epostaKur();
notAl();
// Giriş ↔ kayıt geçişinde ?r= dönüş yolu korunur (stüdyo kapısı kayda ?r= ile yollar).
(function(){var r=donusR();if(!r)return;[yol('giris'),yol('kayit')].forEach(function(p){var l=document.querySelectorAll('a[href="'+p+'"]');for(var i=0;i<l.length;i++)l[i].setAttribute('href',p+'?r='+encodeURIComponent(r))})})();
if(!ORNEK)yerelDinle();
if(KORUMALI)korumaliBasla();else acikBasla();
})();
