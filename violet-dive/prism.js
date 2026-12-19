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
uniform float uT,ratio,scale,travel;uniform vec3 ptr,click;varying float glow;
void main(){
float z=position.z;float a=fract(position.y+uT*(.044+.081*z)+travel*(.19+.55*z));
vec2 uv=vec2(position.x+.016*sin(uT*(1.+z)+position.y*41.),1.05-(.69+.43*smoothstep(0.,.57,travel))*a);
vec2 off=(uv-ptr.xy)*vec2(ratio,1.);
float age=uT-click.z;vec2 radial=(uv-click.xy)*vec2(ratio,1.);
uv+=off*exp(-9.*length(off))*.38*ptr.z/vec2(ratio,1.);
uv+=radial*exp(-abs(length(radial)-.31*age)*23.-age*2.)*.29/vec2(ratio,1.);
uv.x+=(ptr.x-.5)*(z-.5)*.046;
gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
gl_PointSize=(2.8+pow(z,6.)*28.)*scale;
glow=(1.-.46*smoothstep(.04,.92,travel))*smoothstep(.0,.15,a)*(1.-smoothstep(.82,.984,a))*(.42+z*.47);
}`,fragmentShader:`
varying float glow;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>.99)discard;
float rim=smoothstep(.66,.88,r)*(1.-smoothstep(.88,.99,r));float dotLight=1.-smoothstep(.055,.28,length((p+vec2(.33,.55))*vec2(.74,1.4)));
vec3 c=mix(vec3(.38,.63,.98),vec3(1.,.67,.92),.5+p.x*.5);
gl_FragColor=vec4(c+dotLight,glow*(rim*(.36+.29*abs(p.y))+.86*dotLight+.075));}`}))
bubbles.frustumCulled=false;scene.add(bubbles)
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
 engine.render(scene,cam)
}
function tick(now){
 raf=0;if(document.hidden||paused||document.querySelector('dialog[open]'))return
 if(now-last>23){
 clock+=Math.min(.05,(now-last)/1000);last=now
 x+=(tx-x)*.12;y+=(ty-y)*.12;energy*=.93
 window.pointerWater=[x,y,energy];draw()}
 start()
}
function start(){if(!paused&&!document.hidden&&!raf)raf=requestAnimationFrame(tick)}
resizeField();start()
window.hasPrism=true;$('#spray').hidden=true
addEventListener('resize',resizeField)
document.addEventListener('visibilitychange',start);$('dialog').addEventListener('close',start)
toggle.addEventListener('click',start)
addEventListener('pointermove',e=>{if(!paused){tx=e.clientX/w;ty=e.clientY/h;energy=1}},{passive:true})
addEventListener('pointerdown',e=>{if(!paused)uniforms.click.value.set(e.clientX/w,e.clientY/h,clock)},{passive:true})
view.addEventListener('webglcontextlost',()=>{window.hasPrism=false;$('#spray').hidden=false})
})()
