'use strict';
// Bind the strip and the mechanical dial to a single preset ID. Each of the
// four sets remembers its selected frame and each emulsion has its own amount.
function mountStrip(){
  const {presets,groups,order}=Looks;
  const bank=one('#rollTabs'),frames=one('#frames'),range=one('#strength');
  const compare=one('#compare'),amount=one('#amount');
  const saved=presets.map((_,id)=>id===0?0:100),last=groups.map(g=>g.ids[0]);
  let group=-1,holding=false,pressId=null,releaseTimer=0;
  let key='',requested=0,latestDraw=0,wait=0,movieFrame=-1;
  function amountFor(id){return saved[id]}
  const tabs=groups.map(({title},i)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=title;b.dataset.group=i;
    b.setAttribute('aria-controls','frames');
    b.onclick=()=>{if(!locked&&group!==i)look(last[i])};
    bank.append(b);return b;
  });
  const samples=Array.from({length:6},(_,slot)=>{
    const b=document.createElement('button');
    b.className='sample';b.type='button';b.dataset.slot=slot;
    b.innerHTML='<span class="swatch-image"><canvas width="222" height="148" aria-hidden="true"></canvas></span><span class="stock-label"><i></i><b></b></span>';
    b.onclick=()=>{if(!locked)look(groups[group].ids[slot])};
    frames.append(b);
    return {b,ctx:one('canvas',b).getContext('2d',{willReadFrequently:true,alpha:false})};
  });
  // A continuous stroke on the film selects the frame underneath the finger.
  let drag=null,preventClick=false;
  frames.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||locked)return;
    const target=e.target.closest('.sample')||frames;
    target.setPointerCapture(e.pointerId);
    preventClick=false;drag={x:e.clientX,y:e.clientY,p:e.pointerId,moved:false};
  });
  frames.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.p||locked)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    drag.moved=true;
    // Landscape phones show two rows. Use the actual frame centers so moving
    // vertically between rows and scrubbing across a single row both work.
    let idx=0,nearest=Infinity;
    for(let i=0;i<samples.length;i++){
      const box=samples[i].b.getBoundingClientRect();
      const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2;
      const d=dx*dx+dy*dy;
      if(d<nearest){nearest=d;idx=i}
    }
    const id=groups[group].ids[idx];
    if(state.mode!==id)look(id);
  });
  function endDrag(e){
    if(!drag||drag.p!==e.pointerId)return;
    preventClick=drag.moved;drag=null;
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])frames.addEventListener(name,endDrag);
  frames.addEventListener('click',e=>{
    if(preventClick&&e.detail){e.preventDefault();e.stopPropagation()}
    preventClick=false;
  },true);
  function paint(){
    wait=0;requested=0;
    if(group<0||!(pocket.active?pocket.ready:sourceReady&&src)||tray.open||document.hidden)return;
    const ids=groups[group].ids;
    const stamp=pocket.active?group+'/'+pocket.stamp:[state.index,group,state.zoom,state.x.toFixed(3),state.y.toFixed(3),!!baseExposure,balance.value].join('/');
    const time=pocket.active?pocket.time:src===video?video.currentTime:-1;
    const refresh=stamp!==key||time!==movieFrame;
    key=stamp;movieFrame=time;latestDraw=performance.now();
    for(let j=0;j<6;j++){
      const id=ids[j],entry=samples[j];
      if(!refresh&&entry.value===saved[id])continue;
      const ok=expose(entry.ctx,{...state,mode:id,strength:saved[id]});
      if(ok)entry.value=saved[id];
    }
  }
  function queue(urgent=false){
    if(!(pocket.active?pocket.ready:sourceReady&&src)||group<0||tray.open||document.hidden)return;
    if(urgent&&wait){clearTimeout(wait);wait=0}
    if(requested||wait)return;
    const delay=urgent?0:((pocket.active?pocket.live:src===video)?480:104)-(performance.now()-latestDraw);
    if(delay>0)wait=setTimeout(()=>{wait=0;requested=requestAnimationFrame(paint)},delay);
    else requested=requestAnimationFrame(paint);
  }
  function level(){
    const original=state.mode===0;
    const v=amountFor(state.mode);
    state.strength=v;
    range.disabled=compare.disabled=original;
    setLevel(range,v);amount.textContent=v+'%';
    range.setAttribute('aria-valuetext',v+'%');
  }
  function selectPreset(id){
    const n=Math.floor(order.indexOf(id)/6),changed=n!==group;
    if(holding)peek(false);
    group=n;last[n]=id;
    if(changed){
      tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
      frames.setAttribute('aria-label',groups[n].title+'滤镜');
      for(let j=0;j<6;j++){
        const next=groups[n].ids[j],p=presets[next],button=samples[j].b;
        button.dataset.look=next;button.title=p.title;
        button.setAttribute('aria-label',p.title);
        one('b',button).textContent=p.title;
        one('b',button).dataset.short=p.short;
        one('i',button).textContent=num(n*6+j+1);
        const position=ringButtons[j];
        position.textContent=p.short;
        position.setAttribute('aria-label','切换为'+p.title);
        position.title=p.title;
      }
      key='';queue(true);
    }
    samples.forEach(({b},i)=>{
      const on=groups[n].ids[i]===id;
      b.setAttribute('aria-pressed',String(on));
      ringButtons[i].setAttribute('aria-pressed',String(on));
    });
    level();
  }
  range.oninput=()=>{
    if(!state.mode||locked)return;
    saved[state.mode]=+range.value;level();info();repaint();
  };
  range.onchange=()=>queue(true);
  function peek(on){
    clearTimeout(releaseTimer);
    if(holding===on||on&&(!state.mode||locked||tray.open))return;
    holding=on;compare.setAttribute('aria-pressed',String(on));
    one('span',compare).textContent=on?'查看原图':'按住对比';
    clearTimeout(noteTimer);one('#screenMessage').style.opacity='';
    info();repaint();
  }
  compare.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    pressId=e.pointerId;compare.setPointerCapture(pressId);peek(true);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    compare.addEventListener(name,e=>{if(e.pointerId===pressId){pressId=null;peek(false)}});
  }
  compare.addEventListener('contextmenu',e=>e.preventDefault());
  compare.addEventListener('click',e=>{
    if(!e.detail&&!holding){peek(true);releaseTimer=setTimeout(()=>peek(false),950)}
  });
  document.addEventListener('keydown',e=>{
    if(tray.open||locked||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.matches('select'))return;
    if(e.code==='KeyC'||(e.target===compare&&['Space','Enter'].includes(e.code))){
      e.preventDefault();if(!e.repeat)peek(true);
    }
  });
  document.addEventListener('keyup',e=>{if(['KeyC','Space','Enter'].includes(e.code))peek(false)});
  window.addEventListener('blur',()=>peek(false));
  document.addEventListener('visibilitychange',()=>{peek(false);if(!document.hidden)queue(true)});
  const ringButtons=all('button',ring);
  return {
    queue,selectPreset,peek,
    invalidate(){key='';queue(true)},
    get comparing(){return holding},
    indexAt:slot=>groups[group].ids[slot],
    reset(){for(let i=1;i<saved.length;i++)saved[i]=100;key='';peek(false)}
  };
}
