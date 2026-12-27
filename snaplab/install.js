'use strict';
(()=>{
  const button=one('#installApp'),standalone=matchMedia('(display-mode: standalone)');
  let request=null;
  const update=()=>button.hidden=!!(navigator.standalone||standalone.matches);
  update();standalone.addEventListener?.('change',update);
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();request=event;button.title='安装即影实验室';
  });
  window.addEventListener('appinstalled',()=>{button.hidden=true;request=null;toast('已安装即影实验室')});
  button.onclick=async()=>{
    if(request){
      const event=request;request=null;
      try{
        await event.prompt();const result=await event.userChoice;
        if(result.outcome==='accepted')button.hidden=true;
        return;
      }catch{}
    }
    const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const android=/android/i.test(navigator.userAgent);
    const notes=[
      [ico('share'),'iPhone 或 iPad','用 Safari 打开此页，点分享，选「添加到主屏幕」。如有「作为网页 App 打开」选项，打开后点「添加」。'],
      [ico('install'),'安卓手机','用 Chrome 打开此页，在菜单里选「添加到主屏幕」或「安装应用」。'],
      [ico('external'),'电脑','在 Chrome 或 Edge 中，点地址栏或菜单里的安装选项。']
    ];
    const order=ios?[0,1,2]:android?[1,0,2]:[2,0,1];
    present('install',`<section class="panel mini">
      <div class="panel-head"><div><small class="kicker">SNAP LAB</small><h2 id="title">添加到主屏幕</h2></div>${closeBtn()}</div>
      <ol class="tips">${order.map(i=>`<li>${notes[i][0]}<div><b>${notes[i][1]}</b><p>${notes[i][2]}</p></div></li>`).join('')}</ol>
      <div class="privacy">用自己的照片试色时，所有处理都在本机进行。浏览器不支持安装时，也可以直接使用当前网页。</div>
      <button class="primary" data-close>继续试色</button>
    </section>`);
  };
  if('serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:'){
    window.addEventListener('load',()=>{
      navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
    });
  }
})();
