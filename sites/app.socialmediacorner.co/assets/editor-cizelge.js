/* editor-cizelge.js?v=f7 — SMC Editör (E1a+E1b; E1r: 4:5 oranı, AI Video aktarımı; E6a; E6b: görsel iz geometrisi; f6 E3-ek: çift sayı çıktı boyutu; f7: yayın öncesi ?v yenilemesi, içerik f6 ile aynı): zaman çizelgesi + metin katmanı saf işlevleri (window.smcEditorCizelge).
   DOM yok, ağ yok, durum yok: her işlev yeni dizi/nesne döndürür; değişiklik yoksa AYNI başvuruyu döndürür (çağıran "kirli" bayrağını
   başvuru eşitliğiyle anlar). Saf işlevler Node testleri için module.exports ile de dışa açılır.
   Sözleşme form-worker/src/editor.js projeDogrula (sunucu): belge { surum:1, oran:"9:16"|"4:5"|"1:1"|"16:9", klipler:[…] } en çok 64 KB
   (JSON.stringify'ın UTF-8 baytı), en çok 200 klip, iç içe derinlik < 32; klip { kaynak:"varlik:<id>", bas>=0, bit>bas } (saniye).
   Bilinmeyen alanlar sunucuda korunur: istemci klipte tur ("video"|"gorsel") ve sure (videonun kaynak süresi, kırpma üst sınırı) tutar.
   Video klipte bas/bit kaynak içindeki aralıktır; görsel klipte bas her zaman 0, bit ekranda kalma süresidir.
   Zaman aralıkları yarı açık [başlangıç, bitiş): sınırdaki an sonraki klibe düşer; son anın kendisi son klibin sonudur.
   E1b metin katmanı: üst düzey bilinmeyen alan metinler:[{metin, konum:"ust"|"orta"|"alt", bas, sure}] (çizelge saniyesi, yarı açık
   [bas, bas+sure)). Sunucu bilinmeyen alanı korur ama projeVarlikIdleri JSON'daki HER "varlik:<n>" dizesini sahiplik denetimine sokar;
   bu yüzden metnin kendisi tam olarak "varlik:<n>" olamaz (metinTemiz reddeder). dogrula sunucu aynası kalır; metinler ayrı denetlenir. */
