'use strict';
const one = (q,el=document)=>el.querySelector(q);
const all = (q,el=document)=>[...el.querySelectorAll(q)];
const limit=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const wrap=(v,max)=>(v%max+max)%max;
const num=i=>String(i).padStart(2,'0');
const ico=(id,cl='')=>`<svg class="${cl}" aria-hidden="true"><use href="#${id}"/></svg>`;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const stage=one('.stage'), finder=one('#finder'), hud=one('#hud'), tray=one('#tray');
const images=[
  [27,'橙味一夏','美妆视觉'],[30,'旷野与白马','时尚人像'],[28,'声音的形状','产品视觉'],[64,'丛林想象','创意广告'],
  [29,'花间疾行','时尚人像'],[23,'唇色之城','创意广告'],[35,'风中的轮廓','时尚人像'],[59,'光影与珠宝','美妆视觉'],
  [83,'夏日防晒','产品视觉'],[60,'花与风','时尚人像'],[78,'夏日旅途','生活方式'],[25,'流动的白','时尚人像'],
  [22,'镜中人','时尚人像'],[72,'午后草地','生活方式'],[70,'追着日落','生活方式'],[24,'浮光','产品视觉'],
  [97,'举杯，夏天','产品视觉'],[75,'夜里的光','生活方式'],[52,'街头漫步','时尚人像'],[69,'迎着阳光','生活方式'],
  [270,'从渔火到世界之城','深圳城市形象片'],[269,'巧娘 · 上集','国风剧情动画'],[282,'新中式女装','时尚广告'],[272,'致敬经典名场面','创意广告']
].map(([id,title,category],index)=>({id,title,category,index,motion:!!clips[id]}));
const styles=Looks.presets.map(p=>p.title);
const roll=()=>images[state.index];
const state={index:0,mode:1,strength:100,x:.5,y:.5,zoom:1};
const wheel=one('#wheel'), release=one('#shutter'), videoButton=one('#videoPlay');
const clipTime=one('#clipTime'), blendBar=one('#blendBar'), balance=one('#balance');
const screenCtx=finder.getContext('2d',{alpha:false,willReadFrequently:true});
const video=document.createElement('video');
video.playsInline=true;video.muted=true;video.loop=true;video.preload='auto';
video.setAttribute('webkit-playsinline','');
const pictures=new Map();
function load(url){
  const image=new Image();
  image.decoding='async';
  return new Promise((resolve,reject)=>{
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(new Error('图片读取失败'));
    if(url===negatives[27])image.fetchPriority='high';
    image.src=url;
  });
}
function stock(i){
  const j=wrap(i,images.length);
  if(!pictures.has(j))pictures.set(j,load(negatives[images[j].id]).catch(error=>{pictures.delete(j);throw error}));
  return pictures.get(j);
}
let noticeTimer=0;
function toast(msg){
  const tag=tray.open?one('.toast',tray):one('#notice');
  if(!tag)return;
  clearTimeout(noticeTimer);
  tag.textContent=msg;tag.classList.add('show');
  noticeTimer=setTimeout(()=>tag.classList.remove('show'),2100);
}
function animate(el,frames,duration,easing='ease-out'){
  if(reduced.matches)return null;
  return el.animate(frames,{duration,easing});
}
function tap(el){
  el.classList.add('pushed');
  setTimeout(()=>el.classList.remove('pushed'),125);
}
// Mechanical foley only. The graph is created on the first user gesture.
let audio, noiseBuffer, soundOn=true;
try{soundOn=localStorage.getItem('snaplab-mute')!=='true'}catch{}
function foley(type='tick'){
  if(!soundOn)return;
  try{
    if(!audio){
      audio=new (window.AudioContext||window.webkitAudioContext)();
      noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*1.3),audio.sampleRate);
      const data=noiseBuffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const hit=(delay,life,freq,gain,Q=1)=>{
      const n=audio.createBufferSource(),bp=audio.createBiquadFilter(),amp=audio.createGain();
      n.buffer=noiseBuffer;bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=Q;
      n.connect(bp);bp.connect(amp);amp.connect(audio.destination);
      const t=audio.currentTime+delay;
      amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(gain,t+.002);
      amp.gain.exponentialRampToValueAtTime(.0001,t+life);
      n.start(t);n.stop(t+life);
    };
    if(type==='snap'){
      hit(0,.138,1170,.48);hit(.014,.085,4600,.22);hit(.108,.16,750,.55);
      hit(.117,.128,2890,.21);hit(.21,.94,330,.075,4);
      for(let i=0;i<24;i++)hit(.245+i*.023,.072,660+i*5,.05,4);
      hit(.805,.07,800,.19);
    }else if(type==='wind'){
      hit(0,.16,630,.27);hit(.04,.08,2100,.13);hit(.102,.063,1450,.1);
    }else{hit(0,.054,2200,.17);hit(.009,.064,880,.22)}
  }catch{}
}
function updateSound(){
  const btn=one('#audioToggle');
  btn.innerHTML=ico(soundOn?'sound':'silent');
  btn.setAttribute('aria-pressed',String(soundOn));
  btn.setAttribute('aria-label',soundOn?'关闭快门音效':'开启快门音效');
}
one('#audioToggle').onclick=()=>{
  soundOn=!soundOn;
  try{localStorage.setItem('snaplab-mute',String(!soundOn))}catch{}
  updateSound();foley();toast(soundOn?'已开启快门音效':'已关闭快门音效');
};
updateSound();
let src=null,loading=0, sourceReady=false, queued=0,clipFrame=0,resume=false,locked=false;
let baseExposure=null;
function setLevel(input,value){
  input.value=String(value);
  input.style.setProperty('--level',100*(value-input.min)/(input.max-input.min)+'%');
}
function mix(under=null){
  baseExposure=under;
  blendBar.hidden=!baseExposure;
  setLevel(balance,50);
  repaint();
}
function expose(ctx,settings=state){
  if(pocket.active)return pocket.draw(ctx,settings);
  if(!Looks.render(ctx,src,settings))return false;
  if(!baseExposure)return true;
  const {width,height}=ctx.canvas,ratio=Number(balance.value)/100;
  ctx.save();
  ctx.globalAlpha=1-Math.pow(1-ratio,.58);
  ctx.fillStyle='black';ctx.fillRect(0,0,width,height);
  ctx.globalCompositeOperation='screen';ctx.globalAlpha=Math.pow(ratio,.58);
  ctx.drawImage(baseExposure.frame,0,0,width,height);
  ctx.restore();
  return true;
}
balance.oninput=()=>{setLevel(balance,+balance.value);repaint()};
one('#unmix').onclick=()=>{mix();foley();note('已取消叠拍')};
// Size only the monitor to its on-screen footprint. Exports always read the
// original source again at print resolution, including on small touch screens.
let monitorWidth=1200,portfolioFrame=null;
function viewKey(){
  return [state.index,state.mode,state.strength,state.zoom,state.x,state.y,finder.width,finder.height].join('/');
}
function rememberPortfolio(){
  portfolioFrame=null;
  if(!sourceReady||!src||src===video||baseExposure||queued||dialUI.comparing)return;
  portfolioFrame={key:viewKey(),pixels:screenCtx.getImageData(0,0,finder.width,finder.height)};
}
if('ResizeObserver' in window){
  new ResizeObserver(([entry])=>{
    if(!entry.contentRect.width)return;
    const pixels=entry.contentRect.width*Math.max(2,devicePixelRatio||1);
    const w=limit(Math.ceil(pixels/120)*120,720,1200);
    if(w!==monitorWidth){
      monitorWidth=w;
      if(pocket.active&&pocket.embedded)pocket.fit();
      else if(src)repaint();
    }
  }).observe(finder);
}
function repaint(){
  if(queued)return;
  queued=requestAnimationFrame(()=>{
    queued=0;
    if(pocket.active){
      pocket.display(dialUI.comparing?{...state,mode:0}:state);
      return;
    }
    if(src){
      const w=src===video&&!video.paused?Math.min(960,monitorWidth):monitorWidth;
      if(finder.width!==w){finder.width=w;finder.height=w*2/3}
      if(portfolioFrame&&!baseExposure&&!dialUI.comparing&&portfolioFrame.key===viewKey()){
        screenCtx.putImageData(portfolioFrame.pixels,0,0);
      }else{
        portfolioFrame=null;
        expose(screenCtx,dialUI.comparing?{...state,mode:0}:state);
      }
    }
  });
}
function monitor(){
  if(clipFrame){
    if(video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(clipFrame);
    else cancelAnimationFrame(clipFrame);
    clipFrame=0;
  }
  if(video.paused || src!==video || tray.open || pocket.active || document.hidden)return;
  repaint();
  if(video.requestVideoFrameCallback){
    clipFrame=video.requestVideoFrameCallback(()=>{
      clipFrame=0;
      if(roll().motion && !video.paused)monitor();
    });
  }else clipFrame=requestAnimationFrame(monitor);
}
function videoUI(){
  videoButton.innerHTML=ico(video.paused?'play':'pause');
  videoButton.ariaLabel=video.paused?'播放影片':'暂停影片';
}
function showTime(){
  if(src!==video||!Number.isFinite(video.duration)||video.duration<=0)return;
  setLevel(clipTime,Math.round(1000*video.currentTime/video.duration));
  clipTime.setAttribute('aria-valuetext',video.currentTime.toFixed(2)+' 秒');
}
clipTime.oninput=()=>{
  if(src!==video||!video.duration)return;
  video.pause();
  video.currentTime=Math.min(video.duration-.001,video.duration*clipTime.value/1000);
  showTime();
};
video.ontimeupdate=showTime;
video.onplay=()=>{videoUI();monitor()};
video.onpause=()=>{videoUI();if(src===video&&sourceReady&&!tray.open&&!locked)repaint()};
video.onseeked=()=>{if(src===video){repaint();}};
videoButton.onclick=()=>{
  if(video.paused)video.play().catch(()=>toast('暂时无法播放'));
  else video.pause();
};
let noteTimer=0;
function note(text,duration=1250){
  const msg=one('#screenMessage');
  clearTimeout(noteTimer);
  msg.textContent=text;msg.style.opacity='1';
  noteTimer=setTimeout(()=>msg.style.opacity='',duration);
}
function info(){
  const live=dialUI.comparing?'原图':styles[state.mode];
  const strength=!dialUI.comparing&&state.mode&&state.strength<100?' '+state.strength+'%':'';
  if(pocket.active){pocket.label(live+strength);return}
  one('#filterText').textContent=live+strength;
  one('#zoomText').textContent=state.zoom.toFixed(1)+'×';
  one('#sceneLabel').textContent=roll().category+'　/　'+roll().title;
  one('#frameMeter').style.setProperty('--frame',String(state.index));
  one('#number').textContent=(roll().motion?'MOV  ':'')+num(state.index+1)+' / '+images.length;
  finder.ariaLabel=roll().title+'，'+live+strength+'，拖动取景，滚轮缩放，空格拍照';
}
// The 3:2 finder crops vertical originals. Keep eyes in the frame for each
// portrait, including the small prints used to compare different treatments.
const portraitY={35:.10,59:.105,60:.12,78:.31,75:.135,52:.125};
function compose(){
  state.x=.5;state.y=portraitY[roll().id]??.5;state.zoom=1;info();
}
let focusTimer=0;
function autofocus(x=.5,y=.5){
  const cross=one('.crosshair');
  cross.style.left=limit(x,.08,.92)*100+'%';cross.style.top=limit(y,.12,.88)*100+'%';
  animate(cross,[{scale:1.28},{scale:1}],170);
  clearTimeout(focusTimer);cross.classList.add('lock');
  focusTimer=setTimeout(()=>{cross.classList.remove('lock');cross.style.left=cross.style.top=''},820);
}
async function select(n,announce=true){
  if(locked)return;
  if(pocket.active)pocket.close(false);
  dialUI.close();
  const token=++loading;
  sourceReady=false;
  if(video.requestVideoFrameCallback && video.cancelVideoFrameCallback && clipFrame)video.cancelVideoFrameCallback(clipFrame);
  video.pause();video.onloadeddata=null;video.onerror=null;
  state.index=wrap(n,images.length);
  compose();resume=false;
  const entry=roll();
  videoButton.hidden=clipTime.hidden=true;
  one('.display').classList.remove('video');
  if(announce){foley('wind');note(entry.title);tap(one('#library'))}
  try{
    const still=await stock(state.index);
    if(token!==loading)return;
    src=still;repaint();
    if(entry.motion){
      video.onloadeddata=()=>{
        if(token!==loading)return;
        src=video;sourceReady=true;
        videoButton.hidden=clipTime.hidden=false;one('.display').classList.add('video');videoUI();showTime();
        repaint();
        if(!reduced.matches && !tray.open && !pocket.active)video.play().catch(videoUI);
      };
      video.onerror=()=>{if(token!==loading)return;src=still;sourceReady=true;repaint();note('使用剧照预览')};
      video.src=clips[entry.id];video.load();
    }else{sourceReady=true;}
    if(announce)animate(finder,[{opacity:.35},{opacity:1}],185);
    void Promise.allSettled([stock(state.index+1),stock(state.index-1)]);
  }catch{note('未能加载，请重新选景')}
}
function change(dir){
  tap(one(dir>0?'#next':'#prev'));
  if(pocket.active){pocket.sourceButton(dir);return}
  select(state.index+dir);
}
one('#next').onclick=()=>change(1);
one('#prev').onclick=()=>change(-1);
one('#clean').onclick=()=>{
  if(dialUI.visible){dialUI.close();return}
  hud.hidden=!hud.hidden;
  one('#clean').setAttribute('aria-pressed',String(!hud.hidden));
  foley();
};
let rotation=0, turning=false;
const ring=one('#positionRing');
for(let i=0;i<60;i++){
  if(i%10===0){
    const n=i/10;
    const item=document.createElement('button');
    item.style.setProperty('--axis',i*6+'deg');
    item.onclick=()=>look(dialUI.indexAt(n));ring.append(item);
  }else if(i%10>=2 && i%10<=8){
    const mark=document.createElement('i');mark.className='dial-tick';mark.style.setProperty('--axis',i*6+'deg');ring.append(mark);
  }
}
const dialUI=mountDialControls();
const pocket=mountPocket();
function dial(a){
  rotation=a;
  wheel.style.setProperty('--pos',a+'deg');
}
function look(index,quiet=false){
  const m=wrap(index,styles.length),pos=Looks.order.indexOf(m);
  if(!turning)dial(rotation+wrap((pos%6)*60-rotation+180,360)-180);
  if(!quiet && m!==state.mode){foley();note(styles[m],790)}
  state.mode=m;
  dialUI.selectPreset(m);
  wheel.setAttribute('aria-valuenow',pos+1);wheel.setAttribute('aria-valuetext',styles[m]);
  info();repaint();
}
function rotateBy(n){look(Looks.order[wrap(Looks.order.indexOf(state.mode)+n,Looks.order.length)])}
function angle(e){
  const b=wheel.getBoundingClientRect();
  return Math.atan2(e.clientY-b.y-b.height/2,e.clientX-b.x-b.width/2)*180/Math.PI;
}
let lastAngle,startAngle;
wheel.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();wheel.setPointerCapture(e.pointerId);
  turning=true;lastAngle=angle(e);startAngle=rotation;wheel.classList.add('turning');
};
wheel.onpointermove=e=>{
  if(!turning||!wheel.hasPointerCapture(e.pointerId))return;
  const a=angle(e);
  const before=Math.round(rotation/60);
  dial(rotation+wrap(a-lastAngle+180,360)-180);lastAngle=a;
  const delta=Math.round(rotation/60)-before;
  if(delta)rotateBy(delta);
};
wheel.onpointerup=wheel.onpointercancel=wheel.onlostpointercapture=e=>{
  if(!turning)return;
  const tapOnly=e.type==='pointerup'&&Math.abs(rotation-startAngle)<4;
  turning=false;wheel.classList.remove('turning');
  if(tapOnly)rotateBy(1);else dial(Math.round(rotation/60)*60);
};
let spinTime=0;
one('.dial').addEventListener('wheel',e=>{
  if(e.ctrlKey)return;
  e.preventDefault();
  if(e.timeStamp-spinTime>130){rotateBy(Math.sign(e.deltaY));spinTime=e.timeStamp}
},{passive:false});
const currentZoom=()=>pocket.active?pocket.pose.zoom:state.zoom;
function zoomTo(factor){
  if(pocket.active){pocket.magnify(factor);return}
  const before=state.zoom;
  state.zoom=limit(Math.round(factor*100)/100,1,3);
  if(state.zoom===before){note(before===1?'最广视角':'最大变焦',650);return}
  info();repaint();
}
let hold=0,repeat=0;
for(const [id,dir] of [['wide',-1],['tele',1]]){
  const btn=one('#'+id);
  btn.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    btn.setPointerCapture(e.pointerId);
    foley();zoomTo(currentZoom()+.2*dir);
    hold=setTimeout(()=>repeat=setInterval(()=>zoomTo(currentZoom()+.065*dir),45),385);
  };
  btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=()=>{clearTimeout(hold);clearInterval(repeat)};
  btn.onclick=e=>{if(!e.detail){foley();zoomTo(currentZoom()+.2*dir)}};
}
finder.addEventListener('wheel',e=>{
  if(e.ctrlKey)return;
  e.preventDefault();zoomTo(currentZoom()*Math.exp(-limit(e.deltaY,-150,150)*.00185));
},{passive:false});
const tracked=new Map();
let grab=null;
// Keep a fast swipe inside the camera. Otherwise touch browsers may suppress
// the next button tap as a gesture to stop inertial page scrolling.
for(const target of [finder,wheel]){
  target.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
}
function localPoint(e){
  const box=finder.getBoundingClientRect();
  const r=Math.atan2(...getBasis());
  const ct=Math.cos(r),st=Math.sin(r),x=e.clientX-box.x-box.width/2,y=e.clientY-box.y-box.height/2;
  return {x:(x*ct+y*st)/finder.offsetWidth+.5,y:(-x*st+y*ct)/finder.offsetHeight+.5};
}
function getBasis(){
  const m=new DOMMatrixReadOnly(getComputedStyle(one('.camera')).transform);
  return [m.b,m.a];
}
function gap(){
  const [a,b]=Array.from(tracked.values());
  return b?Math.hypot(a.x-b.x,(a.y-b.y)*2/3):0;
}
function startGrab(){
  grab={...(pocket.active?pocket.pose:state),anchor:tracked.values().next().value,dist:gap(),moved:false};
}
finder.addEventListener('pointerdown',e=>{
  if(e.button!==0||!(pocket.active?pocket.ready:sourceReady))return;
  finder.setPointerCapture(e.pointerId);
  tracked.set(e.pointerId,localPoint(e));startGrab();
  finder.classList.add('moving');
});
finder.addEventListener('pointermove',e=>{
  if(!tracked.has(e.pointerId)||!(pocket.active?pocket.ready:src))return;
  const point=localPoint(e);tracked.set(e.pointerId,point);
  if(tracked.size>=2){
    if(grab.dist>.01)zoomTo(grab.zoom*gap()/grab.dist);
    grab.moved=true;return;
  }
  const dx=point.x-grab.anchor.x,dy=point.y-grab.anchor.y;
  if(Math.abs(dx)+Math.abs(dy)<.006&&!grab.moved)return;
  grab.moved=true;
  if(dialUI.visible){dialUI.stroke(grab,dx,dy);return}
  if(pocket.active){pocket.pan(grab,dx,dy);return}
  const crop=Optics.crop(src,state,3,2);
  const px=state.mode===4?.78:Math.max((crop.w-3)/3,.22);
  const py=state.mode===4?.78:Math.max((crop.h-2)/2,.22);
  state.x=limit(grab.x-dx/px,0,1);state.y=limit(grab.y-dy/py,0,1);
  repaint();
});
function stopGrab(e){
  if(!tracked.has(e.pointerId))return;
  const point=tracked.get(e.pointerId);tracked.delete(e.pointerId);
  if(tracked.size){startGrab();grab.moved=true}
  else{
    if(!grab.moved&&e.type==='pointerup'){autofocus(point.x,point.y);foley()}
    finder.classList.remove('moving');grab=null;
  }
}
['pointerup','pointercancel','lostpointercapture'].forEach(type=>finder.addEventListener(type,stopGrab));
one('#reset').onclick=()=>{
  dialUI.reset();
  if(pocket.active)pocket.reset(true);
  else{mix();compose()}
  look(0,true);updateClean();autofocus();foley();note('已重置');
};
one('#lucky').onclick=one('#canister').onclick=()=>{
  if(locked)return;
  const picks=Looks.order.filter(id=>id&&id!==state.mode);
  look(picks[Math.floor(Math.random()*picks.length)],true);
  if(pocket.active){foley('wind');note(styles[state.mode])}
  else select(state.index+1+Math.floor(Math.random()*(images.length-1)));
  animate(one('#canister'),[{rotate:'0deg'},{rotate:'-18deg',offset:.44},{rotate:'0deg'}],470);
};
// Only the viewfinder and print renderer need full-size photographs.
function thumbnail(id){
  return clips[id] ? negatives[id] : 'thumb/'+id+'.jpg';
}
function gridSource(item){
  return pictures.has(item.index) ? negatives[item.id] : thumbnail(item.id);
}
for(const [selector,id] of [['.back-print img',78],['.front-print img',35]]){
  const el=one(selector);
  el.addEventListener('error',()=>{if(el.getAttribute('src')===thumbnail(id))el.src=negatives[id]},{once:true});
  el.src=thumbnail(id);
}
look(1,true);select(0,false);

