(()=>{
if(!window.THREE)return
const T=window.THREE,topEl=$('#top'),end=$('#metal')
let engine
try{engine=new T.WebGLRenderer({alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'})}catch{return}
const view=engine.domElement;view.id='fluid';view.setAttribute('aria-hidden','true')
let w=1,h=1,clock=0,tx=.5,ty=.55,x=.5,y=.55,energy=0,last=0,raf=0,target,vis=[false,false]
const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.1,30)
cam.position.z=5
const dots=new T.BufferGeometry(),verts=[]
for(let i=0;i<192;i++)verts.push((i*.6180339)%1,(i*.45357)%1,(i*.27183)%1)
dots.setAttribute('position',new T.Float32BufferAttribute(verts,3))
let uniforms={uT:{value:0},ptr:{value:new T.Vector3(.5,.5,0)},ratio:{value:1},scale:{value:1},click:{value:new T.Vector3(.5,.5,-5)}}
const bubbles=new T.Points(dots,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
uniform float uT,ratio,scale;uniform vec3 ptr,click;varying float glow;
void main(){
float z=position.z;float a=fract(position.y+uT*(.044+.081*z));
vec2 uv=vec2(position.x+.016*sin(uT*(1.+z)+position.y*41.),1.05-.69*a);
vec2 off=(uv-ptr.xy)*vec2(ratio,1.);
float age=uT-click.z;vec2 radial=(uv-click.xy)*vec2(ratio,1.);
uv+=off*exp(-9.*length(off))*.38*ptr.z/vec2(ratio,1.);
uv+=radial*exp(-abs(length(radial)-.31*age)*23.-age*2.)*.29/vec2(ratio,1.);
uv.x+=(ptr.x-.5)*(z-.5)*.046;
gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
gl_PointSize=(2.8+pow(z,6.)*28.)*scale;
glow=smoothstep(.0,.15,a)*(1.-smoothstep(.82,.984,a))*(.42+z*.47);
}`,fragmentShader:`
varying float glow;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>.99)discard;
float rim=smoothstep(.66,.88,r)*(1.-smoothstep(.88,.99,r));float dotLight=1.-smoothstep(.055,.28,length((p+vec2(.33,.55))*vec2(.74,1.4)));
vec3 c=mix(vec3(.56,.73,1.),vec3(1.,.69,.94),.5+p.x*.5);
gl_FragColor=vec4(c+dotLight,glow*(rim*(.36+.29*abs(p.y))+.86*dotLight+.075));}`}))
bubbles.frustumCulled=false;scene.add(bubbles)
const chrome=new T.ShaderMaterial({uniforms,vertexShader:`
varying vec3 N,V;varying vec2 vUv;uniform float uT;
void main(){
vec3 p=position+normal*.004*sin(position.y*6.+uT);
vec4 mv=modelViewMatrix*vec4(p,1.);
N=normalize(normalMatrix*normal);V=-mv.xyz;vUv=uv;
gl_Position=projectionMatrix*mv;}`,fragmentShader:`
varying vec3 N,V;varying vec2 vUv;uniform float uT;
void main(){
vec3 n=normalize(N),e=normalize(V),r=reflect(-e,n);
float fres=pow(1.-max(0.,dot(n,e)),2.3);
float s=sin(5.*r.x+3.*r.y+uT*.7)+sin(4.*r.z-2.*r.y);
float v=.5+.5*sin(4.*r.y+1.4*s);
vec3 base=mix(vec3(.16,.035,.42),vec3(.68,.48,1.),v);
base=mix(base,vec3(.44,.95,1.),smoothstep(.45,1.,r.x+s*.17));
base=mix(base,vec3(1.,.59,.88),smoothstep(.45,1.,-r.z+s*.25));
base+=.5*smoothstep(.81,.99,v)+.46*pow(abs(sin(s*3.+r.x*3.)),22.);
base+=vec3(.76,.72,1.)*fres;
gl_FragColor=vec4(base,1.);}`})
const jobs=[],clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),min=Math.min
const choose=(a,i)=>a[(i%a.length+a.length)%a.length]
const lens=$('#lens'),spectrum=$('#spectrum'),deck=$('#deck'),showroom=$('#showroom')
function slot(el,update){
 const c=document.createElement('canvas');c.setAttribute('aria-hidden','true')
 if(el!==topEl)el.append(c)
 const job={el,c,ctx:c.getContext('2d'),world:new T.Scene(),camera:cam.clone(),update,px:0,py:0,hot:0,x:0,y:0,active:false}
 jobs.push(job)
 let host=el===lens?el.parentNode:el
 function move(e){let r=el.getBoundingClientRect();job.px=clamp((e.clientX-r.left)/r.width)*2-1;job.py=clamp((e.clientY-r.top)/r.height)*2-1;job.hot=1;wake()}
 host.addEventListener('pointermove',move,{passive:true})
 host.addEventListener('pointerdown',e=>{move(e);if(el===topEl)uniforms.click.value.set(job.px*.5+.5,job.py*.5+.5,clock)},{passive:true})
 host.addEventListener('pointerleave',()=>{job.px=job.py=0;job.hot=0})
 return job
}
const hero=slot(topEl,j=>{uniforms.ratio.value=j.w/j.h;uniforms.scale.value=j.d*min(1,j.w/560);uniforms.ptr.value.set(j.x*.5+.5,j.y*.5+.5,j.hot);window.pointerWater=[j.x*.5+.5,j.y*.5+.5,j.hot]})
hero.world.add(bubbles)
let rot=0,goal=0,touch=null
const emblem=new T.Group(),path=new T.ShapePath(),tokens="M5.93 22.9C6.97 11.87 16.75 2.93 27.78 2.93L81.92 2.93C88.65 2.93 93.59 8.39 92.96 15.11L91.95 25.8C91.87 26.63 91.14 27.3 90.31 27.3L60.47 27.3C59.39 27.3 58.59 26.42 58.69 25.34L59.4 17.78C59.76 14.01 56.99 10.96 53.22 10.96C49.45 10.96 46.11 14.01 45.76 17.78L43.55 41.27C43.17 45.28 46.12 48.54 50.13 48.54L76.53 48.54C87.35 48.54 95.29 57.31 94.27 68.13L93.12 80.35C91.88 93.59 80.13 104.32 66.89 104.32L16.62 104.32C8.65 104.32 2.81 97.86 3.56 89.9L4.77 76.98C4.85 76.15 5.59 75.48 6.41 75.48L38.66 75.48C39.74 75.48 40.53 76.35 40.42 77.43L39.29 89.48C38.94 93.21 41.68 96.24 45.42 96.24C49.15 96.24 52.46 93.21 52.81 89.48L55.14 64.81C55.52 60.74 52.53 57.44 48.46 57.44L22.65 57.44C11.62 57.44 3.52 48.49 4.56 37.46L5.93 22.9ZM114.79 23.78C115.87 12.27 126.09 2.93 137.61 2.93L188.83 2.93C200.02 2.93 208.24 12 207.18 23.19L205.34 42.74C204.27 54.12 194.18 63.35 182.8 63.35L152.42 63.35C151.29 63.35 150.29 64.26 150.18 65.39L146.66 102.82C146.58 103.65 145.85 104.32 145.02 104.32L126.86 104.32C116.01 104.32 108.04 95.52 109.06 84.66L114.79 23.78ZM154.66 18.06C155.01 14.36 158.3 11.35 162.01 11.35C165.71 11.35 168.44 14.36 168.09 18.06L165.31 47.56C164.96 51.27 161.67 54.27 157.97 54.27C154.26 54.27 151.54 51.27 151.88 47.56L154.66 18.06ZM209.1 4.31C209.17 3.55 209.84 2.93 210.61 2.93L296.4 2.93C297.16 2.93 297.72 3.55 297.65 4.31L297.17 9.47C297.08 10.36 296.29 11.08 295.4 11.08L274.2 11.08C273.88 11.08 273.59 11.34 273.56 11.67L264.98 102.82C264.9 103.65 264.16 104.32 263.33 104.32L245.15 104.32C234.27 104.32 226.29 95.51 227.31 84.63L234.06 12.97C234.16 11.93 233.39 11.08 232.35 11.08L209.8 11.08C209.06 11.08 208.52 10.48 208.58 9.74L209.1 4.31Z".match(/[MLCZ]|-?[\d.]+/g)
for(let i=0;i<tokens.length;){
 const key=tokens[i++],n=()=>Number(tokens[i++])
 if(key==='M')path.moveTo(n(),-n())
 if(key==='L')path.lineTo(n(),-n())
 if(key==='C')path.bezierCurveTo(n(),-n(),n(),-n(),n(),-n())
 if(key==='Z')path.currentPath.closePath()
}
const glyphs=path.toShapes();glyphs[1].holes.push(glyphs.splice(2,1)[0]);for(let shape of glyphs){
 const geom=new T.ExtrudeGeometry(shape,{depth:9,bevelEnabled:true,bevelThickness:1.1,bevelSize:.85,bevelSegments:5,curveSegments:12})
 geom.translate(-150,55,-4.5);geom.scale(.01,.01,.01)
 emblem.add(new T.Mesh(geom,chrome))
}
let mark=slot(end,j=>{
 rot+=(goal-rot)*.13
 emblem.rotation.set(.09*Math.sin(clock*.85)+j.y*.47,.17*Math.sin(clock*.48)+j.x*.68+rot,-.07+.06*Math.cos(clock*.6))
 emblem.scale.setScalar(min(2.55,j.w/j.h*1.08))
 if(emblem.children.length===3)end.classList.add('painted')
})
mark.world.add(emblem)
end.onpointerdown=e=>{if(paused)return;touch=[e.clientX,goal];end.setPointerCapture(e.pointerId)}
end.onpointermove=e=>{if(touch)goal=touch[1]+(e.clientX-touch[0])*.017}
end.onpointerup=e=>{if(touch)goal=Math.abs(e.clientX-touch[0])<8?touch[1]+Math.PI*2:Math.round(goal/(Math.PI*2))*Math.PI*2;touch=null}
end.onpointercancel=()=>{goal=0;touch=null}
end.onclick=e=>{if(!e.detail&&!paused)goal+=Math.PI*2}
const bars=new T.Group(),cube=new T.BoxGeometry(.8,1,.78,1,2,1)
for(let i=0;i<36;i++)bars.add(new T.Mesh(cube,chrome))
let series=[.5,.8,.7,.22,.42,.9,.66],activeIndex=.7
window.addEventListener('studio-data',e=>{let a=e.detail,m=Math.min(...a),v=Math.max(...a);series=a.map(n=>(n-m)/(v-m||1));wake()})
function probe(){activeIndex=Number.parseFloat($('.probe').style.left)/100||0;wake()}
new MutationObserver(probe).observe($('.probe'),{attributes:true,attributeFilter:['style']})
const levels=slot(spectrum,j=>{
 const ar=j.w/j.h
 bars.children.forEach((b,i)=>{
 let t=i/35,idx=t*(series.length-1),l=Math.floor(idx),p=series[l]+((series[l+1]??series[l])-series[l])*(idx-l)
 let focus=j.hot>.3?(j.x+1)/2:activeIndex
 let length=.23+p*1.45+.38*Math.sin(clock*2+t*13)**2+.69*Math.exp(-(((t-focus)*10)**2))
 b.position.set((t-.5)*ar*3.27,.18*Math.sin(9*t+clock),.14*Math.cos(7*t+clock))
 b.scale.set(ar*.063,b.scale.y+(length-b.scale.y)*.18,ar*.054)
 b.rotation.y=.65*t+clock*.35;b.rotation.x=.2*Math.sin(clock+t*6)+j.y*.36
 })
 bars.rotation.z=-.03+(j.scroll-.5)*.08
})
levels.world.add(bars)
function scrub(e){
 if(e.type==='pointermove'&&e.pointerType==='touch'&&!e.buttons)return
 const r=spectrum.getBoundingClientRect(),plot=$('.plot'),box=plot.getBoundingClientRect()
 plot.dispatchEvent(new PointerEvent('pointermove',{clientX:box.left+box.width*clamp((e.clientX-r.left)/r.width)}))
}
spectrum.addEventListener('pointermove',scrub,{passive:true})
spectrum.addEventListener('pointerdown',scrub,{passive:true})

const cards=[],texCache=new Map(),loader=new T.TextureLoader()
function getTex(src){
 if(texCache.has(src))return texCache.get(src)
 let t=loader.load(src,()=>wake(),undefined,()=>{if(src.includes('.webp'))fallback()});texCache.set(src,t)
 return t
}
function material(lensMode=false){
return new T.ShaderMaterial({transparent:true,uniforms:{map:{value:null},crop:{value:new T.Vector2(1,1)},u:{value:new T.Vector3()},time:{value:0},power:{value:0},focus:{value:1},lens:{value:lensMode?1:0}},vertexShader:`
varying vec2 v;uniform float time,power,lens;uniform vec3 u;
void main(){v=uv;vec3 p=position;float d=distance(v,u.xy);
p.z+=lens>.5?0.:(.031*sin(6.*uv.x+time*1.3)+.12*exp(-d*d*9.)*power);
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
fragmentShader:`
varying vec2 v;uniform sampler2D map;uniform vec2 crop;uniform float time,power,focus,lens;uniform vec3 u;
void main(){
vec2 p=v-u.xy;float d=length(p*vec2(1.45,1.));
float glass=(1.-smoothstep(.18,.29,d))*power;vec2 q=v-p*glass*.22+p*.035*sin(62.*d-time*5.)*power*exp(-d*6.);
vec2 uv=(q-.5)*crop+.5;uv.y+=(1.-crop.y)*.12;
vec3 c=texture2D(map,uv).rgb;
c.r=texture2D(map,uv+glass*.008).r;c.b=texture2D(map,uv-glass*.008).b;
float shine=exp(-abs(d-.246)*126.)*power;
c+=shine*vec3(.4,.32,.58)+.04*power*exp(-abs(d-.21)*21.);
vec2 a=abs(v-.5)-vec2(.476,.459);float edge=length(max(a*vec2(1.67,1.),0.))-.04;
float alpha=lens>.5?1.:1.-smoothstep(-.004,.002,edge);
gl_FragColor=vec4(c*(.55+.45*focus),alpha);}`})}
function paint(m,tex,ratio,j,power,focus){
 let u=m.uniforms,a=tex.image.width/tex.image.height
 u.map.value=tex;u.crop.value.set(min(1,ratio/a),min(1,a/ratio));u.u.value.set(.5+j.x*.5,.5-j.y*.5,0)
 u.time.value=clock;u.power.value=power;u.focus.value=focus
}
const lensMat=material(true),plate=new T.Mesh(new T.PlaneGeometry(1,1),lensMat)
const l=slot(lens,j=>{
 let src=$('#visual img').src
 if(location.protocol==='file:')return false
 let tex=getTex(src);plate.visible=!!tex.image;if(!tex.image)return
 let ar=j.w/j.h;plate.scale.set(3.75*ar,3.75,1)
 paint(lensMat,tex,ar,j,Math.max(.32*j.scroll,j.hot),1)
})
l.world.add(plate)
let active=[],index=0,step=0,dest=0,drag=null,selected,group=0
const groups=[...document.querySelectorAll('.grid')],works=$('#works')
function fallback(){works.classList.remove('deck-on');showroom.hidden=true;end.classList.remove('painted')}
function sync(){
 const sel=choose(active,index)
 $('.openWork span').textContent=sel.querySelector('.cap span').textContent
 ;[...$('.meter').children].forEach((e,i)=>e.classList.toggle('active',active[i]===sel))
}
function shift(by){index+=by;dest=index;sync();wake()}
window.refreshDeck=()=>{
 group=groups.findIndex(g=>!g.hidden)
 if(group<0)return
 active=[...groups[group].children];index=dest=0;step=paused?0:-.45
 $('.meter').innerHTML=active.map(()=>'<i></i>').join('');sync();wake()
}
function open(){choose(active,index).click()}
$('.back').onclick=()=>shift(-1);$('.forth').onclick=()=>shift(1);$('.openWork').onclick=open
deck.onkeydown=e=>{if(e.key==='ArrowLeft')shift(-1);if(e.key==='ArrowRight')shift(1);if(e.key==='Enter')open()}
deck.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,start:step};deck.setPointerCapture(e.pointerId)}
deck.onpointermove=e=>{if(drag)dest=drag.start+(drag.x-e.clientX)/Math.max(125,deck.clientWidth*.33)}
deck.onpointerup=e=>{
 if(!drag)return
 if(Math.abs(e.clientX-drag.x)<7&&Math.abs(e.clientY-drag.y)<7){let r=deck.getBoundingClientRect(),t=(e.clientX-r.left)/r.width;if(t<.22)shift(-1);else if(t>.78)shift(1);else open()}
 else shift(Math.round(dest)-index)
 drag=null
}
deck.onpointercancel=()=>{drag=null;dest=index}
langBtn.addEventListener('click',()=>{if(active.length)sync()})
const carousel=slot(deck,j=>{
 let ar=j.w/j.h;step=paused?dest:step+(dest-step)*(drag?.36:.16)
 const center=Math.round(step),ww=min(4.86,ar*2.54),hh=ww/(ar>2?1.67:1.25)
 let visible=new Set()
 for(let k=-2;k<=2;k++){
 let i=center+k,card=choose(cards,i),entry=choose(active,i),src=entry.querySelector('img').src,tex=getTex(src)
 visible.add(src)
 card.visible=!!tex.image;if(!tex.image)continue
 let dist=i-step,abs=Math.abs(dist),v=clamp(1-abs)
 card.scale.set(ww,hh,1)
 card.position.set(dist*ww*.995,(1-v)*-.12+.10*Math.cos(clock*.83+k)*v-.26*(j.scroll-.5),-.85*abs)
 card.rotation.set(.08*j.y*v+(j.scroll-.5)*.22,-dist*.47+j.x*.11*v,.045*dist)
 card.renderOrder=Math.round(100-abs*10)
 paint(card.material,tex,ww/hh,j,j.hot*v*.66,v)
 }
 if(texCache.size>12)for(let [src,tex] of texCache)if(!visible.has(src)&&src!==$('#visual img').src){tex.dispose();texCache.delete(src)}
})
for(let i=0;i<5;i++){let card=new T.Mesh(new T.PlaneGeometry(1,1,36,18),material());cards.push(card);carousel.world.add(card)}

