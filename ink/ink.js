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
const toys=all('.toy'),root=document.documentElement,slow=reduced.matches,rand=Math.random
function burst(x,y,n=15){
if(slow)return
for(let i=0;i<n;i++){let c=document.createElement('span'),a=rand()*6.28,d=35+rand()*Math.min(260,innerWidth*.4)
c.className='spark';c.ariaHidden=true;c.textContent=['✦','●','✳','✸'][i%4];c.style.cssText='top:'+y+'px;left:'+x+'px;color:'+['#ff4827','#101010','#bcff37'][i%3]
document.body.append(c);c.animate([{transform:'translate(-50%,-50%) scale(0)'},{transform:'translate(-50%,-50%) scale(1)',offset:.13},{transform:'translate('+Math.cos(a)*d+'px,'+Math.sin(a)*d+'px) rotate(220deg) scale(0)'}],{duration:450+rand()*440,easing:'ease-out'}).onfinish=()=>c.remove()}}
all('.roll').forEach(r=>{let t=r.firstElementChild.cloneNode(true);t.ariaHidden=true;r.append(t)})
let who=null,idx=0,photos=[['kaia','frost','couture'],['tiger','kaia'],['miko','street','room']]
const ip=document.createElement('a');ip.className='iplink';ip.href='contact.html?type=ip';ip.textContent=en?'IP enquiries ↗':'咨询 IP 创作 ↗';dialog.append(ip);ip.hidden=true
function photo(i){let set=photos[who];idx=(i+set.length)%set.length
let im=new Image;im.src=p+set[idx]+'.webp';im.alt=toys[who].ariaLabel;screenEl.replaceChildren(im)
$('.bar b').textContent=im.alt+'　'+(idx+1)+' / '+set.length;$('.bar').hidden=ip.hidden=false
if(!dialog.open)dialog.showModal();else if(!slow)im.animate([{opacity:0,transform:'scale(.8) rotate(-9deg)'},{opacity:1,transform:'none'}],{duration:330})}
function step(dir){if(who!=null)photo(idx+dir);else if(arts.length)openArt(active+dir)}
$('.bar button').onclick=()=>step(-1);$('.bar button:last-child').onclick=()=>step(1)
dialog.addEventListener('close',()=>{ip.hidden=true;who=null})
document.addEventListener('keydown',e=>{if(who!=null&&['ArrowLeft','ArrowRight'].includes(e.key)){e.stopImmediatePropagation();step(e.key==='ArrowRight'?1:-1)}},true)
let start;screenEl.ontouchstart=e=>start=e.touches[0].clientX;screenEl.ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>42)step(Math.sign(-dx))}
toys.forEach((t,i)=>t.onclick=e=>{if(t.moved&&e.detail){t.moved=false;return};who=i;photo(0)})
let gaze=all('.iris')
document.addEventListener('pointermove',e=>{if(!slow)for(let g of gaze)g.style.transform='translate('+(e.clientX/innerWidth-.5)*9+'px,'+(e.clientY/innerHeight-.5)*10+'px)'})
document.addEventListener('pointerdown',e=>{dialog.style.setProperty('--px',e.clientX+'px');dialog.style.setProperty('--py',e.clientY+'px')})
if($('.arena')){
const a=$('.arena'),pop=$('.pop'),title=$('.hero h1'),orbit=$('.orbit')
let balls=toys.map((el,i)=>({el,i,x:0,y:0,vx:0,vy:0,rot:0,hold:false})),until=0,last=0,frame=0,scroll=0,unit=1
function measure(){for(let b of balls){let el=b.el,c=el.parentNode;b.cx=(a.clientWidth-c.offsetWidth)/2+el.offsetLeft+el.offsetWidth/2;b.cy=c.offsetTop-c.offsetHeight/2+el.offsetTop+el.offsetHeight/2;b.r=el.offsetWidth*.425;b.x=b.y=b.vx=b.vy=0}unit=a.clientWidth;paint()}
function paint(){scroll=slow?0:Math.min(1,scrollY/Math.max(400,innerHeight*.86));title.style.transform='translateY('+scroll*85+'%) scaleY('+(1-scroll*.86)+')';orbit.style.transform='rotate('+(-8+scroll*166)+'deg) scale('+(1+scroll)+')';pop.style.transform='rotate('+scroll*330+'deg) scale('+(1+scroll*3.8)+')'
for(let b of balls){let k=b.i-1;b.el.style.transform='translate3d('+(b.x+k*unit*scroll*.65)+'px,'+(b.y+scroll*innerHeight*(k?.11:.19))+'px,0) rotate('+(b.rot+12*k+scroll*(k||1)*320)+'deg) scale('+(1-scroll*.5)+')'}}
function run(ms){let dt=Math.min(1.65,(ms-last)/16.667)||1;last=ms;let loose=ms<until
for(let b of balls){if(b.hold)continue
let f=loose?.996:.81,force=loose?0:.037
b.vx=(b.vx-b.x*force*dt)*f**dt;b.vy=(b.vy-b.y*force*dt)*f**dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot=loose?b.rot+b.vx*.54*dt: b.rot*.82**dt
if(loose){
for(let axis of ['x','y']){let v='v'+axis,o=b['c'+axis],limit=axis==='x'?unit:a.clientHeight,pos=b[axis]+o
if(pos<b.r||pos>limit-b.r){b[v]*=-1;b[axis]=Math.max(b.r,Math.min(limit-b.r,pos))-o}}}}
for(let b of balls)for(let c of balls)if(b.i<c.i&&(loose||b.hold||c.hold)){
let x=c.cx+c.x-b.cx-b.x,y=c.cy+c.y-b.cy-b.y,d=Math.hypot(x,y)||1,h=b.r+c.r-d
if(h>0){x/=d;y/=d;let k=Math.min(25,Math.max(2,(b.vx-c.vx)*x+(b.vy-c.vy)*y));for(let [o,s] of [[b,-1],[c,1]])if(!o.hold){o.x+=x*h*s*.5;o.y+=y*h*s*.5;o.vx+=k*x*s;o.vy+=k*y*s}}}
paint();if(loose||balls.some(b=>b.hold||Math.abs(b.x)+Math.abs(b.y)+Math.abs(b.rot)+Math.abs(b.vx)+Math.abs(b.vy)>.25))frame=requestAnimationFrame(run);else frame=0}
function go(){if(!frame)frame=requestAnimationFrame(run)}
new ResizeObserver(measure).observe(a);measure()
for(let b of balls){const el=b.el;let x,y,sx,sy
el.onpointerdown=e=>{el.moved=false;el.setPointerCapture(e.pointerId);b.hold=true;sx=x=e.clientX;sy=y=e.clientY;b.vx=b.vy=0;go()}
el.onpointermove=e=>{if(!b.hold)return;if(Math.hypot(e.clientX-sx,e.clientY-sy)>7)el.moved=true
let dx=e.clientX-x,dy=e.clientY-y;b.x+=dx;b.y+=dy;b.vx=Math.max(-26,Math.min(26,dx));b.vy=Math.max(-26,Math.min(26,dy));if(el.moved&&!slow&&Math.abs(dx)+Math.abs(dy)>6&&performance.now()-(b.stamp||0)>78){b.stamp=performance.now();let mark=document.createElement('div');mark.style.cssText='position:fixed;width:45px;top:'+y+'px;left:'+x+'px;pointer-events:none;z-index:5';mark.innerHTML=el.querySelector('span').innerHTML;mark.ariaHidden=true;document.body.append(mark);mark.animate([{transform:'translate(-50%,-50%) rotate('+rand()*120+'deg)',opacity:.75},{transform:'translate(-50%,80%) scale(0) rotate(-110deg)',opacity:0}],{duration:480}).onfinish=()=>mark.remove()}
b.rot+=dx*.3;x=e.clientX;y=e.clientY}
el.onpointercancel=el.onlostpointercapture=()=>{b.hold=false;if(el.moved&&!slow){until=performance.now()+830;burst(x,y);go()}}}
$('.mix').onclick=e=>{if(slow){balls.forEach(b=>b.el.querySelector('span').style.transform='rotate('+(rand()-.5)*48+'deg)');return}
burst(innerWidth/2,innerHeight*.65,32);until=performance.now()+1550;for(let b of balls){let ang=rand()*6.28;b.vx=Math.cos(ang)*unit*.023;b.vy=Math.sin(ang)*a.clientHeight*.053;b.rot=rand()*100-50}go()}
const ribbon=$('.ribbon');addEventListener('scroll',()=>{paint();if(!slow)ribbon.style.transform='translateX('+(-scrollY*.37)+'px)'},{passive:true})
}
if($('.switch')){
let lucky=document.createElement('button');lucky.className='wild';lucky.ariaLabel=en?'Random pick':'随机选片';lucky.innerHTML=toys[1].querySelector('span').innerHTML+lucky.ariaLabel;$('.switch').before(lucky)
lucky.onclick=e=>{let options=all('.films a:not([hidden]),.art:not([hidden])');if(options.length){let pick=options[Math.floor(rand()*options.length)];burst(e.clientX,e.clientY);pick.click()}}
}
if($('.switch'))$('.switch').onclick=e=>{let alt=$('main').classList.toggle('alt');e.currentTarget.setAttribute('aria-pressed',alt);if(!slow)all('.art:not([hidden]),.films a:not([hidden])').slice(0,12).forEach((el,i)=>el.animate([{transform:'scale(.6) rotate('+((i%2?1:-1)*22)+'deg)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:i*23,fill:'backwards'}))}
if($('.lights'))$('.lights').onclick=()=>root.classList.toggle('dim')
if(!slow){
let io=new IntersectionObserver(es=>es.forEach(o=>{if(o.isIntersecting){o.target.animate([{transform:'perspective(800px) translateY(45px) rotateX(-50deg)',opacity:0},{transform:'none',opacity:1}],{duration:640,easing:'cubic-bezier(.18,.8,.26,1)'});io.unobserve(o.target)}}))
all('#work a,.features a,.dept article,.next,.services,.films a,.art').forEach(el=>io.observe(el))
document.addEventListener('click',e=>{let l=e.target.closest('a');if(!l||e.defaultPrevented||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||!l.href.startsWith('http')&&!l.href.startsWith('file')||!l.pathname.endsWith('.html')||l.pathname===location.pathname)return
e.preventDefault();let wipe=document.createElement('div');wipe.style.cssText='position:fixed;inset:0;z-index:300;background:#ff4827;display:grid;place-items:center';wipe.innerHTML=toys[Math.floor(rand()*3)].querySelector('span').innerHTML;wipe.firstChild.style.width='min(50vw,42vh)';document.body.append(wipe);wipe.animate([{clipPath:'circle(0 at '+e.clientX+'px '+e.clientY+'px)'},{clipPath:'circle(145% at '+e.clientX+'px '+e.clientY+'px)'}],{duration:310,easing:'ease-in'});setTimeout(()=>{location.href=l.href;setTimeout(()=>wipe.remove(),800)},315);addEventListener('pagehide',()=>wipe.remove(),{once:true})})
}
all('[data-copy]').forEach(btn=>btn.addEventListener('click',e=>burst(e.clientX,e.clientY)))
if(!slow){
all('.arena .toy').forEach((el,i)=>{el.querySelector('span').animate([{transform:'translateY(95%) scale(.08) rotate('+(i-1)*-165+'deg)'},{transform:'translateY(-6%) scale(1.07)',offset:.72},{transform:'none'}],{duration:620,delay:i*70,easing:'cubic-bezier(.23,.71,.36,1)',fill:'backwards'})})
all('.features a,.about img,.films a,.dept article>img').forEach(el=>{el.onpointermove=e=>{if(e.pointerType==='touch')return;let r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.rotate=(-x*8)+'deg';el.style.translate=x*13+'px '+y*12+'px'};el.onpointerleave=()=>{el.style.rotate='';el.style.translate=''}})
}
