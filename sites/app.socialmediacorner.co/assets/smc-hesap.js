/* Social Media Corner · hesap sayfaları (A5-2)
   CSP yalnız 'self': satır içi betik/stil yok. DOM yalnız textContent ve createElement ile kurulur.
   Mod: api-base boşsa ya da yerel/pages.dev önizlemede adreste #ornek varsa ÖRNEK modu çalışır; hiçbir istek gitmez.
   Oturum: smc-oturum (Beni hatırla işaretliyse localStorage, değilse sessionStorage). */
(function(){
'use strict';
var d=document,root=d.documentElement,body=d.body;
var EN={"Sonuçlar alınamadı":"Couldn’t load results","AI Video projeleri":"AI Video projects","{n} / {m} proje":"{n} / {m} projects","Proje silindi":"Project deleted","Proje silindi.":"Project deleted.","{n} proje silindi":"{n} projects deleted","Kaydedilmemiş proje kaydedildi":"The unsaved project was saved","Proje silinemedi; sayfayı yenileyip yeniden dene.":"Couldn’t delete the project; refresh the page and try again.","Proje geri alındı.":"Project restored.","{n} proje geri alındı.":"{n} projects restored.","Proje geri alınamadı.":"Could not restore the project.","Bu projenin daha yeni bir sürümü kayıtlı; o korundu.":"A newer version of this project is saved; it was kept.","Proje geri alındı ama cihazda 10/10 proje var; bir projeyi silince kaydedilir, silmeden bu sayfadan çıkarsan kaybolur.":"Project restored, but this device holds 10/10 projects; it’s saved once you delete a project and lost if you leave this page first.","1 AI Video projesi":"1 AI Video project","{n} AI Video projesi":"{n} AI Video projects","1 sahne":"1 scene","{n} sahne":"{n} scenes","{n} sn":"{n} s","Aç":"Open","Aç: {k}":"Open: {k}","Rakip Radarı":"Competitor Radar","Son 7 günde yeni içerik":"New content in the last 7 days","Rakiplerinden {n} yeni":"{n} new from competitors","{n} rakip":"{n} competitors","1 rakip":"1 competitor","Kaynak bulunamadı":"Source not found","+{n} firma daha":"+{n} more companies","+1 firma daha":"+1 more company","Son tarama":"Last scan","Henüz taranmadı":"Not scanned yet","Yeni içerik yok":"No new content","Henüz takip edilen firma yok.":"No companies tracked yet.","Firma ekle":"Add company","Radara git":"Open radar","Rakip durumu alınamadı.":"Couldn’t load competitor status.","Geri al":"Undo","Taslak geri alındı.":"Draft restored.","Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene. (Kod: {k})":"We couldn’t reach the server. Check your connection and try again. (Code: {k})","Çok fazla deneme. Biraz bekleyip yeniden dene. (Kod: {k})":"Too many attempts. Wait a little and try again. (Code: {k})","İstek işlenemedi. Girdiklerini kontrol edip yeniden dene. (Kod: {k})":"We couldn’t process the request. Check what you entered and try again. (Code: {k})","Bu işlem için yetkin yok. Hesap sahibine ya da yöneticine danış. (Kod: {k})":"You don’t have permission for this. Ask the account owner or your admin. (Code: {k})","Yeniden dene":"Try again","Bu alanı kontrol et.":"Check this field.","Bu hesap kapatıldı. Bir yanlışlık olduğunu düşünüyorsan bizimle iletişime geç.":"This account has been closed. If you think this is a mistake, please contact us.","Hesap menüsü":"Account menu","Hesap menüsü: ":"Account menu: ","Gizle":"Hide","Göster":"Show","Şifreyi gizle":"Hide password","Şifreyi göster":"Show password","1 taslak":"1 draft","Karusel":"Carousel","Tür":"Type","Tür:":"Type:","Tümü":"All","Stüdyo’da aç":"Open in Studio","Stüdyo’da aç: {k}":"Open in Studio: {k}","Yüklenen görsel":"Uploaded image","Görsel":"Image","1 görsel":"1 image","{n} görsel":"{n} images","Silinmesine {n} gün":"Expires in {n} days","Bugün {s} silinir":"Expires today at {s}","Yarın {s} silinir":"Expires tomorrow at {s}","1 taslak bugün silinecek":"1 draft expires today","Tüm taslakları göster":"Show all drafts","Silinecekleri göster":"Show expiring drafts","Geçmiş’te göster":"Show in History","Yüklenen {m} taslağa göre. Daha eski taslaklarda başkaları da olabilir.":"Based on the {m} drafts loaded. Older drafts may include more.","Bugün silinecek taslak yok":"No drafts expire today","Yüklenen {m} taslakta bugün silinecek yok":"None of the {m} loaded drafts expire today","Stüdyo taslakları 3 gün saklanır, sonra silinir.":"Studio drafts are kept for 3 days, then deleted.",
"Henüz taslak yok.":"No drafts yet.","{n}/{t} tamam":"{n} of {t} done","Başlarken listesi gizlendi.":"Getting started list hidden.","Stüdyo’da ürettiğin taslaklar burada görünür, 3 gün saklanır.":"Drafts you create in Studio appear here and are kept for 3 days.","Firma ekleyince rakiplerinin yeni içerikleri burada görünür.":"Add a company and its competitors’ new content shows up here.","{p} bağla":"Connect {p}","Bağlantı durumu alınamadı.":"Couldn’t load connection status.","Taslaklar alınamadı.":"Couldn’t load drafts.","Hak bilgisi şu an alınamadı.":"Couldn’t load your allowance right now.","Deneme bitti":"Trial ended","Bu ay doldu":"Used up this month","Deneme hakkı doldu":"Trial allowance used","İçerik geçmişi":"Content history","Planınıza dahil değil":"Not included in your plan","{k}/{l} kaldı":"{k}/{l} left","Video+Görsel":"Video+Visual","Bu ay":"This month","Deneme hakkı":"Trial allowance","Seslendirme hakkı":"Voiceover credits","+{e} ek hak":"+{e} extra","Sınırsız · yönetici":"Unlimited · admin",
"Bekleyenler":"Waiting on you","Onay bekliyor":"Awaiting approval","Başarısız":"Failed","İlgini bekliyor":"Needs your attention","Cevap bekliyor":"Awaiting reply","Yayın kuyruğu":"Publishing queue","Chatbot":"Chatbot","1 yayın başarısız":"1 post failed to publish","{n} yayın başarısız":"{n} posts failed to publish","1 gönderi ilgini bekliyor":"1 post needs your attention","{n} gönderi ilgini bekliyor":"{n} posts need your attention","Yayın kuyruğuna git":"Open publishing queue","Bekleyen işler alınamadı.":"Couldn’t load what’s waiting on you.","Yayın kuyruğu durumu alınamadı.":"Couldn’t load the publishing queue status.","Chatbot durumu alınamadı.":"Couldn’t load the chatbot status.","Viral Pro durumu alınamadı.":"Couldn’t load the Viral Pro status.","Yayın kuyruğu ve Chatbot durumu alınamadı.":"Couldn’t load the publishing queue and chatbot status.","Yayın kuyruğu ve Viral Pro durumu alınamadı.":"Couldn’t load the publishing queue and Viral Pro status.","Chatbot ve Viral Pro durumu alınamadı.":"Couldn’t load the chatbot and Viral Pro status.","İzlenmeye hazır":"Ready to watch","Hazırlanıyor":"Preparing","{n} taslak bugün silinecek":"{n} drafts expire today",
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
"Bağlanamadı":"Couldn’t connect",
"Bağlantının süresi doldu. Yeniden bağlanmayı dene.":"The connection expired. Try connecting again.",
"Bağlanıyor":"Connecting",
"Bağlı":"Connected",
"Bağlı değil":"Not connected",
"Bağlı olduğu Corner hesabında oturum aç.":"Log in to the Corner account it is linked to.",
"Başka taslak yok.":"No more drafts.",
"Başlıksız taslak":"Untitled draft",
"Düzenlenmiş taslak":"Edited draft",
"Kısaltıldı":"Shortened",
"Uzatıldı":"Lengthened",
"Ton değişti":"Tone changed",
"Önizle":"Preview",
"Önizlemeyi kapat":"Close preview",
"Önizleme: {k}":"Preview: {k}",
"Bir sorun oldu. Biraz sonra yeniden dene. (Kod: {k})":"Something went wrong. Try again in a little while. (Code: {k})",
"Bir sorun oldu. Biraz sonra yeniden dene.":"Something went wrong. Try again in a little while.","İstek işlenemedi. Girdiklerini kontrol edip yeniden dene.":"We couldn’t process the request. Check what you entered and try again.","Taslak silinemedi, listeye geri eklendi.":"The draft couldn’t be deleted and is back in the list.",
"Bu bağlantı başka bir oturumda başlatıldı. Buradan yeniden bağlanmayı dene.":"This connection was started in another session. Try connecting again from here.",
"Bu bölüm yakında.":"This section is coming soon.",
"Bu hesap başka bir Corner hesabına bağlı.":"This account is linked to another Corner account.",
"Buraya dönüp Yeniden dene düğmesine bas.":"Come back here and press Try again.",
"Deneniyor…":"Trying…",
"Devam etmek için kutuyu işaretle.":"Tick the box to continue.",
"E-postanı yaz.":"Enter your email.",
"Esprili":"Witty",
"Geçerli bir e-posta yaz, örneğin ad@sirket.com.":"Enter a valid email, for example name@company.com.",
"Giriş yapılıyor…":"Logging in…",
"Gönderiliyor…":"Sending…",
"Hazırlanıyor":"Preparing",
"Hazırlanıyor…":"Preparing…",
"Hesabın açıldı. Şimdi marka sesini tanıt.":"Your account is ready. Now introduce your brand voice.",
"Marka sesin kaydedildi.":"Your brand voice is saved.",
"Marka sesin kaydedildi. Şimdi ilk içeriğini oluştur.":"Your brand voice is saved. Now create your first content.",
"Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.":"Your account was deleted. Your connections and saved permissions were deleted too.",
"Instagram bağlantısı Meta’nın uygulama incelemesini bekliyor. İnceleme bitince bu düğme açılır.":"The Instagram connection is waiting for Meta’s app review. This button turns on when the review is done.",
"Kaydediliyor…":"Saving…",
"Kod: taken":"Code: taken",
"Kod: reauth_required":"Code: reauth_required",
"Bağlantı koptu":"Connection lost",
"Yeniden bağla":"Reconnect",
"Ayrıntılar":"Details",
"{p} hesabını yeniden bağla":"Reconnect {p}",
"{p} bağlantın koptu.":"Your {p} connection was lost.",
"{p} artık bu hesaba erişmemize izin vermiyor: izin kaldırılmış ya da süresi dolmuş. Yeniden bağlayınca ölçümler kaldığı yerden sürer; o zamana kadar bu hesaba paylaşım yapılmaz. Taslakların etkilenmez.":"{p} no longer lets us access this account: the permission was removed or has expired. Reconnect and metrics pick up where they left off; until then nothing is posted to this account. Your drafts are not affected.",
"Yaklaşık bir ay yeniden bağlamazsan YouTube kuralı gereği bu kanalın eski ölçümleri silinir.":"If you don’t reconnect within about a month, YouTube’s rules require us to delete this channel’s past metrics.",
"Bu genelde izni {p} hesap ayarlarından kaldırınca, hesabın şifresi değişince ya da iznin süresi dolunca olur. Yeniden bağla seni {p} onay ekranına götürür; daha önce verdiğin paylaşım izni yine istenir.":"This usually happens when the permission is removed in your {p} account settings, the account password changes, or the permission expires. Reconnect takes you to the {p} consent screen; any posting permission you gave before is requested again.",
"Kod: {k}":"Code: {k}",
"Kopyala":"Copy",
"Kopyala: {k}":"Copy: {k}",
"Videoya çevir":"Turn into video",
"Kopyalanamadı. Metni seçip elle kopyala.":"Couldn’t copy. Select the text and copy it manually.",
"Kopyalandı.":"Copied.","Kopyalanamadı; metin seçildi, Ctrl/⌘+C ile kopyala.":"Couldn’t copy; the text is selected, press Ctrl/⌘+C to copy it.","Açıklama kopyalandı.":"Caption copied.","Diğer işlemler: {k}":"More actions: {k}","Yayın kuyruğunda planla":"Schedule in publishing queue","Benzerini üret":"Create something similar","Açıklamayı kopyala":"Copy caption","Editör’de düzenle":"Edit in Editor","Editör’de düzenle · Pro’da var":"Edit in Editor · Available on Pro",
"Kurumsal":"Corporate",
"Net ve kısa":"Short and clear",
"Bu tarayıcıda başka bir hesaba geçildi. E-posta adresin değişmedi.":"This browser switched to another account. Your email address didn’t change.",
"Oturumun sona erdi. Yeniden giriş yap.":"Your session has ended. Log in again.",
"Samimi":"Friendly",
"Sektör":"Sector",
"Seçilmedi":"Not chosen",
"Sil":"Delete",
"Siliniyor…":"Deleting…",
"Son güncelleme: {t}":"Last updated: {t}",
"Bağlanma tarihi: {t}":"Connected on: {t}",
"Son eşitleme: {t}":"Last sync: {t}",
"Koptu: {t}":"Connection lost: {t}",
"Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.":"We couldn’t reach the server. Check your connection and try again.",
"Taslak silindi.":"Draft deleted.","{n} taslak silindi.":"{n} drafts deleted.","{n} taslak geri alındı.":"{n} drafts restored.","Taslak geri alındı; süzgeçleri temizleyince görünür.":"Draft restored; clear the filters to see it.","{n} taslak geri alındı; süzgeçleri temizleyince görünür.":"{n} drafts restored; clear the filters to see them.","Taslak geri alındı; “Daha eski taslakları göster” ile görünür.":"Draft restored; use “Show older drafts” to see it.","{n} taslak geri alındı; “Daha eski taslakları göster” ile görünür.":"{n} drafts restored; use “Show older drafts” to see them.","Taslak silinemedi; süzgeçleri temizleyince listede görünür.":"The draft couldn’t be deleted; clear the filters to see it in the list.","{n} taslak silinemedi; süzgeçleri temizleyince listede görünür.":"{n} drafts couldn’t be deleted; clear the filters to see them in the list.","Taslak silinemedi; “Daha eski taslakları göster” ile listede görünür.":"The draft couldn’t be deleted; use “Show older drafts” to see it in the list.","{n} taslak silinemedi; “Daha eski taslakları göster” ile listede görünür.":"{n} drafts couldn’t be deleted; use “Show older drafts” to see them in the list.","Birazdan yeniden dene.":"Try again in a moment.","Taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.":"The draft couldn’t be deleted and is back in the list. Try again in a moment.","{n} taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.":"{n} drafts couldn’t be deleted and are back in the list. Try again in a moment.","Taslak silinemedi, listeye geri eklendi. Bağlantını kontrol edip yeniden dene.":"The draft couldn’t be deleted and is back in the list. Check your connection and try again.","{n} taslak silinemedi, listeye geri eklendi. Bağlantını kontrol edip yeniden dene.":"{n} drafts couldn’t be deleted and are back in the list. Check your connection and try again.","1 taslak silindi.":"1 draft deleted.","{n} seçili":"{n} selected","Seçim açık. Silmek istediğin taslakları işaretle.":"Selection is on. Tick the drafts you want to delete.",
"Ton":"Tone",
"Ton: {t}":"Tone: {t}",
"Tüm cihazlardan çıkış yap":"Log out of all devices",
"Tüm cihazlardan çıkış yaptın.":"You are logged out of all devices.",
"Tüm cihazlardan çıkılıyor…":"Logging out of all devices…",
"Veri odaklı":"Data-driven",
"Yeni bağlantılar şu an kapalı. Açıldığında bu düğme çalışır.":"New connections are closed right now. This button will work once they open.",
"Yeniden dene":"Try again",
"Yeniden yetkilendir":"Re-authorise",
"Paylaşım izni ver":"Allow posting",
"Planlanan videolar bu TikTok hesabına paylaşılır. Paylaşım için bağladıktan sonra ayrıca izin verirsin.":"Scheduled videos are posted to this TikTok account. After connecting, you allow posting as a separate step.",
"Planlanan Shorts videoları bu YouTube kanalına yüklenir. Yükleme için bağladıktan sonra ayrıca izin verirsin.":"Scheduled Shorts are uploaded to this YouTube channel. After connecting, you give upload permission separately.",
"YouTube’a yükleme için izin ver: planlanan Shorts videoları bu kanala, her video için seçtiğin başlık ve gizlilikle yüklenir.":"Allow uploads to YouTube: scheduled Shorts are uploaded to this channel with the title and visibility you choose for each video.",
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
"{n} / {m} taslak gösteriliyor":"Showing {n} of {m} drafts",
"{n} karakter":"{n} characters",
"{n} taslak":"{n} drafts","{n}+ taslak":"{n}+ drafts","Bugün":"Today","Dün":"Yesterday","Önceki günler":"Earlier","1 içerik daha yüklendi":"1 more item loaded","{n} içerik daha yüklendi":"{n} more items loaded",
"{p} bağlandı.":"{p} connected.",
"{p} bağlantısı henüz hazır değil. Hazır olunca bu düğme açılır.":"The {p} connection isn’t ready yet. This button turns on once it is.",
"{p} bağlantısı tamamlanamadı. Yeniden bağlanmayı dene.":"The {p} connection couldn’t be completed. Try connecting again.",
"{p} bağlantısı şu an başlatılamadı.":"The {p} connection couldn’t be started right now.",
"{p} bağlantısını onaylamadın. İstediğin zaman yeniden deneyebilirsin.":"You didn’t approve the {p} connection. You can try again any time.",
"{p} hesabını bağla":"Connect {p}",
"{p} yetkisinin süresi doldu.":"{p} access has expired.",
"{p} şu an yanıt vermedi. Biraz sonra yeniden dene.":"{p} didn’t respond just now. Try again in a little while.",
"Son eşitleme olmadı; kendiliğinden yeniden deneniyor.":"The last sync didn’t go through; it’s retrying on its own.",
"Çok fazla deneme. Biraz bekleyip yeniden dene.":"Too many attempts. Wait a little and try again.",
"Çok fazla hatalı deneme. 15 dakika bekleyip yeniden dene.":"Too many failed attempts. Wait 15 minutes and try again.",
"Çıkış yaptın.":"You are logged out.",
"Çıkış yapılıyor…":"Logging out…",
"ÖRNEK: Başka taslak yok.":"SAMPLE: No more drafts.",
"ÖRNEK: Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.":"SAMPLE: Your account was deleted. Your connections and stored access were deleted too.",
"ÖRNEK: {p} bağlandı.":"SAMPLE: {p} connected.",
"Örnek Ajans":"Sample Agency",
"Öğretici":"Educational",
"İlham verici":"Inspiring",
"Şifren yenilendi.":"Your password has been reset.",
"Şifren yenilendi. Yeni şifrenle giriş yap.":"Your password was reset. Log in with the new one.",
"Şifreni yaz.":"Enter your password.",
"Giriş yap":"Log in",
"Üyelik çok yakında açılıyor.":"Accounts are opening very soon.",
"Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.":"Please verify your email first. You can resend the verification email from Settings.",
"Ayarlar sayfasına git":"Go to Settings",
"Doğrulanmadı":"Not verified",
"Bu bölüm yüklenemedi.":"This section couldn’t load.",
"Siliniyor…":"Deleting…",
"{n} kullanıcı gösteriliyor.":"Showing {n} users.",
"{n} mesaj gösteriliyor.":"Showing {n} messages.",
"Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden dene.":"Too many attempts. Try again in a few minutes.",
"Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden dene. (Kod: {k})":"Too many attempts. Try again in a few minutes. (Code: {k})",
"Sunucu bu isteği geçersiz buldu. Girdiklerini kontrol edip yeniden dene.":"The server rejected this request. Check what you entered and try again.",
"Sunucu bu isteği geçersiz buldu. Girdiklerini kontrol edip yeniden dene. (Kod: {k})":"The server rejected this request. Check what you entered and try again. (Code: {k})",
"Bağlantını kontrol edip yeniden dene.":"Check your connection and try again.",
"“{q}” için sonuç yok":"No results for “{q}”",
"Bu türde içerik yok":"No content of this type",
"Tüm türleri göster":"Show all types",
"Süzgeçleri temizle":"Clear filters"};
var dil=root.getAttribute('lang')==='en'?'en':'tr';
var SAYFA=body.getAttribute('data-sayfa')||'';
var KORUMALI=body.hasAttribute('data-korumali');
var T0=Date.now();
var YOL={genel:['/genel-bakis','/en/overview'],giris:['/hesap/giris','/en/hesap/login'],kayit:['/hesap/kayit','/en/hesap/register'],kurulum:['/hesap/kurulum','/en/hesap/setup'],baglantilar:['/hesap/baglantilar','/en/hesap/connections'],gecmis:['/hesap/gecmis','/en/hesap/history'],ayarlar:['/hesap/ayarlar','/en/hesap/settings'],kuyruk:['/yayin-kuyrugu','/en/publish-queue'],'blog-otomatik':['/blog-otomatik','/en/blog-autopilot'],chatbot:['/chatbot','/en/chatbot'],radar:['/rakip-radari','/en/competitor-radar'],aivideo:['/ai-video','/en/ai-video'],kutuphane:['/kutuphane','/en/library'],editor:['/editor','/en/editor'],rehber:['/rehber','/en/guide']};
var ACIK_SAYFA=/\/(giris|kayit|sifre-unuttum|sifre-yenile|eposta-dogrula|login|register|forgot-password|reset-password|verify-email)$/;
var TOKEN_RE=/^[A-Za-z0-9_-]{43}$/,R_RE=/^\/(en\/?)?(hesap\/[a-z-]+|genel-bakis|overview|video|gorsel|visual|blog|blog-otomatik|blog-autopilot|yayin-kuyrugu|publish-queue|seo-analizi|seo-analysis|chatbot|rakip-radari|competitor-radar|ai-video|kutuphane|library|editor|rehber|guide)?$/,EPOSTA=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var meta=d.querySelector('meta[name="api-base"]');
var API=((meta&&meta.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var MOCKHOST=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.pages\.dev$/.test(location.hostname);
var ORNEK=!API||(MOCKHOST&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1)));
var TON={samimi:'Samimi',kurumsal:'Kurumsal',esprili:'Esprili',ogretici:'Öğretici',ilham:'İlham verici',net:'Net ve kısa',veri:'Veri odaklı'};
/* igux8 (bul 3.1/3.2, ux 8.2; YOL §2-I): TEK tür sözlüğü. Anahtar = Geçmiş "Tür" süzgecinin ve adresin değeri (?tur=, EN ?type=).
   Satır: [TR ad, EN ad, grup, platform, kind, EN adres değeri, kısa ad]. Adlar raydaki adlarla aynı ("Instagram açıklaması", "Reels kancası",
   "Kısa video", "Görsel ve karusel"); süzgeç öğesi, "Tür: …" düğmesi ve Geçmiş satırının meta metni (padAd(x,true)) buradan gelir. Sunucu
   isteği platform + kind (taslak listesi süzgeci; IG açıklaması ile Reels kancası kind=caption|reels ile ayrı). AI Video sunucuya gitmez
   (platform yok). Kısa ad yalnız Genel bakış satırında (padAd(x); gbux sözleşmesi, değişmedi). Karusel video, Reels instagram satırıdır (meta.kind) */
var PAD={linkedin:['LinkedIn','LinkedIn','yazi','linkedin','','linkedin','LinkedIn'],
  instagram:['Instagram açıklaması','Instagram caption','yazi','instagram','caption','instagram','Instagram'],
  reels:['Reels kancası','Reels hook','yazi','instagram','reels','reels','Reels'],
  blog:['Blog','Blog','yazi','blog','','blog','Blog'],
  video:['Kısa video','Short video','video','video','video','video','Video'],
  aivideo:['AI Video','AI Video','video','','','aivideo','AI Video'],
  gorsel:['Görsel ve karusel','Images & carousels','gorsel','video','carousel','visual','Karusel']};
var PAD_GRUP=[['yazi','Yazı','Text'],['video','Video','Video'],['gorsel','Görsel','Images']];
/* Saklama 3 gün (sunucu DRAFT_KEEP_DAYS). */
var SAKLA_GUN=3;
/* taslağın tür anahtarı (PAD); kind'ı olmayan eski Instagram satırı açıklama sayılır (sunucu da LinkedIn'i böyle sayar) */
function padAnahtar(x){return x.p==='video'?(x.tur==='carousel'?'gorsel':'video'):x.p==='instagram'?(x.tur==='reels'?'reels':'instagram'):(x.p==='linkedin'||x.p==='blog')?x.p:''}
function padAd(x,tam){var k=padAnahtar(x),r=k?PAD[k]:null;if(!r)return String(x.p||'');return tam?r[dil==='en'?1:0]:(r[6]==='Karusel'?t('Karusel'):r[6])}
/* igux9 (saklama 1.5): silinme anı = oluşturma + SAKLA_GUN (liste süresi dolanı o an göstermez; "silinir" demek dürüst). Takvim günüyle
   (goreTarih ve tarih gruplarıyla aynı hesap): bugün → "Bugün 15:19’da silinir", yarın → "Yarın 09:00’da silinir" (EN "Expires today at 15:19" /
   "Expires tomorrow at 09:00"), daha sonra → "Silinmesine N gün" (N takvim günü; yeni taslak 3). Eski Math.ceil 13 saat kalanı "1 gün",
   25 saat kalanı "2 gün" diyordu. Tam an <time datetime title> içinde (taslakMeta). Döner {metin, tam, iso, bugun} ya da null (süresi dolmuş /
   tarih okunamadı). Genel bakış aynı hesabı kalanGun ve bugunSilinir ile kullanır */
function silinmeBilgi(s){try{var x=tarihNesne(s),an=x.getTime()+SAKLA_GUN*864e5;if(isNaN(an)||an<=Date.now())return null;
  var y=new Date(an),b=new Date(),L=LOC(),n=Math.round((new Date(y.getFullYear(),y.getMonth(),y.getDate())-new Date(b.getFullYear(),b.getMonth(),b.getDate()))/864e5),
    saat=new Intl.DateTimeFormat(L,{hour:'2-digit',minute:'2-digit'}).format(y),m;
  if(n<2){var sa=dil==='en'?saat:saat+'’'+saatEk(y);m=t(n<1?'Bugün {s} silinir':'Yarın {s} silinir',{s:sa})}else m=t('Silinmesine {n} gün',{n:n});
  return {metin:m,tam:new Intl.DateTimeFormat(L,{day:'numeric',month:'long',year:'numeric'}).format(y)+' '+saat,iso:y.toISOString(),bugun:n<1}}catch(e){return null}}
/* TR bulunma eki saatin okunuşundan: son okunan sayı dakika, dakika 00 ise saat ("15:19’da", "14:20’de", "12:05’te", "09:40’ta", "13:00’te", "00:00’da") */
var SAAT_EK_BIR=['da','de','de','te','te','te','da','de','de','da'],SAAT_EK_ON=['da','da','de','da','ta','de'];
function saatEk(y){var n=y.getMinutes()||y.getHours();return n%10?SAAT_EK_BIR[n%10]:SAAT_EK_ON[n/10]}
function kalanGun(s){var b=silinmeBilgi(s);return b?b.metin:''}
/* igux9: bugün (yerel takvim günü) silinecek mi — "{n} taslak bugün silinecek" uyarısı, ?bitiyor=1 süzgeci, Genel bakış şeridi ve --warn işareti */
function bugunSilinir(s){var b=silinmeBilgi(s);return !!(b&&b.bugun)}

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
/* gbux7 (UX-1.7, VR-E7-2): Genel bakış için göreli tarih — takvim günü farkıyla "Bugün 14:20", "Dün", "2 gün önce" (Intl.RelativeTimeFormat;
   bugün/dün numeric:auto, 2+ gün numeric:always — TR auto "evvelsi gün" der; EN "Today 14:20", "Yesterday", "2 days ago"), 7 gün ve ötesi kısa tarih ("21 Ara"; başka yılsa yıl eklenir). Gelecek (saat
   kayması) bugün sayılır. Döndürür {metin, tam, iso}: tam tarih ve saat <time title>, makine biçimi <time datetime> içinde kalır.
   tarih() olduğu gibi kalır (Geçmiş, Bağlı hesaplar ve öteki sayfalar kullanıyor). */
function goreTarih(s){try{var x=tarihNesne(s);if(isNaN(x.getTime()))return null;var L=LOC(),b=new Date(),
  n=Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(x.getFullYear(),x.getMonth(),x.getDate()))/864e5),
  R=typeof Intl.RelativeTimeFormat==='function'?new Intl.RelativeTimeFormat(L,{numeric:'auto'}):null,bh=function(v){return v.charAt(0).toLocaleUpperCase(L)+v.slice(1)},
  saat=new Intl.DateTimeFormat(L,{hour:'2-digit',minute:'2-digit'}).format(x),m;
  if(R&&n<=0)m=bh(R.format(0,'day'))+' '+saat;else if(R&&n<7)m=n===1?bh(R.format(-1,'day')):new Intl.RelativeTimeFormat(L,{numeric:'always'}).format(-n,'day');
  else m=new Intl.DateTimeFormat(L,b.getFullYear()===x.getFullYear()?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'}).format(x);
  return {metin:m,tam:new Intl.DateTimeFormat(L,{day:'numeric',month:'long',year:'numeric'}).format(x)+' '+saat,iso:x.toISOString()}}catch(e){return null}}
function yol(k){var y=YOL[k];return y?y[dil==='en'?1:0]:'/'}
function gitYol(u){if(ORNEK&&API&&u.indexOf('#')<0)u+='#ornek';location.assign(u)}
function adresTemizle(){try{history.replaceState(null,'',location.pathname+(ORNEK&&API?'#ornek':''))}catch(e){}}

/* ---- oturum ---- */
function depo(k){try{return k==='l'?window.localStorage:window.sessionStorage}catch(e){return null}}
function tokenAl(){var r=null;['s','l'].some(function(k){try{var s=depo(k),v=s&&s.getItem('smc-oturum');if(v&&TOKEN_RE.test(v)){r=v;return true}}catch(e){}return false});return r}
function tokenSil(){['s','l'].forEach(function(k){try{var s=depo(k);if(s)s.removeItem('smc-oturum')}catch(e){}})}
function tokenYaz(tok,kalici){tokenSil();if(!TOKEN_RE.test(tok||''))return;try{var s=depo(kalici?'l':'s');if(s){s.setItem('smc-oturum',tok);hesapIsaret(true)}}catch(e){}}
/* hsux1 kapı işareti (Ç1, YOL §2-3): bu cihazda bir kez oturum açıldıysa localStorage 'smc-hesap-var' = "1". Değer yalnız "1"; e-posta ya da
   kimlik tutulmaz. YEREL_TAM'da değil: çıkışta, oturum bitince ve yerelTemizle'de kalır; yalnız hesap silme başarısında kalkar (hesap-ayar.js).
   giris-kapisi.js buna bakar: işaret varsa giriş, yoksa kayıt (?r= ikisinde de korunur). korumaliBasla'ya yalnız kapının geçirdiği
   (admin, eski biçimli oturum) durumlar düşer; orada hesap kesin var, hep girisYolu() */
var HESAP_VAR='smc-hesap-var';
function hesapIsaret(v){try{var l=depo('l');if(!l)return;if(v)l.setItem(HESAP_VAR,'1');else l.removeItem(HESAP_VAR)}catch(e){}}
function notBirak(tr,tur,p){try{sessionStorage.setItem('smc-hesap-not',JSON.stringify([tr,tur||'ok',p||null]))}catch(e){}}
function notAl(){try{var v=sessionStorage.getItem('smc-hesap-not');if(!v)return;sessionStorage.removeItem('smc-hesap-not');var a=JSON.parse(v);if(Array.isArray(a)&&typeof a[0]==='string')bildir(a[0],a[1],a[2])}catch(e){}}
/* A3: ?r= yalnız aynı kökenli, beyaz listedeki yol olabilir ("/" ile başlar; "//" ve "/\\" R_RE'den geçemez).
   dalga3d: yolun sonunda tek bir ?taslak=<kimlik> olabilir (biçim studyo-kabuk.js TASLAK_RE); yol denetimleri onsuz yapılır.
   rehber1: yalnız Kullanım rehberi yolunda sonda bir konu işareti (#konu) olabilir; giriş sonrası aynı konu açılır (giris-kapisi.js ile aynı kural). */
var R_TASLAK=/\?taslak=[1-9]\d{0,14}$/,R_REHBER=/^(\/rehber|\/en\/guide)#[a-z-]{2,20}$/;
function donusR(){var r='';try{r=new URLSearchParams(location.search).get('r')||''}catch(e){}var y=R_REHBER.test(r)?r.replace(/#.*$/,''):r.replace(R_TASLAK,'');return (R_RE.test(y)&&!ACIK_SAYFA.test(y)&&y!==location.pathname.replace(/\.html$/,''))?r:''}
function rEk(p){var r=donusR();return r?p+'?r='+encodeURIComponent(r):p}
function girisYolu(){var y=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/');if(R_REHBER.test(y+location.hash))y+=location.hash;return yol('giris')+'?r='+encodeURIComponent(y)}
/* 08.12: girişten sonra Genel bakış; ?r= önceliklidir */
function hedefYol(){return donusR()||yol('genel')}
function oturumBitti(){tokenSil();yerelTemizle();notBirak('Oturumun sona erdi. Yeniden giriş yap.','uyari');location.replace(girisYolu())}

/* ---- istek ---- */
/* rrux1: 4. argüman (isteğe bağlı) sec = {sure: ms (varsayılan 12000), keepalive: true → sayfa kapanırken de gider}. Üç argümanlı çağrılar aynı.
   kaux8: sec.on = giris-kapisi.js'in aynı istek için başlattığı söz (onAl); varsa fetch atılmaz, yanıt işleme ve zaman sınırı aynı
   (süre dolunca bu isteğin sinyali sözün isteğini de iptal eder). */
function istek(yolu,yontem,govde,sec){
  var h={'Accept':'application/json'},tok=tokenAl(),o={method:yontem||'GET',headers:h,credentials:'omit',cache:'no-store',mode:'cors'},z=null;
  var ms=sec&&typeof sec.sure==='number'&&isFinite(sec.sure)&&sec.sure>0?sec.sure:12000;
  var on=sec&&sec.on||null;
  if(tok)h.Authorization='Bearer '+tok;
  if(govde!==undefined){h['Content-Type']='application/json';o.body=JSON.stringify(govde)}
  if(sec&&sec.keepalive===true)o.keepalive=true;
  if(typeof AbortController==='function'){var ac=new AbortController();o.signal=ac.signal;z=zaman(function(){ac.abort()},ms)}
  if(on&&o.signal&&typeof o.signal.addEventListener==='function')o.signal.addEventListener('abort',function(){on.iptal()});
  return (on?on.p:fetch(API+yolu,o)).then(function(r){return r.text().then(function(x){var j=null;try{j=x?JSON.parse(x):{}}catch(e){j={}}
    if(!j||typeof j!=='object'||Array.isArray(j))j={veri:j};j._s=r.status;return j})})
  .catch(function(){return {error:'network',_s:0}})
  .then(function(j){if(z)clearTimeout(z);if(!(j._s>=200&&j._s<300))SON_HATA={s:j._s,e:typeof j.error==='string'?j.error:''};return j});
}
/* kaux8 (HI-1b) erken istek sözleşmesi. giris-kapisi.js <head>'in ilk eşzamanlı betiği; oturum varken kabuk isteklerini defer betikleri
   beklemeden başlatır (misafir yönlendirilir, istek çıkmaz). Hangisi: kapı etiketinin data-erken özniteliği. «me» (Stüdyo sayfaları):
   /auth/me, ust-hesap.js studyoBasla alır; /gen/quota isteğini studyo-kabuk.js kendi gövdesiyle (anon üretir, ayrı seçenekler) sorar.
   «me quota» (hesap sayfaları): /auth/me bu dosyada yokla, /gen/quota hak-cip.js sor alır. İstek alan betiğinkinin aynısı: aynı belirteç
   (/auth/me tokenAl gibi yalnız düz değer; /gen/quota hak-cip.js tok gibi), aynı Authorization, yöntem, başlık ve gövde; CSP aynı.
   window.smcOnIstek={me,quota}, her biri {p: fetch sözü, ayni(belirteç, gövde), iptal()}; yanıt gövdesini yalnız alan betik okur.
   onAl tek kullanımlık: alınca anahtar, ikisi de alınınca nesne silinir (ust-hesap.js ve hak-cip.js'teki onAl birebir aynı). Belirteç ya da
   gövde tutmazsa söz iptal edilir, null döner: istek bugünkü gibi buradan atılır. Zaman sınırı alan betiğinki (sinyal sözü de keser).
   Alınmayan söz load'da, bfcache dönüşünde (pageshow persisted) iptal edilip silinir; yeniden dene/tazeleme yolları hep yeni istek. Örnek
   kipte (yerelde #oturum da) ve api-base yoksa erken istek yok. */
function onAl(k,tok,govde){var o=window.smcOnIstek,s=o&&o[k];if(!o||typeof o!=='object')return null;
  try{delete o[k]}catch(e){o[k]=undefined}if(!o.me&&!o.quota){try{delete window.smcOnIstek}catch(e){window.smcOnIstek=undefined}}
  if(!s||!s.p||typeof s.ayni!=='function')return null;if(!s.ayni(tok,govde)){try{s.iptal()}catch(e){}return null}return s}
/* hsux3 (VE-2, HI-2): kök yalnız kodu seçer, 4 sn'de vazgeçilir (asılı kök sonsuz bekletmez) */
function ulasilir(){var o={method:'GET',credentials:'omit',cache:'no-store',mode:'no-cors'},z=null;
  if(typeof AbortController==='function'){var ac=new AbortController();o.signal=ac.signal;z=zaman(function(){ac.abort()},4000)}
  return fetch(API+'/',o).then(function(){return true},function(){return false}).then(function(v){if(z)clearTimeout(z);return v})}
/* /auth/me: 200 oturum · 401 açık · 403 origin, 404 ya da 503 not_ready kapalı (yalnız sunucu yanıtı) · diğerleri hata.
   hsux3 (VE-2, HI-2): yanıt okunamazsa (_s 0: ağ, CORS ya da 8 sn zaman aşımı) "kapalı" denmez; kök yanıt verdiyse kod timeout, vermediyse
   network, sonuç hata + Yeniden dene.
   hsux4 (asılı API'de ≤ 13 sn): /auth/me 4 sn'de yanıt vermezse kök arkada yoklanır (ulasilir, kendi 4 sn sınırı); /auth/me 8 sn'de bırakılınca
   kök sonucu hazırdır. En kötü bekleme ~8 sn (önce 8 + 4). Hızlı yanıtta (≤ 4 sn) kök hiç istenmez; CORS/ağ hatası hemen gelirse kök o an yoklanır.
   kaux8 (HI-1b): ilk (yalnız korumaliBasla'nın ilk denemesi) → giris-kapisi.js'in erken /auth/me sözü alınır; zaman sınırları ve dallar aynı.
   Yeniden dene, online toparlanması ve bfcache/sekme tazelemesi (smcOturumTazele) hep yeni istek atar. */
function yokla(ilk){
  var kok=null,zk=zaman(function(){kok=ulasilir()},4000),sec={sure:8000};
  if(ilk)sec.on=onAl('me',tokenAl());
  return istek('/auth/me','GET',undefined,sec).then(function(j){
    clearTimeout(zk);
    if(j._s===200&&j.user){sahipBak(j.user);return {d:'oturum',user:j.user}}
    if(j._s===401)return {d:'acik'};
    if((j._s===403&&j.error==='origin')||j._s===404||(j._s===503&&j.error==='not_ready'))return {d:'kapali'};
    if(j._s===0)return (kok||ulasilir()).then(function(v){return {d:'hata',kod:v?'timeout':'network'}});
    return {d:'hata',kod:j.error||String(j._s),s:j._s};
  });
}
function bolumYok(j){return j._s===404||(j._s===503&&j.error==='not_ready')}

/* ---- ekran ve bildirim ---- */
/* Faz 9: [data-boot] (boot-m) genel/gecmis ilk çizimde tek yazımla kalkar; perf: kit ölçüm etiketi */
function bootBitir(){if(SAYFA!=='genel'&&SAYFA!=='gecmis')return;var b=$('[data-boot]');if(b)b.remove()}
function perf(el,v){if(el)el.setAttribute(v?'data-ck-perf':'data-ck-perf-disla',v||'')}
/* hsux4 (HI-4, Ç7): menülü hesap sayfalarında (Kurulum, Ayarlar, Bağlantılar) ana bölüm ilk karede iskeletle görünür; tek gizli role=status
   "Yükleniyor…" (#hs-durum) sonuç ekranı açılınca boşalır. Odak gizlenen ekrandaysa (yerinde Yeniden dene) yeni ekranın başlığına geçer, body'ye düşmez. */
function ekran(ad,odak){
  var a0=d.activeElement,es=a0&&a0!==d.body&&a0.closest&&a0.closest('[data-ekran]');
  $$('[data-ekran]').forEach(function(s){s.hidden=s.getAttribute('data-ekran')!==ad});bootBitir();
  var ic=$('#icerik');if(ic)ic.removeAttribute('aria-busy');
  var yd=$('#hs-durum');if(yd)yd.textContent='';
  if(!odak&&es&&es.hidden)odak=true;
  var s=$('[data-ekran="'+ad+'"]');if(s)durumH1(s);
  if(odak){var h=s&&($('.ck-durum__baslik[tabindex="-1"]',s)||$('h1',s)||$('h2[tabindex="-1"]',s));if(h)h.focus({focusVisible:false})}
}
/* Faz 8: görünen durum ekranının (yok/kapalı/yakında/hata) başlığı sayfanın tek görünür h1'i olur.
   Yalnız düzey değişir: metin, id, sınıf, tabindex ve aria-labelledby bağı aynı kalır (CSS h1 ile h2:where(#h-…) eşit).
   C19: ck-durum ailesi bölümlerinde (yakında, hata) h1 olan sayfa başlığıdır (.ekran-bas>h2, kaynakta tek h1 kuralı); kart başlığı h2 kalır. */
function durumH1(s){
  if($('h1',s))return;var id=s.getAttribute('aria-labelledby'),h=$('.ekran-bas>h2',s)||(id&&d.getElementById(id));
  if(!h||h.tagName!=='H2'||!s.contains(h))return;
  var y=d.createElement('h1');for(var i=0;i<h.attributes.length;i++)y.setAttribute(h.attributes[i].name,h.attributes[i].value);
  while(h.firstChild)y.appendChild(h.firstChild);h.parentNode.replaceChild(y,h);
}
/* C19 A-12/1 durum ekranları ailesi (chatbot, kutuphane, genel-bakis, editor, rakip-radari; TR + EN): hata bölümü kit
   ck-durum--hata kartı; sayfa h1'i bölümde görünür kalır. Kod satırı ck-durum__kod "Kod: {HTTP} · {iç kod}" — HTTP durumu
   verilmezse son başarısız istekten (SON_HATA, aynı iç kodluysa) gelir; ağda yalnız "network". İç kod yalnız güvenli kısa ad
   (kodTemiz kalıbı), ham sunucu metni ekrana çıkmaz; güvenli olmayan ad HTTP'siz gelirse "unknown" (ağ sanılmaz). Sınır kodları
   (limit, trial_ended, plan_required) yinelemekle geçmez: kart kitin plan kilidi tonuna (ck-durum--kilit, nötr ikon, role=status)
   döner, "Yeniden dene" ve "sunucu yanıt vermedi" cümlesi gizlenir (yeni cümle yazılmaz), tek birincil var olan "Planları gör"
   bağlantısı olur (/fiyatlar, /en/pricing; fiyat metni değişmez); ikincil Genel bakış aynı kalır. Eski düzenli sayfalarda
   (sınıfsız kart) yalnız kod satırı ve ağ satırı değişir.
   Faz 12 B9: ağ hatasında tek "bağlantını kontrol et" satırı; öteki kodlarda satır kalkar.
   gbux1 (24.12): ağ hatasında kartın kendi "sunucu yanıt vermedi" cümlesi gizlenir, yalnız "Bağlantını kontrol edip yeniden dene." kalır
   (ağda sunucu yanıt vermiş sayılmaz; beş sayfada ortak: chatbot, kutuphane, genel-bakis, editor, rakip-radari). */
var SON_HATA=null,SINIR_KOD=/^(limit|trial_ended|plan_required)$/;
function hataKodu(kod,s){kod=(kod==null||kod===''||String(kod)==='0')?'network':String(kod);var ic=kod,h=s;
  if(/^\d+$/.test(kod)){h=+kod;ic=SON_HATA&&SON_HATA.s===h?SON_HATA.e:''}
  else if(h==null&&SON_HATA&&SON_HATA.e===kod)h=SON_HATA.s;
  h=+h>0?Math.floor(+h):0;if(!/^[a-z0-9_]{1,40}$/i.test(ic||''))ic='';if(!h&&!ic)ic=kod==='network'?'network':'unknown';
  return {ic:ic,metin:t('Kod: {k}',{k:h&&ic?h+' · '+ic:(h?String(h):ic)})}}
function hataSun(kod,s){var hk=$('#hata-kod');if(!hk)return;var k=hataKodu(kod,s),ag=k.ic==='network',kart=hk.closest('.ck-durum');hk.textContent=k.metin;
  var x=$('.hata-ag',hk.parentNode),m=kart&&$('.ck-durum__metin:not(.hata-ag)',kart);
  if(ag&&!x){x=el('p',kart?'ck-durum__metin hata-ag':'giris-p hata-ag',t('Bağlantını kontrol edip yeniden dene.'));if(m)m.parentNode.insertBefore(x,m.nextSibling);else hk.parentNode.insertBefore(x,hk)}
  else if(!ag&&x)x.remove();
  if(!kart)return;var sn=SINIR_KOD.test(k.ic),b=$('#hata-tekrar'),ey=$('.ck-durum__eylem',kart),pl=$('.hata-plan',kart);
  kart.classList.toggle('ck-durum--hata',!sn);kart.classList.toggle('ck-durum--kilit',sn);kart.setAttribute('role',sn?'status':'alert');if(b)b.hidden=sn;if(m)m.hidden=sn||ag;
  if(sn&&!pl&&ey)ey.insertBefore(el('a','btn btn-ana hata-plan',t('Planları gör'),{href:dil==='en'?'/en/pricing':'/fiyatlar'}),ey.firstChild);else if(!sn&&pl)pl.remove()}
function hataGoster(kod,odak,s){hataSun(kod,s);ekran('hata',odak)}
/* C19: sayfa betiği durum bölümünü kendi açıyorsa (chatbot.js ekranGoster; hataEkrani #hata-kod'a "Kod: {iç kod}" yazar) bölüm görünür
   olunca sayfa başlığı h1 olur ve kod satırı aynı biçime getirilir. Yalnız ck-durum kartlı yakında/hata bölümlerinin hidden özniteliği
   izlenir; biçimli satır yeniden işlenmez. */
function durumIzle(){if(!window.MutationObserver)return;$$('[data-ekran="yakinda"],[data-ekran="hata"]').forEach(function(s){if(!$('.ck-durum',s))return;
  new MutationObserver(function(){if(s.hidden)return;durumH1(s);var hk=$('#hata-kod',s),m=hk&&/^(?:Kod|Code):\s*(\S+)$/.exec(hk.textContent.trim());if(m)hataSun(m[1])}).observe(s,{attributes:true,attributeFilter:['hidden']})})}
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
  /* Faz 12: ckHata.metinKod varsa 401/429/422 için ortak insan metni (+Kod) */
  if(H&&H.metinKod&&/^\d+$/.test(k))bildir(H.metinKod(+k,t(temel),dil),tur||'hata');
  else if(H&&H.metin&&/^\d+$/.test(k))bildir(H.metin(+k,t(temel),dil),tur||'hata');
  else bildir(temel+' (Kod: {k})',tur||'hata',{k:k})}
function tekrarDugme(){
  var n=$('#not p'),b=sonDugme;sonDugme=null;if(!n||!b||!b.isConnected||bosMu(b))return;
  var x=el('button','btn btn-cizgi btn-kucuk',t('Yeniden dene'),{type:'button','data-odak-yenile':''});
  x.addEventListener('click',function(){if(b.isConnected)b.focus();bildir('');if(b.type==='submit'&&b.form){if(b.form.requestSubmit)b.form.requestSubmit(b);else b.click()}else b.click()});
  n.appendChild(d.createTextNode(' '));n.appendChild(x);
}
function genelHata(j){
  if(j._s===0){bildir('Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene. (Kod: {k})','hata',{k:'network'});tekrarDugme();return}
  if(j._s===403&&j.error==='origin'){ekran('kapali',true);return}
  if(j._s===403&&j.error==='email_unverified'){dogrulaUyar();return}
  if(j._s===403&&j.error==='forbidden'){izinYok();return}
  if(j._s===401&&KORUMALI&&j.error!=='invalid'){oturumBitti();return}
  if(j._s===429){kodluBildir('Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden dene.',429);return}
  if(bolumYok(j)){bildir('Bu bölüm yakında.','uyari');return}
  /* Faz 12 B5: alan eşlenirse eski metin + alan işareti/odak; eşlenmezse genel "sunucu geçersiz buldu" metni. Bildirim önce yazılır, odak sonra alana */
  if(j._s===422){var ak=alanBul(j);kodluBildir(ak?'İstek işlenemedi. Girdiklerini kontrol edip yeniden dene.':'Sunucu bu isteği geçersiz buldu. Girdiklerini kontrol edip yeniden dene.',kodTemiz(j));alan422(j,ak);return}
  /* Faz 12: düz 401 "Oturumun sona erdi" metnine döner; aynı isteği yinelemek işe yaramaz, "Tekrar dene" eklenmez */
  var kt=kodTemiz(j);kodluBildir('Bir sorun oldu. Biraz sonra yeniden dene.',kt);if(kt!=='401')tekrarDugme();
}
/* 422: aynı girdiyi yeniden göndermek işe yaramaz, "Tekrar dene" yok. Kod (j.field ya da j.error) az önce biten formun
   bir alanına eşlenirse alan aria-invalid + alt hata metni alır ve odak oraya gider; eşlenmezse yalnız sayfa bildirimi. */
var ALAN422={email:'input[type=email]',password:'input[type=password]',missing:'input[type=password]',name:'input[autocomplete=name]'};
/* alanBul: 422 kodunun eşlendiği, az önce biten formdaki (açık diyalogdaki) alan; yoksa null. alan422 true/false döner (alan işaretlendi mi) */
function alanBul(j){
  var b=sonForm,f=b&&b.form;if(!f)return null;
  var k=[j.field,j.error].filter(function(x){return typeof x==='string'&&ALAN422[x]})[0],a=k&&$(ALAN422[k],f);
  var dl=a&&a.closest('dialog');return (!a||!a.id||(dl&&!dl.open))?null:a;
}
function alan422(j,a){
  /* sonForm diyalog içindeki düğmeyi de tutar (422'de alan işaretlenir, yeniden gönderilmez); kapanmış diyalogdaki alana odak verilmez */
  if(a===undefined)a=alanBul(j);sonForm=null;sonDugme=null;if(!a)return false;
  hataYaz(a,'Bu alanı kontrol et.');if(a.getAttribute('aria-invalid')!=='true')a.setAttribute('aria-invalid','true');a.focus();return true;
}
/* izin yok: bu hesapla yapılamayan işlem (403 forbidden) */
function izinYok(){bildir('Bu işlem için yetkin yok. Hesap sahibine ya da yöneticine danış. (Kod: {k})','uyari',{k:'forbidden'})}
/* ücretli uç doğrulanmamış smc hesabına 403 email_unverified döner; uyarıda Ayarlar bağlantısı (yeniden gönderme orada).
   kaux7 (OZ-3, OZ-1.2): metin "Ayarlar sayfası" (ust-hesap.js uyarısıyla aynı dize), bağlantı doğrudan doğrulama kutusuna (#a-dogrula, dogrulaOdak) */
function dogrulaUyar(){bildir('Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','uyari');var n=$('#not p');if(n&&SAYFA!=='ayarlar'){n.appendChild(d.createTextNode(' '));n.appendChild(el('a','bag',t('Ayarlar sayfasına git'),{href:yol('ayarlar')+'#a-dogrula'}))}}
/* Faz 4: meşgul düğme etiketini KORUR (metin değişmez, genişlik oynamaz); durum ekran okuyucuya ayrı, görünmez canlı bölgeden duyurulur */
/* Faz 12 B7: ortak window.ckDuyur (yalnız son metin); yoksa yerel bölge, önceki zamanlayıcı iptal edilir (en çok bir bekleyen yazım) */
var mesgulZ=0;
function mesgulDuyur(tr){var m=tr?t(tr):'',D=window.ckDuyur;if(D){D(m);return}
  var s=$('#mesgul-duyuru');if(!s){s=el('span','sr','',{id:'mesgul-duyuru',role:'status'});d.body.appendChild(s)}clearTimeout(mesgulZ);mesgulZ=zaman(function(){mesgulZ=0;s.textContent=m},30)}
function mesgul(b,tr){sonDugme=null;sonForm=null;b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');mesgulDuyur(tr);return function(){b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled');mesgulDuyur('');sonForm=b;if(!b.closest('dialog'))sonDugme=b;zaman(function(){if(sonDugme===b)sonDugme=null;if(sonForm===b)sonForm=null},0)}}
function bosMu(b){return b.getAttribute('aria-busy')==='true'||b.getAttribute('aria-disabled')==='true'}
/* Faz 12 B6: hata varken <id>-hata alana aria-describedby ile bağlanır (bir kez; data-ck-db işareti). Temizlenince yalnız JS'in eklediği
   belirteç kalkar; HTML'deki önceden var olan describedby korunur */
function hataYaz(inp,tr){var h=$('#'+inp.id+'-hata');if(!h)return;var db=(inp.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean),i=db.indexOf(h.id);
  if(tr){inp.setAttribute('aria-invalid','true');h.textContent=t(tr);if(i<0){db.push(h.id);inp.setAttribute('aria-describedby',db.join(' '));inp.setAttribute('data-ck-db','1')}}
  else{inp.removeAttribute('aria-invalid');h.textContent='';if(inp.hasAttribute('data-ck-db')){if(i>=0)db.splice(i,1);if(db.length)inp.setAttribute('aria-describedby',db.join(' '));else inp.removeAttribute('aria-describedby');inp.removeAttribute('data-ck-db')}}}
/* hsux8: kural tek yerde; epostaHata yazmadan sınar (kayıt hata özetinin sessiz sayımı da bunu kullanır) */
function epostaHata(v){v=String(v||'').trim();return !v?'E-postanı yaz.':(EPOSTA.test(v)&&v.length<=254)?'':'Geçerli bir e-posta yaz, örneğin ad@sirket.com.'}
function epostaBak(i){hataYaz(i,epostaHata(i.value));return !i.hasAttribute('aria-invalid')}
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
/* hsux3 GÜVENLİK: form ilk karede görünür; gönder düğmesi HTML'de disabled başlar (form method="post"), submit işleyicisi bağlanınca açılır.
   Betik yoksa Enter ile örtük gönderim olmaz, şifre adrese yazılmaz. */
function girisKur(){
  var f=$('#f-giris');if(!f)return;var gb=$('[type=submit]',f);perf(gb,'form');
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
  if(gb)gb.disabled=false;
}

/* ---- kayıt ---- */
/* ---- üyelik durumu (A11-2): data-uyelik="bekle|acik|kapali" öğeleri /auth durumuna göre görünür ---- */
function uyelikDurum(s){$$('[data-uyelik]').forEach(function(x){x.hidden=x.getAttribute('data-uyelik').split(' ').indexOf(s)<0})}
/* gönderimde üyelik kapalı (503 not_ready) ya da uç yok (404): açılıştaki gibi 'kapalı' ekranına geç, form yeniden gönderilmesin */
function uyelikKapali(){uyelikDurum('kapali');bildir('');ekran('kapali',true)}

/* ---- oturum açan yanıtlar: kayıt ve şifre yenileme jetonu + yerel sahip etiketi burada yazılır (tembel hesap-giris.js çağırır) ---- */
function kayitOturum(j){tokenYaz(j.token,false);sahipBak(j.user);notBirak('Hesabın açıldı. Şimdi marka sesini tanıt.','ok');location.assign(rEk(yol('kurulum')))}
function yenileOturum(j){tokenYaz(j.token,false);sahipBak(j.user);notBirak('Şifren yenilendi.','ok');location.assign(yol('genel'))}

/* ---- veri indirme (izin listesi burada kalır; Ayarlar modülü C.indirKur ile bağlar) ---- */
/* hsux7 (HI-12 madde 4): dosya girintisiz yazılır (büyük hesapta ikinci girintili stringify ~1,5 kat yer ve ana iş parçacığı yükü); içerik aynı */
function indir(veri,ad){try{var u=URL.createObjectURL(new Blob([JSON.stringify(veri)],{type:'application/json'})),a=el('a',null,null,{href:u,download:ad});d.body.appendChild(a);a.click();a.remove();zaman(function(){URL.revokeObjectURL(u)},1000);return true}catch(e){return false}}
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
  /* hsux7 (HI-12 madde 1): büyük hesapta dışa aktarma yavaş ağda 12 sn'yi geçebilir; sunucu işini bitirirken istemci "network" demesin */
  istek('/app/export',undefined,undefined,{sure:60000}).then(function(j){
    bitir();
    if(j._s===200){delete j._s;j.this_browser=buTarayici();if(indir(j,'smc-verilerim.json'))bildir('Verilerin JSON dosyası olarak indirildi.','ok');else bildir('Dosya indirilemedi. Başka bir tarayıcıda yeniden dene.','hata');return}
    genelHata(j);
  });
})})}

/* ---- Faz 11: tembel bölümler. Kayıt/şifre/doğrulama (hesap-giris.js), Ayarlar (hesap-ayar.js) ve Marka sesi (hesap-kurulum.js)
   yalnız kendi sayfalarında import edilir. Modül kendini window.ckModul[ad]={kur:fn(C)} ile açar; kur bir kez çağrılır, döneni MODS'ta.
   Yükleyici çağrı anında seçilir: window.ckModulAl (panel.js) yoksa yerel import (yeniden denemede &r=n, başarısız modül önbelleği atlanır; ilk deneme yerelse sonrakiler de yerel kalır).
   Hata: bölüm gizlenir, yerine "Bu bölüm yüklenemedi. (Kod: module_load)" + Tekrar dene (ckModulHata → ckHata.satir → yerel satır). ---- */
/* hsux4 (HI-3): jeton varken sayfa isteği /auth/me ile aynı anda başlar (korumaliBasla → onBasla). Kurulum: /app/voice; Bağlantılar: (finish →)
   /app/connections. Söz bir kez tüketilir (C.on.voice / baglarYukle sıfırlar); /auth/me oturum vermezse atılır. Her uç Bearer'ı kendi doğrular. */
var ON={voice:null,bag:null};
var MV={'hesap-giris.js':'f10','hesap-ayar.js':'f18','hesap-kurulum.js':'f7'},MOD={},MODS={},MOD_N={},MOD_YEREL={},TS_ISTE=false;
var C={$$:$$,$:$,el:el,t:t,dil:dil,ORNEK:ORNEK,T0:T0,sayi:sayi,perf:perf,hataYaz:hataYaz,epostaBak:epostaBak,epostaHata:epostaHata,ilkHata:ilkHata,bildir:bildir,bosMu:bosMu,mesgul:mesgul,zaman:zaman,notBirak:notBirak,gitYol:gitYol,rEk:rEk,yol:yol,donusR:donusR,istek:istek,tokenYaz:tokenYaz,tokenSil:tokenSil,sahipBak:sahipBak,bolumYok:bolumYok,uyelikKapali:uyelikKapali,genelHata:genelHata,adresTemizle:adresTemizle,ekran:ekran,hataGoster:hataGoster,oturumBitti:oturumBitti,dlgAc:dlgAc,koru:koru,yerelTemizle:yerelTemizle,depo:depo,tonAd:tonAd,tarih:tarih,tokenAl:tokenAl,hesapIsaret:hesapIsaret,
  indirKur:indirKur,kayitOturum:kayitOturum,yenileOturum:yenileOturum,
  kullanici:function(){return KULLANICI},taslak:function(){return TASLAK},tekrar:function(f){TEKRAR=f},on:ON,
  en:function(o){for(var k in o)if(Object.prototype.hasOwnProperty.call(o,k)&&!Object.prototype.hasOwnProperty.call(EN,k))EN[k]=o[k]}};
/* modül hazır olunca, sayfa o ana dek istediyse: Turnstile çizimi (kayıt) ve doğrulama rozeti (ayarlar) */
var MOD_HAZIR={'hesap-giris.js':function(m){if(TS_ISTE)m.tsYukle()},'hesap-ayar.js':function(m){if(KULLANICI){m.dogrulaDurum();dogrulaOdak();ayUstHazir()}}};
function modul(ad){
  if(MOD[ad])return MOD[ad];
  var n=MOD_N[ad]=(MOD_N[ad]||0)+1,Y=(!MOD_YEREL[ad]&&window.ckModulAl)||function(a,v){MOD_YEREL[ad]=1;return import('/assets/'+a+'?v='+v+(n>1?'&r='+n:''))};
  MOD[ad]=Promise.resolve().then(function(){return Y(ad,MV[ad])}).then(function(){
    if(MODS[ad])return MODS[ad];
    var x=window.ckModul&&window.ckModul[ad.replace(/\.js$/,'')];if(!x||typeof x.kur!=='function')throw new Error('module_load');
    modGizliAc();var r=MODS[ad]=x.kur(C)||{};if(MOD_HAZIR[ad])MOD_HAZIR[ad](r);return r});
  /* ek3 inceleme 3: hesap-ayar.js gelmezse doğrulama kutusu çizilmez; kabuk ipucuyla ayrılan yer bırakılır (ust-hesap.js smcAyarYer, kutusuz çağrı) */
  MOD[ad].catch(function(){delete MOD[ad];if(ad==='hesap-ayar.js')try{if(typeof window.smcAyarYer==='function')window.smcAyarYer(null)}catch(x){}});
  return MOD[ad];
}
/* kap içinde hata satırı; gizle: yüklenene dek gizlenen (o an görünür) öğeler, modül kurulmadan hemen önce açılır (modGizliAc);
   sonra(m): yeniden deneme başarılıysa. Odak satırdaysa başarıda ilk alana/başlığa, yeni hatada yeni Tekrar dene'ye gider. */
function modGizliAc(){$$('[data-mod-gizli]').forEach(function(x){x.hidden=false;x.removeAttribute('data-mod-gizli')})}
function modHata(ad,kap,gizle,sonra){
  if(!kap)return null;
  (gizle||[]).forEach(function(x){if(x&&!x.hidden){x.hidden=true;x.setAttribute('data-mod-gizli','')}});
  function tekrar(){var a=d.activeElement,ic=!a||a===d.body||!a.isConnected||kap.contains(a);
    return modul(ad).then(function(m){if(sonra)sonra(m);
      if(ic)odakVer((gizle||[]).map(function(x){return x&&$('input:not([type=hidden]),select,textarea',x)}).filter(Boolean).concat(['[data-ekran]:not([hidden]) h1','h1']))},
    function(){var p=modHata(ad,kap,gizle,sonra),b=p&&p.querySelector&&$('button',p);if(ic&&b)b.focus()})}
  var H=window.ckModulHata,CH=window.ckHata;
  if(typeof H==='function')return H(kap,tekrar);
  if(CH&&typeof CH.satir==='function')return CH.satir(kap,{mesaj:t('Bu bölüm yüklenemedi.'),kod:'module_load',tekrar:tekrar,dil:dil});
  var p=$(':scope>.ck-hata-satir',kap)||el('p','ck-hata ck-hata-satir',null,{role:'alert'});p.textContent='';
  p.appendChild(el('span',null,t('Bu bölüm yüklenemedi.')+(dil==='en'?' (Code: ':' (Kod: ')+'module_load)'));p.appendChild(d.createTextNode(' '));
  var bt=el('button','btn btn-cizgi btn-kucuk',t('Yeniden dene'),{type:'button'});
  bt.addEventListener('click',function(){if(p.parentNode)p.parentNode.removeChild(p);tekrar()});
  p.appendChild(bt);if(p.parentNode!==kap)kap.appendChild(p);return p;
}
/* form bölümünün hata kabı: formun hemen önüne bir kez eklenen kap (HTML değişmez) */
function modKap(f){if(!f)return null;var k=f.previousElementSibling;if(k&&k.hasAttribute('data-mod-hata'))return k;k=el('div',null,null,{'data-mod-hata':''});f.parentNode.insertBefore(k,f);return k}
/* kayıt/şifre formları: modül gelmeden gönderim yerel isteğe düşmesin; bekletilir, hazır olunca bir kez gönderilir.
   hsux3 (inceleme 3): HTML'de disabled başlayan gönder düğmesi bu bekletme işleyicisi (preventDefault) bağlanınca açılır; modül gecikse de
   Enter/tık sessizce yok sayılmaz, düğme gri→amber yanıp sönmez. Form o arada gizlendiyse (kapalı ekranı, geçersiz bağlantı) gönderilmez. */
var GIRIS_FORM={kayit:'#f-kayit','sifre-unuttum':'#f-sifre','sifre-yenile':'#f-sifre-yeni'};
function modBasla(){
  var ad=SAYFA==='ayarlar'?'hesap-ayar.js':SAYFA==='kurulum'?'hesap-kurulum.js':(GIRIS_FORM[SAYFA]||SAYFA==='eposta-dogrula')?'hesap-giris.js':'';
  if(SAYFA==='giris')window.addEventListener('load',function(){var Y=window.ckYukle;if(Y&&Y.on){if(Y.MOD_V&&!Y.MOD_V['hesap-giris.js'])Y.MOD_V['hesap-giris.js']=MV['hesap-giris.js'];Y.on('hesap-giris.js')}});
  if(!ad)return;
  var f=GIRIS_FORM[SAYFA]&&$(GIRIS_FORM[SAYFA]),bekle=false;
  if(f){f.addEventListener('submit',function(e){if(MODS[ad])return;e.preventDefault();bekle=true});var gb=$('[type=submit]',f);if(gb)gb.disabled=false}
  modul(ad).then(function(){if(f&&bekle){bekle=false;if(f.requestSubmit&&!f.closest('[hidden]'))f.requestSubmit()}},function(){
    if(f)modHata(ad,modKap(f),[f]);
    else if(ad==='hesap-ayar.js'){modHata(ad,$('.ayar .ekran-bas')||$('#icerik'));ayUstHazir()} /* hsux11: abonelik özeti çizilemez, Plan beklemez */
    /* kurulum ve e-posta doğrulama hatası oturum/ekran akışında gösterilir (kurulumBasla, acikBasla) */
  });
}
function kurulumBasla(){
  modul('hesap-kurulum.js').then(function(m){m.kurulumYukle()},function(){
    ekran('ana');var f=$('#f-kurulum');modHata('hesap-kurulum.js',modKap(f),[f,$('.adimlar')],function(m){m.kurulumYukle()})});
}
function dogrulaYukle(){
  modul('hesap-giris.js').then(function(m){m.dogrulaBasla()},function(){
    TEKRAR=function(son){modul('hesap-giris.js').then(function(m){if(son)son();m.dogrulaBasla()},function(){if(son)son();dogrulaYukle()})};
    hataGoster('module_load')});
}
function tsBasla(){TS_ISTE=true;var m=MODS['hesap-giris.js'];if(m)m.tsYukle()}
/* kaux7 inceleme #1: odak #a-dogrula kutusunun kendisindeyken (dogrulaOdak) adres doğrulanır ve tazeleme kutuyu gizlerse odak, kutudaki düğmedeki
   kuralla aynı yere (hesap-ayar.js dogrulaDurum) Profil'in kalan eylemi "E-postayı değiştir"e döner; başlığa düşmez. */
function ayarDogrula(){var m=MODS['hesap-ayar.js'];if(m){var k=$('#a-dogrula'),kOdak=!!k&&d.activeElement===k;m.dogrulaDurum();
  if(kOdak&&k.hidden){var y=$('#eposta-degis-ac');if(y)y.focus()}dogrulaOdak();ayUstHazir()}}
/* kaux7 (OZ-1.2): doğrulama uyarısının bağlantısı (ust-hesap.js dogrulaUyari, dogrulaUyar) Ayarlar'a #a-dogrula ile gelir. Kutu ilk kez çizilince
   (hesap-ayar.js dogrulaDurum: modül ve kullanıcı hazır) görünürse odak bir kez kutuya geçer (tabindex=-1, kaydırarak): okuyucu cümleyi okur,
   Tab "Doğrulama e-postasını yeniden gönder"e gider. Kutu gizliyse (adres doğrulanmış) ya da başka sekme açıksa odak yerinde kalır; sonraki
   çizimler (sekme dönüşü tazelemesi) odağı çekmez. Kutunun metni değişmez. */
var DOGRULA_ODAK=false;
function dogrulaOdak(){
  if(DOGRULA_ODAK||SAYFA!=='ayarlar')return;DOGRULA_ODAK=true;
  if(location.hash.slice(1).split('&').indexOf('a-dogrula')<0)return;
  var k=$('#a-dogrula');if(!k||k.hidden||!k.getClientRects().length||k.closest('[hidden],[inert]'))return;
  if(!k.hasAttribute('tabindex'))k.setAttribute('tabindex','-1');try{k.focus()}catch(e){}
}

/* ---- oturumlu kabuk ---- */
var KULLANICI=null;
/* kaux3 (UX-2): üst çubuktaki hesap kutusu ([data-oturum]) oturumla açılır; /auth/me hata ya da kapalı yanıtında da açılır (menuAc):
   kimlik satırı boş kalır (studyo.css boş menü başını gizler), avatar genel ikon; Tema, English, yasal satır ve "Çıkış yap" çalışır.
   Kutunun hidden özniteliği HTML'de kalır (panel.js açılış perdesi onu izler, N1). Kit [hidden]'ı katmanlı !important ile gizlediğinden
   yer CSS ile tutulamaz: kutu gizliyken yanında aynı düğmenin inert, aria-hidden, görünmez kopyası (.st-hesap-yer) durur; kutu açılınca
   kalkar. Yavaş oturumda hap ve arama kutusu kaymaz. */
function menuYerTut(){
  var o=$('.st-ust [data-oturum]'),b=o&&$('.st-hesap-d',o);if(!o||!o.hidden||!b||!o.parentNode||$('.st-hesap-yer'))return;
  var g=d.createElement('div'),c=b.cloneNode(true);g.className='st-hesap-k st-hesap-yer';g.setAttribute('aria-hidden','true');g.setAttribute('inert','');
  ['id','aria-expanded','aria-controls','aria-label','aria-describedby'].forEach(function(a){c.removeAttribute(a)});c.setAttribute('tabindex','-1');
  g.appendChild(c);o.parentNode.insertBefore(g,o.nextSibling);
}
function menuAc(){$$('[data-oturum]').forEach(function(x){x.hidden=false});var g=$('.st-hesap-yer');if(g&&g.parentNode)g.parentNode.removeChild(g)}
function oturumKur(u){
  KULLANICI=u||{};
  menuAc();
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
  /* hsux4: Ayarlar'da kullanıcıya bağlı bölümler (Hesap, AI etiketi, Oturum, Verilerin, Hesabı sil) /auth/me gelene dek aria-busy + inert (boş
     kullanıcıyla e-posta değişikliği, yanlış tercih gösterimi, oturum bilinmeden çıkış/indirme/silme olmaz); kullanıcı gelince açılır */
  $$('[data-hs-bekle]').forEach(function(x){x.removeAttribute('data-hs-bekle');x.removeAttribute('aria-busy');x.removeAttribute('inert')});
  /* T6 + S4: Yönetim bağlantısı ve plan satırı tek yerde, ust-hesap.js'te (menuUye); kullanıcı oraya smcUye + 'smc-uye' ile verilir */
  window.smcUye=KULLANICI;try{d.dispatchEvent(new CustomEvent('smc-uye',{detail:KULLANICI}))}catch(e){}
  ayarDogrula();
}
/* D: çıkışta, hesap silmede ve oturum bitince bu cihazdaki kullanıcıya ait kayıtlar silinir (son sonuç, süren blog, yerel medya
   yedeği, ses seçimi ve yerel marka sesi, kurgu taslakları, görsel ayarları, aktarılan konu/kanca, sahip etiketi). Tema, dil,
   çerez, ray, anonim kimlik ve sohbet kutusu kayıtları kalır. tokenSil'e bağlanmaz: girişte de çağrılır, misafirin işini silerdi.
   ust-hesap.js aynı listeyi kullanır; ikisi birlikte değişir. ek3: kabuk ipucu (smc-kabuk-ipucu; ust-hesap.js yazar, theme.js okur) da silinir */
var YEREL_ON=['studyo-son-','studyo-bekleyen-','studyo-medya-','smc-gorsel-'],YEREL_TAM=['smc-ses-secim','smc-ses-v1','smc-kurgu-video','smc-kurgu-gorsel','smc-konu','studyo-konu','studyo-kanca','smc-yerel-sahip','smc-kabuk-ipucu','studyo-li-donus','smc-benzer','smc-aivideo','smc-kutuphane','smc-editor','smc-viralpro','smc-avpt','smc-rehber'];
function yerelTemizle(){['l','s'].forEach(function(k){try{var s=depo(k);if(!s)return;var sil=[];
  for(var i=0;i<s.length;i++){var a=s.key(i);if(typeof a==='string'&&(YEREL_TAM.indexOf(a)>=0||YEREL_ON.some(function(o){return a.indexOf(o)===0})))sil.push(a)}
  sil.forEach(function(a){try{s.removeItem(a)}catch(e){}})}catch(e){}});
  /* LinkedIn medya ekleri (studyo-linkedin.js / studyo-kurgu.js): dosyalar IndexedDB 'smc-ek' içinde durur */
  try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-ek')}catch(e){}
  /* AI Video taslakları (aivideo.js): IndexedDB 'smc-aivideo-taslak'; açık bağlantı onversionchange ile kapanır */
  try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-aivideo-taslak')}catch(e){}}
/* sahip etiketi: localStorage 'smc-yerel-sahip' = kullanıcı id (metin). /auth/me 200'de ve giriş/kayıt/şifre yanıtında bakılır:
   başka hesabın etiketi varsa önce yerel kayıtlar silinir; etiket yoksa misafir işi korunur. Sonra bu hesabın id'si yazılır.
   hsux1: aynı anda kapı işareti (hesapIsaret) yazılır; oturumu bu cihazda hâlâ açık olan eski kullanıcı da işaret alır. */
var SAHIP='smc-yerel-sahip',SAHIP_ID=null;
function sahipBak(u){if(!u||u.id==null)return;var id=String(u.id);SAHIP_ID=id;gbDenemeKullanici(u);hesapIsaret(true);try{var s=depo('l');if(!s)return;var e=s.getItem(SAHIP);if(e===id)return;if(e)yerelTemizle();s.setItem(SAHIP,id)}catch(e){}}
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
/* hsux7 (UX-18, H-8): Ayarlar › Oturum'daki "Bu cihazdan çıkış yap" (button[data-cikis]) hesap menüsündeki #cikis ile aynı işi yapar.
   kaux2 (GÜV-1): giriş sayfasına location.replace ile gidilir; çıkış yapılan sayfa geçmişte kalmaz, geri tuşu ona dönmez
   (daha önceki sayfalar için ust-hesap.js pageshow dinleyicisi) */
function cikisKur(){$$('#cikis,button[data-cikis]').forEach(function(b){perf(b);b.addEventListener('click',function(){
  if(bosMu(b))return;
  if(ORNEK){yerelTemizle();notBirak('Çıkış yaptın.','ok');gitYol(yol('giris'));return}
  var bitir=mesgul(b,'Çıkış yapılıyor…');
  istek('/auth/logout','POST',{}).then(function(){bitir();tokenSil();yerelTemizle();notBirak('Çıkış yaptın.','ok');location.replace(yol('giris'))});
})});
  /* Bütün oturumlar sunucuda silinir (POST /auth/logout-all); 401 = oturum zaten yok, yine yerelden çıkılır */
  var tum=$('#cikis-tum');perf(tum);if(tum)tum.addEventListener('click',function(){
    if(bosMu(tum))return;
    if(ORNEK){yerelTemizle();notBirak('Tüm cihazlardan çıkış yaptın.','ok');gitYol(yol('giris'));return}
    var bitir=mesgul(tum,'Tüm cihazlardan çıkılıyor…');
    istek('/auth/logout-all','POST',{}).then(function(j){bitir();
      if(j._s!==200&&j._s!==401){genelHata(j);return}
      tokenSil();yerelTemizle();notBirak('Tüm cihazlardan çıkış yaptın.','ok');location.replace(yol('giris'))});
  })}

/* ---- kurulum: marka sesi (bölüm hesap-kurulum.js'te; ton adı geçmiş listesinde de kullanılır) ---- */
function tonAd(k){return t(TON[k]||k)}

/* ---- bağlantılar ---- */
/* Kart: platform ikonu, durum çipi (Bağlı / Bağlı değil / Yakında), neden bağlanır, Pro rozeti + Planlar bağlantısı.
   Uçlar aynı: /app/connections, /app/connect (OAuth başlangıcı), /app/connect/finish, /app/disconnect. */
/* hsux6 (UX-22): "Yakında" (izin, hazir, kapali) nötr — kullanıcının yapacağı bir şey yok; taken hata (bağlanamadı); koptu/yenile uyarı kalır */
var ROZET={bagli:['rozet rozet-ok','Bağlı'],yok:['rozet rozet-notr','Bağlı değil'],yenile:['rozet rozet-uyari','Yetki yenilenmeli'],izin:['rozet rozet-notr','Yakında'],hazir:['rozet rozet-notr','Yakında'],kapali:['rozet rozet-notr','Yakında'],taken:['rozet rozet-hata','Bağlanamadı'],bekliyor:['rozet rozet-bilgi','Bağlanıyor'],koptu:['rozet rozet-uyari','Bağlantı koptu']};
var YAKINDA={izin:1,hazir:1,kapali:1};
var SVGNS='http://www.w3.org/2000/svg';
/* sade çizgi ikonlar; marka logosu dosyası yok */
var PIKON={linkedin:[['rect',{x:3,y:3,width:18,height:18,rx:3}],['path',{d:'M8 10.5V17M8 7.25v.01M12 17v-6.5M12 13.5a2.5 2.5 0 0 1 5 0V17'}]],
  instagram:[['rect',{x:3,y:3,width:18,height:18,rx:5}],['circle',{cx:12,cy:12,r:4}],['path',{d:'M17.5 6.5v.01'}]],
  tiktok:[['path',{d:'M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5'}],['path',{d:'M14 4c.5 2.5 2.5 4 5 4'}]],
  youtube:[['rect',{x:2.5,y:5.5,width:19,height:13,rx:4}],['path',{d:'M10 9.5v5l4.5-2.5z'}]]};
/* Bağlantı kartları: TikTok yalnız sunucu yayın kapısını açık dediğinde (izin.yayin.acik) ya da hesap bağlıyken çizilir;
   YouTube bağlanabilir (available) ya da bağlı/hatalı satır geldiğinde hep çizilir (okuma için de bağlanır), yayın izni ayrı (baglarGetir) */
var BAGAD={linkedin:'LinkedIn',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube'},bagP=['linkedin','instagram'];
function ikonYap(parca){var v=d.createElementNS(SVGNS,'svg');v.setAttribute('class','ikon');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');v.setAttribute('focusable','false');
  parca.forEach(function(x){var e=d.createElementNS(SVGNS,x[0]);Object.keys(x[1]).forEach(function(k){e.setAttribute(k,String(x[1][k]))});v.appendChild(e)});return v}
var bag={},koparP=null;
/* hsux12: "Son eşitleme" anı — sunucu last_sync_at gönderiyorsa (0061; yalnız biten senkron turu yazar) o, null ise bu bağlantı henüz hiç
   eşitlenmedi (satır çıkmaz); alan hiç yoksa (eski sunucu ya da göç uygulanmamış) bugünkü gibi updated_at */
function sonEsitleme(r){return 'last_sync_at' in r?r.last_sync_at||null:r.updated_at||null}
function bagDurum(p,r,kapali){
  if(!r)return {s:kapali?'kapali':'hazir'};
  var kul=r.handle||r.label||'';
  if(r.status==='connected')return {s:'bagli',kul:kul,tarih:r.connected_at||r.updated_at,es:sonEsitleme(r),izin:r.izin||null};
  /* hsux6 (VE-3, UX-24; Ç2): sync = son eşitleme geçici olarak olmadı, sunucu kendisi yeniden dener → hesap bağlı (esit: tek soluk satır, düzeltme eylemi yok;
     izinler bağlı karttaki gibi kalır — inceleme B1: geçici hatada "paylaşım izni verildi" satırı kaybolmaz);
     account_changed = koptu kalıbı (reauth_required gibi, kod Ayrıntılar'da); neden yoksa (eski kayıt) bugünkü "Yetki yenilenmeli" */
  if(r.status==='error'&&r.reason==='sync')return {s:'bagli',kul:kul,tarih:r.connected_at||r.updated_at,es:sonEsitleme(r),izin:r.izin||null,esit:true};
  if(r.status==='error')return {s:'yenile',kul:kul,tarih:r.connected_at||r.updated_at,es:r.updated_at||null,neden:r.reason==='reauth_required'||r.reason==='account_changed'?'reauth':null,kod:r.reason==='account_changed'?'account_changed':r.reason==='reauth_required'?'reauth_required':null};
  if(r.status==='available')return {s:'yok'};
  if(p==='instagram'&&(r.status==='not_configured'||r.status==='review'||r.status==='no_api'))return {s:'izin'};
  return {s:'hazir'};
}
function bagCiz(){
  var kap=$('#baglar');kap.textContent='';kap.removeAttribute('aria-busy');
  /* hsux6 (OZ-9) → hsux10 (UX-21): görünüm sırası — 0 sorunlu (koptu, account_changed, eski "yenile", taken) → 1 bağlanabilir → 2 bağlı → 3 "Yakında".
     Yalnız görünüm: veri ve bagP (Genel bakış satırları) aynı; grup içinde bagP sırası. Yönlendirilen kart (bekliyor) önceki durumunun yerinde
     kalır (o; "Paylaşım izni ver"e basılan bağlı kart yerinden oynamaz) */
  var grup=function(p){var B=bag[p]||{s:'hazir'},s=B.s==='bekliyor'?(B.o||'yok'):B.s;return s==='yenile'||s==='taken'?0:s==='yok'?1:s==='bagli'?2:3},
    sira=[0,1,2,3].reduce(function(a,g){return a.concat(bagP.filter(function(p){return grup(p)===g}))},[]);
  /* hsux6 (UX-20, OZ-9, H-4, K7): sayfanın tek birincili (.btn-ana + data-birincil, panel.js) — 1) Meta dışı ilk kopmuş kartın "Yeniden bağla"sı,
     2) yoksa Meta dışı ilk bağlanabilir kartın "Bağla"sı (yönlendirilirken de aynı kartta kalır), 3) yoksa birincil yok. Faz 8'de "Planları gör"
     birincildi; artık hiç işaret almaz (metni ve yeri aynı). Instagram (Meta) düğmeleri .btn-ink kalır. İnceleme B8: kopmuş bir hesap varken
     (Instagram dahil) acil iş yeniden bağlamak, "Bağla" amber olmaz. İnceleme B7: yönlendirme sırasında (bekliyor) amber yalnız "Bağla"dan
     gelen kartta kalır; bağlı karttan "Paylaşım izni ver" ile gelen kart amber olmaz (o = önceki durum, baglan). */
  var md=sira.filter(function(p){return p!=='instagram'}),koptuP=md.filter(function(p){return bagKoptu(bag[p])})[0]||null,koptuVar=sira.some(function(p){return bagKoptu(bag[p])}),
    baglaP=koptuVar?null:(md.filter(function(p){var B=bag[p]||{};return B.s==='yok'||(B.s==='bekliyor'&&B.o==='yok')})[0]||null);
  sira.forEach(function(p){
    var B=bag[p]||{s:'hazir'},s=B.s,ad=BAGAD[p],k=el('article','sheet bag-kart'+(s==='taken'?' sheet-hata':''),null,{'aria-labelledby':'bk-'+p,'aria-describedby':'bn-'+p+(YAKINDA[s]?' izin-'+p:'')});
    var bas=el('div','bag-bas'),sim=el('span','bag-simge bag-simge-'+p);sim.appendChild(ikonYap(PIKON[p]));bas.appendChild(sim);
    var adK=el('div','bag-ad-k');adK.appendChild(el('h2','bag-ad',ad,{id:'bk-'+p,tabindex:'-1'}));adK.appendChild(el('span','rozet rozet-bilgi pl-et pl-et-pro','Pro'));bas.appendChild(adK);
    var rz=rozetOf(B);bas.appendChild(el('span',rz[0],t(rz[1])));k.appendChild(bas);
    /* hsux10 (UX-21, VE-15): hesabı olan kartta (bağlı, koptu, yenile) başlığın hemen altında tek satır: hesap adı · Bağlanma tarihi; altında
       soluk tazelik satırı — bağlıyken "Son eşitleme: {göreli}" (hsux12: sonEsitleme — last_sync_at, yoksa updated_at; hiç eşitlenmemişse
       satır yok), koptuysa "Koptu: {göreli}" (updated_at: kopma anında yazılır); tam tarih title'da. Geçici eşitleme hatasında (esit)
       tazelik yerine var olan soluk satır kalır. Neden cümlesi (bag-neden) yalnız hesabı olmayan kartta görünür; hesaplı kartta ck-gizli kalır
       (aria-describedby için) — "paylaşılır" ile "izin ver" cümleleri alt alta çıkmaz (VE-4 c). İnceleme 2: yönlendirilen hesaplı kart
       (bekliyor, o bağlı/yenile) hesap satırını ve tazeliği korur (baglan alanları taşır); dönüşte içerik zıplamaz */
    var so=s==='bekliyor'?B.o:s,hesapli=so==='bagli'||so==='yenile';
    if(hesapli){var kim=el('p','bag-kim-sira'),tt=tarih(B.tarih);if(B.kul)kim.appendChild(el('span','bag-kim kullanici',B.kul));
      if(tt)kim.appendChild(el('span','bag-tarih',t('Bağlanma tarihi: {t}',{t:tt})));if(B.kul||tt)k.appendChild(kim);
      var gz=B.es&&!B.esit&&(so==='bagli'||(so==='yenile'&&B.neden==='reauth'))?goreTarih(B.es):null;
      if(gz){var tz=el('p','ince bag-taze');tz.appendChild(el('time',null,t(so==='bagli'?'Son eşitleme: {t}':'Koptu: {t}',{t:gz.metin}),{datetime:gz.iso,title:gz.tam}));k.appendChild(tz)}
      /* hsux6 (VE-3): geçici eşitleme hatası — uyarı kutusu, eylem ve birincil yok; sunucu kendisi yeniden dener */
      if(B.esit)k.appendChild(el('p','ince bag-esit',t('Son eşitleme olmadı; kendiliğinden yeniden deneniyor.')))}
    k.appendChild(el('p','bag-neden'+(hesapli?' ck-gizli':''),t(p==='tiktok'?'Planlanan videolar bu TikTok hesabına paylaşılır. Paylaşım için bağladıktan sonra ayrıca izin verirsin.':p==='youtube'?'Planlanan Shorts videoları bu YouTube kanalına yüklenir. Yükleme için bağladıktan sonra ayrıca izin verirsin.':'Planlanan taslaklar bu hesaba otomatik paylaşılır.'),{id:'bn-'+p}));
    var pl=el('p','ince bag-plan',t('Otomatik paylaşım Pro planda.')+' ');pl.appendChild(el('a','bag',t('Planları gör'),{href:dil==='en'?'/en/pricing':'/fiyatlar'}));k.appendChild(pl);
    var ey=el('div','eylemler');
    function kaldirB(){return btn('btn-cizgi btn-kucuk','Bağlantıyı kaldır',null,function(b){koparAc(p,b)})}
    if(s==='bagli'){
      /* seçmeli ek izinler: yalnız sunucunun açık dediği ya da verilmiş olanlar gelir; düğme yalnız bu izni ister, verilmiş olanlar korunur */
      if(B.izin)[['yayin','Otomatik paylaşım izni verildi.','Paylaşım izni ver',p==='tiktok'?'TikTok’ta paylaşım için izin ver: planlanan videolar bu hesaba, her video için seçtiğin ayarlarla paylaşılır.':p==='youtube'?'YouTube’a yükleme için izin ver: planlanan Shorts videoları bu kanala, her video için seçtiğin başlık ve gizlilikle yüklenir.':'İstersen paylaşım izni ver: planlanan taslaklar bu hesaba otomatik paylaşılır.'],
        ['dm','Instagram DM chatbot izni verildi.','DM izni ver','İstersen DM izni ver: chatbot Instagram mesajlarını otomatik yanıtlar.']].forEach(function(x){
        var z=B.izin[x[0]];if(!z)return;
        if(z.verildi){k.appendChild(el('p','ince',t(x[1])));return}
        if(!z.acik)return;
        k.appendChild(el('p','ince',t(x[3])));
        ey.appendChild(btn('btn-ink btn-kucuk',x[2],null,function(b){baglan(p,b,[x[0]])}))});
      var kb=kaldirB();kb.setAttribute('aria-label',t('{p} bağlantısını kaldır',{p:ad}));ey.appendChild(kb)}
    if(bagKoptu(B)){var ku=el('div','bildirim bildirim-uyari');ku.appendChild(el('strong',null,t('{p} bağlantın koptu.',{p:ad})));
      ku.appendChild(el('p',null,t('{p} artık bu hesaba erişmemize izin vermiyor: izin kaldırılmış ya da süresi dolmuş. Yeniden bağlayınca ölçümler kaldığı yerden sürer; o zamana kadar bu hesaba paylaşım yapılmaz. Taslakların etkilenmez.',{p:ad})));
      /* inceleme B7: YouTube saklama kuralı (oauth.js YT_RETAIN_DAYS 29 gün): uzun kopuklukta eski ölçümler silinir */
      if(p==='youtube')ku.appendChild(el('p',null,t('Yaklaşık bir ay yeniden bağlamazsan YouTube kuralı gereği bu kanalın eski ölçümleri silinir.')));k.appendChild(ku);
      /* tek birincil: Meta dışı ilk kopmuş kartın düğmesi amber (.btn-ana + data-birincil, panel.js); Instagram'da .btn-ink kalır (Faz 8) */
      var yb=btn(p===koptuP?'btn-ana btn-kucuk':'btn-ink btn-kucuk','Yeniden bağla',null,function(b){baglan(p,b)});yb.setAttribute('aria-label',t('{p} hesabını yeniden bağla',{p:ad}));
      if(p===koptuP)yb.setAttribute('data-birincil','');ey.appendChild(yb);var kb3=kaldirB();kb3.setAttribute('aria-label',t('{p} bağlantısını kaldır',{p:ad}));ey.appendChild(kb3);
      /* kod yalnız Ayrıntılar'da */
      var kd=el('details','acilir');kd.appendChild(el('summary',null,t('Ayrıntılar')));
      kd.appendChild(el('p','ince',t('Bu genelde izni {p} hesap ayarlarından kaldırınca, hesabın şifresi değişince ya da iznin süresi dolunca olur. Yeniden bağla seni {p} onay ekranına götürür; daha önce verdiğin paylaşım izni yine istenir.',{p:ad})));
      kd.appendChild(el('p','kod',t('Kod: {k}',{k:B.kod||'reauth_required'})));k.appendChild(ey);k.appendChild(kd);kap.appendChild(k);return}
    if(s==='yenile'){var u=el('div','bildirim bildirim-uyari');u.appendChild(el('strong',null,t('{p} yetkisinin süresi doldu.',{p:ad})));u.appendChild(el('p',null,t('Yeniden yetkilendirince ölçümler kaldığı yerden sürer. Taslakların etkilenmez.')));k.appendChild(u);
      ey.appendChild(btn('btn-ink btn-kucuk','Yeniden yetkilendir',null,function(b){baglan(p,b)}));var kb2=kaldirB();kb2.setAttribute('aria-label',t('{p} bağlantısını kaldır',{p:ad}));ey.appendChild(kb2)}
    if(s==='yok'||s==='bekliyor'){
      var bb=btn(p===baglaP?'btn-ana btn-kucuk':'btn-ink btn-kucuk','Bağla',null,function(b){baglan(p,b)});bb.setAttribute('aria-label',t('{p} hesabını bağla',{p:ad}));
      if(p===baglaP)bb.setAttribute('data-birincil','');
      if(s==='bekliyor'){bb.setAttribute('aria-busy','true');bb.setAttribute('aria-disabled','true')}ey.appendChild(bb)}
    /* hsux6 (UX-22): "Yakında" kartında pasif düğme yok (sekme durağı da yok); açıklama satırı kalır, kart aria-describedby ile ona bağlı */
    if(YAKINDA[s]){
      var acik=s==='izin'?'Instagram bağlantısı Meta’nın uygulama incelemesini bekliyor. İnceleme bitince bu düğme açılır.':s==='kapali'?'Yeni bağlantılar şu an kapalı. Açıldığında bu düğme çalışır.':'{p} bağlantısı henüz hazır değil. Hazır olunca bu düğme açılır.';
      k.appendChild(el('p','ince bag-acik',t(acik,{p:ad}),{id:'izin-'+p}));kap.appendChild(k);return}
    if(s==='taken'){var h=el('div','bildirim bildirim-hata');h.appendChild(el('strong',null,t('Bu hesap başka bir Corner hesabına bağlı.')));
      h.appendChild(el('p',null,t('Bu {p} hesabı başka bir Corner sitesindeki (örneğin Brand Corner) ya da başka bir kullanıcıdaki hesaba bağlı. Önce orada bağlantıyı kaldır, sonra burada yeniden dene.',{p:ad})));
      h.appendChild(el('p','kod',t('Kod: taken')));k.appendChild(h);
      /* hsux6 (UX-23): çözüm adımları açık gelir; inceleme B6: adımlar düğmeden önce (3. adım "Yeniden dene"ye götürür) */
      var det=el('details','acilir',null,{open:''});det.appendChild(el('summary',null,t('Bağlantıyı nasıl kaldırırım?')));var ol=el('ol');
      ['Bağlı olduğu Corner hesabında oturum aç.','Bağlantılar ya da Panel sayfasında bu hesabın bağlantısını kaldır.','Buraya dönüp Yeniden dene düğmesine bas.'].forEach(function(x){ol.appendChild(el('li',null,t(x)))});det.appendChild(ol);
      ey.appendChild(btn('btn-ink btn-kucuk','Yeniden dene',null,function(b){baglan(p,b)}));k.appendChild(det);k.appendChild(ey);kap.appendChild(k);return}
    k.appendChild(ey);kap.appendChild(k);
  });
}
/* hsux6 (HI-5): kart çizimde yoksa (ör. kaldırılan TikTok listeden düşer) odak sayfa başlığına */
function odakKart(p){var h=$('#bk-'+p)||$('#h-bag');if(h)h.focus()}
function baglan(p,_b,izin){
  /* hsux10 inceleme 2: hesaplı kartın hesap adı, tarih, tazelik ve koptu nedeni bekliyor durumuna taşınır (bagCiz hesap satırını korur) */
  var once=bag[p];bag[p]={s:'bekliyor',o:once&&once.s};if(once&&(once.s==='bagli'||once.s==='yenile'))['kul','tarih','es','esit','neden'].forEach(function(x){if(once[x]!=null)bag[p][x]=once[x]});bagCiz();var b=$('#bk-'+p).closest('article').querySelector('[aria-busy]');if(b)b.focus();bildir('');mesgulDuyur('Yönlendiriliyor…');
  if(ORNEK){zaman(function(){var iz=null;if(izin&&izin.length&&once&&once.izin){iz={};Object.keys(once.izin).forEach(function(x){iz[x]=izin.indexOf(x)>=0?{acik:true,verildi:true}:once.izin[x]})}
    bag[p]={s:'bagli',kul:p==='linkedin'?t('Örnek Ajans'):'@ornekajans',tarih:new Date().toISOString(),es:new Date().toISOString(),izin:iz};bagCiz();bildir('ÖRNEK: {p} bağlandı.','ok',{p:BAGAD[p]});odakKart(p)},900);return}
  /* hsux6 (VE-7): dönüş dili sayfanın dili (sunucu yalnız "tr"/"en" kabul eder, dönüş yolu sabit tablodan; alan yoksa hesabın dili) */
  istek('/app/connect','POST',{platform:p,izin:izin||[],lang:dil}).then(function(j){
    if(j._s===200&&typeof j.url==='string'){var ok=false;try{ok=new URL(j.url).protocol==='https:'}catch(e){}
      if(ok){location.assign(j.url);return}}
    bag[p]=once;mesgulDuyur('');
    /* hsux10 (hsux6 sonraki iş B8): hesabı olan kart (bağlı karttan izin isteği, koptu kartından yeniden bağlama) kapalı/hazır değil yanıtında
       durumunu korur — "Yakında"ya dönüp en sona atlamaz, "Bağlantıyı kaldır" kaybolmaz; yalnız bildirim */
    var hesapli=!!once&&(once.s==='bagli'||once.s==='yenile');
    if(!hesapli){if(j.error==='disabled')bag[p]={s:'kapali'};
      else if(j.error==='not_configured'||j.error==='no_api'||j.error==='review')bag[p]=bagDurum(p,{status:j.error})}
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
    /* hsux6 (HI-5): bitti() yalnız diyaloğu kapatır ve bildirir; kartlar liste döndükten sonra bir kez çizilir, odak o kartın başlığına
       (önce çizip odaklayınca hemen gelen liste kartları yeniden kurup odağı siliyordu). Liste alınamazsa yerel durumla çizilir.
       İnceleme B2: liste gelene kadar diyalog "Kaldırılıyor…" meşgul kalır — bildirim ve kart aynı anda değişir (eski "Bağlı" kart
       "kaldırıldı" bildiriminin altında tıklanabilir kalmaz). */
    function bitti(){$('#dlg-kopar').close();bildir('{p} bağlantısı kaldırıldı.','ok',{p:BAGAD[p]})}
    if(ORNEK){bag[p]={s:'yok'};bagCiz();bitti();odakKart(p);return}
    var bitir=mesgul(b,'Kaldırılıyor…');
    istek('/app/disconnect','POST',{platform:p}).then(function(j){if(j._s!==200){bitir();$('#dlg-kopar').close();genelHata(j);return}
      return baglarGetir().then(function(r){bitir();if(!r||r._s!==200){bag[p]={s:'yok'};bagCiz()}bitti();odakKart(p)})});
  });
}
function baglarGetir(soz){
  return (soz||istek('/app/connections')).then(function(j){
    if(j._s!==200)return j;
    var satir={};(Array.isArray(j.connections)?j.connections:[]).forEach(function(r){if(r&&BAGAD[r.platform])satir[r.platform]=r});
    /* TikTok: bağlı/hatalıysa (kaldırılabilsin) ya da yayın kapısı açıksa; bağlanabilir listede değilse hiç */
    var tt=satir.tiktok,ttVar=!!(tt&&(tt.status==='connected'||tt.status==='error'||(tt.status==='available'&&tt.izin&&tt.izin.yayin&&tt.izin.yayin.acik)));
    /* YouTube: bağlanabilir, bağlı ya da hatalıysa hep (okuma bağı); yayın izni düğmesi yalnız izin.yayin.acik iken (bagCiz) */
    var yt=satir.youtube,ytVar=!!(yt&&(yt.status==='connected'||yt.status==='error'||yt.status==='available'));
    bagP=['linkedin','instagram'].concat(ttVar?['tiktok']:[],ytVar?['youtube']:[]);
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
/* hsux10: ÖRNEK kartlarında da tazelik satırı (son eşitleme birkaç saat önce) */
function ornekBag(){var es=function(sa){return new Date(Date.now()-sa*36e5).toISOString()};bagP=['linkedin','instagram','tiktok','youtube'];bag={linkedin:{s:'bagli',kul:t('Örnek Ajans'),tarih:'2026-11-12',es:es(2)},instagram:{s:'izin'},tiktok:{s:'bagli',kul:'@ornekajans',tarih:'2026-11-20',es:es(3),izin:{yayin:{acik:true,verildi:false}}},
  youtube:{s:'bagli',kul:'@ornekajans',tarih:'2026-12-11',es:es(5),izin:{yayin:{acik:true,verildi:false}}}}}
/* hsux4 (HI-3): OAuth dönüş bileti tek kullanımlık — finish bir kez gider, sonucu bellekte kalır (Yeniden dene yinelemez; yalnız ağ hatasında,
   yanıt hiç gelmediyse yeniden gönderilir). Liste finish'ten sonra istenir (yeni bağ listede görünsün). */
var FIN=null;
function finAl(){var don=donusOku();if(!(don&&don.r==='pending'&&don.bilet))return Promise.resolve(null);
  if(!FIN)FIN=istek('/app/connect/finish','POST',{ticket:don.bilet}).then(function(f){if(f._s===0)FIN=null;return f});
  return FIN}
function bagSoz(){return finAl().then(function(f){return istek('/app/connections').then(function(j){return {f:f,j:j}})})}
/* hsux4 (HI-7): liste alınamazsa hata ekranındaki Yeniden dene sayfayı yenilemeden yineler (TEKRAR; düğme yanıt gelene dek meşgul) */
function baglarYukle(son){
  if(ORNEK){ornekBag();bagCiz();ekran('ana');cmsBasla();return}
  var don=donusOku(),s=ON.bag||bagSoz();ON.bag=null;
  s.then(function(r){var f=r.f;
    return baglarGetir(Promise.resolve(r.j)).then(function(j){
      if(son)son();
      if(j._s!==200){if(bolumYok(j)){ekran('yakinda');return}if(j._s===401){oturumBitti();return}TEKRAR=baglarYukle;hataGoster(j.error||String(j._s),0,j._s);return}
      ekran('ana');cmsBasla();
      if(!don)return;
      /* hsux6 (HI-5): her dönüş bildiriminde odak o kartın başlığına; (VE-16) sunucu kullanıcı reddini "denied", sağlayıcı hatasını "error" yazar */
      var ad=BAGAD[don.p];
      if(f&&f.error==='taken'){bag[don.p]={s:'taken'};bagCiz()}
      odakKart(don.p);
      if(don.r==='denied'){bildir('{p} bağlantısını onaylamadın. İstediğin zaman yeniden deneyebilirsin.','uyari',{p:ad});return}
      if(don.r==='error'){bildir('{p} şu an yanıt vermedi. Biraz sonra yeniden dene.','hata',{p:ad});return}
      if(!f){bildir('{p} bağlantısı tamamlanamadı. Yeniden bağlanmayı dene.','uyari',{p:ad});return}
      if(f._s===200){bildir('{p} bağlandı.','ok',{p:ad});return}
      if(f.error==='taken')return;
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
var liste=[],q='',plat='hepsi',dahaVar=false,bekleyen=[],araZ=null,gecmisIstek=0,gecmisPlan=null,planGeldi=false,ilkYuk=true,gcAcik=false;
/* igux9: bitiyor = yalnız bugün silinecekler (istemci süzgeci; adres ?bitiyor=1, EN ?expiring=1). listeBit: liste sunucuda süzülmüş geldi (igux10 worker'ı;
   eski worker parametreyi yok sayar, bkz. sunucuBitiyor). gcBitOdak: adresten gelen süzgeçte ilk çizimde odak ilk silinecek satıra */
var bitiyor=false,listeBit=false,gcBitOdak=false;
/* igux9 inceleme B1: listeBitIstek = listenin ilk sayfası ?bitiyor=1 ile istendi. Süzgeçten çıkınca liste her zaman yeniden istenir (sıra sezgisi
   0–1 satırda karar veremez; igux10 worker'ı yalnız silinecekleri döndürmüş olabilir). B3: gcSonrakiOdak = o yeniden istekten sonra odak adayları
   (bir kez; yeni bir yenile() siler) */
var listeBitIstek=false,gcSonrakiOdak=null;
/* igux1 (yeniden 1.4): Planla, kuyruğun kabul ettiği türlerde (LinkedIn, Instagram açıklaması/Reels, kısa video, karusel; blog değil:
   studyo-kuyruk.js taslakOn) ve yalnız kuyruk planında (studyo-kabuk.js KUYRUK_PLAN ile aynı: Pro/Enterprise) görünür. Plan /gen/quota
   yanıtından (kotaAl; hak-cip.js tek istek) yalnız okunur; bilinene kadar gizli. Hak/fiyat metni yok. */
var KUYRUK_PLAN=/^(pro|enterprise)$/;
function planlaTur(x){return x.p==='linkedin'||x.p==='instagram'||x.p==='video'}
/* igux1 inceleme (CLS): hak yanıtı gelene dek bu sekmede aynı hesabın son bilinen planı kullanılır (sessionStorage smc-gecmis-plan =
   "<kullanıcı id>:<plan>"; başka hesabın değeri okunmaz), Planla ilk çizimde yerini alır; yanıt doğrular ya da gizler. Hak yanıtı
   alınamazsa (r null) gizli kalır, önbellek değişmez. */
var PLAN_K='smc-gecmis-plan';
function planOnbellek(){if(!SAHIP_ID)return null;try{var v=sessionStorage.getItem(PLAN_K)||'',i=v.lastIndexOf(':');return i>0&&v.slice(0,i)===SAHIP_ID?v.slice(i+1):null}catch(e){return null}}
function planlaAcik(){var p=planGeldi?gecmisPlan:planOnbellek();return typeof p==='string'&&KUYRUK_PLAN.test(p)}
function planlaYaz(r){planGeldi=true;gecmisPlan=r&&typeof r.plan==='string'?r.plan:null;
  if(gecmisPlan!==null&&SAHIP_ID&&!ORNEK){try{sessionStorage.setItem(PLAN_K,SAHIP_ID+':'+gecmisPlan)}catch(e){}}
  $$('#kayitlar [data-planla]').forEach(function(a){a.hidden=!planlaAcik()})}
/* D (madde 2): küçük resim şeridi ve "Stüdyo'da aç". medya önce sunucudaki meta.media'dan, yoksa bu cihazdaki
   studyo-medya-<id> yedeğinden gelir (W canlı değilken uç 404 döner, kabuk yerel yazar). Yalnız Pexels adresleri resim olur;
   anahtarı çözülemeyen foto/video kullanıcının yüklediği dosyadır (blob saklanmaz) ve yer tutucuyla gösterilir. */
var KIMLIK=/^[1-9]\d{0,14}$/,HEX6=/^#[0-9a-fA-F]{6}$/,PALET=['marka','lavanta','gece','krem','neon','mercan'],ORAN={'1:1':'kare','4:5':'dikey','9:16':'uzun','16:9':'yatay'};
/* igux1 (yeniden 1.1): LinkedIn taslağı da Stüdyo'da açılır: / (EN /en/) ?taslak=<id> okur (studyo-kabuk.js taslakAc, tek varyant). Geçmiş, Genel bakış satırı ve gbux8 şeridi aynı yoldan gelir */
var STUDYO={linkedin:['/','/en/'],gorsel:['/gorsel','/en/visual'],video:['/video','/en/video'],blog:['/blog','/en/blog'],ig:['/instagram-aciklama-uretici','/en/instagram-caption-generator'],reels:['/reels-kanca-uretici','/en/reels-hook-generator']},SERIT_EN=6;
function studyoHref(x){
  var k=x.p==='linkedin'?'linkedin':x.p==='blog'?'blog':x.p==='video'?(x.tur==='carousel'?'gorsel':'video'):x.p==='instagram'?(x.tur==='reels'?'reels':!x.tur||x.tur==='caption'?'ig':''):'';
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
/* igux6 (Y2, istemci): "Metni ayarla" (refine) sonucu sunucuda konusuz kaydedilir (topic boş); meta.op (shorten/lengthen/tone) taşınır, satır adı taslakAd */
function taslakCevir(x){var m=x.meta&&typeof x.meta==='object'?x.meta:{},id=String(x.id);return {id:id,p:x.platform,tur:typeof m.kind==='string'?m.kind:'',op:typeof m.op==='string'?m.op:'',tarih:x.created_at,ton:m.tone||'',konu:String(x.topic||''),metin:String(x.body||''),medya:medyaDuz(m.media)||medyaDuz(medyaYerel(id))}}
/* igux6 (Y2): konusuz taslağın adı — refine işlemi biliniyorsa "Düzenlenmiş taslak · Kısaltıldı" (Uzatıldı / Ton değişti), bilinmeyen işlemde
   "Düzenlenmiş taslak", işlem yoksa eski "Başlıksız taslak". Konu araması değişmez (sunucu konu + gövdede arar) */
var OP_AD={shorten:'Kısaltıldı',lengthen:'Uzatıldı',tone:'Ton değişti'};
function taslakAd(x){if(x.konu)return x.konu;if(!x.op)return t('Başlıksız taslak');var o=Object.prototype.hasOwnProperty.call(OP_AD,x.op)?OP_AD[x.op]:'';return t('Düzenlenmiş taslak')+(o?' · '+t(o):'')}
/* Tür süzgeci istemcide de uygulanır (sunucunun kind süzgecinden bağımsız doğru kalsın): taslağın PAD anahtarı seçili türle aynı mı.
   igux8: Instagram açıklaması (instagram) ile Reels kancası (reels) ayrı; AI Video (aivideo) hiçbir sunucu taslağına uymaz */
function platUyar(x){return plat==='hepsi'||padAnahtar(x)===plat}
/* igux9: tür + (bitiyor iken) bugün silinir — liste, "Daha eski" eklemesi ve sayaç aynı kuralı kullanır */
function gcUyar(x){return platUyar(x)&&(!bitiyor||bugunSilinir(x.tarih))}
function suzulmus(){if(!ORNEK)return liste.filter(gcUyar);var qq=q.toLocaleLowerCase(LOC());return liste.filter(function(x){return gcUyar(x)&&(!qq||(x.konu+'\n'+x.metin).toLocaleLowerCase(LOC()).indexOf(qq)>=0)})}
/* igux4 (yeniden 1.6): video/karusel taslağının gövdesi "sahne satırları\n\naçıklama" (sunucunun taslak gövdesi); "Açıklamayı kopyala" yalnız
   açıklamayı alır — yayın kuyruğu taslakOn (studyo-kuyruk.js) ile aynı ayrım. Ayraç yoksa ya da açıklama boşsa öğe yok. Tam gövde "Kopyala"da */
function aciklama(x){if(!x||x.p!=='video')return '';var b=String(x.metin||''),i=b.indexOf('\n\n');if(i<0)return '';b=b.slice(i+2);return b.trim()?b:''}
/* igux4 (yeniden 1.5): "Benzerini üret" = taslağın aracını ?konu=<konu> ile açar (yol studyoHref ile aynı). Kabuk (studyo-kabuk.js urlKonu) yalnız
   konu alanını doldurur ve kendi notunu yazar; üretim kendiliğinden başlamaz, hak harcanmaz. Konu boşsa ya da tür bir araca bağlanmıyorsa öğe yok */
function benzerHref(sh,konu){var c=String(konu||'').trim();if(!sh||!c)return '';return sh.split('?')[0]+'?konu='+encodeURIComponent(c.slice(0,300))+(ORNEK&&MOCKHOST?'#ornek':'')}
/* igux4: satırın "Diğer" menüsü — kit ck-acilir + data-ck-acilir-liste (bilesenler.js 1.3.1; VPP digerMenu kalıbı): Enter/↓ ilk öğe, Esc tetiğe
   döner. Öğeler kit menü öğesi (ck-acilir__oge, SMC .btn değil). Planla (li[data-planla], planlaAcik) ve Videoya çevir (li[data-avpt], hak-cip)
   li düzeyinde gizlenir; bağlantılar ve kurallar igux1 / F18-2 ile aynı. Sil ayraçtan sonra, tehlike renginde (silme akışı aynı; igux5).
   igux6 (ux 2.2): ilk öğe "Önizle" — satırın altındaki önizleme alanını açar/kapatır; açıkken etiketi "Önizlemeyi kapat". İnceleme 2: menü öğesinde
   aria-expanded/aria-controls yok (menü kapanınca öğe ağaçta yok sayılır; etiket değişimi + bölge adı tek sinyal, "kapat, genişletilmiş" çift okunmaz).
   Satırda görünür kontrol yine iki (Kopyala + Diğer); 390 genişlikte satır tek blok kalır */
function digerOge(ul,tag,metin,ozn,f,ek){var li=el('li'),o=el(tag,'ck-acilir__oge'+(ek?' '+ek:''),t(metin),ozn);if(tag==='button')o.setAttribute('type','button');if(f)o.addEventListener('click',f);li.appendChild(o);ul.appendChild(li);return li}
function digerKur(cls,id,ad,veri){var k=el('div','ck-acilir '+cls),b=el('button','btn btn-hafif btn-kucuk '+cls+'-ac',null,{type:'button',id:id,'data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':id+'-p','aria-expanded':'false','aria-label':t('Diğer işlemler: {k}',{k:ad})}),p=el('div','ck-acilir__panel',null,{id:id+'-p'});
  b.setAttribute(veri[0],veri[1]);b.appendChild(ikonYap([['circle',{cx:5,cy:12,r:1}],['circle',{cx:12,cy:12,r:1}],['circle',{cx:19,cy:12,r:1}]]));p.hidden=true;k.appendChild(b);k.appendChild(p);return {k:k,b:b,p:p}}
function digerMenu(x,konu,tid,sh,a){
  var m=digerKur('kayit-diger','kd-'+tid,konu,['data-diger',String(x.id)]),ul=el('ul','ck-acilir__liste'),li,ac=aciklama(x),bz=benzerHref(sh,x.konu),H=window.smcHak;
  digerOge(ul,'button','Önizle',{'data-onizle':''},function(){onizleAc(a,null,true)});
  if(sh)digerOge(ul,'a','Stüdyo’da aç',{href:sh});
  // Planla: kuyruk sayfası ?taslak=<id> (EN ?draft=<id>) ile taslağı forma doldurur; tür ve plan kuralı planlaTur/planlaAcik (igux1)
  if(planlaTur(x)&&KIMLIK.test(String(x.id))){li=digerOge(ul,'a','Yayın kuyruğunda planla',{href:yol('kuyruk')+(dil==='en'?'?draft=':'?taslak=')+x.id+(ORNEK&&MOCKHOST?'#ornek':'')});li.setAttribute('data-planla','');li.hidden=!planlaAcik()}
  // F18-2 Videoya çevir: AI Video brifi bu taslaktan (?kaynak=d:<id>, EN ?source=); yalnız /gen/quota aivideo_posttan:true iken görünür (hak-cip [data-avpt])
  if(!ORNEK&&KIMLIK.test(String(x.id))){li=digerOge(ul,'a','Videoya çevir',{href:yol('aivideo')+(dil==='en'?'?source=d:':'?kaynak=d:')+x.id});li.setAttribute('data-avpt','');li.hidden=!(H&&typeof H.avpt==='function'&&H.avpt())}
  if(bz)digerOge(ul,'a','Benzerini üret',{href:bz});
  /* kopyalayınca panel kapanır (kit); odak önce tetiğe döner, gizlenen öğede (BODY’ye) kalmaz */
  if(ac)digerOge(ul,'button','Açıklamayı kopyala',null,function(){m.b.focus();kopyala(ac,a,'Açıklama kopyalandı.')});
  if(ul.children.length){m.p.appendChild(ul);m.p.appendChild(el('hr','ck-acilir__ayrac'))}
  var u2=el('ul','ck-acilir__liste');digerOge(u2,'button','Sil',{'data-sil':String(x.id)},function(){silAc(x)},'ck-acilir__oge--tehlike');m.p.appendChild(u2);
  return m.k}
/* kit bağlaması (ck.baslat) yeni satırlar çizildikten sonra; yön dinleyicisi kitinkinden SONRA eklenir (panel açılmış ve ölçülebilir olur).
   igux4 inceleme 1: açılan menü ckOdak.aciklik Esc zincirine de kaydolur. Zincir (ust-hesap.js) Esc’i yakalama aşamasında alır; kayıt olmazsa
   önce açılmış bir açıklık (Tamamını göster, hak balonu) kapanır, menü açık kalırdı. Son kayıt önce kapanır, odak tetiğe döner. Kit aynı anda
   tek panel açık tutar: tek kayıt yeter, yeni açılışta eskisi silinir (yeniden çizimde kopan düğmeler zincirde birikmez) */
var digerKayit=null;
function digerEsc(b){var O=window.ckOdak;if(digerKayit){digerKayit();digerKayit=null}
  if(b.getAttribute('aria-expanded')!=='true'||!O||typeof O.aciklik!=='function')return;
  var p=d.getElementById(b.getAttribute('aria-controls'));
  digerKayit=O.aciklik(b,p,{kapat:function(){if(b.getAttribute('aria-expanded')==='true')b.click()},acikMi:function(){return b.isConnected&&b.getAttribute('aria-expanded')==='true'}})}
function digerBagla(kok){var C=window.ck;if(!kok||!C||typeof C.baslat!=='function')return;try{C.baslat(kok)}catch(e){return}
  $$('.kayit-diger-ac,.avp-diger-ac',kok).forEach(function(b){if(b._yon)return;b._yon=1;b.addEventListener('click',function(){digerYon(b);digerEsc(b)})})}
/* panel aşağıda sığmıyorsa ve yukarıda daha çok yer varsa yukarı açılır (data-yon; VPP inceleme 2 kalıbı). Alt sınır pencerenin altı ya da
   ≤860 genişlikteki alt sekme çubuğu; üst sınır yapışkan üst çubuk ve masaüstünde yapışkan süzgeç */
function digerYon(b){var k=b.parentNode,p=k&&$('.ck-acilir__panel',k);if(!p)return;k.removeAttribute('data-yon');if(b.getAttribute('aria-expanded')!=='true'||p.hidden)return;
  var r=b.getBoundingClientRect(),alt=window.innerHeight,ust=0,s=$('.st-sekme'),u=$('.st-ust'),f=$('#f-suzgec'),z;
  if(s){z=s.getBoundingClientRect();if(z.height&&z.top<alt)alt=z.top}
  if(u){z=u.getBoundingClientRect();if(z.bottom>ust)ust=z.bottom}
  if(f&&!f.hidden&&getComputedStyle(f).position==='sticky'){z=f.getBoundingClientRect();if(z.top<=ust+1&&z.bottom>ust)ust=z.bottom}
  var ph=p.offsetHeight,as=alt-r.bottom-12,yu=r.top-ust-12;if(ph>as&&yu>as)k.setAttribute('data-yon','yukari')}
/* igux6 (bul 1.1/1.4, ux 1.2/1.3/1.4/1.6/2.2; YOL §2-A): satır ailesi .rows > .rw (studyo.css; değişmez) — Genel bakış gbux7 ile aynı kalıp.
   li.rw.kayit: .rw-i (32 px kutu: tür ikonu, raydaki SVG; görselli video/karuselde ilk görsel karenin küçük resmi, yüklenemezse ikon),
   .rw-b (başlık .rw-t = Stüdyo’da açan bağlantı, en çok 2 satır, tam metin title’da; altında p.rw-m "Tür · zaman · silinme süresi"),
   .rw-a (igux4: Kopyala + Diğer). DOM’da başlık önce, meta sonra; bağlantının (açılamayan türde başlığın) aria-describedby’ı meta.
   Yalnız bugün silinecek satırın silinme süresi data-sil-bugun alır (--warn; igux9: bugunSilinir). Gövde, ton ve karakter sayısı satırda yok: "Önizle"de (onizleAc).
   igux7 (bul 1.3; YOL §2-E): satırlar tarih gruplarında — h3.gc-grup "Bugün" / "Dün" / "Önceki günler" (EN Today / Yesterday / Earlier),
   her grup kendi ul.rows’u (aria-labelledby = grup başlığı). Gruplar görünmez h2 "Stüdyo taslakları"nın (#h-taslak) altında: h1 > h2 > h3 grup >
   h4 satır başlığı (AI satırları h2 "AI Video projeleri" > h3). Grup takvim günü farkıyla (goreTarih ile aynı hesap, gunFark) */
/* igux8 inceleme 2: süzgeç formu ilk kullanım boşunda gizlenir; odak içindeyse (ör. "Tüm türleri göster" sonrası Tür tetiği, adresten gelen
   ?tur= ile boş hesap) gövdeye düşmez: boş durumun "Stüdyo’yu aç" bağlantısına, yoksa sayfa başlığına geçer */
function suzgecGoster(acik){var f=$('#f-suzgec');if(!f)return;var a=d.activeElement,ic=!acik&&!f.hidden&&!!a&&f.contains(a);f.hidden=!acik;
  if(ic)odakVer(['#gecmis-bos .ck-durum__eylem .btn','#h-gecmis'])}
function gecmisCiz(){
  /* igux9 inceleme B4: "bugün silinecek" süzgecinde en acil satır en üstte (oluşturma = silinme sırası, artan); odak (bitiyorOdak) ona gider.
     Hepsi aynı tarih grubunda (3 takvim günü önce oluşturuldu): gruplar bozulmaz */
  var f=bitiyor?bitSirala(suzulmus()):suzulmus(),suz=!!q||plat!=='hepsi'||bitiyor,bos=!suz&&(ORNEK?liste.length===0:f.length===0),kap=$('#kayitlar'),ht=$('#h-taslak');kap.textContent='';kap.removeAttribute('data-durum');
  /* igux3 (saklama 1.3): saklama cümlesi süzgecin altındaki sonuç satırında; ilk kullanım boşunda süzgeçle birlikte gizli (boş durum metni 3 günü zaten söyler) */
  $('#gecmis-bos').hidden=!bos;suzgecGoster(!bos);if(ht)ht.hidden=!f.length;
  var say=$('#sonuc-say');
  sonSay=bos?'':sayacMetin(f);say.textContent=sonSay;sunucuBos=bos;
  $('#bulunamadi').hidden=bos||f.length>0;
  /* igux14 inceleme 3: süzgeç/arama görünen seçimi düşürdüyse yeni sayı duyurulur (yalnız değişimde; sayı aynıysa susar) */
  var sn=secSay();if(secKip)secAyikla(f);gcGun=gunAnahtar();satirEkle(kap,f);
  digerBagla(kap);bitiyorYaz(f);secDurum(secKip&&secSay()!==sn);
  /* igux7 inceleme 8 (igux2’den): son sayfadan sonra silme/Geri al yeniden çizince "Başka taslak yok." notu kaybolmaz (düğme zaten gizli; yeni
     arama/süzgeç yenile() ile notu boşaltır) */
  /* igux9: sunucuda süzülmüş liste (listeBit; id ASC geldi) "before" ile sayfalanamaz: Daha eski gizli */
  $('#daha').hidden=bos||(ORNEK?f.length===0:liste.length===0)||(!ORNEK&&!dahaVar&&!$('#daha-not').textContent)||listeBit;
  avCiz();
}
/* igux7 (bul 5.1): sunucuda daha eski sayfa varken (dahaVar; yanıtta next) sayaç "50+ taslak" — sunucu toplam döndürmez, COUNT sorgusu yok */
/* igux9 (saklama 1.2): süzgeç satırının altında kit ck-uyari--uyari — "{n} taslak bugün silinecek" + "Göster" (istemci süzgeci: yalnız bu satırlar,
   odak ilkine). Süzgeçteyken aynı başlık ve "Tüm taslakları göster" (süzgeçten çıkış). Sayı o anki tür/arama süzgecindeki yüklenmiş satırlardan;
   sunucuda daha eski sayfa varken (dahaVar) metin "Yüklenen {m} taslağa göre…" der: ilk 50'nin ötesini vaat etmez (igux10 worker'ı yokken
   silinecekler en eski, yani yüklenmeyen sayfada olabilir). Canlı bölge değil (§2-F: tek duyuru #sonuc-say). Liste hata/yükleniyor durumunda,
   ÖRNEK'te ve AI Video süzgecinde gizli. f: gecmisCiz'in süzülmüş listesi (yoksa yeniden hesaplanır) */
function bitSirala(f){return f.slice().sort(function(a,b){return (tarihNesne(a.tarih)-tarihNesne(b.tarih))||(+a.id-+b.id)})}
function bitiyorYaz(f){var u=$('#gc-bitiyor');if(!u)return;var k=$('#kayitlar'),n=0;
  if(!ORNEK&&plat!=='aivideo'&&k&&!k.hasAttribute('data-durum')){f=f||suzulmus();n=bitiyor?f.length:f.filter(function(x){return bugunSilinir(x.tarih)}).length}
  u.hidden=!n;if(!n)return;
  var b=$('#gc-bitiyor-b'),m=$('#gc-bitiyor-m'),g=$('#gc-bitiyor-git');
  b.textContent=n===1?t('1 taslak bugün silinecek'):t('{n} taslak bugün silinecek',{n:n});
  m.textContent=dahaVar?t('Yüklenen {m} taslağa göre. Daha eski taslaklarda başkaları da olabilir.',{m:liste.length}):'';m.hidden=!dahaVar;
  g.textContent=t(bitiyor?'Tüm taslakları göster':'Göster');g.setAttribute('aria-describedby','gc-bitiyor-b'+(dahaVar?' gc-bitiyor-m':''))}
/* igux9 inceleme B5: liste yüklenirken (aria-busy) uyarıdaki düğme aria-disabled — eski sayıyla süzgece geçilmez; yanıt çizilince açılır */
function bitiyorKilit(on){var g=$('#gc-bitiyor-git');if(!g)return;if(on)g.setAttribute('aria-disabled','true');else g.removeAttribute('aria-disabled')}
/* igux9: ilk silinecek satırın başlığı (Stüdyo bağlantısı ya da odaklanabilir başlık); yoksa sayfa başlığı */
function bitiyorOdak(){var li=$('#kayitlar .kayit');odakVer([li&&($('.kayit-bag',li)||$('.kayit-ad[tabindex]',li)),'#h-gecmis'])}
function sayacMetin(f){var n=f.length;return (ORNEK&&n!==liste.length)?t('{n} / {m} taslak gösteriliyor',{n:n,m:liste.length}):(!ORNEK&&dahaVar&&n&&!bitiyor)?t('{n}+ taslak',{n:n}):(n===1?t('1 taslak'):t('{n} taslak',{n:n}))}
/* igux7: tarih grubu — 0 Bugün, 1 Dün, 2 Önceki günler. Takvim günü farkı goreTarih’teki hesapla aynı (gelecek = bugün; tarih okunamazsa Önceki günler) */
var GC_GRUP=['Bugün','Dün','Önceki günler'],gcGrupSira=0,gcGun='';
/* igux7 inceleme 3: son tam çizimin yerel takvim günü — sayfa gece yarısını geçince "Daha eski" tam çizime döner (gruplar yeni güne göre) */
function gunAnahtar(){var b=new Date();return b.getFullYear()+'-'+b.getMonth()+'-'+b.getDate()}
function gunFark(s){var x=tarihNesne(s);if(isNaN(x.getTime()))return 2;var b=new Date();
  return Math.max(0,Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(x.getFullYear(),x.getMonth(),x.getDate()))/864e5))}
function grupNo(x){var n=gunFark(x.tarih);return n<1?0:n===1?1:2}
/* igux7: satırları listenin sonuna ekler — son ul’nin grubu sürüyorsa ona, yoksa yeni h3 + ul (ilk çizim ve "Daha eski" aynı yol; liste sıralı,
   gruplar artmayan tarihle gelir). ul satırlardan önce belgede: E1 işareti (data-birincil) sorgusu önceki satırları görür. Döner: eklenen li’ler */
function satirEkle(kap,f){var c=kap.children,son=c.length?c[c.length-1]:null,ul=son&&son.tagName==='UL'?son:null,g=ul?+ul.getAttribute('data-grup'):-1,yeni=[];
  f.forEach(function(x){var n=grupNo(x);
    if(!ul||n!==g){var id='gg-'+(++gcGrupSira);g=n;kap.appendChild(el('h3','gc-grup',t(GC_GRUP[n]),{id:id}));ul=el('ul','rows gc-rows',null,{'aria-labelledby':id,'data-grup':String(n)});kap.appendChild(ul)}
    var li=satirKur(x,n);ul.appendChild(li);yeni.push(li)});
  return yeni}
function satirKur(x,gn){
  var tid=String(x.id).replace(/[^A-Za-z0-9_-]/g,''),li=el('li','rw kayit'),konu=taslakAd(x),sh=secKip?'':studyoHref(x),mid='km-'+tid;
  li.appendChild(satirIkon(x));
  /* igux4 (yeniden 1.2, ux 1.1): başlık Stüdyo’da açan bağlantı; ::after satırı kaplar (AI satırı .avp-bag ile aynı kural). Açılamayan türde
     başlık düz kalır (tabindex -1: liste yenilenince odak hedefi). E1 işareti (data-birincil) sayfada başka yoksa ilk bağlantılı başlıkta, dolgusuz.
     igux14: seçim kipinde başlık bağlantı değil (satır tıklaması seçer, açmaz) */
  var gv=el('div','rw-b'),h=el('h4','rw-t kayit-ad',null,{id:'kt-'+tid,title:konu});gv.appendChild(h);
  if(sh){var bg=el('a','kayit-bag',konu,{href:sh,'aria-describedby':mid});if(!d.querySelector('main#icerik [data-birincil]'))bg.setAttribute('data-birincil','');h.appendChild(bg)}
  else{h.textContent=konu;if(!secKip){h.setAttribute('tabindex','-1');h.setAttribute('aria-describedby',mid)}}
  if(ORNEK&&x.konu)h.setAttribute('lang','tr');
  gv.appendChild(taslakMeta(x,mid,gn));li.appendChild(gv);
  /* igux14 (yeniden 7.1): seçim kipinde eylem sütununda yalnız kit ck-onay (Kopyala ve Diğer yok; görünür kontrol yine tek sütunda, başlık yerinde
     kalır). Etiketin ::after’ı satırı kaplar: satırın her yeri kutuyu değiştirir; Space kutunun kendisi. Ad başlık, açıklama meta (aria-*) */
  if(secKip){var se=secili[String(x.id)]===1,ey0=el('div','rw-a eylemler'),lb=el('label','ck-onay gc-sec'),cb=el('input',null,null,{type:'checkbox',id:'ks-'+tid,'data-sec':String(x.id),'aria-labelledby':'kt-'+tid,'aria-describedby':mid});
    cb.checked=se;if(se)li.classList.add('kayit--secili');lb.appendChild(cb);ey0.appendChild(lb);li.appendChild(ey0);li.classList.add('kayit--sec');li._x=x;li._konu=konu;return li}
  /* igux4 (ux 1.1, yeniden 1.2/1.5/1.6): görünür en çok 2 kontrol — "Kopyala" (hayalet, tam metin) ve "Diğer" (⋯, kit ck-acilir menüsü).
     Menü sırası (YOL §2-C, igux6 başına Önizle): Önizle · Stüdyo’da aç · Yayın kuyruğunda planla · Videoya çevir · Benzerini üret · Açıklamayı kopyala | Sil.
     igux5: geri bildirim kit toast’unda (satır içi durum satırı yok; satır yüksekliği kopyalayınca değişmez) */
  var ey=el('div','rw-a eylemler');
  /* inceleme 1: ≤360 genişlikte "Kopyala" yalnız ikon (Stüdyo’daki kopyalama çizimi; ad aria-label’da), başlık sütunu genişler */
  var kb=btn('btn-cizgi btn-kucuk kayit-kopyala','Kopyala',null,function(){kopyala(x.metin,li)});kb.textContent='';kb.appendChild(ikonYap(TIKON.kopya));kb.appendChild(el('span','kayit-kopyala-ad',t('Kopyala')));
  kb.setAttribute('aria-label',t('Kopyala: {k}',{k:konu}));ey.appendChild(kb);
  ey.appendChild(digerMenu(x,konu,tid,sh,li));li.appendChild(ey);
  /* önizleme alanı boş ve gizli çizilir (aria-controls geçerli kalsın); içerik ilk açılışta kurulur (50 satırda DOM şişmez) */
  var p=el('div','kayit-onizle',null,{id:'kp-'+tid,role:'region','aria-label':t('Önizleme: {k}',{k:konu}),tabindex:'-1'});p.hidden=true;li.appendChild(p);
  li._x=x;li._konu=konu;return li}
/* igux7 (bul 5.2): "Daha eski" sayfası listeye eklenir — önceki satırlar yeniden kurulmaz (açık önizleme, yüklenmiş küçük resim, odak yerinde kalır).
   Yalnız o anki süzgece uyanlar (gcUyar; igux9: "bugün silinecek" süzgeci dahil) eklenir; sayaç sessiz güncellenir (avSessiz: tek duyuru "{n} içerik daha yüklendi", çağıranın).
   Liste çizili değilse (boş, hata, bulunamadı) ya da son tam çizimden beri gün değiştiyse (inceleme 3) tam çizim yapılır; inceleme 4: o yolda da
   gelen sayfanın çizilen satırları döner (odak ve tek duyuru aynı kural). Sayaç sayacYaz ile (AI satırları yeniden kurulmaz, inceleme 7).
   Döner: eklenen li’ler (boş olabilir) */
function gecmisEkle(gelen){var kap=$('#kayitlar'),g=(gelen||[]).filter(gcUyar);
  if(!kap||kap.hasAttribute('data-durum')||!$('.gc-rows',kap)||gcGun!==gunAnahtar()||bitiyor){gecmisCiz();return kap?$$('.kayit',kap).filter(function(li){return g.indexOf(li._x)>=0}):[]}
  var yeni=satirEkle(kap,g);
  sonSay=sayacMetin(suzulmus());avSessiz();digerBagla(kap);sayacYaz();bitiyorYaz();secDurum();
  return yeni}
/* igux7 inceleme 7: avCiz’in sayaç birleşimi ("50+ taslak · 2 AI Video projesi") çizili AI listesinden — süzgeç ve arama son avCiz’den beri aynı */
function sayacYaz(){var s=$('#av-projeler'),n=s&&!s.hidden?$$('#avp-liste > li').length:0;
  bulYaz([sonSay,n?(n===1?t('1 AI Video projesi'):t('{n} AI Video projesi',{n:n})):''].filter(Boolean).join(' · '))}
/* igux6 (ux 1.4, saklama 1.1; YOL §2-E): meta "Tür · zaman · silinme süresi" — gbux7 sözleşmesi. Ayraç "·" CSS’te, okunmaz.
   igux7 (bul 1.3, ux 1.4): Bugün ve Dün gruplarında satırda yalnız saat ("14:20"; gün grup başlığında), Önceki günler’de goreTarih ("2 gün önce",
   7+ gün kısa tarih). Tam tarih ve saat her zaman <time title>, makine biçimi datetime. gn verilmezse grupNo’dan.
   İnceleme 1: Tab ile gezen ekran okuyucu grup başlığını duymaz — saatin önünde gizli (ck-gizli) "Bugün " / "Dün " (açıklama "Blog Dün 21:03 …") */
function taslakMeta(x,id,gn){var m=el('p','rw-m kayit-ust',null,{id:id}),g=goreTarih(x.tarih),kg=ORNEK?null:silinmeBilgi(x.tarih);if(gn==null)gn=grupNo(x);
  m.appendChild(el('span',null,padAd(x,true)));
  if(g){var z=el('time',null,gn<2?null:g.metin,{datetime:g.iso,title:g.tam});
    if(gn<2){z.appendChild(el('span','ck-gizli',t(GC_GRUP[gn])+' '));z.appendChild(el('span',null,saatYaz(x.tarih)))}m.appendChild(z)}
  /* igux9 (saklama 1.5): silinme süresi de <time> — tam an title'da, makine biçimi datetime; yalnız bugün silinecek data-sil-bugun (--warn) */
  if(kg){var s=el('time','gc-sil',kg.metin,{datetime:kg.iso,title:kg.tam});if(kg.bugun)s.setAttribute('data-sil-bugun','');m.appendChild(s)}
  return m}
function saatYaz(s){try{return new Intl.DateTimeFormat(LOC(),{hour:'2-digit',minute:'2-digit'}).format(tarihNesne(s))}catch(e){return ''}}
/* igux6 (bul 1.4; K/STANDART 1.8 "ya hepsi ikonlu ya hiçbiri"): .rw-i — raydaki tür ikonları (H menüsüyle aynı çizim; yeni ikon yok) 32 px kutuda.
   Görselli video/karuselde ilk görsel karenin (Pexels küçük resmi; medyaDuz süzmüş) 32 px kapağı ikonun üstüne gelir; resim yüklenemezse kalkar,
   ikon görünür. Kutu dekoratif (aria-hidden): tür meta metninde yazılı */
var TIKON={linkedin:[['rect',{x:3,y:3,width:18,height:18,rx:3}],['path',{d:'M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7'}]],
  ig:[['rect',{x:3,y:3,width:18,height:18,rx:5}],['circle',{cx:12,cy:12,r:4}],['path',{d:'M17.5 6.5v.01'}]],
  reels:[['rect',{x:6,y:2,width:12,height:20,rx:3}],['path',{d:'m10.5 9 4 3-4 3z'}]],
  blog:[['path',{d:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z'}],['path',{d:'M14 3v6h6M8 13h8M8 17h5'}]],
  video:[['rect',{x:3,y:5,width:13,height:14,rx:2}],['path',{d:'m16 10 5-3v10l-5-3'}]],
  gorsel:[['rect',{x:3,y:3,width:18,height:18,rx:2}],['circle',{cx:9,cy:9,r:2}],['path',{d:'m21 15-5-5L5 21'}]],
  aivideo:[['rect',{x:3,y:6,width:13,height:13,rx:2}],['path',{d:'m16 11 5-3v9l-5-3'}],['path',{d:'M19 2.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z'}]],
  /* igux6 inceleme 1/6 (tür değil): kopyalama (Stüdyo sayfalarındaki çizim) ve "Aç" ipucunun sağ oku */
  kopya:[['rect',{x:9,y:9,width:12,height:12,rx:2}],['path',{d:'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'}]],ac:[['path',{d:'m9 6 6 6-6 6'}]]};
function turAnahtar(x){return x.p==='linkedin'?'linkedin':x.p==='blog'?'blog':x.p==='video'?(x.tur==='carousel'?'gorsel':'video'):x.p==='instagram'?(x.tur==='reels'?'reels':'ig'):'blog'}
function kapakSrc(md){if(!md||!Array.isArray(md.kar))return '';for(var i=0;i<md.kar.length;i++){var k=md.kar[i];if(k&&(k.t==='f'||k.t==='v')&&k.src)return k.src}return ''}
function satirIkon(x){var s=el('span','rw-i gc-tur',null,{'aria-hidden':'true'}),src=kapakSrc(x.medya);s.appendChild(ikonYap(TIKON[turAnahtar(x)]));
  if(src){var i=el('img','gc-kapak',null,{src:src,alt:'',width:'32',height:'32',loading:'lazy',decoding:'async',referrerpolicy:'no-referrer'});
    i.addEventListener('error',function(){if(i.parentNode)i.parentNode.removeChild(i)});s.appendChild(i)}
  return s}
/* igux6 (ux 2.2): "Önizle" — satırın altında açılır alan (Diğer › Önizle). Tam gövde düz metin: boş satır paragrafı ayırır, satır sonları korunur
   (pre-line); "## Başlık" satırı kalın satır olur (yalnız textContent, HTML yok). İnceleme 4: Markdown işareti ("## ", kapanış " ##") soluk ama
   seçilebilir span’da kalır (aria-hidden): kopyalama hatasında seçilen metin "Kopyala"nın ham gövdesiyle aynı, CMS’e başlıklarıyla yapışır.
   Kapanış dizisi yalnız boşlukla ayrılmışsa sayılır ("## C#" başlığı "C#"). İnceleme 1: en üstte tam başlık (≤480’de görünür; satırda 2 satırda
   kırpılır ve dokunmatikte title görünmez). Video/karuselde
   sahne satırları ile açıklama (aciklama(), "Açıklamayı kopyala" ile aynı ayrım) ayrı bloklar. Üstte ton ve karakter sayısı, altta görsel şeridi
   (seritCiz) ve "Önizlemeyi kapat". Açılınca odak alana geçer (bölge adı okunur); ckOdak.aciklik’e kaydolur: Esc kapatır, odak Diğer tetiğine döner.
   ac: true aç, false kapat, null tersine çevir; odak: açılınca alana odaklan. Döner: önizleme alanı (yoksa null) */
function govdeCiz(kap,metin){String(metin||'').replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/).forEach(function(b){var buf=[];
  var bosalt=function(){if(buf.length){kap.appendChild(el('p','gc-p',buf.join('\n')));buf=[]}};
  b.split('\n').forEach(function(s){var m=/^( {0,3}#{1,6}[ \t]+)(.+?)((?:[ \t]+#+)?)[ \t]*$/.exec(s);if(m){bosalt();var h=el('p','gc-p gc-p--baslik');
    h.appendChild(el('span','gc-md',m[1],{'aria-hidden':'true'}));h.appendChild(el('span',null,m[2]));if(m[3])h.appendChild(el('span','gc-md',m[3],{'aria-hidden':'true'}));kap.appendChild(h)}
    else if(s.trim()||buf.length)buf.push(s)});
  bosalt()})}
function onizleKur(p,x){var ad=el('p','gc-ad',taslakAd(x));if(ORNEK&&x.konu)ad.setAttribute('lang','tr');p.appendChild(ad);var bi=el('p','gc-bilgi');if(x.ton)bi.appendChild(el('span',null,t('Ton: {t}',{t:tonAd(x.ton)})));bi.appendChild(el('span',null,t('{n} karakter',{n:sayi(x.metin.length)})));p.appendChild(bi);
  var g=el('div','gc-govde'),ac=aciklama(x);if(ORNEK)g.setAttribute('lang','tr');
  if(ac){govdeCiz(g,x.metin.slice(0,x.metin.length-ac.length));var a2=el('div','gc-aciklama');govdeCiz(a2,ac);g.appendChild(a2)}else govdeCiz(g,x.metin);
  p.appendChild(g);if(x.medya)p.appendChild(seritCiz(x.medya));
  var li=p.parentNode;p.appendChild(btn('btn-metin kayit-onizle-kapat','Önizlemeyi kapat',null,function(){onizleAc(li,false);var b=$('.kayit-diger-ac',li);if(b)b.focus()}));p._kuruldu=1}
function onizleAc(li,ac,odak){var p=li&&$('.kayit-onizle',li);if(!p)return null;var o=$('[data-onizle]',li);if(ac==null)ac=p.hidden;
  if(ac&&!p._kuruldu)onizleKur(p,li._x);
  p.hidden=!ac;if(o)o.textContent=t(ac?'Önizlemeyi kapat':'Önizle');
  if(p._esc){p._esc();p._esc=null}
  if(ac){var O=window.ckOdak,b=$('.kayit-diger-ac',li);
    if(O&&typeof O.aciklik==='function'&&b)p._esc=O.aciklik(b,p,{kapat:function(){onizleAc(li,false)},acikMi:function(){return li.isConnected&&!p.hidden}})||null;
    if(odak&&typeof p.focus==='function')p.focus()}
  return p}
/* F8b: AI Video projeleri = bu cihazdaki IndexedDB taslakları (aivideo-projeler.js; motor yüklenmez, sunucu isteği yok).
   "Tümü"nde sunucu listesinin üstünde, "AI Video" süzgecinde tek başına görünür. Kayıtlar güvenilmez: yalnız textContent,
   id deseni, renk deseni ve sayı sınırları burada da uygulanır. IndexedDB ya da modül yoksa bölüm ve süzgeç seçeneği gizlidir. */
/* sonSay: sunucu taslak sayısı yazısı (AI Video sayısı avCiz'de eklenir); sunucuBos: süzgeçsiz sunucu listesi boş */
var sonSay='',sunucuBos=false,avListe=null,AV_ID=/^[A-Za-z0-9_-]{8,64}$/,AV_HEX=/^#[0-9a-f]{6}$/,AV_ORAN=/^\d{1,2}:\d{1,2}$/;
function avModul(){var M=window.SmcAvProjeler;return M&&typeof M.liste==='function'&&window.indexedDB?M:null}
function avHref(ek){return yol('aivideo')+ek+(ORNEK&&MOCKHOST?'#ornek':'')}
function avSayi(v,a,b){return typeof v==='number'&&isFinite(v)&&v>=a&&v<=b?Math.round(v):0}
function avYukle(){var M=avModul();if(!M)return Promise.resolve();return M.liste().then(function(l){avListe=Array.isArray(l)?l.slice(0,10):[];avCiz()},function(){avListe=[];avCiz()})}
function avCiz(){
  var s=$('#av-projeler');if(!s)return;
  var M=avModul(),yalniz=plat==='aivideo',ul=$('#avp-liste'),bosK=$('#avp-bos'),yeni=avHref(dil==='en'?'?new=1':'?yeni=1'),sil=avSilinir(M),eds=avEdDurum(),sy;
  $('#kayitlar').hidden=yalniz;var ht=$('#h-taslak');if(ht&&yalniz)ht.hidden=true;
  /* igux3 (saklama 1.3, 2.3): sonuç satırındaki "Stüdyo taslakları 3 gün saklanır." AI Video süzgecinde görünmez (orada yalnız bölümün kendi saklama kutusu);
     öteki her durumda (Tümü, tür süzgeçleri, bulunamadı, liste hatası, yükleniyor) görünür */
  $('.saklama').hidden=yalniz;
  /* igux3 (bul 4.1, saklama 3.1, ux 7.1): taslak yok + AI projesi var → AI listesinin altında tek satırlık ince not ve çizgili "Stüdyo’yu aç" bağlantısı
     (amber değil, §2-B). Yalnız süzgeçsiz Tümü’nde ve sunucu listesi boşken */
  var ty=$('#taslak-yok');if(ty)ty.hidden=!(!yalniz&&M&&sunucuBos&&plat==='hepsi'&&!q&&!bitiyor&&Array.isArray(avListe)&&avListe.length>0);
  if(!M||avListe===null){s.hidden=true;if(yalniz){sy=M?t('Yükleniyor…'):'';$('#bulunamadi').hidden=true;$('#daha').hidden=true}avYeniYaz();bulYaz(sy);return}
  var qq=q.toLocaleLowerCase(LOC()),l=avListe.filter(function(x){return x&&AV_ID.test(String(x.id))&&(!qq||String(x.baslik||'').toLocaleLowerCase(LOC()).indexOf(qq)>=0)});
  /* igux9: "bugün silinecek" süzgecinde AI Video bölümü gizli (cihaz projelerinin süresi yok) */
  s.hidden=!(yalniz||(plat==='hepsi'&&!bitiyor&&(!qq||l.length>0)));
  ul.textContent='';ul.hidden=!l.length;bosK.hidden=l.length>0||!!qq;
  $('#avp-yeni').setAttribute('href',yeni);$('#avp-olustur').setAttribute('href',yeni);avYeniYaz();
  /* igux6 (ux 1.2/1.6, 9.2; YOL §2-A): AI satırı da satır ailesinde (li.rw.avp): .rw-i AI Video ikonu + renk şeridi küçük kapak olarak üstünde
     (forced-colors’ta kapak gizli, ikon görünür), .rw-t başlık (en çok 2 satır), .rw-m "göreli tarih · sahne · oran · süre" (<time datetime title>;
     türev etiketi kendi satırında başta), .rw-a "Aç" ipucu + Diğer. Bölüm başlığı "AI Video projeleri" tür adını söyler: meta tekrar etmez */
  l.forEach(function(x){
    var ad=String(x.baslik||'').slice(0,60)||'AI video',li=el('li','rw avp'),ic=el('span','rw-i gc-tur gc-av',null,{'aria-hidden':'true'}),sr=el('span','avp-serit gc-renk');
    ic.appendChild(ikonYap(TIKON.aivideo));
    (Array.isArray(x.renkler)?x.renkler.slice(0,3):[]).forEach(function(h){if(typeof h==='string'&&AV_HEX.test(h)){var r=el('span','avp-renk');r.style.setProperty('--avp-r',h);sr.appendChild(r)}});
    if(sr.children.length)ic.appendChild(sr);li.appendChild(ic);
    /* AV 14 (O13): satırın tamamı tıklanır = başlık bağlantısı (::after satırı kaplar); "Aç" yalnız görsel ipucu (aria-hidden, odaklanmaz):
       satırda tek etkileşimli öğe, iç içe etkileşim yok. Ekran okuyucu adı "Aç: <başlık>", ayrıntı (tarih · sahne · oran · süre) aria-describedby ile */
    var h=avHref((dil==='en'?'?draft=':'?taslak=')+x.id),uid='avp-u-'+x.id;
    var b=el('div','rw-b'),hb=el('h3','rw-t avp-ad',null,{title:ad});hb.appendChild(el('a','avp-bag',ad,{href:h,'aria-label':t('Aç: {k}',{k:ad}),'aria-describedby':uid}));b.appendChild(hb);
    var u=el('p','rw-m avp-ust',null,{id:uid}),n=avSayi(x.sahne,0,99),su=avSayi(x.sure,1,600),g=avSayi(x.tarih,1,8.64e15)?goreTarih(x.tarih):null;
    /* igux1 (Y7): türev proje etiketi ("Geliştirilmiş · <ebeveyn>", "Benzeri · …"; aivideo-projeler.js etiket, AI Video listesiyle aynı dize) meta satırının başında */
    var et=M&&typeof M.etiket==='function'?M.etiket(x,dil==='en'):'';if(et)u.appendChild(el('span','avp-etiket',et));
    if(g)u.appendChild(el('time',null,g.metin,{datetime:g.iso,title:g.tam}));
    u.appendChild(el('span',null,n===1?t('1 sahne'):t('{n} sahne',{n:n})));
    if(typeof x.oran==='string'&&AV_ORAN.test(x.oran))u.appendChild(el('span',null,x.oran));
    if(su)u.appendChild(el('span',null,t('{n} sn',{n:su})));
    b.appendChild(u);li.appendChild(b);
    /* AX18 → igux4 (ux 2.3): "Aç" görsel ipucu + "Diğer" (⋯; taslak satırıyla aynı kit menüsü, içinde tehlike renginde Sil). Diğer bağlantının
       ::after katmanının üstünde (konumlu, DOM’da sonra). 390 genişlikte de iki öğe görünür: satırın tek görünen etiketi artık "Sil" değil */
    /* inceleme 6: "Aç" ipucu ikincil mürekkep + sağ ok (gidiş ipucu; hayalet düğme "Kopyala"dan ayrılır); ≤360’ta gizli (satırın tamamı bağlantı) */
    var ey=el('div','rw-a avp-eylem'),ai=el('span','btn btn-cizgi btn-kucuk avp-ac',t('Aç'),{'aria-hidden':'true'});ai.appendChild(ikonYap(TIKON.ac));ey.appendChild(ai);
    /* igux11 (yeniden 2.2, saklama 1.4; YOL §2-C): Diğer menüsünde Sil’den önce Editör’de düzenle (avEdOge çizimdeki duruma göre gizler; sonra avEdYaz) */
    if(sil||eds!=='yok'){var m=digerKur('avp-diger','ad-'+x.id,ad,['data-avp-diger',x.id]),u1=el('ul','ck-acilir__liste');avEdOge(u1,x,eds);m.p.appendChild(u1);
      if(sil){var u2=el('ul','ck-acilir__liste');m.p.appendChild(el('hr','ck-acilir__ayrac'));
        digerOge(u2,'button','Sil',{'data-avp-sil':x.id},function(){avSil(x)},'ck-acilir__oge--tehlike avp-sil');m.p.appendChild(u2)}
      ey.appendChild(m.k)}
    li.appendChild(ey);ul.appendChild(li);
  });
  digerBagla(ul);
  /* Tümü: sunucu listesi boşken tek boş durum kalsın (AI proje yoksa bölüm gizli; varsa "Henüz taslak yok" gizli, süzgeç açık);
     sonuç sayısı AI Video eşleşmelerini de söyler; arama AI’da eşleşirse "bulunamadı" iletisi çelişmesin */
  if(!yalniz){
    /* AX18: son AI projesi silinince sunucu listesi de boşsa tek boş durum geri gelir (süzgeç/boş kuralı gecmisCiz ile aynı) */
    if(sunucuBos){var avVar=avListe.length>0;$('#gecmis-bos').hidden=avVar;suzgecGoster(avVar);if(!avVar)s.hidden=true}
    var ek=!s.hidden&&l.length?(l.length===1?t('1 AI Video projesi'):t('{n} AI Video projesi',{n:l.length})):'';
    /* igux2: ilk taslak yanıtı gelene dek (iskeletin gizli durum satırı #kayitlar-durum duruyorken) sayaç boş kalır: AI sayısı tek başına
       "sonuç" gibi okunmasın, tek duyuru yanıt gelince */
    if(!$('#kayitlar-durum'))sy=[sonSay,ek].filter(Boolean).join(' · ');
    if(qq&&l.length&&!s.hidden)$('#bulunamadi').hidden=true;
  }
  if(yalniz){$('#daha').hidden=true;$('#bulunamadi').hidden=!(qq&&!l.length);sy=l.length===1?t('1 AI Video projesi'):t('{n} AI Video projesi',{n:l.length})}
  bulYaz(sy);
}
/* igux3 (bul 2.3, 4.2; kit bilesenler §14 "Boş (süzme sonucu)"): bulunamadı iki dizede. Arama varsa "“{q}” için sonuç yok" + metin + "Süzgeçleri
   temizle"; yalnız tür seçiliyse "Bu türde içerik yok" + "Tüm türleri göster" (aynı düğme: arama boşken temizlemek tüm türlere döner). Durum
   görünürken sayaç gizlenir (ck-gizli; "0 taslak" boş durumu tekrarlamaz) ama durum başlığını duyurur (§2-F: tek duyuru #sonuc-say).
   avCiz'in her çıkışında çağrılır ve sayacı tek o yazar (n: avCiz’in sayaç metni; undefined = dokunma). q kullanıcı metni: yalnız textContent.
   igux3 inceleme 1: istek sürerken (#kayitlar[aria-busy]) durum yazılmaz — eski başlık ve düğme görselde (soluk) kalır, sayaç boş ve gizli; yeni
   arama ya da tür yanıt gelmeden "sonuç yok" diye duyurulmaz, her harf ayrı duyuru üretmez. Yanıtta tek duyuru; aynı metin yeniden yazılmaz. */
function bulYaz(n){var b=$('#bulunamadi'),s=$('#sonuc-say'),bb=$('#bul-b'),bm=$('#bul-m'),tb=$('#temizle'),k=$('#kayitlar');if(!b||!s)return;var on=!b.hidden;
  if(on&&k&&k.getAttribute('aria-busy')==='true')n='';
  /* igux9: "bugün silinecek" süzgecinde sonuç yoksa "Bugün silinecek taslak yok" (daha eski sayfa varken "Yüklenen {m} taslakta…": ötesi bilinmez)
     + "Tüm taslakları göster" (tür de seçiliyse "Süzgeçleri temizle"); arama varsa arama iletisi önce */
  else if(on&&bb&&bm&&tb){var ara=!!q;bb.textContent=ara?t('“{q}” için sonuç yok',{q:q}):bitiyor?(dahaVar?t('Yüklenen {m} taslakta bugün silinecek yok',{m:liste.length}):t('Bugün silinecek taslak yok')):t('Bu türde içerik yok');bm.hidden=!ara;
    tb.textContent=t(ara?'Süzgeçleri temizle':bitiyor?(plat==='hepsi'?'Tüm taslakları göster':'Süzgeçleri temizle'):'Tüm türleri göster');n=bb.textContent}
  if(typeof n==='string'&&s.textContent!==n)s.textContent=n;
  s.className='sonuc-say'+(on?' ck-gizli':'')}
/* igux11 (yeniden 2.2, saklama 1.4; YOL §2-C/§2-D): AI satırının Diğer menüsünde "Editör’de düzenle" — /ai-video?taslak=<id>&editore=1 (EN ?draft=;
   igux12: AI Video projeyi açınca var olan onay penceresini bir kez açar, kendiliğinden aktarmaz). Durum aivideo-editore.js durumAl ile aynı kural,
   yalnız okunur: smcHak.editor {acik,kilit} (hak-cip.js, olay smc:editor), yoksa sessionStorage smc-editor ('1' açık, 'k' kilitli).
   acik → bağlantı; kilit → var olan Pro gösterimi (aivideo-editore.js kilit bağlantısı: aynı ad + "Pro" rozeti, fiyat sayfasının Pro planı; hak-cip.js
   proRozet gibi rozet aria-hidden, ad "· Pro’da var" ile okunur); yok → öğe yok. İki öğe de çizilir, li düzeyinde gizlenir (bayrak olayında liste
   yeniden çizilmez: odak kopmaz; avEdYaz smc:editor'da günceller). Görünür öğesi kalmayan menü (Sil yok + Editör yok) gizlenir. Tek istisna:
   çizimde menü hiç kurulmadıysa (Sil yok + Editör bilinmiyordu) ve Editör sonradan açık/kilitli gelirse liste bir kez yeniden çizilir. Aktarım mantığı aivideo-editore.js'te, değişmez. */
function avEdDurum(){var H=window.smcHak,e=H&&H.editor,v=null;if(e&&(e.acik===true||e.kilit===true))return e.acik?'acik':'kilit';if(e&&e.acik===false)return 'yok';
  try{v=sessionStorage.getItem('smc-editor')}catch(_){}return v==='1'?'acik':v==='k'?'kilit':'yok'}
function avEdOge(ul,x,s){
  var a=digerOge(ul,'a','Editör’de düzenle',{href:avHref((dil==='en'?'?draft=':'?taslak=')+x.id+'&editore=1')});a.setAttribute('data-avp-ed','acik');a.hidden=s!=='acik';
  var k=digerOge(ul,'a','Editör’de düzenle',{href:dil==='en'?'/en/pricing#pl-pro':'/fiyatlar#pl-pro','aria-label':t('Editör’de düzenle · Pro’da var')}),o=k.children[0];
  o.appendChild(el('span','ck-rozet ck-rozet--bilgi','Pro',{'data-pro-rozet':'','aria-hidden':'true'}));k.setAttribute('data-avp-ed','kilit');k.hidden=s!=='kilit'}
function avEdYaz(){var s=avEdDurum();if(s!=='yok'&&$$('#avp-liste>li').length&&!$$('#avp-liste li[data-avp-ed]').length){avCiz();return}
  $$('#avp-liste li[data-avp-ed]').forEach(function(li){li.hidden=li.getAttribute('data-avp-ed')!==s});
  $$('#avp-liste .avp-diger').forEach(function(k){k.hidden=!$$('.ck-acilir__liste>li',k).some(function(li){return !li.hidden})})}
/* igux11 (saklama 1.3/1.4/3.2; YOL §2-H): "Ne ne kadar saklanır?" açıklamasındaki ve ilk kullanım boşundaki "başka yerler" satırındaki bağlantılar
   ([data-gc-erisim] av | vp | ed | ku) yalnız o erişim açıkken görünür; satırların metni (süreler) her durumda kalır. Hepsi yalnız okunur:
   av = raydaki AI Video bağlantısı (avYeniAcik), vp = smcHak.viralpro (Viral Pro; yedek sessionStorage smc-viralpro + smc-aivideo, hak-cip.js kuralı),
   ed = smcHak.editor.acik (yedek smc-editor '1'), ku = smcHak.kutuphane.acik (yedek smc-kutuphane '1'). Kilitli (Pro) ürün bağlantı almaz.
   Boş durum satırı (#gc-baska) Viral Pro ya da Editör'den biri açıksa görünür, her cümle kendi erişimiyle. Bayraklar ve kilitliMi değişmez. */
function gcErisim(){var H=window.smcHak||{},g=function(k){try{return sessionStorage.getItem(k)}catch(e){return null}},
  ac=function(o,k,k2){return o&&typeof o.acik==='boolean'?o.acik:g(k)==='1'&&(!k2||g(k2)==='1')};
  return {av:avYeniAcik(),vp:ac(H.viralpro,'smc-viralpro','smc-aivideo'),ed:ac(H.editor,'smc-editor'),ku:ac(H.kutuphane,'smc-kutuphane')}}
function gcErisimYaz(){var e=gcErisim(),b=$('#gc-baska');$$('[data-gc-erisim]').forEach(function(x){x.hidden=!e[x.getAttribute('data-gc-erisim')]});if(b)b.hidden=!(e.vp||e.ed)}
/* igux1 (yeniden 5.2): "Yeni AI Video" / "AI Video oluştur" yalnız raydaki AI Video bağlantısı görünürken (hak-cip.js avLink: /gen/quota aivideo
   bayrağı, yalnız okunur). Var olan projeleri açma ve silme her durumda açık kalır. */
function avYeniAcik(){var a=typeof d.querySelector==='function'?d.querySelector('.st-rail a.st-link[data-aivideo]'):null;return !!(a&&!a.hidden)}
/* igux1 inceleme: bayrak olayında (smc:aivideo) liste yeniden çizilmez (odaktaki Sil DOM'dan kopar, #sonuc-say yeniden yazılır);
   yalnız iki bağlantının görünürlüğü ile sayaç/10-10 başlığı güncellenir. avCiz de aynı yolu kullanır. */
function avYeniYaz(){var y=avYeniAcik(),a=$('#avp-yeni'),o=$('#avp-olustur'),n=Array.isArray(avListe)?avListe.length:0;
  if(a)a.hidden=!n||!y;if(o)o.hidden=!y;avSayacCiz(n);
  /* igux3 (igux1 inceleme 8): AI Video süzgeç seçeneği, yeni proje açamayan (raydaki bağlantı gizli) ve bu tarayıcıda projesi olmayan hesapta
     gizli: seçilince eylemsiz boş liste kalmasın. Seçiliyken gizlenmez (son proje silinince seçim elden alınmaz); IndexedDB/modül yoksa hep gizli */
  /* igux8: seçenek "Tür" menüsündeki AI Video öğesi (#tur-aivideo; li düzeyinde gizlenir) */
  var pa=$('#tur-aivideo'),pc=pa&&pa.parentNode;if(pc)pc.hidden=!avModul()||(!n&&!y&&plat!=='aivideo')}
/* igux1 (saklama 2.2): başlıkta "n / 10 proje" rozeti (AI Video sayfasındaki aivideo-taslak-liste.js ust() sayacıyla aynı kalıp). Nötr ck-rozet,
   8 ve üstünde --uyari; rozet aria-hidden, sayı h2'nin aria-describedby'ından okunur. 10/10'da saklama kutusu tek uyarıya döner: başlığı
   aivideo-taslak-yaz.js M.dolu (mevcut dize), altında saklama cümlesi. Kutu canlı bölge değil (tek duyuru #sonuc-say).
   İnceleme: M.dolu "yeni proje için birini sil" der; yeni proje açılamayan hesapta (avYeniAcik yanlış) başlık çıkmaz, yalnız rozet uyarı tonunda. */
var AV_SINIR=10;
function avSayacCiz(n){var r=$('#avp-sayac'),k=$('#avp-not'),b=$('#avp-dolu');if(!r)return;
  n=typeof n==='number'&&n>0?Math.min(Math.floor(n),99):0;var dolu=n>=AV_SINIR&&avYeniAcik(),TY=window.SmcAvTaslakYaz,dm=dolu&&TY&&typeof TY.metin==='function'?TY.metin('dolu',dil==='en'):'';
  r.textContent=n?t('{n} / {m} proje',{n:n,m:AV_SINIR}):'';r.className='ck-rozet avp-sayac'+(n>=8?' ck-rozet--uyari':'');r.hidden=!n;
  if(k)k.className='ck-uyari avp-not'+(dm?' ck-uyari--uyari':'');if(b){b.textContent=dm;b.hidden=!dm}}
/* AX18 (A 12.1): AI Video projesini sil — yalnız bu cihaz (IndexedDB), sunucuya istek yok. Onaysız; ham kayıt (logo dahil) bellekte,
   kitin eylemli toast'u "Geri al" aynen geri yazar (kendiliğinden kapanmaz, WCAG 2.2.1; Esc kapatır). Sözleşme AI Video proje listesiyle
   aynı (SmcAvProjeler.sil/geriYaz → SmcAvTaslakYaz). Odak (igux4): sonraki projenin "Diğer" tetiği (Sil o menüde), yoksa öncekinin, yoksa bölüm/sayfa başlığı (body'ye asla).
   İnceleme: odak son çizimden SONRA verilir (bekleyen yazıldıysa ya da kayıt başka sekmede silinmişse liste cihazdan yeniden okunur);
   art arda silmeler TEK bildirimde birikir ("2 proje silindi · Geri al" hepsini geri yazar; açık bildirim kapatılınca birikim sıfırlanır);
   silme ve geri alma sırasında sonuç sayısı sessiz güncellenir (bildirimle çifte duyuru olmasın). */
var avMesgul=false,avGeri=null;
function avSilinir(M){var C=window.ck;return !!(M&&typeof M.silinebilir==='function'&&M.silinebilir()&&C&&typeof C.toast==='function')}
function avDigerSec(id){return '#avp-liste [data-avp-diger="'+CSS.escape(String(id))+'"]'}
function avSessiz(){var s=$('#sonuc-say');if(!s)return;s.setAttribute('aria-live','off');clearTimeout(avSessiz.z);avSessiz.z=setTimeout(function(){s.setAttribute('aria-live','polite')},1500)}
function avSil(x){var M=avModul(),C=window.ck;if(avMesgul||!avSilinir(M))return;avMesgul=true;
  var j=$$('#avp-liste .avp-diger-ac').indexOf($(avDigerSec(x.id)));
  M.sil(x.id).then(function(r){avMesgul=false;avSessiz();
    var ham=r&&r.ham,yaz=r&&r.yazilan;avListe=(avListe||[]).filter(function(z){return z&&z.id!==x.id});
    var bitti=function(){var l=$$('#avp-liste .avp-diger-ac'),og=odakVer([j>=0&&(l[j]||l[j-1]),'#h-avp','#h-gecmis']);
      if(ham)avBildir(M,ham,yaz?t('Kaydedilmemiş proje kaydedildi'):'',og);else C.toast({metin:t('Proje silindi.'),tur:'basari'})};
    if(yaz||!ham)avYukle().then(bitti);else{avCiz();bitti()}
  },function(){avMesgul=false;avYukle();C.toast({metin:t('Proje silinemedi; sayfayı yenileyip yeniden dene.'),tur:'hata'})});
}
function avBildir(M,ham,ek,og){var C=window.ck,G=avGeri,e=G&&G.t&&G.t.el,acik=!!(e&&e.isConnected&&!e.hasAttribute('data-cikis'));
  var g={hamlar:(acik?G.hamlar:[]).concat([ham])},n=g.hamlar.length;
  if(acik&&typeof G.t.kapat==='function')G.t.kapat();
  g.t=C.toast({metin:(n>1?t('{n} proje silindi',{n:n}):t('Proje silindi'))+(ek?'. '+ek:''),tur:'basari',eylem:t('Geri al'),odakGeri:og||undefined,
    eylemFn:function(){if(avGeri===g)avGeri=null;avGeriYaz(M,g.hamlar)}})||null;avGeri=g}
function avGeriYaz(M,hamlar){var C=window.ck,s=[];avSessiz();
  hamlar.reduce(function(p,h){return p.then(function(){return M.geriYaz(h).then(function(y){s.push({id:h.id,y:y})},function(){s.push({id:h&&h.id,y:null})})})},Promise.resolve())
  .then(avYukle).then(function(){
    var say=function(v){return s.filter(function(z){return z.y===v}).length},ok=s.filter(function(z){return z.y===true}),n=ok.length;
    odakVer([n&&$(avDigerSec(ok[0].id)),'#h-avp','#h-gecmis']);
    if(say('dolu'))C.toast({metin:t('Proje geri alındı ama cihazda 10/10 proje var; bir projeyi silince kaydedilir, silmeden bu sayfadan çıkarsan kaybolur.'),tur:'bilgi',sure:0});
    else if(say(null))C.toast({metin:t('Proje geri alınamadı.'),tur:'hata'});
    else if(say(false))C.toast({metin:t('Bu projenin daha yeni bir sürümü kayıtlı; o korundu.'),tur:'bilgi'});
    else C.toast({metin:n>1?t('{n} proje geri alındı.',{n:n}):t('Proje geri alındı.'),tur:'basari'});
  });
}
/* igux5 (ux 6.1, yeniden 4.1/4.2; YOL §2-F): kopyalama geri bildirimi kit toast’unda — kart içi role=status yok, satırın yüksekliği değişmez.
   metin = tam gövde ("Kopyala") ya da yalnız açıklama (Diğer › Açıklamayı kopyala; okM "Açıklama kopyalandı."); a = satır (li.rw.kayit).
   Başarı: ck.toast basari (6 sn, kitin tek polite bölgesi). Hata: ck.toast hata (kapanmaz, role=alert) + satırın önizlemesi açılır ve
   kopyalanacak metin Range ile seçili gelir (Ctrl/⌘+C ile kopyalanır); seçim kurulamazsa eski "elle kopyala" cümlesi. Aynı anda tek
   kopyalama bildirimi: yenisi öncekini kapatır (hata toast’ları birikip odak alanını örtmez). Kit yoksa ortak duyuru bölgesi. */
var kopyaT=null;
function kopyaBildir(tr,tur){var C=window.ck;if(kopyaT&&typeof kopyaT.kapat==='function')kopyaT.kapat();kopyaT=null;
  if(!C||typeof C.toast!=='function'){mesgulDuyur(tr);return}kopyaT=C.toast({metin:t(tr),tur:tur})||null}
/* igux6: önizlemede kopyalanacak bölümü seçer — açıklama (video/karusel) ayrı blokta (.gc-aciklama), tam gövde .gc-govde. true = seçildi */
function metinSec(m){try{var s=window.getSelection&&window.getSelection();if(!m||!s||!d.createRange)return false;
  var r=d.createRange();r.selectNodeContents(m);s.removeAllRanges();s.addRange(r);return true}catch(e){return false}}
function kopyala(metin,a,okM){
  var ok=function(){kopyaBildir(okM||'Kopyalandı.','basari')},no=function(){var p=onizleAc(a,true),m=p&&(okM&&$('.gc-aciklama',p)||$('.gc-govde',p));
    kopyaBildir(metinSec(m)?'Kopyalanamadı; metin seçildi, Ctrl/⌘+C ile kopyala.':'Kopyalanamadı. Metni seçip elle kopyala.','hata')};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(String(metin)).then(ok,no);else no()}catch(e){no()}
}
/* igux5 (saklama 5.1, ux 5.1, yeniden 3.1/3.2; YOL §2-F): taslak silme = iyimser kaldırma + kit "Geri al" toast’u — AI Video silmesi (avBildir)
   ve Viral Pro Projeler ile aynı kalıp: onay yok, eylemli toast kendiliğinden kapanmaz (WCAG 2.2.1), sayfanın tepesinde şerit yok (kayma 0).
   Sözleşme aynı: POST /app/drafts/:id/delete. İstek yalnız şu anlarda gider: toast kapanınca (×, Esc zinciri, kitin kalıcı toast sınırı),
   toast yokken yeni bir silmede ve sayfadan çıkarken (pagehide, keepalive). Liste yenilemesi (arama, tür, "Daha eski") göndermez: bekleyen
   taslaklar gelen sayfadan süzülür (taslakGetir). Art arda silmeler tek toast’ta birikir ("{n} taslak silindi."), Geri al hepsini getirir.
   bekleyen: [{x, i: listedeki yeri, n: silindiği andaki liste nesli}]; silNesil liste sunucudan yeniden kurulunca artar.
   igux14 (Karar L): gidenler = toast’u kapanmış, sunucuya sırayla gönderilen (henüz yanıtı gelmemiş) taslaklar; silSira = gönderim zinciri
   (iki toplu silme aynı anda koşmaz). Liste yenilemesi gidenleri de süzer (bekleyenMi): istek sırası uzarken silinen satır geri görünmez. */
var silT=null,silNesil=0,gidenler=[],silSira=Promise.resolve();
function digerSec(id){return '#kayitlar [data-diger="'+CSS.escape(String(id))+'"]'}
function bekleyenMi(id){var s=String(id),f=function(p){return String(p.x.id)===s};return bekleyen.some(f)||gidenler.some(f)}
function silAcik(){var e=silT&&silT.api&&silT.api.el;return !!(e&&e.isConnected&&!e.hasAttribute('data-cikis'))}
/* sayaç (#sonuc-say) silme ve geri almada sessiz güncellenir (avSessiz; AI silmesiyle aynı): tek duyuru toast’un.
   odak (Faz 6 → igux4): sonraki taslağın "Diğer" tetiği (Sil o menüde), yoksa öncekinin, yoksa #h-gecmis (body’ye asla) */
function silAc(x){
  var i=liste.indexOf(x);if(i<0)return;
  if(!silAcik())silGonder(false);
  var f0=suzulmus(),j=f0.indexOf(x);liste.splice(i,1);bekleyen.push({x:x,i:i,n:silNesil});avSessiz();gecmisCiz();
  var f=suzulmus(),h=j>=0?(f[j]||f[j-1]):null;odakVer([h&&$(digerSec(h.id)),'#h-gecmis']);
  silBildir(h?h.id:null);
}
/* igux14: toplu silme — seçili (o an görünen) taslaklar igux5 silmesiyle aynı yoldan: iyimser kaldırma, bekleyen’e listedeki yerleriyle (sırayla
   çıkarılır: Geri al sondan başa koyunca yerler kaymaz), tek toast’ta birikir (açık toast varsa sayısına eklenir). Kip kapanır; odak "Seç"e
   (taslak kalmadıysa sayfa başlığına), toast kapanınca da oraya döner. Sunucu isteği toast kapanınca, tek tek ve sırayla (silGonder) */
function secSil(){var xs=suzulmus().filter(function(x){return secili[String(x.id)]===1});if(!xs.length)return;
  if(!silAcik())silGonder(false);
  xs.forEach(function(x){var i=liste.indexOf(x);if(i<0)return;liste.splice(i,1);bekleyen.push({x:x,i:i,n:silNesil})});
  secKapat();avSessiz();gecmisCiz();
  odakVer([secB(),'#h-gecmis']);
  silBildir(null,secB);
}
/* açık toast varsa yerine birikmiş sayıyla yenisi (eskisinin kapanışı silmeyi göndermez). odakGeri canlı okunur (kit kapanışta okur): ×’te o an
   çizili sonraki "Diğer" ya da #h-gecmis (liste arada yeniden çizilse de kopuk öğeye gitmez); Geri al’da geri gelen taslağın "Diğer"i */
function silBildir(hid,yedek){var C=window.ck,G=silT,n=bekleyen.length;
  if(!C||typeof C.toast!=='function'){silGonder(false);bildir('Taslak silindi.','ok');return}
  if(G){G.eski=true;if(G.mo)G.mo.disconnect();if(G.api&&typeof G.api.kapat==='function')G.api.kapat()}
  var g={eski:false,mo:null,api:null,odak:null};
  var o={metin:n>1?t('{n} taslak silindi.',{n:n}):t('Taslak silindi.'),tur:'basari',eylem:t('Geri al'),
    get odakGeri(){return g.odak||(hid!=null&&$(digerSec(hid)))||(yedek&&yedek())||$('#h-gecmis')||undefined},
    eylemFn:function(){if(silT!==g)return;silBitir(g);g.odak=geriAl()}};
  silT=g;g.api=C.toast(o)||null;
  var te=g.api&&g.api.el,MO=window.MutationObserver;
  if(!te||typeof MO!=='function'){silBitir(g);silGonder(false);return}
  g.mo=new MO(function(){if(silT===g&&!g.eski&&(!te.isConnected||te.hasAttribute('data-cikis'))){silBitir(g);silGonder(false)}});
  g.mo.observe(te,{attributes:true,attributeFilter:['data-cikis']});if(te.parentNode)g.mo.observe(te.parentNode,{childList:true});
}
function silBitir(g){g.eski=true;if(g.mo){g.mo.disconnect();g.mo=null}if(silT===g)silT=null}
/* sayfadan çıkış: bekleyenler keepalive ile gider; toast da kapanır (sayfa geri önbellekten dönerse işe yaramayan Geri al kalmaz) */
function silCikis(){var g=silT;silGonder(true);if(g){silBitir(g);if(g.api&&typeof g.api.kapat==='function')g.api.kapat()}}
/* Geri al: bekleyenlerin hepsi listeye döner (sondan başa: aynı nesilde yerler kaymaz); odak ilk silinenin "Diğer"ine (süzgeç dışındaysa başlığa).
   igux5 inceleme: o anki listeye girmeyen taslak varsa toast nerede görüneceğini söyler (süzgeç ya da "Daha eski") */
function geriYok(r){for(var k=0;k<r.length;k++)if(r[k]==='s')return 's';for(k=0;k<r.length;k++)if(r[k]==='d')return 'd';return ''}
function geriAl(){var l=bekleyen,C=window.ck,r=[];bekleyen=[];if(!l.length)return null;
  for(var k=l.length-1;k>=0;k--)r.push(geriKoy(l[k]));avSessiz();gecmisCiz();
  var y=geriYok(r),n=l.length,m=y==='s'?(n>1?'{n} taslak geri alındı; süzgeçleri temizleyince görünür.':'Taslak geri alındı; süzgeçleri temizleyince görünür.')
    :y==='d'?(n>1?'{n} taslak geri alındı; “Daha eski taslakları göster” ile görünür.':'Taslak geri alındı; “Daha eski taslakları göster” ile görünür.')
    :(n>1?'{n} taslak geri alındı.':'Taslak geri alındı.');
  if(C&&typeof C.toast==='function')C.toast({metin:t(m,{n:n}),tur:'basari'});
  var e=$(digerSec(l[0].x.id))||$('#h-gecmis');if(e&&typeof e.focus==='function')e.focus();return e}
/* liste silindiğinden beri değişmediyse eski yerine; değiştiyse (arama, tür, yeni sayfa) yalnız o anki süzgece uyuyor ve yüklü aralıktaysa
   kimlik sırasıyla (liste yeniden eskiye). Uymayan taslak sunucuda duruyor: süzgeç temizlenince ya da "Daha eski" ile gelir.
   igux5 inceleme: liste kimlikle bakılır (silme isteği sürerken gelen sunucu yanıtı aynı taslağı yeni nesneyle getirmiş olabilir; çift satır olmaz).
   Döner: true = listede, 's' = süzgece uymadı, 'd' = yüklü aralığın dışında ("Daha eski" getirir) */
function geriKoy(p){var x=p.x,sx=String(x.id);if(liste.some(function(z){return String(z.id)===sx}))return true;
  if(p.n===silNesil){liste.splice(Math.min(p.i,liste.length),0,x);return true}
  var qq=q.toLocaleLowerCase(LOC());if(!platUyar(x)||(qq&&(x.konu+'\n'+x.metin).toLocaleLowerCase(LOC()).indexOf(qq)<0))return 's';
  var id=+x.id,k=0;while(k<liste.length&&+liste[k].id>id)k++;
  if(k>=liste.length&&dahaVar)return 'd';
  liste.splice(k,0,x);return true}
/* kalici değilse Promise<boolean> döner: true = hepsi silindi (ya da bekleyen yoktu), false = hata yolu (başarısızlar listeye geri eklendi).
   Her taslak kendi isteğiyle (sözleşme aynı); 404 = zaten silinmiş = başarı. Oturum/izin hatası sayfa düzeyinde (genelHata, #not), öteki
   hatalar tek hata toast’unda (kapanmaz); kod gösterilmez, satır listeye döner.
   igux14 (Karar L: toplu uç yok): istekler SIRALI — biri yanıtlanınca sonraki gider (worker CPU’su ve oran sınırı); toplu silmeler de silSira
   zincirinde arka arkaya. Yarıda hata: kalanlar gönderilmez, hatalıyla birlikte listeye döner; o ana kadar silinenler toast’ta sayılır
   ("{n} taslak silindi. 3 taslak silinemedi, …"). igux14 inceleme 4: sırada bekleyen sonraki toplu silmeler de durur (gidenlerin hepsi listeye
   döner, tek hata toast’u; o partilerin sırası gelince gönderecek taslak kalmaz) — oran sınırı/sunucu hatasında üstüne istek gitmez. Sayfadan çıkışta (kalici) sıra beklenemez: bekleyenler ve sırada kalan gidenler keepalive ile
   tek tek gider (zaten silinmiş olan 404 = başarı); sıra bunları atlar */
function silYol(p){return '/app/drafts/'+encodeURIComponent(p.x.id)+'/delete'}
function gidenCikar(p){var i=gidenler.indexOf(p);if(i>=0)gidenler.splice(i,1)}
function silGonder(kalici){
  var l=bekleyen;if(kalici&&gidenler.length){l=l.concat(gidenler);gidenler=[]}
  if(!l.length)return Promise.resolve(true);bekleyen=[];if(ORNEK)return Promise.resolve(true);
  if(kalici){var tok=tokenAl(),h={'Accept':'application/json','Content-Type':'application/json'};if(tok)h.Authorization='Bearer '+tok;
    l.forEach(function(p){try{fetch(API+silYol(p),{method:'POST',headers:h,body:'{}',credentials:'omit',mode:'cors',keepalive:true}).catch(function(){})}catch(e){}});return}
  gidenler=gidenler.concat(l);
  var s=silSira.then(function(){return silSirali(l)});silSira=s.then(null,function(){});return s}
function silSirali(l){var ok=0,i=0;
  function adim(){while(i<l.length&&gidenler.indexOf(l[i])<0)i++;if(i>=l.length)return Promise.resolve(null);
    var p=l[i++];return istek(silYol(p),'POST',{}).then(function(j){if(j._s===200||j._s===404){gidenCikar(p);ok++;return adim()}return {p:p,j:j}})}
  return adim().then(function(z){if(!z)return true;
    var kalan=gidenler;gidenler=[];if(!kalan.length)return true;
    /* igux5 inceleme: sayaç burada da sessiz (tek duyuru hata toast’unun); listeye girmeyen taslak için toast nerede görüneceğini söyler */
    var gr=[];for(var k=kalan.length-1;k>=0;k--){kalan[k].n=-1;gr.push(geriKoy(kalan[k]))}avSessiz();koru($('#kayitlar'),gecmisCiz);
    var j=z.j,C=window.ck,n=kalan.length,ag=j._s===0,y=geriYok(gr);
    if(j._s===401||j._s===403){genelHata(j);return false}
    var m=ag?(n>1?'{n} taslak silinemedi, listeye geri eklendi. Bağlantını kontrol edip yeniden dene.':'Taslak silinemedi, listeye geri eklendi. Bağlantını kontrol edip yeniden dene.')
      :(n>1?'{n} taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.':'Taslak silinemedi, listeye geri eklendi. Birazdan yeniden dene.');
    var mt=t(m,{n:n});
    if(y)mt=t(y==='s'?(n>1?'{n} taslak silinemedi; süzgeçleri temizleyince listede görünür.':'Taslak silinemedi; süzgeçleri temizleyince listede görünür.')
      :(n>1?'{n} taslak silinemedi; “Daha eski taslakları göster” ile listede görünür.':'Taslak silinemedi; “Daha eski taslakları göster” ile listede görünür.'),{n:n})+' '+t(ag?'Bağlantını kontrol edip yeniden dene.':'Birazdan yeniden dene.');
    if(ok)mt=t(ok===1?'1 taslak silindi.':'{n} taslak silindi.',{n:ok})+' '+mt;
    if(C&&typeof C.toast==='function')C.toast({metin:mt,tur:'hata'});else bildir(mt,'hata');
    return false;
  });
}
/* igux14 (yeniden 7.1; YOL igux14): seçim kipi. Başlıkta "Seç" (#gc-sec-ac, btn-hafif, aria-pressed; yalnız çizili taslak satırı varken görünür,
   yeri hep ayrılı: görünmesi kaydırmaz). Açıkken satırlarda ck-onay (satırKur), liste altında yapışkan çubuk #gc-secbar (Kütüphane vk-secbar
   kalıbı): "{n} seçili · Sil · Vazgeç". Gizliyken .gc-sec-ac--yok (visibility; kit [hidden] display:none!important yeri ayırmaz). Sil seçim yokken kapalı. Sayı değişince kitin ortak duyurusu "{n} seçili" (liste içinde role=status yok).
   Kip ckOdak.aciklik Esc zincirine kayıtlı: Esc ve Vazgeç kapatır, odak "Seç"e döner. Seçim yalnız o an görünen satırlarda: liste yeniden
   çizilince (arama, tür, silme, Geri al) görünmeyen seçim düşer — görünmeyen taslak silinmez. Kitsiz Esc yok; Vazgeç ve "Seç" yine kapatır */
var secKip=false,secili={},secKayit=null;
function secB(){var b=$('#gc-sec-ac');return b&&!b.classList.contains('gc-sec-ac--yok')?b:null}
function secSay(){return Object.keys(secili).length}
function secDuyur(m){var D=window.ckDuyur;if(typeof D==='function')D(m);else mesgulDuyur(m)}
function secAyikla(f){var v={};f.forEach(function(x){var k=String(x.id);if(secili[k]===1)v[k]=1});secili=v}
function secKapat(){secKip=false;secili={};if(secKayit){secKayit();secKayit=null}}
function secAyarla(ac){ac=!!ac;if(ac===secKip)return;
  if(!ac){secKapat();gecmisCiz();var b=secB();odakVer([b,'#h-gecmis']);return}
  secKip=true;secili={};var O=window.ckOdak;
  if(O&&typeof O.aciklik==='function')secKayit=O.aciklik($('#gc-sec-ac'),$('#gc-secbar'),{kapat:function(){secAyarla(false)},acikMi:function(){return secKip}});
  gecmisCiz();secDuyur(t('Seçim açık. Silmek istediğin taslakları işaretle.'));
  /* igux14 inceleme 1: dar ekranda üstteki AI Video bölümü taslakları ekran dışına itebilir — ilk taslak satırı görüşe gelir (nearest: zaten
     görünüyorsa kaydırmaz; scroll-padding alttaki çubuğu sayar). Odak "Seç"te kalır */
  var r0=$('#kayitlar .kayit');if(r0&&typeof r0.scrollIntoView==='function')r0.scrollIntoView({block:'nearest'})}
/* görünürlük ve sayı: "Seç" çizili taslak satırı varken (liste hata ya da boşken gizli; kip de kapanır), çubuk kip açıkken.
   igux14 inceleme 2: liste yalnız arama/süzgeç yüzünden boşaldıysa (canlı aramanın eşleşmesiz ara sonucu) kip açık kalır — çubuk "0 seçili",
   "Seç" görünür (kipten çıkılabilir); arama temizlenince kutular geri gelir. Kip yalnız gerçek boşta ya da liste hatasında kapanır */
function secDurum(duy){var b=$('#gc-sec-ac'),bar=$('#gc-secbar'),s=$('#gc-sec-sayi'),sl=$('#gc-sec-sil'),k=$('#kayitlar');if(!b)return;
  var ciz=!!k&&!k.hasAttribute('data-durum'),var_=ciz&&!!$('.kayit',k),suzBos=ciz&&!var_&&(!!q||plat!=='hepsi'||bitiyor);if(!var_&&!suzBos&&secKip)secKapat();
  b.classList.toggle('gc-sec-ac--yok',!var_&&!secKip);b.setAttribute('aria-pressed',secKip?'true':'false');
  var n=secSay();if(bar)bar.hidden=!secKip;if(s)s.textContent=t('{n} seçili',{n:n});
  if(sl){if(n)sl.removeAttribute('disabled');else sl.setAttribute('disabled','')}
  if(duy)secDuyur(t('{n} seçili',{n:n}))}
/* gecmisKur bağlar: "Seç" aç/kapa, Vazgeç, Sil, satırdaki kutu (change; etiket satırı kapladığı için satır tıklaması da buraya gelir) */
function secKur(){var b=$('#gc-sec-ac'),v=$('#gc-sec-vaz'),sl=$('#gc-sec-sil'),k=$('#kayitlar');if(!b||!k)return;
  b.addEventListener('click',function(){secAyarla(!secKip)});
  if(v)v.addEventListener('click',function(){secAyarla(false)});
  if(sl)sl.addEventListener('click',function(){if(!sl.disabled&&secKip)secSil()});
  k.addEventListener('change',function(e){var c=e.target;if(!secKip||!c||typeof c.matches!=='function'||!c.matches('input[data-sec]'))return;
    var id=c.getAttribute('data-sec'),li=c.closest('.kayit');if(c.checked)secili[id]=1;else delete secili[id];if(li)li.classList.toggle('kayit--secili',c.checked);secDurum(true)})}
function taslakGetir(ekle){
  var s=new URLSearchParams();if(q)s.set('q',q);
  /* igux8: tür → platform + kind sözlükten (PAD): gorsel = video + carousel, video = video + video, Instagram açıklaması = instagram + caption,
     Reels kancası = instagram + reels (sunucu meta.kind ile süzer); platUyar istemcide de aynı ayrımı yapar */
  var pk=plat!=='hepsi'&&Object.prototype.hasOwnProperty.call(PAD,plat)?PAD[plat]:null;if(pk&&pk[3]){s.set('platform',pk[3]);if(pk[4])s.set('kind',pk[4])}
  if(ekle&&liste.length)s.set('before',liste[liste.length-1].id);
  /* igux9: süzgeç açıkken worker'a da söylenir (igux10: ?bitiyor=1 yalnız silinecekleri döndürür; eski worker parametreyi yok sayar, istemci süzgeci yine uygulanır) */
  /* inceleme B1: "Daha eski" isteği parametresiz — iki worker'da da sıradan eski sayfa döner, istemci süzer (gcUyar) */
  if(bitiyor&&!ekle)s.set('bitiyor','1');
  /* igux1 (bul 2.1): yalnız son isteğin yanıtı işlenir (varlik-sayfa.js istekNo kalıbı); geç gelen eski yanıt listeyi ezmez, hata da göstermez → {_eski:true} */
  var qs=s.toString(),no=++gecmisIstek;
  return istek('/app/drafts'+(qs?'?'+qs:'')).then(function(j){
    if(no!==gecmisIstek)return {_eski:true};
    if(j._s!==200)return j;
    /* igux5: Geri al’ı bekleyen (sunucuda henüz silinmemiş) taslaklar gelen sayfadan süzülür; yeni liste nesli Geri al’ın yerleştirme kuralını seçer */
    var gelen=(Array.isArray(j.drafts)?j.drafts:[]).filter(function(x){return x&&x.id!=null&&!bekleyenMi(x.id)}).map(taslakCevir);
    /* igux9: sunucu süzdüyse (id ASC) liste yeniden yeniye çevrilir (tarih grupları ve sıra aynı kalır) */
    if(!ekle){listeBitIstek=bitiyor;listeBit=bitiyor&&sunucuBitiyor(gelen);if(listeBit)gelen.reverse()}
    /* igux7: eklenen sayfa (j._gelen) "Daha eski"de satır satır eklenir (gecmisEkle) */
    if(!ekle)silNesil++;liste=ekle?liste.concat(gelen):gelen;dahaVar=!!j.next;j._gelen=gelen;return j;
  });
}
/* igux9: igux10 worker'ı ?bitiyor=1'i tanırsa silinecekleri eskiden yeniye (id ASC) döndürür; eski worker parametreyi yok sayar (id DESC, tüm
   taslaklar). Ayrım sıradan: ilk farklı komşu çift artıyorsa süzülmüş. Tek satırda (ya da boşta) ayrım gerekmez — istemci süzgeci aynı sonucu verir,
   "next" yoksa sayı zaten tam */
function sunucuBitiyor(l){for(var i=1;i<l.length;i++){var a=+l[i-1].id,b=+l[i].id;if(b!==a)return b>a}return false}
/* igux8 (bul 3.1/3.2, ux 8.2/9.1): 7 radyolu şerit yerine tek "Tür" açılır listesi — kit ck-acilir + data-ck-acilir-liste (Kütüphane "Sırala"
   kalıbı: öğe ck-acilir__oge, seçili öğe aria-pressed; Enter/↓ ilk öğe, Esc tetiğe döner). Öğeler PAD sözlüğünden kurulur (ad tek kaynaktan):
   en üstte "Tümü", ayraç, sonra gruplar Yazı (LinkedIn, Instagram açıklaması, Reels kancası, Blog) · Video (Kısa video, AI Video) · Görsel
   (Görsel ve karusel). Grup adı p.gc-tur-g, listesi aria-labelledby ile ona bağlı (editör ses seçicisi kalıbı). Tetik metni seçili türü söyler
   ("Tür: Tümü"; ad görünür metinden). AI Video öğesi #tur-aivideo (avYeniYaz li düzeyinde gizler) */
function turOge(k,ad){var li=el('li'),b=el('button','ck-acilir__oge gc-tur-oge',null,{type:'button','data-tur':k,'aria-pressed':'false'});if(k==='aivideo')b.id='tur-aivideo';
  b.appendChild(el('span','gc-tur-isaret',null,{'aria-hidden':'true'}));b.appendChild(el('span',null,ad));li.appendChild(b);return li}
function turKur(){var p=$('#gc-tur-p');if(!p||p._kuruldu)return;p._kuruldu=1;
  var u0=el('ul','ck-acilir__liste',null,{'aria-label':t('Tür')});u0.appendChild(turOge('hepsi',t('Tümü')));p.appendChild(u0);p.appendChild(el('hr','ck-acilir__ayrac'));
  PAD_GRUP.forEach(function(g){var gid='gc-tur-g-'+g[0],ul=el('ul','ck-acilir__liste',null,{'aria-labelledby':gid});p.appendChild(el('p','gc-tur-g',g[dil==='en'?2:1],{id:gid}));
    Object.keys(PAD).forEach(function(k){if(PAD[k][2]===g[0])ul.appendChild(turOge(k,PAD[k][dil==='en'?1:0]))});p.appendChild(ul)})}
function turAd(k){return k==='hepsi'?t('Tümü'):Object.prototype.hasOwnProperty.call(PAD,k)?PAD[k][dil==='en'?1:0]:''}
/* igux8 inceleme 4: tetik metni iki parça — "Tür: " öneki (span.gc-tur-on) + seçili ad. Dar ekranda (≤480) tür seçiliyken önek görsel olarak gizlenir
   (CSS, gc-tur-ad--secili): yer seçili ada kalır, arama kutusu daralmaz; erişilebilir ad yine "Tür: <ad>" (görünen ad adın içinde, WCAG 2.5.3) */
function turYaz(){var a=$('#gc-tur-ad');if(a){a.textContent='';a.appendChild(el('span','gc-tur-on',t('Tür:')+' '));a.appendChild(el('span',null,turAd(plat)));
    a.className='gc-tur-ad'+(plat!=='hepsi'?' gc-tur-ad--secili':'')}
  $$('#gc-tur-p [data-tur]').forEach(function(o){o.setAttribute('aria-pressed',o.getAttribute('data-tur')===plat?'true':'false')})}
/* igux2 kilidi Tür tetiğinde: aria-disabled iken tıklama ve ↓/↑ kitin dinleyicisine ulaşmadan (yakalama evresi, kapsayıcıda) durur; menü açılmaz */
function turKilit(){var k=$('#gc-tursec');if(!k)return;['click','keydown'].forEach(function(tur){k.addEventListener(tur,function(e){var b=$('#gc-tur-ac');
  if(!b||e.target!==b||b.getAttribute('aria-disabled')!=='true')return;if(tur==='keydown'&&e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();e.stopPropagation()},true)})}
/* igux8 (bul 2.4; YOL §2-J; Kütüphane urlOku/urlYaz kalıbı): adres durumu ?q=<arama>&tur=<tür> (EN ?q=&type=; iki yazım da okunur, EN'de
   gorsel "visual"). Bilinmeyen tür ya da AI Video modülü yokken aivideo = Tümü. Yazarken replaceState (gecikmeli), tür seçimi ve "Süzgeçleri
   temizle" pushState; değişmeyen adres yazılmaz, #ornek korunur. Genel bakış bu parametrelerle belirli türe derin bağlantı verebilir */
function gcAdresOku(){var sp;try{sp=new URL(location.href).searchParams}catch(e){return}
  q=String(sp.get('q')||'').trim().slice(0,100);var v=String(sp.get(dil==='en'?'type':'tur')||sp.get(dil==='en'?'tur':'type')||''),k='hepsi';
  Object.keys(PAD).forEach(function(x){if(v===x||v===PAD[x][5])k=x});
  plat=k==='aivideo'&&!avModul()?'hepsi':k;var a=$('#ara');if(a)a.value=q;
  /* igux9: ?bitiyor=1 (EN ?expiring=1; iki yazım da okunur). AI Video süzgecinde anlamsız: yok sayılır */
  bitiyor=plat!=='aivideo'&&(sp.get('bitiyor')==='1'||sp.get('expiring')==='1')}
function gcAdresYaz(it){var u;try{u=new URL(location.href)}catch(e){return}var sp=u.searchParams,once=sp.toString();
  ['q','tur','type','bitiyor','expiring'].forEach(function(k){sp.delete(k)});if(q)sp.set('q',q);
  if(plat!=='hepsi'&&Object.prototype.hasOwnProperty.call(PAD,plat))sp.set(dil==='en'?'type':'tur',dil==='en'?PAD[plat][5]:plat);
  if(bitiyor)sp.set(dil==='en'?'expiring':'bitiyor','1');
  var s2=sp.toString();if(s2===once)return;try{history[it?'pushState':'replaceState']({gc:1},'',u.pathname+(s2?'?'+s2:'')+u.hash)}catch(e){}}
/* igux8: Geri/İleri işleyicisi (gecmisKur kurar; yenile oranın yerel işlevi). İlk yükleme sürerken gelen olay gcPopBekle ile bekletilir */
var gcPopBekle=false,gcPop=null;
/* igux8 (bul 2.4; K/STANDART "Kısayol"): "/" arama kutusuna odaklar — Kütüphane (varlik-sayfa.js f16–f19, #981) ile aynı kural. Kutuda
   aria-keyshortcuts="/", ince imleçli cihazda kutunun içinde kbd "/" (CSS; odakta ya da yazılıyken gizli). Metin alanı/contenteditable
   içinde "/" yazıdır; açık diyalogda bir şey yapılmaz; Ctrl/Meta/Alt ile çalışmaz. Yakalama evresinde: kabuk paleti (ust-hesap.js,
   kabarcık evresi) defaultPrevented'ı atlar, palet Ctrl/⌘K ile açılır. Açık menüde (Tür, satır ⋯, hesap menüsü) önce menü kapanır, sonra arama
   odaklanır. Kutu görünmüyorsa (ilk kullanım boşu, tam sayfa durum) arama yok: menü içindeyse yalnız menü kapanır ve odak tetiğe döner,
   değilse olay kabuğa bırakılır (palet açılır) */
var GC_POP='.ck-acilir__panel,[role="menu"],.st-menu';
function gcPopKapat(){var ilk=null;$$('[aria-controls][aria-expanded="true"]').forEach(function(b){var p=d.getElementById(b.getAttribute('aria-controls'));
  if(p&&!p.hidden&&p.matches(GC_POP)){if(!ilk)ilk=b;b.click()}});return ilk}
function kisayolKur(){d.addEventListener('keydown',function(e){
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat)return;
  var tg=e.target;if(tg&&tg.nodeType===1&&(tg.isContentEditable||tg.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')))return;
  if(d.querySelector('dialog[open],[aria-modal="true"]'))return;
  var a=$('#ara'),ic=!!(tg&&tg.nodeType===1&&tg.closest(GC_POP)),hazir=!!a&&!a.disabled&&a.getClientRects().length>0;
  if(!hazir){if(ic){var tt=gcPopKapat();if(tt)tt.focus()}return}
  e.preventDefault();gcPopKapat();a.focus();a.select()},true)}
function gecmisKur(){
  if(!$('#kayitlar'))return;
  window.addEventListener('pagehide',silCikis);secKur();
  kotaAl(planlaYaz);
  /* igux1 (yeniden 5.2): "Yeni AI Video" raydaki AI Video bağlantısını izler (hak-cip.js avLink); bayrak değişince yalnız görünürlük güncellenir */
  d.addEventListener('smc:aivideo',function(){avYeniYaz()});
  /* igux11: saklama açıklaması ve boş durum bağlantıları erişimle; AI satırındaki Editör’de düzenle Editör durumuyla (liste yeniden çizilmez) */
  gcErisimYaz();d.addEventListener('smc:aivideo',gcErisimYaz);d.addEventListener('smc:viralpro',gcErisimYaz);d.addEventListener('smc:kutuphane',gcErisimYaz);
  d.addEventListener('smc:editor',function(){gcErisimYaz();avEdYaz()});
  /* igux2 (bul 2.2): ms = istek gecikmesi — yalnız yazarken 300 ms, tür seçimi ve "Süzgeçleri temizle"de 0. İstek sürerken liste meşgul
     (#kayitlar[aria-busy], soluk satırlar); yanıt (gecmisSonuc) ya da AI Video kipi meşguliyeti kaldırır. Hata listenin yerinde (gecmisSonuc → listeHata) */
  function yenile(ms){
    /* igux2 inceleme: yeni liste "Daha eski" düğmesini geri getirir, eski "Başka taslak yok." notu kalmaz */
    sonSay='';$('#daha-btn').hidden=false;$('#daha-not').textContent='';gcSonrakiOdak=null;
    /* AI Video süzgeci yalnız bu cihazdaki projeleri gösterir: sunucuya istek yok; uçuştaki sunucu yanıtı da bayat sayılır (igux1 inceleme) */
    if(ORNEK||plat==='aivideo'){clearTimeout(araZ);gecmisIstek++;listeMesgul(false);gecmisCiz();return}
    /* igux1 inceleme: yeni liste gelene dek "Daha eski" gizli; bekleyen aramanın yanıtı bir "Daha eski" isteğiyle atılmasın */
    dahaVar=false;$('#daha').hidden=true;listeMesgul(true);avCiz();
    clearTimeout(araZ);araZ=zaman(function(){taslakGetir(false).then(function(j){if(j._eski)return;gecmisSonuc(j,1)})},ORNEK?0:(ms||0));
  }
  /* igux8 (bul 2.4; YOL §2-J): açılışta arama ve tür adresten (?q=&tur=, EN ?q=&type=); ilk istek (gecmisYukle) bunlarla gider */
  turKur();gcAdresOku();turYaz();gcBitOdak=bitiyor;
  var pa=$('#tur-aivideo');if(pa&&!avModul()&&pa.parentNode)pa.parentNode.hidden=true;
  var adresZ=null;
  $('#ara').addEventListener('input',function(){q=this.value.trim().slice(0,100);yenile(300);clearTimeout(adresZ);adresZ=zaman(function(){gcAdresYaz(false)},300)});
  $('#f-suzgec').addEventListener('submit',function(e){e.preventDefault()});
  /* igux8 (bul 3.1): tür seçimi "Tür" menüsünden; seçim adrese yeni geçmiş kaydı olarak yazılır (Geri önceki türe döner; Kütüphane Sırala ile aynı).
     Odak tetiğe döner. igux2: ilk yükleme sürerken tetik kilitli (aria-disabled; odaklanır, açılmaz — turKilit) */
  $('#gc-tur-p').addEventListener('click',function(e){var o=e.target.closest('[data-tur]'),b=$('#gc-tur-ac');if(!o)return;if(b)b.focus();
    var v=o.getAttribute('data-tur');if(ilkYuk||v===plat)return;plat=v;if(v==='aivideo')bitiyor=false;turYaz();gcAdresYaz(true);yenile(0)});
  turKilit();
  /* igux4 inceleme 1 kalıbı: açılan Tür menüsü de Esc zincirine kaydolur (önce açılmış önizleme kapanıp menü açık kalmasın). Kit burada
     bağlanır: dinleyici kitinkinden SONRA çalışmalı (panel açık ölçülür; digerBagla ile aynı sıra) */
  var C=window.ck;if(C&&typeof C.baslat==='function')try{C.baslat($('#gc-tursec'))}catch(e){}
  $('#gc-tur-ac').addEventListener('click',function(){digerEsc(this)});
  /* igux3: aramadan sonra odak arama kutusuna, yalnız tür süzgecinden sonra ("Tüm türleri göster") "Tür" düğmesine (igux8) */
  /* igux9: "bugün silinecek" süzgeci de temizlenir; yalnız o açıksa (tür seçili değil) odak arama kutusuna */
  $('#temizle').addEventListener('click',function(){var ara=!!q||(bitiyor&&plat==='hepsi');q='';plat='hepsi';bitiyor=false;$('#ara').value='';turYaz();gcAdresYaz(true);yenile(0);$(ara?'#ara':'#gc-tur-ac').focus()});
  /* igux9 (saklama 1.2): uyarıdaki "Göster" istemci süzgecidir — istek yok, yalnız bugün silinecekler çizilir, odak ilkine; adres ?bitiyor=1
     (pushState: Geri tüm listeye döner). "Tüm taslakları göster" süzgeçten çıkar */
  /* inceleme B1/B3: liste ?bitiyor=1 ile istendiyse (listeBitIstek) çıkışta her zaman yeniden istenir; yanıt çizilince odak düğmede (uyarı kalktıysa
     arama kutusunda; gcSonrakiOdak). B5: liste yüklenirken düğme aria-disabled (bosMu) */
  $('#gc-bitiyor-git').addEventListener('click',function(){var b=this;if(ilkYuk||bosMu(b))return;
    if(bitiyor){bitiyor=false;gcAdresYaz(true);if(bitYeniden()){yenile(0);gcSonrakiOdak=[b,'#ara','#h-gecmis']}else{gecmisCiz();odakVer([b,'#ara'])}return}
    bitiyor=true;gcAdresYaz(true);gecmisCiz();bitiyorOdak()});
  /* süzgeç değişince yeniden istek gerekir mi: sunucuda süzülmüş olabilecek listeden çıkış ya da liste hatası (boş liste süzülmez) */
  function bitYeniden(){var k=$('#kayitlar');return (listeBitIstek&&!bitiyor)||(!!k&&k.getAttribute('data-durum')==='hata')}
  /* igux8: Geri/İleri adresteki aramayı ve türü geri getirir; değiştiyse liste yeniden istenir. İnceleme 3: ilk yükleme sürerken (süzgeç kilitli)
     gelen Geri/İleri unutulmaz; ilk yanıt çizilince (gecmisSonuc) adres yeniden okunur */
  /* igux9: yalnız ?bitiyor değiştiyse istek yok (istemci süzgeci); ?bitiyor=1 ile istenmiş listeden çıkışta ya da liste hatasında yeniden istenir (bitYeniden) */
  gcPop=function(){if(ilkYuk||!gcAcik){gcPopBekle=true;return}gcPopBekle=false;var q0=q,p0=plat,b0=bitiyor;gcAdresOku();turYaz();
    if(q!==q0||plat!==p0||(b0!==bitiyor&&bitYeniden())){var o=b0!==bitiyor&&bitOdakIcte();yenile(0);if(o)gcSonrakiOdak=bitOdakAday()}
    else if(b0!==bitiyor){var o2=bitOdakIcte();gecmisCiz();if(o2){if(bitiyor)bitiyorOdak();else odakVer(bitOdakAday())}}};
  /* inceleme ölçümü: Geri/İleri yalnız "bugün silinecek" süzgecini değiştirince liste yeniden çizilir; odak listedeyse (ya da düştüyse) gövdeye
     düşmez — süzgece girince ilk (en acil) satıra, çıkınca uyarı düğmesine, o yoksa arama kutusuna */
  function bitOdakIcte(){var a=d.activeElement,k=$('#kayitlar');return odakGitti()||(!!k&&!!a&&k.contains(a))}
  function bitOdakAday(){return bitiyor?['#kayitlar .kayit .kayit-bag','#kayitlar .kayit .kayit-ad[tabindex]','#h-gecmis']:['#gc-bitiyor-git','#ara','#h-gecmis']}
  window.addEventListener('popstate',function(){gcPop()});
  kisayolKur();
  $('#daha-btn').addEventListener('click',function(){var b=this;if(bosMu(b))return;var bitir=mesgul(b,'Yükleniyor…');
    /* igux2 inceleme: son sayfada gecmisCiz #daha kapsayıcısını gizler; not görünür kalsın, odak sayfa gövdesine düşmesin */
    function son(tr){b.hidden=true;$('#daha').hidden=false;var n=$('#daha-not');n.textContent=t(tr);n.focus()}
    if(ORNEK){zaman(function(){bitir();son('ÖRNEK: Başka taslak yok.')},500);return}
    /* igux2 (ux 4.3): hata düğmenin hemen üstünde (dahaHata); liste yerinde kalır, aynı düğme yeniden dener */
    /* igux7 (bul 5.2): yeni sayfa listeye eklenir (gecmisEkle; önceki satırlar yerinde). Odak eklenen ilk satırın başlığına, tek duyuru
       "{n} içerik daha yüklendi" (ortak duyuru bölgesi; sayaç sessiz). Son sayfada "Başka taslak yok." notu sessizce yazılır, düğme gizlenir.
       Gösterilecek yeni satır yoksa eski davranış: son sayfada not odak alır, değilse odak düğmede kalır */
    taslakGetir(true).then(function(j){bitir();if(j._eski)return;if(j._s!==200){if(!tamSayfa(j,1))dahaHata(j,b);return}dahaUyariKaldir();
      var y=gecmisEkle(j._gelen);
      if(!y.length){if(!dahaVar)son('Başka taslak yok.');return}
      if(!dahaVar){b.hidden=true;$('#daha').hidden=false;$('#daha-not').textContent=t('Başka taslak yok.')}
      odakVer([$('.kayit-bag',y[0])||$('.kayit-ad',y[0]),'#h-gecmis']);
      mesgulDuyur(y.length===1?t('1 içerik daha yüklendi'):t('{n} içerik daha yüklendi',{n:y.length}))});
  });
}
function ornekListe(){return TASLAK.map(function(x){return {id:String(x.id),p:x.p,tur:x.tur||'',tarih:x.tarih,ton:x.ton,konu:x.konu,metin:x.metin,medya:medyaDuz(x.medya)||medyaDuz(medyaYerel(x.id))}})}
/* igux2 (bul 6.1, ux 3.1): ana ekran yanıt beklenmeden açılır — h1, açıklama, saklama cümlesi ve süzgeç ilk karede (süzgeç aria-disabled),
   #kayitlar'da HTML'deki 5 iskelet satırı (aria-busy + gizli role=status "Yükleniyor…"). AI Video bölümü iskeletin üstünde olduğundan ekran
   AI listesi (IndexedDB) okununca, en geç 150 ms sonra açılır: bölüm sonradan gelip iskeleti itmez (CLS). gcAcik ekranın bir kez açıldığını tutar;
   tam sayfa durum (yakında, kapalı, sınır) seçilince geç kalan açılış onu ezmez. */
function gecmisAc(){if(gcAcik)return;gcAcik=true;ekran('ana')}
function listeMesgul(on){var k=$('#kayitlar');bitiyorKilit(on);if(!k)return;if(on){k.setAttribute('aria-busy','true');return}k.removeAttribute('aria-busy')}
function suzgecKilit(on){var a=$('#ara');if(a)a.readOnly=!!on;$$('#f-suzgec input, #gc-tur-ac').forEach(function(i){if(on)i.setAttribute('aria-disabled','true');else i.removeAttribute('aria-disabled')})}
/* igux2 (ux 4.2, saklama 4.1): tam sayfa yalnız oturum (401), bölüm yok (404/not_ready), kapalı (403 origin) ve sınır kodlarında
   (gbTaslakYukle ile aynı dallanma); true = sayfa durumu değişti */
function tamSayfa(j,o){
  if(j._s===401){oturumBitti();return true}
  if(bolumYok(j)){gcAcik=true;ekran('yakinda',o);return true}
  if(j._s===403&&j.error==='origin'){gcAcik=true;ekran('kapali',o);return true}
  if(SINIR_KOD.test(j.error||'')){gcAcik=true;hataGoster(j.error,o,j._s);return true}
  return false}
/* taslak isteği sonucu (ilk yükleme, arama/süzgeç, kart içi Yeniden dene): true = liste çizildi */
function gecmisSonuc(j,o){ilkYuk=false;suzgecKilit(false);listeMesgul(false);
  /* igux9: Genel bakıştan ?bitiyor=1 ile gelince ilk çizimde odak ilk silinecek satıra (yalnız bir kez) */
  /* inceleme B3: süzgeçten çıkış isteğinden sonra odak (gcSonrakiOdak, bir kez); hata kartında Yeniden dene'ye */
  var so=gcSonrakiOdak;gcSonrakiOdak=null;
  if(j._s===200){gecmisAc();dahaUyariKaldir();gecmisCiz();if(gcBitOdak){gcBitOdak=false;if(bitiyor)bitiyorOdak()}if(so)odakVer(so);if(gcPopBekle&&gcPop)gcPop();return true}
  if(tamSayfa(j,o))return false;
  gecmisAc();listeHata(j);if(so)odakVer(['#kayitlar .gc-uyari .btn'].concat(so.slice(1)));if(gcPopBekle&&gcPop)gcPop();return false}
/* igux2: kart içi kısmi hata — Genel bakış gbUyari kalıbı (kit ck-uyari--uyari): "Taslaklar alınamadı." (mevcut dize), ağda tek "Bağlantını kontrol
   edip yeniden dene.", ck-durum__kod (gbKod: yalnız bu yanıttan), yinele verilirse yenilemesiz btn-cizgi "Yeniden dene". Canlı bölge değil
   (§2-F: tek duyuru #sonuc-say; "Daha eski"de ckDuyur); düğmenin aria-describedby'ı başlık, varsa metin ve kod satırı. */
var GC_UYARI_N=0;
function gcUyari(j,yinele){var n=++GC_UYARI_N,u=el('div','ck-uyari ck-uyari--uyari gc-uyari'),g=el('div','ck-uyari__govde'),ik=ikonYap(GB_UYARI_IKON);ik.setAttribute('class','ikon ck-ikon');
  g.appendChild(el('p','ck-uyari__baslik',t('Taslaklar alınamadı.'),{id:'gc-uyari-b'+n}));
  /* igux2 inceleme: 429 yanıtında hemen yeniden denemesin diye eski rehberlik metni (mevcut dize) metin satırı olur; metin satırı da düğmeyi tanımlar */
  var mt=j._s===0?t('Bağlantını kontrol edip yeniden dene.'):(j._s===429||j.error==='rate_limited')?t('Çok fazla deneme. Biraz bekleyip yeniden dene.'):'',ds='gc-uyari-b'+n+(mt?' gc-uyari-m'+n:'')+' gc-uyari-k'+n;
  if(mt)g.appendChild(el('p','ck-uyari__metin',mt,{id:'gc-uyari-m'+n}));u.gcDs=ds;
  g.appendChild(el('p','ck-durum__kod',gbKod(j),{id:'gc-uyari-k'+n}));
  if(yinele){var ey=el('div','ck-uyari__eylem'),yb=el('button','btn btn-cizgi',t('Yeniden dene'),{type:'button','aria-describedby':ds});
    yb.addEventListener('click',function(){if(bosMu(yb))return;yinele(yb,mesgul(yb,'Deneniyor…'))});ey.appendChild(yb);g.appendChild(ey)}
  u.appendChild(ik);u.appendChild(g);return u}
/* listenin yerinde hata (Y6): eski liste ve sonuç sayısı temizlenir, sayaç "Sonuçlar alınamadı"; AI Video bölümü ve süzgeç çalışmaya devam eder */
function listeHata(j){var k=$('#kayitlar');liste=[];silNesil++;dahaVar=false;listeBit=false;listeBitIstek=false;sunucuBos=false;sonSay=t('Sonuçlar alınamadı');dahaUyariKaldir();
  k.textContent='';k.setAttribute('data-durum','hata');bitiyorYaz();secDurum();k.appendChild(gcUyari(j,taslakYinele));var ht=$('#h-taslak');if(ht)ht.hidden=false;
  $('#f-suzgec').hidden=false;$('#gecmis-bos').hidden=true;$('#bulunamadi').hidden=true;$('#daha').hidden=true;
  $('#sonuc-say').textContent=sonSay;avCiz()}
/* kart içi Yeniden dene: yalnız taslak isteği (sayfa yenilenmez); çizilirse odak ilk taslağa, yine hata ise yeni Yeniden dene'ye */
function taslakYinele(yb,bitir){listeMesgul(true);taslakGetir(false).then(function(j){bitir();if(j._eski)return;
  if(gecmisSonuc(j,1)){odakVer(['#kayitlar .kayit:first-child :is(.kayit-bag,.kayit-ad[tabindex])','#h-gecmis']);return}var b=$('#kayitlar .gc-uyari button');if(b)b.focus()})}
/* "Daha eski" hatası: düğmenin üstünde aynı uyarı (kendi düğmesi yok — "Daha eski taslakları göster" yeniden dener); liste yerinde kalır */
function dahaUyariKaldir(){var u=$('#daha .gc-uyari'),b=$('#daha-btn');if(u)u.remove();if(b)b.removeAttribute('aria-describedby')}
function dahaHata(j,b){dahaUyariKaldir();var u=gcUyari(j,null);b.parentNode.insertBefore(u,b);
  b.setAttribute('aria-describedby',u.gcDs);mesgulDuyur('Taslaklar alınamadı.')}
function gecmisYukle(){
  /* AI Video listesi oturum ve sahip etiketi (sahipBak) kesinleştikten sonra okunur: başka hesabın yerel projeleri bir an bile görünmez */
  var av=avYukle();
  if(ORNEK){ilkYuk=false;gcAcik=true;liste=ornekListe();listeMesgul(false);ekran('ana');gecmisCiz();return}
  suzgecKilit(true);$('#daha').hidden=true;
  /* igux2 inceleme ölçümü: taslak yanıtı AI listesinden önce gelirse de liste aynı kapıdan (AI okundu ya da 150 ms) çizilir; AI bölümü sonradan
     gelip çizilmiş taslakları aşağı itmez (1280 genişlikte ölçülen kayma 0,15). İlk yüklemede süzgeç kilitli: arada yeni istek yok. */
  var acik=new Promise(function(r){av.then(r,r);zaman(r,150)});acik.then(gecmisAc);
  taslakGetir(false).then(function(j){
    if(j._eski)return;
    acik.then(function(){gecmisSonuc(j,0)});
  });
}


/* ---- başlangıç ---- */
/* Yeniden dene: TEKRAR doluysa (adresten belleğe alınmış bilet/jeton olan akışlar) sayfa yenilenmeden yinelenir, yoksa yenilenir */
var TEKRAR=null;
function hataTekrarKur(){var b=$('#hata-tekrar');if(b)b.setAttribute('data-odak-yenile','');if(b)b.addEventListener('click',function(){if(bosMu(b))return;var bitir=mesgul(b,'Deneniyor…');if(TEKRAR){var f=TEKRAR;TEKRAR=null;f(bitir);return}location.reload()});
  /* gbux6: Genel bakış kapalı ekranı (ck-durum ailesi) ikincil "Yeniden dene" — kapalılık sunucuda; sayfa yeniden yüklenir (oturum ve adres aynı) */
  var k=$('#kapali-tekrar');if(k){k.setAttribute('data-odak-yenile','');k.addEventListener('click',function(){if(bosMu(k))return;mesgul(k,'Deneniyor…');location.reload()})}}
/* ---- Genel bakış (08.12): yalnız var olan uçlar — /app/drafts (son 5), /app/connections, /app/radar?ozet=1. Hak bilgisi üst çubuktaki hak hapında (hak-cip.js) ---- */
function kartBitir(k){k.textContent='';k.removeAttribute('aria-busy');return k}
/* gbux1 (24.12): bölüm ilk karede görünür (HTML'de hidden yok; iskelet nihai satır boyunda, smc-hesap.css). Üç istek aynı dalgada başlar,
   her yanıt yalnız kendi kartını çizer (Promise.all yok, radar şelalesi yok). Tam sayfa geçiş yalnız taslak ucunda: 401 oturum, 404/not_ready
   yakında, 403 origin kapalı, sınır kodu (limit/trial_ended/plan_required) bugünkü kilit kartı. Taslak 5xx/ağ hatası ve öteki kartların
   hatası kart içi kısmi uyarıdır (gbKartHata). Ekran okuyucu duyurusu tek: kartlar bitince #gb-durum (gizli role=status) yalnız
   alınamayanları söyler; hepsi geldiyse boşalır. */
var GB_KART={bekle:'#gb-bekle',taslak:'#gb-taslak',bag:'#gb-bag',radar:'#gb-radar'},GB_DURUM={},GB_KB=false;
/* gbux1 inceleme: iskelet son görülen satır sayısıyla boyanır — kart çizilince sayı localStorage smc-gb-n'ye ("taslak,bağlantı", yalnız iki
   sayı) yazılır; bir sonraki açılışta gb-iskelet.js (eşzamanlı, ızgaradan önce) kökte data-gb-t/data-gb-b yazar, smc-hesap.css fazla satırları
   gizler. İlk ziyarette taslak 2, bağlantı 3 satır; taslak ve bağlantı gövdesi en az 2 satır boyunda (0/1 taslak ve kart içi uyarı sığar).
   gbux2: üçüncü alan Sıradaki adım şeridinin ipucu ("1" = son açılışta şerit vardı; yalnız bayrak) — gb-iskelet.js kökte data-gb-adim yazar,
   smc-hesap.css boş #gb-adim için şerit boyunda yer ayırır (geç gelen şerit kartları itmesin). */
var GB_N='smc-gb-n';
/* gbux4: dördüncü alan Oluştur ızgarasının ipucu ("0" = deneme bitti, ızgara gizli; rakamlar = sürmekte olan denemenin bitiş anı, ms —
   gb-iskelet.js o an geçtiyse ızgarayı ilk boyamada gizler: deneme cihazdan uzaktayken bittiyse dönüşte kartlar kaymaz), beşinci alan kapalı
   görülen kutular ("a" AI Video, "e" Editör). gbux4 inceleme: altıncı alan ipucunun sahibi (smc-yerel-sahip ile aynı kimlik, yalnız [\w-]);
   gb-iskelet.js 4. ve 5. alanı yalnız sahip bu cihazın sahip etiketiyle aynıysa kullanır (paylaşılan cihazda önceki hesabın ipucu geçmez),
   sahip değişince eski alanlar silinir (sahipsiz eski değer gbux2'den kalmadır, korunur). Sondaki boş alanlar yazılmaz ("2,2", "2,2,,0", "2,2,,,ae").
   gbux5: yedinci alan Başlarken listesinin ipucu ("1" son açılışta görünüyordu, "0" görünmüyordu; gb-iskelet.js → html[data-gb-basla]).
   Sahip değişince Başlarken bayrağı (smc-gb-basla, yalnız "1") da silinir: paylaşılan cihazda önceki hesabın "Gizle"si sonrakine geçmez
   (smc-gb-n çıkışta silinmez, sahip etiketi smc-yerel-sahip silinir; ayrımı bu alan yapar).
   gbux8: sekizinci alan Bekleyenler kartının son görülen satır sayısı (1–3; kart yoksa boş). gb-iskelet.js yalnız aynı sahipte kökte
   data-gb-k yazar; smc-hesap.css kartı o kadar iskelet satırıyla ilk boyamada açar (dolu kart geç gelince alttaki kartları itmesin). */
function gbSahip(x){return String(x==null?'':x).replace(/[^\w-]/g,'').slice(0,64)}
function gbNYaz(i,n){if(ORNEK)return;var s=depo('l'),v=[],sh=gbSahip(SAHIP_ID);try{v=String((s&&s.getItem(GB_N))||'').split(',')}catch(e){}
  v=[v[0]||'',v[1]||'',v[2]||'',v[3]||'',v[4]||'',v[5]||'',v[6]||'',v[7]||''];if(sh){if(v[5]&&v[5]!==sh){v=['','','','','','','',''];try{if(s)s.removeItem('smc-gb-basla')}catch(e){}}v[5]=sh}v[i]=String(n);
  while(v.length>2&&!v[v.length-1])v.length--;
  try{if(s)s.setItem(GB_N,v.join(','))}catch(e){}}
/* deneme sürüyorsa bitiş anı (ms), değilse boş — 4. alan */
function gbDenemeSon(r){var z=r&&r.plan==='demo'&&r.trial_ended!==true?Date.parse(r.trial_ends_at||''):NaN;return isNaN(z)?'':String(z)}
/* gbux4 inceleme: /auth/me (plan alanı taşıyan oturum yanıtı; giriş yanıtında plan yok, o zaman dokunulmaz) 4. alanı her hesap sayfasında
   tazeler — ödeme sonrası plan değişince "0" kalkar, deneme başka sayfadayken biterse Genel bakışa dönüşte ızgara ilk boyamada gizli.
   Genel bakışta hak yanıtı son sözü söyler (gbOlustur). */
function gbDenemeKullanici(u){if(!u||typeof u!=='object'||typeof u.plan!=='string')return;gbNYaz(3,u.plan==='demo'&&u.trial_ended===true?'0':gbDenemeSon(u))}
/* gbux1 inceleme: kod satırı yalnız bu yanıttan — gövdesiz yanıtta (error boş) "Kod: {HTTP}"; SON_HATA'ya bakılmaz (üç istek aynı anda gider) */
function gbKod(j){if(j._s===0)return hataKodu('network').metin;var e=typeof j.error==='string'?j.error:'';
  return e?hataKodu(e,j._s).metin:t('Kod: {k}',{k:String(j._s)})}
function gbDuyur(m){var s=$('#gb-durum');if(!s)return;s.textContent='';if(m)zaman(function(){s.textContent=m},60)}
function gbBitti(ad,cumle,b){GB_DURUM[ad]=cumle||'ok';gbHazir();
  if(b){var k=$(GB_KART[ad]),h=k&&k.closest('.gb-kart');h=h&&$('.ck-kart__baslik',h);
    if(cumle){var nb=k&&$('.ck-uyari button',k);if(nb)nb.focus();gbDuyur(t(cumle))}
    else{if(h){h.setAttribute('tabindex','-1');h.focus({focusVisible:GB_KB})}gbDuyur('')}return}
  var acik=[];for(var x in GB_KART){var v=GB_DURUM[x];if(!v)return;if(v!=='ok')acik.push(t(v))}gbDuyur(acik.join(' '))}
/* gbux1: kart içi kısmi hata — kit ck-uyari--uyari (role=status, alert değil): var olan cümle, ağda tek "Bağlantını kontrol edip yeniden dene.",
   ck-durum__kod (hataKodu; 2xx'te kod satırı yok) ve yalnız o kartın isteğini yineleyen btn-cizgi "Yeniden dene" */
var GB_UYARI_IKON=[['path',{d:'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'}]];
function gbKartHata(ad,cumle,j,yinele,b){var k=$(GB_KART[ad]);if(!k)return;kartBitir(k);gbBosIsaret(k.closest('.gb-kart'),false);
  k.appendChild(gbUyari(cumle,j,yinele));gbBitti(ad,cumle,b)}
/* gbux8: uyarı öğesi ayrı — Bekleyenler kartı gelen satırların altına ekler (kısmi hata: bir kaynak geldi, öteki gelmedi) */
function gbUyari(cumle,j,yinele){
  var u=el('div','ck-uyari ck-uyari--uyari gb-uyari',null,{role:'status'}),g=el('div','ck-uyari__govde'),ik=ikonYap(GB_UYARI_IKON);ik.setAttribute('class','ikon ck-ikon');
  g.appendChild(el('p','ck-uyari__baslik',t(cumle)));
  if(j._s===0)g.appendChild(el('p','ck-uyari__metin',t('Bağlantını kontrol edip yeniden dene.')));
  if(!(j._s>=200&&j._s<300))g.appendChild(el('p','ck-durum__kod',gbKod(j)));
  var ey=el('div','ck-uyari__eylem'),yb=el('button','btn btn-cizgi',t('Yeniden dene'),{type:'button'});
  yb.addEventListener('click',function(e){if(bosMu(yb))return;GB_KB=e.detail===0;yinele(yb,mesgul(yb,'Deneniyor…'))});
  ey.appendChild(yb);g.appendChild(ey);u.appendChild(ik);u.appendChild(g);return u}
/* gbux4 (24.12): "Oluştur" ızgarası (#olustur, statik HTML: ray sırası ve adları). Bayrak/kilit dürüstlüğü: hak-cip.js avLink/edLink yalnız
   .st-rail'e baktığı için kutular burada güncellenir. AI Video: true açık / false kapalı / null bilinmiyor; Editör: '1' açık / 'k' kilitli /
   false kapalı / null. İlk durum sessionStorage'dan (smc-aivideo '1'; smc-editor '1'/'k'; hak-cip.js ile aynı kural), yoksa kökteki "0"
   ipucundan (smc-gb-n 5. alanı: son açılışta kapalı görülmüştü), sonra smc:aivideo / smc:editor olayları. Bilinmiyorken kutu data-gb-bek taşır:
   yeri görünmez ayrılır (smc-hesap.css visibility:hidden — kit :where([hidden]) !important yer ayırmaya izin vermez); açık gelince yerinde
   belirir (kayma yok), kapalıysa hidden ile yeri de kalkar. Olay null getirirse (hak alınamadı) bilinmeyen kutu 0 olur: kapalı gibi gizlenir ama
   ipucu yazılmaz (yalnız false yazılır). Editör kilitliyse kutu görünür, adında ck-rozet "Pro" ve erişilebilir adında hak-cip.js'teki
   " · Pro’da var" eki (statik HTML, [data-gb-pro]). Kutu durumu kurulunca gb-iskelet.js'in kökteki ipuçları kalkar. */
var GB_ARAC={av:null,ed:null};
function gbAracCiz(){var s=$('#olustur');if(!s)return;var a=$('li[data-aivideo]',s),e=$('li[data-editor]',s),g=GB_ARAC,r=document.documentElement,
  ae=document.activeElement,od=[a,e].filter(function(x){return x&&ae&&x.contains(ae)})[0];
  var bek=function(x,on){if(on)x.setAttribute('data-gb-bek','');else x.removeAttribute('data-gb-bek')};
  if(a){a.hidden=g.av!==true&&g.av!==null;bek(a,g.av===null)}
  if(e){e.hidden=!g.ed&&g.ed!==null;bek(e,g.ed===null);$$('[data-gb-pro]',e).forEach(function(x){x.hidden=g.ed!=='k'})}
  r.removeAttribute('data-gb-av');r.removeAttribute('data-gb-ed');
  /* gbux4 inceleme: odaktaki kutu kapanırsa odak BODY'ye düşmez, ızgaranın ilk görünür aracına geçer */
  if(od&&od.hidden)gbOdakTasi(s)}
function gbOdakTasi(s){var l=$$('.gb-araclar>li',s).filter(function(x){return !x.hidden&&!x.hasAttribute('data-gb-bek')})[0],h=l&&$('a.gb-arac',l);if(h)h.focus()}
/* yalnız kesin yanıt ipucu yazar: kapalı görülen kutu bir sonraki açılışta ilk boyamada yer kaplamaz */
function gbAracIpucu(){var g=GB_ARAC;gbNYaz(4,(g.av===false?'a':'')+(g.ed===false?'e':''))}
function gbAracKur(){if(SAYFA!=='genel'||!$('#olustur'))return;var ss=depo('s'),g=GB_ARAC,r=document.documentElement,v=null,w=null;
  try{if(ss){v=ss.getItem('smc-aivideo');w=ss.getItem('smc-editor')}}catch(e){}
  g.av=v==='1'?true:r.getAttribute('data-gb-av')==='0'?false:null;
  g.ed=w==='1'||w==='k'?w:r.getAttribute('data-gb-ed')==='0'?false:null;
  document.addEventListener('smc:aivideo',function(ev){var x=ev&&ev.detail;if(!x)return;
    if(x.acik==null){if(g.av===null){g.av=0;gbAracCiz()}return}
    g.av=x.acik===true;gbAracCiz();gbAracIpucu()});
  document.addEventListener('smc:editor',function(ev){var x=ev&&ev.detail;if(!x)return;
    if(x.acik==null){if(g.ed===null){g.ed=0;gbAracCiz()}return}
    g.ed=x.acik===true?'1':x.kilit===true?'k':false;gbAracCiz();gbAracIpucu()});
  gbAracCiz()}
/* gbux4 deneme bitti (Ç4; YOL §2.8): hak hapı 0 ve /gen/quota trial_ended iken ızgara gizli, tek yol Sıradaki adım şeridinin hak eylemi.
   Karar şeritle aynı anda verilir (gbAdimCiz, hak kesinleşince): şerit girerken ızgara çıkar, kartlar iki kez kaymaz. Hak alınamadıysa ızgara
   görünür kalır. Karar smc-gb-n 4. alanına yazılır ("0", deneme sürüyorsa bitiş anı; gb-iskelet.js → data-gb-olustur: dönüşte ilk boyamada gizli).
   gbux7 EK: görünür ızgara artık açılış ortasında gizlenmez (odak taşıma gereği de kalktı). */
function gbOlustur(gizli,r){var s=$('#olustur'),k=document.documentElement;if(!s)return;
  /* gbux7 EK: ızgara yalnız ilk boyamada zaten görünmüyorsa gizlenir (ipucu "0" → data-gb-olustur, ya da önceki çizimde gizlendi). Deneme bu
     açılışta bittiyse (ipucu yoktu, ızgara ilk boyamada görünüyordu) ızgara olduğu gibi yerinde kalır: kartlar yukarı kaymaz (1280 CLS).
     İpucu yine "0" yazılır; bir sonraki açılışta ızgara ilk boyamadan gizli gelir. gbux7 inceleme (B2): yalnız dar alanda gizlemek ölçüldü,
     600 ve 820 px'te CLS 0,12–0,19 verdi (390'da 0); her genişlikte yerinde kalır. */
  s.hidden=!!gizli&&(s.hidden||k.getAttribute('data-gb-olustur')==='0');k.removeAttribute('data-gb-olustur');gbNYaz(3,gizli?'0':gbDenemeSon(r))}
function genelYukle(){
  GB_DURUM={};GB_BS={b0:!!$('#gb-basla')&&gbBaslaBayrak()};gbBaslaKur();gbAdimBasla();
  if(ORNEK){liste=ornekListe();ornekBag();ekran('ana');gbTaslakCiz();gbBagCiz();gbBitti('taslak');gbBitti('bag');gbAdimVeri('t',1);gbAdimVeri('b',1);radarKart();gbSesYukle();gbBekleYukle();return}
  ekran('ana');gbTaslakYukle();gbBagYukle();radarKart();gbSesYukle();gbBekleYukle();
}
function gbTaslakYukle(b,bitir){
  taslakGetir(false).then(function(j){if(bitir)bitir();var o=b?1:0;
    if(j._s===200){gbTaslakCiz();gbAdimVeri('t',1);gbBitti('taslak',null,b);return}
    if(j._s===401){oturumBitti();return}
    if(bolumYok(j)){ekran('yakinda',o);return}
    if(j._s===403&&j.error==='origin'){ekran('kapali',o);return}
    if(SINIR_KOD.test(j.error||'')){hataGoster(j.error,o,j._s);return}
    gbKartHata('taslak','Taslaklar alınamadı.',j,gbTaslakYukle,b);gbAdimVeri('t',2);
  });
}
function gbBagYukle(b,bitir){
  baglarGetir().then(function(j){if(bitir)bitir();
    if(j._s===401){oturumBitti();return}
    if(j._s===200){gbBagCiz();gbAdimVeri('b',1);gbBitti('bag',null,b);return}
    gbKartHata('bag','Bağlantı durumu alınamadı.',j,gbBagYukle,b);gbAdimVeri('b',2);
  });
}
function gbTaslakCiz(){
  var k=kartBitir($('#gb-taslak')),son=liste.slice(0,5);gbNYaz(0,son.length);
  /* gbux4 (HZ-1.2): boş kartta "İlk içeriğini oluştur" yok — araçlar hemen üstteki Oluştur ızgarasında; ızgara gizliyse (deneme bitti) tek yol
     şeritteki "Planları gör" (gbux4 inceleme: hakkı olmayan forma götüren düğme de çizilmez).
     gbux5: iç gri kutu yok; çerçevesiz kompakt ck-durum (neden boş + ne olur), eylemsiz. Kart [data-gb-bos]: Başlarken görünürken çizilmez */
  if(!son.length)gbBos(k,'Henüz taslak yok.','Stüdyo’da ürettiğin taslaklar burada görünür, 3 gün saklanır.')
  /* gbux7 (UX-1.2, UX-7.1/7.2): satır ailesi .rows > .rw (studyo.css) — gövdede başlık (.rw-t, en çok 2 satır, tam metin title'da) ve altında
     meta (.rw-m: "Tür · göreli tarih · silinme süresi"); tür artık nötr rozet değil, meta metni (koyu temadaki rozet ayrımı sorunu da kalkar).
     Ayraç "·" smc-hesap.css'te üretilir (ekran okuyucuya okunmaz). Meta bağlantının açıklamasıdır (aria-describedby). Silinme süresi var olan
     silinmeBilgi metni (igux9: kesin an); yalnız bugün silinecek satır data-gb-bugun alır (--warn). Liste altında Geçmiş sayfasındaki saklama cümlesi (yeni dize yok). */
  else{var ul=el('ul','rows gb-rows');son.forEach(function(x,i){var li=el('li','rw'),gv=el('div','rw-b'),mid='gb-tm-'+i,
      a=el('a','rw-t gb-konu',x.konu||t('Başlıksız taslak'),{href:studyoHref(x)||yol('gecmis'),'aria-describedby':mid});
    if(x.konu)a.setAttribute('title',x.konu);
    if(ORNEK&&x.konu)a.setAttribute('lang','tr');
    var m=el('span','rw-m',null,{id:mid}),g=goreTarih(x.tarih),kg=ORNEK?null:silinmeBilgi(x.tarih);m.appendChild(el('span',null,padAd(x)));
    if(g)m.appendChild(el('time',null,g.metin,{datetime:g.iso,title:g.tam}));
    /* igux9: metin ve bugün işareti Geçmiş ile aynı hesap (silinmeBilgi); inceleme B8: Geçmiş gibi <time datetime title> (tam an title'da) */
    if(kg){var ks=el('time','gb-sil',kg.metin,{datetime:kg.iso,title:kg.tam});if(kg.bugun)ks.setAttribute('data-gb-bugun','');m.appendChild(ks)}
    gv.appendChild(a);gv.appendChild(m);li.appendChild(gv);ul.appendChild(li)});k.appendChild(ul);
    k.appendChild(el('p','ince gb-sakla',t('Stüdyo taslakları 3 gün saklanır, sonra silinir.')))}
  /* gbux2: taslak kartı artık .mod--ana üst çizgisi almaz (birincil yer başlık ya da Sıradaki adım şeridi).
     onay 09.12 (madde 8): başlıkta Yeni içerik oluştur (.gb-yeni) varsa birincil odur; Tümünü gör ikincil bağlantı kalır */
  var gk=k.closest('.gb-kart');gbBosIsaret(gk,!son.length);
  /* gbux5 (Y6): taslak yokken "Tümünü gör" gizli — boş geçmişe götürmez (geçmiş de aynı 3 günlük taslakları gösterir) */
  /* gbux6: başlık bağlantısı nötr btn-metin (.gb-git); kart başlığında tek bağlantı */
  var tg=gk&&gk.querySelector('.ck-kart__bas a');if(tg){tg.hidden=!son.length;if(son.length&&!$('.gb-yeni'))tg.setAttribute('data-birincil','');else tg.removeAttribute('data-birincil')}
}
/* ytreauth (26.12; Bağlı hesaplar bagCiz de kullanır): sunucu hatalı satıra neden yazar (reason: reauth_required | account_changed | sync). reauth_required = sağlayıcı izni geri
   çekti ya da süresi doldu; senkron durur, kullanıcı yeniden bağlar. Durum yine 'yenile' (kaldırma, Genel bakış sayımı aynı), yalnız metin ve
   rozet "Bağlantı koptu" / "Yeniden bağla". hsux6: account_changed da bu kalıpta (kod B.kod); sync bağlı sayılır (bagDurum esit); nedensiz eski metin. */
function bagKoptu(B){return !!B&&B.s==='yenile'&&B.neden==='reauth'}
function rozetOf(B){return bagKoptu(B)?ROZET.koptu:(ROZET[B&&B.s]||ROZET.hazir)}
function gbBagCiz(){
  /* gbux7: satır ailesi — .rw-i platform ikonu, .rw-t ad, .rw-x sağ uç (durum rozeti ve/veya fiil) */
  var bk=kartBitir($('#gb-bag')),bu=el('ul','rows gb-rows');gbNYaz(1,bagP.length);bagP.forEach(function(p){var b=bag[p]||{s:'hazir'},r=rozetOf(b),li=el('li','rw gb-bag');
    var ik=ikonYap(PIKON[p]);ik.setAttribute('class','ikon rw-i');li.appendChild(ik);li.appendChild(el('span','rw-t',BAGAD[p]));
    /* gbux2 (Y7): bağlı değilken rozet yok, yalnız "Bağla"; yetki düşmüşse rozet kalır, bağlantı var olan "Yeniden yetkilendir" fiilini alır */
    var sag=el('span','rw-x'),hd=yol('baglantilar')+(ORNEK&&MOCKHOST?'#ornek':'');if(b.s!=='yok')sag.appendChild(el('span',r[0],t(r[1])));
    if(b.s==='yok')sag.appendChild(el('a','bag',t('Bağla'),{href:hd,'aria-label':t('{p} bağla',{p:BAGAD[p]})}));
    else if(b.s==='yenile'){var fl=bagKoptu(b)?'Yeniden bağla':'Yeniden yetkilendir';sag.appendChild(el('a','bag',t(fl),{href:hd,'aria-label':BAGAD[p]+': '+t(fl)}))}
    li.appendChild(sag);bu.appendChild(li)});bk.appendChild(bu);gbBosIsaret(bk.closest('.gb-kart'),!gbBagVar());
}
/* vpux38 (25.12): üçüncü kaynak Viral Pro — POST /gen/aivideo/pro/liste {ozet:1}: "İzlenmeye hazır" ve "Hazırlanıyor" (meta "Viral Pro");
   Pro kapalıda 404 sessiz; kart en çok 5 satır (iskelet ipucu yine 1–3). Yeniden dene üç ucu yineler.
   gbux8 (24.12): "Bekleyenler" kartı (Ç1: KPI satırı yerine; YOL gbux8). Yalnız eylem bekleyen sayılar, iki uçtan, açılışın ilk dalgasında
   (öteki kartlarla aynı anda başlar; kart iki yanıtı bekleyip tek kez çizilir, iç kayma olmaz):
   - GET /publish/jobs?ozet=1 (gbux3; kuyruk listesiyle aynı aralık, son 100 iş): en çok iki satır — "Onay bekliyor" ve başarısız satırı.
     YOL gbux8: kontrol durumu başarısız satırına eklenir (kart en çok 3 satır; iskelet ipucu 1–3). Kontrol et yayınlanmış olabilir, o yüzden
     içinde kontrol varsa satır "Başarısız" demez: Yayın kuyruğunun üstündeki notun dili ("İlgini bekliyor"); yalnız başarısızsa "Başarısız".
     plan_required doluysa (Basic/deneme: Yayın kuyruğu Pro'da, Y1) kuyruk satırı hiç çizilmez: kilitli araç boş ya da dolu gibi gösterilmez.
   - GET /gen/bot/konusmalar?ozet=yalniz (chatbot.js'in sekme rozetiyle aynı uç): "Cevap bekliyor". Bot yoksa (botlar boş) satır yok.
   Sıfır olan satır çizilmez; hepsi sıfırsa kart hiç yok ("Bekleyen işin yok." satırı alınmadı: veri yoksa kart yok). 404/not_ready sessizdir.
   Başka hata kart içi uyarıdır (gbux1 sözleşmesi; gelen satırların altında, Yeniden dene iki ucu yineler). Satırın tamamı ilgili sayfaya
   gider; sayı sağda (tabular-nums), erişilebilir adda da var. Hak sayısı bu karta konmaz (VR-E8-2). Başarısız/kontrol sayısı Sıradaki adım
   şeridine 2. sıra olarak geçer (GB_ADIM.y). Berkay kararı (24.12): başarısız iş bu fazda iptal edilemez/gizlenemez; metin "çözünce
   kaybolur" gibi bir vaat vermez, yalnız kuyruğa götürür. */
var GB_BEK_IKON={kuyruk:[['rect',{x:'3',y:'5',width:'18',height:'16',rx:'2'}],['path',{d:'M3 10h18M8 3v4M16 3v4'}]],bot:[['path',{d:'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z'}]],
  video:[['rect',{x:'3',y:'5',width:'18',height:'14',rx:'2'}],['path',{d:'M10 9.5v5l4.5-2.5z'}]]};
function gbBekleOrnek(){return [{_s:200,ok:true,plan_required:null,ozet:{onay_bekliyor:2,basarisiz:0,kontrol:0,planlandi:1}},
  {_s:200,ok:true,konusmalar:[],devam:null,ozet:{bekleyen:1,okunmamis:1,botlar:[{bot_id:1,ad:'Örnek bot',bekleyen:1,okunmamis:1}]}}]}
function gbSay(x){return typeof x==='number'&&isFinite(x)&&x>0?Math.floor(x):0}
/* kuyruk yanıtından Sıradaki adım verisi (başarısız f, kontrol c); kilitli plan ya da ozet yoksa null */
function gbBekleY(jk){var oz=jk._s===200&&!jk.plan_required&&jk.ozet&&typeof jk.ozet==='object'?jk.ozet:null;
  return oz?{f:gbSay(oz.basarisiz),c:gbSay(oz.kontrol)}:null}
/* gbux8 inceleme B4: Sıradaki adım şeridi kuyruk yanıtı gelir gelmez beslenir (Chatbot ucu yavaşsa 3 sn'lik son sınırdan sonra şerit başarısız
   yayını bilmeden çizilip ikinci kez değişmesin); kart yine iki yanıtı bekleyip tek kez çizilir */
function gbBekleYukle(b,bitir){if(!$('#gb-bekle')){gbBitti('bekle');gbAdimVeri('k',1);return}
  var p,py=false;if(ORNEK)p=Promise.resolve(gbBekleOrnek());
  else{var pk=istek('/publish/jobs?ozet=1','GET');
    pk.then(function(jk){if(jk._s===401||!$('#gb-bekle'))return;GB_ADIM.y=gbBekleY(jk);gbAdimVeri('k',1)});
    /* vpux38 inceleme B5: bu sekmede Pro'nun kapalı olduğu (404) biliniyorsa ve o andan sonra yeni Pro işi başlamadıysa uç yeniden sorulmaz */
    py=avpYok();p=Promise.all([pk,istek('/gen/bot/konusmalar?ozet=yalniz','GET'),py?Promise.resolve({_s:404,error:'not_found'}):istek('/gen/aivideo/pro/liste','POST',{ozet:1})])}
  p.then(function(r){if(bitir)bitir();if(!ORNEK&&!py&&r[2]&&r[2]._s===404)avpYokYaz();GB_BEK={jk:r[0],jb:r[1]};gbBekleCiz(r[0],r[1],b,r[2]);
    /* vpux38: kabuk bildirimi ilk özeti karttan alır (ikinci istek yok; kartta görünen iş toast'la yinelenmez) */
    if(!b)avpBildirim(r[2],gbBekleCanli)})}
/* gbux8 inceleme B1: kart kalkınca odak görünen ilk başlığa (Başlarken kipinde boş kartlar ve ızgara display:none olabilir) */
function gbGorunurBaslik(){var l=['#gb-h-taslak','#gb-h-bag','#gb-radar-b','#h-genel'];
  for(var i=0;i<l.length;i++){var h=$(l[i]);if(h&&h.getClientRects().length)return h}return $('#h-genel')}
/* vpux38: Viral Pro özeti (POST /gen/aivideo/pro/liste {ozet:1} → {suruyor, hazir, hazir_son}); sayıları taşımayan 200 (vpux38 öncesi worker
   tam listeyi döner) sessiz, null */
function gbBekleP(jp){return jp&&jp._s===200&&typeof jp.suruyor==='number'&&typeof jp.hazir==='number'?jp:null}
/* satırlar ve hangi kaynağın gelmediği (çizimden ayrı: canlı güncelleme satır sayısını önceden bilsin) */
function gbBekleSatir(jk,jb,jp){var sx=ORNEK&&MOCKHOST?'#ornek':'',satir=[],hk0=null,hb0=null,hp0=null,kilit=jk._s===200&&!!jk.plan_required,y=gbBekleY(jk);
  if(y){var hk=yol('kuyruk')+sx;
    [['Onay bekliyor',gbSay(jk.ozet.onay_bekliyor)],[y.c?'İlgini bekliyor':'Başarısız',y.f+y.c]].forEach(function(x){if(x[1])satir.push({ad:x[0],m:'Yayın kuyruğu',n:x[1],href:hk,ik:'kuyruk'})})}
  /* gbux8 inceleme B3: ozet'siz 200 (gbux3 öncesi worker ya da beklenmeyen gövde) Chatbot kolu gibi sessiz; 404/not_ready sessiz */
  else if(!kilit&&jk._s!==200&&!bolumYok(jk))hk0=jk;
  var bo=jb._s===200&&jb.ozet&&typeof jb.ozet==='object'?jb.ozet:null;
  if(bo){var nb=Array.isArray(bo.botlar)&&bo.botlar.length?gbSay(bo.bekleyen):0;if(nb)satir.push({ad:'Cevap bekliyor',m:'Chatbot',n:nb,href:yol('chatbot')+sx,ik:'bot'})}
  /* ozet'siz 200 (0034 öncesi göç) sessiz; 404/not_ready sessiz */
  else if(jb._s!==200&&!bolumYok(jb))hb0=jb;
  /* vpux38: Viral Pro (üçüncü kaynak). Pro kapalı kullanıcıda uç 404 verir: sessiz (gbux8 sözleşmesi). İki satır: izlenmeye hazır (sahibi henüz
     açmadı) ve hazırlanıyor; ikisi de Viral Pro sekmesine götürür. Hak sayısı yazılmaz. İnceleme B3: 403 (e-postası doğrulanmamış) da sessiz —
     Yeniden dene onu çözmez; doğrulama istemini sayfanın kendi akışı gösterir (bildirim dosyası da 403'te sessiz durur). */
  var po=gbBekleP(jp);
  if(po){var hp=yol('aivideo')+(dil==='en'?'?tab=viral-pro':'?sekme=viral-pro')+sx;
    [['İzlenmeye hazır',gbSay(po.hazir)],['Hazırlanıyor',gbSay(po.suruyor)]].forEach(function(x){if(x[1])satir.push({ad:x[0],m:'Viral Pro',n:x[1],href:hp,ik:'video'})})}
  else if(jp&&jp._s!==200&&jp._s!==403&&!bolumYok(jp))hp0=jp;
  return {satir:satir,y:y,hata:[hk0,hb0,hp0].filter(Boolean),hk0:hk0,hb0:hb0}}
function gbBekleCiz(jk,jb,b,jp,sessiz){var k=$('#gb-bekle');if(!k)return;var gk=k.closest('.gb-kart')||k;
  if(jk._s===401||jb._s===401){oturumBitti();return}
  var S=gbBekleSatir(jk,jb,jp||null),satir=S.satir,y=S.y;
  /* uyarı cümlesi hangi kaynağın gelmediğini söyler: gelen satırlar yanında "hiçbiri alınamadı" sanılmasın. vpux38 inceleme B1: genel cümle
     yalnız hiçbir satır gelmediğinde (üç kaynak da gelmedi ya da Pro kapalı/sıfırken öteki ikisi); satır varken gelmeyen iki kaynak adıyla
     (kod satırı ilk gelmeyenin) */
  var hata=S.hata[0]||null,nh=S.hata.length,hc=nh>1&&!satir.length?'Bekleyen işler alınamadı.':nh>1?(S.hk0&&S.hb0?'Yayın kuyruğu ve Chatbot durumu alınamadı.':S.hk0?'Yayın kuyruğu ve Viral Pro durumu alınamadı.':'Chatbot ve Viral Pro durumu alınamadı.'):S.hk0?'Yayın kuyruğu durumu alınamadı.':S.hb0?'Chatbot durumu alınamadı.':'Viral Pro durumu alınamadı.';
  GB_ADIM.y=y;kartBitir(k);gk.removeAttribute('data-gb-ilk');
  /* gbux8 inceleme B2: yalnız uyarıyla çizilen kart da ipucu bırakır (1 iskelet satırı; hata sürerse sonraki açılışta alttakiler daha az itilir).
     vpux38: Viral Pro ile kart 5 satıra çıkabilir; ipucu gb-iskelet.js'in okuduğu 1–3 aralığında kalır (HTML'deki üç iskelet satırı) */
  gbNYaz(7,Math.min(3,satir.length)||(hata?1:''));
  gk.hidden=!satir.length&&!hata;
  if(satir.length){var ul=el('ul','rows gb-rows');satir.forEach(function(x,i){var li=el('li','rw'),gv=el('div','rw-b'),mid='gb-bm-'+i,ik=ikonYap(GB_BEK_IKON[x.ik]);
      ik.setAttribute('class','ikon rw-i');li.appendChild(ik);
      var a=el('a','rw-t gb-konu',t(x.ad),{href:x.href,'aria-describedby':mid});a.appendChild(el('span','ck-gizli',': '+x.n));
      gv.appendChild(a);gv.appendChild(el('span','rw-m',t(x.m),{id:mid}));li.appendChild(gv);li.appendChild(el('span','rw-x gb-say',String(x.n),{'aria-hidden':'true'}));ul.appendChild(li)});
    k.appendChild(ul)}
  if(hata)k.appendChild(gbUyari(hc,hata,gbBekleYukle));
  /* vpux38 inceleme B2: canlı güncelleme sessiz — #gb-durum yeniden yazılmaz (öteki kartların uyarısı ikinci kez okunmaz), şerit aynı */
  if(sessiz)return;
  gbAdimVeri('k',1);
  /* Yeniden dene sonrası kart kalktıysa (hepsi sıfır) odak sonraki kartın başlığına geçer (BODY'ye düşmez) */
  if(gk.hidden){if(b){var h=gbGorunurBaslik();if(h){h.setAttribute('tabindex','-1');h.focus({focusVisible:GB_KB})}}gbBitti('bekle');return}
  gbBitti('bekle',hata?hc:null,b)}
/* vpux38: kabuk bildirimi yeni özet getirince (iş hazırlanıyordu, şimdi izlenmeye hazır) kart yerinde güncellenir — yalnız kart görünürken,
   satır sayısı aynıysa (kayma yok, CLS 0), uyarı yokken ve odak kartın içinde değilken. Öteki durumda kart açılıştaki hâlinde kalır;
   değişikliği toast söyler, sonraki açılış doğru çizer. Duyuru yok (toast duyurur): gbBekleCiz sessiz kipte gbBitti/gbDuyur çağırmaz. */
var GB_BEK=null;
function gbBekleCanli(jp){var k=$('#gb-bekle'),c=GB_BEK;if(!k||!c||!gbBekleP(jp))return;var gk=k.closest('.gb-kart')||k,ae=document.activeElement;
  if(gk.hidden||k.getAttribute('aria-busy')==='true'||$('.ck-uyari',k)||(ae&&k.contains(ae)))return;
  var S=gbBekleSatir(c.jk,c.jb,jp);if(S.hata.length||!S.satir.length||S.satir.length!==$$('li.rw',k).length)return;
  gbBekleCiz(c.jk,c.jb,null,jp,true)}
/* vpux38 (vpux3/YOL.md §1(b) vpux38): Viral Pro kabuk bildirimi — tembel yükleyici. aivideo-pro-surucu.js bu tarayıcıda süren Pro işini
   localStorage smc-avpro-is'e yazar ([{is_id, zaman}], 24 sa; eski biçim tek nesne). Kayıt yoksa ya da bildirim dosyası son kez "sakin"
   gördüğünde (süren iş kalmamıştı ya da Pro kapalı) kayıt aynıysa (smc-avpro-bil.i = en yeni kaydın zamanı) hiçbir şey yüklenmez ve ağ isteği
   atılmaz. Yeni iş başlayınca (kayıt değişir) yeniden yüklenir. Genel bakışta Bekleyenler kartı yanıt verdikten sonra (ilk özetle; LCP/INP
   değişmez), öteki korumalı sayfalarda tarayıcı boşalınca. ÖRNEK kipinde yok. Dosya Viral Pro sayfasında yüklenmez (orada aivideo-vp-kapi.js
   bildirir; smc-hesap.js o sayfada yok). */
var AVP_V='f2',AVP_D='smc-avpro-is',AVP_I='smc-avpro-bil',avpYuk=false;
function avpImza(){var s=depo('l'),l=null,n=Date.now(),m=0;try{l=JSON.parse((s&&s.getItem(AVP_D))||'null')}catch(e){l=null}
  if(l&&typeof l==='object'&&!Array.isArray(l))l=[l];if(!Array.isArray(l))return '';
  l.forEach(function(x){var z=x&&typeof x.is_id==='string'&&x.is_id?Number(x.zaman):0;if(z>n-864e5&&z<=n+6e4&&z>m)m=z});return m?String(m):''}
function avpIsaret(){var s=depo('l'),v=null;try{v=JSON.parse((s&&s.getItem(AVP_I))||'null')}catch(e){v=null}return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}
function avpBildirim(ilk,degisti){if(ORNEK||avpYuk)return;var im=avpImza();if(!im||avpIsaret().i===im)return;avpYuk=true;
  var e=d.createElement('script');   // lint-izin: yalnız yerel /assets src, CSP script-src 'self' içinde
  e.src='/assets/aivideo-pro-bildirim.js?v='+AVP_V;e.async=true;
  e.onload=function(){var B=window.SmcAvProBildirim;if(B&&typeof B.kur==='function')B.kur({istek:istek,dil:dil,imza:im,ilk:ilk||null,degisti:degisti||null,
    href:yol('aivideo')+(dil==='en'?'?tab=viral-pro':'?sekme=viral-pro')})};
  e.onerror=function(){avpYuk=false};
  d.head.appendChild(e)}
function avpSonra(){if(ORNEK||SAYFA==='genel'||SAYFA==='odeme')return;var f=function(){avpBildirim(null,null)};
  if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(f,{timeout:3000});else zaman(f,1500)}
/* vpux38 inceleme B7: ödeme sayfasında yüklenmez ("Aç" ödemenin ortasında sayfadan çıkarırdı). İnceleme B5: Pro kapalı (404) bu sekmede
   sessionStorage smc-avpro-yok = "{sahip}:{an}" ile hatırlanır (hesap değişince geçmez); bu tarayıcıda o andan sonra Pro işi başladıysa
   (smc-avpro-is daha yeni) yine sorulur */
var AVP_Y='smc-avpro-yok';
function avpYok(){if(!SAHIP_ID)return false;var v='';try{var s=depo('s');v=(s&&s.getItem(AVP_Y))||''}catch(e){v=''}
  var i=v.lastIndexOf(':'),z=i>0&&v.slice(0,i)===SAHIP_ID?Number(v.slice(i+1)):0;return z>0&&Number(avpImza()||0)<=z}
function avpYokYaz(){if(!SAHIP_ID)return;try{var s=depo('s');if(s)s.setItem(AVP_Y,SAHIP_ID+':'+Date.now())}catch(e){}}
/* gbux2 (24.12): Sıradaki adım şeridi — başlığın altında tek ck-uyari--uyari, içinde sayfanın tek birincili (data-birincil). Öncelik yalnız
   eldeki veriyle (YOL §2.2): 1) hak yok (#hak[data-hak="0"]; başlık haptaki metnin aynısı, eylem var olan "Planları gör"), 2) bağlantı yetkisi
   (yenile/taken; başlık "{Platform}: " + rozet metni, eylem "Yeniden yetkilendir" → Bağlı hesaplar), 3) bugün silinecek taslak (kalanGun; eylem
   taslağı açar). Hiçbiri yoksa şerit çizilmez, başlıktaki "Yeni içerik oluştur" birincil kalır; şerit varken o .btn-cizgi'ye iner.
   Şerit taslak ve bağlantı yanıtları geldikten sonra çizilir; hak yanıtı (kotaAl, hak-cip.js hapı yazdıktan sonra çağırır) en çok 800 ms
   beklenir, geç gelirse şerit yeniden hesaplanır. Aynı şerit yeniden yazılmaz (#gb-adim role=status: açılışta tek duyuru). Hak metni yazılmaz:
   hap sayı taşıyorsa ("Bu ay 0/8 kaldı") hapın sayısız var olan metni ("Bu ay doldu" / "Deneme hakkı doldu") kullanılır (hak sayfada iki kez yazılmaz). */
var GB_ADIM={},GB_ADIM_K='';
var GB_ADIM_IKON={hak:GB_UYARI_IKON,yayin:[['rect',{x:'3',y:'5',width:'18',height:'16',rx:'2'}],['path',{d:'M3 10h18M8 3v4M16 3v4'}]],yetki:[['path',{d:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1'}],['path',{d:'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'}]],
  sil:[['circle',{cx:'12',cy:'12',r:'9'}],['path',{d:'M12 7v5l3 2'}]]};
/* gbux2 inceleme: hak yanıtı hiç gelmezse 3 sn sonra hak kesin sayılır (g.son) — bayat ipucunun ayırdığı yer ancak o zaman kalkar */
/* kaux4: hap tazelenince (sekme dönüşü, reset_at, ay başı; hak-cip.js 'smc:hak') şerit yeni yanıtla yeniden hesaplanır (aynıysa yazılmaz) */
try{document.addEventListener('smc:hak',function(){var g=GB_ADIM,H=window.smcHak;if(!g.h||!H||!H.son||g.r===H.son)return;g.r=H.son;gbAdim()})}catch(e){}
function gbAdimBasla(){GB_ADIM={t:0,b:0,h:0,z:0,k:0,son:0,r:null,y:null};var g=GB_ADIM;
  kotaAl(function(r){if(GB_ADIM!==g)return;g.h=1;g.r=r;gbAdim()});
  zaman(function(){if(GB_ADIM!==g)return;g.z=1;gbAdim()},ORNEK?0:800);
  zaman(function(){if(GB_ADIM!==g)return;g.son=1;gbAdim()},ORNEK?0:3000)}
function gbAdimVeri(k,v){GB_ADIM[k]=v;gbAdim()}
/* hak yok başlığı: hap #hak[data-hak="0"] iken haptaki metin (tür eki "· LinkedIn+Blog" dahil; kısa ve parantezli eşi hariç). Giriş istemi ve
   yalnız günlük sınır (ay hakkı duruyor) şerit açmaz: "Planları gör" o durumların çözümü değil.
   gbux2 inceleme: sayılı dalda da haptaki tür eki korunur ("Bu ay doldu · LinkedIn+Blog") — öteki türde hak sürerken her şey bitti sanılmasın */
function gbHakBaslik(r){var p=$('#hak'),y=$('#hak-yazi');if(!p||!y||p.getAttribute('data-hak')!=='0'||!r||typeof r!=='object'||r.login_required===true)return '';
  var n=y.firstChild,b=n&&n.nodeType===3?n.nodeValue:'',u=$('.hak-tur-uzun',y),te=u?u.textContent:'',s=(b+te).trim();
  if(r.trial_ended===true)return s;
  var a=r.month&&r.month.linkedin_blog;if(!a||typeof a.limit!=='number'||typeof a.used!=='number')return '';
  var ek=typeof a.ek==='number'&&a.ek>0?a.ek:0;
  if(a.limit===0&&!ek)return s;
  if(Math.max(0,a.limit-a.used)+ek>0)return '';
  return /\d/.test(b)?(t(r.plan==='demo'?'Deneme hakkı doldu':'Bu ay doldu')+te).trim():s}
/* kaux4 (VE-3, VE-6): günlük tavan dolu (scope global/user, kalan 0) ve aylık hak duruyor (ya da yönetici): hap "Bugünlük kapalı" çizer
   (hak-cip.js). Şerit o metni eylemsiz gösterir: plan bağlantısı önerilmez (plan yükseltmek günlük tavanı açmaz) */
function gbGunBaslik(r){var p=$('#hak'),y=$('#hak-yazi');if(!p||!y||p.getAttribute('data-hak')!=='0'||!r||typeof r!=='object'||r.left!==0||!(r.scope==='global'||r.scope==='user'))return '';
  var a=r.month&&r.month.linkedin_blog,n=y.firstChild,b=n&&n.nodeType===3?n.nodeValue.trim():'';
  if(!(r.yonetici===true||a&&typeof a.limit==='number'&&typeof a.used==='number'&&Math.max(0,a.limit-a.used)+(typeof a.ek==='number'&&a.ek>0?a.ek:0)>0))return '';
  return /\d/.test(b)?'':b}
function gbAdimSec(){var g=GB_ADIM,h=g.h&&gbHakBaslik(g.r),gk=!h&&g.h&&gbGunBaslik(g.r),sx=ORNEK&&MOCKHOST?'#ornek':'';
  if(h)return {tur:'hak',baslik:h,eylem:t('Planları gör'),href:dil==='en'?'/en/pricing':'/fiyatlar'};
  if(gk)return {tur:'hak',baslik:gk};
  /* gbux8 (YOL §2.2 sıra 2): başarısız yayın — Bekleyenler kartındaki kuyruk sayısı (plan_required iken y yok). Kontrol et de kuyrukta ilgi
     bekler: o varsa Yayın kuyruğundaki notun cümlesi ("{n} gönderi ilgini bekliyor"), yoksa "{n} yayın başarısız". Eylem yalnız kuyruğa götürür. */
  var y=g.y,yn=y?y.f+y.c:0;
  if(yn>0)return {tur:'yayin',baslik:y.c?(yn===1?t('1 gönderi ilgini bekliyor'):t('{n} gönderi ilgini bekliyor',{n:yn})):(yn===1?t('1 yayın başarısız'):t('{n} yayın başarısız',{n:yn})),
    eylem:t('Yayın kuyruğuna git'),href:yol('kuyruk')+sx};
  /* gbux2 inceleme: yalnız yenile — taken yalnız Bağlı hesaplar'daki OAuth dönüşünde yerelde oluşur, buraya gelmez; gelse de fiili "Yeniden yetkilendir" değil */
  /* ytreauth: kopmuş (reauth_required) hesap varsa şerit yalnız onları "Bağlantı koptu" / "Yeniden bağla" ile anar (satırla aynı ad;
     geçici hata kendiliğinden yeniden denenir, inceleme B6); yoksa eski "Yetki yenilenmeli" */
  if(g.b===1){var yp=bagP.filter(function(p){return (bag[p]||{}).s==='yenile'}),kp=yp.filter(function(p){return bagKoptu(bag[p])}),hk=kp.length>0;
    if(hk)yp=kp;
    if(yp.length)return {tur:'yetki',baslik:yp.map(function(p){return BAGAD[p]}).join(', ')+': '+t((hk?ROZET.koptu:ROZET.yenile)[1]),eylem:t(hk?'Yeniden bağla':'Yeniden yetkilendir'),href:yol('baglantilar')+sx}}
  /* gbux8 (gbux7 inceleme B4): birden çok taslak bugün siliniyorsa şerit tek birini seçmez ("{n} taslak bugün silinecek" → İçerik geçmişi;
     şeritteki taslak görünen 5 satırda olmayabiliyordu). Tek taslaksa adıyla ve Stüdyo’da aç. */
  /* igux9 (saklama 1.2): eşleşme bugunSilinir ile (Geçmiş'teki uyarıyla aynı hesap); İçerik geçmişi bağlantısı "bugün silinecek" süzgecine derin
     bağlanır (?bitiyor=1, EN ?expiring=1: uyarı ilk ekranda, odak ilk silinecek satırda). Tek taslakta başlık kesin an ("Bugün 15:19’da silinir") */
  if(g.t===1&&!ORNEK){var xs=liste.filter(function(z){return bugunSilinir(z.tarih)}),x=xs.length===1?xs[0]:null,gy=yol('gecmis')+(dil==='en'?'?expiring=1':'?bitiyor=1');
    /* inceleme B9: eylem varılan görünümü söyler (süzülmüş Geçmiş) */
    if(xs.length>1)return {tur:'sil',baslik:t('{n} taslak bugün silinecek',{n:xs.length}),eylem:t('Silinecekleri göster'),href:gy};
    if(x){var hr=studyoHref(x),konu=x.konu||t('Başlıksız taslak');
      return {tur:'sil',baslik:kalanGun(x.tarih),metin:konu,eylem:hr?t('Stüdyo’da aç'):t('Geçmiş’te göster'),aria:hr?t('Stüdyo’da aç: {k}',{k:konu}):'',href:hr||gy}}}
  return null}
/* gbux8: Bekleyenler yanıtı da beklenir (k; 2. sıra başarısız yayın) — en geç 3 sn (son), şerit iki kez değişmesin */
function gbAdim(){var g=GB_ADIM;gbBasla();if(!g.t||!g.b||!(g.h||g.z)||!(g.k||g.son)||!$('#gb-adim'))return;gbAdimCiz(gbAdimSec())}
/* gbux2 inceleme: ipucu türü yazılır ("1" tek satır, "2" konu satırlı) — ayrılan yer şerit boyunda. İpucu varken (gb-iskelet.js düğmeyi ilk
   boyamada .btn-cizgi yapar) ve hak henüz kesin değilken şerit yoksa beklenir: düğme amber↔çizgi yanıp sönmez, ayrılan yer durur. Hak kesinleşip
   koşul yoksa kökteki data-gb-adim kalkar (bayat ipucu kalıcı boşluk bırakmaz). Yeniden çizimde odak şeritteyse yeni birincile geçer. */
function gbAdimCiz(a){var k=$('#gb-adim'),y=$('.gb-yeni'),g0=GB_ADIM,r=document.documentElement,kesin=g0.h||g0.son;if(!k)return;
  if(!a&&!kesin&&!k.firstChild&&r.hasAttribute('data-gb-adim'))return;
  /* gbux6: geniş alanda şerit başlık satırının sağında (smc-hesap.css). gbux7 EK: deneme bu açılışta bittiğinde Oluştur ızgarası artık bu
     açılışta kalkmıyor (gbOlustur), şerit de her durumda başlık satırının sağındaki ayrılmış yerde açılır; eski data-gb-alt geçişi yok. */
  if(kesin)gbOlustur(!!(g0.h&&a&&a.tur==='hak'&&g0.r&&g0.r.trial_ended===true),g0.h?g0.r:null);
  gbNYaz(2,a?(a.metin?2:1):'');
  GB_SERIT=!!(a&&a.eylem);GB_KAPALI=!!(a&&!a.eylem);gbBirincil();
  if(!a)r.removeAttribute('data-gb-adim');
  var key=a?[a.tur,a.baslik,a.metin||'',a.href].join('\n'):'';if(key===GB_ADIM_K)return;GB_ADIM_K=key;
  var ae=document.activeElement,od=!!(ae&&ae!==k&&k.contains(ae));k.textContent='';
  if(!a){if(od&&y)y.focus();return}
  var u=el('div','ck-uyari ck-uyari--uyari gb-adim-k'),g=el('div','ck-uyari__govde'),ik=ikonYap(GB_ADIM_IKON[a.tur]);ik.setAttribute('class','ikon ck-ikon');
  g.appendChild(el('p','ck-uyari__baslik',a.baslik,{title:a.baslik}));
  if(a.metin){var m=el('p','ck-uyari__metin',a.metin,{title:a.metin});g.appendChild(m)}
  u.appendChild(ik);u.appendChild(g);k.appendChild(u);
  /* kaux4: eylemsiz şerit (Bugünlük kapalı) düğme taşımaz; odak şeritteyse başlıktaki düğmeye döner */
  if(!a.eylem){if(od&&y)y.focus();return}
  var ey=el('div','ck-uyari__eylem'),l=el('a','btn btn-ana',a.eylem,{href:a.href,'data-birincil':''});if(a.aria)l.setAttribute('aria-label',a.aria);ey.appendChild(l);
  u.appendChild(ey);if(od)l.focus()}
/* gbux5 (24.12): İlk kullanım — "Başlarken" listesi (#gb-basla, statik HTML: dört adım, yollar ve adlar; YOL §1 gbux5). Var olan uçlarla:
   marka sesi GET /app/voice (öteki üç istekle aynı dalgada; smc-ses.js hesapDolu kuralı: sektör, ton, örnek ya da yasak kelimeden biri dolu),
   bağlantı /app/connections (bağlı ya da yetkisi düşmüş hesap bağlı sayılır), ilk içerik taslak > 0 ya da hak yanıtında bu ay kullanım > 0
   (smcHak.son.month.*.used; yalnız okuma, hak metni yazılmaz), rakip /app/radar?ozet=1 firma > 0 (bölüm yoksa ya da plan sınırı 0 ise adım yok).
   YENİ-Z: liste taslak sayısına bağlı değil (taslaklar 3 gün saklanır); yalnız (marka sesi yok ya da hiç bağlı hesap yok) ve smc-gb-basla
   bayrağı yokken gerekir. Deneme bittiyse (/auth/me ya da hak yanıtı trial_ended) çizilmez. Bilinmeyen (ses ucu hata) "yok" sayılmaz.
   Kayma yok: liste yalnız ilk boyamada yeri ayrılmışsa (gb-iskelet.js ipucu → html[data-gb-basla="1"]; yeni hesapta kurulumdan gelen deneme
   ipucu yeter) bu açılışta görünür. Ayrılmamışsa ve gerekiyorsa bu açılışta çizilmez, ipucu yazılır, sonraki açılışta ilk boyamada yerinde
   gelir (ölçüm: geç gelen liste 1280'de ızgarayı ve kartları ~330 px itiyordu, CLS 0,23). Yer ayrılmışken gerek kalmadıysa (adımlar başka
   sayfada tamamlandı) liste bu açılış boyunca "Tamam"larla kalır, sonraki açılışta çıkmaz. Hemen kapanan tek yollar: "Gizle" (kullanıcı
   eylemi) ve deneme bitti.
   Bayrak 4/4 tamam olunca ya da "Gizle" ile yazılır (yalnız "1"; hesap değişince gbNYaz siler). Görünürlük html[data-gb-basla="1"]
   (smc-hesap.css: kart, boş-hesap giriş cümlesi, boş kartlar gizli); karar smc-gb-n 7. alanına ipucu olarak yazılır (gb-iskelet.js).
   Tek amber (YOL §2.1): şerit > ilk eksik adım > başlıktaki "Yeni içerik oluştur" (gbBirincil). */
var GB_BASLA='smc-gb-basla',GB_BS={},GB_SERIT=false,GB_KAPALI=false,GB_BASLA_KUR=false;
function gbBaslaBayrak(){var s=depo('l');try{return !!(s&&s.getItem(GB_BASLA))}catch(e){return false}}
function gbBaslaBayrakYaz(){if(ORNEK)return;var s=depo('l');try{if(s)s.setItem(GB_BASLA,'1')}catch(e){}}
function gbBaslaBayrakSil(){var s=depo('l');try{if(s)s.removeItem(GB_BASLA)}catch(e){}}
function gbSesDolu(v){return !!(v&&typeof v==='object'&&(v.sector||(Array.isArray(v.tones)&&v.tones.length)||(Array.isArray(v.samples)&&v.samples.length)||(Array.isArray(v.banned)&&v.banned.length)))}
function gbBagVar(){return bagP.some(function(p){var s=(bag[p]||{}).s;return s==='bagli'||s==='yenile'})}
function gbKullanim(r){var m=r&&r.month;if(!m||typeof m!=='object')return false;for(var x in m){var a=m[x];if(a&&typeof a.used==='number'&&a.used>0)return true}return false}
function gbDenemeBitti(){var r=GB_ADIM.r;return !!(KULLANICI&&KULLANICI.trial_ended===true)||!!(GB_ADIM.h&&r&&r.trial_ended===true)}
function gbSesYukle(){if(!$('#gb-basla'))return;
  if(ORNEK){GB_BS.sk=1;GB_BS.ses=true;gbBasla();return}
  istek('/app/voice','GET').then(function(j){if(j._s===401){oturumBitti();return}
    GB_BS.sk=1;GB_BS.ses=j._s===200&&j&&typeof j==='object'?gbSesDolu('voice' in j?j.voice:j):null;gbBasla()})}
/* boş kart işareti (data-gb-bos): Başlarken görünürken smc-hesap.css çizmez; görünmüyorken kart kendi boş durumunu gösterir */
function gbBosIsaret(gk,bos){if(!gk)return;if(bos)gk.setAttribute('data-gb-bos','');else gk.removeAttribute('data-gb-bos')}
function gbBos(k,bas,metin,eylem){var d=el('div','ck-durum gb-bos');d.appendChild(el('p','ck-durum__baslik',t(bas)));d.appendChild(el('p','ck-durum__metin',t(metin)));
  if(eylem){var e=el('div','ck-durum__eylem');e.appendChild(eylem);d.appendChild(e)}k.appendChild(d)}
/* üç kart da çizildi: Başlarken kipinde kartlar birlikte açılır (tek tek açılsalar iki sütunlu ızgarada yer değiştirirlerdi) */
function gbHazir(){for(var x in GB_KART)if(!GB_DURUM[x])return;var z=$('.gb-izgara');if(z)z.setAttribute('data-gb-hazir','')}
/* tek amber: şerit varsa onun düğmesi; yoksa Başlarken görünürken ilk eksik adım; o da yoksa başlıktaki "Yeni içerik oluştur" */
function gbBaslaAcik(){return !!$('#gb-basla')&&document.documentElement.getAttribute('data-gb-basla')==='1'}
function gbBirincil(){var y=$('.gb-yeni'),bs=gbBaslaAcik(),a=bs&&$('#gb-basla .gb-basla-adim[data-durum="sira"] .gb-basla-git');
  if(!a){var kb=$('#gb-basla'),o=kb&&kb.querySelector('.gb-basla-git[data-birincil]');if(o){o.removeAttribute('data-birincil');o.classList.remove('btn-ana');o.classList.add('btn-cizgi')}}
  if(a){a.classList.toggle('btn-ana',!GB_SERIT);a.classList.toggle('btn-cizgi',GB_SERIT);if(GB_SERIT)a.removeAttribute('data-birincil');else a.setAttribute('data-birincil','')}
  /* liste görünür ama karar gelmedi (satır durumu yok): ilk boyamadaki gibi çizgi kalır, amber yanıp sönmez; 4/4 tamamsa başlık düğmesi geri alır */
  /* kaux4: bugünlük kapalıyken (eylemsiz şerit) "Yeni içerik oluştur" amber değil: üretim yarına kadar kapalı; Başlarken adımı amber kalır */
  if(y){var bek=bs&&!$('#gb-basla[data-gb-hazir]'),ana=!GB_SERIT&&!GB_KAPALI&&!a&&!bek;y.classList.toggle('btn-ana',ana);y.classList.toggle('btn-cizgi',!ana);if(ana)y.setAttribute('data-birincil','');else y.removeAttribute('data-birincil')}}
function gbBaslaKur(){var b=$('#gb-basla-gizle');if(!b||GB_BASLA_KUR)return;GB_BASLA_KUR=true;
  b.addEventListener('click',function(){gbBaslaBayrakYaz();gbNYaz(6,'0');gbBaslaGoster(false);gbBaslaGeriAl()})}
/* gbux5 inceleme: "Gizle" tek dokunuşla kalıcıydı — kit geri al toast'u (eylemli, kendiliğinden kapanmaz; STANDART "geri alınabilir işlem").
   Bayrak hemen yazılır (kullanıcı sayfadan çıkarsa da gizli kalır); "Geri al" bayrağı siler, ipucunu "1" yapar, listeyi açar, odak Gizle'ye döner */
function gbBaslaGeriAl(){var C=typeof window==='object'&&window.ck;if(!C||typeof C.toast!=='function')return;
  C.toast({metin:t('Başlarken listesi gizlendi.'),tur:'bilgi',eylem:t('Geri al'),odakGeri:$('#gb-adim a[data-birincil]')||$('.gb-yeni')||undefined,
    eylemFn:function(){if(gbDenemeBitti())return;gbBaslaBayrakSil();gbNYaz(6,'1');gbBaslaGoster(true);var g=$('#gb-basla-gizle');if(g)g.focus()}})}
/* yalnız kapatır (açma ilk boyamada gb-iskelet.js'te); odak içindeyse sayfanın birincil eylemine geçer (BODY'ye düşmez) */
function gbBaslaGoster(on){var r=document.documentElement,k=$('#gb-basla'),ae=document.activeElement,ic=!!(k&&ae&&k.contains(ae));
  if(on)r.setAttribute('data-gb-basla','1');else r.removeAttribute('data-gb-basla');gbBirincil();
  if(!on&&ic){var x=$('#gb-adim a[data-birincil]')||$('.gb-yeni');if(x)x.focus()}}
function gbBasla(){var k=$('#gb-basla');if(!k)return;var g=GB_ADIM,s=GB_BS,acik=gbBaslaAcik();
  /* gbux5 inceleme: bilinmeyen (ses ya da bağlantı ucu hata verdi / henüz gelmedi) null — satır nötr (rozet ve birincil yok), birincil sonraki eksik adıma geçer */
  var a={ses:s.ses===true?true:s.ses===false?false:null,bag:g.b===1?gbBagVar():null,icerik:(g.t===1&&liste.length>0)||(!!g.h&&gbKullanim(g.r)),radar:s.rf===true};
  if(a.ses&&a.bag&&a.icerik&&(a.radar||s.ry===true))gbBaslaBayrakYaz();
  if(s.b0||gbDenemeBitti()){gbNYaz(6,'0');if(acik)gbBaslaGoster(false);return}
  var tam=s.sk&&g.b;if(tam)gbNYaz(6,s.ses===false||(g.b===1&&!gbBagVar())?'1':'0');
  if(acik&&(tam||g.son)){gbBaslaCiz(a);gbBirincil()}}
/* satır durumu: tamam (ck-rozet--ok) · sira (ilk eksik adım, düğme) · bekliyor (satırın tamamı bağlantı) — satır boyu aynı, kart boyu değişmez */
function gbBaslaCiz(a){var k=$('#gb-basla'),ilk=null,n=0,top=0,ae=document.activeElement,od=!!(ae&&k.contains(ae));
  $$('.gb-basla-adim',k).forEach(function(li){var ad=li.getAttribute('data-adim'),yok=ad==='radar'&&GB_BS.ry===true;li.hidden=yok;if(yok)return;top++;
    var d=a[ad]===true?'tamam':ilk||a[ad]==null?'bekliyor':'sira';if(d==='sira')ilk=li;if(a[ad]===true)n++;li.setAttribute('data-durum',d);
    var nm=$('.gb-basla-ad',li);if(nm){if(d==='tamam')nm.removeAttribute('aria-hidden');else nm.setAttribute('aria-hidden','true')}
    var l=$('.gb-basla-git',li);if(l&&d!=='sira'){l.classList.remove('btn','btn-ana','btn-cizgi');l.removeAttribute('data-birincil')}else if(l)l.classList.add('btn')});
  var say=$('#gb-basla-say'),cb=$('#gb-basla-cubuk');if(say)say.textContent=t('{n}/{t} tamam',{n:n,t:top});
  if(cb){cb.setAttribute('max',String(top));cb.setAttribute('value',String(n))}
  /* gbux5 inceleme: 4/4 tamamsa giriş cümlesi dolu-hesap biçimine döner (smc-hesap.css #gb-basla[data-gb-tam]) */
  k.setAttribute('data-gb-hazir','');if(top&&n===top)k.setAttribute('data-gb-tam','');else k.removeAttribute('data-gb-tam');
  /* odaktaki adım tamamlandıysa (bağlantısı kalktı) odak sıradaki adımın düğmesine */
  if(od&&!k.contains(document.activeElement)||od&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest('[data-durum="tamam"]')){var x=ilk&&$('.gb-basla-git',ilk);if(x)x.focus()}}
/* Faz 13/14: GET /app/radar?ozet=1 → takip edilen firmalar (Faz 14: ozet.firmalar = takipler); 404/503 (bölüm yok) → kart gizli; ÖRNEK ağsız.
   gbux1: taslak ve bağlantı istekleriyle aynı dalgada başlar; hata kart içi uyarıdır (Yeniden dene yalnız bu ucu yineler).
   gbux9 (VR-E1/E3): başlık yalnız "Rakip Radarı"; toplam kitin tekil ck-kpi'si (--ana yok, amber yok; "Son 7 günde yeni içerik");
   satır "{Firma}" + meta "{n} rakip" (sunucunun rakip alanı), sağda düz metin "Rakiplerinden {n} yeni" ya da "Yeni içerik yok" (sıfır
   rozeti yok); tek durum rozeti "Kaynak bulunamadı" (rakip-radar sayfasındaki terim, metada); satırlar bağlantı değil — tek bağlantı
   başlıktaki "Radara git"; 3'ten çok firma varsa "+{n} firma daha"; kart altında tazelik "Son tarama {göreli}" (en yeni son_tarama;
   hiç taranmadıysa "Henüz taranmadı"). İnceleme: firma kendi son_tarama'sı yoksa satırda "Henüz taranmadı" (sıfır görünümü); hiçbir şey
   taranmadıysa ve yeni yoksa KPI çizilmez; kaynağı bulunamayan firma ilk 3'te değilse 3. satırın yerini alır. Kart LinkedIn/Instagram otomatik taramasından söz etmez (RR2 RADAR_LI bayrağı kapalı olabilir). */
function radarOrnek(){var n=Date.now();return {_s:200,ok:true,limits:{max:5,used:2,plan:'pro',plan_required:null},ozet:{firma:2,rakip:5,yeni7:3,firmalar:[{id:1,ad:'Örnek Ajans',rakip:3,yeni7:3,son_tarama:n-2*36e5,son_hata:''},{id:2,ad:'Kuzey Dijital',rakip:2,yeni7:0,son_tarama:n-5*36e5,son_hata:'bos'}]}}}
function gbSayi(n){try{return new Intl.NumberFormat(LOC()).format(n)}catch(e){return String(n)}}
function gbKucukBas(m){m=String(m||'');var L;try{L=LOC()}catch(e){L=dil==='en'?'en':'tr'}return m.charAt(0).toLocaleLowerCase(L)+m.slice(1)}
function radarKart(b,bitir){if(!$('#gb-radar')){gbBitti('radar');return}
  var p=ORNEK?Promise.resolve(radarOrnek()):istek('/app/radar?ozet=1','GET');
  p.then(function(j){if(bitir)bitir();var k=$('#gb-radar');if(!k)return;var gk=k.closest('.gb-kart')||k;
    if(bolumYok(j)){kartBitir(k);gk.hidden=true;GB_BS.ry=true;GB_BS.rk=1;gbBitti('radar',null,b);gbBasla();return}
    if(j._s===401){oturumBitti();return}
    var o=j._s===200&&j.ozet;if(!o||typeof o!=='object'){GB_BS.rk=1;GB_BS.rf=null;gbKartHata('radar','Rakip durumu alınamadı.',j,radarKart,b);gbBasla();return}
    kartBitir(k);
    var sufx=ORNEK&&MOCKHOST?'#ornek':'',lm=j.limits&&typeof j.limits==='object'?j.limits:{},kapali=lm.max===0&&lm.sinirsiz!==true;
    GB_BS.rk=1;GB_BS.rf=o.firma>0;GB_BS.ry=kapali&&!(o.firma>0);gbBosIsaret(gk,!(o.firma>0));
    /* gbux5: çerçevesiz kompakt boş durum; "Firma ekle" yalnız firma eklenebiliyorsa (Y5: deneme bitmişse radar yazma kapalı; plan sınırı 0) */
    if(!(o.firma>0)){gbBos(k,'Henüz takip edilen firma yok.','Firma ekleyince rakiplerinin yeni içerikleri burada görünür.',kapali||gbDenemeBitti()?null:el('a','btn btn-cizgi',t('Firma ekle'),{href:yol('radar')+sufx}));gbBitti('radar',null,b);gbBasla();return}
    gbBasla();
    var n=Math.max(0,o.yeni7|0),tum=Array.isArray(o.firmalar)?o.firmalar.filter(function(f){return f&&typeof f==='object'}):[],
      son=tum.reduce(function(a,f){var v=Number(f.son_tarama)||0;return v>a?v:a},0),
      sir=tum.slice().sort(function(a,b){return (b.yeni7|0)-(a.yeni7|0)||(b.son_hata?1:0)-(a.son_hata?1:0)}),fl=sir.slice(0,3),hf;
    /* inceleme 2: kaynağı bulunamayan firma ilk 3'e girmezse son satırın yerini alır (rozet genel bakışta görünür kalır) */
    if(fl.length===3&&!fl.some(function(f){return f.son_hata})&&(hf=sir.filter(function(f){return f.son_hata})[0]))fl[2]=hf;
    /* inceleme 1: hiçbir firma taranmadıysa ve yeni içerik yoksa "0" KPI'sı çizilmez (taranmış ama boş gibi okunmasın) */
    if(son>0||n>0){var kpi=el('dl','ck-kpi gb-radar-kpi');
      kpi.appendChild(el('dt','ck-kpi__etiket',t('Son 7 günde yeni içerik')));kpi.appendChild(el('dd','ck-kpi__deger',gbSayi(n)));k.appendChild(kpi)}
    if(fl.length){var ul=el('ul','rows gb-rows');fl.forEach(function(f){var li=el('li','rw'),gv=el('div','rw-b'),fa=String(f.ad||'').slice(0,80),ad=el('span','rw-t',fa,{title:fa});
      if(ORNEK)ad.setAttribute('lang','tr');gv.appendChild(ad);
      var m=el('span','rw-m'),r=Math.max(0,f.rakip|0),y=Math.max(0,f.yeni7|0);
      if(r)m.appendChild(el('span',null,r===1?t('1 rakip'):t('{n} rakip',{n:gbSayi(r)})));
      if(f.son_hata)m.appendChild(el('span','rozet rozet-hata',t('Kaynak bulunamadı')));
      if(m.firstChild)gv.appendChild(m);li.appendChild(gv);
      var x=el('span','rw-x',y?t('Rakiplerinden {n} yeni',{n:gbSayi(y)}):Number(f.son_tarama)>0?t('Yeni içerik yok'):t('Henüz taranmadı'));if(!y)x.setAttribute('data-gb-sifir','');
      li.appendChild(x);ul.appendChild(li)});k.appendChild(ul)}
    var alt=el('p','gb-radar-alt'),fazla=(o.firma|0)-fl.length;
    if(fl.length&&fazla>0)alt.appendChild(el('span',null,fazla===1?t('+1 firma daha'):t('+{n} firma daha',{n:gbSayi(fazla)})));
    /* tazelik: en yeni son_tarama; hiç taranmadıysa satırlar zaten "Henüz taranmadı" der, alt satırda tekrarlanmaz (liste boşsa yazılır) */
    var g=son>0?goreTarih(son):null,ts=g||!fl.length?el('span',null,g?t('Son tarama')+' ':t('Henüz taranmadı')):null;
    if(g)ts.appendChild(el('time',null,gbKucukBas(g.metin),{datetime:g.iso,title:g.tam}));
    if(ts)alt.appendChild(ts);if(alt.firstChild)k.appendChild(alt);
    gbBitti('radar',null,b);
  });
}
/* Ayarlar > Plan ve kullanım (#ay-kota, T9): hak hapının /gen/quota yanıtı (hak-cip.js; tek kaynak, ikinci istek yok).
   Yanıt hazırsa smcHak.son okunur, değilse smcHakCb kuyruğuna eklenir. */
function kotaAl(cb){var h=window.smcHak;if(h&&h.hazir)cb(h.son);else (window.smcHakCb=window.smcHakCb||[]).push(cb)}
/* hsux11 (OZ-7, VE-5, VE-6 a; K10): plan adı ust-hesap.js PLAN_AD ile aynı (kopya; test UH ile karşılaştırır). Sınırsız eşiği hak-cip.js
   sinirsiz() ile aynı (limit ≥ 1e6). Yeni hak/plan dizesi yok: EN karşılıkları hak-cip.js'teki T(…) çiftlerinden taşındı (test karşılaştırır). */
var PLAN_AD={demo:'Demo',basic:'Basic',pro:'Pro',enterprise:'Enterprise'};
function hakSinirsiz(n){return typeof n==='number'&&n>=1e6}
(function(o){for(var k in o)if(!Object.prototype.hasOwnProperty.call(EN,k))EN[k]=o[k]})({"Sınırsız":"Unlimited",
  "Deneme {t} tarihinde biter.":"The trial ends on {t}.",
  "Her üretim 1 hak kullanır; deneme hakkı yenilenmez.":"Each generation uses 1 credit; trial credits don’t renew.",
  "Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.":"Each generation uses 1 credit; credits renew on the 1st of the month."});
/* tarih hak-cip.js tarihMetin ile aynı biçimde (gün ay yıl, İstanbul saati) */
function hakTarih(s){var x=Date.parse(s||'');if(!isFinite(x))return '';try{return new Date(x).toLocaleDateString(LOC(),{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Istanbul'})}catch(e){return ''}}
/* abonelik dökümü (#ay-abone, hesap-ayar.js) yokken (demo, yönetimden verilen plan, enterprise) tek satır "Plan  {ad}"; ad /auth/me'den
   (hesap menüsündeki plan satırıyla aynı), yoksa hak yanıtından. Demo'da altında deneme bitişi (hak balonundaki cümlenin parçası).
   İnceleme: yalnız geçerli abonelik dökümü (hesap-ayar.js aboneCiz data-ab-gecerli) satırı gizler; bitmiş abonelikte şu anki plan burada kalır. */
function planSatir(r){
  var p=$('#ay-plan'),a=$('#ay-plan-ad'),nt=$('#ay-plan-not'),ab=$('#ay-abone'),u=KULLANICI||{},pl=typeof u.plan==='string'&&u.plan?u.plan:r&&typeof r.plan==='string'&&r.plan!=='anon'?r.plan:'';
  if(!p||!a)return;
  a.textContent=pl?PLAN_AD[pl]||pl.slice(0,40):'';p.hidden=!pl||!!(ab&&!ab.hidden&&ab.hasAttribute('data-ab-gecerli'));
  var bt=pl==='demo'&&u.trial_ended!==true&&!(r&&r.trial_ended===true)?hakTarih(u.trial_ends_at||r&&r.trial_ends_at):'';
  if(nt){nt.textContent=bt?t('Deneme {t} tarihinde biter.',{t:bt}):'';nt.hidden=p.hidden||!bt}
}
function kotaCiz(r,k){
  var on='ay-kota-',sonlu=false;kartBitir(k);
  if(!r){k.appendChild(el('p','ince',t('Hak bilgisi şu an alınamadı.')));return}
  if(r.trial_ended===true){k.appendChild(el('p',null,t('Deneme bitti')));return}
  var m=r.month||{},ul=el('ul','gb-liste');
  /* 23.12: yönetici hesabı (limit null + sinirsiz) "Sınırsız · yönetici", çubuk yok; panelden verilen ek hak (ay.ek) "+N ek hak".
     hsux11: limit ≥ 1e6 (enterprise) hapla aynı "Sınırsız", çubuk yok; sayılar sayi() ile */
  [['linkedin_blog','LinkedIn+Blog'],['video_gorsel','Video+Görsel']].forEach(function(c,i){var ay=m[c[0]];if(!ay)return;
    var yon=ay.limit==null&&ay.sinirsiz===true;if(ay.limit==null&&!yon)return;
    var li=el('li','gb-kota'),id=on+i,ust=el('span','gb-alt'),ekA=Math.max(0,ay.ek|0);ust.appendChild(el('span','gb-kota-ad',t(c[1]),{id:id}));
    if(yon){ust.appendChild(el('span','ince',t('Sınırsız · yönetici')));li.appendChild(ust);ul.appendChild(li);return}
    if(+ay.limit===0&&!ekA){ust.appendChild(el('span','ince',t('Planınıza dahil değil')));li.appendChild(ust);ul.appendChild(li);return}
    if(hakSinirsiz(+ay.limit)){ust.appendChild(el('span','ck-ilerleme-metin',t('Sınırsız')));li.appendChild(ust);ul.appendChild(li);return}
    var lim=ay.limit|0,kalan=Math.max(0,lim-(ay.used|0));sonlu=sonlu||lim>0;
    ust.appendChild(el('span','ck-ilerleme-metin',t('{k}/{l} kaldı',{k:sayi(kalan),l:sayi(lim)})));if(ekA)ust.appendChild(el('span','ince',t('+{e} ek hak',{e:sayi(ekA)})));li.appendChild(ust);
    if(lim<=0){ul.appendChild(li);return}
    var pr=el('progress','ck-ilerleme',null,{max:String(lim),'aria-labelledby':id});pr.value=kalan;li.appendChild(pr);ul.appendChild(li)});
  /* seslendirme hakkı ({limit, used, ek, kalan}; yalnız /gen/tts olan sitede gelir): aylık kalan + varsa ek bakiye */
  var sh=r.seslendirme;
  if(sh&&typeof sh==='object'&&sh.limit==null&&sh.sinirsiz===true){var li3=el('li','gb-kota'),u3=el('span','gb-alt');u3.appendChild(el('span','gb-kota-ad',t('Seslendirme hakkı')));u3.appendChild(el('span','ince',t('Sınırsız · yönetici')));li3.appendChild(u3);ul.appendChild(li3)}
  else if(sh&&typeof sh==='object'&&sh.limit!=null){var li2=el('li','gb-kota'),id2=on+'ses',u2=el('span','gb-alt'),lm=sh.limit|0,ek=Math.max(0,sh.ek|0);
    u2.appendChild(el('span','gb-kota-ad',t('Seslendirme hakkı'),{id:id2}));
    if(lm<=0&&!ek){u2.appendChild(el('span','ince',t('Planınıza dahil değil')));li2.appendChild(u2)}
    else if(hakSinirsiz(lm)){u2.appendChild(el('span','ck-ilerleme-metin',t('Sınırsız')));li2.appendChild(u2)}
    else{var kl=Math.max(0,lm-(sh.used|0));sonlu=sonlu||lm>0;u2.appendChild(el('span','ck-ilerleme-metin',t('{k}/{l} kaldı',{k:sayi(kl),l:sayi(lm)})));if(ek)u2.appendChild(el('span','ince',t('+{e} ek hak',{e:sayi(ek)})));li2.appendChild(u2);
      if(lm>0){var pr2=el('progress','ck-ilerleme',null,{max:String(lm),'aria-labelledby':id2});pr2.value=kl;li2.appendChild(pr2)}}
    ul.appendChild(li2)}
  if(!ul.firstChild){k.appendChild(el('p','ince',t('Hak bilgisi şu an alınamadı.')));return}
  k.appendChild(el('p','ince',t(r.plan==='demo'?'Deneme hakkı':'Bu ay')));k.appendChild(ul);
  /* hsux11: listenin altında hakların ne zaman yenilendiği (abonelik dönemindeki "Sonraki yenileme"den ayrı satır). Demo: deneme hakkı
     yenilenmez; öbür planlarda sayılı bir hak varsa ayın ilk günü. İnceleme: öznesiz "{tarih} tarihinde yenilenir." yerine hak balonunun
     (hak-cip.js) aynı cümlesi — "Sonraki yenileme" ve "+N ek hak" yanında neyin yenilendiği açık */
  var yt=r.plan==='demo'?t('Her üretim 1 hak kullanır; deneme hakkı yenilenmez.'):sonlu?t('Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.'):'';
  if(yt)k.appendChild(el('p','ay-kota-not',yt));
}
/* hsux11: Plan sekmesi tek seferde açılır. Bölüm (data-ay-bekle; smc-hesap.css) hak yanıtı ve abonelik özeti (hesap-ayar.js aboneCiz;
   modül yüklenemezse beklenmez) gelene dek yalnız iskeleti gösterir; ikisi gelince aynı karede açılır. #ay-kota yeni düğümle değişir:
   iskelet abonelik dökümünün altına kaymaz (önce 390 px'te 0,15, 600–899 px'te 0,2 düzen kayması).
   İnceleme: 12 sn yedek süre sayfa kurulurken (ayarSekmeKur) başlar; hak yanıtı ya da abonelik özeti (hesap-ayar.js isteği asılı) gelmezse
   bölüm yine açılır: gelen hak yanıtı çizilir, gelmediyse iskelet yerine var olan "Hak bilgisi şu an alınamadı." ve plan adı; abonelik ve iptal
   erişilir. Açılınca birincil yeniden seçilir (panel.js gözlemcisi data-ay-bekle'yi izlemez; "Planları gör" amberi kalır). */
var AY_K=null,AY_UST=false,AY_SURE=false;
function ayUstHazir(){AY_UST=true;ayPlanCiz()}
function ayPlanCiz(){
  var k=$('#ay-kota');if(!AY_K||!(AY_UST||AY_SURE)||AY_K.ciz||!k)return;AY_K.ciz=true;
  var s=k.closest('[data-ay-bekle]'),n=k.cloneNode(false);k.parentNode.replaceChild(n,k);
  planSatir(AY_K.r);kotaCiz(AY_K.r,n);if(s)ayAc(s);
}
function ayAc(s){s.removeAttribute('data-ay-bekle');if(typeof window.smcBirincil==='function')window.smcBirincil()}
function ayZamanAsimi(){AY_SURE=true;var s=$('#p-plan [data-ay-bekle]');if(!s)return;
  if(AY_K){ayPlanCiz();return}
  var k=$('#ay-kota');if(k){var n=k.cloneNode(false);k.parentNode.replaceChild(n,k);kotaCiz(null,n)}
  planSatir(null);ayAc(s);
}
/* T9: Ayarlar sekmeleri (kit sekmeBagla tıklama/ok tuşlarını kurar). Açılış sekmesi ?sekme= ya da #sil'den; seçim adrese
   ?sekme= olarak yazılır (geri tuşu yığılmaz). Plan ve kullanım hak hapının /gen/quota yanıtını kullanır (ikinci istek yok). */
var AY_SEKME={profil:'profil',plan:'plan',gorunum:'gorunum',veriler:'veri'};
function ayarSekmeKur(){
  var kap=$('.ay-sekmeler');if(!kap)return;
  /* Faz 5 B-4: Görünüm > Yoğunluk bölümü HTML'de hidden gelir; theme.js yoğunluk betiği (ckYogunluk) yüklüyse açılır, yoksa gizli kalır */
  var yb=$('[data-yogunluk-bolum]');if(yb)yb.hidden=!window.ckYogunluk;
  /* Faz 8: her sekmenin ana eylemine birincil ipucu (gizli sekmedekiler seçilmez; tek işaret ust-hesap.js'te).
     hsux7 (UX-14, OZ-6, K9): Profil'de sabit birincil yok — "E-postayı değiştir" nadir iş; doğrulanmamış ya da bekleyen adreste birincil
     hesap-ayar.js'in kutuya eklediği "Doğrulama e-postasını yeniden gönder"dir (Görünüm'deki gibi, doğrulanmış Profil'de amber yok) */
  ['#p-plan .alt-sira a.btn','#p-veri section:not(.sheet-hata)>[data-indir]'].forEach(function(sel){var x=$(sel);if(x)x.setAttribute('data-birincil','')});
  var q=/[?&]sekme=([a-z]+)/.exec(location.search),a=q&&AY_SEKME[q[1]];
  if(!a&&location.hash.slice(1).split('&').indexOf('sil')>=0)a='veri';
  if(a){var hedef=$('#s-'+a);if(hedef)$$('[role="tab"]',kap).forEach(function(x){var bu=x===hedef,p=$('#'+x.getAttribute('aria-controls'));
    x.setAttribute('aria-selected',bu?'true':'false');x.tabIndex=bu?0:-1;if(p)p.hidden=!bu})}
  kap.addEventListener('ck-sekme',function(e){var s=e.detail&&e.detail.sekme,id=s&&s.id.replace(/^s-/,''),k='';
    for(var x in AY_SEKME)if(AY_SEKME[x]===id)k=x;if(!k)return;
    var ara=location.search.replace(/^\?/,'').split('&').filter(function(v){return v&&!/^sekme=/.test(v)});if(k!=='profil')ara.push('sekme='+k);
    try{history.replaceState(history.state,'',location.pathname+(ara.length?'?'+ara.join('&'):'')+location.hash)}catch(err){}});
  ayarTazeleKur();
  if(!$('#ay-kota'))return;
  kotaAl(function(r){AY_K={r:r};ayPlanCiz()});setTimeout(ayZamanAsimi,12000);
}
/* hsux7 (HI-14): başka sekmede doğrulayıp dönen kullanıcı — sekme görünür olunca, yalnız adres doğrulanmamışken ya da yeni adres beklerken bir kez
   /auth/me istenir; e-posta, doğrulama ve bekleyen adres güncellenir, kutu ve rozet yeniden çizilir (hesap-ayar.js dogrulaDurum). Sürekli yoklama yok;
   istek sürerken yeni olay istek atmaz. Hata ya da 401 sessiz geçilir (oturum değişimi yerelDinle'de). ÖRNEK kipinde istek yok.
   kaux4: sekme 60 saniyeden uzun gizli kaldıysa ust-hesap.js aynı olayda smcOturumTazele çağrısını başlatır; o sürerken burası istek atmaz
   (tek /auth/me). kaux4 inceleme: smc-hesap.js ust-hesap.js'ten önce yüklendiği için bu dinleyici aynı olayda önce çalışır; denetim bir
   sonraki göreve ertelenir (setTimeout 0), böylece ust-hesap'ın başlattığı istek (ot.sur) görülür. */
function ayarTazeleKur(){if(ORNEK)return;var sur=false;
  d.addEventListener('visibilitychange',function(){if(d.visibilityState==='visible')setTimeout(ayarTazeleBak,0)});
  function ayarTazeleBak(){var u=KULLANICI;
    var ot=window.smcOturumTazele;if(d.visibilityState!=='visible'||sur||ot&&ot.sur||!u||!(u.email_verified===false||(typeof u.pending_email==='string'&&u.pending_email)))return;
    sur=true;istek('/auth/me','GET',undefined,{sure:8000}).then(function(j){sur=false;
      if(!(j._s===200&&j.user)||KULLANICI!==u)return;var y=j.user,once=dogrulaIz(u);
      ['email_verified','pending_email'].forEach(function(k){if(y[k]===undefined)delete u[k];else u[k]=y[k]});
      if(typeof y.email==='string'&&y.email&&y.email!==u.email){u.email=y.email;var e=$('#a-eposta');if(e)e.textContent=u.email;$$('.alt-kim .kullanici').forEach(function(x){x.textContent=u.email})}
      /* inceleme: durum aynıysa kutu yeniden çizilmez (role=status her dönüşte baştan okunmaz, düğme ve odak yerinde kalır) */
      if(dogrulaIz(u)!==once)ayarDogrula()})}}
function dogrulaIz(u){return [u.email,u.email_verified,u.pending_email].map(function(v){return v==null?'':String(v)}).join('\n')}
/* Faz 6: açılışta ekran değişimi odak taşımaz (ilk Tab "İçeriğe geç"e gider; sayfa yüklenirken başlığa zorla odak yok) */
function yukle(){
  if(SAYFA==='kurulum')kurulumBasla();
  else if(SAYFA==='baglantilar'){if(/[?&]cms(_bilet)?=/.test(location.search)){location.replace(yol('blog-otomatik')+location.search);return}baglarYukle()}
  else if(SAYFA==='gecmis')gecmisYukle();
  else if(SAYFA==='genel')genelYukle();
  else if(SAYFA==='blog-otomatik'){ekran('ana');cmsBasla()}
  else if(SAYFA==='chatbot'){ekran('ana');if(typeof window.smcBotBasla==='function')window.smcBotBasla({istek:istek,bildir:bildir,genelHata:genelHata,mesgul:mesgul,bosMu:bosMu,dlgAc:dlgAc,ORNEK:ORNEK,dil:dil,kullanici:KULLANICI})}
  else if(SAYFA==='rakip-radar'){ekran('ana');if(typeof window.smcRadarBasla==='function')window.smcRadarBasla({istek:istek,bildir:bildir,genelHata:genelHata,mesgul:mesgul,bosMu:bosMu,dlgAc:dlgAc,ORNEK:ORNEK,dil:dil,kullanici:KULLANICI});else hataGoster('modul')}
  else if(SAYFA==='kutuphane'){ekran('ana');if(typeof window.smcKutuphaneBasla==='function')window.smcKutuphaneBasla({istek:istek,bildir:bildir,genelHata:genelHata,mesgul:mesgul,bosMu:bosMu,dlgAc:dlgAc,ORNEK:ORNEK,dil:dil,kullanici:KULLANICI});else hataGoster('modul')}
  else if(SAYFA==='editor'){ekran('ana');if(typeof window.smcEditorBasla==='function')window.smcEditorBasla({istek:istek,bildir:bildir,genelHata:genelHata,mesgul:mesgul,bosMu:bosMu,dlgAc:dlgAc,ORNEK:ORNEK,dil:dil,kullanici:KULLANICI});else hataGoster('modul')}
  else if(SAYFA==='admin'){if(ORNEK||!KULLANICI||KULLANICI.admin!==true||typeof window.smcAdminBasla!=='function'){ekran('yok');return}
    window.smcAdminBasla({istek:istek,ekran:ekran,bildir:bildir,genelHata:genelHata,hataGoster:hataGoster,mesgul:mesgul,bosMu:bosMu,t:t})}
  else ekran('ana');
}
/* hsux4 (HI-3): jeton varken sayfa isteği /auth/me ile aynı turda (Bağlantılar biletsiz 2 tur → 1, biletli 3 → 2; Kurulum 2 → 1).
   Blog-otomatik'e yönlenen eski ?cms= adresinde liste istenmez. */
function onBasla(){if(ORNEK)return;if(SAYFA==='kurulum')ON.voice=istek('/app/voice');else if(SAYFA==='baglantilar'&&!/[?&]cms(_bilet)?=/.test(location.search))ON.bag=bagSoz()}
function onSil(){ON.voice=null;ON.bag=null}
function korumaliBasla(){
  /* ÖRNEK: demo planı, 10 gün kaldı; adreste #ornek&bitti varsa deneme bitmiş görünür */
  if(ORNEK){var bt=/(^|&)bitti(=|&|$)/.test(location.hash.slice(1));oturumKur({name:'Deniz Yılmaz',email:'deniz@ornekajans.com.tr',plan:'demo',trial_ends_at:new Date(Date.now()+(bt?-1:10)*864e5).toISOString(),trial_ended:bt});yukle();return}
  if(!tokenAl()){location.replace(girisYolu());return}
  /* adresteki bilet /auth/me beklenmeden belleğe alınıp silinir; yokla hatasında Yeniden dene yenilemeden yineler (bilet kaybolmaz) */
  if(SAYFA==='baglantilar')donusOku();else if(SAYFA==='blog-otomatik')cmsBiletAl();
  menuYerTut();agDenemeKur();
  var ilk=true;
  (function dene(son){onBasla();var o=ilk;ilk=false;yokla(o).then(function(r){
    if(son)son();
    if(r.d!=='oturum')onSil();
    AG_DENE=null;
    if(r.d==='acik'){oturumBitti();return}
    if(r.d==='kapali'){ekran('kapali');menuAc();return}
    if(r.d==='hata'){TEKRAR=dene;if(r.kod==='network'||r.kod==='timeout')AG_DENE=dene;hataGoster(r.kod,0,r.s);menuAc();return}
    oturumKur(r.user);yukle();avpSonra();
  })})();
}
/* kaux3 (HI-4): /auth/me ağ ya da zaman aşımıyla düşüp hata ekranı açıldıysa bağlantı gelince (online) bir kez kendiliğinden yeniden denenir:
   "Yeniden dene" ile aynı yol (düğme meşgul + "Deneniyor…" duyurusu, sonra yokla). Odak kuralı hsux4'teki gibi ekran()'da: odak hata
   ekranındaysa yeni ekranın başlığına geçer, değilse yerinde kalır. Elle deneme sürüyorsa (TEKRAR boşaldı) ya da hata 5xx ise istek yok;
   deneme yine ağla düşerse bir sonraki online olayında yeniden. */
var AG_DENE=null;
function agDenemeKur(){try{window.addEventListener('online',function(){
  var f=AG_DENE,b=$('#hata-tekrar');if(!f||TEKRAR!==f||(b&&bosMu(b)))return;
  AG_DENE=null;TEKRAR=null;f(b?mesgul(b,'Deneniyor…'):null);
})}catch(e){}}
/* kaux2 (VE-1, YENİ-1): ust-hesap.js pageshow dinleyicisi bfcache dönüşünde, sahip etiketi bu sayfanın kimliğiyle (SAHIP_ID) aynıyken
   çağırır: /auth/me bir kez; oturum sürüyorsa oturumKur kabuğu yeniden çizer (ad, menü, plan satırı smc-uye ile). Sunucu başka kimlik
   verirse sayfa baştan yüklenir (önceki kullanıcının verisi kalmaz); 401 → oturumBitti. Kapalı ya da hata yanıtında ekran olduğu gibi kalır.
   Oturum kurulmamış sayfada (hata/kapalı ekranı, ÖRNEK) istek atılmaz.
   kaux4: sekme dönüşünde (60 sn) de çağrılır; istek sürerken yeni çağrı istek atmaz (T.sur). Ayarlar'daki doğrulama tazelemesi (hsux7) bu
   istek sürerken kendi isteğini atmaz: oturumKur aynı alanları (e-posta, doğrulama) yazar ve kutuyu yeniden çizer. */
window.smcOturumTazele=function T(){
  if(ORNEK||!KORUMALI||!KULLANICI||!SAHIP_ID||T.sur)return;
  var once=SAHIP_ID;T.sur=true;
  yokla().then(function(r){T.sur=false;
    if(r.d==='oturum'){if(String(r.user.id)!==once){try{d.body.hidden=true}catch(e){}location.reload();return}oturumKur(r.user);return}
    if(r.d==='acik')oturumBitti();
  },function(){T.sur=false});
};
/* hsux3 (HI-1, UX-2, VE-11, HI-8; Ç3): form ilk karede (HTML'de ana bölüm görünür); /auth/me arkada koşar. Yalnız sunucunun "kapalı" yanıtı
   ekranı değiştirir. hata (ağ, 5xx, zaman aşımı) formu bırakır; gönderimin kendi hatası genelHata ile görünür. Jeton yoksa Turnstile
   /auth/me beklenmeden başlar (ÖRNEK kipinde de çağrılır: modül ayrılan 65 px yeri kaldırır). Jeton varsa bugünkü yönlendirme aynen kalır
   (giriş/kayıtta oturum → hedef). "Kapalı" geç gelirse ve odak formdaysa başlığa taşınır (gönderimdeki uyelikKapali gibi; odak body'ye düşmez).
   hsux8 (hsux3 sonraki iş): şifre yenile biletsiz açılınca "geçersiz" ekranı modül (hesap-giris.js) beklenmeden burada açılır; form daha kısa
   süre görünür, ekran değişimi erken olur. Bilet biçimi hesap-giris.js yeniKur ile aynı; asıl bilet okuma ve adres temizliği orada kalır. */
var YENI_BILET=/(?:^|&)t=[A-Za-z0-9_-]{20,128}(?:&|$)/;
function acikBasla(){
  if(SAYFA==='eposta-dogrula'){dogrulaYukle();return}
  if(ORNEK){uyelikDurum('acik');ekran('ana');if(SAYFA==='kayit')tsBasla();return}
  var tok=tokenAl();
  ekran(SAYFA==='sifre-yenile'&&!YENI_BILET.test(location.hash.slice(1))?'gecersiz':'ana');
  if(!tok&&SAYFA==='kayit')tsBasla();
  yokla().then(function(r){
    if(r.d==='oturum'&&(SAYFA==='giris'||SAYFA==='kayit')){location.replace(hedefYol());return}
    if(r.d==='kapali'){var a=$('[data-ekran="ana"]'),ic=!!(a&&d.activeElement&&a.contains(d.activeElement));uyelikDurum('kapali');ekran('kapali',ic);return}
    if(r.d==='acik'){uyelikDurum('acik');if(tok)tokenSil()}
    if(tok&&SAYFA==='kayit')tsBasla();
  });
}
dilKur();dlgKur();formOrtak();hataTekrarKur();durumIzle();
if(ORNEK)ornekKur();
girisKur();cikisKur();baglarKur();gecmisKur();ayarSekmeKur();modBasla();gbAracKur();
notAl();
// Giriş ↔ kayıt geçişinde ?r= dönüş yolu korunur (stüdyo kapısı kayda ?r= ile yollar).
(function(){var r=donusR();if(!r)return;[yol('giris'),yol('kayit')].forEach(function(p){var l=document.querySelectorAll('a[href="'+p+'"]');for(var i=0;i<l.length;i++)l[i].setAttribute('href',p+'?r='+encodeURIComponent(r))})})();
// hsux5 (OZ-3): Kurulumda "sonra tamamla" ?r= hedefine gider (HTML href'i Genel bakış yedeği; hesap-kurulum.js aynı hedefi kullanır).
// ÖRNEK kipinde adres gitYol kuralıyla yazılır (#ornek): boş formda doğrudan tık da örnek kipte kalır.
(function(){var a=$('#k-atla');if(!a)return;var h=donusR()||a.getAttribute('href')||yol('genel');if(ORNEK&&API&&h.indexOf('#')<0)h+='#ornek';if(h!==a.getAttribute('href'))a.setAttribute('href',h)})();
if(!ORNEK)yerelDinle();
if(KORUMALI)korumaliBasla();else acikBasla();
})();
