const $=s=>document.querySelector(s),wall=$('#wall'),cards=[...wall.children],n=cards.length,dialog=$('dialog'),media=$('#media'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),en=document.documentElement.lang==='en';
let x=(/^#\d{1,2}$/.test(location.hash)?Number(location.hash.slice(1))%n:0),target=x,idx=-1,raf=0,grid=false,start=null,moved=false,cw=0,timer=0;
const wrap=i=>(i%n+n)%n,delta=d=>wrap(d+n/2)-n/2;
let bars=cards.map((card,i)=>{let b=document.createElement('button');b.ariaLabel=card.dataset.label;b.onclick=()=>go(x+delta(i-x));$('#ticks').append(b);card.onclick=e=>{e.preventDefault();if(moved&&e.detail)return;if(grid||i===idx)show(card);else go(x+delta(i-x))};return b});
function focusItem(i){
 if(idx===i)return;
 idx=i;const c=cards[i];$('#open b').textContent=String(i+1).padStart(2,'0');$('#open strong').textContent=c.dataset.label;
 const light=$('#light'),a=light.cloneNode(false);a.style.setProperty('--tone',c.dataset.color);a.removeAttribute('id');a.className='glow';light.after(a);
 if(!reduce.matches){a.animate([{opacity:0},{opacity:.97}],{duration:400}).finished.then(()=>light.remove())}else light.remove();
 light.removeAttribute('id');light.className='glow';a.id='light';
 bars.forEach((b,k)=>b.setAttribute('aria-current',String(i===k)));
 $('.language').href=(en?'../':'en/')+(location.protocol==='file:'?'index.html':'')+'#'+idx;
 if(location.protocol.startsWith('http'))history.replaceState(null,'',location.pathname+location.search+(idx?'#'+idx:''));
}
function draw(){
 focusItem(wrap(Math.round(x)));
 if(grid)return;
 cards.forEach((c,i)=>{
 const d=delta(i-x),v=Math.abs(d),dist=Math.min(v,1)*.97+Math.max(0,v-1)*.67;
 c.tabIndex=v<.5?0:-1;c.toggleAttribute('data-front',v<.5);
 c.style.visibility=v>5?'hidden':'visible';if(v>5)return;
 const tx=cw*Math.sign(d)*dist,ty=cw*Math.min(v,3)*.048;
 c.style.transform='translate(-50%,-50%) translate3d('+tx+'px,'+ty+'px,0) rotateY('+-Math.sign(d)*Math.min(51,v*31)+'deg) rotateZ('+d*4+'deg) scale('+Math.max(.46,1-.177*v)+')';
 c.style.zIndex=String(100-Math.round(v*15));c.style.opacity=String(Math.max(.1,1-.146*v));
 })
}
function frame(){raf=0;x+=reduce.matches?target-x:(target-x)*.155;if(Math.abs(target-x)<.002)x=target;draw();if(x!==target)raf=requestAnimationFrame(frame)}
function go(pos){target=Math.round(pos);if(!raf)raf=requestAnimationFrame(frame)}
function fit(){if(!grid){cw=cards[0].offsetWidth;draw()}}
addEventListener('resize',fit);fit();
$('#prev').onclick=()=>go(target-1);$('#next').onclick=()=>go(target+1);
wall.onpointerdown=e=>{moved=false;if(grid||e.button!==0)return;start=[e.clientX,x,e.pointerId];cancelAnimationFrame(raf);raf=0};
wall.onpointermove=e=>{if(!start||start[2]!==e.pointerId)return;let dx=e.clientX-start[0];if(Math.abs(dx)>5){moved=true;wall.setPointerCapture(e.pointerId)}if(moved){x=start[1]-dx/(cw*.78);draw()}};
wall.onpointerup=wall.onpointercancel=()=>{if(!start)return;let diff=x-start[1];start=null;go(moved&&Math.abs(diff)>.17&&Math.abs(diff)<.5?Math.round(x-diff)+Math.sign(diff):x)};
wall.ondragstart=e=>e.preventDefault();
addEventListener('wheel',e=>{if(grid||dialog.open||e.ctrlKey)return;let d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(Math.abs(d)>4&&performance.now()>timer){go(target+Math.sign(d));timer=performance.now()+380}},{passive:true});
$('#view').onclick=()=>{grid=!grid;moved=false;document.body.classList.toggle('grid',grid);$('#view span').textContent=$('#view').dataset[grid?'b':'a'];$('#view').setAttribute('aria-pressed',grid);
if(grid)cards.forEach(c=>{c.tabIndex=0;c.style.visibility='visible'});else fit()};
function show(c){
 let reel=c.id==='reel',movie=reel||c.dataset.format==='movie',el=document.createElement(movie?'video':'img');
 if(movie){el.controls=true;el.playsInline=true;el.autoplay=true;el.poster=reel?(en?'../':'')+'reel.webp':c.querySelector('img').src}
 else {el.alt=c.dataset.label;el.onerror=()=>{el.onerror=null;el.src=c.querySelector('img').src}}
 el.src=c.href;media.replaceChildren(el);$('.info span').textContent=reel?c.textContent:c.dataset.label;$('.info a').href=reel?'works.html':c.dataset.page;
 $('.info a').textContent=(en?(reel?'All films':'View project'):(reel?'全部影片':'查看项目'))+' ↗';
 dialog.showModal();if(movie)el.play().catch(()=>{})
}
$('#open').onclick=()=>show(cards[idx]);$('#reel').onclick=e=>{e.preventDefault();show(e.currentTarget)};
$('#close').onclick=()=>dialog.close();dialog.onclose=()=>{media.querySelector('video')?.pause();media.replaceChildren()};
addEventListener('keydown',e=>{if(dialog.open)return;if(e.key==='Escape'&&grid)$('#view').click();if(grid)return;if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();go(target+(e.key==='ArrowRight'?1:-1))}})