// Local album and navigation
const photos=[];
let storeDB=null, mode='', exitLayer=null, lastTrigger=null, saveIssue=false;
// The full image and thumbnail live in IndexedDB. Keep only the pending
// drawing and text in this tab until a matching write is confirmed.
const draftKey=rec=>'snaplab-edit-'+rec.id;
function rememberEdit(rec){
  rec.edited=Math.max(Date.now(),(rec.edited||0)+1);
  const {edited,caption,paper,lines}=rec;
  try{sessionStorage.setItem(draftKey(rec),JSON.stringify({edited,caption,paper,lines}))}catch{}
}
async function recoverEdit(rec){
  try{
    const draft=JSON.parse(sessionStorage.getItem(draftKey(rec)));
    if(!draft||!(draft.edited>(rec.edited||0)))return;
    if(typeof draft.caption!=='string'||!papers[draft.paper]||!Array.isArray(draft.lines))return;
    const image=await load(rec.image);
    const saved={...rec,paper:draft.paper,caption:draft.caption,edited:draft.edited,lines:draft.lines};
    const c=Optics.canvas(pW,pH);
    paper(c.getContext('2d'),saved,image);
    saved.thumb=makeThumb(c);
    Object.assign(rec,saved);
    await persist(rec);
  }catch{}
}
const openDB=new Promise(resolve=>{
  try{
    const db=indexedDB.open('SPT-SnapLab-v1',1);
    db.onupgradeneeded=()=>db.result.createObjectStore('album',{keyPath:'id'});
    db.onerror=db.onblocked=()=>resolve();
    db.onsuccess=()=>{
      storeDB=db.result;
      const request=storeDB.transaction('album').objectStore('album').getAll();
      request.onsuccess=async()=>{
        const records=request.result;
        await Promise.all(records.map(recoverEdit));
        photos.push(...records);photos.sort((a,b)=>b.date-a.date);resolve();
      };
      request.onerror=()=>resolve();
    };
  }catch{resolve()}
});
function put(record){
  return new Promise(resolve=>{
    try{
      if(!storeDB){resolve(false);return}
      const tx=storeDB.transaction('album','readwrite');
      tx.oncomplete=()=>resolve(true);
      tx.onabort=tx.onerror=()=>resolve(false);
      tx.objectStore('album').put(record);
    }catch{resolve(false)}
  });
}
async function persist(record){
  const revision=record.edited;
  const ok=await put(record);
  if(ok&&revision&&record.edited===revision){
    try{sessionStorage.removeItem(draftKey(record))}catch{}
  }
  if(!ok){
    saveIssue=true;
    if(mode==='print' && one('#saveStatus'))one('#saveStatus').textContent='仅本次可用，请下载留存';
    else toast('浏览器存储受限，请下载相纸');
  }
}
function refreshDesk(){
  one('#savedCount').textContent=num(photos.length);
  const stack=one('.paper-stack');
  if(photos.length){
    stack.ariaLabel='打开最近拍摄的照片';stack.title=stack.ariaLabel;
    stack.classList.add('has-photo');
    one('.front-print img').src=photos[0].thumb;
    if(photos.length>1)one('.back-print img').src=photos[1].image;
    document.body.classList.add('shot-once');
  }
}
openDB.then(refreshDesk);
const closeBtn=()=>`<button class="panel-close" data-close aria-label="关闭">${ico('close')}</button>`;
function present(key,body,onLeave){
  dialUI.close();
  if(pocket.active&&pocket.live)pocket.pause();
  if(!tray.open){
    lastTrigger=document.activeElement;
    resume=src===video&&!video.paused;
    if(!video.paused)video.pause();
  }
  if(exitLayer)exitLayer();
  exitLayer=onLeave||null;
  mode=key.split(' ')[0];tray.className=key;
  tray.innerHTML=body+'<div class="toast" role="status"></div>';
  if(!tray.open)tray.showModal();
  tray.scrollTop=0;
  all('[data-close]',tray).forEach(b=>b.onclick=closeTray);
  const pane=one('.panel',tray);
  if(pane)animate(pane,[{transform:'translateY(14px) scale(.98)',opacity:.5},{transform:'none',opacity:1}],220);
  tray.focus({preventScroll:true});
}
function closeTray(){
  if(!tray.open)return;
  if(exitLayer)exitLayer();
  exitLayer=null;tray.close();tray.replaceChildren();
  mode='';tray.className='';locked=false;
  if(lastTrigger?.isConnected && lastTrigger!==document.body)lastTrigger.focus({preventScroll:true});
  if(resume && src===video && !pocket.active)video.play().catch(videoUI);
  resume=false;
  if(pocket.active)pocket.onReturn();
  repaint();
}
tray.addEventListener('cancel',e=>{e.preventDefault();closeTray()});
tray.addEventListener('click',e=>{if(e.target===tray)closeTray()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&src===video&&!video.paused)monitor()});
function scenes(){
  present('scenes',`<section class="panel">
    <div class="panel-head"><div><small class="kicker">SPT Studio ・ 24 frames</small><h2 id="title">选择取景画面</h2></div>${closeBtn()}</div>
    <div class="tabs" role="group" aria-label="场景类型">
      <button aria-pressed="true">全部 24</button><button aria-pressed="false">静态 20</button><button aria-pressed="false">动态 04</button>
    </div>
    <div class="contacts"></div>
  </section>`);
  function paint(filter){
    const list=images.filter(item=>!filter || (filter===2)===item.motion);
    one('.contacts').innerHTML=list.map(i=>`<button class="cell" data-index="${i.index}" aria-pressed="${i.index===state.index}">
      <span class="cell-image"><img loading="lazy" decoding="async" alt="" src="${gridSource(i)}">${i.motion?ico('play'):''}<small>${num(i.index+1)}</small></span>
      <strong>${i.title}</strong></button>`).join('');
    all('.cell').forEach(b=>{
      const item=images[+b.dataset.index],img=one('img',b);
      img.addEventListener('error',()=>{
        if(img.getAttribute('src')!==negatives[item.id])img.src=negatives[item.id];
      },{once:true});
      b.onclick=()=>{resume=false;closeTray();select(item.index)};
    });
  }
  paint(0);
  all('.tabs button').forEach((btn,i)=>btn.onclick=()=>{
    all('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
    paint(i);
  });
}
one('#library').onclick=scenes;
// Warm the first rows after first paint, without competing with the finder.
window.addEventListener('load',()=>{
  const connection=navigator.connection;
  if(connection?.saveData||/2g/.test(connection?.effectiveType||''))return;
  const warm=()=>{
    if(document.hidden||tray.open)return;
    for(const entry of images.slice(0,8)){
      if(pictures.has(entry.index))continue;
      const hint=new Image();
      hint.fetchPriority='low';hint.src=thumbnail(entry.id);
    }
  };
  if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:1800});
  else setTimeout(warm,450);
},{once:true});
one('#guide').onclick=()=>{
  present('guide',`<section class="panel mini">
    <div class="panel-head"><div><small class="kicker">Snap Lab ・ Quick Guide</small><h2 id="title">选一张，拍一张</h2></div>${closeBtn()}</div>
    <ol class="tips">
      <li>${ico('gallery')}<div><b>用自己的照片</b><p>点「选照片」或直接拖入图片。取景器右上角可以切换原幅和横幅。「大图」里还能旋转、裁切，返回时保留构图。</p></div></li>
      <li>${ico('swap')}<div><b>实时拍照</b><p>点「打开相机」后允许使用摄像头，点「翻转」切换前后镜头。机身快门会冲印相纸，拍完还能换滤镜，点「保存」导出无边框照片。</p></div></li>
      <li>${ico('grid')}<div><b>选一幅画面</b><p>按黑色四格键选景，左右键切换。选动态作品时，可拖动进度条定格。点击胶卷罐随机换景和滤镜。</p></div></li>
      <li>${ico('hand')}<div><b>把镜头移到喜欢的位置</b><p>拖动画面移动构图，用滚轮、双指或 ＋ / − 变焦。点 DISP 隐藏取景信息。</p></div></li>
      <li>${ico('filters')}<div><b>挑一款滤镜</b><p>直接转动拨轮或点周围的名称切换。按拨轮中心打开机内菜单，点分组，左右滑动换滤镜，上下滑动调强度。按住对比看原图。</p></div></li>
      <li>${ico('camera')}<div><b>按下橙色快门</b><p>照片会从机顶弹出。摇动相纸加速显影，写字、涂鸦后保存。相册里还能把照片拼成海报。</p></div></li>
      <li>${ico('layers')}<div><b>试试双重曝光</b><p>点相纸上的「叠拍」，选另一幅画面，拖动顶部滑块调节比例。再按一次快门，原片也会保留。</p></div></li>
    </ol>
    <div class="privacy">照片在本机处理，不会上传。只在你开启相机时请求摄像头，不使用麦克风。做成相纸后会保存在当前浏览器的相册中。</div>
    <button class="primary" data-close>开始拍摄 ${ico('camera')}</button>
  </section>`);
};
one('#about').onclick=()=>{
  present('about',`<section class="panel mini">
    <div class="panel-head"><div><small class="kicker">Guangzhou ・ China</small><h2 id="title">SPT Studio</h2></div>${closeBtn()}</div>
    <img class="about-img" src="${negatives[29]}" alt="花丛中手捧花束的绿裙模特">
    <h3>广州土司新媒体有限公司</h3>
    <p>我们的创作从摄影棚开始。服装的廓形、瓶身的反光和人物的动作，都是团队在片场反复推敲的细节。</p>
    <p>从品牌宣传片、商业摄影到 AI 内容创作，我们把创意策划、现场拍摄和后期制作连在一起。这里选了 24 组作品，最后一张相纸由你来构图。</p>
    <div class="panel-actions"><a href="mailto:624392027@qq.com">624392027@qq.com ${ico('external')}</a><button class="primary" data-close>继续取景</button></div>
  </section>`);
};
function updateClean(){
  if(!hud.hidden)return;
  hud.hidden=false;one('#clean').setAttribute('aria-pressed','true');
}
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(e.target.matches?.('input,textarea')&&(e.target.type!=='range'||e.key.startsWith('Arrow')||['Home','End','PageUp','PageDown'].includes(e.key)))return;
  if(tray.open){
    if(mode==='print'&&e.key==='Enter'&&e.target===tray){e.preventDefault();closeTray()}
    return;
  }
  if(locked)return;
  const dir=['ArrowLeft','ArrowDown'].includes(e.key)?-1:['ArrowRight','ArrowUp'].includes(e.key)?1:0;
  if(e.code==='Space'&&e.target.matches('#cycle,#filterText,#effectName'))return;
  if(pocket.active&&e.key==='Escape'){e.preventDefault();pocket.back();return}
  if(pocket.active&&!pocket.embedded){
    if(e.target.closest('select'))return;
    if(!e.target.closest('.look-dock')){
      if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();if(!e.repeat)pocket.primary();return}
      if(dir){e.preventDefault();rotateBy(dir);return}
    }
    if(e.key.toLowerCase()==='r'){e.preventDefault();pocket.reset();return}
    if(!['f','F'].includes(e.key)&&!e.target.closest('.look-dock'))return;
    if(['a','A','g','G','?'].includes(e.key))return;
  }
  if(e.target===wheel && dir){e.preventDefault();rotateBy(dir);return}
  if(e.target===wheel&&['Home','End'].includes(e.key)){e.preventDefault();look(Looks.order[e.key==='Home'?0:Looks.order.length-1]);return}
  if(e.target.closest?.('.look-dock')){
    if(e.code==='Space'&&e.target.closest('button'))return;
    if(dir&&e.target.closest('#rollTabs')){
      e.preventDefault();const dest=all('#rollTabs button')[wrap(+e.target.dataset.group+dir,Looks.groups.length)];
      dest.click();dest.focus({preventScroll:true});return;
    }
  }
  if(e.code==='Space'){
    e.preventDefault();if(!e.repeat)shoot();return;
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();change(dir);return}
  if(e.key==='ArrowUp'||e.key==='ArrowDown'||['-','=','+'].includes(e.key)){
    e.preventDefault();zoomTo(currentZoom()+(dir||(e.key==='-'?-1:1))*.2);return;
  }
  if(e.repeat)return;
  switch(e.key.toLowerCase()){
    case 'f':rotateBy(e.shiftKey?-1:1);break;
    case 'g':scenes();break;
    case 'a':album();break;
    case 'r':one('#reset').click();break;
    case '?':one('#guide').click();break;
  }
});

