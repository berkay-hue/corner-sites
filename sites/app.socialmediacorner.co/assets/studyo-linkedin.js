/* Stüdyo · LinkedIn (A8-S2): /gen/linkedin sonucu gerçekçi gönderi kartı, 3 seçenek sekmesi, satır içi düzenleme,
   kopyala, /gen/refine (kısalt/uzat/ton), "Görsele dönüştür" (sessionStorage studyo-kanca → /gorsel).
   Görselli (25.11): #gorsel-secim 'stok' ise taslak gelince konu ile tek Pexels araması; görsel 3 sekmede ortak.
   Kullanıcı metni yalnız textContent/value ile yazılır.
   B (26.11): son sonuç kalır (cfg.sonAl/sonVer): eklenen görsel (ya da kaldırıldı durumu) sayfa değişince geri gelir; yeni arama/harcama yok.
   Medya eki (05.12): sekme başına bir karusel (görseller / PDF) ya da video eklenir; dosya bu tarayıcıda IndexedDB'de
   ('smc-ek') durur, taslakla bağı cfg.sonAl().ek ve studyo-medya-<id>.ek içinde küçük bir başvurudur. Sunucuya ve
   LinkedIn'e bu dosyadan hiçbir şey gönderilmez (09.12: "Yayınla / Paylaş" kartı studyo-linkedin-yayin.js'te; S.liKopru ile
   metni, taslak kimliğini ve eki okur, ağ çağrısını o dosya yapar). "Karusel oluştur / Video oluştur" /gorsel ve /video'ya ilk cümleyle gider;
   oradan "LinkedIn gönderisine ekle" ile ?ek=<id> olarak geri dönülür (kanca studyo-kurgu.js sonunda). */
(function(){'use strict';
/* ---- saf bölüm (DOM'suz; node testi: form-worker/src/studyo-linkedin-ek.test.mjs) ---- */
var SAF=(function(){
  var MB=1048576;
  /* kanca: görsel/video için ilk cümle ya da satır (≤280) */
  function kanca(t){var s=String(t||'').split('\n').map(function(x){return x.trim()}).filter(Boolean)[0]||'';var m=s.match(/^(.{20,280}?[.!?…])(\s|$)/);s=m?m[1]:s;return s.slice(0,280)}
  function boyutMetin(n,en){
    n=Number(n);if(!(n>0))return '';
    if(n<1024)return n+' B';
    if(n<MB)return Math.max(1,Math.round(n/1024))+' KB';
    var m=n/MB;return (m<10?(Math.round(m*10)/10).toFixed(1).replace('.',en?'.':','):String(Math.round(m)))+' MB';
  }
  function sureMetin(s){s=Number(s);if(!isFinite(s)||s<=0)return '';s=Math.round(s);var m=Math.floor(s/60),k=s%60;return m+':'+(k<10?'0':'')+k}
  /* Rehber kodları: genel LinkedIn sınırlarına göre uyarı (engellemez). Sınırlar doğrulanmış API bilgisi değildir. */
  function ekKural(e){
    var k=[];if(!e)return k;
    var mb=(Number(e.boyut)||0)/MB,mime=String(e.mime||'').toLocaleLowerCase('en-US'),sayfa=Number(e.sayfa)||0;
    if(e.tur==='video'){
      if(mime.indexOf('webm')>=0||/\.webm$/i.test(String(e.ad||'')))k.push('video-webm');
      /* L5 (L4 notu): MOV da otomatik paylaşımda gitmez (yalnız MP4); ek listesinde WebM gibi işaretlenir */
      else if(mime.indexOf('quicktime')>=0||/\.mov$/i.test(String(e.ad||'')))k.push('video-mov');
      if(mb>500)k.push('video-buyuk');
      var s=Number(e.sure);if(isFinite(s)&&s>0){if(s<3)k.push('video-kisa');else if(s>1800)k.push('video-uzun')}
    }else if(e.tur==='belge'){
      if(mb>100)k.push('belge-buyuk');
      if(sayfa>300)k.push('belge-sayfa');
    }else if(e.tur==='karusel'){
      if(sayfa===1)k.push('karusel-tek');
      if(sayfa>300)k.push('belge-sayfa');
      if(mb>100)k.push('belge-buyuk');
    }
    return k;
  }
  function ekIdGecerli(v){return typeof v==='string'&&/^ek-[a-z0-9-]{6,40}$/.test(v)}
  /* JPEG sayfalardan tek PDF (1.4): [{veri:Uint8Array,en,boy}] -> Uint8Array. Sayfa kutusu = görselin piksel ölçüsü. */
  function pdfYap(sayfalar){
    if(!Array.isArray(sayfalar)||!sayfalar.length)throw new Error('pdf_bos');
    var parca=[],boy=0,ofs=[];
    function yaz(x){if(typeof x==='string'){var u=new Uint8Array(x.length);for(var i=0;i<x.length;i++)u[i]=x.charCodeAt(i)&255;x=u}parca.push(x);boy+=x.length}
    function nesne(no,govde){ofs[no]=boy;yaz(no+' 0 obj\n'+govde+'\nendobj\n')}
    yaz('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var n=sayfalar.length,kids=[];for(var i=0;i<n;i++)kids.push((3+i*3)+' 0 R');
    nesne(1,'<< /Type /Catalog /Pages 2 0 R >>');
    nesne(2,'<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');
    sayfalar.forEach(function(s,i){
      if(!s||!s.veri||!s.veri.length)throw new Error('pdf_sayfa');
      var w=Math.max(1,Math.round(s.en)||1),h=Math.max(1,Math.round(s.boy)||1),p=3+i*3,c=p+1,im=p+2,ak='q '+w+' 0 0 '+h+' 0 0 cm /Im0 Do Q';
      nesne(p,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+c+' 0 R >>');
      nesne(c,'<< /Length '+ak.length+' >>\nstream\n'+ak+'\nendstream');
      ofs[im]=boy;
      yaz(im+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+s.veri.length+' >>\nstream\n');
      yaz(s.veri);yaz('\nendstream\nendobj\n');
    });
    var top=3+n*3,xref=boy,x='xref\n0 '+top+'\n0000000000 65535 f \n';
    for(var k=1;k<top;k++)x+=('0000000000'+ofs[k]).slice(-10)+' 00000 n \n';
    yaz(x+'trailer\n<< /Size '+top+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    var out=new Uint8Array(boy),o=0;parca.forEach(function(u){out.set(u,o);o+=u.length});return out;
  }
  /* başvuru: taslağa yazılan küçük kayıt (dosyanın kendisi IndexedDB'de). Bilinmeyen alan alınmaz, sayılar sınırlanır. */
  function ekBasvuru(o){
    if(!o||typeof o!=='object'||!ekIdGecerli(o.id))return null;
    if(o.tur!=='video'&&o.tur!=='belge'&&o.tur!=='karusel')return null;
    function sayi(v,ust){v=Number(v);return isFinite(v)&&v>0?Math.min(v,ust):0}
    return {id:o.id,tur:o.tur,ad:String(o.ad==null?'':o.ad).slice(0,120),mime:String(o.mime==null?'':o.mime).slice(0,60),boyut:Math.round(sayi(o.boyut,1e12)),
      sure:Math.round(sayi(o.sure,86400)*10)/10,sayfa:Math.round(sayi(o.sayfa,5000)),en:Math.round(sayi(o.en,20000)),boy:Math.round(sayi(o.boy,20000)),kaynak:o.kaynak==='studyo'?'studyo':'cihaz'};
  }
  /* PDF sayfa sayısı (yaklaşık): "/Type /Page" geçişlerini sayar; "/Pages" ve sıkıştırılmış nesne akışları sayılmaz → 0 = bilinmiyor */
  function pdfSayfaSay(u8){
    if(!u8||!u8.length)return 0;var n=0,L=u8.length;
    for(var i=0;i<L-10;i++){
      if(u8[i]!==47||u8[i+1]!==84||u8[i+2]!==121||u8[i+3]!==112||u8[i+4]!==101)continue;
      var j=i+5;while(j<L&&(u8[j]===32||u8[j]===10||u8[j]===13||u8[j]===9))j++;
      if(u8[j]===47&&u8[j+1]===80&&u8[j+2]===97&&u8[j+3]===103&&u8[j+4]===101){var c=u8[j+5];if(!(c>=65&&c<=90||c>=97&&c<=122))n++}
      i=j-1;
    }
    return n;
  }
  /* ekEtiket: medya satırının tür etiketi; L8 (sözlük §2.9) pencere ve Kendi medyan aynı ad: Video · 0:42 / Karusel · 5 görsel /
     Görsel / PDF belge · 3 sayfa */
  function ekEtiket(e,en){
    if(!e)return '';var n=Number(e.sayfa)||0;
    if(e.tur==='video'){var s=sureMetin(e.sure);return 'Video'+(s?' · '+s:'')}
    if(e.tur==='karusel'){if(n===1)return en?'Image':'Görsel';return (en?'Carousel':'Karusel')+(n>1?' · '+n+(en?' images':' görsel'):'')}
    if(e.tur==='belge')return (en?'PDF document':'PDF belge')+(n>0?' · '+n+(en?(n===1?' page':' pages'):' sayfa'):'');
    return '';
  }
  /* medyaMeta: ortak medya satırının (O13) ikinci satırı "tür · süre/sayfa · boyut"; parça içi boşluk bölünmez (\u00a0): dar satırda
     "61 KB" / "5 görsel" ikiye ayrılmaz, satır yalnız " · " ayracında kırılır */
  function medyaMeta(e,en){var a=ekEtiket(e,en),b=e?boyutMetin(e.boyut,en):'';
    return (a&&b?a+' · '+b:a||b).split(' · ').map(function(x){return x.replace(/ /g,'\u00a0')}).join(' · ')}
  /* tarihMetin: yerel takvim gününe göre "Bugün 14:05" / "Dün" / "3 Ara" */
  var AY_TR=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'],AY_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function tarihMetin(ts,simdi,en){
    ts=Number(ts);simdi=Number(simdi);if(!isFinite(ts)||ts<=0)return '';if(!isFinite(simdi)||simdi<=0)simdi=Date.now();
    var t=new Date(ts),b=new Date(simdi),g0=new Date(b.getFullYear(),b.getMonth(),b.getDate()).getTime(),d0=new Date(t.getFullYear(),t.getMonth(),t.getDate()).getTime();
    var fark=Math.round((g0-d0)/864e5);
    function iki(x){return (x<10?'0':'')+x}
    if(fark===0)return (en?'Today ':'Bugün ')+iki(t.getHours())+':'+iki(t.getMinutes());
    if(fark===1)return en?'Yesterday':'Dün';
    return en?AY_EN[t.getMonth()]+' '+t.getDate():t.getDate()+' '+AY_TR[t.getMonth()];
  }
  /* L2 N1: Türkiye takvim günü (kabuk gunAl ile aynı biçim, smc-son buna göre yazılır); Intl yoksa '' (kilit uygulanmaz) */
  function gunTR(ms){try{var p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ms==null?Date.now():ms)).forEach(function(x){p[x.type]=x.value});return p.year+'-'+p.month+'-'+p.day}catch(e){return ''}}
  /* L2: Kısalt/Uzat/Ton neden kullanılamıyor? Öncelik: istek sürüyor > metin 3000'i aşıyor > bugün taslak yok (sunucu kuralı
     generate.js "o gün en az bir üretim"; başka cihazdaki üretimi istemci bilemez, metin yönlendirir). null = açık. */
  function aracKilit(o){o=o||{};if(o.mesgul)return 'mesgul';if((Number(o.n)||0)>(Number(o.sinir)||3000))return 'uzun';if(o.bugun&&o.son!==o.bugun)return 'gun';return null}
  /* L2 B4-3: refine hatası → kutu türü. Sınır/oturum/girdi kodları uyarı ve eylemsiz; geri kalanı (llm_busy, llm_fail, zaman, ag, 5xx,
     tanınmayan) hata + "Tekrar dene". kod: yalnız HTTP durumu (5xx ya da tanınmayan yanıt), ağ hatasında boş. */
  var RF_SINIR=['limit','trial_ended','login_required','bad_input','not_ready','plan_required'];
  function rfDurum(h){h=h||{};var k=h.kod||'genel',s=h.status|0,sinir=RF_SINIR.indexOf(k)>=0;
    return {tur:sinir?'uyari':'hata',tekrar:!sinir,kod:(s>=500||(s>0&&k==='genel'))?String(s):''}}
  /* L9 B2-1 + B8-2: sonuç ve hata görünümünde form düğmesi (#uret) ikincildir; sayfanın tek birincili sonuçta "LinkedIn'de paylaş",
     hatada "Tekrar dene · 1 hak". Boş, yükleniyor ve duvar görünümünde form düğmesi birincil kalır (duvar L12). */
  function formIkincil(v){return v==='sonuc'||v==='hata'}
  /* L9 (inceleme 2): form düğmesi yalnız yerine geçecek bir birincil varken ikincil olur. adayMi panel.js tek birincil aday kuralının
     btn-ink dışındaki kısmıdır (gizli/pencere içi, iş sürmeden pasif, kilitli kap ya da kutusuz öğe aday değil). li2ux2: paylaş
     pasifken de sıradaki eylem birincildir (3000 aşımında uyarının "Düzenle"si, özette "Kuyrukta gör"). Hiç aday yoksa #uret birincil kalır. */
  function adayMi(x){if(!x||x.closest('dialog,[role="dialog"],[role="alertdialog"],[hidden],[aria-hidden="true"],[inert],.cms-kilitli,.ck-kilitli,fieldset[disabled]'))return false;
    if((x.disabled||x.getAttribute('aria-disabled')==='true')&&x.getAttribute('aria-busy')!=='true')return false;
    return x.getClientRects().length>0}
  /* L9 B8-1: kabuğun #hata-kod metni "Kod: llm_fail · İstek no: <uuid>" (EN "Code: … · Request ID: …") parçalara ayrılır; istek no
     ekranda ilk 8 karakter (tamamı title'da ve kopyalanır). Biçim tanınmazsa null (metin olduğu gibi kalır). */
  function hataKodAyir(t){var m=/^(.+?):\s*(\S+?)(?:\s+·\s+(.+?):\s*(\S+))?\s*$/.exec(String(t||'').trim());if(!m)return null;
    return {kodAd:m[1],kod:m[2],istekAd:m[3]||'',istek:m[4]||'',kisa:m[4]?m[4].slice(0,8):''}}
  /* N5: seçili marka sesi örnek gönderi taşıyorsa
     "Yazının sesi" içinde tek satır; k = SMCSes.kaynak() ({ornekler:[]}) ya da null (Yok). */
  /* L10 A1-7 + li2ux1: sayaç sınırın %80'inden önce görünmez (konu 240 / 300) */
  function sayacGorunur(n,max){return Number(n)>=max*0.8}
  function sesOrnekVar(k){return !!(k&&Array.isArray(k.ornekler)&&k.ornekler.some(function(o){return typeof o==='string'&&o.trim()}))}
  /* gizli sayaç ekran okuyucuda da okunmaz: describedby'dan çıkar, görününce başa döner (öteki kimlikler, ör. konu-hata, sırasıyla kalır) */
  function sayacAciklama(a,gorunur,id){id=id||'konu-sayac';var l=String(a||'').split(/\s+/).filter(function(x){return x&&x!==id});if(gorunur)l.unshift(id);return l.join(' ')}
  /* li2ux1: listede ilk kaç satır görünür: sınırın üstünde yalnız tek satır kalacaksa hepsi (tek satır için düğme yok) */
  function medyaGorunen(n,ilk){return n>ilk+1?ilk:n}
  /* li2ux8: "Yazının sesi" özetindeki marka sesi adı; seçim yoksa boş. "Bu tarayıcıdaki profil · Ad" yalnız Ad olur (uzun ad özeti boğmaz). */
  function sesOzetAd(deger,etiket,en){var v=String(deger||''),t=String(etiket||'').replace(/\s+/g,' ').trim(),i;
    if(v==='hesap:')return en?'account voice':'hesabındaki ses';
    if(v==='yerel:'){i=t.indexOf(' · ');return (i>0?t.slice(i+3).trim():'')||(en?'browser profile':'tarayıcı profili')}
    return v.indexOf('hazir:')===0?t:''}
  /* li2ux8: duvarda form yerine kalan satırın metni */
  function konuSatir(konu,en){var k=String(konu||'').replace(/\s+/g,' ').trim();return k?(en?'Your topic: ':'Konun duruyor: ')+k:(en?'Your topic form is right here.':'Konu formu burada duruyor.')}
  /* li2ux7 DZ-27: silme onayının metni: hangi dosya ve ekrandaki kaç taslağa ekliyse (ekli: sayı) oradan da çıkacağı. Uzun adın sonu (uzantı) kalır, ortası kısalır */
  function silMetin(ad,ekli,en){var a=String(ad||'').replace(/\s+/g,' ').trim();if(a.length>60)a=a.slice(0,42)+'…'+a.slice(-16);
    var b=a?(en?'“'+a+'” will be removed from this browser.':'“'+a+'” bu tarayıcıdan kalkar.'):(en?'The file will be removed from this browser.':'Dosya bu tarayıcıdan kalkar.');
    return b+(ekli>1?(en?' It will also be removed from the drafts it’s attached to.':' Ekli olduğu taslaklardan da çıkar.'):ekli?(en?' It will also be removed from the draft it’s attached to.':' Ekli olduğu taslaktan da çıkar.'):'')}
  return {silMetin:silMetin,sesOzetAd:sesOzetAd,konuSatir:konuSatir,medyaGorunen:medyaGorunen,sayacGorunur:sayacGorunur,sayacAciklama:sayacAciklama,sesOrnekVar:sesOrnekVar,formIkincil:formIkincil,adayMi:adayMi,hataKodAyir:hataKodAyir,kanca:kanca,boyutMetin:boyutMetin,sureMetin:sureMetin,ekKural:ekKural,ekIdGecerli:ekIdGecerli,pdfYap:pdfYap,ekBasvuru:ekBasvuru,pdfSayfaSay:pdfSayfaSay,ekEtiket:ekEtiket,medyaMeta:medyaMeta,tarihMetin:tarihMetin,gunTR:gunTR,aracKilit:aracKilit,rfDurum:rfDurum};
})();
if(typeof window!=='undefined')window.SmcLiSaf=SAF;
var S=window.Studyo;if(!S)return;
(function(u){if(u&&!u.hasAttribute('data-ck-perf'))u.setAttribute('data-ck-perf','form')})(document.getElementById('uret'));
var d=document,T=S.T,$=S.$,$$=S.$$,el=S.el,EN=S.dil()==='en';
var KAT=210,LI_MAX=3000;
var ACI={hikaye:T('Hikâye','Story'),liste:T('Liste','List'),gorus:T('Görüş','Opinion')};
var TON={samimi:T('Samimi','Friendly'),profesyonel:T('Profesyonel','Professional'),ogretici:T('Öğretici','Educational'),cesur:T('Cesur','Bold')};
/* ek: sekme başına medya eki başvurusu {id,tur,ad,mime,boyut,sure,sayfa,en,boy,kaynak} (dosyanın kendisi IndexedDB'de) */
/* L3: onceki[i] sekme başına geri al anlığı {text,ton,tid,sunucu}; gt[i] o sekmenin açık "Geri al" toast'u (aynı anda en çok biri); kt son Kopyala toast'u; ilk[i] üretimdeki metin (sekme işareti);
   sunucu[i] sunucuda kayıtlı metin (üretim ya da kimlikli refine; elle düzenleme/kanca değil → kuyruk notu); rfI: sürmekte olan refine'ın sekmesi */
var st={ds:[],i:0,acik:false,duzen:false,onceki:[],gt:[],kt:null,ilk:[],sunucu:[],rfI:null,rfNo:0,dzOnce:null,mesgul:false,q:null,tids:[],ek:[null,null,null],tonlar:[]};
/* görsel işi: no (iş sayacı), ac (AbortController), konu, tek (deneme: 1 görsel), ds (fotoğraflar), i, foto (gösterilen), dr (yuk|hazir|hata|kaldir), hata, kod */
var g={no:0,ac:null,konu:'',tek:false,ds:[],i:0,foto:null,dr:'',hata:'',kod:'',kapsam:'',kirik:0};
var secim=null,gIs=null;
var PX_IMG=/^https:\/\/images\.pexels\.com\/[^\s"'<>\\]*$/,PX_SAY=/^https:\/\/(www\.)?pexels\.com\/[^\s"'<>\\]*$/;

function profil(){try{return window.SMCSes&&SMCSes.oku&&SMCSes.oku()||null}catch(e){return null}}
function basHarf(ad){var p=(ad||'').trim().split(/\s+/).filter(Boolean);if(!p.length)return EN?'YN':'AD';return (p[0].charAt(0)+(p.length>1?p[p.length-1].charAt(0):'')).toLocaleUpperCase(EN?'en':'tr')}
function kartBas(){
  /* li2ux3 DZ-4: ses profili yoksa hesaptaki ad (ust-hesap.js window.smcUye); o da yoksa "Senin adın" */
  var p=profil(),u=window.smcUye,ad=p&&p.name?p.name:u?String(u.name||'').trim():'';
  $$('#li-ad,#d-yuk .li-ad').forEach(function(x){x.textContent=ad||T('Senin adın','Your name')}); /* tas7: bekleme kartı da */
  $$('#li-av,#d-yuk .li-av').forEach(function(x){x.textContent=basHarf(ad)});
}
function medyaSozu(g){return g==='medya'?T('Seçtiğin medya burada durur','The media you pick goes here'):T('Konuna uygun stok fotoğraf burada durur','A stock photo that fits your topic goes here')}
function bekleYaz(){ /* tas7: bekleme kartında kullanıcının kendi konusu ve seçtiği medyanın yeri; uydurma metin yok */
  var k=$('#d-yuk .li-bk-konu'),m=$('#d-yuk .li-bk-medya'),g=($('input[name=gorsel]:checked')||{}).value||'yok';if(!k||!m)return;
  k.textContent=$('#konu').value.replace(/\s+/g,' ').trim();m.hidden=g==='yok';$('span',m).textContent=m.hidden?'':medyaSozu(g);
}
function metin(){return st.ds[st.i]?st.ds[st.i].text:''}
function katla(t){
  /* LinkedIn akışı ~210 karakterden ya da 3 satırdan sonra keser; kelime sınırında kes */
  var satirlar=t.split('\n'),uc=-1,say=0;
  for(var n=0;n<satirlar.length;n++){if(n>=3){uc=say;break}say+=satirlar[n].length+1;if(say>KAT){uc=KAT;break}}
  if(uc<0||uc>=t.length)return null;
  var k=t.slice(0,uc),b=k.lastIndexOf(' ');if(b>uc*0.6)k=k.slice(0,b);
  return k.replace(/[\s.,;:!?…-]+$/,'');
}
function govdeYaz(){
  var g=$('#li-govde'),t=metin(),k=st.acik?null:katla(t);g.textContent='';
  if(k===null){g.appendChild(d.createTextNode(t));return}
  g.appendChild(d.createTextNode(k));
  var b=el('button','li-devam',T('…devamını gör','…see more'));b.type='button';b.setAttribute('aria-label',T('Gönderinin devamını gör','See the rest of the post'));
  b.addEventListener('click',function(){st.acik=true;govdeYaz();g.focus()});
  g.appendChild(d.createTextNode(' '));g.appendChild(b);
}
/* L1 B2-4: ölçü kısa ("549/3000 · ilk 142 karakter görünür"), orantılı yazı + eş genişlikli rakam (li.css #li-olcu); sınır uyarısı ayrı satırda */
function olcuSayi(n){return EN?n.toLocaleString('en-US'):String(n)}
function olcuYaz(){kopruYenile();
  var o=$('#li-olcu'),t=metin(),n=Array.from(t).length,k=katla(t),g=k===null?0:Array.from(k).length;o.textContent='';
  o.appendChild(el('span',null,olcuSayi(n)+'/'+olcuSayi(LI_MAX)+' · '+(k===null?T('tamamı görünür','all shown'):T('ilk '+olcuSayi(g)+' karakter görünür','first '+olcuSayi(g)+' characters shown'))));
  /* li2ux2 DZ-16: sınır aşılınca ölçü tehlike renginde; yazdıkça sayı iner, sınırın altında renk döner */
  if(o.classList)o.classList.toggle('li-olcu--asim',n>LI_MAX);
  /* L2 B5-1/B5-2: sınır uyarısı burada değil; araç çubuğunun altındaki tek uyarı kutusunda (aracYaz) */
  aracYaz();
}
function sekmeYaz(){return koru($('#sekmeler'),sekmeYaz0)}
function sekmeYaz0(){
  var s=$('#sekmeler');s.textContent='';
  st.ds.forEach(function(x,n){
    var b=el('button',null,ACI[x.angle]||T('Seçenek ','Option ')+(n+1));b.type='button';b.id='sekme-'+n;
    b.setAttribute('role','tab');b.setAttribute('aria-selected',n===st.i?'true':'false');b.setAttribute('aria-controls','li-panel');b.tabIndex=n===st.i?0:-1;
    /* medya eki olan sekme: nokta (CSS) + ekran okuyucu metni */
    /* L3 B2-7: metni üretimdekinden farklı sekme (elle düzenleme, Kısalt/Uzat/Ton, kanca): kalem simgesi + ekran okuyucu metni */
    if(duzenlendiMi(n)){var dz=d.createElementNS('http://www.w3.org/2000/svg','svg');dz.setAttribute('class','ikon ikon-k li-dz-ikon');dz.setAttribute('viewBox','0 0 24 24');dz.setAttribute('aria-hidden','true');dz.setAttribute('focusable','false');svgDoldur(dz,KALEM);b.appendChild(dz);b.appendChild(el('span','sr',T(' · düzenlendi',' · edited')))}
    if(st.ek[n]){b.classList.add('li-ek-isaret');b.appendChild(el('span','sr',T(' · medya ekli',' · media attached')))}
    b.addEventListener('click',function(){sec(n,false)});
    s.appendChild(b);
  });
  s.hidden=st.ds.length<2;
  $('#li-panel').setAttribute('aria-labelledby','sekme-'+st.i);
}
/* Faz 6: yeniden çizimde odak body'ye düşmez. ckOdak.koru varsa o; yoksa yerel: anahtar id > data-odak-anahtar >
   data-ek-sil / data-mk-id > ilk sınıf + sıra; bulunamazsa kabın ilk odaklanabiliri, o da yoksa kabın dışı (dokunulmaz). */
var ODAKLANIR='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function cssK(x){return window.CSS&&CSS.escape?CSS.escape(x):(""+x).replace(/[^\w-]/g,'\\$&')}
function gorunurMu(x){return !!(x&&x.isConnected&&!x.closest('[hidden],[inert]')&&x.getClientRects().length)}
function koru(kap,ciz){
  var O=window.ckOdak;if(O&&O.koru)return O.koru(kap,ciz);
  var a=d.activeElement;if(!kap||!a||a===d.body||!kap.contains(a))return ciz();
  var id=a.id,dt=null,at=['data-odak-anahtar','data-ek-sil','data-ek-id','data-mk-id'];
  for(var q=0;q<at.length;q++)if(a.hasAttribute(at[q])){dt='['+at[q]+'="'+cssK(a.getAttribute(at[q]))+'"]';break}
  var cl=a.classList[0],sec=a.localName+(cl?'.'+cssK(cl):''),i=Array.prototype.indexOf.call(kap.querySelectorAll(sec),a);
  var r=ciz(),b=d.activeElement;if(b&&b!==d.body&&b.isConnected)return r;
  var x=id&&d.getElementById(id);
  if(!gorunurMu(x)&&dt)x=kap.querySelector(dt);
  if(!gorunurMu(x)){var l=kap.querySelectorAll(sec);x=l[Math.min(Math.max(i,0),l.length-1)]}
  if(!gorunurMu(x))x=Array.prototype.filter.call(kap.querySelectorAll(ODAKLANIR),gorunurMu)[0];
  if(x)x.focus();else if(O&&O.odakKayip)O.odakKayip(kap);
  return r}
function sec(n,odak){
  if(st.duzen)duzenBitir();
  /* L3 B4-4: geri al sekme başına; sekme değişince silinmez (toast açık kalır, başka sekmeden de geri alınır) */
  st.i=n;st.acik=false;hataSil();sekmeYaz();govdeYaz();olcuYaz();tonYaz();not('');S.planlaYaz(st.tids[n]);ekYaz();
  if(odak){var b=$('#sekme-'+n);if(b)b.focus()}
}
function not(m,tur){var e=$('#cubuk-not');e.textContent=m||'';e.className='st-cubuk-not not'+(m&&tur?' not-'+tur:'')}

/* ---- L3: tek duyuru + Geri al toast'u + düzenleme izi ----
   Geri alınabilir işler (Kısalt/Uzat/Ton, kanca, elle düzenleme) kit ck.toast({eylem:'Geri al'}) ile bildirilir: toast kendi canlı bölgesiyle
   duyurur, aynı olay için #cubuk-not ya da S.durum yazılmaz. Eylemli toast kendiliğinden kapanmaz, Esc zincirindedir (kit). Geri al
   sekmeye bağlıdır (st.onceki[i]); aynı anda tek Geri al toast'u (yeni iş öncekini kapatır), yeni sonuç ve Temizle onu da kapatır. Kalıcı #li-geri düğmesi yok. */
var KALEM=[['path',{d:'M12 20h9'}],['path',{d:'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'}]];
var ONAY=[['path',{d:'m5 12 5 5L20 7'}]];
function duzenlendiMi(n){var x=st.ds[n];return !!x&&typeof st.ilk[n]==='string'&&x.text!==st.ilk[n]}
/* N2(b): seçili sekmenin metni sunucudaki taslaktan farklı mı (kuyruk taslağı sunucudan okur; elle değişiklik oraya gitmez) */
function sunucudanFarkli(n){var x=st.ds[n];return !!x&&typeof st.sunucu[n]==='string'&&x.text!==st.sunucu[n]}
function anlik(n){return {text:st.ds[n].text,ton:st.tonlar[n],tid:st.tids[n],sunucu:st.sunucu[n]}}
/* L14 N2(a): sekmenin metni değişince (elle düzenleme, Kısalt/Uzat/Ton, kanca, geri al) kabuğun son kaydı da güncellenir; sayfa yenilenince
   düzenlenmiş metin, refine'ın taslak kimliği ve "sunucudakinden farklı" bilgisi (kuyruk notu) geri gelir */
function kalici(n){var x=st.ds[n];if(x&&typeof S.sonMetin==='function')S.sonMetin(n,x.text,st.tids[n],st.sunucu[n])}
/* odaktaki öğe toast'un altında kalmasın (WCAG 2.4.11): toast bölgesinin kutusu yerleşim bitince (iki kare sonra; giriş
   animasyonu yalnız transform) ölçülür, öğe onunla yatayda çakışıp altına giriyorsa sayfa aradaki fark kadar kaydırılır */
var rAF=window.requestAnimationFrame||function(f){return setTimeout(f,16)};
function gorunurTut(a){
  var b=d.querySelector('.ck-toast-bolge');if(!a||a!==d.activeElement||!a.isConnected||!b||!b.querySelector('.ck-toast:not([data-cikis])'))return;
  if(a.tagName==='TEXTAREA')return; /* metin kadar uzayan alan toast'a sığdırılmaz; kaydırmak metnin başını ekrandan çıkarır */
  var tr=b.getBoundingClientRect(),ar=a.getBoundingClientRect(),fark=Math.ceil(ar.bottom+12-tr.top);
  if(tr.height&&fark>0&&ar.right>tr.left&&ar.left<tr.right)window.scrollBy(0,fark)}
function toastAc(o){var ck=window.ck,api=null;if(ck&&typeof ck.toast==='function')api=ck.toast(o);else S.toast(o.metin);
  var a=d.activeElement;if(api)rAF(function(){rAF(function(){if(a&&a!==d.body)gorunurTut(a);paylasTut()})});
  return api}
/* li2ux10 (DZ-9): bildirim Paylaş kartının düğmelerini örtüyorsa (genişlikten bağımsız, ölçülür) sayfa düğmeler bildirimin üstünde kalacak kadar kayar.
   Metnin başı üst çubuğun altına girecekse ya da metin düzenleniyorsa kaydırılmaz */
function paylasTut(){
  var b=d.querySelector('.ck-toast-bolge'),k=$('#li-yayin'),g=$('#li-govde'),u=d.querySelector('.st-ust');
  if(st.duzen||!b||!k||!g||!b.querySelector('.ck-toast:not([data-cikis])'))return;
  var tr=b.getBoundingClientRect(),fark=0;if(!tr.height)return;
  $$('a[href],button',k).forEach(function(e){var r=e.getBoundingClientRect();
    if(r.height&&r.top<tr.bottom&&r.bottom+8>tr.top&&r.left<tr.right&&r.right>tr.left)fark=Math.max(fark,Math.ceil(r.bottom+8-tr.top))});
  if(fark>0&&g.getBoundingClientRect().top-fark>=(u?u.getBoundingClientRect().bottom:0))window.scrollBy(0,fark)}
/* li2ux5: kalıcı kopyalama uyarısı Vazgeç ve Bitti'yi örtüyorsa toast çubuğun üstüne kalkar (--li-kh; toast kapanınca kendiliğinden biter) */
function khYukselt(api){
  var t=api&&api.el,a=$('#li-arac'),b=t&&t.closest&&t.closest('.ck-toast-bolge');if(!b||!a)return;
  var alt=b.getBoundingClientRect().bottom,r=a.getBoundingClientRect();
  if(r.top<alt+8&&r.bottom>alt-t.offsetHeight){t.style.setProperty('--li-kh',Math.ceil(alt+8-r.top)+'px');t.classList.add('li-kh')}}
/* sekme adı ("Hikâye"); bilinmeyen açıda boş (genel metin kullanılır) */
function sekmeAd(n){var x=st.ds[n];return x&&ACI[x.angle]||''}
function geriKapat(n){var t=st.gt[n];st.gt[n]=null;if(t&&t.kapat)t.kapat()}
function geriHepsiKapat(){for(var n=0;n<st.gt.length;n++)geriKapat(n);st.onceki=[];st.gt=[]}
/* aynı anda tek Geri al toast'u: yeni geri alınabilir iş (hangi sekmede olursa olsun) öncekini kapatır; geri al yalnız son işi döndürür.
   Anlık sekmeye bağlıdır (st.onceki[n]): sekme değişse de toast açık kalır ve doğru sekmeyi geri alır. */
function geriSun(n,once,metin,odak){
  for(var m=0;m<st.gt.length;m++){geriKapat(m);st.onceki[m]=null}
  st.onceki[n]=once;
  var api=toastAc({metin:metin,tur:'basari',eylem:T('Geri al','Undo'),eylemFn:function(){geriAl(n,api)},odakGeri:odak||null});
  st.gt[n]=api;
}
function geriAl(n,api){
  var o=st.onceki[n];if(!o||!st.ds[n]||st.gt[n]!==api)return;
  if(st.duzen)duzenBitir();
  /* kimlik değişmediyse (elle düzenleme, kanca) kayıt satırı ve hakem kutusu yeniden çizilmez: ikinci canlı bölge yazılmaz, odak kaybolmaz */
  var tidDegisti=st.tids[n]!==o.tid;
  st.ds[n].text=o.text;st.tonlar[n]=o.ton;st.tids[n]=o.tid;st.sunucu[n]=o.sunucu;st.onceki[n]=null;st.gt[n]=null;
  /* taslak kimliği eskiye dönmüş olabilir: medya başvurusu yeni duruma göre yeniden yazılır */
  if(tidDegisti)ekKaliciHepsi();
  kalici(n);
  if(n!==st.i)sec(n,false);else{st.acik=true;sekmeYaz();govdeYaz();olcuYaz();tonYaz();if(tidDegisti)S.planlaYaz(st.tids[n])}
  S.durum(T('Geri alındı.','Undone.'));
}

/* dokunmatik ekran: kısayol yerine basılı tutma söylenir (li2ux5 DZ-17) */
function kabaIsaret(){try{return !!window.matchMedia('(pointer:coarse)').matches}catch(e){return false}}
/* düzenleme: kartın içinde textarea; bitince karta geri döner. L1 B3-3: düğmede aria-pressed yok, yalnız etiket değişir (Düzenle ↔ Bitti) */
function duzenBasla(){
  var ta=$('#li-duzen'),g=$('#li-govde'),b=$('#li-duzenle');
  /* L3 B3-2: düzenleme öncesi anlık (Bitti/Esc'de metin değiştiyse "Değişikliğin … uygulandı · Geri al") */
  st.dzOnce=st.ds[st.i]?{n:st.i,o:anlik(st.i),ds:st.ds}:null;
  st.duzen=true;ta.value=metin();ta.hidden=false;g.hidden=true;b.lastChild.textContent=T('Bitti','Done');dzDugme(b,true);uzunAdYaz();
  /* li2ux5 DZ-11: imleç ve görünüm metnin başında açılır (tarayıcı imleci sona koyuyordu); uzun metin uyarısı sona götürür (uzunDuzenle) */
  boyDuz(ta);ta.focus({preventScroll:true});
  try{ta.setSelectionRange(0,0)}catch(e){}
  ta.scrollTop=0;dzBasaGetir(ta);
}
/* li2ux5 DZ-13: düzenlerken çubukta yalnız Vazgeç + Bitti (✓) kalır; Kopyala, Metni ayarla ve tepki satırı studyo-linkedin.css'te gizlenir */
function dzDugme(b,acik){
  var v=$('#li-vazgec'),s=b.querySelector?b.querySelector('svg.ikon'):null;
  if(v)v.hidden=!acik;
  if(s){s.textContent='';svgDoldur(s,acik?ONAY:KALEM)}
}
/* li2ux5 DZ-12: field-sizing:content olmayan tarayıcıda alanın boyu içeriğe göre buradan verilir (--li-dz-h) */
var DZ_BOY=!(window.CSS&&CSS.supports&&CSS.supports('field-sizing','content'));
function boyDuz(ta){
  if(!DZ_BOY||!ta||!ta.style||ta.hidden)return;
  var y=window.scrollY;ta.style.setProperty('--li-dz-h','auto');
  ta.style.setProperty('--li-dz-h',(ta.scrollHeight+ta.offsetHeight-ta.clientHeight)+'px');
  if(window.scrollY!==y)window.scrollTo(window.scrollX,y);
}
/* alanın başı üst çubuğun altında ya da ekranın alt yarısındaysa görünür alanın başına alınır */
function dzBasaGetir(ta){
  if(!ta.getBoundingClientRect||!ta.scrollIntoView)return;
  var u=ta.getBoundingClientRect().top,p=parseFloat(getComputedStyle(d.documentElement).scrollPaddingTop)||0;
  if(u<p||u>window.innerHeight/2)ta.scrollIntoView({block:'start'});
}
/* Vazgeç: düzenleme öncesi metin birebir geri gelir; bildirim yok, yalnız metin değiştiyse kısa duyuru */
function duzenVazgec(){
  var ta=$('#li-duzen'),on=st.dzOnce,b=$('#li-duzenle'),fark=!!on&&!!st.ds[st.i]&&ta.value!==String(on.o.text).replace(/\r\n?/g,'\n');
  duzenBitir(false,true);if(b)b.focus();
  if(fark)S.durum(T('Değişikliğinden vazgeçildi; önceki metin yerinde.','Your change was discarded; the previous text is back.'));
}
/* bildir: yalnız kullanıcı Bitti/Esc ile bitirdiğinde toast açılır; başka bir eylem (Kopyala, sekme, Kısalt…) düzenlemeyi sessizce bitirir */
function duzenBitir(bildir,vazgec){
  var ta=$('#li-duzen'),g=$('#li-govde'),b=$('#li-duzenle'),on=st.dzOnce;st.dzOnce=null;
  if(st.kh){if(st.kh.kapat)st.kh.kapat();st.kh=null}
  if(st.ds[st.i])st.ds[st.i].text=vazgec&&on&&on.ds===st.ds&&on.n===st.i?on.o.text:ta.value;
  st.duzen=false;ta.hidden=true;g.hidden=false;b.lastChild.textContent=T('Düzenle','Edit');dzDugme(b,false);
  st.acik=true;govdeYaz();olcuYaz();sekmeYaz();
  if(on&&on.ds===st.ds&&on.n===st.i)kalici(st.i);
  /* "uygulandı" (kaydedildi değil): elle değişiklik sayfa yenilenince ve kuyrukta kalmaz */
  if(bildir&&on&&on.n===st.i&&st.ds[st.i]&&st.ds[st.i].text!==on.o.text){var a=sekmeAd(st.i);
    geriSun(st.i,on.o,a?T('Değişikliğin '+a+' taslağına uygulandı.','Your change was applied to the '+a+' draft.'):T('Değişikliğin uygulandı.','Your change was applied.'),b)}
}

/* refine: üretim hakkı düşmez; gün içinde 9 düzenleme */
var RMESAJ={
  shorten:[T('Kısaltılıyor…','Shortening…'),T('Kısaltıldı.','Shortened.')],
  lengthen:[T('Uzatılıyor…','Lengthening…'),T('Uzatıldı.','Lengthened.')],
  tone:[T('Ton değiştiriliyor…','Changing the tone…'),T('Ton değişti.','Tone changed.')]
};
/* L3: Geri al toast'u hangi sekmeyi geri alacağını söyler ("Hikâye taslağı kısaltıldı."); açı adı yoksa kısa metin */
function rfBitti(op,n){var a=sekmeAd(n);if(!a)return RMESAJ[op][1];
  return op==='shorten'?T(a+' taslağı kısaltıldı.',a+' draft shortened.'):op==='lengthen'?T(a+' taslağı uzatıldı.',a+' draft lengthened.'):T(a+' taslağının tonu değişti.','Tone changed on the '+a+' draft.')}
/* Faz 11 C4: sunucu hatası (5xx ya da tanınmayan yanıt) metne "(Kod: 503)" ekler; ağ hatası (status yok) kodsuz */
function kodla(m,h){var H=window.ckHata,k=h&&h.status|0;if(!m||!(k>=500||(k>0&&(!h.kod||h.kod==='genel'))))return m;return H&&H.metin?H.metin(k,m):m+T(' (Kod: ',' (Code: ')+k+')'}
function refineHata(h){
  var k=h&&h.kod;
  if(k==='login_required')return S.DUVAR.giris.b;
  if(k==='trial_ended')return S.DUVAR.deneme.h+'.';
  if(k==='limit')return h.scope==='global'?S.DUVAR.global.b:S.SINIR;
  if(k==='bad_input'&&h.field==='text')return T('Metin düzenlenemedi; 1–3000 karakter olmalı.','The text couldn’t be edited; it must be 1–3,000 characters.');
  if(k==='bad_input'&&h.field==='anon')return T('Düzenleme için önce bugün bir taslak üret.','Write a draft today before editing.');
  if(k==='llm_busy')return T('Yoğunluk var, 1 dakika sonra dene.','It’s busy right now; try again in a minute.');
  if(k==='ag')return T('Bağlantı yok. İnternete bağlanınca yeniden dene.','No connection. Try again once you’re online.');
  if(k==='zaman')return T('Yanıt gelmedi. Biraz sonra yeniden dene.','No response came back. Try again a bit later.');
  if(k==='not_ready')return T('Araç henüz açılmadı.','The tool isn’t open yet.');
  return T('Bu sefer olmadı, yeniden dene. Hakkın düşmedi.','It didn’t work this time; try again. No credit used.');
}
/* Faz 5 C-2: devre dışı düğmenin görünür nedeni + aria-describedby (öteki kimlikler korunur) */
function dby(b,id,on){if(!b)return;var v=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});if(on)v.push(id);if(v.length)b.setAttribute('aria-describedby',v.join(' '));else b.removeAttribute('aria-describedby')}
function nedenP(id,sonra,metin,on){var e=document.getElementById(id);if(!e&&on&&sonra&&sonra.parentNode){e=document.createElement('p');e.id=id;e.className='ipucu st-neden';sonra.parentNode.insertBefore(e,sonra.nextSibling)}if(e){if(on)e.textContent=metin;e.hidden=!on}return e}
/* ---- L2: Kısalt/Uzat/Ton dürüst durumlar ----
   Tek satır (#li-arac-not, araç çubuğunun hemen altı): normalde "Düzenlemeler hakkından düşmez." (B4-7); kilitliyken görünür neden
   (N1 bugün taslak yok, B4-2 istek sürüyor). Üç araç bu satırı aria-describedby ile okur. Metin 3000'i aşınca satır gizlenir, neden
   tek uyarı kutusunda (#li-arac-durum, ck-uyari--uyari + "Düzenle"; B5-1). Refine hatası aynı kutuda (B4-3): yeniden denenebilirse
   ck-uyari--hata + ck-durum__kod + "Tekrar dene", sınır kodlarında --uyari eylemsiz. Kutuya rol verilmez: metin S.durum ile bir kez
   duyurulur. Meşgul düğmenin etiketi değişmez (kabuk K2); simgesi dönen yay olur, kardeşler aria-disabled. */
