import {$,$$,esc,PLACES,COLOURS,STEPS,SQUARES,room,hang,rehang,drawAd,picture,readPicture,mountMap,area,fresh,ads,saveAd,dropAd,place,link,fontReady,pack,deliver,isEmail,fallback,BASE} from './ads.js';
const Q=new URLSearchParams(location.search),HASH=['','#places','#dates','#send'],small=matchMedia('(max-width:999px)');
const nearest=n=>STEPS.reduce((a,b,i)=>Math.abs(b-n)<Math.abs(STEPS[a]-n)?i:a,0);

/* which ad: a saved one, a new one started on another page, or the draft from last time */
let ad,view=place(Q.get('place'))?Q.get('place'):'cafe',step=0;
{const L=ads(),col=/^#[0-9a-f]{6}$/i.test(Q.get('col')||'')?Q.get('col'):null;
 ad=Q.has('id')?L.find(a=>a.id===Q.get('id')):Q.has('name')||Q.has('new')||!L.some(a=>!a.sent)?fresh({name:(Q.get('name')||'').slice(0,60),...(col&&{col})}):{...L.find(a=>!a.sent),...(col&&col!==COLOURS[0][1]&&{col})};
 if(ad&&!ad.sent&&ad.name&&Q.has('name')){const d=L.find(a=>!a.sent&&a.name.trim().toLowerCase()===ad.name.trim().toLowerCase());if(d)ad={...d,...(col&&{col})}}   // same business again: carry on with its draft
 ad=fresh(ad||{});if(SQUARES.some(s=>s.n===Q.get('at'))){ad.at=Q.get('at');ad.n=Math.max(1,Math.min(SQUARES.length,+Q.get('n')||SQUARES.length))}
 if(location.search)history.replaceState(null,'',location.pathname+location.hash)}
let t=0;const save=()=>{clearTimeout(t);t=setTimeout(()=>{if(ad.name||ad.msg||ad.img){ad.sent=ad.sent||0;saveAd(ad)}mine()},300)};
const mine=()=>{$('#mine').hidden=!ads().length};

/* ---------- preview ---------- */
const V=$('#view'),strip=$('#strip'),block=$('#block'),mapEl=$('#map');
strip.innerHTML=PLACES.map(p=>`<button type="button" data-v="${p.id}" aria-label="${p.n} ${p.f.toLowerCase()}">${room(p.id,{sizes:'110px',eager:true})}</button>`).join('');
block.innerHTML=PLACES.map(p=>room(p.id,{sizes:'(min-width:1000px) 30vw, 24vh'})).join('');
$('#kinds').innerHTML=PLACES.map(p=>`<label><input type="checkbox" value="${p.id}" aria-label="${p.n}">${room(p.id,{sizes:'150px'})}</label>`).join('');
$('#looks').innerHTML=[['big','Big name'],['offer','Big message'],['letter','Big initial']].map(([v,n])=>`<label><input type="radio" name="look" value="${v}" aria-label="${n}"><canvas aria-hidden="true"></canvas></label>`).join('');
function look(id){view=id;V.innerHTML=room(id,{sizes:'(min-width:1000px) 60vw, 100vw',eager:true});$('span',V).textContent=place(id).n+' '+place(id).f.toLowerCase();$$('button',strip).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===id));frame();hang(V,ad)}
strip.addEventListener('click',e=>{const b=e.target.closest('button');if(b)look(b.dataset.v)});
function frame(){                                                             // on phones, keep the ad in shot, and move in while typing
  const r=$('.room',V);if(!r)return;if(!small.matches){r.style.transform='';return}
  const p=place(view).r,vw=V.clientWidth,vh=V.clientHeight,rh=vw/1.125,typing=document.body.classList.contains('typing');
  const s=typing?Math.max(vh/rh,Math.min(1.5,vh*.84/(p[3]*rh),vw*.92/(p[2]*vw))):1,c=(v,lo)=>Math.min(0,Math.max(lo,v));
  r.style.transformOrigin='0 0';r.style.transform=`translate(${c(vw/2-s*(p[0]+p[2]/2)*vw,vw-s*vw)}px,${c(vh/2-s*(p[1]+p[3]/2)*rh,vh-s*rh)}px) scale(${s})`}
