const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
{
 const mail=$('#mail'),address=mail.textContent.trim(),brief=$('#brief'),idea=$('#idea'),theme=$('#theme');
 const choice=()=>brief.querySelector('input[name="service"]:checked');
 let timer;
 async function copyText(s){
  try{await navigator.clipboard.writeText(s);return true}catch{return false}
 }
 $('#copy').onclick=async()=>{
  const ok=await copyText(address);
  if(!ok){const range=document.createRange();range.selectNodeContents(mail);getSelection().removeAllRanges();getSelection().addRange(range)}
  $('#notice').textContent=ok?'已复制':'请复制已选地址';
  $('#copy').classList.toggle('copied',ok);
  clearTimeout(timer);timer=setTimeout(()=>{$('#notice').textContent='';$('#copy').classList.remove('copied')},2200)
 };
 function draft(){
  const type=choice().value;
  const title='项目咨询｜'+type;
  const body=['SPT Studio，您好！','','我想咨询'+type+'。',idea.value.trim(),'预计时间：'+$('#timeline').value,'','期待回复，谢谢！'].filter((t,i)=>i!==3||t).join('\r\n');
  return {title,body}
 }
 function update(){
  const {title,body}=draft();
  $('#compose').href='mailto:'+address+'?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(body);
  $('#help').hidden=true;$('#manual').hidden=true
 }
 function change(){
  const item=choice();
  if(theme.getAttribute('src')!==item.dataset.art){
   theme.src=item.dataset.art;idea.placeholder=item.dataset.hint;
   if(!reduced)theme.animate([{opacity:.65,transform:'scale(1.05)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})
  }
  update()
 }
 const openBrief=e=>{
  if(!brief.showModal)return;
  e.preventDefault();all('video').forEach(v=>v.pause());change();brief.showModal();brief.scrollTop=0;
  $('#dismiss').focus({preventScroll:true})
 };
 all('.talk,#begin').forEach(b=>b.onclick=openBrief);
 if(location.hash==='#contact'&&!$('#begin'))$('.talk').click();
 $('#dismiss').onclick=()=>brief.close();
 brief.addEventListener('click',e=>{
  if(e.target!==brief)return;
  const r=brief.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)brief.close()
 });
 all('#brief input').forEach(el=>el.onchange=change);
 idea.oninput=update;$('#timeline').onchange=update;
 function message(s){
  $('#help').hidden=false;$('#feedback').textContent=s;
  $('#help').scrollIntoView({block:'nearest',behavior:'instant'})
 }
 $('#copyBrief').onclick=async()=>{
  const {title,body}=draft(),text=title+'\n\n'+body;
  if(await copyText(text))message('需求已复制，请粘贴到邮件中。');
  else{const box=$('#manual');box.hidden=false;box.value=text;message('请选择下方内容并复制。');box.focus();box.select()}
 };
 $('#compose').onclick=()=>{update();message('若邮箱未打开，请复制需求并手动发信。')};
}

function swipe(el,fn){let start;el.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});el.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;if(Math.abs(dx)>65&&Math.abs(dx)>1.6*Math.abs(dy)&&window.visualViewport?.scale===1)fn(dx<0?1:-1)},{passive:true})}
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
let category='all',visible=[];
const cards=all('[data-cat]'),filters=all('[data-filter]'),field=$('#search input');
let active=null;
function resetPlayer(){
 const v=$('#movie');if(!v)return;
 v.pause();v.hidden=true;v.removeAttribute('src');v.load();$('.stop').hidden=true;
 $('#screen').classList.remove('playing');$('#start').hidden=false
}
function selectFilm(a){
 if(active===a)return;
 if(active)resetPlayer();
 active=a;
 cards.forEach(k=>k.setAttribute('aria-pressed',k===a));
 if(!a)return;
 const poster=a.querySelector('img').getAttribute('src'),name=a.querySelector('.name').textContent;
 $('#cover').src=poster;$('#cover').alt=name;
 $('#start').setAttribute('aria-label','播放'+name);
 $('#now').textContent=name;$('#details').href=a.dataset.id+'.html';
 $('#movie').setAttribute('aria-label',name);
 $('#screen').classList.toggle('tall',['282','268'].includes(a.dataset.id));
 $('.wash').style.backgroundImage='url('+poster+')';
 if(!reduced)$('#cover').animate([{opacity:.5,transform:'scale(1.018)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'})
}
function playFilm(){
 const a=active,v=$('#movie');if(!a)return;
 const screen=$('#screen');
 if(!v.hidden){v.paused?v.play().catch(()=>{}):v.pause();return}

 v.poster=$('#cover').src;v.src=a.dataset.video;v.hidden=false;
 $('.stop').hidden=false;$('#start').hidden=true;screen.classList.add('playing');
 v.play().catch(()=>{if(v.error&&active===a){resetPlayer();$('#now').textContent='载入失败，请在详情页打开原片'}})
}
if($('#movie')){
 const film=$('#movie'),list=$('.wall');
 $('#start').onclick=playFilm;$('.stop').onclick=()=>{resetPlayer();$('#start').focus({preventScroll:true})};
 for(let card of cards){
 card.onclick=()=>{
   selectFilm(card);
   if(list.scrollWidth>list.clientWidth){list.scrollTo({left:card.offsetLeft-(list.clientWidth-card.offsetWidth)/2,behavior:reduced?'instant':'smooth'})}
   if($('#screen').getBoundingClientRect().top<-36)$('#screen').scrollIntoView({block:'center'});
   playFilm()
 }
 }
 list.onkeydown=e=>{if(!['ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(e.key))return;e.preventDefault();const step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;const a=visible[(visible.indexOf(e.target)+step+visible.length)%visible.length];a.focus();selectFilm(a)};
 new IntersectionObserver(([e])=>{if(!e.isIntersecting)film.pause()}).observe($('#screen'));
 film.onended=resetPlayer;

 const book=$('.collection'),pages=all('.spread'),mark=$('.line span');
 const progress=()=>{let v=book.scrollLeft/Math.max(1,book.scrollWidth-book.clientWidth);mark.style.transform='translateX('+Math.min(300,Math.max(0,v*300))+'%)'};
 book.addEventListener('scroll',progress,{passive:true});
 function turn(d){
 const span=pages[1].offsetLeft-pages[0].offsetLeft;
 const index=(Math.round(book.scrollLeft/span)+d+pages.length)%pages.length;
 book.scrollTo({left:span*index,behavior:reduced?'instant':'smooth'})
 }
 $('#previous').onclick=()=>turn(-1);$('#forward').onclick=()=>turn(1);
 book.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}};
 book.addEventListener('focusin',e=>{const p=e.target.closest('.spread');if(p)book.scrollTo({left:p.offsetLeft,behavior:'instant'})})
}
const photos=$('.contactSheets');
if(photos){
 const shuffle=$('.shuffle');
 function rotatePhotos(step){
  const anchors=photos.querySelectorAll('a'),top=anchors[2];
  if(step===1)photos.prepend(top);else photos.insertBefore(anchors[0],shuffle);
  const current=photos.querySelector('a:nth-child(3)');
  shuffle.setAttribute('aria-label','切换照片，当前为'+current.querySelector('img').alt);
  if(!reduced)current.animate([{opacity:.5},{opacity:1}],{duration:350})
 }
 shuffle.onclick=()=>rotatePhotos(1);
 swipe(photos,rotatePhotos);
 photos.addEventListener('click',e=>{
 const a=e.target.closest('a');if(a&&!a.matches(':nth-child(3)')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();rotatePhotos(a.matches(':first-child')?-1:1)}
 })
}

function filter(){
 const q=field?.value.trim().toLowerCase()||'';
 filters.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===category));
 visible=cards.filter(a=>{a.hidden=(category!=='all'&&category!==a.dataset.cat)||!!(q&&!a.dataset.key.toLowerCase().includes(q));return !a.hidden});
 if($('#count')){ $('#count').textContent=visible.length+' 张'; arrange() }
 if(field){$('.theatre').hidden=!visible.length;selectFilm(visible.includes(active)?active:visible[0]||null);if(visible.length&&$('.wall').scrollWidth>$('.wall').clientWidth)$('.wall').scrollLeft=active.offsetLeft;$('#empty').hidden=!!visible.length}
}
filters.forEach(b=>b.onclick=()=>{category=b.dataset.filter;filter()});filter();
if(field){
 $('#openSearch').onclick=()=>{$('#search').hidden=false;field.focus()};
 $('#search button').onclick=()=>{$('#search').hidden=true;field.value='';filter();$('#openSearch').focus()};
 field.oninput=filter;field.onkeydown=e=>{if(e.key==='Escape')$('#search button').click()};
 $('#empty button').onclick=()=>{category='all';field.value='';filter()};
}
if($('#film')){
 const player=$('#film'),btn=$('#startFilm');
 btn.onclick=()=>{btn.hidden=true;player.controls=true;player.play().catch(()=>{if(player.error){btn.hidden=false;btn.textContent='播放失败，点击重试'}})};
 if(location.hash==='#play'){player.scrollIntoView({block:'center',behavior:'instant'});btn.click()}
}
if($('#lightbox')){
 const box=$('#lightbox'),mini=$('#mini'),shot=$('.shot');
 let pos=0;
 function show(n){
 pos=(n+visible.length)%visible.length;
 const a=visible[pos];$('#original').href=a.href;$('#number').textContent=(pos+1)+' / '+visible.length;$('#title').textContent=a.title;
 shot.querySelector('img')?.remove();mini.style.cssText=a.firstElementChild.style.cssText;mini.hidden=false;
 const img=new Image();img.alt=a.title;img.decoding='async';
 img.onload=()=>{if(shot.contains(img))mini.hidden=true};img.onerror=()=>img.remove();shot.append(img);img.src=a.href;
 if(!box.open)box.showModal();
 }
 cards.forEach(a=>a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();show(visible.indexOf(a))});
 $('#left').onclick=()=>show(pos-1);$('#right').onclick=()=>show(pos+1);swipe(shot,d=>show(pos+d));
 box.onkeydown=e=>{if(e.key==='ArrowLeft')show(pos-1);if(e.key==='ArrowRight')show(pos+1)};
 let id=location.hash.slice(1);const index=visible.findIndex(a=>a.id===id);
 if(index>=0){show(index);box.addEventListener('close',()=>{history.replaceState(null,'',location.pathname+location.search);visible[pos].scrollIntoView({block:'center',behavior:'instant'})},{once:true})}
}
function arrange(){
 const box=$('.photos'),w=box.clientWidth,g=parseFloat(getComputedStyle(box).gap),target=w<620?2.45:w<1060?3.8:5.0;
 let row=[],sum=0;
 function draw(last){
  let h=(w-g*(row.length-1))/sum;
  if(last)h=Math.min(h,w/target*1.2);
  for(let a of row){
   const ratio=Number(a.dataset.ratio),width=h*ratio,scale=Math.max(width/400,h/360);
   a.style.width=(width-.1)+'px';a.style.height=h+'px';
   a.firstElementChild.style.width=400*scale+.6+'px';a.firstElementChild.style.height=360*scale+.54+'px'
  }
  row=[];sum=0
 }
 for(let a of visible){
  const r=Number(a.dataset.ratio);
  if(row.length&&sum>=target*.7&&Math.abs(sum-target)<Math.abs(sum+r-target))draw(false);
  row.push(a);sum+=r;
  if(sum>=target)draw(false)
 }
 if(row.length)draw(true)
}
if($('#lightbox'))addEventListener('resize',arrange)