var ARAC_NOT=T('Düzenlemeler hakkından düşmez.','Edits don’t use credits.');
var GUN_NEDEN=T('Metni ayarla bugün bir taslak yazdıktan sonra açılır.','Adjust text opens once you’ve written a draft today.');
var MESGUL_NEDEN={
  shorten:T('Kısaltma sürüyor; bitince diğerlerini kullanabilirsin.','Shortening in progress; the others unlock when it’s done.'),
  lengthen:T('Uzatma sürüyor; bitince diğerlerini kullanabilirsin.','Lengthening in progress; the others unlock when it’s done.'),
  tone:T('Ton değişikliği sürüyor; bitince diğerlerini kullanabilirsin.','Tone change in progress; the others unlock when it’s done.')
};
var UZUN_NEDEN=T('3000 karakteri aşan metin otomatik kısaltılamaz; önce elle kısalt.','Text over 3,000 characters can’t be shortened automatically; shorten it by hand first.');
/* kilidin görünür nedeni (satır ya da kutu metni); kilit yoksa boş */
function kilitNeden(k){return k==='mesgul'?(MESGUL_NEDEN[st.mop]||MESGUL_NEDEN.shorten):k==='gun'?GUN_NEDEN:k==='uzun'?UZUN_NEDEN:''}
var DON=[['path',{d:'M21 12a9 9 0 1 1-6.2-8.56'}]];
function araclar(){return $$('#li-arac [data-op="shorten"],#li-arac [data-op="lengthen"],#li-ton')}
function kilitAl(){return SAF.aracKilit({mesgul:st.mesgul,n:Array.from(metin()).length,sinir:LI_MAX,son:S.depo('smc-son'),bugun:SAF.gunTR()})}
/* meşgul düğmenin simgesi dönen yaya döner; bitince eski parçalar geri konur (etiket hiç değişmez) */
function donSimge(b,on){var v=b&&b.querySelector('svg.ikon:not(.st-rf-ok)');if(!v)return;
  if(on){if(!v.liEski)v.liEski=Array.prototype.slice.call(v.childNodes);v.textContent='';svgDoldur(v,DON);v.classList.add('li-don')}
  else if(v.liEski){v.textContent='';v.liEski.forEach(function(c){v.appendChild(c)});v.liEski=null;v.classList.remove('li-don')}}
/* refine hatası seçili sekmeye aittir: sekme değişince, yeni sonuçta ve yeni istekte kalkar (uzun metin uyarısı aracYaz'ın) */
function hataSil(){var k=$('#li-arac-durum');if(k&&k.getAttribute('data-tur')==='hata')kutuBos()}
function kutuBos(){var k=$('#li-arac-durum');if(!k)return null;k.textContent='';k.className='li-arac-durum';k.removeAttribute('data-tur');k.hidden=true;return k}
/* kutu: tur uyari|hata, baslik, metin (id: araçların nedeni), kod, eylem {yazi, fn, birincil} */
function kutuYaz(o){var k=kutuBos();if(!k)return;
  k.className='li-arac-durum ck-uyari ck-uyari--'+o.tur;k.setAttribute('data-tur',o.ad);
  var g=el('div','ck-uyari__govde');
  if(o.baslik)g.appendChild(el('p','ck-uyari__baslik',o.baslik));
  var m=el('p','ck-uyari__metin',o.metin);m.id='li-arac-durum-metin';g.appendChild(m);
  if(o.kod)g.appendChild(el('p','ck-durum__kod',T('Kod: ','Code: ')+o.kod));
  if(o.eylem){var ey=el('div','ck-uyari__eylem'),b=el('button',o.eylem.birincil?'btn btn-ana':'btn btn-cizgi btn-kucuk',o.eylem.yazi);b.type='button';if(o.eylem.birincil)b.setAttribute('data-birincil','');b.setAttribute('data-arac-eylem',o.ad);b.addEventListener('click',o.eylem.fn);ey.appendChild(b);g.appendChild(ey)}
  k.appendChild(g);k.hidden=false}
/* düzenleme zaten açıkken aynı düğme yalnız kutuya götürür: adı da onu söyler */
function uzunAd(){return st.duzen?T('Metne dön','Back to text'):T('Düzenle','Edit')}
function uzunAdYaz(){var k=$('#li-arac-durum'),b=k&&k.getAttribute('data-tur')==='uzun'?k.querySelector('[data-arac-eylem]'):null;if(b&&b.textContent!==uzunAd())b.textContent=uzunAd()}
function uzunDuzenle(){if(!st.duzen)duzenBasla();var ta=$('#li-duzen');if(!ta)return;var n=ta.value.length;ta.focus({preventScroll:true});try{ta.setSelectionRange(n,n)}catch(e){}ta.scrollTop=ta.scrollHeight;
  /* metnin sonu ve altındaki karakter sayısı birlikte görünür */
  var o=$('#li-olcu');if(o&&o.scrollIntoView)o.scrollIntoView({block:'end'})}
