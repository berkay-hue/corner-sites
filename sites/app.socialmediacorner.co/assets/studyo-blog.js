/* Stüdyo · Blog (A8-S2): /gen/blog taslağını okuma görünümünde gösterir.
   Taslak: {angle:'blog', title≤90, meta≤160, text: Markdown (##/###, H1 yok, ≤16000)}.
   Markdown güvenli çizilir: yalnız DOM metin düğümleri, innerHTML yok; önizlemede bağlantılar düz metin kalır (tıklanmaz, altı çizilmez).
   byux1: HTML çıktısında yalnız http(s) adresli bağlantılar <a href rel="nofollow noopener"> olur; öteki şemalar metin kalır, Markdown aynı.
   Görselli (25.11): Pexels stok fotoğrafları önizlemeye + HTML/Markdown çıktısına eklenir; Görselsiz çıktı aynen kalır.
   B (26.11): son sonuç + görsel kurgusu kalır (cfg.sonAl/sonVer → kabuk studyo-son-blog + /app/drafts/:id/media, uç yoksa yerel);
   sayfa değişince yarıda kalan görsel işi geri gelince sürer (aynı foto, hak ikinci kez düşmez); üretim yarıda kaldıysa
   (studyo-bekleyen-blog) Geçmiş yoklanır, taslak düştüyse açılır. MP4: SmcMotor ile tarayıcıda, sayfadan çıkmadan.
   byux7: başlık ve meta açıklama SEO kartında düzenlenir (st.baslik / st.meta tek kaynak); kâğıt, önizleme, ölçerler, Markdown/HTML ve köprü
   anında yenilenir. Düzenlenmiş hâl medya kaydında (blog.title / blog.meta) saklanır: yenilemede ve Geçmiş'ten açılışta geri gelir.
   byux8: kart "SEO kontrolü" (ölçerlerin altında yapısal kontrol listesi, puan yok); araç çubuğunda iki görünür eylem + "Diğer" menüsü
   (.md / .html indir, meta açıklamayı kopyala, videoya dönüştür); görsel künyesi ve "Başka görsel · Kaldır" tek satırda.
   byux14 (B1): Geçmiş'ten ve bekleyen yoklamasından açılan taslakta meta açıklama sunucunun kaydettiği meta.desc'ten gelir (cfg.taslakCevir);
   byux7 düzenlemesi (medya kaydı blog.meta) varsa sonVer onu üstüne yazar: düzenleme her zaman önceliklidir. desc'siz eski satırda byux1 nötr ölçeri kalır.
   byux16 (B3): formda ayrı "Anahtar sözcük" alanı (#anahtar, ≤ 60) → gövdede keyword (boşsa alan yok); istem onu başlığa, metaya, ilk 100 kelimeye ve
   bir ara başlığa yerleştirir. SEO kontrolüne taslağın üretildiği anahtar sözcükle dört satır eklenir (alan sonradan değişse de taslağınki sayılır).
   Anahtar sözcük medya kaydında (blog.kw) taşınır: yenilemede, Geçmiş'ten açılışta ve bekleyen yoklamasında geri gelir; sunucu meta'sına yazılmaz.
   byux12b (B7): kompakt kipteki özet şeridinin çipleri (uzunluk, görsel, ton, varsa anahtar sözcük; cfg.brifCip) ve "Ayarları değiştirdin" ton,
   anahtar sözcük ve görsel seçimini de izler; sonuçta kâğıdın üstünde "Oku ve düzenle · SEO · Yayınla" adım şeridi (aynı sayfa çapaları).
   byux13 (B5): kâğıt kartının üstünde "Önizleme | Markdown" sekmeleri. Markdown'da gövde (başlık ve meta SEO kartında) düzenlenir: aynı güvenli
   ayrıştırıcı (ayristir → makaleCiz, innerHTML yok), ardından yerel kayıt (kabuk sonMetin: yalnız bu tarayıcı, sunucu yok). Kayıt satırının altında
   dürüst not "Düzenlemen bu tarayıcıda; Geçmiş’teki kopya ilk hâli." + "İlk hâline dön" (Geri al). */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
(function(u){if(u&&!u.hasAttribute('data-ck-perf'))u.setAttribute('data-ck-perf','form')})(document.getElementById('uret'));
var T=S.T,$=S.$,el=S.el,d=document,EN=S.dil()==='en';
var st={b:null,md:'',html:'',baslik:'',meta:'',B:[],id:null,is:0,surum:0,uz:null,kw:'',kwVar:false,gi:'',ilkMd:''};
/* byux13: ilkMd = taslağın ilk gövdesi (üretim ya da Geçmiş'teki kopya; yerel kayıtta düzenlenmişse kabuğun 'sunucu' alanı) */
/* byux12b: kwVar = taslağın anahtar sözcüğü biliniyor (yeni üretim ya da kayıtta blog.kw; eski kayıtta bilinmez, karşılaştırılmaz).
   gi = taslağın üretildiği görsel seçimi ('stok' | 'yok'; bilinmiyorsa ''): "Ayarları değiştirdin" formdakiyle bunu karşılaştırır */
/* byux7: ilk = üretimin önerdiği başlık ve meta (bellekte; "Önerilene dön" ve gönderim kaydının kimliği). Geçmiş'ten açılan kayıtta meta = sunucunun
   meta.desc'i (byux14); desc'siz eski kayıtta bilinmez ('') */
var ilk={baslik:'',meta:''},geriT=null;
/* görseller: is = iş sayacı (yeni üretim eskisini iptal eder), fotolar = tek aramanın listesi,
   yer = [{k:-1 kapak | k:n n. H2, f:foto|null}], tek = deneme (yalnız kapak, Başka görsel yok) */
var secim=null,istGorsel=false,g={is:0,ac:null,fotolar:[],yer:[],sira:0,tek:false,yuklu:false,konu:'',bozuk:{},ist:false,harcandi:false};
/* ist: bu taslakta görsel istendi (iş bitmeden sayfa değişirse geri gelince sürer); harcandi: görseller yerleşti (hak düştü/Pro) */
var devamGorsel=false,BEK='studyo-bekleyen-blog',vid={ac:null};
/* byux16: bekleyen yoklamasıyla açılan taslağın anahtar sözcüğü ({id, kw}; medya kaydı yoksa sonVer uygular) */
var devamKw=null;
var PX_IMG=/^https:\/\/images\.pexels\.com\/[^\s"'<>\\]*$/,PX_SAY=/^https:\/\/(www\.)?pexels\.com\/[^\s"'<>\\]*$/;
var BASLIK_RE=/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;

/* ---- Markdown → blok listesi ---- */
function satirlar(t){return String(t||'').replace(/\r\n?/g,'\n').split('\n')}
function ayristir(t){
  var L=satirlar(t),B=[],par=[],liste=null,alinti=[];
  function parBit(){if(par.length){B.push({t:'p',x:par.join(' ')});par=[]}}
  function listeBit(){if(liste){B.push(liste);liste=null}}
  function alintiBit(){if(alinti.length){B.push({t:'q',x:alinti.join(' ')});alinti=[]}}
  function hepsi(){parBit();listeBit();alintiBit()}
  L.forEach(function(s){
    var r=s.replace(/\s+$/,''),m;
    if(!r.trim()){hepsi();return}
    if((m=BASLIK_RE.exec(r))){hepsi();var n=m[1].length;B.push({t:n<=2?'h2':'h3',x:m[2]});return}
    if(/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(r)){hepsi();return}
    if((m=/^\s{0,3}>\s?(.*)$/.exec(r))){parBit();listeBit();alinti.push(m[1]);return}
    if((m=/^\s{0,3}[-*+•]\s+(.*)$/.exec(r))){parBit();alintiBit();if(!liste||liste.t!=='ul'){listeBit();liste={t:'ul',ogeler:[]}}liste.ogeler.push(m[1]);return}
    if((m=/^\s{0,3}(\d{1,3})[.)]\s+(.*)$/.exec(r))){parBit();alintiBit();if(!liste||liste.t!=='ol'){listeBit();liste={t:'ol',ogeler:[],bas:+m[1]}}liste.ogeler.push(m[2]);return}
    if(liste&&/^\s{2,}\S/.test(r)){liste.ogeler[liste.ogeler.length-1]+=' '+r.trim();return}
    listeBit();alintiBit();par.push(r.trim());
  });
  hepsi();return B;
}
/* satır içi: **kalın**, *eğik* / _eğik_, `kod`, [metin](url) → {t:'a', v:metin, u:url}
   byux3: isaretli=true (yalnız kâğıt) → [doğrulanmalı: …] (DOĞRULANMALI da) / [verify: …] bağlantı kalıbından önce {t:'m', v:işaretin tam metni} olur.
   HTML/Markdown/.md çıktısı işaretsiz çağırır: çıktılar bayt bayt eskisi gibi, işaret düz metin kalır */