// Instant print. The image pixels never include the on-screen HUD.
// Captions and pen lines are kept separately so the original shot stays editable.
const papers=['#faf8ef','#22272c','#ffdf87','#bfe2e5'];
const paperNames=['暖白','炭黑','蛋黄','浅蓝'];
const inks=['#1a2325','#fffdf2','#fc4e1d','#2a58d4'];
const inkNames=['黑笔','白笔','朱红笔','蓝笔'];
const swatches=(series,labels)=>series.map((c,i)=>`<button type="button" title="${labels[i]}" aria-label="${labels[i]}" style="--swatch:${c}" data-value="${i}" aria-pressed="false"></button>`).join('');
const pW=1920,pH=1500;
const markPath=(()=>{try{return new Path2D(atob(markSource.split(',')[1]).match(/ d="([^"]+)"/)[1])}catch{return null}})();
function drawMark(ctx,x,y,w){
  ctx.save();ctx.translate(x,y);ctx.scale(w/300,w/300);
  if(markPath)ctx.fill(markPath,'evenodd');
  else{ctx.font='bold 96px Arial';ctx.fillText('SPT',0,92)}
  ctx.restore();
}
function drawLine(ctx,stroke){
  const pts=stroke.points;
  if(!pts?.length)return;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=inks[stroke.ink];ctx.lineWidth=9;
  ctx.beginPath();ctx.moveTo(...pts[0]);
  if(pts.length<=1)ctx.lineTo(pts[0][0]+.1,pts[0][1]);
  else{
    for(let i=1;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1];
      ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])*.5,(a[1]+b[1])*.5);
    }
    ctx.lineTo(...pts[pts.length-1]);
  }
  ctx.stroke();ctx.restore();
}
function paper(ctx,rec,img,progress=1){
  const d=new Date(rec.date);
  const date=d.getFullYear()+'.'+num(d.getMonth()+1)+'.'+num(d.getDate());
  ctx.save();
  ctx.fillStyle=papers[rec.paper];ctx.fillRect(0,0,pW,pH);
  if(progress<1){ctx.fillStyle='#343737';ctx.fillRect(60,60,1800,1200)}
  ctx.save();
  ctx.globalAlpha=progress;
  ctx.drawImage(img,60,60,1800,1200);
  if(progress>0&&progress<1){
    // A transient warm cast lifts as the emulsion develops. The final image
    // and the downloaded JPEG are rendered without this layer.
    const wash=ctx.createLinearGradient(0,60,270,1260);
    wash.addColorStop(0,'#e9d6b6');wash.addColorStop(.54,'#ccac8d');wash.addColorStop(1,'#9e9290');
    ctx.globalAlpha=.23*Math.sin(Math.PI*progress);ctx.fillStyle=wash;ctx.fillRect(60,60,1800,1200);
  }
  ctx.restore();
  ctx.fillStyle=rec.paper===1?'#fffbed':'#202321';
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.font='bold 79px "Segoe Print", "Ink Free", KaiTi, STKaiti, cursive';
  ctx.fillText(rec.caption,83,1377,1130);
  ctx.save();
  drawMark(ctx,1610,1302,222);
  ctx.restore();
  ctx.font='38px Mono, monospace';ctx.textAlign='right';
  ctx.fillText('NO. '+num(rec.num)+'   /   '+date,1832,1429);
  for(const line of rec.lines)drawLine(ctx,line);
  ctx.restore();
}
function makeThumb(canvas){
  const thumb=Optics.canvas(528,413);
  const ctx=thumb.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(canvas,0,0,528,413);
  return thumb.toDataURL('image/jpeg',.89);
}
function download(canvas,name){
  const a=document.createElement('a');
  a.download=name+'.jpg';a.href=canvas.toDataURL('image/jpeg',.97);
  document.body.appendChild(a);a.click();a.remove();
}
async function shoot(){
  if(locked||tray.open)return;
  dialUI.close();
  if(pocket.active){pocket.primary();return}
  if(!sourceReady||!src){note('底片加载中');return}
  if(src===video&&video.seeking){
    const token=loading;
    video.addEventListener('seeked',()=>{if(token===loading)shoot()},{once:true});return;
  }
  locked=true;tap(release);foley('snap');updateClean();
  const rerun=src===video&&!video.paused;
  if(rerun)video.pause();
  animate(one('.flash'),[{opacity:.92},{opacity:0}],240);
  animate(one('.camera'),[{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],180);
  const developed=Optics.canvas(1800,1200);
  try{
    if(!expose(developed.getContext('2d',{willReadFrequently:true})))throw new Error();
    await developFrame(developed,roll(),baseExposure?.scene);
    resume=rerun;
  }catch(err){
    locked=false;toast('未能冲印，请重新拍摄');
    if(rerun)video.play().catch(()=>{});
  }
}
async function developFrame(developed,shot,under){
    const date=Date.now(),fx=state.mode,strength=state.strength;
    const raw=developed.toDataURL('image/jpeg',.96);
    await openDB;
    const rec={
      id:date+'-'+Math.random().toString(36).slice(2,7),
      num:1+photos.reduce((n,p)=>Math.max(n,p.num),0),
      date,scene:shot.index,mode:fx,strength,under,image:raw,caption:under==null?shot.title:'双重曝光',paper:0,lines:[]
    };
    const c=Optics.canvas(pW,pH);
    paper(c.getContext('2d'),rec,developed);
    rec.thumb=makeThumb(c);
    photos.unshift(rec);persist(rec);
    if(under!=null)mix();
    await editPrint(rec,true,developed);
}
release.onclick=shoot;
async function editPrint(rec,fresh=false,initialImage=null){
  const img=initialImage||await load(rec.image);
  const data=images[rec.scene]||{category:rec.scene===-2?'相机拍摄':'我的照片'};
  let activated=!fresh||reduced.matches,alive=true,dirty=false,frame=0,ink=-1,pen=null,extra=0,tint,saveDelay;
  let phase=activated?1:0;
  let sheet,ctx;
  const finishSave=()=>{
    clearTimeout(saveDelay);
    if(!dirty || !sheet)return;
    paper(ctx,rec,img);
    rec.thumb=makeThumb(sheet);
    persist(rec);refreshDesk();dirty=false;
  };
  function leave(){
    alive=false;cancelAnimationFrame(frame);
    window.removeEventListener('pagehide',finishSave);
    if(fresh)refreshDesk();
    finishSave();
  }
  present('print'+(activated?'':' emerging'),`
    <section class="print-room">
      <div class="develop">
        <div class="sheet-frame"><canvas id="sheet" width="${pW}" height="${pH}" aria-label="冲印的相纸，选笔后可手写"></canvas></div>
        <div class="chemistry" ${activated?'hidden':''}>
          <span>${ico('hand')} 摇动相纸，加速显影</span>
          <div class="meter"><i></i></div>
          <button id="skip">跳过</button>
        </div>
      </div>
      <div class="tools" ${activated?'':'inert'}>
        <div class="panel-head">
          <div><small class="kicker">SNAP LAB　/　NO. ${num(rec.num)}</small>
          <h2 id="title">${fresh?'你的相纸':'编辑相纸'}</h2></div>
          <button id="doubleExposure" title="保留这张底片，与另一幅画面叠拍">${ico('layers')}叠拍</button>${closeBtn()}
        </div>
        <div class="source-line">${rec.under==null?data.category:'双重曝光'} · ${styles[rec.mode]}${rec.mode&&Number.isFinite(rec.strength)?' '+rec.strength+'%':''}</div>
        <label for="caption">相纸题字</label>
        <div class="caption-field">${ico('edit')}<input id="caption" type="text" maxlength="22" placeholder="写下一句话" autocomplete="off"></div>
        <div class="paper-row"><span>底色</span><div class="choices" id="paperColors">${swatches(papers,paperNames)}</div></div>
        <div class="paper-row"><span>画笔</span><div class="choices" id="penColors">${swatches(inks,inkNames)}</div>
          <button id="undo" aria-label="撤销上一笔" title="撤销上一笔">${ico('rotate')}</button>
        </div>
        <div class="ink-tip">选一支笔，在相纸上画画或签名。</div>
        <div class="panel-actions">
          <button class="primary" id="download">${ico('save')} 保存相纸</button>
          <button class="alt-action" id="continue">${fresh?(pocket.active?'继续试色':'再拍一张'):'回到相册'}</button>
        </div>
        <p id="saveStatus">${storeDB&&!saveIssue?'自动保存至当前浏览器相册':'仅本次可用，请下载留存'}</p>
      </div>
    </section>`,leave);
  locked=false;
  sheet=one('#sheet');ctx=sheet.getContext('2d');tint=one('.sheet-frame');
  window.addEventListener('pagehide',finishSave);
  const caption=one('#caption');
  caption.value=rec.caption;
  const display=()=>{paper(ctx,rec,img,phase);one('#undo').disabled=!rec.lines.length};
  function changePaper(){
    dirty=true;rememberEdit(rec);display();clearTimeout(saveDelay);saveDelay=setTimeout(finishSave,430);
  }
  display();
  if(!activated){
    const start=performance.now();
    const target=tint.getBoundingClientRect(), from=one('.exit-slot').getBoundingClientRect();
    const x=from.x+from.width*.5-target.x-target.width/2;
    const y=from.y+from.height*.5-target.y;
    const s=from.width/target.width;
    const tilt=getComputedStyle(document.documentElement).getPropertyValue('--angle').trim();
    const radians=parseFloat(tilt)*Math.PI/180;
    const distance=Math.min(from.width*.49,Math.max(42,from.top-12));
    // Align the advancing edge with the rotated slot. Only the part of the
    // sheet that has cleared it can be seen before the print swings free.
    const feed=(amount,offset)=>{
      const d=distance*amount;
      return {transform:`translate(${x+Math.sin(radians)*d}px,${y-Math.cos(radians)*d}px) rotate(${tilt}) scale(${s})`,
        clipPath:`inset(0 0 ${100-100*d/(s*target.height)}% 0)`,offset};
    };
    const launch=animate(tint,[
      feed(0,0),feed(.08,.075),feed(.93,.47),
      {...feed(1,.54),easing:'cubic-bezier(.22,.61,.2,1)'},
      {transform:'translate(2.4%,-4.6%) rotate(4.2deg) scale(.977)',clipPath:'inset(0 0 0% 0)',offset:.86,easing:'ease-out'},
      {transform:'translate(0,0) rotate(0deg) scale(1)',clipPath:'inset(0 0 0% 0)',offset:1}
    ],1360,'linear');
    const settle=animate(tint,[
      {transform:'none'},{transform:'translate(-.5%,.55%) rotate(-1.4deg)',offset:.20},
      {transform:'translate(.24%,-.5%) rotate(.9deg)',offset:.52},{transform:'none'}
    ],1730,'ease-in-out');
    settle?.effect.updateTiming({delay:1360});
    const finish=()=>{
      if(!alive||activated)return;
      phase=1;activated=true;launch?.cancel();settle?.cancel();display();cancelAnimationFrame(frame);
      one('.chemistry').hidden=true;
      tint.style.rotate='';tint.style.translate='';
      const before=tint.getBoundingClientRect();
      tray.classList.remove('emerging');
      one('.tools').removeAttribute('inert');
      animate(one('.tools'),[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],290);
      const after=tint.getBoundingClientRect();
      const dx=before.left+before.width/2-after.left-after.width/2,dy=before.top-after.top;
      animate(tint,[{transform:`translate(${dx}px,${dy}px) scale(${before.width/after.width})`},{transform:'none'}],335,'cubic-bezier(.22,.67,.16,1)');
      refreshDesk();
    };
    let prev=0;
    const advance=now=>{
      if(!alive||activated)return;
      if(now-start>1060 && now-prev>36){
        prev=now;
        const v=limit((now-start-1060)/2660+extra,0,1);
        phase=v*v*(3-2*v);
        one('.meter i').style.width=(v*100)+'%';
        if(v>=1){finish();return}
        display();
      }
      frame=requestAnimationFrame(advance);
    };
    frame=requestAnimationFrame(advance);
    one('#skip').onclick=finish;
    let drag;
    sheet.addEventListener('pointerdown',e=>{
      if(activated)return;
      sheet.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,score:0};
    });
    sheet.addEventListener('pointermove',e=>{
      if(activated||!drag||!sheet.hasPointerCapture(e.pointerId))return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      extra+=Math.hypot(dx,dy)/600;drag.x=e.clientX;drag.y=e.clientY;
      tint.style.rotate=limit(dx*.55,-12,12)+'deg';
      tint.style.translate=limit(dx*1.6,-44,44)+'px '+limit(dy*1.6,-44,44)+'px';
    });
    sheet.addEventListener('lostpointercapture',()=>{
      drag=null;if(!activated){tint.style.rotate='';tint.style.translate=''}
    });
  }
  function choose(group,i){
    all(group+' button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  }
  choose('#paperColors',rec.paper);
  all('#paperColors button').forEach((b,i)=>b.onclick=()=>{
    rec.paper=i;choose('#paperColors',i);changePaper();foley();
  });
  all('#penColors button').forEach((b,i)=>b.onclick=()=>{
    ink=ink===i?-1:i;choose('#penColors',ink);
    sheet.classList.toggle('draw',ink>=0);
    one('.ink-tip').textContent=ink>=0?'在相纸上手绘，再点同色笔退出。':'选一支笔，在相纸上画画或签名。';
    foley();
  });
  function point(e){
    const b=sheet.getBoundingClientRect();
    return [Math.round((e.clientX-b.left)*pW/b.width),Math.round((e.clientY-b.top)*pH/b.height)];
  }
  sheet.addEventListener('pointerdown',e=>{
    if(!activated||ink<0||!e.isPrimary||e.button!==0)return;
    sheet.setPointerCapture(e.pointerId);
    pen={ink,points:[point(e)]};rec.lines.push(pen);dirty=true;
    clearTimeout(saveDelay);display();
  });
  sheet.addEventListener('pointermove',e=>{
    if(!pen || !sheet.hasPointerCapture(e.pointerId))return;
    const xy=point(e),p=pen.points[pen.points.length-1];
    if(Math.hypot(xy[0]-p[0],xy[1]-p[1])>1){pen.points.push(xy);drawLine(ctx,{ink,points:[p,xy]})}
  });
  sheet.addEventListener('lostpointercapture',()=>{if(pen){pen=null;changePaper()}});
  one('#undo').onclick=()=>{if(rec.lines.length){rec.lines.pop();changePaper()}};
  caption.oninput=()=>{rec.caption=caption.value;changePaper()};
  caption.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)caption.blur()};
  one('#download').onclick=()=>{finishSave();download(sheet,'SPT-SNAP-'+num(rec.num));toast('已生成高清相纸 JPG')};
  one('#continue').onclick=()=>{finishSave();if(fresh)closeTray();else album()};
  one('#doubleExposure').onclick=()=>{
    resume=false;closeTray();
    if(pocket.active)pocket.close(false);
    mix({frame:img,scene:rec.scene});look(0,true);updateClean();
    // Start with moving water and mountains so the portrait remains legible.
    select(rec.scene===20?6:20,false);foley('wind');note('调节叠拍比例，再按快门',2200);
  };
  if(activated)refreshDesk();
}

