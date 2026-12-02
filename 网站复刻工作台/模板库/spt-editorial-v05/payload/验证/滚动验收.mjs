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
const results={};
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
await call('Animation.enable');
for(const [width,height] of [[1440,900],[390,844]]){
 await dims(width,height);await call('Emulation.setTouchEmulationEnabled',{enabled:width<500});
 await go(base);await delay(300);const data={};
 const scrollAt=async(selector,f)=>{await js('scrollBy(0, document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect().top-innerHeight*'+f+')');await delay(100)};
 const style=async(selector,prop)=>js('getComputedStyle(document.querySelector('+JSON.stringify(selector)+'))['+JSON.stringify(prop)+']');
 if(width>500){
 await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:120,y:400,deltaX:0,deltaY:350});
 await delay(60);const early=await js('scrollY');await delay(850);const late=await js('scrollY');data.wheel={early,late,version:await js('window.lenisVersion')};assert(early<late&&late>300);
 }else{
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:130,y:620}]});
 for(const y of [580,510,430,350]){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:130,y}]});await delay(25)}
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(350);data.touch=await js('scrollY');assert(data.touch>60);
 }
 await delay(1400);
 await scrollAt('.wall',.72);const first=await style('.type-pair','clipPath');await scrollAt('.wall',.29);const second=await style('.type-pair','clipPath');
 await shot('新版-'+width+'-wallDeep.png');
 await scrollAt('.wall',.72);assert.equal(await style('.type-pair','clipPath'),first);assert.notEqual(first,second);data.wall=[first,second];
 assert(!await js("document.querySelector('.head').classList.contains('is-away')"));
 await scrollAt('.ribbons',.58);await delay(1400);await shot('新版-'+width+'-works.png');
 await call('Animation.setPlaybackRate',{playbackRate:.1});
 await scrollAt('.card',.58);
 // Re-enter after filtering to sample the one-shot effect, even if visible from the previous section.
 await js("document.querySelector('[data-home-kind=海报]').click()");
 await delay(140);let start=await style('.card img','--ink-radius');
 const radius=()=>js("getComputedStyle(document.querySelector('.card img')).getPropertyValue('--ink-radius')");
 start=await radius();await delay(420);let middle=await radius();await call('Animation.setPlaybackRate',{playbackRate:1});await delay(1550);
 const end=await radius();assert(parseFloat(start)<parseFloat(end)&&parseFloat(middle)<parseFloat(end));data.dot=[start,middle,end];
 assert.equal(await js("document.querySelectorAll('.card:not([hidden])').length"),2);
 await js("document.querySelector('[data-home-kind=全部]').click()");await delay(1500);await shot('新版-'+width+'-cards.png');
 await scrollAt('.services .rows a',.65);await delay(1000);
 await js("document.querySelector('.services .rows a').focus({preventScroll:true})");await delay(700);assert.match(await style('.services .rows a','backgroundSize'),/^100%/);
 await scrollAt('.mosaic',.45);await delay(900);await shot('新版-'+width+'-about.png');
 await js("document.querySelector('[data-print]').click()");assert(await js("!document.querySelector('.print-preview').hidden"));
 await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});assert(await js("document.querySelector('.print-preview').hidden"));
 await scrollAt('.stickers',.5);await delay(200);assert.equal(await style('.sticker','animationName'),'press-sticker');
 await js('scrollTo(0,document.documentElement.scrollHeight-innerHeight*1.5)');await delay(200);const part=await js("document.querySelector('.foot').style.getPropertyValue('--exposure')");
 await js('scrollTo(0,document.documentElement.scrollHeight)');await delay(250);data.footer=[part,await js("document.querySelector('.foot').style.getPropertyValue('--exposure')")];assert(+part>0&&+part<1&&+data.footer[1]>.98);await shot('新版-'+width+'-footer.png');
 await js("document.querySelector('.toggle').click()");await delay(80);assert.equal(await style('.type-pair','animationName'),'none');assert.equal(await style('.mosaic-row','animationName'),'none');assert.equal(await js("document.querySelectorAll('.pending').length"),0);
 await js("localStorage.clear()");results[width]=data;
}
await dims(1920,1080);await go(base);assert(await js("document.documentElement.scrollWidth<=innerWidth"));
assert.deepEqual(errors,[]);await fs.writeFile(path.join(out,'新版滚动验收.json'),JSON.stringify(results,null,2));console.log(results);
}finally{clearTimeout(deadline);browser.kill();server.closeAllConnections();server.close()}
