const $=q=>document.querySelector(q),dialog=$('dialog'),cards=[...document.querySelectorAll('article')];
let active=0;
function show(i){
 active=i;
 const card=cards[i];
 $('#title').textContent=card.querySelector('h3').textContent;
 $('#gallery').replaceChildren(card.querySelector('img').cloneNode(),card.querySelector('template').content.cloneNode(true));
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 $('#close').focus({preventScroll:true});
}
cards.forEach((card,i)=>card.querySelector('a').onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();show(i);
});
$('#close').onclick=()=>dialog.close();
$('#next').onclick=()=>show((active+1)%cards.length);
dialog.onclick=e=>{if(e.target===dialog&&!dialog.matches(':hover'))dialog.close()};
$('#copy').onclick=async()=>{
 const mail=$('.mail a'),status=$('[role=status]');
 try{await navigator.clipboard.writeText(mail.textContent);status.textContent='已复制'}
 catch{const range=document.createRange();range.selectNodeContents(mail);getSelection().removeAllRanges();getSelection().addRange(range);status.textContent='已选中，请复制'}
 setTimeout(()=>status.textContent='',3000)
};