if(!reduced && 'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   observer.unobserve(e.target);
   e.target.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:550,easing:'cubic-bezier(.16,1,.3,1)'})
  }
 });
 all('.picks,.about,.offerings article').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight)observer.observe(el)})
}

all('[data-consult]').forEach(a=>a.onclick=e=>{
 const box=$('#brief');
 if(!box.showModal)return;
 e.preventDefault();
 const option=all('#brief input').find(r=>r.value===a.dataset.consult);
 if(option)option.checked=true;
 $('.talk').click();
 box.addEventListener('close',()=>a.focus({preventScroll:true}),{once:true})
});
{
 const buttons=all('.choices button');
 buttons.forEach((btn,index)=>btn.onclick=()=>{
  buttons.forEach((b,i)=>{
   const selected=i===index;
   b.setAttribute('aria-expanded',selected);
   b.nextElementSibling.hidden=!selected;
   const panel=document.getElementById(b.getAttribute('aria-controls'));
   panel.hidden=!selected;
   if(selected&&!reduced)panel.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
  })
 });
}
function onView(el,play,stop){
 if(reduced||!('IntersectionObserver' in window))return;
 let visible=false;
 function sync(){visible&&!document.hidden?play():stop()}
 const o=new IntersectionObserver(([e])=>{visible=e.intersectionRatio>=.45;sync()},{threshold:[0,.45]});
 o.observe(el);document.addEventListener('visibilitychange',sync)
}
{
 const hero=$('#hero');
 if(hero&&!reduced&&!navigator.connection?.saveData){
  const pause=$('#motion'), layers=all('.canvas .plate');
  let idle=false,live=false,token=0,step=0,timer=0;
  pause.hidden=false;
  function cycle(){
   clearTimeout(timer);
   const serial=++token;
   const running=live&&!document.hidden&&!idle;
   hero.classList.toggle('rest',!running);
   if(!running)return;
   timer=setTimeout(async()=>{
    const next=(step+1)%3;
    if(next){
      const layer=layers[next-1];
      if(!layer.hasAttribute('src'))layer.src=layer.dataset.src;
      try{await layer.decode()}catch{if(token===serial)cycle();return}
    }
    if(serial!==token)return;
    step=next;
    layers.forEach((node,i)=>{if(i===0&&step===2){setTimeout(()=>{if(step===2)node.classList.remove('shown')},1600)}else node.classList.toggle('shown',step===i+1)});
    hero.dataset.frame=step;
    cycle()
   },6200)
  }
  pause.onclick=()=>{idle=!idle;pause.setAttribute('aria-label',idle?'继续动态展示':'暂停动态展示');pause.classList.toggle('paused',idle);cycle()};
  new IntersectionObserver(([e])=>{live=e.isIntersecting;cycle()},{threshold:0}).observe(hero);
  document.addEventListener('visibilitychange',cycle)
 }
}
for(const panel of all('.strategy')){
 const options=[...panel.querySelectorAll('.legend button')];
 function change(index){
  options.forEach((b,i)=>b.setAttribute('aria-pressed',index===i));
  panel.classList.toggle('launch',index===1);
 }
 let timer,played=false;
 options.forEach((b,i)=>b.onclick=()=>{clearTimeout(timer);played=true;change(i)});
 onView(panel,()=>{if(!played){played=true;panel.classList.add('rise');timer=setTimeout(()=>change(1),2400)}},()=>clearTimeout(timer))
}
for(const panel of all('.publisher')){
 const steps=[...panel.querySelectorAll('.steps button')];
 let ticks=[],played=false;
 const stop=()=>{ticks.forEach(clearTimeout);ticks=[]};
 function change(index){
  steps.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
  panel.dataset.stage=index;
  panel.querySelectorAll('.pane b').forEach((el,i)=>el.textContent=[['已选择','已选择','已选择'],['09:30','12:00','18:30'],['已发布','已发布','已发布']][index][i])
 }
 function run(){stop();played=true;change(0);ticks=[setTimeout(()=>change(1),1650),setTimeout(()=>change(2),3440)]}
 steps.forEach((b,i)=>b.onclick=()=>{played=true;stop();change(i)});
 panel.querySelector('.again').onclick=run;
 onView(panel,()=>{if(!played)run()},stop)
}
if($('#lightbox')){
 const linked=filters.find(f=>f.dataset.filter===location.hash.slice(1));
 if(linked){linked.click();scrollTo({top:0,behavior:'instant'})}
 filters.forEach(b=>b.addEventListener('click',()=>history.replaceState(null,'',location.pathname+location.search+(b.dataset.filter==='all'?'':'#'+b.dataset.filter))))
}


