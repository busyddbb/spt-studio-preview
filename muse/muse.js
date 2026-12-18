const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],en=document.documentElement.lang==='en',p=en?'../':'',dialog=$('dialog:not(.album)'),screenEl=$('.screen');
const lang=$('.lang'),link=lang.href;let active=0,arts=[];
function update(){
lang.href=link+location.search+location.hash;
const hash=location.hash,items=all('.art'),product=hash==='#commerce'||items.some(i=>hash==='#'+i.id&&i.dataset.cat==='product');
if($('.tabs')){
const ask=$('.inquiry a');if(ask&&$('.films'))ask.href='contact.html?type='+(hash==='#ip'?'ip':'film');
if($('.title h1')&&$('.films'))$('.title h1').textContent=hash==='#ip'?(en?'Characters':'IP 创作'):(en?'Films':'影片');
if(document.body.classList.contains('visual'))$('.title h1').textContent=product?(en?'Products':'电商视觉'):(en?'AI visuals':'AI 视觉');
all('.films a').forEach(i=>i.hidden=hash==='#ip'&&!i.hasAttribute('data-ip'));
items.forEach(i=>i.hidden=document.body.className==='visual'&&(i.dataset.cat==='product')!==product);all('.gallery').forEach(g=>g.hidden=!g.querySelector('.art:not([hidden])'));arts=items.filter(i=>!i.hidden);
all('.tabs a').forEach(i=>{if(i.dataset.filter===(hash==='#ip'?'3':product?'2':document.body.className==='works'?'0':document.body.className==='visual'?'1':'4'))i.setAttribute('aria-current','page');else i.removeAttribute('aria-current')});
if(hash.match(/^#p\d+$/))requestAnimationFrame(()=>$(hash)?.scrollIntoView({block:'center'}));
}}
update();onhashchange=update;
function openArt(i){active=(i+arts.length)%arts.length;const a=arts[active],img=new Image;img.alt=a.ariaLabel;img.src=a.href;screenEl.replaceChildren(img);$('.bar b').textContent=(active+1)+' / '+arts.length+'  '+img.alt;if(!dialog.open)dialog.showModal()}
all('.art').forEach(a=>a.onclick=e=>{e.preventDefault();openArt(arts.indexOf(a))});
$('.bar button').onclick=()=>openArt(active-1);$('.bar button:last-child').onclick=()=>openArt(active+1);
document.addEventListener('keydown',e=>{if(dialog.open&&arts.length&&['ArrowLeft','ArrowRight'].includes(e.key))openArt(active+(e.key==='ArrowLeft'?-1:1))})
$('.close').onclick=()=>dialog.close();dialog.onclose=()=>screenEl.replaceChildren();
if($('#play')){
$('#play').onclick=e=>{e.preventDefault();const v=document.createElement('video');v.src=e.currentTarget.href;v.playsInline=v.controls=true;screenEl.replaceChildren(v);$('.bar').hidden=true;dialog.showModal();v.play().catch(()=>{})}
}

const form=$('form');if(form){const type=form.elements.type,param=new URLSearchParams(location.search).get('type');if([...type.options].some(o=>o.value===param))type.value=param;
const refs={'268':['日丰 · 安全卫士','Rifeng · Safety Guardian'],'282':['新中式女装','Contemporary womenswear'],feast:['筷仙争鹅','Chopstick Duel']};
const ref=refs[new URLSearchParams(location.search).get('ref')];if(Array.isArray(ref)&&!form.elements.desc.value)form.elements.desc.value=(en?'Reference: ':'参考作品：')+ref[en?1:0]+'\n';
const subject=()=>type.selectedOptions[0].textContent,brief=()=>[subject(),form.elements.name.value,form.elements.email.value,form.elements.desc.value].join('\n');
form.onsubmit=e=>{e.preventDefault();location.href='mailto:'+form.dataset.mail+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(brief())};
all('[data-copy]').forEach(b=>b.onclick=async()=>{const mail=b.dataset.copy==='mail',out=$(mail?'#copied':'#formStatus'),value=mail?form.dataset.mail:brief();try{await navigator.clipboard.writeText(value);out.textContent=en?'Copied':'已复制'}catch{out.textContent=value}})}




const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const picks=all('.choices button');
picks.forEach((b,i)=>b.onclick=()=>{
picks.forEach((item,j)=>{item.setAttribute('aria-expanded',String(j===i));item.closest('article').querySelector('div').hidden=j!==i;all('.show a')[j].hidden=j!==i});
if(!reduced.matches)all('.show a')[i].firstElementChild.animate([{transform:'scale(1.09)'},{transform:'scale(1)'}],{duration:650,easing:'ease-out'})
})
if(!reduced.matches){
const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)return;
e.target.animate([{opacity:.25,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:630,easing:'cubic-bezier(.17,.7,.3,1)'});io.unobserve(e.target)}));
all('.examples,.parade,.triple article,.dept article,.films a,.ticket').forEach(el=>io.observe(el));
}
all('[data-film]').forEach(a=>a.onclick=e=>{
if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
const movie=document.createElement('video');movie.src=a.dataset.film;movie.poster=a.firstElementChild.src;movie.controls=movie.playsInline=true;
screenEl.replaceChildren(movie);$('.bar').hidden=true;dialog.showModal();movie.play().catch(()=>{})
})
if($('.sequence')){
const seq=$('.sequence'),pin=$('.pin'),pet=$('.pet'),side=all('.portrait'),posters=all('.floaters button'),pool=$('.pool div'),portal=$('.portal'),video=$('.portal video'),album=$('.album'),dots=all('.skip i'),toggle=$('#toggle');
const profiles={kaia:['KAIA','kaia','couture','frost'],miko:['MIKO','miko','room','street'],tiger:[en?'Fen Chang':'粉肠猫','tiger','kaia','frost']};
let inView=true,selected,frame=0,touch=null,paused=false,movie=false,phase=-1,raf=0,height=1,small=false;
function page(dir){
frame=(frame+dir+selected.length-1)%(selected.length-1);
let pic=$('.print img');pic.src=p+selected[frame+1]+'.webp';pic.alt=selected[0];$('.bio output').textContent=(frame+1)+' / '+(selected.length-1);
if(!reduced.matches)pic.animate([{opacity:.4,scale:.97},{opacity:1,scale:1}],{duration:330})
}
all('[data-muse]').forEach(btn=>btn.onclick=()=>{
selected=profiles[btn.dataset.muse];frame=0;$('.bio h2').textContent=selected[0];$('.bio span').textContent=btn.dataset.muse==='tiger'?(en?'Character design':'角色创作'):(en?'Digital model':'数字人模特');frame=Math.max(0,selected.indexOf(btn.querySelector('img')?.getAttribute('src')?.split('/').pop().split('.')[0])-1);page(0);album.showModal()
});
$('.exit').onclick=()=>album.close();all('[data-dir]').forEach(b=>b.onclick=()=>page(+b.dataset.dir));
album.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();page(e.key==='ArrowRight'?1:-1)}};
$('.print').ontouchstart=e=>touch=e.touches[0].clientX;
$('.print').ontouchend=e=>{if(touch===null)return;let d=e.changedTouches[0].clientX-touch;if(Math.abs(d)>40)page(d<0?1:-1);touch=null};
function media(){if(movie&&inView&&!dialog.open&&!document.hidden&&!paused&&!reduced.matches){if(!video.src)video.src=video.dataset.src;video.play().catch(()=>{})}else video.pause()}
new IntersectionObserver(([e])=>{inView=e.isIntersecting;media()},{threshold:.08}).observe(pin);
toggle.onclick=()=>{paused=!video.paused;if(!video.src)video.src=video.dataset.src;if(paused)video.pause();else video.play().catch(()=>{})};video.onplay=()=>toggle.textContent='Ⅱ';video.onpause=()=>toggle.textContent='▶';
dialog.addEventListener('close',media);$('#play').addEventListener('click',media);document.addEventListener('visibilitychange',media);
function set(node,on){node.inert=!on;node.style.pointerEvents=on?'auto':'none'}
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function draw(){
raf=0;
let progress=Math.min(2,Math.max(0,scrollY/height*2));if(reduced.matches)progress=Math.round(progress);let a=smooth(progress/.94),b=smooth((progress-1.06)/.94),k=Math.round(progress);
if(k!==phase){phase=k;dots.forEach((d,j)=>d.classList.toggle('on',j===phase));set(portal,k===2);posters.forEach(n=>set(n,k===1));side.forEach(n=>set(n,k===0));set(pet,k!==2)}
side.forEach((n,i)=>{let s=i?1:-1;n.style.transform='translate3d('+(s*a*115)+'%,'+(-10*a)+'%,0) rotateY('+(-s*a*47)+'deg) rotate('+s*a*12+'deg)';n.style.visibility=a>=1?'hidden':'visible'});
posters.forEach((el,i)=>{let s=i===0||i===3?-1:1,t=i<2?-1:1,f=smooth((progress-i*.055)/.85);el.style.visibility=f===0||b===1?'hidden':'visible';el.style.transform='translate3d('+(s*((f-1)*140+150*b))+'%,'+t*(115*(f-1)+b*82)+'%,0) rotate('+(s*t*-1*(9+50*(1-f)+32*b))+'deg) scale('+(.28+.72*f)+')'});
pool.style.transform='scale('+(.35+.65*a+b*2)+')';
pet.style.transform='translateY('+(small?-15*a*pin.clientHeight/100:0)+'px) rotate('+(360*a+b*155)+'deg) scale('+((1+a*(small?.6:.76))*(1-b))+')';pet.lastElementChild.style.opacity=Math.max(0,1-(Math.min(a,1-a)+b)*9);
portal.querySelector('a').style.opacity=clamp((b-.58)*3);
pet.style.visibility=b>.68?'hidden':'visible';
portal.style.visibility=b>0?'visible':'hidden';portal.style.clipPath=b>=1?'none':'circle('+(b*73)+'% at 50% 50%)';
if(movie!==(b>.1)){movie=b>.1;media()}
}
function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
function size(){small=innerWidth<=760;height=Math.max(1,seq.offsetHeight-pin.offsetHeight);draw()}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',size);reduced.onchange=size;size();