function aracYaz(){
  var a=$('#li-arac');if(!a)return;
  var k=kilitAl(),n=Array.from(metin()).length,satir=$('#li-arac-not'),kutu=$('#li-arac-durum'),tur=kutu&&kutu.getAttribute('data-tur');
  if(k==='uzun'){
    /* yazarken her tuşta kutu yeniden kurulmaz (odak/eylem düğmesi korunur): yalnız sayı değişir */
    /* li2ux2 DZ-15/DZ-16: başlık farkı söyler (sınır alttaki cümlede); "Düzenle" bu durumda sayfanın birincilidir */
    var fark=n-LI_MAX,bas=T(olcuSayi(fark)+' karakter fazla',olcuSayi(fark)+(fark===1?' character over':' characters over'));
    if(tur==='uzun'){$('#li-arac-durum .ck-uyari__baslik').textContent=bas;uzunAdYaz()}
    else kutuYaz({ad:'uzun',tur:'uyari',baslik:bas,metin:UZUN_NEDEN,eylem:{yazi:uzunAd(),fn:uzunDuzenle,birincil:true}});
  }else if(tur==='uzun')kutuBos();
  if(satir){satir.hidden=k==='uzun';satir.textContent=k&&k!=='uzun'?kilitNeden(k):ARAC_NOT;satir.classList.toggle('st-neden',!!k&&k!=='uzun')}
  var hedef=k==='uzun'?'li-arac-durum-metin':'li-arac-not';
  araclar().forEach(function(b){dby(b,'li-arac-durum-metin',false);dby(b,'li-arac-not',false);dby(b,hedef,true);if(k)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')});
  $$('#li-tm [data-ton]').forEach(function(b){if(k)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')});
  /* L3: bu sekmede Kısalt/Uzat/Ton sürerken Düzenle kilitli (sonuç elle yazılanı ezmesin); neden araç satırında */
  var dz=$('#li-duzenle'),dk=!!st.mesgul&&st.rfI===st.i;
  if(dz){if(dk)dz.setAttribute('aria-disabled','true');else dz.removeAttribute('aria-disabled');dby(dz,'li-arac-not',dk)}
  a.setAttribute('aria-busy',k==='mesgul'?'true':'false');
}
function arMesgul(m,btn,op){
  if(st.mbtn){st.mbtn.removeAttribute('aria-busy');donSimge(st.mbtn,false)}
  st.mesgul=m;st.mop=m?op:null;st.mbtn=m?btn:null;
  if(m&&btn){btn.setAttribute('aria-busy','true');donSimge(btn,true)}
  aracYaz();
}
/* li2ux5 DZ-10: başlık hangi işin olmadığını söyler; alt cümle aynı kalır */
var RHATA={shorten:['Kısaltılamadı','Couldn’t shorten'],lengthen:['Uzatılamadı','Couldn’t lengthen'],tone:['Ton değiştirilemedi','Couldn’t change the tone']};
/* li2ux5: süren metin aracı bırakılır (Temizle, yeni üretim); geç gelen yanıt st.rfNo tutmadığı için ekrana yazılmaz */
function rfIptal(){st.rfNo++;st.rfI=null;if(st.mesgul)arMesgul(false)}
/* araç sonuç vermediyse sekme kendi taslak kimliğinde kalır (bırakılmış bir isteğin geç yanıtı araya yazmış olabilir) */
function kimlikGeri(n,once){if(st.tids[n]!==once.tid){st.tids[n]=once.tid;kopruYenile()}}
function rfHataGoster(h,op,ton,btn){
  var m=refineHata(h||{}),r=SAF.rfDurum(h),bas=RHATA[op]?T(RHATA[op][0],RHATA[op][1]):'';
  kutuYaz({ad:'hata',tur:r.tur,baslik:bas,metin:m,kod:r.kod,eylem:r.tekrar?{yazi:T('Yeniden dene','Try again'),fn:function(){if(btn&&btn.focus)btn.focus();refine(op,ton,btn)}}:null});
  not('');S.durum((bas?bas+'. ':'')+m);
}
function refine(op,ton,btn){
  if(st.mesgul||!st.ds[st.i])return;
  /* sekme açıkken gün dönmüş olabilir (akşam üretip sabah aynı sekme): araçlar henüz açık görünür; kilidi şimdi göster ve nedeni bir kez duyur */
  var kk=kilitAl();if(kk){aracYaz();S.durum(kilitNeden(kk));return}
  if(st.duzen)duzenBitir();
  var t=metin().trim();
  if(!t){not(T('Düzenlenecek metin yok.','There’s no text to edit.'),'hata');return}
  var q={anon:S.D.anon||'',op:op,text:t,lang:S.dil()};
  var a=st.ds[st.i].angle;if(ACI[a])q.angle=a;if(op==='tone')q.tone=ton;
  if(!q.anon){try{q.anon=localStorage.getItem('smc-anon')||''}catch(e){}}
  /* L3 B4-4: sonuç isteğin başladığı sekmeye yazılır (arada sekme değişse de); geri al anlığı o sekmenin */
  var n=st.i,once=anlik(n),no=++st.rfNo;st.rfI=n;
  kutuBos();not('');arMesgul(true,btn,op);S.durum(RMESAJ[op][0]);
  S.refine(q).then(function(r){
    if(no!==st.rfNo)return;
    st.rfI=null;arMesgul(false);
    if(!r.text){kimlikGeri(n,once);rfHataGoster({kod:'llm_fail'},op,ton,btn);return}
    /* bu sekmede düzenleme açıldıysa (otomatik kopya olmadı → metin seçili) sessizce kapanır; sonuç onun yerine yazılır */
    if(st.duzen&&n===st.i)duzenBitir();
    st.ds[n].text=r.text;if(op==='tone')st.tonlar[n]=ton;
    /* oturumlu refine yeni taslak kimliği yazar (taslakId): sunucudaki metin artık bu */
    if(st.tids[n]!==once.tid)st.sunucu[n]=r.text;
    kalici(n);
    if(n===st.i){st.acik=true;govdeYaz();olcuYaz();tonYaz()}
    sekmeYaz();
    /* tek duyuru: toast (kendi canlı bölgesi); #cubuk-not ve S.durum yazılmaz. Odak yalnız kaybolduysa düğmeye döner:
       kullanıcı başka sekmede yazıyorsa (düzenleme alanı) odak çalınmaz */
    var ak=d.activeElement;if(n===st.i&&btn&&btn.focus&&(!ak||ak===d.body||!ak.isConnected))btn.focus();
    geriSun(n,once,rfBitti(op,n),btn);
  },function(h){
    if(no!==st.rfNo)return;
    st.rfI=null;kimlikGeri(n,once);arMesgul(false);rfHataGoster(h,op,ton,btn)});
}
/* B4-5: Ton menüsü kit açılırı; seçili sekmenin tonu menüde ✓ + kalın (renk nötr, CSS). L9 B2-3: tetikleyici "Metni ayarla", değer yazmaz.
   Ton sekme başınadır (st.tonlar[i]); dokunulmamış sekme üretimdeki tonla kalır, geri al önceki tonu da geri koyar. */
function tonYaz(){var cur=st.tonlar[st.i]||(st.q&&st.q.tone)||'samimi';if(!TON[cur])cur='samimi';
  $$('#li-tm [data-ton]').forEach(function(b){b.setAttribute('aria-current',b.getAttribute('data-ton')===cur?'true':'false')})}

/* kanca: görsel için ilk cümle/satır (≤280) */
var kanca=SAF.kanca;

/* ---- Görselli: gönderi görseli (Pexels) ---- */
var IK={
  indir:[['path',{d:'M12 4v11M7 10l5 5 5-5M5 20h14'}]],
  baska:[['path',{d:'M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4'}]],
  kaldir:[['path',{d:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'}]],
  tekrar:[['path',{d:'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7'}]],
  geri:[['path',{d:'M9 14 4 9l5-5'}],['path',{d:'M4 9h10a6 6 0 0 1 0 12h-3'}]]
};
/* simge parçaları: [etiket, öznitelikler] listesi; innerHTML yerine createElementNS (CSP / html-enjeksiyon) */
function svgDoldur(v,liste){(liste||[]).forEach(function(p){var c=d.createElementNS('http://www.w3.org/2000/svg',p[0]);for(var k in p[1])c.setAttribute(k,p[1][k]);v.appendChild(c)})}
function gBtn(ad,yazi,sinif){
  var b=el('button','btn btn-kucuk '+(sinif||'btn-cizgi'));b.type='button';b.setAttribute('data-g',ad);
  var NS='http://www.w3.org/2000/svg',v=d.createElementNS(NS,'svg');v.setAttribute('class','ikon');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');v.setAttribute('focusable','false');
  svgDoldur(v,IK[ad]);b.appendChild(v);b.appendChild(el('span',null,yazi));return b;
}
function gIptal(){g.no++;if(g.ac)try{g.ac.abort()}catch(e){}g.ac=null}
function gSifir(){gIptal();g.konu='';g.tek=false;g.ds=[];g.i=0;g.foto=null;g.dr='';g.hata='';g.kod='';g.kapsam='';g.kirik=0;gYaz()}
function gAlt(f){return f&&f.alt?String(f.alt).slice(0,200):T('Gönderi görseli (Pexels stok fotoğrafı)','Post image (Pexels stock photo)')}
function gSrc(f){var s=f&&f.src;return s&&(s.large||s.large2x||s.medium)||S.stokSrc(f)}
/* alanı yaz; odak: işlem sonrası odaklanacak düğme (data-g) */
function gYaz(odak){kopruYenile();
  var fg=$('#li-gorsel-alan'),alt=$('#li-gorsel-alt');if(!fg||!alt)return;
  var ic=alt.contains(d.activeElement);
  fg.textContent='';alt.textContent='';fg.hidden=true;alt.hidden=true;fg.removeAttribute('aria-busy');
  if(!g.dr)return;
  if(g.dr==='yuk'){
    var sk=el('span','isk li-gorsel-isk');sk.setAttribute('aria-hidden','true');fg.appendChild(sk);fg.setAttribute('aria-busy','true');fg.hidden=false;
    alt.appendChild(el('p','li-gorsel-bilgi',T('Pexels’ten gönderi görseli aranıyor…','Finding a post image on Pexels…')));alt.hidden=false;
    if(ic)alt.focus();return;
  }
  if(g.dr==='hazir'&&g.foto){
    var f=g.foto,im=d.createElement('img');im.alt=gAlt(f);im.decoding='async';
    if(f.width&&f.height){im.width=f.width;im.height=f.height}
    /* gösterilen görsel kırıldı: Pro'da sıradaki foto (çağrısız), değilse hata + Tekrar dene */
    im.addEventListener('error',function(){if(g.foto!==f||g.dr!=='hazir')return;
      if(!g.tek&&g.ds.length>1&&++g.kirik<g.ds.length){g.i=(g.i+1)%g.ds.length;gIptal();gHarca(g.no);S.durum(T('Görsel yüklenemedi; başka fotoğraf deneniyor.','The image didn’t load; trying another photo.'));return}
      gImgHata()});
    im.src=gSrc(f);fg.appendChild(im);fg.hidden=false;
    alt.appendChild(S.stokKunye(f));
    var ar=el('div','st-arac li-gorsel-arac');
    ar.appendChild(gBtn('indir',T('Görseli indir','Download image')));
    if(!g.tek&&g.ds.length>1)ar.appendChild(gBtn('baska',T('Başka görsel','Another image')));
    ar.appendChild(gBtn('kaldir',T('Kaldır','Remove'),'btn-hafif li-gorsel-kaldir'));
    alt.appendChild(ar);
    if(g.tek)alt.appendChild(el('p','li-gorsel-bilgi',T('Deneme görselin bu gönderide kullanıldı. Pro’da sınırsız görsel ve “Başka görsel” var.','Your trial image is used in this post. Pro has unlimited images and “Another image”.')));
    alt.hidden=false;
  }else if(g.dr==='hata'){
    var p=el('p','not not-uyari li-gorsel-not',T('Görsel eklenemedi: ','No image was added: ')+(g.hata||S.stokHataMetni({}))+' '+T('Gönderi metni hazır.','Your post text is ready.'));
    alt.appendChild(p);
    if(gTekrarVar()){var a2=el('div','st-arac li-gorsel-arac');a2.appendChild(gBtn('tekrar',T('Yeniden dene','Try again')));alt.appendChild(a2)}
    alt.hidden=false;
  }else if(g.dr==='kaldir'){
    var a3=el('div','st-arac li-gorsel-arac');a3.appendChild(el('span','li-gorsel-bilgi',T('Görsel kaldırıldı.','Image removed.')));a3.appendChild(gBtn('geri',T('Geri ekle','Add it back'),'btn-hafif'));alt.appendChild(a3);alt.hidden=false;
  }
  var hb=odak?$('[data-g="'+odak+'"]',alt):null;
  if(hb)hb.focus();else if(ic){var ilk=$('button',alt);(ilk||alt).focus()}
}
/* plan/boş/kapalı ya da günlük kişi limitinde (yarın yenilenir) tekrar denemenin anlamı yok; genel yoğunlukta (global) var */
function gTekrarVar(){
  if(g.kod==='plan'||g.kod==='bos'||g.kod==='bad_input'||g.kod==='not_ready'||g.kod==='login_required')return false;
  if(g.kod==='limit'&&g.kapsam!=='global')return false;
  if(g.ds.length)return true;
  var x=S.stokDurum();return x==='acik'||x==='deneme';
}
/* yeni iş: tek arama → (deneme ise) hakkı harca → göster */
function gBasla(konu){
  gIptal();
  var no=g.no,ac=window.AbortController?new AbortController():null;g.ac=ac;
  g.konu=konu;g.tek=S.stokDurum()==='deneme';g.ds=[];g.i=0;g.foto=null;g.dr='yuk';g.hata='';g.kod='';g.kapsam='';g.kirik=0;gYaz();
  S.stokOtomatik(konu,{yon:'landscape',ac:ac}).then(function(r){
    if(no!==g.no)return;g.ac=null;
    var a=r&&r.photos||[];
    if(!a.length){g.dr='hata';g.hata=r&&r.hata?kodla(r.hata,r):'';g.kod=r&&r.kod||'genel';g.kapsam=r&&r.scope||'';gYaz();S.durum(T('Görsel eklenemedi.','No image was added.'));return}
    g.ds=g.tek?a.slice(0,1):a;g.i=0;gHarca(no);
  });
}
function gImgHata(odak){g.dr='hata';g.kod='img';g.hata=T('Görsel yüklenemedi.','The image couldn’t load.');gYaz(odak?'tekrar':null);S.durum(T('Görsel eklenemedi.','No image was added.'))}
/* önce görsel yüklenir (yüklenemezse hak harcanmaz; Pro'da sıradaki foto denenir), sonra deneme hakkı harcanır.
   Aynı fotoğraf ikinci kez harcanmaz (S.stokHarca id belleği). odak yalnız kullanıcı tetiklediyse verilir. */
function gHarca(no,odak,den){
  var f=g.ds[g.i];if(!f)return;den=den||0;
  g.dr='yuk';gYaz();
  var im=new Image();
  im.onload=function(){
    if(no!==g.no)return;
    /* hak harcama yoldayken Görselsiz iptal etmez (hak gider, görsel gelmezdi) */
    g.harciyor=true;
    S.stokHarca(f).then(function(ok){
      g.harciyor=false;
      if(no!==g.no)return;
      if(!ok){g.dr='hata';g.hata=S.stokHarcaHata();g.kod=S.stokDurum()==='kilit'?'plan':'harca';gYaz(odak?'tekrar':null);S.durum(T('Görsel eklenemedi.','No image was added.'));return}
      g.foto=f;g.dr='hazir';gYaz(odak);S.sonGuncelle();S.durum(T('Gönderi görseli eklendi.','Post image added.'));
    });
  };
  im.onerror=function(){
    if(no!==g.no)return;
    if(!g.tek&&den+1<g.ds.length){g.i=(g.i+1)%g.ds.length;gHarca(no,odak,den+1);return}
    gImgHata(odak);
  };
  im.src=gSrc(f);
}
function gTekrar(){
  if(g.ds.length){
    gIptal();
    /* Pro'da kırık görsel yerine sıradaki foto */
    if(g.kod==='img'&&!g.tek&&g.ds.length>1)g.i=(g.i+1)%g.ds.length;
    gHarca(g.no,'indir');return;
  }
  if(g.konu)gBasla(g.konu);
}
function gBaska(){
  if(g.tek||g.ds.length<2)return;
  g.i=(g.i+1)%g.ds.length;g.foto=g.ds[g.i];g.dr='hazir';gYaz('baska');S.sonGuncelle();
  S.durum(T('Başka görsel gösteriliyor ('+(g.i+1)+' / '+g.ds.length+').','Showing another image ('+(g.i+1)+' of '+g.ds.length+').'));
}
/* ---- B: son sonuç — yalnız yerleşmiş görsel saklanır (worker mediaIn: src images.pexels.com, url pexels.com sayfası) ---- */
function kisa(x,n){return String(x==null?'':x).slice(0,n)}
function fotoKisa(f){
  if(!f)return null;var id=Number(f.id),src=gSrc(f);
  if(!(id>0)||typeof src!=='string'||!PX_IMG.test(src))return null;
  var o={id:id,src:src,w:f.width>0?Math.round(f.width):0,h:f.height>0?Math.round(f.height):0,alt:kisa(f.alt,120),photographer:kisa(f.photographer,80)};
  if(typeof f.url==='string'&&PX_SAY.test(f.url))o.url=f.url;
  if(typeof f.photographer_url==='string'&&PX_SAY.test(f.photographer_url))o.photographer_url=f.photographer_url;
  return o;
}
function fotoAc(o){
  if(!o||typeof o!=='object')return null;var id=Number(o.id),s=o.src;
  if(!(id>0)||typeof s!=='string'||!PX_IMG.test(s))return null;
  return {id:id,src:{large2x:s,large:s,medium:s},width:Number(o.w)||0,height:Number(o.h)||0,alt:kisa(o.alt,120),photographer:kisa(o.photographer,80),
    url:typeof o.url==='string'&&PX_SAY.test(o.url)?o.url:'',photographer_url:typeof o.photographer_url==='string'&&PX_SAY.test(o.photographer_url)?o.photographer_url:''};
}
function sonAl(){
  var o=null,f=(g.dr==='hazir'||g.dr==='kaldir')&&g.foto?fotoKisa(g.foto):null;
  if(f)o={photos:[f],li:{tek:!!g.tek,kaldir:g.dr==='kaldir'}};
  if(st.ek.some(function(e){return !!e})){o=o||{};o.ek=st.ek.map(function(e){return e||null})}
  return o;
}
function sonVer(m){
  var b=m&&m.li,f=b&&Array.isArray(m.photos)?fotoAc(m.photos[0]):null;
  if(f){gIptal();g.konu='';g.ds=[f];g.i=0;g.foto=f;g.dr=b.kaldir?'kaldir':'hazir';g.tek=!!b.tek;g.hata='';g.kod='';g.kapsam='';g.kirik=0;gYaz()}
  ekGeriAl(m);sekmeYaz();ekYaz();ekDonenUygula();
}
/* indir: canvas → JPG; CORS/çizim olmazsa görsel yeni sekmede açılır */
function gIndir(b){
  var f=g.foto;if(!f||b.getAttribute('aria-busy')==='true')return;
  var s=f.src||{},src=s.large2x||s.large||S.stokSrc(f),ad=(EN?'linkedin-image-':'linkedin-gorsel-')+String(f.id).replace(/[^\w-]/g,'')+'.jpg';
  b.setAttribute('aria-busy','true');
  var son=false;/* onload/onerror/toBlob yalnız bir kez sonuçlansın */
  function bitti(){son=true;b.removeAttribute('aria-busy')}
  function yedek(){
    if(son)return;bitti();try{window.open(src,'_blank','noopener')}catch(e){}
    var n=$('#cubuk-not');n.textContent='';n.className='st-cubuk-not not not-uyari';
    n.appendChild(d.createTextNode(T('Görsel doğrudan indirilemedi; yeni sekmede açtık, oradan kaydet. Açılmadıysa: ','The image couldn’t be downloaded directly; we opened it in a new tab, save it from there. If it didn’t open: ')));
    var a=el('a',null,T('görseli aç','open the image'));a.href=src;a.target='_blank';a.rel='noopener noreferrer';n.appendChild(a);
  }
  var im=new Image();im.crossOrigin='anonymous';
  im.onload=function(){
    if(son)return;
    try{
      var c=d.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);
      c.toBlob(function(bl){
        if(son)return;if(!bl){yedek();return}
        var u=URL.createObjectURL(bl),a=d.createElement('a');a.href=u;a.download=ad;a.hidden=true;d.body.appendChild(a);a.click();d.body.removeChild(a);
        setTimeout(function(){URL.revokeObjectURL(u)},4000);bitti();
        not(T('Görsel indirildi. LinkedIn’de gönderiye ekle; künyeyi istersen metne yaz.','Image downloaded. Add it to your LinkedIn post; you can add the credit to the text.'),'ok');
      },'image/jpeg',0.92);
    }catch(e){yedek()}
  };
  im.onerror=yedek;im.src=src;
}
function gKur(){
  var fs=$('#gorsel-secim');
  /* eski kabuk önbellekte kalırsa sayfa yine kurulsun (görsel seçeneği çalışmaz) */
  if(fs&&typeof S.gorselSecim==='function')secim=S.gorselSecim(fs,{anahtar:'smc-gorsel-linkedin',sade:true,birim:T('gönderi görseli','post images'),degis:function(t){
    if(t!=='yok')return;
    /* üretim sürerken Görselsiz seçildi: bu istekte görsel aranmaz; arama/yükleme sürüyorsa iptal */
    if(gIs)gIs.gorselli=false;
    if(g.dr==='yuk'&&!g.harciyor){gSifir();S.durum(T('Görsel araması durduruldu.','Image search stopped.'))}
  }});
  var alt=$('#li-gorsel-alt');if(!alt)return;
  alt.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('[data-g]'):null;if(!b)return;
    var k=b.getAttribute('data-g');
    if(k==='indir')gIndir(b);
    else if(k==='baska')gBaska();
    else if(k==='kaldir'){g.dr='kaldir';not('');gYaz('geri');S.sonGuncelle();S.durum(T('Görsel kaldırıldı.','Image removed.'))}
    else if(k==='geri'&&g.foto){g.dr='hazir';gYaz('kaldir');S.sonGuncelle();S.durum(T('Görsel geri eklendi.','Image added back.'))}
    else if(k==='tekrar')gTekrar();
  });
}

/* ---- Medya eki: gönderiye karusel (görseller/PDF) ya da video (05.12) ----
   Dosya yalnız bu tarayıcıda durur: IndexedDB 'smc-ek' › 'dosya' ({id,tur,kaynak,ad,mime,boyut,dosya|kareler,en,boy,sure,sayfa,ts,taslak,sahip}).
   Taslakla bağı küçük bir başvurudur (st.ek[sekme]); son sonuçla (sonAl/sonVer) ve taslak kimliği varsa
   studyo-medya-<id>.ek içinde saklanır. Sunucuya ve LinkedIn'e hiçbir dosya gitmez; kullanıcı indirip LinkedIn'de kendi ekler.
   Saklama: 3 gün, en çok 12 kayıt / ~1,5 GB; başka hesabın kaydı süpürülür. Kurgu sayfasından dönüş: ?ek=<id> + 'studyo-li-donus' işareti. */
var EK_DB='smc-ek',EK_DEPO='dosya',EK_GUN=3*864e5,EK_MAX=12,EK_TOPLAM=1500*1048576,EK_KARE=30,DONUS='studyo-li-donus',DONUS_SAAT=6*36e5,TASLAK_RE=/^[1-9]\d{0,14}$/;
var ek={no:0,url:[],kar:0,karId:null,bellek:{},dlgUrl:[],lno:0,donen:null,mesgul:false,kutu:null,nesil:0,tumu:false};
var EIK={
  video:[['rect',{x:'3',y:'5',width:'18',height:'14',rx:'2'}],['path',{d:'m10 9 5 3-5 3z'}]],
  karusel:[['rect',{x:'7',y:'3',width:'14',height:'14',rx:'2'}],['path',{d:'M3 8v11a2 2 0 0 0 2 2h11'}]],
  belge:[['path',{d:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z'}],['path',{d:'M14 3v5h5M9 13h6M9 17h6'}]],
  sol:[['path',{d:'m15 6-6 6 6 6'}]],sag:[['path',{d:'m9 6 6 6-6 6'}]],degis:IK.baska,tamam:[['path',{d:'m5 12.5 4.5 4.5L19 7.5'}]]
};
function eIkon(ad){var NS='http://www.w3.org/2000/svg',v=d.createElementNS(NS,'svg');v.setAttribute('class','ikon');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');v.setAttribute('focusable','false');svgDoldur(v,EIK[ad]||IK[ad]);return v}
function eBtn(ne,yazi,sinif,ikonAd){var b=el('button','btn btn-kucuk '+(sinif||'btn-cizgi'));b.type='button';b.setAttribute('data-ek',ne);b.appendChild(eIkon(ikonAd||ne));b.appendChild(el('span',null,yazi));return b}
function ekSahip(){return S.depo('smc-yerel-sahip')||''}
function ekBenim(k){return !k.sahip||k.sahip===ekSahip()}
function ekGecerli(k){
  if(!k||typeof k!=='object'||!SAF.ekIdGecerli(k.id)||typeof k.ts!=='number')return false;
  if(k.tur==='karusel')return Array.isArray(k.kareler)&&k.kareler.length>0&&k.kareler.length<=EK_KARE&&k.kareler.every(function(b){return b instanceof Blob});
  return (k.tur==='video'||k.tur==='belge'||k.tur==='gorsel')&&k.dosya instanceof Blob;
}
/* 'gorsel' (Yayınla kartının “Yayın kuyruğunda aç”ı tek slaytı böyle yazar) burada tek kareli karusel gibi işlenir: etiket “Görsel”,
   gönderide görsel olarak gider. Depodaki kayıt değişmez; yalnız sayfadaki görünümü çevrilir. */
function ekNorm(k){
  if(!k||k.tur!=='gorsel')return k;
  var o={};Object.keys(k).forEach(function(x){if(x!=='dosya')o[x]=k[x]});
  o.tur='karusel';o.kareler=[k.dosya];o.sayfa=1;o.mime=k.dosya.type||k.mime||'image/png';return o;
}
function taslakNo(id){return id!=null&&TASLAK_RE.test(String(id))?String(id):null}

/* IndexedDB: her iş kendi bağlantısını açıp kapatır (sekmeler arası sürüm kilidi kalmasın) */
function ekDb(){return new Promise(function(ok,red){
  var r;try{r=indexedDB.open(EK_DB,1)}catch(e){red(e);return}
  r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains(EK_DEPO))db.createObjectStore(EK_DEPO,{keyPath:'id'})};
  r.onsuccess=function(){ok(r.result)};r.onerror=function(){red(r.error||new Error('idb'))};r.onblocked=function(){red(new Error('idb_blocked'))};
})}
function ekIs(mod,fn){return ekDb().then(function(db){return new Promise(function(ok,red){
  var son,tx;
  try{tx=db.transaction(EK_DEPO,mod);var q=fn(tx.objectStore(EK_DEPO));if(q)q.onsuccess=function(){son=q.result}}catch(e){db.close();red(e);return}
  tx.oncomplete=function(){db.close();ok(son)};tx.onerror=tx.onabort=function(){db.close();red(tx.error||new Error('idb_tx'))};
})})}
function ekOku(id){return ekIs('readonly',function(s){return s.get(id)})}
function ekHepsi(){return ekIs('readonly',function(s){return s.getAll()}).then(function(a){return a||[]})}
function ekKoy(k){return ekIs('readwrite',function(s){s.put(k)})}
function ekSilDb(id){return ekIs('readwrite',function(s){s.delete(id)})}
function ekKullanilan(){var o={};st.ek.forEach(function(e){if(e)o[e.id]=1});return o}
/* süpürge: bozuk, başka hesaba ait, süresi dolmuş ve sınırı aşan kayıtlar silinir; ekranda ekli olan hiç silinmez */
function ekSupur(){return ekHepsi().then(function(a){
  var sil=[],kal=[],sah=ekSahip(),kul=ekKullanilan(),simdi=Date.now();
  a.forEach(function(k){
    if(!ekGecerli(k)){if(k&&k.id!=null)sil.push(k.id);return}
    if(k.sahip&&sah&&k.sahip!==sah){sil.push(k.id);return}
    if(!kul[k.id]&&(simdi-k.ts>EK_GUN||k.ts-simdi>6e4)){sil.push(k.id);return}
    kal.push(k);
  });
  kal.sort(function(x,y){return y.ts-x.ts});
  var top=0,say=0,son=[];
  kal.forEach(function(k){var b=Number(k.boyut)||0;if(kul[k.id]||(say<EK_MAX&&top+b<=EK_TOPLAM)){say++;top+=b;son.push(k)}else sil.push(k.id)});
  if(!sil.length)return son;
  return ekIs('readwrite',function(s){sil.forEach(function(id){s.delete(id)})}).then(function(){return son},function(){return son});
})}
function ekListe(){return ekSupur().then(function(a){return a.filter(ekBenim).map(ekNorm)},function(){return []}).then(function(a){
  var v={};a.forEach(function(k){v[k.id]=1});Object.keys(ek.bellek).forEach(function(id){if(!v[id])a.push(ek.bellek[id])});
  return a.sort(function(x,y){return y.ts-x.ts});
})}
function ekGetir(id){
  if(ek.bellek[id])return Promise.resolve(ek.bellek[id]);
  return ekOku(id).then(function(k){return ekGecerli(k)&&ekBenim(k)?ekNorm(k):null},function(){return null});
}
function ekSakla(k){return ekKoy(k).then(function(){return true},function(){ek.bellek[k.id]=k;return false})}

/* L7 C7-3 (sözlük §2.9): Karusel (2+ görsel) / Görsel (1) / PDF belge / Video */
function ekTurAd(e){return e.tur==='video'?'Video':e.tur==='belge'?T('PDF belge','PDF document'):Number(e.sayfa)===1?T('Görsel','Image'):T('Karusel','Carousel')}
/* cümle öznesi: etikette "PDF belge", cümlede doğal iyelik "PDF belgesi" ("PDF belgesi gönderiye eklendi.") */
function ekTurOzne(e){return e.tur==='belge'?T('PDF belgesi','PDF document'):ekTurAd(e)}
/* tek duyuruya uyarı sayısı: kutu sessiz belirir, ekran okuyucu ekleme duyurusunda kaç uyarı olduğunu duyar */
function uyariSayMetin(n){return n>0?T(' Göz atman gereken '+n+' uyarı var.',n===1?' There is 1 warning to check.':' There are '+n+' warnings to check.'):''}
function ekOzet(e){
  var p=[ekTurAd(e)];
  if(e.tur==='video'){var s=SAF.sureMetin(e.sure);if(s)p.push(s)}
  else if(e.sayfa>0&&!(e.tur==='karusel'&&e.sayfa===1))p.push(e.tur==='belge'?T(e.sayfa+' sayfa',e.sayfa+(e.sayfa===1?' page':' pages')):T(e.sayfa+' görsel',e.sayfa+(e.sayfa===1?' image':' images')));
  if(e.en>0&&e.boy>0)p.push(e.en+'×'+e.boy);
  var b=SAF.boyutMetin(e.boyut,EN);if(b)p.push(b);
  return p.join(' · ');
}
function ekBasvuruYap(k){return SAF.ekBasvuru({id:k.id,tur:k.tur,ad:k.ad,mime:k.mime,boyut:k.boyut,sure:k.sure,sayfa:k.tur==='karusel'?k.kareler.length:k.sayfa,en:k.en,boy:k.boy,kaynak:k.kaynak})}
/* LinkedIn sınırları: yol gösterici uyarılar (API ile doğrulanmış değil; LinkedIn değiştirebilir) */
var KURAL={
  'video-webm':T('WebM: LinkedIn MP4 ister. Otomatik paylaşımda bu video gitmez, yalnız metin gider.','WebM: LinkedIn expects MP4. With auto-post this video isn’t sent; only the text goes.'),
  'video-mov':T('MOV: LinkedIn MP4 ister. Otomatik paylaşımda bu video gitmez, yalnız metin gider.','MOV: LinkedIn expects MP4. With auto-post this video isn’t sent; only the text goes.'),
  'video-buyuk':T('Video oldukça büyük. LinkedIn çok büyük videoları kabul etmeyebilir; yüklenmezse kısalt ya da sıkıştır.','This video is quite large. LinkedIn may not accept very large videos; if it won’t upload, shorten or compress it.'),
  'video-kisa':T('Video 3 saniyeden kısa; LinkedIn çok kısa videoları kabul etmeyebilir.','The video is under 3 seconds; LinkedIn may not accept very short videos.'),
  'video-uzun':T('Video 30 dakikadan uzun; LinkedIn’e yüklerken sorun çıkabilir.','The video is over 30 minutes; uploading it to LinkedIn may fail.'),
  'belge-buyuk':T('Dosya 100 MB’tan büyük; LinkedIn belge olarak kabul etmeyebilir.','The file is over 100 MB; LinkedIn may not accept it as a document.'),
  'belge-sayfa':T('300’den fazla sayfa var; LinkedIn belgelerde genelde 300 sayfaya kadar izin verir.','There are more than 300 pages; LinkedIn usually allows up to 300 pages in a document.')
  /* 'karusel-tek' gösterilmez (L7 C7-3): tür adı zaten "Görsel" diyor; kod SAF.ekKural'da kalır */
};
/* L7 C7-5: rehber uyarıları tek ck-uyari--uyari kutusunda (kırmızı değil, engellemez); birden çoksa liste. Rol yok: ek çizilirken
   kendiliğinden belirir, ekleme duyurusu ayrıca yapılır (tek duyuru). */
function kuralSatir(e){return SAF.ekKural(e).map(function(k){return KURAL[k]}).filter(Boolean)}
/* li2ux6 DZ-21: ekli medyada kutunun başlığı (ne oldu) ve çaresi (eylem) de olur; ikisi verilmezse kutu eski biçiminde */
function uyariKutu(satirlar,baslik,eylem){if(!satirlar||!satirlar.length)return null;
  var k=el('div','ck-uyari ck-uyari--uyari li-ek-uyari'),g=el('div','ck-uyari__govde');
  if(baslik)g.appendChild(el('p','ck-uyari__baslik',baslik));
  if(satirlar.length===1)g.appendChild(el('p','ck-uyari__metin',satirlar[0]));
  else{var ul=el('ul','ck-uyari__metin li-ek-uyari-liste');satirlar.forEach(function(x){ul.appendChild(el('li',null,x))});g.appendChild(ul)}
  if(eylem){var ey=el('div','ck-uyari__eylem');ey.appendChild(eylem);g.appendChild(ey)}
  k.appendChild(g);return k}

/* ---- L8 O13 ortak medya satırı: Medya ekle penceresi (#li-ek-liste) ve Kendi medyan (#li-mk-liste) aynı bileşen ----
   48 px kare küçük resim (görsel/karusel ilk kare, video ilk kare #t=0.1, PDF simgesi), ad, "tür · süre/sayfa · boyut" (SAF.medyaMeta);
   işaretli satırda ✓ + nötr ck-rozet (pencerede "Ekli" + aria-current, Kendi medyan'da "Seçili" + aria-pressed). İlk 4 satır görünür,
   fazlası "Tümünü göster (n)" ile açılır; işaretli satır ilk 4'ün dışındaysa liste açık gelir. */
var MEDYA_ILK=4,MEDYA_ILK_DAR=2,DAR=window.matchMedia?window.matchMedia('(max-width:1023px)'):null;
function medyaAd(k){var e=ekBasvuruYap(k);return e&&e.ad||ekTurAd(e||{tur:k.tur,sayfa:k.sayfa})}
function medyaKucuk(k,dizi){
  var kc=el('span','li-medya-kucuk');
  if(k.tur==='karusel'&&k.kareler&&k.kareler[0]){var im=d.createElement('img');im.src=mkUrl(dizi,k.kareler[0]);im.alt='';im.decoding='async';im.width=48;im.height=48;kc.appendChild(im)}
  else if(k.tur==='video'&&k.dosya){
    /* simge altta kalır: kare çizilmezse (iOS Safari preload=metadata, error olayı gelmeyebilir) kutu boş görünmez; kare gelince üstünü örter */
    var v=d.createElement('video');v.muted=true;v.preload='metadata';v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.tabIndex=-1;
    v.addEventListener('error',function(){if(v.parentNode)v.parentNode.removeChild(v)});
    v.src=mkUrl(dizi,k.dosya)+'#t=0.1';kc.appendChild(eIkon('video'));kc.appendChild(v);
  }else kc.appendChild(eIkon(k.tur==='video'?'video':'belge'));
  return kc;
}
/* o: {veri: 'data-ek-id' | 'data-mk-id', rozet, dizi (nesne URL'leri), gizli (işaret adı aria-pressed söylüyorsa erişilebilir addan çıkar)} */
function medyaSatir(k,o){
  var e=ekBasvuruYap(k)||{id:k.id,tur:k.tur,ad:'',sayfa:0,boyut:0,sure:0},li=el('li','li-medya-satir'),b=el('button','li-medya-sec'),y=el('span','li-medya-yazi'),
    i=el('span','ck-rozet li-medya-isaret');
  b.type='button';b.setAttribute(o.veri,k.id);
  b.appendChild(medyaKucuk(k,o.dizi));
  y.appendChild(el('b',null,e.ad||ekTurAd(e)));y.appendChild(el('span',null,SAF.medyaMeta(e,EN)));b.appendChild(y);
  i.appendChild(eIkon('tamam'));i.appendChild(el('span',null,o.rozet));if(o.gizli)i.setAttribute('aria-hidden','true');b.appendChild(i);
  li.appendChild(b);return li;
}
/* ilk MEDYA_ILK satır + "Tümünü göster (n)": başlık satırının sağında (.li-medya-bas; ek satır yüksekliği yok), yoksa kurulur */
/* li2ux1: formdaki liste (#li-mk-liste) ≤1023'te 2 satır: birincil düğme listenin altında kaybolmasın; pencere listesi hep 4 */
function medyaIlk(ul){return ul.id==='li-mk-liste'&&DAR&&DAR.matches?MEDYA_ILK_DAR:MEDYA_ILK}
function tumuYaz(ul,id,acik){
  var l=Array.prototype.slice.call(ul.children),ilk=SAF.medyaGorunen(l.length,medyaIlk(ul)),fazla=l.length>ilk,b=d.getElementById(id);
  if(!acik&&fazla)acik=l.slice(ilk).some(function(x){return !!x.querySelector('[aria-current="true"],[aria-pressed="true"]')||x.contains(d.activeElement)});
  l.forEach(function(x,n){x.hidden=!acik&&n>=ilk});
  if(!b&&fazla&&!acik){b=el('button','btn btn-hafif btn-kucuk li-medya-tumu');b.type='button';b.id=id;b.setAttribute('aria-controls',ul.id);var bas=ul.previousElementSibling;if(bas&&bas.classList.contains('li-medya-bas'))bas.appendChild(b);else ul.parentNode.insertBefore(b,ul.nextSibling)}
  if(b){b.textContent=T('Tümünü göster ('+l.length+')','Show all ('+l.length+')');b.hidden=!fazla||acik}
}
/* açılınca odak ilk yeni satıra geçer (düğme gizlenir, odak kaybolmaz); pencere kapanınca ilk 4'e döner */
function tumuGoster(b){
  var ul=d.getElementById(b.getAttribute('aria-controls'));if(!ul)return;
  if(ul.id==='li-ek-liste')ek.tumu=true;else mk.tumu=true;
  var f=Array.prototype.filter.call(ul.children,function(x){return x.hidden})[0];f=f&&f.querySelector('button');
  tumuYaz(ul,b.id,true);if(f)f.focus();
}

/* önizleme: LinkedIn kartının içinde, metnin altında */
function ekUrl(b){var u=URL.createObjectURL(b);ek.url.push(u);return u}
function ekUrlBirak(){ek.url.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});ek.url=[]}
function ekYaz(odak){kopruYenile();
  var alan=$('#li-ek-alan'),alt=$('#li-ek-alt'),pn=$('#li-panel'),ekle=$('#li-ek-ekle');if(!alan||!alt)return;
  var ekli=st.ek[st.i]||null,no=++ek.no,ic=alt.contains(d.activeElement)||alan.contains(d.activeElement);
  ekUrlBirak();alan.textContent='';alan.classList.remove('li-ek--tam');alt.textContent='';alan.hidden=!ekli;alt.hidden=!ekli;alan.removeAttribute('aria-busy');
  if(pn)pn.classList.toggle('li-ek-var',!!ekli);
  if(!ekli){ek.karId=null;if(ic&&ekle)ekle.focus();return}
  alan.setAttribute('aria-busy','true');alan.appendChild(el('span','isk li-gorsel-isk'));alt.appendChild(el('p','li-ek-bilgi',T('Medya yükleniyor…','Loading media…')));
  ekGetir(ekli.id).then(function(k){
    if(no!==ek.no)return;
    alan.removeAttribute('aria-busy');alan.textContent='';alt.textContent='';
    if(k)ekCiz(ekli,k,alan,alt);else ekYokCiz(ekli,alan,alt);
    if(odak||ic)alt.focus();
  });
}
/* li2ux6 DZ-20: dosya adı kartın (LinkedIn önizlemesinin) dışında, tek satır; kırpılan adın tamamı title'da */
function ekCubuk(e){var c=el('div','li-ek-cubuk'),b=el('b',null,e.ad||ekTurAd(e));b.title=b.textContent;c.appendChild(b);c.appendChild(el('span',null,ekOzet(e)));return c}
/* li2ux6 DZ-19: telefonda medya kısa durur (sınır CSS'te); sığmayan medyada "Tam boy gör" açar, "Küçült" ya da Esc kapatır */
function ekTamYaz(ac){
  var a=$('#li-ek-alan'),b=a&&a.querySelector('[data-ek="tam"]');if(!b)return;
  a.classList.toggle('li-ek--tam',ac);b.textContent=ac?T('Küçült','Show less'):T('Tam boy gör','View full size');
  if(!ac)ekTamOlc();
}
function ekTamOlc(){
  var a=$('#li-ek-alan'),b=a&&a.querySelector('[data-ek="tam"]'),m=a&&a.querySelector('video,.li-ek-kar img');
  if(!b||a.classList.contains('li-ek--tam'))return;
  var w=m?m.videoWidth||m.naturalWidth||0:0,h=m?m.videoHeight||m.naturalHeight||0:0,u=m?parseFloat(getComputedStyle(m).maxHeight):0;
  b.hidden=!(w>0&&u>0&&a.clientWidth*h/w>u+1);
}
/* ekran genişleyince (telefon yan çevrilince) düğme CSS'le kalkar: açık medya kapanır, düğmedeki odak dosya satırına iner */
function ekTamBoyut(){
  var a=$('#li-ek-alan'),b=a&&a.querySelector('[data-ek="tam"]'),odakta=b&&d.activeElement===b;if(!b)return;
  if(a.classList.contains('li-ek--tam')&&!b.getClientRects().length)ekTamYaz(false);else ekTamOlc();
  if(odakta&&!b.getClientRects().length)$('#li-ek-alt').focus();
}
function ekTamDugme(m){
  var b=el('button','btn btn-cizgi btn-kucuk li-ek-tam',T('Tam boy gör','View full size'));b.type='button';b.hidden=true;b.setAttribute('data-ek','tam');
  m.addEventListener(m.tagName==='VIDEO'?'loadedmetadata':'load',ekTamOlc);return b;
}
function ekCiz(e,k,alan,alt){
  var ref=null;
  if(e.tur==='video'){
    var v=d.createElement('video');v.controls=true;v.preload='metadata';v.setAttribute('playsinline','');v.setAttribute('aria-label',T('Eklenen video: ','Attached video: ')+(e.ad||'video'));
    v.addEventListener('error',function(){if(v.parentNode)v.parentNode.replaceChild(ekKutucuk('video',e.ad||'Video',T('Bu tarayıcı videoyu önizleyemiyor; dosya ekli duruyor.','This browser can’t preview the video; the file is still attached.')),v);ekTamOlc()});
    /* #t=0.1: oynatılmadan önce ilk kare poster gibi görünür; süre yalnız dosya satırında yazar (li2ux6 DZ-22) */
    v.src=ekUrl(k.dosya)+'#t=0.1';alan.appendChild(v);ref=v;
  }else if(e.tur==='karusel'){var kr=ekKarusel(e,k);alan.appendChild(kr);ref=kr.querySelector('img')}
  else alan.appendChild(ekKutucuk('belge',T('PDF belge','PDF document'),T('LinkedIn’de “belge” olarak eklenir; sayfalar karusel gibi kaydırılır.','Added as a “document” on LinkedIn; the pages swipe like a carousel.')));
  if(ref){alan.insertBefore(ekTamDugme(ref),alan.firstChild);ekTamOlc()}
  alt.appendChild(ekCubuk(e));ekAltYaz(e,alt,false,k);
}
function ekOk(yon){var b=el('button','li-ek-ok');b.type='button';b.setAttribute('data-ek-yon',String(yon));b.setAttribute('aria-label',yon<0?T('Önceki görsel','Previous image'):T('Sonraki görsel','Next image'));b.appendChild(eIkon(yon<0?'sol':'sag'));return b}
var ekSayNo=0;
function ekKarusel(e,k){
  var n=k.kareler.length,kap=el('div','li-ek-kar'),im=d.createElement('img'),say=el('span','li-ek-sayac'),geri=null,ileri=null;
  /* Faz 5 C-2: uçtaki ok düğmesi kapalıyken nedeni görünür sayaç ("1 / n") söyler */
  say.id='li-ek-say-'+(++ekSayNo);
  if(ek.karId!==e.id){ek.karId=e.id;ek.kar=0}
  if(ek.kar>=n)ek.kar=0;
  var urls=k.kareler.map(function(b){return ekUrl(b)});
  kap.setAttribute('role','group');kap.setAttribute('aria-roledescription',T('karusel','carousel'));kap.setAttribute('aria-label',T('Eklenen karusel, '+n+' görsel','Attached carousel, '+n+(n===1?' image':' images')));
  if(e.en>0&&e.boy>0){im.width=e.en;im.height=e.boy}
  im.decoding='async';say.setAttribute('aria-live','polite');
  function git(x){
    ek.kar=Math.max(0,Math.min(n-1,x));im.src=urls[ek.kar];im.alt=T('Görsel '+(ek.kar+1)+' / '+n,'Image '+(ek.kar+1)+' of '+n);say.textContent=(ek.kar+1)+' / '+n;
    if(geri){var a=d.activeElement;geri.disabled=ek.kar===0;ileri.disabled=ek.kar===n-1;dby(geri,say.id,geri.disabled);dby(ileri,say.id,ileri.disabled);if((a===geri&&geri.disabled)||(a===ileri&&ileri.disabled))kap.focus()}
  }
  kap.appendChild(im);
  if(n>1){
    kap.tabIndex=0;geri=ekOk(-1);ileri=ekOk(1);
    geri.addEventListener('click',function(){git(ek.kar-1)});ileri.addEventListener('click',function(){git(ek.kar+1)});
    kap.addEventListener('keydown',function(ev){
      var x=ek.kar;
      if(ev.key==='ArrowRight')x++;else if(ev.key==='ArrowLeft')x--;else if(ev.key==='Home')x=0;else if(ev.key==='End')x=n-1;else return;
      ev.preventDefault();git(x);
    });
    kap.appendChild(geri);kap.appendChild(ileri);kap.appendChild(say);
  }
  git(ek.kar);return kap;
}
function ekKutucuk(ikonAd,ad,altYazi,yok){
  var k=el('div','li-ek-belge'+(yok?' li-ek-yok':'')),s=el('span','li-ek-belge-simge'),y=el('span','li-ek-belge-yazi');
  s.appendChild(eIkon(ikonAd));y.appendChild(el('b',null,ad));if(altYazi)y.appendChild(el('span',null,altYazi));k.appendChild(s);k.appendChild(y);return k;
}
function ekAltYaz(e,alt,yok,k){
  var ks=[];
  if(yok)alt.appendChild(el('p','not not-uyari',T('Eklediğin medya bu tarayıcıda artık yok (3 günlük saklama doldu, tarayıcı verisi temizlendi ya da başka bir cihazdasın). Dosyan cihazında duruyorsa yeniden ekle.','The media you attached is no longer in this browser (the 3-day storage ran out, browser data was cleared, or you are on another device). If you still have the file, attach it again.')));
  else{
    var u=k&&k.sessiz?[T('Bu video sessiz kaydedildi: tarayıcı seslendirmeyi kayda almadı. Sesli olması için Video sayfasında önizlemeyi bir kez oynatıp yeniden oluştur.','This video was recorded without sound: the browser didn’t capture the voiceover. For sound, play the preview once on the Video page and create it again.')]:[];
    ks=kuralSatir(e);
    /* LinkedIn'e uymayan medya: başlık + çaresi kutunun içinde (aşağıdaki sırada ikinci "Değiştir" olmaz) */
    var ne=e.tur==='belge'?'PDF':ekTurAd(e).toLocaleLowerCase(T('tr','en'));
    var uk=ks.length?uyariKutu(u.concat(ks),T('Bu '+ne+' LinkedIn’e uymayabilir','This '+ne+' may not fit LinkedIn'),eBtn('degis',T('Değiştir','Replace'))):uyariKutu(u);if(uk)alt.appendChild(uk);
    alt.appendChild(el('p','li-ek-bilgi',T('Dosya bu tarayıcıda saklanır; LinkedIn’e kendiliğinden gitmez. Metni kopyala, dosyayı indir ve LinkedIn’de gönderine ekle.','The file stays in this browser; it is not sent to LinkedIn. Copy the text, download the file and add it to your post on LinkedIn.')));
  }
  var a=el('div','li-ek-arac');
  if(!yok)a.appendChild(eBtn('indir',e.tur==='video'?T('Videoyu indir','Download video'):e.tur==='karusel'&&e.sayfa>1?T('PDF olarak indir','Download as PDF'):e.tur==='karusel'?T('Görseli indir','Download image'):T('PDF’i indir','Download PDF')));
  if(!ks.length)a.appendChild(eBtn('degis',yok?T('Yeniden ekle','Attach again'):T('Değiştir','Replace')));
  a.appendChild(eBtn('kaldir',T('Kaldır','Remove'),'btn-cizgi li-ek-kaldir'));
  alt.appendChild(a);
}
function ekYokCiz(e,alan,alt){alan.appendChild(ekKutucuk(e.tur==='video'?'video':e.tur==='belge'?'belge':'karusel',e.ad||ekTurAd(e),T('Dosya bu tarayıcıda bulunamadı.','The file wasn’t found in this browser.'),true));ekAltYaz(e,alt,true,null)}

/* indirme: video/PDF olduğu gibi; çok görselli karusel tek PDF'e çevrilir (LinkedIn "belge" olarak alır) */
function ekIndirBlob(bl,ad){var u=URL.createObjectURL(bl),a=d.createElement('a');a.href=u;a.download=ad;a.rel='noopener';a.hidden=true;d.body.appendChild(a);a.click();setTimeout(function(){a.remove();try{URL.revokeObjectURL(u)}catch(e){}},4000)}
function uzanti(ad){var m=/\.([a-z0-9]{2,5})$/i.exec(String(ad||''));return m?m[1].toLocaleLowerCase('en-US'):''}
function ekUzanti(mime,ad,yedek){
  var m=String(mime||'').toLocaleLowerCase('en-US');
  if(m.indexOf('mp4')>=0)return 'mp4';if(m.indexOf('webm')>=0)return 'webm';if(m.indexOf('quicktime')>=0)return 'mov';
  if(m.indexOf('pdf')>=0)return 'pdf';if(m.indexOf('png')>=0)return 'png';if(m.indexOf('jpeg')>=0||m.indexOf('jpg')>=0)return 'jpg';
  return uzanti(ad)||yedek;
}
function ekDosyaAd(e,uz){var a=String(e.ad||'').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80);return (a||T('linkedin-medya','linkedin-media'))+'.'+uz}
function okuTampon(bl){if(bl.arrayBuffer)return bl.arrayBuffer();return new Promise(function(ok,red){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){red(r.error||new Error('oku'))};r.readAsArrayBuffer(bl)})}
function gorselAc(bl){return new Promise(function(ok,red){
  var u=URL.createObjectURL(bl),im=new Image();
  im.onload=function(){ok({im:im,birak:function(){try{URL.revokeObjectURL(u)}catch(e){}}})};
  im.onerror=function(){try{URL.revokeObjectURL(u)}catch(e){}red(new Error('gorsel'))};im.src=u;
})}
function kareJpeg(bl){return gorselAc(bl).then(function(g2){
  var im=g2.im,w=im.naturalWidth,h=im.naturalHeight,o=Math.min(1,2160/Math.max(w,h,1));
  var c=d.createElement('canvas');c.width=Math.max(1,Math.round(w*o));c.height=Math.max(1,Math.round(h*o));
  var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);g2.birak();
  return new Promise(function(ok,red){c.toBlob(function(j){if(!j){red(new Error('jpeg'));return}okuTampon(j).then(function(t){ok({veri:new Uint8Array(t),en:c.width,boy:c.height})},red)},'image/jpeg',0.9)});
})}
function karuselPdf(k){
  var s=[],i=0;
  function sonraki(){if(i>=k.kareler.length)return new Blob([SAF.pdfYap(s)],{type:'application/pdf'});return kareJpeg(k.kareler[i++]).then(function(p){s.push(p);return sonraki()})}
  return Promise.resolve().then(sonraki);
}
function ekIndir(b){
  var e=st.ek[st.i];if(!e||b.getAttribute('aria-busy')==='true')return;
  b.setAttribute('aria-busy','true');
  ekGetir(e.id).then(function(k){
    if(!k)throw new Error('yok');
    if(e.tur==='karusel'){
      if(k.kareler.length===1){var bl=k.kareler[0];ekIndirBlob(bl,ekDosyaAd(e,ekUzanti(bl.type,'','png')));return T('Görsel indirildi.','Image downloaded.')}
      return karuselPdf(k).then(function(p){ekIndirBlob(p,ekDosyaAd(e,'pdf'));return T('Karusel PDF olarak indirildi. LinkedIn’de gönderine “belge” olarak ekle.','Carousel downloaded as a PDF. Add it to your LinkedIn post as a “document”.')});
    }
    ekIndirBlob(k.dosya,ekDosyaAd(e,ekUzanti(e.mime||k.dosya.type,e.ad,e.tur==='video'?'mp4':'pdf')));
    return e.tur==='video'?T('Video indirildi. LinkedIn’de gönderine ekle.','Video downloaded. Add it to your post on LinkedIn.'):T('PDF indirildi. LinkedIn’de gönderine “belge” olarak ekle.','PDF downloaded. Add it to your LinkedIn post as a “document”.');
  }).then(function(m){b.removeAttribute('aria-busy');not(m,'ok')},function(h){
    b.removeAttribute('aria-busy');
    if(h&&h.message==='yok'){ekYaz(true);S.durum(T('Dosya bu tarayıcıda bulunamadı.','The file wasn’t found in this browser.'));return}
    var m=T('Dosya hazırlanamadı. Yeniden dene; olmazsa medyayı kaldırıp bir daha ekle.','The file couldn’t be prepared. Try again; if it still fails, remove the media and attach it again.');not(m,'hata');
  });
}

/* "Medya ekle" penceresi: bu tarayıcıdaki medyalar · cihazdan yükle · bu metinden oluştur. Üst not (#li-ek-dlg-not) yalnız liste
   sonucu (silme, bulunamayan dosya); yükleme durumu ve hatası kutuların altında (yukDurum, L8 C6-2) */
function ekDlgNot(m,tur){var n=$('#li-ek-dlg-not');if(!n)return;n.textContent=m||'';n.className='not'+(m&&tur?' not-'+tur:'')}
/* L8 C6-2: yükleme durumu "Cihazından yükle" bölümünde, kutuların hemen altında (#li-ek-yuk-durum, role=status: pencere modal, dışarıdaki
   S.durum duyurulmaz; tek duyuru burada). Meşgulken tek satır; hata kit ck-uyari--hata + eylem (aynı kutunun dosya seçicisi): dosyanın
   kendisi uygun değilse (tür/boyut/açılamadı, eylem 'baska') "Başka dosya seç", geçici hatada "Tekrar dene". Mevcut hata metinleri aynen.
   Pencere bu arada kapandıysa hata kapalı pencerede kalmaz: sayfa notunda duyurulur. */
function yukDurum(m,tur,eylem){var k=$('#li-ek-yuk-durum'),dl=$('#li-ek-dlg');if(!k)return;k.textContent='';if(!m)return;
  if(tur==='hata'&&dl&&!dl.open){not(m,'hata');return}
  if(tur!=='hata'){k.appendChild(el('p','ipucu li-ek-yuk-mesgul',m));return}
  var u=el('div','ck-uyari ck-uyari--hata li-ek-yuk-hata'),g=el('div','ck-uyari__govde'),kt=ek.kutu&&ek.kutu.getAttribute('data-ek-sec');
  g.appendChild(el('p','ck-uyari__metin',m));
  if(kt==='karusel'||kt==='video'){var ey=el('div','ck-uyari__eylem'),b=el('button','btn btn-cizgi btn-kucuk',eylem==='baska'?T('Başka dosya seç','Choose another file'):T('Yeniden dene','Try again'));b.type='button';b.setAttribute('data-ek-tekrar',kt);ey.appendChild(b);g.appendChild(ey)}
  u.appendChild(g);k.appendChild(u)}
/* yükleme hatasının eylemi: dosya uygun değilse başka dosya, değilse aynı dosyayla yeniden */
function yukEylem(h){var k=h&&h.message;return k==='buyuk'||k==='pdf'||k==='gorsel'?'baska':''}
/* "Tekrar dene" / "Başka dosya seç": odak önce kutuya (hata kutusu silinirken odak kaybolmaz), sonra aynı kutunun dosya seçicisi (kullanıcı tıklaması içinde) */
function yukTekrar(b){var kt=$('.li-ek-kutu[data-ek-sec="'+(b.getAttribute('data-ek-tekrar')==='video'?'video':'karusel')+'"]');if(!kt)return;kt.focus();yukDurum('');kt.click()}
/* L8 C6-1: otomatik paylaşım seçiliyken (Paylaş kartında "Otomatik" işaretli) 25 MB satırı görünür; kutular bu satırı açıklama olarak okur */
function otoSinirYaz(){
  var o=$('#li-ek-oto-sinir'),ko=$('#li-yy-k-oto'),ac=!!ko&&ko.getAttribute('aria-checked')==='true'&&ko.getAttribute('aria-disabled')!=='true'&&!ko.closest('[hidden]');
  if(!o)return;o.hidden=!ac;$$('.li-ek-kutu').forEach(function(b){dby(b,o.id,ac)});
}
function ekDlgUrlBirak(){ek.dlgUrl.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});ek.dlgUrl=[]}
function ekDlgTemiz(){ekDlgUrlBirak();ek.lno++;ek.tumu=false;var ul=$('#li-ek-liste');if(ul)ul.textContent='';if(!ek.mesgul)yukDurum('')}
function ekDlgAc(){
  var dl=$('#li-ek-dlg');if(!dl||dl.open)return;
  if(st.duzen)duzenBitir();
  if(!st.ds.length){not(T('Önce bir gönderi taslağı oluştur; medyayı taslağa eklersin.','Create a post draft first; media is attached to a draft.'),'uyari');return}
  ekDlgNot('');if(!ek.mesgul)yukDurum('');otoSinirYaz();listeYaz();
  /* Faz 5 C-2: metin yokken "Bu metinden oluştur" düğmeleri kapalı; nedeni düğmelerin altında görünür + aria-describedby */
  var v=!!SAF.kanca(metin()),ob=$$('[data-ek-olustur]',dl),oNid='li-ek-olustur-neden';
  nedenP(oNid,ob.length?ob[0].parentNode:null,T('Önce taslağa metin yaz; karusel ve video bu metinden oluşturulur.','Write the draft text first; the carousel and video are made from it.'),!v);
  ob.forEach(function(b){b.disabled=!v;dby(b,oNid,!v)});
  if(dl.showModal)dl.showModal();else dl.setAttribute('open','');
  var h=$('#li-ek-bas');if(h)h.focus();
}
function ekDlgKapat(){var dl=$('#li-ek-dlg');if(!dl||!dl.open)return;if(dl.close)dl.close();else{dl.removeAttribute('open');ekDlgTemiz()}}
function listeYaz(){
  var ul=$('#li-ek-liste'),bos=$('#li-ek-st-bos');if(!ul)return;var no=++ek.lno;
  ekListe().then(function(a){
    if(no!==ek.lno)return;
    koru(ul,function(){ekDlgUrlBirak();ul.textContent='';a.forEach(function(k){ul.appendChild(satir(k))});ul.hidden=!a.length;if(bos)bos.hidden=!!a.length;tumuYaz(ul,'li-ek-tumu',ek.tumu)});
  });
}
/* pencere satırı: ortak satır (seç) + satır içinde hayalet Sil (32×32, kaba işaretçide 44); bu taslağa ekli satırda ✓ "Ekli" + aria-current */
function satir(k){
  var li=medyaSatir(k,{veri:'data-ek-id',rozet:T('Ekli','Attached'),dizi:ek.dlgUrl}),sil=el('button','btn btn-kucuk btn-hafif li-ek-sil'),ad=medyaAd(k);
  if(st.ek[st.i]&&st.ek[st.i].id===k.id)li.firstChild.setAttribute('aria-current','true');
  sil.type='button';sil.setAttribute('data-ek-sil',k.id);sil.setAttribute('data-ad',k.ad||ad);sil.setAttribute('aria-label',T('Sil: ','Delete: ')+ad);sil.setAttribute('data-ipucu',T('Sil','Delete'));sil.appendChild(eIkon('kaldir'));
  li.appendChild(sil);return li;
}
function ekSecTik(b){
  var id=b.getAttribute('data-ek-id');if(!SAF.ekIdGecerli(id))return;
  ekGetir(id).then(function(k){if(k)ekBagla(k);else{ekDlgNot(T('Dosya bu tarayıcıda bulunamadı.','The file wasn’t found in this browser.'),'hata');listeYaz()}});
}
/* silme onaylı: kit onay diyaloğu (ckOdak.onayDialog, Faz 11 C3; odak düğmeye döner); kit yoksa eski iki tık (ilk tık onay ister, ikincisi siler).
   Silinen dosya tarayıcıdan kalkar ve ekli olduğu taslaklardan çıkarılır */
