import {$,$$,PLACES,room,hang,rehang,fresh,place,mailto,fallback} from './ads.js';
// The kind of place picks the picture, and the space for rent shows as a plain white panel with a dashed edge
const KIND=[...PLACES.map(p=>[p.id,p.n]),['cafe','Salon'],['shop','Something else']],SPACE=['Wall','Window','Counter','Screen','Floor'];
$('#kind').innerHTML=KIND.map(([v,n],i)=>`<label><input type="radio" name="kind" value="${n}" data-r="${v}" ${i?'':'checked'}>${n}</label>`).join('');
$('#space').innerHTML=SPACE.map((n,i)=>`<label><input type="checkbox" value="${n}" ${i?'':'checked'}>${n}</label>`).join('');
const V=$('#view'),ad=fresh({name:'Your space',col:'#FFFFFF'});
function show(id){const p=place(id).r;V.innerHTML=room(id,{sizes:'(min-width:1000px) 60vw, 100vw',eager:true});$('span',V).textContent='Your place';V.firstElementChild.insertAdjacentHTML('beforeend',`<i class="free" style="left:${p[0]*100}%;top:${p[1]*100}%;width:${p[2]*100}%;height:${p[3]*100}%"></i>`);
  if(matchMedia('(max-width:999px)').matches&&id==='shop')V.firstElementChild.style.marginTop='-9%';hang(V,ad)}
$('#kind').onchange=e=>show(e.target.dataset.r);show('cafe');rehang(V,()=>ad);
$('#biz').oninput=e=>{$('#need').hidden=true;e.target.removeAttribute('aria-invalid')};
$('#panel').onsubmit=e=>{e.preventDefault();const v=i=>$('#'+i).value.trim();
  if(!v('biz')){$('#need').hidden=false;$('#biz').setAttribute('aria-invalid','true');$('#biz').focus();return}
  const s=$$('#space input').filter(i=>i.checked).map(i=>i.value),b=['Hi MK Ads,','','I have space for ads.','','Business: '+v('biz'),'Kind of place: '+$('#kind :checked').value,'Space: '+(s.join(', ')||'Not sure'),v('pc')&&'Postcode: '+v('pc').toUpperCase(),'',v('who'),v('tel')].filter(l=>l!==false).join('\n').trim();
  fallback($('#after'),b);location.href=mailto('MK Ads space: '+v('biz'),b)};
