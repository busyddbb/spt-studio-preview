(() => {
  const clock=document.querySelector('time');
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'});
  function updateClock(){const now=new Date();clock.dateTime=now.toISOString();clock.textContent=formatter.format(now)}
  if(clock){updateClock();setInterval(updateClock,30000)}
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const prints=[...document.querySelectorAll('.sticky-print img')];
  const steps=[...document.querySelectorAll('.step')];
  const panoramas=[...document.querySelectorAll('[data-parallax]')];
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
      if(r.bottom>0 && r.top<h)panel.style.setProperty('--drift',((h*.5-r.top-r.height*.5)/(h+r.height)*10).toFixed(2)+'%');
    }
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(render)};
  if(steps.length){render();addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);motion.addEventListener('change',schedule)}
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){
      if(!motion.matches)e.target.classList.add('enter');observer.unobserve(e.target);
    }},{threshold:.08});
    document.querySelectorAll('[data-rise]').forEach(el=>observer.observe(el));
  }
  for(const el of document.querySelectorAll('details[name]'))el.addEventListener('toggle',()=>{
    if(!el.open)return;for(const other of document.querySelectorAll('details[name="'+el.name+'"]'))if(el!==other)other.open=false;
  });
  const dialog=document.querySelector('dialog');
  if(!dialog)return;
  const form=dialog.querySelector('form'),status=form.querySelector('[role=status]');
  document.querySelector('#brief-open').onclick=()=>{status.textContent='';dialog.showModal()};
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  form.addEventListener('submit',event=>{
    event.preventDefault();const info=new FormData(form);
    const text='PROJECT BRIEF\n\n'+info.get('project')+'\n\n'+info.get('idea')+'\n';
    const file=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=file;link.download='studio-project-brief.txt';link.click();setTimeout(()=>URL.revokeObjectURL(file),10000);status.textContent='Your brief is ready in your downloads.';
  });
})();