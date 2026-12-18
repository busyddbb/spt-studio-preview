const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],en=document.documentElement.lang==='en',p=en?'../':'',dialog=$('.viewer'),screenEl=$('.screen');
const lang=$('.lang'),link=lang.href;let active=0,arts=[];
function update(){
lang.href=link+location.search+location.hash;
const hash=location.hash,items=all('.art'),product=hash==='#commerce'||items.some(i=>hash==='#'+i.id&&i.dataset.cat==='product');
if($('.tabs')){
all('.films a').forEach(i=>i.hidden=hash==='#ip'&&!i.hasAttribute('data-ip'));
items.forEach(i=>i.hidden=document.body.className==='visual'&&(i.dataset.cat==='product')!==product);all('.gallery').forEach(g=>g.hidden=!g.querySelector('.art:not([hidden])'));arts=items.filter(i=>!i.hidden);if($("output"))$("output").textContent=arts.length+(en?" IMAGES":" 张作品");
all('.tabs a').forEach(i=>{if(i.dataset.filter===(hash==='#ip'?'3':product?'2':document.body.className==='works'?'0':document.body.className==='visual'?'1':'4'))i.setAttribute('aria-current','page');else i.removeAttribute('aria-current')});
if(hash.match(/^#p\d+$/))requestAnimationFrame(()=>$(hash)?.scrollIntoView({block:'center'}));
}}
update();onhashchange=update;
function openArt(i){active=(i+arts.length)%arts.length;const a=arts[active],img=new Image;img.alt=a.ariaLabel;img.src=a.href;screenEl.replaceChildren(img);$('.bar b').textContent=(active+1)+' / '+arts.length+'  '+img.alt;if(!dialog.open)dialog.showModal()}
all('.art').forEach(a=>a.onclick=e=>{e.preventDefault();openArt(arts.indexOf(a))});
$('.bar button').onclick=()=>openArt(active-1);$('.bar button:last-child').onclick=()=>openArt(active+1);
document.addEventListener('keydown',e=>{if(dialog.open&&arts.length&&['ArrowLeft','ArrowRight'].includes(e.key))openArt(active+(e.key==='ArrowLeft'?-1:1))})
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());dialog.onclose=()=>screenEl.replaceChildren();
if($('#play')){
$('#play').onclick=e=>{e.preventDefault();const v=document.createElement('video');v.src=e.currentTarget.href;v.playsInline=v.controls=true;screenEl.replaceChildren(v);$('.bar').hidden=true;dialog.showModal();v.play().catch(()=>{})}
}
if($('.face'))onpointermove=e=>{document.body.style.setProperty('--x',(e.clientX/innerWidth-.5)*35+'%');document.body.style.setProperty('--y',(e.clientY/innerHeight-.5)*30+'%')}
const form=$('form');if(form){const type=form.elements.type,param=new URLSearchParams(location.search).get('type');if([...type.options].some(o=>o.value===param))type.value=param;
const subject=()=>type.selectedOptions[0].textContent,brief=()=>[subject(),form.elements.name.value,form.elements.email.value,form.elements.desc.value].join('\n');
form.onsubmit=e=>{e.preventDefault();location.href='mailto:'+form.dataset.mail+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(brief())};
all('[data-copy]').forEach(b=>b.onclick=async()=>{const mail=b.dataset.copy==='mail',out=$(mail?'#copied':'#formStatus'),value=mail?form.dataset.mail:brief();try{await navigator.clipboard.writeText(value);out.textContent=en?'Copied':'已复制'}catch{out.textContent=value}})}



const reduced=matchMedia('(prefers-reduced-motion: reduce)'),map=$('.map');
$('.menu').onclick=()=>{map.showModal();$('.menu').setAttribute('aria-expanded','true')};map.onclose=()=>$('.menu').setAttribute('aria-expanded','false');
if(form){$('.brief').onclick=()=>$('.sheet').showModal();if(location.search.includes('type='))$('.brief').click()}
if($('.gallery')){
all('.art').forEach(a=>{let w=parseFloat(a.style.aspectRatio)||1,box=document.createElement('div');box.style.width=Math.max(1,w)*100+'%';box.style.height=Math.max(1,1/w)*100+'%';box.append(a.firstElementChild);a.append(box)});
const slider=$('input[type=range]');if(innerWidth<700){slider.max=5;slider.value=2}
slider.oninput=()=>document.body.style.setProperty('--cols',slider.value);slider.oninput();
}
if($('.films')){
let selected;const box=$('.project');
function select(a){
if(!a||selected===a)return;selected=a;all('.films a').forEach(el=>el.setAttribute('aria-current',el===a?'true':'false'));
box.href=a.href;box.querySelector('img').src=a.querySelector('img').src;
for(let tag of ['h2','p'])box.querySelector(tag).textContent=a.querySelector(tag).textContent;
if(!reduced.matches)box.querySelector('img').animate([{transform:'scale(1.09)',opacity:.5},{transform:'scale(1)',opacity:1}],{duration:430})
}
all('.films a').forEach(a=>{a.onpointerenter=e=>{if(e.pointerType==='mouse')select(a)};a.onclick=e=>{if(a!==selected){e.preventDefault();select(a)}}});
function reset(){select($('.films a:not([hidden])'));$('.films').scrollLeft=0}
reset();addEventListener('hashchange',()=>requestAnimationFrame(reset))
}
if($('.deck')){
const slides=all('.scene'),dots=all('.steps button'),scope=$('.scope'),last=slides.length-1;
let current=-1,raf=0,step=1,stop,prev=0,dir=0;
function draw(){
raf=0;let r=Math.max(0,Math.min(last,scrollY/step)),i=Math.round(r);
if(i!==current){
current=i;$('.base code').textContent='0'+(i+1)+' / 06';
document.documentElement.style.setProperty('--acid',slides[i].style.getPropertyValue('--hue'));
dots.forEach((d,j)=>{d.setAttribute('aria-pressed',j===i);slides[j].inert=j!==i});
for(let k=i-1;k<=i+1;k++)if(slides[k])slides[k].querySelector('img').loading='eager'
}
$('.meter i').style.transform='scaleX('+((r+1)/6)+')';
slides.forEach((s,j)=>{
let d=(reduced.matches?i:r)-j;
s.hidden=d>=1||d< -1;if(s.hidden)return;
const q=Math.max(0,d),t=q*q*(3-2*q);
s.style.clipPath=q>0?'circle('+(78*(1-t))+'% at 50% 50%)':'none';
s.firstChild.style.transform='scale('+(1+.7*t+.18*Math.max(-d,0))+') rotate('+(t*7)+'deg)';
s.lastChild.style.opacity=Math.max(0,1-2.2*Math.abs(d));s.lastChild.style.transform='translateY('+(-d*90)+'px)';
})
}
function go(i){clearTimeout(stop);scrollTo({top:Math.max(0,Math.min(i,last))*step,behavior:reduced.matches?'instant':'smooth'})}
function size(){step=($('.deck').offsetHeight-$('.canvas').offsetHeight)/last;draw()}
size();addEventListener('resize',size);reduced.onchange=draw;
addEventListener('scroll',()=>{let diff=scrollY-prev;if(Math.abs(diff)>1)dir=Math.sign(diff);prev=scrollY;if(!raf)raf=requestAnimationFrame(draw);clearTimeout(stop);stop=setTimeout(()=>{let v=scrollY/step;if(Math.abs(v-Math.round(v))>.015)go(Math.round(v+dir*.39))},180)},{passive:true});
dots.forEach((d,i)=>d.onclick=()=>go(i));$('#prev').onclick=()=>go(current?current-1:last);$('#next').onclick=()=>go(current===last?0:current+1);
addEventListener('keydown',e=>{if($('dialog[open]')||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();go(current+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))});
addEventListener('pointermove',e=>{if(!reduced.matches&&e.pointerType==='mouse')scope.style.transform='translate('+((e.clientX/innerWidth-.5)*15)+'vw,'+((e.clientY/innerHeight-.5)*16)+'vh)'})
}
