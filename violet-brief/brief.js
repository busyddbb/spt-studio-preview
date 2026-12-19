(()=>{
const box=$('#brief'),idea=$('#idea'),dates=$('#timeline'),status=$('#briefFeedback'),manual=$('#manual'),pic=$('#theme'),radios=[...box.querySelectorAll('input')]
const shots=['feast.webp','269.webp','wide.png','p18.webp','p4.webp','p92.webp','p27.webp','p17.webp','p26.webp']
let opener,stored=''
function refresh(){
const i=radios.findIndex(r=>r.checked),topic=radios[i].nextElementSibling.textContent
if(pic.getAttribute('src')!==shots[i])pic.src=shots[i]
idea.placeholder=en?(i===7?'Topics, group size and preferred dates':'Goals, platforms and deliverables'):(i===7?'课程方向、参加人数及期望日期':'项目目标、发布平台、交付内容')
const when=dates.selectedOptions[0].textContent
stored=[(en?'Service: ':'咨询项目　')+topic,idea.value.trim(),(en?'Preferred delivery: ':'期望交付　')+when].filter(Boolean).join('\r\n')
$('#compose').href=mail.href+'?subject='+encodeURIComponent(topic+(en?' · Project enquiry':' · 项目咨询'))+'&body='+encodeURIComponent((en?'Hello SPT Studio,':'SPT Studio，你好！')+'\r\n\r\n'+stored)
status.textContent=en?'Review and send in your email app.':'请在邮箱中确认发送。';manual.hidden=true
}
document.querySelectorAll('a[href="#contact"],#mail').forEach(a=>a.addEventListener('click',e=>{
if(!box.showModal)return
e.preventDefault()
const service=a.closest('.rows details')
if(service)radios[[...document.querySelectorAll('.rows details')].indexOf(service)].checked=true
if(a.closest('.course'))radios[7].checked=true
opener=a;refresh();box.showModal();box.scrollTop=0;$('#dismiss').focus({preventScroll:true})
}))
box.addEventListener('input',refresh)
$('#dismiss').onclick=()=>box.close()
box.onclick=e=>{if(e.target===box){const b=box.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)box.close()}}
box.onclose=()=>{(opener?.offsetWidth?opener:menu).focus({preventScroll:true})}
$('#copyBrief').onclick=async()=>{
try{await navigator.clipboard.writeText(stored);status.textContent=en?'Brief copied':'已复制需求'}
catch{manual.value=stored;manual.hidden=false;manual.select();status.textContent=en?'Copy the selected text.':'请复制下方选中的内容。'}
}
})()
