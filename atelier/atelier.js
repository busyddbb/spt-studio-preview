const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],en=document.documentElement.lang==='en',p=en?'../':'',dialog=$('dialog'),screenEl=$('.screen');
const lang=$('.lang'),link=lang.href;let active=0,arts=[];
function update(){
lang.href=link+location.search+location.hash;
const hash=location.hash,items=all('.art'),product=hash==='#commerce'||items.some(i=>hash==='#'+i.id&&i.dataset.cat==='product');
if($('.tabs')){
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
const subject=()=>type.selectedOptions[0].textContent,brief=()=>[subject(),form.elements.name.value,form.elements.email.value,form.elements.desc.value].join('\n');
form.onsubmit=e=>{e.preventDefault();location.href='mailto:'+form.dataset.mail+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(brief())};
all('[data-copy]').forEach(b=>b.onclick=async()=>{const mail=b.dataset.copy==='mail',out=$(mail?'#copied':'#formStatus'),value=mail?form.dataset.mail:brief();try{await navigator.clipboard.writeText(value);out.textContent=en?'Copied':'已复制'}catch{out.textContent=value}})}



const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if($('.stage')){
let current=0,autoplay=!reduced.matches,timer,visible=true,x=null;
const slides=all('.slide'),stage=$('.stage'),control=$('.control'),auto=$('.auto');
function load(i){
const f=slides[i],img=f.firstElementChild;
if(f.dataset.fetch)return;
f.dataset.fetch='1';const full=new Image();full.alt='';full.decoding='async';full.src=img.dataset.full;
full.decode().then(()=>{full.className='hd';f.append(full);requestAnimationFrame(()=>requestAnimationFrame(()=>full.style.opacity=1))}).catch(()=>{delete f.dataset.fetch})
}
function schedule(){
clearTimeout(timer);const running=autoplay&&visible&&!document.hidden&&!dialog.open;
auto.textContent=autoplay?'Ⅱ':'▷';auto.ariaLabel=en?(autoplay?'Pause slideshow':'Play slideshow'):(autoplay?'暂停轮播':'播放轮播');
control.classList.toggle('running',running);
if(running)timer=setTimeout(()=>change(1),7500)
}
function change(d){current=(current+d+slides.length)%slides.length;load(current);slides.forEach((f,i)=>f.setAttribute('aria-hidden',i!==current));
$('.name').textContent=slides[current].dataset.name;$('.trackbar code').textContent='0'+(current+1);$('.trackbar i').style.setProperty('--page',current);
schedule()}
$('.prev').onclick=()=>change(-1);$('.nextSlide').onclick=()=>change(1);auto.onclick=()=>{autoplay=!autoplay;schedule()};
stage.onpointerdown=e=>{x=e.clientX;stage.setPointerCapture(e.pointerId)};
stage.onpointerup=e=>{if(x!==null&&Math.abs(e.clientX-x)>36)change(x>e.clientX?1:-1);x=null};stage.onpointercancel=()=>x=null;
addEventListener('keydown',e=>{if(visible&&!dialog.open&&['ArrowLeft','ArrowRight'].includes(e.key))change(e.key==='ArrowLeft'?-1:1)});
document.addEventListener('visibilitychange',schedule);dialog.addEventListener('close',schedule);$('#play').addEventListener('click',schedule);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(stage);
reduced.onchange=()=>{autoplay=!reduced.matches;schedule()};change(0)
}
if(!reduced.matches){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:800,easing:'cubic-bezier(.17,.7,.3,1)'});io.unobserve(e.target)}}));
all('.pairs a,.directory a,.dept article,.films a,.about figure,.motion').forEach(el=>io.observe(el))}