var SATIR_RE=/(\*\*|__)(.+?)\1|`([^`]+)`|\[([^\]]+)\]\(([^)\s]*)[^)]*\)|(\*|_)(?![\s*_])(.*?[^\s\\])\6/g;
var ISARET_RE=/(\[(?:doğrulanmal[ıI]|verify):\s*[^\]]+\])|(\*\*|__)(.+?)\2|`([^`]+)`|\[([^\]]+)\]\(([^)\s]*)[^)]*\)|(\*|_)(?![\s*_])(.*?[^\s\\])\7/gi;
function satirIci(s,isaretli){
  var out=[],re=isaretli?ISARET_RE:SATIR_RE,o=isaretli?1:0,i=0,m;re.lastIndex=0;
  while((m=re.exec(s))){
    if(m.index>i)out.push({t:'x',v:s.slice(i,m.index)});
    if(o&&m[1]!=null)out.push({t:'m',v:m[1]});
    else if(m[2+o]!=null)out.push({t:'b',v:m[2+o]});
    else if(m[3+o]!=null)out.push({t:'c',v:m[3+o]});
    else if(m[4+o]!=null)out.push({t:'a',v:m[4+o],u:m[5+o]||''});
    else out.push({t:'i',v:m[7+o]});
    i=re.lastIndex;
  }
  if(i<s.length)out.push({t:'x',v:s.slice(i)});
  return out;
}
var ETIKET={b:'strong',i:'em',c:'code'};
/* önizleme: kalın ve (byux3) eğik iç içe çizilir; işaret eğik/kalın içinde de mark olur. Kod düz metin kalır (içindeki işaret sayılmaz) */
function iciDom(hedef,s,isaretsiz){
  satirIci(s,!isaretsiz).forEach(function(p){
    if(p.t==='x')hedef.appendChild(d.createTextNode(p.v));
    /* işaretin içi de biçimli çizilir (dışa aktarılan HTML'deki gibi), içinde yeniden işaret aranmaz */
    else if(p.t==='m'){var mk=el('mark','bl-isaret');mk.tabIndex=-1;iciDom(mk,p.v,true);hedef.appendChild(mk)}
    else if(p.t==='a')hedef.appendChild(el('span',null,p.v));
    else if(p.t==='b'||p.t==='i'){var b=el(ETIKET[p.t]);iciDom(b,p.v,isaretsiz);hedef.appendChild(b)}
    else hedef.appendChild(el(ETIKET[p.t],null,p.v));
  });
}
function kac(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
var WEB_RE=/^https?:\/\/[^\s"'<>]+$/i;
function iciHtml(s){return satirIci(s).map(function(p){
  if(p.t==='a')return WEB_RE.test(p.u)?'<a href="'+kac(p.u)+'" rel="nofollow noopener">'+kac(p.v)+'</a>':kac(p.v);
  if(p.t==='x')return kac(p.v);
  if(p.t==='b')return '<strong>'+iciHtml(p.v)+'</strong>';
  return '<'+ETIKET[p.t]+'>'+kac(p.v)+'</'+ETIKET[p.t]+'>';
}).join('')}
function blokDom(k,B){
  B.forEach(function(b){
    if(b.t==='ul'||b.t==='ol'){var l=el(b.t);if(b.t==='ol'&&b.bas>1)l.setAttribute('start',String(b.bas));b.ogeler.forEach(function(x){var li=el('li');iciDom(li,x);l.appendChild(li)});k.appendChild(l);return}
    var e=el(b.t==='q'?'blockquote':b.t);iciDom(e,b.x);k.appendChild(e);
  });
}
function blokHtml(B){return B.map(function(b){
  if(b.t==='ul'||b.t==='ol')return '<'+b.t+(b.t==='ol'&&b.bas>1?' start="'+b.bas+'"':'')+'>\n'+b.ogeler.map(function(x){return '  <li>'+iciHtml(x)+'</li>'}).join('\n')+'\n</'+b.t+'>';
  var e=b.t==='q'?'blockquote':b.t;return '<'+e+'>'+iciHtml(b.x)+'</'+e+'>';
}).join('\n')}

/* ---- yardımcılar ---- */
/* byux1: önce bağlantı adresi ](…) düşer, sonra işaretler; düz parantez içi açıklamalar sayımda kalır */
function sade(s){return String(s||'').replace(/\]\([^)]*\)/g,']').replace(/[*_`#>\[\]]/g,'').trim()}
function kelime(t){var m=sade(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);return m?m.length:0}
/* byux11: sunucu slugify'ın eşi (cms-providers.js): aynı dönüşüm (en-US küçük harf = toLowerCase; TR harfler önce eşlenir), 80 sınırı, sözcük sınırında kesim; önizleme siteye gidecek adresi gösterir.
   yedek: boş slug yerine; önizlemede sunucunun 'yazi'sı, dosya adında 'blog-taslagi' */
var SLUG_TR={'ı':'i','İ':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g','ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c'};
function slug(s,yedek){
  var t=String(s==null?'':s).replace(/[ıİşŞğĞüÜöÖçÇ]/g,function(c){return SLUG_TR[c]}).normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .toLocaleLowerCase('en-US').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  if(t.length>80){var i=t.slice(0,81).lastIndexOf('-');t=(i>0?t.slice(0,i):t.slice(0,80)).replace(/-+$/g,'')}
  return t||(yedek==null?'blog-taslagi':yedek);
}
function not(m,tur){var n=$('#cubuk-not');if(!n)return;n.textContent=m||'';n.className='st-cubuk-not not'+(m&&tur?' not-'+tur:'')}

/* ---- Google önizleme ölçerleri ---- */
/* byux1: yok = bu kayıtta değer yok (byux14 öncesi, desc'siz Geçmiş satırı): ölçer nötr, çubuk gizli, öğüt yok */
function olcer(id,n,dur,yok){
  var k=$('#'+id);if(!k)return;
  var cb=$('.bl-cubuk',k);if(cb)cb.hidden=!!yok;
  if(yok){k.setAttribute('data-d','yok');var s0=$('.bl-olc-sayi',k);if(s0)s0.textContent='';var d0=$('.bl-olc-durum',k);if(d0)d0.textContent=yok;return}
  var sinir=id==='bl-olc-baslik'?[30,60,90]:[70,160,160],max=sinir[1],durum;
  /* byux7: alan boşsa (kullanıcı sildi) "boş" öğüdü; düzenleme alanı varken öğüt verilir (O12) */
  if(!n&&dur.bos)durum='bos';
  else if(n<sinir[0])durum='kisa';else if(n<=sinir[1])durum='ok';else if(n<=sinir[2])durum='uzun';else durum='asiri';
  if(id==='bl-olc-meta'&&n>160)durum='asiri';
  k.setAttribute('data-d',durum);
  var say=$('.bl-olc-sayi',k);if(say)say.textContent=n+' / '+max;
  var bar=$('.bl-cubuk span',k);if(bar)bar.style.setProperty('--ilerleme',Math.min(100,Math.round(100*n/max))+'%');
  var ds=$('.bl-olc-durum',k);if(ds)ds.textContent=dur[durum];
}
/* byux11: bağlı site seçiliyse (studyo-blog-yayin.js köprüye alanAdi yazar) onun adresi, yoksa örnek alan adı */
function snipUrl(){
  var u=$('#bl-snip-url');if(!u)return;
  var h=S.blogKopru&&S.blogKopru.alanAdi;h=typeof h==='string'&&h?h:T('alanadin.com','yourdomain.com');
  u.textContent=h+' › blog › '+slug(st.baslik,'yazi');
  /* byux3: dar alanda adres tek satır + üç nokta (studyo-blog.css); tam adres imleç ipucunda */
  u.setAttribute('title',u.textContent);
}
function snipYaz(){
  var ad=(window.SMCSes&&SMCSes.oku&&(SMCSes.oku()||{}).name)||'';
  snipUrl();
  var i=$('#bl-snip-harf');if(i)i.textContent=(ad.trim().charAt(0)||T('A','Y')).toLocaleUpperCase(EN?'en':'tr');
  var b=$('#bl-snip-baslik');if(b){b.textContent=Array.from(st.baslik).length>60?Array.from(st.baslik).slice(0,58).join('').replace(/\s+\S*$/,'')+' …':st.baslik;
    /* byux7 inceleme 5: başlık boşken satır kaybolmaz (kart zıplamaz); meta ile aynı kalıp */
    if(!st.baslik){var bz=el('span','ipucu','—');bz.setAttribute('aria-hidden','true');b.appendChild(bz);b.appendChild(el('span','sr',T('Başlık yok','No title')))}}
  var m=$('#bl-snip-meta');if(m){m.textContent=Array.from(st.meta).length>158?Array.from(st.meta).slice(0,155).join('').replace(/\s+\S*$/,'')+' …':st.meta;
    if(!st.meta){var cz=el('span','ipucu','—');cz.setAttribute('aria-hidden','true');m.appendChild(cz);m.appendChild(el('span','sr',T('Meta açıklama yok','No meta description')))}}
  olcer('bl-olc-baslik',S.cp(st.baslik),{bos:T('Başlık boş; yazıya bir başlık yaz.','The title is empty; give the post a title.'),kisa:T('Kısa; anahtar sözcük ekleyebilirsin.','Short; you could add a keyword.'),ok:T('Arama sonucunda tam görünür.','Shows in full in search results.'),uzun:T('Arama sonucunda kesilebilir.','May be cut off in search results.'),asiri:T('Çok uzun; kısalt.','Too long; shorten it.')});
  /* byux1: kayıtta meta yoksa (Geçmiş'ten açılan taslak) ölçer nötr; byux7: önerilen meta silindiyse "boş" öğüdü (alan orada).
     byux7 inceleme 4: nötr metin alana davet eder */
  olcer('bl-olc-meta',S.cp(st.meta),{bos:T('Boş; arama sonucunda başlığın altında görünecek 1–2 cümle yaz.','Empty; write 1–2 sentences to show under the title in search results.'),kisa:T('Kısa; bir cümle daha ekleyebilirsin.','Short; you could add another sentence.'),ok:T('Uygun uzunlukta.','A good length.'),uzun:T('Uygun uzunlukta.','A good length.'),asiri:T('Arama sonucunda kesilir.','Will be cut off in search results.')},st.meta||ilk.meta?null:T('Bu kayıtta meta açıklama yok; 1–2 cümle yazabilirsin.','No meta description in this record; you can write 1–2 sentences.'));
  kontrolYaz();
}
/* ---- byux8 (A5-1 Z, E1-3 hedef, O14): SEO kontrolü listesi. Yapısal kontroller istemcide hesaplanır; 0–100 puan yok. byux16 (B3): taslak bir
   anahtar sözcükle üretildiyse (istem onu yerleştirir) dört satır daha: başlıkta, metada, ilk 100 kelimede, en az bir ara başlıkta. Anahtar
   sözcüksüz taslakta bu satırlar yok (O12: bilinmeyen için öğüt yok). Satır: ck-rozet (ikon + gizli durum sözcüğü) + metin + varsa tek eylem.
   Durumlar: ok (tamam), uyari (gözden geçir), bilgi (kelime sayısı hedefin dışında: kullanıcı yazıyı burada uzatamaz, öğüt yok).
   Satırlar anahtarla yerinde güncellenir (yazarken odak ve sıra korunur). Alt metin satırı yalnız yerleşmiş görsel varken, kelime satırı
   seçilen uzunluk biliniyorsa (yeni üretim, son kayıt ve Geçmiş meta.length) çıkar ---- */
var UZUNLUK={short:[450,600,'Kısa','Short'],medium:[800,1050,'Orta','Medium'],long:[1250,1600,'Uzun','Long']};
var IK_OK='M20 6 9 17l-5-5',IK_BILGI='M12 16v-4M12 8h.01';
function ikonYap(yol,daire){
  var ns='http://www.w3.org/2000/svg',sv=d.createElementNS(ns,'svg'),pa=d.createElementNS(ns,'path');
  sv.setAttribute('class','ikon');sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('aria-hidden','true');sv.setAttribute('focusable','false');
  if(daire){var c=d.createElementNS(ns,'circle');c.setAttribute('cx','12');c.setAttribute('cy','12');c.setAttribute('r','9');sv.appendChild(c)}
  pa.setAttribute('d',yol);sv.appendChild(pa);return sv;
}
/* TR iyelik eki (sayının okunuşuna göre; kontrol sayısı en çok 10, özette tamam sayısı en çok 9): 1'i, 2'si, 3'ü, 4'ü, 5'i, 6'sı, 7'si, 8'i, 9'u */
function trEk(n){return ["'ı","'i","'si","'ü","'ü","'i","'sı","'si","'i","'u"][Math.abs(n|0)%10]}
function altVar(f){return !!String(f&&f.alt||'').trim()}
function altGit(){
  onizleAc();
  for(var i=0;i<g.yer.length;i++)if(g.yer[i].f&&yerde(g.yer[i])&&!altVar(g.yer[i].f)){
    var fg=$('#bl-makale figure[data-yer="'+i+'"]'),b=fg&&($('button[data-is="baska"]',fg)||$('button',fg));if(!b)return;
    if(fg.scrollIntoView)try{fg.scrollIntoView({block:'center'})}catch(e){}
    b.focus({preventScroll:true});return;
  }
}
function alanOdak(sec){var g=$(sec);if(!g)return;g.focus();if(g.scrollIntoView)try{g.scrollIntoView({block:'center'})}catch(e){}}
/* ---- byux16 (B3): anahtar sözcük. Alan tek satır, ≤ 60 (sunucu validateBlog/clean ile aynı: NFC, kontrol ve görünmez karakterler atılır,
   boşluklar teke iner). Eşleşme: harf/rakam dizileri küçük harfe (TR'de I→ı, İ→i; ı ile i eşit sayılır), kesme işaretleri ’→', tire ayırıcıdır,
   "C++" / "C#" sonundaki + ve # kelimeye dahildir; ifade bir kelime başında başlar, kelimeleri aynı sırada geçer, yalnız son kelimeye ek gelebilir
   (müşteri kaybı → müşteri kaybını). İstemdeki yerleştirme satırıyla aynı kural (gen-prompt.js BLOG_KW_SATIR).
   İnceleme 1: TR'de son kelime ünlüyle başlayan ek alınca yumuşayabilir (p/ç/t/k → b/c/d/ğ, nk → ng: kimlik → kimliği) ya da son hecedeki dar ünlü
   düşebilir (kayıp → kaybı, şehir → şehri); bu kökler yalnız ardından ünlü gelirse sayılır. İnceleme 4: son kelime kısaltmaysa (AI, SEO,
   B2B) ya da EN'de 3 harf ve kısaysa yalnız tam kelime ya da kesme işaretli ek (AI'ın) sayılır: "Aile", "Seoul" eşleşmez ---- */
var KW_MAX=60,KW_YAKIN=55;
/* inceleme 5: kabuğun KONU_ATILAN'ı (sunucu clean ile aynı küme) */
var KW_ATILAN=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u034F\u115F\u1160\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u3164\uFEFF\uFFA0]|\uDB40[\uDC00-\uDC7F]/g;
function kwSade(x){var v=String(x==null?'':x);try{v=v.normalize('NFC')}catch(e){}return Array.from(tekSatir(v.replace(KW_ATILAN,''))).slice(0,KW_MAX).join('').trim()}
/* Markdown işaretleri atılır; # yalnız kelimeye bitişik değilse (## başlık, #etiket) gider, "C#" kalır */
function kwDuz(x){return String(x==null?'':x).replace(/\]\([^)]*\)/g,']').replace(/[*_`>\[\]]/g,'').replace(/(^|[^\p{L}\p{N}])#+/gu,'$1')}
var KW_KELIME=/[\p{L}\p{N}][\p{L}\p{N}'’]*(?:[+#]+(?![\p{L}\p{N}]))?/gu;
function kwTok(x){var v=kwDuz(x);try{v=v.normalize('NFC')}catch(e){}
  return v.toLocaleLowerCase(EN?'en':'tr').replace(/\u0307/g,'').replace(/ı/g,'i').replace(/’/g,"'").match(KW_KELIME)||[]}
var KW_UNLU=/^[aeiouöü]/,KW_YUMUSA={p:'b','ç':'c',t:'d',k:'ğ'};
function kwYumusa(t){return /nk$/.test(t)?t.slice(0,-1)+'g':KW_YUMUSA[t.slice(-1)]?t.slice(0,-1)+KW_YUMUSA[t.slice(-1)]:''}
/* son kelimenin ünlüyle başlayan ek öncesi değişmiş kökleri (yalnız TR). Ünlü düşmesi yalnız iki heceli, son hecesi tek ünsüzle başlayan dar ünlülü
   kelimede (kayıp, şehir, isim, ağız); kimlik, içerik gibi kelimelerde aranmaz */
function kwKokler(t){
  if(EN)return [];var l=[],y=kwYumusa(t),m=/^([^aeiouöü']*[aeiouöü][^aeiouöü'])[iuü]([^aeiouöü'])$/.exec(t);
  if(y)l.push(y);
  if(m){var u=m[1]+m[2];l.push(u);y=kwYumusa(u);if(y)l.push(y)}
  return l;
}
/* kisa: 1 = kısaltma (AI, SEO, B2B) → tam kelime ya da kesme işaretli ek; 2 = EN'de ≤ 3 harf → ayrıca çoğul -s/-es.
   TR'de küçük harfli kısa kelime (ağ, iş) ek alabilir: ağda, işler */
function kwSonEs(w,t,kok,kisa){
  if(w===t)return true;
  if(kisa)return w.indexOf(t+"'")===0||kisa===2&&(w===t+'s'||w===t+'es');
  if(w.indexOf(t)===0)return true;
  for(var i=0;i<kok.length;i++)if(w.length>kok[i].length&&w.indexOf(kok[i])===0&&KW_UNLU.test(w.slice(kok[i].length)))return true;
  return false;
}
function kwVar(metin,kw){
  var k=kwTok(kw),n=k.length;if(!n)return false;
  var m=kwTok(metin),t=k[n-1],kok=kwKokler(t),h=(kwDuz(kw).match(KW_KELIME)||['']).pop();
  /* kısaltma: rakamlı ya da ≤ 4 harf ve tümü büyük (ifadenin tamamı büyük harfle yazılmışsa, "MÜŞTERİ KAYBI" gibi, tek kelime değilse sayılmaz) */
  var kisa=/\p{N}/u.test(h)||/\p{Lu}/u.test(h)&&!/\p{Ll}/u.test(h)&&Array.from(h).length<=4&&(n===1||/\p{Ll}/u.test(kw))?1:EN&&Array.from(t).length<=3?2:0;
  for(var i=0;i+n<=m.length;i++){var j=0;while(j<n-1&&m[i+j]===k[j])j++;if(j===n-1&&kwSonEs(m[i+n-1],t,kok,kisa))return true}
  return false;
}
/* ilk n kelime: kelime sayısıyla (kelime()) aynı bölme; + ve # kelimede kalır (C++, C#) */
function ilkKelime(t,n){return (kwDuz(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’+#-]*/gu)||[]).slice(0,n).join(' ')}
/* inceleme 9: konu sayacı gibi sınıra yaklaşınca uyarı tonu */
function kwSayac(){var g=$('#anahtar'),s=$('#anahtar-sayac');if(!g||!s)return;var n=g.value.length;s.textContent=n+' / '+KW_MAX;s.classList.toggle('sayac-uyari',n>KW_MAX);s.classList.toggle('sayac-yakin',n>KW_YAKIN&&n<=KW_MAX)}
function kwAlanYaz(v){var g=$('#anahtar');if(!g||g.value===v)return;g.value=v;kwSayac()}
/* inceleme 7: ifade yalnız ilk satırda tırnakla yazılır (60 karaktere yakın ifade dört kez tekrar etmez); öteki satırlar "Anahtar sözcük …" der */
function kwSatirlar(l){
  var kw=st.kw;if(!kw)return;var q='“'+kw+'”',v;
  v=kwVar(st.baslik,kw);
  l.push({k:'kw-baslik',d:v?'ok':'uyari',t:v?T('Anahtar sözcük '+q+' başlıkta geçiyor','The keyword '+q+' appears in the title'):T('Anahtar sözcük '+q+' başlıkta geçmiyor','The keyword '+q+' isn’t in the title'),
    e:v?null:[T('Başlığı düzenle','Edit the title'),function(){alanOdak('#bl-baslik-girdi')}]});
  v=kwVar(st.meta,kw);
  l.push({k:'kw-meta',d:v?'ok':'uyari',t:v?T('Anahtar sözcük meta açıklamada geçiyor','The keyword appears in the meta description'):T('Anahtar sözcük meta açıklamada geçmiyor','The keyword isn’t in the meta description'),
    e:v?null:[st.meta?T('Açıklamayı düzenle','Edit the description'):T('Açıklama yaz','Write a description'),function(){alanOdak('#bl-meta-girdi')}]});
  v=kwVar(ilkKelime(st.md,100),kw);
  l.push({k:'kw-giris',d:v?'ok':'uyari',t:v?T('Anahtar sözcük ilk 100 kelimede geçiyor','The keyword appears in the first 100 words'):T('Anahtar sözcük ilk 100 kelimede geçmiyor','The keyword isn’t in the first 100 words'),e:v?null:mdEylem()});
  var n=st.B.filter(function(b){return b.t==='h2'&&kwVar(b.x,kw)}).length;
  l.push({k:'kw-h2',d:n?'ok':'uyari',t:n?T('Anahtar sözcük '+n+' ara başlıkta geçiyor','The keyword appears in '+n+(n===1?' section heading':' section headings')):T('Anahtar sözcük hiçbir ara başlıkta geçmiyor','The keyword isn’t in any section heading'),e:n?null:mdEylem()});
}
function kontroller(){
  var l=[],bn=S.cp(st.baslik),mn=S.cp(st.meta),d1,is;
  d1=!bn?'bos':bn<30?'kisa':bn<=60?'ok':'uzun';
  l.push({k:'baslik',d:d1==='ok'?'ok':'uyari',
    t:d1==='ok'?T('Başlık uzunluğu uygun ('+bn+' karakter)','Title length is good ('+bn+' characters)'):d1==='bos'?T('Başlık boş','The title is empty')
      :d1==='kisa'?T('Başlık kısa ('+bn+' karakter; 30–60 önerilir)','The title is short ('+bn+' characters; 30–60 recommended)'):T('Başlık uzun ('+bn+' karakter); arama sonucunda kesilebilir','The title is long ('+bn+' characters); it may be cut off in search results'),
    e:d1==='ok'?null:[T('Başlığı düzenle','Edit the title'),function(){alanOdak('#bl-baslik-girdi')}]});
  /* meta: kayıtta hiç yoksa (Geçmiş'ten açılan eski kayıt) byux1 dili: "bu kayıtta yok" + yazma eylemi (alan orada: O12) */
  d1=!st.meta&&!ilk.meta?'yok':!mn?'bos':mn<70?'kisa':mn>160?'uzun':'ok';
  l.push({k:'meta',d:d1==='ok'?'ok':'uyari',
    t:d1==='ok'?T('Meta açıklama uzunluğu uygun ('+mn+' karakter)','Meta description length is good ('+mn+' characters)'):d1==='yok'?T('Bu kayıtta meta açıklama yok','No meta description in this record')
      :d1==='bos'?T('Meta açıklama boş','The meta description is empty'):d1==='uzun'?T('Meta açıklama uzun ('+mn+' karakter); arama sonucunda kesilir','The meta description is long ('+mn+' characters); it will be cut off in search results')
      :T('Meta açıklama kısa ('+mn+' karakter; 70–160 önerilir)','The meta description is short ('+mn+' characters; 70–160 recommended)'),
    e:d1==='ok'?null:[d1==='kisa'||d1==='uzun'?T('Açıklamayı düzenle','Edit the description'):T('Açıklama yaz','Write a description'),function(){alanOdak('#bl-meta-girdi')}]});
  kwSatirlar(l);
  var h2=st.B.filter(function(b){return b.t==='h2'}).length;
  l.push({k:'h2',d:h2>=3?'ok':'uyari',t:h2>=3?T(h2+' ara başlık var',h2+' section headings'):h2?T(h2+' ara başlık; en az 3 önerilir',h2+(h2===1?' section heading':' section headings')+'; at least 3 recommended'):T('Ara başlık yok; en az 3 önerilir','No section headings; at least 3 recommended'),e:h2>=3?null:mdEylem()});
  var u=st.uz&&UZUNLUK[st.uz];
  if(u){var kl=kelime(st.md),ad=T(u[2],u[3])+' '+u[0]+'–'+u[1];
    /* byux8 inceleme 5: aralık içi "uygun"; %15 tolerans bandı "yakın" (yine tamam); bandın dışı yalnız bilgi */
    d1=kl<u[0]*0.85?'alt':kl>u[1]*1.15?'ust':kl<u[0]||kl>u[1]?'yakin':'ok';
    l.push({k:'kelime',d:d1==='ok'||d1==='yakin'?'ok':'bilgi',t:d1==='ok'?T('Kelime sayısı hedefe uygun: '+kl+' kelime ('+ad+')','Word count is on target: '+kl+' words ('+ad+')')
      :d1==='yakin'?T('Kelime sayısı hedefe yakın: '+kl+' kelime (hedef '+ad+')','Word count is close to the target: '+kl+' words (target '+ad+')')
      :d1==='alt'?T('Kelime sayısı hedefin altında: '+kl+' kelime (hedef '+ad+')','Word count is below the target: '+kl+' words (target '+ad+')'):T('Kelime sayısı hedefin üstünde: '+kl+' kelime (hedef '+ad+')','Word count is above the target: '+kl+' words (target '+ad+')')})}
  var fs=g.yer.filter(function(y){return y.f&&yerde(y)}).map(function(y){return y.f});
  /* byux8 inceleme 7: alt metin Pexels'ten gelir, burada yazılmaz; eylem ilk alt metinsiz görselin araçlarına götürür (Başka görsel / Kaldır) */
  if(fs.length){var ek=fs.filter(function(f){return !altVar(f)}).length;
    l.push({k:'alt',d:ek?'uyari':'ok',t:ek?T(ek+' görselin alt metni yok',ek+(ek===1?' image has':' images have')+' no alt text'):T('Görsellerin alt metni var','All images have alt text'),e:ek?[T('Görsele git','Go to the image'),altGit]:null})}
  is=st.is|0;
  l.push({k:'isaret',d:is?'uyari':'ok',t:is?T(is+' yer doğrulanmalı',is+(is===1?' place to verify':' places to verify')):T('Doğrulanmalı yer yok','Nothing left to verify'),e:is?[T('İlk yere git','Go to the first one'),isaretGit]:null});
  return l;
}
/* ikon yolu çizimde okunur (IK_UYARI aşağıda, byux3 bölümünde tanımlı) */
var ROZET={ok:['ck-rozet--ok','ok',false,['Tamam','Done']],uyari:['ck-rozet--uyari','uyari',false,['Gözden geçir','Review']],bilgi:['ck-rozet--bilgi','bilgi',true,['Bilgi','Info']]};
function rozetIkon(k){return k==='ok'?IK_OK:k==='bilgi'?IK_BILGI:IK_UYARI}
function kontrolYaz(){
  var ul=$('#bl-kontrol-liste'),oz=$('#bl-kontrol-ozet');if(!ul)return;
  if(!st.md){ul.textContent='';if(oz)oz.textContent='';return}
  /* byux8 inceleme 6: bilgi satırı (kelime sayısı bandın dışında) kontrol sayılmaz: özet yalnız ok/uyarı satırlarını sayar */
  var l=kontroller(),n=l.filter(function(x){return x.d!=='bilgi'}).length,m=l.filter(function(x){return x.d==='ok'}).length,kal={},ref=ul.firstChild;
  if(oz)oz.textContent=m===n?T(n+' kontrolün hepsi tamam','All '+n+' checks pass'):T(n+' kontrolden '+m+trEk(m)+' tamam',m+' of '+n+' checks pass');
  /* tas2-blog: kalan işler önce, sonra bilgi, geçenler en sonda (DOM sırası = okuma ve Tab sırası). Küme içi sıra değişmez */
  var SIRA={uyari:0,bilgi:1,ok:2};
  l=l.map(function(x,i){return[x,i]}).sort(function(a,b){return SIRA[a[0].d]-SIRA[b[0].d]||a[1]-b[1]}).map(function(c){return c[0]});
  l.forEach(function(x){
    kal[x.k]=1;var li=$('#bl-kontrol-liste li[data-k="'+x.k+'"]');
    if(!li){li=el('li','bl-kontrol-satir');li.setAttribute('data-k',x.k);li.appendChild(el('span','ck-rozet'));li.appendChild(el('span','bl-kontrol-metin')).id='bl-kontrol-m-'+x.k}
    if(ref&&!ref.hasAttribute('data-k'))ref=ref.nextSibling; /* tas2-blog: "N kontrol tamam" satırı (tasarim-blog.js) yerinde kalır */
    if(li!==ref)ul.insertBefore(li,ref);ref=li.nextSibling;
    var rz=li.firstChild,R=ROZET[x.d];
    if(li.getAttribute('data-d')!==x.d){li.setAttribute('data-d',x.d);rz.className='ck-rozet '+R[0];rz.textContent='';rz.appendChild(ikonYap(rozetIkon(R[1]),R[2]));rz.appendChild(el('span','sr',T(R[3][0],R[3][1])+': '))}
    var mt=$('.bl-kontrol-metin',li);if(mt&&mt.textContent!==x.t)mt.textContent=x.t;
    var b=$('button',li);
    if(!x.e){if(b)li.removeChild(b);return}
    /* byux16 inceleme 6: aynı adlı eylemler (iki "Başlığı düzenle") ekran okuyucuda satır metniyle ayrılır */
    if(!b){b=el('button','btn btn-metin btn-kucuk bl-kontrol-eylem');b.type='button';b.setAttribute('aria-describedby','bl-kontrol-m-'+x.k);b.addEventListener('click',function(){if(b.eylem)b.eylem()});li.appendChild(b)}
    if(b.textContent!==x.e[0])b.textContent=x.e[0];b.eylem=x.e[1];
  });
  [].slice.call(ul.querySelectorAll('li')).forEach(function(li){if(li.hasAttribute('data-k')&&!kal[li.getAttribute('data-k')]&&li.parentNode===ul)ul.removeChild(li)});
}
/* ---- byux7 (A4-1a / E2-2): başlık ve meta açıklama alanları ----
   Alan → st (tek kaynak) → kâğıdın başı (yalnız başlık + özet yeniden yazılır; görseller yeniden çizilmez), önizleme + ölçer, HTML, köprü, kayıt.
   Alan değeri yalnız program değiştirince yazılır (alanYaz): yazarken imleç ve boşluk bozulmaz. */
function tekSatir(x){return String(x==null?'':x).replace(/\s+/g,' ').trim()}
/* byux14 inceleme 1+3: meta açıklama sunucunun draftDesc'iyle (generate.js) birebir aynı temizlenir: C0/C1 kontrol, satır/paragraf ayırıcı,
   yön (LRM/RLM/ALM, gömme/geçersiz kılma/yalıtma) ve görünmez biçim (U+200B, U+2060–2064) karakterleri boşluk, tek satır.
   ZWNJ/ZWJ (U+200C/D) kalır: Farsça yazım ve birleşik emoji. Üretimde, Geçmiş'te ve medya kaydında aynı süzgeç: ham ve temiz değer
   "yerel düzenleme" sanılmaz. Kullanıcının yazdığı alan (alanDegis) süzülmez; imleç ve uzunluk bozulmaz */
var META_GIZLI=/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069]/g;
/* metaSuz: yalnız süzgeç (üretim: model zaten ≤160 verir, kesme yok; uzunluk öğüdü aynen). metaSade: + 160 kod noktası (Geçmiş desc'i, medya kaydı) */
function metaSuz(x){return tekSatir(String(x==null?'':x).replace(META_GIZLI,' '))}
function metaSade(x){return Array.from(metaSuz(x)).slice(0,160).join('').trim()}
function alanYaz(){var b=$('#bl-baslik-girdi'),m=$('#bl-meta-girdi');if(b&&b.value!==st.baslik)b.value=st.baslik;if(m&&m.value!==st.meta)m.value=st.meta;boyYaz(b);boyYaz(m);oneriYaz()}
/* byux7 inceleme 3: iki alan da metin alanı, içeriğe göre uzar (field-sizing: başlık 1→3, meta 2→6 satır). Desteklemeyen tarayıcıda rows ile (stil yazılmaz) */
var BOY_CSS=!!(window.CSS&&typeof CSS.supports==='function'&&CSS.supports('field-sizing','content'));
function boyYaz(g){
  if(BOY_CSS||!g||g.tagName!=='TEXTAREA')return;
  var en=g.id==='bl-meta-girdi'?[2,6]:[1,3],n=en[0];g.rows=n;
  while(n<en[1]&&g.scrollHeight>g.clientHeight+1){n++;g.rows=n}
}
/* byux7 inceleme 2: yapıştırılan satır sonu / sekme alanda da boşluğa döner (uzunluk aynı: imleç yerinde, sayaç ve sınır aynı metni sayar) */
function alanSade(g){
  var v=g.value;if(!/[\r\n\t]/.test(v))return;
  var a=g.selectionStart,z=g.selectionEnd;g.value=v.replace(/[\r\n\t]/g,' ');
  if(typeof g.setSelectionRange==='function'&&a!=null)try{g.setSelectionRange(a,z)}catch(e){}
}
function oneriYaz(){
  var b=$('#bl-baslik-oneri'),m=$('#bl-meta-oneri');
  if(b)b.hidden=!(st.md&&ilk.baslik&&st.baslik!==ilk.baslik);
  if(m)m.hidden=!(st.md&&ilk.meta&&st.meta!==ilk.meta);
}
function basCiz(){
  var k=$('#bl-makale');if(!k)return;
  var ok=k.closest?k.closest('.bl-okur'):null,h=$('#bl-makale .bl-baslik'),o=$('#bl-makale .bl-ozet');
  if(st.baslik){if(!h){h=el('h2','bl-baslik');h.id='bl-baslik';k.insertBefore(h,k.firstChild)}h.textContent=st.baslik;if(ok)ok.setAttribute('aria-labelledby','bl-baslik')}
  else{if(h&&h.parentNode)h.parentNode.removeChild(h);if(ok)ok.removeAttribute('aria-labelledby')}
  if(st.meta){if(!o){o=el('p','bl-ozet');h=$('#bl-makale .bl-baslik');k.insertBefore(o,h?h.nextSibling:k.firstChild)}o.textContent=st.meta}
  else if(o&&o.parentNode)o.parentNode.removeChild(o);
}
function basUygula(){basCiz();st.html=htmlTam();snipYaz();oneriYaz();kopruYenile();kaydet()}
function geriKapat(){var t=geriT;geriT=null;if(t&&t.kapat&&t.el&&t.el.isConnected)try{t.kapat()}catch(e){}}
function alanDegis(ad,g){alanSade(g);boyYaz(g);if(!st.md)return;st[ad]=tekSatir(g.value);geriKapat();basUygula()}
/* "Önerilen başlığa dön": bellekteki ilk değer geri gelir; tek duyuru Geri al bildirimi (kit ck.toast, yoksa kabuk bildirimi).
   Geri al yalnız aynı taslak ekrandayken ve alana yeniden yazılmadıysa çalışır; odak alanda kalır */
function oneriDon(ad){
  var g=$(ad==='baslik'?'#bl-baslik-girdi':'#bl-meta-girdi');if(!st.md||!g||!ilk[ad])return;
  var onceki=g.value,surum=st.surum;geriKapat();
  g.value=ilk[ad];st[ad]=ilk[ad];basUygula();g.focus();
  var m=ad==='baslik'?T('Önerilen başlık geri geldi.','The suggested title is back.'):T('Önerilen açıklama geri geldi.','The suggested description is back.'),ck=window.ck;
  if(!ck||typeof ck.toast!=='function'){S.toast(m);return}
  var t=ck.toast({metin:m,eylem:T('Geri al','Undo'),odakGeri:g,eylemFn:function(){
    if(geriT!==t)return;geriT=null;if(st.surum!==surum||!st.md)return;
    g.value=onceki;st[ad]=tekSatir(onceki);basUygula();g.focus()}});
  geriT=t;
}
function alanKur(){
  [['baslik','#bl-baslik-girdi','#bl-baslik-oneri'],['meta','#bl-meta-girdi','#bl-meta-oneri']].forEach(function(x){
    var g=$(x[1]),b=$(x[2]);
    if(g)g.addEventListener('input',function(){alanDegis(x[0],g)});
    if(b)b.addEventListener('click',function(){oneriDon(x[0])});
  });
  /* başlık ve meta tek paragraf: Enter satır açmaz (yapıştırılan satır sonları alanda boşluğa döner: alanSade) */
  ['#bl-baslik-girdi','#bl-meta-girdi'].forEach(function(s){var m=$(s);if(m)m.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing)e.preventDefault()})});
}

/* ---- byux13 (B5, A4-1b / E §4-K4): gövde düzenleme. Kâğıt kartında "Önizleme | Markdown" (kit 7. Sekmeler; tıklama kit yokken de çalışır,
   ok tuşları kitten). Markdown alanı st.md'nin (gövde: başlık ve meta SEO kartında) düzenlenebilir hâli. Yazınca: st.md → ayristir (st.B, aynı
   güvenli ayrıştırıcı) → HTML hemen (kopyalama ve köprü bayat kalmaz), kâğıt + SEO kontrolü + bilgi satırı + kayıt 250 ms sonra (makaleCiz;
   sekme değişince, kopyalama/indirmede ve sayfa gizlenince beklemeden). Kayıt yalnız bu tarayıcıda: kabuk sonMetin (son kayıt metni + ilk hâli
   'sunucu'); Geçmiş'teki kopyaya ve medya kaydına gövde yazılmaz (sunucu yok). Görsel künyeleri ve fotoğraf düzeni (g.yer) olduğu gibi kalır.
   Boş alan uygulanmaz (taslak boşalmaz): alanın altında uyarı, çıktı son dolu hâli kullanır; Önizleme'ye dönünce alan o hâle döner ---- */
var GT=0,gGeriT=null,mdBos=false,MD_MAX=16000,MD_YAKIN=15000;
function sekmeler(){return [].slice.call(d.querySelectorAll('#bl-gorunum [role="tab"]'))}
function secSekme(){return $('#bl-gorunum [aria-selected="true"]')}
function gorunumAd(){var t=secSekme();return t&&t.id==='bl-sekme-md'?'md':'onizle'}
/* kitin etkin()'iyle aynı öznitelikler (aria-selected, gezici tabindex, panel hidden); odak ve kaydırma çağıranın */
function gorunum(ad){
  var hedef=ad==='md'?'bl-sekme-md':'bl-sekme-onizle';
  sekmeler().forEach(function(t){var bu=t.id===hedef;t.setAttribute('aria-selected',bu?'true':'false');t.tabIndex=bu?0:-1;
    var p=d.getElementById(t.getAttribute('aria-controls'));if(p)p.hidden=!bu});
  sekmeOlay(ad);
}
function sekmeOlay(ad){if(ad==='md'){mdYaz();return}govdeBitir();if(mdBos){mdBosYaz(false);mdYaz(true)}}
function onizleAc(){if(gorunumAd()!=='onizle')gorunum('onizle');else govdeBitir()}
function mdNorm(v){return String(v==null?'':v).replace(/\r\n?/g,'\n').trim()}
/* alan bu taslağın gövdesini taşır; kullanıcının boşlukları korunur (yalnız içerik farklıysa yazılır). zorla: boş alan son dolu hâle döner */
function mdYaz(zorla){var g=$('#bl-md-girdi');if(!g)return;
  if(zorla||mdNorm(g.value)!==st.md){g.value=st.md;if(!st.md)mdBosYaz(false)}
  mdSayac(g);mdBoy(g)}
/* sayaç yalnız sınıra yaklaşınca (maxlength 16000 = üretim sınırı); sayı biçimi dile göre */
function mdSayac(g){var s=$('#bl-md-sayac');if(!s||!g)return;var n=g.value.length,L=EN?'en-US':'tr-TR';
  s.hidden=n<MD_YAKIN;if(s.hidden)return;
  s.textContent=n.toLocaleString(L)+' / '+MD_MAX.toLocaleString(L);s.classList.toggle('sayac-uyari',n>=MD_MAX);s.classList.toggle('sayac-yakin',n<MD_MAX)}
/* field-sizing desteklenmiyorsa alan içeriğe göre büyür (küçülmez; elle boyut açık). Destekleyen tarayıcıda CSS uzatır */
function mdBoy(g){if(BOY_CSS||!g||g.hidden)return;var r=g.rows||16,h=g.clientHeight,sh=g.scrollHeight;
  if(!(h>0)||!(sh>h+1))return;g.rows=Math.min(2000,Math.ceil(sh/(h/r))+1)}
/* inceleme 3: boşa geçişte uyarı bir kez durum bölgesinden duyurulur (not canlı bölge değil; gizli/görünür geçişi güvenilir okunmaz) */
function mdBosYaz(bos){var yeni=!!bos&&!mdBos;mdBos=!!bos;var n=$('#bl-md-not'),g=$('#bl-md-girdi'),m=T('Yazı boş kalamaz. Kopyalarken ve gönderirken yazının son hâli kullanılır.','The post can’t be empty. Copying and sending use the last version that had text.');
  if(n){n.hidden=!bos;n.textContent=bos?m:''}
  if(g){if(bos)g.setAttribute('aria-invalid','true');else g.removeAttribute('aria-invalid')}
  if(yeni)S.durum(m)}
function duzenlendi(){return !!st.md&&!!st.ilkMd&&st.md!==st.ilkMd}
function govdeGirdi(){
  var g=$('#bl-md-girdi');if(!g||!st.md)return;
  mdSayac(g);mdBoy(g);
  var v=mdNorm(g.value);
  if(!v){if(!mdBos)mdBosYaz(true);return}
  if(mdBos)mdBosYaz(false);
  if(v===st.md)return;
  st.md=v;st.B=ayristir(v);st.html=htmlTam();gGeriKapat();
  clearTimeout(GT);GT=setTimeout(govdeUygula,250);
}
function govdeUygula(){clearTimeout(GT);GT=0;if(!st.md)return;makaleCiz();st.html=htmlTam();bilgiYaz();govdeNotYaz();govdeKaydet()}
function govdeBitir(){if(GT)govdeUygula()}
/* yerel son kayıt: metin + ilk hâli (kabuk sonMetin; ilk hâline dönünce 'sunucu' alanı düşer). Eski kabukta yalnız kayıt yenilenir */
function govdeKaydet(){if(!(typeof S.sonMetin==='function'&&S.sonMetin(0,st.md,null,st.ilkMd)))S.sonGuncelle()}
/* dürüst not (kayıt satırının altı): yalnız gövde ilk hâlinden farklıyken. Geçmiş'e kaydı olmayan taslakta yalnız ilk cümle */
function govdeNotYaz(){var n=$('#bl-govde-not');if(!n)return;
  if(!duzenlendi()){if(!n.hidden){var od=n.contains(d.activeElement);n.hidden=true;if(od){var t=secSekme();if(t)t.focus()}}return}
  var m=$('#bl-govde-not-m');if(m)m.textContent=st.id!=null?T('Düzenlemen bu tarayıcıda; Geçmiş’teki kopya ilk hâli.','Your edits are in this browser; the copy in History is the original.'):T('Düzenlemen bu tarayıcıda.','Your edits are in this browser.');
  n.hidden=false}
function gGeriKapat(){var t=gGeriT;gGeriT=null;if(t&&t.kapat&&t.el&&t.el.isConnected)try{t.kapat()}catch(e){}}
function govdeAyarla(v){st.md=v;st.B=ayristir(v);st.html=htmlTam();var g=$('#bl-md-girdi');if(g){g.value=v;if(mdBos)mdBosYaz(false);mdSayac(g);mdBoy(g)}govdeUygula()}
/* "İlk hâline dön": tek duyuru Geri al bildirimi (byux7 "Önerilene dön" kalıbı). Geri al yalnız aynı taslak ekrandayken ve yeniden yazılmadıysa;
   not gizlenince odak açık panelin alanına (Markdown) ya da seçili sekmeye */
function ilkHaleDon(){
  govdeBitir();if(!duzenlendi())return;
  var onceki=st.md,surum=st.surum;gGeriKapat();
  govdeAyarla(st.ilkMd);
  var g=$('#bl-md-girdi'),od=gorunumAd()==='md'&&g?g:secSekme();if(od)od.focus();
  var m=T('Yazının ilk hâli geri geldi.','The original text is back.'),ck=window.ck;
  if(!ck||typeof ck.toast!=='function'){S.toast(m);return}
  var t=ck.toast({metin:m,eylem:T('Geri al','Undo'),odakGeri:od||null,eylemFn:function(){
    if(gGeriT!==t)return;gGeriT=null;if(st.surum!==surum||!st.md)return;govdeAyarla(onceki);if(od)od.focus()}});
  gGeriT=t;
}
/* SEO kontrolündeki "Metni düzenle": Markdown sekmesi açılır, kart görünür alana gelir, odak alanda */
function metniDuzenle(){var g=$('#bl-md-girdi');if(!g)return;gorunum('md');
  var k=$('#bl-kagit');if(k&&k.scrollIntoView)try{k.scrollIntoView({block:'start',behavior:S.azHareket&&S.azHareket()?'auto':'smooth'})}catch(e){}
  try{g.focus({preventScroll:true})}catch(e){g.focus()}}
function mdEylem(){return $('#bl-md-girdi')?[T('Metni düzenle','Edit the text'),metniDuzenle]:null}
function mdKur(){
  sekmeler().forEach(function(t){t.addEventListener('click',function(){gorunum(t.id==='bl-sekme-md'?'md':'onizle')})});
  var gr=$('#bl-gorunum');if(gr)gr.addEventListener('ck-sekme',function(e){var t=e&&e.detail&&e.detail.sekme;if(t)sekmeOlay(t.id==='bl-sekme-md'?'md':'onizle')});
  var g=$('#bl-md-girdi');if(g){g.addEventListener('input',govdeGirdi);g.addEventListener('blur',govdeBitir)}
  var b=$('#bl-govde-ilk');if(b)b.addEventListener('click',ilkHaleDon);
  if(typeof window.addEventListener==='function')window.addEventListener('pagehide',govdeBitir);
  d.addEventListener('visibilitychange',function(){if(d.visibilityState==='hidden')govdeBitir()});
}

/* ---- görsel yardımcıları ---- */
function yerF(k){for(var i=0;i<g.yer.length;i++)if(g.yer[i].k===k)return g.yer[i].f;return null}
function bolumVar(){return g.yer.some(function(y){return y.k>=0&&y.f})}
function gSay(){return g.yer.filter(function(y){return y.f}).length}
function h2Say(){return st.B.filter(function(b){return b.t==='h2'}).length}
/* byux13: bölüm görseli n. ara başlığa bağlı; ara başlık silinince görsel kayıtta kalır ama yazıda yer almaz (kontrol ve dışa aktarma sayılmaz) */
function yerde(y){return y.k<0||y.k<h2Say()}
function buyuk(f){return (f.src&&f.src.large)||S.stokSrc(f)}
function figDom(y){
  var s=g.yer[y],f=s.f,fig=el('figure','bl-gorsel');fig.setAttribute('data-yer',String(y));
  var im=el('img');im.alt=f.alt||'';im.setAttribute('loading','lazy');im.decoding='async';
  if(f.width>0&&f.height>0){im.width=f.width;im.height=f.height}
  im.addEventListener('error',function(){gImgHata(y,f)});im.src=S.stokSrc(f);
  fig.appendChild(im);
  var cap=el('figcaption');cap.appendChild(S.stokKunye(f));fig.appendChild(cap);
  var ar=el('div','bl-gorsel-arac');ar.setAttribute('role','group');ar.setAttribute('aria-label',s.k<0?T('Kapak görseli','Cover image'):T((s.k+1)+'. bölüm görseli','Section '+(s.k+1)+' image'));
  if(!g.tek){var b1=el('button','btn btn-cizgi btn-kucuk',T('Başka görsel','Another image'));b1.type='button';b1.setAttribute('data-is','baska');
    b1.setAttribute('aria-label',s.k<0?T('Kapak için başka görsel','Another image for the cover'):T((s.k+1)+'. bölüm için başka görsel','Another image for section '+(s.k+1)));ar.appendChild(b1)}
  var b2=el('button','btn btn-cizgi btn-kucuk bl-gorsel-kaldir',T('Kaldır','Remove'));b2.type='button';b2.setAttribute('data-is','kaldir');
  b2.setAttribute('aria-label',s.k<0?T('Kapak görselini kaldır','Remove the cover image'):T((s.k+1)+'. bölüm görselini kaldır','Remove the section '+(s.k+1)+' image'));ar.appendChild(b2);
  fig.appendChild(ar);return fig;
}
/* kaldırılan görselin yeri: "Geri ekle" (dışa aktarılan HTML/MD'ye girmez) */
function geriDom(y){
  var s=g.yer[y],k=el('div','bl-gorsel-geri');k.setAttribute('data-yer',String(y));k.setAttribute('role','group');
  k.setAttribute('aria-label',s.k<0?T('Kapak görseli','Cover image'):T((s.k+1)+'. bölüm görseli','Section '+(s.k+1)+' image'));
  k.appendChild(el('span',null,T('Görsel kaldırıldı.','Image removed.')));
  var b=el('button','btn btn-hafif btn-kucuk',T('Geri ekle','Add it back'));b.type='button';b.setAttribute('data-is','geri');
  b.setAttribute('aria-label',s.k<0?T('Kapak görselini geri ekle','Add the cover image back'):T((s.k+1)+'. bölüm görselini geri ekle','Add the section '+(s.k+1)+' image back'));
  k.appendChild(b);return k;
}
function yerDom(i){var s=g.yer[i];return s.f?figDom(i):(s.eski?geriDom(i):null)}
/* görsel yüklenmedi: Pro'da listedeki sıradaki foto, yoksa görsel çıkar (hak zaten harcandıysa yeniden harcanmaz) */
function gImgHata(y,f){
  var s=g.yer[y];if(!s||s.f!==f)return;
  g.bozuk[String(f.id)]=1;
  var eski=$('#bl-makale [data-yer="'+y+'"]'),ic=!!(eski&&eski.contains(d.activeElement));
  var yeni=!g.tek&&baska(y);if(!yeni){s.f=null;s.eski=null}
  st.html=htmlTam();
  if(eski&&eski.parentNode){var n=yerDom(y);if(n)eski.parentNode.replaceChild(n,eski);else eski.parentNode.removeChild(eski)}
  kontrolYaz();
  if(ic){var b=$('#bl-makale [data-yer="'+y+'"] button');if(b)b.focus();else{var mk=$('#bl-makale');mk.tabIndex=-1;mk.focus()}}
  S.durum(yeni?T('Bir görsel yüklenemedi; yerine başka fotoğraf kondu.','An image didn’t load; another photo was used instead.'):T('Bir görsel yüklenemedi ve çıkarıldı.','An image didn’t load and was removed.'));
  kaydet();
}
function figHtml(f){return '<figure>\n  <img src="'+kac(buyuk(f))+'" alt="'+kac(f.alt||'')+'" loading="lazy">\n  <figcaption>'+S.stokKunyeHtml(f)+'</figcaption>\n</figure>'}
/* Markdown'da ham HTML etkisiz kalsın: < → &lt; (künye kabukta < kaçırmıyor) */
function mdKac(x){return String(x||'').replace(/\s+/g,' ').trim().replace(/[\\\[\]]/g,'\\$&').replace(/</g,'&lt;')}
function mdGorsel(f){return '!['+mdKac(f.alt)+']('+String(buyuk(f)).replace(/ /g,'%20').replace(/\(/g,'%28').replace(/\)/g,'%29')+')\n\n'+String(S.stokKunyeMd(f)).replace(/</g,'&lt;')}

/* ---- çizim ---- */
function makaleCiz(){
  var k=$('#bl-makale');k.textContent='';
  /* sayfanın tek H1'i başlık çubuğunda; makale başlığı önizlemede h2 (dışa aktarılan HTML/Markdown'da H1 kalır) */
  var ok=k.closest?k.closest('.bl-okur'):null;
  if(st.baslik){var h=el('h2','bl-baslik',st.baslik);h.id='bl-baslik';k.appendChild(h);if(ok)ok.setAttribute('aria-labelledby','bl-baslik')}
  else if(ok)ok.removeAttribute('aria-labelledby');
  if(st.meta)k.appendChild(el('p','bl-ozet',st.meta));
  var n=-1;
  g.yer.forEach(function(y,i){if(y.k<0){var x=yerDom(i);if(x)k.appendChild(x)}});
  st.B.forEach(function(b){
    blokDom(k,[b]);
    if(b.t==='h2'){n++;for(var i=0;i<g.yer.length;i++)if(g.yer[i].k===n){var x=yerDom(i);if(x)k.appendChild(x)}}
  });
  st.is=k.querySelectorAll('mark.bl-isaret').length;rozetYaz();kontrolYaz();
  /* byux13: Markdown ipucu görsel varken "Görseller önizlemede yerinde kalır" der */
  var gs=$('#bl-md-gorsel');if(gs)gs.hidden=!gSay();
  kopruYenile();
}
/* ---- byux3 (E2-1): doğrulanmalı işaretleri. İstem yazıya en çok 2 [doğrulanmalı: …] / [verify: …] koyar (gen-prompt.js);
   kâğıtta mark.bl-isaret (tabindex=-1), başlık satırında sayı rozeti (düğme: ilk işarete kaydırır, odaklar). Dışa aktarılan metin değişmez ---- */
var IK_UYARI='M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z';
function rozetKutu(){
  var r=$('#bl-isaret-rozet');if(r)return r;
  var bi=$('#bl-bilgi');if(!bi||!bi.parentNode)return null;
  r=el('button','btn btn-kucuk ck-rozet ck-rozet--uyari bl-isaret-rozet');r.type='button';r.id='bl-isaret-rozet';r.hidden=true;
  var ns='http://www.w3.org/2000/svg',sv=d.createElementNS(ns,'svg'),pa=d.createElementNS(ns,'path');
  sv.setAttribute('class','ikon');sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('aria-hidden','true');sv.setAttribute('focusable','false');
  pa.setAttribute('d',IK_UYARI);sv.appendChild(pa);r.appendChild(sv);
  r.appendChild(el('span','bl-isaret-sayi'));r.appendChild(el('span','sr',T(': ilk yere git',': go to the first one')));
  r.addEventListener('click',isaretGit);
  bi.parentNode.appendChild(r);return r; /* tas2-blog: satırın sonunda görünür, Tab sırası da öyle */
}
function rozetYaz(){
  var n=st.is,r=n?rozetKutu():$('#bl-isaret-rozet');if(!r)return;
  r.hidden=!n;if(!n)return;
  var sy=$('.bl-isaret-sayi',r);if(sy)sy.textContent=T(n+' yer doğrulanmalı',n+(n===1?' place to verify':' places to verify'));
}
function isaretGit(){
  onizleAc();
  var m=$('#bl-makale mark.bl-isaret');if(!m)return;
  if(m.scrollIntoView)try{m.scrollIntoView({block:'center'})}catch(e){}
  /* halka yalnız rozetle gelince (fareyle işarete tıklamak halka çizmez); odak gidince işaret kalkar */
  m.setAttribute('data-git','');m.addEventListener('blur',function(){m.removeAttribute('data-git')},{once:true});
  m.focus({preventScroll:true});
}
/* Görselsiz: blokHtml(B) ile birebir aynı dizge */
function htmlTam(){
  var p=[],n=-1,kp=yerF(-1);
  st.B.forEach(function(b){p.push(blokHtml([b]));if(b.t==='h2'){n++;var f=yerF(n);if(f)p.push(figHtml(f))}});
  return (st.baslik?'<h1>'+kac(st.baslik)+'</h1>\n':'')+(kp?figHtml(kp)+'\n':'')+p.join('\n')+'\n';
}
function ciz(r,q){
  var x=r.drafts[0]||{};
  st.baslik=tekSatir(x.title);st.meta=metaSuz(x.meta);st.md=String(x.text||'').trim();
  ilk={baslik:st.baslik,meta:st.meta};st.surum++;geriKapat();gGeriKapat();clearTimeout(GT);GT=0;
  /* byux13: yerel kayıtta düzenlenmiş gövdenin ilk hâli kabuğun 'sunucu' alanında (sonMetin); yoksa gelen metin ilk hâldir */
  st.ilkMd=typeof x.sunucu==='string'&&x.sunucu.trim()?x.sunucu.trim():st.md;
  /* byux8: seçilen uzunluk (kelime kontrolü); bilinmiyorsa satır çıkmaz */
  st.uz=q&&typeof q.length==='string'&&UZUNLUK.hasOwnProperty(q.length)?q.length:null;
  /* byux16: yeni üretimde istekteki anahtar sözcük; geri getirilen taslakta medya kaydından (sonVer) gelir */
  st.kw=q&&typeof q.keyword==='string'?kwSade(q.keyword):'';
  st.B=ayristir(st.md);
  /* yeni taslak: eski görsel işini iptal et (geç gelen sonuç yeni yazıya karışmasın) */
  g.is++;if(g.ac)try{g.ac.abort()}catch(e){}
  g.ac=null;g.fotolar=[];g.yer=[];g.sira=0;g.tek=false;g.yuklu=false;g.bozuk={};g.ist=false;g.harcandi=false;g.konu=st.baslik||String(q&&q.topic||'');
  S.mesgulAyar('gorsel',false);vidIptal();
  makaleCiz();
  st.html=htmlTam();
  bilgiYaz();
  snipYaz();alanYaz();not('');gNot('');kopruYenile();
  /* byux13: yeni ya da geri gelen taslak önizlemede açılır; Markdown alanı bu taslağın gövdesini taşır */
  gorunum('onizle');mdYaz();govdeNotYaz();
}
function bilgiYaz(){
  var kl=kelime(st.md),dk=Math.max(1,Math.round(kl/200)),h2=h2Say();
  var bi=$('#bl-bilgi');if(bi){bi.textContent='';[T(kl+' kelime',kl+' words'),T('~'+dk+' dk okuma','~'+dk+' min read'),T(h2+' ara başlık',h2+(h2===1?' section':' sections'))].forEach(function(s){bi.appendChild(el('span',null,s))})}
}
/* Gövde: bölüm görselleriyle, başlık (# ) ve kapak olmadan (Web sitesi gönderimi başlığı ve kapağı ayrı alan olarak yollar) */
function mdGovde(){
  var md=st.md;
  if(bolumVar()){
    var L=satirlar(st.md),o=[],n=-1;
    L.forEach(function(s,i){
      o.push(s);var m=BASLIK_RE.exec(s.replace(/\s+$/,''));
      if(m&&m[1].length<=2){n++;var f=yerF(n);if(f){o.push('',mdGorsel(f));if(i+1<L.length&&L[i+1].trim())o.push('')}}
    });
    md=o.join('\n');
  }
  return md;
}
function mdTam(){
  var kp=yerF(-1);
  return (st.baslik?'# '+st.baslik+'\n\n':'')+(kp?mdGorsel(kp)+'\n\n':'')+mdGovde()+'\n';
}

/* ---- görsel akışı: metin hemen görünür → tek arama → (deneme: harca) → dağıt ---- */
function gKutu(){
  var n=$('#bl-gorsel-not');if(n)return n;
  /* byux13 inceleme 2: kâğıt kartının önüne (sekmelerin üstü); .bl-okur artık önizleme panelinde, Markdown sekmesinde gizli kalırdı */
  var ok=$('#bl-kagit')||$('.bl-okur');if(!ok||!ok.parentNode)return null;
  n=el('div','bl-gorsel-not not');n.id='bl-gorsel-not';n.setAttribute('role','status');n.tabIndex=-1;n.hidden=true;
  ok.parentNode.insertBefore(n,ok);return n;
}
function gNot(m,tur,tekrar){
  var n=gKutu();if(!n)return;
  n.textContent='';n.className='bl-gorsel-not not'+(m&&tur?' not-'+tur:'');
  if(!m){n.hidden=true;n.removeAttribute('aria-busy');return}
  n.hidden=false;n.appendChild(el('span',null,m));
  if(tur==='bekle')n.setAttribute('aria-busy','true');else n.removeAttribute('aria-busy');
  if(tekrar){var b=el('button','btn btn-cizgi btn-kucuk',T('Yeniden dene','Try again'));b.type='button';
    b.addEventListener('click',function(){n.focus();tekrar()});n.appendChild(b)}
}
/* günlük kişi limiti (429 scope:user) yarın yenilenir: Tekrar dene yok; genel yoğunlukta (global) var. Eski kabuk scope dönmezse metinden ayırt edilir */
/* Faz 11 C4: sunucu hatası (5xx ya da tanınmayan yanıt) metne "(Kod: 503)" ekler; ağ hatası (status yok) kodsuz */
function kodla(m,h){var H=window.ckHata,k=h&&h.status|0;if(!m||!(k>=500||(k>0&&(!h.kod||h.kod==='genel'))))return m;return H&&H.metin?H.metin(k,m):m+T(' (Kod: ',' (Code: ')+k+')'}
function tekrarOlur(r){var k=r&&r.kod||'';if(/^(plan|login_required|bad_input|bos|not_ready)$/.test(k))return false;
  return !(k==='limit'&&(r.scope==='user'||(r.scope!=='global'&&r.hata===S.stokHataMetni({kod:'limit',scope:'user'}))))}
function gorselBasla(no){
  if(no!==g.is)return;
  g.ist=true;S.mesgulAyar('gorsel',true);
  gNot(T('Görseller ekleniyor…','Adding images…'),'bekle');
  g.ac=window.AbortController?new AbortController():null;
  S.stokOtomatik(g.konu,{yon:'landscape',ac:g.ac}).then(function(r){
    if(no!==g.is)return;g.ac=null;
    /* başarısız arama geri gelişte kendiliğinden yinelenmez (Tekrar dene kullanıcıda) */
    if(!r||!r.photos||!r.photos.length){S.mesgulAyar('gorsel',false);g.ist=false;kaydet();var k=r&&r.kod;gNot(T('Görsel eklenmedi: ','No images added: ')+kodla(r&&r.hata||S.stokHataMetni({kod:k}),r),'uyari',tekrarOlur(r)?function(){gorselBasla(no)}:null);return}
    /* arama yanıtı deneme sayacını tazeler; harcamadan ÖNCE oku (harcanınca durum kilit olur) */
    g.tek=S.stokDurum()==='deneme';g.fotolar=r.photos;g.yuklu=false;kaydet();gHarca(no);
  });
}
/* deneme: önce fotoğraf tarayıcıda yüklenir (ilk 3'ten yüklenen ilki kapak olur), sonra hak harcanır → yüklenmeyen görsele hak gitmez.
   Kapak (fotolar[0]) harcanır (Pro'da çağrısız true); Tekrar dene aynı nesneyi kullanır → hak ikinci kez düşmez */
function onYukle(f){return new Promise(function(ok){var im=new Image(),bitti=false;function s(v){if(!bitti){bitti=true;im.onload=im.onerror=null;ok(v)}}
  im.onload=function(){s(true)};im.onerror=function(){s(false)};setTimeout(function(){s(false)},8000);im.src=S.stokSrc(f)})}
function ilkYuklenen(l,i){i=i||0;if(i>=l.length)return Promise.resolve(null);return onYukle(l[i]).then(function(v){return v?l[i]:ilkYuklenen(l,i+1)})}
function gHarca(no){
  if(no!==g.is)return;
  S.mesgulAyar('gorsel',true);
  gNot(T('Görseller ekleniyor…','Adding images…'),'bekle');
  (g.tek&&!g.yuklu?ilkYuklenen(g.fotolar.slice(0,3)):Promise.resolve(g.fotolar[0])).then(function(f){
    if(no!==g.is)return;
    if(!f){S.mesgulAyar('gorsel',false);gNot(T('Görsel yüklenemedi; deneme hakkın kullanılmadı.','Couldn’t load the image; your trial wasn’t used.'),'uyari',function(){gHarca(no)});return}
    if(f!==g.fotolar[0]){g.fotolar.splice(g.fotolar.indexOf(f),1);g.fotolar.unshift(f)}
    /* harcamadan önce sıra kaydedilir: sayfa değişirse geri gelişte aynı foto harcanır (aynı id ikinci kez düşmez) */
    g.yuklu=true;g.harciyor=true;kaydet();
    S.stokHarca(f).then(function(ok){
      g.harciyor=false;
      if(no!==g.is)return;
      S.mesgulAyar('gorsel',false);
      if(!ok){var kl=S.stokDurum()==='kilit';if(kl){g.ist=false;kaydet()}gNot(S.stokHarcaHata(),'uyari',!kl?function(){gHarca(no)}:null);return}
      yerlestir();
    });
  });
}
function yerlestir(){
  g.harcandi=true;dagit();makaleCiz();st.html=htmlTam();gNot('');kaydet();
  var n=gSay();S.durum(T(n+' görsel eklendi.',n+(n===1?' image':' images')+' added.'));
}
/* kota henüz gelmediyse (bekle) studyo:hak'ı bekle; gelmezse 13 sn sonra yine dene */
function hakBekle(fn){
  if(S.stokDurum()!=='bekle'){fn();return}
  var bitti=false,t=0;
  function git(){if(bitti)return;bitti=true;clearTimeout(t);d.removeEventListener('studyo:hak',git);fn()}
  d.addEventListener('studyo:hak',git);t=setTimeout(git,13000);
}
/* sayfa değişiminden sonra kalınan yerden: arama bittiyse aynı listeyle harca, bitmediyse yeniden ara.
   Deneme hakkı bu fotoğrafla zaten düştüyse (kilit) aynı id ile /gen/stock/use: worker aynı id'yi ikinci kez saymaz */
function gorselSur(){
  var no=g.is;
  hakBekle(function(){
    if(no!==g.is||!g.ist||g.harcandi)return;
    if(!g.fotolar.length){gorselBasla(no);return}
    var x=S.stokDurum();
    if(x==='deneme')g.tek=true;
    if(!(g.tek&&x==='kilit')){gHarca(no);return}
    var f=g.fotolar[0];if(typeof S.stokKullan!=='function'||!f){g.ist=false;kaydet();return}
    S.mesgulAyar('gorsel',true);gNot(T('Görseller ekleniyor…','Adding images…'),'bekle');
    S.stokKullan(Number(f.id)).then(function(){
      S.mesgulAyar('gorsel',false);if(no!==g.is)return;yerlestir();
    },function(e){
      S.mesgulAyar('gorsel',false);if(no!==g.is)return;g.ist=false;kaydet();
      gNot(T('Görsel eklenmedi: ','No images added: ')+kodla(S.stokHataMetni(e&&e.kod?e:{kod:'plan',trial_used:true}),e),'uyari');
    });
  });
}
/* Pro: kapak + ilk 3 H2, hepsi farklı fotoğraf; deneme: yalnız kapak */
function dagit(){
  var h2=st.B.filter(function(b){return b.t==='h2'}).length,ks=[-1],i;
  if(!g.tek)for(i=0;i<Math.min(3,h2);i++)ks.push(i);
  g.yer=[];
  for(i=0;i<ks.length&&i<g.fotolar.length;i++)g.yer.push({k:ks[i],f:g.fotolar[i]});
  g.sira=g.yer.length%g.fotolar.length;
}
/* Başka görsel: aynı listeden, şu an kullanılmayan sıradaki fotoğraf (çağrı yok) */
function baska(y){
  var n=g.fotolar.length,kul={},i,f;
  g.yer.forEach(function(s){if(s.f)kul[String(s.f.id)]=1});
  for(i=0;i<n;i++){f=g.fotolar[(g.sira+i)%n];if(!kul[String(f.id)]&&!g.bozuk[String(f.id)]){g.sira=(g.sira+i+1)%n;g.yer[y].f=f;return true}}
  return false;
}
function gorselTik(e){
  var b=e.target&&e.target.closest?e.target.closest('button[data-is]'):null;if(!b)return;
  var fig=b.closest('[data-yer]');if(!fig)return;
  var y=+fig.getAttribute('data-yer'),s=g.yer[y];if(!s)return;
  if(b.getAttribute('data-is')==='geri'){
    if(!s.eski||s.f)return;
    s.f=s.eski;s.eski=null;makaleCiz();st.html=htmlTam();
    var kb=$('#bl-makale figure[data-yer="'+y+'"] button[data-is="kaldir"]');if(kb)kb.focus();
    kaydet();S.durum(T('Görsel geri eklendi.','Image added back.'));return;
  }
  if(!s.f)return;
  if(b.getAttribute('data-is')==='baska'){
    if(g.tek)return;
    if(!baska(y)){var m=T('Listede başka fotoğraf kalmadı.','There are no other photos in the list.');S.durum(m);S.toast(m);return}
    makaleCiz();st.html=htmlTam();
    var yb=$('#bl-makale figure[data-yer="'+y+'"] button[data-is="baska"]');if(yb)yb.focus();
    kaydet();S.durum(T('Görsel değiştirildi.','Image changed.'));return;
  }
  s.eski=s.f;s.f=null;makaleCiz();st.html=htmlTam();
  /* odak: aynı yerdeki "Geri ekle"; yoksa görselin başlığına (kapak → yazı başlığı, bölüm → o H2) */
  var gb=$('#bl-makale [data-yer="'+y+'"] button[data-is="geri"]'),hs=$('#bl-makale').querySelectorAll('h2:not(.bl-baslik)'),hd=gb||(s.k<0?$('#bl-baslik'):hs[s.k]);
  if(!hd)hd=$('#bl-makale');
  if(hd){if(!gb)hd.tabIndex=-1;hd.focus()}
  kaydet();S.durum(T('Görsel kaldırıldı.','Image removed.'));
}
/* ---- B: son sonuç / medya kaydı ---- */
function kaydet(){S.sonGuncelle();if(st.id!=null)S.medyaKaydet(st.id,sonAl({sunucu:true}));brifTazele()}
function kisa(x,n){return String(x==null?'':x).slice(0,n)}
/* fotoğrafın saklanan özeti (worker mediaIn: src images.pexels.com, url/photographer_url pexels.com sayfası) */
function fotoKisa(f){
  if(!f)return null;var id=Number(f.id),src=S.stokSrc(f);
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
/* byux7 (Yol A): görselsiz taslakta da kayıt döner; blog.title / blog.meta düzenlenmiş başlık ve açıklama (yenilemede ve Geçmiş'te geri gelir) */
var VARLIK_GIBI=/^\s*varlik\s*:/i;
/* byux13: o.sunucu = Geçmiş'e giden kopya (sayfanın medyaKaydet'i); kabuk yerel kayıt için o'suz ya da {kucuk:true} çağırır. Gövde düzenlendiyse
   yalnız yerel kayıt blog.gd = 1 taşır: aynı taslak Geçmiş'ten açılınca kabuk yerel kopyayı farklı görür ve "Geri al" sunar (düzenleme sessizce gitmez) */
function sonAl(o){
  if(!st.md&&!g.fotolar.length&&!g.ist)return null;
  var l=[];g.yer.forEach(function(y){[y.f,y.eski].forEach(function(f){if(f&&l.indexOf(f)<0)l.push(f)})});
  g.fotolar.forEach(function(f){if(l.indexOf(f)<0)l.push(f)});
  var ph=[];l.slice(0,12).forEach(function(f){var o=fotoKisa(f);if(o)ph.push(o)});
  function yap(){var v={};ph.forEach(function(o){v[String(o.id)]=1});
    var bl={ist:!!g.ist,tek:!!g.tek,yuklu:!!g.yuklu,harcandi:!!g.harcandi,sira:g.sira|0,
      yer:g.yer.map(function(y){var o={k:y.k};if(y.f&&v[String(y.f.id)])o.f=Number(y.f.id);if(y.eski&&v[String(y.eski.id)])o.e=Number(y.eski.id);return o})};
    /* byux7 inceleme 6: "varlik:" ile başlayan metni sunucu medya kaydında reddeder (kaydın tamamı 400 olur): o alan kayda yazılmaz, görsel düzeni gider */
    if(!VARLIK_GIBI.test(st.baslik))bl.title=st.baslik;if(!VARLIK_GIBI.test(st.meta))bl.meta=st.meta;
    /* byux16: taslağın anahtar sözcüğü ('' = anahtar sözcüksüz üretildi; eski kayıtta alan yok = bilinmiyor) */
    if(!VARLIK_GIBI.test(st.kw))bl.kw=st.kw;
    /* byux12b: taslağın üretildiği görsel seçimi (yenilemede "Ayarları değiştirdin" yanlış çıkmasın) */
    if(st.gi)bl.gi=st.gi;
    if(duzenlendi()&&!(o&&o.sunucu))bl.gd=1;
    return {photos:ph.slice(),blog:bl}}
  /* worker sınırı 8192 bayt (UTF-8) */
  function bayt(x){var j=JSON.stringify(x);try{return new TextEncoder().encode(j).length}catch(e){return j.length*2}}
  var m=yap();while(ph.length>1&&bayt(m)>7600){ph.pop();m=yap()}
  return m;
}
function sonVer(m){
  var b=m&&m.blog,dk=devamKw;devamKw=null;
  /* byux16: kayıttaki anahtar sözcük SEO kontrolüne ve forma (Yeniden üret aynı anahtar sözcükle üretir); kayıt yoksa bekleyen yoklamasının değeri.
     İkisinden de gelmediyse (eski kayıt) alan ve satırlar olduğu gibi kalır */
  var bk=!!(b&&typeof b==='object'&&typeof b.kw==='string'),kw=bk?kwSade(b.kw):dk&&String(dk.id)===String(st.id)?dk.kw:null;
  if(kw!=null&&st.md){st.kw=kw;st.kwVar=true;kwAlanYaz(kw);if(!bk&&kw)kaydet()}
  /* byux12b: kayıttaki görsel seçimi; eski kayıtta görsel yerleştiyse ya da bekliyorsa Görselli, bekleyen yoklamasında isteğin seçimi; yoksa bilinmez */
  if(st.md)st.gi=b&&typeof b==='object'&&GI_RE.test(b.gi)?b.gi:b&&typeof b==='object'&&(b.harcandi||b.ist)?'stok':devamGorsel?'stok':st.gi;
  if(st.md)formEsle(S.D&&S.D.son&&S.D.son.q);
  if(b&&typeof b==='object'&&st.md)basVer(b);
  kontrolYaz();
  if(!b||typeof b!=='object'){if(devamGorsel&&!g.fotolar.length){devamGorsel=false;g.ist=true;gorselSur()}devamGorsel=false;return}
  devamGorsel=false;
  var fs=[],by={};(Array.isArray(m.photos)?m.photos:[]).forEach(function(o){var f=fotoAc(o);if(f&&!by[String(f.id)]){by[String(f.id)]=f;fs.push(f)}});
  g.fotolar=fs;g.tek=!!b.tek;g.yuklu=!!b.yuklu;g.harcandi=!!b.harcandi;g.ist=!!b.ist;g.sira=fs.length?Math.abs(b.sira|0)%fs.length:0;g.bozuk={};
  g.yer=[];(Array.isArray(b.yer)?b.yer:[]).forEach(function(y){
    if(!y||typeof y.k!=='number'||y.k<-1||y.k>40)return;
    var f=y.f!=null?by[String(y.f)]||null:null,e=y.e!=null?by[String(y.e)]||null:null;
    if(f||e)g.yer.push({k:y.k,f:f,eski:f?null:e});
  });
  if(g.harcandi){if(g.yer.length){makaleCiz();st.html=htmlTam()}return}
  if(g.ist)gorselSur();
}
/* byux14 (B1): Geçmiş satırı → taslak. Gövde "başlık\n\nMarkdown" (kabuğun eski blog yoluyla aynı); meta açıklama satırın meta.desc'i
   (sunucu draftDesc ile süzülmüş yazar; burada da aynı süzgeç: metaSade). meta JSON dizesi ya da nesne gelebilir; bozuksa ya da desc yoksa ''.
   Başka platformun satırı null (kabuk "açılamadı" der). */
function taslakCevir(x){
  if(!x||x.platform!=='blog'||typeof x.body!=='string')return null;
  var m=x.meta;if(typeof m==='string'){try{m=JSON.parse(m)}catch(e){m=null}}
  var ds=m&&typeof m==='object'&&typeof m.desc==='string'?metaSade(m.desc):'';
  var b=x.body,i=b.indexOf('\n\n');
  var dr=i>0?{title:b.slice(0,i).replace(/^#+\s*/,'').trim(),meta:ds,text:b.slice(i+2)}:{title:'',meta:ds,text:b};
  var y=yerelGovde(x.id,dr.text);if(y){dr.text=y.text;dr.sunucu=y.sunucu}
  return dr}
/* byux13 inceleme 1: bu tarayıcının son kaydı aynı taslağın düzenlenmiş gövdesini taşıyorsa ve ilk hâli ('sunucu') Geçmiş'teki kopyayla aynıysa
   düzenleme korunur (not ve İlk hâline dön açık kalır). Kabuk yalnız daha yeni yerel kayıtta "Geri al" sunar; Geçmiş'ten açılmış taslakta zamanlar
   eşit, sunucu saati ilerideyse yeni taslakta da geride kalır ve düzenleme sessizce ezilirdi. Geçmiş'teki kopya değişmediği için güvenli */
function yerelGovde(id,text){
  var k=null;try{k=JSON.parse(S.depo('studyo-son-blog')||'null')}catch(e){k=null}
  if(!k||typeof k!=='object'||k.v!==1||k.lang!==(EN?'en':'tr')||!k.r||!Array.isArray(k.r.drafts)||!Array.isArray(k.r.draft_ids))return null;
  if(id==null||String(k.r.draft_ids[0])!==String(id))return null;
  var y=k.r.drafts[0];if(!y||typeof y!=='object'||typeof y.text!=='string'||typeof y.sunucu!=='string')return null;
  var s=y.sunucu.trim(),t=y.text.trim();if(!s||!t||t===s||s!==String(text||'').trim())return null;
  return {text:y.text,sunucu:y.sunucu}}
/* byux7: kayıttaki düzenlenmiş başlık / meta (string ise; eski kayıtta alan yok) st'yi kurar, kâğıt ve önizleme yeniden çizilir */
function basVer(b){
  /* byux7 inceleme 7: kesme kod noktasıyla (üretim sınırı karakter; emoji ortadan bölünmez) */
  var t=typeof b.title==='string'?Array.from(tekSatir(b.title)).slice(0,300).join(''):null,mm=typeof b.meta==='string'?metaSade(b.meta):null;
  if((t==null||t===st.baslik)&&(mm==null||mm===st.meta)){alanYaz();return}
  if(t!=null)st.baslik=t;if(mm!=null)st.meta=mm;
  makaleCiz();st.html=htmlTam();snipYaz();alanYaz();
}
function temizle(){
  g.is++;if(g.ac)try{g.ac.abort()}catch(e){}
  g.ac=null;g.fotolar=[];g.yer=[];g.sira=0;g.tek=false;g.yuklu=false;g.bozuk={};g.ist=false;g.harcandi=false;g.harciyor=false;
  st.md='';st.html='';st.baslik='';st.meta='';st.B=[];st.id=null;st.is=0;st.uz=null;st.kw='';st.kwVar=false;st.gi='';st.surum++;st.ilkMd='';ilk={baslik:'',meta:''};geriKapat();alanYaz();rozetYaz();devamGorsel=false;
  gGeriKapat();clearTimeout(GT);GT=0;gorunum('onizle');mdYaz();govdeNotYaz();
  S.mesgulAyar('gorsel',false);vidIptal();gNot('');not('');kontrolYaz();kopruYenile();
}

/* ---- B: üretim sürerken sayfadan çıkıldıysa taslak worker'da kaydedilmiş olabilir: Geçmiş yoklanır ---- */
function bekleyenGorselsiz(ist){var v=S.depo(BEK);if(!v)return;try{var j=JSON.parse(v);if(j&&typeof j==='object'){j.ist=!!ist;S.depo(BEK,JSON.stringify(j))}}catch(e){}}
function konuAyni(a,b){a=String(a||'').trim().toLocaleLowerCase(EN?'en':'tr');b=String(b||'').trim().toLocaleLowerCase(EN?'en':'tr');if(!a||!b)return false;return a===b||a.indexOf(b)===0||b.indexOf(a)===0}
/* byux1 (A8-3): tek eylem konuyu forma geri yazar; üretimi başlatmaz, hak düşmez */
/* kv2ux9 inceleme: not kabuğun kit bilgi kutusunda (formun üstünde, simge + metin + düğme); yeni yazı gelince kalkar */
function bekleyenNot(konu){konu=String(konu||'').trim();
  S.aktarimNot(T('Önceki taslağın tamamlanmadı (sayfadan ayrılmıştın).','Your previous draft wasn’t finished (you left the page).'),false,{gecici:1,
    eylem:konu?{metin:T('Aynı konuyla yeniden yaz','Write again on the same topic'),tikla:function(){var k=$('#konu'),n=$('#aktarim-not');if(!k)return;
      k.value=konu;k.dispatchEvent(new Event('input',{bubbles:true}));if(n){n.hidden=true;n.textContent=''}k.focus()}}:null})}
function bekleyenYokla(){
  var v=S.depo(BEK);if(!v)return;S.depo(BEK,null);
  var j=null;try{j=JSON.parse(v)}catch(e){}
  if(!j||typeof j.ts!=='number'||Date.now()-j.ts>6*60000||Date.now()-j.ts<-60000)return;
  if(!S.oturumJeton||!S.oturumJeton()||typeof S.al!=='function'||typeof S.taslakAc!=='function'){bekleyenNot(j.topic);return}
  var bas=Date.now(),son=S.D&&S.D.son;
  function bitmeli(){return (S.D&&S.D.mesgul)||(S.D&&S.D.son&&S.D.son!==son)}
  function tur(){
    if(bitmeli())return;
    S.al('/app/drafts?platform=blog',12000).then(function(r){
      if(bitmeli())return;
      var ds=r&&Array.isArray(r.drafts)?r.drafts:[],x=null;
      for(var i=0;i<ds.length&&!x;i++){var t=Date.parse(String(ds[i].created_at||'').replace(' ','T')+'Z');
        if(isFinite(t)&&t>=j.ts-60000&&konuAyni(ds[i].topic,j.topic))x=ds[i]}
      if(x){devamGorsel=!!j.ist;devamKw=typeof j.kw==='string'?{id:x.id,kw:kwSade(j.kw)}:null;S.taslakAc(x.id,true);return}
      sonraki();
    },sonraki);
  }
  function sonraki(){if(bitmeli())return;if(Date.now()-bas>=3*60000){bekleyenNot(j.topic);return}setTimeout(tur,10000)}
  tur();
}

/* ---- B (madde 8): MP4 — SmcMotor ile bu sekmede kaydedilir (gerçek zamanlı), sonra indirilir ---- */
function vidIptal(){if(vid.ac)try{vid.ac.abort()}catch(e){}}
function vidFmt(){try{return window.SmcMotor&&SmcMotor.videoFormat?SmcMotor.videoFormat():null}catch(e){return null}}
function vidEtiket(b){var f=vidFmt(),sp=b.querySelector('span');if(!sp)return;
  sp.textContent=f&&f.ext==='webm'?T('Videoya dönüştür (WebM)','Convert to video (WebM)'):T('Videoya dönüştür (MP4)','Convert to video (MP4)')}
function kes(s,n){s=sade(s).replace(/\s+/g,' ').trim();if(Array.from(s).length<=n)return s;var x=Array.from(s).slice(0,n).join('');x=x.replace(/\s+\S*$/,'');return (x||Array.from(s).slice(0,n).join(''))+'…'}
function resimYukle(f){return new Promise(function(ok){
  if(!f){ok(null);return}var im=new Image(),bitti=false;function s(v){if(!bitti){bitti=true;im.onload=im.onerror=null;ok(v)}}
  im.crossOrigin='anonymous';im.decoding='async';im.onload=function(){s(im.naturalWidth>0?im:null)};im.onerror=function(){s(null)};
  setTimeout(function(){s(null)},8000);im.src=buyuk(f)})}
/* kapak (başlık + meta) + ilk 7 H2 (her biri ardından gelen ilk paragrafın kısası); görsel: o bölümünki, yoksa kapak */
function blogProje(){
  var sh=[{text:kes(st.baslik,90),sub:kes(st.meta,140),secs:4,f:yerF(-1)}],n=-1,son=null;
  st.B.forEach(function(b){
    if(b.t==='h2'){n++;son=n<7?{text:kes(b.x,90),sub:'',secs:4.5,f:yerF(n)}:null;if(son)sh.push(son);return}
    if(son&&!son.sub&&(b.t==='p'||b.t==='q'))son.sub=kes(b.x,120);
  });
  var kp=yerF(-1),diger=g.yer.filter(function(y){return y.f}).map(function(y){return y.f});
  sh.forEach(function(s,i){if(!s.f)s.f=kp||(diger.length?diger[i%diger.length]:null)});
  return Promise.all(sh.map(function(s){return resimYukle(s.f)})).then(function(ims){
    var p=null;try{p=window.SMCSes&&SMCSes.oku?SMCSes.oku():null}catch(e){}
    return {template:'kinetik',aspect:'9:16',lang:S.dil()==='en'?'en':'tr',brand:{name:p&&p.name?String(p.name).slice(0,60):''},
      scenes:sh.map(function(s,i){var o={text:s.text,sub:s.sub,secs:s.secs};if(ims[i])o.image=ims[i];return o})};
  });
}
function vidKutu(){
  var k=$('#bl-mp4');if(k)return k;
  var ar=$('#bl-video');ar=ar&&ar.closest?ar.closest('.st-arac'):null;if(!ar||!ar.parentNode)return null;
  k=el('div','bl-mp4');k.id='bl-mp4';k.hidden=true;k.setAttribute('role','status');
  var pr=el('progress');pr.max=100;pr.value=0;pr.id='bl-mp4-pr';pr.setAttribute('aria-label',T('Video ilerlemesi','Video progress'));
  var yz=el('span','bl-mp4-yuzde','0%');
  var ip=el('button','btn btn-hafif btn-kucuk',T('İptal','Cancel'));ip.type='button';ip.addEventListener('click',vidIptal);
  var ust=el('div','bl-mp4-ust');ust.appendChild(pr);ust.appendChild(yz);ust.appendChild(ip);k.appendChild(ust);
  k.appendChild(el('p','bl-mp4-bilgi',T('Bu sekmede kal; video gerçek zamanlı kaydediliyor.','Stay on this tab; the video is recorded in real time.')));
  ar.parentNode.insertBefore(k,ar.nextSibling);return k;
}
/* Faz 5 C-2: meşgul düğmeyi görünür ilerleme kutusuna bağla */
function dby(b,id,on){if(!b)return;var l=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});
  if(on)l.push(id);if(l.length)b.setAttribute('aria-describedby',l.join(' '));else b.removeAttribute('aria-describedby')}
function mp4Yap(b){
  if(!st.md||vid.ac||b.getAttribute('aria-disabled')==='true')return;
  if(!window.SmcMotor||typeof SmcMotor.exportVideo!=='function'){not(T('Video aracı yüklenemedi; sayfayı yenileyip yeniden dene.','The video tool didn’t load; refresh the page and try again.'),'hata');return}
  var fmt=vidFmt();if(!fmt){not(T('Bu tarayıcı video kaydını desteklemiyor; Chrome, Edge ya da güncel Safari dene.','This browser can’t record video; try Chrome, Edge or a recent Safari.'),'uyari');return}
  if(g.harciyor||S.stokHarciyor&&S.stokHarciyor()){not(T('Görseller ekleniyor; bitince yeniden dene.','Images are being added; try again when they’re done.'),'uyari');return}
  var ac=window.AbortController?new AbortController():{signal:null,abort:function(){}};vid.ac=ac;
  var k=vidKutu(),pr=k&&$('#bl-mp4-pr'),yz=k&&$('.bl-mp4-yuzde',k);
  function yuzde(x){var v=Math.max(0,Math.min(100,Math.round(x*100)));if(pr)pr.value=v;if(yz)yz.textContent=v+'%'}
  /* byux8 inceleme 12: öğe menüde gizli; odak "Diğer"de kaldığı için ilerleme kutusu ona da bağlanır */
  var dg=$('#bl-diger-ac');
  function bit(){vid.ac=null;S.mesgulAyar('mp4',false);b.removeAttribute('aria-disabled');b.removeAttribute('aria-busy');dby(b,'bl-mp4',false);dby(dg,'bl-mp4',false);if(k)k.hidden=true}
  S.mesgulAyar('mp4',true);b.setAttribute('aria-disabled','true');b.setAttribute('aria-busy','true');if(k){dby(b,'bl-mp4',true);dby(dg,'bl-mp4',true)}yuzde(0);if(k)k.hidden=false;
  not(T('Video hazırlanıyor…','Preparing the video…'));
  blogProje().then(function(p){
    if(ac.signal&&ac.signal.aborted)throw {name:'AbortError'};
    return SmcMotor.exportVideo(p,{signal:ac.signal,onProgress:yuzde});
  }).then(function(r){
    var ad=slug(st.baslik)+'.'+(r&&r.ext||fmt.ext);bit();
    var u=URL.createObjectURL(r.blob),a=el('a');a.href=u;a.download=ad;d.body.appendChild(a);a.click();d.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(u)},60000);
    var m=(r.ext==='webm'?T('WebM indirildi: ','WebM downloaded: '):T('MP4 indirildi: ','MP4 downloaded: '))+ad;not('');S.toast(m);
  },function(sorun){
    bit();
    if(sorun&&sorun.name==='AbortError'){not(T('Video iptal edildi.','Video cancelled.'));return}
    var ms=sorun&&sorun.message;
    not(ms==='video_unsupported'?T('Bu tarayıcı video kaydını desteklemiyor; Chrome, Edge ya da güncel Safari dene.','This browser can’t record video; try Chrome, Edge or a recent Safari.'):T('Video oluşturulamadı; yeniden dene.','The video couldn’t be created; try again.'),'hata');
  });
}

function kopyaKur(id,metin,okM){var b=$(id);if(!b)return;b.addEventListener('click',function(){
  govdeBitir();if(!st.md)return;
  S.kopyala(metin(),function(){not('');S.toast(okM());S.olay('copy_ok')},function(){not(T('Kopyalanamadı; metni seçip elle kopyala.','Couldn’t copy; select the text and copy it by hand.'),'hata');S.olay('copy_fb')});
})}
/* byux8: Diğer menüsünün öğesi seçilince odak menü düğmesine döner (kit paneli kapatır; odak gizlenen öğede kalmaz) */
function digerOdak(){var t=$('#bl-diger-ac');if(t&&t.focus)t.focus()}
function indirKur(id,metin,tip,uz,okM,hataM){var b=$(id);if(!b)return;b.addEventListener('click',function(){
  govdeBitir();if(!st.md)return;digerOdak();
  try{var u=URL.createObjectURL(new Blob([metin()],{type:tip})),a=el('a');a.href=u;a.download=slug(st.baslik)+uz;d.body.appendChild(a);a.click();d.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(u)},4000);not('');S.toast(okM)}
  catch(e){not(hataM,'hata')}
})}
/* ---- byux12b (B7, YOL koşullu 12b): özet şeridi. Kabuk brifYaz0 çipleri cfg.brifCip(q, yuk)'tan alır. Sıra: uzunluk, görsel, ton, varsa anahtar
   sözcük. Adlar formdaki seçeneklerin adıyla aynı (Uzunluk'ta kelime aralığı: "800–1050 kelime", Görsel'de "Görselli/Görselsiz", Ton'da "Samimi ton");
   ekran okuyucu "Uzunluk: Orta, 800–1050 kelime" duyar. Yüklenirken isteğin değerleri (görsel: o an istenen; 12a'dan beri yazılırken değişebilir),
   sonuçta ekrandaki taslağınkiler (görsel: yerleşmiş ya da aranan görsel varsa Görselli). Bilinmeyen değer çip olmaz (O12). ---- */
var GI_RE=/^(stok|yok)$/,KW_CIP=24,degP=false,TON0='samimi';
/* tas2-blog: "Sektör ve ton" satırının özeti tonu yalnız kullanıcı değiştirince yazar. Yakalama evresi: kabuk özeti aynı olayda yeniden yazar */
d.addEventListener('change',function(e){var g=e.target,o=g&&g.name==='tone'&&$('#form [data-ozet^="sector"]');if(o)o.setAttribute('data-ozet',secili('tone')===TON0?'sector':'sector,tone')},true);
function secili(ad){var i=d.querySelector('#form input[name="'+ad+'"]:checked');return i?i.value:''}
function radyo(ad,v){var l=d.querySelectorAll('#form input[name="'+ad+'"]');for(var j=0;j<l.length;j++)if(l[j].value===String(v))return l[j];return null}
/* seçeneğin adı (görsel seçimi .st-gorsel-ad, öbürleri etiketin ilk metni) ve alt yazısı (small) */
function secenekAd(ad,v){var i=radyo(ad,v),lb=i&&i.id?d.querySelector('label[for="'+i.id+'"]'):null;if(!lb)return null;
  var a=$('.st-gorsel-ad',lb),sm=$('small',lb),f=lb.firstChild,t=a?a.textContent:f&&f.nodeType===3?f.textContent:'';
  t=String(t||'').trim();return t?{ad:t,alt:sm?String(sm.textContent||'').trim():''}:null}
/* byux12b inceleme #4: uzun anahtar sözcük çipte sözcük sınırında kısalır (sözcük ortasından kesilmez); sınır çok gerideyse (yarıdan önce) olduğu yerde */
function kwKisa(kw){var kk=Array.from(kw);if(kk.length<=KW_CIP)return kw;
  var c=kk.slice(0,KW_CIP-1).join(''),b=c.lastIndexOf(' ');if(b>=KW_CIP>>1)c=c.slice(0,b);
  return c.replace(/[\s,.;:–-]+$/,'')+'…'}
function gorselHal(){return st.md?(g.ist||gSay()>0?'stok':'yok'):''}
function brifCip(q,yuk){
  var l=[],e,kw;
  if(q&&typeof q.length==='string'&&(e=secenekAd('length',q.length)))
    l.push([T('Uzunluk','Length'),e.alt?[T(e.alt+' kelime',e.alt+' words'),T(e.ad+', '+e.alt+' kelime',e.ad+', '+e.alt+' words')]:e.ad]);
  if((e=secenekAd('gorsel',yuk?(istGorsel?'stok':'yok'):gorselHal())))l.push([T('Görsel','Images'),e.ad]);
  /* tas2-blog: kendiliğinden seçili ton ("Samimi") kullanıcının seçimi gibi yazılmaz; yalnız başka bir ton seçildiyse çip olur */
  if(q&&typeof q.tone==='string'&&q.tone!==TON0&&(e=secenekAd('tone',q.tone)))l.push([T('Ton','Tone'),[T(e.ad+' ton',e.ad+' tone'),e.ad]]);
  kw=yuk?(q&&typeof q.keyword==='string'?kwSade(q.keyword):''):st.kwVar?st.kw:'';
  if(kw)l.push([T('Anahtar sözcük','Keyword'),['“'+kwKisa(kw)+'”',kw]]);
  if(!yuk)degistiPlanla();
  return l;
}
/* byux12a inceleme #6: "Ayarları değiştirdin" (kabuk #brif-degisti) konu, uzunluk ve sektörü kabukta izler; ton, anahtar sözcük ve görsel seçimini
   burada. Kabuk brifYaz0 çipleri (cfg.brifCip) uyarıdan ÖNCE ister, uyarıyı sonra yazar: kontrol aynı görevin sonunda (mikro görev) çalışır, yalnız
   gizli uyarıyı açar (kabuğun kararını geri almaz). Kabuk gibi: yüklenirken yok; görsel seçimi plan bilgisi beklenirken, görsel eklenirken (aria-busy)
   ya da taslağın seçimi şimdi kilitliyken (deneme bitti) karşılaştırılmaz */
function blogDegisti(q){
  if(!st.md||!q)return false;
  var t=secili('tone');if(typeof q.tone==='string'&&t&&t!==q.tone)return true;
  var a=$('#anahtar');if(st.kwVar&&a&&kwSade(a.value)!==st.kw)return true;
  var gf=secili('gorsel'),fs=$('#gorsel-secim'),r;
  /* byux12b inceleme #2: Görselli istenip görsel gelmediyse (stok boş, kilit) ekrandaki taslak zaten görselsiz: formu çiple aynı yapmak (Görselsiz)
     ücretli yeniden üretim istemez */
  if(gf==='yok'&&gorselHal()==='yok')return false;
  if(!st.gi||!gf||gf===st.gi||!fs||fs.getAttribute('data-durum')==='bekle'||fs.getAttribute('aria-busy')==='true')return false;
  r=radyo('gorsel',st.gi);return !!r&&!r.disabled&&r.getAttribute('aria-disabled')!=='true';
}
function degistiPlanla(){if(degP)return;degP=true;
  var f=function(){degP=false;var D=S.D,dg=$('#brif-degisti');if(!dg||!dg.hidden||!D||D.view==='yuk')return;if(blogDegisti(D.son&&D.son.q))dg.hidden=false};
  if(typeof queueMicrotask==='function')queueMicrotask(f);else Promise.resolve().then(f)}
/* byux12b: geri getirilen taslağın uzunluk, sektör ve tonu formda da seçilir (kabuk Geçmiş'ten açılışta formAyar ile yapar, yenilemede yapmaz;
   anahtar sözcük byux16'dan beri sonVer'de forma yazılır): özet ile form aynı şeyi söyler, "Ayarları değiştirdin" yanlış çıkmaz, Yeniden üret aynı
   ayarlarla üretir. Formda eşi olmayan ya da kilitli seçenek atlanır (kabuk formMeta ile aynı kural). Görsel seçimi kullanıcının tercihidir, eşlenmez */
function formEsle(q){if(!q)return;var deg=false;
  ['length','sector','tone'].forEach(function(a){if(q[a]==null)return;var r=radyo(a,q[a]);if(r&&!r.checked&&!r.disabled&&r.getAttribute('aria-disabled')!=='true'){r.checked=true;deg=true}});
  var f=$('#form');if(deg&&f)try{f.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}}
function brifTazele(){if(typeof S.brif==='function')try{S.brif()}catch(e){}}
/* ---- byux12b (A4-4): adım şeridi "Oku ve düzenle · SEO · Yayınla" (#bl-adim, sonucun başında, kâğıdın üstünde). Bağlantılar aynı sayfadaki
   bölümlere gider (href çapası; adres ve geçmiş değişmez): bölüm başı yapışkan özetin altına kaydırılır (html scroll-padding), odak bölüme geçer
   (ekran okuyucu bölümün adını duyar; geçici tabindex, odak gidince kalkar). Yayınla kartı yoksa ya da gizliyse o adım gizli. Kâğıt ve SEO kartı
   hep sonuçla birlikte. Azaltılmış harekette anında kaydırır ---- */
/* byux13: "Oku ve düzenle" kâğıt kartına gider (sekmeler + panel); odak seçili sekmeye (Önizleme ya da Markdown) */
function adimHedef(ad){if(ad==='okur')return $('#bl-kagit')||$('#bl-okur');if(ad==='seo')return $('#bl-seo');
  if(ad==='yayin'){var k=$('#bl-yayin');return k&&!k.hidden?k:null}return null}
function adimYaz(){var a=$('#bl-adim a[data-adim="yayin"]'),li=a&&a.parentNode;if(li)li.hidden=!adimHedef('yayin')}
function adimGit(ad){
  var h=adimHedef(ad);if(!h)return false;
  var o=ad==='yayin'&&$('#bl-yy-h')||ad==='okur'&&secSekme()||h;
  try{h.scrollIntoView({block:'start',behavior:S.azHareket&&S.azHareket()?'auto':'smooth'})}catch(e){h.scrollIntoView()}
  if(o.tagName!=='BUTTON'&&!o.hasAttribute('tabindex')){o.setAttribute('tabindex','-1');o.addEventListener('blur',function(){o.removeAttribute('tabindex')},{once:true})}
  try{o.focus({preventScroll:true})}catch(e){o.focus()}
  return true}
function adimKur(){var n=$('#bl-adim');if(!n)return;adimYaz();
  n.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[data-adim]'):null;
    if(!a||e.defaultPrevented||e.button>0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(adimGit(a.getAttribute('data-adim')))e.preventDefault()})}
