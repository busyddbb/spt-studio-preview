import {spawn} from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promises as fs} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../site/',import.meta.url));
const out=fileURLToPath(new URL('../交付/',import.meta.url));
const profile=await fs.mkdtemp(path.join(path.dirname(path.resolve(root)),'浏览器验收临时数据-'));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
let bodies=[], errors=[];
const server=http.createServer(async(req,res)=>{
 try {
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';
 const file=path.resolve(root,name.endsWith('/')?name+'index.html':name);
 if(!file.startsWith(path.resolve(root)+path.sep)||!mime[path.extname(file)])throw Error('unknown path');
 const body=gzipSync(await fs.readFile(file));bodies.push({name,size:body.length});
 res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Encoding':'gzip','Content-Length':body.length,'Cache-Control':'no-store'});res.end(body);
 }catch{errors.push(req.url);res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=spawn(process.env.ProgramFiles+'/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-crash-reporter','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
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

const target=process.argv[2] || base;
const recording=await fs.mkdtemp(path.join(out,'触屏帧-'));
const report={url:target,version,checks:[]};
const emulation = value => call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});
const snap = () => js(`(()=>{
 const seq=document.querySelector('.cut-sequence'), s=seq.querySelector('.cut-screen'),style=getComputedStyle(s);
 return {y:Math.round(scrollY), pinned:Math.round(s.getBoundingClientRect().top),progress:Number(style.getPropertyValue('--progress')),name:seq.querySelector('.cut-name').textContent,cutA:parseFloat(style.getPropertyValue('--cut-a')),cutB:parseFloat(style.getPropertyValue('--cut-b'))};
})()`);
await emulation('no-preference');
for(const [width,height] of [[390,844],[1440,900]]){
 await dims(width,height);await go(target);await delay(600);
 assert(await js("document.querySelector('.cut-sequence.scrub')!==null"));
 await call('Runtime.evaluate',{expression:"Promise.all([...document.querySelectorAll('.cut-images img')].map(im=>im.decode()))",awaitPromise:true});
 assert(await js("[...document.querySelectorAll('.cut-images img')].every(im=>im.naturalWidth>0)"));
 const length=await js("document.querySelector('.cut-sequence').offsetHeight-document.querySelector('.cut-screen').offsetHeight");
 const states=[];
 for(const p of [0,.25,.49,.77,.98,.49,0]){
   await js("window.scrollTo({top:"+Math.round(length*p)+",behavior:'instant'})");await delay(120);
   const s=await snap();states.push(s);assert(Math.abs(s.pinned)<=1);assert(Math.abs(s.progress-p)<.003);
 }
 assert(states[1].cutA>0 && states[1].cutA<95);
 assert(states[3].cutB>0 && states[3].cutB<95);
 assert.deepEqual(states.map(s=>s.name),['夜行街景','建筑侧光','建筑侧光','城市远景','城市远景','建筑侧光','夜行街景']);
 await js("scrollTo({top:document.querySelector('.cut-sequence').offsetHeight,behavior:'instant'})");await delay(100);
 assert((await snap()).pinned < -height*.9);
 if(width===390){
   await js("document.querySelector('#work').scrollIntoView({behavior:'instant'})");await delay(100);
   const metrics=await js("(()=>{const a=document.querySelector('.project'),b=a.nextElementSibling;return {a:a.getBoundingClientRect().top+scrollY,b:b.getBoundingClientRect().top+scrollY}})()");
   await js("scrollTo({top:"+Math.round((metrics.a+metrics.b)/2)+",behavior:'instant'})");await delay(100);
   assert(Math.abs(await js("document.querySelector('.project').getBoundingClientRect().top")-14)<1);
 }
 report.checks.push({width,states});
}
await dims(390,844);await call('Emulation.setTouchEmulationEnabled',{enabled:true});await go(target);await delay(850);
await shot('首屏-手机.png');
let frameNumber=0;
const capture=async()=>{
 const {data}=await call('Page.captureScreenshot',{format:'jpeg',quality:82,captureBeyondViewport:false});
 await fs.writeFile(path.join(recording,String(++frameNumber).padStart(3,'0')+'.jpg'),Buffer.from(data,'base64'));
};
await capture();
const gestures=[];
for(const [first,last] of [[710,195],[710,195],[185,705]]){
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:first}]});
 for(let i=1;i<=17;i++){
   await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y:first+(last-first)*i/17}]});
   await delay(28);await capture();
 }
 await delay(150);
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await delay(100);await capture();gestures.push(await snap());
}
assert.deepEqual(gestures.map(g=>g.name),['建筑侧光','城市远景','建筑侧光']);
report.gestures=gestures;report.frames=frameNumber;
await emulation('reduce');await js("scrollTo({top:0,behavior:'instant'})");await delay(180);
assert(await js("!document.querySelector('.cut-sequence.scrub')&&document.querySelector('.cut-sequence').offsetHeight===document.querySelector('.cut-screen').offsetHeight"));
assert.equal((await snap()).name,'夜行街景');
report.reduced=true;report.recording=path.basename(recording);
await fs.writeFile(path.join(out,'镜头验收.json'),JSON.stringify(report,null,2));console.log(recording,JSON.stringify(gestures));
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}