function ekSilTik(b,onayli){
  var id=b.getAttribute('data-ek-sil'),dl=$('#li-ek-dlg'),O=window.ckOdak;if(!SAF.ekIdGecerli(id))return;
  var sm=SAF.silMetin(b.getAttribute('data-ad'),st.ek.filter(function(e){return e&&e.id===id}).length,EN);
  if(!onayli&&O&&O.onayDialog&&window.ck&&window.ck.onayla){
    O.onayDialog({baslik:T('Dosya silinsin mi?','Delete the file?'),metin:sm,tamam:T('Sil','Delete'),iptal:T('Vazgeç','Cancel'),tehlike:true,donus:b})
      .then(function(ok){if(ok&&b.isConnected)ekSilTik(b,true)});return;
  }
  if(!onayli&&b.getAttribute('data-onay')!=='1'){
    $$('[data-ek-sil][data-onay]',dl).forEach(function(x){x.removeAttribute('data-onay')});
    b.setAttribute('data-onay','1');
    ekDlgNot(T('Silmek için aynı düğmeye bir kez daha bas. ','Press the same button once more to delete. ')+sm,'uyari');return;
  }
  function bitti(){
    delete ek.bellek[id];var deg=false;
    st.ek.forEach(function(e,n){if(e&&e.id===id){st.ek[n]=null;deg=true}});
    if(deg){ekKaliciHepsi();sekmeYaz();ekYaz();S.sonGuncelle()}
    if(mk.id===id)mkSecimBirak();mkListeYaz();
    ekDlgNot(T('Dosya silindi.','File deleted.'),'ok');listeYaz();var h=$('#li-ek-bas');if(h)h.focus();
  }
  ekSilDb(id).then(bitti,bitti);
}

