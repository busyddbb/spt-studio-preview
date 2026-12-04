const cases = {
  270:{title:'从渔火到世界之城', note:'沿着海岸、人物和港口的变化，回看深圳的发展。', duration:'01:54', times:['00:09','00:19','01:51'], alt:['渔港晨光','渔民整理渔获','深圳海岸']},
  282:{title:'新中式女装', note:'人物穿行于庭院之间，衣料的纹理和廓形随步伐展开。', duration:'00:28', times:['00:01','00:09','00:22'], alt:['庭院中的女装造型','服装细节','古建筑前的造型']},
  269:{title:'聊斋志异 · 巧娘', note:'从室内对话到夜色中的渡口，以场景和人物的距离讲述聊斋故事。', duration:'02:12', times:['00:04','00:16','00:30'], alt:['室内人物','渡船上的人物','月色下的庭外']}
};
const $ = s => document.querySelector(s);
const sheets = [...document.querySelectorAll('.sheet')].reverse();
const bench = $('.bench'), table = $('.lighttable'), player = $('#player'), video = $('video');
let active, front = 0, lastWheel = -Infinity;
const positions = ['front','middle','back'];
function displayFrame(index) {
  front = (index + sheets.length) % sheets.length;
  sheets.forEach((sheet,i) => {sheet.dataset.position = positions[(i-front+3)%3];sheet.setAttribute('aria-hidden',String(i!==front));});
  $('#count').textContent = (front+1)+' / 3';
}
function selectProject(id) {
  if (!Object.hasOwn(cases,id)) id='270';
  active=id; const item=cases[id];
  bench.dataset.case=id;
  document.querySelectorAll('.cases a').forEach(a => {
    if (a.dataset.id===id) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current');
  });
  sheets.forEach((el,i) => {
    const img=el.querySelector('img');img.src='img/'+id+'-'+(i+1)+'.webp';img.alt=item.alt[i];el.querySelector('small').textContent=item.times[i];
  });
  $('#film').textContent=item.title;$('#note').textContent=item.note;$('#duration').textContent=item.duration;
  $('#watch').href='https://busyddbb.github.io/spt-studio-preview/film-library/films/'+id+'.mp4';
  displayFrame(0);
}
function fromHash(){selectProject(location.hash.slice(2));}
window.addEventListener('hashchange',fromHash);fromHash();
$('#back').onclick=()=>displayFrame(front-1);
$('#forward').onclick=()=>displayFrame(front+1);
table.addEventListener('wheel',e=>{
  if(e.ctrlKey) return;
  const delta=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;
  if(!delta) return;
  const next=front+Math.sign(delta), now=performance.now();
  if(next<0||next>2) return;
  e.preventDefault();
  if(now-lastWheel>230) displayFrame(next);
  lastWheel=now;
},{passive:false});
let origin=null;
table.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;origin={x:e.clientX,y:e.clientY};table.setPointerCapture(e.pointerId);});
table.addEventListener('pointercancel',()=>{origin=null;});
table.addEventListener('pointerup',e=>{if(!origin)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y;origin=null;if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy))displayFrame(front-Math.sign(dx));});
$('#watch').onclick=e=>{
  if(e.metaKey||e.shiftKey||e.ctrlKey||e.altKey)return;
  e.preventDefault();$('#playing').textContent=cases[active].title;$('#source').href='https://square.aigcsdm.com/works/'+active;
  $('#source').textContent='访问影片原发布页';video.poster=sheets[front].querySelector('img').src;video.src=e.currentTarget.href;
  player.showModal();video.play().catch(()=>{});
};
video.onerror=()=>{if(player.open)$('#source').textContent='影片加载失败，前往原发布页观看';};
player.onclose=()=>{if(!player.open){video.pause();video.removeAttribute('src');video.load();}};
function openPanel(name){if(name==='brief')$('select').value=$('.cases [aria-current] span').textContent;$('#'+name).showModal();}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openPanel(b.dataset.open));
document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#service-brief').onclick=()=>{$('#services').close();openPanel('brief');};
$('form').onsubmit=e=>{
  e.preventDefault();const d=new FormData(e.currentTarget);
  const body=['SPT Studio 项目合作简报','','项目名称　'+d.get('name'),'制作方向　'+d.get('reference'),'','制作需求',d.get('needs')].join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',body],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='SPT-项目合作简报.txt';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);$('form output').textContent='简报已生成，可保存后发送给制作团队。';
};
