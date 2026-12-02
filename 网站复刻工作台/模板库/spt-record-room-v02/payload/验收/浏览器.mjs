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
const assertUI=async(expr,label)=>{for(let i=0;i<35;i++){if(await js(expr)){report.checks.push(label);return;}await delay(170);}throw Error(label+' '+await js("JSON.stringify({...stage.dataset,video:document.querySelector('video').error?.message})"));};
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
 mobile=width<500;await dims(width,height);await call('Emulation.setTouchEmulationEnabled',{enabled:mobile});
 await go(target);await delay(1100);await assertUI("!!stage.querySelector('canvas')",'WebGL '+width);
 await assertUI("document.documentElement.scrollWidth===document.documentElement.clientWidth",'无横向溢出 '+width);
 await assertUI("stage.clientHeight===innerHeight&&stage.clientWidth===innerWidth",'整页画布 '+width);
 await shot(label+'-'+width+'-架体.png');
 let rail=await rect('#rail');await drag(rail.x+16,rail.y+rail.h/2,rail.w-32);
 await assertUI("stage.dataset.mode==='arc'",'拖动滑轨切换弧形 '+width);
 for(const [part,key] of [[1/3,'wave'],[2/3,'shelf'],[0,'skew']]){await tap(rail.x+16+(rail.w-32)*part,rail.y+rail.h/2);await assertUI("stage.dataset.mode==='"+key+"'",'滑轨 '+key+' '+width);}
 let s=await rect('#stage'),cx=s.x+s.w/2,cy=s.y+s.h/2;
 const advance=async sign=>{if(mobile)await drag(cx+65*sign,cy,-110*sign);else await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:cx,y:cy,deltaY:210*sign,deltaX:0});await delay(450);};
 await advance(1);await assertUI("stage.dataset.active==='1'&&document.querySelector('#title').textContent===SPT_FILMS[1].title&&wash.style.backgroundImage.includes(SPT_FILMS[1].id)",'首滑同步场景片名与光线 '+width);
 await shot(label+'-'+width+'-首滑.png');await advance(1);await assertUI("stage.dataset.active==='2'",'第二次滑动选片 '+width);
 await advance(-1);await assertUI("stage.dataset.active==='1'",'回滑还原 '+width);
 await tap(mobile?cx:width*.68,mobile?height*.40:cy);await assertUI("stage.dataset.view==='inspect'",'直接点选光盘盒 '+width);
 await delay(650);await drag(cx-115,cy,233);await assertUI("stage.dataset.side==='back'&&!document.querySelector('#liner').hidden",'翻盒查看印刷资料 '+width);
 await shot(label+'-'+width+'-盒背.png');await drag(cx+115,cy,-233);await assertUI("stage.dataset.side==='front'",'翻回正面 '+width);
 await delay(600);await tap(cx,cy);await assertUI("stage.dataset.lid==='open'",'点盖开盒 '+width);await delay(700);
 const delta=s.h*.95*Math.min(1.46,s.w/s.h*1.03)/(2*Math.tan(Math.PI*35/360)*(7-.42));
 await shot(label+'-'+width+'-开盒.png');await tap(cx-delta,cy);await assertUI("stage.dataset.lid==='closed'",'点透明盖合盒 '+width);
 await delay(700);await tap(cx,cy);await delay(700);await tap(cx+delta,cy);
 await assertUI("player.open&&document.body.dataset.room==='project'&&player.clientWidth===innerWidth&&player.clientHeight===innerHeight",'盘面展开为整页银幕 '+width);
 
 await assertUI("document.querySelector('video').currentTime>0.1&&document.querySelector('video').videoWidth>0",'影片实际解码播放 '+width);
 await shot(label+'-'+width+'-放映.png');await click('#player [data-dismiss]');await assertUI("!player.open&&!document.querySelector('video').hasAttribute('src')",'结束放映卸载视频 '+width);
 await tap(s.x+8,s.y+8);await assertUI("stage.dataset.view==='browse'",'点空处归架 '+width);
 await click('#indexbook');await assertUI("book.open&&document.body.dataset.room==='index'&&document.querySelectorAll('#spread li').length===4",'翻开索引 '+width);
 if(await js("document.querySelector('#pagecount').textContent.startsWith('1')"))await click('#nextpage');
 await click('#nextpage');await assertUI("document.querySelector('#book-title').textContent==='关于工作室'",'索引册工作室页 '+width);
 if(mobile){const sp=await rect('#spread');await drag(sp.x+35,sp.y+60,130);}else await click('#prevpage');
 await assertUI("document.querySelector('#pagecount').textContent==='2 / 3'",'纸页翻页 '+width);
 await shot(label+'-'+width+'-索引.png');await click('#spread li button');
 await assertUI("stage.dataset.active==='4'&&stage.dataset.view==='inspect'",'索引选片 '+width);
}
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
await call('Page.addScriptToEvaluateOnNewDocument',{source:"const context=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:context.call(this,type,...args)}"});
await go(target);await assertUI("stage.dataset.fallback==='true'&&document.querySelector('.fallback').naturalWidth>0",'无 WebGL 封面降级');
await click('#indexbook');await click('#spread li button');await assertUI("stage.dataset.view==='inspect'",'降级索引取盒');
await click('.fallback');await click('.fallback');await assertUI("player.open&&document.querySelector('video').currentTime>0",'降级模式片源播放');
await fs.writeFile(path.join(out,label+'验收.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}
