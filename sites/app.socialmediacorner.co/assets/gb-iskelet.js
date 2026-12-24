/* gbux1 inceleme (24.12): Genel bakış iskeletinin satır sayısı. Eşzamanlı ve .gb-izgara'dan hemen önce yüklenir: ızgara ayrıştırılıp
   boyanmadan önce kökte data-gb-t (taslak 2–5) ve data-gb-b (bağlantı 2–4) yazar, smc-hesap.css fazla iskelet satırlarını gizler.
   Değer, smc-hesap.js'in son çizimde yazdığı localStorage smc-gb-n'den gelir ("taslak,bağlantı"; yalnız iki sayı). Değer yoksa
   öznitelik yazılmaz: taslak 2, bağlantı 3 satır (canlıda YouTube bağlanabilir). Defer ile çalışsaydı ilk boyamadan sonra gelir, kayma olurdu.
   gbux2: üçüncü alan "1" ise (son açılışta Sıradaki adım şeridi vardı) data-gb-adim="1" yazılır; smc-hesap.css boş #gb-adim için şerit boyunda
   yer ayırır. Betik #gb-adim'den önce durur: ayrılan yer ilk boyamada hazırdır.
   gbux2 inceleme: "2" konu satırlı şerit (Bugün silinecek) için daha uzun yer; ipucu varken başlıktaki .gb-yeni (betikten önce ayrıştırılmış)
   ilk boyamada .btn-cizgi olur ve data-birincil'i bırakır — şerit gelince amberden çizgiye dönüş görünmez; ipucu bayatsa smc-hesap.js geri verir.
   gbux4: dördüncü alan "0" ise (son açılışta deneme bitmişti, Oluştur ızgarası gizliydi) data-gb-olustur="0". AI Video / Editör kutuları:
   hak-cip.js'in sessionStorage bayrakları (smc-aivideo '1', smc-editor '1'/'k'; hak-cip.js'teki kuralla aynı) kökte data-gb-av / data-gb-ed
   olur (açık; kilitliyse Pro rozeti), yoksa beşinci alan ("a" AI Video, "e" Editör kapalı görülmüştü) "0" yazar. İkisi de yoksa durum
   bilinmez: smc-hesap.css kutunun yerini görünmez ayırır. smc-hesap.js durumu kurunca kökteki ipuçlarını kaldırır.
   gbux4 inceleme: dördüncü alan rakamsa (sürmekte olan denemenin bitiş anı, ms) ve o an geçtiyse de data-gb-olustur="0" — deneme cihazdan
   uzaktayken bittiyse dönüşte ızgara kartları itmez. Dördüncü ve beşinci alan yalnız altıncı alan (ipucunun sahibi) bu cihazın sahip etiketiyle
   (localStorage smc-yerel-sahip, yalnız [\w-]) aynıysa kullanılır: paylaşılan cihazda önceki hesabın ipucu sonrakine geçmez.
   gbux5: Başlarken listesi ilk boyamada yerinde olsun diye kökte data-gb-basla="1" (smc-hesap.css: kart görünür, giriş cümlesinin boş-hesap
   biçimi, boş kartlar gizli) ve başlıktaki .gb-yeni .btn-cizgi olur. Koşul: aynı sahip, deneme bitmemiş, smc-gb-basla bayrağı ("Gizle" ya da
   4/4) yok ve yedinci alan "1" (son açılışta liste vardı) ya da yedinci alan boşken deneme sürüyor (yeni hesap: kurulumdan gelen /auth/me
   dördüncü alanı yazmıştır). Yedinci alan "0" ise ya da hiç ipucu yoksa yazılmaz; karar smc-hesap.js'te (gbBasla).
   gbux5 inceleme: yedinci alan boşken yalnız Genel bakış bu cihazda hiç açılmamışsa (birinci ve ikinci alan boş) — sahipBak her sayfada
   4. ve 6. alanı yazar; dağıtımdan sonra süren denemedeki eski kullanıcının ilk açılışında liste gelmez.
   gbux5: son açılışta taslak yoksa (birinci alan 0) data-gb-t="0": taslak kartı tek satır boyunda (kompakt boş durum, altında boşluk yok).
   gbux8: sekizinci alan Bekleyenler kartının son satır sayısı (1–3). Yalnız aynı sahipte kökte data-gb-k: smc-hesap.css kartı o kadar iskelet
   satırıyla ilk boyamada açar (dolu kart geç gelince alttaki kartlar itilmez). Alan boşsa kart ilk boyamada yoktur (hepsi sıfır: kayma yok). */
(function(){
  var v=[],ayni=false;
  try{
    v=String(window.localStorage.getItem('smc-gb-n')||'').split(',');var r=document.documentElement,a=parseInt(v[0],10),b=parseInt(v[1],10);
    if(!isNaN(a))r.setAttribute('data-gb-t',a===0?'0':String(Math.max(2,Math.min(5,a))));
    if(!isNaN(b))r.setAttribute('data-gb-b',String(Math.max(2,Math.min(4,b))));
    if(v[2]==='1'||v[2]==='2'){r.setAttribute('data-gb-adim',v[2]);var y=document.querySelector('.gb-yeni');
      if(y){y.classList.remove('btn-ana');y.classList.add('btn-cizgi');y.removeAttribute('data-birincil')}}
    var sh=String(window.localStorage.getItem('smc-yerel-sahip')||'').replace(/[^\w-]/g,'').slice(0,64);ayni=!!v[5]&&v[5]===sh;
    if(ayni&&/^[123]$/.test(v[7]||''))r.setAttribute('data-gb-k',v[7]);
    var bitti=v[3]==='0'||(/^\d{10,15}$/.test(v[3]||'')&&Date.now()>=+v[3]),suruyor=/^\d{10,15}$/.test(v[3]||'')&&!bitti;
    if(ayni&&bitti)r.setAttribute('data-gb-olustur','0');
    if(ayni&&!bitti&&!window.localStorage.getItem('smc-gb-basla')&&(v[6]==='1'||(!v[6]&&suruyor&&!v[0]&&!v[1]))){r.setAttribute('data-gb-basla','1');var y2=document.querySelector('.gb-yeni');
      if(y2){y2.classList.remove('btn-ana');y2.classList.add('btn-cizgi');y2.removeAttribute('data-birincil')}}
  }catch(e){}
  try{
    var s=window.sessionStorage,k=document.documentElement,ed=s.getItem('smc-editor'),yok=ayni?String(v[4]||''):'';
    if(s.getItem('smc-aivideo')==='1')k.setAttribute('data-gb-av','1');else if(yok.indexOf('a')>=0)k.setAttribute('data-gb-av','0');
    if(ed==='1'||ed==='k')k.setAttribute('data-gb-ed',ed);else if(yok.indexOf('e')>=0)k.setAttribute('data-gb-ed','0');
  }catch(e){}
})();
