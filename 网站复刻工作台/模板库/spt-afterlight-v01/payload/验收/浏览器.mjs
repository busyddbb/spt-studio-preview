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
async function check(expr,description){assert(await js(expr),description);report.checks.push(description);}
for(const [width,height] of [[1200,800],[390,844]]){
 const mobile=width<500;await dims(width,height);await call('Emulation.setTouchEmulationEnabled',{enabled:mobile});
 await go(target);await delay(850);
 await check("document.querySelector('.hero-image').naturalWidth>0&&document.documentElement.scrollWidth<=innerWidth",'首屏主图与宽度 '+width);
 await shot(label+'-'+width+'-首页.png');
 for(const [i,sign] of [1,1,-1].entries()){
   const before=await js('scrollY');
   if(mobile){const x=180,y=sign===1?630:300;await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     for(let n=1;n<=8;n++){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-sign*n*30}]});await delay(45);}
     await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:480,y:425,deltaX:0,deltaY:370*sign});
   await delay(450);assert(((await js('scrollY'))-before)*sign>0);await shot(label+'-'+width+'-滑动'+(i+1)+'.png');
 }
 await js("document.querySelector('nav a[href=\"#production\"]').click()");await delay(1100);await js("document.querySelectorAll('summary')[1].click()");
 await check("location.hash==='#production'&&document.querySelectorAll('details')[1].open",'制作服务展开 '+width);
 await js("document.querySelector('nav a[href=\"#brief\"]').click()");await delay(850);
 await check("location.hash==='#brief'&&document.querySelector('.action').hasAttribute('download')",'合作简报入口 '+width);
 const fetched=await call('Runtime.evaluate',{expression:"fetch(document.querySelector('.action').href).then(r=>r.text()).then(t=>t.includes('预计预算范围'))",awaitPromise:true,returnByValue:true});assert.equal(fetched.result.value,true);
 await check("Array.from(document.images).every(i=>i.naturalWidth>0)",'全页图片加载 '+width);
}
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await check("getComputedStyle(document.documentElement).scrollBehavior==='auto'&&getComputedStyle(document.querySelector('.hero-image')).transform==='none'",'减少动态模式');
await fs.writeFile(path.join(out,label+'验收.json'),JSON.stringify(report,null,2));console.log(report.checks);
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}