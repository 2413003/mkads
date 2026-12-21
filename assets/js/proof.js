// Opens the link in a booking email: the ad exactly as it was made, with a print file for each kind of place
import {$,$$,esc,PLACES,unpack,drawAd,fontReady,area,place,saveAd,fresh,readPicture,picture} from './ads.js';
const el=$('#proof'),ad=unpack(location.hash.slice(1));
addEventListener('hashchange',()=>location.reload());
if(!ad){el.innerHTML='<h1>This link is missing its ad.</h1><p class="hint" style="font-size:17px;margin-bottom:24px">Open the full link from the email, or make a new ad.</p><a class="btn" href="../create/?new">Create ad</a>';$('#edit').hidden=true}
else{
  document.title=(ad.name||'Ad')+': MK Ads';document.documentElement.style.setProperty('--ad',ad.col);
  const when=ad.start?new Date(ad.start+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'As soon as possible',P=PLACES.filter(p=>ad.places.includes(p.id));
  el.innerHTML=`<h1>${esc(ad.name||'Untitled')}</h1><dl class="sum">${[['Places',P.length===PLACES.length?'Any kind of place':P.map(p=>p.n).join(', ')],['Where',area(ad.at,ad.n)],['Start',when],['For',ad.weeks+' weeks'],['Budget',ad.budget?'£'+(+ad.budget).toLocaleString('en-GB'):'Not sure yet']].map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
  ${ad.had?`<div class="acts" style="margin-top:24px;align-items:center"><button class="btn quiet small" id="add">Add their ${ad.had==='photo'?'photo':'logo'}</button><span class="hint">It comes with the email, not the link.</span><input type="file" id="file" accept="image/*" hidden></div>`:''}
  <ul class="proofs">${P.map(p=>`<li data-p="${p.id}"><canvas role="img" aria-label="${esc(ad.name)} on a ${p.f.toLowerCase()}"></canvas><div class="cap"><b>${p.n} ${p.f.toLowerCase()}</b><button class="btn quiet small">Download</button></div></li>`).join('')}</ul>`;
  const draw=async()=>{await fontReady;const img=await picture(ad);for(const li of $$('li',el)){const p=place(li.dataset.p),cv=$('canvas',li),L=1400;drawAd(cv,p.k>=1?L:L*p.k,p.k>=1?L/p.k:L,ad,img)}};draw();
  el.onclick=async e=>{
    if(e.target.id==='add'){$('#file').click();return}
    const li=e.target.closest('li');if(!li||!e.target.matches('.btn'))return;const p=place(li.dataset.p),ios=/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1,L=Math.floor(Math.min(6000,Math.sqrt((ios?16e6:36e6)*Math.max(p.k,1/p.k)))),cv=document.createElement('canvas');   // iPhones can't draw anything largerawait fontReady;drawAd(cv,p.k>=1?L:L*p.k,p.k>=1?L/p.k:L,ad,await picture(ad));
    cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=((ad.name||'ad')+' '+p.f).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e4)},'image/png')};
  if($('#file'))$('#file').onchange=async e=>{const r=e.target.files[0]&&await readPicture(e.target.files[0]);if(r){ad.img=r.img;ad.kind=ad.had;draw()}};
  $('#edit').onclick=e=>{e.preventDefault();const {had,...a}=ad,n={...a,id:fresh().id};saveAd(n);location.href='../create/?id='+n.id}}