function kur(){
  /* eski kabuk önbellekte kalırsa sayfa yine kurulsun (görsel seçeneği çalışmaz) */
  if(typeof S.gorselSecim==='function')secim=S.gorselSecim($('#gorsel-secim'),{anahtar:'smc-gorsel-blog',birim:T('kapak ve bölüm görselleri','cover and section images'),degis:function(t){
    /* byux12a inceleme #2: yazı yazılırken (kilitli formda açık kalan tek seçim) Görselsiz'den yine Görselli'ye dönmek geri alınır: taslak
       gelince arama başlar (goster g.ist). Taslak geldikten sonra seçim yalnız sonraki üretimi etkiler (eskisi gibi) */
    if(t==='stok'){if(S.D&&S.D.mesgul&&S.D.view==='yuk'&&!istGorsel){istGorsel=true;bekleyenGorselsiz(true);brifTazele()}return}
    if(t!=='yok')return;
    /* üretim sürerken Görselsiz seçildi: bu taslakta görsel aranmaz; arama sürüyorsa iptal (eklenmiş görsellere dokunulmaz) */
    istGorsel=false;bekleyenGorselsiz();brifTazele();
    var n=$('#bl-gorsel-not');
    /* hak harcama isteği yoldaysa bırakılır (iptal edilirse hak gider, görsel gelmez) */
    /* byux12b: arama durunca taslak görselsiz kalır: taslağın görsel seçimi de Görselsiz (uyarı "yeniden üret" demez; seçim yine Görselli olursa der) */
    if(n&&n.getAttribute('aria-busy')==='true'&&!g.harciyor){g.is++;if(g.ac)try{g.ac.abort()}catch(e){}g.ac=null;g.ist=false;if(!gSay())st.gi='yok';S.mesgulAyar('gorsel',false);kaydet();gNot('');S.durum(T('Görsel araması durduruldu.','Image search stopped.'))}
  }});
  var mk=$('#bl-makale');if(mk)mk.addEventListener('click',gorselTik);
  alanKur();mdKur();
  /* byux16: anahtar sözcük sayacı. İnceleme 2: alan Uzunluk ve görsel seçiminin üstünde; düz Enter formu göndermez (seçimler görülmeden
     hak harcanmasın), odak Uzunluk seçimine geçer. ⌘/Ctrl+Enter kabuğun gönderimidir, aynen kalır */
  var ka=$('#anahtar');if(ka){ka.addEventListener('input',kwSayac);kwSayac();
    /* byux12b: kabuk özeti yalnız konu yazılırken ve form change'de yeniler; anahtar sözcük yazılırken de "Ayarları değiştirdin" güncel kalır */
    ka.addEventListener('input',brifTazele);
    ka.addEventListener('keydown',function(e){if(e.key!=='Enter'||e.metaKey||e.ctrlKey||e.isComposing||e.keyCode===229)return;e.preventDefault();
      var u=d.querySelector('input[name="length"]:checked')||d.querySelector('input[name="length"]');if(u)u.focus()})}
  kopyaKur('#bl-kopya-md',mdTam,function(){return T('Markdown kopyalandı.','Markdown copied.')});
  kopyaKur('#bl-kopya-html',htmlTam,function(){return T('HTML kopyalandı.','HTML copied.')});
  indirKur('#bl-indir',mdTam,'text/markdown;charset=utf-8','.md',T('.md dosyası inmeye başladı.','The .md file has started downloading.'),T('İndirilemedi; Markdown’ı kopyala.','Couldn’t download; copy the Markdown instead.'));
  /* byux8 (A4-6): .html indir — içerik "HTML kopyala" ile bayt bayt aynı (htmlTam) */
  indirKur('#bl-indir-html',htmlTam,'text/html;charset=utf-8','.html',T('.html dosyası inmeye başladı.','The .html file has started downloading.'),T('İndirilemedi; HTML’i kopyala.','Couldn’t download; copy the HTML instead.'));
  /* byux8 (E2-3): meta açıklamayı kopyala (st.meta tek kaynak); boşsa nedeni söyler ve alana götürür */
  var km=$('#bl-kopya-meta');if(km)km.addEventListener('click',function(){
    if(!st.md)return;
    /* byux8 inceleme 4: boşsa çubuğa not yazılmaz (yazınca bayat kalırdı, 390'da ekran dışında); odak meta alanına gider,
       alanın kendi durum metni (aria-describedby) "Boş; … yaz" der */
    if(!st.meta){not('');alanOdak('#bl-meta-girdi');return}
    digerOdak();
    S.kopyala(st.meta,function(){not('');S.toast(T('Meta açıklama kopyalandı.','Meta description copied.'));S.olay('copy_ok')},function(){not(T('Kopyalanamadı; metni seçip elle kopyala.','Couldn’t copy; select the text and copy it by hand.'),'hata');S.olay('copy_fb')});
  });
  var vb=$('#bl-video');if(vb){vidEtiket(vb);vb.addEventListener('click',function(){digerOdak();mp4Yap(vb)})}
  d.addEventListener('studyo:hak',kotaOrnek);kotaOrnek();
  adimKur();
  setTimeout(bekleyenYokla,0);
}
/* byux6 (A2-2): plan bilgisi alınamadıysa (kabuk D.hakHata; kota uyarısı birincilin üstünde, tek eylemi "Tekrar dene") örnekler gizlenir:
   örneğe dokunmak konuyu doldurur ama üretim kapalı. Kâğıdın alt metni "Plan bilgisi gelince yazabilirsin" olur. Kabuk studyo:hak'ı hata,
   başarı ve kapalı (not_ready) yollarının hepsinde D.hakHata'yı yazdıktan sonra yayar; hak gelince örnekler ve metin geri döner.
   Gizlenen örnekte odak varsa konuya geçer (odak gövdeye düşmez) */
