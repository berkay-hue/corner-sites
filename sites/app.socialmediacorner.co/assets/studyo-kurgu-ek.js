/* Stüdyo · Kurgu — ek bölümler: dışa aktarma düğmeleri, marka alanları, sahne taşı/sil, örnek kurgu
   (Faz 9'da studyo-kurgu.js'ten ayrıldı). Kurgu'dan önce defer yüklenir; kurgu S.kurguEk(ctx) ile çağırır.
   Faz 11: aktarma işi, görsel değiştir penceresi ve stok seçici tembel kurgu-degis.js modülünde (ctx.aktar / degisAc / secici).
   K4: Marka bölümünde logo boşsa marka kitinden dolar (varlik-kit.js f1, yalnız kutDurum()===true; kapalıysa eski akış).
   gkux7 (O5/O6): dışa aktarma hatası kartta tek kutu (aktarHata: kit ck-uyari--hata, kod yalnız ck-durum__kod, tek "Yeniden dene"; rol yok,
   duyuru S.durum'dan bir kez). Kaynak kopyalama tek bildirim. Silme hemen uygulanır + kit "Geri al" bildirimi; silinen öğe ve görseli
   bildirim kapanana dek bellekte (yerelBirak/vidBirak ertelenir). Sıralamada odak aynı yöndeki düğmede kalır, uçta "Zaten en üstte." (pasif düğmenin açıklaması).
   gkux9 (O4): Görsel'de "Diğer indirmeler" kartı yok. İndirme önizlemenin altındaki eylem satırında tek birincil bölünmüş "İndir" (indirKur);
   bilgi, ilerleme ve hata satırın hemen altında (aktarKur → .kr-aktar-durum), "Görsel kaynakları" panelde (kaynakKur). Video kvux13'e kadar
   kartta kaldı (aşağıda).
   gkux16 (K1): tek görselde (ctx.tekMi) İndir ana tıkı tek PNG (pngAktar); düğme "İndir · PNG".
   gkux17 (K2): karuselde ana tık "Tümü (PDF)" (kurgu-degis.js pdfAktar; istemcide JPEG + elle yazılmış PDF), ▾ menüsünde "Tüm slaytlar (PNG)"
   ve "Bu slayt (PNG)". Tek görselde ana tık yine tek PNG, ▾ menüsünde ikincil "PDF" (LinkedIn belge karuseli çok sayfalı içindir).
   kvux4 (yalnız Video): video dışa aktarmasının bitiş sözleşmesi (kurgu-degis.js videoAktar). Başarıda notta sonraki adım (aktarHazir:
   "Paylaşmaya hazır · Yayınla / Paylaş", bağlantı kartı açar), uyarıda kit ck-uyari--uyari kutusu + "Yeniden indir" (aktarUyari), hata
   kodları hataMetniYerel'de (kodek, tuval, kayit_hata). Biçim WebM ise İndir satırının altında kalıcı uyarı (kr-webm-uyari). Kayıt
   sırasında sekme gizlendi mi: tek yardımcı gizliIzle() (ctx.KE üzerinden; videoAktar, YY planla (kvux9), KU liEkle (kvux13)).
   kvux6 (DG-B1/B2): video kaydı sürerken (Video'da mesgul(true), kisa değil) düzenleme kilitli: panelin kartları inert + aria-busy (Yayınla
   kartı hariç: kendi kaydını başlatır, durumunu orada duyurur ve st.mesgul'a zaten bakar), eylem satırında "Medyayı değiştir" ve Oran pasif,
   satırın altında tek neden (KAYIT_NEDEN); İptal açık. Kabuğa S.mesgulAyar('kayit') bildirilir (çıkış onayı, brif Yeniden üret kilidi).
   Görsel'de kilit yok (PNG/PDF işleri kısa; davranış aynı). Kayıt bitip iş sürerken (yükleme, kuyruğa/LinkedIn'e kayıt) kayitBitti()
   kilidi ve işareti kaldırır; kurgu-degis.js degisAc kilidi kayitKilitli() ile okur.
   kvux13 (AK-D3 = GR-C9): Video da Görsel'in sözleşmesinde. "Diğer indirmeler" kartı yok: eylem satırının başında bölünmüş birincil İndir ▾
   (indirKur; ana tık video, rozet MP4/WebM; ▾ menüsünde "Bu kare (PNG)"; tarayıcı video kaydedemiyorsa ana tık kare PNG, ▾ yok), durum bloğu
   (.kr-aktar-durum: bilgi, kayıt ilerlemesi, not, uyarı ve hata kutusu, WebM uyarısı) satırın hemen altında, "Görsel kaynakları" panelde
   Gönderi açıklamasının önünde (studyo-kurgu.js). aktarUyari'nin eylem adı ve ikinci eylemi seçilebilir (LinkedIn köprüsü: "Yeniden kaydet" /
   "Bu hâliyle ekle"; videoAktar'da eskisi gibi "Yeniden indir"). */
