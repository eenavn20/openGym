/* JACKED Reference Edition: additive UI layer; no changes to user data. */
(()=>{'use strict';
 const key='grind-mode-tracker-local-v3',milestones=new Set([7,14,30,50,100,180,365,500,1000]);
 const day=(n=0)=>{let d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const entries=()=>{try{let x=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(x)?x:[]}catch{return []}};
 const initialDays=()=>new Set(entries().filter(e=>e.kind==='gym').map(e=>e.date));
 let daysBefore=initialDays(),rendered='',pending=false;
 function totals(){let water=0,kcal=0,dates=new Set(),today=day();
   for(const x of entries()){if(x.kind==='gym')dates.add(x.date);if(x.date!==today)continue;if(x.kind==='water')water+=Number(x.value)||0;if(x.kind==='diet')kcal+=Number(x.value)||0}
   let gym=dates.has(today),streak=0;for(let i=gym?0:1;i<5000&&dates.has(day(-i));i++)streak++;
   let w=Math.min(100,Math.max(0,water/3000*100)),k=Math.min(100,Math.max(0,kcal/3500*100));
   return {water,kcal,dates,gym,streak,w,k,score:Math.round((w+k+(gym?100:0))/3)};
 }
 function overview(){let m=document.querySelector('#root main');return m?.querySelector('h1')?.textContent?.trim()==='Today’s overview'?m:null}
 function html(s){let circumference=2*Math.PI*79,offset=circumference*(100-s.score)/100;
  let metric=(label,value,unit,percent,icon)=>'<button type="button" class="jr-metric" data-jr-go="'+label+'"><span class="jr-mini">'+icon+' '+label+' <b>↗</b></span><strong>'+value+' <small>'+unit+'</small></strong><i class="jr-track"><i style="width:'+percent+'%"></i></i></button>';
  return '<section id="jacked-reference-meter" class="jr-card" aria-label="Daily tracking power">'+
   '<div class="jr-eyebrow">● JACKED / DAILY POWER <span>LIVE TRACKING</span></div>'+
   '<div class="jr-hero"><div class="jr-dial" role="progressbar" aria-label="Daily nutrition, hydration and gym completion" aria-valuenow="'+s.score+'" aria-valuemin="0" aria-valuemax="100">'+
   '<svg viewBox="0 0 210 210" aria-hidden="true"><defs><linearGradient id="jr-energy-gradient" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#992044"/><stop offset="1" stop-color="#ff858f"/></linearGradient></defs>'+
   '<circle cx="105" cy="105" r="79" stroke="#43303b" fill="none" stroke-width="12"/><circle cx="105" cy="105" r="79" stroke="url(#jr-energy-gradient)" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+circumference+'" stroke-dashoffset="'+offset+'" transform="rotate(-90 105 105)"/></svg>'+
   '<div class="jr-dialtext"><strong>'+s.score+'<small>%</small></strong><span>GOALS LOGGED</span></div></div>'+
   '<div class="jr-story"><span>BUILD YOUR MOMENTUM</span><h2>Every action<br>adds up<span>.</span></h2><p>Progress from today’s water, nutrition and gym goals—not a health or recovery score.</p>'+
   '<button type="button" data-jr-action="add">＋ Quick log</button>'+(milestones.has(s.streak)?'<button class="jr-milestone-link" type="button" data-jr-action="milestone">★ '+s.streak+'-day milestone</button>':'')+'</div></div>'+
   '<div class="jr-metrics">'+metric('Hydration',(s.water/1000).toFixed(2),'/ 3.00 L',s.w.toFixed(1),'◈')+metric('Nutrition',Math.round(s.kcal).toLocaleString(),'/ 3,500 kcal',s.k.toFixed(1),'◉')+
   metric('Gym',s.gym?'Done':'Not yet','· '+s.streak+'-day streak',s.gym?100:0,'↟')+'</div>'+
   '<p class="jr-footnote">Daily score = equal weighting of 3 L water, 3,500 kcal nutrition and today’s gym check-in.</p></section>';
 }
 function draw(){let m=overview(),old=document.getElementById('jacked-reference-meter');if(!m){old?.remove();rendered='';return}
  let s=totals(),id=[s.water,s.kcal,s.gym,s.streak].join('|');if(old&&id===rendered&&m.contains(old))return;
  let node=document.createElement('div');node.innerHTML=html(s);let next=node.firstElementChild;if(old)old.replaceWith(next);else (m.querySelector(':scope > header')||m).insertAdjacentElement('afterend',next);
  rendered=id;
 }
 function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;draw()})}
 function celebrate(n){if(document.getElementById('jacked-milestone-dialog'))return;
  let shell=document.createElement('div');shell.id='jacked-milestone-dialog';shell.className='jr-celebration';
  shell.innerHTML='<section class="jr-celebrate-card" role="dialog" aria-modal="true" tabindex="-1" aria-label="Workout streak milestone"><div class="jr-celebrate-label">JACKED / MILESTONE UNLOCKED</div><div class="jr-avatar"></div><strong>'+n+'</strong><h2>DAYS IN A ROW</h2><p>Consistency is your superpower.</p><button type="button" data-jr-done="share">Share milestone</button><button type="button" data-jr-done="close">Continue</button></section>';
  let avatar=document.querySelector('svg[aria-label^="Ember the corgi"]');shell.querySelector('.jr-avatar').append(avatar?avatar.cloneNode(true):document.createTextNode('🔥'));document.body.append(shell);shell.querySelector('section').focus();
 }
 function update(){let s=totals();if(!daysBefore.has(day())&&s.dates.has(day())&&milestones.has(s.streak))celebrate(s.streak);daysBefore=s.dates;schedule()}
 const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){let r=original.call(this,k,v);if(k===key)update();return r};
 window.addEventListener('storage',e=>{if(e.key===key)update()});
 document.addEventListener('click',async e=>{
  const go=e.target.closest('[data-jr-go]')?.dataset.jrGo;if(go){let nav=[...document.querySelectorAll('nav[aria-label="Daily navigation"] button')].find(b=>b.textContent.trim()===go);if(nav){nav.click()}else{document.querySelector('button[aria-label="Open menu"]')?.click();[...document.querySelectorAll('#jacked-slideout-menu button')].find(b=>b.textContent.trim()===go)?.click()}return}
  const act=e.target.closest('[data-jr-action]')?.dataset.jrAction;if(act==='add'){(document.querySelector('button[aria-label="Quick add"]')||document.querySelector('main > header button'))?.click();return}if(act==='milestone'){celebrate(totals().streak);return}
  const done=e.target.closest('[data-jr-done]')?.dataset.jrDone;if(done==='close'){document.getElementById('jacked-milestone-dialog')?.remove()}if(done==='share'){let msg='I reached a '+totals().streak+'-day workout streak on JACKED!';try{if(navigator.share)await navigator.share({text:msg});else if(navigator.clipboard){await navigator.clipboard.writeText(msg);e.target.textContent='Copied!'}}catch{}}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('jacked-milestone-dialog')?.remove()});
 let start=()=>{let root=document.getElementById('root');if(root){new MutationObserver(schedule).observe(root,{subtree:true,childList:true});schedule()}else document.addEventListener('DOMContentLoaded',start,{once:true})};start();
})();