const seek=k=>scrollTo({top:k*height/2,behavior:reduced.matches?'instant':'smooth'});
$('.skip').onclick=()=>seek((phase+1)%3);
let prev=scrollY,timer,held=false;
function finish(){clearTimeout(timer);timer=setTimeout(()=>{if(held||reduced.matches||document.querySelector('dialog[open]')||scrollY>=height)return;
let r=2*scrollY/height;if(Math.abs(Math.round(r)-r)>.03)seek(Math.floor(r)+(r%1>(prev>0?.14:.86)?1:0))},250)}
let y=scrollY;
addEventListener('scroll',()=>{if(Math.abs(scrollY-y)>1)prev=scrollY-y;y=scrollY;finish()},{passive:true});
addEventListener('touchstart',()=>{held=true},{passive:true});for(const name of ['touchend','touchcancel'])addEventListener(name,()=>{held=false;finish()},{passive:true});
addEventListener('keydown',e=>{if(scrollY<=height&&!document.querySelector('dialog[open]')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek((phase+(e.key==='ArrowLeft'?2:1))%3)}});
for(let tile of posters){
let start,drag=false;
tile.ondragstart=e=>e.preventDefault();
tile.onpointerdown=e=>{start=[e.clientX,e.clientY];drag=false;tile.setPointerCapture(e.pointerId)};
tile.onpointermove=e=>{if(!start)return;let x=e.clientX-start[0],y=e.clientY-start[1];if(Math.hypot(x,y)>7)drag=true;if(drag){tile.style.zIndex=4;tile.style.translate=x+'px '+y+'px'}};
tile.onpointerup=tile.onpointercancel=()=>{start=null;let pos=tile.style.translate;tile.style.translate='';tile.style.zIndex='';if(drag&&!reduced.matches)tile.animate([{translate:pos},{translate:'0px 0px'}],{duration:550,easing:'cubic-bezier(.14,.96,.35,1.24)'})};
tile.addEventListener('click',e=>{if(drag&&e.detail)e.stopImmediatePropagation()},true)
}

addEventListener('pointermove',e=>{if(!reduced.matches&&e.pointerType!=='pen'){pet.style.setProperty('--x',(e.clientX/innerWidth-.5)*35+'%');pet.style.setProperty('--y',(e.clientY/innerHeight-.5)*28+'%')}});
}