// Contact prints and tabletop. Placement is stored independently from each photo.
async function album(){
  await openDB;
  const rows=photos.length;
  const list=rows?`<div class="album-grid">${photos.map((r,i)=>`<button class="print-card" data-photo="${i}">
    <img alt="相纸 ${num(r.num)}" src="${r.thumb}" loading="lazy">
    <span><small>NO. ${num(r.num)}</small>${ico('edit')} 编辑</span>
  </button>`).join('')}</div>`:`<div class="empty">
    <div class="empty-mark">${ico('camera')}</div>
    <h3>等你的第一张相纸</h3>
    <p>按橙色快门，就能把画面留在这里。</p><button class="primary" data-close>去拍一张</button></div>`;
  present('album',`<section class="panel">
    <div class="panel-head"><div><small class="kicker">My prints ・ ${num(rows)}</small><h2 id="title">我的相册</h2></div>
      <div class="panel-controls">${rows?`<button class="primary" id="toBoard">${ico('album')} 拼贴桌</button>`:''}${closeBtn()}</div>
    </div>
    ${list}
    <p class="album-note">${storeDB&&!saveIssue?'相纸只保存在当前浏览器。清除网站数据或更换浏览器后可能无法查看，请下载喜欢的照片。':'相纸仅在本次打开时保留，请及时下载。'}</p>
  </section>`);
  all('[data-photo]').forEach(btn=>btn.onclick=()=>editPrint(photos[+btn.dataset.photo]));
  if(rows)one('#toBoard').onclick=board;
}
one('#openAlbum').onclick=album;
one('.paper-stack').onclick=()=>photos.length?editPrint(photos[0]):pocket.active?pocket.sourceButton(-1):select(state.index===6?10:6);