new ResizeObserver(()=>{frame();hang(V,ad)}).observe(V);rehang(strip,()=>ad);rehang(block,()=>ad);rehang($('#kinds'),()=>ad);
let q=0;function paint(){cancelAnimationFrame(q);q=requestAnimationFrame(async()=>{
  document.documentElement.style.setProperty('--ad',ad.col);hang(V,ad);if(strip.clientWidth)hang(strip,ad);if(block.clientWidth)hang(block,ad);if($('#kinds').clientWidth)hang($('#kinds'),ad);
  await fontReady;const img=await picture(ad),d=Math.min(3,devicePixelRatio||1);
  $$('#looks label').forEach(l=>{const cv=$('canvas',l),v=$('input',l).value,w=cv.clientWidth;if(w)drawAd(cv,w*d,w/1.5*d,{...ad,url:'',style:v,msg:ad.msg||(v==='offer'?'Your message':'')},img)})})}
const change=()=>{paint();save()};

/* ---------- the ad ---------- */
$('#name').value=ad.name;$('#msg').value=ad.msg;$('#url').value=ad.url;
$('#name').oninput=e=>{ad.name=e.target.value;$('#need').hidden=true;e.target.removeAttribute('aria-invalid');change()};
$('#msg').oninput=e=>{ad.msg=e.target.value.replace(/\n/g,' ');change()};
$('#url').oninput=e=>{ad.url=e.target.value;change()};
const own=!COLOURS.some(c=>c[1]===ad.col);
$('#sw').innerHTML=COLOURS.map(([n,c])=>`<label style="--c:${c}"><input type="radio" name="col" value="${c}" aria-label="${n}" ${c===ad.col?'checked':''}></label>`).join('')+`<label class="own" ${own?`style="background:${ad.col}"`:''}><input type="radio" name="col" value="own" aria-label="Another colour" ${own?'checked':''}><input type="color" id="own" value="${ad.col}" aria-label="Choose another colour"></label>`;
$('#sw').addEventListener('input',e=>{const o=$('.own');if(e.target.id==='own'){ad.col=e.target.value;$('input',o).checked=true;o.style.background=ad.col}else if(e.target.value!=='own'){ad.col=e.target.value;o.style.background=''}change()});
$(`#looks [value=${ad.style}]`).checked=true;$('#looks').onchange=e=>{ad.style=e.target.value;change()};
function pic(){const P=$('#pic');P.innerHTML=ad.img?`<div class="pic"><img src="${ad.img}" alt="Your picture"><div class="seg"><label><input type="radio" name="kind" value="logo" ${ad.kind==='logo'?'checked':''}>Logo</label><label><input type="radio" name="kind" value="photo" ${ad.kind==='photo'?'checked':''}>Photo</label></div><button type="button" class="btn quiet small" id="nopic">Remove</button></div>`:'<button type="button" class="btn quiet small" id="addpic">Add a picture</button>'}
$('#pic').addEventListener('click',e=>{if(e.target.id==='addpic')$('#file').click();if(e.target.id==='nopic'){ad.img=null;pic();change()}});
$('#pic').addEventListener('change',e=>{if(e.target.name==='kind'){ad.kind=e.target.value;change()}});
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const r=await readPicture(f);if(!r){$('#pic').insertAdjacentHTML('beforeend','<p class="err" role="alert" style="margin-top:8px">That file isn’t a picture we can open. Try a JPG or PNG.</p>');return}Object.assign(ad,r);pic();change()};
pic();

/* ---------- places ---------- */
$$('#kinds input').forEach(i=>i.checked=ad.places.includes(i.value));
$('#kinds').onchange=()=>{ad.places=$$('#kinds input').filter(i=>i.checked).map(i=>i.value);$('#none').hidden=true;save()};
const at=$('#at'),far=$('#far');at.innerHTML=SQUARES.map(s=>`<option>${esc(s.n)}</option>`).join('');
const map=mountMap(mapEl,{pick:n=>{ad.at=n;if(ad.n>=SQUARES.length)ad.n=STEPS[4];where();save()}});
function where(){const i=nearest(ad.n);ad.n=STEPS[i];at.value=ad.at;far.value=i;far.style.setProperty('--v',i*10+'%');map(ad.at,ad.n,ad.col);$('#reach').textContent=area(ad.at,ad.n)}
at.onchange=()=>{ad.at=at.value;if(ad.n>=SQUARES.length)ad.n=STEPS[4];where();save()};far.oninput=()=>{ad.n=STEPS[+far.value];where();save()};

