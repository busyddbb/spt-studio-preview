import {spawn} from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promises as fs} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../site/',import.meta.url));
const out=fileURLToPath(new URL('./',import.meta.url));
const profile=await fs.mkdtemp(path.join(path.dirname(path.resolve(root)),'浏览器验收临时数据-'));
const mime={'.mp4':'video/mp4','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
let bodies=[], errors=[];
const server=http.createServer(async(req,res)=>{
 try {
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';
 const file=path.resolve(root,name.endsWith('/')?name+'index.html':name);
 if(!file.startsWith(path.resolve(root)+path.sep)||!mime[path.extname(file)])throw Error('unknown path');
 if(name.endsWith('.mp4')){
   const {size}=await fs.stat(file);const match=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
   const start=match?Number(match[1]):0,end=match&&match[2]?Math.min(Number(match[2]),size-1):size-1;
   if(start>end){res.writeHead(416);res.end();return;}
   const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1};
   if(match)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
   res.writeHead(match?206:200,headers);
   const {createReadStream}=await import('node:fs');createReadStream(file,{start,end}).pipe(res);return;
 }
 const body=gzipSync(await fs.readFile(file));bodies.push({name,size:body.length});
 res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':'no-store'});res.end(body);
 }catch{errors.push(req.url);res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=spawn(process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',['--headless=new','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-extensions','--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-crash-reporter','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let seq=0,buf='',session,requests=new Map(),listeners=new Map();
browser.stdio[4].setEncoding('utf8').on('data',chunk=>{buf+=chunk;let i;while((i=buf.indexOf('\0'))>=0){const msg=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1);if(msg.id){let r=requests.get(msg.id);if(r){requests.delete(msg.id);msg.error?r[1](Error(msg.error.message)):r[0](msg.result)}}else if(listeners.has(msg.method)){listeners.get(msg.method)(msg);listeners.delete(msg.method)}}});
const call=(method,params={},sid=session)=>new Promise((ok,no)=>{let id=++seq;requests.set(id,[ok,no]);browser.stdio[3].write(JSON.stringify({id,method,params,sessionId:sid})+'\0')});
const js=async expr=>(await call('Runtime.evaluate',{expression:expr,returnByValue:true})).result.value;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const go=async url=>{let loaded=new Promise(r=>listeners.set('Page.loadEventFired',r));await call('Page.navigate',{url});await loaded};
const dims=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
const shot=async name=>{const {data}=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(out,name),Buffer.from(data,'base64'))};
const deadline=setTimeout(()=>{browser.kill();process.exit(2)},150000);
try {
const version=(await call('Browser.getVersion')).product;
const {targetInfos}=await call('Target.getTargets');session=(await call('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true})).sessionId;
await call('Page.enable');await call('Page.bringToFront');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});


const target=process.argv[2]||base,label=process.argv[2]?'线上':'本地';
const report={target,version,checks:[]};
const assertUI=async(expr,label)=>{for(let i=0;i<110;i++){if(await js(expr)){report.checks.push(label);return;}await delay(170);}throw Error(label+' '+await js("JSON.stringify({...stage.dataset,film:player.dataset.film,open:player.open,paused:document.querySelector('video').paused,time:document.querySelector('video').currentTime,ready:document.querySelector('video').readyState,video:document.querySelector('video').error?.message})"));};
const rect=sel=>js("(()=>{const r=document.querySelector("+JSON.stringify(sel)+").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()");
let mobile=false;
async function pointer(type,x,y){
 if(mobile)await call('Input.dispatchTouchEvent',{type:{down:'touchStart',up:'touchEnd',move:'touchMove'}[type],touchPoints:type==='up'?[]:[{x,y}]});
 else await call('Input.dispatchMouseEvent',{type:{down:'mousePressed',up:'mouseReleased',move:'mouseMoved'}[type],x,y,button:'left',buttons:type==='up'?0:1,clickCount:type==='move'?0:1});
}
async function tap(x,y){await pointer('down',x,y);await pointer('up',x,y);await delay(180);}
async function click(sel){await js("document.querySelector("+JSON.stringify(sel)+").scrollIntoView({block:'nearest'})");let r=await rect(sel);await tap(r.x+r.w/2,r.y+r.h/2);}
async function drag(x,y,dx,dy=0){await pointer('down',x,y);for(let j=1;j<=6;j++){await pointer('move',x+dx*j/6,y+dy*j/6);await delay(20);}await pointer('up',x+dx,y+dy);await delay(320);}
for(const [width,height] of [[1200,800],[390,844]]){
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});mobile=width<500;await dims(width,height);await call('Emulation.setTouchEmulationEnabled',{enabled:mobile});await go(target);
 await assertUI("stage.dataset.active==='3'&&!!stage.querySelector('canvas')",'原版透明盒场景 '+width);
 await assertUI("document.body.innerText.trim()===''&&!document.querySelector('.deck')",'无文字选片 '+width);
 const box=await rect('#stage'),cx=box.x+box.w/2,cy=box.y+box.h/2;
 await delay(750);await shot(label+'-'+width+'-原版斜列.png');
 const step=async sign=>{if(mobile)await drag(cx+50*sign,cy,-Math.max(90,box.w*.18)*sign);else await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:cx,y:cy,deltaX:0,deltaY:210*sign});await delay(460);};
 await step(1);await assertUI("stage.dataset.active==='4'&&!player.open",'滑动选片 '+width);
 await assertUI("document.querySelector('.room-light').style.getPropertyValue('--tint')===SPT_FILMS[4].color",'选片联动环境光 '+width);
 await shot(label+'-'+width+'-首滑.png');await step(1);await assertUI("stage.dataset.active==='5'",'二次滑动 '+width);await step(-1);await assertUI("stage.dataset.active==='4'",'反向还原 '+width);
 await js("window.phases=[];new MutationObserver(()=>phases.push(player.dataset.phase)).observe(player,{attributes:true,attributeFilter:['data-phase']})");
 await delay(650);await tap(cx+box.h*(mobile?.08:.105),cy-10);
 await assertUI("player.open&&player.dataset.phase==='open'",'选盒开启 '+width);await delay(700);await shot(label+'-'+width+'-开盒.png');
 await assertUI("player.dataset.phase==='transfer'",'盘片离盒 '+width);await delay(520);await shot(label+'-'+width+'-入机.png');
 await assertUI("player.dataset.phase==='watch'&&player.dataset.film==='271'&&document.querySelector('video').currentTime>.12&&!document.querySelector('video').paused",'电视内正片解码 '+width);
 await assertUI("['open','transfer','load','ignite','watch'].every(p=>phases.includes(p))",'开盒入机亮屏顺序 '+width);
 await assertUI("document.querySelector('.glass').contains(document.querySelector('video'))&&document.querySelector('video').clientWidth<innerWidth",'正片嵌入显像管 '+width);
 await delay(820);await shot(label+'-'+width+'-电视.png');
 await assertUI("document.body.innerText.trim()===''&&!document.querySelector('video').controls",'无文字播放器 '+width);
 await click('#toggle');await assertUI("document.querySelector('video').paused",'暂停 '+width);
 await click('#toggle');await assertUI("!document.querySelector('video').paused",'继续 '+width);
 await click('#back');await assertUI("!player.open&&stage.dataset.active==='4'&&!document.querySelector('video').hasAttribute('src')",'回到同一选片位置 '+width);
}
await tap(260,397);await assertUI("player.open&&player.dataset.phase==='open'",'再次开盒');await click('#back');
await assertUI("!player.open&&stage.parentElement===document.querySelector('main')&&!stage.inert",'上碟期间取消并恢复架体');
await call('Page.addScriptToEvaluateOnNewDocument',{source:"const prev=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:prev.call(this,type,...args)}"});
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await go(target);await assertUI("document.querySelectorAll('.flat-case').length===8",'无 WebGL 透明盘盒');
const box=await rect('#stage');await tap(box.w/2+12,box.y+box.h/2);
await assertUI("player.open&&player.dataset.phase==='watch'&&document.querySelector('video').currentTime>.1",'降级模式直接点播');await js("const v=document.querySelector('video');v.currentTime=v.duration-.2");await assertUI("!player.open",'播完归位');
await fs.writeFile(path.join(out,label+'验收.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}