/* cihazdan yükleme */
function ekId(){return 'ek-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)}
function turBul(f){
  var m=String(f.type||'').toLocaleLowerCase('en-US'),u=uzanti(f.name);
  if(m==='image/jpeg'||m==='image/png'||(!m&&/^(jpe?g|png)$/.test(u)))return 'gorsel';
  if(m==='application/pdf'||(!m&&u==='pdf'))return 'pdf';
  if(m==='video/mp4'||m==='video/quicktime'||m==='video/webm'||((!m||m.indexOf('video/')===0)&&/^(mp4|mov|m4v|webm)$/.test(u)))return 'video';
  return '';
}
function sirayla(a,fn){var o=[];return a.reduce(function(p,x){return p.then(function(){return fn(x)}).then(function(r){o.push(r)})},Promise.resolve()).then(function(){return o})}
function gorselOlc(f){return gorselAc(f).then(function(g2){var o={en:g2.im.naturalWidth,boy:g2.im.naturalHeight};g2.birak();if(!(o.en>0&&o.boy>0))throw new Error('gorsel');return o})}
function gorselMime(f){return f.type||(uzanti(f.name)==='png'?'image/png':'image/jpeg')}
function karuselHazirla(a){
  a=a.slice().sort(function(x,y){return String(x.name).localeCompare(String(y.name),undefined,{numeric:true,sensitivity:'base'})});
  var fazla=a.length>EK_KARE;if(fazla)a=a.slice(0,EK_KARE);
  var top=0;a.forEach(function(f){top+=f.size});if(top>EK_TOPLAM/3)return Promise.reject(new Error('buyuk'));
  return sirayla(a,gorselOlc).then(function(o){return {
    k:{tur:'karusel',ad:a.length===1?a[0].name:String(a[0].name).replace(/\.[a-z0-9]{2,5}$/i,''),mime:gorselMime(a[0]),boyut:top,kareler:a.map(function(f){return f.slice(0,f.size,gorselMime(f))}),en:o[0].en,boy:o[0].boy,sure:0,sayfa:a.length},
    uyari:fazla?T('İlk '+EK_KARE+' görsel alındı.','Only the first '+EK_KARE+' images were added.'):''}});
}
function pdfHazirla(f){
  if(f.size>EK_TOPLAM/3)return Promise.reject(new Error('buyuk'));
  return okuTampon(f.slice(0,1024)).then(function(t){
    var u=new Uint8Array(t),s='';for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);
    if(s.indexOf('%PDF-')<0)throw new Error('pdf');
    return f.size<=40*1048576?okuTampon(f).then(function(tum){return SAF.pdfSayfaSay(new Uint8Array(tum))},function(){return 0}):0;
  }).then(function(sayfa){return {k:{tur:'belge',ad:f.name,mime:'application/pdf',boyut:f.size,dosya:f.slice(0,f.size,'application/pdf'),en:0,boy:0,sure:0,sayfa:sayfa},uyari:''}});
}
function videoOlc(f){return new Promise(function(ok){
  var u=URL.createObjectURL(f),v=d.createElement('video'),bitti=false,t;
  function son(o){if(bitti)return;bitti=true;clearTimeout(t);v.removeAttribute('src');try{v.load()}catch(e){}try{URL.revokeObjectURL(u)}catch(e){}ok(o)}
  v.preload='metadata';v.muted=true;
  v.onloadedmetadata=function(){son({en:v.videoWidth||0,boy:v.videoHeight||0,sure:isFinite(v.duration)?v.duration:0})};
  v.onerror=function(){son({en:0,boy:0,sure:0})};
  t=setTimeout(function(){son({en:0,boy:0,sure:0})},8000);v.src=u;
})}
function videoHazirla(f){
  if(f.size>EK_TOPLAM)return Promise.reject(new Error('buyuk'));
  return videoOlc(f).then(function(o){
    var m=f.type||({mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm'})[uzanti(f.name)]||'video/mp4';
    return {k:{tur:'video',ad:f.name,mime:m,boyut:f.size,dosya:f.slice(0,f.size,m),en:o.en,boy:o.boy,sure:o.sure,sayfa:0},uyari:''};
  });
}
function yukHata(h){
  var k=h&&h.message;
  if(k==='buyuk')return T('Dosya çok büyük. Karusel ve PDF için 500 MB, video için 1,5 GB’ı geçmeyen bir dosya seç.','The file is too large. Choose a file up to 500 MB for a carousel or PDF, or up to 1.5 GB for a video.');
  if(k==='pdf')return T('Bu dosya PDF gibi görünmüyor. Başka bir dosya seç.','This file doesn’t look like a PDF. Choose another file.');
  if(k==='gorsel')return T('Görsellerden biri açılamadı. JPG ya da PNG dosyası seç.','One of the images couldn’t be opened. Choose JPG or PNG files.');
  return T('Dosya eklenemedi. Yeniden dene.','The file couldn’t be added. Try again.');
}
function ekYukle(dosyalar,kutu,ops){
  var nt=ops&&ops.not||yukDurum;
  var a=Array.prototype.slice.call(dosyalar||[]);if(!a.length||ek.mesgul)return;
  var tur=a.map(turBul),g2=tur.filter(function(t){return t==='gorsel'}).length,p=tur.filter(function(t){return t==='pdf'}).length,v=tur.filter(function(t){return t==='video'}).length,h='';
  if(g2+p+v<a.length)h=T('Desteklenmeyen dosya var. Karusel için JPG, PNG ya da tek PDF; video için MP4, MOV ya da WebM seç.','Some files aren’t supported. For a carousel choose JPG, PNG or one PDF; for video choose MP4, MOV or WebM.');
  else if((g2&&p)||(v&&(g2||p)))h=T('Görsel, PDF ve video birlikte eklenemez. Tek türde dosya seç.','Images, a PDF and a video can’t be mixed. Choose files of one type.');
  else if(p>1)h=T('Tek PDF seç. Birden çok sayfa için sayfaları tek PDF’te birleştir.','Choose a single PDF. For several pages, put them in one PDF.');
  else if(v>1)h=T('Tek video seç.','Choose a single video.');
  if(h){nt(h,'hata','baska');return}
  var hedef=st.i,nesil=ek.nesil;
  function bitir(){ek.mesgul=false;if(kutu)kutu.removeAttribute('aria-busy')}
  ek.mesgul=true;if(kutu)kutu.setAttribute('aria-busy','true');nt(T('Dosya hazırlanıyor…','Preparing the file…'));
  (v?videoHazirla(a[0]):p?pdfHazirla(a[0]):karuselHazirla(a)).then(function(r){
    var k=r.k;k.id=ekId();k.kaynak='cihaz';k.ts=Date.now();k.sahip=ekSahip();k.taslak=nesil===ek.nesil?taslakNo(st.tids[hedef]):null;
    return ekSakla(k).then(function(ok){return {k:k,ok:ok,uyari:r.uyari}});
  }).then(function(r){
    bitir();
    if(ops){ops.bitti(r);return}
    mkListeYaz();
    var u=[];
    if(nesil!==ek.nesil||!ekBagla(r.k,hedef)){yukDurum('');u.push(T('Dosya hazır, ama taslak değişti. İstediğin taslakta “Medya ekle” listesinden ekleyebilirsin.','The file is ready, but the draft changed. Attach it from the “Add media” list on the draft you want.'))}
    if(r.uyari)u.push(r.uyari);
    if(!r.ok)u.push(T('Tarayıcı dosyayı saklayamadı; bu sayfa açık kaldıkça ekli durur, yenileyince yeniden eklemen gerekir.','The browser couldn’t store the file; it stays attached while this page is open, and you’ll need to attach it again after a reload.'));
    if(u.length)not(u.join(' '),'uyari');
  },function(h2){bitir();nt(yukHata(h2),'hata',yukEylem(h2))});
}

/* bağlama / kaldırma / kalıcı başvuru */
function ekBagla(k,n){
  n=n==null?st.i:n;var b=ekBasvuruYap(k);
  if(!b||!st.ds[n])return false;
  st.ek[n]=b;ekKalici(n);S.sonGuncelle();ekDlgKapat();sekmeYaz();if(n===st.i)ekYaz(true);
  var say=uyariSayMetin((k&&k.sessiz?1:0)+kuralSatir(b).length);
  ekNotlar=[T(ekTurOzne(b)+' gönderiye eklendi. Dosya bu tarayıcıda durur; LinkedIn’e sen eklersin.',ekTurOzne(b)+' attached to the post. The file stays in this browser; you add it on LinkedIn yourself.')+say,
    T(ekTurOzne(b)+' gönderiye eklendi.',ekTurOzne(b)+' attached to the post.')+say];
  var m=ekNotlar[S.liKopru.otoMu&&S.liKopru.otoMu()?1:0];
  not(m,'ok');return true;
}
/* dalga1a: "LinkedIn'e sen eklersin" yalnız Hızlı paylaşım'da doğru; otomatik yolda dosyayı biz yükleriz. [hızlı, otomatik]; yol değişince
   satır hâlâ bu iletiyse öteki yolun cümlesine döner */
var ekNotlar=null;
function ekNotYol(oto){var e=$('#cubuk-not'),y=oto?1:0;if(ekNotlar&&e&&e.textContent===ekNotlar[1-y])e.textContent=ekNotlar[y]}
function ekKaldir(){
  var e=st.ek[st.i];if(!e)return;st.ek[st.i]=null;ekKalici(st.i);S.sonGuncelle();sekmeYaz();ekYaz();
  var m=T('Medya gönderiden kaldırıldı. Dosya, süresi dolana kadar “Medya ekle” listesinde durur.','Media removed from the post. The file stays in the “Add media” list until it expires.');not(m,'ok');
}
/* taslak kimliği varsa başvuruyu studyo-medya-<id>.ek içine yazar (yalnız localStorage; S.medyaKaydet çağrılmaz: sunucuya gitmez) */
function ekKalici(n){
  var id=taslakNo(st.tids[n]);if(!id)return;
  var m=S.medyaYerel(id),e=st.ek[n];if(!m||typeof m!=='object'||Array.isArray(m))m={};
  if(e)m.ek=[e];else delete m.ek;
  try{S.depo('studyo-medya-'+id,Object.keys(m).length?JSON.stringify(m):null)}catch(x){}
}
function ekKaliciHepsi(){for(var n=0;n<3;n++)ekKalici(n)}
function ekGeriAl(m){
  var a=m&&Array.isArray(m.ek)?m.ek:null,n;st.ek=[null,null,null];
  if(a){for(n=0;n<3;n++)st.ek[n]=st.ds[n]?SAF.ekBasvuru(a[n]):null}
  else for(n=0;n<3;n++){var id=taslakNo(st.tids[n]),y=id?S.medyaYerel(id):null;if(st.ds[n]&&y&&Array.isArray(y.ek))st.ek[n]=SAF.ekBasvuru(y.ek[0])}
}

/* "Karusel oluştur / Video oluştur": metnin kancasıyla Görsel/Video sayfasına gider; dönüş işareti sekme oturumunda durur */
function donusOku(){
  var j;try{j=JSON.parse(S.oturumDepo(DONUS)||'null')}catch(e){j=null}
  if(!j||j.v!==1||typeof j.ts!=='number')return null;
  var y=Date.now()-j.ts;return y>-6e4&&y<DONUS_SAAT?j:null;
}
function ekDonenUygula(){
  var dn=ek.donen;if(!dn)return;ek.donen=null;
  ekGetir(dn.id).then(function(k){
    var m;
    if(!k){m=T('Hazırladığın medya bu tarayıcıda bulunamadı. “Medya ekle” ile dosyayı cihazından yükleyebilirsin.','The media you made wasn’t found in this browser. You can upload the file from your device with “Add media”.');not(m,'uyari');return}
    var hedef=taslakNo(dn.taslak)||taslakNo(k.taslak),n=-1;
    if(hedef){
      st.tids.forEach(function(t,i){if(n<0&&String(t)===hedef)n=i});
      if(n<0||!st.ds[n]){m=T('Medyan hazır, ama ait olduğu taslak şu an ekranda değil. İstediğin taslakta “Medya ekle” listesinden ekleyebilirsin.','Your media is ready, but the draft it belongs to isn’t on screen. Open the draft you want and attach it from the “Add media” list.');not(m,'uyari');return}
    }else n=typeof dn.sekme==='number'&&st.ds[dn.sekme]?dn.sekme:st.i;
    if(!st.ds[n])return;
    if(n!==st.i)sec(n,false);
    ekBagla(k,n);
  });
}
function ekOlustur(mod){
  if(st.duzen)duzenBitir();
  var k=SAF.kanca(metin());if(!k){not(T('Önce gönderi metni olmalı.','The post needs some text first.'),'uyari');return}
  S.oturumDepo(DONUS,JSON.stringify({v:1,ts:Date.now(),mod:mod,taslak:taslakNo(st.tids[st.i]),sekme:st.i,dil:EN?'en':'tr'}));
  S.oturumDepo(mod==='video'?'studyo-konu':'studyo-kanca',k);S.sonGuncelle();
  location.href=mod==='video'?(EN?'/en/video':'/video'):(EN?'/en/visual':'/gorsel');
}
function ekKur(){
  var dl=$('#li-ek-dlg'),ekle=$('#li-ek-ekle'),alt=$('#li-ek-alt'),gb=$('#li-gorsel'),vb=$('#li-video');
  if(ekle)ekle.addEventListener('click',ekDlgAc);
  /* kit paneli odağı geri vermeden kapanır: önce tetikleyiciye odak (Ton menüsü gibi), metin boşsa odak BODY'ye düşmez */
  var md=$('#li-md-ac');
  if(gb)gb.addEventListener('click',function(){if(md)md.focus();ekOlustur('gorsel')});
  if(vb)vb.addEventListener('click',function(){if(md)md.focus();ekOlustur('video')});
  var alan=$('#li-ek-alan');
  if(alan){
    alan.addEventListener('click',function(ev){if(ev.target.closest('[data-ek="tam"]'))ekTamYaz(!alan.classList.contains('li-ek--tam'))});
    alan.addEventListener('keydown',function(ev){if(ev.key!=='Escape'||ev.defaultPrevented||!alan.classList.contains('li-ek--tam'))return;ev.preventDefault();ekTamYaz(false);var b=alan.querySelector('[data-ek="tam"]');if(b)b.focus()});
    addEventListener('resize',ekTamBoyut);
  }
  if(alt)alt.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-ek]');if(!b||!alt.contains(b))return;var ne=b.getAttribute('data-ek');
    if(ne==='indir')ekIndir(b);else if(ne==='degis')ekDlgAc();else if(ne==='kaldir')ekKaldir();
  });
  if(dl){
    var kp=$('#li-ek-kapat');if(kp)kp.addEventListener('click',ekDlgKapat);
    dl.addEventListener('click',function(ev){
      var t=ev.target,b;
      if(t===dl){ekDlgKapat();return}
      if(!t.closest||t.tagName==='INPUT')return;
      if((b=t.closest('[data-ek-sil]'))){ekSilTik(b);return}
      if((b=t.closest('[data-ek-tekrar]'))){yukTekrar(b);return}
      if((b=t.closest('.li-medya-tumu'))){tumuGoster(b);return}
      if((b=t.closest('[data-ek-id]'))){ekSecTik(b);return}
      if((b=t.closest('[data-ek-sec]'))){
        if(ek.mesgul)return;
        var inp=$(b.getAttribute('data-ek-sec')==='video'?'#li-ek-dosya-v':'#li-ek-dosya-k');if(!inp)return;
        ek.kutu=b;inp.value='';inp.click();return;
      }
      if((b=t.closest('[data-ek-olustur]'))){ekDlgKapat();ekOlustur(b.getAttribute('data-ek-olustur')==='video'?'video':'gorsel')}
    });
    ['#li-ek-dosya-k','#li-ek-dosya-v'].forEach(function(s){var i=$(s);if(i)i.addEventListener('change',function(){ekYukle(i.files,ek.kutu)})});
    dl.addEventListener('close',ekDlgTemiz);
  }
  /* Görsel/Video sayfasından dönüş: ?ek=<id> adresten silinir; medya, son sonuç geri gelince (sonVer) ilgili taslağa eklenir */
  var sp=null,eid=null;try{sp=new URLSearchParams(location.search);eid=sp.get('ek')}catch(e){sp=null}
  if(sp&&eid!=null){
    sp.delete('ek');var s=sp.toString();
    try{history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){}
    if(SAF.ekIdGecerli(eid)){
      var j=donusOku();S.oturumDepo(DONUS,null);
      ek.donen={id:eid,sekme:j&&typeof j.sekme==='number'?j.sekme:null,taslak:j?taslakNo(j.taslak):null};
      /* son sonuç geri gelmediyse (kapalı ya da silinmiş) eklenecek taslak yok: medya listede bekler */
      setTimeout(function(){
        if(!ek.donen)return;ek.donen=null;
        var id=eid;
        ekGetir(id).then(function(k){
          var m;
          if(k){mkKaynak('medya');mkSec(k);m=T('Hazırladığın medya “Kendi medyan” bölümünde seçildi; taslak oluşunca gönderiye eklenir.','The media you made is selected under “Your media”; it is attached to the post when the draft is ready.')}
          else m=T('Hazırladığın medya bu tarayıcıda duruyor. Bir gönderi taslağı oluşturunca “Medya ekle” ile ekleyebilirsin.','The media you made is kept in this browser. Once you create a post draft, you can attach it with “Add media”.');
          S.aktarimNot(m);S.durum(m);
        });
      },0);
    }
  }
}