/* ---------- dates and budget ---------- */
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const start=$('#start');start.min=day(1);
$(`[name=when][value=${ad.start?'date':'asap'}]`).checked=true;start.hidden=!ad.start;start.value=ad.start;
$$('[name=when]').forEach(r=>r.onchange=()=>{const d=r.value==='date';start.hidden=!d;if(d&&!start.value)start.value=day(14);ad.start=d?start.value:'';save()});
start.onchange=()=>{ad.start=start.value;save()};
$('#weeks').innerHTML=[2,4,8,12].map(w=>`<label><input type="radio" name="weeks" value="${w}" ${w===ad.weeks?'checked':''}>${w}</label>`).join('');$('#weeks').onchange=e=>{ad.weeks=+e.target.value;save()};
const money=v=>{const n=parseInt(String(v).replace(/[^\d]/g,''),10);return n?n.toLocaleString('en-GB'):''};
$('#budget').value=money(ad.budget);$('#budget').oninput=e=>{ad.budget=e.target.value.replace(/[^\d]/g,'');save()};$('#budget').onblur=e=>e.target.value=money(e.target.value);

/* ---------- send ---------- */
const kinds=()=>ad.places.length===PLACES.length?'Any kind of place':ad.places.map(i=>place(i).n).join(', ');
const when=()=>ad.start?new Date(ad.start+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'As soon as possible';
const cost=()=>ad.budget?'£'+money(ad.budget):'Not sure yet';
function sum(){$('#sum').innerHTML=[['Ad',ad.name+(ad.msg?': '+ad.msg:''),0],['Places',kinds(),1],['Where',area(ad.at,ad.n),1],['Start',when(),2],['For',ad.weeks+' weeks',2],['Budget',cost(),2]].map(([a,b,s])=>`<button type="button" data-s="${s}" aria-label="${a}: ${esc(b)}. Change"><span>${a}</span><b>${esc(b)}</b></button>`).join('');
  $('#attach').hidden=!ad.img;$('#attach').textContent=`We’ll email you to ask for your ${ad.kind}.`;$$('.room',block).forEach(r=>r.classList.toggle('off',!ad.places.includes(r.dataset.room)))}
$('#sum').onclick=e=>{const b=e.target.closest('button');if(b)to(+b.dataset.s)};
function body(){return ['Hi MK Ads,','','I’d like to book an ad.','','Business: '+ad.name,ad.msg&&'Message: '+ad.msg,link(ad.url)&&'Website: '+link(ad.url),'Places: '+kinds(),'Where: '+area(ad.at,ad.n),'Start: '+when(),'For: '+ad.weeks+' weeks','Budget: '+cost(),ad.img&&`I have a ${ad.kind} to send you.`,'','My ad:',BASE+'ad/#'+pack(ad),'',$('#who').value.trim(),$('#tel').value.trim()].filter(l=>l!==false&&l!==null&&l!==undefined&&l!==0).join('\n').trim()}
function send(){const m=$('#mail').value.trim(),n=$('#next');$('#nomail').hidden=isEmail(m);if(!isEmail(m)){$('#mail').focus();return}
  const b=body();n.disabled=true;n.textContent='Sending';$('#after').hidden=true;
  deliver('MK Ads: '+ad.name,b,m).then(()=>{ad.sent=Date.now();saveAd(ad);mine();n.disabled=false;n.textContent='Send my ad';n.hidden=true;$('#after').hidden=false;$('#after').textContent='Sent. We’ll email you with places and a price. Nothing’s printed until you say yes.'},()=>{n.disabled=false;n.textContent='Send my ad';fallback($('#after'),b)})}

/* ---------- moving between steps ---------- */
let moved=false;const prog=$$('#prog button'),stop=i=>{if(i>0&&!ad.name.trim())return ['#name','#need',0];if(i>1&&!ad.places.length)return ['#kinds input','#none',1]};
function to(i){const s=stop(i);if(s){if(step!==s[2])location.hash=HASH[s[2]];show(s[2]);$(s[1]).hidden=false;$(s[0]).focus();if(s[2]===0)$(s[0]).setAttribute('aria-invalid','true');return}if(HASH[i])location.hash=HASH[i];else if(location.hash){history.pushState(null,'',location.pathname);route()}}
function show(i){step=i;for(let k=0;k<4;k++)$('#s'+k).hidden=k!==i;prog.forEach((b,k)=>{k===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current');b.classList.toggle('done',k<i)});
  V.hidden=strip.hidden=i===1||i===3;mapEl.hidden=i!==1;block.hidden=i!==3;$('#back').hidden=!i;$('#next').hidden=false;$('#next').textContent=i===3?'Send my ad':'Next';
  if(i===1)where();if(i===3)sum();frame();paint();$('#panel').scrollTop=0;scrollTo(0,0);if(moved)$('#s'+i+' h1').focus({preventScroll:true});moved=true}
function route(){const h=location.hash;if(h==='#ads'){list();return}$('#list').hidden=true;$('#make').hidden=false;$('#prog').hidden=false;let i=Math.max(0,HASH.indexOf(h));const s=stop(i);if(s)i=s[2];show(i)}
addEventListener('hashchange',route);addEventListener('popstate',route);
$('#panel').onsubmit=e=>{e.preventDefault();document.activeElement.blur();step===3?send():to(step+1)};
$('#back').onclick=()=>to(step-1);prog.forEach((b,i)=>b.onclick=()=>to(i));
const typing=on=>{if(document.body.classList.toggle('typing',on&&small.matches)||!on)requestAnimationFrame(frame)};
$('#panel').addEventListener('focusin',e=>typing(e.target.matches('#name,#msg,#url')));$('#panel').addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement?.matches?.('#name,#msg,#url'))typing(false)},60));

