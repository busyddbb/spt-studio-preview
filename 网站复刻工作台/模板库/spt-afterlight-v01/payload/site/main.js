const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const hero=document.querySelector('.hero');
let pending=0;
function scrollFrame(){
  pending=0;
  const {top,height}=hero.getBoundingClientRect();
  if(top+height>=0)hero.style.setProperty('--shift',Math.min(-Math.min(top,0)*.07,height*.035)+'px');
}
function scroll(){if(!pending)pending=requestAnimationFrame(scrollFrame);}
function motion(){
  window.removeEventListener('scroll',scroll);
  cancelAnimationFrame(pending);pending=0;
  if(reduced.matches){hero.style.removeProperty('--shift');return;}
  window.addEventListener('scroll',scroll,{passive:true});scroll();
}
motion();reduced.addEventListener('change',motion);
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      if(!reduced.matches)entry.target.classList.add('arrive');
      observer.unobserve(entry.target);
    }
  },{threshold:.15});
  document.querySelectorAll('figure,.production h2,.brief h2').forEach(el=>observer.observe(el));
}