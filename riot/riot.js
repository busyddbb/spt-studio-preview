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
let i=0;$('#mix').onclick=()=>{i=(i+1)%5;document.body.dataset.mix=i;const img=$('.cut img');img.src=p+['p42','p27','p22','p26','p30'][i]+'.webp';img.alt='SPT Studio / 0'+(i+1);document.body.style.setProperty('--bg',['#ff4923','#ff9ae1','#b5ff36','#fc75ce','#ffb715'][i]);if(!matchMedia('(prefers-reduced-motion:reduce)').matches){burst();img.animate([{scale:1.45},{scale:1}],{duration:500,easing:'ease-out'})}}
}
if($('.face'))onpointermove=e=>{document.body.style.setProperty('--x',(e.clientX/innerWidth-.5)*35+'%');document.body.style.setProperty('--y',(e.clientY/innerHeight-.5)*30+'%')}
const form=$('form');if(form){const type=form.elements.type,param=new URLSearchParams(location.search).get('type');if([...type.options].some(o=>o.value===param))type.value=param;
const subject=()=>type.selectedOptions[0].textContent,brief=()=>[subject(),form.elements.name.value,form.elements.email.value,form.elements.desc.value].join('\n');
form.onsubmit=e=>{e.preventDefault();location.href='mailto:'+form.dataset.mail+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(brief())};
all('[data-copy]').forEach(b=>b.onclick=async()=>{const mail=b.dataset.copy==='mail',out=$(mail?'#copied':'#formStatus'),value=mail?form.dataset.mail:brief();try{await navigator.clipboard.writeText(value);out.textContent=en?'Copied':'已复制'}catch{out.textContent=value}})}

function burst(){for(let k=0;k<18;k++){let mark=document.createElement('i');mark.textContent=['✳','✷','●','✦'][k%4];mark.style.cssText='position:absolute;left:49%;top:80%;font:900 4vw Arial;pointer-events:none;color:'+['#fff','#ff71df','#3522fc','#cbff00'][k%4];$('.poster').append(mark);let a=k*2.4;mark.animate([{transform:'scale(.1)'},{transform:'translate('+Math.sin(a)*43+'vw,'+(-39+Math.cos(a)*34)+'vh) rotate(240deg)',opacity:0}],{duration:680,easing:'ease-out'}).finished.then(()=>mark.remove())}}
