(() => {
  'use strict';
  const films=window.SPT_FILMS;
  const $=selector=>document.querySelector(selector);
  const stage=$('#stage'),player=$('#player'),video=$('video'),seek=$('#seek');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const cases=[],targets=[],flat=[];
  let offset=Math.floor((films.length-1)/2),hover=-1,renderer,scene,camera,ray,frame=0,last=0;
  let width=1,height=1,gesture,quietTimer,muted=false;
  const home=stage.parentElement,light=$('.room-light'),slot=$('.slot'),tray=$('.tray');
  let sequence=null,cueFrame=0,generation=0;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const interval=(t,start,end)=>ease((t-start)/(end-start));
  function illuminate(x,y){
    light.style.setProperty('--mx',(x*100)+'%');light.style.setProperty('--my',(y*100)+'%');
    light.style.setProperty('--drift',((x-.5)*36)+'px');
  }
  function select(value){
    offset=clamp(value,0,films.length-1);
    const i=Math.round(offset);
    stage.dataset.active=i;light.style.setProperty('--tint',films[i].color);illuminate(.22+.58*i/(films.length-1),.68-.32*i/(films.length-1));stage.setAttribute('aria-label',films[i].title+'，方向键选片，回车播放');
    if(flat.length)layoutFlat();else invalidate();
  }
  function phase(name){
    if(player.dataset.phase!==name)player.dataset.phase=name;
  }
  const sample=document.createElement('canvas');sample.width=8;sample.height=5;
  const pixels=sample.getContext('2d',{willReadFrequently:true});
  let ambientOK=true,lastSample=0;
  function roomReflection(){
    if(!ambientOK||reduce.matches||player.dataset.phase!=='watch'||video.readyState<2||performance.now()-lastSample<500)return;
    lastSample=performance.now();
    try{
      pixels.drawImage(video,0,0,8,5);const rgba=pixels.getImageData(0,0,8,5).data;
      let red=0,green=0,blue=0;
      for(let p=0;p<rgba.length;p+=4){red+=rgba[p];green+=rgba[p+1];blue+=rgba[p+2];}
      player.style.setProperty('--tube-light','rgb('+[red,green,blue].map(v=>Math.round(v/40)).join(',')+')');
    }catch{ambientOK=false;}
  }
  function playFilm(i){
    if(i<0||player.open)return;
    const film=films[i];player.dataset.film=film.id;
    player.setAttribute('aria-label',film.title);video.poster='covers/'+film.id+'.webp';
    player.classList.remove('quiet','paused');$('#retry').hidden=true;seek.value=0;
    player.style.setProperty('--tube-light',film.color);ambientOK=true;lastSample=0;
    const serial=++generation;
    sequence={i,progress:0,last:performance.now(),lift:null,flatDisc:null,
      poses:renderer?cases.map(g=>({p:g.position.clone(),r:g.rotation.clone(),s:g.scale.x})):[]};
    cancelAnimationFrame(frame);frame=0;gesture=null;
    phase('open');player.append(stage);stage.inert=true;player.showModal();
    video.muted=true;
    video.src='https://busyddbb.github.io/spt-studio-preview/film-library/films/'+film.id+'.mp4';
    // Prime the chosen media inside the tap, silently, before the set is powered up.
    video.play().then(()=>{
      if(generation===serial&&player.open&&player.dataset.phase!=='watch'){video.pause();video.currentTime=0;}
    }).catch(()=>{});
    cueFrame=requestAnimationFrame(choreograph);
  }
  function leave(){
    if(!player.open)return;
    ++generation;cancelAnimationFrame(cueFrame);video.pause();player.close();
    video.removeAttribute('src');video.load();clearTimeout(quietTimer);
    if(sequence){
      const picked=cases[sequence.i];
      if(picked){
        const disc=picked.userData.record;
        picked.add(disc);disc.position.set(.075,0,.032);disc.rotation.set(0,0,0);disc.scale.setScalar(1);disc.visible=true;
        picked.userData.hinge.rotation.y=0;
      }
      sequence.flatDisc?.remove();
    }
    sequence=null;home.append(stage);stage.inert=false;stage.style.opacity='';
    flat.forEach(b=>{b.style.visibility='';b.style.opacity='';b.classList.remove('focus-case','emptied');});
    first=true;phase('idle');select(offset);stage.focus({preventScroll:true});
  }
  function wake(){player.classList.remove('quiet');clearTimeout(quietTimer);if(!video.paused)quietTimer=setTimeout(()=>player.classList.add('quiet'),2200);}
  function startFilm(){video.play().catch(()=>{if(player.open){player.classList.add('paused');wake();}});}
  function toggle(){if(video.paused)startFilm();else video.pause();wake();}
  $('#back').onclick=leave;video.onended=leave;player.oncancel=e=>{e.preventDefault();leave();};
  $('#toggle').onclick=toggle;video.onclick=toggle;video.onplay=()=>{player.classList.remove('paused');wake();};video.onpause=()=>{player.classList.add('paused');wake();};
  $('#sound').onclick=()=>{muted=!muted;video.muted=muted;$('#sound').setAttribute('aria-pressed',String(muted));wake();};
  seek.oninput=()=>{if(Number.isFinite(video.duration))video.currentTime=video.duration*(seek.value/1000);wake();};
  video.ontimeupdate=()=>{roomReflection();if(video.duration)seek.value=Math.round(video.currentTime*1000/video.duration);};
  video.onerror=()=>{if(player.open&&video.hasAttribute('src')){$('#retry').hidden=false;wake();}};
  $('#retry').onclick=()=>{$('#retry').hidden=true;video.load();startFilm();};player.onpointermove=wake;

  stage.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();playFilm(Math.round(offset));}
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();select(Math.round(offset)+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1));
    }
  };
  const T=window.THREE;
  function invalidate(){if(renderer && !frame && !sequence)frame=requestAnimationFrame(draw);}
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
  function cover(film){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=640;
    const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    ctx.fillStyle=film.color;ctx.fillRect(0,0,640,640);
    const img=new Image();
    img.onload=()=>{
      ctx.drawImage(img,0,0,640,640);
      const fade=ctx.createLinearGradient(0,330,0,640);
      fade.addColorStop(0,'transparent');fade.addColorStop(1,'#06090ee8');
      ctx.fillStyle=fade;ctx.fillRect(0,318,640,322);texture.needsUpdate=true;invalidate();
    };
    img.src='covers/'+film.id+'.webp';return texture;
  }
  function createCases(){
    const face=plate(2.04,1.88),lidFace=plate(1.87,1.85);
    const glass=new T.MeshPhysicalMaterial({color:0xdbedf2,metalness:.15,roughness:.15,transparent:true,opacity:.11,clearcoat:1,depthWrite:false});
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
      const printed=mesh(g,new T.PlaneGeometry(1.79,.115),new T.MeshBasicMaterial({color:film.color}),-.944,0,.083);
      printed.rotation.z=Math.PI/2;
      for(let n=0;n<4;n++)mesh(g,rib,rim,-1.014+n*.014,0,.052);
      for(const y of [-.69,.69])mesh(g,barrel,rim,-.867,y,.084);
      const record=new T.Group();record.position.set(.075,0,.032);g.add(record);
      mesh(record,ring,new T.MeshBasicMaterial({map:cover(film),side:T.FrontSide}));
      const underside=mesh(record,ring,back,0,0,-.010);underside.rotation.y=Math.PI;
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
      g.userData={index:i,hinge,record};cases.push(g);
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
    new ResizeObserver(()=>{
      if(!renderer)return;
      width=stage.clientWidth;
      const framing=frameSize();height=framing.height;
      renderer.setSize(width,stage.clientHeight,false);
      // Extend the original camera frame into the space freed by the text controls.
      camera.setViewOffset(width,height,0,-framing.top,width,stage.clientHeight);
      invalidate();
    }).observe(stage);
    renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();useFallback();});
  }
  function frameSize(){
    const style=getComputedStyle(stage),top=parseFloat(style.getPropertyValue('--top'));
    const bottom=parseFloat(style.getPropertyValue('--bottom'));
    return {top,height:Math.max(1,stage.clientHeight-top-bottom)};
  }
  function layoutFlat(){
    const framing=frameSize(),h=framing.height,w=stage.clientWidth,narrow=w/h<.85;
    flat.forEach((b,i)=>{
      const d=i-offset,z=-d*.49*(narrow?.8:1);
      const unit=h/(2*Math.tan(35*Math.PI/360)*(7-z));
      const size=unit*(narrow?.73:1.05);
      b.style.width=size*1.82+'px';b.style.height=size*1.88+'px';
      b.style.left=w*.5+unit*d*.91*(narrow?.77:1)+'px';
      b.style.top=framing.top+h*.5-unit*d*.49*(narrow?1.08:1)+'px';
      b.style.zIndex=String(films.length-i);
    });
  }
  function useFallback(){
    if(flat.length)return;
    cancelAnimationFrame(frame);frame=0;renderer=null;stage.replaceChildren();
    films.forEach((film,i)=>{
      const b=document.createElement('div');b.className='flat-case';b.dataset.index=i;
      b.style.setProperty('--spine',film.color);b.style.setProperty('--cover','url(covers/'+film.id+'.webp)');
      flat.push(b);stage.append(b);
    });
    new ResizeObserver(layoutFlat).observe(stage);layoutFlat();
  }
  let first=true;
  function draw(now){
    frame=0;const dt=last?Math.min(.075,(now-last)/1000):.033;last=now;
    const k=reduce.matches||first?1:1-Math.exp(-dt*10);first=false;
    let remaining=0;
    function move(obj,key,v){const diff=v-obj[key];remaining=Math.max(remaining,Math.abs(diff));obj[key]=Math.abs(diff)<.001?v:obj[key]+diff*k;}
    const narrow=camera.aspect<.85, baseScale=narrow?.73:1.05;
    cases.forEach((g,i)=>{
      const d=i-offset;
      const x=d*.91*(narrow?.77:1),y=d*.49*(narrow?1.08:1);
      const z=-d*.49*(narrow?.8:1)+(i===hover?.17:0);
      const rx=-.10,ry=-.50,rz=-.075,scale=baseScale;
      move(g.position,'x',x);move(g.position,'y',y);move(g.position,'z',z);
      move(g.rotation,'x',rx);move(g.rotation,'y',ry);move(g.rotation,'z',rz);
      move(g.scale,'x',scale);g.scale.y=g.scale.z=g.scale.x;
    });
    renderer.render(scene,camera);if(remaining>.001)invalidate();
  }
  // Project the physical tray into the same Three.js camera as the selected case.
  function worldAt(x,y,z){
    const p=new T.Vector3(x/stage.clientWidth*2-1,1-y/stage.clientHeight*2,0).unproject(camera);
    p.sub(camera.position);
    return p.multiplyScalar((z-camera.position.z)/p.z).add(camera.position);
  }
  function animateCase(seq,t,focus,landing,bayWidth){
    const picked=cases[seq.i],pose=seq.poses[seq.i];
    const enter=interval(t,0,.26),opening=interval(t,.15,.43),flight=interval(t,.41,.76);
    const scale=worldAt(focus.x+focus.size/2,focus.y,.55).x-worldAt(focus.x,focus.y,.55).x;
    const dest=worldAt(focus.x,focus.y,.55);
    cases.forEach((g,i)=>{
      if(i===seq.i)return;
      const p=seq.poses[i].p,sign=i<seq.i?-1:1;
      g.position.set(p.x+sign*enter*12,p.y-enter*.4,p.z-enter*3);
    });
    picked.position.copy(pose.p).lerp(dest,enter);
    picked.rotation.set(lerp(pose.r.x,-.12,enter),lerp(pose.r.y,-.12,enter),lerp(pose.r.z,-.035,enter));
    picked.scale.setScalar(lerp(pose.s,scale,enter));picked.userData.hinge.rotation.y=-2.76*opening;
    const record=picked.userData.record;
    if(t>=.41){
      if(!seq.lift){
        scene.updateMatrixWorld(true);scene.attach(record);
        seq.lift={p:record.position.clone(),s:record.scale.x,r:record.rotation.clone()};
      }
      const start=seq.lift,to=worldAt(landing.x,landing.y,1);
      record.position.copy(start.p).lerp(to,flight);
      record.position.y+=Math.sin(flight*Math.PI)*.88;record.position.z+=Math.sin(flight*Math.PI)*.6;
      const size=(worldAt(landing.x+bayWidth*.39,landing.y,1).x-to.x)/.842;
      record.scale.setScalar(lerp(start.s,size,flight));
      record.rotation.set(lerp(start.r.x,-1.34,flight)-.19*interval(t,.8,.91),
        lerp(start.r.y,0,flight),lerp(start.r.z,.75,flight));record.visible=t<.905;
      picked.position.y-=interval(t,.66,.92)*6;
    }
    renderer.render(scene,camera);
  }
  function animateFlat(seq,t,focus,landing,bayWidth){
    const b=flat[seq.i];if(!b)return;
    if(!seq.flatStart){const r=b.getBoundingClientRect();seq.flatStart={x:r.left+r.width/2,y:r.top+r.height/2,w:b.offsetWidth};}
    const enter=interval(t,0,.26),flight=interval(t,.41,.76),start=seq.flatStart;
    flat.forEach((item,i)=>{if(i!==seq.i)item.style.opacity=1-enter;});
    b.classList.add('focus-case');b.style.left=lerp(start.x,focus.x,enter)+'px';b.style.top=lerp(start.y,focus.y,enter)+'px';
    b.style.width=lerp(start.w,focus.size,enter)+'px';b.style.height=lerp(start.w,focus.size,enter)*.94+'px';
    b.style.setProperty('--angle',(-157*interval(t,.15,.43))+'deg');
    if(t>=.41){
      b.classList.add('emptied');b.style.opacity=1-interval(t,.66,.92);
      if(!seq.flatDisc){const f=document.createElement('i');f.className='flat-flight';f.style.setProperty('--cover','url(covers/'+films[seq.i].id+'.webp)');stage.append(f);seq.flatDisc=f;}
      const f=seq.flatDisc,size=lerp(focus.size*.85,bayWidth*.78,flight);
      f.style.width=f.style.height=size+'px';f.style.left=lerp(focus.x,landing.x,flight)+'px';
      f.style.top=lerp(focus.y,landing.y,flight)-Math.sin(flight*Math.PI)*stage.clientHeight*.15+'px';
      f.style.transform='translate(-50%,-50%) scaleY('+lerp(1,.19,flight)+') rotate('+flight*40+'deg)';
      f.hidden=t>=.905;
    }
  }
  function choreograph(now){
    const seq=sequence;if(!seq||!player.open)return;
    const dt=Math.max(0,Math.min(100,now-seq.last));seq.last=now;
    seq.progress=Math.min(1,seq.progress+dt/(reduce.matches?1850:3950));
    // Reduced motion uses held poses rather than a fast flight across the screen.
    const p=seq.progress;
    let t=p;
    if(reduce.matches)t=p<.23?.25:p<.47?.44:p<.72?.77:p<.88?.89:p<1?.95:1;
    const w=stage.clientWidth,h=stage.clientHeight,portrait=w/h<.8;
    const focus={x:w*(portrait?.63:.32),y:h*(portrait?.25:.46),size:Math.min(w*(portrait?.49:.26),h*.39)};
    const bay=slot.getBoundingClientRect();
    tray.style.setProperty('--depth',bay.width*.48+'px');
    tray.style.setProperty('--extension',.025+.975*interval(t,.21,.44)*(1-interval(t,.79,.915)));
    const well=tray.firstElementChild.getBoundingClientRect(),landing={x:well.left+well.width/2,y:well.top+well.height/2};
    phase(t<.41?'open':t<.79?'transfer':t<.915?'load':'ignite');
    if(renderer&&seq.poses.length)animateCase(seq,t,focus,landing,bay.width);
    else animateFlat(seq,t,focus,landing,bay.width);
    if(t<1){cueFrame=requestAnimationFrame(choreograph);return;}
    phase('watch');video.muted=muted;if(video.readyState)video.currentTime=0;startFilm();wake();
  }
  function hit(e){
    const r=stage.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
    return ray.intersectObjects(targets,false)[0]?.object.userData.index ?? -1;
  }
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;e.preventDefault();
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    select(offset+delta*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1)/210);
  },{passive:false});
  stage.onpointerdown=e=>{
    if(e.button!==0||gesture)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,offset,drag:false};
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    if(!gesture){
      if(e.pointerType==='mouse')illuminate(e.clientX/stage.clientWidth,e.clientY/stage.clientHeight);
      if(renderer&&e.pointerType==='mouse'){const n=hit(e);if(n!==hover){hover=n;invalidate();}}
      return;
    }
    if(e.pointerId!==gesture.id)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(Math.hypot(dx,dy)>5)gesture.drag=true;
    if(gesture.drag)select(gesture.offset-(Math.abs(dx)>Math.abs(dy)?dx:dy)/Math.max(90,stage.clientWidth*.18));
  };
  stage.onpointerup=e=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    const drag=gesture.drag;gesture=null;
    if(drag){select(Math.round(offset));return;}
    const flatCase=renderer?null:document.elementFromPoint(e.clientX,e.clientY)?.closest('.flat-case');
    const i=renderer?hit(e):flatCase?Number(flatCase.dataset.index):-1;
    if(i>=0)playFilm(i);
  };
  stage.onpointercancel=()=>{gesture=null;select(Math.round(offset));};
  stage.onpointerleave=()=>{if(hover!==-1&&!gesture){hover=-1;invalidate();}};
  try{init();}catch{useFallback();}
  select(offset);
})();