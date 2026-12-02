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
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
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
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
const files=(await fs.readdir(root,{recursive:true})).filter(x=>x.endsWith('.html'));
const bounds={};let checks=0;
for(const [w,h] of [[1440,900],[390,844]]){
 await dims(w,h);await go(base);await delay(600);await shot('新版首屏-'+w+'.png');
 const box=await js("Object.fromEntries(['.hero','.oval','.hello svg','.nameplate svg','.head'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [s,[r.x,r.y,r.width,r.height].map(Math.round)]}))");
 bounds[w]=box;
 for(const f of files){await go(base+f.replaceAll('\\','/'));assert(await js("!!document.querySelector('h1')&&document.documentElement.scrollWidth<=innerWidth"),f+' overflow '+w);
 const urls=await js("[...document.querySelectorAll('a[href], img[src], link[rel=stylesheet],script[src]')].map(x=>x.href||x.src).filter(u=>u.startsWith(location.origin)).map(u=>new URL(u).pathname)");for(const p of urls)await fs.access(path.join(root,decodeURIComponent(p)));checks++}
}
await go(base);await js("document.querySelector('[data-word]').click()");assert(await js("document.querySelector('dialog').open"));await js("document.querySelector('[data-step=\"1\"]').click()");assert(await js("document.querySelector('#count').textContent.startsWith('02')"));await js("document.querySelector('[data-close]').click()");await js("document.querySelector('.hamb').click()");assert(await js("document.querySelector('.hamb').getAttribute('aria-expanded')==='true'"));
await go(base+'archive/');await js("document.querySelector('[data-filter=\"物件\"]').click()");assert(await js("document.querySelectorAll('.card:not([hidden])').length===8"));await js("document.querySelector('[data-more]').click();document.querySelector('[data-view]').click()");assert(await js("document.querySelectorAll('.card:not([hidden])').length===10&&document.querySelector('.cards').classList.contains('listmode')"));
await go(base+'brief/');await js("document.querySelector('[name=称呼]').value='验收';document.querySelector('[name=项目类型]').value='海报';document.querySelector('textarea').value='本地样稿';document.querySelector('form').requestSubmit()");assert(await js("!document.querySelector('[data-confirm]').hidden && document.querySelector('.confirm-data').textContent.includes('本地样稿')"));await js("document.querySelector('[data-edit]').click()");assert(await js("!document.querySelector('form').hidden"));
await go(base);
await js("document.querySelector('.screening').open=true");
const clickNext = "document.querySelector('[aria-label=下一幅]').click()";
const currentScene = "document.querySelector('.film-count strong').textContent";
const bladeCount = "document.querySelector('.film-screen .shutter').getAnimations({subtree:true}).length";
assert(await js("document.documentElement.classList.contains('nomotion')"));
await js(clickNext);assert.equal(await js(currentScene),'02');assert.equal(await js(bladeCount),0);
await js("document.querySelector('.toggle').click()");
await js(clickNext);assert.equal(await js(bladeCount),6);await delay(1150);
assert.equal(await js(currentScene),'03');assert.equal(await js(bladeCount),0);
await js(clickNext+';'+clickNext);await js("document.querySelector('.toggle').click()");
await delay(50);assert.equal(await js(currentScene),'02');assert.equal(await js(bladeCount),0);
assert(await js("document.querySelector('.film-detail').href.endsWith('/archive/02/index.html')"));
for(const [width,height] of [[390,844],[1440,900]]){
 await dims(width,height);await js("document.querySelector('.film').scrollIntoView({behavior:'instant'})");
 await delay(120);await shot('放映室-'+width+'.png');
}
await dims(390,844);await call('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:200000,uploadThroughput:90000});
await call('Page.addScriptToEvaluateOnNewDocument',{source:`window.metrics={lcp:null,cls:0};new PerformanceObserver(list=>{for(const entry of list.getEntries())metrics.lcp=Math.round(entry.startTime)}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)metrics.cls+=entry.value}).observe({type:'layout-shift',buffered:true});`});
const samples=[];
for(let i=0;i<3;i++){
 await go(base);await delay(1000);samples.push(await js('window.metrics'));
}
assert(samples.every(s=>s.lcp>0));
assert.deepEqual(errors,[]);await fs.writeFile(path.join(out,'验收数据.json'),JSON.stringify({version,checks,bounds,samples},null,2));console.log(JSON.stringify({checks,samples}));
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}
