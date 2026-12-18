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

const panels=all('.panel'),tempo=$('.tempo'),deck=$('.deck'),readKey=k=>{try{return sessionStorage.getItem('trio'+k)}catch{}},save=(k,v)=>{try{sessionStorage.setItem('trio'+k,v)}catch{}}
let selected=Number(readKey('ip')||0),paused=slow||readKey('stop')==='1'
function setIP(i,animate=true){selected=i;save('ip',i);root.dataset.ip=i;toys.forEach((t,k)=>t.setAttribute('aria-pressed',i===k));panels.forEach((el,k)=>el.classList.toggle('active',k===i));if(animate&&!paused){deck.animate([{scale:'1.14'},{scale:'1'}],{duration:380});let top=$('header');top.animate([{transform:'translateY(-12%)'},{transform:'none'}],{duration:240})}}
function sync(){root.classList.toggle('pause',paused);tempo.setAttribute('aria-pressed',!paused);tempo.ariaLabel=paused?(en?'Resume motion':'继续律动'):(en?'Pause motion':'暂停律动');save('stop',paused?'1':'0')}
setIP(selected,false);sync();tempo.onclick=()=>{paused=!paused;sync()}

const targets=all('.target'),stage=$('.stage'),ribbon=$('.ribbon')
let poses=[],height=1,frame=0,lastY=scrollY
function measure(){
let w=innerWidth; height=stage?stage.offsetHeight:innerHeight
poses=toys.map((el,i)=>{let t=targets[i]?.getBoundingClientRect(),parent=el.offsetParent,xx=el.offsetLeft,yy=el.offsetTop
while(parent&&parent!==deck){xx+=parent.offsetLeft;yy+=parent.offsetTop;parent=parent.offsetParent}
let box=deck.getBoundingClientRect(),size=el.offsetWidth
return {x:t?t.left+t.width/2+scrollX-(box.left+xx+size/2):0,y:t?t.top+t.height/2+scrollY-(box.top+yy+size/2):0,s:t?targets[i].offsetWidth/size:1}})
draw()}
function draw(){
frame=0;let y=Math.max(0,scrollY),k=stage?Math.min(1,y/(height*.74)):1
let u=k*k*(3-2*k),p=1-u;deck.classList.toggle('flying',p>.02);let key=Math.min(1,k*1.65);if(stage){stage.style.setProperty('--cut',Math.sin(key*Math.PI));stage.style.setProperty('--shift',key*100+'%')}
for(let i=0;i<3;i++){let r=poses[i],wave=paused?0:Math.sin(y*.014+i*2),s=1+(r.s-1)*p
let x=r.x*p+(paused?0:(i-1)*Math.sin(k*Math.PI*2)*innerWidth*.12)
let dy=r.y*p+u*wave*5-(!paused?Math.sin(k*Math.PI)*height*(i===1?.27:.11):0)
if(!paused&&p>0){let beat=Math.pow(Math.sin(Math.PI*k),2);s*=1+beat*(i===1?.72:-.32)}let rot=[-10,4,11][i]*p+(paused?0:(i===1?-1:1)*360*u+wave*u*15)
toys[i].style.transform='translate3d('+x+'px,'+dy+'px,0) rotate('+rot+'deg) scale('+s+')'
if(targets[i])targets[i].style.setProperty('--z',p)}
if(ribbon&&!paused)ribbon.style.transform='translateX('+(-y*.35)+'px)'
if(!paused&&k===1&&Math.abs(y-lastY)>height*.7){lastY=y;let t=toys[Math.floor(y/height*1.4)%3].querySelector('img');t.animate([{transform:'none'},{transform:'translateY(-38%) scale(1.26) rotate(18deg)'},{transform:'none'}],{duration:430})}
}
measure();new ResizeObserver(measure).observe(document.body);window.addEventListener('resize',measure);document.fonts.ready.then(measure)
addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(draw)},{passive:true})
toys.forEach((el,i)=>el.onclick=e=>{let again=selected===i;setIP(i,false);if(again||deck.classList.contains('flying')){who=i;photo(0)}else if(!paused){burst(e.clientX,e.clientY,9);el.querySelector('img').animate([{transform:'rotate(-30deg)'},{transform:'rotate(360deg)'}],{duration:440})}})
tempo.onclick=()=>{paused=!paused;sync();draw()}
function flip(arrive){let w=document.createElement('div');w.className='shutter';w.ariaHidden=true;w.innerHTML=toys.map(t=>'<div>'+t.querySelector('span').innerHTML+'</div>').join('');document.body.append(w)
let axis=innerWidth<=760?'X':'Y'
for(let i=0;i<3;i++){let a=w.children[i],sign=i===1?-1:1,d=arrive?-1:1
let frames=[{transform:'translate'+axis+'('+sign*d*105+'%)'},{transform:'none'}]
a.animate(arrive?frames.reverse():frames,{duration:250,delay:45*((i+selected)%3),fill:'both',easing:'cubic-bezier(.5,0,.1,1)'});a.firstChild.animate([{transform:'rotate('+(arrive?0:155*sign)+'deg) scale('+(arrive?1:.25)+')'},{transform:arrive?'rotate('+(-155*sign)+'deg) scale(.25)':'none'}],{duration:330,fill:'both'})}
return w}
document.addEventListener('click',e=>{let a=e.target.closest('a');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!a.pathname.endsWith('.html')||a.pathname===location.pathname||paused)return
e.preventDefault();let w=flip(false);save('arrive',Date.now());setTimeout(()=>{location.href=a.href;setTimeout(()=>w.remove(),1200)},340);addEventListener('pagehide',()=>w.remove(),{once:true})})
if(!paused&&Date.now()-Number(readKey('arrive'))<9000){let w=flip(true);setTimeout(()=>w.remove(),360);save('arrive',0)}

