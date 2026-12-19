(()=>{
const all=s=>Array.from(document.querySelectorAll(s)),pick=(a,k)=>a.forEach((b,i)=>b.setAttribute('aria-pressed',i===k))
const tabs=all('.switch button'),grids=all('.grid'),expand=$('#expand'),dialog=$('dialog'),stage=$('.stage'),select=$('#contact select')
let group=0,index=0,day=0,oldFocus
function label(){expand.textContent=grids[group].classList.contains('all')?(en?'Show less −':'收起作品 −'):(en?'Show all':'全部作品')+'  '+grids[group].children.length+' ＋'}
function show(g){group=g;pick(tabs,g);grids.forEach((grid,i)=>grid.hidden=i!==g);label();window.refreshDeck?.()}
tabs.forEach((b,i)=>b.onclick=()=>show(i))
expand.onclick=()=>{if(!grids[group].classList.toggle('all'))$('.switch').scrollIntoView({block:'start'});label()}
function play(n){
let list=grids[group].children;index=(n+list.length)%list.length
let b=list[index],s=b.dataset.src,name=b.querySelector('.cap span').textContent
let node=document.createElement(s?'video':'img')
if(s){node.controls=true;node.playsInline=true;node.poster=b.querySelector('img').src;node.autoplay=true;node.setAttribute('aria-label',name)}
else node.alt=name
node.src=s||b.querySelector('img').src;stage.replaceChildren(node)
$('.controls span').textContent=name+'　'+(index+1)+' / '+list.length
if(!dialog.open)dialog.showModal()
}
all('.piece').forEach(b=>b.onclick=e=>{e.preventDefault();oldFocus=b.offsetWidth?b:document.activeElement;play(+b.dataset.i)})
$('#prev').onclick=()=>play(index-1);$('#next').onclick=()=>play(index+1)
$('#close').onclick=()=>dialog.close();dialog.onclose=()=>{stage.replaceChildren();(oldFocus?.offsetWidth?oldFocus:$('#deck'))?.focus({preventScroll:true})}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
dialog.onkeydown=e=>{if(!dialog.classList.contains('reel')&&e.target.tagName!=='VIDEO'){if(e.key==='ArrowRight')play(index+1);if(e.key==='ArrowLeft')play(index-1)}}
const watch=$('#watch')
watch.onclick=()=>{
const v=document.createElement('video');v.controls=true;v.playsInline=true;v.autoplay=true;v.src='reel.mp4';stage.replaceChildren(v)
oldFocus=watch;dialog.classList.add('reel');dialog.showModal()
}
dialog.addEventListener('close',()=>dialog.classList.remove('reel'))
all('.rows details').forEach((d,i)=>{
d.ontoggle=()=>{if(d.open)watch.hidden=i!==0;if(d.open)$('#visual img').src=d.dataset.image+(i===2?'.png':'.webp')}
d.querySelector('a').onclick=()=>{show(i===5?2:0);select.selectedIndex=i;draft()}
})
$('.course a').onclick=()=>{select.selectedIndex=7;draft()}
const shots=all('.shots button'),week=all('.week button')
shots.forEach((b,i)=>b.onclick=()=>{pick(shots,i);$('#monitor img').src=b.querySelector('img').src})
function schedule(i){
day=i;pick(week,i)
let items=en?['New collection','Studio diary','Product close-up','Film trailer','Behind the scenes','Workshop notes','Weekly highlights']:['新品系列','工作室日记','产品特写','短片预告','拍摄花絮','课堂笔记','本周精选']
$('.agenda').innerHTML=['10:00','14:30','19:00'].map((h,j)=>'<div><time>'+h+'</time><i></i>'+items[(i+3*j)%7]+'</div>').join('')
}
week.forEach((b,i)=>b.onclick=()=>schedule(i))
function draft(){
const name=select.selectedOptions[0].textContent
mail.href='mailto:624392027@qq.com?subject='+encodeURIComponent(name+(en?' · Project enquiry':' · 项目咨询'))+'&body='+encodeURIComponent(name+'\n\n'+(en?'Project goals\n\nPlatforms\n\nDeliverables\n\nTimeline\n':'项目目标\n\n发布平台\n\n交付内容\n\n时间安排\n'))
}
select.onchange=draft
function update(){label();schedule(day);draft();document.querySelector('meta[name=description]').content=en?'SPT Studio in Guangzhou. Browse films, AI imagery, e-commerce photography, web design, creative tools and workshops.':'广州土司新媒体 SPT Studio，十余年视觉创作。浏览商业影片、AI 电影、电商视觉作品，了解网站设计、Agent 工作流、内容运营及实战培训。'}
langBtn.addEventListener('click',update);update()
})()