function kotaOrnek(){
  var h=!!(S.D&&S.D.hakHata),ae=d.activeElement,odak=false;
  [].forEach.call(d.querySelectorAll('#form .bl-ornek-cip'),function(e){if(h&&ae&&e.contains(ae))odak=true;e.hidden=h});
  var a=$('#d-bos .bl-bos-alt'),k=$('#d-bos .bl-bos-kota');if(a&&k){a.hidden=h;k.hidden=!h}
  if(odak){var kn=$('#konu');if(kn)kn.focus()}
}

/* Yayınla / Paylaş kartı köprüsü (studyo-blog-yayin.js): yalnız okuma, ağ çağrısı yok; yenile kartın kendisi atar */
function kopruYenile(){if(S.blogKopru&&S.blogKopru.yenile)try{S.blogKopru.yenile()}catch(e){}adimYaz()}
S.blogKopru={
  hazir:function(){return !!st.md},
  baslik:function(){return st.baslik},
  meta:function(){return st.meta},
  /* byux7: üretimin önerdiği başlık; gönderim kaydının anahtarı (düzenleme kaydı kaybettirmez) */
  kimlik:function(){return ilk.baslik},
  /* byux15: üretimin önerdiği meta (Geçmiş'te desc; yoksa ''): gönderim kaydının içerik özeti meta düzenlenmediyse eskisiyle aynı kalır */
  kimlikMeta:function(){return ilk.meta},
  /* byux7 inceleme 1: boş başlıkla gönderimde odak başlık alanına */
  baslikAlani:function(){return $('#bl-baslik-girdi')},
  md:function(){return st.md?mdTam():''},
  govde:function(){return st.md?mdGovde():''},
  kapak:function(){var f=yerF(-1),u=f?buyuk(f):'';return f&&PX_IMG.test(u)?{url:u,credit:String(f.photographer||'').trim().slice(0,200)}:null},
  taslakId:function(){return st.id},
  /* byux3: kâğıttaki doğrulanmalı işareti sayısı (yayın onayı ve taslak notu için) */
  isaret:function(){return st.md?st.is|0:0},
  /* byux11: kart yazar (seçili sitenin host'u ya da null); önizleme adresi yalnız görsel, ağ yok */
  alanAdi:null,
  alanAdiYenile:snipUrl,
  yenile:null
};
S.kaydet({
  kind:'blog',yol:'/gen/blog',ms:130000,sure:100,hedefMax:300,aktarim:[],
  /* byux1 (A4-2): sonuç varken form düğmesi "Yeniden üret · 1 hak" (kabuk uretEtiket) */
  uretSonuc:['Yeniden üret','Regenerate'],
  /* byux12a (A3-2, YOL B7): yazı yazılırken form kilitli (kabuk formYuk); Görselli istendiyse görsel seçimi açık kalır: Görselsiz'e dönmek bu
     taslağın görsel aramasını durdurur (kur() degis). Görselsiz istendiyse dönülecek yol yok, seçim de kilitli */
  yukAcik:function(){return istGorsel?['#gorsel-secim']:[]},
  /* byux12b: özet şeridinin çipleri (kabuk brifYaz0; [ad, görünen | [görünen, ekran okuyucu]]) */
  brifCip:brifCip,
  /* byux12a inceleme #1: kilidin nedeni çekmecede görünür (kabuk #yuk-not); Görselli istendiyse açık kalan seçimin ne yaptığı da yazılır */
  yukNot:function(){return T('Yazın hazırlanıyor; konu ve ayarları bitince ya da Vazgeç’ten sonra değiştirebilirsin.','Your post is being written; you can change the topic and settings when it’s done or after you cancel.')
    +(istGorsel?' '+T('Görsel seçimi açık: Görselsiz’e geçersen bu yazıya görsel aranmaz.','The image choice stays open: switch to No images and we won’t search images for this post.'):'')},
  /* Faz 13: Rakip Radarı "Benzerini oluştur" — B4 (27.12) sonrası sayfaya özgü kanca yok; konu, not ve kaynak kabuktan gelir. #hedef boş kalır:
     okuru yönlendirme alanıdır, "Özgün ol" yönergesi istemde etkisizdi (girdi talimat değil) ve kullanıcıya yabancıydı */
  sureMetin:['blog yaklaşık 2 dakika sürer','a blog post takes about 2 minutes'],
  hazirMetin:['Blog taslağı hazır.','Blog draft ready.'],
  yuk:[[0,'Konunu okuyoruz…','Reading your topic…'],[6,'Okurun soruları çıkarılıyor…','Working out the reader’s questions…'],[18,'Ara başlıklar planlanıyor…','Planning the sections…'],[35,'Bölümler yazılıyor; blog yaklaşık 2 dakika sürer…','Writing the sections; a blog post takes about 2 minutes…'],[80,'Başlık ve meta açıklaması yazılıyor…','Writing the title and meta description…'],[105,'Son okuma yapılıyor…','Doing a final read…'],[125,'Biraz uzun sürdü; hâlâ yazıyoruz…','Taking a bit longer; still writing…']],
  /* görsel tercihi worker'a gitmez; üretim başında okunur (deneme harcanınca fieldset Görselsiz'e döner) */
  govde:function(q){istGorsel=!!(secim&&secim.tercih&&secim.tercih()==='stok');
    /* byux16: anahtar sözcük boşsa gövdede alan yok (istek ve istem eskisiyle aynı) */
    var a=$('#anahtar'),kw=a?kwSade(a.value):'';if(kw)q.keyword=kw;
    S.depo(BEK,JSON.stringify({ts:Date.now(),topic:String(q&&q.topic||'').slice(0,300),ist:istGorsel,kw:kw}));delete q.gorsel},
  uretBitti:function(){S.depo(BEK,null)},
  /* geri getirilen sonuçta görsel kurgusu sonVer'den gelir; yeni üretimde Görselli seçildiyse arama burada başlar */
  goster:function(r,q,o){
    st.id=r&&Array.isArray(r.draft_ids)&&r.draft_ids[0]!=null?r.draft_ids[0]:null;
    ciz(r,q);
    /* byux12b: yeni üretimde anahtar sözcük ve görsel seçimi istekten bilinir; geri getirilen taslakta sonVer kayıttan yazar */
    st.kwVar=!(o&&o.geri);st.gi=o&&o.geri?'':istGorsel?'stok':'yok';
    if(o&&o.geri)return;
    devamGorsel=false;g.ist=istGorsel;
    /* kota geç gelip kilit/yok çıktıysa (Görselli 'bekle'de seçilmişti) eski davranış: sessizce görselsiz */
    if(g.ist){var no=g.is;hakBekle(function(){if(no!==g.is)return;var x=S.stokDurum();if(x!=='acik'&&x!=='deneme'){g.ist=false;kaydet();return}gorselBasla(no)})}
    /* byux7: yeni taslağın medya kaydı bir kez (başlık + meta Geçmiş'e gider; görselsizde de). Yerel son kayıt kabukta bu çağrının hemen ardından
       (sonKaydet) yazılır: burada sonGuncelle çağrılmaz, yoksa önceki taslağın kaydı yeni medyayla bir an yazılırdı */
    if(st.id!=null)S.medyaKaydet(st.id,sonAl({sunucu:true}));
  },
  sonAl:sonAl,sonVer:sonVer,temizle:temizle,taslakCevir:taslakCevir,
  basla:kur
});
})();
