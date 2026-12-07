/*
 * Corner Panel Kiti — bilesenler.mjs
 * ES modül sarmalayıcısı. Asıl kod klasik betik (bilesenler.js) çünkü Chrome file:// altında modül yüklemez.
 *   import { toast, onayla, tr } from '/kit/js/bilesenler.mjs';
 */
import './bilesenler.js';

const ck = globalThis.ck;
export const { surum, baslat, el, ikon, toast, onayla, modal, cekmece, alanHata, formDogrula, hataMetni, tabloSirala, trSayi, tr } = ck;
export default ck;
