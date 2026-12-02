(() => {
  'use strict';
  const films = window.SPT_FILMS;
  const $ = selector => document.querySelector(selector);
  const stage = $('#stage'), catalog = $('#catalog'), player = $('#player');
  const video = $('video'), reduce = matchMedia('(prefers-reduced-motion:reduce)');
  let active = 0, offset = 0, mode = 'skew', inspecting = false, opened = false;
  let pitch = 0, yaw = 0, renderer, scene, camera, ray, frame = 0, last = 0;
  let width = 1, height = 1, gesture, fallback, hover = -1;
  const cases = [], targets = [], modes = [...document.querySelectorAll('[data-mode]')];
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function updateText() {
    const film = films[active];
    $('#title').textContent = film.title;
    $('#meta').textContent = String(active+1).padStart(2,'0')+' / '+String(films.length).padStart(2,'0')+'　'+film.genre+'　'+film.duration+(inspecting?'　·　拖动翻转':'');
    $('#layouts').hidden = $('#inspect').hidden = inspecting;
    $('#inspection').hidden = !inspecting;
    document.body.classList.toggle('inspection',inspecting);
    $('#lid').textContent = opened ? '合盒' : '开盒';
    $('#lid').setAttribute('aria-pressed', String(opened));
    modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode === mode)));
    if(fallback){fallback.src='covers/'+film.id+'.webp';$('#lid').hidden=true;$('#layouts').hidden=true;}
    stage.dataset.active=String(active);stage.dataset.mode=mode;stage.dataset.view=inspecting?'inspect':'browse';
    invalidate();
  }
  function choose(i,detail=false) {
    active = clamp(i,0,films.length-1); offset = active;
    inspecting=detail; opened=false; pitch=0; yaw=0; hover=-1;
    updateText();
  }
  function playFilm() {
    const film=films[active];
    $('#playing').textContent=film.title;$('#original').href=film.origin;
    $('#playStatus').textContent='';
    video.poster='covers/'+film.id+'.webp';
    player.showModal();
    video.src='films/'+film.id+'.mp4';
    video.play().catch(()=>{});
  }
  video.addEventListener('error',()=>{$('#playStatus').textContent='视频暂时无法载入，可从下方原发布页播放。';});
  player.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();});
  $('#listButton').onclick=()=>catalog.showModal();
  films.forEach((film,i)=>{
    const li=document.createElement('li'), b=document.createElement('button'), img=new Image(), duration=document.createElement('small');
    img.src='covers/'+film.id+'.webp';img.alt='';duration.textContent=film.duration;
    b.append(img,document.createTextNode(film.title),duration);li.append(b);catalog.querySelector('ol').append(li);
    b.onclick=()=>{catalog.close();choose(i,true);stage.focus();};
  });
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  $('#prev').onclick=()=>choose((active+films.length-1)%films.length);
  $('#next').onclick=()=>choose((active+1)%films.length);
  $('#inspect').onclick=()=>{choose(active,true);stage.focus();};
  $('#return').onclick=()=>{choose(active);stage.focus();};
  $('#lid').onclick=()=>{opened=!opened;updateText();};
  $('#play').onclick=playFilm;
  modes.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;updateText();});
  stage.onkeydown=e=>{
    if(e.key==='Escape' && inspecting) choose(active);
    else if(e.key==='Enter') {if(inspecting){opened=!opened;updateText();}else choose(active,true);}
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      const sign=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
      if(inspecting){if(e.key==='ArrowDown'||e.key==='ArrowUp')pitch+=sign*.4;else yaw+=sign*.55;invalidate();}
      else choose(clamp(active+sign,0,films.length-1));
    }else return;
    e.preventDefault();
  };

  const T=window.THREE;
  function invalidate(){if(renderer && !frame)frame=requestAnimationFrame(draw);}
  function material(color,metalness=0,roughness=.45){return new T.MeshStandardMaterial({color,metalness,roughness});}
  function mesh(parent,geometry,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  function rectangle(w,h,r){
    const s=new T.Shape(), x=-w/2, y=-h/2;
    s.moveTo(x+r,y);s.lineTo(-x-r,y);s.quadraticCurveTo(-x,y,-x,y+r);
    s.lineTo(-x,-y-r);s.quadraticCurveTo(-x,-y,-x-r,-y);
    s.lineTo(x+r,-y);s.quadraticCurveTo(x,-y,x,-y-r);
    s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
  }
  function plate(w,h){
    return new T.ExtrudeGeometry(rectangle(w,h,.042),{depth:.022,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.012,bevelThickness:.009,curveSegments:5});
  }
  function label(film,i,spine=false){
    const c=document.createElement('canvas');c.width=spine?768:640;c.height=spine?70:640;
    const ctx=c.getContext('2d'), tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    function paint(img){
      ctx.fillStyle=film.color;ctx.fillRect(0,0,c.width,c.height);
      if(spine){
        ctx.fillStyle='#17191b';ctx.font='bold 37px Arial';ctx.fillText('SPT   /   '+film.title,22,47);
        ctx.fillStyle='#252525';ctx.font='23px monospace';ctx.textAlign='right';ctx.fillText('SPT—0'+(i+1),744,48);ctx.textAlign='left';
      }else{
        if(img)ctx.drawImage(img,0,0,640,640);
        const fade=ctx.createLinearGradient(0,330,0,640);fade.addColorStop(0,'transparent');fade.addColorStop(1,'#06090ee8');
        ctx.fillStyle=fade;ctx.fillRect(0,318,640,322);
        ctx.fillStyle='#fff8ea';ctx.textAlign='center';ctx.font='bold 37px Arial';ctx.fillText(film.title,320,463,460);
        ctx.font='18px monospace';ctx.fillText('SPT  STUDIO     /     FILM  '+String(i+1).padStart(2,'0'),320,493);
      }
      tex.needsUpdate=true;invalidate();
    }
    paint();if(!spine){const img=new Image();img.onload=()=>paint(img);img.src='covers/'+film.id+'.webp';}return tex;
  }
  function createCases(){
    const face=plate(2.04,1.88),lidFace=plate(1.87,1.85);
    const glass=new T.MeshPhysicalMaterial({color:0xdbedf2,metalness:.15,roughness:.15,transparent:true,opacity:.11,clearcoat:1,depthWrite:false});
    const closeGlass=new T.MeshPhysicalMaterial({color:0xf5ffff,transmission:.9,roughness:.12,thickness:.03,ior:1.48,transparent:true,opacity:.22,depthWrite:false});
    const rim=material(0xbfcbd0,.64,.23),dark=material(0x24272b,.37,.38);
    const outline=new T.EdgesGeometry(face,28), lidEdge=new T.EdgesGeometry(lidFace,28);
    const lineMat=new T.LineBasicMaterial({color:0xa0b0b7,transparent:true,opacity:.65});
    const ring=new T.RingGeometry(.125,.842,96);
    const back=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`varying vec3 localP;varying vec3 viewDir;void main(){localP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vec3 eye=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);viewDir=vec3(dot(eye,normalize(modelMatrix[0].xyz)),dot(eye,normalize(modelMatrix[1].xyz)),dot(eye,normalize(modelMatrix[2].xyz)));gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`varying vec3 localP;varying vec3 viewDir;void main(){float a=atan(localP.y,localP.x);float r=length(localP.xy);float phase=a*1.8+dot(viewDir.xy,vec2(4.,3.))+r*.8;vec3 spectrum=.53+.47*cos(phase+vec3(0.,2.1,4.2));float beam=pow(abs(cos(phase)),4.);vec3 c=mix(vec3(.35,.37,.4),spectrum,.24+.7*beam);c+=.035*sin(r*330.);gl_FragColor=vec4(c,1.);}`});
    const hubMark=new T.BoxGeometry(.016,.04,.019), retainer=new T.TorusGeometry(.856,.009,5,96);
    const clip=new T.TorusGeometry(.17,.013,6,20,Math.PI*.85);
    const barrel=new T.CylinderGeometry(.034,.034,.2,12), rib=new T.BoxGeometry(.015,1.67,.035);
    films.forEach((film,i)=>{
      const g=new T.Group();scene.add(g);
      const tray=mesh(g,face,glass,0,0,-.10);
      tray.add(new T.LineSegments(outline,lineMat));
      mesh(g,new T.BoxGeometry(.145,1.84,.15),dark,-.945,0,0);
      const printed=mesh(g,new T.PlaneGeometry(1.79,.115),new T.MeshBasicMaterial({map:label(film,i,true)}),-.944,0,.083);
      printed.rotation.z=Math.PI/2;
      for(let n=0;n<4;n++)mesh(g,rib,rim,-1.014+n*.014,0,.052);
      for(const y of [-.69,.69])mesh(g,barrel,rim,-.867,y,.084);
      const disc=mesh(g,ring,new T.MeshBasicMaterial({map:label(film,i),side:T.FrontSide}),.075,0,.032);
      const underside=mesh(g,ring,back,.075,0,.022);underside.rotation.y=Math.PI;
      mesh(g,new T.RingGeometry(.085,.135,40),rim,.075,0,.04);
      mesh(g,new T.CircleGeometry(.078,24),dark,.075,0,.045);
      mesh(g,retainer,rim,.075,0,.015);
      for(let j=0;j<12;j++){const a=j*Math.PI/6;const tooth=mesh(g,hubMark,rim,.075+Math.sin(a)*.102,Math.cos(a)*.102,.055);tooth.rotation.z=-a;}
      for(const sx of [-1,1])for(const sy of [-1,1]){
        const tab=mesh(g,clip,rim,.073+sx*.69,sy*.70,.012);
        tab.rotation.z=Math.atan2(sy,sx)-.43*Math.PI;
      }
      const hinge=new T.Group();hinge.position.set(-.865,0,.095);g.add(hinge);
      const lid=mesh(hinge,lidFace,glass,.933,0,0);lid.add(new T.LineSegments(lidEdge,lineMat));
      for(const y of [-.87,.87])mesh(hinge,new T.BoxGeometry(1.78,.016,.055),rim,.932,y,-.013);
      const scratch=[];
      for(let j=0;j<13;j++){const x=Math.sin(j*12.3+i)*.82,y=Math.cos(j*7.1+i)*.81;scratch.push(x,y,.035,x+.024+(j%4)*.017,y+.012,.035);}
      const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(scratch,3));lid.add(new T.LineSegments(sg,new T.LineBasicMaterial({color:0xffffff,opacity:.18,transparent:true})));
      g.userData={index:i,hinge,lid,glass,closeGlass};cases.push(g);
      const pick=mesh(g,new T.BoxGeometry(2.06,1.9,.19),new T.MeshBasicMaterial({visible:false}));pick.userData.index=i;targets.push(pick);
      g.position.set(10+i*1.2,5+i*.2,-3);
    });
  }
  function init(){
    if(!T)throw Error('Three.js unavailable');
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setClearColor(0,0);
    stage.append(renderer.domElement);scene=new T.Scene();camera=new T.PerspectiveCamera(35,1,.1,85);camera.position.z=7;
    scene.add(new T.HemisphereLight(0xf2f6ff,0x4d3846,2.1));
    for(const [x,y,z,color,power] of [[-3,5,5,0xf5f5ff,3],[4,1,3,0xb2d1fe,2],[2,-4,2,0xffdec6,1.4]]){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);}
    const studio=new T.Scene();
    studio.add(new T.Mesh(new T.SphereGeometry(12,24,16),new T.MeshBasicMaterial({color:0x171a22,side:T.BackSide})));
    for(const [x,y,z,w,h] of [[-3,2,3,.56,4.8],[3,3,2,3.8,.36],[1,-2,-3,2.8,.24]]){
      const strip=mesh(studio,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),x,y,z);
      strip.lookAt(0,0,0);
    }
    const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(studio,.025).texture;pmrem.dispose();
    studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    ray=new T.Raycaster();createCases();
    new ResizeObserver(()=>{width=stage.clientWidth;height=stage.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();invalidate();}).observe(stage);
    renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();useFallback();});
  }
  function useFallback(){
    cancelAnimationFrame(frame);frame=0;renderer=null;stage.replaceChildren();fallback=new Image();fallback.className='fallback';fallback.alt='当前影片封面';stage.append(fallback);updateText();
  }
  // All views share a continuous index. A change of layout preserves the selected film.
  function pose(d){
    switch(mode){
      case 'wave':return [d*1.14,Math.sin(d*.95)*.89,-Math.abs(d)*.24,-.32+Math.sin(d*.84)*.65,-.24+d*.18,Math.sin(d*.72)*.36];
      case 'shelf':return [d*1.45,0,-Math.abs(d)*.20,.025,-.87,0];
      case 'arc':return [Math.sin(d*.43)*3.8,Math.cos(d*.43)*1.7-.95,-1.9+Math.cos(d*.43)*1.9,-.12,d*.43,-d*.12];
      default:return [d*.91,d*.49,-d*.49,-.10,-.50,-.075];
    }
  }
  let first=true;
  function draw(now){
    frame=0;const dt=last?Math.min(.075,(now-last)/1000):.033;last=now;
    const k=reduce.matches||first?1:1-Math.exp(-dt*10);first=false;
    let remaining=0;
    function move(obj,key,v){const diff=v-obj[key];remaining=Math.max(remaining,Math.abs(diff));obj[key]=Math.abs(diff)<.001?v:obj[key]+diff*k;}
    const narrow=camera.aspect<.85, baseScale=narrow?.73:1.05;
    cases.forEach((g,i)=>{
      const focused=inspecting&&i===active;
      let [x,y,z,rx,ry,rz]=pose(i-offset);
      let scale=baseScale;
      if(narrow){x*=.77;y*=1.08;z*=.8;}
      if(focused){
        scale=Math.min(1.46, camera.aspect*(opened?1.03:1.78));x=opened?.875*scale*Math.cos(yaw):0;y=.03;z=.42;rx=pitch;ry=yaw;rz=0;
      }else if(inspecting){x+=(i<active?-1:1)*8;z-=5;}
      else if(i===hover)z+=.17;
      move(g.position,'x',x);move(g.position,'y',y);move(g.position,'z',z);
      move(g.rotation,'x',rx);move(g.rotation,'y',ry);move(g.rotation,'z',rz);
      move(g.scale,'x',scale);g.scale.y=g.scale.z=g.scale.x;
      move(g.userData.hinge.rotation,'y',focused&&opened?-Math.PI:0);
      g.userData.lid.material=focused?g.userData.closeGlass:g.userData.glass;
    });
    renderer.render(scene,camera);if(remaining>.001)invalidate();
  }
  function hit(e){
    const r=stage.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
    return ray.intersectObjects(targets,false)[0]?.object.userData.index ?? -1;
  }
  function scrollToIndex(v){
    offset=clamp(v,0,films.length-1);active=Math.round(offset);updateText();
  }
  stage.addEventListener('wheel',e=>{
    if(!renderer||inspecting)return;e.preventDefault();
    const axis=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    scrollToIndex(offset+axis*(e.deltaMode===1?16:e.deltaMode===2?height:1)/210);
  },{passive:false});
  stage.onpointerdown=e=>{if(e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,offset,pitch,yaw,drag:false};stage.setPointerCapture(e.pointerId);};
  stage.onpointermove=e=>{
    if(!gesture){if(renderer&&!inspecting&&e.pointerType==='mouse'){const n=hit(e);if(n!==hover){hover=n;invalidate();}}return;}
    if(e.pointerId!==gesture.id)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(Math.hypot(dx,dy)>5)gesture.drag=true;
    if(!gesture.drag)return;
    if(inspecting){yaw=gesture.yaw+dx*.013;pitch=gesture.pitch+dy*.011;invalidate();}
    else scrollToIndex(gesture.offset-(Math.abs(dx)>Math.abs(dy)?dx:dy)/Math.max(90,width*.18));
  };
  stage.onpointerup=e=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    if(!gesture.drag){if(inspecting){opened=!opened;updateText();}else{const i=renderer?hit(e):active;if(i>=0)choose(i,true);}}
    else if(!inspecting)choose(Math.round(offset));
    gesture=null;
  };
  stage.onpointercancel=()=>{gesture=null;};
  try{init();}catch(error){useFallback();}
  choose(Math.floor((films.length-1)/2));
})();