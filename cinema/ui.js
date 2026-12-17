const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('#copy').onclick=async e=>{
 const btn=e.currentTarget;try{await navigator.clipboard.writeText($('#mail').href.slice(7));btn.textContent='已复制'}catch{const range=document.createRange();range.selectNodeContents($('#mail'));getSelection().removeAllRanges();getSelection().addRange(range);btn.textContent='请复制选中邮箱'}
 setTimeout(()=>btn.textContent='复制邮箱',2600)
};
function swipe(el,fn){let start;el.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});el.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;if(Math.abs(dx)>65&&Math.abs(dx)>1.6*Math.abs(dy)&&window.visualViewport?.scale===1)fn(dx<0?1:-1)},{passive:true})}
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
let category='all',visible=[];
const cards=all('[data-cat]'),filters=all('[data-filter]'),field=$('#search input');
function filter(){
 const q=field?.value.trim().toLowerCase()||'';
 filters.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===category));
 visible=cards.filter(a=>{a.hidden=(category!=='all'&&category!==a.dataset.cat)||!!(q&&!a.dataset.key.toLowerCase().includes(q));return !a.hidden});
 if($('#count')){ $('#count').textContent=visible.length+' 张'; arrange() }
 if(field){$('.wall').classList.toggle('filtered',category!=='all'||!!q);$('#empty').hidden=!!visible.length}
}
filters.forEach(b=>b.onclick=()=>{category=b.dataset.filter;filter()});filter();
if(field){
 $('#openSearch').onclick=()=>{$('#search').hidden=false;field.focus()};
 $('#search button').onclick=()=>{$('#search').hidden=true;field.value='';filter();$('#openSearch').focus()};
 field.oninput=filter;field.onkeydown=e=>{if(e.key==='Escape')$('#search button').click()};
 $('#empty button').onclick=()=>{category='all';field.value='';filter()};
 const hero=$('#hero'),slide=$('#slide'),feature=$('#feature'),strip=all('.strip button');let current=0;
 function select(i){
 current=(i+strip.length)%strip.length;
 const item=strip[current];
 strip.forEach(b=>b.setAttribute('aria-pressed',b===item));
 hero.classList.toggle('alt',!!current);
 slide.style.opacity=0;feature.hidden=!current;if(current){slide.src=item.firstElementChild.src;slide.style.opacity=1}
 if(current){
 let image=new Image();image.onload=()=>{if(strip[current]!==item)return;slide.src=image.src;slide.alt=item.getAttribute('aria-label');slide.style.opacity=1};image.src='p'+item.dataset.id+'.webp';
 feature.textContent=item.getAttribute('aria-label')+' ↗';feature.href='visual.html#p'+item.dataset.id
 }
 }
 strip.forEach((b,i)=>b.onclick=()=>select(i));swipe(hero,d=>select(current+d));
 if(!reduced){
 const canvas=$('.canvas');let tick=false;
 const move=()=>{if(!tick){tick=true;requestAnimationFrame(()=>{const p=Math.min(1,Math.max(0,scrollY/hero.offsetHeight));canvas.style.transform='translate3d(0,'+p*10+'%,0) scale('+(1+p*.035)+')';tick=false})}};
 addEventListener('scroll',move,{passive:true});move()
 }
 const reel=$('#reel'),clip=$('#reel video'),chapters=all('#chapters button'),link=$('#reelLink');
 function cue(){let index=Math.min(7,Math.floor(clip.currentTime/2));let part=chapters[index];if(part.classList.contains('on'))return;chapters.forEach(b=>b.classList.toggle('on',b===part));link.href=part.dataset.id+'.html#play';link.textContent=part.getAttribute('aria-label')+'　观看全片 ↗'}
 $('#playReel').onclick=()=>{reel.showModal();clip.currentTime=0;cue();clip.play().catch(()=>{})};
 chapters.forEach((a,k)=>a.onclick=()=>{clip.currentTime=k*2;cue();clip.play().catch(()=>{})});
 clip.ontimeupdate=cue;reel.oncancel=reel.onclose=()=>clip.pause();
}
if($('#film')){
 const player=$('#film'),btn=$('#startFilm');
 btn.onclick=()=>{btn.hidden=true;player.controls=true;player.play().catch(()=>{if(player.error){btn.hidden=false;btn.textContent='播放失败，请访问下方原发布页'}})};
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


