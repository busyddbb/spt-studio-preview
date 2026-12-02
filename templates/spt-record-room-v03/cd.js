(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const stage = $('#stage'), rack = $('#rack'), drawer = $('.drawer'), slot = $('.slot');
  const player = $('#player'), video = $('video'), seek = $('#seek');
  const films = window.discs, count = films.length, reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const T = window.THREE;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const wrap = n => ((n % count) + count) % count;
  const smooth = t => { t=clamp(t,0,1);return t*t*(3-2*t); };
  const mix = (a,b,t) => a+(b-a)*t;
  let position=1, target=1, active=1, selected=-1, state='browse', drag, blockClick=false;
  let frame=0,last=0,entered=0,snapTimer,quietTimer,stamp=0,muted=false,width,height,diameter,slotRect;
  let renderer,scene,camera;
  const meshes=[],buttons=[],lift=Array(count).fill(0);
  let hover=-1;
  function invalidate(){if(!frame)frame=requestAnimationFrame(draw);}
  function center(i){target+=wrap(i-target+count/2)-count/2;target=Math.round(target);invalidate();}
  films.forEach((film,i)=>{
    const b=document.createElement('button');b.type='button';b.className='disc';
    b.setAttribute('aria-label','播放'+film.title);b.style.setProperty('--cover','url(light/'+film.id+'.webp)');
    b.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=i;invalidate();}};
    b.onpointerleave=()=>{if(hover===i){hover=-1;invalidate();}};
    b.onclick=()=>{if(!blockClick&&state==='browse')load(i);};
    b.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
        e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?count-1:wrap(i+(e.key==='ArrowLeft'?-1:1));
        center(n);buttons[n].focus({preventScroll:true});
      }
    };
    rack.append(b);buttons.push(b);
  });
  function setState(value){state=value;stage.dataset.state=value;stage.classList.toggle('inserting',value==='insert'||value==='eject');stage.classList.toggle('loaded',value==='play');}
  function fallback(){if(renderer)renderer.domElement.hidden=true;renderer=null;stage.classList.remove('webgl');invalidate();}
  function makeScene(){
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
    stage.append(renderer.domElement);scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,1,5000);camera.position.z=2000;
    const geometry=new T.RingGeometry(.118,1,144,1);
    const vertex='varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    const fragment=`varying vec2 p;uniform sampler2D cover;uniform vec2 crop;uniform float turn;uniform float ready;
      void main(){
        float r=length(p),a=atan(p.y,p.x),phase=a+turn;
        float shine=.5+.5*cos(phase*2.-.7);
        vec3 prism=.63+.32*cos(phase*2.6+vec3(.6,2.65,4.35)+r*.65);
        float flare=pow(shine,8.);
        vec3 metal=mix(vec3(.63,.65,.69),prism,.18+.59*pow(shine,2.))+vec3(.30)*flare;
        metal+=.035*sin(r*480.)+.06*sin(phase*5.);
        vec3 art=texture2D(cover,vec2(.5)+p*crop*.58).rgb;
        vec3 ink=art*(.86+.12*shine)+vec3(.14)*pow(shine,12.);
        float printArea=(1.-smoothstep(.864,.871,r))*smoothstep(.255,.263,r)*ready;
        vec3 c=mix(metal,ink,printArea);
        c=mix(c,vec3(.86,.88,.9),.44*(1.-smoothstep(.131,.141,r)));
        c*=1.-.46*(1.-smoothstep(.004,.012,abs(r-.242)));
        c+=.19*(1.-smoothstep(.002,.007,abs(r-.266)));
        c*=1.-.58*smoothstep(.984,1.,r);
        c+=.17*(1.-smoothstep(.001,.006,abs(r-.977)));
        gl_FragColor=vec4(c,1.);
      }`;
    for(const film of films){
      const uniforms={cover:{value:null},crop:{value:new T.Vector2(1,1)},turn:{value:0},ready:{value:0}};
      const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide});
      const disc=new T.Mesh(geometry,material);meshes.push(disc);scene.add(disc);
      new T.TextureLoader().load('light/'+film.id+'.webp',tex=>{
        const a=tex.image.width/tex.image.height;uniforms.crop.value.set(Math.min(1,1/a),Math.min(1,a));
        uniforms.cover.value=tex;uniforms.ready.value=1;invalidate();
      },undefined,fallback);
    }
    renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});stage.classList.add('webgl');
  }
  function measure(){
    width=stage.clientWidth;height=stage.clientHeight;diameter=Math.min(width*.72,height*.55,650);slotRect=slot.getBoundingClientRect();
    drawer.style.height=clamp(slotRect.width*.34,27,105)+'px';
    if(renderer){renderer.setSize(width,height,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();}
    invalidate();
  }
  function draw(now){
    frame=0;const dt=Math.min(65,now-last||16);last=now;
    position=mix(position,target,reduce.matches?1:1-Math.exp(-dt/85));
    if(Math.abs(target-position)<.001)position=target;
    active=wrap(Math.round(position));stage.dataset.active=active;
    const t=state==='insert'?clamp((now-entered)/(reduce.matches?95:1650),0,1):
      state==='eject'?1-clamp((now-entered)/(reduce.matches?40:730),0,1):state==='play'?1:0;
    let movingHover=false;
    const extend=smooth(t/.23)*(1-smooth((t-.68)/.22));
    drawer.style.transform='rotateX(56deg) scaleY('+(.035+.965*extend)+')';
    const trayY=slotRect.top+slotRect.height*.48, trayDepth=clamp(slotRect.width*.34,27,105)*.30;
    const middleY=height*(width/height<.85?.382:.36);
    for(let i=0;i<count;i++){
      const d=wrap(i-position+count/2)-count/2,ad=Math.abs(d);
      let size=diameter/(1+.19*ad),x=width/2+Math.sign(d)*diameter*(.77*Math.min(ad,1)+.47*Math.max(0,ad-1));
      let y=middleY+Math.min(ad,2)*diameter*.065,z=-ad*100;
      let ry=-Math.sign(d)*Math.min(.96,ad*.79)-.115,rx=.085,rz=-.12+d*.065;
      const goal=state==='browse'&&!drag&&hover===i?1:0;
      lift[i]=mix(lift[i],goal,reduce.matches?1:1-Math.exp(-dt/80));
      if(Math.abs(lift[i]-goal)>.002)movingHover=true;else lift[i]=goal;
      y-=lift[i]*diameter*.025;rz+=lift[i]*.035;ry+=lift[i]*.04;
      if(state!=='browse'){
        if(i===selected){
          const travel=smooth((t-.12)/.50),shut=smooth((t-.68)/.21);
          x=mix(x,slotRect.left+slotRect.width*.5,travel);y=mix(y,trayY+trayDepth,travel)-trayDepth*shut;
          size=mix(size,slotRect.width*.75,travel);ry=mix(ry,0,travel);rx=mix(rx,1.32,travel)+.22*shut;
          rz=mix(rz,0,travel)+smooth((t-.02)/.58)*.65;z=100;
        }else{x+=Math.sign(d||1)*width*smooth(t/.42);y-=diameter*.19*smooth(t/.42);}
      }
      const bw=size*Math.max(.06,Math.abs(Math.cos(ry))),bh=size*Math.max(.03,Math.abs(Math.cos(rx)));
      const visible=(state==='browse'||i!==selected||t<.855)&&Math.abs(x-width/2)<width/2+size/2;
      const b=buttons[i];b.style.width=bw+'px';b.style.height=bh+'px';b.style.transform='translate('+ (x-bw/2)+'px,'+(y-bh/2)+'px)';
      b.style.zIndex=String(20-Math.round(ad*3));b.style.visibility=visible?'visible':'hidden';b.tabIndex=i===active&&state==='browse'?0:-1;
      if(renderer){const m=meshes[i];m.visible=visible;if(visible){m.position.set(x-width/2,height/2-y,z);m.rotation.set(rx,ry,rz);m.scale.setScalar(size/2);m.material.uniforms.turn.value=ry+rz*.8;}}
    }
    if(renderer)renderer.render(scene,camera);
    if(state==='insert'&&t>=1){project();return;}
    if(state==='eject'&&t<=0){finishReturn();return;}
    if(state==='insert'||state==='eject'||position!==target||movingHover)invalidate();
  }
  function load(i){
    if(state!=='browse')return;
    clearTimeout(snapTimer);const token=++stamp;selected=i;center(i);
    const film=films[i];setState('insert');entered=performance.now();stage.dataset.selected=i;
    player.classList.remove('quiet','failed');$('#retry').hidden=true;seek.value=0;
    video.poster='light/'+film.id+'.webp';video.muted=true;video.src=film.video;
    // Reserve playback in the original pointer gesture; keep the loading tray silent.
    video.play().then(()=>{if(token===stamp&&state==='insert'){video.pause();video.currentTime=0;}}).catch(()=>{});
    invalidate();
  }
  function wake(){player.classList.remove('quiet');clearTimeout(quietTimer);if(!video.paused)quietTimer=setTimeout(()=>player.classList.add('quiet'),2200);}
  function startFilm(){video.play().catch(()=>{if(player.open){player.classList.add('paused');wake();}});}
  function project(){
    setState('play');player.showModal();video.muted=muted;$('#sound').setAttribute('aria-pressed',String(muted));
    if(video.readyState)video.currentTime=0;
    startFilm();wake();invalidate();
  }
  function finishReturn(){
    const i=selected;selected=-1;setState('browse');invalidate();
    if(i>=0)requestAnimationFrame(()=>buttons[i].focus({preventScroll:true}));
  }
  function leave(){
    if(state==='browse'||state==='eject')return;
    const wasPlaying=state==='play';
    ++stamp;video.pause();if(player.open)player.close();video.removeAttribute('src');video.load();
    clearTimeout(quietTimer);position=target=Math.round(target);hover=-1;
    if(wasPlaying){entered=performance.now();setState('eject');invalidate();}else finishReturn();
  }
  function toggle(){if(video.paused)startFilm();else video.pause();wake();}
  $('#back').onclick=leave;video.onended=leave;player.oncancel=e=>{e.preventDefault();leave();};
  $('#toggle').onclick=toggle;video.onclick=toggle;video.onplay=()=>{player.classList.remove('paused');wake();};video.onpause=()=>{player.classList.add('paused');wake();};
  $('#sound').onclick=()=>{muted=!muted;video.muted=muted;$('#sound').setAttribute('aria-pressed',String(muted));wake();};
  seek.oninput=()=>{if(Number.isFinite(video.duration))video.currentTime=video.duration*(seek.value/1000);wake();};
  video.ontimeupdate=()=>{if(video.duration)seek.value=Math.round(video.currentTime*1000/video.duration);};
  video.onerror=()=>{if(state!=='browse'&&video.hasAttribute('src')){$('#retry').hidden=false;wake();}};
  $('#retry').onclick=()=>{$('#retry').hidden=true;video.load();startFilm();};player.onpointermove=wake;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state==='insert'){leave();e.preventDefault();}});
  function snap(){target=Math.round(target);invalidate();}
  rack.addEventListener('wheel',e=>{
    if(state!=='browse'||e.ctrlKey)return;e.preventDefault();
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    target+=clamp(delta*(e.deltaMode===1?16:e.deltaMode===2?height:1)/165,-1,1);
    invalidate();clearTimeout(snapTimer);snapTimer=setTimeout(snap,120);
  },{passive:false});
  rack.onpointerdown=e=>{if(state!=='browse'||e.button!==0||drag)return;blockClick=false;clearTimeout(snapTimer);drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:target,moved:false};};
  window.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.max(Math.abs(dx),Math.abs(dy))<7)return;
    if(!drag.moved){drag.moved=true;rack.setPointerCapture(e.pointerId);rack.classList.add('dragging');}
    target=drag.base-(Math.abs(dx)>=Math.abs(dy)?dx:dy)/Math.max(95,diameter*.58);invalidate();
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.moved){blockClick=true;snap();setTimeout(()=>{blockClick=false;},0);}
    drag=null;rack.classList.remove('dragging');
  }
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  try{makeScene();}catch{fallback();}
  new ResizeObserver(measure).observe(stage);setState('browse');measure();
  cancelAnimationFrame(frame);draw(performance.now());
})();