/* ---------- your ads ---------- */
async function list(){
  const L=ads();$('#make').hidden=true;$('#prog').hidden=true;$('#mine').hidden=true;const el=$('#list');el.hidden=false;document.body.classList.remove('typing');
  el.innerHTML=`<h1>Your ads</h1><a class="btn" href="./?new">New ad</a>${L.length?`<ul class="mine">${L.map(a=>`<li data-id="${a.id}"><canvas role="img" aria-label="${esc(a.name||a.msg)}"></canvas><div><b>${esc(a.name||a.msg||'Untitled')}</b><p>${a.sent?'Booking email written '+new Date(a.sent).toLocaleDateString('en-GB',{day:'numeric',month:'long'}):'Draft'}. ${esc(area(a.at,a.n))}, ${a.weeks} weeks.</p></div><div class="acts"><a class="btn small" href="./?id=${a.id}">Edit</a><button class="btn quiet small" data-do="copy">Copy</button><button class="btn quiet small" data-do="drop">Delete</button></div></li>`).join('')}</ul>`:'<p class="hint" style="margin-top:20px;font-size:17px">Nothing here yet. Ads you make are kept in this browser.</p>'}`;
  await fontReady;for(const li of $$('.mine li',el)){const a=L.find(x=>x.id===li.dataset.id),cv=$('canvas',li),w=cv.clientWidth*Math.min(3,devicePixelRatio||1);drawAd(cv,w,w/3,a,await picture(a))}
  el.onclick=e=>{const d=e.target.dataset.do;if(!d)return;const id=e.target.closest('li').dataset.id,a=L.find(x=>x.id===id);if(d==='copy')saveAd({...a,id:fresh().id,sent:0});if(d==='drop'){if(!confirm(`Delete “${a.name||'this ad'}”?`))return;dropAd(id)}list()}}

look(view);mine();where();route();if(ad.name)save();
if(!small.matches&&step===0&&!location.hash)$('#name').focus({preventScroll:true});
