const $=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const head=$('.head'),menu=$('.hamb'),motion=$('.toggle'),system=matchMedia('(prefers-reduced-motion: reduce)');
function remembered(){try{return localStorage.getItem('spt-v03-motion')}catch{return null}}
function setMotion(value){const on=value?value==='on':!system.matches;document.documentElement.classList.toggle('nomotion',!on);document.documentElement.classList.toggle('explicit-motion',on&&value==='on');motion.setAttribute('aria-pressed',String(on));motion.querySelector('b').textContent=on?'ON':'OFF'}
setMotion(remembered());system.addEventListener('change',()=>setMotion(remembered()));
motion.onclick=()=>{const value=motion.getAttribute('aria-pressed')==='true'?'off':'on';try{localStorage.setItem('spt-v03-motion',value)}catch{}setMotion(value)};
function toggleMenu(open){head.classList.toggle('menuopen',open);menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'×':'☰'}
menu.onclick=()=>toggleMenu(!head.classList.contains('menuopen'));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('menuopen')){toggleMenu(false);menu.focus()}});
const sync=()=>head.classList.toggle('scrolled',scrollY>64);sync();addEventListener('scroll',sync,{passive:true});
const words=all('[data-word]'),dialog=$('dialog');let current=0;
function show(i){current=(i+words.length)%words.length;$('#count').textContent=String(current+1).padStart(2,'0')+' / '+words.length;$('#wordtitle').textContent=words[current].textContent;$('#story').textContent=words[current].dataset.copy;if(!dialog.open)dialog.showModal()}
words.forEach((b,i)=>b.onclick=()=>show(i));all('[data-step]').forEach(b=>b.onclick=()=>show(current+Number(b.dataset.step)));if(dialog){$('[data-close]').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}}
const more=$('[data-more]');if(more){let kind='全部',limit=8;const items=all('.card');function paint(){const matches=items.filter(c=>kind==='全部'||kind===c.dataset.kind);items.forEach(c=>c.hidden=true);matches.slice(0,limit).forEach(c=>c.hidden=false);more.hidden=matches.length<=limit}
all('[data-filter]').forEach(b=>b.onclick=()=>{kind=b.dataset.filter;limit=8;all('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));paint()});more.onclick=()=>{limit+=8;paint()};$('[data-view]').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String($('.cards').classList.toggle('listmode')));paint()}
const form=$('form');if(form){const panel=$('[data-confirm]');form.onsubmit=e=>{e.preventDefault();$('.confirm-data').textContent=Array.from(new FormData(form),([k,v])=>k+'：'+v).join('\n\n');form.hidden=true;panel.hidden=false;$('[data-edit]').focus()};$('[data-edit]').onclick=()=>{form.hidden=false;panel.hidden=true;form.querySelector('input').focus()};$('[data-save]').onclick=()=>{const url=URL.createObjectURL(new Blob([$('.confirm-data').textContent],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='SPT-项目简报.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);$('[role=status]').textContent='简报已生成，可在浏览器下载记录中查看。'}}

const film = $('.film');
if (film) {
  const frames = all('.film-screen img');
  const blades = all('.film-screen .shutter i');
  const controls = $('.film-controls');
  let selected = 0;
  let revision = 0;
  let animations = [];
  const enabled = () => motion.getAttribute('aria-pressed') === 'true' && typeof Element.prototype.animate === 'function';

  function moveBlades(elements, opening, duration, stagger) {
    return elements.map((blade, i) => {
      const outside = 'translateX(' + ((i % 2 ? 1 : -1) * 102) + '%)';
      const poses = opening ? ['translateX(0)', outside] : [outside, 'translateX(0)'];
      return blade.animate(poses.map(transform => ({transform})), {
        duration, delay: i * stagger, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both'
      });
    });
  }
  function resetBlades() {
    animations.forEach(animation => animation.cancel());
    animations = [];
  }
  function display(index) {
    const frame = frames[index];
    frames.forEach(item => { item.hidden = item !== frame });
    $('.film-count strong').textContent = frame.dataset.id;
    $('.film-info h3').textContent = frame.dataset.title;
    $('.film-info p').textContent = frame.dataset.note;
    $('.film-detail').href = frame.dataset.url;
  }
  async function select(offset) {
    const ticket = ++revision;
    selected = (selected + offset + frames.length) % frames.length;
    resetBlades();
    const frame = frames[selected];
    if (!enabled()) { display(selected); return }
    frame.loading = 'eager';
    const ready = frame.decode().catch(() => {});
    animations = moveBlades(blades, false, 300, 30);
    await Promise.allSettled([...animations.map(animation => animation.finished), ready]);
    if (ticket !== revision) return;
    display(selected);
    resetBlades();
    animations = moveBlades(blades, true, 300, 30);
    await Promise.allSettled(animations.map(animation => animation.finished));
    if (ticket === revision) resetBlades();
  }
  const [previous, next] = controls.querySelectorAll('button');
  previous.onclick = () => select(-1);
  next.onclick = () => select(1);
  controls.hidden = false;

  const intro = enabled() ? moveBlades(all('.oval .shutter i'), true, 340, 35) : [];
  intro.forEach(animation => {animation.finished.then(() => animation.cancel(), () => {})});
  new MutationObserver(() => {
    if (enabled()) return;
    revision++;
    resetBlades();
    intro.forEach(animation => animation.cancel());
    display(selected);
  }).observe(motion, {attributes:true, attributeFilter:['aria-pressed']});
}
