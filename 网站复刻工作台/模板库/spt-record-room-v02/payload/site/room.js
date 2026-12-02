(() => {
  'use strict';
  const films=window.SPT_FILMS;
  const $=s=>document.querySelector(s);
  const stage=$('#stage'),rail=$('#rail'),book=$('#book'),player=$('#player'),video=$('video');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const modes=['skew','wave','shelf','arc'], marks=[...document.querySelectorAll('.marks span')];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let active=0,offset=0,mode=modes[0],inspecting=false,opened=false,rear=false;
  let pitch=0,yaw=0,renderer,scene,camera,ray,frame=0,last=0;
  let width=1,height=1,gesture,fallback,hover=-1,page=0;
  const cases=[],targets=[];
  let displayed=-1,indexFocus=0,indexOpen=false,lookX=0,lookY=0;
  function sceneState(){
    document.body.dataset.room=player.open?'project':indexOpen?'index':inspecting?'inspect':'browse';
    invalidate();
  }
  function lightFilm(i){
    if(displayed===i)return;
    displayed=i;const film=films[i];document.body.style.setProperty('--accent',film.color);
    const wash=$('#wash'),previous=$('#afterglow'),image=new Image();
    image.onload=()=>{
      if(displayed!==i)return;
      previous.style.backgroundImage=wash.style.backgroundImage;
      wash.style.backgroundImage='url("light/'+film.id+'.webp")';
      wash.style.backgroundPosition=(46+i*1.2)+'% 46%';
      if(!reduce.matches&&previous.style.backgroundImage)previous.animate([{opacity:.48},{opacity:0}],{duration:470,easing:'ease-out'});
    };
    image.src='light/'+film.id+'.webp';
  }

  function explain(){
    $('#hint').textContent=!inspecting?'滚动挑片 · 点盒取出 · 拖动滑轨换陈列':rear?'拖动翻回正面 · 点空处放回':opened?'点盘面放映 · 点盖合盒 · 点空处放回':'点盒盖打开 · 拖动翻看盒背 · 点空处放回';
    if(fallback)$('#hint').textContent=!inspecting?'滑动挑片 · 点封面取出':rear?'拖动翻回 · 点空处放回':opened?'点封面放映 · 点空处放回':'点封面打开 · 拖动看资料';
    $('#liner').hidden=!inspecting||!rear;
    stage.dataset.side=rear?'back':'front';
  }
  function syncSide(value){if(value!==rear){rear=value;explain();}}
  function updateText(){
    const film=films[active],n=modes.indexOf(mode);
    if($('#title').textContent!==film.title){const caption=$('.caption');caption.classList.remove('changed');void caption.offsetWidth;caption.classList.add('changed');}lightFilm(active);sceneState();$('#title').textContent=film.title;$('#meta').textContent=film.genre+'　/　'+film.duration;
    $('#liner').textContent=film.intro;$('#position').textContent=String(active+1).padStart(2,'0');
    stage.dataset.active=active;stage.dataset.mode=mode;stage.dataset.view=inspecting?'inspect':'browse';stage.dataset.lid=opened?'open':'closed';
    rail.value=n;rail.disabled=inspecting||!!fallback;rail.setAttribute('aria-valuetext',marks[n].textContent);
    marks.forEach((m,i)=>m.classList.toggle('chosen',i===n));
    if(fallback){fallback.src='covers/'+film.id+'.webp';stage.dataset.fallback='true';}
    explain();invalidate();
  }
  function choose(i,detail=false){
    active=clamp(i,0,films.length-1);offset=active;inspecting=detail;opened=false;rear=false;pitch=0;yaw=0;hover=-1;updateText();
  }
  function playFilm(){
    const f=films[active];$('#playing').textContent=f.title;$('#original').href=f.origin;$('#playStatus').textContent='';
    let ox=innerWidth*.5,oy=innerHeight*.5;
    if(renderer){const p=cases[active].userData.playable.getWorldPosition(new T.Vector3()).project(camera),r=stage.getBoundingClientRect();
      ox=r.left+(p.x+1)*r.width/2;oy=r.top+(1-p.y)*r.height/2;
    }
    player.style.setProperty('--ox',ox+'px');player.style.setProperty('--oy',oy+'px');
    video.poster='covers/'+f.id+'.webp';player.showModal();sceneState();video.src=f.video;video.play().catch(()=>{});
  }
  video.onerror=()=>{if(player.open)$('#playStatus').textContent='这部影片暂时无法载入，可打开原发布页观看。';};
  player.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();player.classList.remove('leaving');sceneState();stage.focus({preventScroll:true});});
  function toggleLid(){opened=!opened;updateText();}
  function renderPage(){
    const spread=$('#spread');spread.replaceChildren();
    const title=document.createElement('h2');title.id='book-title';title.textContent=page===2?'关于工作室':'作品索引';spread.append(title);
    if(page<2){
      const list=document.createElement('ul');
      films.slice(page*4,page*4+4).forEach((f,j)=>{
        const row=document.createElement('li'),b=document.createElement('button'),img=new Image(),duration=document.createElement('small');
        b.dataset.slot=String(page*4+j+1).padStart(2,'0');
        const preview=()=>{indexFocus=page*4+j;lightFilm(indexFocus);invalidate();};
        b.onpointerenter=preview;b.onfocus=preview;
        img.src='covers/'+f.id+'.webp';img.alt='';duration.textContent=f.duration;b.append(img,f.title,duration);row.append(b);list.append(row);
        b.onclick=()=>{indexOpen=false;book.close();choose(page*4+j,true);stage.focus({preventScroll:true});};
      });spread.append(list);
    }else{
      const section=document.createElement('section');section.className='studio';
      const heading=document.createElement('h3');heading.textContent='SPT Studio';
      const p=document.createElement('p');p.textContent='这间放映室收录工作室发布的八部作品，涵盖城市形象片、剧情动画、时尚及品牌广告。';
      const link=document.createElement('a');link.href='https://square.aigcsdm.com/user/930';link.target='_blank';link.rel='noopener';link.textContent='查看工作室发布主页 ↗';section.append(heading,p,link);spread.append(section);
    }
    $('#prevpage').disabled=page===0;$('#nextpage').disabled=page===2;$('#pagecount').textContent=(page+1)+' / 3';
    spread.classList.remove('turn');void spread.offsetWidth;spread.classList.add('turn');
  }
  function turn(sign){page=clamp(page+sign,0,2);if(page<2)indexFocus=page*4;lightFilm(indexFocus);renderPage();invalidate();}
  $('#prevpage').onclick=()=>turn(-1);$('#nextpage').onclick=()=>turn(1);
  $('#indexbook').onclick=()=>{indexOpen=true;indexFocus=active;page=Math.floor(active/4);renderPage();book.showModal();sceneState();};
  let paperTouch,swiped=false;
  $('#spread').addEventListener('touchstart',e=>{swiped=false;paperTouch=e.touches[0].clientX;},{passive:true});
  $('#spread').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-paperTouch;if(Math.abs(dx)>50){swiped=true;turn(dx<0?1:-1);}},{passive:true});
  $('#spread').addEventListener('click',e=>{if(swiped){swiped=false;e.stopPropagation();e.preventDefault();}},true);
  book.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1);}};
  book.addEventListener('close',()=>{indexOpen=false;lightFilm(active);sceneState();});
  function endProjection(){
    if(player.classList.contains('leaving'))return;video.pause();
    if(reduce.matches){player.close();return;}
    player.classList.add('leaving');setTimeout(()=>{if(player.open)player.close();},365);
  }
  player.addEventListener('cancel',e=>{e.preventDefault();endProjection();});
  for(const dialog of [book,player]){
    dialog.querySelector('[data-dismiss]').onclick=dialog===player?endProjection:()=>book.close();dialog.onclick=e=>{
      if(e.target!==book)return;
      const film=renderer?hit(e):-1;
      indexOpen=false;book.close();if(film>=0){choose(film,true);stage.focus({preventScroll:true});}
    };
  }
  rail.oninput=()=>{mode=modes[Number(rail.value)];updateText();};
  function flip(){if(fallback)syncSide(inspecting && Math.cos(yaw)*Math.cos(pitch)<-.24);invalidate();}
  stage.onkeydown=e=>{
    if(e.key==='Escape'&&inspecting)choose(active);
    else if(e.key==='Enter'){if(!inspecting)choose(active,true);else if(rear){yaw=pitch=0;flip();}else if(opened)playFilm();else toggleLid();}
    else if(e.key===' '&&inspecting)toggleLid();
    else if(e.key.startsWith('Arrow')){const sign=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
      if(inspecting){if(['ArrowUp','ArrowDown'].includes(e.key))pitch+=sign*.5;else yaw+=sign*.55;flip();}else choose(active+sign);
    }else return;e.preventDefault();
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
  function sleeve(film,i) {
    const c=document.createElement('canvas');c.width=760;c.height=310;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#eee4c8';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#713923';ctx.fillRect(0,0,17,c.height);
    ctx.fillStyle='#313324';ctx.font='23px monospace';ctx.fillText('SPT STUDIO   /   LINER NOTES                    '+String(i+1).padStart(2,'0'),35,45);
    ctx.font='bold 46px sans-serif';ctx.fillText(film.title,35,112,690);
    ctx.font='25px sans-serif';ctx.fillText(film.genre+'     '+film.duration,35,157);
    ctx.fillRect(35,176,690,2);ctx.font='26px sans-serif';
    const chars=Array.from(film.intro);let line='',y=222;
    for(const ch of chars){if(ctx.measureText(line+ch).width>680){ctx.fillText(line,35,y);line='';y+=37;}line+=ch;}
    ctx.fillText(line,35,y);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;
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
      const playable=mesh(g,new T.CircleGeometry(.85,48),new T.MeshBasicMaterial({visible:false}),.075,0,.065);
      const jacket=mesh(g,new T.PlaneGeometry(1.83,.75),new T.MeshBasicMaterial({map:sleeve(film,i)}),.04,-.49,-.127);jacket.rotation.y=Math.PI;
      g.userData={index:i,hinge,lid,glass,closeGlass,playable};cases.push(g);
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
    new ResizeObserver(()=>{if(!renderer)return;width=stage.clientWidth;height=stage.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();invalidate();}).observe(stage);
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
    const narrow=camera.aspect<.8,halfWidth=7*Math.tan(35*Math.PI/360)*camera.aspect;
    cases.forEach((g,i)=>{
      const d=i-offset,focused=inspecting&&i===active&&!indexOpen;
      let [x,y,z,rx,ry,rz]=pose(d),scale=narrow?Math.min(.69,halfWidth*.67):1.12;
      if(mode==='skew'){
        const trail=Math.abs(d);
        x=d*.61;y=trail*.26;z=-trail*.69;
        rx=.13+Math.min(trail,4)*.026;ry=-.35-d*.07;rz=-.19+Math.min(trail,5)*.026;
      }
      if(narrow){x*=.74;y*=.78;z*=.85;}
      x+=(narrow?0:halfWidth*.36)+lookX*.055;
      y+=(narrow?.44:.05)+lookY*.035;
      if(indexOpen){
        const d=i-indexFocus;
        scale=narrow?Math.min(.58,halfWidth*.54):.87;
        x=(narrow?0:halfWidth*.51)+d*(narrow?.38:.56);
        y=(narrow?1.02:.08)+d*.22;z=-Math.abs(d)*.75;rx=.13;ry=d===0?-.08:-.95;rz=-.07;
      }else if(focused){
        scale=Math.min(1.46,camera.aspect*(opened?1.03:1.78));x=opened?.875*scale*Math.cos(yaw):0;
        y=.03;z=.42;rx=pitch;ry=yaw;rz=0;
      }else if(inspecting){x+=(i<active?-1:1)*9;z-=6;}
      else if(i===hover)z+=.11;
      move(g.position,'x',x);move(g.position,'y',y);move(g.position,'z',z);
      move(g.rotation,'x',rx);move(g.rotation,'y',ry);move(g.rotation,'z',rz);
      move(g.scale,'x',scale);g.scale.y=g.scale.z=g.scale.x;
      move(g.userData.hinge.rotation,'y',focused&&opened?-Math.PI:0);
      g.userData.lid.material=focused?g.userData.closeGlass:g.userData.glass;
    });
    syncSide(inspecting && Math.cos(cases[active].rotation.y)*Math.cos(cases[active].rotation.x)<-.24);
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
  function contact(e){
    if(!renderer){const r=fallback.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom?'case':'empty';}
    const index=hit(e);if(!inspecting)return index;
    const parts=cases[active].userData;
    const surfaces=ray.intersectObjects([parts.lid,parts.playable],false);
    if(!rear&&surfaces.length){return surfaces[0].object===parts.lid?'lid':'disc';}
    return index===active?'case':'empty';
  }
  stage.addEventListener('wheel',e=>{
    if(inspecting||e.ctrlKey)return;e.preventDefault();
    const axis=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    scrollToIndex(offset+axis*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1)/210);
  },{passive:false});
  stage.onpointerdown=e=>{if(e.button!==0||gesture)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,offset,pitch,yaw,drag:false};stage.setPointerCapture(e.pointerId);};
  stage.onpointermove=e=>{
    if(!gesture){if(renderer&&!inspecting&&e.pointerType==='mouse'){if(!reduce.matches){lookX=e.clientX/width-.5;lookY=.5-e.clientY/height;invalidate();}const index=hit(e);if(index!==hover){hover=index;invalidate();}}return;}
    if(e.pointerId!==gesture.id)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(Math.hypot(dx,dy)>6)gesture.drag=true;
    if(!gesture.drag)return;
    if(inspecting){yaw=gesture.yaw+dx*.013;pitch=gesture.pitch+dy*.011;flip();}
    else scrollToIndex(gesture.offset-(Math.abs(dx)>Math.abs(dy)?dx:dy)/Math.max(85,stage.clientWidth*.18));
  };
  stage.onpointerup=e=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    if(!gesture.drag){const target=contact(e);
      if(!inspecting){if(fallback&&target==='case')choose(active,true);else if(typeof target==='number'&&target>=0)choose(target,true);}
      else if(target==='empty')choose(active);
      else if(rear){yaw=pitch=0;flip();}
      else if(opened&&(target==='disc'||fallback))playFilm();
      else if(!opened||target==='lid')toggleLid();
    }else if(!inspecting)choose(Math.round(offset));
    gesture=null;
  };
  stage.onpointercancel=()=>{gesture=null;if(!inspecting)choose(active);};
  stage.onpointerleave=()=>{if(!gesture&&hover!==-1){hover=-1;invalidate();}};
  try{init();}catch(error){useFallback();}
  choose(0);
})();