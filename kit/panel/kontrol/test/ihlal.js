/* lint yanlış-negatif test paketi — her satır BİLEREK ihlaldir. Satır sonundaki [kural] beklenen bulgudur.
   Bu dosya tarayıcıya yüklenmez; yalnız kontrol/lint-test.mjs tarafından taranır. */
globalThis.confirm('sil?');                                   // [yerel-diyalog]
window['alert']('x');                                         // [yerel-diyalog]
self.prompt('ad');                                            // [yerel-diyalog]
confirm('a'); // lint-izin: test gerekçesi                     [yerel-diyalog] §0 kuralı izinle susmaz
el.style.setProperty('color', 'red');                         // [stil-yazimi]
Object.assign(el.style, { color: 'red' });                    // [stil-yazimi]
el.style['color'] = 'red';                                    // [stil-yazimi]
el.style.color = 'red';                                       // [stil-yazimi]
el.setAttribute('style', 'color:red');                        // [stil-yazimi]
el.innerHTML = veri;                                          // [html-enjeksiyon]
el.insertAdjacentHTML('beforeend', veri);                     // [html-enjeksiyon]
navigator.sendBeacon('https://izci.example.com/p', veri);     // [dis-istek]
new EventSource('https://akis.example.com/olay');             // [dis-istek]
new WebSocket('wss://soket.example.com/');                    // [dis-istek]
fetch('https://api.example.com/v1');                          // [dis-istek]
eval('1+1');                                                  // [eval]
setTimeout('calis()', 10);                                    // [eval]
try { calis(); } catch (err) {
  const m = err.message;                                      // [ham-hata] iki satıra bölünmüş akış
  kutu.textContent = m;
}
fetch('/api').catch((e) => { kutu.textContent = String(e); }); // [ham-hata]
const B = ad.toUpperCase();                                   // [tr-locale] "istanbul" → "ISTANBUL" (İ değil)
const k = ad.toLocaleLowerCase();                             // [tr-locale] yerel ayarsız
liste.sort();                                                 // [tr-locale] karşılaştırıcısız
liste.sort((a, b) => a.ad.localeCompare(b.ad));               // [tr-locale] localeCompare yerel ayarsız
const nf = new Intl.NumberFormat();                           // [tr-locale]
const t = toplam.toLocaleString();                            // [tr-locale]
const r = await fetch('/api/kayit'); kutu.textContent = await r.text(); // [ham-govde]
ck.toast({ metin: data.error, tur: 'hata' });                 // [ham-govde]
