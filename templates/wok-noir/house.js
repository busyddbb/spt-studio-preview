(() => {
  const hero = document.querySelector('.hero-scroll');
  const studio = hero.querySelector('.studio');
  const heroBody = hero.querySelector('.hero-body');
  const canvas = hero.querySelector('.noodle-gl');
  const stage = hero.querySelector('.model-stage');
  const controls = hero.querySelector('.model-controls');
  const liftButton = hero.querySelector('.lift');
  const film = hero.querySelector('video');
  const filmCopy = hero.querySelector('.wok-copy');
  const filmButton = hero.querySelector('.wok-play');
  const table = document.querySelector('.table');
  const tablePin = table.querySelector('.table-pin');
  const photo = table.querySelector('.photo-stage');
  const choices = table.querySelector('.dish-choices');
  const counter = table.querySelector('.counter');
  
  const dialog = document.querySelector('.photo-dialog');
  const api = window.NoodleStudio;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const picks = ['054','007','033','078'].map(id => window.menuItems.find(item => item.id === id));
  const clamp = (value, min=0, max=1) => Math.min(max,Math.max(min,value));
  const smooth = t => t*t*(3-2*t);
  const range = (value,start,end) => smooth(clamp((value-start)/(end-start)));
  const rad = Math.PI/180;
  const images = [];
  let selected = -1, platePosition = -1, dishFrame = 0;
  let heroPosition = -1, intro = 1, baseAngle = 0, baseLift = 0, angleOffset = 0, liftOverride = null;
  let pointer = null, liftFrame = 0, turnFrame = 0, introFrame = 0, scrollFrame = 0;
  let mounted = false, inView = true, filmRequested = false, pausedByUser = false, lastPlay = null;
  let lastDrawAngle = null, lastDrawLift = null, pastHero = false, lastMotion = null;
  const screenReaderValue = n => Math.round(Math.atan2(Math.sin(n),Math.cos(n))/rad);

  for(const [index,dish] of picks.entries()){
    const image = index ? new Image() : photo.querySelector('img');
    if(index){
      image.src = dish.photo;image.alt = '';image.decoding='async';image.loading='lazy';
      photo.insertBefore(image,photo.querySelector('.expand'));
    }
    image.style.zIndex = String(index);
    images.push(image);
    const button = document.createElement('button');
    button.className='dish-choice';button.type='button';
    const name=document.createElement('span'),price=document.createElement('span');
    name.className='dish-text';name.textContent=dish.name;price.className='dish-detail';price.textContent=dish.price;
    button.append(name,price);choices.append(button);
    button.addEventListener('click',()=>chooseDish(index));
  }
  function drawDishes(position){
    position=clamp(position,0,picks.length-1);
    if(Math.abs(position-platePosition)<.0001)return;
    platePosition=position;
    table.style.setProperty('--journey',String((position+1)/picks.length));
    const target=Math.round(position);
    if(selected!==target){
      selected=target;
      choices.querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',i===selected));
      counter.textContent=String(target+1).padStart(2,'0')+' / 04';
      photo.setAttribute('aria-label','Enlarge '+picks[target].name);
    }
    for(const [i,img] of images.entries()){
      const distance=i-position, absolute=Math.abs(distance);
      img.style.visibility=absolute<1?'visible':'hidden';
      if(absolute>=1)continue;
      // Each dish travels on its own plane, with a visible gutter between photographs.
      const bend=reduce.matches?0:-distance*15;
      img.style.transform='perspective(1100px) translateX('+(distance*108).toFixed(2)+'%) rotateY('+bend.toFixed(2)+'deg) scale('+(1-.075*absolute).toFixed(4)+')';
    }
    table.dataset.dish=String(target);
  }
  function travel(track,pin){return Math.max(1,track.offsetHeight-pin.offsetHeight);}
  function fraction(track,pin){return clamp(-track.getBoundingClientRect().top/travel(track,pin));}
  function chooseDish(index){
    if(table.classList.contains('scrub')){
      const start=window.scrollY+table.getBoundingClientRect().top;
      // The photo stays composed while the page advances to its next exposure.
      window.scrollTo({top:start+travel(table,tablePin)*(.09+index*.82/(picks.length-1)),behavior:reduce.matches?'auto':'smooth'});
      return;
    }
    cancelAnimationFrame(dishFrame);
    if(reduce.matches){drawDishes(index);return;}
    const start=performance.now(),from=platePosition;
    function animate(now){
      const t=clamp((now-start)/360);
      drawDishes(from+(index-from)*smooth(t));
      if(t<1)dishFrame=requestAnimationFrame(animate);
    }
    dishFrame=requestAnimationFrame(animate);
  }
  drawDishes(0);
  photo.addEventListener('click',()=>{
    const dish=picks[selected],img=dialog.querySelector('img');img.src=dish.photo;img.alt=dish.name;
    dialog.querySelector('h2').textContent=dish.name;dialog.querySelector('.photo-price').textContent=dish.price;
    dialog.showModal();dialog.querySelector('button').focus({preventScroll:true});
  });
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>photo.focus({preventScroll:true}));
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
  });

  function paintPose(){
    if(!mounted)return;
    const angle=baseAngle+angleOffset, lift=liftOverride??baseLift;
    if(Math.abs(angle-lastDrawAngle)<.0001&&Math.abs(lift-lastDrawLift)<.0001&&lastDrawAngle!==null)return;
    lastDrawAngle=angle;lastDrawLift=lift;
    api.setPose(angle,lift);
    canvas.setAttribute('aria-valuenow',String(screenReaderValue(angle)));
  }
  function compose(){
    const p=Math.max(0,heroPosition);
    baseAngle=reduce.matches?0:(-34*(range(intro,0,.39)-range(intro,.39,1))+63*range(p,0,.65))*rad;
    const raised=range(intro,.08,.57),settle=range(intro,.68,1);
    baseLift=reduce.matches?0:clamp(.20+.73*raised-.73*settle+.73*range(p,0,.34)-.52*range(p,.41,.75));
    paintPose();
  }
  function updateFilm(){
    const shouldPlay=filmRequested && !pausedByUser && !document.hidden;
    if(shouldPlay===lastPlay)return;
    lastPlay=shouldPlay;
    if(shouldPlay){
      if(!film.getAttribute('src'))film.src=film.dataset.src;
      film.play().catch(()=>{lastPlay=null;filmButton.textContent='Play film';});
    }else if(!film.paused)film.pause();
  }
  film.addEventListener('play',()=>filmButton.textContent='Pause film');
  film.addEventListener('pause',()=>filmButton.textContent='Play film');
  filmButton.addEventListener('click',()=>{
    pausedByUser=!film.paused;
    if(!pausedByUser){filmRequested=true;lastPlay=null;}
    updateFilm();
  });
  function setHero(p,scrub){
    heroPosition=p;
    const clear=range(p,.31,.71), reveal=range(p,.32,.90);
    const css=(key,value)=>studio.style.setProperty(key,value);
    css('--edge-a',(114-114*reveal).toFixed(2)+'%');css('--edge-b',(100-115*reveal).toFixed(2)+'%');
    css('--rise',(-25*range(p,.1,.68)).toFixed(1)+'px');css('--type-x',(-47*clear).toFixed(1)+'px');
    css('--model-x',(35*clear).toFixed(1)+'px');css('--model-y',(-18*clear).toFixed(1)+'px');css('--model-scale',(1+.14*clear).toFixed(3));
    css('--wok-scale',(1.14-.14*reveal).toFixed(3));css('--wok-text',range(p,.68,.91).toFixed(3));css('--wok-y',((1-range(p,.65,.90))*35).toFixed(1)+'px');
    const underFilm=scrub&&p>.73;
    if(underFilm&&!heroBody.inert&&heroBody.contains(document.activeElement))hero.querySelector('.house-nav a[href="#menu"]').focus({preventScroll:true});
    heroBody.inert=underFilm;filmCopy.inert=scrub&&p<.69;filmButton.hidden=scrub&&p<.7;
    const heroRect=hero.getBoundingClientRect();
    pastHero=heroRect.bottom<0;
    filmRequested=(!reduce.matches||!pausedByUser) && heroRect.bottom>0 && (scrub?p>.27&&inView:film.getBoundingClientRect().top<innerHeight&&film.getBoundingClientRect().bottom>0);
    updateFilm();compose();motion();
    studio.dataset.progress=p.toFixed(3);
  }
  function updateScroll(){
    scrollFrame=0;
    const scrub=hero.classList.contains('scrub');
    setHero(scrub?fraction(hero,studio):0,scrub);
    if(table.classList.contains('scrub'))drawDishes(clamp((fraction(table,tablePin)-.09)/.82)*(picks.length-1));
  }
  function queueScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll);}
  function setLayout(){
    const compact=innerHeight < (innerWidth<=700?635:565);
    const animate=!compact&&!reduce.matches;
    hero.classList.toggle('scrub',animate);table.classList.toggle('scrub',animate);
    if(reduce.matches){intro=1;cancelAnimationFrame(introFrame);studio.classList.remove('enter');}
    lastPlay=null;
    updateScroll();motion();
  }
  window.addEventListener('scroll',queueScroll,{passive:true});
  let previousSize='';
  window.addEventListener('resize',()=>{
    const key=innerWidth+'x'+innerHeight;
    if(key!==previousSize){previousSize=key;setLayout();}
  });
  reduce.addEventListener('change',()=>{
    cancelAnimationFrame(turnFrame);cancelAnimationFrame(liftFrame);liftOverride=null;angleOffset=0;liftButton.dataset.raised='false';liftButton.lastChild.textContent=' Lift noodles';liftButton.removeAttribute('aria-busy');pausedByUser=reduce.matches;setLayout();
  });
  function motion(){
    const active=inView&&!pastHero&&!document.hidden&&!reduce.matches&&(!hero.classList.contains('scrub')||heroPosition<.74);
    if(mounted&&active!==lastMotion){api.setMotion(active);lastMotion=active;}
  }
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;queueScroll();motion();}).observe(studio);
  document.addEventListener('visibilitychange',()=>{queueScroll();motion();});

  function stopIntro(){cancelAnimationFrame(introFrame);intro=1;compose();}
  function turn(delta){
    stopIntro();cancelAnimationFrame(turnFrame);
    const start=performance.now(),from=angleOffset;
    function frame(now){
      const t=reduce.matches?1:clamp((now-start)/260);angleOffset=from+delta*(1-(1-t)**3);paintPose();
      if(t<1)turnFrame=requestAnimationFrame(frame);
    }
    turnFrame=requestAnimationFrame(frame);
  }
  controls.querySelectorAll('[data-turn]').forEach(b=>b.addEventListener('click',()=>turn(Number(b.dataset.turn)*Math.PI/6)));
  canvas.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='Home'||event.key==='End'){stopIntro();cancelAnimationFrame(turnFrame);angleOffset=(event.key==='Home'?-Math.PI:Math.PI-.00001)-baseAngle;paintPose();}
    else turn((event.key==='ArrowLeft'?-1:1)*Math.PI/12);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    cancelAnimationFrame(turnFrame);pointer={id:e.pointerId,x:e.clientX,y:e.clientY,angle:angleOffset,locked:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!pointer.locked){
      if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx)+5){pointer=null;return;}
      if(Math.abs(dx)<3)return;
      stopIntro();pointer.locked=true;canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');
    }
    angleOffset=pointer.angle+dx*3.8/canvas.clientWidth;paintPose();
  });
  function end(){pointer=null;canvas.classList.remove('dragging');}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
  canvas.addEventListener('pointerleave',()=>{if(pointer&&!pointer.locked)end();});
  liftButton.addEventListener('click',()=>{
    stopIntro();cancelAnimationFrame(liftFrame);
    if(reduce.matches){
      const raised=liftButton.dataset.raised!=='true';liftOverride=raised?1:0;liftButton.dataset.raised=String(raised);
      liftButton.lastChild.textContent=raised?' Lower noodles':' Lift noodles';paintPose();return;
    }
    const start=performance.now(),from=baseLift;liftButton.setAttribute('aria-busy','true');
    function frame(now){
      const t=clamp((now-start)/1700);
      liftOverride=from+(1-from)*(range(t,0,.44)-range(t,.61,1));
      if(t<1)liftFrame=requestAnimationFrame(frame);
      else{liftOverride=null;liftButton.removeAttribute('aria-busy');}
      paintPose();
    }
    liftFrame=requestAnimationFrame(frame);
  });
  function enableCanvas(active){
    mounted=active;stage.classList.toggle('live',active);canvas.tabIndex=active?0:-1;
    controls.hidden=!active;canvas.style.visibility=active?'visible':'hidden';lastDrawAngle=null;lastMotion=null;
    if(active){compose();motion();}
  }
  pausedByUser=reduce.matches;
  hero.querySelector('.menu-cta').addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(location.hash!=='#wok')history.pushState(null,'','#wok');
    const marker=document.getElementById('wok');
    scrollTo({top:scrollY+marker.getBoundingClientRect().top,behavior:reduce.matches?'auto':'smooth'});
  });
  const enterHere=!location.hash || location.hash==='#top';
  if(!reduce.matches&&enterHere)studio.classList.add('enter');
  setLayout();
  if(!api)return;
  canvas.hidden=false;canvas.style.visibility='hidden';
  canvas.addEventListener('webglcontextlost',()=>enableCanvas(false));
  canvas.addEventListener('webglcontextrestored',()=>enableCanvas(true));
  Promise.resolve().then(()=>api.mount(canvas,{motion:!reduce.matches})).then(ok=>{
    if(ok===false)return;
    if(!reduce.matches&&enterHere&&scrollY<12){
      intro=0;const start=performance.now();
      function frame(now){intro=clamp((now-start)/2350);compose();if(intro<1)introFrame=requestAnimationFrame(frame);}
      introFrame=requestAnimationFrame(frame);
    }
    enableCanvas(true);
  }).catch(()=>enableCanvas(false));
})();
