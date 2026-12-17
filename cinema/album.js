const $=q=>document.querySelector(q),cards=[...document.querySelectorAll('.photos a')],filters=[...document.querySelectorAll('.filters button')],modal=$('dialog');
let visible=cards,at=0,start;
function show(index){
 at=(index+visible.length)%visible.length;
 const a=visible[at],im=new Image(),box=$('.shot');
 box.querySelector('.mini')?.remove();const mini=document.createElement('div');mini.className='mini';mini.style.cssText=a.style.cssText+';background-size:400% 200%;width:min(78vw,450px);aspect-ratio:10/9;';box.prepend(mini);im.alt=a.title;im.decoding='async';box.querySelector('span').textContent='正在载入…';
 im.onload=()=>{if(box.contains(im)){mini.remove();box.querySelector('span').textContent=''}};
 im.onerror=()=>{if(box.contains(im)){im.hidden=true;box.querySelector('span').textContent='图片加载失败，请打开原图'}};
 box.querySelector('img')?.remove();box.append(im);im.src=a.href;
 $('#original').href=a.href;$('#count').textContent=(at+1)+' / '+visible.length;$('.viewer p').textContent=a.title;
 if(!modal.open)modal.showModal()
}
cards.forEach(a=>{a.onclick=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();show(visible.indexOf(a))}});
filters.forEach(b=>b.onclick=()=>{
 filters.forEach(k=>k.setAttribute('aria-pressed',b===k));
 visible=cards.filter(a=>{a.hidden=b.dataset.cat!=='all'&&b.dataset.cat!==a.dataset.cat;return !a.hidden});
 $('#total').textContent=visible.length+' 张'
});
$('#left').onclick=()=>show(at-1);$('#right').onclick=()=>show(at+1);$('#close').onclick=()=>modal.close();
modal.onkeydown=e=>{if(e.key==='ArrowLeft')show(at-1);if(e.key==='ArrowRight')show(at+1)};
modal.ontouchstart=e=>{start=e.touches[0].clientX};modal.ontouchend=e=>{let d=e.changedTouches[0].clientX-start;if(Math.abs(d)>65&&visualViewport.scale===1)show(at+(d<0?1:-1))};
const copy=$('#copy');copy.onclick=async()=>{try{await navigator.clipboard.writeText(copy.previousElementSibling.href.slice(7));copy.nextElementSibling.textContent='邮箱已复制'}catch{copy.nextElementSibling.textContent='请长按邮箱或右键复制地址'}};