/* ---- Kendi medyan (06.12): formdaki "Gönderi görseli" seçeneği › bu tarayıcıdaki medyadan seç ya da cihazdan yükle ----
   Liste, Medya ekle penceresiyle aynı IndexedDB kayıtlarıdır (ekListe); uydurma kayıt yok. Seçim küçük bir başvurudur:
   localStorage 'smc-gorsel-linkedin-ek' (id) ve 'smc-gorsel-linkedin-kaynak' (yok|stok|medya). Taslak varsa açık sekmeye
   hemen eklenir; yoksa üretimde (govde → goster) üç taslağa birden eklenir. Dosya hiçbir yere gönderilmez. */
var MK_ID='smc-gorsel-linkedin-ek',MK_KAYNAK='smc-gorsel-linkedin-kaynak';
var mk={id:null,b:null,kaynak:'',url:[],surl:[],lno:0,sno:0,tumu:false};
function mkNot(m,tur){var n=$('#li-mk-not');if(!n)return;n.textContent=m||'';n.className='not'+(m&&tur?' not-'+tur:'')}
function mkUrl(dizi,b){var u=URL.createObjectURL(b);dizi.push(u);return u}
function mkBirak(dizi){dizi.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});dizi.length=0}
function mkRadyo(){return $('#g-medya')}
function mkSecili(){var r=$('#gorsel-secim input[name="gorsel"]:checked');return r?r.value:'yok'}
/* panel görünürlüğü + fieldset açıklaması (stok notu yerine medya durumu okunur) */
function mkGoster(){
  var fs=$('#gorsel-secim'),p=$('#li-mk'),ac=mk.kaynak==='medya';if(!fs||!p)return;
  fs.setAttribute('data-kaynak',ac?'medya':'stok');
  fs.setAttribute('aria-describedby',ac?'li-mk-not':'gorsel-not');
  var onceki=!p.hidden;p.hidden=!ac;
  if(ac&&!onceki)mkListeYaz();
}
function mkKaynak(v){
  mk.kaynak=v==='medya'?'medya':v==='stok'?'stok':'yok';
  S.depo(MK_KAYNAK,mk.kaynak==='medya'?'medya':null);
  if(mk.kaynak==='medya'){var r=mkRadyo();if(r&&!r.checked)r.checked=true}
  mkGoster();
}
/* kabuğun ilk plan bilgisi radyoyu Görselsiz/Stok'a çekebilir: seçim medyadaysa geri koy */
function mkKoru(){
  var r=mkRadyo();if(!r)return;
  var hm=!!(S.stokHarciyor&&S.stokHarciyor()),gn=$('#gorsel-secim .st-gorsel-not')||$('#gorsel-not');
  if(hm)r.setAttribute('aria-disabled','true');else r.removeAttribute('aria-disabled');
  /* Faz 5 C-2: harcama sürerken nedeni görsel notu söyler (kabuk MESGUL metni) */
  if(gn&&gn.id)dby(r,gn.id,hm);
  if(mk.kaynak==='medya'){if(!r.checked){r.checked=true;mkGoster()}}else mk.kaynak=mkSecili();
}
function mkBasvuru(){return mk.kaynak==='medya'&&mk.b?SAF.ekBasvuru(mk.b):null}
/* seçili medya kartının küçük resmi: karusel/görsel ilk kare, video ilk kare (#t=0.1) + süre, PDF simgesi */
function mkKucuk(k,e,dizi){
  var kc=el('span','li-mk-kucuk');
  if(k.tur==='karusel'){var im=d.createElement('img');im.src=mkUrl(dizi,k.kareler[0]);im.alt='';im.decoding='async';im.loading='lazy';kc.appendChild(im)}
  else if(k.tur==='video'){
    var v=d.createElement('video');v.muted=true;v.preload='metadata';v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.tabIndex=-1;
    v.addEventListener('error',function(){if(v.parentNode)v.parentNode.replaceChild(eIkon('video'),v)});
    v.src=mkUrl(dizi,k.dosya)+'#t=0.1';kc.appendChild(v);
    var s=SAF.sureMetin(e.sure);if(s)kc.appendChild(el('span','li-ek-sure',s));
  }else{kc.classList.add('li-mk-simge');kc.appendChild(eIkon('belge'))}
  return kc;
}
/* Kendi medyan satırı: ortak satır (L8 O13, pencereyle aynı); seçim aria-pressed (✓ "Seçili" görsel işaret, adı aria-pressed söyler) */
function mkOge(k){var li=medyaSatir(k,{veri:'data-mk-id',rozet:T('Seçili','Selected'),dizi:mk.url,gizli:true});li.firstChild.setAttribute('aria-pressed',String(k.id===mk.id));return li}
function mkListeYaz(){
  var ul=$('#li-mk-liste'),bos=$('#li-mk-bos'),yol=$('#li-mk-yol');if(!ul)return;var no=++mk.lno;
  ekListe().then(function(a){
    if(no!==mk.lno)return;
    var ic=ul.contains(d.activeElement),odakId=ic&&d.activeElement.getAttribute('data-mk-id');
    mkBirak(mk.url);ul.textContent='';a.forEach(function(k){ul.appendChild(mkOge(k))});
    ul.hidden=!a.length;if(bos)bos.hidden=!!a.length;if(yol)yol.hidden=!!a.length;tumuYaz(ul,'li-mk-tumu',mk.tumu);
    if(odakId){var o=ul.querySelector('[data-mk-id="'+odakId+'"]');if(o)o.focus()}
    if(mk.id&&!a.some(function(k){return k.id===mk.id})){mkSecimBirak();mkNot(T('Seçtiğin medya bu tarayıcıda artık yok (3 günlük saklama doldu ya da tarayıcı verisi temizlendi). Listeden başka bir medya seç ya da dosya yükle.','The media you picked is no longer in this browser (the 3-day storage ran out or browser data was cleared). Pick another item or upload a file.'),'uyari')}
  });
}
function mkIsaretle(){$$('#li-mk-liste [data-mk-id]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-mk-id')===mk.id))})}
function mkSeciliYaz(k){
  var s=$('#li-mk-secili'),sec=$('#li-mk-sec');if(!s||!sec)return;
  ++mk.sno;mkBirak(mk.surl);s.textContent='';
  if(!k){s.hidden=true;sec.hidden=false;return}
  var e=ekBasvuruYap(k)||{id:k.id,tur:k.tur,ad:'',sayfa:0,boyut:0,sure:0},ad=e.ad||ekTurAd(e),tr=SAF.tarihMetin(k.ts,Date.now(),EN),
    sat=el('div','li-mk-secili-sat'),y=el('div','li-mk-secili-yazi'),a=el('div','li-mk-arac');
  sat.appendChild(mkKucuk(k,e,mk.surl));
  y.appendChild(el('span','li-mk-ust',T('Seçili medya','Selected media')));
  y.appendChild(el('b',null,ad));
  y.appendChild(el('span',null,SAF.ekEtiket(e,EN)+(tr?' · '+tr:'')));
  sat.appendChild(y);s.appendChild(sat);
  var uk=uyariKutu(kuralSatir(e));if(uk)s.appendChild(uk);
  var dg=el('button','btn btn-cizgi btn-kucuk'),kl=el('button','btn btn-cizgi btn-kucuk li-ek-kaldir');
  dg.type='button';dg.setAttribute('data-mk','degis');dg.appendChild(eIkon('degis'));dg.appendChild(el('span',null,T('Değiştir','Replace')));
  kl.type='button';kl.setAttribute('data-mk','kaldir');kl.appendChild(eIkon('kaldir'));kl.appendChild(el('span',null,T('Kaldır','Remove')));
  a.appendChild(dg);a.appendChild(kl);s.appendChild(a);
  s.hidden=false;sec.hidden=true;
}
function mkSecimBirak(){mk.id=null;mk.b=null;S.depo(MK_ID,null);mkSeciliYaz(null);mkIsaretle()}
/* seç: taslak ekrandaysa açık sekmeye de eklenir (odak formda kalır); yoksa üretimde eklenir */
function mkSec(k,ekMetin,odak){
  var b=ekBasvuruYap(k);if(!b)return;
  mk.id=k.id;mk.b=b;S.depo(MK_ID,k.id);
  mkSeciliYaz(k);mkIsaretle();
  var m,tur='ok';
  if(st.ds[st.i]){
    st.ek[st.i]=SAF.ekBasvuru(b);ekKalici(st.i);S.sonGuncelle();sekmeYaz();ekYaz(false);
    m=T(ekTurOzne(b)+' seçildi ve açık taslağın önizlemesine eklendi.',ekTurOzne(b)+' selected and added to the open draft’s preview.');
  }else m=T(ekTurOzne(b)+' seçildi. Taslak oluşunca gönderiye eklenir.',ekTurOzne(b)+' selected. It is attached to the post when the draft is ready.');
  m+=uyariSayMetin(kuralSatir(b).length);
  if(ekMetin){m+=' '+ekMetin;tur='uyari'}
  /* L3 A3-4: seçim kartta görünür; kalıcı yeşil not yok, duyuru S.durum ile bir kez. Uyarı (ekMetin) varsa görünür not (role=status) tek duyurudur */
  if(tur==='uyari')mkNot(m,tur);else{mkNot('');S.durum(m)}
  if(odak){var dg=$('#li-mk-secili [data-mk="degis"]');if(dg)dg.focus()}
}
function mkKaldir(){
  var id=mk.id;if(!id)return;mkSecimBirak();
  var e=st.ek[st.i];if(e&&e.id===id){st.ek[st.i]=null;ekKalici(st.i);S.sonGuncelle();sekmeYaz();ekYaz()}
  var m=T('Medya seçimi kaldırıldı. Dosya, süresi dolana kadar listede durur.','Media selection removed. The file stays in the list until it expires.');mkNot(m,'ok');
  var f=$('#li-mk-liste [data-mk-id]')||$('#li-mk-birak');if(f)f.focus();
}
function mkDegis(){
  var s=$('#li-mk-secili'),sec=$('#li-mk-sec');if(!s||!sec)return;
  sec.hidden=false;mkListeYaz();
  var f=$('#li-mk-liste [aria-pressed="true"]')||$('#li-mk-liste [data-mk-id]')||$('#li-mk-birak');if(f)f.focus();
}
function mkTik(b){
  var id=b.getAttribute('data-mk-id');if(!SAF.ekIdGecerli(id))return;
  ekGetir(id).then(function(k){if(k)mkSec(k,'',true);else{mkNot(T('Dosya bu tarayıcıda bulunamadı.','The file wasn’t found in this browser.'),'hata');mkListeYaz()}});
}
function mkYukle(dosyalar,kutu){
  ekYukle(dosyalar,kutu,{not:mkNot,bitti:function(r){
    var u=[];if(r.uyari)u.push(r.uyari);
    if(!r.ok)u.push(T('Tarayıcı dosyayı saklayamadı; bu sayfa açık kaldıkça seçili durur, yenileyince yeniden yüklemen gerekir.','The browser couldn’t store the file; it stays selected while this page is open, and you’ll need to upload it again after a reload.'));
    mkSec(r.k,u.join(' '),true);mkListeYaz();
  }});
}
/* "Karusel oluştur / Video oluştur": taslak yoksa konu metninin kancasıyla gider; dönüşte medya burada seçilir */
function mkOlustur(mod){
  if(st.duzen)duzenBitir();
  var kn=$('#konu'),k=SAF.kanca(st.ds[st.i]?metin():(kn?kn.value:''));
  if(!k){var m=T('Önce konuyu yaz; karusel ya da video bu metinden hazırlanır.','Write your topic first; the carousel or video is made from this text.');mkNot(m,'uyari');if(kn)kn.focus();return}
  var dv=st.ds[st.i]?st.i:null;
  S.oturumDepo(DONUS,JSON.stringify({v:1,ts:Date.now(),mod:mod,taslak:dv==null?null:taslakNo(st.tids[dv]),sekme:dv,dil:EN?'en':'tr'}));
  S.oturumDepo(mod==='video'?'studyo-konu':'studyo-kanca',k);S.depo(MK_KAYNAK,'medya');S.sonGuncelle();
  location.href=mod==='video'?(EN?'/en/video':'/video'):(EN?'/en/visual':'/gorsel');
}
/* kabuk notundaki eski "Görselli" adı yeni seçenek adına çevrilir (kabuk değişmeden) */
function mkNotAd(){
  var n=$('#gorsel-not');if(!n||!window.MutationObserver)return;
  var R=[['“Görselli”yi','“Stok görsel”i'],['Görselli seçenek','Stok görsel seçeneği'],['Görselli:','Stok görsel:'],['“With images”','“Stock image”'],['With images:','Stock image:']];
  function cevir(){
    var w=d.createTreeWalker(n,4,null),t;
    while((t=w.nextNode())){var s=t.nodeValue,y=s;R.forEach(function(r){y=y.split(r[0]).join(r[1])});if(y!==s)t.nodeValue=y}
  }
  cevir();new MutationObserver(cevir).observe(n,{childList:true,characterData:true,subtree:true});
}
function mkGenislik(){var ul=$('#li-mk-liste');if(ul&&!ul.hidden)tumuYaz(ul,'li-mk-tumu',mk.tumu)}
function mkKur(){
  if(DAR&&DAR.addEventListener)DAR.addEventListener('change',mkGenislik);
  var fs=$('#gorsel-secim'),p=$('#li-mk'),r=mkRadyo();if(!fs||!p||!r)return;
  mkNotAd();
  var onceki=mkSecili();
  if(S.depo(MK_KAYNAK)==='medya'){r.checked=true;onceki='medya'}
  mk.kaynak=onceki;mkGoster();
  fs.addEventListener('change',function(ev){
    var t=ev.target;if(!t||t.name!=='gorsel')return;
    var v=mkSecili();
    /* deneme görseli harcanırken seçim kilitli (kabuk Görselsiz/Stok'u kilitler; Kendi medyan da beklesin) */
    if((S.stokHarciyor&&S.stokHarciyor())||fs.getAttribute('aria-busy')==='true'){
      if(t===r||mk.kaynak==='medya'){var es=$('#gorsel-secim input[value="'+(mk.kaynak||'yok')+'"]');if(es)es.checked=true}
      if(t===r)S.toast(S.GORSEL_MESGUL);
      return;
    }
    mkKaynak(v);
    if(v==='medya'){
      if(gIs)gIs.gorselli=false;
      if(g.dr==='yuk'&&!g.harciyor)gSifir();
      S.durum(T('Kendi medyan seçildi: bu tarayıcıdaki medyadan seç ya da dosya yükle.','Your media selected: pick from the media in this browser or upload a file.'));
    }
  });
  d.addEventListener('studyo:hak',mkKoru);d.addEventListener('studyo:harca',mkKoru);setTimeout(mkKoru,12100);
  var id=S.depo(MK_ID);
  if(SAF.ekIdGecerli(id))ekGetir(id).then(function(k){if(k&&!mk.id){mk.id=k.id;mk.b=ekBasvuruYap(k);mkSeciliYaz(k);mkIsaretle()}else if(!k)S.depo(MK_ID,null)});
  else if(id)S.depo(MK_ID,null);
  p.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('button,a[data-mk-olustur]'):null;if(!b||!p.contains(b))return;
    /* A3-1: oluşturma yolları bağlantı; değiştirici tuşla (yeni sekme) tarayıcıya bırakılır, sayfa konuyu taşımadan açılır */
    if(b.tagName==='A'){if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button)return;ev.preventDefault();mkOlustur(b.getAttribute('data-mk-olustur')==='video'?'video':'gorsel');return}
    if(b.hasAttribute('data-mk-id'))mkTik(b);
    else if(b.classList.contains('li-medya-tumu'))tumuGoster(b);
    else if(b.getAttribute('data-mk')==='kaldir')mkKaldir();
    else if(b.getAttribute('data-mk')==='degis')mkDegis();
    else if(b.id==='li-mk-birak'){if(ek.mesgul)return;var i=$('#li-mk-dosya');if(i){i.value='';i.click()}}
  });
  var inp=$('#li-mk-dosya'),kb=$('#li-mk-birak');
  if(inp)inp.addEventListener('change',function(){mkYukle(inp.files,kb)});
  if(kb){
    var say=0;
    var ust=function(ev){if(!ev.dataTransfer||Array.prototype.indexOf.call(ev.dataTransfer.types||[],'Files')<0)return false;ev.preventDefault();return true};
    kb.addEventListener('dragenter',function(ev){if(ust(ev)){say++;kb.classList.add('li-mk-ustunde')}});
    kb.addEventListener('dragover',function(ev){if(ust(ev))ev.dataTransfer.dropEffect=ek.mesgul?'none':'copy'});
    kb.addEventListener('dragleave',function(){if(--say<=0){say=0;kb.classList.remove('li-mk-ustunde')}});
    kb.addEventListener('drop',function(ev){ev.preventDefault();say=0;kb.classList.remove('li-mk-ustunde');if(ev.dataTransfer&&ev.dataTransfer.files&&ev.dataTransfer.files.length)mkYukle(ev.dataTransfer.files,kb)});
  }
}

/* ---- L9: sonuç hiyerarşisi ----
   B2-1 + B8-2: panel.js tek birincil sırası .st-uret'i her görünümde önce seçer. Sonuç ve hata görünümünde (kabuk .st-onizle
   data-gorunum yazar) #uret btn-ink alır: panel.js onu aday saymaz, birincil sıradaki [data-birincil]'e geçer (yayın kartının
   "LinkedIn'de paylaş"ı ya da #hata-tekrar). Karar tek yerde: aday [data-birincil] yoksa (ör. paylaş pasif, yerine geçen
   "Düzenle" / "Kuyrukta gör" de yok) #uret btn-ink almaz ve birincil kalır; sayfa birincilsiz kalmaz. Görünüm studyo-linkedin.css'te (#uret.btn-ink çizgi);
   kabuğun #uret mantığı ve metni aynen. Gözlemci .st-onizle alt ağacında görünüm + gizli/pasif/meşgul değişimini izler. */
function birincilYaz(){var p=$('.st-onizle'),u=$('#uret');if(!p||!u)return;
  var ik=SAF.formIkincil(p.getAttribute('data-gorunum'))&&$$('[data-birincil]',p).some(function(x){return x!==u&&SAF.adayMi(x)});
  if(ik===u.classList.contains('btn-ink'))return;
  if(ik)u.classList.add('btn-ink');else u.classList.remove('btn-ink');
  if(typeof window.smcBirincil==='function')window.smcBirincil()}
/* B8-1: kabuk #hata-kod'a tek satır metin yazar; burada kod ayrı satır, istek no ilk 8 karakter (tamamı title) + kopyala simge düğmesi.
   Kabuk yeniden yazınca (yeni hata) gözlemci yeniden böler; kendi yazdığımız öğeler varsa dokunulmaz. */
var KOPYA_IK=[['rect',{x:'9',y:'9',width:'12',height:'12',rx:'2'}],['path',{d:'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'}]];
function hataKodYaz(){var p=$('#hata-kod');if(!p||p.firstElementChild)return;var a=SAF.hataKodAyir(p.textContent);if(!a)return;
  p.textContent='';
  var s1=el('span','li-kod-satir',a.kodAd+': ');s1.appendChild(el('span','li-kod-deger',a.kod));p.appendChild(s1);
  if(!a.istek)return;
  var s2=el('span','li-kod-satir',a.istekAd+': '),v=el('span','li-kod-deger',a.kisa);v.title=a.istek;s2.appendChild(v);
  var ad=T('İstek numarasını kopyala','Copy request ID'),b=el('button','btn btn-hafif btn-kucuk li-istek-kopya');b.type='button';b.title=ad;b.setAttribute('aria-label',ad);
  var NS='http://www.w3.org/2000/svg',ik=d.createElementNS(NS,'svg');ik.setAttribute('class','ikon');ik.setAttribute('viewBox','0 0 24 24');ik.setAttribute('aria-hidden','true');ik.setAttribute('focusable','false');svgDoldur(ik,KOPYA_IK);b.appendChild(ik);
  b.addEventListener('click',function(){S.kopyala(a.istek,function(){toastAc({metin:T('İstek numarası kopyalandı.','Request ID copied.'),tur:'basari'})},
    function(){toastAc({metin:T('Otomatik kopyalanamadı. İstek no: ','Couldn’t copy automatically. Request ID: ')+a.istek})})});
  s2.appendChild(b);p.appendChild(s2)}
function l9Kur(){var MO=window.MutationObserver,p=$('.st-onizle'),hk=$('#hata-kod');
  if(MO&&p)new MO(birincilYaz).observe(p,{subtree:true,childList:true,attributes:true,attributeFilter:['data-gorunum','hidden','disabled','aria-disabled','aria-busy']});
  if(MO&&hk)new MO(hataKodYaz).observe(hk,{childList:true});
  birincilYaz();hataKodYaz()}

/* ---- L10: form ilk kullanım ve alanlar ----
   A1-7: #konu-sayac yalnız 240+ karakterde görünür (hidden) ve yalnız o zaman #konu'nun aria-describedby'ında durur. Kabuk sayacı her değişimde (yazma, çip, aktarım) yeniden yazar; gözlemci
   o yazımı izler, böylece kabuğa dokunmadan her yol kapsanır. A1-3: amaç doluysa "Sektör ve amaç" özetinde "· amaç var" (#hedef-ozet).
   N5: seçili marka sesi örnek gönderi taşıyorsa "Yazının sesi" içinde tek satır (#stil-ses); smc-ses.js seçim/kayıt/silme/hesap
   yüklemesinde #ses-sec-ozet'i yeniden yazar, gözlemci onu izler. İstem ve gövde aynen (style'ı kabuk + SMCSes.stilAl kurar). */
/* sayı kabuğun yazdığı sayıdır (konuda boşluklar tek sayılır): eşik ile görünen sayı ayrışmaz */
function sayacGoster(alan,max){var k=$('#'+alan),s=$('#'+alan+'-sayac');if(!k||!s)return;var n=parseInt(s.textContent,10),g=SAF.sayacGorunur(isNaN(n)?k.value.length:n,max);if(s.hidden===g)s.hidden=!g;
  var a=k.getAttribute('aria-describedby')||'',v=SAF.sayacAciklama(a,g,s.id);if(v!==a){if(v)k.setAttribute('aria-describedby',v);else k.removeAttribute('aria-describedby')}}
function konuSayacYaz(){sayacGoster('konu',300)}
/* li2ux1: amaç ve örnek metin sayaçları da aynı kuralla (160 / 2400). Alanlarda maxlength yok: yapıştırılan metin sessizce kesilmez, aşımı kabuk (dogrula) söyler. */
function ayarSayacYaz(){sayacGoster('hedef',200);sayacGoster('stil',3000)}
/* li2ux1: amaç hatası metin 200'e inince silinir (kabuk örnek metinde bunu yapar, amaçta yapmaz); kapalı açılırın içinde de kalmaz: görünür
   olunca "Sektör ve amaç" açılır (odak ilk hatada kalır). */
function hedefHataSil(){var h=$('#hedef'),e=$('#hedef-hata');if(!h||!e||e.hidden||h.value.replace(/\s+/g,' ').trim().length>200)return;e.textContent='';e.hidden=true;h.removeAttribute('aria-invalid')}
function hedefHataAc(){var e=$('#hedef-hata'),a=e&&!e.hidden&&e.closest('details');if(a&&!a.open)a.open=true}
function hedefOzetYaz(){var h=$('#hedef'),o=$('#hedef-ozet');if(!h||!o)return;var g=!!h.value.trim();if(o.hidden===g)o.hidden=!g}
function stilSesYaz(){var p=$('#stil-ses');if(!p)return;var k=null;try{k=window.SMCSes&&SMCSes.kaynak?SMCSes.kaynak():null}catch(e){k=null}
  var g=SAF.sesOrnekVar(k);if(p.hidden===g)p.hidden=!g}
