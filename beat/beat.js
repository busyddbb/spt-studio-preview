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
let who=null,idx=0,photos=[['frost','kaia','couture'],['tiger','kaia'],['room','street','miko']]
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
if($('.switch')){
let lucky=document.createElement('button');lucky.className='wild';lucky.ariaLabel=en?'Random pick':'随机选片';lucky.innerHTML=toys[1].querySelector('span').innerHTML+lucky.ariaLabel;$('.switch').before(lucky)
lucky.onclick=e=>{let options=all('.films a:not([hidden]),.art:not([hidden])');if(options.length){let pick=options[Math.floor(rand()*options.length)];burst(e.clientX,e.clientY);pick.click()}}
}
if($('.switch'))$('.switch').onclick=e=>{let alt=$('main').classList.toggle('alt');e.currentTarget.setAttribute('aria-pressed',alt);if(!slow)all('.art:not([hidden]),.films a:not([hidden])').slice(0,12).forEach((el,i)=>el.animate([{transform:'scale(.6) rotate('+((i%2?1:-1)*22)+'deg)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:i*23,fill:'backwards'}))}
if($('.lights'))$('.lights').onclick=()=>root.classList.toggle('dim')
if(!slow){
let io=new IntersectionObserver(es=>es.forEach(o=>{if(o.isIntersecting){o.target.animate([{transform:'perspective(800px) translateY(45px) rotateX(-50deg)',opacity:0},{transform:'none',opacity:1}],{duration:640,easing:'cubic-bezier(.18,.8,.26,1)'});io.unobserve(o.target)}}))
all('#work a,.features a,.dept article,.next,.services,.films a,.art').forEach(el=>io.observe(el))
}

const panels=all('.panel'),tempo=$('.tempo'),deck=$('.deck'),readKey=k=>{try{return sessionStorage.getItem('beat'+k)}catch{}},save=(k,v)=>{try{sessionStorage.setItem('beat'+k,v)}catch{}}
let selected=Number(readKey('ip')||0),paused=slow||readKey('stop')==='1'
function setIP(i,animate=true){selected=i;save('ip',i);root.dataset.ip=i;toys.forEach((t,k)=>t.setAttribute('aria-pressed',i===k));panels.forEach((el,k)=>el.classList.toggle('active',k===i));if(animate&&!paused){deck.animate([{scale:'1.14'},{scale:'1'}],{duration:380});let top=$('header');top.animate([{transform:'translateY(-12%)'},{transform:'none'}],{duration:240})}}
function sync(){root.classList.toggle('pause',paused);tempo.setAttribute('aria-pressed',!paused);tempo.ariaLabel=paused?(en?'Resume motion':'继续律动'):(en?'Pause motion':'暂停律动');save('stop',paused?'1':'0')}
setIP(selected,false);sync();tempo.onclick=()=>{paused=!paused;sync()}
toys.forEach((el,i)=>el.onclick=()=>{if(i===selected){who=i;photo(0)}else setIP(i)})
panels.forEach((el,i)=>{el.onclick=()=>{setIP(i);who=i;photo(0)};el.onpointerenter=e=>{if(e.pointerType==='mouse'&&!paused)setIP(i)}})
const tick=600,epoch=Date.now()%2400;root.style.setProperty('--delay',-epoch+'ms')
if(panels.length){let stepNo=Math.floor(Date.now()/4800);setInterval(()=>{const k=Math.floor(Date.now()/4800);if(k===stepNo)return;stepNo=k;if(!paused&&!document.hidden&&!dialog.open&&scrollY<80&&!$('.panels:hover')&&!$('.deck:hover')&&!document.querySelector('.panel:focus-visible'))setIP((selected+1)%3)},200)
let ribbon=$('.ribbon');addEventListener('scroll',()=>{if(paused)return;let t=Math.min(1,scrollY/innerHeight);panels.forEach((el,i)=>{el.style.translate='0 '+(t*(i===1?-50:42))+'%';el.style.rotate=(i-1)*t*16+'deg'});ribbon.style.transform='translateX('+(-scrollY*.33)+'px)'},{passive:true})}
document.addEventListener('click',e=>{let a=e.target.closest('a');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!a.pathname.endsWith('.html')||a.pathname===location.pathname||paused)return
e.preventDefault();const w=document.createElement('div');w.className='wipe';w.innerHTML=toys[selected].querySelector('span').innerHTML;document.body.append(w);w.animate([{transform:'translateY(105%) skewY(-5deg)'},{transform:'none'}],{duration:285,easing:'ease-in-out'});save('arrive',Date.now());setTimeout(()=>{location.href=a.href;setTimeout(()=>w.remove(),650)},280);addEventListener('pagehide',()=>w.remove(),{once:true})})
if(!paused&&Date.now()-Number(readKey('arrive'))<9000){const w=document.createElement('div');w.className='wipe';w.innerHTML=toys[selected].querySelector('span').innerHTML;document.body.append(w);w.animate([{transform:'none'},{transform:'translateY(-110%) skewY(5deg)'}],{duration:365,easing:'ease-out'}).onfinish=()=>w.remove();save('arrive',0)}

