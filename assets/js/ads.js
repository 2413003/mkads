// MK Ads: what every page shares. The ad itself, the places it hangs in, the map of MK, saving and sending.
import {PLACES,SQUARES,MAP} from './data.js';
import {qrMatrix} from './qr.js';
export {PLACES,SQUARES,MAP};

/* ---------- small helpers ---------- */
export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const BASE=new URL('../../',import.meta.url).href;
export const COLOURS=[['Magenta','#E6007E'],['Red','#E3000F'],['Orange','#FF6A00'],['Yellow','#FFCC00'],['Green','#00854A'],['Blue','#0062E6'],['Purple','#5B2BD9'],['Black','#111111']];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=h=>{const [r,g,b]=rgb(h).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
export const onColour=h=>1.05/(lum(h)+.05)>=2.9?'#ffffff':'#000000';           // white lettering unless the colour is too pale for it
const mix=(a,b,t)=>'rgb('+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t))+')';
export const domain=u=>{u=(u||'').trim();if(!u)return '';try{return new URL(/^[a-z]+:\/\//i.test(u)?u:'https://'+u).hostname.replace(/^www\./,'')}catch(e){return ''}};
export const link=u=>{u=(u||'').trim();if(!domain(u)||!domain(u).includes('.'))return '';return /^https?:\/\//i.test(u)?u:'https://'+u};
export const place=id=>PLACES.find(p=>p.id===id);

/* ---------- lettering that always fills its space ---------- */
const M=document.createElement('canvas').getContext('2d'), W=new Map();
const FONT=(w,s)=>`${w} ${s}px Sora, system-ui, sans-serif`;
const LATIN=/^[\u0000-\u024f\u2000-\u206f\u20a0-\u20bf\u2100-\u214f]*$/;      // letters are only tightened in scripts that allow it
const tr=(t,k)=>LATIN.test(t)?k:0;
function tw(t,w,k){const id=w+'|'+t;let v=W.get(id);if(v===undefined){M.font=FONT(w,100);v=M.measureText(t).width;W.set(id,v)}return v/100+tr(t,k)*([...t].length-1)}
function split(words,n,w,k){                                                 // n lines, the widest as short as possible
  const L=words.length,memo=new Map();
  const go=(i,m)=>{const id=i*99+m;if(memo.has(id))return memo.get(id);let r;
    if(m===1){const t=words.slice(i).join(' ');r=[tw(t,w,k),[t]]}
    else{r=[1e9,null];for(let j=i+1;j<=L-m+1;j++){const t=words.slice(i,j).join(' '),a=tw(t,w,k),b=go(j,m-1),x=Math.max(a,b[0]);if(x<r[0])r=[x,[t,...b[1]]]}}
    memo.set(id,r);return r};
  return go(0,n)}
const CAP=.745,DESC=.215;
export function fit(text,w,h,o={}){
  const {wt=800,k=-.045,lh=.98,max=1e9,lines=4,few=.05}=o,words=text.trim().split(/\s+/).filter(Boolean).slice(0,24);let best=null;
  if(!words.length)return null;
  for(let n=1;n<=Math.min(lines,words.length);n++){
    const [wide,L]=split(words,n,wt,k),tail=/[gjpqy,;()Q]/.test(L[n-1])?DESC:0;
    const s=Math.min(w/wide,h/((n-1)*lh+CAP+tail),max),score=s*(1-few*(n-1));
    if(!best||score>best.score)best={s,L,wt,k,lh,score,w:wide*s,h:((n-1)*lh+CAP+tail)*s,tail:tail*s}}
  return best}
function put(c,f,x,y,col,box=0){                                             // y is the top of the capitals
  const rtl=box&&/^[^A-Za-z]*[\u0590-\u08ff]/.test(f.L[0]);if(rtl)x+=box;
  c.fillStyle=col;c.textBaseline='alphabetic';c.textAlign=rtl?'right':'left';c.font=FONT(f.wt,f.s);
  f.L.forEach((t,i)=>{const by=y+CAP*f.s+i*f.lh*f.s,k=tr(t,f.k)*f.s;
    if(!k){c.fillText(t,x,by);return}
    if('letterSpacing' in c){c.letterSpacing=k+'px';c.fillText(t,x,by);c.letterSpacing='0px';return}
    const ch=[...t];let run='';ch.forEach((g,j)=>{c.fillText(g,x+(M.font=FONT(f.wt,f.s),M.measureText(run+g).width-M.measureText(g).width)+j*k,by);run+=g})})}
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);c.fill()};

/* ---------- the ad ---------- */
export const words=ad=>{const n=(ad.name||'').trim(),m=(ad.msg||'').trim();return !n&&!m?{a:'Your ad here.',b:''}:ad.style==='offer'&&m?{a:m,b:n}:{a:n||m,b:n?m:''}};
export function drawAd(cv,w,h,ad,img){
  w=Math.max(8,Math.round(w));h=Math.max(8,Math.round(h));if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
  const c=cv.getContext('2d'),col=ad.col,ink=onColour(col),wide=w/h>=1.25,t=words(ad);
  c.setTransform(1,0,0,1,0,0);c.fillStyle=col;c.fillRect(0,0,w,h);
  let x=0,y=0,aw=w,ah=h;
  if(img){                                                                    // a logo sits on white, a photo fills its part
    const logo=ad.kind==='logo',asp=img.width/img.height,pw=wide?Math.min(logo?h*Math.max(.8,Math.min(2.2,.68*asp+.32)):h*1.25,w*.4):w,ph=wide?h:logo?Math.min(w*Math.max(.3,Math.min(.8,.68/asp+.22)),h*.4):h*(w/h<.6?.42:.46),px=wide&&!logo?w-pw:0;
    c.save();c.beginPath();c.rect(px,0,pw,ph);c.clip();
    if(logo){c.fillStyle='#fff';c.fillRect(px,0,pw,ph);const p=Math.min(pw,ph)*.16,k=Math.min((pw-2*p)/img.width,(ph-2*p)/img.height);c.drawImage(img,px+(pw-img.width*k)/2,(ph-img.height*k)/2,img.width*k,img.height*k)}
    else{const k=Math.max(pw/img.width,ph/img.height);c.drawImage(img,px+(pw-img.width*k)/2,(ph-img.height*k)/2,img.width*k,img.height*k)}
    c.restore();
    if(wide){if(logo)x=pw;aw=w-pw}else{y=ph;ah=h-ph}}
  const row=aw/ah>=1.25,tall=aw/ah<.6,m=row?ah*.125:aw*(tall?.1:.085);         // the lettering is laid out for the space that's left
  if(ad.style==='letter'&&!img){                                              // the initial, huge and cropped, in a shade of the colour
    const g=[...(ad.name||'').trim()][0]||'A',S=wide?h*1.72:tall?h*.62:h*1.12;c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
    c.font=FONT(800,S);c.textBaseline='alphabetic';c.fillStyle=ink==='#ffffff'?mix(col,lum(col)<.03?'#ffffff':'#000000',.2):mix(col,'#000000',.1);
    const gw=M.font=FONT(800,S)&&M.measureText(g).width;c.fillText(g,wide?w-c.measureText(g).width*.94:w-c.measureText(g).width*.86,wide?h*1.12:tall?h*.62:h*.93);c.restore()}
  const u=link(ad.url);let q=0,qh=0;
  if(u){                                                                      // a QR code with the clear edge scanners need, and the address under it
    q=row?Math.min(ah-2*m,aw*.3):tall?(aw-2*m)*.62:(aw-2*m)*.36;const D=qrMatrix(u),n=D.length,pad=q*4/(n+8),lab=fit(domain(u),q-2*pad,q*.12,{wt:600,k:-.02,lines:1}),qs=q-2*pad,ph=qs+2*pad+(lab?lab.h+pad*.3:0),k=row&&ph>ah-2*m?(ah-2*m)/ph:1;
    q*=k;const P=pad*k,Q=qs*k,H=ph*k,bx=tall?x+m:x+aw-m-q,by=row?y+(ah-H)/2:y+ah-m-H,cell=Q/n;
    c.fillStyle='#fff';rr(c,bx,by,q,H,q*.06);c.fillStyle='#000';
    for(let r=0;r<n;r++)for(let e=0;e<n;e++)if(D[r][e]){const X=Math.round(bx+P+e*cell),Y=Math.round(by+P+r*cell);c.fillRect(X,Y,Math.round(bx+P+(e+1)*cell)-X,Math.round(by+P+(r+1)*cell)-Y)}
    if(lab){lab.s*=k;lab.w*=k;put(c,lab,bx+(q-lab.w)/2,by+P+Q+P*.7,'#000')}
    qh=H;if(row)aw-=q+m*.8;else if(tall)ah-=H+m*.6;else q+=m*.7}
  const X=x+m,A=aw-2*m,T=ah-2*m,small=ad.style==='letter';
  if(row){
    const a=fit(t.a,A,t.b?T*(small?.5:.62):T*(small?.6:1),{lines:3}),b=t.b&&fit(t.b,A,T-a.h-T*.12,{wt:600,k:-.03,lh:1.12,max:a.s*.46,lines:2,few:.02});
    const g=b?Math.max(T*.1,a.s*(a.tail?.2:.33)):0,H=a.h+(b?g+b.h:0),top=small?y+ah-m-H:y+(ah-H)/2;put(c,a,X,top,ink,A);if(b)put(c,b,X,top+a.h+g,ink,A)}
  else{
    const B=t.b?T*(tall?.2:.27):0,side=u&&!tall,bw=side?A-q:A,free=T-(B?B+m*.6:0),O={lines:5,few:.03,max:small?aw*.2:1e9};
    let room=Math.min(free,side?T-qh-m*.5:T),a=fit(t.a,A,small?room*.5:room,O),aw2=A,turn=null;
    if(side&&!small){const v=fit(t.a,bw,free,O);if(v.s>a.s*1.1){a=v;aw2=bw}}                                   // beside the code when that lets the words be bigger
    if(aw/ah<.8&&!small){const v=fit(t.a,room,A,{lines:2,few:.03});if(v.s>a.s*1.45)turn=v}                     // long words read down the ad instead
    const b=t.b&&fit(t.b,bw,Math.max(B,side&&aw2===A?qh:0),{wt:600,k:-.03,lh:1.12,max:Math.min(aw*(tall?.125:.092),(turn||a).s*.7),lines:5,few:.01}),by=b?y+ah-m-b.h+b.tail*.6:y+ah-m;
    if(turn){c.save();c.translate(X+A,y+m);c.rotate(Math.PI/2);put(c,turn,0,(A-turn.h)/2,ink);c.restore()}
    else put(c,a,X,small&&!side?by-(b?a.s*(a.tail?.2:.36):0)-a.h:y+m,ink,aw2);
    if(b)put(c,b,X,by,ink,bw)}
}

/* ---------- pictures people add ---------- */
const pics=new Map();
export async function picture(ad){                                            // decoded once, then kept
  if(!ad.img)return null;if(!pics.has(ad.img)){const i=new Image();i.src=ad.img;try{await i.decode()}catch(e){return null}pics.set(ad.img,i)}return pics.get(ad.img)}
export async function readPicture(file){                                      // shrinks the file, and guesses logo or photo
  const url=URL.createObjectURL(file),i=new Image();i.src=url;try{await i.decode()}catch(e){URL.revokeObjectURL(url);return null}
  const iw=i.naturalWidth||800,ih=i.naturalHeight||800,k=Math.min(1,1100/Math.max(iw,ih)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(iw*k));c.height=Math.max(1,Math.round(ih*k));
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(url);
  const d=x.getImageData(0,0,c.width,c.height).data,at=(X,Y)=>d.slice((Y*c.width+X)*4,(Y*c.width+X)*4+4);let clear=false,same=0,n=0;const o=at(0,0);
  for(let j=0;j<60;j++){const f=j/60;for(const p of [at(f*c.width|0,0),at(f*c.width|0,c.height-1),at(0,f*c.height|0),at(c.width-1,f*c.height|0)]){n++;if(p[3]<250)clear=true;if(Math.abs(p[0]-o[0])+Math.abs(p[1]-o[1])+Math.abs(p[2]-o[2])<36)same++}}
  const logo=clear||same/n>.93;return {img:c.toDataURL(clear?'image/png':'image/jpeg',.86),kind:logo?'logo':'photo'}}

/* ---------- a place with the ad hanging in it ---------- */
export const fontReady=(document.fonts?Promise.all([document.fonts.load('800 40px Sora'),document.fonts.load('600 40px Sora')]):Promise.resolve()).then(()=>W.clear()).catch(()=>{});
export function room(id,{tag='div',attrs='',sizes='50vw',label=true,eager=false}={}){
  const p=place(id),src=s=>`${BASE}assets/img/${id}-${s}.webp`;
  return `<${tag} class="room" data-room="${id}" ${attrs}><img src="${src(800)}" srcset="${src(400)} 400w, ${src(800)} 800w, ${src(1584)} 1584w" sizes="${sizes}" width="792" height="704" alt="" ${eager?'':'loading="lazy"'} decoding="async"><canvas style="left:${p.r[0]*100}%;top:${p.r[1]*100}%;width:${p.r[2]*100}%;height:${p.r[3]*100}%" aria-hidden="true"></canvas>${label?`<span>${p.n}</span>`:''}</${tag}>`}
export async function hang(el,ad){                                            // draws the ad into every room inside el
  await fontReady;const img=await picture(ad),dpr=Math.min(3,window.devicePixelRatio||1);
  for(const r of el.matches?.('.room')?[el]:$$('.room',el)){const cv=$('canvas',r),b=r.clientWidth;if(!b)continue;const p=place(r.dataset.room);drawAd(cv,b*p.r[2]*dpr,b/1.125*p.r[3]*dpr,ad,img);r.classList.add('hung')}}
export function rehang(el,get){let w=0;new ResizeObserver(()=>{if(el.clientWidth!==w){w=el.clientWidth;hang(el,get())}}).observe(el)}

/* ---------- Milton Keynes ---------- */
export const STEPS=[1,2,3,5,8,13,21,34,55,89,SQUARES.length];
export function near(at,n){const o=SQUARES.find(s=>s.n===at)||SQUARES[0];return SQUARES.map((s,i)=>[i,Math.hypot(s.c[0]-o.c[0],s.c[1]-o.c[1])]).sort((a,b)=>a[1]-b[1]).slice(0,n).map(a=>a[0])}
export const area=(at,n)=>n>=SQUARES.length?'All of Milton Keynes':n<=1?at:`${at} and ${n-1} square${n===2?'':'s'} around it`;
export function mountMap(el,{pick}={}){
  const src=s=>`${BASE}assets/img/map-${s}.webp`;
  el.innerHTML=`<img src="${src(1000)}" srcset="${src(1000)} 1000w, ${src(2000)} 2000w" sizes="(min-width:1000px) 70vw, 100vw" width="${MAP.w}" height="${MAP.h}" alt="A white model of Milton Keynes, split into its grid squares" decoding="async"><svg viewBox="0 0 ${MAP.w} ${MAP.h}" aria-hidden="true">${SQUARES.map((s,i)=>`<path d="${s.d}" data-i="${i}"/>`).join('')}</svg><b class="pin" hidden></b><a class="osm" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>`;
  const P=$$('path',el),pin=$('.pin',el);
  if(pick)el.addEventListener('click',e=>{if(e.target.closest('a'))return;const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*MAP.w,y=(e.clientY-b.top)/b.height*MAP.h;let m=1e9,k=0;SQUARES.forEach((s,i)=>{const d=Math.hypot(s.v[0]-x,s.v[1]-y);if(d<m){m=d;k=i}});if(m<130)pick(SQUARES[k].n)});
  return (at,n,col)=>{const ids=near(at,n),rank=new Map(ids.map((id,i)=>[id,i]));el.style.setProperty('--ad',col);
    P.forEach((p,i)=>{const on=rank.has(i);if(on!==p.classList.contains('on')){p.style.transitionDelay=(on?Math.min(rank.get(i)*5,420):0)+'ms';p.classList.toggle('on',on)}});
    const s=SQUARES.find(q=>q.n===at);pin.hidden=n>=SQUARES.length;pin.textContent=at;pin.style.left=s.v[0]/MAP.w*100+'%';pin.style.top=s.v[1]/MAP.h*100+'%';pin.classList.toggle('flip',s.v[0]/MAP.w>.66)}}

/* ---------- saving, in this browser only ---------- */
const KEY='mkads';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
export const fresh=o=>({id:Math.random().toString(36).slice(2,9),name:'',msg:'',url:'',col:COLOURS[0][1],style:'big',img:null,kind:'logo',places:PLACES.map(p=>p.id),at:'Central Milton Keynes',n:SQUARES.length,start:'',weeks:4,budget:'',sent:0,...o});
export const ads=()=>Array.isArray(read().ads)?read().ads:[];
export function saveAd(ad){const L=ads().filter(a=>a.id!==ad.id);L.unshift({...ad,t:Date.now()});store(L)}
export function dropAd(id){store(ads().filter(a=>a.id!==id))}
function store(L){try{localStorage.setItem(KEY,JSON.stringify({ads:L}))}catch(e){try{localStorage.setItem(KEY,JSON.stringify({ads:L.map((a,i)=>i?{...a,img:null}:a)}))}catch(x){}}}

/* ---------- a link that opens an ad exactly as it was made (pictures stay behind) ---------- */
const S={name:'n',msg:'m',url:'u',col:'c',style:'s',kind:'k',at:'a',n:'q',start:'d',weeks:'w',budget:'b'};
export function pack(ad){const o={};for(const k in S)if(ad[k]!==''&&ad[k]!=null)o[S[k]]=ad[k];if(!ad.img)delete o.k;if(ad.places.length<PLACES.length)o.p=ad.places;return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export function unpack(h){try{const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))),a=fresh();
  for(const k in S)if(o[S[k]]!==undefined)a[k]=typeof a[k]==='number'?+o[S[k]]||a[k]:String(o[S[k]]).slice(0,300);
  if(!/^#[0-9a-f]{6}$/i.test(a.col))a.col=COLOURS[0][1];if(!SQUARES.some(s=>s.n===a.at))a.at='Central Milton Keynes';a.n=Math.min(SQUARES.length,Math.max(1,a.n));
  if(Array.isArray(o.p))a.places=o.p.filter(place);if(!a.places.length)a.places=PLACES.map(p=>p.id);a.had=o.k||'';return a}catch(e){return null}}

/* ---------- sending ---------- */
const X='6456505557545457240611070f0d0a030c05094a05074a110f';       // the MK contact address, scrambled so spam bots can't read it
export const address=()=>{const b=X.match(/../g).map(h=>parseInt(h,16));return b.slice(1).map(v=>String.fromCharCode(v^b[0])).join('')};
export const mailto=(subject,body)=>'mailto:'+address()+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
// Requests go straight from the page to the MK contact address through FormSubmit (formsubmit.co), which emails each one on. It is free and has no
// account. The first one from this address makes FormSubmit send an "Activate Form" link, and it holds requests until that is clicked.
export async function deliver(subject,message,email){
  const r=await fetch('https://formsubmit.co/ajax/'+address(),{method:'POST',referrerPolicy:'origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({email,message,_subject:subject,_template:'box',_captcha:'false'}),signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error(r.status);const j=await r.json();if(String(j.success)!=='true'&&!/activation/i.test(j.message||''))throw Error(j.message)}
export const isEmail=v=>/^\S+@\S+\.\S+$/.test(v);
export function fallback(el,body){                                            // if it can't be sent
  el.hidden=false;el.innerHTML=`That didn’t send. Try again, or <button type="button" class="link">copy your message</button> and email it to <a href="mailto:${esc(address())}">${esc(address())}</a>`;
  $('button',el).onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(body);b.textContent='Copied'}catch(x){const t=document.createElement('textarea');t.value=body;document.body.append(t);t.select();document.execCommand('copy');t.remove();b.textContent='Copied'}}}
$$('[data-contact]').forEach(a=>a.href='mailto:'+address());
