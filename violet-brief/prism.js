(()=>{
if(!window.THREE)return
const T=window.THREE,topEl=$('#ocean')
let engine
try{engine=new T.WebGLRenderer({alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'})}catch{return}
const view=engine.domElement;view.id='fluid';view.setAttribute('aria-hidden','true')
let w=1,h=1,clock=0,tx=.5,ty=.55,x=.5,y=.55,energy=0,last=0,raf=0,target,vis=[false,false]
const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.1,30)
cam.position.z=5
const dots=new T.BufferGeometry(),verts=[]
for(let i=0;i<192;i++)verts.push((i*.6180339)%1,(i*.45357)%1,(i*.27183)%1)
dots.setAttribute('position',new T.Float32BufferAttribute(verts,3))
let uniforms={travel:{value:0},uT:{value:0},ptr:{value:new T.Vector3(.5,.5,0)},ratio:{value:1},scale:{value:1},click:{value:new T.Vector3(.5,.5,-5)}}
const bubbles=new T.Points(dots,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
uniform float uT,ratio,scale,travel,flow;uniform vec3 ptr,click;varying float glow;
void main(){
float z=position.z;float a=fract(position.y+uT*(.044+.081*z)+travel*(.19+.55*z));
vec2 uv=vec2(position.x+.016*sin(uT*(1.+z)+position.y*41.),1.05-(.69+.43*smoothstep(0.,.57,travel))*a);
vec2 off=(uv-ptr.xy)*vec2(ratio,1.);
float age=uT-click.z;vec2 radial=(uv-click.xy)*vec2(ratio,1.);
uv+=(off*.69+vec2(-off.y,off.x)*.56)*exp(-7.6*length(off))*ptr.z/vec2(ratio,1.);
uv+=radial*exp(-abs(length(radial)-.31*age)*23.-age*2.)*.91/vec2(ratio,1.);
uv.x+=(ptr.x-.5)*(z-.5)*.095+flow*.046*sin(z*13.+uT);uv.y-=flow*z*.063;
gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
gl_PointSize=(2.8+pow(z,6.)*28.)*scale*(1.+abs(flow)*.32);
glow=(1.-.46*smoothstep(.04,.92,travel))*smoothstep(.0,.15,a)*(1.-smoothstep(.82,.984,a))*(.42+z*.47);
}`,fragmentShader:`
varying float glow;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>.99)discard;
float rim=smoothstep(.66,.88,r)*(1.-smoothstep(.88,.99,r));float dotLight=1.-smoothstep(.055,.28,length((p+vec2(.33,.55))*vec2(.74,1.4)));
vec3 c=mix(vec3(.38,.63,.98),vec3(1.,.67,.92),.5+p.x*.5);
gl_FragColor=vec4(c+dotLight,glow*(rim*(.36+.29*abs(p.y))+.86*dotLight+.075));}`}))
bubbles.frustumCulled=false;scene.add(bubbles)

// Suspended particles use the same view-space ray and fingertip coordinates as the water.
const sparks=new T.BufferGeometry(),cloud=[]
for(let i=0;i<240;i++)cloud.push((i*.61803398875)%1,(i*.41421356)%1,(i*.754877666)%1)
sparks.setAttribute('position',new T.Float32BufferAttribute(cloud,3))
uniforms.ray={value:new T.Vector4(.5,.5,0,0)}
uniforms.tone={value:new T.Vector2(0,0)}
uniforms.flow={value:0}
const dust=new T.Points(sparks,new T.ShaderMaterial({
uniforms,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:`
uniform float uT,ratio,scale,travel;
uniform vec4 ray;uniform vec3 ptr,click;
uniform vec2 tone;
varying float shine;
void main(){
 float k=position.x;
 float angle=k*21.3+uT*(.33+position.z*.45);
 float a=fract(position.y+uT*(.08+.065*position.z)+travel*.16);
 float z=cos(angle)*.31;
 float life=sin(a*3.14159);
 float span=tone.y;
 vec2 p=vec2(ray.x,ray.y)+vec2(0.,(a-.69)*span*4.);
 p.x+=((p.y-ray.y)*ray.w+sin(angle)*span*sqrt(k)*(.64+.76*a)+.012*z)/ratio;
 float age=max(0.,uT-click.z);
 if(position.z>.73){
  float cycle=fract(position.y+uT*.15);
  float r=(.055+.84*cycle)*span;
  p=ray.xy+vec2(sin(angle)*r/ratio,cos(angle)*r);
  life=sin(cycle*3.14159)*(.48+.52*tone.x);
 }
 vec2 d=(p-ptr.xy)*vec2(ratio,1.);
 p+=vec2(-d.y,d.x)*exp(-length(d)*11.)*ptr.z*.74/vec2(ratio,1.);
 vec2 fromTip=(p-ray.xy)*vec2(ratio,1.);
 float pulse=exp(-age*1.45);
 p+=fromTip*pulse*1.75/vec2(ratio,1.);
 gl_Position=vec4(p*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 gl_PointSize=scale*(1.5+5.*pow(position.z,3.)+1.7*tone.x)*(1.+pulse);
 shine=ray.z*life*(.44+.29*sin(angle*5.)+.25*tone.x)*(.67+.6*position.z);
}`,fragmentShader:`
varying float shine;
void main(){float r=length(gl_PointCoord*2.-1.);float hot=exp(-r*r*12.)+.25*exp(-r*r*3.);
gl_FragColor=vec4(.77,.88,1.,shine*hot);}`}))
dust.frustumCulled=false
scene.add(dust)
let lastD=0,speed=0


document.body.append(view);window.redrawAir=draw
function resizeField(){
 w=topEl.clientWidth;h=topEl.clientHeight
 const d=Math.min(devicePixelRatio,1.2,Math.sqrt(1400000/(w*h)))
 engine.setPixelRatio(d);engine.setSize(w,h,false)
 uniforms.scale.value=d*Math.min(1,w/550);uniforms.ratio.value=cam.aspect=w/h;cam.updateProjectionMatrix();draw()
}
function draw(){
 uniforms.uT.value=clock;uniforms.travel.value=window.tideTravel||0
 uniforms.ptr.value.set(x,y,energy)
 const v=window.diveLight||[.5,.5,0,0,0,.07]
 dust.visible=v[2]>.001
 uniforms.ray.value.set(v[0],v[1],v[2],v[3]);uniforms.tone.value.set(v[4],v[5])
 const depth=uniforms.travel.value
 speed=speed*.8+Math.max(-1,Math.min(1,(depth-lastD)*12))*.2;lastD=depth
 uniforms.flow.value=paused?0:speed
 engine.render(scene,cam)
}
function tick(now){
 raf=0;if(document.hidden||paused||document.querySelector('dialog[open]'))return
 if(now-last>23){
 clock+=Math.min(.05,(now-last)/1000);last=now
 x+=(tx-x)*.12;y+=(ty-y)*.12;energy*=.962
 window.pointerWater=[x,y,energy];draw()}
 start()
}
function start(){if(!paused&&!document.hidden&&!raf)raf=requestAnimationFrame(tick)}
resizeField();start()
window.hasPrism=true;$('#spray').hidden=true
addEventListener('resize',resizeField)
document.addEventListener('visibilitychange',start);document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',start))
toggle.addEventListener('click',start)
addEventListener('pointermove',e=>{if(!paused){tx=e.clientX/w;ty=e.clientY/h;energy=1}},{passive:true})
addEventListener('pointerdown',e=>{if(!paused&&!e.target.closest('button,a,details,dialog,select')){energy=1;tx=e.clientX/w;ty=e.clientY/h;uniforms.click.value.set(tx,ty,clock)}},{passive:true})
view.addEventListener('webglcontextlost',()=>{window.hasPrism=false;$('#spray').hidden=false})
})()
