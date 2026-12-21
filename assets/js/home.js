import {$,$$,PLACES,COLOURS,STEPS,SQUARES,room,hang,rehang,mountMap,area,fresh,ads,place,fontReady} from './ads.js';
const ad=fresh(),root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const go=(id='')=>'create/?'+new URLSearchParams({...(ad.name&&{name:ad.name}),col:ad.col,...(id&&{place:id}),...(reach.touched&&{at:reach.at,n:STEPS[reach.i]})});
const reach={at:'Central Milton Keynes',i:6,touched:false};

/* the building */
const block=$('#block');
block.innerHTML=PLACES.map((p,i)=>room(p.id,{tag:'a',attrs:`href="create/?place=${p.id}" style="--i:${i}" aria-label="${p.n}: make an ad for this ${p.f.toLowerCase()}"`,sizes:'(min-width:1000px) 21vw, (min-width:760px) 31vw, 48vw',eager:true})).join('');
block.addEventListener('click',e=>{const r=e.target.closest('.room');if(r)r.href=go(r.dataset.room)});
$$('[data-create]').forEach(a=>a.addEventListener('click',()=>a.href=go()));
Promise.all([fontReady,...$$('img',block).map(i=>i.decode().catch(()=>{}))]).then(()=>{hang(block,ad);rehang(block,()=>ad);setTimeout(()=>$$('.room',block).forEach(r=>r.classList.add('set')),1400)});

/* name and colour: every ad on the page follows */
const paint=()=>{root.style.setProperty('--ad',ad.col);hang(block,ad);map&&map(reach.at,STEPS[reach.i],ad.col)};
$('#sw').insertAdjacentHTML('beforeend',COLOURS.map(([n,c],i)=>`<label style="--c:${c}"><input type="radio" name="col" value="${c}" aria-label="${n}" ${i?'':'checked'}></label>`).join(''));
$('#sw').addEventListener('change',e=>{ad.col=e.target.value;paint()});
$('#name').addEventListener('input',e=>{ad.name=e.target.value;hang(block,ad)});
$('#name').addEventListener('focus',e=>{if(innerWidth<760)setTimeout(()=>scrollTo({top:e.target.getBoundingClientRect().top+scrollY-72,behavior:'smooth'}),250)});
$('#start').addEventListener('submit',e=>{e.preventDefault();location.href=go()});

/* the map */
const far=$('#far'),map=mountMap($('#map'),{pick:n=>{reach.at=n;reach.touched=true;if(reach.i===10){reach.i=6;far.value=6}draw()}});
function draw(){far.style.setProperty('--v',reach.i*10+'%');map(reach.at,STEPS[reach.i],ad.col);$('#reach').textContent=area(reach.at,STEPS[reach.i])}
far.addEventListener('input',()=>{reach.i=+far.value;reach.touched=true;draw()});
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){draw();o.disconnect()}},{threshold:.25}).observe($('#map'));
$('#reach').textContent=area(reach.at,STEPS[reach.i]);far.style.setProperty('--v','60%');

/* the wall for rent: one space, many advertisers */
const wall=$('#wall');wall.innerHTML=room('cafe',{sizes:'(min-width:1000px) 52vw, 100vw'});$('span',wall).textContent='Your place';
const L=[['Fresh flowers today.','#E6007E'],['Tyres fitted while you wait.','#FFCC00'],['Free eye test.','#0062E6'],['Piano lessons.','#111111'],['Hot pizza till late.','#E3000F'],['Dog walks from tomorrow.','#00854A']].map(([msg,col])=>fresh({name:msg,col}));
let w=0;const show=()=>hang(wall,L[w%L.length]);rehang(wall,()=>L[w%L.length]);
if(!calm){let t=0;new IntersectionObserver(e=>{clearInterval(t);if(e[0].isIntersecting)t=setInterval(()=>{w++;show()},2200)}).observe(wall)}
$('#mine').hidden=!ads().length;
