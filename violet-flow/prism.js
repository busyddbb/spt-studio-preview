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
vec3 p=position+normal*.024*sin(position.y*6.+uT);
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
let loop=new T.Mesh(new T.TorusKnotGeometry(1.07,.32,224,36,2,3),chrome)
scene.add(loop)
function size(){
if(!target)return
w=target.clientWidth;h=target.clientHeight;if(!w||!h)return
let d=Math.min(devicePixelRatio,target===end?1.6:1.22,Math.sqrt(1500000/(w*h)))
engine.setPixelRatio(d);engine.setSize(w,h,false)
uniforms.scale.value=d*Math.min(1,w/560);uniforms.ratio.value=cam.aspect=w/h;cam.updateProjectionMatrix()
loop.scale.setScalar(.79*Math.min(w/h,1));draw()
}
let turn=0,aim=0,drag=null
end.addEventListener('pointerdown',e=>{if(paused)return;drag={x:e.clientX,angle:aim};end.setPointerCapture(e.pointerId)})
end.addEventListener('pointermove',e=>{if(drag&&!paused)aim=drag.angle+(e.clientX-drag.x)*6/w})
end.addEventListener('pointerup',e=>{if(drag&&Math.abs(drag.x-e.clientX)<6)aim+=Math.PI;drag=null})
end.addEventListener('pointercancel',()=>drag=null)
function draw(){
turn+=(aim-turn)*.115
uniforms.uT.value=clock;uniforms.ptr.value.set(x,y,energy)
loop.rotation.set(.48+.32*Math.sin(clock*.38)+.43*(y-.5),clock*.29+(x-.5)*1.6+turn,(scrollY/innerHeight)*.44+.18*Math.cos(clock*.4))
engine.render(scene,cam)
}
function tick(t){
raf=0;if(!target||document.hidden)return
if(t-last>=(target===end?31:22)){
clock+=Math.min((t-last)*.001,.05);last=t;x+=(tx-x)*.14;y+=(ty-y)*.14;energy*=.94
window.pointerWater=[x,y,energy];draw()}
if(!paused)raf=requestAnimationFrame(tick)
}
function start(){if(target&&!paused&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function swap(){
let next=vis[0]?topEl:vis[1]?end:null
if(next===target)return
target=next;if(!target)return
target.prepend(view);bubbles.visible=target===topEl;loop.visible=!bubbles.visible;size();start()
}
let io=new IntersectionObserver(entries=>{for(let e of entries)vis[e.target===topEl?0:1]=e.isIntersecting;swap()})
io.observe(topEl);io.observe(end)
new ResizeObserver(()=>{if(target&&(target.clientWidth!==w||target.clientHeight!==h))size()}).observe(topEl)
addEventListener('resize',size);document.addEventListener('visibilitychange',start)
toggle.addEventListener('click',()=>{if(paused){window.pointerWater=[.5,.5,0]}else start()})
for(let el of [topEl,$('#contact')]){
const move=e=>{if(!target||paused)return;let r=target.getBoundingClientRect();tx=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));ty=(e.clientY-r.top)/r.height;energy=1}
el.addEventListener('pointermove',move,{passive:true});el.addEventListener('pointerdown',e=>{if(paused)return;move(e);uniforms.click.value.set(tx,ty,clock)},{passive:true})}
window.hasPrism=true;if($('#spray'))$('#spray').hidden=true
view.addEventListener('webglcontextlost',()=>{window.hasPrism=false;if($('#spray'))$('#spray').hidden=false})
})()
