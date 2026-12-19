(()=>{
const list=s=>Array.from(document.querySelectorAll(s)),press=(a,i)=>a.forEach((b,n)=>b.setAttribute('aria-pressed',n===i)),bound=(x,m=0,M=1)=>Math.max(m,Math.min(M,x))
const ranges=list('.range button'),metrics=list('.metrics button'),plot=$('.plot'),probe=$('.probe'),light=()=>!root.classList.contains('off')
let period=7,mode=0,at=6,values,prev,Y,played=false,tween=0
const data=Array.from({length:60},(_,i)=>{
const views=Math.round(6300+i*172+1700*Math.sin(i*1.28)+2380*Math.cos(i*.58)+((i*919)%2713)+3800*(i%9===4))
return [views,Math.round(views*(.065+.021*Math.cos(i*2.4))),Math.round(530+1.75*i+65*Math.sin(i*.72)+39*Math.cos(i*1.8))/10]
})
const format=(v,m)=>m===2?v.toFixed(1)+'%':Math.round(v).toLocaleString('en-US')
const date=i=>(en?'Day ':'第 ')+(i+1)+(en?'':' 天')
function point(n){
at=bound(n,0,period-1);let x=at/(period-1)
probe.style.left=(x*100)+'%';probe.style.setProperty('--py',Y(values[at])/248*100+'%');probe.classList.toggle('edge',x>.55)
probe.lastChild.textContent=date(at)+'  ·  '+format(values[at],mode)
plot.setAttribute('aria-valuenow',at+1);plot.setAttribute('aria-valuetext',probe.lastChild.textContent)
}
function graph(motion=true){
press(ranges,[7,14,30].indexOf(period));press(metrics,mode)
let totals=[]
metrics.forEach((b,k)=>{
let total=a=>a.reduce((s,row)=>s+row[k]*(k===2?row[0]:1),0)/(k===2?a.reduce((s,row)=>s+row[0],0):1)
let cur=total(data.slice(-period)),before=total(data.slice(-2*period,-period)),d=(cur/before-1)*100
totals.push(cur);let el=b.lastChild;el.textContent=(d>=0?'↗ +':'↘ ')+d.toFixed(1)+'%';el.classList.toggle('minus',d<0)
})
cancelAnimationFrame(tween)
const begin=performance.now(),dur=motion&&light()?780:0
function count(now){let t=dur?bound((now-begin)/dur):1;metrics.forEach((b,i)=>b.querySelector('output').textContent=format(totals[i]*(1-(1-t)**3),i));if(t<1)tween=requestAnimationFrame(count)}
count(begin)
values=data.slice(-period).map(r=>r[mode]);prev=data.slice(-period*2,-period).map(r=>r[mode])
let max=Math.max(...prev,...values),min=Math.min(...prev,...values)
Y=v=>211-(v-min)/(max-min)*159
let X=i=>i*900/(period-1)
function curve(a){return a.map((v,i)=>i?'C'+(X(i)-X(.5))+' '+Y(a[i-1])+' '+(X(i)-X(.5))+' '+Y(v)+' '+X(i)+' '+Y(v):'M0 '+Y(v)).join(' ')}
$('.columns').innerHTML=values.map((v,i)=>'<rect x="'+(X(i)-3)+'" y="'+Y(v)+'" width="6" height="'+(234-Y(v))+'" rx="3" fill="#e3ceff22"/>').join('')
$('.trend').setAttribute('d',curve(values));$('.area').setAttribute('d',curve(values)+' L900 248H0Z');$('.prior').setAttribute('d',curve(prev))
if(motion&&light())$('.trend').animate([{strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}],{duration:850,easing:'ease-out'})
$('.days').innerHTML=Array.from({length:innerWidth<600?4:7},(_,i)=>'<span>'+date(Math.round((period-1)*i/(innerWidth<600?3:6)))+'</span>').join('')
plot.setAttribute('aria-valuemax',period);point(period-1);window.dispatchEvent(new CustomEvent("studio-data",{detail:values}))
}
ranges.forEach(b=>b.onclick=()=>{period=+b.dataset.range;graph()})
metrics.forEach((b,i)=>b.onclick=()=>{mode=i;graph()})
plot.onpointermove=plot.onpointerdown=e=>{let r=plot.getBoundingClientRect();point(Math.round((e.clientX-r.left)/r.width*(period-1)))}
plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();point(e.key==='Home'?0:e.key==='End'?period-1:at+(e.key==='ArrowRight'?1:-1))}}
langBtn.addEventListener('click',()=>graph(false));graph(false)
let io=new IntersectionObserver(([e])=>{if(e.isIntersecting&&!played){played=true;graph();io.disconnect()}},{threshold:.27});io.observe($('.analytics'))
const scrollers=list('#works,#studio,#tools,#contact'),pieces=list('.piece,.photos img,#visual'),progress=$('#progress'),drift=$('#drift div')
let pending=false
function move(){
pending=false
const vh=innerHeight,y=scrollY
let turns=scrollers.map(el=>bound(1-el.getBoundingClientRect().top/vh)),a=$('#drift').getBoundingClientRect(),frames=pieces.map(el=>el.getBoundingClientRect())
window.spSequence?.(vh,y,light());let dive=light()?bound(y/vh):0
if(y<vh*1.15||!light()){
let style=$('#top').style;style.setProperty('--sink',(dive*vh*.24)+'px');style.setProperty('--zoom',1+dive*.38);style.setProperty('--shade',bound(dive*1.33));style.setProperty('--tip',1-bound(dive*3.65))
}
progress.style.transform='scaleX('+bound(y/(document.documentElement.scrollHeight-vh))+')'
drift.style.transform='translate3d('+(-1-(1-a.top/vh)*41)+'vw,0,0)'
scrollers.forEach((el,i)=>el.style.setProperty('--enter',light()?bound(turns[i]*1.85):1))
pieces.forEach((el,i)=>{let r=frames[i];if(!r.width||r.top>vh+55||r.bottom<-55)return;let v=light()?bound((vh-r.top)/(vh+r.height)):.5;el.style.setProperty('--pan',(v-.5)*12+'%');el.style.setProperty('--reveal',light()?bound((vh-r.top)/Math.min(r.height*.88,vh*.43)):1)})
}
function refresh(){if(!pending){pending=true;requestAnimationFrame(move)}}
addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh)
new ResizeObserver(refresh).observe($('#depth'));document.addEventListener('click',refresh);move()
let origin
document.addEventListener('click',e=>{let a=e.target.closest('.piece,#watch');origin=a?(a.closest('#visual')||(a.offsetWidth?a:$('#deck'))):null},true)
const dlg=$('dialog')
new MutationObserver(()=>{if(!dlg.open||!light()||!origin)return;let a=origin.getBoundingClientRect(),b=dlg.getBoundingClientRect()
dlg.animate([{transform:'translate('+(a.left+a.width/2-b.left-b.width/2)+'px,'+(a.top+a.height/2-b.top-b.height/2)+'px) scale('+a.width/b.width+','+a.height/b.height+')',opacity:.45},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.16,.78,.18,1)'})}).observe(dlg,{attributes:true,attributeFilter:['open']})
$('#share').onclick=async()=>{
const url=location.protocol==='file:'?'https://busyddbb.github.io/spt-studio-preview/violet-tide/':location.href.split('#')[0]
try{if(navigator.share)await navigator.share({title:'SPT Studio',url});else{await navigator.clipboard.writeText(url);feedback.textContent=en?'Site link copied':'网站链接已复制'}}catch(e){if(e.name!=='AbortError')feedback.textContent=url}}
})()

;(()=>{
function updateMeta(){
 const url='https://busyddbb.github.io/spt-studio-preview/violet-tide/'+(en?'en':'index')+'.html'
 document.querySelector('link[rel=canonical]').href=url
 for(let [key,value] of [['url',url],['title',document.title],['description',document.querySelector('meta[name=description]').content]])document.querySelector('meta[property="og:'+key+'"]').content=value
 const schema=document.querySelector('script[type="application/ld+json"]'),data=JSON.parse(schema.textContent),page=data['@graph'][2]
 Object.assign(page,{name:document.title,inLanguage:en?'en':'zh-CN',url,description:document.querySelector('meta[name=description]').content})
 document.querySelectorAll('.piece').forEach((el,i)=>{const name=el.querySelector('.cap span').textContent;el.querySelector('img').alt=name;page.mainEntity.itemListElement[i].item.name=name})
 schema.textContent=JSON.stringify(data)
}
langBtn.addEventListener('click',updateMeta);updateMeta()
})()
