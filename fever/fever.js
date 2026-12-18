const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],en=document.documentElement.lang==='en',p=en?'../':'',dialog=$('dialog'),screenEl=$('.screen');
const lang=$('.lang'),link=lang.href;let active=0,arts=[];
function update(){
lang.href=link+location.search+location.hash;
const hash=location.hash,items=all('.art'),product=hash==='#commerce'||items.some(i=>hash==='#'+i.id&&i.dataset.cat==='product');
if($('.tabs')){
all('.films a').forEach(i=>i.hidden=hash==='#ip'&&!i.hasAttribute('data-ip'));
items.forEach(i=>i.hidden=document.body.className==='visual'&&(i.dataset.cat==='product')!==product);arts=items.filter(i=>!i.hidden);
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
if($('.face'))onpointermove=e=>{document.body.style.setProperty('--x',(e.clientX/innerWidth-.5)*35+'%');document.body.style.setProperty('--y',(e.clientY/innerHeight-.5)*30+'%')}
const form=$('form');if(form){const type=form.elements.type,param=new URLSearchParams(location.search).get('type');if([...type.options].some(o=>o.value===param))type.value=param;
const subject=()=>type.selectedOptions[0].textContent,brief=()=>[subject(),form.elements.name.value,form.elements.email.value,form.elements.desc.value].join('\n');
form.onsubmit=e=>{e.preventDefault();location.href='mailto:'+form.dataset.mail+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(brief())};
all('[data-copy]').forEach(b=>b.onclick=async()=>{const mail=b.dataset.copy==='mail',out=$(mail?'#copied':'#formStatus'),value=mail?form.dataset.mail:brief();try{await navigator.clipboard.writeText(value);out.textContent=en?'Copied':'已复制'}catch{out.textContent=value}})}


const reduced=matchMedia('(prefers-reduced-motion:reduce)'),clamp=x=>Math.max(0,Math.min(1,x)),run=$('.run'),rail=$('#rail'),row=$('.row'),frames=all('.stack figure'),btns=all('.controls button'),video=$('.cinema video');
let selected=-1,manual=0,raf=0,range=0,distance=0,slide=0,railStart=0,filmStart=0,motionOff=false;
let prevY=scrollY,velocity=0,header=$('header'),looks=all('.look');
function scene(){
raf=0;if(!run)return;
let y=scrollY,r=reduced.matches?manual:Math.min(2,2*y/range),k=Math.min(2,Math.floor(r+.54));
if(!reduced.matches){
let diff=y-prevY;prevY=y;
if(y<75||diff<-2)header.classList.remove('away');else if(diff>2)header.classList.add('away');
header.classList.toggle('dark',y>range+30);
velocity=velocity*.82+Math.max(-8,Math.min(8,diff*.11))*.18;
if(Math.abs(velocity)>.04)request();else velocity=0;
}
if(y<range+innerHeight*1.1||reduced.matches){
if(k!==selected){selected=k;run.dataset.scene=k;$('.issue>div').textContent='SPT STUDIO　 /　 '+['PORTRAIT','FASHION','DIGITAL'][k];$('.edition b').textContent='0'+(k+1);btns.forEach((b,i)=>b.setAttribute('aria-pressed',i===k))}
frames.forEach((f,i)=>{
let v=r-i,z=clamp(v),under=clamp(-v),e=z*z*(3-2*z);
f.style.visibility=v>=1?'hidden':'visible';
f.style.transform='translate3d('+(under*5+e*48)+'%,'+(under*1-e*154)+'%,0) rotate('+(5-under*13+e*38)+'deg) scale('+(1-under*.05)+')';
f.firstChild.style.transform='scale('+(1+under*.14+z*.08)+')';
});
$('.issue').style.transform='translateX('+(-3*Math.sin(Math.PI*r))+'vw)';
$('.flare').style.transform='rotate('+r*135+'deg)';
}
if(!reduced.matches){
let progress=clamp((y-railStart)/slide);
row.style.transform='translate3d('+(-progress*distance)+'px,0,0) skewX('+(-velocity)+'deg)';
if(y>railStart-innerHeight&&y<railStart+slide+innerHeight)looks.forEach((el,i)=>{let dx=clamp(progress*1.65-i*.18);el.style.transform='translateY('+((dx-.5)*(i%2?-16:16))+'vh) rotate('+((dx-.5)*10)+'deg)'});
video.style.transform='scale('+(1.28-.28*clamp((y-filmStart+innerHeight)/innerHeight))+')'
}}
function request(){if(!raf)raf=requestAnimationFrame(scene)}
function measure(){if(!run)return;
range=Math.max(1,run.offsetHeight-run.firstChild.offsetHeight);
distance=Math.max(0,row.scrollWidth-innerWidth);rail.style.setProperty('--travel',distance+'px');slide=Math.max(1,rail.offsetHeight-rail.firstChild.offsetHeight);railStart=rail.offsetTop;filmStart=video.parentNode.offsetTop;
if(reduced.matches){row.style.transform='';all('.look').forEach(a=>a.style.transform='');video.style.transform=''}request()}
if(run){
btns.forEach((b,i)=>b.onclick=()=>{manual=i;if(!reduced.matches)scrollTo({top:range*i/2,behavior:'smooth'});request()});
all('.look').forEach((a,i)=>a.onfocus=()=>{if(!reduced.matches&&a.matches(':focus-visible'))scrollTo({top:railStart+slide*clamp((a.offsetLeft+a.offsetWidth/2-innerWidth/2)/distance)})});
addEventListener('scroll',request,{passive:true});addEventListener('resize',measure);document.fonts.ready.then(measure);reduced.onchange=measure;measure();
const play=()=>{if(!video.src)video.src=video.dataset.src;video.play().catch(()=>{})};
video.onplay=()=>$('.pause').textContent='Ⅱ';video.onpause=()=>$('.pause').textContent='▶';
$('.pause').onclick=()=>{motionOff=!video.paused;if(motionOff)video.pause();else play()};
new IntersectionObserver(([entry])=>{if(entry.isIntersecting){if(!motionOff&&!reduced.matches)play()}else video.pause()},{threshold:.14}).observe(video)}
if(!reduced.matches){
const io=new IntersectionObserver(list=>list.forEach(e=>{if(e.isIntersecting){e.target.animate([{opacity:0,transform:'translateY(56px) rotate(2deg)'},{opacity:1,transform:'none'}],{duration:700,easing:'cubic-bezier(.18,.8,.22,1)'});io.unobserve(e.target)}}));
all('.indexlist a,.films a,.dept article,.art,.ticket,.mail form,.title h1,.about figure').forEach(a=>io.observe(a))}

