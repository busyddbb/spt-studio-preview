(()=>{
const items=[],q=s=>[...document.querySelectorAll(s)],add=(s,kind,stagger=0)=>q(s).forEach((el,i)=>items.push({el,kind,i:i%3,delay:(i%3)*stagger,dy:0}))
for(const h of q('#depth h2')){
const line=document.createElement('span')
line.className='scene-line';line.append(...h.childNodes);h.append(line)
}
add('.scene-line','title')
add('#works,#studio','sheet')
add('#visual','wipe')
add('.analytics','panel')
add('#contact','footer')
add('#services .rows details,#faq details','row',.02)
add('#works .piece','art',.04)
add('#tools .duo>div','card',.05)
add('.photos img','photo',.065)
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=x=>x*x*(3-2*x)
window.spSequence=(vh,y,enabled)=>{
const end=document.documentElement.scrollHeight-vh-y
const small=innerWidth<800
for(const a of items){
let box=a.el.getBoundingClientRect()
a.box=box;a.top=box.top-(a.dy||0)
}
for(const a of items){
let {el,kind,top,box}=a
if(!box.width)continue
const css=(k,v)=>el.style.setProperty('--'+k,v)
const out=enabled?smooth(clamp((90-box.bottom)/Math.max(110,vh*.28))):0
const pos=kind==='footer'?Math.min(top,Math.max(0,end)+vh*.43):top
const raw=clamp((vh-pos-vh*a.delay)/(vh*(kind==='sheet'?.62:kind==='panel'?.52:kind==='title'?.28:.39)))
const k=enabled&&!el.matches(':focus-within')?1-smooth(raw):0
if(a.saved===k&&a.out===out&&a.small===small)continue
a.saved=k;a.out=out;a.small=small
switch(kind){
case 'title':css('lineIn',k*91+'%');css('rot',k*3.8+'deg');break
case 'sheet':css('edge',(small?5:8)*(k+out)+'vw');css('bend',((small?26:40)+(small?45:95)*(k+out))+'px');break
case 'wipe':css('wipe',k*39+'%');break
case 'panel':css('tilt',k*13+'deg');css('zoomIn',1-k*.102);css('lift',k*43+'px');break
case 'footer':css('recede',k*64+'px');css('lip',((small?24:32)+k*72)+'px');break
default:a.dy=k*({art:small?32:62,photo:90,card:65,row:24}[kind]||0);css('rise',a.dy+'px')
}
}
}
window.spSequence(innerHeight,scrollY,!root.classList.contains('off'))
})()
