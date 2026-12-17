const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const copy=$('#copy');
copy.onclick=async()=>{
 const mail=copy.previousElementSibling,notice=copy.nextElementSibling;
 try{await navigator.clipboard.writeText(mail.href.slice(7));notice.textContent='邮箱已复制'}
 catch{notice.textContent='请长按邮箱或右键复制地址'}
 setTimeout(()=>notice.textContent='',2400)
};
if($('#play')){
 const film=$('#play');
 if(/(282|268)\.html/.test(location.pathname))document.body.classList.add('portrait');
 if(location.hash==='#play')film.play().catch(()=>{});
}else{
 const grid=all('.grid a'),dots=all('.dots button'),watch=$('#watch'),img=$('.scene'),vid=$('#trailer'),pause=$('#pause');
 let current=0,visible=true,stopped=matchMedia('(prefers-reduced-motion: reduce)').matches||!!navigator.connection?.saveData;
 const update=()=>{
 pause.textContent=stopped?'▶':'Ⅱ';pause.setAttribute('aria-label',stopped?'播放预览':'暂停预览');
 if(stopped||!visible||document.hidden){vid.pause();return}
 vid.play().catch(e=>{if(e.name!=='AbortError'){vid.classList.remove('on');stopped=true;pause.textContent='▶';pause.setAttribute('aria-label','播放预览')}})
 };
 function change(i){
 current=(i+3)%3;
 const card=grid[current],pic=card.querySelector('img');
 watch.href=card.getAttribute('href')+'#play';watch.lastChild.textContent=dots[current].ariaLabel||dots[current].getAttribute('aria-label');
 vid.classList.remove('on');vid.pause();img.src=pic.src;img.alt=pic.alt;
 dots.forEach((b,k)=>b.setAttribute('aria-pressed',k===current));
 vid.src=current===0?'bay.mp4':'https://busyddbb.github.io/spt-studio-preview/film-library/films/'+pic.getAttribute('src').split('.')[0]+'.mp4';
 update()
 }
 vid.onplaying=()=>vid.classList.add('on');vid.onerror=()=>{vid.classList.remove('on');stopped=true;update()};
 vid.ontimeupdate=()=>{if(current&&vid.currentTime>6)vid.currentTime=0};
 pause.onclick=()=>{stopped=!stopped;update()};$('#prev').onclick=()=>change(current-1);$('#next').onclick=()=>change(current+1);dots.forEach((b,i)=>b.onclick=()=>change(i));
 document.addEventListener('visibilitychange',update);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe($('#hero'));
 vid.src='bay.mp4';update();
 const buttons=all('.filters button'),field=$('input');
 let cat='全部';
 function filter(){
 const q=field.value.trim().toLowerCase();let count=0;
 for(const a of grid){a.hidden=!(cat==='全部'||cat===a.dataset.cat)||!(a.textContent+a.dataset.desc+a.dataset.cat).toLowerCase().includes(q);if(!a.hidden)count++}
 $('#empty').hidden=count!==0;buttons.forEach(b=>b.setAttribute('aria-pressed',b.textContent===cat))
 }
 buttons.forEach(b=>b.onclick=()=>{cat=b.textContent;filter()});
 field.oninput=filter;$('#empty button').onclick=()=>{cat='全部';field.value='';filter()};
}