async function board(){
  const colorSet=['#aed2df','#eee8d6','#f1b9a8','#24272c'];
  const boardW=2400, boardH=1800;
  let skin=0, active, stack=[], index=0, running=true;
  let draft={};
  try{draft=JSON.parse(localStorage.getItem('spt-board-1')||'{}')||{}}catch{}
  const thumbs=new Map();
  const thumb=async rec=>{
    if(!thumbs.has(rec.id))thumbs.set(rec.id,await load(rec.thumb));
    return thumbs.get(rec.id);
  };
  function save(){
    try{
      localStorage.setItem('spt-board-1',JSON.stringify({
        skin,index,pieces:stack.map(p=>({id:p.rec.id,x:p.x,y:p.y,w:p.w,angle:p.angle}))
      }));
    }catch{}
  }
  present('board',`<section class="boardroom">
    <div class="wall">
      <canvas id="board" width="1440" height="1080" aria-label="拼贴画布，拖动照片调整位置" tabindex="0"></canvas>
    </div>
    <div class="tools">
      <div class="panel-head">
        <div><small class="kicker">SPT Studio ・ Collage</small><h2 id="title">拼贴桌</h2></div>
        <button class="panel-close" id="returnAlbum" aria-label="返回相册">${ico('chevron','reverse')}</button>
      </div>
      <p class="ink-tip">选取 1 到 6 张相纸。拖动摆放，点选后可以旋转或缩放。</p>
      <div class="minis">${photos.map((r,i)=>`<button data-mini="${i}" aria-pressed="false" aria-label="相纸 ${num(r.num)}"><img src="${r.thumb}" alt=""></button>`).join('')}</div>
      <div class="paper-row"><span>背景</span><div id="backs" class="choices">${swatches(colorSet,['蓝','米白','珊瑚','黑'])}</div></div>
      <div class="move-row"><span id="editing"></span>
        <button id="leftTurn" aria-label="向左旋转">${ico('rotate')}</button>
        <button id="rightTurn" aria-label="向右旋转">${ico('rotate')}</button>
        <button id="shrink" aria-label="缩小相纸">${ico('minus')}</button>
        <button id="enlarge" aria-label="放大相纸">${ico('plus')}</button>
      </div>
      <div class="panel-actions"><button class="primary" id="exportBoard">${ico('save')} 保存拼贴</button>
        <button class="alt-action" id="rearrange">${ico('shuffle')} 重排</button>
      </div>
      <button class="plain" data-close>继续取景</button>
    </div>
  </section>`,()=>{running=false;save()});
  const canvas=one('#board'),ctx=canvas.getContext('2d');
  function highlight(){
    all('[data-mini]').forEach((btn,i)=>{
      btn.setAttribute('aria-pressed',String(stack.some(p=>p.rec===photos[i])));
      btn.classList.toggle('chosen',active?.rec===photos[i]);
    });
    all('#backs button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===skin)));
    one('#editing').textContent=active?'NO. '+num(active.rec.num):'';
  }
  function arrange(){
    const n=stack.length;
    const layout={
      1:[[.5,.514,.591,-5]],
      2:[[.298,.47,.44,-10],[.705,.55,.46,8]],
      3:[[.25,.407,.397,-9],[.753,.422,.395,8],[.5,.651,.418,-3]],
      4:[[.241,.312,.342,-7],[.68,.313,.35,8],[.322,.666,.342,6],[.764,.668,.342,-5]],
      5:[[.23,.32,.305,-8],[.76,.31,.306,7],[.235,.68,.31,5],[.764,.7,.302,-7],[.49,.5,.311,-5]],
      6:[[.19,.327,.28,-5],[.50,.305,.279,5],[.813,.34,.279,-6],[.199,.691,.272,6],[.5,.68,.277,-7],[.81,.683,.286,6]]
    };
    stack.forEach((p,i)=>{
      const [x,y,w,a]=layout[n][i];
      Object.assign(p,{x:x*boardW,y:y*boardH,w:w*boardW,angle:index%2?-a:a});
    });
    active=stack[stack.length-1];highlight();
  }
  function paint(c,big){
    if(!running)return;
    c.save();c.scale(c.canvas.width/boardW,c.canvas.height/boardH);
    c.fillStyle=colorSet[skin];c.fillRect(0,0,boardW,boardH);
    c.fillStyle=skin===3?'#faf7ee':'#172127';
    drawMark(c,71,60,222);
    c.textAlign='start';c.font='660 47px Studio, Arial';
    c.fillText('SNAP LAB',330,117);
    c.textAlign='right';c.font='40px Mono, monospace';
    c.fillText('GUANGZHOU   /   '+num(stack.length)+' PRINTS',boardW-70,115);
    c.textAlign='left';c.fillText('SPT STUDIO     '+new Date().getFullYear(),75,boardH-63);
    for(const [i,v] of ['#ed5226','#f6aa2e','#317c86'].entries()){
      c.fillStyle=v;c.fillRect(boardW-243+i*60,boardH-103,52,49);
    }
    c.imageSmoothingQuality=big?'high':'medium';
    for(const p of stack){
      const pic=(big&&big.get(p.rec.id))||thumbs.get(p.rec.id);
      if(!pic)continue;
      c.save();c.translate(p.x,p.y);c.rotate(p.angle*Math.PI/180);
      const h=p.w*pH/pW;
      c.shadowColor='#18202550';c.shadowOffsetX=4;c.shadowOffsetY=big?18:10;c.shadowBlur=big?30:14;
      c.drawImage(pic,-p.w/2,-h/2,p.w,h);c.shadowColor='transparent';
      if(!big&&p===active){
        c.strokeStyle='#ff5116';c.lineWidth=6;
        const x=p.w/2+10,y=h/2+10;
        for(const i of [-1,1])for(const j of [-1,1]){
          c.beginPath();c.moveTo(i*x,j*(y-40));c.lineTo(i*x,j*y);c.lineTo(i*(x-40),j*y);c.stroke();
        }
      }
      c.restore();
    }
    c.restore();
  }
  function update(){if(running){highlight();paint(ctx);save()}}
  function tweak(rot,factor=1){
    if(!active)return;
    active.angle+=rot;active.w=limit(active.w*factor,340,1830);update();
  }
  function raise(p){
    stack=stack.filter(it=>it!==p);stack.push(p);active=p;
  }
  function xy(e){
    const b=canvas.getBoundingClientRect();
    return [(e.clientX-b.left)/b.width*boardW,(e.clientY-b.top)/b.height*boardH];
  }
  function hit(x,y){
    return [...stack].reverse().find(p=>{
      const a=-p.angle*Math.PI/180,dx=x-p.x,dy=y-p.y;
      return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<p.w/2&&Math.abs(dy*Math.cos(a)+dx*Math.sin(a))<p.w*pH/pW/2;
    });
  }
  let hold=null;
  canvas.onpointerdown=e=>{
    const [x,y]=xy(e),p=hit(x,y);
    if(!e.isPrimary||!p)return;
    canvas.setPointerCapture(e.pointerId);
    hold=[x-p.x,y-p.y];raise(p);highlight();paint(ctx);
  };
  canvas.onpointermove=e=>{
    if(!hold||!canvas.hasPointerCapture(e.pointerId))return;
    const [x,y]=xy(e);
    active.x=limit(x-hold[0],50,boardW-50);active.y=limit(y-hold[1],50,boardH-50);
    paint(ctx);
  };
  canvas.onlostpointercapture=()=>{hold=null;save()};
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    const p=hit(...xy(e));if(p)raise(p);
    tweak(0,e.deltaY>0?.95:1.05);
  },{passive:false});
  canvas.onkeydown=e=>{
    if(!active||!e.key.startsWith('Arrow'))return;
    e.preventDefault();active.x=limit(active.x+(e.key==='ArrowLeft'?-25:e.key==='ArrowRight'?25:0),50,boardW-50);
    active.y=limit(active.y+(e.key==='ArrowUp'?-25:e.key==='ArrowDown'?25:0),50,boardH-50);update();
  };
  one('#leftTurn').onclick=()=>tweak(-7);
  one('#rightTurn').onclick=()=>tweak(7);
  one('#shrink').onclick=()=>tweak(0,.9);
  one('#enlarge').onclick=()=>tweak(0,1.1);
  one('#returnAlbum').onclick=album;
  all('#backs button').forEach((b,i)=>b.onclick=()=>{skin=i;update()});
  one('#rearrange').onclick=()=>{if(!stack.length)return;index++;stack.push(stack.shift());arrange();update();foley('wind')};
  all('[data-mini]').forEach((btn,i)=>btn.onclick=async()=>{
    const rec=photos[i],item=stack.find(p=>p.rec===rec);
    if(item){
      if(stack.length===1){toast('至少保留一张相纸');return}
      stack=stack.filter(p=>p!==item);
    }else{
      if(stack.length===6){toast('最多 6 张，先点一张已选的相纸取消');return}
      stack.push({rec});
    }
    arrange();update();await thumb(rec);if(running)paint(ctx);
  });
  one('#exportBoard').onclick=async e=>{
    const button=e.currentTarget;
    if(!stack.length)return;
    button.disabled=true;
    try{
      const big=new Map();
      for(const p of stack){
        const c=Optics.canvas(pW,pH);const im=await load(p.rec.image);
        paper(c.getContext('2d'),p.rec,im);
        big.set(p.rec.id,c);
      }
      if(!running)return;
      const out=Optics.canvas(boardW,boardH);paint(out.getContext('2d'),big);
      download(out,'SPT-Collage-'+Date.now());toast('已生成 2400 × 1800 拼贴');
    }catch{toast('生成失败，请减少相纸数量重试')}
    finally{button.disabled=false}
  };
  skin=colorSet[draft.skin]?draft.skin:0;index=Number(draft.index)||0;
  if(Array.isArray(draft.pieces)){
    stack=draft.pieces.slice(0,6).map(p=>({...p,rec:photos.find(r=>r.id===p.id)})).filter(p=>p.rec&&[p.x,p.y,p.w,p.angle].every(Number.isFinite));
  }
  if(!stack.length){stack=photos.slice(0,4).map(rec=>({rec}));arrange()}
  active=stack[stack.length-1];highlight();paint(ctx);
  await Promise.all(stack.map(p=>thumb(p.rec)));
  paint(ctx);
}
