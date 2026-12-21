// QR codes, drawn by qrcode-generator (MIT licence, © Kazuhiko Arase, github.com/kazuhikoarase/qrcode-generator)
import qrcode from './vendor/qrcode.mjs';
const cache=new Map();
export function qrMatrix(text){
  if(cache.has(text))return cache.get(text);
  qrcode.stringToBytes=s=>[...new TextEncoder().encode(s)];
  const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),m=Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>q.isDark(r,c)));
  cache.set(text,m);return m}