function l10Kur(){var MO=window.MutationObserver,k=$('#konu'),s=$('#konu-sayac'),h=$('#hedef'),hh=$('#hedef-hata'),so=$('#ses-sec-ozet');
  if(k)k.addEventListener('input',konuSayacYaz);
  if(MO&&s)new MO(konuSayacYaz).observe(s,{childList:true,characterData:true,subtree:true});
  ['hedef','stil'].forEach(function(x){var a=$('#'+x),y=$('#'+x+'-sayac');if(a)a.addEventListener('input',ayarSayacYaz);if(MO&&y)new MO(ayarSayacYaz).observe(y,{childList:true,characterData:true,subtree:true})});
  if(h){h.addEventListener('input',hedefOzetYaz);h.addEventListener('change',hedefOzetYaz);h.addEventListener('input',hedefHataSil)}
  if(MO&&hh)new MO(hedefHataAc).observe(hh,{attributes:true,attributeFilter:['hidden']});
  if(MO&&so)new MO(stilSesYaz).observe(so,{childList:true,characterData:true,subtree:true});
  window.addEventListener('pageshow',function(){konuSayacYaz();ayarSayacYaz();hedefOzetYaz()});
  konuSayacYaz();ayarSayacYaz();hedefOzetYaz();stilSesYaz()}
/* li2ux8 (1.1): Ton, Marka sesi ve Örnek metin tek grupta ("Yazının sesi", #stil-acilir: kabuğun hata yolları bu kimliği açar). Kapalıyken
   özet: ton (kabuk ozetYaz) · seçili marka sesi (#ses-ozet) · örnek metin var (#ornek-ozet). Kabuğun karakter sayılı #stil-ozet'i gizli durur,
   yalnız izlenir: örnek metni kod yazsa da özet doğru kalır. İstek gövdesi alan adlarından kurulur, grup onu değiştirmez. */
function sesGrupYaz(){
  var s=$('#ses-sec'),o=$('#ses-ozet'),x=$('#stil'),y=$('#ornek-ozet');
  /* "Yeni marka sesi ekle…" bir eylemdir: pencere açılana kadar özet yürürlükteki sesi söyler */
  if(s&&o&&s.value!=='yeni:'){
    var sc=s.closest('.ses-secim'),b=s.options[s.selectedIndex],ad=sc&&sc.hidden?'':SAF.sesOzetAd(s.value,b?b.textContent:'',EN),m=ad?' · '+ad:'';
    if(o.textContent!==m)o.textContent=m;
    if(o.hidden===!!m)o.hidden=!m;
  }
  if(x&&y){var g=!!x.value.trim();if(y.hidden===g)y.hidden=!g}
}
/* Marka sesi notu (kaydedilemedi, sunucu kabul etmedi) kapalı grupta kalmaz: grup açılır. Hatada smc-ses.js odağı #ses-ac'a verir ama grup
   kapalıyken veremez; açılınca aynı düğme (gizliyse seçim) odaklanır. */
function sesNotAc(){
  var n=$('#ses-not'),a=$('#stil-acilir'),b=$('#ses-ac');if(!n||n.hidden||!a||a.open||!n.matches('.not-hata,.not-uyari'))return;
  a.open=true;if(!n.classList.contains('not-hata'))return;
  if(!b||!b.getClientRects().length)b=$('#ses-sec');if(b)b.focus();
}
function sesGrupKur(){
  var MO=window.MutationObserver,s=$('#ses-sec'),x=$('#stil'),n=$('#ses-not');
  if(s)s.addEventListener('change',sesGrupYaz);if(x)x.addEventListener('input',sesGrupYaz);
  if(MO){
    ['ses-sec','ses-sec-ozet','stil-ozet'].forEach(function(k){var e=$('#'+k);if(e)new MO(sesGrupYaz).observe(e,{childList:true,characterData:true,subtree:true})});
    if(n)new MO(sesNotAc).observe(n,{attributes:true,attributeFilter:['hidden','class'],childList:true});
  }
  window.addEventListener('pageshow',sesGrupYaz);
  sesGrupYaz();
}
/* li2ux8 (7.1): ≤1023'te duvar formun altında kalıyordu; form tek satıra iner (studyo-linkedin.css; Görsel'deki gk2ux4 kalıbının aynısı).
   Satır, formun duvarda da açık kalan tek parçası olan başlık bloğundadır (kabuk formDuvar öteki çocukları inert yapar). Konu ve alanlar
   yerinde durur; duvar kalkınca form kendiliğinden açılır, odak satırın düğmesindeyse konuya geçer.
   dalga1e: sonuç hazırken de aynı satır ("Konu ve ayarlar"). Yeni sonuç ve geri getirilen taslak kapalı başlar (cfg.goster kapatır); üretim
   sürerken açık sayılır: vazgeçince, hatada ve e-posta doğrulamasında kabuk konuya odak verebilsin. Duvarın özniteliğiyle karışmaz. */
function formKatla(){
  var f=$('#form'),b=f&&f.querySelector('.st-sayfa-bas'),du=$('#d-duvar'),ko=$('#konu'),o=$('.st-onizle'),an=$('#aktarim-not');
  if(!b||!du||!ko||!window.MutationObserver)return;
  var sat=el('div','li-konu-satir'),me=el('p','li-konu-metin'),dg=el('button','btn btn-cizgi btn-kucuk li-konu-ac'),sn=el('p','not not-uyari li-konu-not');
  var ek=false,tel=null;sn.id='li-konu-not';sn.hidden=true;
  dg.type='button';dg.setAttribute('aria-controls','form');
  /* tas6: telefonda sonuç satırında yalnız simge görünür; ad düğmenin içinde yazılı kalır */
  var dy0=el('span','li-konu-yazi');dg.appendChild(simge(['M4 7h10M18 7h2M4 17h2M10 17h10','M16 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M8 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4']));dg.appendChild(dy0);
  function sonucta(){return !!o&&du.hidden&&o.getAttribute('data-gorunum')==='sonuc'}
  function yazimda(){return !!o&&o.getAttribute('data-gorunum')==='yuk'} /* tas7: üretim sürerken satır sonuçtaki yerinde durur */
  function yaz(){
    var s=sonucta(),w=yazimda(),a=f.hasAttribute(s?'data-sonuc-acik':'data-form-acik'),k=ko.value.replace(/\s+/g,' ').trim();
    me.textContent=(s||w)&&k?T('Konu: ','Topic: ')+k:SAF.konuSatir(ko.value,EN);
    me.hidden=a; /* dalga3a: form açıkken konu zaten alanında yazılı */
    dy0.textContent=a?T('Formu gizle','Hide form'):s||w?T('Konu ve ayarlar','Topic & settings'):T('Formu göster','Show form');
    dg.setAttribute('aria-expanded',a?'true':'false');
    /* plan bilgisi alınamadı uyarısı (kabuk #st-kota-uyari) kapalı formun içinde kalır: başlığı satırın altında söylenir (#brif-kota ile aynı söz) */
    var uy=$('#st-kota-uyari'),ub=$('#st-kota-uyari-b'),u=s&&!a&&!!uy&&!uy.hidden&&!!ub;
    if(u&&!ek){ek=true;b.appendChild(sn)}
    sn.hidden=!u;sn.textContent=u?ub.textContent+T('. “Konu ve ayarlar”ı açıp yeniden dene.','. Open “Topic & settings” to try again.'):'';
    if((s||w)&&!u)dg.removeAttribute('aria-describedby');else dg.setAttribute('aria-describedby',u?'li-konu-not':'duvar-baslik');
    if(s&&!a)dg.title=dy0.textContent;else dg.removeAttribute('title');
    esle();if(tel)tel(s,a,w);
  }
  /* tas3: ≥1024'te sonuçta form sağdan çekmece. Durum tek yerde (sonucta + data-sonuc-acik); body öznitelikleri, üst şerit ve arka planın
     inert'i yalnız esle'de yazılır. Üretim başlayınca görünüm 'yuk' olur: çekmece kendiliğinden kapanır, aynı form yine sağ panel. */
  var gm=window.matchMedia&&window.matchMedia('(min-width:1024px)'),ac=$('#ts-ayar-ac'),kp=$('#ts-ayar-kapat'),bk=$('#ts-brif-konu'),mu=[];
  function durgun(ust){
    [].forEach.call(ust.children,function(x){
      if(x===f||x.inert||/^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE|DIALOG)$/.test(x.tagName)||x.matches('[aria-live],[role=status],[role=alert],.ck-toast,.ckb,.ckb-bosluk'))return;
      if(x.contains(f)||x.querySelector('dialog,[aria-live],.ck-toast')){durgun(x);return}
      x.inert=true;mu.push(x)})}
  function cekmecede(){return d.body.hasAttribute('data-ts-ayar')}
  function esle(){
    var s=sonucta(),c=s&&!!gm&&gm.matches&&f.hasAttribute('data-sonuc-acik'),B=d.body,uy=$('#st-kota-uyari'),ub=$('#st-kota-uyari-b'),k=ko.value.replace(/\s+/g,' ').trim();
    if(bk){bk.textContent=uy&&!uy.hidden&&ub?ub.textContent+T('. “Konu ve ayarlar”ı açıp yeniden dene.','. Open “Topic & settings” to try again.'):k;bk.title=k}
    if(ac)ac.setAttribute('aria-expanded',c?'true':'false');
    if(s!==B.hasAttribute('data-ts-sonuc'))B.toggleAttribute('data-ts-sonuc',s);
    /* paylaş sırası: birincil önce, "Diğer" sonda; klavye sırası görünen sırayla aynı (kart studyo-linkedin-yayin.js'te bir kez kurulur) */
    var dy=s&&$('#li-yayin .li-yy-diger');if(dy&&dy.nextElementSibling)dy.parentNode.appendChild(dy);
    if(c===cekmecede())return;
    B.toggleAttribute('data-ts-ayar',c);
    if(c)durgun(B);else mu.splice(0).forEach(function(x){x.inert=false});
    [['role','dialog'],['aria-modal','true'],['aria-labelledby','h-index']].forEach(function(x){if(c)f.setAttribute(x[0],x[1]);else f.removeAttribute(x[0])});
  }
  /* odak, çekmeceyi açan düğmeye döner */
  function cekKapat(){if(!cekmecede())return;sonucAc(false);if(ac)ac.focus({preventScroll:true})}
  if(ac)ac.addEventListener('click',function(){sonucAc(true);f.scrollTop=0;ko.focus({preventScroll:true})});
  if(kp)kp.addEventListener('click',cekKapat);
  d.addEventListener('keydown',function(e){
    if(!cekmecede()||e.defaultPrevented||d.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){if(e.isComposing)return;e.preventDefault();cekKapat();return}
    /* açık çerez bandı çekmecenin yanında kullanılır: Tab ikisi arasında döner, arkadaki sayfaya çıkmaz */
    if(e.key!=='Tab')return;
    var g=[f].concat($$('.ckb')).map(function(k){return $$('a[href],button,input,select,textarea,summary,[tabindex]',k).filter(function(x){return !x.disabled&&x.tabIndex>=0&&x.getClientRects().length&&!x.closest('[inert]')})}).filter(function(l){return l.length});
    g.some(function(l,n){
      if(l[e.shiftKey?0:l.length-1]!==d.activeElement)return false;
      var y=g[(n+(e.shiftKey?g.length-1:1))%g.length];e.preventDefault();y[e.shiftKey?y.length-1:0].focus();return true});
  });
  /* perdeye basış: arka plan inert, hedef formu saran öğe olur */
  d.addEventListener('pointerdown',function(e){if(cekmecede()&&e.target!==f&&e.target.contains&&e.target.contains(f)){e.preventDefault();cekKapat()}});
  /* 1024 eşiği: genişlerken çekmece yalnız odak formdaysa açık kalır; daralırken form olduğu gibi sürer, arka plan serbest kalır */
  function esikGec(){if(gm.matches&&sonucta()&&f.hasAttribute('data-sonuc-acik')&&!f.contains(d.activeElement))sonucAc(false);else esle(); /* tas7 */ if(!gm.matches&&yazimda())setTimeout(function(){var a=d.activeElement,z=$('#yuk-vazgec');if(z&&!gm.matches&&yazimda()&&(!a||a===d.body||f.contains(a)))z.focus({preventScroll:true})},0)}
  if(gm&&gm.addEventListener)gm.addEventListener('change',esikGec);
  /* özniteliği kabuk geçişindeki goster da yazar: ardından data-gorunum değişir, aşağıdaki gözlemci yaz'ı çağırır (ayrı gözlemci yok) */
  function sonucAc(a){if(a)f.setAttribute('data-sonuc-acik','');else f.removeAttribute('data-sonuc-acik');yaz()}
  dg.addEventListener('click',function(){
    if(!sonucta()){f.toggleAttribute('data-form-acik');yaz();return}
    var a=!f.hasAttribute('data-sonuc-acik');sonucAc(a);if(a)ko.focus();
  });
  sat.appendChild(me);sat.appendChild(dg);b.insertBefore(sat,b.querySelector('.ts-brif'));tel=telKur(sat,gm,sonucAc);yaz();
  new MutationObserver(function(){
    if(du.hidden){f.removeAttribute('data-form-acik');if(d.activeElement===dg)ko.focus()}
    yaz();
  }).observe(du,{attributes:true,attributeFilter:['hidden']});
  if(o){
    var vz=$('#yuk-vazgec'),bz=0,basildi=false,kapali=false;
    new MutationObserver(function(){
      if(!yazimda()){yaz();return}
      var dar=!!gm&&!gm.matches,ak=d.activeElement;bekleYaz();kapali=basildi;sonucAc(true);bz=Date.now();if(!dar)return;
      /* telefonda form kapanır: ekran sonuçtaki gibi baştan başlar, odak kapanan alanda kalmaz, ekrandaki tek düğmeye geçer */
      window.scrollTo({top:0,behavior:'instant'});if(vz&&(!ak||ak===d.body||f.contains(ak)))vz.focus({preventScroll:true});
    }).observe(o,{attributes:true,attributeFilter:['data-gorunum']});
    /* Vazgeç basılan düğmenin yerine gelir: çift dokunuş ve basılı Enter üretimi durdurmaz. "Yeniden yaz"dan sonra Vazgeç formu kapalı, odağı o düğmede bırakır */
    if(vz){d.addEventListener('click',function(e){if(e.detail>0&&Date.now()-bz<400&&vz.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}},true);
      vz.addEventListener('keydown',function(e){if(e.repeat)e.preventDefault()});
      vz.addEventListener('click',function(){setTimeout(function(){if(kapali&&sonucta()&&gm&&!gm.matches){var y=$('.li-konu-yeniden',sat);sonucAc(false);if(y)y.focus({preventScroll:true})}},0)});
    }
    /* kabuğun işleyicisinden önce: "Konuyu değiştir" açık forma odaklanır, "Son taslağa dön" kapalı formla kaydırır */
    d.addEventListener('click',function(e){
      if(!e.target.closest)return;
      if(e.target.closest('.li-konu-yeniden')){basildi=true;setTimeout(function(){basildi=false},0)}
      if(e.target.closest('#yeni-taslak'))sonucAc(true);else if(e.target.closest('#hata-son,#duvar-son'))sonucAc(false);
    },true);
    /* geniş ekranda yazarken ekran daralırsa form elin altından kapanmaz */
    f.addEventListener('focusin',function(e){if(sonucta()&&!b.contains(e.target)&&!f.hasAttribute('data-sonuc-acik'))sonucAc(true)});
    /* konu alanının notu (aktarım, açılamayan taslak) kapalı formda kaybolmaz */
    if(an)new MutationObserver(function(){if(!an.hidden&&sonucta())sonucAc(true)}).observe(an,{attributes:true,attributeFilter:['hidden'],childList:true});
    /* uyarı ilk hatada, bu olaydan hemen sonra kurulur: o zaman izlenmeye başlar */
    var iz=null;d.addEventListener('studyo:hak',function(){setTimeout(function(){
      var u=$('#st-kota-uyari');if(u&&u!==iz){iz=u;new MutationObserver(yaz).observe(u,{attributes:true,attributeFilter:['hidden'],childList:true,characterData:true,subtree:true})}
      yaz();
    },0)});
  }
  /* ekran 1024'ü geçince (tablet döner, pencere büyür) satır CSS ile kalkar ve tarayıcı odağı bazen olaydan önce, bazen sonra body'ye bırakır:
     odak düğmedeyken kaybolduysa duvar başlığına (form kilitli), sonuçta konuya geçer. Kullanıcı kendisi çıktıysa (düğme görünürken blur) dokunulmaz.
     Pencere odaksızken focus/blur olayı gelmez: odak hâlâ düğmedeyse bayrak aranmaz; pencere değişince gelen blur bayrağı silmez. */
  var db=$('#duvar-baslik'),od=false;
  function odakGec(){var a=d.activeElement;var s=sonucta();if((du.hidden&&!s)||dg.getClientRects().length||(a!==dg&&!(od&&(!a||a===d.body))))return;od=false;(s?ko:db).focus({preventScroll:true})}
  if(gm&&gm.addEventListener&&db){
    dg.addEventListener('focus',function(){od=true});
    dg.addEventListener('blur',function(){if(dg.getClientRects().length){if(d.activeElement!==dg)od=false}else setTimeout(odakGec,0)});
    gm.addEventListener('change',odakGec);
  }
  ko.addEventListener('input',yaz);
  /* kod konuyu yazarsa (geçmişten dönüş, aktarım) kabuk sayacı da yeniler: satır onu izler */
  var sy=$('#konu-sayac');if(sy)new MutationObserver(yaz).observe(sy,{childList:true,characterData:true,subtree:true});
}

/* tas6: telefon ve tablet sonucu (<1024). Üst satır: konu + simge düğmeler; ekranın altında tek yapışık çubuk (#li-arac): o anki paylaş
   eylemi, Kopyala, Düzenle, Metni ayarla. Öğeler kopyalanmaz, taşınır: dinleyiciler ve yayın akışı aynı kalır. ≥1024'te, form açılınca ya da
   sonuç kapanınca hepsi eski yerine döner. Kısa pencerede (≤500) çubuk taslağın altında, akışta kalır. */
function simge(yollar){
  var NS='http://www.w3.org/2000/svg',s=d.createElementNS(NS,'svg');
  [['class','ikon li-i'],['viewBox','0 0 24 24'],['aria-hidden','true'],['focusable','false']].forEach(function(x){s.setAttribute(x[0],x[1])});
  yollar.forEach(function(y){var p=d.createElementNS(NS,'path');p.setAttribute('d',y);s.appendChild(p)});return s}
