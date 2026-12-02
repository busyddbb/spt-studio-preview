(() => {
  const clock=document.querySelector('time');
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit'});
  function updateClock(){const now=new Date();clock.dateTime=now.toISOString();clock.textContent=formatter.format(now)}
  if(clock){updateClock();setInterval(updateClock,30000)}
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const prints=[...document.querySelectorAll('.sticky-print img')];
  const steps=[...document.querySelectorAll('.step')];
  const panoramas = document.querySelectorAll('.lead > div, .panorama');
  let smooth, animation;
  function updateScrollMode() {
    cancelAnimationFrame(animation);
    smooth?.destroy();
    smooth = null;
    if (motion.matches || !window.Lenis) return;
    smooth = new window.Lenis({ duration: 1.5, syncTouch: false });
    function tick(time) {
      smooth.raf(time);
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }
  updateScrollMode();
  motion.addEventListener('change', updateScrollMode);
  let frame=0;
  function render(){
    frame=0;
    const h=innerHeight;
    if(steps.length){
      let active=0;
      steps.forEach((step,i)=>{if(step.getBoundingClientRect().top<h*.56)active=i});
      prints.forEach((image,i)=>image.classList.toggle('show',i===active));
    }
    if(!motion.matches) for(const panel of panoramas){
      const r=panel.getBoundingClientRect();
      const remaining = Math.max(0, Math.min(1, 1 - (h - r.top) / r.height));
      panel.style.setProperty('--frame-scale', (1 + remaining * .25).toFixed(4));
    }
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(render)};
  if(steps.length || panoramas.length){render();addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);motion.addEventListener('change',schedule)}
  if('IntersectionObserver' in window){
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) entry.target.classList.add('enter');
        else if (entry.boundingClientRect.top >= innerHeight) entry.target.classList.remove('enter');
      }
    }, {threshold: .08});
    document.querySelectorAll('[data-rise]').forEach(el=>observer.observe(el));
  }
  for(const el of document.querySelectorAll('details[name]'))el.addEventListener('toggle',()=>{
    if(!el.open)return;for(const other of document.querySelectorAll('details[name="'+el.name+'"]'))if(el!==other)other.open=false;
  });
  const dialog=document.querySelector('dialog');
  if(!dialog)return;
  dialog.setAttribute('data-lenis-prevent', '');
  const form=dialog.querySelector('form'),status=form.querySelector('[role=status]');
  document.querySelector('#brief-open').onclick=()=>{status.textContent='';dialog.showModal()};
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  form.addEventListener('submit',event=>{
    event.preventDefault();const info=new FormData(form);
    const text='SPT Studio 项目简报\n\n'+info.get('project')+'\n\n'+info.get('idea')+'\n';
    const file=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=file;link.download='SPT-Studio-项目简报.txt';link.click();setTimeout(()=>URL.revokeObjectURL(file),10000);status.textContent='简报已生成，可在本机下载记录中查看。';
  });
})();