const show=document.createElement('button');show.className='watch';show.ariaLabel=en?'Play trio':'播放角色动画';show.innerHTML='▶';deck.insertBefore(show,tempo)
const film=document.createElement('dialog');film.className='toon'
film.innerHTML='<button class="leave" aria-label="'+(en?'Close':'关闭')+'">×</button><div class="lens"><div class="rays"></div><strong></strong>'+toys.map(t=>t.querySelector('span').innerHTML).join('')+'</div><div class="scrub"><button></button><input aria-label="'+(en?'Timeline':'动画进度')+'" type="range" min="0" max="9600" value="0" step="1"><output></output></div>'
document.body.append(film)
const seek=$('.scrub input'),play=$('.scrub button'),out=$('.scrub output'),heads=all('.lens img'),label=$('.lens strong'),rays=$('.rays'),lens=$('.lens')
let time=0,playing=false,req=0,then=0,savedY=0
function scene(ms){time=Math.max(0,Math.min(9600,ms));let t=time/2400,part=Math.min(3,Math.floor(t)),q=t-part,who=(part+selected)%3,band=['#3ffff3','#ff5fad','#ddfd00','#fff'],phase=q*8*Math.PI
let text=part===3?'SPT':toys[who].ariaLabel
if(label.textContent!==text){label.textContent=text;lens.style.background=band[part];label.style.fontSize=text.length>5?'12vw':'23vw'}
rays.style.transform='rotate('+t*49+'deg) scale('+(1.1+.1*Math.cos(phase))+')'
label.style.transform='translateX('+((.5-q)*16)+'vw) skewX(-8deg)'
heads.forEach((el,i)=>{let rel=(i-who+4)%3-1,allIn=part===3,beat=Math.sin(q*Math.PI*4+i*.6),entry=Math.max(0,1-q*5)**3,exit=Math.max(0,q*5-4)**3
let x=rel*(allIn?29:42),y=allIn?Math.sin(q*6.28+i*2)*8:rel*rel*13+beat*4
let s=allIn?.55+beat*.04:rel?.32:1+.07*Math.sin(phase)+.15*exit
el.style.zIndex=rel?'1':'2';el.style.transform='translate3d('+x+'vw,'+(y+(entry-(allIn?0:exit))*84*(rel?-1:1))+'vh,0) rotate('+(rel*16+beat*9+(entry+exit)*rel*115)+'deg) scale('+s+')'})
seek.value=time;out.value=(time/1000).toFixed(1)+'s'}
function frameAt(now){if(!playing)return;scene(time+now-then);then=now;if(time>=9600)pauseFilm();else req=requestAnimationFrame(frameAt)}
function pauseFilm(){cancelAnimationFrame(req);playing=false;play.textContent=time>=9600?'↻':'▶';play.ariaLabel=en?'Play':'播放'}
function runFilm(){if(time>=9600)scene(0);playing=true;then=performance.now();play.textContent='Ⅱ';play.ariaLabel=en?'Pause':'暂停';req=requestAnimationFrame(frameAt)}
show.onclick=()=>{film.showModal();scene(0);pauseFilm();if(!paused)runFilm()}
$('.leave').onclick=()=>film.close();film.onclose=pauseFilm;play.onclick=()=>playing?pauseFilm():runFilm()
seek.oninput=()=>{pauseFilm();scene(+seek.value)}
lens.onwheel=e=>{e.preventDefault();pauseFilm();scene(time+e.deltaY*5)}
let anchor
lens.onpointerdown=e=>{lens.setPointerCapture(e.pointerId);pauseFilm();anchor=[e.clientX,e.clientY,time]}
lens.onpointermove=e=>{if(anchor)scene(anchor[2]+((e.clientX-anchor[0])/innerWidth+(anchor[1]-e.clientY)/innerHeight)*9600)}
lens.onlostpointercapture=()=>anchor=null
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseFilm()})

