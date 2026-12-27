'use strict';
// One six-stop dial controls four groups. The button in its center opens the
// controls on the live display. Nothing from the display is burnt into photos.
function mountDialControls(){
  const {presets,groups,order}=Looks,bank=one('#rollTabs'),panel=one('#tonePanel');
  const range=one('#strength'),compare=one('#compare'),amount=one('#amount'),name=one('#dialName');
  const triggers=[one('#cycle'),one('#filterText'),one('#effectName')];
  const saved=presets.map((_,id)=>id===0?0:100),last=groups.map(g=>g.ids[0]);
  const rim=all('button',ring);
  let group=-1,holding=false,pressId=null,releaseTimer=0;
  function peek(on){
    clearTimeout(releaseTimer);
    if(holding===on||on&&(!state.mode||locked||tray.open||pocket.active&&!pocket.ready))return;
    holding=on;compare.setAttribute('aria-pressed',String(on));
    one('span',compare).textContent=on?'查看原图':'按住对比';
    name.textContent=on?'原图':presets[state.mode].title;
    clearTimeout(noteTimer);one('#screenMessage').style.opacity='';
    info();repaint();
  }
  function open(value,quiet=false){
    if(value&&(locked||tray.open||pocket.active&&!pocket.ready))return;
    if(!value)peek(false);
    if(value===!panel.hidden)return;
    if(value){
      const target=pocket.active&&!pocket.embedded?one('#viewer'):one('.display');
      target.append(panel);
      updateClean();
      clearTimeout(noteTimer);one('#screenMessage').style.opacity='';
      level();
    }
    panel.hidden=!value;
    document.body.classList.toggle('adjusting',value);
    for(const b of triggers)b.setAttribute('aria-expanded',String(value));
    const btn=one('#cycle');
    btn.innerHTML=ico(value?'check':'filters')+'<span>'+(value?'完成':'滤镜')+'</span>';
    btn.ariaLabel=value?'完成滤镜调节':'调节滤镜分组和强度';
    if(!quiet){foley();tap(btn)}
    if(value){
      animate(one('.tone-top'),[{opacity:.2,transform:'translateY(-60%)'},{opacity:1,transform:'none'}],190);
      animate(one('.tuning'),[{opacity:.2,transform:'translateY(60%)'},{opacity:1,transform:'none'}],190);
    }
  }
  for(const b of triggers)b.onclick=()=>open(panel.hidden);
  one('#toneDone').onclick=()=>open(false);
  for(const [id,dir] of [['#prevLook',-1],['#nextLook',1]]){
    const b=one(id);
    b.onclick=()=>{if(locked)return;rotateBy(dir);tap(b)};
  }
  const tabs=groups.map(({title},i)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=title;b.dataset.group=i;
    b.onclick=()=>{if(!locked&&group!==i)look(last[i])};
    bank.append(b);return b;
  });
  function level(){
    const original=state.mode===0,v=saved[state.mode];state.strength=v;
    range.disabled=compare.disabled=original;
    setLevel(range,v);amount.textContent=v+'%';
    range.setAttribute('aria-valuetext',v+'%');
    name.textContent=holding?'原图':presets[state.mode].title;
    one('#lookCount').textContent=num(order.indexOf(state.mode)+1)+' / '+order.length;
  }
  function selectPreset(id){
    const n=Math.floor(order.indexOf(id)/6),changed=n!==group;
    if(holding)peek(false);
    group=n;last[n]=id;
    if(changed){
      tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
      rim.forEach((button,j)=>{
        const next=groups[n].ids[j],p=presets[next];
        button.dataset.look=next;button.textContent=p.short;
        button.setAttribute('aria-label','切换为'+p.title);
        button.title=p.title;
      });
    }
    rim.forEach((button,j)=>button.setAttribute('aria-pressed',String(groups[n].ids[j]===id)));
    level();
    if(!panel.hidden)animate(name,[{opacity:.25},{opacity:1}],145);
  }
  range.oninput=()=>{
    if(!state.mode||locked)return;
    saved[state.mode]=+range.value;level();info();repaint();
  };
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
      e.preventDefault();if(!e.repeat)peek(true);return;
    }
    if(e.key==='Escape'&&!panel.hidden){e.preventDefault();open(false);return}
    if(e.key.toLowerCase()==='t'){e.preventDefault();if(!e.repeat)open(panel.hidden);return}
    if(!panel.hidden&&!e.target.matches('input')&&!e.target.closest('#rollTabs')){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();rotateBy(e.key==='ArrowLeft'?-1:1);
      }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault();
        if(!range.disabled){range.value=limit(+range.value+(e.key==='ArrowUp'?5:-5),0,100);range.oninput()}
      }
    }
  });
  document.addEventListener('keyup',e=>{if(['KeyC','Space','Enter'].includes(e.code))peek(false)});
  window.addEventListener('blur',()=>peek(false));
  document.addEventListener('visibilitychange',()=>peek(false));
  function stroke(origin,dx,dy){
    if(!origin.axis){
      if(Math.max(Math.abs(dx),Math.abs(dy))<.035)return;
      origin.axis=Math.abs(dx)>Math.abs(dy)?'turn':'level';
      origin.amount=state.strength;origin.steps=0;
    }
    if(origin.axis==='turn'){
      const step=Math.round(-dx/.21);
      if(step!==origin.steps){rotateBy(step-origin.steps);origin.steps=step}
    }else if(!range.disabled){
      range.value=limit(Math.round(origin.amount-dy*155),0,100);
      range.oninput();
    }
  }
  return {
    selectPreset,peek,open,stroke,close(){open(false,true)},
    get comparing(){return holding},get visible(){return !panel.hidden},
    indexAt:slot=>groups[group].ids[slot],
    reset(){for(let i=1;i<saved.length;i++)saved[i]=100;peek(false)}
  };
}
