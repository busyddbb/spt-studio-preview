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


const target=process.argv[2]||base;
const label=process.argv[2]?'线上':'本地';
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
const report={target,version,checks:[]};
const check=async(test,label)=>{assert(await js(test),label);report.checks.push(label);};
const clickSel=async sel=>{const p=await js("(()=>{const r=document.querySelector("+JSON.stringify(sel)+").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x:p[0],y:p[1]});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:p[0],y:p[1]});};
for(const [width,height] of [[1200,800],[390,844]]){
 await dims(width,height);await go(target);await delay(900);
 await check("!!document.querySelector('#stage canvas')",'WebGL '+width);
 await check("document.documentElement.scrollWidth<=document.documentElement.clientWidth",'无横向溢出 '+width);
 for(const layout of ['skew','wave','shelf','arc']){
   await clickSel('button[data-mode='+layout+']');await delay(280);await check("document.querySelector('#stage').dataset.mode==='"+layout+"'",layout+' '+width);
   await shot(label+'-'+width+'-'+layout+'.png');
 }
 await clickSel('button[data-mode=skew]');
 const before=await js("document.querySelector('#stage').dataset.active");
 if(width>500)await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:430,y:350,deltaY:230,deltaX:0});
 else {await call('Emulation.setTouchEmulationEnabled',{enabled:true});await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:280,y:320}]});for(const x of [248,212,176,140,106]){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:320}]});await delay(40);}await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await delay(320);await check("document.querySelector('#stage').dataset.active!=='"+before+"'",'滚轮或触摸切片 '+width);
 await clickSel('#inspect');await clickSel('#lid');await delay(320);
 await check("document.querySelector('#lid').getAttribute('aria-pressed')==='true'",'开启盒盖 '+width);
 await shot(label+'-'+width+'-开盒.png');
 await js("document.querySelector('#stage').focus()");for(let i=0;i<6;i++)await call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight'});
 await delay(300);await shot(label+'-'+width+'-盘背.png');
 await clickSel('#play');for(let i=0;i<60;i++){if(await js("document.querySelector('video').currentTime>.12"))break;await delay(150);}
 await check("document.querySelector('video').currentTime>0 && document.querySelector('video').videoWidth>0",'正片解码播放 '+width);
 await clickSel('#player [data-close]');await clickSel('#return');
}
await clickSel('#listButton');await check("document.querySelectorAll('#catalog li').length===8",'八部作品目录');
await clickSel('#catalog li button');await check("document.querySelector('#stage').dataset.active==='0' && document.querySelector('#stage').dataset.view==='inspect'",'从目录选择作品');
for(const film of await js('SPT_FILMS')){
 const result=await call('Runtime.evaluate',{expression:"new Promise(resolve=>{const v=document.createElement('video');v.preload='metadata';v.onloadedmetadata=()=>resolve([v.videoWidth,v.duration]);v.onerror=()=>resolve(null);v.src="+JSON.stringify('films/'+film.id+'.mp4')+";})",awaitPromise:true,returnByValue:true});
 assert(result.result.value?.[0]>0 && result.result.value[1]>10,'电影文件 '+film.id);report.checks.push(film.title+' '+result.result.value[1].toFixed(2)+'s');
}
await fs.writeFile(path.join(out,label+'验收.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}