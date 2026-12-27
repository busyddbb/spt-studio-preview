'use strict';
// The personal workbench shares the filmstrip but owns its sources. Source
// pixels stay in this tab. Only an explicit "做相纸" writes to the local album.
function mountPocket(){
  const app=one('#pocket'),viewer=one('#viewer'),surface=one('#viewport'),preview=one('#myImage');
  const displayCtx=preview.getContext('2d',{alpha:false,willReadFrequently:true});
  const file=one('#fileInput'),native=one('#systemCamera'),dock=one('.look-dock');
  const pageTheme=one('meta[name=theme-color]'),status=one('#cameraStatus');
  const ratio=one('#chooseRatio'),grid=one('#guideLines'),mag=one('#myZoom'),pick=one('#pickAgain');
  const take=one('#takeFrame'),save=one('#saveImage'),flip=one('#nextCamera');
  const feed=document.createElement('video');
  feed.playsInline=true;feed.muted=true;feed.autoplay=true;feed.setAttribute('webkit-playsinline','');
  feed.className='local-feed';feed.setAttribute('aria-hidden','true');feed.tabIndex=-1;
  document.body.append(feed);
  const sampled=Optics.canvas(2,2),sampleCtx=sampled.getContext('2d',{alpha:false,willReadFrequently:true});
  const ratios=[0,1,4/5,3/2,9/16,16/9];
  let active=false,embedded=false,source=null,picture=null,ready=false,live=false,fromCamera=false;
  let stream=null,ticket=0,revision=0,lastTime=-1,facing='environment',desiredFace='environment';
  let oldPlaying=false,oldLook=1,trigger=null,frameId=0,frameKind='',lastDraw=0;
  let zoom=1,px=.5,py=.5,busy=false,processing=false;
  const displayBox=one('.display'),quick=one('#quickAction'),fitKey=one('#fitCamera');
  const leftKey=one('#prev'),rightKey=one('#next'),sceneCaption=one('.transport-caption');
  const buttons=[leftKey,rightKey,release,one('#canister')];
  const previousButtons=buttons.map(el=>[el.innerHTML,el.title,el.getAttribute('aria-label')]);
  const originalCaption=sceneCaption.textContent;
  function nameButton(node,text){
    node.title=text;node.setAttribute('aria-label',text);
  }
  function keys(){
    if(!active)return;
    nameButton(leftKey,'从本机换照片');leftKey.innerHTML=ico('gallery');
    nameButton(rightKey,live?'切换前后镜头':fromCamera?'重新拍照':'打开相机');
    rightKey.innerHTML=ico(live?'swap':'camera');
    nameButton(release,live?'按下快门，拍照并冲印相纸':'冲印相纸 · 空格键');
    nameButton(one('#canister'),'随机换滤镜');
    sceneCaption.textContent=live?'照片 · 作品 · 翻转':fromCamera?'照片 · 作品 · 重拍':'照片 · 作品 · 拍照';
    nameButton(quick,!ready?'从本机选照片':live?'切换前后镜头':'保存无边框照片');
    quick.innerHTML=!ready?ico('gallery')+'选照片':live?ico('swap')+'翻转':ico('save')+'保存';
    document.body.classList.toggle('streaming',live&&ready);
    document.body.classList.toggle('standby',!ready);
    fitKey.textContent=ratio.selectedOptions[0].text;
  }
  function label(text){
    one('#effectName').textContent=text;
    preview.setAttribute('aria-label',one('#sourceTitle').textContent+'，'+text+'，双击还原构图');
    mag.textContent=zoom.toFixed(1)+'×';
    if(!embedded)return;
    one('#filterText').textContent=text;
    one('#zoomText').textContent=mag.textContent;
    one('#sceneLabel').textContent=!ready?'相机　/　等待取景':live?'实时取景　/　'+(facing==='user'?'前置镜头':'后置镜头'):(fromCamera?'刚刚拍摄':'我的照片')+'　/　'+ratio.selectedOptions[0].text;
    one('#frameMeter').style.setProperty('--frame',String(Looks.order.indexOf(state.mode)));
    one('#number').textContent=live?'LIVE':fromCamera?'SNAP':'PHOTO';
    finder.ariaLabel=(live?'实时取景':'我的照片')+'，'+text+'，拖动取景，空格冲印相纸';
  }
  function layout(inBody){
    embedded=inBody;
    strip.peek(false);
    document.body.classList.toggle('own',embedded);
    document.body.classList.toggle('personal',!embedded);
    app.hidden=embedded;
    (embedded?displayBox:viewer).append(status);
    pageTheme.content=embedded?'#b8d7e8':'#111314';
    keys();info();fit();repaint();
  }
  function expand(){
    if(!active||!embedded||busy||locked)return;
    layout(false);one('#homeDesk').focus({preventScroll:true});
    try{history.pushState({snapEditor:true,big:true},'',location.href)}catch{}
  }
  function collapse(){
    if(!active||embedded||busy||locked)return;
    layout(true);one('#expandWork').focus({preventScroll:true});
    if(history.state?.big)history.back();
    autofocus();
  }
  function back(){
    if(embedded)close();else collapse();
  }
  function show(){
    if(active)return;
    rememberPortfolio();
    trigger=document.activeElement;oldLook=state.mode;
    oldPlaying=src===video&&!video.paused;
    if(!video.paused)video.pause();
    strip.peek(false);
    active=true;layout(true);updateClean();
    clearTimeout(noteTimer);one('#screenMessage').style.opacity='';
    try{history.pushState({snapEditor:true},'',location.href)}catch{}
    if(!document.activeElement?.matches?.(':focus-visible'))document.activeElement?.blur?.();
  }
  function setReady(value){
    ready=value;surface.hidden=!value;status.hidden=value;
    dock.inert=!value;one('.app-tools').hidden=!value;
    app.classList.toggle('pending',!value);
    if(!value)app.classList.remove('live');
    take.disabled=save.disabled=flip.disabled=!value;
    keys();info();
  }
  function message(title,desc,action=false){
    setReady(false);one('#statusHead').textContent=title;one('#statusText').textContent=desc;
    one('#reconnect').hidden=!action;
    one('#useSystem').hidden=!navigator.maxTouchPoints&&!matchMedia('(pointer:coarse)').matches;
    one('#sourceTitle').textContent='相机';
    one('#retryCamera').textContent=title.includes('暂停')?'继续取景':'重新打开';
  }
  function releaseStream(){
    if(frameId){
      if(frameKind==='video')feed.cancelVideoFrameCallback?.(frameId);
      else cancelAnimationFrame(frameId);
    }
    frameId=0;live=false;
    const previous=stream;stream=null;
    if(previous)previous.getTracks().forEach(track=>{track.onended=null;track.stop()});
    feed.pause();feed.srcObject=null;
    sampled.width=sampled.height=2;lastTime=-1;
  }
  function clearStill(){
    if(picture){picture.width=picture.height=1;picture=null}
    source=null;
  }
  function clearTiles(){
    all('canvas',one('#frames')).forEach(c=>c.getContext('2d').clearRect(0,0,c.width,c.height));
    preview.width=preview.height=2;
  }
  function close(playAgain=true,fromHistory=false){
    if(!active||locked)return;
    ++ticket;releaseStream();strip.peek(false);clearStill();clearTiles();tiny.width=tiny.height=2;
    active=ready=busy=processing=embedded=false;grid.hidden=true;status.hidden=true;viewer.append(status);
    one('#showGrid').setAttribute('aria-pressed','false');
    app.hidden=true;app.classList.remove('live','pending');dock.inert=false;
    document.body.classList.remove('own','personal','streaming','standby');pageTheme.content='#b8d7e8';
    buttons.slice(0,4).forEach((node,i)=>{
      const [html,title,aria]=previousButtons[i];
      if(i<2)node.innerHTML=html;
      node.title=title;
      if(aria==null)node.removeAttribute('aria-label');else node.setAttribute('aria-label',aria);
    });
    sceneCaption.textContent=originalCaption;
    drop.hidden=true;file.value=native.value='';
    pointers.clear();anchor=null;
    // Reset the personal viewfinder surface and diffusion sample before
    // rendering the portfolio again, even when the aspect ratio is unchanged.
    finder.width=finder.width;backdrop.width=24;
    look(oldLook,true);strip.invalidate();info();repaint();
    if(oldPlaying&&playAgain&&src===video&&!document.hidden)video.play().catch(videoUI);
    if(!fromHistory&&history.state?.snapEditor)history.go(history.state?.big?-2:-1);
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  one('#homeDesk').onclick=collapse;
  one('#backToWorks').onclick=()=>close();
  one('#expandWork').onclick=expand;
  quick.onclick=()=>!ready?choose(file):live?flip.click():exportPhoto();
  fitKey.onclick=()=>{
    ratio.value=ratio.value==='3'?'0':'3';
    ratio.onchange();foley();note(ratio.selectedOptions[0].text,640);
  };
  window.addEventListener('popstate',e=>{
    if(!active)return;
    if(tray.open)closeTray();
    if(e.state?.snapEditor){if(embedded===!!e.state.big)layout(!e.state.big);return}
    close(true,true);
  });
  function dimensions(){
    const w=live?feed.videoWidth:picture?.width,h=live?feed.videoHeight:picture?.height;
    if(!w||!h)return [2,2];
    const aspect=ratios[+ratio.value]||w/h;
    return [Math.max(1,Math.round(Math.min(w,h*aspect))),Math.max(1,Math.round(Math.min(h,w/aspect)))];
  }
  function fit(){
    if(!active||!ready)return;
    const [w,h]=dimensions(),vw=embedded?finder.offsetWidth:viewer.clientWidth,vh=embedded?finder.offsetHeight:viewer.clientHeight;
    if(!vw||!vh)return;
    const size=Math.min(vw/w,vh/h);
    surface.style.width=w*size+'px';surface.style.height=h*size+'px';
    const limitEdge=live?(matchMedia('(pointer:coarse)').matches?840:1080):1440;
    if(embedded){
      const mw=live?Math.min(960,monitorWidth):monitorWidth;
      if(finder.width!==mw){finder.width=mw;finder.height=mw*2/3}
    }
    const k=Math.min(1,embedded?Math.min(finder.width/w,finder.height/h):Math.max(1.5,window.devicePixelRatio||1)*size,limitEdge/Math.max(w,h));
    const nw=Math.max(2,Math.round(w*k)),nh=Math.max(2,Math.round(h*k));
    if(preview.width!==nw||preview.height!==nh){preview.width=nw;preview.height=nh}
    surface.classList.toggle('narrow',w*size<240||h*size<140);
    repaint();
  }
  if('ResizeObserver' in window)new ResizeObserver(fit).observe(viewer);
  window.addEventListener('resize',fit);
  function reset(full=false){
    if(full===true)ratio.value='0';
    one('#frameRatio').textContent=fitKey.textContent=ratio.selectedOptions[0].text;
    zoom=1;px=py=.5;pointers.clear();anchor=null;
    revision++;info();fit();strip.queue(true);
  }
  function refreshControls(){
    setReady(true);app.classList.toggle('live',live);
    one('#sourceTitle').textContent=live?'实时取景':fromCamera?'刚刚拍摄':'我的照片';
    take.hidden=!live;save.hidden=live;
    one('#turnPhoto').hidden=one('#makePrint').hidden=live;
    flip.innerHTML=ico(live?'swap':'camera')+'<span>'+(live?'翻转':fromCamera?'重拍':'拍照')+'</span>';
    flip.title=live?'切换前后摄像头':'打开相机';
    one('#frameRatio').textContent=ratio.selectedOptions[0].text;
    keys();info();revision++;fit();strip.invalidate();
    if(embedded){
      foley('wind');autofocus();
      animate(finder,[{opacity:.25,filter:'blur(5px)'},{opacity:1,filter:'blur(0)'}],260);
    }
  }
  function draw(ctx,settings){
    if(!active||!ready||!source)return false;
    const tmp=ctx.canvas;
    if(tmp.closest('.sample')){
      // Sample the same viewport as the editor, keeping the selected crop.
      const [w,h]=dimensions(),f=Math.min(222/w,222/h);
      const mini=smallFrame(Math.max(2,Math.round(w*f)),Math.max(2,Math.round(h*f)));
      if(!Looks.render(mini,source,{...settings,x:px,y:py,zoom,full:true}))return false;
      const k=Math.max(222/mini.canvas.width,148/mini.canvas.height);
      const dw=mini.canvas.width*k,dh=mini.canvas.height*k;
      ctx.drawImage(mini.canvas,(222-dw)*.5,(148-dh)*(w<h?.22:.44),dw,dh);return true;
    }
    return Looks.render(ctx,source,{...settings,x:px,y:py,zoom,full:true});
  }
  const tiny=Optics.canvas(2,2),tinyCtx=tiny.getContext('2d',{alpha:false,willReadFrequently:true});
  function smallFrame(w,h){
    if(tiny.width!==w)tiny.width=w;
    if(tiny.height!==h)tiny.height=h;
    return tinyCtx;
  }
  const backdrop=Optics.canvas(24,16),backCtx=backdrop.getContext('2d',{alpha:false});
  function mountImage(ctx,canvas){
    const {width:w,height:h}=ctx.canvas;
    const scale=Math.min(w/canvas.width,h/canvas.height);
    const dw=canvas.width*scale,dh=canvas.height*scale;
    ctx.save();ctx.imageSmoothingEnabled=true;
    if(w-dw>1||h-dh>1){
      const fill=Math.max(24/canvas.width,16/canvas.height);
      const a=canvas.width*fill,b=canvas.height*fill;
      backCtx.drawImage(canvas,(24-a)/2,(16-b)/2,a,b);
      ctx.imageSmoothingQuality='low';
      ctx.drawImage(backdrop,0,0,w,h);
      ctx.fillStyle='#0d1016ae';ctx.fillRect(0,0,w,h);
    }
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(canvas,Math.round((w-dw)/2),Math.round((h-dh)/2),Math.round(dw),Math.round(dh));
    ctx.restore();
  }
  function display(settings){
    if(!active||!ready)return;
    if(draw(displayCtx,settings)&&embedded)mountImage(screenCtx,preview);
  }
  function bounding(w,h,edge=4096,area=12000000){
    const f=Math.min(1,edge/Math.max(w,h),Math.sqrt(area/(w*h)));
    return [Math.max(2,Math.round(w*f)),Math.max(2,Math.round(h*f))];
  }
  function setStill(canvas,camera,keep=false){
    clearStill();picture=source=canvas;live=false;fromCamera=camera;
    if(!keep){zoom=1;px=py=.5;ratio.value='0'}
    grid.hidden=true;one('#showGrid').setAttribute('aria-pressed','false');
    refreshControls();
  }
  function imageCanvas(image,w,h){
    const [nw,nh]=bounding(w,h),c=Optics.canvas(nw,nh),ctx=c.getContext('2d',{alpha:false});
    ctx.fillStyle='#fff';ctx.fillRect(0,0,nw,nh);
    ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,nw,nh);
    return c;
  }
  async function importFile(blob,camera=false){
    if(!blob||tray.open||locked||busy||processing)return;
    if(blob.size>60*1024*1024){toast('请选择小于 60 MB 的照片');return}
    const extension=/\.(jpe?g|jfif|png|webp|heic|heif|avif|bmp|gif|tiff?)$/i.test(blob.name||'');
    if(!(/^image\/(jpe?g|pjpeg|png|webp|heic|heif|avif|bmp|gif|tiff|x-png)$/i.test(blob.type)||(!blob.type&&extension))){
      toast('请选一张 JPG、PNG 或浏览器支持的照片');return;
    }
    const request=++ticket;
    const url=URL.createObjectURL(blob);
    processing=true;
    try{
      const img=await load(url);
      if(request!==ticket)return;
      if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>120000000)throw new Error('size');
      const canvas=imageCanvas(img,img.naturalWidth,img.naturalHeight);
      show();releaseStream();strip.peek(false);setStill(canvas,camera);
    }catch{
      if(request===ticket)toast('照片无法读取，请换用 JPG、PNG 或 WebP');
    }finally{URL.revokeObjectURL(url);if(request===ticket)processing=false}
  }
  function choose(input){
    if(busy||locked||tray.open)return;
    if(active&&live)pauseCamera();
    input.value='';input.click();
  }
  one('#pickPhoto').onclick=pick.onclick=()=>choose(file);
  one('#useSystem').onclick=()=>{native.setAttribute('capture',desiredFace);choose(native)};
  for(const input of [file,native]){
    input.addEventListener('change',()=>{
      const blob=input.files?.[0];input.value='';
      if(blob)importFile(blob,input===native);
    });
  }
  const drop=one('#dropZone');
  const canDrop=e=>!tray.open&&!busy&&e.dataTransfer?.types.includes('Files');
  window.addEventListener('dragover',e=>{
    if(!e.dataTransfer?.types.includes('Files'))return;
    e.preventDefault();if(canDrop(e)){drop.hidden=false;e.dataTransfer.dropEffect='copy'}
  });
  window.addEventListener('dragleave',e=>{if(!e.relatedTarget)drop.hidden=true});
  window.addEventListener('drop',e=>{
    drop.hidden=true;
    if(!e.dataTransfer?.types.includes('Files'))return;
    e.preventDefault();if(canDrop(e))importFile(e.dataTransfer.files[0]);
  });
  window.addEventListener('paste',e=>{
    if(tray.open||busy||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    const blob=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'));
    if(blob){e.preventDefault();importFile(blob)}
  });
  function readFrame(ctx,w,h){
    ctx.save();
    if(facing==='user'){ctx.translate(w,0);ctx.scale(-1,1)}
    ctx.drawImage(feed,0,0,w,h);ctx.restore();
  }
  function getSample(){
    if(!feed.videoWidth||!feed.videoHeight||feed.readyState<2)return false;
    const [w,h]=bounding(feed.videoWidth,feed.videoHeight,1080);
    if(sampled.width!==w||sampled.height!==h){
      sampled.width=w;sampled.height=h;if(ready)fit();
    }
    readFrame(sampleCtx,w,h);source=sampled;lastTime=feed.currentTime;return true;
  }
  function pump(t){
    frameId=0;
    if(!live||!active||!stream||document.hidden)return;
    if(t-lastDraw>31&&getSample()){lastDraw=t;repaint()}
    if(feed.requestVideoFrameCallback){
      frameKind='video';frameId=feed.requestVideoFrameCallback(pump);
    }else{frameKind='raf';frameId=requestAnimationFrame(pump)}
  }
  function pauseCamera(){
    if(!active||(!stream&&!live&&ready))return;
    ++ticket;releaseStream();clearTiles();
    message('相机已暂停','摄像头已关闭。准备好后，点下方按钮继续。',true);
  }
  function ended(){
    if(!active)return;
    ++ticket;releaseStream();clearTiles();
    message('相机已断开','请检查摄像头连接，或改用本机照片。',true);
  }
  function noteError(err){
    const denied=err?.name==='NotAllowedError'||err?.name==='SecurityError';
    const absent=['NotFoundError','DevicesNotFoundError'].includes(err?.name);
    const plain=!navigator.mediaDevices?.getUserMedia||!window.isSecureContext;
    if(plain)message('无法实时取景','请在系统浏览器中打开 HTTPS 网页，或从本机选照片。',true);
    else if(denied)message('相机权限未开启','可在当前网站的权限设置中允许摄像头，或直接选照片。',true);
    else if(absent)message('未发现摄像头','连接摄像头后再试，也可以直接选照片。',true);
    else message('相机暂时无法使用','请关闭占用摄像头的应用后重试，或直接选照片。',true);
  }
  const returnStill=document.createElement('button');
  returnStill.id='returnStill';returnStill.textContent='回到照片';
  status.append(returnStill);
  returnStill.onclick=()=>{
    if(!picture)return;
    ++ticket;releaseStream();source=picture;ready=true;refreshControls();
  };
  async function openCamera(direction=desiredFace,switching=false){
    if(busy||locked||tray.open||document.hidden)return;
    const request=++ticket,previous=facing;
    show();releaseStream();strip.peek(false);
    processing=false;
    returnStill.hidden=!picture;
    message(switching?'切换摄像头':'准备取景','请允许访问摄像头。照片在本机处理，不会上传。');
    const stillValid=()=>active&&ticket===request&&!document.hidden;
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){noteError(null);return}
    const ask=(dir,strict)=>navigator.mediaDevices.getUserMedia({
      audio:false,video:{facingMode:strict?{exact:dir}:{ideal:dir},width:{ideal:1920},height:{ideal:1440}}
    });
    let incoming=null,timeout=0;
    try{
      let fallback=false;
      try{incoming=await ask(direction,switching)}
      catch(error){
        if(!stillValid())return;
        if(!switching||!['OverconstrainedError','NotFoundError','ConstraintNotSatisfiedError'].includes(error.name))throw error;
        fallback=true;direction=previous;incoming=await ask(direction,false);
      }
      if(!stillValid()){incoming.getTracks().forEach(t=>t.stop());return}
      const track=incoming.getVideoTracks()[0];
      if(!track)throw new Error('No video track');
      stream=incoming;track.onended=()=>{if(stream===incoming)ended()};
      facing=track.getSettings?.().facingMode||direction;desiredFace=facing;
      feed.srcObject=incoming;
      await Promise.race([
        feed.play().then(()=>new Promise((resolve,reject)=>{
          if(!stillValid()){resolve();return}
          if(feed.readyState>=2&&feed.videoWidth){resolve();return}
          feed.addEventListener('loadeddata',resolve,{once:true});
          feed.addEventListener('error',reject,{once:true});
        })),
        new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('timeout')),12000)})
      ]);
      if(!stillValid())return;
      live=true;
      if(!getSample())throw new Error('No frame');
      if(!switching){zoom=1;px=py=.5;ratio.value='0'}
      clearOldPicture();
      refreshControls();lastDraw=0;pump(performance.now());
      if(fallback||switching&&previous===facing)toast('当前设备只有一个可用镜头');
    }catch(error){
      if(incoming&&incoming!==stream)incoming.getTracks().forEach(t=>t.stop());
      if(stillValid()){releaseStream();noteError(error)}
    }finally{clearTimeout(timeout)}
  }
  function clearOldPicture(){
    if(picture){picture.width=picture.height=1;picture=null}
    returnStill.hidden=true;source=sampled;
  }
  function capture(){
    if(!ready||!live||!stream||feed.readyState<2||busy)return false;
    try{
      const [w,h]=bounding(feed.videoWidth,feed.videoHeight);
      const photo=Optics.canvas(w,h);
      readFrame(photo.getContext('2d',{alpha:false}),w,h);
      ++ticket;releaseStream();strip.peek(false);setStill(photo,true,true);
      if(!embedded){foley('snap');animate(one('.expose-flash'),[{opacity:.94},{opacity:0}],230)}
      return true;
    }catch{toast('无法拍照，请重试');return false}
  }
  one('#openCamera').onclick=one('#retryCamera').onclick=()=>openCamera();
  flip.onclick=()=>live?openCamera(facing==='user'?'environment':'user',true):openCamera();
  take.onclick=capture;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&active&&(live||stream||!ready))pauseCamera();
  });
  window.addEventListener('pagehide',()=>{
    if(active&&(live||stream||!ready))pauseCamera();
  });
  feed.addEventListener('resize',()=>{if(live&&ready){revision++;getSample();fit();strip.queue(true)}});
  one('#showGrid').onclick=()=>{
    grid.hidden=!grid.hidden;one('#showGrid').setAttribute('aria-pressed',String(!grid.hidden));
  };
  one('#turnPhoto').onclick=()=>{
    if(!picture||live||busy)return;
    const c=Optics.canvas(picture.height,picture.width),ctx=c.getContext('2d',{alpha:false});
    ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(picture,0,0);
    picture.width=picture.height=1;source=picture=c;
    reset();animate(surface,[{opacity:.6},{opacity:1}],130);
  };
  ratio.onchange=()=>{
    one('#frameRatio').textContent=ratio.selectedOptions[0].text;
    reset();strip.queue(true);
  };
  function magnify(z){
    if(!ready||busy)return;
    zoom=limit(z,1,5);
    if(zoom===1&&ratio.value==='0')px=py=.5;
    revision++;info();repaint();
  }
  function pan(origin,dx,dy){
    if(!ready||!source||busy)return;
    const [w,h]=dimensions(),a=Math.min(3/w,2/h),W=w*a,H=h*a;
    const frame=Optics.crop(source,{zoom,full:true,x:px,y:py},W,H);
    const maxX=state.mode===4?W*.78:frame.w-W,maxY=state.mode===4?H*.78:frame.h-H;
    if(maxX>.001)px=limit(origin.x-dx*3/maxX,0,1);
    if(maxY>.001)py=limit(origin.y-dy*2/maxY,0,1);
    revision++;repaint();
  }
  mag.onclick=()=>magnify(zoom<1.49?1.5:zoom<1.99?2:zoom<2.99?3:1);
  const pointers=new Map();
  let anchor=null,tapTime=0,tapPosition=null;
  function current(){
    const [a,b]=[...pointers.values()];
    if(!b)return {...a,distance:0};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  function setAnchor(){
    const rect=preview.getBoundingClientRect();
    anchor={...current(),zoom,px,py,w:rect.width,h:rect.height,moved:pointers.size>1};
  }
  preview.addEventListener('pointerdown',e=>{
    if(!ready||e.button!==0||busy)return;
    preview.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});setAnchor();
  });
  preview.addEventListener('pointermove',e=>{
    if(!source||!pointers.has(e.pointerId)||!anchor)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const a=current(),dx=a.x-anchor.x,dy=a.y-anchor.y;
    if(Math.abs(dx)+Math.abs(dy)<3&&!anchor.moved)return;
    anchor.moved=true;
    if(a.distance&&anchor.distance>1)magnify(anchor.zoom*a.distance/anchor.distance);
    const frame=Optics.crop(source,{zoom,full:true,x:px,y:py},anchor.w,anchor.h);
    const freely=state.mode===4;
    const maxX=freely?anchor.w:frame.w-anchor.w,maxY=freely?anchor.h:frame.h-anchor.h;
    if(maxX>1)px=limit(anchor.px-dx/maxX,0,1);
    if(maxY>1)py=limit(anchor.py-dy/maxY,0,1);
    revision++;repaint();
  });
  function end(e){
    if(!pointers.delete(e.pointerId))return;
    if(pointers.size){setAnchor();anchor.moved=true;return}
    if(e.type==='pointerup'&&anchor&&!anchor.moved){
      const now=performance.now();
      if(tapPosition&&now-tapTime<320&&Math.hypot(anchor.x-tapPosition.x,anchor.y-tapPosition.y)<32){reset();tapTime=0}
      else{tapPosition=anchor;tapTime=now}
    }
    anchor=null;strip.queue(true);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(name,end);
  preview.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();magnify(zoom*Math.exp(-limit(e.deltaY,-180,180)*.002));
  },{passive:false});
  function raster(limitToPaper=false){
    const [w,h]=dimensions();
    const edge=limitToPaper?Math.min(1800,h>w?1200:1800):state.mode===3?2560:4096;
    const [nw,nh]=bounding(w,h,edge);
    const output=Optics.canvas(nw,nh),ctx=output.getContext('2d',{alpha:false,willReadFrequently:true});
    if(!draw(ctx,state))throw new Error('Failed to render');
    return output;
  }
  function showExport(blob,name,w,h){
    const url=URL.createObjectURL(blob);
    const direct=()=>{const a=document.createElement('a');a.href=url;a.download=name;
      document.body.append(a);a.click();a.remove()};
    if(!navigator.maxTouchPoints&&!matchMedia('(pointer:coarse)').matches){
      direct();setTimeout(()=>URL.revokeObjectURL(url),45000);toast('已生成照片 · '+w+' × '+h);return;
    }
    const item=new File([blob],name,{type:'image/jpeg'});
    let canShare=false;
    try{canShare=!!navigator.canShare?.({files:[item]})}catch{}
    present('send',`<section class="panel export-panel">
      <div class="panel-head"><div><small class="kicker">JPG · ${w} × ${h}</small><h2 id="title">保存照片</h2></div>${closeBtn()}</div>
      <img id="fullImage" alt="照片成图">
      <p>可长按图片保存，或下载到本机。</p>
      <div class="panel-actions"><button class="primary" id="saveJpeg">${ico('save')} 下载 JPG</button>
      ${canShare?'<button class="alt-action" id="shareJpeg">'+ico('share')+' 系统分享</button>':''}</div>
    </section>`,()=>{setTimeout(()=>URL.revokeObjectURL(url),30000)});
    one('#fullImage').src=url;one('#saveJpeg').onclick=direct;
    if(canShare)one('#shareJpeg').onclick=async()=>{
      try{await navigator.share({files:[item]})}catch(e){if(e.name!=='AbortError')toast('分享不可用，请下载或长按保存')}
    };
  }
  async function exportPhoto(paper=false){
    if(!active||live||busy||!ready||!picture||locked||tray.open)return;
    busy=true;strip.peek(false);const token=ticket;
    const button=paper?one('#makePrint'):embedded?quick:save,previous=button.innerHTML;
    if(!embedded)button.textContent='正在生成';
    button.disabled=true;dock.inert=true;
    if(paper){
      locked=true;
      if(embedded){
        updateClean();tap(release);foley('snap');
        animate(one('.flash'),[{opacity:.95},{opacity:0}],250);
        animate(one('.camera'),[{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],180);
      }
    }
    try{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      if(!active||token!==ticket)return;
      const canvas=raster(paper);
      if(paper){
        const out=Optics.canvas(1800,1200),ctx=out.getContext('2d',{alpha:false});
        mountImage(ctx,canvas);
        canvas.width=canvas.height=1;
        await developFrame(out,{index:fromCamera?-2:-1,title:fromCamera?'今日随拍':'我的照片'});
      }else{
        const w=canvas.width,h=canvas.height;
        const blob=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.96));
        canvas.width=canvas.height=1;
        if(!active||token!==ticket)return;
        if(!blob)throw new Error('Cannot encode JPEG');
        showExport(blob,'SnapLab-'+Date.now()+'.jpg',w,h);
      }
    }catch{locked=false;toast('生成失败，请换用较小的照片再试')}
    finally{
      button.innerHTML=previous;button.disabled=false;dock.inert=false;busy=false;
    }
  }
  function primary(){
    if(!active||busy||locked||tray.open)return;
    if(!ready){if(!one('#reconnect').hidden)openCamera();return}
    if(!embedded){if(live)capture();else exportPhoto();return}
    if(live&&!capture())return;
    exportPhoto(true);
  }
  function sourceButton(dir){
    if(dir<0)choose(file);
    else if(live)flip.click();
    else openCamera();
  }
  save.onclick=()=>exportPhoto();
  one('#makePrint').onclick=()=>{
    if(busy||locked||!ready)return;
    if(!embedded)collapse();
    exportPhoto(true);
  };
  return {
    get active(){return active},get live(){return live},get ready(){return ready},
    get embedded(){return embedded},get pose(){return {x:px,y:py,zoom}},
    get time(){return live?lastTime:-1},get stamp(){return 'personal/'+revision},
    display,draw,label,close,reset,primary,back,pan,magnify,fit,sourceButton,pause:pauseCamera,
    onReturn(){if(active&&ready){fit();strip.queue(true)}}
  };
}
