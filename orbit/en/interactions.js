'use strict';
const $=(s,el=document)=>el.querySelector(s),$$=(s,el=document)=>[...el.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion:reduce)'),narrow=matchMedia('(max-width:780px)');
const menu=$('#menu'),topLink=$('.up');
function updateUp(){topLink.hidden=scrollY<Math.min(420,innerHeight*.68)}
addEventListener('scroll',updateUp,{passive:true});updateUp();
const dialogs=$$('dialog');
let sync=()=>{};
function openDialog(d){d.showModal();sync()}
$('#openMenu').onclick=()=>openDialog(menu);
menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.close()});
dialogs.forEach(d=>{
 $('[data-close]',d).onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 d.addEventListener('close',()=>sync())
});
const enter=new IntersectionObserver(items=>{for(const item of items)if(item.isIntersecting){const el=item.target;enter.unobserve(el);if(!reduced.matches)el.classList.add('run')}},{threshold:.07});
$$('.appear').forEach(el=>enter.observe(el));
if($('#hero')){
 const {v,load,auto}=opening,hero=$('#hero'),toggle=$('#motion'),dots=$$('[data-chapter]'),cuts=[0,83/24,171/24],reel=$('#film video'),film=$('#film');
 let playing=auto,onScreen=true,waiting=false,index=0;
 function icons(){toggle.classList.toggle('paused',!playing);toggle.setAttribute('aria-label',playing?'Pause video':'Play video')}
 function play(){load();if(!v.paused||waiting)return;
  waiting=true;
  v.play().catch(e=>{if(e.name!=='AbortError'){playing=false;icons()}}).finally(()=>{waiting=false})
 }
 sync=()=>{if(!playing||!onScreen||document.hidden||dialogs.some(d=>d.open))v.pause();else play();icons()};
 toggle.onclick=()=>{playing=!playing;sync()};
 const observer=new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;sync()},{threshold:.01});
 observer.observe(hero);
 document.addEventListener('visibilitychange',sync);
 addEventListener('pageshow',sync);
 reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;sync()}});
 v.addEventListener('timeupdate',()=>{
  let n=v.currentTime>=cuts[2]?2:v.currentTime>=cuts[1]?1:0;
  if(n===index)return;
  index=n;dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
 });
 dots.forEach((b,i)=>b.onclick=()=>{load();playing=true;v.currentTime=cuts[i]+.02;sync()});
 v.addEventListener('error',()=>{toggle.hidden=true;$('.chapter').hidden=true;v.classList.remove('ready')});
 sync();
 $('#reel').onclick=()=>{if(!reel.src)reel.src='../reel.mp4';openDialog(film);reel.play().catch(()=>{})};
 film.addEventListener('close',()=>{reel.pause();reel.currentTime=0});
}
for(const controls of $$('[data-pause]')){
 const root=$(controls.dataset.pause),projects=root.matches('.projectsRoll'),rows=$$('.roll',root),all=projects?null:$('#allLogos');
 let held=false,visible=false,initialized=false;
 const animate=()=>{root.classList.toggle('hold',!visible||held||document.hidden);controls.classList.toggle('paused',held);controls.setAttribute('aria-label',(held?'Resume':'Pause')+(projects?' scrolling projects':' scrolling logos'))};
 const configure=()=>{
  const move=initialized&&!reduced.matches&&!(projects&&narrow.matches)&&!root.classList.contains('all');
  controls.hidden=!move;
  for(const row of rows){
   const first=$('.track',row);
   const duplicate=$('[data-duplicate]',row);
   if(!duplicate&&move){const copy=first.cloneNode(true);copy.setAttribute('aria-hidden','true');copy.dataset.duplicate='';for(const a of $$('a',copy))a.tabIndex=-1;row.append(copy)}
   if(!move&&duplicate)duplicate.remove();
   row.classList.toggle('go',move);row.scrollLeft=0
  }
  animate()
 };
 if(all)all.onclick=()=>{const show=root.classList.toggle('all');all.setAttribute('aria-expanded',String(show));all.textContent=show?'− Show fewer':'+ All brands';configure();if(!show)root.scrollIntoView({block:'center'})};
 controls.onclick=()=>{held=!held;animate()};
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!initialized){initialized=true;configure()}else animate()},{rootMargin:'200px'}).observe(root);
 document.addEventListener('visibilitychange',animate);
 narrow.addEventListener('change',configure);reduced.addEventListener('change',configure);configure();
}
function revealService(){
 const id=location.hash.slice(1),section=document.getElementById(id);
 if(section&&section.tagName==='DETAILS'){section.open=true;requestAnimationFrame(()=>section.scrollIntoView({block:'start'}))}
}
if($('.services')){
 revealService();addEventListener('hashchange',revealService);
 const demo=$('.demo'),next=$('#demoNext'),note=$('.demoFoot span');
 const states=[['5 assets · Unscheduled','Schedule →'],['Tomorrow · 10 AM','Publish →'],['5 assets · Demo complete','Replay ↻']];
 next.onclick=()=>{let n=(+demo.dataset.stage+1)%states.length;demo.dataset.stage=n;note.textContent=states[n][0];next.textContent=states[n][1]}
}
if($('.tabs')){
 const box=$('#lightbox'),filmList=$('.filmList'),all=$$('.art'),visual=$('[data-kind="visual"]');
 let active=[],pos=0,returning=false;
 function selectTab(i){for(const a of $$('.tabs a'))if(+a.dataset.filter===i)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 function show(el){
  pos=active.indexOf(el);let img=$('figure img',box),label=el.getAttribute('aria-label');
  img.alt=label;img.onerror=()=>{$('figcaption',box).textContent='Image unavailable. Check your connection and try again.'};
  img.src=el.href;$('figcaption',box).textContent=label+'  '+(pos+1)+' / '+active.length;
  if(!box.open)openDialog(box)
 }
 function route(){
  let id=location.hash.substring(1);
  if(filmList){const ip=id==='ip';selectTab(ip?3:0);
   for(const el of $$('.piece'))el.hidden=ip&&!el.hasAttribute('data-ip');return}
  const current=all.find(a=>a.id===id);
  if(visual){let product=id==='commerce'||current?.dataset.cat==='product';selectTab(product?2:1);
   visual.hidden=product;$('[data-kind="commerce"]').hidden=!product;active=all.filter(a=>(a.dataset.cat==='product')===product)}
  else active=all;
  if(current)show(current);else if(box.open){returning=true;box.close()}
 }
 if(box){
  let down=0;
  const go=i=>{let a=active[(pos+i+active.length)%active.length];history.replaceState(null,'','#'+a.id);show(a)};
  $('.prev',box).onclick=()=>go(-1);$('.next',box).onclick=()=>go(1);
  box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});
  box.addEventListener('touchstart',e=>down=e.touches[0].clientX,{passive:true});
  box.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-down;if(Math.abs(dx)>54)go(dx<0?1:-1)},{passive:true});
  box.addEventListener('close',()=>{if(!returning){let target=active[pos];history.replaceState(null,'',location.pathname+(target?.dataset.cat==='product'?'#commerce':''));if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'instant'})}}returning=false});
  for(let a of all)a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();history.replaceState(null,'','#'+a.id);show(a)}
 }
 addEventListener('hashchange',route);route()
}
if($('#brief')){
 const form=$('#brief'),type=form.elements.type,addr=form.dataset.mail,notice=$('#formStatus'),query=new URLSearchParams(location.search).get('type');
 if(query&&[...type.options].some(o=>o.value===query))type.value=query;
 function brief(){const d=new FormData(form);return 'Project: '+type.selectedOptions[0].text+'\nName: '+d.get('name').trim()+'\nEmail: '+d.get('email').trim()+'\n\n'+d.get('desc').trim()}
 form.addEventListener('submit',e=>{e.preventDefault();notice.textContent='Review the draft in your email app. If it does not open, copy the brief.';location.href='mailto:'+addr+'?subject='+encodeURIComponent('SPT Studio · '+type.selectedOptions[0].text)+'&body='+encodeURIComponent(brief())});
 for(let b of $$('[data-copy]'))b.onclick=async()=>{
  let mail=b.dataset.copy==='mail',out=mail?$('#copied'):notice,str=mail?addr:brief();
  try{await navigator.clipboard.writeText(str);out.textContent=mail?'Email address copied':'Brief copied'}catch{out.textContent='Select and copy: '+str}
 }
}