const strip=$('#triptych'),shots=[...strip.querySelectorAll('img')],album=$('dialog'),pane=$('.stage')
let albumAt=-1,trigger
function photo(i){
 albumAt=(i+shots.length)%shots.length
 pane.replaceChildren(shots[albumAt].cloneNode())
 $('.controls span').textContent=(en?['Film set','On-set direction','Workshop']:['拍摄现场','现场指导','实操课堂'])[albumAt]+'　'+(albumAt+1)+' / 3'
 if(!album.open)album.showModal()
}
shots.forEach((img,i)=>{
 img.tabIndex=0;img.setAttribute('role','button')
 img.onclick=()=>{trigger=img;photo(i)}
 img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}}
 img.onpointermove=e=>{if(paused)return;const r=img.getBoundingClientRect();img.style.transform='rotateX('+((.5-(e.clientY-r.top)/r.height)*16)+'deg) rotateY('+(((e.clientX-r.left)/r.width-.5)*21)+'deg) translateZ(32px)'}
 img.onpointerleave=()=>img.style.transform=''
})
album.addEventListener('click',e=>{if(albumAt<0)return;if(['prev','next'].includes(e.target.id)){e.stopImmediatePropagation();photo(albumAt+(e.target.id==='prev'?-1:1))}},true)
album.addEventListener('keydown',e=>{if(albumAt>=0&&['ArrowLeft','ArrowRight'].includes(e.key)){e.stopImmediatePropagation();photo(albumAt+(e.key==='ArrowLeft'?-1:1))}},true)
album.addEventListener('close',()=>{if(albumAt>=0){albumAt=-1;trigger.focus({preventScroll:true})}})
let dirty=true,lastTop=false
const observer=new IntersectionObserver(entries=>{for(let e of entries){const j=jobs.find(j=>j.el===e.target);j.active=e.isIntersecting&&e.intersectionRect.height>0}dirty=true;wake()},{threshold:[0,.001,.1,.4,.9]})
const sizes=new ResizeObserver(()=>{dirty=true;wake()})
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function frame(now){
 raf=0;if(document.hidden||album.open)return
 const visible=jobs.filter(j=>j.active&&j.el.clientHeight)
 if(!visible.length)return
 let onlyTop=visible.length===1&&visible[0]===hero
 if(!paused)wake()
 if(!dirty&&!paused&&now-last<(onlyTop?23:31))return
 if(!paused)clock+=min(.056,(now-last)/1000)
 last=now;uniforms.uT.value=clock
 let mw=1,mh=1
 for(let j of visible){
 let el=j.el
 j.w=el.clientWidth;j.h=el.clientHeight
 let d=j.d=min(j===mark?2:devicePixelRatio,j===hero?1.2:j===mark?2:1.5,Math.sqrt((j===hero?1450000:760000)/(j.w*j.h)))
 j.W=Math.floor(j.w*d);j.H=Math.floor(j.h*d);mw=Math.max(j.W,mw);mh=Math.max(j.H,mh)
 if(dirty||!j.bounds){j.bounds=el.getBoundingClientRect();j.scroll=clamp((innerHeight-j.bounds.top)/(innerHeight+j.h))}
 }
 if(view.width!==mw||view.height!==mh)engine.setSize(mw,mh,false)
 if(onlyTop!==lastTop){if(onlyTop){topEl.prepend(view);hero.c.hidden=true}else{view.remove();hero.c.hidden=false}lastTop=onlyTop}
 dirty=false
 for(let j of visible){
 if(paused){j.x=j.y=j.hot=0}else{j.x+=(j.px-j.x)*.115;j.y+=(j.py-j.y)*.115;j.hot*=.965}
 const {W,H,c,ctx}=j
 if(j.update(j)===false)continue
 j.camera.aspect=j.w/j.h;j.camera.updateProjectionMatrix()
 engine.setViewport(0,0,W,H);engine.setScissor(0,0,W,H);engine.setScissorTest(true);engine.render(j.world,j.camera)
 if(!onlyTop){
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 ctx.globalCompositeOperation='copy';ctx.drawImage(view,0,mh-H,W,H,0,0,W,H)
 }
 }
}
hero.c.id='spray3D';topEl.prepend(hero.c)
if(location.protocol!=='file:'){
 works.classList.add('deck-on');showroom.hidden=false;window.refreshDeck()
}
for(let j of jobs){observer.observe(j.el);sizes.observe(j.el)}
window.hasPrism=true;$('#spray').hidden=true
addEventListener('scroll',()=>{dirty=true;wake()},{passive:true})
document.addEventListener('visibilitychange',wake);toggle.addEventListener('click',()=>{dirty=true;wake()})
album.addEventListener('close',wake);document.addEventListener('click',wake)
view.addEventListener('webglcontextlost',()=>{window.hasPrism=false;$('#spray').hidden=false;fallback();for(let j of jobs){j.active=false;j.c.hidden=true}observer.disconnect()})
})()
