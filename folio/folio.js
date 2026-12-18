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
const refs={"267":["母女的淋浴时光","A Mother and Daughter’s Duet"],"268":["安全卫士","Safety Guardian"],"269":["巧娘 · 上集","Qiaoniang, Part One"],"270":["从渔火到世界之城","From Fishing Village to Global City"],"271":["管道里的古装喜剧","A Plumbing Tale"],"272":["致敬经典名场面","A Nod to the Classics"],"282":["新中式女装","Contemporary Chinese Fashion"],"343":["巧娘 · 下集","Qiaoniang, Part Two"],"detour":["你管这叫顺路？","On Your Way, Really?"],"feast":["筷仙争鹅","Chopstick Duel"],"miss-me":["Miss Me?","Miss Me?"],"vow":["先退婚，再心动","A Change of Heart"],'268':['日丰 · 安全卫士','Rifeng · Safety Guardian'],'282':['新中式女装','Contemporary womenswear'],feast:['筷仙争鹅','Chopstick Duel']};
const ref=refs[new URLSearchParams(location.search).get('ref')];if(Array.isArray(ref)&&!form.elements.desc.value)form.elements.desc.value=(en?'Reference: ':'参考作品：')+ref[en?1:0]+'\n';
const subject=()=>type.selectedOptions[0].textContent,brief=()=>[subject(),form.elements.name.value,form.elements.email.value,form.elements.desc.value].join('\n');
form.onsubmit=e=>{e.preventDefault();location.href='mailto:'+form.dataset.mail+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(brief())};
all('[data-copy]').forEach(b=>b.onclick=async()=>{const mail=b.dataset.copy==='mail',out=$(mail?'#copied':'#formStatus'),value=mail?form.dataset.mail:brief();try{await navigator.clipboard.writeText(value);out.textContent=en?'Copied':'已复制'}catch{out.textContent=value}})}




const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const root=document.documentElement,slow=reduced.matches,rand=Math.random
function burst(x,y,n=15){
if(slow)return
for(let i=0;i<n;i++){let c=document.createElement('span'),a=rand()*6.28,d=35+rand()*Math.min(260,innerWidth*.4)
c.className='spark';c.ariaHidden=true;c.textContent=['✦','●','✳','✸'][i%4];c.style.cssText='top:'+y+'px;left:'+x+'px;color:'+['#ff4827','#101010','#efb04d'][i%3]
document.body.append(c);c.animate([{transform:'translate(-50%,-50%) scale(0)'},{transform:'translate(-50%,-50%) scale(1)',offset:.13},{transform:'translate('+Math.cos(a)*d+'px,'+Math.sin(a)*d+'px) rotate(220deg) scale(0)'}],{duration:450+rand()*440,easing:'ease-out'}).onfinish=()=>c.remove()}}
all('.roll').forEach(r=>{let t=r.firstElementChild.cloneNode(true);t.ariaHidden=true;r.append(t)})
const step=d=>openArt(active+d);let start;screenEl.ontouchstart=e=>start=e.touches[0].clientX;screenEl.ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(arts.length&&Math.abs(dx)>42)step(Math.sign(-dx))}
if($('.switch')){
let lucky=document.createElement('button');lucky.className='wild';lucky.ariaLabel=en?'Random pick':'随机选片';lucky.innerHTML='<img alt="" src="'+p+'fenchang.svg">'+lucky.ariaLabel;$('.switch').before(lucky)
lucky.onclick=e=>{let options=all('.films a:not([hidden]),.art:not([hidden])');if(options.length){let pick=options[Math.floor(rand()*options.length)];burst(e.clientX,e.clientY);pick.click()}}
}
if($('.switch'))$('.switch').onclick=e=>{let alt=$('main').classList.toggle('alt');e.currentTarget.setAttribute('aria-pressed',alt);if(!slow)all('.art:not([hidden]),.films a:not([hidden])').slice(0,12).forEach((el,i)=>el.animate([{transform:'scale(.6) rotate('+((i%2?1:-1)*22)+'deg)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:i*23,fill:'backwards'}))}
if($('.lights'))$('.lights').onclick=()=>root.classList.toggle('dim')
if(!slow){
let io=new IntersectionObserver(es=>es.forEach(o=>{if(o.isIntersecting){o.target.animate([{transform:'perspective(800px) translateY(45px) rotateX(-50deg)',opacity:0},{transform:'none',opacity:1}],{duration:640,easing:'cubic-bezier(.18,.8,.26,1)'});io.unobserve(o.target)}}))
all('#work a,.features a,.dept article,.next,.services,.films a,.art').forEach(el=>io.observe(el))
}


const strip=$('.strip')
if(strip){
const turn=all('.turn button'),pic=$('.turn img'),tiles=all('.strip a')
function move(d){let max=strip.scrollWidth-strip.clientWidth,offsets=tiles.map(t=>Math.min(max,t.offsetLeft-tiles[0].offsetLeft)),x=strip.scrollLeft
let left=d>0?(offsets.find(v=>v>x+3)??0):(offsets.reverse().find(v=>v<x-3)??max)
strip.scrollTo({left,behavior:slow?'instant':'smooth'})
if(!slow)pic.animate([{transform:'none'},{transform:'translateY(-11px) rotate('+12*d+'deg)'},{transform:'none'}],{duration:420})}
turn.forEach((b,i)=>b.onclick=()=>move(i?1:-1))
strip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}}
}
if($('.niko')){
const notify=new MutationObserver(()=>{if(!slow&&['Copied','已复制'].includes($('#copied').textContent)){
$('.niko img').animate([{transform:'none'},{transform:'translateY(-9px) rotate(-10deg)'},{transform:'none'}],{duration:600})
$('.niko i').animate([{opacity:0,transform:'translateY(18px) scale(0)'},{opacity:1,transform:'translateY(-6px) scale(1.15) rotate(45deg)',offset:.4},{opacity:0,transform:'translateY(-30px) rotate(90deg)'}],{duration:1400})}})
notify.observe($('#copied'),{childList:true,subtree:true,characterData:true})}

if(location.hash.match(/^#p(78|83|30|92)$/)&&document.referrer.includes('/folio/')&&!location.search){const a=$(location.hash);if(a&&arts.includes(a)&&new URL(document.referrer).pathname.match(/\/(index.html)?$/))openArt(arts.indexOf(a))}