{
 const section=$('.brandList');
 if(section){
  const box=$('#partners'),toggle=$('#seeAll'),controls=$('.lineControls'),pause=$('#brandPause'),prev=$('#brandPrev'),next=$('#brandNext');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let expanded=false,paused=motion.matches,inside=false,hover=false,drag=null,raf=0,loaded=false,inView;
  const lines=all('.moveLine').map((el,k)=>{
   const source=el.querySelector('ul'),copy=source.cloneNode(true);
   copy.setAttribute('aria-hidden','true');copy.classList.add('copyLine');
   el.append(copy);return {el,source,speed:k?24:29,time:0}
  });
  function load(){
   if(loaded)return;
   loaded=true;
   section.classList.add('hasMarks')
  }
  function sync(){
   const active=inside&&!paused&&!expanded&&!hover&&!drag&&!raf&&!document.hidden&&!$('dialog[open]');
   for(const l of lines)if(l.anim)active?l.anim.play():l.anim.pause();
   pause.setAttribute('aria-label',paused?'继续品牌滚动':'暂停品牌滚动');
   pause.classList.toggle('paused',paused)
  }
  function layout(){
   if(expanded)return;
   lines.forEach(l=>{
    const distance=l.source.getBoundingClientRect().width;
    if(!distance)return;
    if(l.anim&&Math.abs(distance-l.length)<.2)return;
    const p=l.anim?Number(l.anim.currentTime)/l.duration%1:0;
    if(l.anim)l.anim.cancel();
    l.length=distance;l.duration=distance/l.speed*1000;
    l.anim=l.el.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(-50%,0,0)'}],{duration:l.duration,iterations:Infinity,easing:'linear'});
    l.anim.currentTime=p*l.duration;l.anim.pause()
   });
   sync()
  }
  function freeze(){
   cancelAnimationFrame(raf);raf=0;
   lines.forEach(l=>{l.anim.pause();l.time=Number(l.anim.currentTime)||0})
  }
  function move(px){
   for(const l of lines)l.anim.currentTime=((l.time+px/l.speed*1000)%l.duration+l.duration)%l.duration
  }
  function jump(dir){
   if(drag||expanded)return;
   freeze();
   const width=lines[0].source.querySelector('li').getBoundingClientRect().width,delta=width*Math.max(1,Math.floor(box.clientWidth/width)-1)*dir;
   if(motion.matches){move(delta);sync();return}
   const start=performance.now();
   function frame(now){const t=Math.min(1,Math.max(0,(now-start)/480));move(delta*(1-Math.pow(1-t,4)));raf=t<1?requestAnimationFrame(frame):0;if(!raf)sync()}
   raf=requestAnimationFrame(frame)
  }
  function expand(state){
   cancelAnimationFrame(raf);raf=0;expanded=state;
   section.classList.toggle('unfold',state);
   toggle.setAttribute('aria-expanded',state);
   toggle.querySelector('span').textContent=state?'收起':'查看全部';
   controls.hidden=state;box.tabIndex=state?-1:0;
   if(!state)layout();
   sync()
  }
  section.classList.add('enhanced');toggle.hidden=false;
  layout();expand(false);
  toggle.onclick=()=>{load();expand(!expanded)};
  pause.onclick=()=>{paused=!paused;sync()};
  next.onclick=()=>jump(1);prev.onclick=()=>jump(-1);
  box.onkeydown=e=>{if(expanded)return;if(['ArrowRight','ArrowLeft',' '].includes(e.key)){e.preventDefault();if(e.key===' ')pause.click();else jump(e.key==='ArrowRight'?1:-1)}};
  section.addEventListener('keydown',e=>{if(expanded&&e.key==='Escape'){expand(false);toggle.focus()}});
  box.onpointerenter=e=>{hover=e.pointerType==='mouse';sync()};
  box.onpointerleave=()=>{hover=false;sync()};
  box.onpointerdown=e=>{
   if(expanded||drag||!e.isPrimary||e.button!==0)return;
   drag={id:e.pointerId,x:e.clientX};freeze();box.setPointerCapture(e.pointerId)
  };
  box.onpointermove=e=>{if(drag&&drag.id===e.pointerId)move(drag.x-e.clientX)};
  box.onlostpointercapture=box.onpointerup=box.onpointercancel=e=>{if(drag&&drag.id===e.pointerId){drag=null;sync()}};
  if('IntersectionObserver' in window){
   const near=new IntersectionObserver(([e])=>{if(e.isIntersecting){load();near.disconnect()}},{rootMargin:'450px 0px'});near.observe(section);
   inView=new IntersectionObserver(([e])=>{inside=e.isIntersecting;sync()});inView.observe(box)
  }else{inside=true;load();sync()}
  if('ResizeObserver' in window)new ResizeObserver(layout).observe(box);else addEventListener('resize',layout);
  motion.addEventListener?.('change',()=>{paused=motion.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  const check=new MutationObserver(sync);all('dialog').forEach(d=>check.observe(d,{attributes:true,attributeFilter:['open']}))
 }
}