(function(){'use strict';
/* ek3 inceleme 1: #d-bos yer tutucusu (studyo-video.css / studyo-gorsel.css :not(.kr-bos):not(.kr-yok)) örnek kart hiç gelmezse kalıcı kalmaz.
   ornekKur defer sırasında ya da DOMContentLoaded'da çalışır; load'da kart kurulmamışsa (studyo-kurgu.js ya da motor yüklenemedi, kurgu erken
   döndü) kr-yok eklenir, boş durum ek3 öncesi düzenine döner (simge + metin). Kart kurulduysa (kr-bos) hiçbir şey yapılmaz */
try{window.addEventListener('load',function(){var b=document.getElementById('d-bos');if(b&&!b.classList.contains('kr-bos'))b.classList.add('kr-yok')})}catch(e){}
var S=window.Studyo;if(!S)return;
S.kurguEk=function(ctx){
var $=ctx.$,AZ=ctx.AZ,EN=ctx.EN,MOD=ctx.MOD,S=ctx.S,T=ctx.T,VID=ctx.VID,boyut=ctx.boyut,d=ctx.d,dby=ctx.dby,denemeDurum=ctx.denemeDurum,dugme=ctx.dugme,el=ctx.el,guncelle=ctx.guncelle,ikon=ctx.ikon,
ipucuVer=ctx.ipucuVer,kaynakMetni=ctx.kaynakMetni,listeKur=ctx.listeKur,nedenP=ctx.nedenP,oynatYaz=ctx.oynatYaz,pasif=ctx.pasif,pasifMi=ctx.pasifMi,sahneyeGit=ctx.sahneyeGit,
slaytGit=ctx.slaytGit,stokVar=ctx.stokVar,tekil=ctx.tekil,vidBirak=ctx.vidBirak;
/* tas1: yeni video taslağının varsayılan paleti krem. Taslakta kayıtlı palet kimliği ("marka" dahil) aynen okunur; gönderi ve blog motor varsayılanında kalır */
if(VID&&window.SmcMotor)window.SmcMotor.templates.forEach(function(t){if(t.id==='kinetik')t.palette='krem'});
/* ---- dışa aktarma ---- */
/* gkux9 (AK-A3-1, AK-A5-1, GR-A5-1): İndir seçenekleri tek listede. Ana tık listenin ilki, ▾ menüsü geri kalanı (aynı sırayla).
   gkux17 (K2): Tümü (PDF) listenin başında: ana tık o ("İndir" + rozet "PDF", ad indirYaz'da), "Tüm slaytlar (PNG)" ve "Bu slayt (PNG)" menüde;
   ad:'PDF' yalnız tek görselin menü öğesinde görünür (inceleme: kullanılmayan "Tümü (PDF)" metni kalktı). ref: işin "Yeniden dene" odağı
   (R.pdfB / R.hepsiB / R.pngB; ana parçaysa ana düğme, menü öğesiyse öğe → odakYeri ▾). Tek görselde sıra secenekler()'de: tek PNG ana, "PDF" menüde. */
var INDIR=[
  {id:'pdf',fn:'pdfAktar',ref:'pdfB',ikon:'belge',ad:'PDF',kisa:function(){return 'PDF'},ek:function(n){return T('tüm slaytlar: PDF, '+n+' sayfa','all slides: PDF, '+n+(n===1?' page':' pages'))}},
  {id:'hepsi',fn:'hepsiAktar',ref:'hepsiB',ikon:'resimler',ad:T('Tüm slaytlar (PNG)','All slides (PNG)')},
  {id:'tek',fn:'pngAktar',ref:'pngB',ikon:'resim',ad:T('Bu slayt (PNG)','This slide (PNG)')}
];
/* kvux13: Video'nun seçenekleri: ana tık video (rozet MP4/WebM, indirYaz), ▾ menüsünde o anki kare PNG. Tarayıcı video kaydedemiyorsa yalnız kare PNG
   (ana tık; ▾ gizli). ref'ler kurgu-degis.js'in odak ve kilit sözleşmesi: R.videoB (videoAktar, ses kapısı), R.pngB (pngAktar → odakYeri ▾) */
var VINDIR=[
  {id:'video',fn:'videoAktar',ref:'videoB'},
  {id:'kare',fn:'pngAktar',ref:'pngB',ikon:'resim',ad:T('Bu kare (PNG)','This frame (PNG)')}
];
function vidFormat(){return ctx.M&&typeof ctx.M.videoFormat==='function'?ctx.M.videoFormat():null}
/* tek görselde "Bu slayt" ile "Tüm slaytlar" aynı dosya: yalnız tek PNG (ana) + PDF (menü) */
function secenekler(tek){if(VID)return vidFormat()?VINDIR:VINDIR.slice(1);return tek?[INDIR[2],INDIR[0]]:INDIR}
/* bölünmüş düğme: [İndir · PDF][▾] (tek görselde [İndir · PNG][▾]). Ana parça sayfanın tek birincili (data-birincil → panel.js data-ck-birincil, tek amber); ▾ çizgili
   (amber değil). Menü kit açılırı: data-ck-acilir + -liste (Enter/Space/↓ ile açılınca odak ilk öğede, oklar öğeler arasında, Esc ve dışarı
   tıklama kapatır, Esc odağı ▾'ya döndürür). Öğe seçilince odak ▾'ya döner (öğe gizlenen panelde kalmaz), iş başlar; panel kit'çe kapanır. */
function tekMi(){return !!(ctx.tekMi&&ctx.tekMi())}
/* gk2ux5: Görsel'in menü satırı iki satırlı: ad + ne indiği ("7 dosya, Instagram için"). Slayt sayısı ve ekrandaki slayt değişince ogeYaz tazeler
   (indirYaz ve slaytGit). Video'nun menüsü tek satırlı kalır (R.ogeler yok) */
function ogeAd(o,tek){return !VID&&tek&&o.id==='tek'?'PNG':o.ad}
function ogeAlt(id,n,i,tek){
  if(tek)return id==='pdf'?T('tek sayfa','one page'):T('tek görsel','single image');
  if(id==='pdf')return T('tek dosya, LinkedIn belgesi için','one file, for a LinkedIn document');
  if(id==='hepsi')return T(n+' dosya, Instagram için',n+' files, for Instagram');
  return T((i+1)+'. slayt','slide '+(i+1));
}
function ogeYaz(){var o=ctx.R.ogeler,st=ctx.st;if(!o||!st)return;
  /* tek slayda inmiş karuselde "Tüm slaytlar" ile "Bu slayt" aynı dosya: toplu satır gizlenir (kit okları görünmeyeni atlar) */
  o.forEach(function(x){if(x.id==='hepsi')x.li.hidden=st.sahneler.length===1;var m=ogeAlt(x.id,st.sahneler.length,st.slayt||0,x.tek);if(x.alt.textContent!==m)x.alt.textContent=m})}
/* dalga2c: kısa pencerede menünün son satırı ekranın altında kalıyordu: altta yer yoksa ve üst daha genişse yukarı açılır. Kitin tıklama dinleyicisinden
   önce çalışır (panel henüz kapalı); satır sırası değişmez. Altta sabit duran sekme çubuğu ve çerez bandı, üstte yapışkan çubuklar düşülür */
function menuYon(g,p){
  if(!p.hidden)return;
  p.classList.remove('kr-indir-menu--ust');p.hidden=false;var h=p.offsetHeight+12;p.hidden=true;
  var k=g.getBoundingClientRect(),cs=getComputedStyle(d.documentElement),sk=d.querySelector('.st-sekme');
  function px(ad){return parseFloat(cs.getPropertyValue(ad))||0}
  var alt=window.innerHeight-px('--cerez-h')-(sk?sk.offsetHeight:0)-k.bottom,ust=k.top-(px('--st-ust')||48)-px('--brif-h');
  if(alt<h&&ust>alt)p.classList.add('kr-indir-menu--ust');
  /* iki yön de dar (telefon yan yatık): geniş yöne açılır, kit açınca sayfa menünün tamamı görünecek kadar kayar (çubuklar scroll-padding'de) */
  if(alt<h&&ust<h)setTimeout(function(){if(!p.hidden)p.scrollIntoView({block:'nearest'})},0);
}
function indirKur(){
  var R=ctx.R,id='kr-'+MOD+'-indir-menu',tek=tekMi(),sc=secenekler(tek),ana=sc[0];
  var g=el('div','ck-acilir kr-indir-g');R.indirG=g;
  var b=el('button','btn btn-ana kr-indir-ana');b.type='button';b.setAttribute('data-birincil','');
  /* kv2ux8: video kaydedilemiyorsa düğme ne indirdiğini kendi adında söyler; görünen metin erişilebilir addır, rozet yok */
  b.appendChild(ikon('indir'));b.appendChild(el('span','kr-indir-ad',VID&&!vidFormat()?T('Bu kareyi indir (PNG)','Download this frame (PNG)'):T('İndir','Download')));
  R.indirEk=el('span','kr-indir-ek');b.appendChild(R.indirEk);
  b.addEventListener('click',function(){if(!pasifMi(b))ctx.aktar(ana.fn)});
  R.indirB=b;R[ana.ref]=b;g.appendChild(b);indirYaz(ctx.st?ctx.st.sahneler.length:0);
  var ok=el('button','btn btn-cizgi kr-indir-ok');ok.type='button';ok.setAttribute('data-ck-acilir','');ok.setAttribute('data-ck-acilir-liste','');
  ok.setAttribute('aria-controls',id);ok.setAttribute('aria-expanded','false');ok.setAttribute('aria-label',T('Diğer indirme seçenekleri','More download options'));
  ok.appendChild(ikon('asagi'));R.indirOk=ok;g.appendChild(ok);
  var p=el('div','ck-acilir__panel ck-acilir__panel--sol kr-indir-menu');p.id=id;p.hidden=true;
  if(!VID)ok.addEventListener('click',function(){menuYon(g,p)});
  var ul=el('ul','ck-acilir__liste');
  /* gk2ux5: Görsel'de ana tıkın biçimi de menüde (üç yol yan yana, her birinin ne indirdiği yazılı); işin düğmesi (R[ref]) yine ana parça */
  R.ogeler=VID?null:[];R.anaOge=null;
  (VID?sc.slice(1):sc).forEach(function(o){
    var li=el('li'),x=el('button','ck-acilir__oge kr-indir-oge');x.type='button';x.setAttribute('data-indir',o.id);
    x.appendChild(ikon(o.ikon));
    if(VID)x.appendChild(el('span',null,o.ad));
    else{var y=el('span','kr-indir-y'),alt=el('span','kr-indir-alt');y.appendChild(el('span','kr-indir-oad',ogeAd(o,tek)));y.appendChild(alt);x.appendChild(y);R.ogeler.push({id:o.id,tek:tek,alt:alt,li:li})}
    x.addEventListener('click',function(){if(pasifMi(x))return;ok.focus();ctx.aktar(o.fn)});
    if(o===ana)R.anaOge=x;else R[o.ref]=x;li.appendChild(x);ul.appendChild(li);
  });
  ogeYaz();
  p.appendChild(ul);g.appendChild(p);
  /* kit yoksa menü açılamaz (ya da menüde seçenek yok: video kaydedemeyen tarayıcıda Video): ▾ gizlenir, ana tık yine çalışır; ana parça tek
     düğme gibi tüm köşeleri yuvarlak (kr-indir-g--tek) */
  if(sc.length<2||!window.ck||typeof window.ck.baslat!=='function'){ok.hidden=true;g.classList.add('kr-indir-g--tek')}
  return g;
}
/* ana parçanın rozetini ve erişilebilir adını tazeler ("PDF" · "İndir, tüm slaytlar: PDF, 7 sayfa"; görünen metin adın içinde, WCAG 2.5.3); ozetYaz çağırır.
   inceleme: ad aria-label'da tek metin (ayrı gizli span flex öğesi olduğundan tarayıcı "İndir , tüm…" diye fazladan boşluk koyuyordu) */
function indirYaz(n){var R=ctx.R,a=INDIR[0],b=R.indirB;if(!R.indirEk)return;
  /* kvux13: Video'da rozet kaydın biçimi (MP4 / WebM), ad "İndir, video: MP4"; kv2ux8: kayıt yoksa ad "Bu kareyi indir (PNG)" (indirKur), rozet gizli */
  if(VID){var f=vidFormat(),bc=f?(f.ext==='mp4'?'MP4':'WebM'):'';R.indirEk.textContent=bc;R.indirEk.hidden=!f;
    if(b){if(f)b.setAttribute('aria-label',T('İndir, video: ','Download, video: ')+bc);else b.removeAttribute('aria-label')}return}
  if(R.ogeler)ogeYaz();
  if(tekMi()){R.indirEk.textContent='PNG';if(b)b.setAttribute('aria-label',T('İndir, PNG','Download, PNG'));return}
  R.indirEk.textContent=a.kisa(n);if(b)b.setAttribute('aria-label',T('İndir','Download')+', '+a.ek(n))}
/* Görsel kaynakları: sahnelere Pexels fotoğrafı eklenince görünür; künye paylaşırken açıklamaya kopyalanır (iki sayfada da panelde, Gönderi açıklamasının
   önünde; kvux13'ten önce Video'da "Diğer indirmeler" kartındaydı) */
function kaynakKur(){
  var kn=el('div','kr-kaynak');kn.hidden=true;ctx.R.kaynak=kn;
  var kb=el('div','kr-kaynak-ust');kb.appendChild(el('p','st-etiket',T('Görsel kaynakları','Image credits')));
  var kc=dugme('btn-cizgi kr-kaynak-kopya',null,T('Kopyala','Copy'),T('Görsel kaynaklarını kopyala','Copy image credits'));
  kc.addEventListener('click',function(){var m=kaynakMetni();if(!m)return;S.kopyala(m,function(){bildir(T('Görsel kaynakları kopyalandı.','Image credits copied.'))},function(){S.durum(T('Kopyalanamadı; metni seçip kopyala.','Couldn’t copy; select the text and copy it.'))})});
  if(VID)kb.appendChild(kc);
  kn.appendChild(kb);
  ctx.R.kaynakMetin=el('p','kr-kaynak-metin');kn.appendChild(ctx.R.kaynakMetin);
  kn.appendChild(el('p','ipucu',T('Paylaşırken gönderi açıklamasına eklemen iyi olur.','It’s good practice to add this to your post caption.')));
  if(!VID)kaynakEylem(kn,kc);
  return kn;
}
/* gk2ux8: Görsel'de künye tek dokunuşla açıklamaya eklenir (yanında "Kopyala" metin düğmesi). Sonuç açıklaması ve Yayınla kartı ctx.ackYaz ile
   birlikte değişir. 2200'ü aşacaksa eklenmez, nedeni görünür; metinde zaten varsa düğme "Eklendi" der. Slaytların fotoğrafı değiştiyse eski künye
   satırının yerine yenisi yazılır. KA = blok, KT = açık "Geri al" bildirimi */
var KA=null,KT=null,ACK_EN=2200;
var KSATIR=EN?/^Photos? by .+ on Pexels$/m:/^Fotoğraf(?:lar)?: .+ \(Pexels\)$/m;
function ackAl(){return String((ctx.st&&ctx.st.aciklama)||'')}
function kaynakEkli(a,m){return !!m&&a.split('\n').some(function(x){return x.trim()===m})}
function kaynakYeni(a,m){if(KSATIR.test(a))return a.replace(KSATIR,function(){return m});var b=a.replace(/\s+$/,'');return b?b+'\n\n'+m:m}
function ktAcik(){var e=KT&&KT.api&&KT.api.el;return !!(e&&e.isConnected)}
function ktKapat(){var b=KT;KT=null;if(b&&b.api&&typeof b.api.kapat==='function')b.api.kapat()}
function kaynakEylem(kn,kc){
  var ey=el('div','kr-kaynak-eylem'),b=dugme('btn-cizgi kr-kaynak-ekle','ekle',T('Açıklamaya ekle','Add to caption'));
  b.addEventListener('click',kaynakEkle);
  kc.classList.remove('btn-cizgi');kc.classList.add('btn-metin');
  ey.appendChild(b);ey.appendChild(kc);kn.appendChild(ey);
  var u=el('p','not not-uyari kr-kaynak-sigmaz');u.id='kr-'+MOD+'-kaynak-sigmaz';u.hidden=true;kn.appendChild(u);
  KA={b:b,u:u};
}
function sigmazYaz(fazla){
  var u=KA.u,m=fazla>0?T('Eklenmedi: açıklama 2200 karakter sınırını '+fazla+' karakter aşardı. Açıklamayı kısaltıp yeniden ekle.','Not added: the caption would be '+fazla+(fazla===1?' character':' characters')+' over the 2,200 limit. Shorten it, then add again.'):'';
  if(u.textContent!==m)u.textContent=m;u.hidden=!m;dby(KA.b,u.id,!!m);return m;
}
/* künye ya da açıklama değişince düğme ve uyarı yenilenir (KU kaynakYaz ve açıklama alanı) */
function kaynakDurum(){
  if(!KA||!ctx.st)return;
  var m=kaynakMetni(),a=ackAl(),ekli=kaynakEkli(a,m),sp=KA.b.querySelector('span'),y=ekli?T('Eklendi','Added'):T('Açıklamaya ekle','Add to caption');
  if(sp&&sp.textContent!==y)sp.textContent=y;
  pasif(KA.b,ekli);KA.b.classList.toggle('kr-kaynak-var',ekli);
  if(!KA.u.hidden)sigmazYaz(m&&!ekli?kaynakYeni(a,m).length-ACK_EN:0);
  if(KT&&(KT.st!==ctx.st||!kaynakEkli(a,KT.m)))ktKapat();
}
function kaynakEkle(){
  var m=kaynakMetni(),a=ackAl();if(!m||pasifMi(KA.b)||kaynakEkli(a,m))return;
  var y=kaynakYeni(a,m),f=y.length-ACK_EN;
  if(f>0){S.durum(sigmazYaz(f));return}
  sigmazYaz(0);ktKapat();ctx.ackYaz(y);kaynakDurum();
  var ck=window.ck,s=T('Görsel kaynakları açıklamaya eklendi.','Image credits added to the caption.');
  if(!(ck&&typeof ck.toast==='function')){S.durum(s);return}
  S.toast('');
  var g={st:ctx.st,once:a,sonra:y,m:m,eski:(a.match(KSATIR)||[''])[0],api:null};KT=g;
  g.api=ck.toast({metin:s,tur:'basari',eylem:T('Geri al','Undo'),odakGeri:KA.b,eylemFn:function(){kaynakGeri(g)}});
}
/* Geri al: o arada yazılan metne dokunulmaz, yalnız eklenen künye satırı çıkar (eski künyenin yerine yazıldıysa eskisi döner) */
function kaynakGeri(g){
  if(KT===g)KT=null;
  if(ctx.st!==g.st)return;
  var a=ackAl();if(!kaynakEkli(a,g.m))return;
  ctx.ackYaz(a===g.sonra?g.once:g.eski?a.split('\n').map(function(x){return x.trim()===g.m?g.eski:x}).join('\n'):a.split('\n').filter(function(x){return x.trim()!==g.m}).join('\n').replace(/\s+$/,''));
  kaynakDurum();S.durum(T('Görsel kaynakları açıklamadan çıkarıldı.','Image credits removed from the caption.'));
}
function aktarKur(){
  silBitir();kayitSifirla();
  /* gkux9 + kvux13: iki sayfada da kart başlığı ve düğmeler yok (düğmeler eylem satırında, indirKur); durum bloğu satırın hemen altına konur
     (studyo-kurgu.js sahneKur). Sıra: bilgi (İndir'in açıklaması), [Video] kayıt ilerlemesi, not, uyarı kutusu, hata kutusu, [Video] WebM uyarısı */
  var R=ctx.R,f=VID?vidFormat():null,k=el('div','kr-aktar-durum');
  R.aktarBilgi=el('p','ipucu kr-aktar-bilgi');R.aktarBilgi.id='kr-'+MOD+'-aktar-bilgi';k.appendChild(R.aktarBilgi);
  /* kvux13: tarayıcı video kaydedemiyorsa "kayıt süresi" bilgisi yok; İndir (kare PNG) nedenini açıklama olarak okur.
     kv2ux8: neden kit uyarı kutusunda ve İndir'in hemen altında (eylem satırının içinde; 390 px'te Yayınla ve Oran'ın altına düşüp ilk ekrandan çıkmaz).
     st-neden: eylem satırında tam genişlik (studyo-kurgu.css). Rol yok: sayfa kurulurken hazırdır, İndir'in açıklaması olarak okunur */
  if(VID&&!f){R.aktarBilgi.hidden=true;var u=uyariKutu('st-neden kr-kayit-yok',T('Bu tarayıcı video kaydedemiyor.','This browser can’t record video.'),
      T('Ekrandaki kareyi PNG olarak indirebilirsin. Video için Chrome ya da Safari’nin güncel sürümünü kullan.','You can download the frame on screen as PNG. For video, use an up-to-date Chrome or Safari.')).k,ig=R.indirG,ey=ig&&ig.parentNode;
    u.id='kr-'+MOD+'-kayit-yok';if(ey)ey.insertBefore(u,ig.nextSibling);else k.appendChild(u);if(R.indirB)dby(R.indirB,u.id,true)}
  else if(R.indirB)dby(R.indirB,R.aktarBilgi.id,true);

  if(VID){
    var ky=el('div','kr-kayit');ky.hidden=true;R.kayit=ky;
    var ku=el('div','kr-kayit-ust');R.yuzde=el('span','kr-yuzde','');
    /* dalga1c: ad ve kalan süre kırılmaz; dar kartta kalan süre bütün olarak ikinci satıra geçer, İptal sağda kalır */
    var kz=el('div','kr-kayit-yazi');kz.appendChild(el('span','kr-kayit-ad',T('Video kaydediliyor','Recording video')));kz.appendChild(R.yuzde);ku.appendChild(kz);
    var ip=dugme('btn-hafif btn-kucuk','kapat',T('İptal','Cancel'));ip.addEventListener('click',function(){if(ctx.st.iptal)ctx.st.iptal.abort()});ku.appendChild(ip);R.kayitIptal=ip;
    ky.appendChild(ku);
    var bar=el('div','st-ilerleme kr-cubuk');bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow','0');
    bar.setAttribute('aria-label',T('Video kaydı','Video recording'));R.cubuk=bar;R.cubukIc=el('span');bar.appendChild(R.cubukIc);ky.appendChild(bar);
    ky.appendChild(el('p','ipucu',T('Kayıt gerçek zamanlı; sekmeyi açık tut.','Recording runs in real time; keep this tab open.')));
    k.appendChild(ky);
  }
  R.aktarNot=el('p','not kr-aktar-not');k.appendChild(R.aktarNot);
  /* gkux7: hata kutusu (kit ck-uyari--hata; başlık + kısa neden + kod + tek eylem). Rol yok: duyuru aktarHata'dan S.durum ile bir kez */
  var hk=el('div','ck-uyari ck-uyari--hata kr-aktar-hata');hk.hidden=true;hk.appendChild(ikon('uyari','ck-ikon'));var hg=el('div','ck-uyari__govde');
  var hb=el('p','ck-uyari__baslik'),hm=el('p','ck-uyari__metin'),hkod=el('p','ck-durum__kod'),he=el('div','ck-uyari__eylem');
  var hy=dugme('btn-cizgi btn-kucuk kr-aktar-yeniden','tekrar',T('Yeniden dene','Try again'));
  hy.addEventListener('click',function(){var f=AH.fn,b=AH.odak;if(!f||ctx.st.mesgul)return;if(b&&b.isConnected)b.focus();aktarHata('');f()});
  he.appendChild(hy);
  /* kv2ux8: Video'da kayıt hatasının ikinci yolu; metin "bu kareyi PNG olarak indir" der, düğme de onu yapar (ekrandaki tek kare) */
  var h2=null;
  if(VID){h2=dugme('btn-cizgi btn-kucuk kr-aktar-kare','indir',T('Bu kareyi indir (PNG)','Download this frame (PNG)'));h2.hidden=true;
    h2.addEventListener('click',function(){var b=AH.odak;if(ctx.st.mesgul)return;if(b&&b.isConnected)b.focus();aktarHata('');ctx.aktar('pngAktar')});he.appendChild(h2)}
  /* gk2ux5: Görsel'de hatadan başka biçime tek tık (PDF olmadıysa PNG, toplu PNG olmadıysa yalnız bu slayt); adı ve işi aktarHata'nın o parametresi verir */
  var h3=null;
  if(!VID){h3=dugme('btn-cizgi btn-kucuk kr-aktar-baska',null);var h3s=el('span');h3.appendChild(h3s);h3.hidden=true;
    h3.addEventListener('click',function(){var f=AH.fn2,b=AH.odak;if(!f||ctx.st.mesgul)return;if(b&&b.isConnected)b.focus();aktarHata('');f()});he.appendChild(h3)}
  hg.appendChild(hb);hg.appendChild(hm);hg.appendChild(hkod);hg.appendChild(he);hk.appendChild(hg);k.appendChild(hk);
  AH={k:hk,b:hb,m:hm,kod:hkod,y:hy,kare:h2,baska:h3,baskaS:h3s,fn:null,fn2:null,odak:null};
  /* kvux4: uyarı kutusu (yalnız Video; kit ck-uyari--uyari, rol yok: duyuru aktarUyari'dan S.durum ile bir kez) + eylem "Yeniden indir".
     kvux13: eylemin adı ve ikinci (metin) eylem aktarUyari'nin o parametresiyle seçilir (LinkedIn köprüsü) */
  AU=null;
  if(VID){
    var uk=uyariKutu('kr-aktar-uyari','','');uk.k.hidden=true;
    var ue=el('div','ck-uyari__eylem'),uy=dugme('btn-cizgi btn-kucuk kr-aktar-uyari-d',null),ui=ikon('indir',''),ys=el('span',null,T('Yeniden indir','Download again'));uy.appendChild(ui);uy.appendChild(ys);
    uy.addEventListener('click',function(){var f=AU&&AU.fn,b=AU&&AU.odak;if(!f||ctx.st.mesgul)return;if(b&&b.isConnected)b.focus();aktarUyari('');f()});
    var u2=dugme('btn-metin btn-kucuk kr-aktar-uyari-d2',null),y2=el('span');u2.appendChild(y2);u2.hidden=true;
    u2.addEventListener('click',function(){var f=AU&&AU.fn2,b=AU&&AU.odak;if(!f||ctx.st.mesgul)return;if(b&&b.isConnected)b.focus();aktarUyari('');f()});
    ue.appendChild(uy);ue.appendChild(u2);uk.g.appendChild(ue);k.insertBefore(uk.k,hk);
    AU={k:uk.k,b:uk.b,m:uk.m,e:ue,ys:ys,u2:u2,y2:y2,fn:null,fn2:null,odak:null,u:uy,ik:ui,ikAd:'indir'};
  }
  /* kvux4 (AK-D6a): biçim WebM ise kalıcı uyarı; İndir'in açıklaması da olur. Söz tek kaynakta (WEBM_B/WEBM_M): YY Video kipinde aynı sözü kullanır;
     bu kutu varken kanal listesinde yalnız kısa neden (WEBM_IG) gösterir (R.webmU). kvux13: eylem satırından durum bloğunun sonuna taşındı */
  R.webmU=null;
  if(f&&f.ext==='webm'){var wu=uyariKutu('kr-webm-uyari',WEBM_B,WEBM_M);
    wu.k.id='kr-'+MOD+'-webm';k.appendChild(wu.k);if(R.videoB)dby(R.videoB,wu.k.id,true);R.webmU=wu.k}
  return k;
}
/* kvux4: WebM uyarısının tek sözü (İndir altındaki kutu + YY Video kipi WEBM) */
var WEBM_B=T('Video WebM olarak iner.','The video downloads as WebM.'),
  WEBM_M=T('Tarayıcın MP4 üretemiyor. Instagram bu biçimi kabul etmez, TikTok reddedebilir; Chrome ya da Safari’nin güncel sürümüyle indir.','Your browser can’t produce MP4. Instagram doesn’t accept this format and TikTok may reject it; download with an up-to-date Chrome or Safari.');
/* YY kanal listesinde kapalı Instagram çiplerinin kısa nedeni (uzun uyarı İndir'in altında görünürken) */
var WEBM_IG=T('Instagram kapalı: tarayıcın MP4 üretemiyor, video WebM iner.','Instagram is off: your browser can’t produce MP4, so the video downloads as WebM.');
/* kvux4: kit uyarı kutusu iskeleti (ikon + gövde: başlık + metin); eylemi çağıran ekler */
function uyariKutu(cls,baslik,metin){
  var k=el('div','ck-uyari ck-uyari--uyari '+cls);k.appendChild(ikon('uyari','ck-ikon'));var g=el('div','ck-uyari__govde');
  var b=el('p','ck-uyari__baslik',baslik),m=el('p','ck-uyari__metin',metin);g.appendChild(b);g.appendChild(m);k.appendChild(g);
  return {k:k,g:g,b:b,m:m};
}
/* kvux4: aktarUyari(baslik, aciklama, yenidenFn, odakDugme) kutuyu gösterir, görünür alana getirir ve bir kez duyurur; aktarUyari('') gizler.
   kvux13: o = {etiket, ikinci:{ad, fn}} isteğe bağlı: birinci eylemin adı (varsayılan "Yeniden indir") ve ikinci metin eylemi.
   kvux13 inceleme #4: ad verilince ("Yeniden kaydet") ikon indirme değil 'tekrar' (hata kutusundaki "Yeniden dene" ile aynı) */
var AU=null;
function aktarUyari(baslik,aciklama,fn,odak,o){
  if(!AU)return;var ic=AU.k.contains(d.activeElement);
  if(!baslik){AU.k.hidden=true;AU.fn=null;AU.fn2=null;AU.odak=null;if(ic&&odak&&odak.focus)odak.focus();return}
  var ik=o&&o.ikinci;AU.ys.textContent=o&&o.etiket?o.etiket:T('Yeniden indir','Download again');
  var ia=o&&o.etiket?'tekrar':'indir';if(AU.ikAd!==ia&&AU.ik){var ni=ikon(ia,'');AU.u.insertBefore(ni,AU.ik);AU.ik.remove();AU.ik=ni;AU.ikAd=ia}
  AU.fn2=ik&&typeof ik.fn==='function'?ik.fn:null;AU.y2.textContent=AU.fn2?ik.ad:'';AU.u2.hidden=!AU.fn2;
  AU.b.textContent=baslik;AU.m.textContent=aciklama||'';AU.m.hidden=!aciklama;AU.fn=typeof fn==='function'?fn:null;AU.odak=odak||null;AU.e.hidden=!AU.fn;AU.k.hidden=false;
  if(AU.k.scrollIntoView)try{AU.k.scrollIntoView({block:'nearest',behavior:AZ?'auto':'smooth'})}catch(e){}
  S.durum(baslik+(aciklama?' '+aciklama:''));
}
/* kvux4: başarı notu sonraki adımı gösterir: "Paylaşmaya hazır · Yayınla / Paylaş" (bağlantı Yayınla kartına götürür; yayinaGit yoksa
   sayfa içi bağlantı #kr-yayin). WebM'de (webm=true) üstteki kutuyla çelişmesin diye "Instagram dışında paylaşmaya hazır".
   Not canlı bölge değil: başarı yalnız bildirimde duyurulur */
function aktarHazir(webm){
  var n=ctx.R.aktarNot;if(!n)return;aktarNot('');n.className='not kr-aktar-not not-ok';
  n.appendChild(d.createTextNode(webm?T('Instagram dışında paylaşmaya hazır · ','Ready to share outside Instagram · '):T('Paylaşmaya hazır · ','Ready to share · ')));
  var a=el('a','kr-aktar-yayin',T('Yayınla / Paylaş','Publish / Share'));a.href='#kr-yayin';
  a.addEventListener('click',function(e){if(typeof ctx.yayinaGit!=='function')return;e.preventDefault();ctx.yayinaGit()});
  n.appendChild(a);
}
/* kvux4 (DG-B3a): kayıt sırasında sekme gizlendi mi? Başta çağrılır, bitir() dinleyiciyi kaldırır ve bir kez bile gizlendiyse true döner.
   Gerçek zamanlı kayıt gizli sekmede kare atlayabilir (tarayıcı zamanlayıcıları kısar) */
function gizliIzle(){
  var o={gizli:!!d.hidden},f=function(){if(d.hidden)o.gizli=true};
  if(d.addEventListener)d.addEventListener('visibilitychange',f);
  return {bitir:function(){if(d.removeEventListener)d.removeEventListener('visibilitychange',f);if(d.hidden)o.gizli=true;return o.gizli}};
}
function aktarNot(m,tur){ctx.R.aktarNot.textContent=m||'';ctx.R.aktarNot.className='not kr-aktar-not'+(m&&tur?' not-'+tur:'')}
/* gkux7: aktarHata(baslik, aciklama, kod, yenidenFn, odakDugme, baska) kutuyu gösterir ve bir kez duyurur; aktarHata('') gizler.
   gk2ux5: baska = {ad, fn}: "Yeniden dene"nin yanındaki ikinci yol (yalnız Görsel) */
var AH=null;
/* kv2ux8: videonun kaydedilemediği kodlar (kurgu-degis.js videoAktar); yalnız bunlarda "Bu kareyi indir (PNG)" görünür (PNG hatasında aynı işi önermez) */
var KAYIT_KOD={video_unsupported:1,empty_video:1,kodek:1,tuval:1,kayit_hata:1};
/* gkux9: işin düğmesi ▾ menüsündeki bir öğeyse (gizlenen panelde) odak ▾'ya gider */
function odakYeri(b){var ok=ctx.R.indirOk;return b&&typeof b.closest==='function'&&b.closest('.ck-acilir__panel')&&ok&&ok.isConnected&&!ok.hidden?ok:b}
function aktarHata(baslik,aciklama,kod,fn,odak,baska){
  if(!AH)return;var ic=AH.k.contains(d.activeElement);odak=odakYeri(odak);
  if(!baslik){AH.k.hidden=true;AH.fn=null;AH.fn2=null;AH.odak=null;if(ic&&odak&&odak.focus)odak.focus();return}
  AH.b.textContent=baslik;AH.m.textContent=aciklama||'';AH.m.hidden=!aciklama;
  AH.kod.textContent=kod?T('Kod: ','Code: ')+kod:'';AH.kod.hidden=!kod;AH.fn=typeof fn==='function'?fn:null;AH.odak=odak||null;
  var kr=!!(AH.kare&&KAYIT_KOD[kod]===1);AH.y.hidden=!AH.fn;if(AH.kare)AH.kare.hidden=!kr;
  AH.fn2=AH.baska&&baska&&typeof baska.fn==='function'?baska.fn:null;if(AH.baska){AH.baska.hidden=!AH.fn2;AH.baskaS.textContent=AH.fn2?baska.ad:''}
  AH.k.querySelector('.ck-uyari__eylem').hidden=!AH.fn&&!kr&&!AH.fn2;AH.k.hidden=false;
  /* inceleme: düğme oynatıcıda, kutu kartın altında; görünür alanda değilse kutu yakına kaydırılır (odak düğmede kalır) */
  if(AH.k.scrollIntoView)try{AH.k.scrollIntoView({block:'nearest',behavior:AZ?'auto':'smooth'})}catch(e){}
  S.durum(baslik+(aciklama?' '+aciklama:''));
}
/* inceleme: kit "Geri al" bildirimi açıkken kabuk bildirimi (#toast) onun altında kalır; o sürede başarı kit bölgesine gider (alt alta dizilir) */
var SONB=null;
function bildir(m){var ck=window.ck;if((SB||ktAcik())&&ck&&typeof ck.toast==='function')SONB=ck.toast({metin:m,tur:'basari'});else S.toast(m)}
/* gk2ux5: Görsel'de yeni indirme başlarken önceki "indirmesi başladı" bildirimi kapanır (hata kutusunun yanında eski başarı kalmasın). "Geri al"
   bildirimine dokunulmaz */
function bildirKapat(){if(VID)return;S.toast('');if(SONB&&typeof SONB.kapat==='function')SONB.kapat();SONB=null}
/* kvux4: mesgul(x, kisa): kisa=true ise iş kayıt bloğunu (İptal) açmıyor (Video'da "Bu kareyi PNG indir"); söz İptal'den söz etmez.
   Görsel'de söz hep ctx.MESGUL_NEDEN. Yeni iş başlarken eski uyarı kutusu (Yeniden indir) kapanır: başka işin sonucuyla yan yana kalmaz.
   kvux6 inceleme #4: video kaydı sürerken (kilit) kartın meşgul sözü gizli, İndir düğmeleri eylem satırındaki tek kayıt nedenine bağlı */
var MESGUL_KISA=T('Dışa aktarma sürüyor; bitince açılır.','Export in progress; available again when it finishes.');
function aktarDugmeler(){return [ctx.R.videoB,ctx.R.pngB,ctx.R.hepsiB,ctx.R.pdfB,ctx.R.indirB,ctx.R.anaOge,ctx.R.indirOk].filter(function(b,i,a){return b&&a.indexOf(b)===i})}
function mesgulSoz(x,metin,kl){var mn='kr-'+MOD+'-mesgul',kid='kr-'+MOD+'-kayit-neden';nedenP(mn,ctx.R.aktarNot,metin,x&&!kl);
  aktarDugmeler().forEach(function(b){dby(b,mn,x&&!kl);dby(b,kid,kl)})}
/* dalga2c: indirme modülü (kurgu-degis.js) ilk tıkta yüklenirken de İndir pasif ve nedeni yazılı; iş başlarken kilit mesgul()'e geçer.
   Yalnız burada pasifleşen düğme geri açılır; araya giren iş (st.mesgul) ya da seslendirme kilidi sürüyorsa onun kilidi kalır */
var HZR=null;
function hazirlik(x){
  if(x){
    if(HZR||ctx.st&&ctx.st.mesgul)return;
    HZR=aktarDugmeler().filter(function(b){return !pasifMi(b)});HZR.forEach(function(b){pasif(b,true)});
    if(ctx.R.indirB)ctx.R.indirB.setAttribute('aria-busy','true');
    mesgulSoz(true,T('İndirme hazırlanıyor.','Preparing the download.'),false);return;
  }
  var l=HZR;HZR=null;if(!l||ctx.st&&ctx.st.mesgul)return;
  l.forEach(function(b){pasif(b,false)});if(ctx.R.indirB)ctx.R.indirB.removeAttribute('aria-busy');mesgulSoz(false,'',false);
  var KS=ctx.KS;if(KS&&KS.SES&&KS.SES.iptal&&typeof KS.sesIndirYaz==='function')KS.sesIndirYaz(true);
}
function mesgul(x,kisa){ctx.st.mesgul=x;var kl=!!(x&&VID&&!kisa);
  kayitKilit(kl);mesgulSoz(x,x&&kisa&&VID?MESGUL_KISA:ctx.MESGUL_NEDEN,kl);
  if(kl)Promise.resolve().then(kayitGor);
  if(x&&AU&&!AU.k.hidden)aktarUyari('',null,null,ctx.R.videoB);
  aktarDugmeler().forEach(function(b){pasif(b,x)});
  /* gkux9: birincil İndir meşgulken aria-busy: panel.js birincili başka düğmeye taşımaz, dolgu durur, tıklamayı kit yutar */
  [ctx.R.videoB,ctx.R.indirB].forEach(function(b){if(b){if(x)b.setAttribute('aria-busy','true');else b.removeAttribute('aria-busy')}});
  if(ctx.R.videoB&&!ctx.M.videoFormat()){pasif(ctx.R.videoB,true);ctx.R.videoB.removeAttribute('aria-busy')}
  /* kvux11 inceleme #6: kısa iş (ör. kare PNG) seslendirme sürerken biterse İndir'in ses kilidi ve neden satırı geri kurulur */
  var KS=ctx.KS;if(!x&&KS&&KS.SES&&KS.SES.iptal&&typeof KS.sesIndirYaz==='function')KS.sesIndirYaz(true);
  if(ctx.R.kr)ctx.R.kr.classList.toggle('kr-mesgul',x);oynatYaz()}
/* kvux6 (DG-B1): kayıt kilidi. Kilitlenen kartlar KL'de tutulur; açılışta yalnız onlar geri açılır (önceden inert olan kart dokunulmadan
   kalır). Odak geri dönüşü kurulmaz: kayıt eylem satırından başlar, bitişte odağı kayıt işi verir (kurgu-degis.js bitir → İndir). Oran bir
   <select>: pasifken açılmaz ve değişmez (studyo-kurgu.js eylemKur, pasifMi); pasif görünümü studyo-kurgu.css'te. Kurgu yeniden kurulursa
   (aktarKur) kilit ve kabuk işareti sıfırlanır: eski kaydın bitişi yeni kurguya dokunmaz (kurgu-degis.js bitir) */
var KAYIT_NEDEN=T('Video kaydediliyor; bitince ya da İptal edince düzenleyebilirsin.','Your video is recording; you can edit again when it finishes or you press Cancel.'),KL=null;
function kayitIsaret(x){if(typeof S.mesgulAyar==='function')S.mesgulAyar('kayit',x)}
function kayitKilit(x){
  if(!!KL===x)return;
  var R=ctx.R,id='kr-'+MOD+'-kayit-neden',pn=R.panel,i;
  if(x){
    KL=[];
    if(pn)for(i=0;i<pn.children.length;i++){var c=pn.children[i];if(c.hasAttribute('inert')||c.classList.contains('kr-yayin'))continue;
      c.setAttribute('inert','');c.setAttribute('aria-busy','true');KL.push(c)}
  }else{KL.forEach(function(c){c.removeAttribute('inert');c.removeAttribute('aria-busy')});KL=null}
  /* neden eylem satırının içinde, Oran'dan hemen sonra (satırın kendi satırına inen öğesi; WebM kutusu varsa ondan önce). Satır ızgara
     hücresinde olduğundan dışına konan öğe Video'nun iki sütunlu düzeninde sütunun en altına düşüyordu */
  var ok=R.oranSel&&R.oranSel.parentNode;nedenP(id,ok&&ok.parentNode===R.eylem?ok:R.eylem,KAYIT_NEDEN,x);
  [R.degisB,R.oranSel].forEach(function(b){if(b){pasif(b,x);dby(b,id,x)}});
  kayitIsaret(x);
}
/* kvux13 inceleme #1: kayıt bloğu (ilerleme, %, İptal) açılınca görünür alana gelir: telefonda İndir'in altında ilk ekranın dışında kalıyordu.
   Blok mesgul(true)'dan hemen sonra aynı adımda açılır (kurgu-degis.js videoAktar, studyo-kurgu.js liEkle); kaydırma o adım bitince. Odak İndir'de
   kalır; alt çubuk payı studyo-video.css'te (scroll-margin-bottom) */
function kayitGor(){var k=ctx.R.kayit;if(!KL||!k||k.hidden||!k.scrollIntoView)return;try{k.scrollIntoView({block:'nearest',behavior:AZ?'auto':'smooth'})}catch(e){}}
function kayitSifirla(){if(KL){KL=null;kayitIsaret(false)}}
/* kvux6 inceleme #1/#2: kayıt bitti ama iş sürüyor (Yayınla yüklemesi; kuyruğa ya da LinkedIn'e kayıt ve yönlendirme): kilit ve kabuk
   işareti hemen kalkar. Yönlendirmede tarayıcının "Siteden ayrılsın mı?" penceresi çıkmaz, ortada İptal yokken "İptal edince" denmez:
   kart sözü kısa söze döner (iş bitince açılır). Kilit yoksa (kısa iş, Görsel) bir şey yapmaz */
function kayitBitti(){if(!KL)return;kayitKilit(false);if(ctx.st.mesgul)mesgulSoz(true,MESGUL_KISA,false)}
/* kv2ux8: kayıt gerçek zamanlı olduğundan kalan süre videonun süresinden bilinir: "%16 · yaklaşık 13 sn kaldı". Yalnız görünür (duyurulmaz;
   çubuğun aria-valuenow'u yeter); İndir'in adı değişmez. Süre bilinmiyorsa ya da bitmek üzereyse yalnız yüzde */
function kalanSoz(p){var t=Number(ctx.st&&ctx.st.toplam),k=t>0?Math.ceil(t*(1-p)-.05):0;return k>0?T(' · yaklaşık '+k+' sn kaldı',' · about '+k+' s left'):''}
function ilerleYaz(p){p=Math.max(0,Math.min(1,p||0));var y=Math.round(p*100);ctx.R.yuzde.textContent=(EN?y+'%':'%'+y)+kalanSoz(p);ctx.R.cubuk.setAttribute('aria-valuenow',String(y));ctx.R.cubukIc.style.setProperty('--ilerleme',y+'%')}
/* Faz 10: metin ckHata.metin'den geçer (hata bir HTTP kodu taşıyorsa "(Kod: N)" eklenir); ckHata yoksa yerel metin */
function hataMetni(sorun){var t=hataMetniYerel(sorun),H=window.ckHata;return H&&H.metin?H.metin(sorun,t):t}
function hataMetniYerel(sorun){
  var k=sorun&&sorun.message;
  if(k==='video_unsupported')return T('Bu tarayıcı video kaydını desteklemiyor; ekrandaki kareyi PNG olarak indirebilirsin.','This browser can’t record video; you can still download the frame on screen as PNG.');
  if(k==='empty_video')return T('Kayıt boş çıktı. Sekmeyi açık tutup yeniden dene.','The recording came out empty. Keep the tab open and try again.');
  /* kvux4: kurgu-degis.js videoAktar'ın kodları (motorun reddi: NotSupportedError → kodek, SecurityError → tuval, öteki → kayit_hata) */
  if(k==='kodek')return T('Tarayıcın bu video biçimini kaydedemedi. Chrome ya da Safari’nin güncel sürümüyle yeniden dene.','Your browser couldn’t record this video format. Try again with an up-to-date Chrome or Safari.');
  if(k==='tuval')return T('Bir sahnedeki görsel ya da klip güvenlik nedeniyle kayda alınamadı. Son eklediğin medyayı “Medyayı değiştir”den değiştirip yeniden dene.','An image or clip in one of the scenes couldn’t be recorded for security reasons. Swap the media you added most recently with “Swap media” and try again.');
  if(k==='kayit_hata')return T('Tarayıcı kaydı yarıda kesti. Yeniden dene; olmazsa bu kareyi PNG olarak indir.','Your browser stopped the recording partway. Try again, or download this frame as PNG.');
  /* kv2ux8: Video'da menü yalnız ekrandaki kareyi indirir; Görsel'de tüm slaytlar iner, söz orada çoğul kalır */
  if(VID)return T('Dışa aktarılamadı. Yeniden dene; olmazsa bu kareyi PNG olarak indir.','Export failed. Try again, or download this frame as PNG.');
  return T('Dışa aktarılamadı. Yeniden dene; olmazsa kareleri PNG olarak indir.','Export failed. Try again, or download the frames as PNG.');
}
/* Marka */
function markaKur(){
  var ic=el('div');
  var sat=el('div','kr-iki');
  sat.appendChild(metinAlani('ad',T('Marka adı','Brand name'),ctx.st.t.ad,60,T('Örn. Ayşe Seramik','e.g. Ayse Ceramics'),function(v){ctx.st.t.ad=v}));
  sat.appendChild(metinAlani('kulp',T('Hesap adı','Handle'),ctx.st.t.kulp,40,'@markan',function(v){ctx.st.t.kulp=v}));
  ic.appendChild(sat);
  /* 10.12 sadeleştirme: iki yükleme yan yana, üç ipucu satırı yerine tek ortak ipucu (iki dosya girişi de onu okur) */
  var iid='kr-'+MOD+'-yukle-ipucu',yk=el('div','kr-iki kr-yukle-iki');
  yk.appendChild(yukleAlani('logo',T('Logo','Logo'),T('Logo yükle','Upload logo'),iid));
  yk.appendChild(yukleAlani('arka',T('Arka plan fotoğrafı','Background photo'),T('Fotoğraf yükle','Upload photo'),iid));
  ic.appendChild(yk);
  var ip=el('p','ipucu',T('Logo köşede küçük görünür; fotoğrafın üstüne okunurluk için koyu katman eklenir. PNG, JPG ya da WebP, en fazla 5 MB; dosyalar yalnız bu tarayıcıda kalır.','The logo shows small in the corner; a dark layer keeps text readable on the photo. PNG, JPG or WebP, up to 5 MB; files stay in this browser.'));ip.id=iid;ic.appendChild(ip);
  /* K4: logo boşsa marka kitinden (kutDurum true; null → smc:kutuphane bir kez; false → eski akış, ağ isteği yok) */
  KN=el('p','ipucu kr-kit-not');KN.hidden=true;KN.appendChild(d.createTextNode(T('Marka kitinden dolduruldu — ','Filled from your brand kit — ')));
  var ka=el('a',null,T('değiştir','change'));ka.href=EN?'/en/library#marka-kit':'/kutuphane#marka-kit';KN.appendChild(ka);ic.appendChild(KN);
  if(ctx.marka.logoKit)KN.hidden=false;kitDoldur();
  return ic;
}
var KN=null,KD=false,KIT_V='f11';
function kitDoldur(){
  if(KD)return;var kd=ctx.kutDurum?ctx.kutDurum():false;if(kd===false)return;
  if(kd!==true){d.addEventListener('smc:kutuphane',function f(){d.removeEventListener('smc:kutuphane',f);if(ctx.kutDurum()===true)kitDoldur()});return}
  KD=true;var m=ctx.marka;if(m.logo||m.logoVarlik)return;
  var Y=window.ckModulAl||function(a,v){return import('/assets/'+a+'?v='+v)};
  Promise.resolve().then(function(){return Y('varlik-kit.js',KIT_V)}).then(function(){var K=window.smcKit;return K&&typeof K.yukle==='function'?K.yukle():null})
    .then(function(r){var id=r&&r.durum==='acik'&&r.kit?r.kit.logo_id:0;if(id)markaVarlik('logo',id,T('Marka kiti','Brand kit'),{geri:true,kit:true})},function(){});
}
function metinAlani(ad,etiket,deger,max,ph,yaz){
  var k=el('div','kr-girdi-k'),id='kr-'+MOD+'-'+ad;
  var l=el('label','st-etiket',etiket);l.htmlFor=id;k.appendChild(l);
  var i=el('input','st-girdi');i.type='text';i.id=id;i.maxLength=max;i.value=deger||'';i.placeholder=ph;i.autocomplete='off';i.spellcheck=false;
  var tz=0;i.addEventListener('input',function(){yaz(i.value.slice(0,max));clearTimeout(tz);tz=setTimeout(function(){guncelle({tercih:true})},120)});
  k.appendChild(i);return k;
}
/* K3: marka görseli kütüphaneden gelebilir (ctx.marka[tur+'Varlik']); blob'u varlik.js önbelleğinindir, revoke edilmez, bırakılır */
var MY={},MBEK={};
function markaBirak(tur){
  var m=ctx.marka,id=m[tur+'Varlik'];m[tur+'Kit']=false;if(tur==='logo'&&KN)KN.hidden=true;
  if(id){m[tur+'Varlik']=0;if(ctx.varlikBirak)ctx.varlikBirak(id)}else if(m[tur+'Url'])URL.revokeObjectURL(m[tur+'Url']);
}
function markaYokMetni(){return ctx.kutYokMetni?ctx.kutYokMetni():T('Görsel kütüphaneden silindi','Image was removed from your library')}
/* id kütüphanede: blob → Image; o.geri: kayıttan geri yükleme (kullanıcı seçimi değil, mevcut dosyanın üstüne yazmaz).
   K4 o.kit: marka kitinden ön doldurma — yalnız boşken; sayaç artırmaz (o sırada başlayan seçim/geri yükleme kazanır), hata sessiz;
   kitten gelen logonun üstüne kayıttan geri yükleme yazabilir (m[tur+'Kit']) */
function markaVarlik(tur,id,ad,o){
  o=o||{};if(!id||!ctx.varlikSrc)return;
  var m=ctx.marka,bas=tur==='logo'?T('Logo','Logo'):T('Arka plan fotoğrafı','Background photo');
  function ezme(){return o.geri&&(m[tur]||m[tur+'Varlik'])&&(o.kit||!m[tur+'Kit'])}
  if(ezme())return;
  var zaman=o.kit?(MBEK[tur+'Z']=MBEK[tur+'Z']|0):(MBEK[tur+'Z']=(MBEK[tur+'Z']|0)+1);
  ctx.varlikSrc(id).then(function(r){
    return new Promise(function(coz,red){var im=new Image();im.onload=function(){if(im.naturalWidth>0)coz({im:im,url:r.url});else red(new Error('img'))};im.onerror=function(){red(new Error('img'))};im.src=r.url});
  }).then(function(x){
    if(MBEK[tur+'Z']!==zaman||ezme()){if(ctx.varlikBirak&&m[tur+'Varlik']!==id)ctx.varlikBirak(id);return}
    markaBirak(tur);
    m[tur]=x.im;m[tur+'Url']=x.url;m[tur+'Ad']=String(ad||T('Kütüphanenden','From your library')).slice(0,60);m[tur+'Varlik']=id;
    if(o.kit){m[tur+'Kit']=true;if(KN)KN.hidden=false}
    MBEK[tur]='';var u=MY[tur];if(u){u.hata('');u.yaz()}
    if(o.geri){ctx.st.geri=true;guncelle();ctx.st.geri=false}else{guncelle();S.durum(T(bas+' kütüphanenden eklendi.',bas+' added from your library.'))}
  },function(){
    if(MBEK[tur+'Z']!==zaman)return;
    if(ctx.varlikBirak)ctx.varlikBirak(id);if(o.kit)return;
    var msg=markaYokMetni()+'.';MBEK[tur]=msg;var u=MY[tur];if(u)u.hata(msg);
    if(!o.geri){S.durum(msg);S.toast(msg)}
  });
}
/* sonVer'den: kayıttaki marka.logo / marka.bg_image = "varlik:<id>" (bayrak kapalı ya da bilinmiyorsa eski akış: hiçbir şey olmaz) */
function markaVarlikKoy(tur,id){
  if(!id||(tur!=='logo'&&tur!=='arka'))return;var kd=ctx.kutDurum?ctx.kutDurum():false;if(kd===false)return;
  if(kd===true){markaVarlik(tur,id,'',{geri:true});return}
  d.addEventListener('smc:kutuphane',function f(){d.removeEventListener('smc:kutuphane',f);if(ctx.kutDurum()===true)markaVarlik(tur,id,'',{geri:true})});
}
function yukleAlani(tur,baslik,dugmeM,iid){
  var k=el('div','kr-yukle'),id='kr-'+MOD+'-'+tur+'-dosya',hid=id+'-hata';
  k.appendChild(el('p','st-etiket kr-yukle-ad',baslik));
  var sat=el('div','kr-yukle-sat');
  var i=el('input','sr');i.type='file';i.id=id;i.accept='image/png,image/jpeg,image/webp';i.setAttribute('aria-describedby',iid+' '+hid);
  var l=el('label','btn btn-cizgi btn-kucuk kr-yukle-d');l.htmlFor=id;l.appendChild(ikon('yukle'));var ls=el('span',null,dugmeM);l.appendChild(ls);
  var on=el('div','kr-yukle-on');on.hidden=true;
  var img=el('img','kr-yukle-res');img.alt='';img.width=40;img.height=40;on.appendChild(img);
  var fad=el('span','kr-yukle-dosya');on.appendChild(fad);
  var kal=dugme('btn-hafif btn-kucuk','kapat',T('Kaldır','Remove'),T(baslik+' kaldır','Remove '+baslik.toLocaleLowerCase('en-US')));on.appendChild(kal);
  sat.appendChild(i);sat.appendChild(l);
  /* K3: Kütüphaneden seç — yalnız bayrak açıkken; bayrak sonradan gelirse smc:kutuphane ile eklenir */
  var kb=null;
  function kutKur(){
    if(kb||!(ctx.kutAcik&&ctx.kutAcik()))return;
    kb=dugme('btn-cizgi btn-kucuk kr-kut-ac','kutuphane',T('Kütüphaneden seç','Choose from library'));kb.setAttribute('aria-haspopup','dialog');kb.setAttribute('aria-describedby',hid);
    kb.addEventListener('click',function(){hata('');ctx.kutAc(tur==='logo'?'logo':'gorsel',kb,function(sec){if(sec&&sec.id)markaVarlik(tur,ctx.varlikId(sec.id),sec.ad)},ctx.marka[tur+'Varlik'])});
    if(on.parentNode===sat)sat.insertBefore(kb,on);else sat.appendChild(kb);
  }
  kutKur();
  if(!kb&&ctx.kutDurum&&ctx.kutDurum()!==false)d.addEventListener('smc:kutuphane',function f(){kutKur();if(kb||!k.isConnected)d.removeEventListener('smc:kutuphane',f)});
  sat.appendChild(on);k.appendChild(sat);
  var h=el('p','alan-hata');h.id=hid;h.setAttribute('role','alert');k.appendChild(h);
  function hata(m){h.textContent=m||'';if(m)i.setAttribute('aria-invalid','true');else i.removeAttribute('aria-invalid')}
  function yaz(){
    var var_=!!ctx.marka[tur];on.hidden=!var_;
    if(var_){img.src=ctx.marka[tur+'Url'];fad.textContent=ctx.marka[tur+'Ad'];ls.textContent=T('Değiştir','Replace')}else{img.removeAttribute('src');fad.textContent='';ls.textContent=dugmeM}
  }
  i.addEventListener('change',function(){
    var f=i.files&&i.files[0];i.value='';if(!f)return;hata('');
    if(ctx.TURLER.indexOf(f.type)<0){hata(T('Yalnız PNG, JPG ya da WebP yükleyebilirsin.','Only PNG, JPG or WebP files.'));return}
    if(f.size>ctx.MAXB){hata(T('Dosya 5 MB’tan büyük; daha küçük bir dosya seç.','The file is over 5 MB; pick a smaller one.'));return}
    var u=URL.createObjectURL(f),im=new Image();
    im.onload=function(){
      if(!(im.naturalWidth>0)){URL.revokeObjectURL(u);hata(T('Görsel açılamadı.','Couldn’t open the image.'));return}
      markaBirak(tur);MBEK[tur+'Z']=(MBEK[tur+'Z']|0)+1;MBEK[tur]='';
      ctx.marka[tur]=im;ctx.marka[tur+'Url']=u;ctx.marka[tur+'Ad']=f.name.slice(0,60);yaz();guncelle();
      S.durum(T(baslik+' eklendi.',baslik+' added.'));
    };
    im.onerror=function(){URL.revokeObjectURL(u);hata(T('Görsel açılamadı; başka bir dosya dene.','Couldn’t open the image; try another file.'))};
    im.src=u;
  });
  kal.addEventListener('click',function(){
    markaBirak(tur);MBEK[tur+'Z']=(MBEK[tur+'Z']|0)+1;MBEK[tur]='';
    ctx.marka[tur]=null;ctx.marka[tur+'Url']='';ctx.marka[tur+'Ad']='';hata('');yaz();guncelle();
    S.durum(T(baslik+' kaldırıldı.',baslik+' removed.'));i.focus();
  });
  yaz();
  MY[tur]={k:k,yaz:yaz,hata:hata};if(MBEK[tur])hata(MBEK[tur]);
  return k;
}
function tasi(i,y,odak){
  var j=i+y;if(j<0||j>=ctx.st.sahneler.length)return;
  var a=ctx.st.sahneler;var x=a[i];a[i]=a[j];a[j]=x;
  listeKur();guncelle({yapi:true});
  if(!VID)slaytGit(j);else sahneyeGit(j);
  var li=ctx.R.liste.querySelector('[data-i="'+j+'"]');
  /* gkux7 (AK-A3-5): odak aynı yöndeki düğmede kalır; uçta pasif olsa da orada kalır (ikinci Enter öğeyi geri götürmez) */
  var b=li&&li.querySelector(odak==='yukari'?'.kr-so-arac button:nth-child(1)':'.kr-so-arac button:nth-child(2)');
  if(b)b.focus();
  /* uçta "Zaten en üstte." pasif düğmenin aria-describedby açıklamasında okunur (studyo-kurgu.js listeKur); burada tekrar edilmez */
  S.durum(T(tekil(i)+' artık '+(j+1)+'. sırada.',tekil(i)+' is now number '+(j+1)+'.'));
}
/* gkux7 (D7, O6): silme hemen uygulanır, kit bildirimi "N. slayt silindi." + "Geri al" verir. Silinen öğe (görseli, klibi, metni) bildirim
   kapanana, başka öğe silinene, yeni kurgu kurulana ya da sayfadan çıkılana dek bellekte kalır; ancak o zaman görseli bırakılır.
   Geri al öğeyi aynı sıraya koyar (liste doluysa ya da kurgu değiştiyse koymaz). Kit toast'u yoksa eski davranış: hemen bırakılır. */
var SB=null;
function silBirak(gs){yerelBirak(gs);if(gs&&gs.video){vidBirak(gs.video.el);gs.video=null}}
function silBitir(){var b=SB;if(!b)return;SB=null;if(b.mo)try{b.mo.disconnect()}catch(e){}silBirak(b.s);
  if(b.api&&b.api.kapat&&b.api.el&&b.api.el.isConnected&&!b.api.el.hasAttribute('data-cikis'))try{b.api.kapat()}catch(e){}}
window.addEventListener('pagehide',silBitir);
function sil(i){
  if(ctx.st.sahneler.length<=1)return;
  silBitir();
  var gs=ctx.st.sahneler.splice(i,1)[0];
  if(!VID&&ctx.st.slayt>=ctx.st.sahneler.length)ctx.st.slayt=ctx.st.sahneler.length-1;
  listeKur();guncelle({yapi:true});
  var j=Math.min(i,ctx.st.sahneler.length-1);ctx.kartAc(j);
  var t=ctx.R.liste.querySelector('[data-i="'+j+'"] textarea');if(t)t.focus({preventScroll:false});
  var m=T(tekil(i)+' silindi.',tekil(i)+' deleted.'),ck=window.ck;
  if(!(ck&&typeof ck.toast==='function')){silBirak(gs);S.durum(m);return}
  /* klip oynuyorsa durur; öğe yalnız bellekte bekler */
  if(gs&&gs.video&&gs.video.el)try{gs.video.el.pause()}catch(e){}
  /* kabuk bildirimi (#toast) açıksa kapanır: kit bildirimiyle aynı yerde üst üste binmesin (sonraki başarılar bildir() ile kit bölgesine) */
  S.toast('');
  var b={s:gs,i:i,st:ctx.st,api:null,mo:null,o:null};SB=b;
  b.o={metin:m,eylem:T('Geri al','Undo'),odakGeri:t||null,eylemFn:function(){silGeriAl(b)}};
  b.api=ck.toast(b.o);
  var te=b.api&&b.api.el;
  if(te&&window.MutationObserver&&te.parentNode){b.mo=new MutationObserver(function(){if(SB===b&&(!te.isConnected||te.hasAttribute('data-cikis')))silBitir()});
    b.mo.observe(te.parentNode,{childList:true});b.mo.observe(te,{attributes:true,attributeFilter:['data-cikis']})}
}
function silGeriAl(b){
  if(SB!==b)return;SB=null;if(b.mo)try{b.mo.disconnect()}catch(e){}
  var st=ctx.st;
  if(!st||st!==b.st||!ctx.R.liste||!ctx.R.liste.isConnected){silBirak(b.s);return}
  if(ctx.R.ekle&&pasifMi(ctx.R.ekle)){silBirak(b.s);S.toast(T('Liste dolu; '+tekil(b.i).toLocaleLowerCase('tr')+' geri alınamadı.','The list is full; '+tekil(b.i).toLocaleLowerCase('en-US')+' couldn’t be restored.'));return}
  var k=Math.min(b.i,st.sahneler.length);st.sahneler.splice(k,0,b.s);
  listeKur();guncelle({yapi:true});
  if(!VID)slaytGit(k);else sahneyeGit(k);
  ctx.kartAc(k);
  var t=ctx.R.liste.querySelector('[data-i="'+k+'"] textarea');
  /* kit toast'u eylemden sonra odağı odakGeri'ye taşır: geri gelen öğenin metin alanı */
  if(t){b.o.odakGeri=t;t.focus({preventScroll:false})}
  S.durum(T(tekil(k)+' geri geldi.',tekil(k)+' is back.'));
}
function yerelBirak(s){if(s&&s.gorsel&&s.gorsel.yerel){try{URL.revokeObjectURL(s.gorsel.src)}catch(e){}}else if(s&&s.gorsel&&s.gorsel.kaynak==='varlik'&&ctx.varlikBirak)ctx.varlikBirak(s.gorsel.varlik)}
function vidSekmeVar(){return !!(VID&&typeof S.stok==='function'&&stokVar()&&denemeDurum()!=='var')}
function sure(n){n=Math.round(+n||0);return Math.floor(n/60)+':'+('0'+n%60).slice(-2)}
/* ================= BOŞ DURUM: ÖRNEK ================= */
function ornekProje(){
  var sc=VID
    ?(EN?[['Build a morning routine in *3 steps*','Five minutes before coffee',3],['1. Keep your phone *away*','No notifications for 30 minutes',2.5],['2. Write down *one task*','The rest can wait',2.5],['Save it, try it *tomorrow*','',2.5]]
        :[['Sabah rutinini *3 adımda* kur','Kahveden önce 5 dakika',3],['1. Telefonu *uzak tut*','İlk 30 dakika bildirim yok',2.5],['2. Günün *tek işini* yaz','Gerisi bekleyebilir',2.5],['Kaydet, *yarın* dene','',2.5]])
    :(EN?[['What to write in the *first DM*?','Swipe →'],['Use their *name* first','A short, warm opener'],['Ask *one* question','Make it easy to answer'],['Then give *value*','A tip or an example'],['*Save* this list','You’ll need it later']]
        :[['İlk mesaja *ne yazmalı?*','Kaydır →'],['Önce *adıyla* seslen','Kısa ve sıcak bir giriş'],['Tek bir *soru* sor','Cevaplaması kolay olsun'],['Sonra *değer* kat','Bir ipucu ya da örnek'],['Bu listeyi *kaydet*','Sonra lazım olacak']]);
  return {template:VID?'kinetik':'kart',aspect:VID?'9:16':'4:5',palette:VID?'marka':'mercan',lang:EN?'en':'tr',
    brand:{name:T('Örnek Marka','Sample Brand'),handle:EN?'samplebrand':'ornekmarka'},
    scenes:sc.map(function(x){return {text:x[0],sub:x[1],secs:VID?x[2]:0}})};
}
function ornekKur(){
  var bos=$('#d-bos'),Mo=window.SmcMotor;if(!bos||!Mo)return;if(!ctx.M)ctx.M=Mo;
  /* tas1: video sayfasında örnek, canlı sahnedir (tasarim-sahne.js); ikinci örnek kart kurulmaz */
  if(bos.querySelector('.kr-ornek,.ts-sahne'))return;
  var p=ornekProje(),a=Mo.aspects[p.aspect];
  bos.classList.add('kr-bos');
  var fig=el('figure','kr-ornek');
  var cer=el('div','kr-ornek-cerceve');cer.style.setProperty('--kr-oran',String(a[0]/a[1]));
  var cv=el('canvas','kr-ornek-tuval');cv.setAttribute('role','img');
  /* gkux16 inceleme 5: Görsel'de Biçim "Tek görsel" (#d-bos[data-bicim=tek], studyo-medya.js) seçiliyken örnek tek kart: kanca + öz mesaj + çağrı
     aynı kartta, dönmez, oynat düğmesi yok; ekran okuyucu metni görünenle aynı. Karusele dönünce 5 slayt kaldığı yerden değil baştan döner. */
  var KAR=p.scenes,TEK=[{text:T('İlk mesajda önce *adıyla* seslen','In a first DM, open with their *name*'),sub:T('Sonra tek, kolay bir soru sor. Kaydet!','Then ask one easy question. Save this!'),secs:0}],tekO=false;
  function etiketYaz(){cv.setAttribute('aria-label',VID?T('Örnek video önizlemesi: sabah rutini, 4 sahne.','Sample video preview: a morning routine in 4 scenes.'):tekO?T('Örnek görsel önizlemesi: ilk mesaj ipucu, tek görsel.','Sample image preview: a first-message tip, single image.'):T('Örnek karusel önizlemesi: ilk mesaj ipuçları, 5 slayt.','Sample carousel preview: first-message tips, 5 slides.'))}
  etiketYaz();
  cer.appendChild(cv);cer.appendChild(el('span','kr-rozet',T('Örnek','Sample')));fig.appendChild(cer);
  var cap=el('figcaption','kr-ornek-alt');
  cap.appendChild(el('span',null,VID?T('Örnek önizleme · taslağın böyle oynar','Sample preview · your draft plays like this'):T('Slaytların böyle görünür','Your slides look like this')));
  var tg=dugme('btn-hafif btn-kucuk kr-ikon-d',null,null,'');cap.appendChild(tg);fig.appendChild(cap);
  var ornekler=bos.querySelector('.st-ornekler');bos.insertBefore(fig,ornekler||null);

  var oyn=null,zam=0,i=0,calis=!AZ,kullanici=false;
  function ciz(){boyut(cv,p.aspect,cv.clientWidth||220,720);Mo.drawSlide(cv.getContext('2d'),p,i)}
  function dugmeYaz(){tg.textContent='';tg.appendChild(ikon(calis?'dur':'oynat',calis?'':'ikon-dolu'));var e=calis?T('Örneği duraklat','Pause sample'):T('Örneği oynat','Play sample');tg.setAttribute('aria-label',e);ipucuVer(tg,e)}
  function bas(){
    if(VID){if(oyn)oyn.resume()}
    else{clearInterval(zam);if(tekO)return;/* gk2ux1: <1024'te boş önizleme görünmez; görünmeyen tuvale çizim yok */zam=setInterval(function(){if(!cv.clientWidth)return;i=(i+1)%p.scenes.length;ciz()},2400)}
  }
  function dur(){if(VID){if(oyn)oyn.pause()}else clearInterval(zam)}
  if(VID){
    oyn=Mo.play(cv,p,{autoplay:calis,loop:true,width:0});
    if(!calis){var P0=p.scenes[0].secs;oyn.seek(P0*0.7)}
  }else{ciz();Mo.ready().then(ciz,ciz);if(calis)bas()}
  if(window.ResizeObserver)new ResizeObserver(function(){if(oyn)oyn.resize();else ciz()}).observe(cer);
  dugmeYaz();
  tg.addEventListener('click',function(){calis=!calis;kullanici=true;if(calis)bas();else dur();dugmeYaz()});
  function bicimUyg(){var tk=!VID&&bos.getAttribute('data-bicim')==='tek';if(tk===tekO)return;tekO=tk;p.scenes=tk?TEK:KAR;i=0;etiketYaz();
    tg.hidden=tk;if(tk||bos.hidden)dur();else if(calis)bas();ciz()}
  bicimUyg();
  if(window.MutationObserver)new MutationObserver(function(m){if(m.some(function(x){return x.attributeName==='data-bicim'}))bicimUyg();if(bos.hidden)dur();else if(calis)bas()}).observe(bos,{attributes:true,attributeFilter:['hidden','data-bicim']});
  d.addEventListener('visibilitychange',function(){if(d.hidden)dur();else if(calis&&!bos.hidden)bas()});
  void kullanici;
}
return {aktarKur:aktarKur,indirKur:indirKur,indirYaz:indirYaz,kaynakKur:kaynakKur,kaynakDurum:kaynakDurum,aktarNot:aktarNot,aktarHata:aktarHata,aktarUyari:aktarUyari,aktarHazir:aktarHazir,gizliIzle:gizliIzle,WEBM_SOZ:WEBM_B+' '+WEBM_M,WEBM_IG:WEBM_IG,bildir:bildir,bildirKapat:bildirKapat,ogeYaz:ogeYaz,hataMetni:hataMetni,ilerleYaz:ilerleYaz,markaKur:markaKur,mesgul:mesgul,hazirlik:hazirlik,kayitBitti:kayitBitti,kayitKilitli:function(){return !!KL},ornekKur:ornekKur,sil:sil,sure:sure,tasi:tasi,
vidSekmeVar:vidSekmeVar,yerelBirak:yerelBirak,markaVarlikKoy:markaVarlikKoy};
};
})();
