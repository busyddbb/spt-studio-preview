const hero=document.querySelector('.hero');
if(hero){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0;
  const draw=()=>{frame=0;hero.style.setProperty('--progress',Math.min(1,Math.max(0,scrollY/hero.offsetHeight)));};
  const scroll=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  function setup(){removeEventListener('scroll',scroll);cancelAnimationFrame(frame);frame=0;if(motion.matches){hero.style.removeProperty('--progress');return;}addEventListener('scroll',scroll,{passive:true});draw();}
  setup();motion.addEventListener('change',setup);
  const dialog=document.querySelector('dialog'),video=dialog.querySelector('video');
  for(const a of document.querySelectorAll('[data-film]'))a.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();dialog.querySelector('b').textContent=a.querySelector('h3').textContent;dialog.querySelector('.original').href='https://square.aigcsdm.com/works/'+a.dataset.film;
    video.poster=a.querySelector('img').src;video.src=a.href;dialog.showModal();video.play().catch(()=>{});
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{if(!dialog.open){video.pause();video.removeAttribute('src');video.load();}};
  document.querySelector('form').onsubmit=e=>{
    e.preventDefault();const f=new FormData(e.currentTarget),a=document.createElement('a');
    const url=URL.createObjectURL(new Blob(['\ufeffSPT Studio 项目简报\n\n制作方向　',f.get('direction'),'\n\n',f.get('needs')],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='SPT-项目简报.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
}