(function(kok){
'use strict';
var S={SURUM:1,MAX_BAYT:65536,KLIP_MAX:200,AD_MAX:80,DERINLIK:32,ORAN:['9:16','4:5','1:1','16:9'],KLIP_TUR:['video','gorsel'],
  MIN_SURE:0.1,GORSEL_SURE:3,GORSEL_MAX:60,UYARI_ORAN:0.9,
  METIN_MAX:20,METIN_UZ:120,KONUM:['ust','orta','alt'],METIN_SURE:3};
var VARLIK_REF=/^varlik:([1-9]\d{0,15})$/;

function sayi(v){return typeof v==='number'&&isFinite(v)}
function nesne(v){return v!==null&&typeof v==='object'&&!Array.isArray(v)}
function yuvarla(t){return sayi(t)?Math.round(t*1000)/1000:0}
function sinirla(v,alt,ust){return v<alt?alt:(v>ust?ust:v)}
function kopya(k,ek){var o={},a;for(a in k)if(Object.prototype.hasOwnProperty.call(k,a))o[a]=k[a];for(a in ek)o[a]=ek[a];return o}

// "varlik:<id>" <-> id (sunucu varlikRefId ile aynı: 1..16 hane, baştaki 0 yok, güvenli tamsayı; geçersizde ""/0)
function varlikRef(id){var n=typeof id==='string'&&/^\d+$/.test(id)?Number(id):id;return typeof n==='number'&&Number.isSafeInteger(n)&&n>0&&n<1e16?'varlik:'+n:''}
function varlikId(kaynak){var m=typeof kaynak==='string'?VARLIK_REF.exec(kaynak):null,n=m?Number(m[1]):0;return Number.isSafeInteger(n)?n:0}

// Proje adı (sunucu adOf): kırpılmış, boş değil, en çok 80 karakter (kod noktası); geçersizse null
function adDogrula(ad){var s=typeof ad==='string'?ad.trim():'';return s&&Array.from(s).length<=S.AD_MAX?s:null}

function yeniProje(oran){return {surum:S.SURUM,oran:S.ORAN.indexOf(oran)>=0?oran:S.ORAN[0],klipler:[]}}

// Kütüphane varlığından klip: {id, tur, sure?} -> {kaynak, tur, bas, bit[, sure]} ya da null
function klipYap(v){
  if(!nesne(v))return null;
  var kaynak=varlikRef(v.id);if(!kaynak||S.KLIP_TUR.indexOf(v.tur)<0)return null;
  if(v.tur==='gorsel')return {kaynak:kaynak,tur:'gorsel',bas:0,bit:S.GORSEL_SURE};
  var sure=yuvarla(v.sure);if(!sayi(v.sure)||sure<S.MIN_SURE)return null;
  return {kaynak:kaynak,tur:'video',bas:0,bit:sure,sure:sure};
}

function klipSure(k){return nesne(k)&&sayi(k.bas)&&sayi(k.bit)&&k.bit>k.bas?yuvarla(k.bit-k.bas):0}
function toplamSure(klipler){var t=0;if(!Array.isArray(klipler))return 0;for(var i=0;i<klipler.length;i++)t=yuvarla(t+klipSure(klipler[i]));return t}
function klipBaslangic(klipler,i){var t=0;if(!Array.isArray(klipler))return 0;for(var j=0;j<i&&j<klipler.length;j++)t=yuvarla(t+klipSure(klipler[j]));return t}

// Çizelge anı -> {index, bas (klibin çizelgedeki başlangıcı), yerel (klip içi süre), kaynakT (kaynak dosyadaki an)}; boş çizelgede null.
// t<0 ya da sayı değilse 0; t>=toplam ise son klibin sonu. Süresi 0 (bozuk) klipler atlanır.
function zamanKlip(klipler,t){
  if(!Array.isArray(klipler)||!klipler.length)return null;
  var x=sayi(t)&&t>0?yuvarla(t):0,bas=0,son=-1;
  for(var i=0;i<klipler.length;i++){
    var s=klipSure(klipler[i]);if(!s)continue;son=i;
    var bit=yuvarla(bas+s);
    if(x<bit){var yerel=yuvarla(x-bas);return {index:i,bas:bas,yerel:yerel,kaynakT:yuvarla(klipler[i].bas+yerel)}}
    bas=bit;
  }
  if(son<0)return null;
  var k=klipler[son],sn=klipSure(k);
  return {index:son,bas:yuvarla(bas-sn),yerel:sn,kaynakT:yuvarla(k.bit)};
}

// Kırpma: {bas?, bit?} (kaynak saniyesi). Video: 0 <= bas, bit <= sure (bilinmiyorsa üst sınır yok), bit-bas >= MIN_SURE.
// Görsel: bas hep 0, bit [MIN_SURE, GORSEL_MAX]. Geçersiz index/değer ya da değişiklik yoksa aynı dizi.
function kirp(klipler,i,d){
  if(!Array.isArray(klipler)||!nesne(klipler[i])||!nesne(d))return klipler;
  var k=klipler[i],basVar=sayi(d.bas),bitVar=sayi(d.bit),bas,bit;
  if(k.tur==='gorsel'){
    if(!bitVar)return klipler;
    bas=0;bit=yuvarla(sinirla(d.bit,S.MIN_SURE,S.GORSEL_MAX));
  }else{
    if(!basVar&&!bitVar)return klipler;
    var ust=sayi(k.sure)&&k.sure>0?k.sure:Infinity;
    bas=k.bas;bit=k.bit;
    if(basVar)bas=Math.max(0,Math.min(d.bas,(bitVar?ust:k.bit)-S.MIN_SURE));
    if(bitVar)bit=sinirla(d.bit,bas+S.MIN_SURE,Math.max(ust,bas+S.MIN_SURE));
    bas=yuvarla(bas);bit=yuvarla(bit);
  }
  if(bas===k.bas&&bit===k.bit)return klipler;
  var y=klipler.slice();y[i]=kopya(k,{bas:bas,bit:bit});return y;
}

// Oynatma başında bölme: t klibin içinde ve iki parça da >= MIN_SURE olmalı; sınırda, sonda, boşta ya da KLIP_MAX doluysa aynı dizi.
// Video parçaları [bas, bas+yerel) ve [bas+yerel, bit); görsel parçaları 0..yerel ve 0..(süre-yerel). Öbür alanlar kopyalanır.
function bol(klipler,t){
  if(!Array.isArray(klipler)||klipler.length>=S.KLIP_MAX||!sayi(t)||t<0)return klipler;
  if(t>=toplamSure(klipler))return klipler;
  var z=zamanKlip(klipler,t);if(!z)return klipler;
  var k=klipler[z.index],s=klipSure(k);
  if(z.yerel<S.MIN_SURE||yuvarla(s-z.yerel)<S.MIN_SURE)return klipler;
  var a,b;
  if(k.tur==='gorsel'){a=kopya(k,{bas:0,bit:z.yerel});b=kopya(k,{bas:0,bit:yuvarla(s-z.yerel)})}
  else{var orta=yuvarla(k.bas+z.yerel);a=kopya(k,{bit:orta});b=kopya(k,{bas:orta})}
  var y=klipler.slice();y.splice(z.index,1,a,b);return y;
}

function tamIndex(d,i){return typeof i==='number'&&Number.isInteger(i)&&i>=0&&i<d.length}
// Sıra değiştirme: from'daki klip to'ya (sürüklemede ve klavyede); geçersizde ya da from===to ise aynı dizi
function tasi(klipler,from,to){
  if(!Array.isArray(klipler)||!tamIndex(klipler,from)||!tamIndex(klipler,to)||from===to)return klipler;
  var y=klipler.slice(),k=y.splice(from,1)[0];y.splice(to,0,k);return y;
}
function sil(klipler,i){
  if(!Array.isArray(klipler)||!tamIndex(klipler,i))return klipler;
  var y=klipler.slice();y.splice(i,1);return y;
}
// Ekleme: i yoksa sona; KLIP_MAX doluysa ya da klip nesne değilse aynı dizi
function ekle(klipler,klip,i){
  if(!Array.isArray(klipler)||!nesne(klip)||klipler.length>=S.KLIP_MAX)return klipler;
  var n=typeof i==='number'&&Number.isInteger(i)?sinirla(i,0,klipler.length):klipler.length;
  var y=klipler.slice();y.splice(n,0,klip);return y;
}

// UTF-8 bayt sayısı (TextEncoder yoksa elle; eşlenmemiş vekil 3 bayt, TextEncoder'ın U+FFFD'si gibi)
function bayt(s){
  s=String(s);
  if(typeof TextEncoder==='function')return new TextEncoder().encode(s).length;
  var n=0;
  for(var i=0;i<s.length;i++){
    var c=s.charCodeAt(i);
    if(c<0x80)n+=1;else if(c<0x800)n+=2;
    else if(c>=0xd800&&c<=0xdbff&&i+1<s.length&&(s.charCodeAt(i+1)&0xfc00)===0xdc00){n+=4;i++}
    else n+=3;
  }
  return n;
}
function serilestir(p){return JSON.stringify(p)}
function ayristir(metin){try{var j=JSON.parse(metin);return nesne(j)?j:null}catch(e){return null}}
// Kayıttan önce boyut: uyari >= %90, asim > 64 KB (sunucu 413 boyut verir)
function boyutDurum(p){var b=bayt(serilestir(p));return {bayt:b,max:S.MAX_BAYT,uyari:b>=S.MAX_BAYT*S.UYARI_ORAN,asim:b>S.MAX_BAYT}}

// Sunucunun projeVarlikIdleri derinlik kuralı: d >= DERINLIK'teki nesne/dizi reddedilir (yığınla, özyinelemesiz)
function derinlikTamam(j){
  var yigin=[[j,0]];
  while(yigin.length){
    var e=yigin.pop(),v=e[0],d=e[1];
    if(v===null||typeof v!=='object')continue;
    if(d>=S.DERINLIK)return false;
    var xs=Array.isArray(v)?v:Object.keys(v).map(function(a){return v[a]});
    for(var i=0;i<xs.length;i++)yigin.push([xs[i],d+1]);
  }
  return true;
}
// projeDogrula'nın aynısı, aynı sırada: null (geçerli) ya da {hata, alan[, index][, max][, derinlik]}.
// Sahiplik ve varlık türü (403 varlik / 400 varlik_tur) yalnız sunucuda denetlenir.
function dogrula(j){
  function h(hata,alan,ek){var o={hata:hata,alan:alan};for(var a in ek)o[a]=ek[a];return o}
  if(!nesne(j))return h('bad_input','json');
  if(bayt(serilestir(j))>S.MAX_BAYT)return h('boyut','json',{max:S.MAX_BAYT});
  if(!derinlikTamam(j))return h('bad_input','json',{derinlik:S.DERINLIK});
  if(j.surum!==S.SURUM)return h('bad_input','json.surum');
  if(S.ORAN.indexOf(j.oran)<0)return h('bad_input','json.oran');
  if(!Array.isArray(j.klipler)||j.klipler.length>S.KLIP_MAX)return h('bad_input','json.klipler',{max:S.KLIP_MAX});
  for(var i=0;i<j.klipler.length;i++){
    var k=j.klipler[i];
    if(!nesne(k))return h('bad_input','json.klipler',{index:i});
    if(!varlikId(k.kaynak))return h('bad_input','kaynak',{index:i});
    if(!sayi(k.bas)||k.bas<0)return h('bad_input','bas',{index:i});
    if(!sayi(k.bit)||k.bit<=k.bas)return h('bad_input','bit',{index:i});
  }
  return null;
}

// Çıktı boyutu: kısa kenar (varsayılan 1080) -> {w, h}. f6 (E3-ek): her kenar en yakın ÇİFT sayıya yuvarlanır. H.264 (4:2:0)
// kodlayıcı tek sayı boyutu kabul etmez: 9:16 480p eskiden 480×853 çıkıyordu (480 × 16/9 = 853,33), VideoEncoder.isConfigSupported
// reddediyor, dışa aktarma yavaş MediaRecorder yoluna düşüyordu. 853,33 → 854 seçildi, 852 değil: en yakın çift sayı odur (sapma
// +0,67 px, en-boy hatası %0,08; 852'de −1,33 px, %0,16) ve 854×480 yaygın 480p geniş ekran boyutudur. 1080p ve 720p değişmez
// (1920, 1350, 1280, 900 zaten çift); önizleme (540) 4:5'te 675 yerine 676 olur. Tek yer burası: yolBul, sinirDenetle, boyut tahmini
// ve önizleme aynı işlevi kullanır.
function cift(x){return Math.max(2,2*Math.round(x/2))}
function oranBoyut(oran,kisa){
  var n=cift(sayi(kisa)&&kisa>0?kisa:1080),u=cift(n*16/9);
  return oran==='16:9'?{w:u,h:n}:oran==='1:1'?{w:n,h:n}:oran==='4:5'?{w:n,h:cift(n*5/4)}:{w:n,h:u};
}
// Kaynağı hedef kareye yerleştirme: kip "kapla" (kırp, boşluk yok) ya da "sigdir" (tamamı görünür, kenar boşluğu); ortalı {x,y,w,h}
function yerlesim(kw,kh,hw,hh,kip){
  if(!(kw>0&&kh>0&&hw>0&&hh>0))return {x:0,y:0,w:hw>0?hw:0,h:hh>0?hh:0};
  var o=kip==='sigdir'?Math.min(hw/kw,hh/kh):Math.max(hw/kw,hh/kh),w=kw*o,h=kh*o;
  return {x:(hw-w)/2,y:(hh-h)/2,w:w,h:h};
}
// Süre gösterimi: "m:ss.d" (negatif/bozuk 0)
function sureBicim(t){
  var ds=Math.round((sayi(t)&&t>0?t:0)*10),m=Math.floor(ds/600),s=Math.floor(ds%600/10),d=ds%10;
  return m+':'+(s<10?'0':'')+s+'.'+d;
}

// ---- E1b metin katmanı ----
// Tek metin öğesi: geçerliyse temiz kopya {metin, konum, bas, sure}, değilse null. Metin kırpılır, 1..120 kod noktası,
// tek başına "varlik:<n>" olamaz (sunucu sahiplik taraması); konum ust|orta|alt; bas>=0; sure>=MIN_SURE.
function metinTemiz(m){
  if(!nesne(m))return null;
  var s=typeof m.metin==='string'?m.metin.trim():'',n=Array.from(s).length;
  if(!n||n>S.METIN_UZ||/^varlik:\d+$/.test(s))return null;
  if(S.KONUM.indexOf(m.konum)<0||!sayi(m.bas)||m.bas<0||!sayi(m.sure)||m.sure<S.MIN_SURE)return null;
  return {metin:s,konum:m.konum,bas:yuvarla(m.bas),sure:yuvarla(m.sure)};
}
function metinYap(bas,metin,konum,sure){
  return metinTemiz({metin:metin,konum:S.KONUM.indexOf(konum)>=0?konum:'alt',bas:sayi(bas)&&bas>0?yuvarla(bas):0,sure:sayi(sure)?sure:S.METIN_SURE});
}
// metinler alanı: yok/undefined geçerli; dizi değilse, 20'den fazlaysa ya da bir öğe geçersizse {hata:'metin', index}
function metinlerDogrula(a){
  if(a===undefined)return null;
  if(!Array.isArray(a))return {hata:'metin',index:-1};
  if(a.length>S.METIN_MAX)return {hata:'metin_cok',index:S.METIN_MAX};
  for(var i=0;i<a.length;i++)if(!metinTemiz(a[i]))return {hata:'metin',index:i};
  return null;
}
function metinDizi(a){return Array.isArray(a)?a:[]}
// Ekle (sınırda ya da geçersizde aynı dizi)
function metinEkle(a,m){
  var d=metinDizi(a),t=metinTemiz(m);
  if(!t||d.length>=S.METIN_MAX)return a;
  return d.concat([t]);
}
// Güncelle: ek {metin?, konum?, bas?, sure?}; geçersiz ya da değişiklik yoksa aynı dizi
function metinGuncelle(a,i,ek){
  var d=metinDizi(a);if(!(i>=0&&i<d.length)||!nesne(ek))return a;
  var t=metinTemiz(kopya(d[i],ek));if(!t)return a;
  var o=d[i];
  if(o&&o.metin===t.metin&&o.konum===t.konum&&o.bas===t.bas&&o.sure===t.sure)return a;
  var y=d.slice();y[i]=t;return y;
}
function metinSil(a,i){var d=metinDizi(a);if(!(i>=0&&i<d.length))return a;var y=d.slice();y.splice(i,1);return y}
// t anında görünen metinler (yarı açık [bas, bas+sure)), dizideki sırayla
function aktifMetinler(a,t){
  var d=metinDizi(a),x=sayi(t)?yuvarla(t):0,o=[];
  for(var i=0;i<d.length;i++){var m=d[i];if(!m||!sayi(m.bas)||!sayi(m.sure))continue;if(x>=m.bas&&x<yuvarla(m.bas+m.sure))o.push(m)}
  return o;
}

// E6a çoklu ekleme: yeni klipler sırası korunarak i'ye (yoksa sona) eklenir; KLIP_MAX'a sığan kadarı eklenir, nesne olmayanlar atlanır.
// -> {klipler, eklenen, atlanan}; hiçbiri eklenmezse klipler AYNI başvurudur (tek geri alma adımı çağıranda).
function ekleCok(klipler,yeni,i){
  var d=Array.isArray(klipler)?klipler:[],g=Array.isArray(yeni)?yeni:[],ok=[];
  for(var j=0;j<g.length;j++)if(nesne(g[j]))ok.push(g[j]);
  var yer=Math.max(0,S.KLIP_MAX-d.length),al=ok.slice(0,yer),atlanan=g.length-al.length;
  if(!Array.isArray(klipler)||!al.length)return {klipler:klipler,eklenen:0,atlanan:g.length};
  var n=typeof i==='number'&&Number.isInteger(i)?sinirla(i,0,d.length):d.length;
  var y=d.slice(0,n).concat(al,d.slice(n));
  return {klipler:y,eklenen:al.length,atlanan:atlanan};
}
// Doğal ad sırası (IMG_2 < IMG_10): sayı öbekleri sayı olarak, gerisi büyük/küçük harf duyarsız karşılaştırılır (tr küçültme + ı→i:
// tr yereli I→ı yapar, yoksa IMG_1 ile img_2 ayrışırdı). Saf; yeni dizi.
function dogalKarsilastir(a,b){
  var x=String(a==null?'':a).toLocaleLowerCase('tr').replace(/ı/g,'i'),y=String(b==null?'':b).toLocaleLowerCase('tr').replace(/ı/g,'i');
  var rx=/(\d+)|(\D+)/g,ry=/(\d+)|(\D+)/g,ma,mb;
  for(;;){
    ma=rx.exec(x);mb=ry.exec(y);
    if(!ma||!mb)return ma?1:(mb?-1:0);
    if(ma[1]&&mb[1]){var na=Number(ma[1]),nb=Number(mb[1]);if(na!==nb)return na<nb?-1:1;if(ma[1].length!==mb[1].length)return ma[1].length<mb[1].length?-1:1}
    else if(ma[0]!==mb[0])return ma[0]<mb[0]?-1:1;
  }
}
// dogalSirala(dizi, adAl?) -> yeni dizi; adAl verilmezse öğenin name alanı ya da kendisi; eşitlikte giriş sırası korunur
function dogalSirala(dizi,adAl){
  var f=typeof adAl==='function'?adAl:function(o){return o&&typeof o==='object'?o.name:o};
  return (Array.isArray(dizi)?dizi:Array.prototype.slice.call(dizi||[])).map(function(o,k){return {o:o,k:k}})
    .sort(function(a,b){return dogalKarsilastir(f(a.o),f(b.o))||a.k-b.k}).map(function(e){return e.o});
}

// ---- E6b görsel zaman çizelgesi geometrisi (saf; DOM yok). olcek = piksel/saniye. ----
// İz sınırları: tümünü sığdırma en az IZ_MIN px/sn, en çok IZ_MAX px/sn (10 dk projede 200 px/sn'de 0,1 sn = 20 px).
var IZ={MIN:0.5,MAX:200,EN_KUCUK:24,YAPIS_PX:8};
function pxSn(px,olcek){return sayi(px)&&sayi(olcek)&&olcek>0?px/olcek:0}
function snPx(sn,olcek){return sayi(sn)&&sayi(olcek)&&olcek>0?sn*olcek:0}
// Klip blokları: [{x, w, bas, sure}] — x piksel (gösterilen genişliklerin toplamı), w = max(sure*olcek, enKucukPx) (dokunma için en dar
// blok), bas çizelge saniyesi. Bu yüzden px<->sn dönüşümü parça parça doğrusaldır (izKonum / izZaman).
function izDuzen(klipler,olcek,enKucukPx){
  var d=Array.isArray(klipler)?klipler:[],o=sayi(olcek)&&olcek>0?olcek:1,m=sayi(enKucukPx)&&enKucukPx>=0?enKucukPx:IZ.EN_KUCUK;
  var x=0,t=0,r=[];
  for(var i=0;i<d.length;i++){
    var s=nesne(d[i])?klipSure(d[i]):0,w=Math.max(s*o,m);
    r.push({x:x,w:w,bas:yuvarla(t),sure:s});x+=w;t+=s;
  }
  return r;
}
function izGenislik(duzen){var n=Array.isArray(duzen)?duzen.length:0;return n?duzen[n-1].x+duzen[n-1].w:0}
// Çizelge saniyesi -> piksel (blok içinde doğrusal; boş zaman çizelgesinde 0; sondan sonrası son kenar)
function izKonum(duzen,t){
  if(!Array.isArray(duzen)||!duzen.length||!sayi(t)||t<=0)return 0;
  for(var i=0;i<duzen.length;i++){
    var b=duzen[i];
    if(t<b.bas+b.sure||i===duzen.length-1){
      if(b.sure<=0)return b.x;
      return b.x+Math.min(1,Math.max(0,(t-b.bas)/b.sure))*b.w;
    }
  }
  return 0;
}
// Piksel -> çizelge saniyesi (izKonum'un tersi; 3 ondalık)
function izZaman(duzen,px){
  if(!Array.isArray(duzen)||!duzen.length||!sayi(px)||px<=0)return 0;
  for(var i=0;i<duzen.length;i++){
    var b=duzen[i];
    if(px<b.x+b.w||i===duzen.length-1){
      var o=b.w>0?Math.min(1,Math.max(0,(px-b.x)/b.w)):0;
      return yuvarla(b.bas+o*b.sure);
    }
  }
  return 0;
}
// Mıknatıs: t'ye en yakın hedef esikSn içindeyse o hedef, değilse t (eşitlikte önce gelen). Hedef yoksa / eşik geçersizse t.
function yapis(t,hedefler,esikSn){
  if(!sayi(t)||!Array.isArray(hedefler)||!sayi(esikSn)||esikSn<=0)return t;
  var en=null,fark=Infinity;
  for(var i=0;i<hedefler.length;i++){var h=hedefler[i];if(!sayi(h))continue;var f=Math.abs(h-t);if(f<=esikSn&&f<fark){fark=f;en=h}}
  return en===null?t:en;
}
// Kırpma tutamağı: kenar 'bas' | 'bit', yeniT kaynak saniyesi (görselde ekranda kalma süresi) -> {bas, bit} sınırlanmış, 3 ondalık.
// Video: bas [0, bit-MIN], bit [bas+MIN, kaynakSure ya da klip.sure; ikisi de yoksa üst sınır yok]. Görsel: bas hep 0, bit [MIN, GORSEL_MAX].
// Geçersiz girişte klibin kendi aralığı. kirp() ile aynı kural; tutamak sürüklemesinde önizleme için tek kaynak.
function kirpTutamak(klip,kenar,yeniT,kaynakSure){
  if(!nesne(klip))return {bas:0,bit:0};
  var bas=sayi(klip.bas)?klip.bas:0,bit=sayi(klip.bit)?klip.bit:bas;
  if(!sayi(yeniT)||(kenar!=='bas'&&kenar!=='bit'))return {bas:bas,bit:bit};
  if(klip.tur==='gorsel'){
    if(kenar==='bas')return {bas:0,bit:yuvarla(sinirla(bit,S.MIN_SURE,S.GORSEL_MAX))};
    return {bas:0,bit:yuvarla(sinirla(yeniT,S.MIN_SURE,S.GORSEL_MAX))};
  }
  var ust=sayi(kaynakSure)&&kaynakSure>0?kaynakSure:(sayi(klip.sure)&&klip.sure>0?klip.sure:Infinity);
  if(kenar==='bas')bas=Math.max(0,Math.min(yeniT,bit-S.MIN_SURE));
  else bit=sinirla(yeniT,bas+S.MIN_SURE,Math.max(ust,bas+S.MIN_SURE));
  return {bas:yuvarla(bas),bit:yuvarla(bit)};
}
// Tümünü sığdır: genişliğe göre px/sn, [IZ.MIN, IZ.MAX] içinde; süre ya da genişlik yoksa IZ.MAX'ı aşmayan makul varsayılan (40)
function olcekSigdir(toplam,genislik){
  if(!sayi(toplam)||toplam<=0||!sayi(genislik)||genislik<=0)return 40;
  return sinirla(genislik/toplam,IZ.MIN,IZ.MAX);
}
function olcekSinirla(o){return sayi(o)?sinirla(o,IZ.MIN,IZ.MAX):IZ.MIN}
// Çoklu silme: indeksler sırasız, tekrarlı olabilir; geçersizler atlanır. Hiçbiri geçerli değilse AYNI dizi (tek geri alma adımı çağıranda).
function cokluSil(klipler,indeksler){
  if(!Array.isArray(klipler)||!Array.isArray(indeksler))return klipler;
  var at={},n=0;
  for(var i=0;i<indeksler.length;i++){var k=indeksler[i];if(tamIndex(klipler,k)&&!at[k]){at[k]=1;n++}}
  if(!n)return klipler;
  return klipler.filter(function(_,j){return !at[j]});
}

var C={SABIT:S,yuvarla:yuvarla,varlikRef:varlikRef,varlikId:varlikId,adDogrula:adDogrula,yeniProje:yeniProje,klipYap:klipYap,
  klipSure:klipSure,toplamSure:toplamSure,klipBaslangic:klipBaslangic,zamanKlip:zamanKlip,kirp:kirp,bol:bol,tasi:tasi,sil:sil,ekle:ekle,
  bayt:bayt,serilestir:serilestir,ayristir:ayristir,boyutDurum:boyutDurum,dogrula:dogrula,oranBoyut:oranBoyut,yerlesim:yerlesim,sureBicim:sureBicim,
  metinTemiz:metinTemiz,metinYap:metinYap,metinlerDogrula:metinlerDogrula,metinEkle:metinEkle,metinGuncelle:metinGuncelle,metinSil:metinSil,
  aktifMetinler:aktifMetinler,ekleCok:ekleCok,dogalKarsilastir:dogalKarsilastir,dogalSirala:dogalSirala,
  IZ:IZ,pxSn:pxSn,snPx:snPx,izDuzen:izDuzen,izGenislik:izGenislik,izKonum:izKonum,izZaman:izZaman,yapis:yapis,kirpTutamak:kirpTutamak,
  olcekSigdir:olcekSigdir,olcekSinirla:olcekSinirla,cokluSil:cokluSil};
if(kok)kok.smcEditorCizelge=C;
if(typeof module==='object'&&module.exports){module.exports=C}
})(typeof window!=='undefined'?window:null);
