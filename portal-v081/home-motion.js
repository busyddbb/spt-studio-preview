(() => {
 'use strict';
 const hero=document.querySelector('.hero-visual'),canvas=document.querySelector('#hero-motion'),about=document.querySelector('#about-dots'),inkCanvas=document.querySelector('#ambient-ink'),workflow=document.querySelector('.workflow-window'),panel=document.querySelector('#flow-panel'),orbit=document.querySelector('#contact-orbit-text');
 if(!hero||!canvas||!about||!workflow||!orbit)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>v*v*(3-2*v),ease=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
 const ctx=canvas.getContext('2d'),aboutCtx=about.getContext('2d'),inkCtx=inkCanvas.getContext('2d');if(!ctx||!aboutCtx||!inkCtx)return;
 let model=null,progress=0,start=performance.now()+300,last=0,frameId=0,lastDraw=0,visible=true,paused=false,manualUntil=0,autoClick=false,wave=null,phase=0,resizeTimer=0,dotMask=null,dotKey='',dotLast=-1;
 const pointers={x:-9999,y:-9999},particles=[],tabs=[...document.querySelectorAll('[data-step]')];
 const visibleIn=el=>{const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight};
 const staticMode=()=>reduced.matches||document.body.classList.contains('motion-paused');
 function fit(cv){const r=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}return {w:r.width,h:r.height,dpr};}
 function sampleWords(w,h,step){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';let size=Math.min(w*.22,h*.25);g.font=`800 ${size}px Arial`;size*=Math.min(1,w*.9/g.measureText('STUDIO').width);g.font=`800 ${size}px Arial`;g.fillText('SPT',w/2,h*.37);g.fillText('STUDIO',w/2,h*.57);const data=g.getImageData(0,0,w,h).data,S=[];for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step){if(data[((y|0)*w+(x|0))*4+3]>100)S.push([x,y])}return S;}
 async function build(){
  const image=new Image();image.src='./img/hero-c.webp';await image.decode();const {w:ww,h:hh}=fit(canvas),w=Math.round(ww),h=Math.round(hh);if(w<1||h<1)return;
  const stage=document.createElement('canvas');stage.width=w;stage.height=h;const g=stage.getContext('2d',{willReadFrequently:true}),s=Math.min(w*.97/image.width,h*.94/image.height),iw=image.width*s,ih=image.height*s;
  g.drawImage(image,(w-iw)/2,h-ih-15,iw,ih);const pixels=g.getImageData(0,0,w,h),data=pixels.data;
  // Clear only dark backing connected to the outside, retaining dark facial/hair detail.
  const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
  const add=n=>{if(seen[n])return;const o=n*4;if(data[o+3]===0||Math.max(data[o],data[o+1],data[o+2])<18){seen[n]=1;queue[tail++]=n;}};
  for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
  while(head<tail){const n=queue[head++],x=n%w,y=(n/w)|0;data[n*4+3]=0;if(x>0)add(n-1);if(x<w-1)add(n+1);if(y>0)add(n-w);if(y<h-1)add(n+w)}g.putImageData(pixels,0,0);
  const step=w<450?7:6,T=[];for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step){const o=((y|0)*w+(x|0))*4;if(data[o+3]>90)T.push({x,y,r:data[o],g:data[o+1],b:data[o+2]})}
  const S=sampleWords(w,h,step);if(!S.length||!T.length)return;
  T.sort((a,b)=>a.x-b.x||a.y-b.y);S.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cap=w<450?1300:2600,stride=Math.max(1,Math.ceil(T.length/cap)),points=[];
  for(let i=0;i<T.length;i+=stride){const t=T[i],sp=S[Math.floor(i/T.length*S.length)],seed=(Math.sin(i*18.91)*4321)%1;points.push({sx:sp[0],sy:sp[1],...t,seed:Math.abs(seed),spin:seed,phase:i*.41,color:`rgb(${t.r},${t.g},${t.b})`})}
  model={w,h,cutout:stage,points,dot:step*.82};hero.classList.add('motion-ready');hero.dataset.motionReady='true';if(staticMode()){progress=1;drawHero(performance.now())}else{progress=0;start=performance.now()+300;wake();}
 }
 function drawHero(now){if(!model)return;const {w,h,points,dot,cutout}=model,{dpr}=fit(canvas);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  if(progress>=1){ctx.drawImage(cutout,0,0);hero.dataset.morphProgress='1.000';return;}
  const mix=smooth(clamp((progress-.76)/.24));ctx.globalAlpha=1-mix;
  for(const p of points){const e=ease(clamp(progress*1.45-p.seed*.45)),dx=p.x-p.sx,dy=p.y-p.sy,sw=Math.sin(e*Math.PI);let x=p.sx+dx*e-dy*sw*.3*p.spin+Math.sin(p.phase+e*9)*sw*5,y=p.sy+dy*e+dx*sw*.3*p.spin+Math.cos(p.phase+e*7)*sw*5;
   if(e<.05)y+=Math.sin(now*.002-p.sx*.018)*1.1;
   ctx.fillStyle=progress<.08?'#55554f':p.color;ctx.fillRect(x-dot/2,y-dot/2,dot,dot);
  }ctx.globalAlpha=mix;ctx.drawImage(cutout,0,0);ctx.globalAlpha=1;hero.dataset.morphProgress=progress.toFixed(3);
 }
 function drawDots(force=false){if(!visibleIn(about))return;const {w:rw,h:rh,dpr}=fit(about),w=Math.round(rw),h=Math.round(rh),key=w+'x'+h;if(key!==dotKey){dotKey=key;dotMask=sampleWords(w,h,8);dotLast=-1;}const r=about.getBoundingClientRect(),p=staticMode()?1:clamp((innerHeight*.9-r.top)/(r.height+innerHeight*.15)),q=Math.round(p*60)/60;if(q===dotLast&&!force)return;dotLast=q;aboutCtx.setTransform(dpr,0,0,dpr,0,0);aboutCtx.clearRect(0,0,w,h);aboutCtx.fillStyle='#77776e';for(const [x,y]of dotMask){const k=smooth(clamp((q*1.6-x/w)*3));if(k>0)aboutCtx.fillRect(x-2.4*k,y-2.4*k,4.8*k,4.8*k);}}
 function mountWave(){wave=null;const track=panel.querySelector('.flow-timeline');if(!track)return;wave=document.createElement('canvas');wave.className='motion-wave';wave.setAttribute('aria-hidden','true');track.prepend(wave);drawWave(phase);wake();}
 function drawWave(time){if(!wave)return;const g=wave.getContext('2d'),{w,h,dpr}=fit(wave);g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);const head=w*((time*.12)%1);for(let x=0,i=0;x<w;x+=6,i++){const u=i*.15,a=Math.abs(Math.sin(u)*.5+Math.sin(u*2.3+1.7)*.3+Math.sin(u*5.1)*.2)*.9+.06;g.fillStyle=x<head?'#252525':'#c9c9c1';for(let k=0;k<Math.max(1,Math.floor(a*h*.43/5));k++){g.fillRect(x,h/2-(k+1)*5,3,3);g.fillRect(x,h/2+k*5+2,3,3)}}g.fillStyle='#222';g.fillRect(head,0,1.5,h);}
 function flow(){if(!visibleIn(workflow)||staticMode())return;const r=workflow.getBoundingClientRect(),p=clamp((innerHeight*.6-r.top)/(r.height*.9+innerHeight*.25)),i=Math.min(4,Math.floor(p*5));workflow.style.setProperty('--step-fill',((p*5)%1*100).toFixed(1)+'%');if(performance.now()>manualUntil&&tabs[i].getAttribute('aria-selected')!=='true'){autoClick=true;tabs[i].click();autoClick=false;}}
 tabs.forEach(t=>t.addEventListener('click',()=>{if(!autoClick)manualUntil=performance.now()+8000;}));
 new MutationObserver(()=>{if(panel.querySelector('.flow-timeline')&&!panel.querySelector('.motion-wave'))mountWave();else if(!panel.querySelector('.flow-timeline'))wave=null;}).observe(panel,{childList:true,subtree:true});
 function drawInk(dt){const {w,h,dpr}=fit(inkCanvas);inkCtx.setTransform(dpr,0,0,dpr,0,0);inkCtx.clearRect(0,0,w,h);for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;inkCtx.globalAlpha=p.life*.3;inkCtx.fillStyle=p.color;inkCtx.beginPath();inkCtx.arc(p.x,p.y,p.radius,0,Math.PI*2);inkCtx.fill();}inkCtx.globalAlpha=1;}
 let lastPointer=0;addEventListener('pointermove',e=>{pointers.x=e.clientX;pointers.y=e.clientY;if(staticMode()||innerWidth<760||document.body.classList.contains('modal-open')||e.pointerType==='touch'||performance.now()-lastPointer<45)return;lastPointer=performance.now();if(particles.length<40){particles.push({x:e.clientX,y:e.clientY,radius:.8+Math.random()*1.7,vx:(Math.random()-.5)*18,vy:10+Math.random()*20,life:.7,color:'#444'});wake();}},{passive:true});
 function tick(now){frameId=0;if(paused||!visible)return;const dt=Math.min(.06,(now-(last||now))/1000);last=now;if(now-lastDraw<32){wake();return}lastDraw=now;phase+=dt;
  if(model&&progress<1&&visibleIn(hero)){progress=clamp((now-start)/1900);drawHero(now);}
  flow();drawDots();if(wave&&visibleIn(workflow))drawWave(phase);const contact=document.querySelector('.contact-art');if(visibleIn(contact))orbit.setAttribute('startOffset',(-phase*1.2%50).toFixed(2)+'%');
  if(particles.length)drawInk(dt);if(visibleIn(hero)&&progress<1||visibleIn(workflow)||visibleIn(about)||visibleIn(contact)||particles.length)wake();
 }
 function wake(){if(!frameId&&!paused&&visible)frameId=requestAnimationFrame(tick);}
 function pauseChanged(){const next=staticMode()||document.body.classList.contains('modal-open');if(next!==paused){paused=next;if(paused){cancelAnimationFrame(frameId);frameId=0;inkCtx.clearRect(0,0,inkCanvas.width,inkCanvas.height);particles.length=0;}else{start=performance.now()-progress*1900;last=0;wake();}}if(reduced.matches){progress=1;drawHero(performance.now());drawDots(true);}hero.dataset.motionPaused=String(paused);}
 new MutationObserver(pauseChanged).observe(document.body,{attributes:true,attributeFilter:['class']});reduced.addEventListener('change',pauseChanged);
 document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(!visible){cancelAnimationFrame(frameId);frameId=0;}else{last=0;start=performance.now()-progress*1900;wake();}});
 document.querySelector('#replay-hero').addEventListener('click',()=>{if(staticMode())return;progress=0;start=performance.now();drawHero(start);wake();});
 addEventListener('scroll',wake,{passive:true});addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{dotKey='';build().catch(()=>{});wake();},180)});
 pauseChanged();build().catch(()=>{hero.classList.remove('motion-ready');hero.dataset.motionReady='fallback';});drawDots(true);wake();
})();
