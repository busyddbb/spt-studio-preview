'use strict';
const $ = (q, root=document) => root.querySelector(q);
const $$ = (q, root=document) => [...root.querySelectorAll(q)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const mod = (v,n) => ((v % n) + n) % n;
const pad = n => String(n).padStart(2, '0');
const icon = (name, cls='') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#${name}"/></svg>`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width:720px) and (orientation:portrait)');
const featured = works.filter(w=>!w.film);
const count = featured.length;
const gallery = $('#ribbon'), caption = $('#caption'), overlay = $('#overlay');
const language = $('#language');
let lang = 0, page = '', filter = 0;
try {lang = localStorage.getItem('spt-frame-lang') === 'en' ? 1 : 0;} catch {}
const t = key => dictionary[key][lang];
const say = (cn,en) => lang ? en : cn;
const shot = n => `media/${n}.jpg`;
const imageOf = (w,i=0) => w.film ? `media/${w.still}-${i+1}.webp` : shot(w.photos[i]);
const movie = w => `media/film-${pad(w.film)}.mp4`;
const focus = w => w.focus || '50% 50%';
const linkOf = w => '#work/'+w.id;

function applyLanguage(){
  document.documentElement.lang = lang?'en':'zh-CN';
  $$('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  $$('button',language).forEach((button,i)=>button.setAttribute('aria-pressed',i===lang));
  $('#prev').ariaLabel=t('prev'); $('#next').ariaLabel=t('next');
  $('#navigation').ariaLabel=t('navigation');
  gallery.ariaLabel=t('selected'); gallery.setAttribute('aria-roledescription',say('轮播','Carousel'));
  $('#home').ariaLabel=t('selected');
  frames.forEach((el,i)=>el.ariaLabel=featured[i].title[lang]);
  nameFrame(true);
}

// One continuous surface. Every photograph samples the same two quadratic
// edges in viewport coordinates, including while the strip is between shots.
let pos=0, goal=0, active=-1, raf=0, lastTime=0, metrics, gesture=null, wheelStop=0;
const pointer = $('#pointer');
const frames = featured.map((w,i)=>{
  const el=document.createElement('button');
  el.className='frame';
  el.tabIndex=-1;
  el.dataset.i=i;
  el.type='button';
  el.style.setProperty('--focus',focus(w));
  el.innerHTML=`<img draggable="false" decoding="async" fetchpriority="${Math.min(i,count-i)<3?'high':'low'}" src="${imageOf(w)}" alt="">`;
  el.addEventListener('click',e=>{if(!e.detail && !gesture) selectFrame(i)});
  gallery.append(el);
  return el;
});
function measure(){
  if($('#home').hidden) return;
  // The entrance animation transforms the ribbon while fonts are loading.
  // Measure its stable container so the selected work stays on the centreline.
  const box=$('#home').getBoundingClientRect();
  const W=box.width, H=box.height, V=window.innerHeight;
  const headerEnd=$('.intro').offsetHeight;
  const ctrls=$('.deck-controls'), isPhone=phone.matches;
  const compact=V<=520 && W>V;
  const footerHeight=isPhone ? box.bottom-ctrls.getBoundingClientRect().bottom : 0;
  const room=H-headerEnd-footerHeight;
  const lower=isPhone ? clamp(room*.24,Math.min(108,room*.42),166)
                      : compact ? Math.max(50,room*.23) : clamp(room*.26,98,230);
  ctrls.style.height=lower+'px';
  const heightLimit=room-lower;
  const h=Math.max(94,Math.min(heightLimit*(isPhone?.84:.895),W*(isPhone?1.02:.632)));
  const w=isPhone ? clamp(h*.77,W*.44,W*.785) : clamp(h*.755,W*.198,W*.475);
  const gap=isPhone?12:clamp(W*.012,10,26);
  const sag=isPhone?Math.min(37,h*.09):Math.min(h*.385,W*.102);
  const top=headerEnd+(heightLimit-h)*(isPhone?.63:.88);
  const spare=heightLimit-h;
  $('.intro').style.transform=`translateY(${Math.max(0,spare*(isPhone?.17:.12))}px)`;
  metrics={W,H,w,h,gap,step:w+gap,top,sag};
  draw();
}
function draw(){
  if(!metrics) return;
  const {W,w,h,step,top,sag}=metrics;
  const f=x=>-sag*(x/(W/2))**2;
  for(let i=0;i<count;i++){
    const delta=mod(i-pos+count/2,count)-count/2;
    const x=step*delta, l=x-w/2, r=x+w/2;
    const el=frames[i];
    if(l>W/2+1 || r<-W/2-1){
      if(!el.hidden){el.hidden=true;el.setAttribute('aria-hidden','true')}
      continue;
    }
    const a=f(l), b=f(r), control=2*f(x)-(a+b)/2;
    const min=Math.min(a,b), max=l*r<=0 ? 0 : Math.max(a,b);
    const y1=a-min,y2=b-min,yc=control-min;
    const ch=h+max-min;
    el.hidden=false;
    el.removeAttribute('aria-hidden');
    el.style.width=w+'px';
    el.style.height=ch+'px';
    el.style.transform=`translate3d(${W/2+l}px,${top+min}px,0)`;
    el.style.clipPath=`path("M 0 ${y1} Q ${w/2} ${yc} ${w} ${y2} v ${h} Q ${w/2} ${yc+h} 0 ${y1+h} Z")`;
    el.classList.toggle('is-center',Math.abs(delta)<.5);
  }
  nameFrame();
}
function nameFrame(force=false){
  const n=mod(Math.round(pos),count);
  if(active===n && !force) return;
  active=n;
  const title=featured[n].title[lang];
  caption.ariaLabel=t('open')+' · '+title;
  caption.innerHTML=`<strong>${title}${icon('diagonal')}</strong><small><b>${pad(n+1)}</b><i></i>${count}</small>`;
  if(!force && !reduced.matches) caption.animate([{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'});
}
function tick(now){
  const dt=clamp(now-lastTime,1,50);
  lastTime=now;
  pos+=(goal-pos)*(1-Math.exp(-dt/(gesture?43:110)));
  if(Math.abs(goal-pos)<.001 || reduced.matches) pos=goal;
  draw();
  if(goal===pos){raf=0;syncPointer()}
  else raf=requestAnimationFrame(tick);
}
function moveTo(n){
  goal=n;
  pointer.classList.remove('live');
  if(!raf){lastTime=performance.now();raf=requestAnimationFrame(tick)}
}
function stepBy(n){
  clearTimeout(wheelStop);
  moveTo(Math.round(goal)+n);
}
function centerOn(i,instant=false){
  const dest=pos+mod(i-pos+count/2,count)-count/2;
  if(instant){goal=pos=Math.round(dest);draw()}else moveTo(Math.round(dest));
}
function selectFrame(i){
  if(i===active) openRoute(linkOf(featured[i]));
  else centerOn(i);
}
$('#next').onclick=()=>stepBy(1);
$('#prev').onclick=()=>stepBy(-1);
caption.onclick=()=>selectFrame(active);
let mouse, pendingClick=null;
function syncPointer(){
  const enabled=mouse && !gesture && !raf && page==='home' && !overlay.open && document.elementFromPoint(mouse.x,mouse.y)?.closest('.is-center');
  pointer.classList.toggle('live',!!enabled);
}
gallery.addEventListener('pointerdown',e=>{
  pendingClick=null;
  if(e.button!==0||!e.isPrimary||gesture) return;
  const item=e.target.closest('.frame');
  if(!item)return;
  clearTimeout(wheelStop);
  gallery.setPointerCapture(e.pointerId);
  gesture={id:e.pointerId,start:e.clientX,y:e.clientY,index:+item.dataset.i,x:e.clientX,v:0,when:e.timeStamp,base:pos,moved:false};
  goal=pos;
  pointer.classList.remove('live');
});
gallery.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){
    mouse={x:e.clientX,y:e.clientY};
    pointer.style.transform=`translate3d(${mouse.x}px,${mouse.y}px,0)`;
    syncPointer();
  }
  const g=gesture;
  if(!g||g.id!==e.pointerId)return;
  const diff=e.clientX-g.start;
  if(!g.moved && Math.abs(diff)<5)return;
  g.moved=true;
  gallery.classList.add('dragging');
  const dt=e.timeStamp-g.when;
  if(dt>0)g.v=g.v*.55+.45*(e.clientX-g.x)/Math.max(6,dt);
  g.x=e.clientX;g.when=e.timeStamp;
  moveTo(g.base-diff/metrics.step);
});
gallery.addEventListener('pointerleave',()=>{mouse=null;syncPointer()});
function finishDrag(e){
  const g=gesture;
  if(!g||g.id!==e.pointerId)return;
  gesture=null;
  gallery.classList.remove('dragging');
  if(e.type!=='pointerup'){moveTo(Math.round(goal));return}
  if(!g.moved && Math.abs(g.y-e.clientY)<10){
    moveTo(Math.round(pos));
    pendingClick=g.index;
    return;
  }
  const velocity=e.timeStamp-g.when>100?0:clamp(-g.v*150/metrics.step,-1.55,1.55);
  const distance=goal-g.base;
  let dest=Math.round(goal+velocity);
  if(Math.abs(distance)>.16 && Math.round(g.base)===dest)dest+=Math.sign(distance);
  moveTo(dest);
}
['pointerup','pointercancel','lostpointercapture'].forEach(type=>gallery.addEventListener(type,finishDrag));
// Wait for the browser's click before showing the viewer. Opening it during
// pointerup would let the same tap trigger the newly displayed zoom action.
gallery.addEventListener('click',e=>{
  const i=pendingClick;
  pendingClick=null;
  if(e.detail && i!==null)selectFrame(i);
});
$('#home').addEventListener('wheel',e=>{
  if(overlay.open||gesture||e.ctrlKey)return;
  e.preventDefault();
  const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  if(e.deltaMode || (e.deltaX===0 && Math.abs(delta)>=80 && Number.isInteger(delta))){
    stepBy(Math.sign(delta));return;
  }
  moveTo(goal+delta/Math.max(245,metrics.step*1.3));
  clearTimeout(wheelStop);
  wheelStop=setTimeout(()=>moveTo(Math.round(goal)),125);
},{passive:false});
window.addEventListener('resize',measure);
document.fonts.ready.then(measure);

// Index and studio
const email='624392027@qq.com';
const sun=()=>'<svg class="spark" aria-hidden="true"><use href="#sun"/></svg>';
const foot = () => `<footer class="page-foot"><span>© 2026 SPT Studio</span>
  <a href="#contact">${t('contact')} ${icon('diagonal')}</a>
  <button type="button" class="to-top">${t('top')} ${icon('arrow','up')}</button></footer>`;
const inFilter = () => works.filter(w=>!filter || w.type===filter);
function workCards(){
  const grid=$('#cards');
  grid.innerHTML=inFilter().map((w,i)=>`
    <a class="work-tile ${w.film?'film-tile':''}" href="${linkOf(w)}" style="--delay:${Math.min(7,i)*32}ms">
      <div class="still">
        <img loading="${i<8?'eager':'lazy'}" alt="" src="${imageOf(w)}" style="object-position:${focus(w)}">
        ${w.film?`<video muted preload="none" playsinline loop data-src="${movie(w)}"></video><i class="tile-play">${icon('play')}</i>`:''}
        <span class="tile-open">${icon('diagonal')}</span>
      </div>
      <div class="tile-meta"><strong>${w.title[lang]}</strong><small>${sections[w.type][lang]}</small></div>
    </a>`).join('');
  $$('.film-tile',grid).forEach(link=>{
    const film=$('video',link);
    link.onpointerenter=e=>{
      if(e.pointerType!=='mouse'||reduced.matches)return;
      if(!film.src) film.src=film.dataset.src;
      film.play().then(()=>film.classList.add('playing')).catch(()=>{});
    };
    link.onpointerleave=()=>{film.pause();film.classList.remove('playing')};
  });
}
function indexPage(){
  const wrap=$('#index');
  wrap.innerHTML=`<div class="index-head">
    <h2>${t('index')}<sup>(${works.length})</sup></h2>
    <div class="filters" role="group" aria-label="${t('filter')}">
      ${sections.map((label,i)=>`<button type="button" aria-pressed="${i===filter}" data-filter="${i}">${label[lang]}</button>`).join('')}
    </div>
    </div><div id="cards"></div>${foot()}`;
  $$('.filters button').forEach(button=>{
    button.onclick=()=>{
      if(filter===+button.dataset.filter)return;
      filter=+button.dataset.filter;
      $$('.filters button').forEach(btn=>btn.setAttribute('aria-pressed',btn===button));
      workCards();
    };
  });
  workCards();
}
const crew=[4,7,6,21,8,17];
const services=[
  [['商业影像','Commercial production'],['从创意分镜、现场拍摄到后期合成，制作品牌广告、时尚影像、产品摄影和 AI 短剧。','We storyboard, shoot and finish brand campaigns, fashion films, product photography and AI shorts.']],
  [['电商视觉','E-commerce imagery'],['为同一款产品设计主图、细节图与使用场景，让店铺、详情页和社交媒体沿用同一套视觉语言。','From hero shots to details and lifestyle scenes, we build a consistent look across storefronts, product pages and social channels.']],
  [['IP 创作','Characters & animation'],['从一张手稿开始，为品牌角色设计造型、表情和动作，再把角色带进动画与系列短片。','From a first sketch, we develop a character’s look, expressions and gestures for brand animation and short films.']],
  [['AI 工作流与培训','AI workflows & training'],['把日常创作拆成可以演练的步骤。在课堂上，从一张产品图出发，完成场景设计、分镜和视频生成。','Our practical workshops follow a product image from scene design and storyboarding to video generation.']],
  [['社交媒体运营','Social content'],['从品牌定位、栏目策划到图文和短视频制作，按月复盘内容表现，调整下一轮选题。','We plan editorial series, produce posts and short videos, and review how they perform each month.']]
];
let crewPos=0;
function studioPage(){
  $('#studio').innerHTML=`<div class="studio-head">
    <h2>SP<span class="kern">T</span> Studio${sun()}</h2>
    <p>${t('company')}<br><span>Guangzhou, China</span></p>
    </div>
    <div class="studio-main">
      <figure id="crew">
        <button type="button" id="crew-image" aria-label="${descriptions[crew[crewPos]][lang]} · ${t('nextPic')}"><img src="${shot(crew[crewPos])}" alt="${descriptions[crew[crewPos]][lang]}"></button>
        <figcaption>
          <span>${t('set')}</span>
          <button class="crew-prev" aria-label="${t('lastPic')}">${icon('arrow','reverse')}</button>
          <small aria-live="polite">${pad(crewPos+1)} / ${pad(crew.length)}</small>
          <button class="crew-next" aria-label="${t('nextPic')}">${icon('arrow')}</button>
        </figcaption>
      </figure>
      <div class="bio">
        <h3>${say('从商业摄影到 AI 影像','From photography to AI films')}</h3>
        <p>${say('SPT 的创作从摄影棚开始。服装的廓形、瓶身的反光、人物在镜头前的动作，是我们在片场反复推敲的细节。','Our work began in the photography studio, with the cut of a garment, the light on a bottle and the way someone moves in front of a camera.')}</p>
        <p>${say('我们把片场的布光和构图经验用在 AI 影像里，为同一款产品设计不同的使用场景，也让手稿中的角色走进动画与短剧。','We bring what we know about lighting and composition on set to AI filmmaking. We create new settings for products and bring sketched characters to life in animation and short films.')}</p>
        <a class="text-link" href="#reel">${icon('play')} ${t('playReel')} <small>00:16</small></a>
        <div class="services">${services.map((item,i)=>`<details name="services"><summary><small>${pad(i+1)}</small>${item[0][lang]}${icon('plus')}</summary><p>${item[1][lang]}</p></details>`).join('')}</div>
      </div>
    </div>${foot()}`;
  const swap=dir=>{
    crewPos=mod(crewPos+dir,crew.length);
    const img=$('#crew img');
    img.src=shot(crew[crewPos]);
    img.alt=descriptions[crew[crewPos]][lang];
    $('#crew-image').ariaLabel=img.alt+' · '+t('nextPic');
    $('#crew small').textContent=pad(crewPos+1)+' / '+pad(crew.length);
    if(!reduced.matches)img.animate([{opacity:.55},{opacity:1}],{duration:300});
  };
  $('#crew-image').onclick=$('.crew-next').onclick=()=>swap(1);
  $('.crew-prev').onclick=()=>swap(-1);
  swipe($('#crew-image'),swap);
}
function setPage(key,force=false){
  if(page===key && !force) return;
  $$('.playing').forEach(v=>{v.pause();v.classList.remove('playing')});
  page=key;
  document.body.dataset.page=page;
  for(const name of ['home','index','studio']){
    $('#'+name).hidden=page!==name;
    const tab=$('[data-nav="'+name+'"]');
    if(page===name)tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  }
  if(key==='index')indexPage();
  else if(key==='studio')studioPage();
  else {
    measure();
    if(!force && !reduced.matches){
      gallery.animate([{transform:'translateY(24px) scale(1.045)',opacity:.3},{transform:'none',opacity:1}],
        {duration:640,easing:'cubic-bezier(.2,.76,.24,1)'});
    }
  }
  const toTop=$('.to-top',$('#'+key));
  if(toTop){
    toTop.onclick=()=>{
      window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      $('#brand').focus({preventScroll:true});
    };
  }
  if(!force)window.scrollTo(0,0);
}
function swipe(el,run){
  let start;
  el.addEventListener('touchstart',e=>{
    start=e.touches.length===1 ? [e.touches[0].clientX,e.touches[0].clientY]:null;
  },{passive:true});
  el.addEventListener('touchmove',e=>{
    if(!start || !e.cancelable || e.touches.length!==1)return;
    const dx=Math.abs(e.touches[0].clientX-start[0]),dy=Math.abs(e.touches[0].clientY-start[1]);
    if(dx>6 && dx>dy*1.2)e.preventDefault();
  },{passive:false});
  el.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];
    if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.2){
      if(e.cancelable)e.preventDefault();
      run(dx<0?1:-1);
    }
    start=null;
  },{passive:false});
}