/* taşınan öğe odağı elinde tutar */
function tasi(oge,is){var a=d.activeElement,od=a&&a!==d.body&&oge.contains(a);is();if(od&&d.activeElement!==a)a.focus({preventScroll:true})}
function telKur(sat,gm,sonucAc){
  var ar=$('#li-arac'),so=$('#d-sonuc'),ur=$('#uret'),yk=window.matchMedia&&window.matchMedia('(min-height:501px)'),yer=[],son=[false,false,false];
  if(!ar||!so||!ur||!gm)return null;
  var ye=el('button','btn btn-cizgi btn-kucuk li-konu-yeniden'),yb=el('span','li-konu-bedel'),ge=el('a','btn btn-cizgi btn-kucuk li-konu-gecmis'),ga=T('Geçmiş','History');
  ye.type='button';ye.appendChild(simge(['M20 11a8 8 0 0 0-14.3-4.3L3.5 9M3.5 4v5h5M4 13a8 8 0 0 0 14.3 4.3l2.2-2.3M20.5 20v-5h-5']));ye.appendChild(yb);
  var gh=T('/hesap/gecmis','/en/hesap/history');ge.href=gh;ge.title=ga;ge.setAttribute('aria-label',ga);ge.appendChild(simge(['M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.3M3.5 3.8v4.5H8','M12 7.5V12l3 2']));
  sat.appendChild(ye);sat.appendChild(ge);
  /* aynı üretim düğmesi çalışır; form önce açılır ki eksik alan ya da kilit nedeni görünsün (üretim başlayınca form zaten açılır) */
  ye.addEventListener('click',function(){sonucAc(true);if(ur.disabled||ur.getAttribute('aria-disabled')==='true')$('#konu').focus();else{ur.focus({preventScroll:true});ur.click()}});
  /* yer değiştiren her öğe eski yerinde bir işaret bırakır */
  function gotur(x,hedef,once){
    if(!x||yer.some(function(k){return k.x===x}))return;
    var k={x:x,iz:d.createComment('tas6')};x.parentNode.insertBefore(k.iz,x);yer.push(k);
    tasi(x,function(){hedef.insertBefore(x,once||null)})}
  function geri(sec){
    yer=yer.filter(function(k){if(!sec(k.x))return true;
      if(k.iz.parentNode)tasi(k.x,function(){k.iz.parentNode.replaceChild(k.x,k.iz)});return false})}
  /* çubuğun ilk düğmesi: hesap bağlı değilse "Hesap bağla", yoksa paylaş / kuyrukta gör / yeniden aç (hangisi görünürse) */
  function cubuk(){
    var hb=$('.li-yy-hesap>.li-yy-bir')||yer.map(function(k){return k.x}).filter(function(x){return x.matches('.li-yy-bir:not(.li-yy-gonder,.li-yy-kuyrukta,.li-yy-yeniden)')})[0],bag=!!hb&&!hb.hidden;
    var asil=$$('#d-sonuc :is(.li-yy-asama,.li-yy-gonder,.li-yy-kuyrukta,.li-yy-yeniden)');
    geri(function(x){return bag?asil.indexOf(x)>=0:x===hb});
    (bag?[hb]:asil).forEach(function(x){gotur(x,ar,$('#li-kopya'))});
  }
  /* panel.js tek ambere belge sırasıyla karar verir; çubuk kartın ardına taşınınca sıra şaşmasın: çubuktaki ilk birincilin eski yerinden
     sonra gelenler (ör. "Hesap bağla" varken "Şimdi yayınla") o sürece aday olmaz */
  function oncelik(al){
    var degis=false,bas=al?yer.filter(function(k){return k.x.hasAttribute('data-birincil')&&!k.x.hidden&&ar.contains(k.x)})
      .sort(function(a,b){return a.iz.compareDocumentPosition(b.iz)&4?-1:1})[0]:null;
    $$('#li-yayin [data-birincil],[data-li-bekler]').forEach(function(x){
      var sonra=!!bas&&x!==bas.x&&!ar.contains(x)&&!!(bas.iz.compareDocumentPosition(x)&4),bek=x.hasAttribute('data-li-bekler');
      if(sonra&&!bek){x.setAttribute('data-li-bekler','');x.removeAttribute('data-birincil');degis=true}
      else if(!sonra&&bek){x.removeAttribute('data-li-bekler');if(x.classList.contains('btn-ana'))x.setAttribute('data-birincil','');degis=true}});
    if(degis&&typeof window.smcBirincil==='function')window.smcBirincil();
  }
  function esle(){
    var t=son[0]&&!gm.matches,u=t&&!son[1],w=son[2]&&!gm.matches,al=u&&!!yk&&yk.matches,bd=$('.st-bedel',ur),dg=$('.li-konu-ac',sat);
    yb.textContent=bd?bd.textContent.trim():'';yb.hidden=!yb.textContent;
    ye.title=T('Yeni taslaklar yaz','Write new drafts');ye.setAttribute('aria-label',ye.title+(yb.textContent?' · '+yb.textContent:''));
    ye.hidden=ge.hidden=!(u||w);sat.toggleAttribute('data-li-ust',u||w);
    sat.toggleAttribute('data-li-bekle',w);ye.disabled=w;if(dg)dg.disabled=w; /* tas7: beklerken aynı satır, çalışmayan düğmelerle */
    if(w){ge.removeAttribute('href');ge.setAttribute('role','link');ge.setAttribute('aria-disabled','true')}
    else{ge.href=gh;ge.removeAttribute('role');ge.removeAttribute('aria-disabled')}
    if(u)gotur($('#son-menu[data-grup]')||$('#yeni-taslak'),sat);else geri(function(x){return x.id==='son-menu'||x.id==='yeni-taslak'});
    if(t)gotur($('#li-arac-paylas'),$('.li-metin'),$('#li-arac-not'));else geri(function(x){return x.id==='li-arac-paylas'});
    if(al){gotur(ar,so);cubuk()}else{geri(function(x){return x.matches('.li-yy-bir,.li-yy-gonder,.li-yy-asama')});geri(function(x){return x===ar})}
    ar.toggleAttribute('data-li-alt',al);
    if(al)ar.classList.remove('li-arac--serbest','li-arac--yapisik');
    oncelik(al);
  }
  /* çubuktan paylaşınca hata ya da hızlı paylaşım adımları yayın kartında, çubuğun altında kalır: ilk çıkan kutu bir kez görünür alana kaydırılır
     (arada başka taslağa geçildiyse kaydırılmaz). Yalnız kaydırır: odak ve duyuru yayın kartının işi. Yakalama evresinde dinlenir ki düğmenin kendi işinden önce işaretlensin. */
  var iste=false;
  so.addEventListener('click',function(e){if(e.target.closest('#sekmeler'))iste=false;else if(e.target.closest('#li-arac[data-li-alt]>:is(.li-yy-gonder,.li-yy-yeniden)'))iste=true},true);
  function goster(){
    if(!iste)return;
    var k=$('#li-yayin :is(.li-yy-cikti>.ck-uyari--hata,.li-yy-hata:not([hidden]),.li-yy-hizli:not([hidden]))'),g=$('.li-yy-gonder',ar);
    if(k){iste=false;k.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
    else if(!g||g.hidden)iste=false;
  }
  if(yk&&yk.addEventListener)yk.addEventListener('change',esle);
  if(gm.addEventListener)gm.addEventListener('change',esle);
  /* yayın kartı, kabuk menüsü ve hesap durumu sonradan gelir. Yalnız yeri değişecek öğe taşınır, döngü olmaz */
  new MutationObserver(function(){if(son[0]){esle();goster()}}).observe(so,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  return function(s,a,w){son=[s,a,!!w];esle()};
}

/* tas3: açılış sahnesi. Boşken örnek gönderi, konu yazılınca aynı biçimde iskelet. Yalnız çizer: forma, taslağa ve üretime dokunmaz;
   biçim sekmesi de yalnız örneği değiştirir (yapay zekâ zaten üç biçimi birlikte yazar). */
function sahneKur(){
  var S0=$('#ts-sahne'),ko=$('#konu'),f=$('#form');if(!S0||!ko||!f)return;
  var et=$('.ts-etiket',S0),nt=$('.ts-not',S0),gv=$('.ts-govde',S0),gr=$('.ts-gorsel',S0),fc=$('figcaption',S0),sk=$$('[role=tab]',S0),bicim='hikaye',son='';
  var ORNEK=EN?{
    liste:['4 small changes that keep new members past week one:','1. Cut the welcome screen down to one step.','2. Show a first result within five minutes.','3. On day three, ask “how is it going?” and don’t sell.','4. Call everyone who leaves. Don’t defend, take notes.','Which one are you missing?'],
    gorus:['New sign-ups are the most comforting number a team can look at, and the most misleading.','They tell you how many people walked in, not how many stayed.','The first question on Monday shouldn’t be “How many came?” but “Who stayed, and why?”','Do you agree?']
  }:{
    liste:['Yeni üyeyi ilk haftada kaybetmemek için 4 küçük değişiklik:','1. Karşılama ekranını tek adıma indir.','2. İlk sonucu beş dakikada göster.','3. Üçüncü gün “nasıl gidiyor?” diye sor, satış yapma.','4. Ayrılan herkesi ara, savunma yapma, not al.','Hangisi sizde eksik?'],
    gorus:['Yeni üye sayısı, bir ekibin bakabileceği en rahatlatıcı ve en yanıltıcı rakam.','Kapıdan kaç kişinin girdiğini anlatır; kaçının kaldığını anlatmaz.','Pazartesi toplantısının ilk sorusu “Kaç kişi geldi?” değil, “Kim kaldı, neden?” olmalı.','Katılıyor musunuz?']
  };
  /* hikâye örneği sayfanın kendisinde durur: ilk boyamada kart dolu, betik gelince kaymaz */
  ORNEK.hikaye=$$('p',gv).map(function(p){return p.textContent});
  /* iskelet: bölüm adı + satır genişlikleri (css: .ts-en-1 en kısa … .ts-en-5 en uzun) */
  var IZ={
    hikaye:[[T('Nasıl başladı','How it started'),[5,4]],[T('Ne değişti','What changed'),[5,5,2]],[T('Ne öğrendik','What we learned'),[3]]],
    liste:[['1.',[4]],['2.',[4]],['3.',[3]],['4.',[4]]],
    gorus:[[T('Karşı çıktığın düşünce','The view you disagree with'),[5,2]],[T('Senin görüşün','Your view'),[5,4,1]],[T('Okura soru','A question for readers'),[2]]]
  };
  function koy(e,m){if(e.textContent!==m)e.textContent=m}
  function ciz(){
    var k=ko.value.replace(/\*/g,'').replace(/\s+/g,' ').trim(),g=($('input[name=gorsel]:checked',f)||{}).value||'yok',im=bicim+'|'+g+'|'+k;
    if(im===son)return;son=im;
    S0.classList.toggle('ts-canli',!!k);
    koy(et,k?T('Canlı önizleme','Live preview'):T('Örnek','Sample'));
    koy(nt,k?T('Metni yapay zekâ yazacak; bu, taslağın iskeleti.','AI will write the text; this is the outline of your draft.'):T('Konunu yaz, gönderi burada şekillensin.','Write your topic; the post takes shape here.'));
    gv.textContent='';
    if(!k)ORNEK[bicim].forEach(function(p,i){gv.appendChild(el('p',i?'':'ts-kanca',p))});
    else{
      gv.appendChild(el('p','ts-kanca',k));
      IZ[bicim].forEach(function(b){
        var x=el('div','ts-iz'+(bicim==='liste'?' ts-iz-li':'')),y=el('span','ts-iz-sat');
        b[1].forEach(function(w){y.appendChild(el('i','ts-en-'+w))});
        x.appendChild(el('span','ts-iz-ad',b[0]));x.appendChild(y);gv.appendChild(x)});
    }
    gr.hidden=g==='yok';
    koy(fc,medyaSozu(g));
  }
  function sec(b){bicim=b.dataset.bicim;sk.forEach(function(x){var a=x===b;x.setAttribute('aria-selected',a?'true':'false');x.tabIndex=a?0:-1});gv.setAttribute('aria-labelledby',b.id);ciz()}
  sk.forEach(function(b,i){
    b.addEventListener('click',function(){sec(b)});
    b.addEventListener('keydown',function(e){
      var n=sk.length,h=/^Arrow(Right|Down)$/.test(e.key)?(i+1)%n:/^Arrow(Left|Up)$/.test(e.key)?(i+n-1)%n:e.key==='Home'?0:e.key==='End'?n-1:-1;
      if(h<0)return;e.preventDefault();sk[h].focus();sec(sk[h])})});
  f.addEventListener('input',ciz);f.addEventListener('change',ciz);
  /* hazır konu ve geri getirilen konu alana kodla yazılır; kabuk her seferinde sayacı yeniler */
  var sy=$('#konu-sayac');if(sy&&window.MutationObserver)new MutationObserver(ciz).observe(sy,{childList:true,characterData:true,subtree:true});
  window.addEventListener('pageshow',ciz);
  if(!ko.value.trim()&&($('input[name=gorsel]:checked',f)||{}).value==='yok')son='hikaye|yok|';
  ciz();
  /* Adreste kayıtlı taslak varken ya da son sonuç geri gelirken örnek görünmez (tasarim-sahne.css: data-hazir yoksa sahne gizli, zemin kalır);
     taslak gelirse yerini sonuç alır. Açılamazsa (konu notu çıkar) ya da yanıt gecikirse örnek görünür. Kural Kısa video ile aynı. */
  var bos=$('#d-bos'),uyari=$('#aktarim-not'),geldi=performance.now();
  function taslakYolda(){return !(bos&&bos.hidden)&&/[?&](taslak|draft)=/.test(location.search)&&!(uyari&&!uyari.hidden)&&performance.now()-geldi<12000}
  function goster(){if(taslakYolda())return void setTimeout(goster,150);S0.setAttribute('data-hazir','')}
  /* bu işlev kabuğun DOMContentLoaded işleyicisi İÇİNDE çalışır: burada eklenen DOMContentLoaded dinleyicisi hiç çağrılmaz.
     Son sonuç aynı işleyicide, bundan hemen sonra geri yüklenir; bu yüzden bir tur sonra bakılır */
  setTimeout(goster,0);
  /* yanıt gecikirse zemin boş kalmaz: kart iskeleti + tek durum sözü (ortak dosyanın .ts-yol kuralı) */
  var yol=$('.ts-ust',S0).appendChild(el('span','ts-yol'));yol.setAttribute('role','status');
  setTimeout(function(){if(!taslakYolda())return;S0.setAttribute('data-yolda','');yol.textContent=T('Taslak açılıyor…','Opening draft…')},400);
}

/* li2ux3 DZ-8: araç çubuğu yalnız metin bölümünde yapışır. Kartın altındaki medya kutusunu CSS ayırır (.li-metin); kartın İÇİNDEKİ medya
   (stok görsel, karusel, video) çubuğun yapıştığı yere girince li-arac--serbest yapışkanlığı bırakır, çubuk kendi yerine döner.
   Yer değişmez (yapışkan öğe akışta yerini korur), bu yüzden sınıf ölçüyü geri beslemez. */
/* tas3: ≥1024'te taslak kendi sütununda kayar: görünür alanın sınırı pencere değil o sütun */
function kaydirAlt(){var p=$('#li-panel');return p&&getComputedStyle(p).overflowY==='auto'?p.getBoundingClientRect().bottom-parseFloat(getComputedStyle(p).paddingBottom):window.innerHeight}
function kaydirUst(){var p=$('#li-panel');return p&&getComputedStyle(p).overflowY==='auto'?p.getBoundingClientRect().top:0}
function aracSerbest(){
  var a=$('#li-arac');if(!a||!a.classList||a.hasAttribute('data-li-alt'))return;
  /* "Metni ayarla" açıkken çubuk yer değiştirmez: menü elin altından kaçmaz; kapanınca ilk kaydırmada kural sürer */
  if(a.querySelector('[aria-expanded="true"]'))return;
  var m=$$('#li-gorsel-alan,#li-ek-alan').filter(function(x){return x.getClientRects().length})[0],s=false,p=$('#li-panel');
  if(m){
    /* serbestken bottom:auto olur: yapışma payı sınıfsız okunur */
    a.classList.remove('li-arac--serbest');
    var pay=parseFloat(getComputedStyle(a).bottom)||0;
    s=m.getBoundingClientRect().top<kaydirAlt()-pay;
  }
  a.classList.toggle('li-arac--serbest',s);
  a.classList.toggle('li-arac--yapisik',!s&&!!p&&p.scrollHeight>p.clientHeight+1&&a.getBoundingClientRect().bottom>=kaydirAlt()-(parseFloat(getComputedStyle(a).bottom)||0)-1);
}
function aracIzle(){
  var bek=0,p=$('#li-panel'),R=window.requestAnimationFrame;if(!p||!R)return;
  function iste(){if(!bek)bek=R(function(){bek=0;if(st.ds.length)aracSerbest()})}
  window.addEventListener('scroll',iste,{passive:true,capture:true});window.addEventListener('resize',iste);
  if(window.ResizeObserver)new ResizeObserver(iste).observe(p);
}

function kur(){
  kartBas();gKur();
  var s=$('#sekmeler'),yn=window.matchMedia&&window.matchMedia('(min-width:1024px)');
  /* tas3: ≥1024'te taslak şeridi dikey (solda), altında üç sütun; dört ok da çalışır */
  function sekmeYon(){s.setAttribute('aria-orientation',yn&&yn.matches?'vertical':'horizontal')}
  sekmeYon();if(yn&&yn.addEventListener)yn.addEventListener('change',sekmeYon);
  s.addEventListener('keydown',function(e){var n=st.ds.length;if(!n)return;var i=st.i;
    if(e.key==='ArrowRight'||e.key==='ArrowDown')i=(i+1)%n;else if(e.key==='ArrowLeft'||e.key==='ArrowUp')i=(i-1+n)%n;else if(e.key==='Home')i=0;else if(e.key==='End')i=n-1;else return;
    e.preventDefault();sec(i,true)});
  $('#li-kopya').addEventListener('click',function(){
    if(st.duzen)duzenBitir();var t=metin(),b=this;
    /* L3 B6-1: etiket 2,4 sn "Kopyalandı ✓" (✓ yalnız görsel) + tek toast; #cubuk-not yazılmaz */
    S.kopyala(t,function(){S.olay('copy_ok');var sp=b.lastChild,ok=el('span','li-kopya-ok',' ✓');ok.setAttribute('aria-hidden','true');sp.textContent=T('Kopyalandı','Copied');sp.appendChild(ok);
      /* art arda basınca toast birikmez: öncekini kapatıp yenisini açar (aynı metin yeniden okunur) */
      not('');if(st.kt&&st.kt.kapat)st.kt.kapat();st.kt=toastAc({metin:T('Kopyalandı. LinkedIn’de yeni gönderiye yapıştır.','Copied. Paste it into a new LinkedIn post.'),tur:'basari'});
      clearTimeout(b.liZ);b.liZ=setTimeout(function(){sp.textContent=T('Kopyala','Copy')},2400)},
      function(){S.olay('copy_fb');duzenBasla();var ta=$('#li-duzen');ta.select();not('');
        /* not satırı metnin altında, uzun metinde ekran dışında kalır: kalıcı toast; düzenleme bitince kapanır (duzenBitir) */
        st.kh=toastAc({metin:kabaIsaret()?T('Otomatik kopyalanamadı. Metne basılı tut, açılan menüden Kopyala’yı seç.','Couldn’t copy automatically. Press and hold the text, then choose Copy from the menu.'):T('Otomatik kopyalanamadı. Metin seçili; Ctrl+C / ⌘C ile kopyala.','Couldn’t copy automatically. The text is selected; copy it with Ctrl+C / ⌘C.'),tur:'hata',odakGeri:ta});khYukselt(st.kh)});
  });
  $('#li-duzenle').addEventListener('click',function(){if(st.duzen)duzenBitir(true);else if(this.getAttribute('aria-disabled')!=='true')duzenBasla()});
  var vz=$('#li-vazgec');if(vz)vz.addEventListener('click',duzenVazgec);
  $('#li-duzen').addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();duzenBitir(true);$('#li-duzenle').focus()}});
  $('#li-duzen').addEventListener('input',function(){if(st.ds[st.i])st.ds[st.i].text=this.value;boyDuz(this);hataSil();olcuYaz()});
  if(DZ_BOY)window.addEventListener('resize',function(){if(st.duzen)boyDuz($('#li-duzen'))});
  /* B4-5 + L9 B2-3: "Metni ayarla ▾" kit açılırı (data-ck-acilir-liste: Enter/↓ ilk öğe, Esc tetikleyiciye döner; kapanmayı kit yapar).
     Kısalt, Uzat ve tonlar menüde: seçilen öğe kapanınca gizlenir, odak önce tetikleyiciye alınır (BODY'ye düşmez) ve meşgul simgesi
     tetikleyicide döner. Kilitliyken (aria-disabled) panel açılmaz: yakalama evresinde durdurulur. */
  var tt=$('#li-ton'),tm=$('#li-tm');
  $$('[data-op]').forEach(function(b){if(b.hasAttribute('data-ton'))return;b.addEventListener('click',function(){if(b.getAttribute('aria-disabled')==='true')return;
    var m=!!(tm&&tt&&tm.contains(b));if(m)tt.focus();refine(b.getAttribute('data-op'),null,m?tt:b)})});
  $$('#li-tm [data-ton]').forEach(function(b){b.addEventListener('click',function(){if(b.getAttribute('aria-disabled')==='true')return;if(tt)tt.focus();refine('tone',b.getAttribute('data-ton'),tt)})});
  /* panel yönü: çubuk alta yapışıkken yukarı açılır; üstte yer yoksa (dar ekranda çubuk sayfanın başında) aşağı */
  function tonYon(){var p=$('#li-ton-menu');if(!p||!tt)return;var r=tt.getBoundingClientRect();var y=r.top-kaydirUst();p.classList.toggle('li-ton-panel--alt',y<260&&kaydirAlt()-r.bottom>y)}
  function tonKapali(e){if(!tt||!tt.contains(e.target))return;if(e.type==='keydown'&&!/^(ArrowDown|ArrowUp|Enter| )$/.test(e.key))return;
    /* açmadan önce kilit tazelenir (gün dönmüş olabilir); yeni kilitlendiyse neden bir kez duyurulur */
    var once=tt.getAttribute('aria-disabled')==='true';aracYaz();
    if(tt.getAttribute('aria-disabled')!=='true'){tonYon();return}e.preventDefault();e.stopPropagation();if(!once)S.durum(kilitNeden(kilitAl()))}
  if(tm){tm.addEventListener('click',tonKapali,true);tm.addEventListener('keydown',tonKapali,true)}
  /* L3 B4-4: kalıcı #li-geri düğmesi yok; geri al toast'ta (geriSun) */
  ekKur();mkKur();l9Kur();l10Kur();sesGrupKur();formKatla();sahneKur();
  /* sekmeye dönünce kilit tazelenir: gece yarısı geçtiyse araçlar basılmadan önce kilitli ve nedenli görünür */
  d.addEventListener('visibilitychange',function(){if(!d.hidden&&st.ds.length)aracYaz()});
  window.addEventListener('focus',function(){if(st.ds.length)aracYaz()});
  /* marka sesi kaydedilince karttaki ad güncellenir */
  d.addEventListener('change',function(e){if(e.target&&e.target.closest&&e.target.closest('#ses-form'))setTimeout(kartBas,0)});
  var dlg=$('#ses');if(dlg)dlg.addEventListener('close',kartBas);
  d.addEventListener('smc-uye',kartBas);
  aracIzle();
}

/* Yayınla / Paylaş kartı köprüsü (studyo-linkedin-yayin.js okur). Ağ çağrısı yok: metin, seçili taslak kimliği, medya eki
   (IndexedDB'den Blob; çok görselli karusel PDF'e çevrilir) ve stok fotoğraf. yenile: kart dosyası bağlar; metin/sekme/ek/görsel
   değişince kopruYenile ile çağrılır. */
S.liKopru={
  metin:function(bitir){if(bitir&&st.duzen)duzenBitir();return metin()},
  taslakId:function(){return taslakNo(st.tids[st.i])},
  /* L3 N2(b): seçili sekmenin metni sunucudaki taslaktan farklı mı (elle düzenleme / kanca; "Yayın kuyruğunda aç" sunucu metnini açar) */
  farkli:function(){return sunucudanFarkli(st.i)},
  sira:function(){return st.i},
  /* sonuç nesli: yeni üretim ve Temizle'de artar (oturumsuz kullanıcıda taslak kimliği yok; kart eski çıktıyı buna göre siler) */
  nesil:function(){return ek.nesil},
  ek:function(){return st.ek[st.i]||null},
  ekGetir:ekGetir,karuselPdf:karuselPdf,indir:ekIndirBlob,
  /* PNG/JPEG dışı kare (WebP…) yüklenmeden önce JPEG'e çevrilir: Blob → Promise<Blob image/jpeg> */
  jpeg:function(b){return kareJpeg(b).then(function(p){return new Blob([p.veri],{type:'image/jpeg'})})},
  /* “Yayın kuyruğunda aç” bağlantısı için: seçili sekmenin eki depoda kalıcı mı? Yalnız bellekte duruyorsa (önceki yazma
     başarısız) bir kez daha depoya yazılır. Promise<ek id | null> */
  ekKalici:function(){var e=st.ek[st.i];if(!e)return Promise.resolve(null);
    var b=ek.bellek[e.id];
    if(b)return ekKoy(b).then(function(){if(ek.bellek[e.id]===b)delete ek.bellek[e.id];return e.id},function(){return null});
    return ekOku(e.id).then(function(k){return ekGecerli(k)&&ekBenim(k)?e.id:null},function(){return null})},
  /* seçili sekmenin eki indirilecek dosyaya çevrilir: {blob,ad,tur} ya da null (dosya bu tarayıcıda yok) */
  ekDosya:function(){var e=st.ek[st.i];if(!e)return Promise.resolve(null);
    return ekGetir(e.id).then(function(k){
      if(!k)return null;
      if(e.tur==='karusel'){
        if(!k.kareler||!k.kareler.length)return null;
        if(k.kareler.length===1){var bl=k.kareler[0];return {blob:bl,ad:ekDosyaAd(e,ekUzanti(bl.type,'','png')),tur:'gorsel'}}
        return karuselPdf(k).then(function(p){return {blob:p,ad:ekDosyaAd(e,'pdf'),tur:'karusel'}});
      }
      if(!k.dosya)return null;
      return {blob:k.dosya,ad:ekDosyaAd(e,ekUzanti(e.mime||k.dosya.type,e.ad,e.tur==='video'?'mp4':'pdf')),tur:e.tur==='video'?'video':'belge'};
    })},
  foto:function(){return (g.dr==='hazir'&&g.foto)?{src:gSrc(g.foto),alt:gAlt(g.foto)}:null},
  var:function(){return st.ds.length>0},
  /* kart paylaşım yolu değişince haber verir; otoMu'yu kart yazar */
  yolYaz:ekNotYol,
  yenile:null
};
function kopruYenile(){if(S.liKopru&&S.liKopru.yenile)try{S.liKopru.yenile()}catch(e){}}

S.kaydet({
  kind:'linkedin',yol:'/gen/linkedin',ms:46000,sure:25,hedefMax:200,aktarim:[],
  /* L14: Yayınla kartı kuyruğa kendi yolunu verir (Diğer ⋯ › Yayın kuyruğunda aç); kayıt satırında ikinci Planla yok (C1-3).
     Sonuç varken form düğmesi "Yeni taslaklar yaz · 1 hak" (B2-1; "Metni ayarla" ücretsiz, bu yeni üretim) */
  kayitPlanla:false,uretSonuc:['Yeni taslaklar yaz','Write new drafts'],
  /* Faz 13: Rakip Radarı "Benzerini oluştur" — B4 (27.12) sonrası sayfaya özgü kanca yok; konu, not ve kaynak kabuktan gelir. #hedef boş kalır:
     gönderinin amacıdır, "Özgün ol" yönergesi istemde etkisizdi (girdi talimat değil) ve "amaç var" özetini yanlış yakıyordu */
  sureMetin:['genelde 20–30 sn','usually 20–30 s'],
  hazirMetin:['3 taslak hazır.','3 drafts ready.'],
  yuk:[[0,'Konunu okuyoruz…','Reading your topic…'],[4,'Üç farklı açı seçiliyor…','Picking three different angles…'],[10,'Hikâye, liste ve görüş taslakları yazılıyor…','Writing story, list and opinion drafts…'],[22,'Son kontroller yapılıyor…','Running final checks…'],[36,'Biraz uzun sürdü; hâlâ yazıyoruz…','Taking a bit longer; still writing…']],
  goster:function(r,q,o){
    st.q=q;st.tonlar=[];st.ds=r.drafts.slice(0,3).map(function(x){return {angle:x.angle,text:typeof x.text==='string'?x.text:''}});
    /* dalga1e: ≤1023'te form kapalı başlar; kabuk görünümü değiştirip başlığa kaydırmadan önce (formKatla satırı yeniler). Taslak geç geldiyse
       ve kullanıcı o sırada formun alanlarındaysa açık kalır: odak kaybolmaz */
    var kf=$('#form'),ka=d.activeElement;
    kf.toggleAttribute('data-sonuc-acik',!!(o&&o.geri)&&kf.contains(ka)&&!kf.querySelector('.st-sayfa-bas').contains(ka));
    st.i=0;st.acik=false;geriHepsiKapat();st.tids=[];rfIptal();if(st.duzen)duzenBitir();
    /* L14: geri getirilen kayıtta elle değişen sekmenin sunucu metni (x.sunucu) korunur: kuyruk notu ve düzenlendi işareti kalır */
    st.ilk=st.ds.map(function(x,n){var y=r.drafts[n];return o&&o.geri&&y&&typeof y.sunucu==='string'?y.sunucu:x.text});st.sunucu=st.ilk.slice();
    st.ek=[null,null,null];ek.nesil++;if(!(o&&o.geri))S.oturumDepo(DONUS,null);
    /* Kendi medyan: bu formdan üretilen istekte seçildiyse üç taslağa da eklenir (geçmişten açılan sonuçta değil) */
    /* L3 A3-4: kalıcı yeşil not yok; ek taslakta görünür, üretim duyurusu kabukta */
    if(!(o&&o.geri)&&gIs&&gIs.q===q&&gIs.medya){for(var n=0;n<st.ds.length;n++)st.ek[n]=SAF.ekBasvuru(gIs.medya);mkNot('')}
    hataSil();kartBas();sekmeYaz();govdeYaz();olcuYaz();tonYaz();not('');ekYaz();
    /* görsel: yalnız bu formdan üretilen istekte Görselli seçildiyse (geçmişten açılan/Görselsiz → çağrı yok) */
    var gl=!!(gIs&&gIs.q===q&&gIs.gorselli);
    if(!(gl&&q.topic)){gSifir();return}
    /* Görselli kota yüklenirken ('bekle') seçilebilir: kotayı bekle; kilit/yok çıkarsa sessizce görselsiz (hata kartı yok) */
    var git=function(){var x=S.stokDurum();if(st.q!==q)return;if(x==='acik'||x==='deneme')gBasla(q.topic);else gSifir()};
    if(S.stokDurum()!=='bekle'){git();return}
    gSifir();var bitti=false,t=0,son=function(){if(bitti)return;bitti=true;clearTimeout(t);d.removeEventListener('studyo:hak',son);git()};
    d.addEventListener('studyo:hak',son);t=setTimeout(son,13000);
  },
  /* tercih worker'a gitmez: q'ya alan eklenmez, yalnız bu isteğe not düşülür */
  govde:function(q){gIs={q:q,gorselli:!!(secim&&secim.tercih()==='stok'),medya:mkBasvuru()}},
  sonAl:sonAl,sonVer:sonVer,temizle:function(){rfIptal();if(st.duzen)duzenBitir();gSifir();geriHepsiKapat();st.ek=[null,null,null];ek.nesil++;ekYaz()},
  /* Planla: üretimde 3 kimlik sekmelerle aynı sırada; düzenleme (refine) seçili sekmeye yeni kimlik yazar, geri al eskisine döner */
  /* L3: refine'ın kimliği isteğin başladığı sekmeye (st.rfI); eski kimlik o sekmenin geri al anlığında */
  taslakId:function(ids,tek){var n=tek&&st.rfI!=null?st.rfI:st.i;/* bırakılmış aracın geç kimliği yazılmaz */if(tek&&st.rfI==null)return st.tids[st.i];if(tek)st.tids[n]=ids[0];else st.tids=ids.slice(0,3);if(tek&&st.ek[n])ekKalici(n);if(!tek&&st.ek.some(Boolean))ekKaliciHepsi();var r=st.tids[st.i];kopruYenile();return r},
  /* F18-5 hakem kanca varyantı: seçili taslağın ilk satırı değişir; geri al eski metne döner (kimlik değişmez) */
  kancaUygula:function(k){var x=st.ds[st.i];if(!x||st.mesgul)return false;if(st.duzen)duzenBitir();
    var y=S.kancaDegis(x.text,k);if(y===x.text)return false;
    var once=anlik(st.i);x.text=y;st.acik=true;govdeYaz();olcuYaz();sekmeYaz();kalici(st.i);
    /* L3 tek duyuru: bilgi + Geri al toast'ta. Kabuk (değişmez) bu dönüşten sonra aynı olayı ckDuyur ile yazar; tıklamanın sonunda
       (mikro görev) yalnız kibar bölgenin bekleyen yazımı ckDuyur('') ile düşürülür, acil bölgeye dokunulmaz. ckDuyur yoksa kabuk
       #durum'a yazar ve bu iptal edilemez (ust-hesap.js bu sayfada her zaman yüklü). Geri al'dan sonra odak tıklanan kanca
       düğmesine döner (kimlik değişmediği için hakem kutusu yeniden çizilmez). */
    var od=d.activeElement&&d.activeElement!==d.body?d.activeElement:null;
    geriSun(st.i,once,T('İlk satır değişti; puan ilk metne göredir.','First line replaced; the score is for the original text.'),od);
    var D=window.ckDuyur;if(typeof D==='function')Promise.resolve().then(function(){D('')});
    return true},
  basla:kur
});
})();