// Project viewer. Keep the underlying page, current filter and scroll position.
let project=null, shotIndex=0, lastFocus, modalName='', layerId=0;
const closeBtn = () => `<button type="button" class="round close" aria-label="${t('close')}" data-close>${icon('cross')}</button>`;
function showLayer(kind,html){
  $('#pointer').classList.remove('live');
  $$('video').forEach(v=>{v.pause();v.classList.remove('playing')});
  if(!overlay.open)lastFocus=document.activeElement;
  modalName=kind;
  overlay.className=kind;
  overlay.innerHTML=html;
  if(!overlay.open)overlay.showModal();
  overlay.scrollTop=0;
  $('[data-close]',overlay).focus({preventScroll:true});
  $('[data-close]',overlay).onclick=dismiss;
  if(!reduced.matches && kind!=='project')overlay.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
}
function hideLayer(){
  if(!overlay.open)return;
  $$('video',overlay).forEach(v=>v.pause());
  overlay.close();
  overlay.replaceChildren();
  modalName='';
  project=null;
  if(lastFocus?.isConnected && lastFocus!==document.body)lastFocus.focus({preventScroll:true});
  syncPointer();
}
function showReel(){
  showLayer('reel',`<div class="cinema">
    <div class="cinema-head"><h2 id="dialog-title">SPT Studio <span>/</span> ${t('reel')}</h2>${closeBtn()}</div>
    <video src="media/reel.mp4" aria-label="${t('reel')}" controls playsinline autoplay muted poster="media/reel.webp"></video>
    <div class="cinema-foot"><span>${t('company')}</span><small>SHOWREEL &nbsp; / &nbsp; 00:16</small></div>
  </div>`);
}
function showContact(){
  const subject='SPT Studio · '+t('contact')+(project?' / '+project.title[lang]:'');
  const lines=say('你好，SPT Studio！\n\n项目方向：\n预期时间：\n项目简述：\n联系方式：','Hello SPT Studio,\n\nProject type: \nTimeline: \nBrief: \nContact: ');
  showLayer('contact',`<div class="contact-body">
    <div class="contact-top">${sun()}${closeBtn()}</div>
    <h2 id="dialog-title">${t('contactTitle')}</h2>
    <p>${say('欢迎来信，告诉我们你想拍什么、准备用在哪里，以及期望的交付时间。','Tell us what you have in mind, where the work will be seen and when you need it.')}</p>
    <div class="email-line"><a href="mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines)}" id="address">${email}</a>
    <button class="round copy" aria-label="${t('copy')}" title="${t('copy')}">${icon('copy')}</button></div>
    <div id="feedback" role="status"></div>
    <div class="contact-bottom"><span>${t('company')}<br>Guangzhou, China</span>
    <a class="pill" id="mail-link" href="#">${t('mail')}${icon('diagonal')}</a></div>
  </div>`);
  $('#mail-link').href=$('#address').href;
  $('.copy').onclick=async ()=>{
    const msg=$('#feedback');
    try{
      await navigator.clipboard.writeText(email);
      msg.textContent=t('copied');
    }catch{
      const selection=window.getSelection(),r=document.createRange();
      r.selectNodeContents($('#address'));selection.removeAllRanges();selection.addRange(r);
      let copied=false;
      try{copied=document.execCommand('copy')}catch{}
      msg.textContent=t(copied?'copied':'select');
      if(copied)selection.removeAllRanges();
    }
  };
}
function openProject(w,start=0){
  const source=page==='home'?frames[featured.indexOf(w)]:$('.work-tile[href="'+linkOf(w)+'"] .still');
  const from=!overlay.open && source && !w.film && !reduced.matches && source.getBoundingClientRect();
  project=w;
  if(page==='home'&&!w.film)centerOn(featured.indexOf(w),true);
  const n=works.indexOf(w);
  const thumbs=w.film ? [-1,0,1,2,3] : w.photos.map((_,i)=>i);
  const hasNext=projectSet().length>1;
  showLayer('project',`<div class="project-layout">
    <div class="project-head">
      <span><b>${pad(n+1)}</b> <i>/</i> ${sections[w.type][lang]}</span>
      <div class="project-head-controls">
        ${hasNext?`<button data-step="-1" type="button" aria-label="${t('prev')}">${icon('arrow','reverse')}</button><button data-step="1" type="button" aria-label="${t('next')}">${icon('arrow')}</button>`:''}
        ${closeBtn()}
      </div>
    </div>
    <div class="viewport">
      <div id="object"></div>
      <button class="expand round" type="button" aria-label="${t('expand')}">${icon('expand')}</button>
      <button class="round back-image" aria-label="${t('lastPic')}">${icon('arrow','reverse')}</button>
      <button class="round forward-image" aria-label="${t('nextPic')}">${icon('arrow')}</button>
    </div>
    <div class="project-desc">
      <div class="project-info">
        <h2 id="dialog-title">${w.title[lang]}</h2>
        <p>${w.text[lang]}</p>
      </div>
      <div class="strip" role="group" aria-label="${t('selected')}">
        ${thumbs.map(i=>`<button type="button" data-image="${i}" aria-label="${i<0?t('preview'):t('show')+' '+(i+1)}">
          ${i<0?icon('play'):`<img aria-hidden="true" alt="" src="${imageOf(w,i)}">`}</button>`).join('')}
      </div>
      <div class="project-foot"><small id="count" aria-live="polite"></small><a class="text-link" href="#contact">${t('related')}${icon('diagonal')}</a></div>
    </div>
  </div>`);
  $$('.strip button').forEach(btn=>btn.onclick=()=>displayShot(+btn.dataset.image));
  $$('.project-head [data-step]').forEach(btn=>btn.onclick=()=>stepProject(+btn.dataset.step));
  $('.expand').onclick=toggleImage;
  $('.back-image').onclick=()=>stepPhoto(-1);
  $('.forward-image').onclick=()=>stepPhoto(1);
  swipe($('.viewport'),dir=>{if(shotIndex>=0)stepPhoto(dir)});
  displayShot(start);
  if(from && from.bottom>0 && from.top<innerHeight && start===0) unfold(from);
}
function unfold(from){
  // Map the cropped cover into the uncropped image without stretching it.
  const img=$('#object img');
  const reveal=()=>{
    if(!img.isConnected || !img.naturalWidth || overlay.classList.contains('expanded'))return;
    const box=img.getBoundingClientRect();
    const fit=Math.min(box.width/img.naturalWidth,box.height/img.naturalHeight);
    const scale=Math.max(from.width/img.naturalWidth,from.height/img.naturalHeight)/fit;
    const dx=from.left+from.width/2-box.left-box.width/2;
    const dy=from.top+from.height/2-box.top-box.height/2;
    const hInset=(box.width-from.width/scale)/2;
    const vInset=(box.height-from.height/scale)/2;
    img.getAnimations().forEach(anim=>anim.cancel());
    img.animate([
      {transform:`translate(${dx}px,${dy}px) scale(${scale})`,clipPath:`inset(${vInset}px ${hInset}px)`},
      {transform:'none',clipPath:'inset(0px 0px)'}
    ],{duration:440,easing:'cubic-bezier(.2,.78,.22,1)'});
  };
  if(img.complete)reveal();
  else img.addEventListener('load',reveal,{once:true});
}
function projectSet(){
  if(page==='home' && !project?.film)return featured;
  if(page==='index' && inFilter().includes(project))return inFilter();
  return works;
}
function stepProject(dir){
  const group=projectSet();
  const next=group[mod(group.indexOf(project)+dir,group.length)];
  history.replaceState({...history.state,frame:undefined},'',linkOf(next));
  openProject(next,next.film?-1:0);
  document.title=next.title[lang]+' · SPT Studio';
  $('.project-head [data-step="'+dir+'"]')?.focus({preventScroll:true});
}
function stepPhoto(dir){
  const total=project.film?4:project.photos.length;
  if(project.film && !overlay.classList.contains('expanded'))displayShot(mod(shotIndex+1+dir,total+1)-1);
  else displayShot(mod(shotIndex+dir,total));
}
function toggleImage(){
  if(!project||shotIndex<0)return;
  const full=overlay.classList.toggle('expanded');
  const expand=$('.expand');
  expand.ariaLabel=t(full?'collapse':'expand');
  expand.innerHTML=icon(full?'cross':'expand');
  expand.focus({preventScroll:true});
}
function displayShot(i){
  const w=project;
  const object=$('#object');
  const film=i<0;
  shotIndex=i;
  if(history.state?.frame!==i) history.replaceState({...history.state,frame:i},'',location.href);
  const total=w.film?4:w.photos.length;
  $('.viewport').classList.toggle('has-film',film);
  $('#count').textContent=film?t('preview'):pad(i+1)+' / '+pad(total);
  $$('.strip button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.image===i));
  $('video',object)?.pause();
  object.innerHTML=film ? `<video src="${movie(w)}" aria-label="${w.title[lang]} · ${t('preview')}" controls playsinline muted loop ${reduced.matches?'':'autoplay'} poster="${imageOf(w)}"></video>`
     : `<img draggable="false" src="${imageOf(w,i)}" alt="${w.film?w.title[lang]:descriptions[w.photos[i]][lang]} · ${i+1} / ${total}">`;
  if(!film){
    const img=$('img',object);
    img.onclick=toggleImage;
    if(!reduced.matches)img.animate([{opacity:.25,scale:.99},{opacity:1,scale:1}],{duration:240,easing:'ease-out'});
  }
}
function openRoute(hash){
  if(hash===location.hash && !overlay.open){
    if(page==='home')centerOn(0);
    else window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
    return;
  }
  const modal=/^#(work\/|reel$|contact$)/.test(hash);
  const state=modal?{base:page,layer:++layerId}:{};
  history.pushState(state,'',hash);
  route();
}
function dismiss(){
  if(overlay.classList.contains('expanded')){toggleImage();return}
  if(history.state?.layer)history.back();
  else{history.replaceState({},'','#'+page);route()}
}
function route(){
  const id=location.hash.slice(1).split('/');
  const item=id[0]==='work' && works.find(w=>w.id===id[1]);
  const modal=item || ['contact','reel'].includes(id[0]);
  const key=modal?(history.state?.base || (item?'index':'home')):id[0];
  if(!modal) hideLayer();
  setPage(['home','index','studio'].includes(key)?key:'home');
  if(item)openProject(item,history.state?.frame??(item.film?-1:0));
  else if(id[0]==='reel')showReel();
  else if(id[0]==='contact')showContact();
  document.title=(item?item.title[lang]:modal?t(id[0]):page==='home'?'SPT Studio':t(page))+' · '+(page==='home'&&!modal?say('广州土司新媒体','Guangzhou'):'SPT Studio');
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(!link||e.defaultPrevented||e.metaKey||e.shiftKey||e.ctrlKey||e.altKey)return;
  e.preventDefault();
  openRoute(link.hash||'#home');
});
window.addEventListener('popstate',route);
overlay.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
overlay.addEventListener('click',e=>{if(e.target===overlay)dismiss()});
$$('button',language).forEach((button,choice)=>button.onclick=()=>{
  if(lang===choice)return;
  lang=choice;
  try{localStorage.setItem('spt-frame-lang',lang?'en':'zh')}catch{}
  applyLanguage();setPage(page,true);route();
});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='VIDEO')return;
  const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  if(overlay.open){
    if(dir && modalName==='project'){e.preventDefault();if(e.shiftKey&&!overlay.classList.contains('expanded'))stepProject(dir);else stepPhoto(dir)}
    if(modalName==='reel' && e.code==='Space' && e.target===overlay){e.preventDefault();const v=$('video',overlay);v.paused?v.play():v.pause()}
    return;
  }
  if(page==='home'){
    if(dir){e.preventDefault();stepBy(dir)}
    if(e.key==='Home'||e.key==='End'){e.preventDefault();centerOn(e.key==='Home'?0:count-1)}
    if((e.key==='Enter'||e.key===' ') && (e.target===document.body||e.target===gallery)){
      e.preventDefault();selectFrame(active);
    }
  }
});
applyLanguage();
route();
